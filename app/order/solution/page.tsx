import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { getSession, sessionCookieName } from '../../../src/server/auth';
import { SolutionOrderForm } from './solution-order-form';

export default async function SolutionOrderPage() {
  const token = (await cookies()).get(sessionCookieName())?.value;
  const session = await getSession(token);
  if (!session || session.role !== 'CLINIC' || !session.clinicId) redirect('/');
  return <SolutionOrderForm />;
}
