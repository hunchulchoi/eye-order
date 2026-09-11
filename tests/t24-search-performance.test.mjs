import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const report = await readFile(new URL('../docs/verification/t24-hq-search-performance.md', import.meta.url), 'utf8');

test('records the reproducible T24 pg_trgm benchmark without overstating its result', () => {
  assert.match(report, /PostgreSQL 18\.6/);
  assert.match(report, /EXPLAIN \(ANALYZE, BUFFERS\)/);
  assert.match(report, /1,000/);
  assert.match(report, /9\.187ms/);
  assert.match(report, /4\.193ms/);
  assert.match(report, /순차 스캔/);
  assert.match(report, /운영 성능 목표를 주장하는 근거가 아니/);
  assert.match(report, /ROLLBACK/);
});
