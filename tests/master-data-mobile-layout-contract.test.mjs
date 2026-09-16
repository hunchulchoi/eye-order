import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const css = await readFile(new URL('../app/globals.css', import.meta.url), 'utf8');

test('keeps master-data columns and table wrappers inside a 390px viewport', () => {
  assert.match(css, /\.master-data\s*\{[^}]*overflow-x: clip/);
  assert.match(css, /\.master-columns, \.master-columns > section\s*\{\s*min-width: 0/);
  assert.match(css, /\.master-data \.data-table\s*\{\s*max-width: 100%/);
});
