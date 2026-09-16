import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { getSession, sessionCookieName } from '../../../src/server/auth';
import { SolutionOrderForm } from './solution-order-form';

export const metadata: Metadata = { title: '용액 주문', description: '가상 용액 주문의 BOX 수량과 배송 정보를 입력합니다.', openGraph: { title: '용액 주문', description: '가상 용액 주문 정보를 입력합니다.', url: '/order/solution' } };

export default async function SolutionOrderPage() {
  const token = (await cookies()).get(sessionCookieName())?.value;
  const session = await getSession(token);
  if (!session || session.role !== 'CLINIC' || !session.clinicId) redirect('/');
  return <SolutionOrderForm />;
}
