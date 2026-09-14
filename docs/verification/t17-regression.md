# T17 회귀 검증 기록

상태: 내부 데모 검증 · 고객 승인/운영 성능·보안 인증 아님 · 2026-09-14

## 실행 기준

- 자동: `npm test` (현재 89개), `npm run build`.
- 통합: Compose의 가상 계정과 가상 fixture만 사용한다. 실제 환자·처방·연락처·주소·비밀값을 입력하지 않는다.
- 결함 수용 목표: 아래 TC 범위에서 타 거래처 노출, 비밀 원문 기록, 중복 접수, 허용되지 않은 상태 변경의 심각 결함 0건.

| 케이스 | 요구 | 자동 증거 | 통합/수동 증거 | 결과 |
| --- | --- | --- | --- | --- |
| TC01 | 로그인·역할·CSRF·중지 계정 | `auth-contract.test.mjs` | HQ/거래처 로그인 및 중지 차단 | 통과 |
| TC02 | A/B 거래처 격리·IDOR 404 | `tenant-contract.test.mjs`, `clinic-order-read-contract.test.mjs` | A가 B 주문 ID를 조회/취소할 때 404 | 통과 |
| TC03 | 렌즈 양안·직배송·교환 | `lens-order-contract.test.mjs` | 가상 양안 직배송, 교차 거래처 교환 차단 | 통과 |
| TC04 | 용액 Box·제품 유형 | `solution-order-contract.test.mjs` | 0/소수/1000·렌즈 제품·중지 제품 거절 | 통과 |
| TC05 | 내 주문 필터·상세·빈 목록 | `clinic-order-read-contract.test.mjs` | 필터/빈 목록/상세 가격 비노출 | 통과 |
| TC06 | HQ 전이·취소·버전 | `order-workflow-contract.test.mjs` | CONFIRMED/READY, 409 충돌, 출고 뒤 취소 차단 | 통과 |
| TC07 | 송장·출고·정정 | `shipment-contract.test.mjs` | 선행 0 송장, 거래처 반영, 정정 이벤트 | 통과 |
| TC08 | 기준정보·가격 분리 | `master-data-contract.test.mjs` | 이력 삭제 409, 제품 목록 가격 비노출 | 통과 |
| TC09 | Excel·수식 방지·감사 | `order-export-contract.test.mjs`, `technical-baseline.test.mjs` | 두 시트 XLSX와 `export_audits` 기록 | 통과 |
| TC10 | 멱등·동시·스냅샷 | `idempotency-contract.test.mjs` | 동시 동일 키 단일 결과, 다른 payload 409 | 통과 |
| TC11 | 가상 데이터·보존 | `privacy-retention-contract.test.mjs` | 30일 주문/90일 감사 시간 이동 파기 | 통과 |
| TC12 | 재현 가능한 Compose | `compose.test.mjs` | migration/seed/bootstrap 재현 | 통과 |

## 새 볼륨 Compose 재현 증거

사용자 승인 후 로컬 MVP Compose의 `postgres-data`와 `minio-data`만 삭제하고 새 볼륨에서 `docker compose up -d --build`를 실행했다. 이전 중단 시도에서 남은 빈 컨테이너는 제거한 뒤 동일한 새 볼륨으로 다시 기동했다.

- bootstrap이 migration 001~007을 적용하고 demo retention purge 후 가상 seed를 완료했다.
- PostgreSQL 확인: migrations 7, clinics 2, accounts 4, products 10, orders 5, order events 5.
- PostgreSQL·MinIO healthcheck가 통과했고 앱 루트는 HTTP 200으로 응답했다.

이는 로컬 MVP 초기화 재현 결과이며 운영 배포·가용성·보안 인증을 뜻하지 않는다.

## 미주장 범위와 후속

- 부하, 지연시간, 브라우저 호환성, 접근성 감사, 침투 테스트, 백업 복구는 이 기록의 통과 범위가 아니다.
- 실제 고객 Excel 양식·실제 제품·실제 개인정보를 사용하거나 일치한다고 주장하지 않는다.
- 운영 배포 전에는 T18/T19와 별도의 운영 승인·보안 검토가 필요하다.
