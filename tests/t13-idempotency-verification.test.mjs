import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const evidence = await readFile(new URL('../docs/verification/t13-idempotency-runtime.md', import.meta.url), 'utf8');

test('records repeatable runtime evidence for idempotency, retry, and conflict behavior', () => {
  assert.match(evidence, /201`, `201`/);
  assert.match(evidence, /동일/);
  assert.match(evidence, /409 IDEMPOTENCY_CONFLICT/);
  assert.match(evidence, /재반환/);
  assert.match(evidence, /product_name_snapshot/);
  assert.match(evidence, /tests\/idempotency-contract\.test\.mjs/);
});
