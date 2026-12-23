import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';import os from 'node:os';import path from 'node:path';
import {manage,status,context} from '../src/lifecycle.js';
const temp=()=>fs.mkdtempSync(path.join(os.tmpdir(),'design-lead-life-'));
test('init/status/update/uninstall preserve unrelated files',()=>{const target=temp();fs.writeFileSync(path.join(target,'my-file'),'keep');manage('init',{target});assert.equal(status({target}).provider,'both');assert.ok(status({target}).files.every(f=>f.state==='intact'));manage('update',{target});manage('uninstall',{target});assert.equal(fs.readFileSync(path.join(target,'my-file'),'utf8'),'keep');assert.equal(status({target}).installed,false)});
test('modified file stops entire update and is preserved on uninstall',()=>{const target=temp();manage('init',{target});const f=path.join(target,'.claude/agents/design-lead.md');fs.appendFileSync(f,'custom');const before=fs.readFileSync(path.join(target,'.design-lead/manifest.json'),'utf8');assert.throws(()=>manage('update',{target}),/기존 파일/);assert.equal(fs.readFileSync(path.join(target,'.design-lead/manifest.json'),'utf8'),before);const out=manage('uninstall',{target});assert.ok(out.preserved.includes('.claude/agents/design-lead.md'));assert.match(fs.readFileSync(f,'utf8'),/custom/);assert.equal(status({target}).files[0].state,'modified')});
test('unowned even identical content is not claimed',()=>{const target=temp();fs.mkdirSync(path.join(target,'.claude/agents'),{recursive:true});fs.writeFileSync(path.join(target,'.claude/agents/design-lead.md'),'mine');assert.throws(()=>manage('init',{target}),/기존 파일/);assert.equal(fs.existsSync(path.join(target,'.design-lead/manifest.json')),false)});
test('provider transition cleans only owned previous host files',()=>{const target=temp();manage('init',{target,provider:'claude'});assert.equal(fs.existsSync(path.join(target,'.codex/agents/design-lead.toml')),false);manage('update',{target,provider:'codex'});assert.equal(fs.existsSync(path.join(target,'.claude/agents/design-lead.md')),false);assert.equal(status({target}).provider,'codex')});
test('manifest traversal and symlink escape refused',()=>{const target=temp();manage('init',{target});const mp=path.join(target,'.design-lead/manifest.json'),m=JSON.parse(fs.readFileSync(mp));m.files[0].path='../victim';fs.writeFileSync(mp,JSON.stringify(m));assert.throws(()=>manage('uninstall',{target}),/Unsafe/);const d=temp();fs.symlinkSync(temp(),path.join(d,'.claude'));assert.throws(()=>manage('init',{target:d}),/심볼릭/)});
test('global context and invalid input',()=>{assert.equal(context({scope:'global'}).dir,fs.realpathSync(os.homedir()));assert.throws(()=>context({scope:'invalid'}));assert.throws(()=>manage('update',{target:temp()}));assert.equal(manage('uninstall',{target:temp()}).installed,false)});

test('global lifecycle executes in an isolated home and routes all hosts',()=>{const home=temp(),o={scope:'global'};manage('init',o,home);assert.ok(fs.existsSync(path.join(home,'.codex/agents/design-lead.toml')));assert.ok(fs.existsSync(path.join(home,'.agents/skills/design-lead/SKILL.md')));assert.ok(fs.existsSync(path.join(home,'.claude/agents/design-lead.md')));assert.equal(status(o,home).installed,true);manage('update',o,home);manage('uninstall',o,home);assert.equal(status(o,home).installed,false)});

test('all three skills install together and follow provider selection',()=>{
 const target=temp();manage('init',{target,provider:'both'});
 for(const host of ['.claude','.agents'])for(const skill of ['design-lead','design-word','design-report']){
  assert.ok(fs.existsSync(path.join(target,host,'skills',skill,'SKILL.md')));
 }
 manage('update',{target,provider:'codex'});
 assert.equal(fs.existsSync(path.join(target,'.claude/skills/design-word/SKILL.md')),false);
 assert.equal(fs.existsSync(path.join(target,'.claude/skills/design-report/SKILL.md')),false);
 assert.ok(fs.existsSync(path.join(target,'.agents/skills/design-word/SKILL.md')));
 assert.ok(fs.existsSync(path.join(target,'.agents/skills/design-report/SKILL.md')));
 manage('uninstall',{target});
 assert.equal(fs.existsSync(path.join(target,'.agents/skills/design-word/SKILL.md')),false);
 assert.equal(fs.existsSync(path.join(target,'.agents/skills/design-report/SKILL.md')),false);
});
test('user changes to writing skill are preserved during update and removal',()=>{
 const target=temp();manage('init',{target});
 const f=path.join(target,'.claude/skills/design-word/SKILL.md');fs.appendFileSync(f,'\nUser writing preference\n');
 const manifestBefore=fs.readFileSync(path.join(target,'.design-lead/manifest.json'),'utf8');
 assert.throws(()=>manage('update',{target}),/기존 파일/);
 assert.equal(fs.readFileSync(path.join(target,'.design-lead/manifest.json'),'utf8'),manifestBefore);
 assert.ok(manage('uninstall',{target}).preserved.includes('.claude/skills/design-word/SKILL.md'));
 assert.match(fs.readFileSync(f,'utf8'),/User writing preference/);
});
test('all 5 role-split subagents and design-md reference install with Codex sandbox metadata',()=>{
 const target=temp();manage('init',{target,provider:'both'});
 const ids=['design-lead','design-bridge','ux-microcopy-reviewer','ui-fixer','accessibility-tester'];
 for(const id of ids){
  assert.ok(fs.existsSync(path.join(target,'.claude/agents',id+'.md')),'missing claude '+id);
  const toml=fs.readFileSync(path.join(target,'.codex/agents',id+'.toml'),'utf8');
  assert.match(toml,/sandbox_mode = "(read-only|workspace-write)"/);
  assert.match(toml,/model_reasoning_effort = "(medium|high)"/);
 }
 assert.match(fs.readFileSync(path.join(target,'.codex/agents/ux-microcopy-reviewer.toml'),'utf8'),/sandbox_mode = "read-only"/);
 assert.match(fs.readFileSync(path.join(target,'.codex/agents/ui-fixer.toml'),'utf8'),/sandbox_mode = "workspace-write"/);
 assert.ok(fs.existsSync(path.join(target,'.design-lead/references/design-md.md')));
 assert.ok(fs.existsSync(path.join(target,'.design-lead/references/korean-rules.md')));
 assert.ok(fs.existsSync(path.join(target,'.design-lead/references/report-rules.md')));
 assert.ok(fs.existsSync(path.join(target,'.claude/skills/design-lead/references/design-md.md')));
 assert.ok(fs.existsSync(path.join(target,'.agents/skills/design-lead/references/design-md.md')));
 assert.ok(fs.existsSync(path.join(target,'.claude/skills/design-word/references/korean-rules.md')));
 assert.ok(fs.existsSync(path.join(target,'.agents/skills/design-word/references/korean-rules.md')));
 assert.ok(fs.existsSync(path.join(target,'.claude/skills/design-report/references/report-rules.md')));
 assert.ok(fs.existsSync(path.join(target,'.agents/skills/design-report/references/report-rules.md')));
 manage('uninstall',{target});
 for(const id of ids){
  assert.equal(fs.existsSync(path.join(target,'.claude/agents',id+'.md')),false);
  assert.equal(fs.existsSync(path.join(target,'.codex/agents',id+'.toml')),false);
 }
});
