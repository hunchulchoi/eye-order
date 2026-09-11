# T20 운영 환경·개인정보·SLA 조사

열람일: 2026-09-11. 이 문서는 공개 공식 자료를 요약한 내부 검토 기록이며, 구매 추천·가격 보장·법률 자문·운영 SLA 확정이 아니다. 현재 서비스는 가상 데이터만 담은 로컬 데모이고, 여기에 적힌 후보를 배포 구성으로 적용하지 않는다.

## 현재 경계

- 실제 환자·처방·배송 정보, 결제, 외부 택배·알림 연동은 구현·운영하지 않는다.
- 데모 주문 보존 30일과 익명 감사 90일은 내부 시연 가정이다. 법정 보존 기간이라고 주장할 수 없다.
- 실제 서비스 전환에는 개인정보 처리 목적·항목·보존·위탁/국외이전 여부·접근 통제·사고 대응을 법무/보안 담당자와 별도로 확정해야 한다. 2026-08-20 시행 개인정보 보호법 시행령의 최신 본문은 국가법령정보센터에서 확인한다.

## 후보 비교

| 후보 | 공식적으로 확인한 성격 | 이 데모에 맞는 판단 | 확정 전 확인할 것 |
| --- | --- | --- | --- |
| 단일 Lightsail + Compose | 서울 리전(`ap-northeast-2`)을 지원한다. Linux/Unix 번들은 월 $5부터이며, 메모리·vCPU·SSD·전송량이 묶인 정액형이다. | 작은 내부 데모의 단순한 비용 상한 확인에는 이해하기 쉽다. 단일 인스턴스는 단일 장애 지점이므로 실제 서비스의 가용성 근거가 될 수 없다. | 백업 위치/암호화, 패치 책임, 장애 복구 목표, DB 분리와 다중 AZ 필요성, 실제 월 비용·부가세 |
| Cloud Run + 관리형 DB/객체 저장소 | 요청 기반 과금이 기본이며, 요청 처리·시작·종료 때만 CPU/메모리가 과금된다. 서울은 가격 Tier 2이고, 파일 시스템은 인스턴스 종료 시 유지되지 않는다. | 트래픽이 작은 데모에는 scale-to-zero가 비용 면에서 매력적일 수 있다. 하지만 DB·이미지·세션을 영속 외부 서비스로 설계해야 하므로 현재 Compose보다 운영 설계가 커진다. | 서울 리전 견적, 최소 인스턴스/콜드스타트, Cloud SQL 연결과 백업, MinIO 호환 이미지 저장소 전환, 비밀 관리 |
| Cloudflare 앞단 | Business SLA는 100% uptime과 서비스 크레딧을 명시한다. 이는 Cloudflare가 프록시하는 **앞단 서비스** 약정이지 원본 앱·DB·우리 서비스 전체의 SLA가 아니다. | DNS/TLS·DDoS 완화·정적 자산 캐시에 후보가 될 수 있다. 데모에서 SLA를 주장하거나 원본 장애를 해결하는 수단으로 취급하면 안 된다. | 계획별 기능·비용, 원본 인증서/헤더, 캐시 제외 경로, 로그/개인정보 처리, 장애 시 우회·원본 관측 |

## 단계적 결정안

1. 현재는 로컬 Compose와 T19의 실제 복구 대조를 유지한다. 공개 도메인 연결·실데이터 반입은 하지 않는다.
2. 공개 테스트가 필요해지면 먼저 위협 모델, 처리방침 초안, 보존/파기 기준, 비밀값 관리, 모니터링·장애 연락 경로를 승인한다.
3. 승인 후에만 비용 계산기를 사용해 같은 트래픽/저장량/전송량 가정으로 후보별 월 견적을 비교한다. 이 문서의 공개 시작 가격을 견적으로 재사용하지 않는다.
4. 가용성 목표는 원본 앱·DB·백업 복구·DNS/CDN을 합친 서비스 경계에서 측정하고, 공급자 SLA를 그대로 서비스 SLA로 옮기지 않는다.

## 공식 자료

- [AWS Lightsail 요금](https://aws.amazon.com/lightsail/pricing/)
- [AWS Lightsail 리전 및 가용 영역](https://docs.aws.amazon.com/lightsail/latest/userguide/understanding-regions-and-availability-zones-in-amazon-lightsail.html)
- [Google Cloud Run 요금](https://cloud.google.com/run/pricing)
- [Google Cloud Run 개요: 영속 파일 시스템과 scale-to-zero](https://docs.cloud.google.com/run/docs/overview/what-is-cloud-run)
- [Cloudflare Business Service Level Agreement](https://www.cloudflare.com/en-in/business-sla/)
- [국가법령정보센터: 개인정보 보호법 시행령](https://www.law.go.kr/LSW/lsSideInfoP.do?docCls=jo&joBrNo=00&joNo=0032&lsiSeq=283503&urlMode=lsScJoRltInfoR)
