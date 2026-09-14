'use client';

import { flexRender, getCoreRowModel, getFilteredRowModel, getSortedRowModel, type ColumnDef, type SortingState, useReactTable } from '@tanstack/react-table';
import { FormEvent, useEffect, useMemo, useState } from 'react';

type Clinic = { id: string; code: string; name: string; status: string };
type Product = { id: string; name: string; type: string };
type Price = { productId: string; productName: string; amount: string; updatedAt: string };

export function ClinicPricePanel() {
  const [clinics, setClinics] = useState<Clinic[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [clinicId, setClinicId] = useState('');
  const [productId, setProductId] = useState('');
  const [amount, setAmount] = useState('');
  const [prices, setPrices] = useState<Price[]>([]);
  const [sorting, setSorting] = useState<SortingState>([]);
  const [query, setQuery] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    Promise.all([fetch('/api/v1/admin/clinics', { credentials: 'same-origin' }), fetch('/api/v1/admin/products', { credentials: 'same-origin' })])
      .then(async ([clinicsResponse, productsResponse]) => {
        const clinicPayload = await clinicsResponse.json() as { data?: Clinic[] }; const productPayload = await productsResponse.json() as { data?: Product[] };
        if (!clinicsResponse.ok || !productsResponse.ok) throw new Error();
        setClinics((clinicPayload.data ?? []).filter((clinic) => clinic.status === 'ACTIVE')); setProducts(productPayload.data ?? []);
      }).catch(() => setError('기준정보를 불러오지 못했습니다.'));
  }, []);
  async function loadPrices(id: string) {
    if (!id) { setPrices([]); return; }
    const response = await fetch(`/api/v1/admin/clinics/${id}/prices`, { credentials: 'same-origin' });
    const payload = await response.json() as { data?: Price[]; error?: { message?: string } };
    if (!response.ok) throw new Error(payload.error?.message ?? '단가를 불러오지 못했습니다.');
    setPrices(payload.data ?? []);
  }
  useEffect(() => { loadPrices(clinicId).catch((caught) => setError(caught instanceof Error ? caught.message : '단가를 불러오지 못했습니다.')); }, [clinicId]);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (!clinicId || !productId || busy) return;
    setBusy(true); setError(''); setNotice('');
    try {
      const response = await fetch(`/api/v1/admin/clinics/${clinicId}/prices`, { method: 'PUT', credentials: 'same-origin', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ productId, amount: Number(amount) }) });
      const payload = await response.json() as { error?: { message?: string } };
      if (!response.ok) throw new Error(payload.error?.message ?? '단가를 저장하지 못했습니다.');
      setNotice('기록용 단가를 저장했습니다. 주문 화면과 Excel에는 포함하지 않습니다.'); await loadPrices(clinicId);
    } catch (caught) { setError(caught instanceof Error ? caught.message : '단가를 저장하지 못했습니다.'); }
    finally { setBusy(false); }
  }
  const columns = useMemo<ColumnDef<Price>[]>(() => [
    { accessorKey: 'productName', header: '상품' },
    { accessorKey: 'amount', header: '기록용 단가', sortingFn: (a, b) => Number(a.original.amount) - Number(b.original.amount), cell: ({ getValue }) => <strong>{Number(String(getValue())).toLocaleString('ko-KR')}원</strong> },
  ], []);
  const table = useReactTable({ data: prices, columns, getCoreRowModel: getCoreRowModel(), getSortedRowModel: getSortedRowModel(), getFilteredRowModel: getFilteredRowModel(), state: { sorting, globalFilter: query }, onSortingChange: setSorting, onGlobalFilterChange: setQuery, globalFilterFn: 'includesString' });
  return <section className="price-panel" aria-labelledby="price-title"><a className="back-link" href="/admin/master-data">거래처·상품 관리로 돌아가기</a><h1 id="price-title">기록용 단가를 관리하세요.</h1><p>본사 내부 기록 전용입니다. 거래처 주문·주문 상세·Excel 반출에는 단가를 표시하지 않습니다.</p><form onSubmit={submit}><label>거래처<select value={clinicId} onChange={(event) => setClinicId(event.target.value)} required><option value="">거래처를 선택하세요</option>{clinics.map((clinic) => <option key={clinic.id} value={clinic.id}>{clinic.name} ({clinic.code})</option>)}</select></label><label>상품<select value={productId} onChange={(event) => setProductId(event.target.value)} required><option value="">상품을 선택하세요</option>{products.map((product) => <option key={product.id} value={product.id}>{product.name} · {product.type}</option>)}</select></label><label>기록용 단가<input type="number" min="0" max="9999999999.99" step="0.01" value={amount} onChange={(event) => setAmount(event.target.value)} required /></label><button className="submit-order" disabled={busy}>{busy ? '저장 중' : '단가 저장'}</button></form><p className="form-message" data-state={error ? 'error' : notice ? 'success' : 'idle'} aria-live="polite">{error || notice}</p><h2>선택 거래처의 기록</h2>{clinicId && <><div className="table-filter"><label>상품 검색<input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="상품명 검색" /></label></div><div className="data-table" role="region" aria-label="단가 목록" tabIndex={0}><table>
      <thead>{table.getHeaderGroups().map((group) => <tr key={group.id}>{group.headers.map((header) => <th key={header.id}><button type="button" onClick={header.column.getToggleSortingHandler()}>{flexRender(header.column.columnDef.header, header.getContext())} {header.column.getIsSorted() === 'asc' ? '↑' : header.column.getIsSorted() === 'desc' ? '↓' : ''}</button></th>)}</tr>)}</thead>
      <tbody>{table.getRowModel().rows.map((row) => <tr key={row.id}>{row.getVisibleCells().map((cell) => <td key={cell.id}>{flexRender(cell.column.columnDef.cell, cell.getContext())}</td>)}</tr>)}</tbody>
    </table></div>{prices.length > 0 && table.getRowModel().rows.length === 0 && <p className="empty-orders">조건에 맞는 상품이 없습니다.</p>}</>}</section>;
}
