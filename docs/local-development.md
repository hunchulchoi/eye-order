# 로컬 데모 실행

이 프로젝트는 가상 주문 시연 전용이다. Compose는 `.env`의 전용 가상-demo PostgreSQL·MinIO/S3를 사용한다. 실제 환자·처방·상용 DB·MinIO 비밀값을 넣지 않는다. `NEXT_PUBLIC_` 접두사가 붙은 비밀값은 허용하지 않는다.

## 시작

```bash
cp .env.example .env
docker compose up --build
```

- 앱: `http://localhost:3000`
- PostgreSQL과 MinIO/S3는 Compose가 생성하지 않는다. 앱은 기본값으로 외부 `postgres_default` 네트워크의 `postgres`, `minio_default` 네트워크의 `minio`에 연결한다. 다른 네트워크를 쓰면 `POSTGRES_NETWORK`, `MINIO_NETWORK`을 바꾸고, `DATABASE_URL`과 `S3_ENDPOINT`에도 그 컨테이너 DNS 이름을 사용한다. 컨테이너 안에서는 `localhost`를 사용하지 않는다.
- `bootstrap` 서비스는 SQL migration과 결정적 demo seed를 수행한다. 공용 DB의 기존 가상 데이터를 자동 삭제하지 않는다.
- seed 내용은 가상 안과 A/B, 본사/중지 가상 계정, 렌즈 6개·용액 4개, 주문 상태 5종이다. 가상 데이터임을 화면 안내와 DB의 `is_demo` 값으로 명시한다.
- 본사 상품 관리에서 JPEG·PNG·WebP(최대 5MiB)를 등록할 수 있다. MinIO 접속 키는 서버 컨테이너에만 있으며, 로그인 세션 없는 이미지 조회는 거부된다.

## 재현·검증

```bash
docker compose up --build --abort-on-container-exit bootstrap
psql "$DATABASE_URL" -c "SELECT type, count(*) FROM products GROUP BY type ORDER BY type"
psql "$DATABASE_URL" -c "SELECT status, count(*) FROM orders GROUP BY status ORDER BY status"
```

완전히 새 가상 데이터가 필요하면 공용 DB의 대상·백업·승인을 확인한 뒤 별도 관리자 reset 절차를 실행한다. `docker compose down -v`는 공용 DB 데이터를 지우지 않으며 초기화 수단으로 사용하지 않는다.

## reset 정책

공개 reset 엔드포인트는 제공하지 않는다. 대신 개발 도구는 서버 전용 토큰을 보유한 관리자만 실행한다.

```bash
DEMO_MODE=true NODE_ENV=development \
DEMO_RESET_TOKEN="$DEMO_RESET_TOKEN" \
DEMO_RESET_TOKEN_EXPECTED="$DEMO_RESET_TOKEN" \
DATABASE_URL='postgresql://eye_order:...@localhost:5432/eye_order' \
npm run db:reset
```

`scripts/reset-demo.mjs`는 production 또는 `DEMO_MODE`가 아닌 환경에서 즉시 실패하고, timing-safe 비교한 토큰 없이는 실행되지 않는다. 통과하면 정확히 열거한 로컬 demo 테이블만 비운 뒤 결정적 seed를 재생성한다. 브라우저/Route Handler에서는 호출할 수 없으며, 인증된 HQ UI reset은 T06 이후에도 별도 승인 범위다.
