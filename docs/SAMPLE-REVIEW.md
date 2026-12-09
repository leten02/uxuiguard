# React 샘플 개선 리뷰 (`examples/react-review`)

`examples/react-review`는 오픈소스 검증용 평가 관리 화면(`ReviewDesk`)입니다. 변경 전(`/?before`)의 접근성·레이아웃·상태 결함을 Design Lead 워크플로로 수정하고, 실제 브라우저(`1440x1000`, `390x844`)에서 회귀 검증까지 완료했습니다.

## 주요 개선 내역

| 우선순위 | 문제 (`/?before`) | 개선 내용 (`/`) | 검증 |
|---|---|---|---|
| **P0** | 비시맨틱 `<div onClick>` 버튼, 고정 `width: 1000px`로 모바일 가로 overflow | 시맨틱 `<button>`, 반응형 테이블 래퍼, `scrollWidth <= innerWidth` | 데스크톱/모바일 브라우저 QA |
| **P1** | 키보드 스킵 링크 없음, 모달 초점 이동·복귀 누락, 오류·빈 상태 피드백 부재 | 스킵 링크, `<dialog>` 초기 초점 및 닫힘 후 원래 버튼으로 초점 복귀, `role="alert"` / `role="status"` live region, 빈 결과 필터 초기화 | Vitest 5/5 + 브라우저 키보드 테스트 |
| **P1** | 저대비 텍스트(`#bbb`), 폼 `<label>` 누락 | WCAG AA 대비 토큰(`#17243a`, `#536176`), 명시적 `<label htmlFor>` | 계산된 대비 및 DOM 테스트 |
| **P2** | 네이티브 `<select>` 우측 화살표가 테두리에 바짝 붙는 현상 (`padding: 10px 12px`) | `appearance: none`, `padding: 10px 40px 10px 12px`, 우측 `14px` 간격 SVG chevron, `min-width: 132px` | `qa-sample.py` `selectRightPaddingOk: true` + 전후 스크린샷 비교 |
| **P2** | `<nav>` 내부 비클릭 추상 슬로건(`팀의 가능성을 발견하세요.`) 노출 및 `32px` 로고 우측 여유 부족 | 추상 슬로건 제거, 로고 `26px`·`letter-spacing: -0.5px` 조정으로 사이드바 정렬·여유 확보 | Visual Eye Pass 스크린샷 확인 |
