import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const evidence = await readFile(new URL('../docs/verification/t09-privacy-retention.md', import.meta.url), 'utf8');

test('records T09 privacy projections, demo-only retention, and safety blocks without overstating policy', () => {
  for (const value of ['연락처·주소·메모·가격', '요청 본문·주소·이름·연락처·자유 메모', '주문 원문 30일', '비식별 감사 이벤트 90일', '법적 보존 기간이나 운영 정책의 확정이 아니며', 'Demo retention is blocked outside DEMO_MODE.', 'DEMO_RETENTION_NOW is blocked in production.', 't17-regression.md', '84/84']) {
    assert.match(evidence, new RegExp(value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  }
});
