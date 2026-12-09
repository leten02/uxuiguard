# UXUIGuard

Evidence-first UX/UI Design Lead subagents, `DESIGN.md` workflow, anti-AI-slop visual review rules, and Korean UX writing guidance (`design-word`) for Claude.

## Installation

```text
/plugin install uxuiguard --marketplace leten02/uxuiguard
```

## Included Skills

- **`/design-lead`**: Review, design, implement, and verify web interfaces while preserving your project's existing brand, tokens, and components. Includes Visual Eye Pass checks for dropdown right padding, editable table textareas, callout hierarchy, navigation hygiene, and WCAG 2.1 AA accessibility.
- **`/design-word`**: Polish Korean prose and UI microcopy with minimal edits while preserving meaning, facts, numbers, quotes, and tone. Handles `~하는 / ~드리는 명사` compression to natural noun compounds, register locking (`해요체` / `합쇼체` / `한다체` / `개조식`), translationese, and double passives.

## Included Subagents

| Agent | Role |
|---|---|
| `design-lead` | End-to-end UX/UI review, design system alignment, implementation, and rendered verification |
| `design-bridge` | Read-only translator from a project or reference `DESIGN.md` into stack-ready specs and `Known Gaps` |
| `ux-microcopy-reviewer` | Read-only UX writer auditing UI copy in code with `file:line` findings and minimal rewrites |
| `ui-fixer` | Precision minimal-diff fixer for reproduced UI defects (dropdown padding, textarea slop, overflow, focus, contrast) |
| `accessibility-tester` | Read-only WCAG 2.1 AA, keyboard focus, contrast, responsive overflow, and control spacing auditor |

## Source & Documentation

Full documentation, examples, and optional standalone developer tools are hosted on [GitHub](https://github.com/leten02/uxuiguard).

Licensed under the [MIT License](LICENSE).
