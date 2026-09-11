import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { getSession, sessionCookieName } from '../../../src/server/auth';
import { AccountPanel } from './account-panel';

export default async function AccountsPage() {
  const token = (await cookies()).get(sessionCookieName())?.value;
  const session = await getSession(token);
  if (!session || session.role !== 'HQ') redirect('/');
  return <AccountPanel />;
}
