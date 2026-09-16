import 'server-only';

import { randomUUID } from 'node:crypto';
import { databasePool, withTransaction } from './database';
import { auditMetadata } from './privacy';

const ORDER_TYPES = new Set(['LENS', 'SOLUTION']);
const ORDER_STATUSES = new Set(['SUBMITTED', 'CONFIRMED', 'READY', 'SHIPPED', 'CANCELLED']);
const TRANSITIONS: Record<string, Set<string>> = {
  SUBMITTED: new Set(['CONFIRMED', 'CANCELLED']),
  CONFIRMED: new Set(['READY', 'CANCELLED']),
  READY: new Set(['CANCELLED']),
};
const CANCEL_REASON_CODES = new Set(['CLINIC_REQUEST', 'HQ_REQUEST', 'DEMO_CORRECTION']);
const CORRECTION_REASON_CODES = new Set(['TRACKING_CORRECTION', 'DEMO_CORRECTION']);
const datePattern = /^\d{4}-\d{2}-\d{2}$/;
const allowedPageSizes = new Set([20, 50, 100]);
const allowedSortFields = new Map([['submittedAt', 'o.submitted_at'], ['orderNo', 'o.order_no'], ['clinicName', 'c.name'], ['productName', 'o.product_name_snapshot'], ['status', 'o.status']]);
export const SEARCH_QUERY_MINIMUM_LENGTH = 2;
export type HqOrderFilters = { type?: string; status?: string; from?: string; to?: string; query?: string; page: number; pageSize: number; sort: Array<{ field: string; direction: 'asc' | 'desc' }> };

function validation(field?: string) { const error = new Error('VALIDATION_ERROR'); Object.assign(error, { field }); return error; }
function optionalText(value: unknown, max: number, field: string) {
  if (value === undefined) return undefined;
  if (typeof value !== 'string' || [...value.trim()].length > max) throw validation(field);
  return value.trim();
}

export function parseHqOrderFilters(url: URL): HqOrderFilters {
  const type = url.searchParams.get('type') ?? undefined;
  const status = url.searchParams.get('status') ?? undefined;
  const from = url.searchParams.get('from') ?? undefined;
  const to = url.searchParams.get('to') ?? undefined;
  const searchText = url.searchParams.get('q')?.replaceAll(/\s+/g, '') ?? '';
  const query = searchText || undefined;
  const page = Number(url.searchParams.get('page') ?? '1');
  const pageSize = Number(url.searchParams.get('pageSize') ?? '20');
  const sort = (url.searchParams.get('sort') ?? 'submittedAt:desc').split(',').map((part) => {
    const [field, direction] = part.split(':');
    if (!field || (direction !== 'asc' && direction !== 'desc') || !allowedSortFields.has(field)) throw validation('sort');
    return { field, direction } as { field: string; direction: 'asc' | 'desc' };
  });
  if (!sort.length || sort.length > 3 || new Set(sort.map((entry) => entry.field)).size !== sort.length || (type && !ORDER_TYPES.has(type)) || (status && !ORDER_STATUSES.has(status)) || (from && !datePattern.test(from)) || (to && !datePattern.test(to)) || (query && ([...query].length < SEARCH_QUERY_MINIMUM_LENGTH || [...query].length > 100)) || !Number.isInteger(page) || page < 1 || page > 1000 || !allowedPageSizes.has(pageSize) || (from && to && from > to)) throw validation();
  return { type, status, from, to, query, page, pageSize, sort };
}

export function hqOrderScope(filters: HqOrderFilters) {
  const values: unknown[] = [];
  const conditions: string[] = [];
  if (filters.type) { values.push(filters.type); conditions.push(`o.type = $${values.length}`); }
  if (filters.status) { values.push(filters.status); conditions.push(`o.status = $${values.length}`); }
  if (filters.from) { values.push(filters.from); conditions.push(`o.submitted_at >= $${values.length}::date`); }
  if (filters.to) { values.push(filters.to); conditions.push(`o.submitted_at < $${values.length}::date + interval '1 day'`); }
  if (filters.query) {
    values.push(filters.query);
    const queryIndex = values.length;
    conditions.push(`(
      lower(o.order_no) = lower($${queryIndex})
      OR left(lower(o.order_no), char_length(lower($${queryIndex}))) = lower($${queryIndex})
      OR
      regexp_replace(lower(c.name), '\\s', '', 'g') = lower($${queryIndex})
      OR left(regexp_replace(lower(c.name), '\\s', '', 'g'), char_length(lower($${queryIndex}))) = lower($${queryIndex})
      OR regexp_replace(lower(o.product_name_snapshot), '\\s', '', 'g') = lower($${queryIndex})
      OR left(regexp_replace(lower(o.product_name_snapshot), '\\s', '', 'g'), char_length(lower($${queryIndex}))) = lower($${queryIndex})
      OR korean_initials(c.name) = $${queryIndex}
      OR left(korean_initials(c.name), char_length($${queryIndex})) = $${queryIndex}
      OR korean_initials(p.name) = $${queryIndex}
      OR left(korean_initials(p.name), char_length($${queryIndex})) = $${queryIndex}
      OR (char_length($${queryIndex}) >= 3 AND (o.order_no % $${queryIndex} OR c.name % $${queryIndex} OR p.name % $${queryIndex}))
    )`);
  }
  return { text: conditions.length ? `WHERE ${conditions.join(' AND ')}` : '', values };
}

export function hqOrderSort(filters: HqOrderFilters) {
  return `${filters.sort.map(({ field, direction }) => `${allowedSortFields.get(field)} ${direction.toUpperCase()}`).join(', ')}, o.id DESC`;
}

export async function listHqOrders(filters: HqOrderFilters) {
  const scope = hqOrderScope(filters);
  const values = [...scope.values, filters.pageSize, (filters.page - 1) * filters.pageSize];
  const pool = databasePool();
  const [rows, count] = await Promise.all([
    pool.query(
      `SELECT o.id, o.order_no AS "orderNo", c.code AS "clinicCode", c.name AS "clinicName", o.type, o.category,
              o.product_name_snapshot AS "productName", o.status, o.version, o.submitted_at AS "submittedAt"
       FROM orders o JOIN clinics c ON c.id = o.clinic_id JOIN products p ON p.id = o.product_id ${scope.text}
       ORDER BY ${hqOrderSort(filters)} LIMIT $${values.length - 1} OFFSET $${values.length}`,
      values,
    ),
    pool.query<{ total: string }>(`SELECT count(*) AS total FROM orders o JOIN clinics c ON c.id = o.clinic_id JOIN products p ON p.id = o.product_id ${scope.text}`, scope.values),
  ]);
  return { data: rows.rows, meta: { page: filters.page, pageSize: filters.pageSize, total: Number(count.rows[0].total) } };
}

export async function getHqOrderDetail(orderId: string) {
  const pool = databasePool();
  const order = await pool.query<{
    id: string; orderNo: string; clinicId: string; clinicName: string; type: 'LENS' | 'SOLUTION'; category: string;
    productName: string; status: string; version: number; memo: string; submittedAt: string;
  }>(
    `SELECT o.id, o.order_no AS "orderNo", o.clinic_id AS "clinicId", c.name AS "clinicName", o.type, o.category,
            o.product_name_snapshot AS "productName", o.status, o.version, o.memo, o.submitted_at AS "submittedAt"
     FROM orders o JOIN clinics c ON c.id = o.clinic_id WHERE o.id = $1`, [orderId],
  );
  const base = order.rows[0];
  if (!base) throw new Error('ORDER_NOT_FOUND');
  const [delivery, shipment, eyes, solution, events] = await Promise.all([
    pool.query(`SELECT delivery_type AS "deliveryType", recipient, contact, address FROM order_deliveries WHERE order_id = $1`, [orderId]),
    pool.query(`SELECT carrier, tracking_no AS "trackingNo", shipped_at AS "shippedAt" FROM shipments WHERE order_id = $1`, [orderId]),
    base.type === 'LENS' ? pool.query(`SELECT side, base_curve AS "baseCurve", power, diameter, color, engraving FROM lens_eyes WHERE order_id = $1 ORDER BY side`, [orderId]) : Promise.resolve({ rows: [] }),
    base.type === 'SOLUTION' ? pool.query(`SELECT box_quantity AS "boxQuantity" FROM solution_details WHERE order_id = $1`, [orderId]) : Promise.resolve({ rows: [] }),
    pool.query(`SELECT e.action, e.from_status AS "fromStatus", e.to_status AS "toStatus", e.reason, e.actor_role AS "actorRole",
                       COALESCE(a.login_id, '시스템') AS actor, e.created_at AS "createdAt"
                FROM order_events e LEFT JOIN accounts a ON a.id = e.actor_id
                WHERE e.order_id = $1 ORDER BY e.created_at ASC`, [orderId]),
  ]);
  return { ...base, delivery: delivery.rows[0] ?? null, shipment: shipment.rows[0] ?? null, events: events.rows, ...(base.type === 'LENS' ? { eyes: eyes.rows } : { solution: solution.rows[0] ?? null }) };
}

type TransitionInput = { version: number; toStatus: string; reasonCode?: string };
function parseTransition(value: unknown): TransitionInput {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw validation();
  const body = value as Record<string, unknown>;
  if (!Number.isInteger(body.version) || (typeof body.toStatus !== 'string')) throw validation();
  if (body.toStatus === 'CANCELLED' && (typeof body.reasonCode !== 'string' || !CANCEL_REASON_CODES.has(body.reasonCode))) throw validation('reasonCode');
  if (body.toStatus !== 'CANCELLED' && body.reasonCode !== undefined) throw validation('reasonCode');
  return { version: body.version as number, toStatus: body.toStatus, reasonCode: body.reasonCode as string | undefined };
}

async function transition(orderId: string, actorId: string, input: TransitionInput, clinicId?: string) {
  return withTransaction(async (client) => {
    const found = await client.query<{ status: string; version: number }>(
      `SELECT status, version FROM orders WHERE id = $1${clinicId ? ' AND clinic_id = $2' : ''}`, clinicId ? [orderId, clinicId] : [orderId],
    );
    const current = found.rows[0];
    if (!current) throw new Error(clinicId ? 'ORDER_NOT_FOUND' : 'ORDER_NOT_FOUND');
    if (current.version !== input.version) { const error = new Error('VERSION_CONFLICT'); Object.assign(error, { current }); throw error; }
    if (!TRANSITIONS[current.status]?.has(input.toStatus)) throw new Error('INVALID_TRANSITION');
    const updated = await client.query<{ status: string; version: number }>(
      `UPDATE orders SET status = $4, version = version + 1, updated_at = now()
       WHERE id = $1 AND version = $2 AND status = $3
       RETURNING status, version`, [orderId, input.version, current.status, input.toStatus],
    );
    if (!updated.rows[0]) throw new Error('VERSION_CONFLICT');
    const audit = auditMetadata({ action: input.toStatus === 'CANCELLED' ? 'ORDER_CANCELLED' : 'ORDER_STATUS_CHANGED', fromStatus: current.status, toStatus: input.toStatus, requestId: `req_demo_${randomUUID()}` });
    await client.query(
      `INSERT INTO order_events (order_id, actor_id, actor_role, action, from_status, to_status, reason, request_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`, [orderId, actorId, clinicId ? 'CLINIC' : 'HQ', audit.action, audit.fromStatus, audit.toStatus, input.reasonCode ?? null, audit.requestId],
    );
    return updated.rows[0];
  });
}

export async function transitionHqOrder(orderId: string, actorId: string, value: unknown) { return transition(orderId, actorId, parseTransition(value)); }

export async function cancelClinicOrder(orderId: string, clinicId: string, actorId: string, value: unknown) {
  const parsed = parseTransition({ ...(value as object), toStatus: 'CANCELLED' });
  return transition(orderId, actorId, parsed, clinicId);
}

export async function editClinicOrder(orderId: string, clinicId: string, actorId: string, value: unknown) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw validation();
  const body = value as Record<string, unknown>;
  if (!Number.isInteger(body.version)) throw validation('version');
  const memo = optionalText(body.memo, 500, 'memo');
  if (memo === undefined) throw validation();
  return withTransaction(async (client) => {
    const updated = await client.query<{ status: string; version: number }>(
      `UPDATE orders SET memo = $4, version = version + 1, updated_at = now()
       WHERE id = $1 AND clinic_id = $2 AND version = $3 AND status = 'SUBMITTED'
       RETURNING status, version`, [orderId, clinicId, body.version, memo],
    );
    if (!updated.rows[0]) throw new Error('VERSION_CONFLICT');
    const audit = auditMetadata({ action: 'CLINIC_ORDER_EDITED', requestId: `req_demo_${randomUUID()}` });
    await client.query(`INSERT INTO order_events (order_id, actor_id, actor_role, action, request_id) VALUES ($1, $2, 'CLINIC', $3, $4)`, [orderId, actorId, audit.action, audit.requestId]);
    return updated.rows[0];
  });
}

export async function shipHqOrder(orderId: string, actorId: string, value: unknown) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw validation();
  const body = value as Record<string, unknown>;
  if (!Number.isInteger(body.version)) throw validation('version');
  const carrier = optionalText(body.carrier, 100, 'carrier');
  const trackingNo = optionalText(body.trackingNo, 100, 'trackingNo');
  if (!carrier || !trackingNo) throw validation(!carrier ? 'carrier' : 'trackingNo');
  return withTransaction(async (client) => {
    const order = await client.query<{ status: string; version: number }>('SELECT status, version FROM orders WHERE id = $1', [orderId]);
    const current = order.rows[0];
    if (!current) throw new Error('ORDER_NOT_FOUND');
    if (current.version !== body.version) throw new Error('VERSION_CONFLICT');
    if (current.status !== 'READY') throw new Error('INVALID_TRANSITION');
    const existing = await client.query('SELECT 1 FROM shipments WHERE order_id = $1', [orderId]);
    if (existing.rowCount) throw new Error('SHIPMENT_ALREADY_EXISTS');
    await client.query('INSERT INTO shipments (order_id, carrier, tracking_no) VALUES ($1, $2, $3)', [orderId, carrier, trackingNo]);
    const updated = await client.query<{ status: string; version: number }>(
      `UPDATE orders SET status = 'SHIPPED', version = version + 1, updated_at = now()
       WHERE id = $1 AND version = $2 AND status = 'READY' RETURNING status, version`, [orderId, body.version],
    );
    if (!updated.rows[0]) throw new Error('VERSION_CONFLICT');
    const audit = auditMetadata({ action: 'ORDER_SHIPPED', fromStatus: 'READY', toStatus: 'SHIPPED', requestId: `req_demo_${randomUUID()}` });
    await client.query(
      `INSERT INTO order_events (order_id, actor_id, actor_role, action, from_status, to_status, request_id)
       VALUES ($1, $2, 'HQ', $3, $4, $5, $6)`, [orderId, actorId, audit.action, audit.fromStatus, audit.toStatus, audit.requestId],
    );
    return { ...updated.rows[0], shipment: { carrier, trackingNo } };
  });
}

export async function recordHqShipmentCorrection(orderId: string, actorId: string, value: unknown) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw validation();
  const body = value as Record<string, unknown>;
  if (typeof body.reasonCode !== 'string' || !CORRECTION_REASON_CODES.has(body.reasonCode)) throw validation('reasonCode');
  return withTransaction(async (client) => {
    const order = await client.query<{ status: string }>('SELECT status FROM orders WHERE id = $1', [orderId]);
    if (!order.rows[0]) throw new Error('ORDER_NOT_FOUND');
    if (order.rows[0].status !== 'SHIPPED') throw new Error('INVALID_TRANSITION');
    const result = await client.query(
      `INSERT INTO order_corrections (order_id, actor_id, reason, changed_fields)
       VALUES ($1, $2, $3, $4::jsonb) RETURNING id`,
      [orderId, actorId, body.reasonCode, JSON.stringify({ kind: 'SHIPMENT_CORRECTION_RECORDED' })],
    );
    const audit = auditMetadata({ action: 'SHIPMENT_CORRECTION_RECORDED', requestId: `req_demo_${randomUUID()}` });
    await client.query(`INSERT INTO order_events (order_id, actor_id, actor_role, action, reason, request_id) VALUES ($1, $2, 'HQ', $3, $4, $5)`, [orderId, actorId, audit.action, body.reasonCode, audit.requestId]);
    return { id: result.rows[0].id };
  });
}
