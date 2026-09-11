import { NextResponse } from 'next/server';
import { parseHqOrderFilters, listHqOrders } from '../../../../../src/server/order-workflow';
import { prohibitClinicAccessToHqRoute, sessionFromRequest } from '../../../../../src/server/tenant';
export const runtime = 'nodejs';
export async function GET(request: Request) {
  try {
    prohibitClinicAccessToHqRoute(await sessionFromRequest(request));
    return NextResponse.json(await listHqOrders(parseHqOrderFilters(new URL(request.url))));
  } catch (error) {
    if (error instanceof Error && error.message === 'VALIDATION_ERROR') return NextResponse.json({ error: { code: 'VALIDATION_ERROR', message: '조회 조건을 확인해 주세요.' } }, { status: 422 });
    return NextResponse.json({ error: { code: 'FORBIDDEN', message: '본사 권한이 필요합니다.' } }, { status: 403 });
  }
}
