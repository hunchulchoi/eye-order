import 'server-only';
import { createHash, randomBytes } from 'node:crypto';
import { databasePool } from './database';
import { verifyPassword } from './password';

const SESSION_HOURS = 12;
const LOGIN_WINDOW_MINUTES = 15;
const MAX_LOGIN_ATTEMPTS = 5;

export type Session = { accountId: string; loginId: string; role: 'HQ' | 'CLINIC'; clinicId: string | null };

function sha256(value: string) { return createHash('sha256').update(value).digest('hex'); }
function normalizedLoginId(loginId: string) { return loginId.trim().toLowerCase().slice(0, 100); }

export function sessionCookieSecure() { return process.env.NODE_ENV === 'production' && process.env.AUTH_COOKIE_SECURE !== 'false'; }
export function sessionCookieName() { return sessionCookieSecure() ? '__Host-eye-order-session' : 'eye-order-session'; }

export function assertSameOrigin(request: Request) {
  if (process.env.DEMO_MODE === 'true' && process.env.NODE_ENV !== 'production') return;
  const origin = request.headers.get('origin');
  const host = request.headers.get('x-forwarded-host') ?? request.headers.get('host');
  const protocol = request.headers.get('x-forwarded-proto') ?? new URL(request.url).protocol.replace(':', '');
  const fetchSite = request.headers.get('sec-fetch-site');
  if (!origin || !host || origin !== `${protocol}://${host}` || (fetchSite && fetchSite !== 'same-origin')) {
    throw new Error('CSRF_REJECTED');
  }
}

export async function login(loginId: string, password: string) {
  const safeLoginId = normalizedLoginId(loginId);
  const loginHash = sha256(safeLoginId);
  const pool = databasePool();
  const attempts = await pool.query<{ count: string }>(
    `SELECT count(*) FROM login_attempts WHERE login_id_hash = $1 AND created_at > now() - interval '${LOGIN_WINDOW_MINUTES} minutes'`, [loginHash],
  );
  if (Number(attempts.rows[0].count) >= MAX_LOGIN_ATTEMPTS) throw new Error('AUTH_INVALID');
  const account = await pool.query<{ id: string; login_id: string; password_hash: string; role: 'HQ' | 'CLINIC'; clinic_id: string | null }>(
    `SELECT a.id, a.login_id, a.password_hash, a.role, a.clinic_id
     FROM accounts a LEFT JOIN clinics c ON c.id = a.clinic_id
     WHERE a.login_id = $1 AND a.status = 'ACTIVE' AND (a.role = 'HQ' OR c.status = 'ACTIVE')`, [safeLoginId],
  );
  const row = account.rows[0];
  const valid = Boolean(row) && await verifyPassword(password, row.password_hash);
  if (!valid) {
    await pool.query('INSERT INTO login_attempts (login_id_hash) VALUES ($1)', [loginHash]);
    throw new Error('AUTH_INVALID');
  }
  await pool.query('DELETE FROM login_attempts WHERE login_id_hash = $1', [loginHash]);
  const token = randomBytes(32).toString('base64url');
  await pool.query(
    `INSERT INTO sessions (account_id, token_hash, expires_at) VALUES ($1, $2, now() + interval '${SESSION_HOURS} hours')`, [row.id, sha256(token)],
  );
  return { token, maxAge: SESSION_HOURS * 60 * 60, session: { accountId: row.id, loginId: row.login_id, role: row.role, clinicId: row.clinic_id } satisfies Session };
}

export async function getSession(token: string | undefined): Promise<Session | null> {
  if (!token) return null;
  const result = await databasePool().query<Session>(
    `SELECT a.id AS "accountId", a.login_id AS "loginId", a.role, a.clinic_id AS "clinicId"
     FROM sessions s JOIN accounts a ON a.id = s.account_id LEFT JOIN clinics c ON c.id = a.clinic_id
     WHERE s.token_hash = $1 AND s.expires_at > now() AND a.status = 'ACTIVE' AND (a.role = 'HQ' OR c.status = 'ACTIVE')`, [sha256(token)],
  );
  return result.rows[0] ?? null;
}

export async function logout(token: string | undefined) {
  if (token) await databasePool().query('DELETE FROM sessions WHERE token_hash = $1', [sha256(token)]);
}

export async function requireHq(token: string | undefined) {
  const session = await getSession(token);
  if (!session || session.role !== 'HQ') throw new Error('FORBIDDEN');
  return session;
}

export async function changePassword(accountId: string, oldPassword: string, nextPassword: string) {
  const result = await databasePool().query<{ password_hash: string }>('SELECT password_hash FROM accounts WHERE id = $1 AND status = \'ACTIVE\'', [accountId]);
  if (!result.rows[0] || !await verifyPassword(oldPassword, result.rows[0].password_hash)) throw new Error('AUTH_INVALID');
  const { hashPassword } = await import('./password');
  await databasePool().query('UPDATE accounts SET password_hash = $1, updated_at = now() WHERE id = $2', [await hashPassword(nextPassword), accountId]);
  await databasePool().query('DELETE FROM sessions WHERE account_id = $1', [accountId]);
}

export async function suspendAccount(accountId: string) {
  await databasePool().query('UPDATE accounts SET status = \'SUSPENDED\', updated_at = now() WHERE id = $1', [accountId]);
  await databasePool().query('DELETE FROM sessions WHERE account_id = $1', [accountId]);
}

export async function issueAccount(input: { loginId: string; password: string; role: 'HQ' | 'CLINIC'; clinicId: string | null }) {
  if (input.role === 'CLINIC' && !input.clinicId) throw new Error('VALIDATION_ERROR');
  if (input.role === 'HQ' && input.clinicId) throw new Error('VALIDATION_ERROR');
  const { hashPassword } = await import('./password');
  const result = await databasePool().query<{ id: string; login_id: string; role: 'HQ' | 'CLINIC' }>(
    `INSERT INTO accounts (login_id, password_hash, role, clinic_id, status)
     VALUES ($1, $2, $3, $4, 'ACTIVE') RETURNING id, login_id, role`,
    [normalizedLoginId(input.loginId), await hashPassword(input.password), input.role, input.clinicId],
  );
  return result.rows[0];
}

/** HQ-only account projection; never return password hashes or session tokens. */
export async function listHqAccounts() {
  return (await databasePool().query(
    `SELECT a.id, a.login_id AS "loginId", a.role, a.clinic_id AS "clinicId", a.status,
            c.name AS "clinicName", a.created_at AS "createdAt"
     FROM accounts a LEFT JOIN clinics c ON c.id = a.clinic_id
     ORDER BY a.created_at DESC, a.id DESC`,
  )).rows;
}

export async function resetPassword(accountId: string, password: string) {
  const { hashPassword } = await import('./password');
  const updated = await databasePool().query('UPDATE accounts SET password_hash = $1, updated_at = now() WHERE id = $2', [await hashPassword(password), accountId]);
  if (updated.rowCount !== 1) throw new Error('NOT_FOUND');
  await databasePool().query('DELETE FROM sessions WHERE account_id = $1', [accountId]);
}
