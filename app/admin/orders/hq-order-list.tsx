'use client';

import { flexRender, getCoreRowModel, type ColumnDef, type SortingState, useReactTable } from '@tanstack/react-table';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';

type Order = { id: string; orderNo: string; clinicName: string; type: 'LENS' | 'SOLUTION'; productName: string; status: string; submittedAt: string };
type Result = { data: Order[]; meta: { page: number; pageSize: number; total: number } };
type Suggestion = { kind: string; id: string; label: string; detail: string; href: string };
const statusLabel = (value: string) => ({ SUBMITTED: '접수', CONFIRMED: '확인', READY: '준비', SHIPPED: '출고', CANCELLED: '취소' } as Record<string, string>)[value] ?? value;
const date = (value: string) => new Intl.DateTimeFormat('ko-KR', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Seoul' }).format(new Date(value));

export function HqOrderList() {
  const initial = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const [type, setType] = useState(() => initial.get('type') ?? '');
  const [status, setStatus] = useState(() => initial.get('status') ?? '');
  const [from, setFrom] = useState(() => initial.get('from') ?? '');
  const [to, setTo] = useState(() => initial.get('to') ?? '');
  const [query, setQuery] = useState(() => initial.get('q') ?? '');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(() => Number(initial.get('page') ?? '1'));
  const [pageSize, setPageSize] = useState(() => Number(initial.get('pageSize') ?? '20'));
  const [sorting, setSorting] = useState<SortingState>(() => (initial.get('sort') ?? 'submittedAt:desc').split(',').map((part) => { const [id, direction] = part.split(':'); return { id, desc: direction === 'desc' }; }));
  const [result, setResult] = useState<Result | null>(null);
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [reload, setReload] = useState(0);

  useEffect(() => { const timer = window.setTimeout(() => setSearch(query.trim()), 250); return () => window.clearTimeout(timer); }, [query]);
  const validSearch = [...search.replaceAll(/\s+/g, '')].length >= 2;
  const request = useMemo(() => {
    const next = new URLSearchParams({ page: String(page), pageSize: String(pageSize), sort: sorting.map((item) => `${item.id}:${item.desc ? 'desc' : 'asc'}`).join(',') });
    if (type) next.set('type', type); if (status) next.set('status', status); if (from) next.set('from', from); if (to) next.set('to', to); if (validSearch) next.set('q', search);
    return next;
  }, [page, pageSize, sorting, type, status, from, to, search, validSearch]);
  useEffect(() => { router.replace(`${pathname}?${request}`, { scroll: false }); }, [pathname, request, router]);
  useEffect(() => {
    const controller = new AbortController(); setLoading(true);
    fetch(`/api/v1/admin/orders?${request}`, { credentials: 'same-origin', signal: controller.signal }).then(async (response) => {
      const payload = await response.json() as Result | { error?: { message?: string } };
      if (!response.ok) throw new Error('error' in payload ? payload.error?.message : '주문 목록을 불러오지 못했습니다.');
      setResult(payload as Result); setError('');
    }).catch((caught) => { if (!controller.signal.aborted) setError(caught instanceof Error ? caught.message : '주문 목록을 불러오지 못했습니다.'); }).finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [reload, request]);
  useEffect(() => {
    if (!validSearch) { setSuggestions([]); return; }
    const controller = new AbortController();
    fetch(`/api/v1/admin/search?${new URLSearchParams({ q: search })}`, { credentials: 'same-origin', signal: controller.signal }).then(async (response) => {
      const payload = await response.json() as { data?: Suggestion[] }; if (!response.ok) throw new Error(); setSuggestions(payload.data ?? []);
    }).catch(() => { if (!controller.signal.aborted) setSuggestions([]); });
    return () => controller.abort();
  }, [search, validSearch]);

  const columns = useMemo<ColumnDef<Order>[]>(() => [
    { accessorKey: 'orderNo', header: '주문', cell: ({ row }) => <><a href={`/admin/orders/${row.original.id}`}>{row.original.orderNo}</a><small>{row.original.type === 'LENS' ? '렌즈' : '용액'}</small></> },
    { accessorKey: 'clinicName', header: '거래처' }, { accessorKey: 'productName', header: '상품' },
    { accessorKey: 'status', header: '상태', cell: ({ getValue }) => <b data-status={String(getValue())}>{statusLabel(String(getValue()))}</b> },
    { accessorKey: 'submittedAt', header: '접수 시각', cell: ({ getValue }) => date(String(getValue())) },
  ], []);
  const table = useReactTable({ data: result?.data ?? [], columns, getCoreRowModel: getCoreRowModel(), manualPagination: true, manualSorting: true, manualFiltering: true, pageCount: Math.max(1, Math.ceil((result?.meta.total ?? 0) / pageSize)), state: { sorting, pagination: { pageIndex: page - 1, pageSize } }, onSortingChange: (update) => { const next = typeof update === 'function' ? update(sorting) : update; setSorting(next); setPage(1); } });
  const filter = (update: (value: string) => void, value: string) => { update(value); setPage(1); };
  const empty = !loading && !error && result?.data.length === 0;

  return <section className="hq-orders" aria-labelledby="hq-orders-title">
    <nav className="hq-nav" aria-label="본사 메뉴"><a href="/admin/clinics">거래처 관리</a><a href="/admin/products">상품 관리</a><a href={`/admin/exports?${request}`}>현재 조건 Excel 반출</a></nav>
    <h1 id="hq-orders-title">주문 현황을 확인하세요.</h1><p>본사 전용 가상 주문 목록입니다. 가격은 이 화면에 표시하지 않습니다.</p>
    <div className="order-filters" aria-label="본사 주문 필터"><label className="order-search">주문 검색<input value={query} onChange={(event) => filter(setQuery, event.target.value)} placeholder="주문 상품 또는 거래처 검색" /></label>{suggestions.length > 0 && <nav className="search-suggestions" aria-label="검색 제안"><ul>{suggestions.map((item) => <li key={`${item.kind}-${item.id}`}><a href={item.href}><strong>{item.label}</strong><span>{item.detail}</span></a></li>)}</ul></nav>}<label>유형<select value={type} onChange={(event) => filter(setType, event.target.value)}><option value="">전체</option><option value="LENS">렌즈</option><option value="SOLUTION">용액</option></select></label><label>상태<select value={status} onChange={(event) => filter(setStatus, event.target.value)}><option value="">전체</option><option value="SUBMITTED">접수</option><option value="CONFIRMED">확인</option><option value="READY">준비</option><option value="SHIPPED">출고</option><option value="CANCELLED">취소</option></select></label><label>접수 시작일<input type="date" value={from} onChange={(event) => filter(setFrom, event.target.value)} /></label><label>접수 종료일<input type="date" min={from || undefined} value={to} onChange={(event) => filter(setTo, event.target.value)} /></label><label>페이지당<select value={pageSize} onChange={(event) => { setPageSize(Number(event.target.value)); setPage(1); }}><option value="20">20건</option><option value="50">50건</option><option value="100">100건</option></select></label></div>
    <p className="orders-message" aria-live="polite">{!validSearch && search ? '검색어는 두 글자 이상 입력해 주세요.' : loading ? '주문 목록을 불러오는 중입니다.' : error}{error && <button type="button" onClick={() => setReload((value) => value + 1)}>다시 시도</button>}</p>
    {empty && <p className="empty-orders" role="status">조건에 맞는 주문이 없습니다.</p>}
    <div className="hq-order-table" role="region" aria-label="본사 주문 목록" tabIndex={0}><table><thead>{table.getHeaderGroups().map((group) => <tr key={group.id}>{group.headers.map((header) => <th key={header.id}><button type="button" onClick={header.column.getToggleSortingHandler()}>{String(header.column.columnDef.header)} {header.column.getIsSorted() === 'asc' ? '↑' : header.column.getIsSorted() === 'desc' ? '↓' : ''}</button></th>)}</tr>)}</thead><tbody>{table.getRowModel().rows.map((row) => <tr key={row.id}>{row.getVisibleCells().map((cell) => <td key={cell.id}>{flexRender(cell.column.columnDef.cell, cell.getContext())}</td>)}</tr>)}</tbody></table></div>
    <ol className="hq-order-cards">{result?.data.map((order) => <li key={order.id}><a href={`/admin/orders/${order.id}`}><strong>{order.orderNo}</strong><span>{order.clinicName} · {order.productName}</span><b data-status={order.status}>{statusLabel(order.status)}</b><time>{date(order.submittedAt)}</time></a></li>)}</ol>
    <nav className="table-pagination" aria-label="주문 페이지"><button type="button" disabled={loading || page <= 1} onClick={() => setPage(page - 1)}>이전</button><span>{page} / {table.getPageCount()} · {result?.meta.total ?? 0}건</span><button type="button" disabled={loading || page >= table.getPageCount()} onClick={() => setPage(page + 1)}>다음</button></nav>
  </section>;
}
