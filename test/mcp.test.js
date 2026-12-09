import {test} from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import {spawn} from 'node:child_process';
import {createInterface} from 'node:readline';
import {root} from '../src/core.js';

test('local stdio MCP server handles initialize, tools/list, and all 4 offline tools',async()=>{
 const child=spawn(process.execPath,[path.join(root,'src/cli.js'),'mcp'],{stdio:['pipe','pipe','pipe']});
 const rl=createInterface({input:child.stdout});
 const pending=new Map();
 rl.on('line',line=>{
  const msg=JSON.parse(line);
  const resolve=pending.get(msg.id);
  if(resolve){pending.delete(msg.id);resolve(msg);}
 });
 const rpc=(id,method,params)=>new Promise((resolve,reject)=>{
  const timer=setTimeout(()=>reject(new Error('MCP timeout for '+method)),5000);
  pending.set(id,msg=>{clearTimeout(timer);resolve(msg);});
  child.stdin.write(JSON.stringify({jsonrpc:'2.0',id,method,params})+'\n');
 });

 try{
  const init=await rpc(1,'initialize',{protocolVersion:'2025-03-26',capabilities:{},clientInfo:{name:'test',version:'1.0'}});
  assert.equal(init.result.protocolVersion,'2025-03-26');
  assert.equal(init.result.serverInfo.name,'uxuiguard');

  // Notification should produce no error
  child.stdin.write(JSON.stringify({jsonrpc:'2.0',method:'notifications/initialized'})+'\n');

  const ping=await rpc(2,'ping');
  assert.deepEqual(ping.result,{});

  const list=await rpc(3,'tools/list');
  assert.deepEqual(list.result.tools.map(t=>t.name),['korean_word_check','korean_word_compare','design_query','export_design_md','scan_project']);

  const chk=await rpc(4,'tools/call',{name:'korean_word_check',arguments:{text:'관리하는 화면에서 확인하는 모달을 열어요.'}});
  assert.equal(chk.result.isError,false);
  const chkData=JSON.parse(chk.result.content[0].text);
  assert.equal(chkData.issues.filter(i=>i.category==='verb-noun-modifier').length,2);

  const cmp=await rpc(5,'tools/call',{name:'korean_word_compare',arguments:{original:'최대 3분 걸려요.',edited:'최대 5분 걸려요.'}});
  assert.equal(cmp.result.isError,false);
  const cmpData=JSON.parse(cmp.result.content[0].text);
  assert.equal(cmpData.verdict,'abort');

  const q=await rpc(6,'tools/call',{name:'design_query',arguments:{brand:'saas-workspace',category:'radius',status:'Verified',limit:5}});
  assert.equal(q.result.isError,false);
  const qData=JSON.parse(q.result.content[0].text);
  assert.ok(qData.returned>0&&qData.returned<=5);

  const dmd=await rpc(7,'tools/call',{name:'export_design_md',arguments:{brand:'saas-workspace'}});
  assert.equal(dmd.result.isError,false);
  assert.match(dmd.result.content[0].text,/## Known Gaps/);

  const scanned=await rpc(8,'tools/call',{name:'scan_project',arguments:{target:path.join(root,'examples/react-review'),format:'design-md'}});
  assert.equal(scanned.result.isError,false);
  assert.match(scanned.result.content[0].text,/--brand/);

  const unknown=await rpc(9,'unknown/method');
  assert.equal(unknown.error.code,-32601);
 }finally{
  rl.close();
  child.stdin.end();
  child.kill();
 }
});
