import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { getSession, sessionCookieName } from '../../../src/server/auth';
import { ClinicOrderDetail } from './clinic-order-detail';

export default async function ClinicOrderDetailPage({ params }: { params: Promise<{ orderId: string }> }) {
  const token = (await cookies()).get(sessionCookieName())?.value;
  const session = await getSession(token);
  if (!session || session.role !== 'CLINIC' || !session.clinicId) redirect('/');
  const { orderId } = await params;
  return <ClinicOrderDetail orderId={orderId} />;
}
