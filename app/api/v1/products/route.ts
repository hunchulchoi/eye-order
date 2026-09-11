import { NextResponse } from 'next/server';
import { listOrderableProducts } from '../../../../src/server/master-data';
import { requireClinic, sessionFromRequest } from '../../../../src/server/tenant';

export const runtime = 'nodejs';

export async function GET(request: Request) {
  try {
    requireClinic(await sessionFromRequest(request));
    const type = new URL(request.url).searchParams.get('type');
    if (type !== 'LENS' && type !== 'SOLUTION') throw new Error('VALIDATION_ERROR');
    const products = await listOrderableProducts(type);
    return NextResponse.json({ data: products.map((product) => ({ ...product, imageUrl: product.imageKey ? `/api/v1/products/${product.id}/image` : null, imageKey: undefined })) });
  } catch (error) {
    const code = error instanceof Error ? error.message : 'VALIDATION_ERROR';
    const status = code === 'ORDER_NOT_FOUND' ? 404 : 422;
    return NextResponse.json({ error: { code, message: status === 404 ? '상품을 찾을 수 없습니다.' : '조회 조건을 확인해 주세요.' } }, { status });
  }
}
