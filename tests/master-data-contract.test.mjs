import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const master = await readFile(new URL('../src/server/master-data.ts', import.meta.url), 'utf8');
const clinicsRoute = await readFile(new URL('../app/api/v1/admin/clinics/route.ts', import.meta.url), 'utf8');
const clinicRoute = await readFile(new URL('../app/api/v1/admin/clinics/[clinicId]/route.ts', import.meta.url), 'utf8');
const pricesRoute = await readFile(new URL('../app/api/v1/admin/clinics/[clinicId]/prices/route.ts', import.meta.url), 'utf8');
const productsRoute = await readFile(new URL('../app/api/v1/admin/products/route.ts', import.meta.url), 'utf8');
const productRoute = await readFile(new URL('../app/api/v1/admin/products/[productId]/route.ts', import.meta.url), 'utf8');
const productImageRoute = await readFile(new URL('../app/api/v1/admin/products/[productId]/image/route.ts', import.meta.url), 'utf8');
const productImage = await readFile(new URL('../src/server/product-images.ts', import.meta.url), 'utf8');

test('keeps master data and recorded prices inside the HQ server boundary', () => {
  for (const source of [clinicsRoute, clinicRoute, pricesRoute, productsRoute, productRoute]) {
    assert.match(source, /runtime = 'nodejs'/);
    assert.match(source, /prohibitClinicAccessToHqRoute/);
  }
  for (const source of [clinicsRoute, clinicRoute, pricesRoute, productsRoute, productRoute]) {
    if (source.includes('POST') || source.includes('PATCH') || source.includes('PUT') || source.includes('DELETE')) assert.match(source, /assertSameOrigin/);
  }
});

test('blocks deletion of master data that has history and keeps price out of order projections', () => {
  assert.match(master, /NOT EXISTS \(SELECT 1 FROM orders o WHERE o\.clinic_id = c\.id\)/);
  assert.match(master, /NOT EXISTS \(SELECT 1 FROM orders o WHERE o\.product_id = p\.id\)/);
  assert.match(master, /NOT EXISTS \(SELECT 1 FROM clinic_product_prices cp WHERE cp\.product_id = p\.id\)/);
  assert.match(master, /HISTORY_EXISTS/);
  assert.match(master, /sale_status AS "saleStatus"/);
  assert.match(master, /ON CONFLICT \(clinic_id, product_id\) DO UPDATE/);
  assert.match(master, /sale_status = 'ACTIVE'/);
  assert.match(master, /requireActiveProductForOrder/);
  assert.match(master, /FOR SHARE/);
});

test('uses a distinct HQ-only clinic price endpoint and does not put price in product endpoints', () => {
  assert.match(pricesRoute, /recordClinicPrice/);
  assert.match(pricesRoute, /session\.accountId/);
  assert.doesNotMatch(productsRoute, /amount|price/i);
  assert.doesNotMatch(productRoute, /amount|price/i);
});

test('keeps product image uploads inside the HQ boundary and serves them only to authenticated sessions', () => {
  assert.match(productImageRoute, /assertSameOrigin/);
  assert.match(productImageRoute, /prohibitClinicAccessToHqRoute/);
  assert.match(productImageRoute, /putProductImage/);
  assert.match(productImage, /image\/jpeg/);
  assert.match(productImage, /image\/png/);
  assert.match(productImage, /image\/webp/);
  assert.match(productImage, /products\/\$\{productId\}\/thumbnail/);
  assert.match(productImage, /S3_SECRET_ACCESS_KEY/);
  assert.doesNotMatch(productImage, /NEXT_PUBLIC_/);
});
