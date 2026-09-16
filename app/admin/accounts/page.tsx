import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { getSession, sessionCookieName } from '../../../src/server/auth';
import { AccountPanel } from './account-panel';

export const metadata: Metadata = { title: '본사 가상 계정 관리', description: '본사 가상 계정을 발급하고 상태를 관리합니다.', openGraph: { title: '본사 가상 계정 관리', description: '가상 계정 관리 화면입니다.', url: '/admin/accounts' } };

export default async function AccountsPage() {
  const token = (await cookies()).get(sessionCookieName())?.value;
  const session = await getSession(token);
  if (!session || session.role !== 'HQ') redirect('/');
  return <AccountPanel />;
}
