# UXUIGuard (`uxuiguard`)

> **근거 기반 UX/UI Design Lead 서브에이전트 5종과 한국어 UX 카피 다듬기(`design-word`)를 담은 오픈소스 패키지입니다.** `DESIGN.md` 자동 스캐너, AI UI 슬롭 탐지, 100% 오프라인 로컬 MCP 서버를 Claude Code와 Codex에서 바로 쓸 수 있습니다.

[라이브 인터랙티브 체험판](https://leten02.github.io/uxuiguard/) · [English README](README.md) · [npm (`uxuiguard`)](https://www.npmjs.com/package/uxuiguard)

기존 프로젝트의 브랜드·토큰·컴포넌트를 보존하면서 코드 스캔(`DESIGN.md` 자동 생성)과 화면 리뷰, 구현, 실제 렌더링 검증을 한 번에 처리합니다. 드롭다운 우측 여백, `<textarea>` 리사이즈 빗금, 두꺼운 선+연한 컬러 중첩 박스, `<nav>` 슬로건, 모바일 overflow와 한국어 카피 결함까지 잡으며 외부 API 키나 서버 전송이 필요 없습니다.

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

기존 설치를 최신 버전으로 갱신할 때는 `npx uxuiguard update --provider both`를 실행합니다. 사용자가 직접 수정한 파일은 SHA-256 해시로 보호하며 덮어쓰지 않습니다.

---

## 핵심 기능

### 1. 공용 Skill 3종 (짧고 직관적인 호출 이름 유지)
- **`/design-lead`** (Codex: `$design-lead`): 근거 기반 UX/UI 리뷰, `DESIGN.md` 정렬, Visual Eye Pass(AI 슬롭 방지), 구현·검증 워크플로.
- **`/design-word`** (Codex: `$design-word`): 독립 한국어 글·UX 카피 다듬기 및 화면·시나리오 7대 카피 QA(`~하는/~드리는 명사 → 명사+명사`, 영어·일본어 직역투·번역체 접속사·무생물 복수 `~들`·옥스퍼드 쉼표·이중 피동 제거, 2단계 자가 검수, 사실·수치·인용 보존).
- **`/design-report`** (Codex: `$design-report`): 회사 업무 보고서·주간보고·품의서·회의록·UX 리뷰 보고서를 결론 선행(두괄식) 구조와 통일된 개조식·합쇼체로 정리(관료체 압축, 없는 수치·일정 창작 금지, 빈칸 `[확인 필요]` 표시).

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
- **`~하는 / ~드리는 명사` → `명사 + 명사`**: `저장하는 버튼` → `저장 버튼`, `추가로 제안드리는 사항` → `추가 제안 사항` (조건·시제·부정이 필요한 `조건에 맞는 평가` 등은 보존).
- **영어 직역투·AI 문체 제거 (KatFishNet·한국어 Humanizer 기준 반영)**: 2인칭/대명사 직역(`당신의`, `그것을`), 사역·수동·의무·동사구 직역(`~수 있게 해 줍니다`, `~에 의해`, `~할 필요가 있습니다`, `결정을 내리다`), 번역체 접속부사(`결과적으로`, `이에 따라서`, `그럼에도 불구하고`), 무생물 복수 `~들`, 옥스퍼드 쉼표(`, 그리고`), 한 문장 쉼표 3개+ 만연체, 사용자 탓 오류 문구(`잘못된 입력입니다`), 추상 표현(`~을 위해 노력했고`, 임의 수치 창작 차단).
- **2단계 자가 검수 & 화면·시나리오 UX 카피 QA 7대 점검**: 1차 교정 뒤 소리 내어 읽기·조사 호응·과교정 회수를 거치며, 화면·모달·대화 QA 시 화자 시점, 단계·시제·문서명 일치, 플로우 잔존·모순, 짝 모달 어미 통일, 조사 띄어쓰기(`PDF 는`)·겹말(`키보드 Esc 키`)·개발자 구현 말투(`코드로 셉니다`)를 `[우선]` / `[중간]`으로 분류해 보고합니다.
- **오프라인 코드 검증 (`word-check` / `word-compare`) & 40개 실전 Eval (`pnpm eval:word`)**: 외부 API 없이 로컬 코드가 문자 변경률, 숫자·한글 단위(`10,000` ↔ `1만`), 인용문, 종결체·목록 개조식 혼용, 관료체를 판정합니다.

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
pnpm eval:word
pnpm validate
pnpm --dir examples/react-review build
pnpm --dir examples/react-review test
```

## 라이선스

Created by [leten02](https://github.com/leten02). [MIT License](LICENSE).
