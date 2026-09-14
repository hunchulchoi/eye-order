import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const css = await readFile(new URL('../app/globals.css', import.meta.url), 'utf8');
const report = await readFile(new URL('../docs/verification/t26-theme-accessibility.md', import.meta.url), 'utf8');

test('keeps the TailAdmin semantic tokens and keyboard focus contract', () => {
  for (const token of ['--bg: #f9fafb', '--surface: #ffffff', '--text: #101828', '--muted: #475467', '--border: #e4e7ec', '--primary: #465fff', '--primary-hover: #3641f5', '--focus: #465fff', '--success: #067647', '--warning: #b54708', '--danger: #d92d20']) assert.match(css, new RegExp(token));
  assert.match(css, /:where\(a, button, input, select, textarea\):focus-visible/);
  assert.match(css, /@media \(max-width: 480px\)/);
  assert.match(css, /@media \(max-width: 640px\)/);
  assert.match(css, /position: sticky/);
  assert.match(report, /TailAdmin/);
  assert.match(report, /#465FFF/i);
  assert.match(report, /360px/);
  assert.match(report, /430px/);
  assert.match(report, /1280px/);
});
