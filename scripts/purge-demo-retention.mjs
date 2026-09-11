import pg from 'pg';

const { Pool } = pg;
const orderDays = 30;
const auditDays = 90;
if (process.env.DEMO_MODE !== 'true') throw new Error('Demo retention is blocked outside DEMO_MODE.');
if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is required for demo retention.');

// Only local/test runs may move the clock; production never accepts this switch.
const shiftedNow = process.env.DEMO_RETENTION_NOW;
if (shiftedNow && process.env.NODE_ENV === 'production') throw new Error('DEMO_RETENTION_NOW is blocked in production.');
if (shiftedNow && Number.isNaN(Date.parse(shiftedNow))) throw new Error('DEMO_RETENTION_NOW must be an ISO timestamp.');
const pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 1 });
const clock = shiftedNow ?? new Date().toISOString();

try {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const idempotency = await client.query(`DELETE FROM idempotency_records WHERE expires_at < $1`, [clock]);
    const corrections = await client.query(
      `DELETE FROM order_corrections WHERE order_id IN (
         SELECT id FROM orders WHERE submitted_at < $1::timestamptz - interval '${orderDays} days'
       )`, [clock],
    );
    await client.query(
      `DELETE FROM shipments WHERE order_id IN (
         SELECT id FROM orders WHERE submitted_at < $1::timestamptz - interval '${orderDays} days'
       )`, [clock],
    );
    await client.query(
      `DELETE FROM order_deliveries WHERE order_id IN (
         SELECT id FROM orders WHERE submitted_at < $1::timestamptz - interval '${orderDays} days'
       )`, [clock],
    );
    await client.query(
      `DELETE FROM lens_eyes WHERE order_id IN (
         SELECT id FROM orders WHERE submitted_at < $1::timestamptz - interval '${orderDays} days'
       )`, [clock],
    );
    await client.query(
      `DELETE FROM solution_details WHERE order_id IN (
         SELECT id FROM orders WHERE submitted_at < $1::timestamptz - interval '${orderDays} days'
       )`, [clock],
    );
    const orders = await client.query(`DELETE FROM orders WHERE submitted_at < $1::timestamptz - interval '${orderDays} days'`, [clock]);
    const events = await client.query(`DELETE FROM order_events WHERE created_at < $1::timestamptz - interval '${auditDays} days'`, [clock]);
    await client.query('COMMIT');
    console.log(JSON.stringify({ purged: true, clock, idempotency: idempotency.rowCount, corrections: corrections.rowCount, orders: orders.rowCount, auditEvents: events.rowCount }));
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally { client.release(); }
} finally { await pool.end(); }
