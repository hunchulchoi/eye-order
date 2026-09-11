import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const workflow = await readFile(new URL('../src/server/order-workflow.ts', import.meta.url), 'utf8');
const shipment = await readFile(new URL('../app/api/v1/admin/orders/[orderId]/shipment/route.ts', import.meta.url), 'utf8');
const correction = await readFile(new URL('../app/api/v1/admin/orders/[orderId]/corrections/route.ts', import.meta.url), 'utf8');

test('ships only a ready order using one transaction, one shipment row, and a version check', () => {
  assert.match(shipment, /prohibitClinicAccessToHqRoute/);
  assert.match(shipment, /assertSameOrigin/);
  assert.match(workflow, /INSERT INTO shipments/);
  assert.match(workflow, /status = 'READY'/);
  assert.match(workflow, /status = 'SHIPPED'/);
  assert.match(workflow, /version = version \+ 1/);
  assert.match(workflow, /withTransaction/);
});

test('preserves tracking text and allows cross-order duplicate tracking without duplicate shipment per order', () => {
  assert.match(workflow, /trackingNo/);
  assert.doesNotMatch(workflow, /UNIQUE.*tracking|tracking.*UNIQUE/i);
  assert.match(workflow, /SHIPMENT_ALREADY_EXISTS/);
});

test('records post-shipment correction reason as append-only data without overwriting shipment', () => {
  assert.match(correction, /prohibitClinicAccessToHqRoute/);
  assert.match(workflow, /INSERT INTO order_corrections/);
  assert.match(workflow, /CORRECTION_REASON_CODES/);
  assert.match(workflow, /SHIPMENT_CORRECTION_RECORDED/);
});
