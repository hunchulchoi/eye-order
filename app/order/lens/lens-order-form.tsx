'use client';

import { FormEvent, useEffect, useRef, useState } from 'react';

type Product = { id: string; name: string; imageUrl?: string | null };
type Eye = { baseCurve: number; power: number; diameter: number; color: 'CLEAR' | 'BLUE'; engraving: string };
type Receipt = { orderNo: string; status: string };

const initialEye: Eye = { baseCurve: 8.5, power: 0, diameter: 10.5, color: 'CLEAR', engraving: '' };

function asNumber(value: string) { return Number(value); }

export function LensOrderForm() {
  const [products, setProducts] = useState<Product[]>([]);
  const [productId, setProductId] = useState('');
  const [right, setRight] = useState<Eye>(initialEye);
  const [left, setLeft] = useState<Eye>(initialEye);
  const [includeLeft, setIncludeLeft] = useState(false);
  const [deliveryType, setDeliveryType] = useState<'CLINIC' | 'DIRECT'>('CLINIC');
  const [recipient, setRecipient] = useState('');
  const [contact, setContact] = useState('');
  const [address, setAddress] = useState('');
  const [memo, setMemo] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [productError, setProductError] = useState('');
  const [receipt, setReceipt] = useState<Receipt | null>(null);
  const idempotencyKey = useRef<string | null>(null);
  const productSelect = useRef<HTMLSelectElement>(null);
  const selectedProduct = products.find((product) => product.id === productId);

  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/v1/products?type=LENS', { credentials: 'same-origin', signal: controller.signal })
      .then(async (response) => {
        const payload = await response.json() as { data?: Product[] };
        if (!response.ok) throw new Error();
        setProducts(payload.data ?? []);
      })
      .catch(() => { if (!controller.signal.aborted) setError('주문 가능한 가상 상품을 불러오지 못했습니다. 다시 시도해 주세요.'); });
    return () => controller.abort();
  }, []);

  function updateEye(side: 'right' | 'left', field: keyof Eye, value: string) {
    const setter = side === 'right' ? setRight : setLeft;
    setter((eye) => ({ ...eye, [field]: field === 'engraving' || field === 'color' ? value : asNumber(value) } as Eye));
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) return;
    if (!productId) {
      setProductError('상품을 선택해 주세요.');
      productSelect.current?.focus();
      return;
    }
    setError('');
    setReceipt(null);
    setIsSubmitting(true);
    const key = idempotencyKey.current ?? crypto.randomUUID();
    idempotencyKey.current = key;
    try {
      const response = await fetch('/api/v1/orders/lens', {
        method: 'POST', credentials: 'same-origin', headers: { 'content-type': 'application/json', 'Idempotency-Key': key },
        body: JSON.stringify({
          productId, category: 'ORDER',
          eyes: [{ side: 'R', ...right }, ...(includeLeft ? [{ side: 'L', ...left }] : [])],
          delivery: deliveryType === 'DIRECT' ? { deliveryType, recipient, contact, address } : { deliveryType }, memo,
        }),
      });
      const payload = await response.json() as { data?: Receipt; error?: { message?: string; code?: string } };
      if (!response.ok) {
        if (payload.error?.code === 'IDEMPOTENCY_CONFLICT') idempotencyKey.current = null;
        throw new Error(payload.error?.message ?? '주문을 접수하지 못했습니다.');
      }
      setReceipt(payload.data ?? null);
      idempotencyKey.current = null;
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : '주문을 접수하지 못했습니다. 다시 시도해 주세요.');
    } finally { setIsSubmitting(false); }
  }

  return (
    <section className="lens-order" aria-labelledby="lens-title">
      <a className="back-link" href="/order">주문 유형 다시 선택</a>
      <h1 id="lens-title">렌즈 주문을 입력하세요.</h1>
      <p className="lens-intro">모든 선택값은 비임상 가상 데이터입니다. 실제 처방 또는 주문 판단에 사용하지 마세요.</p>
      <form className="lens-form" onSubmit={submit}>
        <label htmlFor="lens-product">가상 상품</label>
        <select ref={productSelect} id="lens-product" value={productId} onChange={(event) => { setProductId(event.target.value); setProductError(''); }} required disabled={!products.length} aria-invalid={Boolean(productError)} aria-describedby={productError ? 'lens-product-error' : undefined}>
          <option value="">상품을 선택하세요</option>{products.map((product) => <option key={product.id} value={product.id}>{product.name}</option>)}
        </select>
        {productError && <p id="lens-product-error" className="field-error" role="alert">{productError}</p>}
        {selectedProduct?.imageUrl && <div className="selected-product-image"><img src={selectedProduct.imageUrl} alt="" width="72" height="72" /><span>{selectedProduct.name}의 가상 상품 이미지</span></div>}
        <fieldset><legend>입력할 눈</legend><label className="check-label"><input type="checkbox" checked={includeLeft} onChange={(event) => setIncludeLeft(event.target.checked)} /> 양안 입력</label></fieldset>
        <EyeFields title="오른쪽 눈 (R)" eye={right} onChange={(field, value) => updateEye('right', field, value)} />
        {includeLeft && <EyeFields title="왼쪽 눈 (L)" eye={left} onChange={(field, value) => updateEye('left', field, value)} />}
        <fieldset><legend>배송 방식</legend><div className="delivery-choice"><label><input type="radio" name="delivery" checked={deliveryType === 'CLINIC'} onChange={() => setDeliveryType('CLINIC')} /> 거래처 수령</label><label><input type="radio" name="delivery" checked={deliveryType === 'DIRECT'} onChange={() => setDeliveryType('DIRECT')} /> 직접 배송</label></div></fieldset>
        {deliveryType === 'DIRECT' && <div className="delivery-fields"><label>수령인<input value={recipient} onChange={(event) => setRecipient(event.target.value)} maxLength={100} required /></label><label>연락처<input value={contact} onChange={(event) => setContact(event.target.value)} maxLength={30} required /></label><label>주소<input value={address} onChange={(event) => setAddress(event.target.value)} maxLength={300} required /></label></div>}
        <label htmlFor="lens-memo">메모 <span>(선택)</span></label><textarea id="lens-memo" value={memo} onChange={(event) => setMemo(event.target.value)} maxLength={500} rows={3} />
        <p className="form-message" data-state={error ? 'error' : receipt ? 'success' : 'idle'} aria-live="polite">{error || (receipt ? <>접수번호 {receipt.orderNo} · {receipt.status} · <a href="/orders">내 주문 보기</a></> : '')}</p>
        <button className="submit-order" type="submit" disabled={isSubmitting || !products.length}>{isSubmitting ? '주문 접수 중' : '가상 렌즈 주문 접수'}</button>
      </form>
    </section>
  );
}

function EyeFields({ title, eye, onChange }: { title: string; eye: Eye; onChange: (field: keyof Eye, value: string) => void }) {
  return <fieldset className="eye-fields"><legend>{title}</legend><label>BC<select value={eye.baseCurve} onChange={(event) => onChange('baseCurve', event.target.value)}><option value="8">8.0</option><option value="8.5">8.5</option><option value="9">9.0</option></select></label><label>PWR<select value={eye.power} onChange={(event) => onChange('power', event.target.value)}><option value="-1">-1.0</option><option value="0">0.0</option><option value="1">1.0</option></select></label><label>DIA<select value={eye.diameter} onChange={(event) => onChange('diameter', event.target.value)}><option value="10">10.0</option><option value="10.5">10.5</option><option value="11">11.0</option></select></label><label>가상 색상<select value={eye.color} onChange={(event) => onChange('color', event.target.value)}><option value="CLEAR">CLEAR</option><option value="BLUE">BLUE</option></select></label><label className="engraving-field">가상 각인 <span>(선택, 20자)</span><input value={eye.engraving} onChange={(event) => onChange('engraving', event.target.value)} maxLength={20} /></label></fieldset>;
}
