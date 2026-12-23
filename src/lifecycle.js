import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {AGENTS,readAgentBody,renderClaudeAgent,renderCodexAgent} from './agents.js';
const root=fileURLToPath(new URL('../',import.meta.url));
const version=JSON.parse(fs.readFileSync(path.join(root,'package.json'))).version;
const hash=b=>createHash('sha256').update(b).digest('hex');
const read=p=>fs.readFileSync(p);
function base(target){let p=path.resolve(target),parts=[];while(!fs.existsSync(p)){parts.unshift(path.basename(p));p=path.dirname(p);}return path.join(fs.realpathSync(p),...parts);}
function safe(dir,rel){if(path.isAbsolute(rel)||rel.split(/[\\/]/).includes('..'))throw Error('Unsafe manifest path');const p=path.resolve(dir,rel);if(!p.startsWith(dir+path.sep))throw Error('Unsafe path');for(let x=p;x!==dir;x=path.dirname(x)){let s;try{s=fs.lstatSync(x)}catch(e){if(e.code==='ENOENT')continue;throw e}if(s.isSymbolicLink())throw Error('심볼릭 링크 경로 거부: '+x);}return p;}
export function context({target=process.cwd(),scope='project',provider}={},home=os.homedir()){if(!['project','global'].includes(scope))throw Error('scope: project|global');if(provider&&!['both','claude','codex'].includes(provider))throw Error('provider: both|claude|codex');const dir=base(scope==='global'?home:target);return {dir,scope,provider};}
function payload(dir,provider){const files=new Map(),put=(p,v)=>files.set(p,Buffer.from(v));const footer='지식 경로: '+path.join(dir,'.design-lead/base.json')+'\n참고 문서: '+path.join(dir,'.design-lead/references')+'\n원본 증거: '+path.join(dir,'.design-lead/evidence');
 put('.design-lead/base.json',read(path.join(root,'knowledge/base.json')));
 const kb=JSON.parse(files.get('.design-lead/base.json'));
 for(const s of kb.sources)put('.design-lead/'+s.file,read(path.join(root,s.file)));
 for(const f of ['PATTERNS.md','SAMPLE-REVIEW.md'])put('.design-lead/references/'+f,read(path.join(root,'docs',f)));
 for(const f of ['writing.md','design-md.md'])put('.design-lead/references/'+f,read(path.join(root,'skills/design-lead/references',f)));
 put('.design-lead/references/korean-rules.md',read(path.join(root,'skills/design-word/references/korean-rules.md')));
 put('.design-lead/references/report-rules.md',read(path.join(root,'skills/design-report/references/report-rules.md')));
 for(const host of provider==='both'?['claude','codex']:[provider]){
  for(const agent of AGENTS){
   const body=readAgentBody(agent,footer);
   if(host==='claude')put(`.claude/agents/${agent.id}.md`,renderClaudeAgent(agent,body));
   else put(`.codex/agents/${agent.id}.toml`,renderCodexAgent(agent,body));
  }
  const skillRoot=host==='claude'?'.claude/skills/design-lead':'.agents/skills/design-lead';
  put(skillRoot+'/SKILL.md',read(path.join(root,'skills/design-lead/SKILL.md')).toString()+'\n\n설치 지식 경로: '+path.join(dir,'.design-lead/base.json')+'\n');
  for(const f of ['workflow.md','patterns.md','writing.md','design-md.md'])put(skillRoot+'/references/'+f,read(path.join(root,'skills/design-lead/references',f)));
  const wordRoot=host==='claude'?'.claude/skills/design-word':'.agents/skills/design-word';
  for(const f of ['SKILL.md','agents/openai.yaml','references/korean-rules.md'])put(wordRoot+'/'+f,read(path.join(root,'skills/design-word',f)));
  const reportRoot=host==='claude'?'.claude/skills/design-report':'.agents/skills/design-report';
  for(const f of ['SKILL.md','agents/openai.yaml','references/report-rules.md'])put(reportRoot+'/'+f,read(path.join(root,'skills/design-report',f)));
 }
 return files;
}
function manifest(ctx){const p=safe(ctx.dir,'.design-lead/manifest.json');if(!fs.existsSync(p))return null;const m=JSON.parse(read(p));if(m.schemaVersion!==1||!Array.isArray(m.files))throw Error('Invalid manifest');for(const f of m.files){safe(ctx.dir,f.path);if(!/^[a-f0-9]{64}$/.test(f.hash))throw Error('Invalid manifest hash');}return m;}
export function status(options={},home=os.homedir()){const ctx=context(options,home),m=manifest(ctx);return {installed:!!m,root:ctx.dir,scope:ctx.scope,version:m?.version,provider:m?.provider,files:m?.files.map(f=>{const p=safe(ctx.dir,f.path);return {path:f.path,state:!fs.existsSync(p)?'missing':hash(read(p))===f.hash?'intact':'modified'}})||[]};}
export function manage(action,options={},home=os.homedir()){
 const ctx=context(options,home),m=manifest(ctx);if(action==='status')return status(options,home);
 if(!['init','update','uninstall'].includes(action))throw Error('Invalid lifecycle action');
 if(action==='update'&&!m)throw Error('먼저 init을 실행하세요.');
 if(action==='init'&&m){const st=status(options,home);if(st.files.some(f=>f.state!=='intact'))throw Error('설치 파일 변경됨. status 확인 후 보존/복구하세요.');if(options.provider&&options.provider!==m.provider)throw Error('대상 변경은 update를 사용하세요.');return st;}
 if(action==='uninstall'&&!m)return {installed:false,removed:[],preserved:[]};
 const desired=action==='uninstall'?new Map():payload(ctx.dir,options.provider||m?.provider||'both');
 const old=new Map((m?.files||[]).map(f=>[f.path,f.hash])),preserved=[],remove=[];
 for(const [rel,content] of desired){const p=safe(ctx.dir,rel);if(fs.existsSync(p)){const current=hash(read(p));if(old.has(rel)?current!==old.get(rel):true)throw Error('기존 파일 보존: '+p);}}
 for(const [rel,h] of old)if(!desired.has(rel)){const p=safe(ctx.dir,rel);if(fs.existsSync(p)){if(hash(read(p))===h)remove.push(p);else if(action==='uninstall')preserved.push(rel);else throw Error('기존 파일 보존: '+p);}}
 // All conflicts are checked before any mutation. Roll back files on IO failure.
 const mp=safe(ctx.dir,'.design-lead/manifest.json'),operations=new Map([...desired].map(([rel,c])=>[safe(ctx.dir,rel),c]));
 for(const p of remove)operations.set(p,null);
 const owned=[...desired].map(([rel,c])=>({path:rel,hash:hash(c)}));
 if(action==='uninstall'&&preserved.length)operations.set(mp,Buffer.from(JSON.stringify({...m,files:m.files.filter(f=>preserved.includes(f.path))},null,2)+'\n'));
 else operations.set(mp,action==='uninstall'?null:Buffer.from(JSON.stringify({schemaVersion:1,version,scope:ctx.scope,provider:options.provider||m?.provider||'both',files:owned},null,2)+'\n'));
 const backups=new Map();try{for(const [p,c]of operations){backups.set(p,fs.existsSync(p)?read(p):null);if(c===null){if(fs.existsSync(p))fs.unlinkSync(p);}else{fs.mkdirSync(path.dirname(p),{recursive:true});fs.writeFileSync(p,c);}}}catch(e){for(const [p,c]of [...backups].reverse()){if(c===null){if(fs.existsSync(p))fs.unlinkSync(p);}else fs.writeFileSync(p,c);}throw e;}
 return {action,root:ctx.dir,version,installed:action!=='uninstall'||preserved.length>0,removed:remove,preserved,files:[...desired.keys()]};
}
