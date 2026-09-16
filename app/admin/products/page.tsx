import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { getSession, sessionCookieName } from '../../../src/server/auth';
import { MasterDataPanel } from '../master-data/master-data-panel';

export const metadata: Metadata = { title: '본사 상품 관리', description: '본사 가상 상품을 등록하고 판매 상태와 이미지를 관리합니다.', openGraph: { title: '본사 상품 관리', description: '가상 상품 관리 화면입니다.', url: '/admin/products' } };

export default async function ProductsPage() {
  const token = (await cookies()).get(sessionCookieName())?.value;
  const session = await getSession(token);
  if (!session || session.role !== 'HQ') redirect('/');
  return <MasterDataPanel scope="products" />;
}
