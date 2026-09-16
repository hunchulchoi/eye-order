# EYEORDER-36 인수 증거 게이트

상태: 로컬 가상 데모 검증 · 2026-09-16 KST

이 문서는 이미 실행된 내부 검증을 TC01–15 인수 게이트에 연결한다. 모든 기록은 실제 환자·처방·주문·비밀값을 사용하지 않은 로컬 가상 데이터 기준이다.

| 케이스 | 실행 결과 · 재현/로그 근거 | 판정 |
| --- | --- | --- |
| TC01 | 로그인·역할·CSRF·중지 계정: `docs/verification/t17-regression.md`, `auth-contract.test.mjs` | 통과 |
| TC02 | 거래처 A/B 격리·IDOR 404: `t17-regression.md`, `tenant-contract.test.mjs`, `clinic-order-read-contract.test.mjs` | 통과 |
| TC03 | 렌즈 양안·직배송·교환: `t17-regression.md`, `lens-order-contract.test.mjs` | 통과 |
| TC04 | 용액 BOX·상품 유형: `t17-regression.md`, `solution-order-contract.test.mjs` | 통과 |
| TC05 | 내 주문 필터·상세·빈 목록: `t17-regression.md`, `clinic-order-read-contract.test.mjs` | 통과 |
| TC06 | HQ/거래처 출고 전 취소·버전·출고 뒤 차단: `t17-regression.md`, `order-workflow-contract.test.mjs` | 통과 |
| TC07 | 송장·출고·정정: `t17-regression.md`, `shipment-contract.test.mjs` | 통과 |
| TC08 | 기준정보·가격 분리: `t17-regression.md`, `master-data-contract.test.mjs` | 통과 |
| TC09 | Excel 수식 방지·반출 감사: `t17-regression.md`, `order-export-contract.test.mjs` | 통과 |
| TC10 | 멱등·동시 요청·스냅샷: `t17-regression.md`, `idempotency-contract.test.mjs` | 통과 |
| TC11 | 가상 데이터·보존: `t17-regression.md`, `privacy-retention-contract.test.mjs` | 통과 |
| TC12 | 새 볼륨 Compose 재현: `t17-regression.md`, `compose.test.mjs` | 통과 |
| TC13 | 동일 키 동시 제출 `201`/`201`, 동일 주문 재반환, 변경 본문 `409 IDEMPOTENCY_CONFLICT`: `t13-idempotency-runtime.md`, `t13-idempotency-verification.test.mjs` | 통과 |
| TC14 | 360px·430px·1280px Chromium 렌더 및 목록 성능: `t18-responsive-performance.md`, `t18-responsive-performance.test.mjs` | 통과 (로컬 한정) |
| TC15 | 격리 DB 백업·복구·원본 대조: `t19-local-backup-recovery.md`, `t19-local-backup-recovery.test.mjs` | 통과 (로컬 한정) |

## 대표 성능 실행 조건

- 환경: 로컬 `http://127.0.0.1:3000`, 최신 Compose 앱 이미지, PostgreSQL 18.6, 가상 HQ 세션.
- 데이터: 기존 14건과 구분되는 `T18-PERF-*` 가상 주문 1,000건을 삽입하고 측정 뒤 접두사 데이터만 삭제했다.
- 주문 목록: `page=1&pageSize=20`, 동시 10 GET, p50 222ms, p95 283ms, 최대 283ms.
- Excel 반출: 동일 1,000건, HQ POST 1회, 1.027초, 8,828 bytes.

위 p95 283ms는 단일 로컬 환경 관찰값이다. 운영 SLA·부하 한도·가용성 보장이 아니며 데이터량, 인덱스, 네트워크, 동시 사용자 조건이 바뀌면 다시 측정한다.

## 백업·복구 실행 조건

- 백업 생성 시각/파일: 2026-09-11 07:19:05 UTC, `eye-order-20260911T071905Z.dump`, 42,702 bytes.
- 복구 대상: 새 격리 DB `eye_order_restore_t19_20260911`만 허용했다.
- 검증: `orders`, `accounts`, `order_events`, 대표 주문 상태·송장 요약이 원본과 일치했다. 복구 명령 실행 관찰값은 약 9초다.
- 안전성: 원본 Compose DB·볼륨·원본 백업을 삭제하거나 덮어쓰지 않았고, 복구 검증 DB는 자동 삭제하지 않았다.

## 차단/후속

- CI 브라우저에서의 반복 스크린샷과 실제 모바일 기기 호환성은 아직 자동화하지 않았다.
- 운영 SLA, 운영 백업 스케줄러, 외부 저장소, 24시간 복구 대응은 구성하거나 검증하지 않았다.
- 공개 환경 부하/침투/접근성 인증은 별도 운영 승인과 보안 검토가 필요하다.
