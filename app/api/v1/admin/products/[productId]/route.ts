import { NextResponse } from 'next/server';
import { masterDataError } from '../../../../../../src/server/api-response';
import { assertSameOrigin } from '../../../../../../src/server/auth';
import { deleteProduct, updateProduct } from '../../../../../../src/server/master-data';
import { prohibitClinicAccessToHqRoute, sessionFromRequest } from '../../../../../../src/server/tenant';

export const runtime = 'nodejs';

export async function PATCH(request: Request, context: RouteContext<'/api/v1/admin/products/[productId]'>) {
  try {
    assertSameOrigin(request);
    prohibitClinicAccessToHqRoute(await sessionFromRequest(request));
    const { productId } = await context.params;
    return NextResponse.json({ data: await updateProduct(productId, await request.json()) });
  } catch (error) { return masterDataError(error); }
}

export async function DELETE(request: Request, context: RouteContext<'/api/v1/admin/products/[productId]'>) {
  try {
    assertSameOrigin(request);
    prohibitClinicAccessToHqRoute(await sessionFromRequest(request));
    const { productId } = await context.params;
    await deleteProduct(productId);
    return new NextResponse(null, { status: 204 });
  } catch (error) { return masterDataError(error); }
}
