import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const page = await readFile(new URL('../app/admin/prices/page.tsx', import.meta.url), 'utf8');
const panel = await readFile(new URL('../app/admin/prices/clinic-price-panel.tsx', import.meta.url), 'utf8');

test('protects price records behind the HQ server session', () => {
  assert.match(page, /await cookies\(\)/);
  assert.match(page, /session\.role !== 'HQ'/);
});

test('keeps clinic price reads and writes on the distinct HQ endpoint', () => {
  assert.match(panel, /\/api\/v1\/admin\/clinics\/\$\{clinicId\}\/prices/);
  assert.match(panel, /method: 'PUT'/);
  assert.match(panel, /productId/);
  assert.match(panel, /amount/);
  assert.match(panel, /기록용 단가/);
});
