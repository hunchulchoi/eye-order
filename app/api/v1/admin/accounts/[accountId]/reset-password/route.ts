import { NextResponse } from 'next/server';
import { assertSameOrigin, requireHq, resetPassword, sessionCookieName } from '../../../../../../../src/server/auth';
export const runtime = 'nodejs';
export async function POST(request: Request, context: RouteContext<'/api/v1/admin/accounts/[accountId]/reset-password'>) {
  try {
    assertSameOrigin(request);
    const token = request.headers.get('cookie')?.match(new RegExp(`(?:^|; )${sessionCookieName()}=([^;]+)`))?.[1];
    await requireHq(token);
    const body = await request.json();
    if (typeof body.password !== 'string') throw new Error('VALIDATION_ERROR');
    await resetPassword((await context.params).accountId, body.password);
    return new NextResponse(null, { status: 204 });
  } catch { return NextResponse.json({ error: { code: 'VALIDATION_ERROR', message: '비밀번호를 재설정할 수 없습니다.' } }, { status: 422 }); }
}
