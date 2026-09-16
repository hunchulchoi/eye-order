import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const workflow = await readFile(new URL('../src/server/order-workflow.ts', import.meta.url), 'utf8');
const adminList = await readFile(new URL('../app/api/v1/admin/orders/route.ts', import.meta.url), 'utf8');
const transition = await readFile(new URL('../app/api/v1/admin/orders/[orderId]/transitions/route.ts', import.meta.url), 'utf8');
const clinicEdit = await readFile(new URL('../app/api/v1/orders/[orderId]/route.ts', import.meta.url), 'utf8');
const cancel = await readFile(new URL('../app/api/v1/orders/[orderId]/cancel/route.ts', import.meta.url), 'utf8');
const searchRoute = await readFile(new URL('../app/api/v1/admin/search/route.ts', import.meta.url), 'utf8');
const search = await readFile(new URL('../src/server/hq-search.ts', import.meta.url), 'utf8');
const searchMigration = await readFile(new URL('../migrations/007_hq_search.up.sql', import.meta.url), 'utf8');
const hqDetail = await readFile(new URL('../app/admin/orders/[orderId]/hq-order-detail.tsx', import.meta.url), 'utf8');
const clinicDetail = await readFile(new URL('../app/orders/[orderId]/clinic-order-detail.tsx', import.meta.url), 'utf8');

test('keeps HQ search and transitions behind HQ scope and excludes prices', () => {
  assert.match(adminList, /prohibitClinicAccessToHqRoute/);
  assert.match(transition, /prohibitClinicAccessToHqRoute/);
  assert.match(workflow, /o\.type =/);
  assert.match(workflow, /o\.status =/);
  assert.match(workflow, /korean_initials/);
  assert.match(workflow, /clinicName/);
  assert.match(workflow, /productName/);
  assert.match(workflow, /SEARCH_QUERY_MINIMUM_LENGTH/);
  assert.match(workflow, /allowedPageSizes/);
  assert.match(workflow, /allowedSortFields/);
  assert.match(workflow, /hqOrderSort/);
  assert.doesNotMatch(workflow, /clinic_product_prices|amount|price/i);
});

test('keeps HQ autocomplete permission-scoped, capped, and backed by trigram indexes', () => {
  assert.match(searchRoute, /prohibitClinicAccessToHqRoute/);
  assert.match(search, /maximumResults = 10/);
  assert.match(search, /minimumCharacters = 2/);
  assert.doesNotMatch(search, /recipient|contact|address|patient|prescription/i);
  assert.match(searchMigration, /CREATE EXTENSION IF NOT EXISTS pg_trgm/);
  assert.match(searchMigration, /gin_trgm_ops/);
  assert.match(searchMigration, /orders_order_no_trgm_idx/);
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
  assert.match(clinicDetail, /cancellableStatuses\.has\(order\.status\)/);
  assert.match(clinicDetail, /\['SUBMITTED', 'CONFIRMED', 'READY'\]/);
});

test('exposes an HQ audit trail with actor, time, and the recorded change', () => {
  assert.match(workflow, /LEFT JOIN accounts a ON a\.id = e\.actor_id/);
  assert.match(workflow, /a\.login_id/);
  assert.match(workflow, /from_status AS "fromStatus"/);
  assert.match(workflow, /reason, e\.actor_role AS "actorRole"/);
  assert.match(hqDetail, /처리자:/);
  assert.match(hqDetail, /event\.fromStatus/);
  assert.match(hqDetail, /event\.reason/);
  assert.match(hqDetail, /event\.createdAt/);
});
