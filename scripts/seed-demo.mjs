import crypto from 'node:crypto';
import pg from 'pg';

const { Pool } = pg;
const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) throw new Error('DATABASE_URL is required for the demo seed.');

const ids = {
  clinicA: '00000000-0000-4000-8000-0000000000a1',
  clinicB: '00000000-0000-4000-8000-0000000000b1',
  hq: '00000000-0000-4000-8000-0000000000h1'.replace('h', '1'),
  accountA: '00000000-0000-4000-8000-0000000000a2',
  accountB: '00000000-0000-4000-8000-0000000000b2',
  accountSuspended: '00000000-0000-4000-8000-0000000000b3',
  lens1: '00000000-0000-4000-8000-000000000101',
  solution1: '00000000-0000-4000-8000-000000000201',
};

const demoSeedPassword = process.env.DEMO_SEED_PASSWORD;
if (!demoSeedPassword || demoSeedPassword.length < 12) {
  throw new Error('DEMO_SEED_PASSWORD must be a local secret of at least 12 characters.');
}
const demoPasswordSalt = crypto.randomBytes(16);
const demoPasswordHash = `scrypt$${demoPasswordSalt.toString('base64url')}$${crypto.scryptSync(demoSeedPassword, demoPasswordSalt, 64).toString('base64url')}`;
const lensOptions = JSON.stringify({ baseCurve: [8, 8.5, 9], power: [-1, 0, 1], diameter: [10, 10.5, 11], color: ['CLEAR', 'BLUE'], engravingMaxLength: 20, scope: 'demo-only' });
const pool = new Pool({ connectionString: databaseUrl, max: 1 });

async function seed() {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query(`INSERT INTO clinics (id, code, name, status) VALUES
      ($1, 'DEMO-A', '가상 안과 A', 'ACTIVE'),
      ($2, 'DEMO-B', '가상 안과 B', 'ACTIVE')
      ON CONFLICT (code) DO UPDATE SET name = EXCLUDED.name, status = EXCLUDED.status, updated_at = now()`, [ids.clinicA, ids.clinicB]);
    await client.query(`INSERT INTO accounts (id, login_id, password_hash, role, clinic_id, status) VALUES
      ($1, 'demo-hq', $4, 'HQ', NULL, 'ACTIVE'),
      ($2, 'demo-clinic-a', $4, 'CLINIC', $5, 'ACTIVE'),
      ($3, 'demo-clinic-b', $4, 'CLINIC', $6, 'ACTIVE'),
      ('00000000-0000-4000-8000-0000000000b3', 'demo-clinic-b-suspended', $4, 'CLINIC', $6, 'SUSPENDED')
      ON CONFLICT (login_id) DO UPDATE SET password_hash = EXCLUDED.password_hash, status = EXCLUDED.status, updated_at = now()`, [ids.hq, ids.accountA, ids.accountB, demoPasswordHash, ids.clinicA, ids.clinicB]);
    for (let number = 1; number <= 6; number += 1) {
      const id = number === 1 ? ids.lens1 : `00000000-0000-4000-8000-00000000010${number}`;
      await client.query(`INSERT INTO products (id, type, name, sale_status, option_profile)
        VALUES ($1, 'LENS', $2, 'ACTIVE', $3::jsonb)
        ON CONFLICT (type, name) DO UPDATE SET sale_status = EXCLUDED.sale_status, option_profile = EXCLUDED.option_profile, updated_at = now()`, [id, `눈결 가상 렌즈 ${String(number).padStart(2, '0')}`, lensOptions]);
    }
    for (let number = 1; number <= 4; number += 1) {
      const id = number === 1 ? ids.solution1 : `00000000-0000-4000-8000-00000000020${number}`;
      await client.query(`INSERT INTO products (id, type, name, sale_status, option_profile)
        VALUES ($1, 'SOLUTION', $2, 'ACTIVE', '{"volumeUnit":"mL","scope":"demo-only"}'::jsonb)
        ON CONFLICT (type, name) DO UPDATE SET sale_status = EXCLUDED.sale_status, updated_at = now()`, [id, `눈결 가상 용액 ${String(number).padStart(2, '0')}`]);
    }
    const orders = [
      ['00000000-0000-4000-8000-000000000301', 'DEMO-ORDER-001', ids.clinicA, 'LENS', ids.lens1, '눈결 가상 렌즈 01', 'SUBMITTED'],
      ['00000000-0000-4000-8000-000000000302', 'DEMO-ORDER-002', ids.clinicA, 'SOLUTION', ids.solution1, '눈결 가상 용액 01', 'CONFIRMED'],
      ['00000000-0000-4000-8000-000000000303', 'DEMO-ORDER-003', ids.clinicB, 'LENS', ids.lens1, '눈결 가상 렌즈 01', 'READY'],
      ['00000000-0000-4000-8000-000000000304', 'DEMO-ORDER-004', ids.clinicB, 'SOLUTION', ids.solution1, '눈결 가상 용액 01', 'SHIPPED'],
      ['00000000-0000-4000-8000-000000000305', 'DEMO-ORDER-005', ids.clinicA, 'LENS', ids.lens1, '눈결 가상 렌즈 01', 'CANCELLED'],
    ];
    for (const [id, orderNo, clinicId, type, productId, productName, status] of orders) {
      await client.query(`INSERT INTO orders (id, order_no, clinic_id, type, product_id, product_name_snapshot, customer_name, delivery_type, memo, status)
        VALUES ($1, $2, $3, $4, $5, $6, '가상 수령인', 'CLINIC', '가상 주문 데이터입니다.', $7)
        ON CONFLICT (order_no) DO NOTHING`, [id, orderNo, clinicId, type, productId, productName, status]);
      await client.query(`INSERT INTO order_deliveries (order_id, delivery_type) VALUES ($1, 'CLINIC') ON CONFLICT (order_id) DO NOTHING`, [id]);
      if (type === 'LENS') {
        await client.query(`INSERT INTO lens_eyes (order_id, side, base_curve, power, diameter, color) VALUES ($1, 'R', 8.5, 0, 10.5, 'CLEAR') ON CONFLICT (order_id, side) DO NOTHING`, [id]);
      } else {
        await client.query(`INSERT INTO solution_details (order_id, box_quantity) VALUES ($1, 2) ON CONFLICT (order_id) DO NOTHING`, [id]);
      }
      await client.query(`INSERT INTO order_events (order_id, actor_id, actor_role, action, to_status, request_id)
        SELECT $1, $2, 'SYSTEM', 'SEEDED', $3, $4
        WHERE NOT EXISTS (SELECT 1 FROM order_events WHERE order_id = $1 AND action = 'SEEDED')`, [id, ids.hq, status, `seed-${orderNo}`]);
    }
    await client.query(`INSERT INTO shipments (order_id, carrier, tracking_no)
      VALUES ('00000000-0000-4000-8000-000000000304', '가상 택배', '000012340000') ON CONFLICT (order_id) DO NOTHING`);
    await client.query('COMMIT');
    console.log(JSON.stringify({ seeded: true, clinics: 2, accounts: 4, products: 10, orders: 5 }));
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

try { await seed(); } finally { await pool.end(); }
