# T19 로컬 백업·복구 실행 기록

실행일: 2026-09-11 (KST)  
범위: `DEMO_MODE=true` 로컬 Compose 데모 전용 · 공개 서버/실제 개인정보/운영 SLA 아님

## 실행 결과

| 단계 | 명령의 범위 | 결과 |
| --- | --- | --- |
| Compose 재배포 | 최신 이미지 `docker compose up -d --build`, PostgreSQL healthcheck와 bootstrap 로그 확인 | 통과: bootstrap이 migration, purge, 가상 seed를 성공적으로 완료 |
| 수동 백업 | `/tmp/eye-order-t19-backups`에 custom-format `pg_dump` 생성 | 통과: `eye-order-20260911T071905Z.dump`, 42,702 bytes |
| 복구 대조 | 새 DB `eye_order_restore_t19_20260911`에만 `pg_restore --clean --if-exists` | 통과: 원본과 `orders`, `accounts`, `order_events`, 대표 주문 상태/송장 요약 일치 |

복구 검증은 약 9초의 로컬 명령 실행 안에 완료됐다. 이 수치는 동일 호스트·단일 Docker 환경에서의 실행 관찰값이며 RTO 또는 운영 복구 약속이 아니다.

## 안전성 및 실패 처리

- 원본 Compose DB, 원본 볼륨, 원본 백업은 삭제하거나 덮어쓰지 않았다.
- 복구 대상은 원본과 다른 새 DB 이름만 허용하며, 이미 존재하는 DB는 거부한다.
- 검증 DB는 자동 삭제하지 않고 조사용으로 유지한다. 삭제가 필요하면 이름·보존 여부를 확인한 별도 승인이 필요하다.
- 빈/손상 백업, `DEMO_MODE` 외 실행, production 환경, 원본과 같은 DB 이름은 스크립트가 실패하도록 설계돼 있다. 상세 절차는 [로컬 백업·복구 시험](../operations/local-backup-recovery.md)을 따른다.

## 미주장 범위

매일 실행·7개 회전은 로컬 스크립트의 설정 정책이며, 실제 스케줄러 등록·외부 저장소·메일 알림·공개 서버 백업·24시간 대응을 구성하거나 보장하지 않는다.
