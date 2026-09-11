import { NextResponse } from 'next/server';
import { assertSameOrigin } from '../../../../../../../src/server/auth';
import { shipHqOrder } from '../../../../../../../src/server/order-workflow';
import { prohibitClinicAccessToHqRoute, sessionFromRequest } from '../../../../../../../src/server/tenant';
export const runtime = 'nodejs';
export async function PUT(request: Request, context: RouteContext<'/api/v1/admin/orders/[orderId]/shipment'>) {
  try {
    assertSameOrigin(request);
    const session = prohibitClinicAccessToHqRoute(await sessionFromRequest(request));
    return NextResponse.json({ data: await shipHqOrder((await context.params).orderId, session.accountId, await request.json()) });
  } catch (error) {
    const code = error instanceof Error ? error.message : 'VALIDATION_ERROR';
    return NextResponse.json({ error: { code, message: '송장·출고 정보를 확인해 주세요.' } }, { status: ['VERSION_CONFLICT', 'INVALID_TRANSITION', 'SHIPMENT_ALREADY_EXISTS'].includes(code) ? 409 : code === 'ORDER_NOT_FOUND' ? 404 : code === 'FORBIDDEN' ? 403 : 422 });
  }
}
