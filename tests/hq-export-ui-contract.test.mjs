import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const page = await readFile(new URL('../app/admin/exports/page.tsx', import.meta.url), 'utf8');
const form = await readFile(new URL('../app/admin/exports/order-export-form.tsx', import.meta.url), 'utf8');

test('protects the XLSX export surface as HQ-only', () => {
  assert.match(page, /await cookies\(\)/);
  assert.match(page, /session\.role !== 'HQ'/);
});

test('uses the audited export endpoint, shared filter fields, and a browser download', () => {
  assert.match(form, /\/api\/v1\/admin\/exports\/orders/);
  assert.match(form, /type/);
  assert.match(form, /status/);
  assert.match(form, /URL\.createObjectURL/);
  assert.match(form, /X-Export-Row-Count/);
  assert.match(form, /useSearchParams/);
  assert.match(form, /params\.set\('sort', sort\)/);
  assert.match(form, /최대 10,000/);
});
