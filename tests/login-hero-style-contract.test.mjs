import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const css = await readFile(new URL('../app/globals.css', import.meta.url), 'utf8');
const logo = await readFile(new URL('../public/brand/noongyeol-logo.svg', import.meta.url), 'utf8');

test('keeps the teal login and hero visual treatment with global primary tokens', () => {
  assert.match(css, /:root\s*\{[\s\S]*?--primary: #0f766e/);
  assert.match(css, /main:has\(> \.home\)\s*\{[\s\S]*?rgb\(248 250 252 \/ \.84\).*?rgb\(240 253 250 \/ \.8\)/);
  assert.match(css, /:root\s*\{[\s\S]*?--primary: #0f766e[\s\S]*?--primary-hover: #115e59[\s\S]*?--focus: #0d9488/);
  assert.match(css, /\.home \.login-form input\s*\{\s*border-color: #94a3b8/);
  assert.match(css, /\.home \.login-form button\s*\{\s*box-shadow: 0 8px 22px rgb\(15 118 110 \/ \.18\)/);
  assert.match(css, /\.home \.login-message\s*\{\s*color: #9f1239/);
  assert.match(css, /\.home \.login-message\[data-state="success"\]\s*\{\s*color: #166534/);
  assert.match(logo, /stroke="#0F766E"/);
  assert.match(logo, /fill="#0D9488"/);
});
