import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const layout = await readFile(new URL('../app/layout.tsx', import.meta.url), 'utf8');

test('keeps the demo notice in both the top banner and footer', () => {
  assert.match(layout, /데모페이지입니다\. 실제 데이터가 아닙니다\./);
  assert.match(layout, /className="demo-banner"/);
  assert.match(layout, /className="site-footer"/);
  assert.equal((layout.match(/\{demoNotice\}/g) ?? []).length, 2);
});

test('uses the optimized favicon asset from document metadata', () => {
  assert.match(layout, /icon: '\/favicon\.svg'/);
});
