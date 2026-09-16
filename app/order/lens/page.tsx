import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { getSession, sessionCookieName } from '../../../src/server/auth';
import { LensOrderForm } from './lens-order-form';

export const metadata: Metadata = { title: '렌즈 주문', description: '가상 렌즈 주문 정보를 입력합니다.', openGraph: { title: '렌즈 주문', description: '가상 렌즈 주문 정보를 입력합니다.', url: '/order/lens' } };

export default async function LensOrderPage() {
  const token = (await cookies()).get(sessionCookieName())?.value;
  const session = await getSession(token);
  if (!session || session.role !== 'CLINIC' || !session.clinicId) redirect('/');
  return <LensOrderForm />;
}
