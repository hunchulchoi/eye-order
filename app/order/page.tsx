import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { getSession, sessionCookieName } from '../../src/server/auth';
import { OrderTypeChooser } from './order-type-chooser';

export const metadata: Metadata = { title: '주문 유형 선택', description: '눈결 가상 렌즈 또는 용액 주문 유형을 선택합니다.', openGraph: { title: '주문 유형 선택', description: '가상 렌즈 또는 용액 주문 유형을 선택합니다.', url: '/order' } };

export default async function OrderTypePage() {
  const token = (await cookies()).get(sessionCookieName())?.value;
  const session = await getSession(token);
  if (!session || session.role !== 'CLINIC' || !session.clinicId) redirect('/');

  return <OrderTypeChooser />;
}
