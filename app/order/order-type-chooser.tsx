'use client';

import { useState } from 'react';

type OrderType = 'LENS' | 'SOLUTION';

const types: Array<{ value: OrderType; title: string; description: string; detail: string }> = [
  { value: 'LENS', title: '렌즈 주문', description: 'R/L 또는 양안의 가상 옵션을 따로 확인합니다.', detail: '가상 BC · PWR · DIA · 색상 · 각인' },
  { value: 'SOLUTION', title: '용액 주문', description: '가상 제품의 수량을 BOX 단위로 입력합니다.', detail: '가상 수량 1–999 BOX' },
];

export function OrderTypeChooser() {
  const [selected, setSelected] = useState<OrderType | null>(null);
  const selectedType = types.find((type) => type.value === selected);

  return (
    <section className="order-chooser" aria-labelledby="order-type-title">
      <h1 id="order-type-title">주문 유형을 선택하세요.</h1>
      <p>렌즈와 용액은 서로 다른 입력 규칙을 사용합니다. 한 번에 한 종류만 선택할 수 있습니다.</p>
      <div className="order-type-options" role="group" aria-label="주문 유형">
        {types.map((type) => (
          <button key={type.value} type="button" className="order-type-option" aria-pressed={selected === type.value} onClick={() => setSelected(type.value)}>
            <strong>{type.title}</strong>
            <span>{type.description}</span>
            <small>{type.detail}</small>
          </button>
        ))}
      </div>
      <p className="order-choice" aria-live="polite">
        {selectedType ? selectedType.value === 'LENS'
          ? <a href="/order/lens">렌즈 주문 입력을 계속합니다.</a>
          : <a href="/order/solution">용액 주문 입력을 계속합니다.</a>
          : '선택한 주문 유형은 아직 없습니다.'}
      </p>
      <aside className="order-demo-note" role="note"><strong>가상 주문 안내</strong><span>이 흐름은 서비스 체험용입니다. 실제 제품, 처방, 결제, 재고 또는 배송 요청을 만들지 않습니다.</span></aside>
    </section>
  );
}
