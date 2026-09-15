import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const css = await readFile(new URL('../app/globals.css', import.meta.url), 'utf8');
const tealLogo = await readFile(new URL('../public/brand/noongyeol-logo-teal.svg', import.meta.url), 'utf8');

test('restores the teal login and hero visual treatment without changing TailAdmin globals', () => {
  assert.match(css, /:root\s*\{[\s\S]*?--primary: #465fff/);
  assert.match(css, /main:has\(> \.home\)\s*\{[\s\S]*?rgb\(248 250 252 \/ \.84\).*?rgb\(240 253 250 \/ \.8\)/);
  assert.match(css, /\.home\s*\{[\s\S]*?--primary: #0f766e[\s\S]*?--primary-hover: #115e59[\s\S]*?--focus: #0d9488/);
  assert.match(css, /\.home \.login-form input\s*\{\s*border-color: #94a3b8/);
  assert.match(css, /\.home \.login-form button\s*\{\s*box-shadow: 0 8px 22px rgb\(15 118 110 \/ \.18\)/);
  assert.match(css, /\.home \.login-message\s*\{\s*color: #9f1239/);
  assert.match(css, /\.home \.login-message\[data-state="success"\]\s*\{\s*color: #166534/);
  assert.match(css, /\.site-header:has\(\+ main > \.home\) \.brand img\s*\{\s*content: url\('\/brand\/noongyeol-logo-teal\.svg'\)/);
  assert.match(tealLogo, /stroke="#0F766E"/);
  assert.match(tealLogo, /fill="#0D9488"/);
});
