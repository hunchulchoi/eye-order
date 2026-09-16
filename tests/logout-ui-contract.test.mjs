import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const layout = await readFile(new URL('../app/layout.tsx', import.meta.url), 'utf8');
const button = await readFile(new URL('../app/logout-button.tsx', import.meta.url), 'utf8');
const css = await readFile(new URL('../app/globals.css', import.meta.url), 'utf8');

test('shows a logout control only when the server sees a session cookie', () => {
  assert.match(layout, /cookies\(\)\)\.has\(sessionCookieName\(\)\)/);
  assert.match(layout, /<LogoutButton hasSession=\{hasSession\}/);
  assert.match(button, /if \(!hasSession\) return null/);
});

test('uses the existing same-origin logout endpoint before returning to login', () => {
  assert.match(button, /fetch\('\/api\/v1\/auth\/logout'/);
  assert.match(button, /method: 'POST'/);
  assert.match(button, /credentials: 'same-origin'/);
  assert.match(button, /window\.location\.assign\('\/'\)/);
  assert.match(css, /\.logout-button/);
});
