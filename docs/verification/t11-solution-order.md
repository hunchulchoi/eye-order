# T11 용액 주문·BOX 수량 검증

검증일: 2026-09-11 (KST)  
대상: 로컬 Docker Compose 데모 API

## 구현 범위

- 용액 주문은 주문 하나에 상품 하나와 `boxQuantity` 정수 1~999만 허용한다.
- 배송 방식과 선택 메모를 별도 입력하며, 직접 배송일 때만 수령인·연락처·주소를 요구한다.
- 렌즈·처방·가격 필드는 용액 주문 입력과 저장 경로에 없다.
- 주문 거래처와 행위자는 세션으로만 결정되고, 판매 중인 `SOLUTION` 상품만 같은 트랜잭션에서 확인한다.
- 요청 식별 키는 T13의 24시간 거래처 범위 멱등성 경계를 공유한다.

## 로컬 API 실행 증거

가상 거래처 A 세션으로 용액 주문 API에 아래 입력을 보냈다. 모두 주문 행을 만들지 않고 `422`를 반환했다.

| 입력 | 결과 |
| --- | --- |
| BOX `0` | `422 VALIDATION_ERROR` |
| BOX `-1` | `422 VALIDATION_ERROR` |
| BOX `1.5` | `422 VALIDATION_ERROR` |
| BOX `1000` | `422 VALIDATION_ERROR` |
| 렌즈 상품 ID를 용액 경로에 사용 | `422 PRODUCT_NOT_ORDERABLE` |

같은 유효 용액 요청 키의 병렬 접수·다른 본문 충돌·재시도 결과는 [T13 멱등성 실행 증거](./t13-idempotency-runtime.md)에 기록되어 있다.

## 회귀 검증

- `tests/solution-order-contract.test.mjs`: 세션 거래처 범위, 활성 용액 상품, BOX 정수 범위, 직접 배송 조건, 멱등성 연결 및 렌즈·처방·가격 독립성
- `tests/idempotency-contract.test.mjs`: 반복 요청과 상충 요청의 결과 계약
- `npm test`: 82/82 통과
