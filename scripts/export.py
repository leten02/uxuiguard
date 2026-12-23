"""Build portable agent examples (Claude + Codex) and standalone common skill bundles."""
import pathlib, json, zipfile, subprocess

root = pathlib.Path(__file__).resolve().parents[1]
out = root / 'outputs'
out.mkdir(exist_ok=True)
for host in ['claude', 'codex']:
    (root / 'agents' / host).mkdir(exist_ok=True)

# Generate all Claude .md and Codex .toml examples from src/agents.js (single source of truth)
node_script = """
import fs from 'node:fs';
import path from 'node:path';
import {AGENTS, readAgentBody, renderClaudeAgent, renderCodexAgent} from './src/agents.js';
const footer = '소스 저장소 지식: knowledge/base.json. 설치는 CLI init을 사용한다.';
for (const agent of AGENTS) {
  const body = readAgentBody(agent, footer);
  fs.writeFileSync(path.join('agents/claude', agent.id + '.md'), renderClaudeAgent(agent, body));
  fs.writeFileSync(path.join('agents/codex', agent.id + '.toml'), renderCodexAgent(agent, body));
}
"""
subprocess.run(['node', '--input-type=module', '-e', node_script], cwd=root, check=True)

with zipfile.ZipFile(out / 'design-lead-skill.zip', 'w', zipfile.ZIP_DEFLATED) as z:
    for f in sorted((root / 'skills/design-lead').rglob('*')):
        if f.is_file():
            z.write(f, 'design-lead/' + str(f.relative_to(root / 'skills/design-lead')))
    z.write(root / 'knowledge/base.json', 'design-lead/references/base.json')
    for s in json.loads((root / 'knowledge/base.json').read_text())['sources']:
        z.write(root / s['file'], 'design-lead/' + s['file'])
print(out / 'design-lead-skill.zip')

with zipfile.ZipFile(out / 'design-word-skill.zip', 'w', zipfile.ZIP_DEFLATED) as z:
    for f in sorted((root / 'skills/design-word').rglob('*')):
        if f.is_file():
            z.write(f, 'design-word/' + str(f.relative_to(root / 'skills/design-word')))
print(out / 'design-word-skill.zip')

with zipfile.ZipFile(out / 'design-report-skill.zip', 'w', zipfile.ZIP_DEFLATED) as z:
    for f in sorted((root / 'skills/design-report').rglob('*')):
        if f.is_file():
            z.write(f, 'design-report/' + str(f.relative_to(root / 'skills/design-report')))
print(out / 'design-report-skill.zip')
