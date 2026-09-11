import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const source = await readFile(new URL('../src/server/order-export.ts', import.meta.url), 'utf8');
const route = await readFile(new URL('../app/api/v1/admin/exports/orders/route.ts', import.meta.url), 'utf8');

test('creates HQ-only temporary XLSX with separate lens and solution sheets', () => {
  assert.match(route, /prohibitClinicAccessToHqRoute/);
  assert.match(route, /assertSameOrigin/);
  assert.match(source, /addWorksheet\('렌즈'\)/);
  assert.match(source, /addWorksheet\('용액'\)/);
  assert.match(source, /MAX_ROWS = 10_000/);
  assert.match(source, /EXPORT_LIMIT_EXCEEDED/);
});

test('uses formula escaping, text tracking values, shared filters, and export audit records', () => {
  assert.match(source, /escapeSpreadsheetFormula/);
  assert.match(source, /trackingNo/);
  assert.match(source, /INSERT INTO export_audits/);
  assert.match(source, /hqOrderScope/);
  assert.match(source, /hqOrderSort/);
  assert.match(source, /filters jsonb|filters, row_count/);
  assert.doesNotMatch(source, /clinic_product_prices|amount|price/i);
});
