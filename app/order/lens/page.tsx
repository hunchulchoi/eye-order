import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { getSession, sessionCookieName } from '../../../src/server/auth';
import { LensOrderForm } from './lens-order-form';

export default async function LensOrderPage() {
  const token = (await cookies()).get(sessionCookieName())?.value;
  const session = await getSession(token);
  if (!session || session.role !== 'CLINIC' || !session.clinicId) redirect('/');
  return <LensOrderForm />;
}
