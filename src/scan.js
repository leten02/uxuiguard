/**
 * Zero-dependency offline project scanner for design-lead-agent.
 * Reads package.json, CSS/SCSS tokens, and UI source files to:
 *  1) Extract real project tokens (colors, CSS vars, fonts, radii, stack)
 *  2) Detect common AI UI slop & Korean copy defects with file:line
 *  3) Generate an evidence-first project DESIGN.md
 */
import fs from 'node:fs';
import path from 'node:path';
import {checkKoreanText} from './word.js';

const IGNORE_DIRS = new Set([
 'node_modules', '.git', 'dist', 'build', '.next', '.nuxt', '.svelte-kit',
 'coverage', '.design-lead', '.claude', '.codex', '.agents', '.gstack',
 'outputs', 'evidence'
]);

const STYLE_EXTS = new Set(['.css', '.scss', '.sass', '.less']);
const UI_EXTS = new Set(['.tsx', '.jsx', '.ts', '.js', '.vue', '.svelte', '.html']);

function walk(dir, maxFiles = 250, acc = []) {
 if (acc.length >= maxFiles) return acc;
 let entries;
 try { entries = fs.readdirSync(dir, {withFileTypes: true}); } catch { return acc; }
 for (const ent of entries) {
  if (acc.length >= maxFiles) break;
  if (ent.name.startsWith('.') && ent.name !== '.design-lead') continue;
  if (IGNORE_DIRS.has(ent.name)) continue;
  const full = path.join(dir, ent.name);
  if (ent.isSymbolicLink()) continue;
  if (ent.isDirectory()) walk(full, maxFiles, acc);
  else if (ent.isFile()) {
   const ext = path.extname(ent.name).toLowerCase();
   if (STYLE_EXTS.has(ext) || UI_EXTS.has(ext)) acc.push(full);
  }
 }
 return acc;
}

function lineAt(text, idx) {
 let n = 1;
 for (let i = 0; i < idx && i < text.length; i++) if (text.charCodeAt(i) === 10) n++;
 return n;
}

function topEntries(map, limit = 12) {
 return [...map.entries()].sort((a, b) => b[1] - a[1]).slice(0, limit).map(([value, count]) => ({value, count}));
}

function bump(map, key) {
 const k = key.trim();
 if (!k) return;
 map.set(k, (map.get(k) || 0) + 1);
}

function detectStack(rootDir) {
 const pkgPath = path.join(rootDir, 'package.json');
 if (!fs.existsSync(pkgPath)) return {name: path.basename(rootDir), frameworks: []};
 let pkg = {};
 try { pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8')); } catch { return {name: path.basename(rootDir), frameworks: []}; }
 const deps = {...(pkg.dependencies || {}), ...(pkg.devDependencies || {})};
 const checks = [
  ['React', 'react'], ['Next.js', 'next'], ['Vite', 'vite'], ['Vue', 'vue'],
  ['Svelte', 'svelte'], ['TypeScript', 'typescript'], ['Tailwind CSS', 'tailwindcss'],
  ['Radix UI', '@radix-ui/react-dialog'], ['MUI', '@mui/material'], ['Chakra UI', '@chakra-ui/react'],
  ['Ant Design', 'antd'], ['Vitest', 'vitest'], ['Playwright', '@playwright/test']
 ];
 const frameworks = checks.filter(([, dep]) => dep in deps || Object.keys(deps).some(k => k.startsWith(dep.split('/')[0] + '/') && dep.includes('/'))).map(([label]) => label);
 return {name: pkg.name || path.basename(rootDir), frameworks};
}

export function scanProject(targetDir = process.cwd()) {
 const rootDir = path.resolve(targetDir);
 if (!fs.existsSync(rootDir)) throw Error('대상 경로가 존재하지 않습니다: ' + rootDir);
 const stack = detectStack(rootDir);
 const files = walk(rootDir);
 const hasDesignMd = fs.existsSync(path.join(rootDir, 'DESIGN.md'));

 const cssVars = new Map();
 const colors = new Map();
 const fontFamilies = new Map();
 const fontSizes = new Map();
 const radii = new Map();
 const findings = [];

 let hasFocusVisible = false;
 let hasReducedMotion = false;
 let cssSelectStyled = false;
 let cssTextareaNoResize = false;

 const styleFiles = files.filter(f => STYLE_EXTS.has(path.extname(f).toLowerCase()));
 const uiFiles = files.filter(f => UI_EXTS.has(path.extname(f).toLowerCase()));

 for (const file of styleFiles) {
  const rel = path.relative(rootDir, file);
  const text = fs.readFileSync(file, 'utf8');
  if (/:focus-visible/.test(text)) hasFocusVisible = true;
  if (/prefers-reduced-motion/.test(text)) hasReducedMotion = true;
  if (/select[^{]*\{[^}]*appearance\s*:\s*none[^}]*padding(?:-right)?\s*:[^}]*(?:3[6-9]|[4-9]\d)px/is.test(text)
   || /select[^{]*\{[^}]*padding(?:-right)?\s*:[^}]*(?:3[6-9]|[4-9]\d)px[^}]*appearance\s*:\s*none/is.test(text)) {
   cssSelectStyled = true;
  }
  if (/textarea[^{]*\{[^}]*resize\s*:\s*none/is.test(text)) cssTextareaNoResize = true;

  for (const m of text.matchAll(/(--[a-zA-Z0-9_-]+)\s*:\s*([^;{}]+)(?:;|(?=\}))/g)) {
   if (!cssVars.has(m[1])) cssVars.set(m[1], {value: m[2].trim(), file: rel});
  }
  for (const m of text.matchAll(/#[0-9a-fA-F]{3,8}\b/g)) bump(colors, m[0].toLowerCase());
  for (const m of text.matchAll(/font-family\s*:\s*([^;{}]+)(?:;|(?=\}))/gi)) bump(fontFamilies, m[1]);
  for (const m of text.matchAll(/font-size\s*:\s*([^;{}]+)(?:;|(?=\}))/gi)) bump(fontSizes, m[1]);
  for (const m of text.matchAll(/border-radius\s*:\s*([^;{}]+)(?:;|(?=\}))/gi)) bump(radii, m[1]);
 }

 for (const file of uiFiles) {
  const rel = path.relative(rootDir, file);
  const text = fs.readFileSync(file, 'utf8');
  if (/focus-visible:/.test(text)) hasFocusVisible = true;
  if (/motion-reduce:/.test(text)) hasReducedMotion = true;

  // 1. Check <select> without right padding / appearance-none
  for (const m of text.matchAll(/<select\b([^>]*)>/gi)) {
   const attrs = m[1] || '';
   const inlineHandled = /appearance-none/.test(attrs) && /\b(?:pr-(?:9|10|11|12)|pr-\[(?:3[6-9]|[4-9]\d)px\])/.test(attrs);
   if (!cssSelectStyled && !inlineHandled) {
    findings.push({
     severity: 'P2',
     code: 'select-right-padding',
     file: rel,
     line: lineAt(text, m.index),
     message: '<select>에 우측 여백(padding-right >= 36px)과 appearance: none 설정이 확인되지 않습니다. 네이티브 화살표가 오른쪽 테두리에 붙는지 점검하세요.'
    });
   }
  }

  // 2. Check <textarea> without resize-none (AI slop resize grip)
  const localStyleBlock = (text.match(/<style\b[^>]*>([\s\S]*?)<\/style>/gi) || []).join('\n');
  const localTextareaNoResize = /textarea[^{]*\{[^}]*resize\s*:\s*none/i.test(localStyleBlock);
  for (const m of text.matchAll(/<textarea\b([^>]*)>/gi)) {
   const attrs = m[1] || '';
   const inlineNoResize = /resize-none|resize:\s*['"]?none/.test(attrs);
   const classMatch = attrs.match(/class(?:Name)?\s*=\s*["']([^"']+)["']/);
   const classHasNoResize = Boolean(
    classMatch && localStyleBlock &&
    classMatch[1].split(/\s+/).some(cls => cls && new RegExp(`\\.${cls.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}[^{]*\\{[^}]*resize\\s*:\\s*none`, 'i').test(localStyleBlock))
   );
   if (!cssTextareaNoResize && !localTextareaNoResize && !inlineNoResize && !classHasNoResize) {
    findings.push({
     severity: 'P2',
     code: 'textarea-resize-slop',
     file: rel,
     line: lineAt(text, m.index),
     message: '<textarea>에 resize: none(또는 resize-none) 설정이 없습니다. 표·카드 안의 기본 빗금 핸들(//)과 이중 박스를 점검하세요.'
    });
   }
  }

  // 3. Check thick colored border + soft tinted pastel box (AI callout/card slop)
  for (const m of text.matchAll(/class(?:Name)?\s*=\s*["'`][^"'`]*(?:\bborder-(?:2|4|l-4|r-4|t-4)\b[^"'`]*\bbg-(?:blue|indigo|purple|violet|sky|cyan|emerald|teal|amber|rose|pink)-(?:50|100)\b|\bbg-(?:blue|indigo|purple|violet|sky|cyan|emerald|teal|amber|rose|pink)-(?:50|100)\b[^"'`]*\bborder-(?:2|4|l-4|r-4|t-4)\b)[^"'`]*["'`]/g)) {
   findings.push({
    severity: 'P2',
    code: 'ai-thick-tinted-box',
    file: rel,
    line: lineAt(text, m.index),
    message: '두꺼운 테두리(border-2/border-l-4)와 연한 컬러 배경(bg-*-50/100) 조합이 감지됐습니다. 실제 오류·경고 알림이 아니라면 1px 중립 테두리나 단일 플랫 표면으로 단순화하세요.'
   });
  }

  // 3. Check Korean UI copy inside JSX/HTML string literals (skip test files)
  if (!/(?:\.test\.|\.spec\.|__tests__)/.test(rel)) {
   for (const m of text.matchAll(/(?:>([^<>{}\n]*[가-힣][^<>{}\n]*)<|['"`]([^'"`\n]*[가-힣][^'"`\n]*)['"`])/g)) {
    const snippet = (m[1] || m[2] || '').trim();
    if (snippet.length < 4 || snippet.length > 160) continue;
    const chk = checkKoreanText(snippet);
    for (const issue of chk.issues) {
     if (issue.category === 'register-mix' || issue.category === 'long-sentence') continue;
     findings.push({
      severity: 'P2',
      code: 'korean-copy-' + issue.category,
      file: rel,
      line: lineAt(text, m.index),
      message: `[${issue.label}] "${issue.match}" — ${issue.suggestion}`
     });
    }
   }
  }
 }

 if (files.length > 0 && !hasFocusVisible) {
  findings.push({
   severity: 'P1',
   code: 'missing-focus-visible',
   file: '.',
   line: 1,
   message: '스타일시트나 컴포넌트에서 :focus-visible(또는 focus-visible:) 정의를 찾지 못했습니다. 키보드 초점 표시를 확인하세요.'
  });
 }
 if (files.length > 0 && !hasReducedMotion) {
  findings.push({
   severity: 'P3',
   code: 'missing-reduced-motion',
   file: '.',
   line: 1,
   message: 'prefers-reduced-motion(또는 motion-reduce:) 대응을 찾지 못했습니다.'
  });
 }

 const penalties = {P0: 25, P1: 15, P2: 8, P3: 4};
 const penalty = findings.reduce((sum, f) => sum + (penalties[f.severity] || 5), 0);
 const score = Math.max(0, 100 - penalty);
 const grade = score >= 90 ? 'A' : score >= 75 ? 'B' : score >= 60 ? 'C' : 'D';

 return {
  project: stack.name,
  root: rootDir,
  hasDesignMd,
  stack: stack.frameworks,
  filesScanned: {total: files.length, styles: styleFiles.length, ui: uiFiles.length},
  score,
  grade,
  tokens: {
   cssVariables: [...cssVars.entries()].slice(0, 30).map(([name, info]) => ({name, value: info.value, file: info.file})),
   colors: topEntries(colors, 12),
   fontFamilies: topEntries(fontFamilies, 6),
   fontSizes: topEntries(fontSizes, 10),
   radii: topEntries(radii, 8)
  },
  accessibilitySignals: {hasFocusVisible, hasReducedMotion, cssSelectStyled, cssTextareaNoResize},
  findingCount: findings.length,
  findings: findings.slice(0, 40)
 };
}

export function formatScanReport(scan, {color = false} = {}) {
 const c = (code, text) => color ? `\x1b[${code}m${text}\x1b[0m` : text;
 const scoreColor = scan.score >= 90 ? '32' : scan.score >= 70 ? '33' : '31';
 const barFilled = Math.round(scan.score / 5);
 const bar = '█'.repeat(barFilled) + '░'.repeat(20 - barFilled);
 const sig = scan.accessibilitySignals;
 const mark = ok => ok ? c('32', '✓') : c('33', '·');
 const lines = [
  `${c('1;34', 'UXUIGuard Scan')} — ${c('1', scan.project)}`,
  `Score: ${c('1;' + scoreColor, `${scan.score} / 100 (Grade ${scan.grade})`)}  [${c(scoreColor, bar)}]`,
  `Stack: ${scan.stack.length ? scan.stack.join(', ') : 'Plain Web'} · Files: ${scan.filesScanned.total} (${scan.filesScanned.styles} styles, ${scan.filesScanned.ui} UI)`,
  `Tokens: ${scan.tokens.cssVariables.length} CSS vars · ${scan.tokens.colors.length} colors · ${scan.tokens.fontFamilies.length} fonts · ${scan.tokens.radii.length} radii`,
  `Signals: [${mark(sig.hasFocusVisible)}] :focus-visible  [${mark(sig.hasReducedMotion)}] reduced-motion  [${mark(sig.cssSelectStyled)}] <select> padding  [${mark(sig.cssTextareaNoResize)}] textarea resize-none`,
  ''
 ];
 if (!scan.findings.length) {
  lines.push(c('32', '✓ No static AI UI slop or Korean copy defects detected.'));
 } else {
  lines.push(c('1', `Findings (${scan.findingCount}):`));
  for (const f of scan.findings.slice(0, 15)) {
   const sevColor = f.severity === 'P1' ? '31' : f.severity === 'P2' ? '33' : '36';
   lines.push(`  ${c('1;' + sevColor, f.severity)} [${f.code}] ${c('2', `${f.file}:${f.line}`)}`);
   lines.push(`     ${f.message}`);
  }
  if (scan.findingCount > 15) lines.push(`  ... and ${scan.findingCount - 15} more (run with --json to see all).`);
 }
 lines.push('');
 lines.push(c('2', 'Next: npx uxuiguard scan --out DESIGN.md  |  --json for machine output'));
 return lines.join('\n');
}

export function renderScannedDesignMd(scan, {title} = {}) {
 const heading = title || `${scan.project} DESIGN.md`;
 const varRows = scan.tokens.cssVariables.length
  ? ['| Variable | Value | Status | Source |', '|---|---|---|---|',
     ...scan.tokens.cssVariables.map(v => `| \`${v.name}\` | \`${v.value.replace(/\|/g, '\\|')}\` | Verified (static code) | \`${v.file}\` |`)].join('\n')
  : '_No CSS custom properties (`--*`) detected in scanned stylesheets._';
 const colorList = scan.tokens.colors.length
  ? scan.tokens.colors.map(c => `- \`${c.value}\` (${c.count} occurrences, Verified static code)`).join('\n')
  : '_No hex color literals detected._';
 const fontList = scan.tokens.fontFamilies.length
  ? scan.tokens.fontFamilies.map(f => `- \`${f.value}\` (${f.count} occurrences)`).join('\n')
  : '- **[Proposed]** Use system UI / existing project font stack without adding unapproved web fonts.';
 const sizeList = scan.tokens.fontSizes.length
  ? scan.tokens.fontSizes.map(s => `- \`${s.value}\` (${s.count}x)`).join('\n')
  : '_No explicit `font-size` rules detected in scanned CSS._';
 const radiusList = scan.tokens.radii.length
  ? scan.tokens.radii.map(r => `- \`${r.value}\` (${r.count}x)`).join('\n')
  : '- **[Proposed]** Keep restrained radii (`6px–8px` inputs/buttons, `12px` cards) rather than heavy pill boxes inside tables.';
 const findingBlock = scan.findings.length
  ? scan.findings.slice(0, 15).map(f => `- **[${f.severity} · ${f.code}]** \`${f.file}:${f.line}\` — ${f.message}`).join('\n')
  : '- No automated static UI slop or Korean copy defects detected in scanned files.';

 return [
  `# ${heading}`,
  '',
  '## Overview',
  '',
  `- Automatically scanned from \`${scan.project}\` (${scan.filesScanned.total} files: ${scan.filesScanned.styles} styles, ${scan.filesScanned.ui} UI source files).`,
  `- Detected stack: ${scan.stack.length ? scan.stack.join(', ') : 'Plain HTML/CSS/JS or undetected'}.`,
  '- Values below marked `Verified (static code)` come directly from source files; visual rendering, contrast, and interaction flows still require browser verification.',
  '',
  '## Colors',
  '',
  '### CSS Custom Properties',
  '',
  varRows,
  '',
  '### Frequent Color Literals',
  '',
  colorList,
  '',
  '## Typography',
  '',
  '### Font Families',
  '',
  fontList,
  '',
  '### Font Sizes Observed',
  '',
  sizeList,
  '',
  '## Layout',
  '',
  '- **[Proposed]** Preserve existing container max-widths, sidebar widths, and spacing rhythm. Check desktop (`1440x1000`) and mobile (`390x844`) for zero horizontal overflow (`scrollWidth <= innerWidth`).',
  '',
  '## Elevation & Depth',
  '',
  '- **[Proposed]** Prefer crisp 1px borders and subtle surface contrast over nested bordered boxes inside tables.',
  '',
  '## Shapes',
  '',
  radiusList,
  '',
  '## Components',
  '',
  `- **Select / Dropdown**: ${scan.accessibilitySignals.cssSelectStyled ? 'Verified (`appearance: none` + `padding-right >= 36px` detected in CSS).' : '**[Proposed]** Ensure `<select>` has `appearance: none`, `padding-right >= 36px`, and `12px–16px` chevron inset.'}`,
  `- **Editable Table Textareas**: ${scan.accessibilitySignals.cssTextareaNoResize ? 'Verified (`resize: none` detected in CSS).' : '**[Proposed]** Remove raw `<textarea>` resize grips (`//`) with `resize: none` + auto-grow height, and use borderless hover/focus inline cells.'}`,
  `- **Focus & Motion**: \`:focus-visible\` ${scan.accessibilitySignals.hasFocusVisible ? 'detected' : 'not detected'}; \`prefers-reduced-motion\` ${scan.accessibilitySignals.hasReducedMotion ? 'detected' : 'not detected'}.`,
  '',
  "## Do's and Don'ts",
  '',
  '### Do',
  '- Reuse the CSS variables and components listed above before introducing new tokens.',
  '- Keep `<nav>` limited to real navigation links; avoid non-clickable slogans inside sidebars.',
  '- Run `design-lead word-check` on Korean UI copy to trim `~하는 명사`, translationese, and mixed honorifics.',
  '',
  "### Don't",
  '- Do not wrap every table cell in pill-rounded (`14px–16px`) bordered `<textarea>` boxes with visible `//` resize handles.',
  '- Do not combine thick borders (`border-2`, `border-l-4`) with nested pastel-tinted boxes (`bg-blue-50`, `bg-indigo-50`) for routine cards or summaries.',
  '- Do not leave native `<select>` arrows cramped against the right border.',
  '',
  '## Responsive Behavior',
  '',
  '- **[Proposed]** Maintain `>= 44px` interactive touch targets and verify mobile wrapping at `390px` width.',
  '',
  '## Iteration Guide',
  '',
  '- Re-run `npx design-lead-agent scan --out DESIGN.md` when design tokens change, and resolve static findings below:',
  '',
  findingBlock,
  '',
  '## Known Gaps',
  '',
  '- Static code scanning does not prove rendered visual balance, computed WCAG contrast ratios, or runtime keyboard/dialog behavior.',
  '- Authenticated flows, empty/loading/error states, and real browser screenshots must be verified separately.',
  ''
 ].join('\n');
}
