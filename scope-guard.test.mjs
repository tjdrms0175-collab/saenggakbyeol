import test from 'node:test';
import assert from 'node:assert/strict';
import {localScope,scopeDenial} from './scope-guard.mjs';
import {cleanTutorInput,gradeTeachingGuidance,runTutorFlow} from './tutor-engine.mjs';
const input=(problem,grade='중3')=>({problem,grade,messages:[{role:'user',content:problem}]});
test('explicit advanced tasks and unrelated requests are blocked',()=>{for(const p of ['함수의 도함수를 구하시오','정적분을 계산하시오','복소수의 값을 구하세요','게임 추천해줘','오늘 날씨 알려줘'])assert.equal(localScope(p)?.code,'OUT_OF_SCOPE',p);});
test('elementary and middle tasks and ambiguous vocabulary pass local rules',()=>{for(const p of ['분수의 합을 구하시오','연립방정식을 풀어라','이차방정식을 풀어라','삼각비를 구하시오','피타고라스 정리','소인수분해','미분이라는 단어가 무슨 뜻인가요?','게임 속 확률을 계산하세요'])assert.equal(localScope(p),null,p);});
test('middle grade normalization and rubric',()=>{for(const g of ['중1','중2','중3']){assert.equal(cleanTutorInput(input('일차방정식',g)).grade,g);assert.ok(gradeTeachingGuidance(g).includes(g));}});
test('zero model calls for locally blocked request',async()=>{let n=0;await assert.rejects(runTutorFlow(input('정적분을 계산하시오'),async()=>{n++;}),{code:'OUT_OF_SCOPE'});assert.equal(n,0);});
test('draft scope classification blocks before review',async()=>{let n=0;await assert.rejects(runTutorFlow(input('특수한 함수 문제'),async()=>{n++;return JSON.stringify({scope:'advanced'});}),{code:'OUT_OF_SCOPE'});assert.equal(n,1);});
test('uncertain is not automatically blocked',()=>assert.equal(scopeDenial('uncertain'),null));

import {parsePhotoReading} from './photo-reader.mjs';
import {runAnswerRevealFlow} from './tutor-engine.mjs';
test('photo classification rejects even a non-question image',()=>assert.throws(()=>parsePhotoReading(JSON.stringify({scope:'unrelated',has_question:false})),{code:'OUT_OF_SCOPE'}));
test('answer reveal independently blocks advanced question',async()=>{let n=0;await assert.rejects(runAnswerRevealFlow({problem:'도함수를 구하시오'},async()=>{n++;}),{code:'OUT_OF_SCOPE'});assert.equal(n,0);});
