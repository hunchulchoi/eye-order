# ADR 0001: MVP server·data stack

- 상태: 채택
- 날짜: 2026-09-11
- 범위: Plane EYEORDER T03 / FR-01, FR-02, FR-09, FR-12

## 결정

1. Next.js App Router 16.3.4, React 19.3.0, TypeScript 7을 유지하고, DB·파일·인증 경계는 Route Handler 및 서버 모듈에서만 접근한다. Next의 Route Handler는 `app` 안에 두며 DB 요청은 정적으로 캐시하지 않는다.
2. PostgreSQL은 `postgres:18.6` 이미지를 이후 Compose에서 고정한다. 현재 확인일 기준 PostgreSQL 18의 최신 패치 릴리스다.
3. DB 드라이버는 MIT `pg@8.23.0`, 마이그레이션은 MIT `node-pg-migrate@9.0.0`으로 고정한다. ORM을 추가하지 않고 SQL을 버전 관리한다.
4. `src/server/database.ts`는 `server-only` 표식, 서버 환경변수 `DATABASE_URL`, `pg` 풀, 단일 client 기반 `BEGIN`/`COMMIT`/`ROLLBACK`과 항상 실행되는 `release()`를 표준으로 한다. 클라이언트 코드와 `NEXT_PUBLIC_*`에는 DB URL·자격증명을 두지 않는다.
5. 세션은 향후 `HttpOnly`, `Secure`, `SameSite=Lax`, `__Host-` 쿠키를 사용한다. 모든 상태 변경 Route Handler는 허용 Origin과 `Sec-Fetch-Site`를 검사하고, 지원되지 않는 요청은 CSRF 토큰을 추가한다. `SameSite`만으로 CSRF를 해결했다고 보지 않는다.
6. 모든 거래처별 조회·변경 SQL에는 서버가 세션에서 도출한 `tenant_id` 조건을 바인딩한다. 요청 본문의 tenant ID를 신뢰하지 않으며, 교차 거래처 대상 식별자는 권한 검사 후에만 처리한다.
7. Excel 반출은 MIT `exceljs@4.4.0`으로 XLSX를 생성하고, 텍스트 셀의 선행 `=`, `+`, `-`, `@`, 탭, CR에는 작은따옴표를 붙인다. 숫자처럼 보여도 주문 식별자 등 보존 대상은 문자열로 쓴다. ExcelJS의 전이 `uuid`는 `11.1.1`로 오버라이드했고 런타임 `npm audit --omit=dev` 0건을 확인했다.

## 검증

- Node 24.19.0에서 `pg@8.23.0`, `node-pg-migrate@9.0.0`, `exceljs@4.4.0`, `server-only@0.0.1`을 설치했다. 모두 MIT이며 node-pg-migrate의 요구 Node 버전(20.11 이상)을 만족한다.
- `scripts/verify-t03.mjs`는 PostgreSQL 18 임시 테이블에서 rollback 후 0건, commit 후 1건을 확인하고, ExcelJS를 재로딩해 수식 접두 텍스트와 `00123` 보존을 검사한다. T05의 Compose가 준비된 뒤 아래처럼 실행한다.

```bash
DATABASE_URL=postgresql://... node scripts/verify-t03.mjs
```

- `tests/technical-baseline.test.mjs`는 수식 이스케이프, 서버 전용 DB 경계와 고정 의존성을 회귀 검증한다.

## 근거

- [Next.js Route Handlers](https://nextjs.org/docs/app/getting-started/route-handlers)
- [Next.js 환경 변수](https://nextjs.org/docs/app/guides/environment-variables)
- [PostgreSQL current release](https://www.postgresql.org/docs/current/release.html)
- [node-postgres transactions](https://node-postgres.com/features/transactions)
- [node-pg-migrate](https://github.com/salsita/node-pg-migrate)
- [OWASP CSRF Prevention Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html)
- [OWASP CSV Injection](https://owasp.org/www-community/attacks/CSV_Injection)
- [ExcelJS](https://github.com/exceljs/exceljs)

## 대안 및 미결 사항

- Drizzle 등 ORM은 현재 MVP에서 도입하지 않는다. SQL 가시성과 가벼운 의존성을 우선한다.
- 실서비스 SSO·외부 API·다중 도메인이 생기면 세션·CSRF 정책을 별도 ADR로 다시 검토한다.
- 이 문서는 내부 구현 결정이며 고객 확정 요구가 아니다. 임상·환자·처방 데이터를 취급하지 않는 T01 범위를 변경하지 않는다.
