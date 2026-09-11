# MVP 화면·데이터·API·상태 계약

> 상태: 내부 구현 명세 · 고객 미승인 · 2026-09-11
>
> 권위 기준은 `config/mvp-baseline.json`이다. 이 문서는 가상 주문 시연을 위한 설계이며, 실제 환자·처방·결제·재고·정산·택배 연동을 뜻하지 않는다.

## 1. 경계와 역할

| 역할 | 범위 | 할 수 있는 일 | 할 수 없는 일 |
| --- | --- | --- | --- |
| `CLINIC` | 세션의 `clinic_id` 한 곳 | 자기 주문 생성·조회·`SUBMITTED` 주문 수정/취소 | 가격, 다른 거래처, 본사 관리, 출고 뒤 원문 변경 |
| `HQ` | 전체 거래처 | 주문 확인·상태 전이·송장·정정 감사·제품/거래처 관리·Excel | 실제 재고·정산·택배 API 처리 |

서버는 세션에서 역할·거래처·계정 상태를 결정한다. 본문, URL, 화면 숨김의 `clinic_id`를 권한 근거로 쓰지 않는다. 거래처 사용자가 다른 거래처 주문을 요청하면 존재를 노출하지 않는 `404 ORDER_NOT_FOUND`로 응답한다.

## 2. ERD와 저장 제약

```text
Clinic 1 ── * Account
Clinic 1 ── * ClinicProductPrice * ── 1 Product
Clinic 1 ── * Order 1 ── 0..2 LensEye
                    ├── 0..1 SolutionDetail
                    ├── 1 ── 1 OrderDelivery
                    ├── 0..1 Shipment
                    ├── * OrderEvent
                    ├── * OrderCorrection
                    └── * IdempotencyRecord (clinic scoped)
```

| 엔터티 | 핵심 열 | 제약·인덱스 |
| --- | --- | --- |
| `clinics` | `id`, `code`, `name`, `status` | `code` unique, status=`ACTIVE|SUSPENDED` |
| `accounts` | `id`, `login_id`, `password_hash`, `role`, `clinic_id`, `status` | `login_id` unique, HQ는 `clinic_id` null, CLINIC은 not null |
| `products` | `id`, `type`, `name`, `sale_status`, `option_profile` | type=`LENS|SOLUTION`, 가격 열 없음 |
| `clinic_product_prices` | `clinic_id`, `product_id`, `amount`, `updated_by`, `updated_at` | HQ 내부 기록 전용; 거래처 API projection에서 제외 |
| `orders` | `id`, `order_no`, `clinic_id`, `type`, `category`, `product_id`, `product_name_snapshot`, `status`, `version`, `submitted_at` | `order_no` unique; `(clinic_id, submitted_at desc)`, `(clinic_id,status,submitted_at desc)`; type=`LENS|SOLUTION`, category=`ORDER|EXCHANGE` |
| `lens_eyes` | `order_id`, `side`, `base_curve`, `power`, `diameter`, `color`, `engraving` | `(order_id,side)` unique; side=`R|L`; order type LENS일 때만 1~2행; T01 허용목록 및 20자 제한 |
| `solution_details` | `order_id`, `box_quantity` | `order_id` unique; type SOLUTION일 때만; `1 <= box_quantity <= 999` |
| `order_deliveries` | `order_id`, `delivery_type`, `recipient`, `contact`, `address` | `order_id` unique; delivery_type=`CLINIC|DIRECT`; DIRECT면 세 값 required; 가상값만 |
| `shipments` | `order_id`, `carrier`, `tracking_no`, `shipped_at` | `order_id` unique; 송장번호는 text로 보존하고 non-unique |
| `order_events` | `id`, `order_id`, `actor_id`, `actor_role`, `action`, `from_status`, `to_status`, `reason`, `request_id`, `created_at` | append-only; 민감 원문을 복제하지 않음 |
| `order_corrections` | `id`, `order_id`, `actor_id`, `reason`, `changed_fields`, `created_at` | SHIPPED 뒤 원문 덮어쓰기 대신 추가 |
| `idempotency_records` | `clinic_id`, `key`, `request_digest`, `result_reference`, `expires_at` | `(clinic_id,key)` unique; 24시간 보존; raw payload 미저장 |

SQL migration은 위 cross-table 규칙(LENS와 `lens_eyes`, SOLUTION과 `solution_details`의 상호배타성)을 트리거 또는 같은 트랜잭션의 도메인 검증으로 강제한다. 생성은 주문·상세·배송·이벤트·멱등 레코드를 **하나의 트랜잭션**으로 기록한다. 수치 옵션은 부동소수 비교가 아닌 decimal/허용목록으로 검사한다.

### 주문 스냅샷·보존

- 접수 때 판매 중인 제품인지 확인하고 `product_name_snapshot` 및 선택 옵션을 주문에 보존한다. 가격은 주문/응답/Excel에 저장하거나 내보내지 않는다.
- 거래처·제품 중지는 과거 주문을 바꾸지 않지만 새 로그인/새 주문을 차단한다.
- 내부 데모 기본값: 주문 30일, 비식별 감사 90일, 멱등키 24시간. 운영 보존 근거는 이 MVP의 범위 밖이다.
- `npm run db:purge`는 `DEMO_MODE=true`에서만 실행하며 Compose bootstrap이 시작 시 실행한다. 주문은 30일 뒤 상세·배송·정정 원문과 함께 삭제하고, 주문 참조만 `NULL`로 익명화한 감사 이벤트는 90일 뒤 삭제한다. `DEMO_RETENTION_NOW`는 개발·테스트의 시간 이동 검증 전용이며 production에서는 거부한다.
- 주문 목록은 수령인·연락처·주소·메모를 projection하지 않는다. 향후 목록에 표시 힌트가 필요하면 이름/연락처 마스킹 함수만 사용하며, 본인 거래처와 HQ의 상세 화면 외에는 배송 원문을 반환하지 않는다. 요청 원문, 주소, 연락처, 이름, 메모는 감사 이벤트에 저장하지 않는다.

## 3. 상태 전이와 동시성

```text
SUBMITTED ──HQ 확인──> CONFIRMED ──준비──> READY ──송장 입력──> SHIPPED
     └────CLINIC/HQ 취소 (SHIPPED 전)──────> CANCELLED
```

| 행위자 | 허용 전이 | 필수 입력 | 실패 코드 |
| --- | --- | --- | --- |
| CLINIC | `SUBMITTED → CANCELLED` | `version`, 취소 사유(선택) | `409 VERSION_CONFLICT` 또는 `409 INVALID_TRANSITION` |
| HQ | `SUBMITTED → CONFIRMED → READY → SHIPPED` | `version`; SHIPPED에는 가상 택배사·송장 | `409 VERSION_CONFLICT` 또는 `422 VALIDATION_ERROR` |
| HQ | `SUBMITTED|CONFIRMED|READY → CANCELLED` | `version`, 사유 | `409` |
| HQ | 출고 후 정정 | `reason`, 변경 요약 | 원주문 업데이트가 아닌 `OrderCorrection` 생성 |

상태 변경은 `WHERE id = :id AND version = :version AND status IN (...)`으로 원자 적용하고, 성공 시 `version`을 증가시킨다. 충돌 응답은 최신 `status`와 `version`을 돌려줘 화면이 재조회할 수 있게 한다. 모든 전이와 정정은 `order_events`에 기록한다.

## 4. API 계약

상세 OpenAPI 경로와 JSON schema는 [`docs/api/openapi.yaml`](../api/openapi.yaml)에 둔다. 공통 응답은 다음과 같다.

```json
{ "data": {}, "requestId": "req_demo_…" }
```

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "입력값을 확인해 주세요.",
    "fieldErrors": [{ "field": "eyes.R.baseCurve", "message": "허용값이 아닙니다." }]
  },
  "requestId": "req_demo_…"
}
```

| API | 역할 | 계약 |
| --- | --- | --- |
| `POST /api/v1/auth/login`, `POST /logout` | 공통 | 가상 계정만; 중지 계정은 로그인/활성 세션 차단 |
| `POST /api/v1/orders/lens`, `/solution` | CLINIC | `Idempotency-Key` required; 제품·상태·배송·옵션 검증; 재시도 동일 digest는 동일 결과, 다른 digest는 `409 IDEMPOTENCY_CONFLICT` |
| `GET /api/v1/orders`, `GET /{id}` | CLINIC | 세션 거래처 조건을 모든 쿼리에 바인딩; 페이지 기본 20 |
| `PATCH /api/v1/orders/{id}`, `POST /{id}/cancel` | CLINIC | `SUBMITTED`만, version required |
| `GET /api/v1/admin/orders`, `GET /{id}` | HQ | 필터·정렬 allowlist, 가격 projection 제외 |
| `POST /api/v1/admin/orders/{id}/transitions` | HQ | 전이표·version·이벤트 검사 |
| `PUT /api/v1/admin/orders/{id}/shipment` | HQ | READY만, 송장 text 보존, SHIPPED 전이와 같은 트랜잭션 |
| `POST /api/v1/admin/orders/{id}/corrections` | HQ | 출고 뒤 수정은 별도 감사 레코드 |
| `GET /api/v1/admin/clinics|products` | HQ | 중지·판매 상태 관리; 제품 목록과 가격 관리 분리 |
| `POST /api/v1/admin/exports/orders` | HQ | 같은 서버 filter DTO·권한 적용, 최대 10,000행, 렌즈/용액 시트 분리 |

모든 변경 Route Handler는 Node.js runtime, 세션 인증, 허용 Origin과 `Sec-Fetch-Site` 검사 및 `SameSite` 쿠키를 적용한다. 오류에는 비밀·스택·다른 거래처 존재 여부를 넣지 않는다.

## 5. 화면 계약과 반응형 기준

| 화면 | 주 사용자 | 핵심 상태·검수 |
| --- | --- | --- |
| W01 로그인/데모 안내 | 모두 | 가상 계정·데모 문구, 중지 계정 차단 |
| W02 주문 종류 선택 | CLINIC | 렌즈/용액은 별도 흐름 |
| W03 렌즈 입력·검토 | CLINIC 모바일 | R/L 또는 양안, 허용 목록, 가상 각인, 전송/재시도/접수번호 |
| W04 용액 입력·검토 | CLINIC 모바일 | Box 1~999, 전송/재시도/접수번호 |
| W05 내 주문 목록·상세 | CLINIC 모바일 | 자기 주문만, status·취소 충돌 뒤 재조회 |
| W06 주문 목록·검색 | HQ 데스크톱 | 렌즈/용액·상태/기간 filter, no price, loading/empty/error |
| W07 주문 상세·출고·정정 | HQ 데스크톱 | 상태 전이, 송장, version 충돌, append-only 이력 |
| W08 거래처·계정 | HQ | 상태 변경이 로그인/신규 주문을 차단함을 명확히 표시 |
| W09 제품·기록용 단가 | HQ | 판매 상태와 HQ 전용 가격 분리 |
| W10 Excel 조건·출력 | HQ | 같은 filter 범위, 수식·선행0·최대 행·출력 감사 |

360~430px에서는 주문 카드/단일 열과 큰 터치 영역을, 1280px 이상에서는 본사 표의 sticky header·가로 스크롤을 사용한다. 상태는 색상만으로 표현하지 않고 텍스트 배지·아이콘·스크린리더 이름을 같이 제공한다. 표와 CTA는 T26의 Clinical Slate + Teal 토큰을 따른다.

## 6. 요구사항·테스트 매핑

| 범위 | 설계 근거 | 후속 테스트 |
| --- | --- | --- |
| FR-01 | W01, account status, 세션/CSRF | TC01 |
| FR-02 | tenant scope, W05, IDOR 404 | TC02 |
| FR-03/04 | W03/W04, 옵션·수량 check | TC03/TC04 |
| FR-05/10 | W05/W06/W07, version·상태표·idempotency | TC05/TC10 |
| FR-06/07 | HQ transition/shipment/correction 이벤트 | TC06/TC07 |
| FR-08 | 제품·거래처·가격 projection 분리 | TC08 |
| FR-09 | W10, formula escape, audit | TC09 |
| FR-11/12 | demo retention/config, Compose 이후 재현 | TC11/TC12 |

### T04에서 의도적으로 제외한 것

- 실제 Excel 양식·실제 제품/환자 데이터, ERP·택배·메일·SMS, 결제·재고·정산, 부분 출고/복수 송장, SLA/법적 보존은 구현·확정으로 주장하지 않는다.
- agy 검토의 `order_items` 다중 품목 테이블 제안은 T01의 주문당 한 제품 정책과 충돌하므로 채택하지 않았다. 그 외 version 기반 원자 전이, 테넌트별 멱등키, append-only 감사는 이 계약에 반영했다.
