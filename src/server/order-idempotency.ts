import 'server-only';

import { createHash } from 'node:crypto';
import type { PoolClient } from 'pg';
import { withTransaction } from './database';

export type OrderReceipt = { id: string; orderNo: string; status: string; submittedAt: string };

function canonical(value: unknown): string {
  if (value === null || typeof value !== 'object') return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map(canonical).join(',')}]`;
  const record = value as Record<string, unknown>;
  return `{${Object.keys(record).sort().map((key) => `${JSON.stringify(key)}:${canonical(record[key])}`).join(',')}}`;
}

export function digestOrderPayload(value: unknown) {
  return createHash('sha256').update(canonical(value)).digest('hex');
}

async function existingReceipt(client: PoolClient, orderId: string): Promise<OrderReceipt> {
  const result = await client.query<OrderReceipt>(
    `SELECT id, order_no AS "orderNo", status, submitted_at AS "submittedAt" FROM orders WHERE id = $1`, [orderId],
  );
  if (!result.rows[0]) throw new Error('IDEMPOTENCY_INCOMPLETE');
  return result.rows[0];
}

export async function createIdempotentOrder(
  clinicId: string,
  key: string,
  payload: unknown,
  create: (client: PoolClient) => Promise<OrderReceipt>,
) {
  const normalizedKey = key.trim();
  if (!normalizedKey || normalizedKey.length > 128) throw new Error('IDEMPOTENCY_KEY_REQUIRED');
  const digest = digestOrderPayload(payload);
  return withTransaction(async (client) => {
    // Expiry is enforced here as well as by the scheduled purge, so a stale key
    // never blocks a new request if bootstrap has not run recently.
    await client.query('DELETE FROM idempotency_records WHERE clinic_id = $1 AND key = $2 AND expires_at <= now()', [clinicId, normalizedKey]);
    const claim = await client.query(
      `INSERT INTO idempotency_records (clinic_id, key, request_digest, expires_at)
       VALUES ($1, $2, $3, now() + interval '24 hours')
       ON CONFLICT (clinic_id, key) DO NOTHING
       RETURNING key`, [clinicId, normalizedKey, digest],
    );
    if (claim.rowCount === 0) {
      const existing = await client.query<{ request_digest: string; result_reference: string | null }>(
        'SELECT request_digest, result_reference FROM idempotency_records WHERE clinic_id = $1 AND key = $2 FOR SHARE', [clinicId, normalizedKey],
      );
      const record = existing.rows[0];
      if (!record || record.request_digest !== digest) throw new Error('IDEMPOTENCY_CONFLICT');
      if (!record.result_reference) throw new Error('IDEMPOTENCY_INCOMPLETE');
      return existingReceipt(client, record.result_reference);
    }
    const receipt = await create(client);
    await client.query(
      'UPDATE idempotency_records SET result_reference = $3 WHERE clinic_id = $1 AND key = $2', [clinicId, normalizedKey, receipt.id],
    );
    return receipt;
  });
}
