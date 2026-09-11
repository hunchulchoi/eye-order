import crypto from 'node:crypto';
import { spawn } from 'node:child_process';
import pg from 'pg';

if (process.env.NODE_ENV === 'production' || process.env.DEMO_MODE !== 'true') {
  throw new Error('Demo reset is blocked outside development DEMO_MODE.');
}
if (!process.env.DEMO_RESET_TOKEN || !process.env.DEMO_RESET_TOKEN_EXPECTED) {
  throw new Error('Both DEMO_RESET_TOKEN and DEMO_RESET_TOKEN_EXPECTED are required.');
}
const provided = Buffer.from(process.env.DEMO_RESET_TOKEN);
const expected = Buffer.from(process.env.DEMO_RESET_TOKEN_EXPECTED);
if (provided.length !== expected.length || !crypto.timingSafeEqual(provided, expected)) {
  throw new Error('Demo reset token is invalid.');
}
if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is required for demo reset.');

const { Pool } = pg;
const pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 1 });
try {
  await pool.query(`TRUNCATE TABLE
    order_corrections, order_events, shipments, order_deliveries, lens_eyes,
    solution_details, idempotency_records, orders, clinic_product_prices,
    accounts, products, clinics RESTART IDENTITY`);
} finally {
  await pool.end();
}

const seed = spawn(process.execPath, ['scripts/seed-demo.mjs'], { stdio: 'inherit', env: process.env });
await new Promise((resolve, reject) => seed.on('exit', (code) => (code === 0 ? resolve() : reject(new Error(`Demo seed failed: ${code}`)))));
console.log(JSON.stringify({ reset: true, scope: 'development demo data only' }));
