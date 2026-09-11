import { NextResponse } from 'next/server';
import { findHqSuggestions } from '../../../../../src/server/hq-search';
import { prohibitClinicAccessToHqRoute, sessionFromRequest } from '../../../../../src/server/tenant';

export const runtime = 'nodejs';

export async function GET(request: Request) {
  try {
    prohibitClinicAccessToHqRoute(await sessionFromRequest(request));
    return NextResponse.json({ data: await findHqSuggestions(new URL(request.url)) });
  } catch (error) {
    const code = error instanceof Error ? error.message : 'FORBIDDEN';
    return NextResponse.json({ error: { code, message: code === 'VALIDATION_ERROR' ? '검색어는 두 글자 이상 입력해 주세요.' : '본사 권한이 필요합니다.' } }, { status: code === 'VALIDATION_ERROR' ? 422 : 403 });
  }
}
