import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const tenant = await readFile(new URL('../src/server/tenant.ts', import.meta.url), 'utf8');
test('keeps clinic identity server-derived and hides unauthorized order existence', () => {
  assert.match(tenant, /getSession\(token\)/);
  assert.match(tenant, /ORDER_NOT_FOUND/);
  assert.match(tenant, /session\.clinicId/);
  assert.match(tenant, /WHERE o\.clinic_id = \$1/);
  assert.doesNotMatch(tenant, /request\.json\(\).*clinicId/s);
});
