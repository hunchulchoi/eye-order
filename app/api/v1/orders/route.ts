import { NextResponse } from 'next/server';
import { databasePool } from '../../../../src/server/database';
import { clinicOrderWhere, requireClinic, sessionFromRequest } from '../../../../src/server/tenant';
export const runtime = 'nodejs';
export async function GET(request: Request) {
  try {
    const clinicId = requireClinic(await sessionFromRequest(request));
    const scope = clinicOrderWhere(clinicId);
    const rows = await databasePool().query(`SELECT o.id, o.order_no, o.type, o.status, o.submitted_at FROM orders o ${scope.text} ORDER BY o.submitted_at DESC LIMIT 20`, scope.values);
    return NextResponse.json({ data: rows.rows });
  } catch { return NextResponse.json({ error: { code: 'ORDER_NOT_FOUND', message: '주문을 찾을 수 없습니다.' } }, { status: 404 }); }
}
