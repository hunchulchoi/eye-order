import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const listPage = await readFile(new URL('../app/orders/page.tsx', import.meta.url), 'utf8');
const list = await readFile(new URL('../app/orders/clinic-order-list.tsx', import.meta.url), 'utf8');
const detailPage = await readFile(new URL('../app/orders/[orderId]/page.tsx', import.meta.url), 'utf8');
const detail = await readFile(new URL('../app/orders/[orderId]/clinic-order-detail.tsx', import.meta.url), 'utf8');
const lensForm = await readFile(new URL('../app/order/lens/lens-order-form.tsx', import.meta.url), 'utf8');
const solutionForm = await readFile(new URL('../app/order/solution/solution-order-form.tsx', import.meta.url), 'utf8');

test('protects clinic order pages with the server session boundary', () => {
  for (const source of [listPage, detailPage]) {
    assert.match(source, /await cookies\(\)/);
    assert.match(source, /getSession\(token\)/);
    assert.match(source, /session\.role !== 'CLINIC'/);
  }
});

test('uses only the scoped read APIs and projects order status safely', () => {
  assert.match(list, /\/api\/v1\/orders/);
  assert.match(list, /params\.set\('type', type\)/);
  assert.match(list, /params\.set\('from', from\)/);
  assert.match(list, /params\.set\('to', to\)/);
  assert.match(list, /type="date"/);
  assert.match(list, /setPage\(\(current\) => current \+ 1\)/);
  assert.match(list, /이전 20건/);
  assert.match(list, /다음 20건/);
  assert.match(list, /value="LENS"/);
  assert.match(list, /value="SUBMITTED"/);
  assert.match(list, /orderNo/);
  assert.match(detail, /\/api\/v1\/orders\/\$\{orderId\}/);
  assert.match(detail, /trackingNo/);
  assert.match(detail, /\/cancel/);
  assert.match(detail, /method: 'PATCH'/);
  assert.match(detail, /version/);
  assert.match(detail, /load\(\)/);
  assert.doesNotMatch(`${list}\n${detail}`, /price|amount/i);
  assert.match(lensForm, /href="\/orders"/);
  assert.match(solutionForm, /href="\/orders"/);
});
