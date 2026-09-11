'use client';

import { FormEvent, useEffect, useState } from 'react';

type Clinic = { id: string; code: string; name: string; status: 'ACTIVE' | 'SUSPENDED' };
type Product = { id: string; type: 'LENS' | 'SOLUTION'; name: string; saleStatus: 'ACTIVE' | 'SUSPENDED'; imageKey?: string | null };

export function MasterDataPanel() {
  const [clinics, setClinics] = useState<Clinic[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState('');
  const [clinicCode, setClinicCode] = useState('');
  const [clinicName, setClinicName] = useState('');
  const [productName, setProductName] = useState('');
  const [productType, setProductType] = useState<Product['type']>('LENS');
  async function load() {
    const [clinicResponse, productResponse] = await Promise.all([fetch('/api/v1/admin/clinics', { credentials: 'same-origin' }), fetch('/api/v1/admin/products', { credentials: 'same-origin' })]);
    const clinicsPayload = await clinicResponse.json() as { data?: Clinic[]; error?: { message?: string } };
    const productsPayload = await productResponse.json() as { data?: Product[]; error?: { message?: string } };
    if (!clinicResponse.ok || !productResponse.ok) throw new Error(clinicsPayload.error?.message ?? productsPayload.error?.message ?? '기준정보를 불러오지 못했습니다.');
    setClinics(clinicsPayload.data ?? []); setProducts(productsPayload.data ?? []);
  }
  useEffect(() => { load().catch((caught) => setError(caught instanceof Error ? caught.message : '기준정보를 불러오지 못했습니다.')); }, []);
  async function patch(kind: 'clinics' | 'products', id: string, payload: object) {
    setBusy(id); setError('');
    try {
      const response = await fetch(`/api/v1/admin/${kind}/${id}`, { method: 'PATCH', credentials: 'same-origin', headers: { 'content-type': 'application/json' }, body: JSON.stringify(payload) });
      const result = await response.json() as { error?: { message?: string } };
      if (!response.ok) throw new Error(result.error?.message ?? '상태를 변경하지 못했습니다.');
      await load();
    } catch (caught) { setError(caught instanceof Error ? caught.message : '상태를 변경하지 못했습니다.'); }
    finally { setBusy(''); }
  }
  async function uploadImage(productId: string, file: File) {
    setBusy(productId); setError('');
    try {
      const form = new FormData(); form.append('image', file);
      const response = await fetch(`/api/v1/admin/products/${productId}/image`, { method: 'POST', credentials: 'same-origin', body: form });
      const result = await response.json() as { error?: { message?: string } };
      if (!response.ok) throw new Error(result.error?.message ?? '이미지를 등록하지 못했습니다.');
      await load();
    } catch (caught) { setError(caught instanceof Error ? caught.message : '이미지를 등록하지 못했습니다.'); }
    finally { setBusy(''); }
  }
  async function create(event: FormEvent<HTMLFormElement>, kind: 'clinics' | 'products') {
    event.preventDefault();
    const key = `new-${kind}`; setBusy(key); setError('');
    const payload = kind === 'clinics' ? { code: clinicCode, name: clinicName } : { type: productType, name: productName };
    try {
      const response = await fetch(`/api/v1/admin/${kind}`, { method: 'POST', credentials: 'same-origin', headers: { 'content-type': 'application/json' }, body: JSON.stringify(payload) });
      const result = await response.json() as { error?: { message?: string } };
      if (!response.ok) throw new Error(result.error?.message ?? '기준정보를 추가하지 못했습니다.');
      if (kind === 'clinics') { setClinicCode(''); setClinicName(''); } else setProductName('');
      await load();
    } catch (caught) { setError(caught instanceof Error ? caught.message : '기준정보를 추가하지 못했습니다.'); }
    finally { setBusy(''); }
  }
  return <section className="master-data" aria-labelledby="master-title"><a className="back-link" href="/admin/orders">주문 현황으로 돌아가기</a><h1 id="master-title">거래처와 상품을 관리하세요.</h1><p>본사 전용 가상 기준정보입니다. 상태를 중지하면 새 로그인 또는 새 주문이 제한될 수 있습니다.</p><p><a className="back-link" href="/admin/prices">기록용 단가 관리</a> · <a className="back-link" href="/admin/accounts">가상 계정 관리</a></p><p className="orders-message" aria-live="polite">{error}</p><div className="master-columns"><section><h2>거래처</h2><form className="master-create" onSubmit={(event) => create(event, 'clinics')}><label>거래처 코드<input value={clinicCode} onChange={(event) => setClinicCode(event.target.value)} maxLength={40} required /></label><label>거래처명<input value={clinicName} onChange={(event) => setClinicName(event.target.value)} maxLength={100} required /></label><button className="submit-order" disabled={busy === 'new-clinics'}>가상 거래처 추가</button></form><ul>{clinics.map((clinic) => <li key={clinic.id}><div><strong>{clinic.name}</strong><span>{clinic.code}</span></div><b data-status={clinic.status}>{clinic.status === 'ACTIVE' ? '사용' : '중지'}</b><button disabled={busy === clinic.id} onClick={() => patch('clinics', clinic.id, { status: clinic.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE' })}>{clinic.status === 'ACTIVE' ? '사용 중지' : '사용 재개'}</button></li>)}</ul></section><section><h2>상품</h2><form className="master-create" onSubmit={(event) => create(event, 'products')}><label>상품 유형<select value={productType} onChange={(event) => setProductType(event.target.value as Product['type'])}><option value="LENS">렌즈</option><option value="SOLUTION">용액</option></select></label><label>상품명<input value={productName} onChange={(event) => setProductName(event.target.value)} maxLength={120} required /></label><button className="submit-order" disabled={busy === 'new-products'}>가상 상품 추가</button></form><ul>{products.map((product) => <li key={product.id}><div className="product-entry">{product.imageKey ? <img src={`/api/v1/products/${product.id}/image`} alt="" width="48" height="48" /> : <span className="product-image-placeholder" aria-hidden="true" />}<div><strong>{product.name}</strong><span>{product.type === 'LENS' ? '렌즈' : '용액'}</span></div></div><b data-status={product.saleStatus}>{product.saleStatus === 'ACTIVE' ? '판매 중' : '판매 중지'}</b><button disabled={busy === product.id} onClick={() => patch('products', product.id, { saleStatus: product.saleStatus === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE' })}>{product.saleStatus === 'ACTIVE' ? '판매 중지' : '판매 재개'}</button><label className="image-upload">상품 이미지<input type="file" accept="image/jpeg,image/png,image/webp" disabled={busy === product.id} onChange={(event) => { const file = event.target.files?.[0]; if (file) void uploadImage(product.id, file); event.currentTarget.value = ''; }} /></label></li>)}</ul></section></div></section>;
}
