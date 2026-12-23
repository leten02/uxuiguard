# UXUIGuard (`uxuiguard`)

> **Evidence-first UX/UI Design Lead subagents, `DESIGN.md` scanner, AI UI slop detector, Korean UX writing rules (`design-word`), and a zero-dependency offline MCP server for Claude Code and Codex.**

[Live Interactive Playground](https://leten02.github.io/uxuiguard/) · [한국어 문서 (README.ko.md)](README.ko.md) · [npm (`uxuiguard`)](https://www.npmjs.com/package/uxuiguard)

[![License: MIT](https://img.shields.io/badge/License-MIT-10b981.svg)](LICENSE)
[![Node >= 20](https://img.shields.io/badge/node-%3E%3D20-2456c7.svg)](package.json)
[![Zero External Dependencies](https://img.shields.io/badge/dependencies-0-17243a.svg)](package.json)

Most AI UI prompts stop at vague checklists or rewrite your brand into generic templates. **`UXUIGuard`** preserves your project's existing tokens, components, and stack — then scans, audits, implements, and verifies real rendered interfaces. It specifically catches the AI UI & copy defects engineers run into every day: cramped `<select>` right padding, `<textarea>` `//` resize grips inside tables, thick-bordered pastel callout box slop, non-clickable `<nav>` slogans, and Korean `~하는 명사` / translationese.

![UXUIGuard — Real UI and Korean Copy Fixes](docs/screenshots/viral-before-after.png)

---

## Quick Start

Node.js 20+, zero API keys required for install, scanning, CLI, or MCP:

```sh
# 1. Scan your existing project -> detect AI UI slop & auto-generate DESIGN.md
npx uxuiguard scan --out DESIGN.md

# 2. Install into the current project (Claude Code + Codex)
npx uxuiguard init --provider both

# 3. Or install globally across all projects
npx uxuiguard init --scope global --provider both

# 4. Install as an Agent Skill (Claude Code, Codex, Cursor, Gemini CLI, Antigravity)
npx skills add leten02/uxuiguard

# 5. Or attach the 100% offline stdio MCP server directly
claude mcp add uxuiguard -- npx -y uxuiguard mcp
```

Claude Code plugin marketplace (`.claude-plugin/marketplace.json` & `.mcp.json` included):

```text
/plugin marketplace add leten02/uxuiguard
/plugin install uxuiguard@uxuiguard
```

---

## Why `UXUIGuard`?

| Feature | What it solves |
|---|---|
| **`DESIGN.md` Scanner & Generator** | `npx uxuiguard scan --out DESIGN.md` extracts your project's real CSS variables, colors, fonts, radii, and stack into a standard 11-section `DESIGN.md`, while flagging `<select>` right padding, `<textarea>` `//` resize slop, thick-bordered pastel boxes (`border-2` + `bg-*-50`), missing `:focus-visible`, and Korean copy defects at `file:line`. |
| **5 Role-Split Subagents** | Separates read-only auditors (`design-bridge`, `ux-microcopy-reviewer`, `accessibility-tester`) from writers (`design-lead`, `ui-fixer`) with Codex `sandbox_mode` (`read-only` / `workspace-write`) and `model_reasoning_effort`. |
| **Visual Eye Pass (Anti-AI-Slop)** | Concrete screenshot checks: `<select>` padding (`>= 36px`), table `<textarea>` `//` grips & pill box-in-box, thick borders + nested pastel callout boxes, `<nav>` slogan hygiene, logo breathing room, `44px` touch targets, and mobile overflow. |
| **Korean `design-word` & `design-report`** | Trims `~하는/~드리는 명사`, English/Japanese literal translationese, bureaucratic filler, inanimate `-들` plurals, Oxford commas, 3+ comma run-ons, and blame-shifting UI errors; structures business reports (weekly/proposal/meeting/review) bottom-line-first with consistent bullet endings and a 40-case offline eval (`pnpm eval:word`) — **0 bytes sent externally**. |
| **Safe Hash-Tracked Lifecycle** | `init`, `update`, `status`, and `uninstall` track SHA-256 hashes in `.design-lead/manifest.json`, refuse symlink escapes, and never overwrite user-edited files. |

---

## Before & After (`examples/react-review`)

| Before (`/?before`) | After (`/`) |
|---|---|
| ![Before desktop](docs/screenshots/before-desktop.png) | ![After desktop](docs/screenshots/after-desktop.png) |

Fixed semantic controls, keyboard skip-link, dialog focus return, WCAG AA contrast, empty/error recovery, balanced `<select>` right padding (`40px` + `14px` chevron), sidebar navigation hygiene, and table numeric/action alignment — verified in headless browser QA at `1440x1000` and `390x844`. See [docs/SAMPLE-REVIEW.md](docs/SAMPLE-REVIEW.md).

---

## Included Skills & Subagents

### 3 Skills (kept short & intuitive in `.claude/skills/` & `.agents/skills/`)

- **`/design-lead`** (`$design-lead` in Codex): Evidence-first UI review, `DESIGN.md` alignment, Visual Eye Pass (anti-AI-slop), and implementation workflow.
- **`/design-word`** (`$design-word` in Codex): Standalone Korean writing editor & 7-point screen/scenario UX copy QA (`~하는/~드리는 명사`, English/Japanese literal translationese, KatFishNet comma/plural patterns, 2-pass self-critique, fact/number/quote preservation).
- **`/design-report`** (`$design-report` in Codex): Korean business report structurer for weekly updates, proposals, meeting minutes, postmortems, and UX review reports (bottom-line-first, consistent bullet endings, bureaucratic cleanup, zero fabricated numbers).

### 5 Subagents (`.claude/agents/*.md` & `.codex/agents/*.toml`)

| Agent | Mode (`sandbox_mode`) | Responsibility |
|---|---|---|
| `design-lead` (`design_lead`) | `workspace-write` (`high`) | End-to-end UX/UI review, implementation, and rendered verification |
| `design-bridge` (`design_bridge`) | `read-only` (`high`) | Maps a project or reference `DESIGN.md` to stack-ready tokens and `Known Gaps` |
| `ux-microcopy-reviewer` (`ux_microcopy_reviewer`) | `read-only` (`medium`) | Scans UI strings in code with `file:line` findings and minimal rewrites |
| `ui-fixer` (`ui_fixer`) | `workspace-write` (`medium`) | Minimal safe diffs for reproduced UI defects (dropdown padding, textarea slop, overflow, contrast, focus) |
| `accessibility-tester` (`accessibility_tester`) | `read-only` (`high`) | WCAG 2.1 AA, keyboard flow, contrast, responsive overflow, and dropdown spacing audit |

---

## Offline Korean Checker & Local MCP Server

Zero external APIs. Text never leaves your machine.

```sh
# Scan any project for tokens, AI UI slop, and Korean copy issues
npx uxuiguard scan --out DESIGN.md

# Diagnose Korean ~하는 명사, translationese, double passive, register mix
npx uxuiguard word-check '저장하는 버튼을 눌러 관리하는 화면으로 이동합니다. 성공적으로 완료되었습니다.'

# Deterministic edit-fidelity check (change rate, numbers/units, quotes, register flip)
npx uxuiguard word-compare \
  --original '저장하는 버튼을 누르면 성공적으로 완료되었습니다.' \
  --edited '저장 버튼을 누르면 완료했습니다.'

# Print MCP config snippets for Claude Code (.mcp.json) and Codex (config.toml)
npx uxuiguard mcp-config
```

Running `npx uxuiguard mcp` starts a standard JSON-RPC 2.0 stdio MCP server exposing 5 offline tools:
- `scan_project`
- `korean_word_check`
- `korean_word_compare`
- `design_query`
- `export_design_md`

---

## CLI Reference

Both `uxuiguard` and the `design-lead` bin alias are supported:

```sh
uxuiguard scan [--target <dir>] [--out DESIGN.md] [--title <title>] [--md]
uxuiguard init|update|status|uninstall [--scope project|global] [--provider both|claude|codex] [--target <dir>]
uxuiguard agents
uxuiguard brands
uxuiguard query [text] [--brand saas-workspace|content-portal|editorial-landing] [--category <cat>] [--status Verified|Proposed]
uxuiguard compare --category typography
uxuiguard design-md [--brand <preset>] [--title <title>] [--out DESIGN.md]
uxuiguard word-check [text] [--file <path>]
uxuiguard word-compare [--original <text>|--original-file <path>] [--edited <text>|--edited-file <path>] [--allow-register-shift]
uxuiguard mcp
uxuiguard mcp-config
uxuiguard run <task> --provider claude|codex [--agent <name>] [--brand <preset>]
uxuiguard validate
```

---

## Development & Tests

```sh
pnpm test
pnpm eval:word
pnpm validate
pnpm --dir examples/react-review build
pnpm --dir examples/react-review test
```

## Acknowledgments & License

- Subagent role separation, Codex `sandbox_mode`, `.claude-plugin` layout, and `DESIGN.md` 11-section compatibility are informed by the MIT-licensed VoltAgent community ecosystem (`awesome-design-md`, `awesome-claude-code-subagents`, `awesome-codex-subagents`).
- Created by [leten02](https://github.com/leten02). Released under the [MIT License](LICENSE).
