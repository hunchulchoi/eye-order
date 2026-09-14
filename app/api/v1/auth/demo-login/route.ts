import { NextResponse } from 'next/server';
import { assertSameOrigin, login, sessionCookieName, sessionCookieSecure } from '../../../../../src/server/auth';

export const runtime = 'nodejs';

const DEMO_ACCOUNTS = new Set(['demo-hq', 'demo-clinic-a', 'demo-clinic-b', 'demo-clinic-b-suspended']);

export async function POST(request: Request) {
  try {
    if (process.env.DEMO_MODE !== 'true') throw new Error('AUTH_INVALID');
    assertSameOrigin(request);
    const body = await request.json();
    if (typeof body.loginId !== 'string' || !DEMO_ACCOUNTS.has(body.loginId)) throw new Error('AUTH_INVALID');
    const password = process.env.DEMO_SEED_PASSWORD;
    if (!password) throw new Error('AUTH_INVALID');
    const result = await login(body.loginId, password);
    const response = NextResponse.json({ data: { role: result.session.role, loginId: result.session.loginId } }, { status: 200 });
    response.cookies.set(sessionCookieName(), result.token, { httpOnly: true, secure: sessionCookieSecure(), sameSite: 'lax', path: '/', maxAge: result.maxAge });
    return response;
  } catch (error) {
    const status = error instanceof Error && error.message === 'CSRF_REJECTED' ? 403 : 401;
    return NextResponse.json({ error: { code: status === 403 ? 'CSRF_REJECTED' : 'AUTH_INVALID', message: '로그인 정보를 확인해 주세요.' } }, { status });
  }
}
