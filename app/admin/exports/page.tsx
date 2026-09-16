import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { getSession, sessionCookieName } from '../../../src/server/auth';
import { OrderExportForm } from './order-export-form';

export const metadata: Metadata = { title: '본사 주문 Excel 반출', description: '본사 가상 주문을 필터 기준으로 Excel로 반출합니다.', openGraph: { title: '본사 주문 Excel 반출', description: '가상 주문 Excel 반출 화면입니다.', url: '/admin/exports' } };

export default async function OrderExportsPage() {
  const token = (await cookies()).get(sessionCookieName())?.value;
  const session = await getSession(token);
  if (!session || session.role !== 'HQ') redirect('/');
  return <OrderExportForm />;
}
