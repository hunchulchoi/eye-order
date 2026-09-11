import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const catalog = await readFile(new URL('../app/api/v1/products/route.ts', import.meta.url), 'utf8');
const masterData = await readFile(new URL('../src/server/master-data.ts', import.meta.url), 'utf8');
const lensPage = await readFile(new URL('../app/order/lens/page.tsx', import.meta.url), 'utf8');
const lensForm = await readFile(new URL('../app/order/lens/lens-order-form.tsx', import.meta.url), 'utf8');
const solutionPage = await readFile(new URL('../app/order/solution/page.tsx', import.meta.url), 'utf8');
const solutionForm = await readFile(new URL('../app/order/solution/solution-order-form.tsx', import.meta.url), 'utf8');

test('exposes only active product ordering fields to an authenticated clinic', () => {
  assert.match(catalog, /requireClinic/);
  assert.match(catalog, /listOrderableProducts/);
  assert.match(masterData, /sale_status = 'ACTIVE'/);
  assert.match(masterData, /SELECT id, type, name, option_profile/);
  assert.doesNotMatch(masterData.match(/export async function listOrderableProducts[\s\S]*?(?=\nexport |$)/)?.[0] ?? '', /amount|price/i);
});

test('keeps solution ordering separate and limits its quantity to virtual BOX values', () => {
  assert.match(solutionPage, /session\.role !== 'CLINIC'/);
  assert.match(solutionForm, /\/api\/v1\/products\?type=SOLUTION/);
  assert.match(solutionForm, /\/api\/v1\/orders\/solution/);
  assert.match(solutionForm, /min="1"/);
  assert.match(solutionForm, /max="999"/);
  assert.match(solutionForm, /Idempotency-Key/);
  assert.match(solutionForm, /BOX/);
});

test('renders a clinic-scoped lens form that submits an idempotent order', () => {
  assert.match(lensPage, /session\.role !== 'CLINIC'/);
  assert.match(lensForm, /\/api\/v1\/products\?type=LENS/);
  assert.match(lensForm, /\/api\/v1\/orders\/lens/);
  assert.match(lensForm, /Idempotency-Key/);
  assert.match(lensForm, /crypto\.randomUUID/);
  assert.match(lensForm, /deliveryType/);
  assert.match(lensForm, /orderNo/);
});
