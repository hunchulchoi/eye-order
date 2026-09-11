# 로컬 데모 백업·복구 시험

이 절차는 `DEMO_MODE=true`인 로컬 Compose 데모 전용이다. 공개 서버, 실제 개인정보, 실제 메일 알림, 운영 SLA를 구성하거나 주장하지 않는다.

## 설정

- 매일 한 번의 수동/스케줄 실행을 가정한다.
- 백업 파일은 로컬의 접근 제한된 디렉터리에 두고 최근 7개만 유지한다.
- `pg_dump`는 PostgreSQL 컨테이너에서 실행하고, 비밀값을 로그나 파일명에 넣지 않는다.

```bash
mkdir -p ./var/backups
docker compose exec -T postgres pg_dump -U eye_order -Fc eye_order > ./var/backups/eye-order-$(date +%F).dump
find ./var/backups -name 'eye-order-*.dump' -type f -printf '%T@ %p\n' | sort -nr | tail -n +8 | cut -d' ' -f2- | xargs -r rm -f
```

## 복구 시험

1. Compose 상태와 `postgres` healthcheck가 healthy인지 확인한다.
2. 별도 **로컬 테스트 DB**를 만들고, 대상 백업을 `pg_restore --clean --if-exists`로 복구한다. 기존 작업 DB·볼륨·백업을 삭제하지 않는다.
3. 복구 DB에서 `orders`, `accounts`, `order_events`의 건수와 대표 주문의 상태/송장을 원본과 대조한다.
4. 실패하면 복구 DB를 폐기하고, 원본 데모 DB에는 변경을 가하지 않는다. 비밀번호·덤프 경로·개인정보를 이슈나 로그에 복사하지 않는다.

## 재배포·오류 탐지

- `docker compose up -d --build` 뒤 `docker compose ps`에서 PostgreSQL healthy 및 bootstrap 성공을 확인한다.
- migration/bootstrap 실패는 app을 노출하지 않는 실패로 취급하고 `docker compose logs bootstrap`에서 비밀값을 제외한 오류만 조사한다.
- 롤백은 이전 검증 이미지로 app을 재기동하는 절차이며, DB migration의 역방향 실행이나 운영 데이터 삭제를 자동화하지 않는다.
