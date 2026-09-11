import { NextResponse } from 'next/server';
import { getClinicOrderDetail } from '../../../../../src/server/clinic-order-read';
import { requireClinic, sessionFromRequest } from '../../../../../src/server/tenant';
export const runtime = 'nodejs';
export async function GET(request: Request, context: RouteContext<'/api/v1/orders/[orderId]'>) {
  try {
    const clinicId = requireClinic(await sessionFromRequest(request));
    return NextResponse.json({ data: await getClinicOrderDetail(clinicId, (await context.params).orderId) });
  } catch { return NextResponse.json({ error: { code: 'ORDER_NOT_FOUND', message: '주문을 찾을 수 없습니다.' } }, { status: 404 }); }
}
