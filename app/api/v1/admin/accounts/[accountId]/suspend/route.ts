import { NextResponse } from 'next/server';
import { assertSameOrigin, requireHq, sessionCookieName, suspendAccount } from '../../../../../../../src/server/auth';
export const runtime = 'nodejs';
export async function POST(request: Request, context: RouteContext<'/api/v1/admin/accounts/[accountId]/suspend'>) {
  try {
    assertSameOrigin(request);
    const token = request.headers.get('cookie')?.match(new RegExp(`(?:^|; )${sessionCookieName()}=([^;]+)`))?.[1];
    await requireHq(token);
    const { accountId } = await context.params;
    await suspendAccount(accountId);
    return new NextResponse(null, { status: 204 });
  } catch { return NextResponse.json({ error: { code: 'FORBIDDEN', message: '권한이 없거나 요청을 확인할 수 없습니다.' } }, { status: 403 }); }
}
