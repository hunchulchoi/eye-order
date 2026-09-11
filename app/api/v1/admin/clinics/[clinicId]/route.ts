import { NextResponse } from 'next/server';
import { masterDataError } from '../../../../../../src/server/api-response';
import { assertSameOrigin } from '../../../../../../src/server/auth';
import { deleteClinic, updateClinic } from '../../../../../../src/server/master-data';
import { prohibitClinicAccessToHqRoute, sessionFromRequest } from '../../../../../../src/server/tenant';

export const runtime = 'nodejs';

export async function PATCH(request: Request, context: RouteContext<'/api/v1/admin/clinics/[clinicId]'>) {
  try {
    assertSameOrigin(request);
    prohibitClinicAccessToHqRoute(await sessionFromRequest(request));
    const { clinicId } = await context.params;
    return NextResponse.json({ data: await updateClinic(clinicId, await request.json()) });
  } catch (error) { return masterDataError(error); }
}

export async function DELETE(request: Request, context: RouteContext<'/api/v1/admin/clinics/[clinicId]'>) {
  try {
    assertSameOrigin(request);
    prohibitClinicAccessToHqRoute(await sessionFromRequest(request));
    const { clinicId } = await context.params;
    await deleteClinic(clinicId);
    return new NextResponse(null, { status: 204 });
  } catch (error) { return masterDataError(error); }
}
