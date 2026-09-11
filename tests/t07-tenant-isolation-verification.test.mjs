import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const evidence = await readFile(new URL('../docs/verification/t07-tenant-isolation.md', import.meta.url), 'utf8');

test('records T07 suspended-account, ID tamper, cross-clinic, and HQ export boundary evidence', () => {
  for (const value of ['`401`', '주문 ID 동일', '`404`', '`403`', 'tests/tenant-contract.test.mjs', 'tests/auth-contract.test.mjs', '86/86']) {
    assert.match(evidence, new RegExp(value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  }
});
