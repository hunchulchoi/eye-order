import { NextResponse } from 'next/server';
import { assertSameOrigin, login, sessionCookieName, sessionCookieSecure } from '../../../../../src/server/auth';

export const runtime = 'nodejs';

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const body = await request.json();
    if (typeof body.loginId !== 'string' || typeof body.password !== 'string') throw new Error('AUTH_INVALID');
    const result = await login(body.loginId, body.password);
    const response = NextResponse.json({ data: { role: result.session.role, loginId: result.session.loginId } }, { status: 200 });
    response.cookies.set(sessionCookieName(), result.token, { httpOnly: true, secure: sessionCookieSecure(), sameSite: 'lax', path: '/', maxAge: result.maxAge });
    return response;
  } catch (error) {
    const status = error instanceof Error && error.message === 'CSRF_REJECTED' ? 403 : 401;
    return NextResponse.json({ error: { code: status === 403 ? 'CSRF_REJECTED' : 'AUTH_INVALID', message: '로그인 정보를 확인해 주세요.' } }, { status });
  }
}
