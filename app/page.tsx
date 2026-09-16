import type { Metadata } from 'next';
import { LoginForm } from './login-form';

export const metadata: Metadata = { title: '로그인', description: '눈결 가상 거래처 주문 시연에 로그인합니다.', openGraph: { title: '눈결 로그인', description: '가상 거래처 주문 시연에 로그인합니다.', url: '/' } };

export default function Home() {
  return (
    <section className="home" aria-labelledby="page-title">
      <div className="home-intro">
        <div className="home-copy">
          <h1 id="page-title">가상 주문을<br />안전하게 확인하세요.</h1>
          <p>눈결은 거래처와 본사 사이의 렌즈·용액 주문 흐름을 체험하는 데모입니다. 실제 환자 정보나 처방 판단에는 사용하지 않습니다.</p>
        </div>
        <LoginForm />
      </div>
      <div className="flow" id="demo-flow" aria-label="데모 주문 흐름">
        <article><strong>01</strong><h2>주문 접수</h2><p>렌즈 또는 용액을 가상 값으로 입력합니다.</p></article>
        <article><strong>02</strong><h2>본사 확인</h2><p>상태와 가상 송장을 안전하게 확인합니다.</p></article>
        <article><strong>03</strong><h2>내역 조회</h2><p>내 거래처 주문만 상태별로 다시 확인합니다.</p></article>
      </div>
    </section>
  );
}
