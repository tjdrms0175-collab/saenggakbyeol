// Narrow local filters: only unambiguous advanced tasks or unrelated requests.
// All ambiguous questions go to the existing AI draft, not a separate classifier.
export const SCOPE_NOTICE='생각별 선생님은 초등학교부터 중학교 3학년까지의 학습을 도와줘요. 범위에 맞는 문제를 보내 주세요! ⭐';
const unrelated='공부와 관련된 문제나 질문을 보내 주세요. 생각별 선생님이 힌트로 도와줄게요! ⭐';
export function scopeDenial(scope){
 if(scope==='advanced'||scope==='unrelated')return {code:'OUT_OF_SCOPE',error:scope==='advanced'?SCOPE_NOTICE:unrelated,retryable:false};
 return null;
}
export function localScope(value){
 const t=String(value||'').slice(0,1600).normalize('NFKC').trim();
 if(!t)return null;
 // Do not reject a vocabulary/meaning question or a negated advanced method.
 const definitionOnly=/(?:단어|용어|표현|말)의?\s*(?:뜻|의미)|(?:무슨|어떤)\s*뜻|(?:뜻|의미)를?\s*(?:알려|설명)/.test(t) && !/(?:값을?\s*구하|계산하|증명하|미분하|적분하)/.test(t);
 const explicitlyExcluded=/(?:미분|적분|복소수|로그함수|삼각함수)(?:을|를)?\s*(?:쓰지|사용하지|이용하지)\s*않/.test(t);
 // Require actual task context; titles and isolated vocabulary are not enough.
 if(!definitionOnly&&!explicitlyExcluded&&/(?:미분계수|도함수|부정적분|정적분|편미분|테일러\s*급수|푸리에\s*변환|복소수|허수|로피탈|행렬식|이항정리|수열의\s*극한|삼각함수의\s*그래프|로그함수|지수함수|라플라스\s*변환|수학적\s*귀납법|등비수열의\s*합|로그의\s*성질|벡터의\s*내적|조건부\s*확률|정규분포|미분방정식|헤스의\s*법칙|산화수|몰농도|양자역학|전자배치의\s*오비탈|슈뢰딩거\s*방정식).{0,100}(?:구하|계산하|증명하|풀어|미분하|적분하|나타내|분석하|판정하|求)|(?:구하|계산하|증명하|풀어|미분하|적분하).{0,100}(?:도함수|정적분|복소수|편미분|행렬식)|(?:∫|\\(?:int|partial)\b).{1,100}(?:dx|dy|구하|계산)|\b(?:differentiate|integrate)\s+(?:f\(x\)|[0-9]*x\^)/is.test(t))return scopeDenial('advanced');
 if(!definitionOnly && /(?:^|\n)\s*(?:고등학교\s*[123]학년|고[123]\s*(?:수학|물리|화학)|대학(?:교)?\s*(?:미적분|선형대수|유기화학))\s*[:：]\s*(?:.*(?:미분|적분|복소수|로그|벡터|오비탈|행렬))/i.test(t))return scopeDenial('advanced');
 if(/^(?:안녕(?:하세요|해)?[!. ]*|ㅎ{2,}|ㅋㅋ+|오늘\s*날씨\s*(?:알려\s*줘|어때)[?.! ]*|(?:게임|영화|드라마|맛집|주식|코인|로또)\s*(?:을|를)?\s*(?:추천\s*해\s*줘|추천\s*해\s*주세요|추천)[?.! ]*)$/i.test(t))return scopeDenial('unrelated');
 return null;
}
