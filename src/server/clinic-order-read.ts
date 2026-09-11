import 'server-only';

import { databasePool } from './database';

const types = new Set(['LENS', 'SOLUTION']);
const statuses = new Set(['SUBMITTED', 'CONFIRMED', 'READY', 'SHIPPED', 'CANCELLED']);
const datePattern = /^\d{4}-\d{2}-\d{2}$/;
const pageSize = 20;

export type ClinicOrderFilters = { type?: string; status?: string; from?: string; to?: string; page: number };

export function parseClinicOrderFilters(url: URL): ClinicOrderFilters {
  const type = url.searchParams.get('type') ?? undefined;
  const status = url.searchParams.get('status') ?? undefined;
  const from = url.searchParams.get('from') ?? undefined;
  const to = url.searchParams.get('to') ?? undefined;
  const pageText = url.searchParams.get('page') ?? '1';
  const page = Number(pageText);
  if ((type && !types.has(type)) || (status && !statuses.has(status)) || (from && !datePattern.test(from)) || (to && !datePattern.test(to)) || !Number.isInteger(page) || page < 1 || page > 1000) throw new Error('VALIDATION_ERROR');
  if (from && to && from > to) throw new Error('VALIDATION_ERROR');
  return { type, status, from, to, page };
}

function where(filters: ClinicOrderFilters, clinicId: string) {
  const values: unknown[] = [clinicId];
  const conditions = ['o.clinic_id = $1'];
  if (filters.type) { values.push(filters.type); conditions.push(`o.type = $${values.length}`); }
  if (filters.status) { values.push(filters.status); conditions.push(`o.status = $${values.length}`); }
  if (filters.from) { values.push(filters.from); conditions.push(`o.submitted_at >= $${values.length}::date`); }
  if (filters.to) { values.push(filters.to); conditions.push(`o.submitted_at < $${values.length}::date + interval '1 day'`); }
  return { text: `WHERE ${conditions.join(' AND ')}`, values };
}

export async function listClinicOrders(clinicId: string, filters: ClinicOrderFilters) {
  const scope = where(filters, clinicId);
  const offset = (filters.page - 1) * pageSize;
  const values = [...scope.values, pageSize, offset];
  const pool = databasePool();
  const [rows, count] = await Promise.all([
    pool.query(
      `SELECT o.id, o.order_no AS "orderNo", o.type, o.category, o.product_name_snapshot AS "productName", o.status,
              o.submitted_at AS "submittedAt"
       FROM orders o ${scope.text} ORDER BY o.submitted_at DESC, o.id DESC LIMIT $${values.length - 1} OFFSET $${values.length}`,
      values,
    ),
    pool.query<{ total: string }>(`SELECT count(*) AS total FROM orders o ${scope.text}`, scope.values),
  ]);
  return { data: rows.rows, meta: { page: filters.page, pageSize, total: Number(count.rows[0].total) } };
}

export async function getClinicOrderDetail(clinicId: string, orderId: string) {
  const pool = databasePool();
  const order = await pool.query<{
    id: string; orderNo: string; type: 'LENS' | 'SOLUTION'; category: 'ORDER' | 'EXCHANGE'; productName: string;
    status: string; memo: string; submittedAt: string; exchangeOriginalOrderId: string | null;
  }>(
    `SELECT o.id, o.order_no AS "orderNo", o.type, o.category, o.product_name_snapshot AS "productName", o.status, o.memo,
            o.submitted_at AS "submittedAt", o.exchange_original_order_id AS "exchangeOriginalOrderId"
     FROM orders o WHERE o.id = $1 AND o.clinic_id = $2`, [orderId, clinicId],
  );
  const base = order.rows[0];
  if (!base) throw new Error('ORDER_NOT_FOUND');
  const [delivery, shipment, lens, solution] = await Promise.all([
    pool.query(`SELECT delivery_type AS "deliveryType", recipient, contact, address FROM order_deliveries WHERE order_id = $1`, [orderId]),
    pool.query(`SELECT carrier, tracking_no AS "trackingNo", shipped_at AS "shippedAt" FROM shipments WHERE order_id = $1`, [orderId]),
    base.type === 'LENS'
      ? pool.query(`SELECT side, base_curve AS "baseCurve", power, diameter, color, engraving FROM lens_eyes WHERE order_id = $1 ORDER BY side`, [orderId])
      : Promise.resolve({ rows: [] }),
    base.type === 'SOLUTION'
      ? pool.query(`SELECT box_quantity AS "boxQuantity" FROM solution_details WHERE order_id = $1`, [orderId])
      : Promise.resolve({ rows: [] }),
  ]);
  return {
    ...base,
    delivery: delivery.rows[0] ?? null,
    shipment: shipment.rows[0] ?? null,
    ...(base.type === 'LENS' ? { eyes: lens.rows } : { solution: solution.rows[0] ?? null }),
  };
}
