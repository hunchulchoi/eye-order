import { NextResponse } from 'next/server';
import { assertSameOrigin, changePassword, getSession, sessionCookieName } from '../../../../../src/server/auth';
export const runtime = 'nodejs';
export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const token = request.headers.get('cookie')?.match(new RegExp(`(?:^|; )${sessionCookieName()}=([^;]+)`))?.[1];
    const session = await getSession(token);
    const body = await request.json();
    if (!session || typeof body.oldPassword !== 'string' || typeof body.nextPassword !== 'string') throw new Error('AUTH_INVALID');
    await changePassword(session.accountId, body.oldPassword, body.nextPassword);
    const response = new NextResponse(null, { status: 204 });
    response.cookies.set(sessionCookieName(), '', { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge: 0 });
    return response;
  } catch { return NextResponse.json({ error: { code: 'AUTH_INVALID', message: '비밀번호를 변경할 수 없습니다.' } }, { status: 401 }); }
}
