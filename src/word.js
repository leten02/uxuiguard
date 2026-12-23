/**
 * Offline deterministic Korean readability & edit-fidelity checker for design-word.
 * Zero network calls, zero external dependencies.
 */

const MODIFIER_NOUNS = [
 '버튼', '화면', '창', '입력창', '모달', '팝업', '목록', '리스트', '기능', '기준',
 '문구', '메시지', '안내', '영역', '메뉴', '탭', '카드', '필드', '옵션', '상태',
 '로직', '과정', '단계', '방법', '도구', '페이지', '패널', '헤더', '푸터', '필터',
 '배지', '라벨', '링크', '아이콘', '알림', '토스트', '폼', '테이블', '표', '항목',
 '요소', '컴포넌트', '설정', '정책', '규칙', '보고서', '문서', '절차', '방식', '작업',
 '사항', '내용', '자료', '부분', '안건', '일정', '계획', '내역'
].sort((a, b) => b.length - a.length);

const MODIFIER_EXCLUDE = new Set([
 '원', '좋아', '선호', '기대', '바라', '해당', '존재', '유사', '동일', '가능',
 '불가능', '중요', '필요', '적절', '정확', '안전', '간단', '복잡', '다양', '유효',
 '명확', '충분', '일관', '자연', '유연', '편리', '신속', '강력', '일치', '적합',
 '유의', '친숙', '익숙', '부족', '과도'
]);

const KO_PARTICLE_AFTER = '(?:입니다|이에요|예요|이다|으로|에서|까지|부터|처럼|보다|마다|이나|라도|이며|이고|을|를|이|가|은|는|의|에|로|과|와|도|만|나)?';
const VERB_NOUN_RE = new RegExp(`([가-힣]{2,6})(하는|시키는|드리는)\\s+(${MODIFIER_NOUNS.join('|')})(?=${KO_PARTICLE_AFTER}(?:$|[\\s.,!?;:)"'」』”\\]]))`, 'g');

const RULES = [
 {
  category: 'translationese',
  label: '~에 대해(서)',
  regex: /에\s*대(?:해|하여|한)(?=\s|$)/g,
  suggestion: '조사(을/를)나 동사로 직접 연결해 보세요.'
 },
 {
  category: 'translationese',
  label: '~를 통해(서)',
  regex: /(?:을|를)\s*통(?:해|하여|해서)(?=\s|$)/g,
  suggestion: '~으로, ~에서처럼 더 짧은 조사로 줄일 수 있는지 확인하세요.'
 },
 {
  category: 'translationese',
  label: '~에 있어(서)',
  regex: /에\s*있어(?:서)?(?=\s|$)/g,
  suggestion: '~에서 또는 ~할 때로 풀어 쓰면 자연스럽습니다.'
 },
 {
  category: 'translationese',
  label: '~와/과 관련하여',
  regex: /(?:와|과)\s*관련(?:하여|해|된|하여서)/g,
  suggestion: '군더더기 표현입니다. 직접 대상을 가리키거나 짧게 줄여 보세요.'
 },
 {
  category: 'translationese',
  label: '이중 조사',
  regex: /(?:에서의|으로의|에로의|에의|로부터의|으로부터의)/g,
  suggestion: '관형격 조사 중첩을 풀어 단일 조사로 다듬어 보세요.'
 },
 {
  category: 'translationese',
  label: '영어 직역 UI 표현',
  regex: /(?:하실\s*수\s*있습니다|성공적으로\s*완료(?:되었|됐)|무언가\s*잘못(?:되었|됐)|시작할\s*준비가\s*되셨나요)/g,
  suggestion: '자연스러운 한국어 UI 표현(~할 수 있어요/있습니다, 완료했습니다, 확인된 상황+다음 행동, 바로 시작해 보세요)으로 바꿔 보세요.'
 },
 {
  category: 'translationese',
  label: '2인칭·대명사 직역(you/it/she/they)',
  regex: /(?:(?<![가-힣])당신(?:의|이|을|은|에게)(?=[,\s]|$)|(?<![가-힣])그것(?:을|은|이|의)(?=[,\s]|$)|(?<![가-힣])그녀(?:는|의|를|가|에게)(?=[,\s]|$)|(?<![가-힣])그들(?:은|의|을|이|에게)(?=[,\s]|$))/g,
  suggestion: '영어/일본어 대명사 직역투입니다. 생략하거나 문맥에 맞는 구체 명사(이름, 직함, 팀, 응답 등)로 바꿔 보세요.'
 },
 {
  category: 'translationese',
  label: '사역·허용 직역(allow/enable)',
  regex: /(?:수\s*있(?:게|도록)\s*해\s*(?:줍니다|줘요|준다|드리)|(?:을|를)\s*가능하게\s*(?:합니다|해요|한다|해\s*(?:줍니다|줘요|준다))|(?:을|를)\s*가능케\s*(?:합니다|해요|한다))/g,
  suggestion: '영어 allow/enable 직역투입니다. "~할 수 있습니다"나 직접 동사로 간결하게 줄여 보세요.'
 },
 {
  category: 'translationese',
  label: '수동태·설계 직역(by/designed to)',
  regex: /(?:에\s*의해(?:서)?(?=\s|$)|에\s*의한(?=\s|$)|[가-힣]+도록\s*설계(?:되었|됐|된)|하기\s*위해\s*설계(?:되었|됐|된))/g,
  suggestion: '영어 수동태 직역투입니다. 능동 주어(~이/가 ~했습니다)나 "~을 위해 만들었습니다"로 풀어 보세요.'
 },
 {
  category: 'translationese',
  label: '의무·당부 직역(need to/make sure)',
  regex: /(?:할\s*것이\s*요구(?:됩니다|돼요|된다)|(?:이|가)\s*요구(?:됩니다|돼요|된다)|하는\s*것을\s*잊지\s*마(?:세요|십시오)|(?:하도록|하는\s*것을)\s*확실히\s*하(?:세요|십시오))/g,
  suggestion: '영어 need to/make sure 직역투입니다. "~해야 합니다", "~이 필요합니다", "~을 꼭 확인해 주세요"로 간결히 쓰세요.'
 },
 {
  category: 'translationese',
  label: '동사구 직역(make/take)',
  regex: /(?:결정을\s*내리(?:다|세요|십시오|ㅂ니다|습니다|는|고|면)|조치를\s*취하(?:다|세요|십시오|ㅂ니다|습니다|는|고|면)|결정을\s*내립니다|조치를\s*취합니다)/g,
  suggestion: '영어 동사구 직역투입니다. "결정하다", "대응하다/조치하다"처럼 단일 동사로 바꿔 보세요.'
 },
 {
  category: 'translationese',
  label: '번역체 접속부사',
  regex: /(?<![가-힣])(?:결과적으로|이에\s*따라서|이에\s*따라|그럼에도\s*불구하고|궁극적으로|결론적으로|본질적으로)(?=[,\s]|$)/g,
  suggestion: '영어 번역체 접속부사입니다. 빼고 바로 핵심 문장을 쓰거나 "그래서/하지만"처럼 짧게 줄여 보세요.'
 },
 {
  category: 'translationese',
  label: '전치사·접속·최상급 직역',
  regex: /(?:에\s*관해서라면|에\s*관한\s*한|(?:라는|다는|한다는)\s*사실\s*때문에|의\s*관점에서(?=\s|$)|의\s*형태로(?=\s|$)|(?:으로|으)?로부터(?!의)(?=[,\s]|$)|가장\s+[^.\n]{1,16}\s+중\s*하나|것\s*중\s*하나(?:입니다|이다|예요|이에요))/g,
  suggestion: '영어 전치사구·최상급 직역투입니다. "~에서", "~때문에", "~면에서", "~형식으로"나 단정 서술로 짧게 줄여 보세요.'
 },
 {
  category: 'translationese',
  label: '일본어투·이중 부정 직역',
  regex: /(?:하지\s*않을\s*수\s*없(?:다|습니다|어요|는)|(?:에|과|와|이나|나)\s*다름\s*(?:아니다|아닙니다|없다|없습니다)|아무리\s+[^.\n]{1,16}\s*해도\s*지나치지\s*않|(?:하는|되는)\s*바(?:입니다|이다|를|에\s*따르면)|(?<=[가-힣])의\s*경우(?:에는|는)?(?=[,\s]|$))/g,
  suggestion: '일본어투·이중 부정 직역입니다. "~해야 한다", "~일 뿐이다", "매우 중요하다", "~는/~면"처럼 직접 표현해 보세요.'
 },
 {
  category: 'translationese',
  label: 'IT 동사·우회 서술 직역',
  regex: /(?:(?:백업|검색|분석|검증|테스트|설치|업데이트|배포|동기화|정렬|필터링|초기화|인증|결제|요청|처리|점검|확인)(?:을|를)\s*수행(?:합니다|해요|한다|해야|할|했|하였)|(?:알게|받게|보게|사용하게|밝혀지게)\s*(?:되었|됐)|(?:발생하게|노출되게|적용되게|표시되게)\s*(?:됩니다|돼요|된다))/g,
  suggestion: '영어 perform/become·일본어 ~ようになる 직역입니다. "백업합니다", "검증합니다", "노출됩니다", "파악했습니다"처럼 단일 동사로 줄여 보세요.'
 },
 {
  category: 'plural-overuse',
  label: '무생물·추상명사 복수형(~들) 직역',
  regex: /(?<![가-힣])(?:문제점|요소|현상|기능|데이터|정보|요구사항|변경사항|설정|항목|오류|이슈|결과물|피드백|작업|문구|화면|버튼|옵션|규칙|정책|기준|지표|사례)들(?=(?:이|을|은|의|에|에서|으로|로|과|와|도|만)?(?:[.,!?\s]|$))/g,
  suggestion: '영어 복수형(-s) 직역입니다. 한국어 무생물·추상명사는 "-들"을 빼도 자연스럽습니다.'
 },
 {
  category: 'oxford-comma',
  label: '영어식 옥스퍼드 쉼표 나열',
  regex: /,\s*(?:그리고|및)\s+(?=[가-힣A-Za-z0-9])/g,
  suggestion: '영어식 "A, B, and C" 직역 나열입니다. "그리고/및"을 빼고 "A, B, C" 또는 "A와 B, C"로 연결해 보세요.'
 },
 {
  category: 'translationese',
  label: '가지고 있다',
  regex: /(?:가지고|갖고)\s*있(?:다|습니다|어요|는)/g,
  suggestion: '~이 있다, ~을 포함한다 등 문맥에 맞는 동사로 바꿔 보세요.'
 },
 {
  category: 'double-passive',
  label: '이중 피동',
  regex: /(?:되어진|되어져|보여진|보여져|쓰여진|쓰여져|잊혀진|불려진|열려진|닫혀진|놓여진)/g,
  suggestion: '능동 또는 단일 피동(된, 보인, 쓰인, 잊힌, 불린 등)으로 고치세요.'
 },
 {
  category: 'nominalization',
  label: '형식명사/군더더기 서술',
  regex: /(?:[가-힣]+는\s*것(?:이다|입니다|이에요)|(?:하는|되는|이라는)\s*것(?:은|이|을)\s*가능(?:합니다|해요|하다)|(?:하는|되는)\s*것이\s*가능(?:합니다|해요|하다)|수\s*있는\s*기능을\s*제공)/g,
  suggestion: '명사화 구문을 풀고 핵심 동사로 바로 서술해 보세요.'
 },
 {
  category: 'ai-cliche',
  label: 'AI 상투적 강조·도입·완곡·슬로건',
  regex: /(?:중요한\s*것은|주목해야\s*할\s*점은|핵심은\s*바로|단순히\s+[^.\n]{1,24}\s+넘어|혁신적|획기적|압도적|전례\s*없는|의미\s*있는\s*인사이트|새로운\s*가능성|가능성을\s*발견|가치를\s*창출|경험을\s*선사|더\s*나은\s*미래|물론이죠|도움이\s*되셨으면|빠르게\s*변화하는|앞으로의\s*행보가\s*기대|시사하는\s*바가\s*크|중요한\s*전환점|(?:라고|다고)\s*(?:할|볼)\s*수\s*있(?:습니다|어요|다)|인\s*것으로\s*(?:보입니다|나타났습니다))/g,
  suggestion: '상투적 강조·AI 도입부·완곡어구 대신 확인된 사실과 구체적 행동으로 바로 쓰세요.'
 },
 {
  category: 'ui-blame',
  label: '사용자 탓(시스템 중심) 오류 문구',
  regex: /(?:잘못된\s*(?:입력|형식|값|요청|접근)|잘못\s*입력하(?:셨|였)|유효하지\s*않은\s*(?:형식|값|입력)|올바르지\s*않은\s*(?:형식|값|입력))/g,
  suggestion: '사용자를 탓하는 차가운 시스템 문구입니다. 필요한 형식이나 바로 해볼 다음 행동을 안내하세요(예: 이메일 형식으로 입력해 주세요).'
 },
 {
  category: 'vague-claim',
  label: '추상적·두루뭉술한 표현',
  regex: /(?:위해\s*노력(?:했|하였|하고)|노력을\s*(?:했|하였|기울였|다했)|긍정적인\s*(?:성과|결과|영향|변화|피드백)|역량을\s*(?:기를|키울|향상시킬|강화할)\s*수\s*있|역량을\s*(?:길렀|키웠|강화했)|(?:다양한|여러|많은|값진|소중한)\s*경험을\s*(?:했|하였|쌓았|얻었|할\s*수\s*있)|큰\s*도움이\s*(?:되었|됐)|많은\s*것을\s*(?:배웠|느꼈|깨달았))/g,
  suggestion: '추상적인 서술입니다. 없던 수치를 지어내지 말고, 실제 한 행동과 확인된 변화·수치를 구체적으로 적어 보세요.'
 },
 {
  category: 'particle-spacing',
  label: '영문·약어 뒤 조사 띄어쓰기',
  regex: /(?<![A-Za-z0-9가-힣])([A-Z]{2,6})\s+(?:은|는|이|가|을|를|의|에|에서|으로|로|와|과|도|만)(?=[.,!?\s]|$)/g,
  suggestion: '영문·약어 뒤 조사는 붙여 씁니다(예: PDF는, API를, URL은).'
 },
 {
  category: 'redundancy',
  label: '의미 중복어(겹말)',
  regex: /(?:키보드\s+[A-Za-z0-9가-힣]{1,8}\s*키|미리\s+사전(?:에)?|다시\s+재(?:시도|전송|실행|확인|요청|입력|발송|접속|시작|설치)|약\s+\d[\d,.]*(?:%|명|건|개|분|초|시간|일|원)?\s*정도|함께\s+같이|미리\s+먼저|가장\s+최선|가장\s+최고)/g,
  suggestion: '뜻이 겹치는 겹말입니다. 하나만 남겨 간결하게 쓰세요(예: Esc 키, 다시 시도, 3분 정도).'
 },
 {
  category: 'dev-jargon-ui',
  label: '개발자 구현 말투·구어 축약',
  regex: /(?:코드로\s*(?:셉니다|세어요|세고|계산합니다)|보내\s*주신\s*거(?=[.,!?\s]|$))/g,
  suggestion: '사용자 화면에서는 내부 구현 말투나 구어 축약 대신 자연스러운 서비스 표현(자동으로 집계합니다, 보내 주신 내용)을 쓰세요.'
 },
 {
  category: 'bureaucratic',
  label: '보고서 관료체·공문서 군더더기',
  regex: /(?:(?:할|될)\s*예정에\s*있(?:음|습니다|어요|다)|(?:검토|진행|협의|확인|준비)\s*중에\s*있(?:음|습니다|어요|다)|(?:으로|로)\s*사료(?:됨|됩니다|된다)|에\s*기인(?:함|합니다|한다)|(?<![가-힣])(?:금일|명일|익일|유첨)(?=[,\s]|$))/g,
  suggestion: '딱딱한 관료체 표현입니다. "~할 예정", "검토 중", "~로 판단됨", "~때문", "오늘/내일/첨부"처럼 간결하게 쓰세요.'
 }
];

function isBieupNida(core) {
 if (!core.endsWith('니다') || core.length < 3) return false;
 const prev = core.charCodeAt(core.length - 3);
 if (prev < 0xac00 || prev > 0xd7a3) return false;
 return (prev - 0xac00) % 28 === 17; // jongseong ㅂ
}

export function splitSentences(text) {
 const normalized = String(text || '').replace(/\r\n?/g, '\n').trim();
 if (!normalized) return [];
 const out = [];
 for (const line of normalized.split('\n')) {
  const trimmed = line.trim();
  if (!trimmed) continue;
  const parts = trimmed.split(/(?<=[.!?…])\s+(?=[가-힣A-Za-z0-9"'「『“(])/);
  for (const p of parts) {
   const s = p.trim();
   if (s) out.push(s);
  }
 }
 return out;
}

export function classifyRegister(sentence) {
 const core = String(sentence || '')
  .trim()
  .replace(/[\s.!?…"'」』”)>\]]+$/g, '');
 if (!core) return 'other';
 if (/(?:습니다|입니다|됩니다|합니다|십시오|겠습니다|드립니다)$/.test(core) || isBieupNida(core)) {
  return '합쇼체';
 }
 if (/(?:해요|세요|예요|이에요|어요|아요|네요|죠|군요|거든요|잖아요|래요|게요|까요|나요|여요|돼요|줘요|봐요|와요|가요|와요)$/.test(core)) {
  return '해요체';
 }
 if (/(?:한다|된다|이다|있다|없다|였다|었다|았다|겠다|는다|ㄴ다|다)$/.test(core)) {
  return '한다체';
 }
 if (/(?:함|음|됨|임|완료|적용|제공|지원|확인|처리|생성|삭제|수정|유지|반영|금지|권장|예정|확정|보류|요청|진행\s*중|검토\s*중|협의\s*중|준비\s*중)$/.test(core)) {
  return '개조식';
 }
 return 'other';
}

function lineNumberAt(text, index) {
 let line = 1;
 for (let i = 0; i < index && i < text.length; i++) {
  if (text.charCodeAt(i) === 10) line++;
 }
 return line;
}

export function checkKoreanText(text) {
 const input = String(text || '');
 const sentences = splitSentences(input);
 const issues = [];

 // 1. `~하는 명사` -> `명사 + 명사` check
 for (const m of input.matchAll(VERB_NOUN_RE)) {
  const stem = m[1];
  const noun = m[3];
  if (MODIFIER_EXCLUDE.has(stem)) continue;
  issues.push({
   category: 'verb-noun-modifier',
   label: '~하는 명사',
   match: m[0],
   line: lineNumberAt(input, m.index),
   suggestion: `군더더기 관형절입니다. 의미가 유지되면 '${stem} ${noun}'(명사+명사)로 줄여 보세요.`
  });
 }

 // 1b. `-(으)ㄹ 필요가 있습니다` (general Korean verb conjugation for English "need to")
 for (const m of input.matchAll(/([가-힣]+)\s+필요가\s*있(?:습니다|어요|다)/g)) {
  const stem = m[1];
  const lastCode = stem.charCodeAt(stem.length - 1);
  if (lastCode >= 0xac00 && lastCode <= 0xd7a3 && (lastCode - 0xac00) % 28 === 8) {
   issues.push({
    category: 'translationese',
    label: '의무·당부 직역(need to/make sure)',
    match: m[0],
    line: lineNumberAt(input, m.index),
    suggestion: '영어 need to 직역투입니다. "~해야 합니다" 또는 "~이 필요합니다"로 줄여 보세요.'
   });
  }
 }

 // 2. Pattern rules
 for (const rule of RULES) {
  for (const m of input.matchAll(rule.regex)) {
   issues.push({
    category: rule.category,
    label: rule.label,
    match: m[0],
    line: lineNumberAt(input, m.index),
    suggestion: rule.suggestion
   });
  }
 }

 // 3. Register consistency & long sentence checks
 const registerCounts = { 합쇼체: 0, 해요체: 0, 한다체: 0, 개조식: 0 };
 for (const s of sentences) {
  const reg = classifyRegister(s);
  if (reg in registerCounts) registerCounts[reg]++;
  const eojeolCount = s.split(/\s+/).filter(Boolean).length;
  const cleanLen = s.replace(/https?:\/\/\S+/g, '').length;
  if (cleanLen >= 110 || eojeolCount >= 22) {
   issues.push({
    category: 'long-sentence',
    label: '만연체(긴 문장)',
    match: s.length > 48 ? s.slice(0, 48) + '…' : s,
    line: lineNumberAt(input, Math.max(0, input.indexOf(s))),
    suggestion: `한 문장이 깁니다(${cleanLen}자, ${eojeolCount}어절). 두 문장으로 나누거나 군더더기를 덜어 보세요.`
   });
  }
  const withoutNumCommas = s.replace(/\d,\d/g, '00');
  const commaCount = (withoutNumCommas.match(/[,，]/g) || []).length;
  if (commaCount >= 3) {
   const segs = withoutNumCommas.split(/[,，]/).map(p => p.trim()).filter(Boolean);
   const nonFinal = segs.slice(0, -1);
   const clauseLike = nonFinal.filter(seg =>
    /(?:고|며|지만|는데|면서|므로|어서|아서|해서|니까|라면|으면|다면|위해|통해|따라|뒤|후|결과|경우)$/.test(seg) ||
    seg.replace(/\s+/g, '').length >= 14
   );
   if (clauseLike.length >= 2) {
    issues.push({
     category: 'comma-overload',
     label: '한 문장 쉼표 과다(3개 이상)',
     match: s.length > 48 ? s.slice(0, 48) + '…' : s,
     line: lineNumberAt(input, Math.max(0, input.indexOf(s))),
     suggestion: `한 문장에 쉼표가 ${commaCount}개 들어 있습니다. 절이 길어졌으니 두 문장 이상으로 짧게 끊어 보세요.`
    });
   }
  }
 }

 const ranked = Object.entries(registerCounts).filter(([, c]) => c > 0).sort((a, b) => b[1] - a[1]);
 const dominantRegister = ranked.length ? ranked[0][0] : 'unknown';

 const politeMix = registerCounts['해요체'] > 0 && registerCounts['합쇼체'] > 0;
 const formalPlainMix = registerCounts['한다체'] > 0 && (registerCounts['해요체'] > 0 || registerCounts['합쇼체'] > 0);
 // Detect bullet list mixing 개조식 and full-sentence endings (합쇼체/해요체/한다체)
 const bulletLines = input.split(/\r?\n/).map(l => l.trim()).filter(l => /^(?:[-*•]|\d+[.)])\s+/.test(l));
 const bulletRegs = { 개조식: 0, 문장형: 0 };
 for (const bl of bulletLines) {
  const cleanLine = bl.replace(/^(?:[-*•]|\d+[.)])\s+/, '');
  const r = classifyRegister(cleanLine);
  if (r === '개조식') bulletRegs['개조식']++;
  else if (r === '합쇼체' || r === '해요체' || r === '한다체') bulletRegs['문장형']++;
 }
 const bulletMix = bulletRegs['개조식'] > 0 && bulletRegs['문장형'] > 0;
 if (politeMix || formalPlainMix) {
  const used = ranked.map(([k, v]) => `${k}(${v})`).join(', ');
  issues.push({
   category: 'register-mix',
   label: '종결어미/높임체 혼용',
   match: used,
   line: 1,
   suggestion: `한 글 안에서 종결체가 섞여 있습니다(${used}). 의도된 구분이 아니면 주 종결체(${dominantRegister})로 통일하세요.`
  });
 } else if (bulletMix) {
  issues.push({
   category: 'register-mix',
   label: '보고서 목록 종결 꼴 혼용(개조식/문장형)',
   match: `개조식(${bulletRegs['개조식']}), 문장형(${bulletRegs['문장형']})`,
   line: 1,
   suggestion: '같은 목록 안에서 개조식(~완료/~함)과 문장형(~했습니다)이 섞여 있습니다. 한 가지 끝맺음으로 통일하세요.'
  });
 }

 const penalties = {
  'verb-noun-modifier': 6,
  'translationese': 7,
  'plural-overuse': 5,
  'oxford-comma': 5,
  'double-passive': 9,
  'nominalization': 5,
  'ai-cliche': 8,
  'ui-blame': 7,
  'vague-claim': 6,
  'particle-spacing': 5,
  'redundancy': 5,
  'dev-jargon-ui': 6,
  'bureaucratic': 6,
  'long-sentence': 6,
  'comma-overload': 6,
  'register-mix': 14
 };
 const totalPenalty = issues.reduce((acc, it) => acc + (penalties[it.category] || 5), 0);
 const score = Math.max(0, 100 - totalPenalty);

 return {
  charCount: input.length,
  sentenceCount: sentences.length,
  dominantRegister,
  registerCounts,
  score,
  issueCount: issues.length,
  issues
 };
}

const KO_MULT = { 천: 1e3, 만: 1e4, 억: 1e8, 조: 1e12 };

function extractNumbers(text) {
 const out = new Set();
 const re = /\d[\d,]*(?:\.\d+)?/g;
 for (const m of text.matchAll(re)) {
  const raw = m[0].replace(/,/g, '');
  const next = text[m.index + m[0].length];
  if (next && KO_MULT[next]) {
   const v = Number(raw) * KO_MULT[next];
   if (Number.isFinite(v)) {
    out.add(String(v));
    continue;
   }
  }
  out.add(String(Number(raw)));
 }
 return out;
}

function extractQuotes(text, minLen = 5) {
 const quotes = [];
 for (const [open, close] of [['「', '」'], ['『', '』'], ['“', '”']]) {
  const re = new RegExp(`${open}([^${close}]+)${close}`, 'g');
  for (const m of text.matchAll(re)) quotes.push(m[1].trim());
 }
 const parts = text.split('"');
 if (parts.length % 2 === 1) {
  for (let i = 1; i < parts.length; i += 2) quotes.push(parts[i].trim());
 }
 return quotes.filter(q => q.length >= minLen);
}

function lcsLength(a, b) {
 if (!a.length || !b.length) return 0;
 // Guard against huge quadratic DP by comparing whitespace-trimmed word tokens when very long.
 const seqA = a.length * b.length > 400000 ? a.split(/\s+/) : [...a];
 const seqB = a.length * b.length > 400000 ? b.split(/\s+/) : [...b];
 const n = seqA.length, m = seqB.length;
 let prev = new Uint32Array(m + 1);
 let curr = new Uint32Array(m + 1);
 for (let i = 1; i <= n; i++) {
  const ai = seqA[i - 1];
  for (let j = 1; j <= m; j++) {
   curr[j] = ai === seqB[j - 1] ? prev[j - 1] + 1 : (prev[j] >= curr[j - 1] ? prev[j] : curr[j - 1]);
  }
  [prev, curr] = [curr, prev];
  curr.fill(0);
 }
 return { lcs: prev[m], maxLen: Math.max(n, m) };
}

export function compareKoreanEdit(original, edited, { allowRegisterShift = false } = {}) {
 const orig = String(original || '').trim();
 const edit = String(edited || '').trim();
 if (!orig) throw Error('원문(original)이 비어 있습니다.');
 if (!edit) throw Error('수정본(edited)이 비어 있습니다.');

 const origNorm = orig.replace(/\s+/g, ' ');
 const editNorm = edit.replace(/\s+/g, ' ');
 const { lcs, maxLen } = lcsLength(origNorm, editNorm);
 const changeRate = maxLen ? Number((1 - lcs / maxLen).toFixed(3)) : 0;
 const lengthDeltaRatio = origNorm.length ? Number(((editNorm.length - origNorm.length) / origNorm.length).toFixed(3)) : 0;

 const beforeCheck = checkKoreanText(orig);
 const afterCheck = checkKoreanText(edit);
 const issues = [];

 // 1. Numeric fidelity
 const origNums = extractNumbers(orig);
 const editNums = extractNumbers(edit);
 const missingNums = [...origNums].filter(n => !editNums.has(n));
 const addedNums = [...editNums].filter(n => !origNums.has(n));
 if (missingNums.length) {
  issues.push({ code: 'number-missing', severity: 'abort', message: `원문에 있던 숫자가 누락됨: ${missingNums.join(', ')}` });
 }
 if (addedNums.length) {
  issues.push({ code: 'number-added', severity: 'abort', message: `원문에 없던 숫자가 추가됨: ${addedNums.join(', ')}` });
 }

 // 2. Quote fidelity
 const origQuotes = extractQuotes(orig);
 for (const q of origQuotes) {
  if (!edit.includes(q)) {
   issues.push({ code: 'quote-modified', severity: 'abort', message: `인용문이 변경되거나 누락됨: "${q}"` });
  }
 }

 // 3. Register lock (resolving an original register-mix into one of its present registers is valid)
 const coreRegs = new Set(['합쇼체', '해요체', '한다체']);
 const origHadMix = beforeCheck.issues.some(i => i.category === 'register-mix');
 const afterHasMix = afterCheck.issues.some(i => i.category === 'register-mix');
 const resolvedMixCleanly = origHadMix && !afterHasMix && (beforeCheck.registerCounts[afterCheck.dominantRegister] || 0) > 0;
 if (!allowRegisterShift && !resolvedMixCleanly && coreRegs.has(beforeCheck.dominantRegister) && coreRegs.has(afterCheck.dominantRegister) && beforeCheck.dominantRegister !== afterCheck.dominantRegister) {
  issues.push({
   code: 'register-flipped',
   severity: 'abort',
   message: `요청 없이 기본 종결체가 바뀜: ${beforeCheck.dominantRegister} → ${afterCheck.dominantRegister}`
  });
 }

 // 4. Over-editing & bloat checks (short 1-line UI copy and multi-defect fixes get proportional allowance)
 const resolvedCount = Math.max(0, beforeCheck.issueCount - afterCheck.issueCount);
 const fixBonus = afterCheck.issueCount === 0 && resolvedCount >= 2 ? Math.min(0.2, resolvedCount * 0.06) : 0;
 const warnLimit = (origNorm.length < 40 ? 0.45 : 0.35) + fixBonus;
 const abortLimit = (origNorm.length < 40 ? 0.65 : 0.55) + fixBonus;
 if (changeRate > abortLimit) {
  issues.push({ code: 'over-edited', severity: 'abort', message: `변경률이 과도함(${Math.round(changeRate * 100)}%). 최소 편집 범위를 넘어 재작성되었습니다.` });
 } else if (changeRate > warnLimit) {
  issues.push({ code: 'high-change-rate', severity: 'warn', message: `변경률이 높음(${Math.round(changeRate * 100)}%). 꼭 필요한 수정인지 확인하세요.` });
 }
 if (origNorm.length >= 40 && lengthDeltaRatio > 0.25) {
  issues.push({ code: 'length-bloat', severity: 'warn', message: `수정본 분량이 원문보다 ${Math.round(lengthDeltaRatio * 100)}% 늘었습니다. 불필요한 덧붙임이 없는지 확인하세요.` });
 }

 const verdict = issues.some(i => i.severity === 'abort')
  ? 'abort'
  : issues.some(i => i.severity === 'warn')
   ? 'warn'
   : 'ok';

 return {
  verdict,
  changeRate,
  lengthDeltaRatio,
  originalRegister: beforeCheck.dominantRegister,
  editedRegister: afterCheck.dominantRegister,
  issues,
  qualityDelta: {
   beforeScore: beforeCheck.score,
   afterScore: afterCheck.score,
   beforeIssues: beforeCheck.issueCount,
   afterIssues: afterCheck.issueCount,
   resolvedCount: beforeCheck.issueCount - afterCheck.issueCount
  }
 };
}
