// Only bounded, declarative source observations; never execute model-generated HTML.
const int=(v,min,max)=>Number.isInteger(v)&&v>=min&&v<=max;
const label=v=>typeof v==='string'&&v.trim().length>0&&v.length<=32&&!/[\r\n<>]/.test(v);
const colors=['none','green','pink','yellow','blue','purple'];
export function validateVisual(v){
 if(!v||typeof v!=='object'||Array.isArray(v))return null;
 if(v.type==='table'){
  const rows=v.rows;
  if(!Array.isArray(rows)||!int(rows.length,1,8)||!Array.isArray(rows[0])||!int(rows[0].length,1,8)||!rows.every(r=>Array.isArray(r)&&r.length===rows[0].length&&r.every(label)))return null;
  const cells=v.colors??rows.map(r=>r.map(()=> 'none'));
  if(!Array.isArray(cells)||cells.length!==rows.length||!cells.every((r,i)=>Array.isArray(r)&&r.length===rows[i].length&&r.every(c=>colors.includes(c))))return null;
  return {type:'table',rows:rows.map(r=>r.map(x=>x.trim())),colors:cells};
 }
 if(v.type==='fraction'&&int(v.parts,2,24)&&int(v.shaded,0,v.parts)&&['bar','circle'].includes(v.shape))return {type:'fraction',parts:v.parts,shaded:v.shaded,shape:v.shape};
 if(v.type==='clock'&&int(v.hour,1,12)&&int(v.minute,0,59))return {type:'clock',hour:v.hour,minute:v.minute};
 if(v.type==='number_line'&&Array.isArray(v.labels)&&int(v.labels.length,2,12)&&v.labels.every(label)&&Array.isArray(v.marked)&&v.marked.every(i=>int(i,0,v.labels.length-1)))return {type:'number_line',labels:v.labels,marked:[...new Set(v.marked)]};
 return null;
}
// Conservative fallback for older photo transcription responses with explicit rows.
export function tableFromText(text){
 if(typeof text!=='string')return null;
 const lines=text.split('\n'), rows=[], cs=[];
 for(const line of lines){
  const m=line.match(/^\s*(\d+)\s*행\s*[:：]\s*(.+)$/); if(!m)continue;
  if(Number(m[1])!==rows.length+1){if(rows.length)break;return null;}
  const items=m[2].split(/[,，]/).map(x=>x.trim());
  const r=[],c=[];
  for(const x of items){const a=x.match(/^([\d.,]+|[㉠-㉻①-⑳□?])\s*(?:\((연두색|녹색|초록색|분홍색|노란색|파란색|보라색)\))?$/);if(!a)return null;r.push(a[1]);c.push(({연두색:'green',녹색:'green',초록색:'green',분홍색:'pink',노란색:'yellow',파란색:'blue',보라색:'purple'})[a[2]]||'none');}
  rows.push(r);cs.push(c);
 }
 return rows.length>=2?validateVisual({type:'table',rows,colors:cs}):null;
}
export function focusCells(v,hint){
 if(v?.type!=='table'||typeof hint!=='string')return [];
 const nums=new Set(hint.match(/\d+(?:\.\d+)?/g)||[]), out=[];
 v.rows.forEach((r,i)=>r.forEach((x,j)=>{if(/^\d+(?:\.\d+)?$/.test(x)&&nums.has(x))out.push([i,j]);}));return out;
}
const el=(doc,tag,cls,text)=>{const n=doc.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;};
const svgEl=(doc,tag,attrs)=>{const n=doc.createElementNS('http://www.w3.org/2000/svg',tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,String(v));return n;};
export function renderVisual(doc,raw,hint='',preview=false){
 const v=validateVisual(raw);if(!v)return null;
 const box=el(doc,'div','visual-hint');box.append(el(doc,'div','visual-title',preview?'사진에서 다시 그린 그림 · 원본과 비교해 주세요':'💡 시각 힌트 · 문제 그림'));
 if(v.type==='table'){
  const wrap=el(doc,'div','visual-table-wrap'),table=el(doc,'table','visual-table'),body=el(doc,'tbody');table.setAttribute('aria-label','문제에서 확인한 표');
  const focus=new Set(focusCells(v,hint).map(x=>x.join(',')));
  v.rows.forEach((r,i)=>{const tr=el(doc,'tr');r.forEach((x,j)=>{const td=el(doc,'td','visual-cell visual-'+v.colors[i][j]+(focus.has(`${i},${j}`)?' visual-focus':''),x);if(focus.has(`${i},${j}`))td.setAttribute('aria-label',x+' (힌트에서 언급)');tr.append(td);});body.append(tr);});table.append(body);wrap.append(table);box.append(wrap);
 }else{
  const svg=svgEl(doc,'svg',{viewBox:v.type==='clock'?'0 0 240 240':'0 0 320 150',role:'img','aria-label':v.type==='clock'?'사진의 시계 바늘 위치':v.type==='fraction'?'사진의 분할 그림':'사진의 수직선'});const add=(t,a)=>{const n=svgEl(doc,t,a);svg.append(n);return n;};
  if(v.type==='fraction'){
   if(v.shape==='bar'){const w=288/v.parts;for(let i=0;i<v.parts;i++)add('rect',{x:16+i*w,y:45,width:w,height:55,fill:i<v.shaded?'#a99ae9':'#fff',stroke:'#7764bd'});}
   else{for(let i=0;i<v.parts;i++){const a=-Math.PI/2+2*Math.PI*i/v.parts,b=a+2*Math.PI/v.parts;add('path',{d:`M160 75 L${160+61*Math.cos(a)} ${75+61*Math.sin(a)} A61 61 0 ${b-a>Math.PI?1:0} 1 ${160+61*Math.cos(b)} ${75+61*Math.sin(b)} Z`,fill:i<v.shaded?'#a99ae9':'#fff',stroke:'#7764bd'});}}
  }else if(v.type==='clock'){
   add('circle',{cx:120,cy:120,r:105,fill:'#fff',stroke:'#7764bd','stroke-width':3});for(let i=1;i<=12;i++){const a=i*Math.PI/6;const t=add('text',{x:120+83*Math.sin(a),y:126-83*Math.cos(a),'text-anchor':'middle','font-size':17,fill:'#403d58'});t.textContent=String(i);}
   for(const [a,len,width,color] of [[(v.hour%12+v.minute/60)*Math.PI/6,52,6,'#7764bd'],[v.minute*Math.PI/30,76,4,'#399b83']])add('line',{x1:120,y1:120,x2:120+len*Math.sin(a),y2:120-len*Math.cos(a),stroke:color,'stroke-width':width,'stroke-linecap':'round'});add('circle',{cx:120,cy:120,r:4,fill:'#403d58'});
  }else{add('line',{x1:15,y1:62,x2:305,y2:62,stroke:'#7764bd','stroke-width':2});v.labels.forEach((x,i)=>{const px=22+i*276/(v.labels.length-1);add('line',{x1:px,y1:55,x2:px,y2:70,stroke:'#7764bd'});if(v.marked.includes(i))add('circle',{cx:px,cy:62,r:5,fill:'#399b83'});const t=add('text',{x:px,y:91,'text-anchor':'middle','font-size':v.labels.length>8?9:12,fill:'#403d58'});t.textContent=x;});}
  box.append(svg);
 }
 return box;
}
