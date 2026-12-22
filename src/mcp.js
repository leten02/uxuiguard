/**
 * Zero-dependency local stdio MCP server (JSON-RPC 2.0, newline-delimited).
 * 100% offline: never transmits user text or project files externally.
 */
import {readFileSync} from 'node:fs';
import {createInterface} from 'node:readline';
import {query,exportDesignMd} from './core.js';
import {checkKoreanText,compareKoreanEdit} from './word.js';
import {scanProject,renderScannedDesignMd} from './scan.js';

const pkg=JSON.parse(readFileSync(new URL('../package.json',import.meta.url),'utf8'));
const SUPPORTED_PROTOCOL='2025-03-26';

export const MCP_TOOLS=[
 {
  name:'korean_word_check',
  description:'한국어 텍스트에서 ~하는/~드리는 명사, 영어 직역투·번역체 접속사, 무생물 복수(~들), 옥스퍼드 쉼표, 이중 피동, AI 상투구, 사용자 탓 오류 문구, 추상 표현, 조사 띄어쓰기·겹말, 높임 혼용, 쉼표 과다·만연체를 오프라인 코드 규칙으로 진단한다.',
  inputSchema:{
   type:'object',
   properties:{
    text:{type:'string',description:'진단할 한국어 원문 또는 UI 문구'}
   },
   required:['text'],
   additionalProperties:false
  }
 },
 {
  name:'korean_word_compare',
  description:'원문과 수정본을 코드로 대조해 문자 변경률, 숫자/한글 단위 보존, 인용문 보존, 종결체(해요체/합쇼체/한다체) 뒤집힘, 분량 팽창을 결정론적으로 검증한다.',
  inputSchema:{
   type:'object',
   properties:{
    original:{type:'string',description:'수정 전 원문'},
    edited:{type:'string',description:'수정 후 문장'},
    allowRegisterShift:{type:'boolean',description:'사용자가 의도적 어조 변환을 요청한 경우 true (기본값 false)'}
   },
   required:['original','edited'],
   additionalProperties:false
  }
 },
 {
  name:'design_query',
  description:'근거 기반 디자인 지식베이스(base.json)에서 프리셋·카테고리·검증 상태별 실측/제안 레코드를 조회한다.',
  inputSchema:{
   type:'object',
   properties:{
    brand:{type:'string',enum:['saas-workspace','content-portal','editorial-landing']},
    category:{type:'string',enum:['typography','spacing','radius','color','surface','layout','component','interaction','accessibility','ux']},
    status:{type:'string',enum:['Verified','Estimated','Proposed']},
    text:{type:'string'},
    limit:{type:'integer',minimum:1,maximum:100,description:'반환할 최대 건수 (기본값 30)'}
   },
   additionalProperties:false
  }
 },
 {
  name:'export_design_md',
  description:'지식베이스 근거(Verified/Proposed/unknown)를 표준 11개 섹션 DESIGN.md(Known Gaps 포함) 마크다운으로 생성한다.',
  inputSchema:{
   type:'object',
   properties:{
    brand:{type:'string',enum:['saas-workspace','content-portal','editorial-landing']},
    title:{type:'string'}
   },
   additionalProperties:false
  }
 },
 {
  name:'scan_project',
  description:'대상 프로젝트의 CSS 변수·색상·폰트·반경과 스택을 오프라인으로 스캔하고, <select> 여백·<textarea> 리사이즈 슬롭·한국어 카피 결함을 file:line으로 진단하거나 프로젝트 DESIGN.md를 생성한다.',
  inputSchema:{
   type:'object',
   properties:{
    target:{type:'string',description:'스캔할 프로젝트 경로 (기본값 현재 작업 폴더)'},
    format:{type:'string',enum:['json','design-md'],description:'반환 형식 (기본값 json)'},
    title:{type:'string',description:'design-md 생성 시 문서 제목'}
   },
   additionalProperties:false
  }
 }
];

function ok(id,result){return {jsonrpc:'2.0',id,result};}
function err(id,code,message){return {jsonrpc:'2.0',id,error:{code,message}};}

export function handleMcpMessage(msg){
 if(!msg||typeof msg!=='object'||msg.jsonrpc!=='2.0'||typeof msg.method!=='string'){
  return err(msg?.id??null,-32600,'Invalid Request');
 }
 // Notifications have no id and expect no response.
 if(msg.id===undefined){
  return null;
 }
 switch(msg.method){
 case 'initialize':{
  const clientProto=typeof msg.params?.protocolVersion==='string'?msg.params.protocolVersion:SUPPORTED_PROTOCOL;
  return ok(msg.id,{
   protocolVersion:clientProto,
   capabilities:{tools:{}},
   serverInfo:{name:pkg.name,version:pkg.version}
  });
 }
 case 'ping':
  return ok(msg.id,{});
 case 'tools/list':
  return ok(msg.id,{tools:MCP_TOOLS});
 case 'tools/call':{
  const name=msg.params?.name;
  const args=msg.params?.arguments||{};
  try{
   let payload;
   switch(name){
   case 'korean_word_check':
    if(typeof args.text!=='string')throw Error('text 문자열이 필요합니다.');
    payload=JSON.stringify(checkKoreanText(args.text),null,2);
    break;
   case 'korean_word_compare':
    if(typeof args.original!=='string'||typeof args.edited!=='string')throw Error('original과 edited 문자열이 필요합니다.');
    payload=JSON.stringify(compareKoreanEdit(args.original,args.edited,{allowRegisterShift:!!args.allowRegisterShift}),null,2);
    break;
   case 'design_query':{
    const limit=typeof args.limit==='number'&&args.limit>0?Math.min(100,args.limit):30;
    const rows=query({brand:args.brand,category:args.category,status:args.status,text:args.text||''});
    payload=JSON.stringify({total:rows.length,returned:Math.min(rows.length,limit),records:rows.slice(0,limit)},null,2);
    break;
   }
   case 'export_design_md':
    payload=exportDesignMd({brand:args.brand,title:args.title});
    break;
   case 'scan_project':{
    const scanned=scanProject(args.target||process.cwd());
    payload=args.format==='design-md'?renderScannedDesignMd(scanned,{title:args.title}):JSON.stringify(scanned,null,2);
    break;
   }
   default:
    return err(msg.id,-32602,`Unknown tool: ${name}`);
   }
   return ok(msg.id,{content:[{type:'text',text:payload}],isError:false});
  }catch(e){
   return ok(msg.id,{content:[{type:'text',text:String(e.message||e)}],isError:true});
  }
 }
 default:
  return err(msg.id,-32601,`Method not found: ${msg.method}`);
 }
}

export function startMcpServer(input=process.stdin,output=process.stdout){
 const rl=createInterface({input,crlfDelay:Infinity});
 rl.on('line',line=>{
  const trimmed=line.trim();
  if(!trimmed)return;
  let msg;
  try{msg=JSON.parse(trimmed);}
  catch{output.write(JSON.stringify(err(null,-32700,'Parse error'))+'\n');return;}
  const res=handleMcpMessage(msg);
  if(res!==null)output.write(JSON.stringify(res)+'\n');
 });
 return rl;
}
