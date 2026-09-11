import 'server-only';
import { Pool, type PoolClient } from 'pg';

let pool: Pool | undefined;

function databaseUrl() {
  const value = process.env.DATABASE_URL;
  if (!value) {
    throw new Error('DATABASE_URL must be set on the server before connecting to PostgreSQL.');
  }

  return value;
}

export function databasePool() {
  pool ??= new Pool({
    connectionString: databaseUrl(),
    max: 10,
    idleTimeoutMillis: 30_000,
  });

  return pool;
}

/** Runs every statement in a single checked-out connection and always releases it. */
export async function withTransaction<T>(operation: (client: PoolClient) => Promise<T>) {
  const client = await databasePool().connect();

  try {
    await client.query('BEGIN');
    const result = await operation(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}
