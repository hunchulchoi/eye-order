import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const page = await readFile(new URL('../app/page.tsx', import.meta.url), 'utf8');
const form = await readFile(new URL('../app/login-form.tsx', import.meta.url), 'utf8');
const orderPage = await readFile(new URL('../app/order/page.tsx', import.meta.url), 'utf8');
const chooser = await readFile(new URL('../app/order/order-type-chooser.tsx', import.meta.url), 'utf8');

test('provides a real, clearly virtual login entry point', () => {
  assert.match(page, /LoginForm/);
  assert.match(page, /실제 환자 정보나 처방 판단에는 사용하지 않습니다/);
  assert.match(form, /type="password"/);
  assert.match(form, /autoComplete="current-password"/);
  assert.match(form, /aria-live="polite"/);
  assert.match(form, /data-state=/);
  assert.match(form, /로그인 정보를 확인해 주세요/);
});

test('submits only credentials to the existing session endpoint and exposes loading state', () => {
  assert.match(form, /fetch\('\/api\/v1\/auth\/login'/);
  assert.match(form, /credentials: 'same-origin'/);
  assert.match(form, /loginId, password/);
  assert.match(form, /로그인 중/);
  assert.match(form, /disabled=\{isSubmitting\}/);
  assert.match(form, /window\.location\.assign\('\/order'\)/);
});

test('keeps the order-type chooser server-authenticated and clinic-only', () => {
  assert.match(orderPage, /await cookies\(\)/);
  assert.match(orderPage, /sessionCookieName\(\)/);
  assert.match(orderPage, /getSession\(token\)/);
  assert.match(orderPage, /session\.role !== 'CLINIC'/);
  assert.match(chooser, /렌즈 주문/);
  assert.match(chooser, /용액 주문/);
  assert.match(chooser, /aria-pressed/);
});
