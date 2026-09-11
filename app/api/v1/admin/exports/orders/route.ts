import { NextResponse } from 'next/server';
import { assertSameOrigin } from '../../../../../../src/server/auth';
import { exportOrders } from '../../../../../../src/server/order-export';
import { parseHqOrderFilters } from '../../../../../../src/server/order-workflow';
import { prohibitClinicAccessToHqRoute, sessionFromRequest } from '../../../../../../src/server/tenant';
export const runtime = 'nodejs';
export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const session = prohibitClinicAccessToHqRoute(await sessionFromRequest(request));
    const f = parseHqOrderFilters(new URL(request.url));
    const result = await exportOrders(session.accountId, f);
    return new NextResponse(result.bytes, { headers: { 'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'Content-Disposition': 'attachment; filename="eye-order-demo.xlsx"', 'X-Export-Row-Count': String(result.count) } });
  } catch (error) {
    const code = error instanceof Error ? error.message : 'VALIDATION_ERROR';
    return NextResponse.json({ error: { code, message: '반출 조건을 확인해 주세요.' } }, { status: code === 'FORBIDDEN' ? 403 : code === 'EXPORT_LIMIT_EXCEEDED' ? 422 : 422 });
  }
}
