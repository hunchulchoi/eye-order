import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { getSession, sessionCookieName } from '../../../src/server/auth';
import { MasterDataPanel } from '../master-data/master-data-panel';

export const metadata: Metadata = { title: '본사 거래처 관리', description: '본사 가상 거래처를 등록하고 상태를 관리합니다.', openGraph: { title: '본사 거래처 관리', description: '가상 거래처 관리 화면입니다.', url: '/admin/clinics' } };

export default async function ClinicsPage() {
  const token = (await cookies()).get(sessionCookieName())?.value;
  const session = await getSession(token);
  if (!session || session.role !== 'HQ') redirect('/');
  return <MasterDataPanel scope="clinics" />;
}
