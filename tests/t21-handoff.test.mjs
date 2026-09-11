import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const handoff = await readFile(new URL('../docs/handoff/t21-demo-handoff.md', import.meta.url), 'utf8');

test('keeps the handoff demo scoped to virtual data and traces each MVP area to evidence', () => {
  for (const step of ['거래처 A', '본사', '거래처 B', 'Excel', '멱등키']) assert.match(handoff, new RegExp(step));
  for (const requirement of ['FR-01/02', 'FR-03/04', 'FR-05/10', 'FR-06/07', 'FR-08', 'FR-09', 'FR-11/12']) assert.match(handoff, new RegExp(requirement));
  assert.match(handoff, /고객 납품\/운영 준비 완료 아님/);
  assert.match(handoff, /데이터 볼륨 초기화 승인 대기/);
  assert.match(handoff, /T18 반응형·성능/);
  assert.match(handoff, /T19 백업·복구/);
  assert.match(handoff, /운영 성능·SLA 주장이 아니다/);
  assert.match(handoff, /SLA는 기본 MVP에 없음/);
});
