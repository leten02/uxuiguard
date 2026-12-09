# Review → implementation → verification

Inspect package scripts, routing, component library, design tokens, conventions, current user tasks and constraints. Capture relevant current screens at desktop and mobile if the app can run. Identify task blockers before visual polish.

Prioritize P0 blockers, P1 task flow/accessibility, P2 consistency, P3 enhancement. Each finding needs location, user impact, evidence, change and a meaningful check. If a requested pattern increases cognitive load, explain why and offer a concrete alternative.

For React/TypeScript/Vite, reuse component props, semantic DOM, state management and styles. Do not replace the stack or brand to match references. Implement state variants and focus behavior in components; avoid ad hoc duplicate tokens. Separate asynchronous loading, empty, error/retry and success states. Keep stable keys and explicit form labels. For every `<select>` or custom dropdown trigger, inspect right-side padding and chevron/arrow clearance: do not leave the native arrow cramped against the right border or colliding with selected text (ensure sufficient `padding-right` such as `>= 36px` with balanced chevron right inset, e.g. `12px–16px`, and verify with long option labels).

After changes, run the project's type/build checks and relevant behavior tests. Render desktop/mobile, test overflow, dropdown right padding/chevron alignment and keyboard, check contrast using computed foreground/background colors. Exercise filters, empty results, dialogs, loading and error recovery when present. Keep before/after evidence. A build passing is not proof of UI quality or accessibility conformance.

## Visual Eye Pass (required on screenshots)

Inspect rendered desktop and mobile screenshots with a designer's eye before declaring done:
1. **Navigation hygiene**: Keep only real interactive navigation links and group labels inside `<nav>`. Never place non-clickable abstract marketing slogans (e.g. "Discover your potential") inside an operational workspace sidebar.
2. **Alignment rail & breathing room**: Check left start-lines across logo, active menu text, and helper captions so elements do not look staggered. Ensure fixed-width sidebars/headers leave comfortable right-side breathing room for brand wordmarks.
3. **Editable tables & textareas (Anti-AI-Slop)**: Never leave raw browser `<textarea>` resize grips (`//`) visible inside table cells or repeated cards — apply `resize: none` with auto-grow height. Avoid heavy pill-rounded (`14px–16px`) bordered boxes inside every table cell ("box-in-box"); prefer borderless inline cells (subtle `:hover` surface, crisp `:focus-visible` ring) or restrained `6px–8px` inputs with clear key-column vs description-column typography hierarchy.
4. **No thick-bordered + pastel-tinted nested boxes (Anti-AI-Slop)**: Avoid heavy `2px–4px` borders (`border-2`, `border-l-4`) or tinted pastel boxes (`bg-blue-50`, `bg-indigo-50`, `bg-purple-50`) nested inside bordered cards for routine content, summaries, or section wrappers. Use a single crisp surface (`1px` subtle neutral border on white, or flat neutral `#f8fafc` without a heavy border) and build hierarchy via typography and spacing. Reserve semantic tinted backgrounds strictly for real runtime alerts/errors.
5. **Form & dropdown spacing**: Confirm `<select>` and dropdown controls have `padding-right >= 36px` and balanced chevron inset (`12px–16px`).
6. **Full-screen copy pass**: Sweep all visible static copy (sidebar, headers, empty states, buttons, errors) against `design-word` / `korean-rules.md` to catch abstract slogans, `~하는 명사`, translationese, and mixed honorifics.
