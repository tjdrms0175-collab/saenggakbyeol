import test from 'node:test';
import assert from 'node:assert/strict';
import {validateVisual,tableFromText,focusCells,renderVisual} from './visual-hints.mjs';
import {parsePhotoReading} from './photo-reader.mjs';
import {readFileSync} from 'node:fs';
const problem='수 배열표를 보고 규칙을 찾아보시오.\n1행: 1010, ㉠, 1210, 1310(연두색)\n2행: 2010, 2110, 2210(연두색), 2310\n3행: 3010, 3110(연두색), 3210, ㉡\n4행: 4010(연두색), 4110, 4210, 4310';
const v=tableFromText(problem);
test('actual sample preserves missing cells and colors, never fills answers',()=>{
 assert.equal(v.rows[0][1],'㉠');assert.equal(v.rows[2][3],'㉡');assert.equal(v.colors[0][3],'green');assert.equal(v.colors[3][0],'green');assert.deepEqual(focusCells(v,'1310에서 2210으로 얼마나 커졌나요?'),[[0,3],[1,2]]);assert.deepEqual(focusCells(v,'900'),[]);
});
test('invalid or unsupported visuals are discarded',()=>{
 assert.equal(validateVisual({type:'table',rows:[['1'],['2','3']]}),null);assert.equal(validateVisual({type:'table',rows:[['<script>']]}),null);assert.equal(validateVisual({type:'table',rows:[['1']],colors:[['url(x)']]}),null);assert.equal(validateVisual({type:'clock',hour:13,minute:0}),null);assert.equal(validateVisual({type:'number_line',labels:['0','1'],marked:[2]}),null);assert.equal(validateVisual({type:'geometry'}),null);
});
test('photo pipeline supports structured data and old row transcription, excludes low confidence',()=>{
 const input={question:'수 배열표를 보고 규칙을 찾아보시오.',full_text:problem,confidence:'high'};
 assert.deepEqual(parsePhotoReading(JSON.stringify(input)).visualData,v);assert.equal(parsePhotoReading(JSON.stringify({...input,confidence:'low'})).visualData,null);
 const f={type:'fraction',parts:4,shaded:1,shape:'bar'};assert.deepEqual(parsePhotoReading(JSON.stringify({...input,visual_data:f})).visualData,f);
});
class N{constructor(tag){this.tag=tag;this.children=[];this.attrs={};}append(...nodes){this.children.push(...nodes);}setAttribute(k,v){this.attrs[k]=v;}}
const doc={createElement:t=>new N(t),createElementNS:(_,t)=>new N(t)};
const flatten=n=>[n,...n.children.flatMap(flatten)];
test('rendering draws source table and highlights only matching source cells',()=>{
 const nodes=flatten(renderVisual(doc,v,'1310에서 2210으로'));assert.equal(nodes.filter(n=>n.tag==='td').length,16);assert.deepEqual(nodes.filter(n=>n.className?.includes('visual-focus')).map(n=>n.textContent),['1310','2210']);assert.equal(nodes.some(n=>n.textContent==='900'),false);
});
test('fraction, clock and number line render without adding a numeric solution label',()=>{
 for(const visual of [{type:'fraction',shape:'circle',parts:4,shaded:1},{type:'clock',hour:3,minute:15},{type:'number_line',labels:['0','□','2'],marked:[1]}])assert.ok(flatten(renderVisual(doc,visual)).some(n=>n.tag==='svg'));
 assert.equal(renderVisual(doc,{type:'unknown'}),null);
});
test('client requires explicit visual confirmation and discards edited transcription',()=>{
 const app=readFileSync(new URL('./app.js',import.meta.url),'utf8');assert.match(app,/accepted===photoReviewReady\.recognizedText && \$\('#visualReviewConfirmed'\)\.checked/);assert.match(app,/state\.active\.visual=validateVisual\(visual\)/);assert.match(app,/visual: state\.active\?\.visual/);
});
