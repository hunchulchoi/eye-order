import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { getSession, sessionCookieName } from '../../../../src/server/auth';
import { HqOrderDetail } from './hq-order-detail';

export const metadata: Metadata = { title: '본사 주문 상세', description: '본사 가상 주문의 상세, 상태, 처리 이력을 확인합니다.', openGraph: { title: '본사 주문 상세', description: '본사 가상 주문 상세 화면입니다.', url: '/admin/orders' } };

export default async function HqOrderDetailPage({ params }: { params: Promise<{ orderId: string }> }) {
  const token = (await cookies()).get(sessionCookieName())?.value;
  const session = await getSession(token);
  if (!session || session.role !== 'HQ') redirect('/');
  const { orderId } = await params;
  return <HqOrderDetail orderId={orderId} />;
}
