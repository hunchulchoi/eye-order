import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const compose = await readFile(new URL('../compose.yaml', import.meta.url), 'utf8');
const migration = await readFile(new URL('../migrations/001_initial_schema.up.sql', import.meta.url), 'utf8');
const seed = await readFile(new URL('../scripts/seed-demo.mjs', import.meta.url), 'utf8');
const reset = await readFile(new URL('../scripts/reset-demo.mjs', import.meta.url), 'utf8');

test('uses the .env-configured shared PostgreSQL database and never purges it at bootstrap', () => {
  assert.doesNotMatch(compose, /\n  postgres:/);
  assert.doesNotMatch(compose, /\nvolumes:\n\s+postgres-data:/);
  assert.match(compose, /DATABASE_URL: \$\{DATABASE_URL:\?set-the-shared-postgres-database-url-in-\.env\}/);
  assert.match(compose, /npm run db:migrate && npm run db:seed/);
  assert.doesNotMatch(compose, /npm run db:purge/);
  assert.match(compose, /POSTGRES_NETWORK:-postgres_default/);
  assert.match(compose, /shared-postgres/);
  assert.match(compose, /NODE_ENV: production/);
});

test('uses the .env-configured shared MinIO-compatible store for demo product images only', () => {
  assert.doesNotMatch(compose, /\n  minio:/);
  assert.doesNotMatch(compose, /minio-data/);
  assert.match(compose, /S3_ENDPOINT: \$\{S3_ENDPOINT:\?set-the-shared-minio-endpoint-in-\.env\}/);
  assert.match(compose, /S3_ACCESS_KEY_ID: \$\{S3_ACCESS_KEY_ID:\?set-the-shared-minio-access-key-in-\.env\}/);
  assert.match(compose, /S3_SECRET_ACCESS_KEY: \$\{S3_SECRET_ACCESS_KEY:\?set-the-shared-minio-secret-in-\.env\}/);
  assert.match(compose, /MINIO_NETWORK:-minio_default/);
  assert.match(compose, /shared-minio/);
});

test('routes the app through Traefik with TLS and one-hour Sablier wake-up', () => {
  assert.match(compose, /TRAEFIK_NETWORK:-traefik_default/);
  assert.match(compose, /Host\(`eye-order\.devfor\.link`\)/);
  assert.match(compose, /traefik\.http\.routers\.eye-order\.tls\.certresolver: "letsencrypt"/);
  assert.match(compose, /traefik\.http\.services\.eye-order\.loadbalancer\.server\.port: "3000"/);
  assert.match(compose, /traefik\.http\.middlewares\.eye-order-sablier\.plugin\.sablier\.group: "eye-order"/);
  assert.match(compose, /sablier\.enable: "true"/);
  assert.match(compose, /sablier\.group: "eye-order"/);
});

test('uses a migration schema with the demo order constraints', () => {
  for (const table of ['clinics', 'accounts', 'products', 'orders', 'lens_eyes', 'solution_details', 'order_events', 'idempotency_records']) {
    assert.match(migration, new RegExp(`CREATE TABLE ${table}`));
  }
  assert.match(migration, /CHECK \(box_quantity BETWEEN 1 AND 999\)/);
  assert.match(migration, /CHECK \(char_length\(engraving\) <= 20\)/);
  assert.match(migration, /PRIMARY KEY \(clinic_id, key\)/);
});

test('seeds only deterministic virtual fixtures and blocks unsafe reset execution', () => {
  assert.match(seed, /clinics: 2, accounts: 4, products: 10, orders: 5/);
  assert.match(seed, /가상 안과 A/);
  assert.match(seed, /ON CONFLICT/);
  assert.match(seed, /crypto\.scryptSync/);
  assert.doesNotMatch(seed, /eye-order-demo-seed-not-a-password/);
  assert.match(reset, /NODE_ENV === 'production'/);
  assert.match(reset, /DEMO_MODE !== 'true'/);
  assert.match(reset, /timingSafeEqual/);
  assert.match(reset, /TRUNCATE TABLE/);
  assert.match(reset, /scripts\/seed-demo\.mjs/);
});
