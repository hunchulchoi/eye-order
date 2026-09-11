import 'server-only';

import { randomUUID } from 'node:crypto';
import type { PoolClient } from 'pg';
import { requireActiveProductForOrder } from './master-data';
import { createIdempotentOrder, type OrderReceipt } from './order-idempotency';
import { auditMetadata, requireDemoRuntime } from './privacy';

type Eye = { side: 'R' | 'L'; baseCurve: number; power: number; diameter: number; color: 'CLEAR' | 'BLUE'; engraving: string };
type Delivery = { deliveryType: 'CLINIC' | 'DIRECT'; recipient: string | null; contact: string | null; address: string | null };
type LensOrderInput = { productId: string; category: 'ORDER' | 'EXCHANGE'; exchangeOriginalOrderId: string | null; eyes: Eye[]; delivery: Delivery; memo: string };

function invalid(field: string) { const error = new Error('VALIDATION_ERROR'); Object.assign(error, { field }); return error; }
function charLength(value: string) { return [...value].length; }
function text(value: unknown, maximum: number, field: string, required = true) {
  if (typeof value !== 'string') { if (!required && (value === undefined || value === null)) return null; throw invalid(field); }
  const normalized = value.trim();
  if ((required && !normalized) || charLength(normalized) > maximum) throw invalid(field);
  return normalized;
}
function choice<T extends string | number>(value: unknown, values: readonly T[], field: string): T {
  if ((typeof value !== 'string' && typeof value !== 'number') || !values.includes(value as T)) throw invalid(field);
  return value as T;
}

export function parseLensOrderInput(value: unknown): LensOrderInput {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw invalid('body');
  const body = value as Record<string, unknown>;
  const productId = text(body.productId, 64, 'productId')!;
  const category = choice(body.category ?? 'ORDER', ['ORDER', 'EXCHANGE'] as const, 'category');
  const exchangeOriginalOrderId = category === 'EXCHANGE' ? text(body.exchangeOriginalOrderId, 64, 'exchangeOriginalOrderId') : null;
  if (category === 'ORDER' && body.exchangeOriginalOrderId !== undefined && body.exchangeOriginalOrderId !== null) throw invalid('exchangeOriginalOrderId');
  if (!Array.isArray(body.eyes) || body.eyes.length < 1 || body.eyes.length > 2) throw invalid('eyes');
  const eyes = body.eyes.map((value, index) => {
    if (!value || typeof value !== 'object' || Array.isArray(value)) throw invalid(`eyes.${index}`);
    const eye = value as Record<string, unknown>;
    return {
      side: choice(eye.side, ['R', 'L'] as const, `eyes.${index}.side`),
      baseCurve: choice(eye.baseCurve, [8, 8.5, 9] as const, `eyes.${index}.baseCurve`),
      power: choice(eye.power, [-1, 0, 1] as const, `eyes.${index}.power`),
      diameter: choice(eye.diameter, [10, 10.5, 11] as const, `eyes.${index}.diameter`),
      color: choice(eye.color, ['CLEAR', 'BLUE'] as const, `eyes.${index}.color`),
      engraving: text(eye.engraving ?? '', 20, `eyes.${index}.engraving`, false) ?? '',
    };
  });
  if (new Set(eyes.map((eye) => eye.side)).size !== eyes.length) throw invalid('eyes');
  if (!body.delivery || typeof body.delivery !== 'object' || Array.isArray(body.delivery)) throw invalid('delivery');
  const deliveryBody = body.delivery as Record<string, unknown>;
  const deliveryType = choice(deliveryBody.deliveryType, ['CLINIC', 'DIRECT'] as const, 'delivery.deliveryType');
  const delivery: Delivery = deliveryType === 'DIRECT'
    ? { deliveryType, recipient: text(deliveryBody.recipient, 100, 'delivery.recipient'), contact: text(deliveryBody.contact, 30, 'delivery.contact'), address: text(deliveryBody.address, 300, 'delivery.address') }
    : { deliveryType, recipient: null, contact: null, address: null };
  return { productId, category, exchangeOriginalOrderId, eyes, delivery, memo: text(body.memo ?? '', 500, 'memo', false) ?? '' };
}

async function insertLensOrder(client: PoolClient, clinicId: string, actorId: string, input: LensOrderInput): Promise<OrderReceipt> {
    const product = await requireActiveProductForOrder(client, input.productId, 'LENS');
    if (input.category === 'EXCHANGE') {
      const original = await client.query('SELECT id FROM orders WHERE id = $1 AND clinic_id = $2 AND type = \'LENS\'', [input.exchangeOriginalOrderId, clinicId]);
      if (!original.rows[0]) throw new Error('EXCHANGE_ORIGINAL_NOT_FOUND');
    }
    const orderNo = `DEMO-LENS-${randomUUID().replaceAll('-', '').slice(0, 12).toUpperCase()}`;
    const created = await client.query<{ id: string; order_no: string; status: string; submitted_at: string }>(
      `INSERT INTO orders (order_no, clinic_id, type, category, product_id, product_name_snapshot, delivery_type, memo, status, exchange_original_order_id)
       VALUES ($1, $2, 'LENS', $3, $4, $5, $6, $7, 'SUBMITTED', $8)
       RETURNING id, order_no, status, submitted_at`,
      [orderNo, clinicId, input.category, input.productId, product.name, input.delivery.deliveryType, input.memo, input.exchangeOriginalOrderId],
    );
    const order = created.rows[0];
    for (const eye of input.eyes) {
      await client.query(
        `INSERT INTO lens_eyes (order_id, side, base_curve, power, diameter, color, engraving)
         VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [order.id, eye.side, eye.baseCurve, eye.power, eye.diameter, eye.color, eye.engraving],
      );
    }
    await client.query(
      `INSERT INTO order_deliveries (order_id, delivery_type, recipient, contact, address) VALUES ($1, $2, $3, $4, $5)`,
      [order.id, input.delivery.deliveryType, input.delivery.recipient, input.delivery.contact, input.delivery.address],
    );
    const audit = auditMetadata({ action: 'LENS_ORDER_SUBMITTED', toStatus: 'SUBMITTED', requestId: `req_demo_${randomUUID()}` });
    await client.query(
      `INSERT INTO order_events (order_id, actor_id, actor_role, action, to_status, request_id)
       VALUES ($1, $2, 'CLINIC', $3, $4, $5)`, [order.id, actorId, audit.action, audit.toStatus, audit.requestId],
    );
  return { id: order.id, orderNo: order.order_no, status: order.status, submittedAt: order.submitted_at };
}

export async function createLensOrder(clinicId: string, actorId: string, idempotencyKey: string, input: LensOrderInput) {
  requireDemoRuntime();
  return createIdempotentOrder(clinicId, idempotencyKey, { kind: 'LENS', input }, (client) => insertLensOrder(client, clinicId, actorId, input));
}
