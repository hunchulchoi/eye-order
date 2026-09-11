import { NextResponse } from 'next/server';
import { listClinicOrders, parseClinicOrderFilters } from '../../../../src/server/clinic-order-read';
import { requireClinic, sessionFromRequest } from '../../../../src/server/tenant';
export const runtime = 'nodejs';
export async function GET(request: Request) {
  try {
    const clinicId = requireClinic(await sessionFromRequest(request));
    return NextResponse.json(await listClinicOrders(clinicId, parseClinicOrderFilters(new URL(request.url))));
  } catch (error) {
    if (error instanceof Error && error.message === 'VALIDATION_ERROR') return NextResponse.json({ error: { code: 'VALIDATION_ERROR', message: '조회 조건을 확인해 주세요.' } }, { status: 422 });
    return NextResponse.json({ error: { code: 'ORDER_NOT_FOUND', message: '주문을 찾을 수 없습니다.' } }, { status: 404 });
  }
}
