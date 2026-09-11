import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const contract = await readFile(new URL('../docs/design/mvp-contract.md', import.meta.url), 'utf8');
const openapi = await readFile(new URL('../docs/api/openapi.yaml', import.meta.url), 'utf8');

test('records tenant isolation, price exclusion, snapshots, and audit requirements', () => {
  assert.match(contract, /ORDER_NOT_FOUND/);
  assert.match(contract, /가격 열 없음/);
  assert.match(contract, /product_name_snapshot/);
  assert.match(contract, /append-only/);
  assert.match(contract, /idempotency_records.*clinic_id.*key.*unique/s);
});

test('defines the approved order transitions and conflict behavior', () => {
  assert.match(contract, /SUBMITTED.*CONFIRMED.*READY.*SHIPPED/s);
  assert.match(contract, /SUBMITTED.*CANCELLED/s);
  assert.match(contract, /VERSION_CONFLICT/);
  assert.match(contract, /WHERE id = :id AND version = :version/);
});

test('keeps lens and solution fields within the internal demo baseline', () => {
  assert.match(openapi, /enum: \[8, 8.5, 9\]/);
  assert.match(openapi, /enum: \[-1, 0, 1\]/);
  assert.match(openapi, /enum: \[10, 10.5, 11\]/);
  assert.match(openapi, /enum: \[CLEAR, BLUE\]/);
  assert.match(openapi, /minimum: 1, maximum: 999/);
});
