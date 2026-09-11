import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const baseline = await readFile(new URL('../docs/mvp-baseline.md', import.meta.url), 'utf8');
const boundary = await readFile(new URL('../docs/research/t23-extension-boundaries.md', import.meta.url), 'utf8');

test('keeps approved MVP scope separate from optional ERP, notification, and availability work', () => {
  assert.match(baseline, /t23-extension-boundaries/);
  for (const topic of ['ERP', 'SSE', '택배 API', '재고·정산', '반품·회수·부분 출고', '고가용성']) assert.match(boundary, new RegExp(topic));
  assert.match(boundary, /별도 승인/);
  assert.match(boundary, /환자·처방·주소·연락처를 보내거나/);
  assert.match(boundary, /주문 조회 API와 감사 이벤트가 계속 권위 원본/);
});
