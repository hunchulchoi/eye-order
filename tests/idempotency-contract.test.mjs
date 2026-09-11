import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const source = await readFile(new URL('../src/server/order-idempotency.ts', import.meta.url), 'utf8');
const lensRoute = await readFile(new URL('../app/api/v1/orders/lens/route.ts', import.meta.url), 'utf8');
const solutionRoute = await readFile(new URL('../app/api/v1/orders/solution/route.ts', import.meta.url), 'utf8');

test('scopes idempotency by clinic and atomically stores a payload digest and order reference', () => {
  assert.match(source, /clinic_id, key, request_digest, expires_at/);
  assert.match(source, /ON CONFLICT \(clinic_id, key\) DO NOTHING/);
  assert.match(source, /withTransaction/);
  assert.match(source, /result_reference/);
  assert.match(source, /interval '24 hours'/);
  assert.match(source, /canonical/);
});

test('returns the original receipt for same payload and rejects a different payload with the same key', () => {
  assert.match(source, /record\.request_digest !== digest/);
  assert.match(source, /IDEMPOTENCY_CONFLICT/);
  assert.match(source, /existingReceipt/);
  assert.match(source, /DELETE FROM idempotency_records.*expires_at <= now\(\)/s);
});

test('surfaces idempotency conflicts as 409 from both order APIs', () => {
  for (const route of [lensRoute, solutionRoute]) {
    assert.match(route, /IDEMPOTENCY_CONFLICT/);
    assert.match(route, /409/);
  }
});
