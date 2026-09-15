import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const css = await readFile(new URL('../app/globals.css', import.meta.url), 'utf8');
const list = await readFile(new URL('../app/admin/orders/hq-order-list.tsx', import.meta.url), 'utf8');

test('keeps the HQ order search compact without changing its accessible search contract', () => {
  assert.match(css, /\.hq-orders \.order-filters \.order-search\s*\{\s*grid-column: auto; max-width: 360px/);
  assert.match(css, /\.hq-orders \.order-filters \.order-search input\s*\{\s*min-height: 40px/);
  assert.match(list, /<label className="order-search">주문 검색/);
  assert.match(list, /placeholder="주문 상품 또는 거래처 검색"/);
  assert.match(list, /aria-label="검색 제안"/);
});
