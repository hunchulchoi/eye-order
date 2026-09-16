import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import { sessionCookieName } from '../src/server/auth';
import './globals.css';
import { LogoutButton } from './logout-button';

export const metadata: Metadata = {
  metadataBase: new URL(process.env.SITE_URL ?? 'http://localhost:3000'),
  title: { default: '눈결', template: '%s | 눈결' },
  description: '가상 안과 거래처 주문 시연',
  icons: { icon: '/favicon.svg' },
  openGraph: { type: 'website', locale: 'ko_KR', title: '눈결', description: '가상 안과 거래처 주문 시연', url: '/', images: [{ url: '/brand/noongyeol-og.svg', width: 1200, height: 630, alt: '눈결 안경 로고' }] },
};

const demoNotice = '본 페이지는 서비스 체험 및 테스트를 목적으로 제공되며, 화면의 데이터는 가상의 내용이오니 이용에 참고 부탁드립니다';

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const hasSession = (await cookies()).has(sessionCookieName());
  return (
    <html lang="ko">
      <link
        rel="stylesheet"
        precedence="default"
        crossOrigin="anonymous"
        href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css"
      />
      <body>
        <a className="skip-link" href="#main-content">본문으로 건너뛰기</a>
        <aside className="demo-banner" aria-label="데모 안내">
          <span aria-hidden="true">ⓘ</span>
          <p>{demoNotice}</p>
        </aside>
        <header className="site-header">
          <a className="brand" href="/" aria-label="눈결 홈">
            <img src="/brand/noongyeol-logo.svg" alt="눈결" width="139" height="48" />
          </a>
          <div className="header-actions">
            <span className="brand-context">시연 · 가상 브랜드</span>
            <LogoutButton hasSession={hasSession} />
          </div>
        </header>
        <main id="main-content">{children}</main>
        <footer className="site-footer">
          <p>{demoNotice}</p>
        </footer>
      </body>
    </html>
  );
}
