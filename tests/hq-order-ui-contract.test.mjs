import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const login = await readFile(new URL('../app/login-form.tsx', import.meta.url), 'utf8');
const page = await readFile(new URL('../app/admin/orders/page.tsx', import.meta.url), 'utf8');
const list = await readFile(new URL('../app/admin/orders/hq-order-list.tsx', import.meta.url), 'utf8');
const detailPage = await readFile(new URL('../app/admin/orders/[orderId]/page.tsx', import.meta.url), 'utf8');
const detail = await readFile(new URL('../app/admin/orders/[orderId]/hq-order-detail.tsx', import.meta.url), 'utf8');

test('routes an HQ session to a server-protected HQ order list', () => {
  assert.match(login, /window\.location\.assign\('\/admin\/orders'\)/);
  assert.match(page, /await cookies\(\)/);
  assert.match(page, /session\.role !== 'HQ'/);
});

test('keeps HQ transitions, shipment, and conflict reload inside the existing protected APIs', () => {
  assert.match(detailPage, /session\.role !== 'HQ'/);
  assert.match(detail, /\/api\/v1\/admin\/orders\/\$\{orderId\}/);
  assert.match(detail, /\/transitions/);
  assert.match(detail, /\/shipment/);
  assert.match(detail, /\/corrections/);
  assert.match(detail, /version/);
  assert.match(detail, /reasonCode/);
  assert.match(detail, /load\(\)/);
  assert.match(detail, /trackingNo/);
});

test('uses the HQ-only list API with filters and no price projection', () => {
  assert.match(list, /\/api\/v1\/admin\/orders/);
  assert.match(list, /clinicName/);
  assert.match(list, /value="SUBMITTED"/);
  assert.match(list, /placeholder="주문 상품 또는 거래처 검색"/);
  assert.match(list, /next\.set\('q', search\)/);
  assert.match(list, /next\.set\('from', from\)/);
  assert.match(list, /next\.set\('to', to\)/);
  assert.match(list, /type="date"/);
  assert.match(list, /250/);
  assert.match(list, /\/api\/v1\/admin\/search/);
  assert.match(list, /AbortController/);
  assert.match(list, /search-suggestions/);
  assert.match(list, /data-status/);
  assert.match(list, /조건에 맞는 주문이 없습니다/);
  assert.match(list, /다시 시도/);
  assert.match(list, /setReload/);
  assert.doesNotMatch(list, /price|amount/i);
});
