# DESIGN.md Guide

`DESIGN.md` is a plain-text design system document placed at a project root so coding agents read visual tokens, component rules, layout constraints, and explicit gaps before generating or editing UI. This structure follows the 11-section `DESIGN.md` convention while preserving Design Lead's evidence discipline (`Verified`, `Estimated`, `Proposed`, `Known Gaps`).

## Priority Rules

1. **Existing project with `DESIGN.md`**: Read the root `DESIGN.md` alongside existing CSS variables, tokens, and component library before proposing changes. If code and `DESIGN.md` diverge, report the drift explicitly instead of silently overwriting either one.
2. **Existing project without `DESIGN.md`**: Preserve the current product's logo, brand colors, and stack. Only create a `DESIGN.md` when asked, marking measured values from code or rendered DOM as `Verified` and new suggestions as `Proposed`.
3. **Greenfield or reference bridge (`design-bridge`)**: When starting a new prototype or translating a reference `DESIGN.md`, translate visual principles into the target stack's tokens and components without copying third-party logos, proprietary copy, or unverified claims.

## Standard 11 Sections

1. `## Overview` — Product and task context, scope, and evidence boundary.
2. `## Colors` — Brand & Accent, Surface, Text, and Semantic roles (with contrast notes).
3. `## Typography` — Font family, hierarchy scale, line-height, and fallback guidance.
4. `## Layout` — Spacing rhythm, grid and container max-width, and density expectations.
5. `## Elevation & Depth` — Borders, shadows, overlays, and surface separation rules.
6. `## Shapes` — Border radius scale by control role (button, input, card, badge, dialog).
7. `## Components` — Anatomy, variants, and interactive states (`default`, `hover`, `focus-visible`, `disabled`, `error`). Always specify `<select>` and dropdown right padding (`>= 36px`) and chevron inset (`12px–16px`) so arrows never crowd the right edge or text.
8. `## Do's and Don'ts` — Concrete visual and UX guardrails (including avoiding raw `<textarea>` resize grips in tables and thick-bordered nested pastel callout boxes).
9. `## Responsive Behavior` — Breakpoints, touch targets (`>= 44px`), table and toolbar collapsing, and overflow rules.
10. `## Iteration Guide` — How to extend tokens and components without duplicating ad-hoc styles.
11. `## Known Gaps` — Unmeasured screens (such as authenticated dashboards), `unknown` items, and items needing visual or device QA.
