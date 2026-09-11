import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const evidence = await readFile(new URL('../docs/verification/t10-lens-order.md', import.meta.url), 'utf8');

test('records T10 lens validation and cross-clinic exchange runtime evidence', () => {
  for (const value of ['같은 `R` 눈을 두 번', 'BC `7`', '빈 연락처', '404 EXCHANGE_ORIGINAL_NOT_FOUND', '실제 처방 판단을 하지 않는다', '반품·차액·가격 모델은 없다', 't13-idempotency-runtime.md', 'tests/lens-order-contract.test.mjs', '83/83']) {
    assert.match(evidence, new RegExp(value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  }
});
