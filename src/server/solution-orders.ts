import 'server-only';

import { randomUUID } from 'node:crypto';
import type { PoolClient } from 'pg';
import { requireActiveProductForOrder } from './master-data';
import { createIdempotentOrder, type OrderReceipt } from './order-idempotency';
import { auditMetadata, requireDemoRuntime } from './privacy';

type Delivery = { deliveryType: 'CLINIC' | 'DIRECT'; recipient: string | null; contact: string | null; address: string | null };
type SolutionOrderInput = { productId: string; boxQuantity: number; delivery: Delivery; memo: string };

function invalid(field: string) { const error = new Error('VALIDATION_ERROR'); Object.assign(error, { field }); return error; }
function charLength(value: string) { return [...value].length; }
function text(value: unknown, maximum: number, field: string, required = true) {
  if (typeof value !== 'string') { if (!required && (value === undefined || value === null)) return null; throw invalid(field); }
  const normalized = value.trim();
  if ((required && !normalized) || charLength(normalized) > maximum) throw invalid(field);
  return normalized;
}
function delivery(value: unknown): Delivery {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw invalid('delivery');
  const body = value as Record<string, unknown>;
  if (body.deliveryType !== 'CLINIC' && body.deliveryType !== 'DIRECT') throw invalid('delivery.deliveryType');
  const deliveryType = body.deliveryType;
  if (deliveryType === 'DIRECT') {
    return { deliveryType, recipient: text(body.recipient, 100, 'delivery.recipient'), contact: text(body.contact, 30, 'delivery.contact'), address: text(body.address, 300, 'delivery.address') };
  }
  return { deliveryType, recipient: null, contact: null, address: null };
}

export function parseSolutionOrderInput(value: unknown): SolutionOrderInput {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw invalid('body');
  const body = value as Record<string, unknown>;
  const productId = text(body.productId, 64, 'productId')!;
  if (typeof body.boxQuantity !== 'number' || !Number.isInteger(body.boxQuantity) || body.boxQuantity < 1 || body.boxQuantity > 999) throw invalid('boxQuantity');
  return { productId, boxQuantity: body.boxQuantity, delivery: delivery(body.delivery), memo: text(body.memo ?? '', 500, 'memo', false) ?? '' };
}

async function insertSolutionOrder(client: PoolClient, clinicId: string, actorId: string, input: SolutionOrderInput): Promise<OrderReceipt> {
    const product = await requireActiveProductForOrder(client, input.productId, 'SOLUTION');
    const orderNo = `DEMO-SOLUTION-${randomUUID().replaceAll('-', '').slice(0, 12).toUpperCase()}`;
    const created = await client.query<{ id: string; order_no: string; status: string; submitted_at: string }>(
      `INSERT INTO orders (order_no, clinic_id, type, product_id, product_name_snapshot, delivery_type, memo, status)
       VALUES ($1, $2, 'SOLUTION', $3, $4, $5, $6, 'SUBMITTED')
       RETURNING id, order_no, status, submitted_at`,
      [orderNo, clinicId, input.productId, product.name, input.delivery.deliveryType, input.memo],
    );
    const order = created.rows[0];
    await client.query('INSERT INTO solution_details (order_id, box_quantity) VALUES ($1, $2)', [order.id, input.boxQuantity]);
    await client.query(
      'INSERT INTO order_deliveries (order_id, delivery_type, recipient, contact, address) VALUES ($1, $2, $3, $4, $5)',
      [order.id, input.delivery.deliveryType, input.delivery.recipient, input.delivery.contact, input.delivery.address],
    );
    const audit = auditMetadata({ action: 'SOLUTION_ORDER_SUBMITTED', toStatus: 'SUBMITTED', requestId: `req_demo_${randomUUID()}` });
    await client.query(
      `INSERT INTO order_events (order_id, actor_id, actor_role, action, to_status, request_id)
       VALUES ($1, $2, 'CLINIC', $3, $4, $5)`, [order.id, actorId, audit.action, audit.toStatus, audit.requestId],
    );
  return { id: order.id, orderNo: order.order_no, status: order.status, submittedAt: order.submitted_at };
}

export async function createSolutionOrder(clinicId: string, actorId: string, idempotencyKey: string, input: SolutionOrderInput) {
  requireDemoRuntime();
  return createIdempotentOrder(clinicId, idempotencyKey, { kind: 'SOLUTION', input }, (client) => insertSolutionOrder(client, clinicId, actorId, input));
}
