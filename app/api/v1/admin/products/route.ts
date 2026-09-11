import { NextResponse } from 'next/server';
import { masterDataError } from '../../../../../src/server/api-response';
import { assertSameOrigin } from '../../../../../src/server/auth';
import { createProduct, listProducts } from '../../../../../src/server/master-data';
import { prohibitClinicAccessToHqRoute, sessionFromRequest } from '../../../../../src/server/tenant';

export const runtime = 'nodejs';

export async function GET(request: Request) {
  try {
    prohibitClinicAccessToHqRoute(await sessionFromRequest(request));
    return NextResponse.json({ data: await listProducts() });
  } catch (error) { return masterDataError(error); }
}

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    prohibitClinicAccessToHqRoute(await sessionFromRequest(request));
    return NextResponse.json({ data: await createProduct(await request.json()) }, { status: 201 });
  } catch (error) { return masterDataError(error); }
}
