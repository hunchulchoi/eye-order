import { NextResponse } from 'next/server';
import { assertSameOrigin, issueAccount, listHqAccounts, requireHq, sessionCookieName } from '../../../../../src/server/auth';
export const runtime = 'nodejs';
export async function GET(request: Request) {
  try {
    const token = request.headers.get('cookie')?.match(new RegExp(`(?:^|; )${sessionCookieName()}=([^;]+)`))?.[1];
    await requireHq(token);
    return NextResponse.json({ data: await listHqAccounts() });
  } catch { return NextResponse.json({ error: { code: 'FORBIDDEN', message: '본사 권한이 필요합니다.' } }, { status: 403 }); }
}
export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const token = request.headers.get('cookie')?.match(new RegExp(`(?:^|; )${sessionCookieName()}=([^;]+)`))?.[1];
    await requireHq(token);
    const body = await request.json();
    if (typeof body.loginId !== 'string' || typeof body.password !== 'string' || !['HQ', 'CLINIC'].includes(body.role)) throw new Error('VALIDATION_ERROR');
    const account = await issueAccount({ loginId: body.loginId, password: body.password, role: body.role, clinicId: typeof body.clinicId === 'string' ? body.clinicId : null });
    return NextResponse.json({ data: account }, { status: 201 });
  } catch { return NextResponse.json({ error: { code: 'VALIDATION_ERROR', message: '계정을 발급할 수 없습니다.' } }, { status: 422 }); }
}
