import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const report = await readFile(new URL('../docs/verification/t19-local-backup-recovery.md', import.meta.url), 'utf8');

test('records an isolated local T19 recovery execution without making an operating guarantee', () => {
  for (const proof of ['42,702 bytes', 'eye_order_restore_t19_20260911', 'orders`, `accounts`, `order_events`', '대표 주문 상태/송장 요약 일치', '원본 Compose DB, 원본 볼륨, 원본 백업은 삭제하거나 덮어쓰지 않았다']) assert.match(report, new RegExp(proof.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  assert.match(report, /RTO 또는 운영 복구 약속이 아니다/);
  assert.match(report, /자동 삭제하지 않고 조사용으로 유지/);
  assert.match(report, /공개 서버 백업·24시간 대응을 구성하거나 보장하지 않는다/);
});
