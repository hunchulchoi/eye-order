import 'server-only';
import { getSession, sessionCookieName, type Session } from './auth';

export async function sessionFromRequest(request: Request) {
  const token = request.headers.get('cookie')?.match(new RegExp(`(?:^|; )${sessionCookieName()}=([^;]+)`))?.[1];
  return getSession(token);
}

export function requireClinic(session: Session | null) {
  if (!session || session.role !== 'CLINIC' || !session.clinicId) throw new Error('ORDER_NOT_FOUND');
  return session.clinicId;
}

export function requireHqScope(session: Session | null) {
  if (!session || session.role !== 'HQ') throw new Error('FORBIDDEN');
  return session;
}

/** Every clinic order query must bind this returned value; never accept it from URL/body. */
export function clinicOrderWhere(clinicId: string) {
  return { text: 'WHERE o.clinic_id = $1', values: [clinicId] };
}
