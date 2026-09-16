import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { getSession, sessionCookieName } from '../../src/server/auth';
import { ClinicOrderList } from './clinic-order-list';

export const metadata: Metadata = { title: '내 주문', description: '거래처에 속한 가상 주문의 상태와 이력을 확인합니다.', openGraph: { title: '내 주문', description: '거래처 가상 주문 목록을 확인합니다.', url: '/orders' } };

export default async function ClinicOrdersPage() {
  const token = (await cookies()).get(sessionCookieName())?.value;
  const session = await getSession(token);
  if (!session || session.role !== 'CLINIC' || !session.clinicId) redirect('/');
  return <ClinicOrderList />;
}
