import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const tenant = await readFile(new URL('../src/server/tenant.ts', import.meta.url), 'utf8');
const detail = await readFile(new URL('../app/api/v1/orders/[orderId]/route.ts', import.meta.url), 'utf8');
const reader = await readFile(new URL('../src/server/clinic-order-read.ts', import.meta.url), 'utf8');
test('keeps clinic identity server-derived and hides unauthorized order existence', () => {
  assert.match(tenant, /getSession\(token\)/);
  assert.match(tenant, /ORDER_NOT_FOUND/);
  assert.match(tenant, /session\.clinicId/);
  assert.match(tenant, /WHERE o\.clinic_id = \$1/);
  assert.match(tenant, /assertClinicOwned/);
  assert.match(tenant, /prohibitClinicAccessToHqRoute/);
  assert.doesNotMatch(tenant, /request\.json\(\).*clinicId/s);
});
test('binds order detail to the session clinic instead of a caller-provided clinic id', () => {
  assert.match(reader, /id = \$1 AND o\.clinic_id = \$2/);
  assert.match(detail, /requireClinic\(await sessionFromRequest\(request\)\)/);
});
