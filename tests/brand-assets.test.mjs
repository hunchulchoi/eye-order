import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const files = [
  new URL('../public/brand/noongyeol-logo.svg', import.meta.url),
  new URL('../public/favicon.svg', import.meta.url),
  new URL('../public/brand/noongyeol-og.svg', import.meta.url),
];

test('ships small, vector-only brand assets', async () => {
  for (const file of files) {
    const asset = await readFile(file, 'utf8');
    assert.match(asset, /<svg/);
    assert.doesNotMatch(asset, /<image|data:image|<script/i);
    assert.ok(Buffer.byteLength(asset) < 4_096, `${file.pathname} must stay below 4KB`);
  }
});

test('keeps the virtual brand mark free of product or service claims', async () => {
  const logo = await readFile(files[0], 'utf8');
  assert.doesNotMatch(logo, /ORDER DESK|CLINIC|LENS/i);
});

test('uses an eyeglass frame for the favicon instead of an eye motif', async () => {
  const favicon = await readFile(files[1], 'utf8');
  assert.match(favicon, /안경/);
  assert.match(favicon, /rx="10"/);
});

test('uses the same eyeglass mark in the Open Graph asset', async () => {
  const og = await readFile(files[2], 'utf8');
  assert.match(og, /안경테/);
  assert.match(og, /<circle/);
  assert.match(og, /stroke="#0f766e"/);
});
