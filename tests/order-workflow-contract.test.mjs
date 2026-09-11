import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const workflow = await readFile(new URL('../src/server/order-workflow.ts', import.meta.url), 'utf8');
const adminList = await readFile(new URL('../app/api/v1/admin/orders/route.ts', import.meta.url), 'utf8');
const transition = await readFile(new URL('../app/api/v1/admin/orders/[orderId]/transitions/route.ts', import.meta.url), 'utf8');
const clinicEdit = await readFile(new URL('../app/api/v1/orders/[orderId]/route.ts', import.meta.url), 'utf8');
const cancel = await readFile(new URL('../app/api/v1/orders/[orderId]/cancel/route.ts', import.meta.url), 'utf8');

test('keeps HQ search and transitions behind HQ scope and excludes prices', () => {
  assert.match(adminList, /prohibitClinicAccessToHqRoute/);
  assert.match(transition, /prohibitClinicAccessToHqRoute/);
  assert.match(workflow, /o\.type =/);
  assert.match(workflow, /o\.status =/);
  assert.match(workflow, /korean_initials/);
  assert.match(workflow, /clinicName/);
  assert.match(workflow, /productName/);
  assert.match(workflow, /SEARCH_QUERY_MINIMUM_LENGTH/);
  assert.doesNotMatch(workflow, /clinic_product_prices|amount|price/i);
});

test('uses a version-and-status conditional update plus append-only audit event', () => {
  assert.match(workflow, /WHERE id = \$1 AND version = \$2 AND status = \$3/);
  assert.match(workflow, /version = version \+ 1/);
  assert.match(workflow, /INSERT INTO order_events/);
  assert.match(workflow, /auditMetadata/);
  assert.match(workflow, /VERSION_CONFLICT/);
  assert.match(workflow, /INVALID_TRANSITION/);
});

test('allows only approved pre-shipment transitions and safe cancellation reasons', () => {
  assert.match(workflow, /SUBMITTED: new Set\(\['CONFIRMED', 'CANCELLED'\]\)/);
  assert.match(workflow, /CONFIRMED: new Set\(\['READY', 'CANCELLED'\]\)/);
  assert.match(workflow, /READY: new Set\(\['CANCELLED'\]\)/);
  assert.match(workflow, /CANCEL_REASON_CODES/);
});

test('limits clinic modification and cancellation to its own submitted orders', () => {
  assert.match(clinicEdit, /requireClinic/);
  assert.match(cancel, /requireClinic/);
  assert.match(workflow, /clinic_id = \$2/);
  assert.match(workflow, /status = 'SUBMITTED'/);
  assert.match(cancel, /cancelClinicOrder/);
  assert.match(workflow, /!Number\.isInteger\(body\.version\)/);
});
