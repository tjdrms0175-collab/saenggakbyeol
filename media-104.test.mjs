import test from 'node:test';
import assert from 'node:assert/strict';
import {parsePhotoReading, PHOTO_READ_PROMPT} from './photo-reader.mjs';
import {readFileSync} from 'node:fs';
test('visual context survives confirmed photo review',()=>{
 const r=parsePhotoReading(JSON.stringify({has_question:true,question:'다음 삼각형의 넓이를 구하세요.',full_text:'다음 삼각형의 넓이를 구하세요.',visual_context:'직각삼각형 ABC, AB=4cm, BC=6cm, B에 직각 표시.'}));
 assert.match(r.problem,/직각삼각형 ABC/); assert.match(r.problem,/BC=6cm/); assert.equal(r.needsReview,true);
});
test('table values preserved without solution',()=>{
 const r=parsePhotoReading(JSON.stringify({has_question:true,question:'표를 보고 질문에 답하세요.',visual_context:'열: 과일, 개수. 행: 사과 12, 포도 8.'}));
 assert.match(r.problem,/사과 12, 포도 8/); assert.match(PHOTO_READ_PROMPT,/계산, 정답 및 풀이를 절대 기록하지 마세요/);
});
test('direct camera, separate gallery and opt-in speech control',()=>{
 const app=readFileSync(new URL('./app.js',import.meta.url),'utf8');
 assert.match(app,/SpeechSynthesisUtterance\(message\)/); assert.match(app,/takePhotoBtn'\)\.addEventListener\('click', openPreferredCamera\)/); assert.match(app,/choosePhotoBtn'\)\.addEventListener\('click', \(\) => openDevicePhotoPicker\(false\)\)/); assert.match(app,/getUserMedia\(\{video:\{facingMode:\{ideal:'environment'\}/); assert.match(app,/openPhotoCrop\(\{source:canvas/); assert.match(app,/attachPhotoDataUrl\(dataUrl,session.origin\)/);
});
