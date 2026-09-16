import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { getSession, sessionCookieName } from '../../../src/server/auth';

export const metadata: Metadata = { title: '본사 기준정보 관리', description: '본사 가상 거래처 관리 화면으로 이동합니다.', openGraph: { title: '본사 기준정보 관리', description: '가상 거래처 관리 화면으로 이동합니다.', url: '/admin/master-data' } };

export default async function MasterDataPage() {
  const token = (await cookies()).get(sessionCookieName())?.value;
  const session = await getSession(token);
  if (!session || session.role !== 'HQ') redirect('/');
  redirect('/admin/clinics');
}
