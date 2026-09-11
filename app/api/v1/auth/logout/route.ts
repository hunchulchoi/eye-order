import { NextResponse } from 'next/server';
import { assertSameOrigin, logout, sessionCookieName } from '../../../../../src/server/auth';

export const runtime = 'nodejs';

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    await logout(request.headers.get('cookie')?.match(new RegExp(`(?:^|; )${sessionCookieName()}=([^;]+)`))?.[1]);
    const response = new NextResponse(null, { status: 204 });
    response.cookies.set(sessionCookieName(), '', { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge: 0 });
    return response;
  } catch {
    return NextResponse.json({ error: { code: 'CSRF_REJECTED', message: '요청을 확인할 수 없습니다.' } }, { status: 403 });
  }
}
