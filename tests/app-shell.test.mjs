import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const layout = await readFile(new URL('../app/layout.tsx', import.meta.url), 'utf8');
const documentPages = await Promise.all([
  'app/page.tsx', 'app/order/page.tsx', 'app/order/lens/page.tsx', 'app/order/solution/page.tsx', 'app/orders/page.tsx', 'app/orders/[orderId]/page.tsx',
  'app/admin/orders/page.tsx', 'app/admin/orders/[orderId]/page.tsx', 'app/admin/master-data/page.tsx', 'app/admin/clinics/page.tsx', 'app/admin/products/page.tsx', 'app/admin/accounts/page.tsx', 'app/admin/prices/page.tsx', 'app/admin/exports/page.tsx',
].map((path) => readFile(new URL(`../${path}`, import.meta.url), 'utf8')));

test('keeps the demo notice in both the top banner and footer', () => {
  assert.match(
    layout,
    /본 페이지는 서비스 체험 및 테스트를 목적으로 제공되며, 화면의 데이터는 가상의 내용이오니 이용에 참고 부탁드립니다/,
  );
  assert.match(layout, /className="demo-banner"/);
  assert.match(layout, /className="site-footer"/);
  assert.equal((layout.match(/\{demoNotice\}/g) ?? []).length, 2);
});

test('uses the optimized favicon asset from document metadata', () => {
  assert.match(layout, /icon: '\/favicon\.svg'/);
});

test('gives every document page a descriptive title, description, and Open Graph URL', () => {
  assert.match(layout, /metadataBase: new URL\(process\.env\.SITE_URL/);
  assert.match(layout, /images: \[\{ url: '\/brand\/noongyeol-og\.svg'/);
  for (const page of documentPages) {
    assert.match(page, /export const metadata: Metadata/);
    assert.match(page, /title:/);
    assert.match(page, /description:/);
    assert.match(page, /openGraph: \{[^}]*url:/);
  }
});
