import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const app=readFileSync(new URL('./app.js',import.meta.url),'utf8');
const code=app.slice(app.indexOf('  let cropSession ='),app.indexOf('  function snapInAppCamera()'));
function fixture(w=4000,h=2000){
 let draw=[],attached=[],released=0;
 const elements=new Map();const make=()=>({style:{setProperty(k,v){this[k]=v;}},hidden:true,disabled:true,getContext:()=>({drawImage:(...args)=>draw.push(args),fillRect(){}}),getBoundingClientRect:()=>({left:0,top:0,width:200,height:100}),setPointerCapture(){}});
 const $=id=>{if(!elements.has(id))elements.set(id,make());return elements.get(id);};
 const ctx={$,state:{busy:false},document:{body:{style:{}},createElement:make},dismissComposerKeyboard(){},closePhotoMenu(){},makePhotoDataUrl:c=>`${c.width}x${c.height}`,attachPhotoDataUrl:(...args)=>attached.push(args),showToast(){}};
 runInNewContext(code,ctx);const source={};ctx.openPhotoCrop({source,width:w,height:h,release:()=>released++},'gallery');
 const ev=(x,y,corner)=>({button:0,pointerId:1,clientX:x,clientY:y,target:{dataset:{cropCorner:corner}},currentTarget:$('#cropStage'),preventDefault(){}});
 return {ctx,draw,attached,source,ev,$,released:()=>released};
}
test('crop from original pixels then cap output resolution, attach only on confirmation',()=>{const f=fixture();assert.equal(f.attached.length,0);f.ctx.startCropDrag(f.ev(50,25));f.ctx.moveCropDrag(f.ev(150,75));f.ctx.finishCropDrag(f.ev(150,75));f.ctx.usePhotoCrop();assert.deepEqual(f.draw.at(-1),[f.source,1000,500,2000,1000,0,0,1500,750]);assert.deepEqual(f.attached,[['1500x750','gallery']]);assert.equal(f.released(),1);assert.equal(f.$('#photoCropModal').hidden,true);});
test('full selection and cancellation release source without changing previous attachment',()=>{const f=fixture(1000,2000);f.ctx.closePhotoCrop();assert.equal(f.attached.length,0);assert.equal(f.released(),1);const g=fixture(1000,2000);g.ctx.usePhotoCrop();assert.deepEqual(g.draw.at(-1),[g.source,0,0,1000,2000,0,0,750,1500]);});
test('corner resize and move remain within original dimensions',()=>{const f=fixture(2000,1000);f.ctx.startCropDrag(f.ev(0,0,'nw'));f.ctx.moveCropDrag(f.ev(40,20,'nw'));f.ctx.finishCropDrag(f.ev(40,20));f.ctx.startCropDrag(f.ev(100,50));f.ctx.moveCropDrag(f.ev(-100,-100));f.ctx.finishCropDrag(f.ev(-100,-100));f.ctx.usePhotoCrop();assert.deepEqual(f.draw.at(-1),[f.source,0,0,1600,800,0,0,1500,750]);});
