import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const report = await readFile(new URL('../docs/verification/t18-responsive-performance.md', import.meta.url), 'utf8');

test('records T18 local performance evidence without promoting it to an operating guarantee', () => {
  for (const value of ['1,000건', '동시 10 GET', 'p95 283ms', '1.027초', 'T18-PERF-*', '전체 주문은 14건']) assert.match(report, new RegExp(value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  assert.match(report, /실운영 성능·SLA·부하 한도를 뜻하지 않는다/);
  assert.match(report, /Chromium이 없어 아직 실측하지 못했다/);
  assert.match(report, /T18을 완료 또는 접근성 인증으로 주장하지 않는다/);
});
