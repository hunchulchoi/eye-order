import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { getSession, sessionCookieName } from '../../../src/server/auth';
import { ClinicPricePanel } from './clinic-price-panel';

export default async function ClinicPricesPage() {
  const token = (await cookies()).get(sessionCookieName())?.value;
  const session = await getSession(token);
  if (!session || session.role !== 'HQ') redirect('/');
  return <ClinicPricePanel />;
}
