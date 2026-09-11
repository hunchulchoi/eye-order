'use client';

import { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';

type Order = { id: string; orderNo: string; clinicName: string; type: 'LENS' | 'SOLUTION'; productName: string; status: string; submittedAt: string };
type Result = { data: Order[]; meta: { total: number } };
type Suggestion = { kind: 'ORDER' | 'CLINIC' | 'PRODUCT'; id: string; label: string; detail: string; href: string };

function localDate(value: string) { return new Intl.DateTimeFormat('ko-KR', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Seoul' }).format(new Date(value)); }

export function HqOrderList() {
  const searchParams = useSearchParams();
  const [type, setType] = useState('');
  const [status, setStatus] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [query, setQuery] = useState(() => searchParams.get('q') ?? '');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [result, setResult] = useState<Result | null>(null);
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  useEffect(() => { const timer = window.setTimeout(() => setDebouncedQuery(query.trim()), 250); return () => window.clearTimeout(timer); }, [query]);
  useEffect(() => {
    if ([...debouncedQuery.replaceAll(/\s+/g, '')].length < 2) { setSuggestions([]); return; }
    const controller = new AbortController();
    fetch(`/api/v1/admin/search?${new URLSearchParams({ q: debouncedQuery })}`, { credentials: 'same-origin', signal: controller.signal })
      .then(async (response) => { const payload = await response.json() as { data?: Suggestion[] }; if (!response.ok) throw new Error(); setSuggestions(payload.data ?? []); })
      .catch(() => { if (!controller.signal.aborted) setSuggestions([]); });
    return () => controller.abort();
  }, [debouncedQuery]);
  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams({ page: '1' });
    if (type) params.set('type', type); if (status) params.set('status', status); if (from) params.set('from', from); if (to) params.set('to', to); if ([...debouncedQuery.replaceAll(/\s+/g, '')].length >= 2) params.set('q', debouncedQuery);
    setLoading(true); setError('');
    fetch(`/api/v1/admin/orders?${params}`, { credentials: 'same-origin', signal: controller.signal })
      .then(async (response) => { const payload = await response.json() as Result | { error?: { message?: string } }; if (!response.ok) throw new Error('error' in payload ? payload.error?.message : undefined); setResult(payload as Result); })
      .catch((caught) => { if (!controller.signal.aborted) setError(caught instanceof Error && caught.message ? caught.message : '주문 목록을 불러오지 못했습니다.'); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [type, status, from, to, debouncedQuery]);
  const searchError = debouncedQuery && [...debouncedQuery.replaceAll(/\s+/g, '')].length < 2 ? '검색어는 두 글자 이상 입력해 주세요.' : '';
  return <section className="hq-orders" aria-labelledby="hq-orders-title"><nav className="hq-nav" aria-label="본사 메뉴"><a href="/admin/master-data">거래처·상품 관리</a><a href="/admin/exports">Excel 반출</a></nav><h1 id="hq-orders-title">주문 현황을 확인하세요.</h1><p>본사 전용 가상 주문 목록입니다. 가격은 이 화면에 표시하지 않습니다.</p><div className="order-filters" aria-label="본사 주문 필터"><label className="order-search">주문 검색<input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="주문 상품 또는 거래처 검색" aria-describedby="order-search-help" /></label><span id="order-search-help" className="filter-help">상품명·거래처명만 검색하며, 한글 초성 두 글자(예: ㄴㄱ)도 가능합니다.</span>{suggestions.length > 0 && <nav className="search-suggestions" aria-label="검색 제안"><ul>{suggestions.map((suggestion) => <li key={`${suggestion.kind}-${suggestion.id}`}><a href={suggestion.href}><strong>{suggestion.label}</strong><span>{suggestion.detail}</span></a></li>)}</ul></nav>}<label>유형<select value={type} onChange={(event) => setType(event.target.value)}><option value="">전체</option><option value="LENS">렌즈</option><option value="SOLUTION">용액</option></select></label><label>상태<select value={status} onChange={(event) => setStatus(event.target.value)}><option value="">전체</option><option value="SUBMITTED">접수</option><option value="CONFIRMED">확인</option><option value="READY">준비</option><option value="SHIPPED">출고</option><option value="CANCELLED">취소</option></select></label><label>접수 시작일<input type="date" value={from} onChange={(event) => setFrom(event.target.value)} /></label><label>접수 종료일<input type="date" value={to} min={from || undefined} onChange={(event) => setTo(event.target.value)} /></label></div><p className="orders-message" aria-live="polite">{searchError || (loading ? '주문 목록을 불러오는 중입니다.' : error)}</p>{!loading && !error && !searchError && result?.data.length === 0 && <p className="empty-orders">조건에 맞는 주문이 없습니다.</p>}<div className="hq-order-table" role="region" aria-label="본사 주문 목록" tabIndex={0}><table><thead><tr><th>주문</th><th>거래처</th><th>상품</th><th>상태</th><th>접수 시각</th></tr></thead><tbody>{result?.data.map((order) => <tr key={order.id}><td><a href={`/admin/orders/${order.id}`}>{order.orderNo}</a><small>{order.type === 'LENS' ? '렌즈' : '용액'}</small></td><td>{order.clinicName}</td><td>{order.productName}</td><td><b data-status={order.status}>{statusLabel(order.status)}</b></td><td>{localDate(order.submittedAt)}</td></tr>)}</tbody></table></div></section>;
}

function statusLabel(status: string) { return ({ SUBMITTED: '접수', CONFIRMED: '확인', READY: '준비', SHIPPED: '출고', CANCELLED: '취소' } as Record<string, string>)[status] ?? status; }
