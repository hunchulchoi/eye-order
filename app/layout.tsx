import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: '눈결',
  description: '가상 안과 거래처 주문 시연',
  icons: { icon: '/favicon.svg' },
};

const demoNotice = '데모페이지입니다. 실제 데이터가 아닙니다.';

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ko">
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
          <span className="brand-context">시연 · 가상 브랜드</span>
        </header>
        <main id="main-content">{children}</main>
        <footer className="site-footer">
          <p>{demoNotice}</p>
          <p className="footer-detail">눈결은 주문 흐름 검증을 위한 가상 서비스입니다.</p>
        </footer>
      </body>
    </html>
  );
}
