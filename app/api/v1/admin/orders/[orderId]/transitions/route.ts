import { NextResponse } from 'next/server';
import { assertSameOrigin } from '../../../../../../../src/server/auth';
import { transitionHqOrder } from '../../../../../../../src/server/order-workflow';
import { prohibitClinicAccessToHqRoute, sessionFromRequest } from '../../../../../../../src/server/tenant';
export const runtime = 'nodejs';
export async function POST(request: Request, context: RouteContext<'/api/v1/admin/orders/[orderId]/transitions'>) {
  try {
    assertSameOrigin(request);
    const session = prohibitClinicAccessToHqRoute(await sessionFromRequest(request));
    const { orderId } = await context.params;
    return NextResponse.json({ data: await transitionHqOrder(orderId, session.accountId, await request.json()) });
  } catch (error) {
    const code = error instanceof Error ? error.message : 'VALIDATION_ERROR';
    const status = code === 'VERSION_CONFLICT' || code === 'INVALID_TRANSITION' ? 409 : code === 'ORDER_NOT_FOUND' ? 404 : code === 'FORBIDDEN' ? 403 : 422;
    return NextResponse.json({ error: { code, message: '상태 변경을 확인해 주세요.' } }, { status });
  }
}
