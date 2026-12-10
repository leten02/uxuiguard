import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {root} from '../src/core.js';
import {scanProject,renderScannedDesignMd} from '../src/scan.js';

const temp=()=>fs.mkdtempSync(path.join(os.tmpdir(),'design-lead-scan-'));
const cli=(...args)=>spawnSync(process.execPath,[path.join(root,'src/cli.js'),...args],{encoding:'utf8'});

test('scanProject extracts tokens from examples/react-review cleanly with zero slop findings',()=>{
 const res=scanProject(path.join(root,'examples/react-review'));
 assert.ok(res.stack.includes('React')&&res.stack.includes('Vite'));
 assert.ok(res.tokens.cssVariables.some(v=>v.name==='--brand'&&v.value==='#2456c7'));
 assert.ok(res.tokens.cssVariables.some(v=>v.name==='--radius'&&v.value==='8px'));
 assert.equal(res.accessibilitySignals.hasFocusVisible,true);
 assert.equal(res.accessibilitySignals.hasReducedMotion,true);
 assert.equal(res.accessibilitySignals.cssSelectStyled,true);
 assert.equal(res.findingCount,0);
});

test('scanProject detects cramped select, textarea resize slop, missing focus-visible, and Korean copy defects',()=>{
 const d=temp();
 fs.writeFileSync(path.join(d,'package.json'),JSON.stringify({name:'demo-ui',dependencies:{react:'19.0.0'}}));
 fs.writeFileSync(path.join(d,'styles.css'),':root { --accent: #2563eb; } select { padding: 10px 12px; } textarea { border-radius: 16px; }');
 fs.writeFileSync(path.join(d,'App.tsx'),`export function App(){
  return (
    <div className="border-2 border-blue-500 bg-blue-50 rounded-xl p-4">
      <select><option>전체</option></select>
      <textarea defaultValue="예산 결정" />
      <button>저장하는 버튼</button>
      <p>성공적으로 완료되었습니다.</p>
    </div>
  );
 }`);

 const res=scanProject(d);
 const codes=new Set(res.findings.map(f=>f.code));
 assert.ok(codes.has('select-right-padding'));
 assert.ok(codes.has('textarea-resize-slop'));
 assert.ok(codes.has('ai-thick-tinted-box'));
 assert.ok(codes.has('missing-focus-visible'));
 assert.ok(codes.has('korean-copy-verb-noun-modifier'));
 assert.ok(codes.has('korean-copy-translationese'));

 const md=renderScannedDesignMd(res);
 assert.match(md,/# demo-ui DESIGN\.md/);
 assert.match(md,/--accent/);
 assert.match(md,/## Known Gaps/);
 assert.match(md,/select-right-padding/);

 // CLI pretty scorecard & --json & --out DESIGN.md
 const pretty=cli('scan','--target',d);
 assert.equal(pretty.status,0);
 assert.match(pretty.stdout,/UXUIGuard Scan/);
 assert.match(pretty.stdout,/Score:/);
 assert.match(pretty.stdout,/ai-thick-tinted-box/);
 const jsonOut=cli('scan','--target',d,'--json');
 assert.equal(jsonOut.status,0);
 assert.equal(JSON.parse(jsonOut.stdout).grade,res.grade);
 const outFile=path.join(d,'DESIGN.md');
 const r=cli('scan','--target',d,'--out',outFile);
 assert.equal(r.status,0);
 assert.equal(JSON.parse(r.stdout).written,outFile);
 assert.ok(fs.existsSync(outFile));
});
