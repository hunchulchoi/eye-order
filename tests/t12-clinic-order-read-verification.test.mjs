import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const evidence = await readFile(new URL('../docs/verification/t12-clinic-order-read.md', import.meta.url), 'utf8');

test('records T12 isolation, filtered empty state, responsive controls, and price exclusion evidence', () => {
  for (const value of ['반환 3건 모두 렌즈·접수 상태', '0건 빈 목록', '`404`', '`200`', 'price`·`amount` 필드 없음', '이전/다음 20건', '.clinic-pagination', 'tests/clinic-order-read-contract.test.mjs', '81/81']) {
    assert.match(evidence, new RegExp(value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  }
});
