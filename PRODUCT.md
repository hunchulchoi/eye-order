# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Next.js App Router + TypeScript + PostgreSQL 18 + Docker Compose (confirmed MVP decision in Plane 07 A01).

## Users

안과 거래처 담당자는 모바일에서 가상 렌즈·용액 주문과 배송 상태를 확인한다. 본사 담당자는 데스크톱에서 주문을 확인·출고·Excel 반출한다.

## Product Purpose

가상 안과 거래처와 본사 사이의 주문 접수·출고 흐름을 안전하게 시연한다. 실제 주문, 임상 판단, 결제나 재고 관리는 하지 않는다.

## Operating Context

거래처는 자기 거래처 데이터만 본다. 본사는 주문 상태를 수동 송장과 함께 처리한다. 모든 데이터는 데모 fixture이며, 실제 개인정보·환자·처방은 사용하지 않는다.

## Capabilities and Constraints

렌즈와 용액 주문은 분리한다. 렌즈 옵션은 비임상 가상 허용목록이며 화면에서 이를 지속적으로 알린다. 검색은 업무 식별자만 대상으로 하며, 상품명·본사용 거래처명은 한글 초성 검색을 지원한다. 상품 이미지는 본사만 MinIO 호환 저장소에 등록하고 로그인 사용자가 읽는다.

## Brand Commitments

가상 브랜드명은 눈결이다. Clinical Slate + Teal을 사용하며, 작은 영역은 파비콘, 가로 로고는 32px 이상으로 쓴다. 실제 병원·제품·임상 효능을 암시하지 않는다.

## Evidence on Hand

Plane 03~07의 내부 MVP 문서, `config/mvp-baseline.json`, 가상 브랜드 자산이 있다. 실제 고객 요구·실제 데이터·실제 제품 이미지는 없다.

## Product Principles

- 실제 데이터가 아니라는 사실을 숨기지 않는다.
- 권한과 개인정보 최소화가 화면 편의보다 우선한다.
- 거래처 모바일 흐름과 본사 데스크톱 업무 흐름을 구분한다.
- 내부 가정은 고객 승인 요구와 분리해 기록한다.

## Accessibility & Inclusion

상태와 경고는 색만으로 전달하지 않으며, 키보드와 읽기 도구에서 이해 가능한 구조와 문구를 제공한다.
