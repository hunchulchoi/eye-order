import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const orders = await readFile(new URL('../src/server/solution-orders.ts', import.meta.url), 'utf8');
const route = await readFile(new URL('../app/api/v1/orders/solution/route.ts', import.meta.url), 'utf8');

test('creates a solution order only for the session clinic in one transaction', () => {
  assert.match(route, /runtime = 'nodejs'/);
  assert.match(route, /assertSameOrigin/);
  assert.match(route, /requireClinic\(session\)/);
  assert.match(route, /IDEMPOTENCY_KEY_REQUIRED/);
  assert.match(orders, /createIdempotentOrder/);
  assert.match(orders, /requireActiveProductForOrder\(client, input\.productId, 'SOLUTION'\)/);
  assert.match(orders, /INSERT INTO solution_details/);
  assert.match(orders, /auditMetadata/);
});

test('accepts only whole box quantities from 1 to 999 and direct-delivery fields when direct', () => {
  assert.match(orders, /Number\.isInteger\(body\.boxQuantity\)/);
  assert.match(orders, /body\.boxQuantity < 1 \|\| body\.boxQuantity > 999/);
  assert.match(orders, /deliveryType === 'DIRECT'/);
  assert.match(orders, /recipient.*contact.*address/s);
  assert.match(orders, /charLength/);
});

test('keeps solution input independent of lenses, prescriptions, and prices', () => {
  assert.doesNotMatch(orders, /baseCurve|diameter|engraving|prescription|price|amount/i);
});
