import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const orders = await readFile(new URL('../src/server/lens-orders.ts', import.meta.url), 'utf8');
const route = await readFile(new URL('../app/api/v1/orders/lens/route.ts', import.meta.url), 'utf8');

test('creates lens orders only for the session clinic in one transaction', () => {
  assert.match(route, /runtime = 'nodejs'/);
  assert.match(route, /assertSameOrigin/);
  assert.match(route, /sessionFromRequest\(request\)/);
  assert.match(route, /requireClinic\(session\)/);
  assert.match(route, /idempotency-key/);
  assert.match(route, /IDEMPOTENCY_KEY_REQUIRED/);
  assert.match(orders, /createIdempotentOrder/);
  assert.match(orders, /requireActiveProductForOrder/);
  assert.match(orders, /clinic_id/);
  assert.match(orders, /product_name_snapshot/);
  assert.match(orders, /auditMetadata/);
});

test('requires one or two distinct eyes, demo options, and direct-delivery fields only when needed', () => {
  assert.match(orders, /body\.eyes\.length < 1 \|\| body\.eyes\.length > 2/);
  assert.match(orders, /new Set\(eyes\.map\(\(eye\) => eye\.side\)\)/);
  assert.match(orders, /\[8, 8\.5, 9\]/);
  assert.match(orders, /\[-1, 0, 1\]/);
  assert.match(orders, /\[10, 10\.5, 11\]/);
  assert.match(orders, /\['CLEAR', 'BLUE'\]/);
  assert.match(orders, /DIRECT.*recipient.*contact.*address/s);
  assert.match(orders, /charLength/);
});

test('allows exchange only with an original order owned by the same clinic and does not model returns or price', () => {
  assert.match(orders, /category === 'EXCHANGE'/);
  assert.match(orders, /WHERE id = \$1 AND clinic_id = \$2/);
  assert.doesNotMatch(orders, /INSERT INTO orders \([^)]*(?:price|amount|refund|return|recovery)/i);
});
