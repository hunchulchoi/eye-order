'use client';

import { FormEvent, useEffect, useState } from 'react';

type Detail = { orderNo: string; type: 'LENS' | 'SOLUTION'; category: string; productName: string; status: string; version: number; memo: string; submittedAt: string; delivery: { deliveryType: string; recipient: string | null; contact: string | null; address: string | null } | null; shipment: { carrier: string; trackingNo: string; shippedAt: string } | null; eyes?: Array<{ side: string; baseCurve: string; power: string; diameter: string; color: string; engraving: string }>; solution?: { boxQuantity: number } | null };
type Payload = { data?: Detail; error?: { message?: string } };

const cancellableStatuses = new Set(['SUBMITTED', 'CONFIRMED', 'READY']);

export function ClinicOrderDetail({ orderId }: { orderId: string }) {
  const [order, setOrder] = useState<Detail | null>(null);
  const [memo, setMemo] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);

  async function load(signal?: AbortSignal) {
    const response = await fetch(`/api/v1/orders/${orderId}`, { credentials: 'same-origin', signal });
    const payload = await response.json() as Payload;
    if (!response.ok) throw new Error(payload.error?.message ?? '주문을 찾을 수 없습니다.');
    setOrder(payload.data ?? null);
    setMemo(payload.data?.memo ?? '');
  }

  useEffect(() => {
    const controller = new AbortController();
    load(controller.signal).catch((caught) => {
      if (!controller.signal.aborted) setError(caught instanceof Error && caught.message ? caught.message : '주문을 찾을 수 없습니다.');
    });
    return () => controller.abort();
  }, [orderId]);

  async function updateMemo(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!order) return;
    setBusy(true); setError(''); setNotice('');
    try {
      const response = await fetch(`/api/v1/orders/${orderId}`, { method: 'PATCH', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ version: order.version, memo }) });
      const payload = await response.json() as Payload;
      if (!response.ok) throw new Error(payload.error?.message ?? '메모를 저장하지 못했습니다.');
      await load(); setNotice('메모를 저장했습니다.');
    } catch (caught) { setError(caught instanceof Error && caught.message ? caught.message : '메모를 저장하지 못했습니다.'); } finally { setBusy(false); }
  }

  async function cancel() {
    if (!order) return;
    setBusy(true); setError(''); setNotice('');
    try {
      const response = await fetch(`/api/v1/orders/${orderId}/cancel`, { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ version: order.version, reasonCode: 'CLINIC_REQUEST' }) });
      const payload = await response.json() as Payload;
      if (!response.ok) throw new Error(payload.error?.message ?? '주문을 취소하지 못했습니다.');
      await load(); setNotice('주문을 취소했습니다.');
    } catch (caught) { setError(caught instanceof Error && caught.message ? caught.message : '주문을 취소하지 못했습니다.'); } finally { setBusy(false); }
  }

  if (error && !order) return <section className="clinic-orders"><a className="back-link" href="/orders">내 주문으로 돌아가기</a><h1>주문을 찾을 수 없습니다.</h1><p className="orders-message" role="alert">{error}</p></section>;
  if (!order) return <section className="clinic-orders"><p className="orders-message" aria-live="polite">주문을 불러오는 중입니다.</p></section>;

  return <section className="clinic-orders" aria-labelledby="detail-title">
    <a className="back-link" href="/orders">내 주문으로 돌아가기</a>
    <h1 id="detail-title">{order.productName}</h1>
    <p className="detail-meta">{order.orderNo} · {order.type === 'LENS' ? '렌즈' : '용액'} · <b data-status={order.status}>{statusLabel(order.status)}</b></p>
    {(error || notice) && <p className="form-message" role={error ? 'alert' : undefined} aria-live="polite" data-state={notice ? 'success' : 'error'}>{error || notice}</p>}
    {cancellableStatuses.has(order.status) && <div className="clinic-actions">
      {order.status === 'SUBMITTED' && <form onSubmit={updateMemo}><label htmlFor="order-memo">주문 메모</label><textarea id="order-memo" value={memo} maxLength={500} onChange={(event) => setMemo(event.target.value)} disabled={busy} /><button className="submit-order" type="submit" disabled={busy}>{busy ? '처리 중…' : '메모 저장'}</button></form>}
      <button className="cancel-order" type="button" disabled={busy} onClick={cancel}>주문 취소</button>
    </div>}
    <dl className="order-detail"><div><dt>접수 시각</dt><dd>{new Intl.DateTimeFormat('ko-KR', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Seoul' }).format(new Date(order.submittedAt))}</dd></div><div><dt>배송 방식</dt><dd>{order.delivery?.deliveryType === 'DIRECT' ? '직접 배송' : '거래처 수령'}</dd></div>{order.solution && <div><dt>수량</dt><dd>{order.solution.boxQuantity} BOX</dd></div>}{order.eyes?.map((eye) => <div key={eye.side}><dt>{eye.side} 눈</dt><dd>BC {eye.baseCurve} · PWR {eye.power} · DIA {eye.diameter} · {eye.color}</dd></div>)}{order.shipment && <div><dt>가상 송장</dt><dd>{order.shipment.carrier} · {order.shipment.trackingNo}</dd></div>}</dl>
    {order.memo && <aside className="order-demo-note" role="note"><strong>메모</strong><span>{order.memo}</span></aside>}
  </section>;
}

function statusLabel(status: string) { return ({ SUBMITTED: '접수', CONFIRMED: '확인', READY: '준비', SHIPPED: '출고', CANCELLED: '취소' } as Record<string, string>)[status] ?? status; }
