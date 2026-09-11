# T07 거래처별 서버 접근 격리 검증

검증일: 2026-09-11 (KST)  
대상: 로컬 Docker Compose 데모 API

## 경계

- 거래처 ID는 URL·본문이 아니라 검증된 세션의 `clinicId`에서만 얻는다.
- 거래처 목록과 상세 SQL은 이 값을 항상 바인딩한다. 타 거래처 주문은 존재를 알리지 않는 `ORDER_NOT_FOUND`/404로 처리한다.
- HQ·기준정보·Excel 경로는 HQ 역할을 서버에서 재확인한다. UI 숨김만으로 권한을 부여하지 않는다.
- 로그인과 매 세션 조회는 계정·거래처의 ACTIVE 상태를 확인한다. 계정 중지, 비밀번호 변경·재설정은 해당 계정의 세션을 삭제한다.

## 로컬 API 실행 증거

| 확인 항목 | 결과 |
| --- | --- |
| 중지된 가상 거래처 계정 로그인 | `401` |
| 거래처 A의 목록 | `200` |
| 거래처 A 목록 URL에 거래처 B `clinicId`를 임의 추가 | `200`; A 원래 목록과 주문 ID 동일 |
| 거래처 A가 거래처 B 주문 상세 요청 | `404` |
| 거래처 A의 HQ Excel 반출 요청 | `403` |

## 회귀 검증

- `tests/tenant-contract.test.mjs`: 세션 유래 거래처 범위, 타 거래처 주문 은닉, 호출자 거래처 ID 미수용, HQ 경계
- `tests/auth-contract.test.mjs`: 해시 세션, ACTIVE 계정·거래처 확인, 세션 무효화
- `tests/t07-tenant-isolation-verification.test.mjs`: 이 실행 증거
- `npm test`: 86/86 통과
