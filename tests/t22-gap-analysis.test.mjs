import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const customerPackage = await readFile(new URL('../docs/customer-simulations/t22-fictitious-customer-package.md', import.meta.url), 'utf8');
const analysis = await readFile(new URL('../docs/analysis/t22-mvp-gap-analysis.md', import.meta.url), 'utf8');

test('keeps the T22 customer package explicitly fictional and free of actual-data claims', () => {
  assert.match(customerPackage, /가상 예시 · 실제 고객 제공 자료 아님/);
  assert.match(customerPackage, /실제 계정, 환자, 처방, 연락처, 주소, 가격, API 키를 받거나 기록하지 않는다/);
  assert.match(customerPackage, /실제 SKU·가격·이미지 없음/);
});

test('maps fictional customer inputs to reuse, change, add scope, and explicit approval decisions', () => {
  for (const value of ['재사용', '변경', '추가 범위 후보', '실제 수치 견적이나 완료일은 산정하지 않는다', '실제 고객 전환 전 승인 목록', 'T23 확장 경계', '실제 고객 요구사항·견적·일정 확정 아님']) assert.match(analysis, new RegExp(value));
  assert.match(analysis, /가상 고객 자료 패키지/);
});
