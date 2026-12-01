import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const app=readFileSync(new URL('./app.js',import.meta.url),'utf8');
const html=readFileSync(new URL('./index.html',import.meta.url),'utf8');
const take=(a,b)=>app.slice(app.indexOf(a),app.indexOf(b,app.indexOf(a)));
test('all crop and camera event targets exist exactly once and ads remain independent',()=>{
 for(const [,id] of app.matchAll(/\$\('#((?:crop|camera|photoCrop)[\w]+)'\)/g))assert.equal((html.match(new RegExp('id="'+id+'"','g'))||[]).length,1,id);
 assert.match(html,/id="webAdBanner"/);assert.match(html,/web-ads\.js\?v=113/);assert.match(html,/app\.js\?v=114/);
});
test('camera waits for actual frame and ignores closed session',async()=>{
 const ctx={cameraOpenRequest:1,Date,setTimeout:(fn)=>{video.readyState=2;fn();}},video={readyState:1,videoWidth:1280,videoHeight:960};
 runInNewContext(take('  function hasCameraFrame','  async function startCameraCapture'),ctx);
 assert.equal(ctx.hasCameraFrame(video),false);assert.equal(await ctx.waitForCameraFrame(video,1),true);assert.equal(await ctx.waitForCameraFrame(video,0),false);assert.equal(ctx.hasCameraFrame({...video,videoWidth:0}),false);
});
test('live snap captures pixels before stopping stream and opens crop',()=>{
 const log=[],video={readyState:2,videoWidth:1280,videoHeight:960},canvas={getContext:()=>({drawImage:()=>log.push('draw')})};
 const elements={'#cameraLiveVideo':video,'#cameraSnapBtn':{},'#cameraStatus':{},'#cameraCaptureModal':{hidden:false}};
 const ctx={cameraStream:{},hasCameraFrame:v=>v.readyState>=2,$:id=>elements[id],document:{createElement:()=>canvas},closeCameraCapture:()=>log.push('stop'),openPhotoCrop:({source,width,height},origin)=>{assert.equal(source,canvas);assert.equal(width,1280);assert.equal(height,960);assert.equal(origin,'camera');log.push('crop');},showToast(){}};
 runInNewContext(take('  function snapInAppCamera','  async function decodePhoto'),ctx);ctx.snapInAppCamera();assert.deepEqual(log,['draw','stop','crop']);
 video.readyState=1;ctx.snapInAppCamera();assert.deepEqual(log,['draw','stop','crop']);
});
test('native capture and browser file capture select appropriate path',()=>{
 const calls=[],ctx={state:{busy:false},cropSession:null,window:{AndroidVoice:{capturePhoto:()=>calls.push('native')}},closePhotoMenu(){},dismissComposerKeyboard(){},openDevicePhotoPicker:camera=>calls.push(camera)};
 runInNewContext(take('  function openPreferredCamera','  const lensRank'),ctx);ctx.openPreferredCamera();ctx.window.AndroidVoice=null;ctx.openPreferredCamera();assert.deepEqual(calls,['native',true]);
});
