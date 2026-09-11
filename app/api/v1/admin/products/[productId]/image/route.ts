import { NextResponse } from 'next/server';
import { assertSameOrigin } from '../../../../../../../src/server/auth';
import { putProductImage } from '../../../../../../../src/server/product-images';
import { prohibitClinicAccessToHqRoute, sessionFromRequest } from '../../../../../../../src/server/tenant';

export const runtime = 'nodejs';

export async function POST(request: Request, { params }: { params: Promise<{ productId: string }> }) {
  try {
    assertSameOrigin(request);
    prohibitClinicAccessToHqRoute(await sessionFromRequest(request));
    const image = (await request.formData()).get('image');
    if (!(image instanceof File)) throw new Error('INVALID_IMAGE');
    return NextResponse.json({ data: await putProductImage((await params).productId, image) }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'INVALID_IMAGE';
    const status = message === 'NOT_FOUND' ? 404 : message === 'IMAGE_STORAGE_UNAVAILABLE' ? 503 : 422;
    return NextResponse.json({ error: { code: message, message: status === 503 ? '이미지 저장소를 사용할 수 없습니다.' : '이미지 파일을 확인해 주세요.' } }, { status });
  }
}
