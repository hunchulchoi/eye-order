'use client';

import { FormEvent, useState } from 'react';

type LoginResult = { data?: { role?: 'HQ' | 'CLINIC' }; error?: { message?: string } };

export function LoginForm() {
  const [loginId, setLoginId] = useState('');
  const [password, setPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  function handleResult(result: LoginResult) {
    setPassword('');
    if (result.data?.role === 'CLINIC') {
      window.location.assign('/order');
      return;
    }
    if (result.data?.role === 'HQ') {
      window.location.assign('/admin/orders');
      return;
    }
    setSuccess('로그인 정보를 확인해 주세요.');
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) return;
    setIsSubmitting(true);
    setError('');
    setSuccess('');

    try {
      const response = await fetch('/api/v1/auth/login', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ loginId, password }),
      });
      const result = await response.json() as LoginResult;
      if (!response.ok) throw new Error(result.error?.message ?? '로그인 정보를 확인해 주세요.');
      handleResult(result);
    } catch {
      setError('로그인 정보를 확인해 주세요.');
    } finally {
      setIsSubmitting(false);
    }
  }

  async function demoLogin(account: string) {
    if (isSubmitting) return;
    setIsSubmitting(true);
    setError('');
    setSuccess('');

    try {
      const response = await fetch('/api/v1/auth/demo-login', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ loginId: account }),
      });
      const result = await response.json() as LoginResult;
      if (!response.ok) throw new Error(result.error?.message ?? '로그인 정보를 확인해 주세요.');
      handleResult(result);
    } catch {
      setError('로그인 정보를 확인해 주세요.');
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form className="login-form" onSubmit={submit} aria-describedby="login-help">
      <div className="login-heading">
        <h2>가상 계정 로그인</h2>
        <p id="login-help">발급받은 데모 계정으로만 로그인할 수 있습니다.</p>
      </div>
      <label htmlFor="login-id">아이디</label>
      <input id="login-id" name="loginId" value={loginId} onChange={(event) => setLoginId(event.target.value)} autoComplete="username" required />
      <label htmlFor="login-password">비밀번호</label>
      <input id="login-password" name="password" type="password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="current-password" required />
      <p className="login-message" data-state={error ? 'error' : success ? 'success' : 'idle'} aria-live="polite">{error || success}</p>
      <button type="submit" disabled={isSubmitting}>{isSubmitting ? '로그인 중' : '가상 계정으로 로그인'}</button>
      <div className="demo-logins" aria-label="데모 계정 바로가기">
        <span>또는 데모 계정으로 바로 체험</span>
        <div>
          <button type="button" disabled={isSubmitting} onClick={() => demoLogin('demo-clinic-a')}>안과 A</button>
          <button type="button" disabled={isSubmitting} onClick={() => demoLogin('demo-clinic-b')}>안과 B</button>
          <button type="button" disabled={isSubmitting} onClick={() => demoLogin('demo-hq')}>본사</button>
        </div>
      </div>
    </form>
  );
}
