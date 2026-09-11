import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const page = await readFile(new URL('../app/page.tsx', import.meta.url), 'utf8');
const form = await readFile(new URL('../app/login-form.tsx', import.meta.url), 'utf8');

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
});
