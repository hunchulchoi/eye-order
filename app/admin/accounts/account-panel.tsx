'use client';

import { flexRender, getCoreRowModel, getFilteredRowModel, getSortedRowModel, type ColumnDef, type SortingState, useReactTable } from '@tanstack/react-table';
import { FormEvent, useEffect, useMemo, useState } from 'react';

type Account = { id: string; loginId: string; role: 'HQ' | 'CLINIC'; clinicId: string | null; clinicName: string | null; status: string };
type Clinic = { id: string; name: string; status: string };

export function AccountPanel() {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [sorting, setSorting] = useState<SortingState>([]);
  const [query, setQuery] = useState('');
  const [clinics, setClinics] = useState<Clinic[]>([]);
  const [loginId, setLoginId] = useState(''); const [password, setPassword] = useState(''); const [role, setRole] = useState<'HQ' | 'CLINIC'>('CLINIC'); const [clinicId, setClinicId] = useState('');
  const [error, setError] = useState(''); const [notice, setNotice] = useState(''); const [busy, setBusy] = useState('');
  async function load() {
    const [accountsResponse, clinicsResponse] = await Promise.all([fetch('/api/v1/admin/accounts', { credentials: 'same-origin' }), fetch('/api/v1/admin/clinics', { credentials: 'same-origin' })]);
    const accountsPayload = await accountsResponse.json() as { data?: Account[]; error?: { message?: string } }; const clinicsPayload = await clinicsResponse.json() as { data?: Clinic[] };
    if (!accountsResponse.ok || !clinicsResponse.ok) throw new Error(accountsPayload.error?.message ?? '계정 정보를 불러오지 못했습니다.');
    setAccounts(accountsPayload.data ?? []); setClinics((clinicsPayload.data ?? []).filter((clinic) => clinic.status === 'ACTIVE'));
  }
  useEffect(() => { load().catch((caught) => setError(caught instanceof Error ? caught.message : '계정 정보를 불러오지 못했습니다.')); }, []);
  async function issue(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy('issue'); setError(''); setNotice('');
    try {
      const response = await fetch('/api/v1/admin/accounts', { method: 'POST', credentials: 'same-origin', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ loginId, password, role, clinicId: role === 'CLINIC' ? clinicId : null }) });
      const payload = await response.json() as { error?: { message?: string } }; if (!response.ok) throw new Error(payload.error?.message ?? '계정을 발급할 수 없습니다.');
      setLoginId(''); setPassword(''); setNotice('가상 계정을 발급했습니다. 비밀번호는 화면에 다시 표시하지 않습니다.'); await load();
    } catch (caught) { setError(caught instanceof Error ? caught.message : '계정을 발급할 수 없습니다.'); } finally { setBusy(''); }
  }
  async function suspend(accountId: string) {
    setBusy(accountId); setError(''); setNotice('');
    try { const response = await fetch(`/api/v1/admin/accounts/${accountId}/suspend`, { method: 'POST', credentials: 'same-origin' }); if (!response.ok) throw new Error('계정을 중지할 수 없습니다.'); setNotice('계정을 중지하고 활성 세션을 무효화했습니다.'); await load(); }
    catch (caught) { setError(caught instanceof Error ? caught.message : '계정을 중지할 수 없습니다.'); } finally { setBusy(''); }
  }
  const columns = useMemo<ColumnDef<Account>[]>(() => [
    { accessorKey: 'loginId', header: '아이디', cell: ({ getValue }) => <strong>{String(getValue())}</strong> },
    { id: 'scope', header: '소속', accessorFn: (account) => account.role === 'HQ' ? '본사' : account.clinicName ?? '거래처 미지정' },
    { accessorKey: 'status', header: '상태', cell: ({ getValue }) => <b data-status={String(getValue())}>{String(getValue()) === 'ACTIVE' ? '사용' : '중지'}</b> },
    { id: 'actions', header: '작업', enableSorting: false, enableGlobalFilter: false, cell: ({ row }) => row.original.status === 'ACTIVE' ? <button className="row-action row-action-danger" disabled={busy === row.original.id} onClick={() => suspend(row.original.id)}>계정 중지</button> : null },
  ], [busy]);
  const table = useReactTable({ data: accounts, columns, getCoreRowModel: getCoreRowModel(), getSortedRowModel: getSortedRowModel(), getFilteredRowModel: getFilteredRowModel(), state: { sorting, globalFilter: query }, onSortingChange: setSorting, onGlobalFilterChange: setQuery, globalFilterFn: 'includesString' });
  return <section className="account-panel" aria-labelledby="accounts-title"><a className="back-link" href="/admin/master-data">거래처·상품 관리로 돌아가기</a><h1 id="accounts-title">가상 계정을 관리하세요.</h1><p>데모 계정 전용입니다. 비밀번호 원문이나 해시는 목록에 표시하지 않습니다.</p><form onSubmit={issue}><label>아이디<input value={loginId} onChange={(event) => setLoginId(event.target.value)} autoComplete="username" required /></label><label>초기 비밀번호<input type="password" value={password} onChange={(event) => setPassword(event.target.value)} minLength={12} autoComplete="new-password" required /></label><label>역할<select value={role} onChange={(event) => setRole(event.target.value as 'HQ' | 'CLINIC')}><option value="CLINIC">거래처</option><option value="HQ">본사</option></select></label>{role === 'CLINIC' && <label>거래처<select value={clinicId} onChange={(event) => setClinicId(event.target.value)} required><option value="">거래처를 선택하세요</option>{clinics.map((clinic) => <option key={clinic.id} value={clinic.id}>{clinic.name}</option>)}</select></label>}<button className="submit-order" disabled={busy === 'issue'}>{busy === 'issue' ? '발급 중' : '가상 계정 발급'}</button></form><p className="form-message" data-state={error ? 'error' : notice ? 'success' : 'idle'} aria-live="polite">{error || notice}</p><h2>계정 목록</h2><div className="order-filters" aria-label="계정 필터"><label className="order-search">계정 검색<input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="아이디 또는 소속 검색" /></label></div><div className="data-table" role="region" aria-label="계정 목록" tabIndex={0}><table>
      <thead>{table.getHeaderGroups().map((group) => <tr key={group.id}>{group.headers.map((header) => <th key={header.id}>{header.column.getCanSort() ? <button type="button" onClick={header.column.getToggleSortingHandler()}>{flexRender(header.column.columnDef.header, header.getContext())} {header.column.getIsSorted() === 'asc' ? '↑' : header.column.getIsSorted() === 'desc' ? '↓' : ''}</button> : flexRender(header.column.columnDef.header, header.getContext())}</th>)}</tr>)}</thead>
      <tbody>{table.getRowModel().rows.map((row) => <tr key={row.id}>{row.getVisibleCells().map((cell) => <td key={cell.id}>{flexRender(cell.column.columnDef.cell, cell.getContext())}</td>)}</tr>)}</tbody>
    </table></div>{accounts.length > 0 && table.getRowModel().rows.length === 0 && <p className="empty-orders">조건에 맞는 계정이 없습니다.</p>}</section>;
}
