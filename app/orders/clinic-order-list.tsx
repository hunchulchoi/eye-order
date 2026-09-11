'use client';

import { useEffect, useState } from 'react';

type Order = { id: string; orderNo: string; type: 'LENS' | 'SOLUTION'; category: 'ORDER' | 'EXCHANGE'; productName: string; status: string; submittedAt: string };
type Result = { data: Order[]; meta: { page: number; pageSize: number; total: number } };

function localDate(value: string) { return new Intl.DateTimeFormat('ko-KR', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Seoul' }).format(new Date(value)); }

export function ClinicOrderList() {
  const [type, setType] = useState('');
  const [status, setStatus] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [page, setPage] = useState(1);
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams({ page: String(page) });
    if (type) params.set('type', type);
    if (status) params.set('status', status);
    if (from) params.set('from', from);
    if (to) params.set('to', to);
    setLoading(true); setError('');
    fetch(`/api/v1/orders?${params}`, { credentials: 'same-origin', signal: controller.signal })
      .then(async (response) => {
        const payload = await response.json() as Result | { error?: { message?: string } };
        if (!response.ok) throw new Error('error' in payload ? payload.error?.message : undefined);
        setResult(payload as Result);
      })
      .catch((caught) => { if (!controller.signal.aborted) setError(caught instanceof Error && caught.message ? caught.message : '주문 내역을 불러오지 못했습니다.'); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [type, status, from, to, page]);

  const totalPages = result ? Math.max(1, Math.ceil(result.meta.total / result.meta.pageSize)) : 1;
  const resetPage = () => setPage(1);

  return <section className="clinic-orders" aria-labelledby="orders-title">
    <a className="back-link" href="/order">새 주문 선택</a>
    <h1 id="orders-title">내 주문을 확인하세요.</h1>
    <p className="orders-intro">현재 로그인한 거래처의 주문만 표시합니다. 가격은 이 화면에 표시하지 않습니다.</p>
    <div className="order-filters" aria-label="주문 필터">
      <label>유형<select value={type} onChange={(event) => { setType(event.target.value); resetPage(); }}><option value="">전체</option><option value="LENS">렌즈</option><option value="SOLUTION">용액</option></select></label>
      <label>상태<select value={status} onChange={(event) => { setStatus(event.target.value); resetPage(); }}><option value="">전체</option><option value="SUBMITTED">접수</option><option value="CONFIRMED">확인</option><option value="READY">준비</option><option value="SHIPPED">출고</option><option value="CANCELLED">취소</option></select></label>
      <label>접수 시작일<input type="date" value={from} max={to || undefined} onChange={(event) => { setFrom(event.target.value); resetPage(); }} /></label>
      <label>접수 종료일<input type="date" value={to} min={from || undefined} onChange={(event) => { setTo(event.target.value); resetPage(); }} /></label>
    </div>
    <p className="orders-message" aria-live="polite">{loading ? '주문 내역을 불러오는 중입니다.' : error}</p>
    {!loading && !error && result?.data.length === 0 && <p className="empty-orders">조건에 맞는 주문이 없습니다.</p>}
    <ol className="order-list">{result?.data.map((order) => <li key={order.id}><a href={`/orders/${order.id}`}><span className="order-type">{order.type === 'LENS' ? '렌즈' : '용액'} · {order.category === 'EXCHANGE' ? '교환' : '주문'}</span><strong>{order.productName}</strong><span>{order.orderNo}</span><time dateTime={order.submittedAt}>{localDate(order.submittedAt)}</time><b data-status={order.status}>{statusLabel(order.status)}</b></a></li>)}</ol>
    {!loading && !error && result && result.meta.total > 0 && <nav className="clinic-pagination" aria-label="주문 페이지"><span>{result.meta.total}건 중 {page} / {totalPages}페이지</span><div><button type="button" disabled={page === 1} onClick={() => setPage((current) => current - 1)}>이전 20건</button><button type="button" disabled={page >= totalPages} onClick={() => setPage((current) => current + 1)}>다음 20건</button></div></nav>}
  </section>;
}

function statusLabel(status: string) { return ({ SUBMITTED: '접수', CONFIRMED: '확인', READY: '준비', SHIPPED: '출고', CANCELLED: '취소' } as Record<string, string>)[status] ?? status; }
