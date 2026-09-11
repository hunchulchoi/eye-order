import { NextResponse } from 'next/server';
import { assertSameOrigin } from '../../../../../../../src/server/auth';
import { recordHqShipmentCorrection } from '../../../../../../../src/server/order-workflow';
import { prohibitClinicAccessToHqRoute, sessionFromRequest } from '../../../../../../../src/server/tenant';
export const runtime = 'nodejs';
export async function POST(request: Request, context: RouteContext<'/api/v1/admin/orders/[orderId]/corrections'>) {
  try {
    assertSameOrigin(request);
    const session = prohibitClinicAccessToHqRoute(await sessionFromRequest(request));
    return NextResponse.json({ data: await recordHqShipmentCorrection((await context.params).orderId, session.accountId, await request.json()) }, { status: 201 });
  } catch (error) {
    const code = error instanceof Error ? error.message : 'VALIDATION_ERROR';
    return NextResponse.json({ error: { code, message: '출고 정정을 기록할 수 없습니다.' } }, { status: code === 'INVALID_TRANSITION' ? 409 : code === 'ORDER_NOT_FOUND' ? 404 : code === 'FORBIDDEN' ? 403 : 422 });
  }
}
