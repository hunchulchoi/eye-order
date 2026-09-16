import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { getSession, sessionCookieName } from '../../../src/server/auth';
import { ClinicOrderDetail } from './clinic-order-detail';

export const metadata: Metadata = { title: '내 주문 상세', description: '거래처 가상 주문의 상세 정보를 확인합니다.', openGraph: { title: '내 주문 상세', description: '거래처 가상 주문 상세 화면입니다.', url: '/orders' } };

export default async function ClinicOrderDetailPage({ params }: { params: Promise<{ orderId: string }> }) {
  const token = (await cookies()).get(sessionCookieName())?.value;
  const session = await getSession(token);
  if (!session || session.role !== 'CLINIC' || !session.clinicId) redirect('/');
  const { orderId } = await params;
  return <ClinicOrderDetail orderId={orderId} />;
}
