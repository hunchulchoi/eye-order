import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const reader = await readFile(new URL('../src/server/clinic-order-read.ts', import.meta.url), 'utf8');
const list = await readFile(new URL('../app/api/v1/orders/route.ts', import.meta.url), 'utf8');
const detail = await readFile(new URL('../app/api/v1/orders/[orderId]/route.ts', import.meta.url), 'utf8');

test('binds clinic order list and detail to the server-derived clinic scope', () => {
  assert.match(list, /requireClinic\(await sessionFromRequest\(request\)\)/);
  assert.match(detail, /requireClinic\(await sessionFromRequest\(request\)\)/);
  assert.match(reader, /o\.clinic_id = \$1/);
  assert.match(reader, /o\.id = \$1 AND o\.clinic_id = \$2/);
  assert.match(detail, /ORDER_NOT_FOUND/);
});

test('uses allowlisted filters, 20-row paging, and privacy-safe list projections', () => {
  assert.match(reader, /pageSize = 20/);
  assert.match(reader, /new Set\(\['LENS', 'SOLUTION'\]\)/);
  assert.match(reader, /new Set\(\['SUBMITTED', 'CONFIRMED', 'READY', 'SHIPPED', 'CANCELLED'\]\)/);
  assert.match(reader, /submitted_at >=/);
  assert.match(reader, /submitted_at < .*interval '1 day'/);
  assert.doesNotMatch(reader.match(/export async function listClinicOrders[\s\S]*?\n}\n\nexport async function getClinicOrderDetail/)?.[0] ?? '', /recipient|contact|address|amount|price/i);
});

test('returns own-detail lens or solution fields and shipment without price projection', () => {
  assert.match(reader, /lens_eyes/);
  assert.match(reader, /solution_details/);
  assert.match(reader, /shipments/);
  assert.match(reader, /order_deliveries/);
  assert.doesNotMatch(reader, /clinic_product_prices|amount|price/i);
});
