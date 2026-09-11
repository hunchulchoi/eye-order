import 'server-only';

import { databasePool } from './database';
import type { PoolClient } from 'pg';

export type ClinicInput = { code: string; name: string };
export type ProductInput = { type: 'LENS' | 'SOLUTION'; name: string; optionProfile?: unknown };
const statusValues = new Set(['ACTIVE', 'SUSPENDED']);

function requiredText(value: unknown, maximum: number) {
  if (typeof value !== 'string' || !value.trim() || value.trim().length > maximum) throw new Error('VALIDATION_ERROR');
  return value.trim();
}

function optionalJson(value: unknown) {
  if (value === undefined) return undefined;
  if (!value || Array.isArray(value) || typeof value !== 'object') throw new Error('VALIDATION_ERROR');
  return value;
}

export async function listClinics() {
  return (await databasePool().query(
    `SELECT id, code, name, status, created_at AS "createdAt", updated_at AS "updatedAt"
     FROM clinics ORDER BY code ASC`,
  )).rows;
}

export async function createClinic(input: ClinicInput) {
  const code = requiredText(input.code, 40).toUpperCase();
  const name = requiredText(input.name, 100);
  return (await databasePool().query(
    `INSERT INTO clinics (code, name, status) VALUES ($1, $2, 'ACTIVE')
     RETURNING id, code, name, status, created_at AS "createdAt", updated_at AS "updatedAt"`, [code, name],
  )).rows[0];
}

export async function updateClinic(clinicId: string, input: { code?: unknown; name?: unknown; status?: unknown }) {
  const current = (await databasePool().query('SELECT id FROM clinics WHERE id = $1', [clinicId])).rows[0];
  if (!current) throw new Error('NOT_FOUND');
  const fields: string[] = [];
  const values: unknown[] = [];
  if (input.code !== undefined) { values.push(requiredText(input.code, 40).toUpperCase()); fields.push(`code = $${values.length}`); }
  if (input.name !== undefined) { values.push(requiredText(input.name, 100)); fields.push(`name = $${values.length}`); }
  if (input.status !== undefined) {
    if (typeof input.status !== 'string' || !statusValues.has(input.status)) throw new Error('VALIDATION_ERROR');
    values.push(input.status); fields.push(`status = $${values.length}`);
  }
  if (!fields.length) throw new Error('VALIDATION_ERROR');
  values.push(clinicId);
  return (await databasePool().query(
    `UPDATE clinics SET ${fields.join(', ')}, updated_at = now() WHERE id = $${values.length}
     RETURNING id, code, name, status, created_at AS "createdAt", updated_at AS "updatedAt"`, values,
  )).rows[0];
}

export async function deleteClinic(clinicId: string) {
  const result = await databasePool().query(
    `DELETE FROM clinics c WHERE c.id = $1
       AND NOT EXISTS (SELECT 1 FROM orders o WHERE o.clinic_id = c.id)
       AND NOT EXISTS (SELECT 1 FROM accounts a WHERE a.clinic_id = c.id)
       AND NOT EXISTS (SELECT 1 FROM clinic_product_prices p WHERE p.clinic_id = c.id)`, [clinicId],
  );
  if (result.rowCount === 1) return;
  const exists = await databasePool().query('SELECT 1 FROM clinics WHERE id = $1', [clinicId]);
  throw new Error(exists.rowCount ? 'HISTORY_EXISTS' : 'NOT_FOUND');
}

export async function listProducts() {
  return (await databasePool().query(
    `SELECT id, type, name, sale_status AS "saleStatus", option_profile AS "optionProfile", image_key AS "imageKey",
            created_at AS "createdAt", updated_at AS "updatedAt"
     FROM products ORDER BY type ASC, name ASC`,
  )).rows;
}

/** Clinic ordering catalog: active products only, deliberately without price fields. */
export async function listOrderableProducts(type: 'LENS' | 'SOLUTION') {
  return (await databasePool().query(
    `SELECT id, type, name, option_profile AS "optionProfile", image_key AS "imageKey"
     FROM products WHERE type = $1 AND sale_status = 'ACTIVE' ORDER BY name ASC`, [type],
  )).rows;
}

export async function createProduct(input: ProductInput) {
  if (!['LENS', 'SOLUTION'].includes(input.type)) throw new Error('VALIDATION_ERROR');
  const name = requiredText(input.name, 120);
  const optionProfile = optionalJson(input.optionProfile) ?? {};
  return (await databasePool().query(
    `INSERT INTO products (type, name, sale_status, option_profile) VALUES ($1, $2, 'ACTIVE', $3::jsonb)
     RETURNING id, type, name, sale_status AS "saleStatus", option_profile AS "optionProfile",
       created_at AS "createdAt", updated_at AS "updatedAt"`, [input.type, name, JSON.stringify(optionProfile)],
  )).rows[0];
}

export async function updateProduct(productId: string, input: { name?: unknown; saleStatus?: unknown; optionProfile?: unknown }) {
  const current = (await databasePool().query('SELECT id FROM products WHERE id = $1', [productId])).rows[0];
  if (!current) throw new Error('NOT_FOUND');
  const fields: string[] = [];
  const values: unknown[] = [];
  if (input.name !== undefined) { values.push(requiredText(input.name, 120)); fields.push(`name = $${values.length}`); }
  if (input.saleStatus !== undefined) {
    if (typeof input.saleStatus !== 'string' || !statusValues.has(input.saleStatus)) throw new Error('VALIDATION_ERROR');
    values.push(input.saleStatus); fields.push(`sale_status = $${values.length}`);
  }
  if (input.optionProfile !== undefined) { values.push(JSON.stringify(optionalJson(input.optionProfile))); fields.push(`option_profile = $${values.length}::jsonb`); }
  if (!fields.length) throw new Error('VALIDATION_ERROR');
  values.push(productId);
  return (await databasePool().query(
    `UPDATE products SET ${fields.join(', ')}, updated_at = now() WHERE id = $${values.length}
     RETURNING id, type, name, sale_status AS "saleStatus", option_profile AS "optionProfile",
       created_at AS "createdAt", updated_at AS "updatedAt"`, values,
  )).rows[0];
}

export async function deleteProduct(productId: string) {
  const result = await databasePool().query(
    `DELETE FROM products p WHERE p.id = $1
       AND NOT EXISTS (SELECT 1 FROM orders o WHERE o.product_id = p.id)
       AND NOT EXISTS (SELECT 1 FROM clinic_product_prices cp WHERE cp.product_id = p.id)`, [productId],
  );
  if (result.rowCount === 1) return;
  const exists = await databasePool().query('SELECT 1 FROM products WHERE id = $1', [productId]);
  throw new Error(exists.rowCount ? 'HISTORY_EXISTS' : 'NOT_FOUND');
}

/**
 * Shared order-creation guard. The caller must run this inside the same
 * transaction that inserts the order, so a suspended product can never start
 * a new order while preserving all old product snapshots.
 */
export async function requireActiveProductForOrder(client: PoolClient, productId: string, type: 'LENS' | 'SOLUTION') {
  const result = await client.query<{ name: string }>(
    `SELECT name FROM products
     WHERE id = $1 AND type = $2 AND sale_status = 'ACTIVE'
     FOR SHARE`, [productId, type],
  );
  if (!result.rows[0]) throw new Error('PRODUCT_NOT_ORDERABLE');
  return result.rows[0];
}

export async function listClinicPrices(clinicId: string) {
  return (await databasePool().query(
    `SELECT p.product_id AS "productId", pr.name AS "productName", p.amount::text AS amount,
            p.updated_at AS "updatedAt"
     FROM clinic_product_prices p JOIN products pr ON pr.id = p.product_id
     WHERE p.clinic_id = $1 ORDER BY pr.type, pr.name`, [clinicId],
  )).rows;
}

export async function recordClinicPrice(clinicId: string, productId: unknown, amount: unknown, actorId: string) {
  if (typeof productId !== 'string' || typeof amount !== 'number' || !Number.isFinite(amount) || amount < 0 || amount > 9999999999.99) throw new Error('VALIDATION_ERROR');
  const clinic = await databasePool().query('SELECT 1 FROM clinics WHERE id = $1', [clinicId]);
  const product = await databasePool().query('SELECT 1 FROM products WHERE id = $1', [productId]);
  if (!clinic.rowCount || !product.rowCount) throw new Error('NOT_FOUND');
  return (await databasePool().query(
    `INSERT INTO clinic_product_prices (clinic_id, product_id, amount, updated_by)
     VALUES ($1, $2, $3, $4)
     ON CONFLICT (clinic_id, product_id) DO UPDATE SET amount = EXCLUDED.amount, updated_by = EXCLUDED.updated_by, updated_at = now()
     RETURNING product_id AS "productId", amount::text AS amount, updated_at AS "updatedAt"`, [clinicId, productId, amount, actorId],
  )).rows[0];
}
