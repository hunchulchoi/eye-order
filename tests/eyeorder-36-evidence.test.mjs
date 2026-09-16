import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const report = await readFile(new URL('../docs/verification/eyeorder-36-acceptance.md', import.meta.url), 'utf8');

test('maps TC01 through TC15 to reproducible evidence and explicit follow-up limits', () => {
  for (let number = 1; number <= 15; number += 1) assert.match(report, new RegExp(`TC${String(number).padStart(2, '0')}`));
  for (const value of ['p95 283ms', '1,000건', '동시 10 GET', 'eye_order_restore_t19_20260911', '20260911T071905Z', '42,702 bytes']) assert.match(report, new RegExp(value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  assert.match(report, /차단\/후속/);
  assert.match(report, /운영 SLA|운영 백업|CI 브라우저/);
});
