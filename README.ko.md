# UXUIGuard (`uxuiguard`)

> **근거 기반 UX/UI Design Lead 서브에이전트 5종, `DESIGN.md` 자동 스캐너, AI UI 슬롭 탐지, 한국어 글·UI 문구 다듬기(`design-word`), 100% 오프라인 로컬 MCP 서버를 Claude Code와 Codex에서 바로 쓰는 오픈소스 패키지입니다.**

[라이브 인터랙티브 체험판](https://leten02.github.io/uxuiguard/) · [English README](README.md) · [npm (`uxuiguard`)](https://www.npmjs.com/package/uxuiguard)

기존 프로젝트의 브랜드·토큰·컴포넌트를 보존하면서 코드 스캔(`DESIGN.md` 자동 생성), 화면 리뷰, 구현, 실제 렌더링 검증(드롭다운 우측 여백, `<textarea>` 리사이즈 빗금·이중 박스, 두꺼운 선+연한 컬러 중첩 박스, `<nav>` 슬로건, 모바일 overflow)과 한국어 문구 검수까지 한 번에 처리합니다. 외부 API 키나 서버 전송이 필요 없습니다.

![UXUIGuard 실전 UI 및 한국어 카피 개선 Before/After](docs/screenshots/viral-before-after.png)

---

## 빠른 설치

Node.js 20 이상이면 한 줄로 바로 실행하거나 설치할 수 있습니다.

```sh
# 1. 기존 프로젝트 코드 스캔 -> AI UI 슬롭·한국어 카피 진단 + DESIGN.md 자동 생성
npx uxuiguard scan --out DESIGN.md

# 2. 현재 프로젝트에 설치 (Claude Code + Codex 동시 지원)
npx uxuiguard init --provider both

# 3. 내 컴퓨터 전역 설치
npx uxuiguard init --scope global --provider both

# 4. Agent Skills 공용 설치 (Claude Code · Codex · Cursor · Gemini CLI · Antigravity)
npx skills add leten02/uxuiguard

# 5. 100% 오프라인 로컬 MCP 서버 바로 연결
claude mcp add uxuiguard -- npx -y uxuiguard mcp
```

Claude Code 플러그인 마켓플레이스로 설치할 때:

```text
/plugin marketplace add leten02/uxuiguard
/plugin install uxuiguard@uxuiguard
```

*(npm 게시 전에도 `npx github:leten02/uxuiguard scan --out DESIGN.md`로 바로 실행할 수 있습니다.)*

기존 설치를 최신 버전으로 갱신할 때는 `npx uxuiguard update --provider both`를 실행합니다. 사용자가 직접 수정한 파일은 SHA-256 해시로 보호하며 덮어쓰지 않습니다.

---

## 핵심 기능

### 1. 공용 Skill 2종 (짧고 직관적인 호출 이름 유지)
- **`/design-lead`** (Codex: `$design-lead`): 근거 기반 UX/UI 리뷰, `DESIGN.md` 정렬, Visual Eye Pass(AI 슬롭 방지), 구현·검증 워크플로.
- **`/design-word`** (Codex: `$design-word`): 독립 한국어 글·UI 문구 다듬기(`~하는 명사 → 명사+명사`, 높임 잠금, 번역투·이중 피동 정리, 사실·수치·인용 보존).

### 2. 역할 분리 서브에이전트 5종 (Claude Code · Codex)

| 에이전트 | 권한 (`sandbox_mode`) | 역할 |
|---|---|---|
| `design-lead` (`design_lead`) | `workspace-write` (`high`) | 전체 UX/UI 리뷰, 설계, 구현, 렌더링 검증 리드 |
| `design-bridge` (`design_bridge`) | `read-only` (`high`) | 프로젝트·레퍼런스 `DESIGN.md` → 현재 스택 토큰/컴포넌트 명세 번역 |
| `ux-microcopy-reviewer` (`ux_microcopy_reviewer`) | `read-only` (`medium`) | 코드 안의 버튼·오류·빈 상태·라벨·옵션 문구를 `file:line` 단위로 검수 |
| `ui-fixer` (`ui_fixer`) | `workspace-write` (`medium`) | 재현된 UI 결함(드롭박스 우측 여백, `<textarea>` 빗금, 두꺼운 선+연한 컬러 박스, overflow, 초점) 최소 패치 |
| `accessibility-tester` (`accessibility_tester`) | `read-only` (`high`) | WCAG 2.1 AA, 키보드 흐름, 대비, 반응형, 드롭다운 여백 감사 |

### 3. 실전 AI UI 슬롭 차단 & `DESIGN.md` 스캐너
- `<select>` 우측 여백(`padding-right >= 36px`)과 화살표(chevron) 간격(`12px–16px`) 점검
- 편집 테이블 `<textarea>` 리사이즈 빗금(`//`) 및 둥근 이중 박스 제거 (`resize: none`, auto-grow, 평소 무테두리/hover·focus 인라인 셀)
- 일반 카드·요약에 **두꺼운 테두리(`border-2`, `border-l-4`) + 내부 연한 컬러 박스(`bg-blue-50`, `bg-indigo-50` 등)** 중첩 금지 (`1px` 중립 테두리 또는 단일 플랫 표면으로 단순화, 컬러 배경은 실제 오류·경고 알림에만 사용)
- `<nav>` 안 비클릭 추상 슬로건 제거 및 사이드바 정렬·로고 여유 확보

### 4. 한국어 특화 `design-word` & 100% 오프라인 코드 검증기 / MCP
- **`~하는 명사` → `명사 + 명사`**: `저장하는 버튼` → `저장 버튼`, `관리하는 화면` → `관리 화면`, `안내하는 문구` → `안내 문구` (조건·시제·부정이 필요한 `조건에 맞는 평가` 등은 보존).
- **높임·종결어미 잠금**: 원문의 `해요체 / 합쇼체 / 한다체 / 개조식`을 유지하고 한 화면 안의 높임 혼용을 잡아냅니다.
- **오프라인 코드 검증 (`word-check` / `word-compare`)**: 외부 API 없이 로컬 코드가 직접 문자 변경률, 숫자·한글 단위(`10,000` ↔ `1만`), 인용문, 종결체 뒤집힘을 판정합니다.

```sh
# 한국어 문장 진단 (외부 전송 없음)
npx uxuiguard word-check '저장하는 버튼을 눌러 관리하는 화면으로 이동합니다. 성공적으로 완료되었습니다.'

# 원본 대비 수정본 훼손 검증 (수치·인용·종결체·변경률)
npx uxuiguard word-compare \
  --original '저장하는 버튼을 누르면 성공적으로 완료되었습니다.' \
  --edited '저장 버튼을 누르면 완료했습니다.'

# Claude Code / Codex MCP 등록 스니펫 확인
npx uxuiguard mcp-config
```

`npx uxuiguard mcp`로 실행되는 로컬 stdio MCP 서버는 `scan_project`, `korean_word_check`, `korean_word_compare`, `design_query`, `export_design_md` 5개 도구를 제공합니다.

---

## 실사용 개선 샘플 (`examples/react-review`)

| 변경 전 (`/?before`) | 변경 후 (`/`) |
|---|---|
| ![변경 전 데스크톱](docs/screenshots/before-desktop.png) | ![변경 후 데스크톱](docs/screenshots/after-desktop.png) |

자세한 변경 내역은 [docs/SAMPLE-REVIEW.md](docs/SAMPLE-REVIEW.md), 전체 구조는 [docs/STRUCTURE.md](docs/STRUCTURE.md)에서 확인할 수 있습니다.

## 개발 및 검증

```sh
pnpm test
pnpm validate
pnpm --dir examples/react-review build
pnpm --dir examples/react-review test
```

## 라이선스

Created by [leten02](https://github.com/leten02). [MIT License](LICENSE).
