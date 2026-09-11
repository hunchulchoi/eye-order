import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const report = await readFile(new URL('../docs/research/t20-operation-options.md', import.meta.url), 'utf8');

test('keeps T20 as sourced option research with customer decisions still outstanding', () => {
  for (const source of ['aws.amazon.com/lightsail/pricing', 'cloud.google.com/run/pricing', 'cloudflare.com/en-in/business-sla', 'law.go.kr']) assert.match(report, new RegExp(source));
  for (const question of ['RPO', 'RTO', '지원이 필요한 시간대', '하자 접수', '부가세·환율', '위탁·국외이전']) assert.match(report, new RegExp(question));
  assert.match(report, /가격 보장·법률 자문·운영 SLA 확정이 아니다/);
  assert.match(report, /실제 비용, 지원 또는 법적 보존을 약속하지 않는다/);
});
