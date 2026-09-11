import { NextResponse } from 'next/server';
import { masterDataError } from '../../../../../../../src/server/api-response';
import { assertSameOrigin } from '../../../../../../../src/server/auth';
import { listClinicPrices, recordClinicPrice } from '../../../../../../../src/server/master-data';
import { prohibitClinicAccessToHqRoute, sessionFromRequest } from '../../../../../../../src/server/tenant';

export const runtime = 'nodejs';

export async function GET(request: Request, context: RouteContext<'/api/v1/admin/clinics/[clinicId]/prices'>) {
  try {
    prohibitClinicAccessToHqRoute(await sessionFromRequest(request));
    const { clinicId } = await context.params;
    return NextResponse.json({ data: await listClinicPrices(clinicId) });
  } catch (error) { return masterDataError(error); }
}

export async function PUT(request: Request, context: RouteContext<'/api/v1/admin/clinics/[clinicId]/prices'>) {
  try {
    assertSameOrigin(request);
    const session = prohibitClinicAccessToHqRoute(await sessionFromRequest(request));
    const { clinicId } = await context.params;
    const body = await request.json();
    return NextResponse.json({ data: await recordClinicPrice(clinicId, body.productId, body.amount, session.accountId) });
  } catch (error) { return masterDataError(error); }
}
