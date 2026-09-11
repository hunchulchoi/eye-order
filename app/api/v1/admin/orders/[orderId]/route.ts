import { NextResponse } from 'next/server';
import { getHqOrderDetail } from '../../../../../../src/server/order-workflow';
import { prohibitClinicAccessToHqRoute, sessionFromRequest } from '../../../../../../src/server/tenant';
export const runtime = 'nodejs';
export async function GET(request: Request, context: RouteContext<'/api/v1/admin/orders/[orderId]'>) {
  try {
    prohibitClinicAccessToHqRoute(await sessionFromRequest(request));
    return NextResponse.json({ data: await getHqOrderDetail((await context.params).orderId) });
  } catch (error) {
    const code = error instanceof Error ? error.message : 'FORBIDDEN';
    return NextResponse.json({ error: { code, message: code === 'ORDER_NOT_FOUND' ? '주문을 찾을 수 없습니다.' : '본사 권한이 필요합니다.' } }, { status: code === 'ORDER_NOT_FOUND' ? 404 : 403 });
  }
}
