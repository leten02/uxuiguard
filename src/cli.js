#!/usr/bin/env node
import {manage} from './lifecycle.js';
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {load,query,validate,prompt,exportDesignMd,root} from './core.js';
import {AGENTS,getAgent,readAgentBody} from './agents.js';
import {checkKoreanText,compareKoreanEdit} from './word.js';
import {scanProject,renderScannedDesignMd,formatScanReport} from './scan.js';
import {startMcpServer} from './mcp.js';
const help=`uxuiguard (UXUIGuard) — Open-Source UX/UI Design Lead & Korean Design Word
  brands
  agents
  scan [--target 경로] [--out DESIGN.md] [--title 제목] [--md] [--json] (프로젝트 점수·AI UI 슬롭/한국어 카피 진단·DESIGN.md 생성)
  query [검색어] [--brand saas-workspace|content-portal|editorial-landing] [--category typography|spacing|radius|color|surface|layout|component|interaction|accessibility|ux] [--status Verified|Estimated|Proposed]
  compare --category typography
  design-md [--brand 프리셋] [--title 제목] [--out DESIGN.md] (export-design-md 별칭)
  word-check [텍스트] [--file 경로] (한국어 ~하는 명사·번역투·이중피동·높임 혼용 오프라인 진단)
  word-compare [--original 텍스트 | --original-file 경로] [--edited 텍스트 | --edited-file 경로] [--allow-register-shift]
  mcp (로컬 오프라인 stdio MCP 서버 실행)
  mcp-config (Claude Code / Codex용 MCP 등록 설정 예시 출력)
  brief <작업> [--brand 프리셋]
  prompt <작업> [--brand 프리셋] (전체 에이전트 입력 JSON)
  init|update|status|uninstall [--target 경로] [--scope project|global] [--provider both|claude|codex]
  install (init 별칭)
  run <작업> --provider codex|claude [--agent design-lead|design-bridge|ux-microcopy-reviewer|ui-fixer|accessibility-tester] [--brand 프리셋]
  validate
  --help | --version
설치·스캔·검색·DESIGN.md·한국어 진단·로컬 MCP는 API 키와 네트워크가 불필요합니다. run은 해당 호스트 CLI의 로그인과 사용 요금이 적용됩니다.`;
const VALUE_OPTS=new Set(['brand','category','status','target','provider','scope','out','title','agent','file','original','edited','original-file','edited-file']);
const FLAG_OPTS=new Set(['allow-register-shift','md','json']);
try{
 const args=process.argv.slice(2),cmd=args.shift()||'--help',opts={},words=[];
 for(let i=0;i<args.length;i++){
  const a=args[i];
  if(a.startsWith('--')){
   const k=a.slice(2);
   if(FLAG_OPTS.has(k)){opts[k]=true;continue;}
   if(!VALUE_OPTS.has(k)||!args[i+1]||args[i+1].startsWith('--'))throw Error('잘못된 옵션 '+a);
   opts[k]=args[++i];
  }else words.push(a);
 }
 const task=words.join(' ');let result;
 switch(cmd){
 case '--version':result=JSON.parse(readFileSync(new URL('../package.json',import.meta.url),'utf8')).version;break;
 case '--help':case 'help':result=help;break;
 case 'brands':result=load().brands;break;
 case 'agents':result=AGENTS.map(({id,codexName,sandboxMode,reasoningEffort,tools,description})=>({id,codexName,sandboxMode,reasoningEffort,tools,description}));break;
 case 'scan':{
  const scanned=scanProject(opts.target||process.cwd());
  if(opts.out){
   const md=renderScannedDesignMd(scanned,{title:opts.title});
   const outPath=path.resolve(opts.out);
   mkdirSync(path.dirname(outPath),{recursive:true});
   writeFileSync(outPath,md);
   result={written:outPath,bytes:Buffer.byteLength(md),project:scanned.project,score:scanned.score,grade:scanned.grade,stack:scanned.stack,filesScanned:scanned.filesScanned,findingCount:scanned.findingCount,findings:scanned.findings};
  }else if(opts.md){
   result=renderScannedDesignMd(scanned,{title:opts.title});
  }else if(opts.json){
   result=scanned;
  }else{
   result=formatScanReport(scanned,{color:!!process.stdout.isTTY});
  }
  break;
 }
 case 'validate':result=validate();break;
 case 'query':result=query({...opts,text:task});break;
 case 'compare':result=Object.fromEntries(load().brands.map(b=>[b.id,query({...opts,brand:b.id,text:task})]));break;
 case 'design-md':case 'export-design-md':{
  const md=exportDesignMd({brand:opts.brand,title:opts.title});
  if(opts.out){const outPath=path.resolve(opts.out);mkdirSync(path.dirname(outPath),{recursive:true});writeFileSync(outPath,md);result={written:outPath,bytes:Buffer.byteLength(md),brand:opts.brand||'all'};}
  else result=md;
  break;
 }
 case 'word-check':{
  const text=opts.file?readFileSync(path.resolve(opts.file),'utf8'):(task||(!process.stdin.isTTY?readFileSync(0,'utf8'):''));
  if(!text.trim())throw Error('진단할 텍스트 또는 --file 경로를 입력하세요.');
  result=checkKoreanText(text);
  break;
 }
 case 'word-compare':{
  const orig=opts['original-file']?readFileSync(path.resolve(opts['original-file']),'utf8'):opts.original;
  const edit=opts['edited-file']?readFileSync(path.resolve(opts['edited-file']),'utf8'):opts.edited;
  if(!orig||!edit)throw Error('--original(--original-file)과 --edited(--edited-file)가 필요합니다.');
  result=compareKoreanEdit(orig,edit,{allowRegisterShift:!!opts['allow-register-shift']});
  break;
 }
 case 'mcp':
  startMcpServer();
  break;
 case 'mcp-config':{
  const cliPath=path.join(root,'src/cli.js');
  result={
   claudeCodeNpx:{mcpServers:{uxuiguard:{command:'npx',args:['-y','uxuiguard','mcp']}}},
   claudeCodeLocal:{mcpServers:{uxuiguard:{command:'node',args:[cliPath,'mcp']}}},
   codexToml:`[mcp_servers.uxuiguard]\ncommand = "npx"\nargs = ["-y", "uxuiguard", "mcp"]\n`
  };
  break;
 }
 case 'brief':result={task,notice:'설계 브리프 템플릿입니다. 추론 결과는 run으로 생성하세요.',scope:load().brands.filter(b=>!opts.brand||b.id===opts.brand),evidence:query(opts).filter(r=>r.status!=='Verified'||['font-size','border-radius','gap'].includes(r.property)).slice(0,36),deliverables:['사용자 과업과 성공 지표','IA와 사용자 흐름','화면 및 컴포넌트 명세','상태/키보드/오류 복구','근거 및 가정 표','검증 계획']};if(!task)throw Error('작업 내용을 입력하세요.');break;
 case 'prompt':result={prompt:prompt(task,opts)};break;
 case 'init':case 'update':case 'status':case 'uninstall':result=manage(cmd,opts);break;
 case 'install':result=manage('init',opts);break;
 case 'run':{
  const p=opts.provider;if(!['claude','codex'].includes(p))throw Error('--provider codex|claude 필요');
  const agent=getAgent(opts.agent||'design-lead');
  const input=prompt(task,opts), instructions=readAgentBody(agent);
  const codexArgs=['exec','--skip-git-repo-check','-c','developer_instructions='+JSON.stringify(instructions),...(agent.sandboxMode==='read-only'?['-s','read-only']:[]),'-'];
  const child=spawnSync(p,p==='codex'?codexArgs:['--system-prompt',instructions,'-p'],{input,stdio:['pipe','inherit','inherit'],shell:false});
  if(child.error)throw child.error;process.exitCode=child.status??1;break;
 }
 default:throw Error('알 수 없는 명령: '+cmd);
 }
 if(result!==undefined)console.log(typeof result==='string'?result:JSON.stringify(result,null,2));
}catch(e){console.error('design-lead: '+e.message);process.exitCode=1;}
