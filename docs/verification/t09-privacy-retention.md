# T09 개인정보 최소화·마스킹·데모 보존 검증

검증일: 2026-09-11 (KST)  
대상: 로컬 데모 코드와 안전 차단 실행

## 최소 수집·투영·감사 경계

- 주문 목록은 배송 수령인·연락처·주소·메모·가격을 투영하지 않는다. 상세는 세션 범위 안에서만 필요한 배송 정보를 보여 준다.
- 감사 이벤트는 action, 상태 변화, request ID만 기록하며 요청 본문·주소·이름·연락처·자유 메모를 넣지 않는다.
- seed는 가상 수령인과 가상 주문 데이터만 사용한다. 실제 환자·처방전·주민 정보 fixture는 없다.
- `maskDisplayName`과 `maskContact`는 향후 목록 표시가 필요할 때 재사용할 마스킹 경계다.

## 데모 보존 정책

내부 데모 기본값은 주문 원문 30일, 비식별 감사 이벤트 90일, 멱등성 키 만료 시 삭제다. 이는 법적 보존 기간이나 운영 정책의 확정이 아니며, 실제 서비스 전환 전 고객·법무·보안 확인이 필요하다.

파기 시 주문의 배송·렌즈·용액·정정 원문을 먼저 삭제한다. 주문과 연결된 감사 이벤트는 주문 참조를 `NULL`로 익명화하여 90일까지 남기고, 이후 삭제한다.

## 안전 차단 실행 증거

현재 로컬 데모 데이터를 보존하기 위해 시간 이동 파기는 다시 실행하지 않았다. 대신 실제 `npm run db:purge` 실행에서 DB 연결 전에 다음 차단을 확인했다.

| 조건 | 결과 |
| --- | --- |
| `DEMO_MODE=false` | `Demo retention is blocked outside DEMO_MODE.` |
| `NODE_ENV=production` + `DEMO_RETENTION_NOW` | `DEMO_RETENTION_NOW is blocked in production.` |

시간 이동 파기의 기존 TC11 기록은 [T17 회귀 검증](./t17-regression.md)에 남아 있다. 현 시점의 파기 데이터는 사용자 승인 없이 재생성·삭제하지 않는다.

## 회귀 검증

- `tests/privacy-retention-contract.test.mjs`: 목록 비투영, 감사 원문 제거, demo-only 30/90일 파기 흐름, production 시간 이동 차단, 가상 fixture
- `tests/t09-privacy-retention-verification.test.mjs`: 이 실행 근거와 범위 제한
- `npm test`: 84/84 통과
