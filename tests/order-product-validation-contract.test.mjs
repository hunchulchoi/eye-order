import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const lens = await readFile(new URL('../app/order/lens/lens-order-form.tsx', import.meta.url), 'utf8');
const solution = await readFile(new URL('../app/order/solution/solution-order-form.tsx', import.meta.url), 'utf8');

test('stops unselected product submissions and focuses the Korean field error', () => {
  for (const form of [lens, solution]) {
    assert.match(form, /const productSelect = useRef<HTMLSelectElement>\(null\)/);
    assert.match(form, /if \(!productId\) \{/);
    assert.match(form, /상품을 선택해 주세요/);
    assert.match(form, /productSelect\.current\?\.focus\(\)/);
    assert.match(form, /aria-invalid=\{Boolean\(productError\)\}/);
    assert.match(form, /onChange=\{\(event\) => \{ setProductId\(event\.target\.value\); setProductError\(''\); \}\}/);
  }
});
