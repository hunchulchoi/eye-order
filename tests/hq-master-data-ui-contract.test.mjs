import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const page = await readFile(new URL('../app/admin/master-data/page.tsx', import.meta.url), 'utf8');
const clinicsPage = await readFile(new URL('../app/admin/clinics/page.tsx', import.meta.url), 'utf8');
const productsPage = await readFile(new URL('../app/admin/products/page.tsx', import.meta.url), 'utf8');
const panel = await readFile(new URL('../app/admin/master-data/master-data-panel.tsx', import.meta.url), 'utf8');
const orderList = await readFile(new URL('../app/admin/orders/hq-order-list.tsx', import.meta.url), 'utf8');

test('protects HQ master data UI using the server session role', () => {
  assert.match(page, /await cookies\(\)/);
  assert.match(page, /session\.role !== 'HQ'/);
  for (const source of [clinicsPage, productsPage]) {
    assert.match(source, /await cookies\(\)/);
    assert.match(source, /session\.role !== 'HQ'/);
  }
});

test('separates clinic and product management entry points while preserving HQ-only APIs', () => {
  assert.match(page, /redirect\('\/admin\/clinics'\)/);
  assert.match(clinicsPage, /scope="clinics"/);
  assert.match(productsPage, /scope="products"/);
  assert.match(panel, /scope: 'clinics' \| 'products'/);
  assert.match(panel, /`\/api\/v1\/admin\/\$\{scope\}`/);
  assert.match(panel, /scope === 'clinics'/);
  assert.match(panel, /scope === 'products'/);
  assert.match(orderList, /href="\/admin\/clinics"/);
  assert.match(orderList, /href="\/admin\/products"/);
  assert.match(panel, /method: 'PATCH'/);
  assert.match(panel, /method: 'POST'/);
  assert.match(panel, /가상 거래처 추가/);
  assert.match(panel, /가상 상품 추가/);
  assert.match(panel, /saleStatus/);
  assert.match(panel, /FormData/);
  assert.match(panel, /\/image/);
  assert.match(panel, /accept="image\/jpeg,image\/png,image\/webp"/);
  assert.match(panel, /status/);
  assert.doesNotMatch(panel, /amount/i);
  assert.doesNotMatch(panel, /api\/v1\/admin\/clinics\/.*\/prices/);
});
