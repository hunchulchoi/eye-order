# T21 3분 MVP 시연·인계 패키지

상태: 내부 데모 준비 · 고객 납품/운영 준비 완료 아님 · 2026-09-11

## 시작 전 확인

- [로컬 실행 안내](../local-development.md)의 `.env`와 Compose를 사용한다. 실제 환자·처방·상용 비밀값을 넣지 않는다.
- 시연자는 본사 및 가상 거래처 A/B 계정을 로컬 seed에서 확인한다. 비밀번호 원문을 문서·화면 공유·Plane 댓글에 기록하지 않는다.
- 화면 상단/하단의 데모 안내가 표시되고, 모든 거래처·상품·주문 데이터가 가상임을 먼저 설명한다.

## 3분 시연 순서

| 시간 | 동작 | 확인할 사실 |
| ---: | --- | --- |
| 0:00 | 거래처 A로 렌즈 또는 용액 주문을 접수한다. | 허용목록·Box 범위·가상 데이터 안내, 멱등키 재전송 시 같은 결과 |
| 0:35 | 본사로 로그인해 주문을 검색·확인하고 상태를 전이한다. | 가격은 본사 목록에도 표시하지 않으며, 상태·버전·감사 이력만 사용 |
| 1:05 | READY 상태에서 가상 택배사·송장번호를 기록해 출고한다. | 수동 송장 기록이며 외부 택배 API는 호출하지 않음 |
| 1:30 | 거래처 A에서 자기 주문의 출고 상태를 조회한다. | 거래처 세션 범위의 주문만 노출 |
| 1:50 | 거래처 B 세션으로 A 주문 URL을 직접 요청한다. | 존재를 노출하지 않는 404 차단 |
| 2:10 | 본사에서 현재 조건으로 Excel을 반출한다. | 렌즈/용액 시트 분리, 수식 주입 방지, 최대 10,000행, 반출 감사 |
| 2:35 | 같은 주문 요청을 동일 멱등키로 재전송한다. | 새 주문이 중복 생성되지 않음; 다른 payload는 충돌로 처리 |
| 2:55 | 확장 경계와 미완료 검증을 설명한다. | ERP·SSE·택배 API·실재고·SLA는 기본 MVP에 없음 |

## 인계 자료

| 목적 | 자료 |
| --- | --- |
| 실행 | [로컬 개발](../local-development.md), [백업·복구 초안](../operations/local-backup-recovery.md) |
| 데이터/상태/권한 | [MVP 계약](../design/mvp-contract.md), [OpenAPI](../api/openapi.yaml), [기본값 추적표](../mvp-baseline.md) |
| 검증 | [T17 회귀 기록](../verification/t17-regression.md), [T18 반응형·성능](../verification/t18-responsive-performance.md), [T19 백업·복구](../verification/t19-local-backup-recovery.md), [T24 검색 측정](../verification/t24-hq-search-performance.md), [T26 접근성 점검](../verification/t26-theme-accessibility.md) |
| 운영/확장 | [T20 운영 후보](../research/t20-operation-options.md), [T23 확장 경계](../research/t23-extension-boundaries.md) |

## 요구사항·작업·테스트 추적

| 요구 범위 | 구현/작업 | 증거 |
| --- | --- | --- |
| FR-01/02 | T06/07 인증·거래처 격리 | TC01/02, `auth-contract`, `tenant-contract` |
| FR-03/04 | T10/11 렌즈·용액 주문 | TC03/04, `lens-order-contract`, `solution-order-contract` |
| FR-05/10 | T12~14 목록·상태·멱등성 | TC05/06/10, order read/workflow/idempotency 계약 |
| FR-06/07 | T15 수동 송장·출고 | TC07, `shipment-contract` |
| FR-08 | T08 기준정보·가격 분리 | TC08, `master-data-contract` |
| FR-09 | T16/T25 Excel·동일 조건 반출 | TC09/14, export 계약 |
| FR-11/12 | T09/T19 데모 보존·복구 | TC11/12, privacy/backup 계약 |

## 남은 질문과 검증 상태

- T17: 새 로컬 데모 볼륨에서 Compose bootstrap 재현 검증은 데이터 볼륨 초기화 승인 대기다.
- T18: 로컬 1,000 주문·동시 10 요청·Excel 및 브라우저 반응형 증거를 기록했다. 이는 운영 성능·SLA 주장이 아니다.
- T19: 로컬 백업·격리 복구 실증을 기록했다. 복구 DB는 조사용으로 유지하며, 삭제는 별도 승인 사항이다.
- 실제 제품표·Excel 양식·계정 정책·개인정보·SLA/RPO/RTO는 고객 확인 전이며, 이 데모가 고객 납품 또는 운영 준비 완료라는 주장을 하지 않는다.
