# T13 주문 멱등성·스냅샷·동시성 검증

검증일: 2026-09-11 (KST)  
대상: 로컬 Docker Compose 데모 환경

## 구현 근거

- `src/server/order-idempotency.ts`는 거래처 ID와 요청 키를 복합 키로 사용하고, canonical JSON의 SHA-256 digest만 저장한다. 보존 기간은 24시간이다.
- 첫 요청의 주문 생성·결과 참조 기록과 이후 요청의 조회는 동일 트랜잭션에서 실행된다. 같은 digest는 최초 영수증을 다시 반환하고, 다른 digest는 `IDEMPOTENCY_CONFLICT`를 발생시킨다.
- 렌즈와 용액 주문 모두 `product_name_snapshot`에 당시의 제품명을 저장한다. `requireActiveProductForOrder`는 새 주문만 활성 제품으로 제한하므로 기준정보를 수정해도 기존 주문 스냅샷은 변경하지 않는다.
- 상태 변경은 `id + version + status` 조건부 갱신으로 수행하며, 충돌은 409으로 변환된다. 이력 삽입도 같은 트랜잭션에 포함된다.

## 로컬 API 실행 증거

`demo-clinic-a` 세션으로 용액 주문 API에 동일한 본문·동일한 `Idempotency-Key`를 동시에 두 번 전송하고, 이어서 본문을 바꾼 요청과 원래 본문 재시도를 전송했다.

| 확인 항목 | 결과 |
| --- | --- |
| 병렬 동일 요청 | `201`, `201`; 두 응답의 주문 ID 동일 |
| 동일 키 + 다른 본문 | `409 IDEMPOTENCY_CONFLICT` |
| 동일 키 + 원래 본문 재시도 | `201`; 최초 주문 ID 재반환 |

검증 전용 주문, 상세 행, 이벤트, 멱등성 레코드는 검증 완료 직후 고정된 감사 키로 삭제했다. 데모 기준 데이터는 유지했다.

## 회귀 범위

- `tests/idempotency-contract.test.mjs`: 거래처 범위, atomic claim, digest, 24시간 보존, 동일/상충 재시도와 API 409 매핑
- `tests/order-workflow-contract.test.mjs`: version·status 조건부 전이와 append-only 이력
- `tests/t13-idempotency-verification.test.mjs`: 이 실행 증거 문서의 필수 결과와 회귀 테스트 연결
