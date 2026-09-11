import { NextResponse } from 'next/server';
import { getProductImage } from '../../../../../../src/server/product-images';
import { sessionFromRequest } from '../../../../../../src/server/tenant';

export const runtime = 'nodejs';

export async function GET(request: Request, { params }: { params: Promise<{ productId: string }> }) {
  try {
    if (!await sessionFromRequest(request)) return NextResponse.json({ error: { code: 'UNAUTHORIZED', message: '로그인이 필요합니다.' } }, { status: 401 });
    const image = await getProductImage((await params).productId);
    return new NextResponse(image.body, { headers: { 'Content-Type': image.contentType, 'Cache-Control': 'private, max-age=300', ...(image.contentLength ? { 'Content-Length': String(image.contentLength) } : {}) } });
  } catch (error) {
    return NextResponse.json({ error: { code: 'IMAGE_NOT_FOUND', message: '상품 이미지를 찾을 수 없습니다.' } }, { status: 404 });
  }
}
