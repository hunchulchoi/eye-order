import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const css = await readFile(new URL('../app/globals.css', import.meta.url), 'utf8');
const report = await readFile(new URL('../docs/verification/t26-theme-accessibility.md', import.meta.url), 'utf8');

test('keeps the Clinical Slate + Teal semantic tokens and keyboard focus contract', () => {
  for (const token of ['--bg: #f8fafc', '--surface: #ffffff', '--text: #0f172a', '--muted: #475569', '--border: #e2e8f0', '--primary: #0f766e', '--primary-hover: #115e59', '--focus: #0d9488', '--success: #15803d', '--warning: #b45309', '--danger: #be123c']) assert.match(css, new RegExp(token));
  assert.match(css, /:where\(a, button, input, select, textarea\):focus-visible/);
  assert.match(css, /@media \(max-width: 480px\)/);
  assert.match(css, /@media \(max-width: 640px\)/);
  assert.match(css, /position: sticky/);
  assert.match(report, /360px/);
  assert.match(report, /430px/);
  assert.match(report, /1280px/);
});
