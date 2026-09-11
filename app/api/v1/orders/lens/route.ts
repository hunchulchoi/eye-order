import { NextResponse } from 'next/server';
import { assertSameOrigin } from '../../../../../src/server/auth';
import { createLensOrder, parseLensOrderInput } from '../../../../../src/server/lens-orders';
import { requireClinic, sessionFromRequest } from '../../../../../src/server/tenant';

export const runtime = 'nodejs';

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const session = await sessionFromRequest(request);
    const clinicId = requireClinic(session);
    const idempotencyKey = request.headers.get('idempotency-key');
    if (!idempotencyKey || idempotencyKey.length > 128) throw new Error('IDEMPOTENCY_KEY_REQUIRED');
    return NextResponse.json({ data: await createLensOrder(clinicId, session!.accountId, idempotencyKey, parseLensOrderInput(await request.json())) }, { status: 201 });
  } catch (error) {
    const code = error instanceof Error ? error.message : 'VALIDATION_ERROR';
    const status = code === 'EXCHANGE_ORIGINAL_NOT_FOUND' ? 404 : code === 'IDEMPOTENCY_CONFLICT' || code === 'IDEMPOTENCY_INCOMPLETE' ? 409 : 422;
    const message = code === 'EXCHANGE_ORIGINAL_NOT_FOUND' ? '교환 원주문을 찾을 수 없습니다.' : code === 'PRODUCT_NOT_ORDERABLE' ? '현재 주문할 수 없는 제품입니다.' : code === 'IDEMPOTENCY_KEY_REQUIRED' ? '요청 식별 키가 필요합니다.' : '입력값을 확인해 주세요.';
    const field = (error as { field?: string })?.field;
    return NextResponse.json({ error: { code, message, ...(field ? { fieldErrors: [{ field, message: '입력값을 확인해 주세요.' }] } : {}) } }, { status });
  }
}
