import { NextResponse } from 'next/server';
import { assertSameOrigin } from '../../../../../../src/server/auth';
import { cancelClinicOrder } from '../../../../../../src/server/order-workflow';
import { requireClinic, sessionFromRequest } from '../../../../../../src/server/tenant';
export const runtime = 'nodejs';
export async function POST(request: Request, context: RouteContext<'/api/v1/orders/[orderId]/cancel'>) {
  try {
    assertSameOrigin(request);
    const session = await sessionFromRequest(request);
    const clinicId = requireClinic(session);
    const { orderId } = await context.params;
    return NextResponse.json({ data: await cancelClinicOrder(orderId, clinicId, session!.accountId, await request.json()) });
  } catch (error) {
    const code = error instanceof Error ? error.message : 'VALIDATION_ERROR';
    return NextResponse.json({ error: { code, message: '주문을 취소할 수 없습니다.' } }, { status: code === 'VERSION_CONFLICT' || code === 'INVALID_TRANSITION' ? 409 : code === 'ORDER_NOT_FOUND' ? 404 : 422 });
  }
}
