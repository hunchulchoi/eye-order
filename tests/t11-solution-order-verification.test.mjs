import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const evidence = await readFile(new URL('../docs/verification/t11-solution-order.md', import.meta.url), 'utf8');

test('records T11 invalid box and wrong-type runtime evidence without clinical or price scope', () => {
  for (const value of ['BOX `0`', 'BOX `-1`', 'BOX `1.5`', 'BOX `1000`', '422 PRODUCT_NOT_ORDERABLE', '렌즈·처방·가격 필드', 't13-idempotency-runtime.md', 'tests/solution-order-contract.test.mjs', '82/82']) {
    assert.match(evidence, new RegExp(value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  }
});
