'use client';

import { useState } from 'react';

export function LogoutButton({ hasSession }: { hasSession: boolean }) {
  const [error, setError] = useState('');

  if (!hasSession) return null;

  async function logout() {
    setError('');
    try {
      const response = await fetch('/api/v1/auth/logout', { method: 'POST', credentials: 'same-origin' });
      if (!response.ok) throw new Error();
      window.location.assign('/');
    } catch {
      setError('로그아웃을 완료하지 못했습니다. 다시 시도해 주세요.');
    }
  }

  return <div className="logout-control"><button className="logout-button" type="button" onClick={logout}>로그아웃</button>{error && <p className="logout-message" role="alert">{error}</p>}</div>;
}
