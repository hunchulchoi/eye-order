'use client';

import { FormEvent, useState } from 'react';
import { useSearchParams } from 'next/navigation';

export function OrderExportForm() {
  const initial = useSearchParams();
  const [type, setType] = useState(() => initial.get('type') ?? '');
  const [status, setStatus] = useState(() => initial.get('status') ?? '');
  const [from, setFrom] = useState(() => initial.get('from') ?? '');
  const [to, setTo] = useState(() => initial.get('to') ?? '');
  const [query] = useState(() => initial.get('q') ?? '');
  const [sort] = useState(() => initial.get('sort') ?? 'submittedAt:desc');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (busy) return;
    setBusy(true); setError(''); setNotice('');
    const params = new URLSearchParams();
    if (type) params.set('type', type); if (status) params.set('status', status); if (from) params.set('from', from); if (to) params.set('to', to); if (query) params.set('q', query); params.set('sort', sort);
    try {
      const response = await fetch(`/api/v1/admin/exports/orders?${params}`, { method: 'POST', credentials: 'same-origin' });
      if (!response.ok) { const payload = await response.json() as { error?: { message?: string } }; throw new Error(payload.error?.message ?? '반출 조건을 확인해 주세요.'); }
      const blob = await response.blob();
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob); link.download = 'eye-order-demo.xlsx'; document.body.append(link); link.click(); link.remove(); URL.revokeObjectURL(link.href);
      const count = response.headers.get('X-Export-Row-Count') ?? '0';
      setNotice(`${count}건을 XLSX로 반출했고 감사 기록을 남겼습니다.`);
    } catch (caught) { setError(caught instanceof Error ? caught.message : '반출하지 못했습니다.'); }
    finally { setBusy(false); }
  }
  return <section className="export-panel" aria-labelledby="export-title"><a className="back-link" href="/admin/orders">주문 현황으로 돌아가기</a><h1 id="export-title">주문 Excel을 반출하세요.</h1><p>렌즈와 용액은 별도 시트로 생성됩니다. 최대 10,000건이며, 반출 행 수와 조건은 본사 감사 기록으로 남습니다.</p>{(query || sort !== 'submittedAt:desc') && <p className="filter-help" role="status">주문 목록에서 전달된 검색·정렬 조건도 동일하게 반출합니다.</p>}<form onSubmit={submit}><label>유형<select value={type} onChange={(event) => setType(event.target.value)}><option value="">전체</option><option value="LENS">렌즈</option><option value="SOLUTION">용액</option></select></label><label>상태<select value={status} onChange={(event) => setStatus(event.target.value)}><option value="">전체</option><option value="SUBMITTED">접수</option><option value="CONFIRMED">확인</option><option value="READY">준비</option><option value="SHIPPED">출고</option><option value="CANCELLED">취소</option></select></label><label>시작일<input type="date" value={from} onChange={(event) => setFrom(event.target.value)} /></label><label>종료일<input type="date" value={to} onChange={(event) => setTo(event.target.value)} min={from || undefined} /></label><button className="submit-order" disabled={busy}>{busy ? '반출 파일 생성 중' : 'XLSX 반출'}</button></form><p className="form-message" data-state={error ? 'error' : notice ? 'success' : 'idle'} aria-live="polite">{error || notice}</p></section>;
}
