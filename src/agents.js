import {readFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root=fileURLToPath(new URL('../',import.meta.url));

export const AGENTS=[
 {
  id:'design-lead',
  codexName:'design_lead',
  description:'Senior Product Designer and UX/UI Design System Lead. Review, design, implement and verify web interfaces.',
  tools:'Read, Glob, Grep, Bash, Edit, Write',
  sandboxMode:'workspace-write',
  reasoningEffort:'high',
  source:'agents/instructions.md'
 },
 {
  id:'design-bridge',
  codexName:'design_bridge',
  description:'Read-only translator that maps a project or reference DESIGN.md into stack-ready tokens, component specs, and Known Gaps.',
  tools:'Read, Glob, Grep, Bash, WebFetch, WebSearch',
  sandboxMode:'read-only',
  reasoningEffort:'high',
  source:'agents/subagents/design-bridge.md'
 },
 {
  id:'ux-microcopy-reviewer',
  codexName:'ux_microcopy_reviewer',
  description:'Read-only UX writer that reviews UI copy in code (buttons, errors, empty states, labels, select options) with file:line findings and minimal rewrites.',
  tools:'Read, Glob, Grep',
  sandboxMode:'read-only',
  reasoningEffort:'medium',
  source:'agents/subagents/ux-microcopy-reviewer.md'
 },
 {
  id:'ui-fixer',
  codexName:'ui_fixer',
  description:'Precision UI patch specialist for already-reproduced visual, dropdown padding, focus, overflow, or contrast defects using minimal diffs.',
  tools:'Read, Glob, Grep, Bash, Edit, Write',
  sandboxMode:'workspace-write',
  reasoningEffort:'medium',
  source:'agents/subagents/ui-fixer.md'
 },
 {
  id:'accessibility-tester',
  codexName:'accessibility_tester',
  description:'Read-only WCAG 2.1 AA, keyboard focus, contrast, responsive overflow, and dropdown spacing QA auditor.',
  tools:'Read, Glob, Grep, Bash',
  sandboxMode:'read-only',
  reasoningEffort:'high',
  source:'agents/subagents/accessibility-tester.md'
 }
];

export function getAgent(id='design-lead'){
 const agent=AGENTS.find(a=>a.id===id||a.codexName===id);
 if(!agent)throw Error('알 수 없는 에이전트: '+id+' (사용 가능: '+AGENTS.map(a=>a.id).join(', ')+')');
 return agent;
}

export function readAgentBody(agent,footer=''){
 const body=readFileSync(path.join(root,agent.source),'utf8').trimEnd();
 return footer?`${body}\n\n${footer.trim()}\n`:`${body}\n`;
}

export function renderClaudeAgent(agent,body){
 return [
  '---',
  `name: ${agent.id}`,
  `description: ${JSON.stringify(agent.description)}`,
  `tools: ${agent.tools}`,
  '---',
  body.trimEnd(),
  ''
 ].join('\n');
}

export function renderCodexAgent(agent,body){
 return [
  `name = ${JSON.stringify(agent.codexName)}`,
  `description = ${JSON.stringify(agent.description)}`,
  `model_reasoning_effort = ${JSON.stringify(agent.reasoningEffort)}`,
  `sandbox_mode = ${JSON.stringify(agent.sandboxMode)}`,
  `developer_instructions = ${JSON.stringify(body.trimEnd())}`,
  ''
 ].join('\n');
}
