import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const privacy = await readFile(new URL('../src/server/privacy.ts', import.meta.url), 'utf8');
const purge = await readFile(new URL('../scripts/purge-demo-retention.mjs', import.meta.url), 'utf8');
const migration = await readFile(new URL('../migrations/003_retention_audit_anonymization.up.sql', import.meta.url), 'utf8');
const seed = await readFile(new URL('../scripts/seed-demo.mjs', import.meta.url), 'utf8');
const list = await readFile(new URL('../app/api/v1/orders/route.ts', import.meta.url), 'utf8');

test('keeps list projections free of delivery and customer fields and defines reusable masking', () => {
  assert.match(privacy, /maskDisplayName/);
  assert.match(privacy, /maskContact/);
  assert.match(privacy, /Request bodies, addresses, names, contacts and free-text memos must never enter an audit event/);
  assert.doesNotMatch(list, /customer_name|recipient|contact|address|memo/i);
});

test('executes demo-only retention with a local time-shift seam and safe audit anonymization', () => {
  assert.match(purge, /DEMO_MODE !== 'true'/);
  assert.match(purge, /DEMO_RETENTION_NOW/);
  assert.match(purge, /NODE_ENV === 'production'/);
  assert.match(purge, /interval '\$\{orderDays\} days'/);
  assert.match(purge, /interval '\$\{auditDays\} days'/);
  assert.match(purge, /DELETE FROM orders/);
  assert.match(purge, /DELETE FROM order_events/);
  assert.match(migration, /ALTER COLUMN order_id DROP NOT NULL/);
  assert.match(migration, /ON DELETE SET NULL/);
});

test('uses virtual-only fixture text rather than real personal records', () => {
  assert.match(seed, /가상 수령인/);
  assert.match(seed, /가상 주문 데이터입니다/);
  assert.doesNotMatch(seed, /실제|주민|처방전/);
});
