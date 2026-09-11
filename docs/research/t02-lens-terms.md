# T02 렌즈·용액 용어 및 데모 fixture 조사

열람일: 2026-09-11. 이 문서는 용어와 단위만 확인한다. 제품별 수치 범위, 처방 적합성, 제조 가능 여부 또는 실제 주문 규칙을 정하지 않는다.

| 항목 | 공식 자료에서 확인한 표현 | MVP 반영 | 불확실성·제외 |
| --- | --- | --- | --- |
| BC | Base Curve(BC), 밀리미터(mm) | `BC (Base Curve)`, 단위 `mm` 표시 | 값 8.0/8.5/9.0은 데모 값이며 제품 허용범위 아님 |
| DIA | Diameter(DIA), 밀리미터(mm) | `DIA (Diameter)`, 단위 `mm` 표시 | 값 10/10.5/11은 데모 값이며 제품 허용범위 아님 |
| PWR | Power(PWR/SPH), 디옵터(D), ± 부호 | `PWR (Power)`, 단위 `D` 표시 | 값 -1/0/+1은 데모 값이며 처방·피팅 판단 금지 |
| COLOR | 제품 사양에는 visibility/handling tint가 나타날 수 있음 | `가상 색상`으로만 표시 | 미용 컬러·식별 틴트·우안/좌안 규칙으로 일반화하지 않음 |
| 각인 | 일부 제품 문서는 제조 식별 scribe mark를 언급함 | `가상 각인`, 최대 20자 | 소비자 주문 필드의 공식 표준 용어로 확인되지 않음; 실명·처방 정보 입력 금지 |
| 용액 | multi-purpose solution, 병 용량 mL | 제품 마스터 용량 단위 `mL` | 실제 용량·기능·사용법을 시연 데이터에 주장하지 않음 |
| Box | 공식 병 용량과 구분되는 내부 주문 수량 | 주문 단위 `BOX`, 정수 1~999 | 실제 포장 입수·공급 단위로 주장하지 않음 |

## 출처

- [ACUVUE: contact lens power, BC, DIA](https://www.acuvue.com/en-us/eye-health/contact-lens-power/) — PWR/SPH, BC, DIA와 D/mm 표현 확인.
- [CooperVision product specifications](https://coopervision.com/sites/coopervision.com/files/product-specs/coopervision-product-specifications-us_1.pdf) — Base Curve, Diameter, Sphere Power, carton size 및 visibility tint가 제품별 사양임을 확인.
- [CooperVision Proclear fitting guide](https://coopervision.com/sites/coopervision.com/files/PFG0020-Rev-B-Proclear-Family-FRP-omafilcon-B.pdf) — 제품별 scribe mark의 존재를 확인했으나 주문용 각인 표준으로 사용하지 않음.
- [Bausch + Lomb Biotrue package insert](https://www.bausch.com/globalassets/pdf/packageinserts/vision-care/biotrue-solution-package-insert.pdf) — multi-purpose solution과 병 용량(mL) 표현 확인.

## 결론

`config/mvp-baseline.json`의 허용값은 임상 판단이 없는 가상 fixture다. 실제 제품표·처방·공급 계약을 받기 전에는 이 문서의 용어 이외의 제조·의학적 의미를 API, 화면, seed 또는 검증 규칙에 추가하지 않는다.
