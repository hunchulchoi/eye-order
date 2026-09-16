'use client';

import { FormEvent, useEffect, useState } from 'react';

type Detail = { orderNo: string; clinicName: string; productName: string; type: string; status: 'SUBMITTED' | 'CONFIRMED' | 'READY' | 'SHIPPED' | 'CANCELLED'; version: number; submittedAt: string; shipment: { carrier: string; trackingNo: string } | null; events: Array<{ action: string; fromStatus: string | null; toStatus: string | null; reason: string | null; actor: string; actorRole: 'HQ' | 'CLINIC' | 'SYSTEM'; createdAt: string }> };
const next: Record<string, string | undefined> = { SUBMITTED: 'CONFIRMED', CONFIRMED: 'READY' };
const labels: Record<string, string> = { SUBMITTED: '접수', CONFIRMED: '확인', READY: '준비', SHIPPED: '출고', CANCELLED: '취소' };

export function HqOrderDetail({ orderId }: { orderId: string }) {
  const [order, setOrder] = useState<Detail | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [carrier, setCarrier] = useState('가상 택배');
  const [trackingNo, setTrackingNo] = useState('');
  const [reasonCode, setReasonCode] = useState('HQ_REQUEST');
  async function load() {
    const response = await fetch(`/api/v1/admin/orders/${orderId}`, { credentials: 'same-origin' });
    const payload = await response.json() as { data?: Detail; error?: { message?: string } };
    if (!response.ok) throw new Error(payload.error?.message ?? '주문을 찾을 수 없습니다.');
    setOrder(payload.data ?? null);
  }
  useEffect(() => { load().catch((caught) => setError(caught instanceof Error ? caught.message : '주문을 불러오지 못했습니다.')); }, [orderId]);
  async function transition(toStatus: string, reason?: string) {
    if (!order || busy) return;
    setBusy(true); setError(''); setNotice('');
    try {
      const response = await fetch(`/api/v1/admin/orders/${orderId}/transitions`, { method: 'POST', credentials: 'same-origin', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ version: order.version, toStatus, ...(reason ? { reasonCode: reason } : {}) }) });
      const payload = await response.json() as { error?: { message?: string } };
      if (!response.ok) throw new Error(payload.error?.message ?? '상태 변경을 확인해 주세요.');
      setNotice('상태를 변경했습니다. 최신 주문 정보를 불러왔습니다.');
    } catch (caught) { setError(caught instanceof Error ? caught.message : '상태를 변경하지 못했습니다. 최신 정보를 확인해 주세요.'); }
    finally { await load().catch(() => undefined); setBusy(false); }
  }
  async function ship(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (!order || busy) return;
    setBusy(true); setError(''); setNotice('');
    try {
      const response = await fetch(`/api/v1/admin/orders/${orderId}/shipment`, { method: 'PUT', credentials: 'same-origin', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ version: order.version, carrier, trackingNo }) });
      const payload = await response.json() as { error?: { message?: string } };
      if (!response.ok) throw new Error(payload.error?.message ?? '송장·출고 정보를 확인해 주세요.');
      setNotice('가상 송장을 기록하고 출고 처리했습니다. 최신 주문 정보를 불러왔습니다.');
    } catch (caught) { setError(caught instanceof Error ? caught.message : '출고 처리하지 못했습니다. 최신 정보를 확인해 주세요.'); }
    finally { await load().catch(() => undefined); setBusy(false); }
  }
  async function correctShipment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (!order || busy) return;
    setBusy(true); setError(''); setNotice('');
    try {
      const response = await fetch(`/api/v1/admin/orders/${orderId}/corrections`, { method: 'POST', credentials: 'same-origin', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ reasonCode }) });
      const payload = await response.json() as { error?: { message?: string } };
      if (!response.ok) throw new Error(payload.error?.message ?? '출고 정정을 기록할 수 없습니다.');
      setNotice('출고 정정 사유를 이력으로 기록했습니다. 원주문과 송장은 변경하지 않았습니다.');
    } catch (caught) { setError(caught instanceof Error ? caught.message : '출고 정정을 기록하지 못했습니다.'); }
    finally { await load().catch(() => undefined); setBusy(false); }
  }
  if (error && !order) return <section className="hq-orders"><a className="back-link" href="/admin/orders">목록으로 돌아가기</a><h1>주문을 찾을 수 없습니다.</h1><p className="orders-message" role="alert">{error}</p></section>;
  if (!order) return <section className="hq-orders"><p className="orders-message" aria-live="polite">주문을 불러오는 중입니다.</p></section>;
  const advance = next[order.status];
  return <section className="hq-orders" aria-labelledby="hq-detail-title"><a className="back-link" href="/admin/orders">목록으로 돌아가기</a><h1 id="hq-detail-title">{order.productName}</h1><p className="detail-meta">{order.orderNo} · {order.clinicName} · <b data-status={order.status}>{labels[order.status]}</b></p><div className="hq-actions"><p aria-live="polite" className="form-message" data-state={error ? 'error' : notice ? 'success' : 'idle'}>{error || notice}</p>{advance && <button className="submit-order" type="button" disabled={busy} onClick={() => transition(advance)}>{labels[advance]} 처리</button>}{['SUBMITTED', 'CONFIRMED', 'READY'].includes(order.status) && <label className="cancel-control">취소 사유<select value={reasonCode} onChange={(event) => setReasonCode(event.target.value)}><option value="HQ_REQUEST">본사 요청</option><option value="CLINIC_REQUEST">거래처 요청</option><option value="DEMO_CORRECTION">데모 정정</option></select><button type="button" disabled={busy} onClick={() => transition('CANCELLED', reasonCode)}>주문 취소</button></label>}</div>{order.status === 'READY' && <form className="shipment-form" onSubmit={ship}><h2>가상 송장 입력</h2><label>가상 택배사<input value={carrier} onChange={(event) => setCarrier(event.target.value)} maxLength={100} required /></label><label>송장번호<input value={trackingNo} onChange={(event) => setTrackingNo(event.target.value)} maxLength={100} required /></label><button className="submit-order" disabled={busy}>송장 기록 후 출고</button></form>}{order.status === 'SHIPPED' && <form className="shipment-form" onSubmit={correctShipment}><h2>출고 후 정정 기록</h2><label>정정 사유<select value={reasonCode} onChange={(event) => setReasonCode(event.target.value)}><option value="TRACKING_CORRECTION">송장 정정 기록</option><option value="DEMO_CORRECTION">데모 정정</option></select></label><button className="submit-order" disabled={busy}>정정 사유 기록</button></form>}<dl className="order-detail"><div><dt>버전</dt><dd>{order.version}</dd></div>{order.shipment && <div><dt>가상 송장</dt><dd>{order.shipment.carrier} · {order.shipment.trackingNo}</dd></div>}</dl><h2 className="event-title">처리 이력</h2><ol className="event-list">{order.events.map((event, index) => <li key={`${event.action}-${event.createdAt}-${index}`}><strong>{event.action}</strong><span>{event.fromStatus ? `${labels[event.fromStatus] ?? event.fromStatus} → ` : ''}{event.toStatus ? labels[event.toStatus] ?? event.toStatus : '기록'}{event.reason ? ` · ${event.reason}` : ''}</span><span>처리자: {event.actor} ({event.actorRole === 'HQ' ? '본사' : event.actorRole === 'CLINIC' ? '거래처' : '시스템'})</span><time dateTime={event.createdAt}>{new Intl.DateTimeFormat('ko-KR', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Seoul' }).format(new Date(event.createdAt))}</time></li>)}</ol></section>;
}
