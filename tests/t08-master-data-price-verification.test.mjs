import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const evidence = await readFile(new URL('../docs/verification/t08-master-data-price.md', import.meta.url), 'utf8');

test('records T08 HQ boundary, history deletion block, and clinic price exclusion evidence', () => {
  for (const value of ['`403`', 'price`·`amount` 필드 없음', '`200`', '`409 HISTORY_EXISTS`', '데이터를 변경하지 않았다', 'tests/master-data-contract.test.mjs', '85/85']) {
    assert.match(evidence, new RegExp(value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  }
});
