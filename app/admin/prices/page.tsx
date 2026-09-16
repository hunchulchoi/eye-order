import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { getSession, sessionCookieName } from '../../../src/server/auth';
import { ClinicPricePanel } from './clinic-price-panel';

export const metadata: Metadata = { title: '본사 기록용 단가 관리', description: '본사 내부 기록용 가상 단가를 관리합니다.', openGraph: { title: '본사 기록용 단가 관리', description: '가상 기록용 단가 관리 화면입니다.', url: '/admin/prices' } };

export default async function ClinicPricesPage() {
  const token = (await cookies()).get(sessionCookieName())?.value;
  const session = await getSession(token);
  if (!session || session.role !== 'HQ') redirect('/');
  return <ClinicPricePanel />;
}
