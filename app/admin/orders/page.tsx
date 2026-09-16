import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { getSession, sessionCookieName } from '../../../src/server/auth';
import { HqOrderList } from './hq-order-list';

export const metadata: Metadata = { title: '본사 주문 현황', description: '본사 권한으로 가상 주문의 상태와 처리 현황을 확인합니다.', openGraph: { title: '본사 주문 현황', description: '가상 주문 처리 현황을 확인합니다.', url: '/admin/orders' } };

export default async function HqOrdersPage() {
  const token = (await cookies()).get(sessionCookieName())?.value;
  const session = await getSession(token);
  if (!session || session.role !== 'HQ') redirect('/');
  return <HqOrderList />;
}
