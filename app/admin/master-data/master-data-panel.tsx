'use client';

import { flexRender, getCoreRowModel, getFilteredRowModel, getSortedRowModel, useReactTable, type ColumnDef, type SortingState, type Table } from '@tanstack/react-table';
import { FormEvent, useEffect, useMemo, useState } from 'react';

type Clinic = { id: string; code: string; name: string; status: 'ACTIVE' | 'SUSPENDED' };
type Product = { id: string; type: 'LENS' | 'SOLUTION'; name: string; saleStatus: 'ACTIVE' | 'SUSPENDED'; imageKey?: string | null };

function DataTable<T>({ table, label }: { table: Table<T>; label: string }) {
  return <div className="data-table" role="region" aria-label={label} tabIndex={0}><table>
    <thead>{table.getHeaderGroups().map((group) => <tr key={group.id}>{group.headers.map((header) => <th key={header.id}>{header.column.getCanSort() ? <button type="button" onClick={header.column.getToggleSortingHandler()}>{flexRender(header.column.columnDef.header, header.getContext())} {header.column.getIsSorted() === 'asc' ? '↑' : header.column.getIsSorted() === 'desc' ? '↓' : ''}</button> : flexRender(header.column.columnDef.header, header.getContext())}</th>)}</tr>)}</thead>
    <tbody>{table.getRowModel().rows.map((row) => <tr key={row.id}>{row.getVisibleCells().map((cell) => <td key={cell.id}>{flexRender(cell.column.columnDef.cell, cell.getContext())}</td>)}</tr>)}</tbody>
  </table></div>;
}

export function MasterDataPanel({ scope }: { scope: 'clinics' | 'products' }) {
  const [clinics, setClinics] = useState<Clinic[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState('');
  const [clinicCode, setClinicCode] = useState('');
  const [clinicName, setClinicName] = useState('');
  const [productName, setProductName] = useState('');
  const [productType, setProductType] = useState<Product['type']>('LENS');
  const [clinicSorting, setClinicSorting] = useState<SortingState>([]);
  const [clinicQuery, setClinicQuery] = useState('');
  const [productSorting, setProductSorting] = useState<SortingState>([]);
  const [productQuery, setProductQuery] = useState('');
  async function load() {
    const response = await fetch(`/api/v1/admin/${scope}`, { credentials: 'same-origin' });
    const payload = await response.json() as { data?: Clinic[] | Product[]; error?: { message?: string } };
    if (!response.ok) throw new Error(payload.error?.message ?? '기준정보를 불러오지 못했습니다.');
    if (scope === 'clinics') setClinics((payload.data ?? []) as Clinic[]);
    else setProducts((payload.data ?? []) as Product[]);
  }
  useEffect(() => { load().catch((caught) => setError(caught instanceof Error ? caught.message : '기준정보를 불러오지 못했습니다.')); }, [scope]);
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

  const clinicColumns = useMemo<ColumnDef<Clinic>[]>(() => [
    { accessorKey: 'name', header: '거래처명', cell: ({ getValue }) => <strong>{String(getValue())}</strong> },
    { accessorKey: 'code', header: '코드' },
    { accessorKey: 'status', header: '상태', cell: ({ getValue }) => <b data-status={String(getValue())}>{String(getValue()) === 'ACTIVE' ? '사용' : '중지'}</b> },
    { id: 'actions', header: '작업', enableSorting: false, enableGlobalFilter: false, cell: ({ row }) => <button className="row-action" disabled={busy === row.original.id} onClick={() => patch('clinics', row.original.id, { status: row.original.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE' })}>{row.original.status === 'ACTIVE' ? '사용 중지' : '사용 재개'}</button> },
  ], [busy]);
  const clinicTable = useReactTable({ data: clinics, columns: clinicColumns, getCoreRowModel: getCoreRowModel(), getSortedRowModel: getSortedRowModel(), getFilteredRowModel: getFilteredRowModel(), state: { sorting: clinicSorting, globalFilter: clinicQuery }, onSortingChange: setClinicSorting, onGlobalFilterChange: setClinicQuery, globalFilterFn: 'includesString' });

  const productColumns = useMemo<ColumnDef<Product>[]>(() => [
    { accessorKey: 'name', header: '상품', cell: ({ row }) => <div className="product-entry">{row.original.imageKey ? <img src={`/api/v1/products/${row.original.id}/image`} alt="" width="48" height="48" /> : <span className="product-image-placeholder" aria-hidden="true" />}<strong>{row.original.name}</strong></div> },
    { accessorKey: 'type', header: '유형', cell: ({ getValue }) => String(getValue()) === 'LENS' ? '렌즈' : '용액' },
    { accessorKey: 'saleStatus', header: '상태', cell: ({ getValue }) => <b data-status={String(getValue())}>{String(getValue()) === 'ACTIVE' ? '판매 중' : '판매 중지'}</b> },
    { id: 'actions', header: '작업', enableSorting: false, enableGlobalFilter: false, cell: ({ row }) => <div className="row-actions"><button className="row-action" disabled={busy === row.original.id} onClick={() => patch('products', row.original.id, { saleStatus: row.original.saleStatus === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE' })}>{row.original.saleStatus === 'ACTIVE' ? '판매 중지' : '판매 재개'}</button><label className="image-upload">상품 이미지<input type="file" accept="image/jpeg,image/png,image/webp" disabled={busy === row.original.id} onChange={(event) => { const file = event.target.files?.[0]; if (file) void uploadImage(row.original.id, file); event.currentTarget.value = ''; }} /></label></div> },
  ], [busy]);
  const productTable = useReactTable({ data: products, columns: productColumns, getCoreRowModel: getCoreRowModel(), getSortedRowModel: getSortedRowModel(), getFilteredRowModel: getFilteredRowModel(), state: { sorting: productSorting, globalFilter: productQuery }, onSortingChange: setProductSorting, onGlobalFilterChange: setProductQuery, globalFilterFn: 'includesString' });

  return <section className="master-data" aria-labelledby="master-title">
    <a className="back-link" href="/admin/orders">주문 현황으로 돌아가기</a>
    <nav className="hq-nav" aria-label="본사 기준정보 메뉴"><a href="/admin/clinics" aria-current={scope === 'clinics' ? 'page' : undefined}>거래처 관리</a><a href="/admin/products" aria-current={scope === 'products' ? 'page' : undefined}>상품 관리</a></nav>
    <h1 id="master-title">{scope === 'clinics' ? '거래처를 관리하세요.' : '상품을 관리하세요.'}</h1>
    <p>본사 전용 가상 기준정보입니다. 상태를 중지하면 새 로그인 또는 새 주문이 제한될 수 있습니다.</p>
    <p><a className="back-link" href="/admin/prices">기록용 단가 관리</a> · <a className="back-link" href="/admin/accounts">가상 계정 관리</a></p>
    <p className="orders-message" aria-live="polite">{error}</p>
    <div className="master-columns">
      {scope === 'clinics' && <section>
        <h2>거래처</h2>
        <form className="master-create" onSubmit={(event) => create(event, 'clinics')}>
          <label>거래처 코드<input value={clinicCode} onChange={(event) => setClinicCode(event.target.value)} maxLength={40} required /></label>
          <label>거래처명<input value={clinicName} onChange={(event) => setClinicName(event.target.value)} maxLength={100} required /></label>
          <button className="submit-order" disabled={busy === 'new-clinics'}>가상 거래처 추가</button>
        </form>
        <div className="table-filter"><label>거래처 검색<input value={clinicQuery} onChange={(event) => setClinicQuery(event.target.value)} placeholder="이름 또는 코드 검색" /></label></div>
        <DataTable table={clinicTable} label="거래처 목록" />
        {clinics.length > 0 && clinicTable.getRowModel().rows.length === 0 && <p className="empty-orders">조건에 맞는 거래처가 없습니다.</p>}
      </section>}
      {scope === 'products' && <section>
        <h2>상품</h2>
        <form className="master-create" onSubmit={(event) => create(event, 'products')}>
          <label>상품 유형<select value={productType} onChange={(event) => setProductType(event.target.value as Product['type'])}><option value="LENS">렌즈</option><option value="SOLUTION">용액</option></select></label>
          <label>상품명<input value={productName} onChange={(event) => setProductName(event.target.value)} maxLength={120} required /></label>
          <button className="submit-order" disabled={busy === 'new-products'}>가상 상품 추가</button>
        </form>
        <div className="table-filter"><label>상품 검색<input value={productQuery} onChange={(event) => setProductQuery(event.target.value)} placeholder="상품명 또는 유형 검색" /></label></div>
        <DataTable table={productTable} label="상품 목록" />
        {products.length > 0 && productTable.getRowModel().rows.length === 0 && <p className="empty-orders">조건에 맞는 상품이 없습니다.</p>}
      </section>}
    </div>
  </section>;
}
