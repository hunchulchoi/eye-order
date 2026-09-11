import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const auth = await readFile(new URL('../src/server/auth.ts', import.meta.url), 'utf8');
const route = await readFile(new URL('../app/api/v1/admin/accounts/route.ts', import.meta.url), 'utf8');
const page = await readFile(new URL('../app/admin/accounts/page.tsx', import.meta.url), 'utf8');
const panel = await readFile(new URL('../app/admin/accounts/account-panel.tsx', import.meta.url), 'utf8');

test('lists only non-secret account attributes behind HQ authorization', () => {
  assert.match(auth, /listHqAccounts/);
  assert.match(auth, /SELECT a\.id, a\.login_id/);
  assert.doesNotMatch(auth.match(/export async function listHqAccounts[\s\S]*?(?=\nexport |$)/)?.[0] ?? '', /password_hash/);
  assert.match(route, /GET/);
  assert.match(page, /session\.role !== 'HQ'/);
});

test('allows a HQ operator to issue or suspend virtual accounts without exposing passwords', () => {
  assert.match(panel, /\/api\/v1\/admin\/accounts/);
  assert.match(panel, /\/suspend/);
  assert.match(panel, /type="password"/);
  assert.match(panel, /role/);
  assert.doesNotMatch(panel, /password_hash/);
});
