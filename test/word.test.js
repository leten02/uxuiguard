import {test} from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {root} from '../src/core.js';
import {checkKoreanText,compareKoreanEdit,classifyRegister} from '../src/word.js';
import {runKoreanWordEval} from '../scripts/eval-word.js';

const cli=(...args)=>spawnSync(process.execPath,[path.join(root,'src/cli.js'),...args],{encoding:'utf8'});

test('detects ~하는 / ~드리는 명사 modifier patterns and suggests 명사+명사 while ignoring natural adjectives',()=>{
 const sample='저장하는 버튼을 눌러 관리하는 화면으로 이동합니다. 안내하는 문구와 평가하는 기준을 확인합니다. 추가로 제안드리는 사항과 공유드리는 자료입니다. 원하는 화면과 해당하는 항목은 유지합니다.';
 const res=checkKoreanText(sample);
 const mods=res.issues.filter(i=>i.category==='verb-noun-modifier');
 assert.deepEqual(mods.map(m=>m.match),['저장하는 버튼','관리하는 화면','안내하는 문구','평가하는 기준','제안드리는 사항','공유드리는 자료']);
 assert.match(mods[0].suggestion,/저장 버튼/);
 assert.match(mods[1].suggestion,/관리 화면/);
 assert.match(mods[4].suggestion,/제안 사항/);
 assert.equal(mods.some(m=>m.match.includes('원하는')||m.match.includes('해당하는')),false);
 const mailEdit=compareKoreanEdit('추가로 제안드리는 사항','추가 제안 사항');
 assert.equal(mailEdit.verdict,'ok');
 assert.equal(mailEdit.qualityDelta.afterIssues,0);
});

test('detects translationese, double passive, nominalization, ai-cliche, and register mix',()=>{
 const sample='이 기능에 대해 설명을 통해 안내하실 수 있습니다. 이미 보여진 화면이 성공적으로 완료되었습니다. 중요한 것은 혁신적 변화하는 것이다. 팀의 가능성을 발견하세요.';
 const res=checkKoreanText(sample);
 const cats=new Set(res.issues.map(i=>i.category));
 for(const c of ['translationese','double-passive','nominalization','ai-cliche','register-mix']){
  assert.ok(cats.has(c),'expected category '+c);
 }
 assert.ok(res.issues.some(i=>i.category==='ai-cliche'&&i.match==='가능성을 발견'));
 assert.ok(res.score<60);
});

test('detects English literal translationese patterns and keeps natural Korean clean',()=>{
 const literal='당신의 계정은 관리자에 의해 승인하도록 설계되었습니다. 이 기능은 빠르게 검색할 수 있게 해 줍니다. 지금 확인을 할 필요가 있습니다. 빠른 결정을 내립니다. 무언가 잘못되었습니다.';
 const res=checkKoreanText(literal);
 const trans=res.issues.filter(i=>i.category==='translationese');
 const labels=new Set(trans.map(i=>i.label));
 for(const expected of [
  '2인칭·대명사 직역(you/it/she/they)',
  '수동태·설계 직역(by/designed to)',
  '사역·허용 직역(allow/enable)',
  '의무·당부 직역(need to/make sure)',
  '동사구 직역(make/take)',
  '영어 직역 UI 표현'
 ]){
  assert.ok(labels.has(expected),'expected label '+expected);
 }

 const natural='관리자가 계정을 승인했습니다. 빠르게 검색할 수 있습니다. 지금 확인해야 합니다. 빠르게 결정합니다. 불러오지 못했습니다. 다시 시도해 주십시오.';
 const cleanRes=checkKoreanText(natural);
 assert.equal(cleanRes.issues.length,0,'expected zero issues for natural Korean: '+JSON.stringify(cleanRes.issues));
 assert.equal(cleanRes.score,100);
});

test('classifyRegister recognizes 합쇼체 (including ㅂ니다), 해요체, 한다체, 개조식',()=>{
 assert.equal(classifyRegister('평가를 저장합니다.'),'합쇼체');
 assert.equal(classifyRegister('바로 보냅니다.'),'합쇼체');
 assert.equal(classifyRegister('검색어를 바꿔 보세요.'),'해요체');
 assert.equal(classifyRegister('기존 토큰을 우선 사용한다.'),'한다체');
 assert.equal(classifyRegister('드롭다운 우측 여백 적용'),'개조식');
});

test('compareKoreanEdit passes clean minimal edits and flags numeric/quote/register/over-edit violations',()=>{
 const clean=compareKoreanEdit(
  '저장하는 버튼을 누르면 성공적으로 완료되었습니다.',
  '저장 버튼을 누르면 완료했습니다.'
 );
 assert.equal(clean.verdict,'ok');
 assert.ok(clean.qualityDelta.resolvedCount>=2);

 // Number added/missing -> abort
 const badNum=compareKoreanEdit('최대 3분 정도 걸립니다.','최대 5분 정도 걸립니다.');
 assert.equal(badNum.verdict,'abort');
 assert.ok(badNum.issues.some(i=>i.code==='number-missing'));
 assert.ok(badNum.issues.some(i=>i.code==='number-added'));

 // Korean unit normalization (10,000 == 1만) -> no numeric false alarm
 const unitOk=compareKoreanEdit('참여자는 10,000명입니다.','참여자는 1만명입니다.');
 assert.equal(unitOk.issues.some(i=>i.code.startsWith('number-')),false);

 // Quote altered -> abort
 const badQuote=compareKoreanEdit('오류 시 「평가 이름을 입력해 주세요」를 표시합니다.','오류 시 「이름을 적어 주세요」를 표시합니다.');
 assert.equal(badQuote.verdict,'abort');
 assert.ok(badQuote.issues.some(i=>i.code==='quote-modified'));

 // Unrequested register flip -> abort; allowed when opted in
 const flipped=compareKoreanEdit('저장 버튼을 눌러 보세요.','저장 버튼을 누르십시오.');
 assert.equal(flipped.verdict,'abort');
 assert.ok(flipped.issues.some(i=>i.code==='register-flipped'));
 const allowedFlip=compareKoreanEdit('저장 버튼을 눌러 보세요.','저장 버튼을 누르십시오.',{allowRegisterShift:true});
 assert.equal(allowedFlip.issues.some(i=>i.code==='register-flipped'),false);

 // Over-editing -> abort
 const rewritten=compareKoreanEdit('평가 목록에서 상태를 필터링합니다.','완전히 다른 새로운 문장으로 통째로 다시 작성해 버렸습니다.');
 assert.equal(rewritten.verdict,'abort');
 assert.ok(rewritten.issues.some(i=>i.code==='over-edited'));
});

test('CLI word-check, word-compare, and mcp-config work offline',()=>{
 const chk=cli('word-check','저장하는 버튼을 눌러 주세요.');
 assert.equal(chk.status,0);
 const chkJson=JSON.parse(chk.stdout);
 assert.equal(chkJson.dominantRegister,'해요체');
 assert.ok(chkJson.issues.some(i=>i.category==='verb-noun-modifier'&&i.match==='저장하는 버튼'));

 const cmp=cli('word-compare','--original','저장하는 버튼을 눌러 주세요.','--edited','저장 버튼을 눌러 주세요.');
 assert.equal(cmp.status,0);
 assert.equal(JSON.parse(cmp.stdout).verdict,'ok');

 const cfg=cli('mcp-config');
 assert.equal(cfg.status,0);
 const cfgJson=JSON.parse(cfg.stdout);
 assert.ok(cfgJson.claudeCodeNpx.mcpServers.uxuiguard.args.includes('mcp'));
 assert.match(cfgJson.codexToml,/\[mcp_servers\.uxuiguard\]/);
});

test('36-case Korean word eval benchmark passes with 100% recall, 0 false positives, and full fidelity',()=>{
 const report=runKoreanWordEval();
 assert.equal(report.totalCases,36);
 assert.equal(report.failedCases,0,'eval failures: '+JSON.stringify(report.results.filter(r=>!r.passed),null,2));
 assert.equal(report.recall,100);
 assert.equal(report.falsePositives,0);
 assert.equal(report.trapCaught,report.trapTotal);
});
