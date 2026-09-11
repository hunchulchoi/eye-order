import { NextResponse } from 'next/server';
import { assertSameOrigin } from '../../../../../src/server/auth';
import { getClinicOrderDetail } from '../../../../../src/server/clinic-order-read';
import { editClinicOrder } from '../../../../../src/server/order-workflow';
import { requireClinic, sessionFromRequest } from '../../../../../src/server/tenant';
export const runtime = 'nodejs';
export async function GET(request: Request, context: RouteContext<'/api/v1/orders/[orderId]'>) {
  try {
    const clinicId = requireClinic(await sessionFromRequest(request));
    return NextResponse.json({ data: await getClinicOrderDetail(clinicId, (await context.params).orderId) });
  } catch { return NextResponse.json({ error: { code: 'ORDER_NOT_FOUND', message: '주문을 찾을 수 없습니다.' } }, { status: 404 }); }
}

export async function PATCH(request: Request, context: RouteContext<'/api/v1/orders/[orderId]'>) {
  try {
    assertSameOrigin(request);
    const session = await sessionFromRequest(request);
    const clinicId = requireClinic(session);
    const { orderId } = await context.params;
    return NextResponse.json({ data: await editClinicOrder(orderId, clinicId, session!.accountId, await request.json()) });
  } catch (error) {
    const code = error instanceof Error ? error.message : 'VALIDATION_ERROR';
    return NextResponse.json({ error: { code, message: '주문을 수정할 수 없습니다.' } }, { status: code === 'VERSION_CONFLICT' ? 409 : 422 });
  }
}
