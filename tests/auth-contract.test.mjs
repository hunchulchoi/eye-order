import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const auth = await readFile(new URL('../src/server/auth.ts', import.meta.url), 'utf8');
const loginRoute = await readFile(new URL('../app/api/v1/auth/login/route.ts', import.meta.url), 'utf8');
const logoutRoute = await readFile(new URL('../app/api/v1/auth/logout/route.ts', import.meta.url), 'utf8');

test('keeps hashed sessions, rate limits, and active account/clinic checks in the server auth boundary', () => {
  assert.match(auth, /token_hash/);
  assert.match(auth, /login_attempts/);
  assert.match(auth, /MAX_LOGIN_ATTEMPTS = 5/);
  assert.match(auth, /a\.status = 'ACTIVE'/);
  assert.match(auth, /c\.status = 'ACTIVE'/);
  assert.match(auth, /assertSameOrigin/);
  assert.match(auth, /requireHq/);
  assert.match(auth, /DELETE FROM sessions WHERE account_id/);
  assert.match(auth, /issueAccount/);
  assert.match(auth, /resetPassword/);
});

test('uses Node route handlers and secure HttpOnly session cookie settings', () => {
  assert.match(loginRoute, /runtime = 'nodejs'/);
  assert.match(loginRoute, /httpOnly: true/);
  assert.match(loginRoute, /sameSite: 'lax'/);
  assert.match(logoutRoute, /maxAge: 0/);
});
