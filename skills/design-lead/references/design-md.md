# DESIGN.md Guide

`DESIGN.md` is a plain-text design system document placed at a project root so coding agents read visual tokens, component rules, layout constraints, and explicit gaps before generating or editing UI. This structure follows the Google Stitch / VoltAgent `awesome-design-md` 11-section convention while preserving Design Lead's evidence discipline (`Verified`, `Estimated`, `Proposed`, `Known Gaps`).

## Priority Rules

1. **Existing project with `DESIGN.md`**: Read the root `DESIGN.md` alongside `package.json`, existing CSS variables/tokens, and component library before proposing changes. If code and `DESIGN.md` diverge, report the drift explicitly instead of silently overwriting either one.
2. **Existing project without `DESIGN.md`**: Preserve the current product's logo, brand colors, and stack. Only create a `DESIGN.md` when asked, marking measured values from code/rendered DOM as `Verified` and new suggestions as `Proposed`.
3. **Greenfield / reference bridge (`design-bridge`)**: When starting a new prototype or translating a reference `DESIGN.md` (e.g., from `VoltAgent/awesome-design-md` or `design-lead design-md`), translate visual principles into the target stack's tokens and components without copying third-party logos, proprietary copy, or unverified claims.

## Standard 11 Sections

1. `## Overview` — Product/task context, scope, and evidence boundary.
2. `## Colors` — Brand & Accent, Surface, Text, Semantic roles (with contrast notes).
3. `## Typography` — Font family, hierarchy scale, line-height, and fallback guidance.
4. `## Layout` — Spacing rhythm, grid/container max-width, and density expectations.
5. `## Elevation & Depth` — Borders, shadows, overlays, and surface separation rules.
6. `## Shapes` — Border radius scale by control role (button, input, card, badge, dialog).
7. `## Components` — Anatomy, variants, and interactive states (`default`, `hover`, `focus-visible`, `disabled`, `error`). Always specify `<select>` / dropdown right padding (`>= 36px`) and chevron inset (`12px–16px`) so arrows never crowd the right edge or text.
8. `## Do's and Don'ts` — Concrete visual and UX guardrails.
9. `## Responsive Behavior` — Breakpoints, touch targets (`>= 44px`), table/toolbar collapsing, and overflow rules.
10. `## Iteration Guide` — How to extend tokens/components without duplicating ad-hoc styles.
11. `## Known Gaps` — Unmeasured screens (e.g., authenticated dashboards/exams), `availability=unknown` items, and items needing visual/device QA.

## Generating via CLI

```sh
npx uxuiguard scan --out DESIGN.md
npx uxuiguard design-md --brand saas-workspace --out DESIGN.md
```
