import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const page = await readFile(new URL('../app/admin/master-data/page.tsx', import.meta.url), 'utf8');
const panel = await readFile(new URL('../app/admin/master-data/master-data-panel.tsx', import.meta.url), 'utf8');

test('protects HQ master data UI using the server session role', () => {
  assert.match(page, /await cookies\(\)/);
  assert.match(page, /session\.role !== 'HQ'/);
});

test('reads HQ-only products and clinics and manages only virtual master data', () => {
  assert.match(panel, /\/api\/v1\/admin\/clinics/);
  assert.match(panel, /\/api\/v1\/admin\/products/);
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
