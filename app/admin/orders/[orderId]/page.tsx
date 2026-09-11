import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { getSession, sessionCookieName } from '../../../../src/server/auth';
import { HqOrderDetail } from './hq-order-detail';

export default async function HqOrderDetailPage({ params }: { params: Promise<{ orderId: string }> }) {
  const token = (await cookies()).get(sessionCookieName())?.value;
  const session = await getSession(token);
  if (!session || session.role !== 'HQ') redirect('/');
  const { orderId } = await params;
  return <HqOrderDetail orderId={orderId} />;
}
