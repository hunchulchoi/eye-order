import { NextResponse } from 'next/server';
import { databasePool } from '../../../../../src/server/database';
import { requireClinic, sessionFromRequest } from '../../../../../src/server/tenant';
export const runtime = 'nodejs';
export async function GET(request: Request, context: RouteContext<'/api/v1/orders/[orderId]'>) {
  try {
    const clinicId = requireClinic(await sessionFromRequest(request));
    const result = await databasePool().query('SELECT id, order_no, type, status, submitted_at FROM orders WHERE id = $1 AND clinic_id = $2', [(await context.params).orderId, clinicId]);
    if (!result.rows[0]) throw new Error('ORDER_NOT_FOUND');
    return NextResponse.json({ data: result.rows[0] });
  } catch { return NextResponse.json({ error: { code: 'ORDER_NOT_FOUND', message: '주문을 찾을 수 없습니다.' } }, { status: 404 }); }
}
