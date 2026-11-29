import test from 'node:test';
import assert from 'node:assert/strict';
import {cases} from './middle-112-fixtures.mjs';
import {localScope} from './scope-guard.mjs';
import {runTutorFlow,cleanTutorInput,gradeTeachingGuidance} from './tutor-engine.mjs';
import {parsePhotoReading} from './photo-reader.mjs';
const raw=c=>({problem:c.problem,grade:c.grade,messages:[{role:'user',content:c.problem}],hintLevel:1});
assert.equal(cases.length,600);assert.equal(new Set(cases.map(c=>c.problem)).size,600);
for(const c of cases)test(`${c.id} ${c.grade} ${c.subject} ${c.topic}`,async()=>{
 assert.equal(localScope(c.problem),null,c.problem);
 assert.equal(cleanTutorInput(raw(c)).grade,c.grade);
 let calls=0;
 const result=await runTutorFlow(raw(c),async ({stage,instructions,payload})=>{
  calls++;assert.match(instructions,new RegExp(c.grade));assert.equal(payload.original_problem_verbatim,c.problem);
  const common={scope:'allowed',identified_subject:c.subject,focus:'문제의 조건과 개념을 연결해 봐요.',private_final_answer:c.answer,answer_aliases:[],verdict:'uncertain',step_verdict:'uncertain'};
  return JSON.stringify(stage==='draft'?{...common,given_facts:[],child_intent:'ask_hint',step_goal:'첫 관계를 확인',hint:c.hint}:{...common,approved:true,safe_hint:c.hint,safe_to_show:true,grade_fit:true,subject_method_fit:true,contains_answer:false,contains_complete_solution:false,progresses_from_prior:true,unsupported_condition:false});
 });
 assert.equal(calls,2);assert.equal(result.hint,c.hint);assert.equal(result.detectedSubject,c.subject);assert.equal(result.verdict,'uncertain');assert.equal(result.reviewed,true);assert.equal('private_final_answer' in result,false);
});
const denied=['도함수를 구하시오','정적분을 계산하시오','복소수의 값을 구하시오','로그함수의 그래프를 나타내시오','수열의 극한을 구하시오','행렬식을 계산하시오','편미분을 계산하시오','테일러 급수를 구하시오','푸리에 변환을 구하시오','라플라스 변환을 구하시오','미분계수를 구하시오','등비수열의 합을 구하시오','조건부 확률을 계산하시오','정규분포에서 확률을 구하시오','벡터의 내적을 구하시오','수학적 귀납법으로 증명하시오','몰농도를 구하시오','헤스의 법칙으로 계산하시오','게임 추천해줘','오늘 날씨 알려줘','주식 추천해 주세요','맛집 추천해줘','로또 추천해줘','영화 추천해줘'];
for(const p of denied)test(`범위 제한 ${p}`,async()=>{let calls=0;assert.equal(localScope(p)?.code,'OUT_OF_SCOPE');await assert.rejects(runTutorFlow({problem:p,grade:'중3',messages:[{role:'user',content:p}]},async()=>{calls++;}),{code:'OUT_OF_SCOPE'});assert.equal(calls,0);});
for(const p of ['삼각비를 구하시오','이차함수의 그래프를 나타내시오','미분이라는 단어의 뜻을 알려줘','적분을 사용하지 않고 넓이를 구하시오','게임에서 주사위가 짝수일 확률을 계산하시오','고등학교 진학을 위해 영어 단어를 공부하고 싶어요','이차방정식을 풀어 주세요','일차함수와 반비례의 관계를 설명해 줘','소수와 합성수를 구별하세요','통계 자료의 평균과 중앙값을 계산하시오'])test(`경계 허용 ${p}`,()=>assert.equal(localScope(p),null));
for(const scope of ['advanced','unrelated'])test(`AI 분류 ${scope} 리뷰 생략`,async()=>{let calls=0;await assert.rejects(runTutorFlow({problem:'이 문장을 자세히 설명해 주세요.',grade:'중2',messages:[{role:'user',content:'이 문장을 자세히 설명해 주세요.'}]},async()=>{calls++;return JSON.stringify({scope});}),{code:'OUT_OF_SCOPE'});assert.equal(calls,1);});
for(const c of cases.filter(c=>c.subject==='수학').slice(0,12))test(`사진 전사 ${c.id}`,()=>{const problem=c.problem+' 풀이의 첫 단서를 찾아보시오.';const r=parsePhotoReading(JSON.stringify({scope:'allowed',has_question:true,question:problem,full_text:problem,confidence:'high',options:[],visual_context:'',visual_data:null}));assert.equal(r.scope,'allowed');assert.match(r.problem,/풀이의 첫 단서/);});
