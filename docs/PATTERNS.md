# 범용 UX/UI 설계 원칙과 아키타입

`uxuiguard` (UXUIGuard)는 특정 기업 디자인 시스템을 복제하지 않고, 대상 프로젝트의 기존 브랜드와 토큰을 보존하면서 아래 3가지 아키타입과 근거 등급(`Verified`, `Estimated`, `Proposed`, `unknown`)을 구분해 적용합니다.

## 아키타입 구분

| 프리셋 ID | 맥락 | 근거 구성 |
|---|---|---|
| `saas-workspace` | 필터·테이블·폼·모달 중심 업무용 SaaS 화면 | MIT 샘플(`examples/react-review`)의 데스크톱(`1440x1000`)·모바일(`390x844`) 실측 `Verified` CSS + `Proposed` 상태 기준 |
| `content-portal` | 탐색·검색·카드 목록 중심 포털 화면 | `Proposed` 정보 위계·탐색·접근성 가이드 |
| `editorial-landing` | 스토리텔링·전환 중심 제품 소개 랜딩 | `Proposed` 타이포·리듬 가이드 + 내부 업무 화면 `unknown` 명시 |

## 공통 원칙

1. **기존 브랜드·토큰 우선**: 루트 `DESIGN.md`, `package.json`, 기존 CSS 변수와 컴포넌트 라이브러리를 먼저 읽고 재사용합니다.
2. **근거 등급 엄격 분리**: 실제 렌더링에서 계측한 값만 `Verified`, 스크린샷 추정은 `Estimated`, 새 제안은 `Proposed`, 미확인은 `unknown` (`Known Gaps`)으로 유지합니다.
3. **폼 컨트롤·드롭다운 여백 점검**: `<select>`와 커스텀 드롭다운의 우측 여백(`padding-right >= 36px`)과 chevron 간격(`12px–16px`)을 확인해 화살표가 테두리에 붙거나 텍스트와 겹치지 않게 합니다.
4. **완전한 상태와 접근성**: `default / hover / focus-visible / active / disabled / loading / empty / error / success`, `min-height: 44px`, WCAG AA 대비, 키보드 탐색과 모달 초점 복귀, `prefers-reduced-motion`을 확인합니다.
