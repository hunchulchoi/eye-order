# T24 본사 검색 성능 측정

측정일: 2026-09-11 (KST)  
환경: 로컬 Docker, PostgreSQL 18.6, `pg_trgm`, 데모 전용 데이터

## 사전 조건

- `migrations/007_hq_search.up.sql`을 적용해 `pg_trgm`과 `orders_order_no_trgm_idx`, `clinics_name_trgm_idx`, `products_name_trgm_idx`를 확인했다.
- 같은 007 SQL을 다시 실행했을 때 extension과 세 index가 `IF NOT EXISTS`로 안전하게 건너뛰어 재실행 안전성을 확인했다.
- 테스트 행은 단일 트랜잭션에서 넣은 뒤 `ROLLBACK`했다. 데모 데이터에 영구 행을 남기지 않았다.
- 검색 입력은 고객·환자·처방·연락처·주소를 사용하지 않는 주문번호 전용 가상 문자열이다.

## 실행 조건과 결과

`EXPLAIN (ANALYZE, BUFFERS)`로 아래 쿼리를 실행했다.

```sql
SELECT o.id, o.order_no
FROM orders o
WHERE o.order_no % $query
ORDER BY similarity(o.order_no, $query) DESC, o.order_no ASC
LIMIT 10;
```

| 조건 | 일시 데이터 | 결과 | 실행 시간 | 계획 / 버퍼 |
| --- | ---: | ---: | ---: | --- |
| 넓은 유사 매치, `PERF-ORDER` | 1,000 | 10 | 9.187ms | `Seq Scan`, shared hit 30 |
| 선택적 유사 매치, `NEEDLE-CORE` | 1,001 | 1 | 4.193ms | `Seq Scan`, shared hit 30 |

두 경우 모두 계획 시간이 각각 0.577ms, 0.643ms였고 top-N sort 메모리는 25kB였다. 1천 행 규모와 현재 통계에서는 PostgreSQL이 GIN보다 순차 스캔이 저렴하다고 판단했다. 따라서 이 기록은 **인덱스 사용 또는 운영 성능 목표를 주장하는 근거가 아니며**, 데이터 규모·선택도·운영 하드웨어가 확정된 뒤 같은 명령으로 다시 측정해야 한다.

## 판정

- T24의 1,000건 가상 조건, 실행 계획, 수치와 한계 기록을 충족한다.
- 검색 동작·권한 범위·입력 길이·자동완성 취소 요청은 `tests/order-workflow-contract.test.mjs`에서 별도로 회귀 검증한다.
