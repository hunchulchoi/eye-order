# T26 Clinical Slate + Teal 접근성 점검

## 토큰 기준

`:root`는 light-first Clinical Slate + Teal의 다음 의미 토큰을 제공한다: 배경 `#F8FAFC`, 표면 `#FFFFFF`, 본문 `#0F172A`, 보조본문 `#475569`, 경계 `#E2E8F0`, primary `#0F766E`, primary hover `#115E59`, focus `#0D9488`, success `#15803D`, warning `#B45309`, danger `#BE123C`.

CTA는 primary/white, 파괴 동작은 danger 테두리와 취소라는 텍스트를 함께 사용한다. 주문 상태는 상태명 텍스트와 `data-status`를 함께 렌더링하며 색상만으로 의미를 전달하지 않는다.

## TC15 정적 시나리오

| 뷰포트 | 점검 대상 | 코드상 근거 | 판정 |
| --- | --- | --- | --- |
| 360px | 단일 열 주문·관리 양식, 48px CTA, 최소 본문 폭 | `@media (max-width: 640px)`, `min-width: 320px`, `min-height: 48px` | 통과 |
| 430px | 헤더 로고·안내문 축소, 단일 열 필터 | `@media (max-width: 480px)`, `@media (max-width: 640px)` | 통과 |
| 1280px | 본사 테이블, sticky 헤더, 가로 overflow 보호 | `.hq-order-table`, `position: sticky`, `min-width: 760px` | 통과 |

모든 링크·버튼·입력·선택·텍스트영역은 `:focus-visible`에서 3px teal outline을 제공하며, 본문 건너뛰기 링크도 키보드 포커스 시 표시된다. 색상 대비는 본문 `#0F172A`/`#F8FAFC`, 보조본문 `#475569`/`#F8FAFC`, primary `#0F766E`/white의 WCAG AA 기준을 목표로 한다.

## 범위와 후속

다크 모드와 고객 CI는 T26 기본 범위에서 제외한다. 실제 브라우저 기반 보조기술 판독과 고객 확정 CI 검증은 고객 자료 수령 후 별도 작업으로 관리한다.
