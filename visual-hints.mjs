// Only bounded, declarative source observations; never execute model-generated HTML.
const int=(v,min,max)=>Number.isInteger(v)&&v>=min&&v<=max;
const label=v=>typeof v==='string'&&v.trim().length>0&&v.length<=32&&!/[\r\n<>]/.test(v);
const colors=['none','green','pink','yellow','blue','purple','red','orange','gray'];
const palette={none:'#ffffff',green:'#a7d594',pink:'#efb9cf',yellow:'#ebc65c',blue:'#84b6e7',purple:'#a99ae9',red:'#e47a76',orange:'#e8a36a',gray:'#b8bdc5'};
const color=c=>colors.includes(c)&&c!=='none';
const numeric=n=>typeof n==='number'&&Number.isFinite(n)&&Math.abs(n)<=1000000;
const coord=n=>Number.isInteger(n)&&n>=0&&n<=100;
const safeLabel=(v)=>label(v)&&!/(?:visual_data|정답:|풀이:)/i.test(v);
const textVal=v=>numeric(v)?String(v):v;
const objectNames=['ball','apple','cookie','star','dot','block','balloon','pencil'];
export function validateVisual(v){
 if(!v||typeof v!=='object'||Array.isArray(v))return null;
 if(v.type==='table'){
  const rows=Array.isArray(v.rows)?v.rows.map(r=>Array.isArray(r)?r.map(textVal):r):null;
  if(!Array.isArray(rows)||!int(rows.length,1,8)||!Array.isArray(rows[0])||!int(rows[0].length,1,8)||!rows.every(r=>Array.isArray(r)&&r.length===rows[0].length&&r.every(label)))return null;
  const cells=v.colors??rows.map(r=>r.map(()=> 'none'));
  if(!Array.isArray(cells)||cells.length!==rows.length||!cells.every((r,i)=>Array.isArray(r)&&r.length===rows[i].length&&r.every(c=>colors.includes(c))))return null;
  return {type:'table',rows:rows.map(r=>r.map(x=>x.trim())),colors:cells};
 }
 if(v.type==='fraction'&&int(v.parts,2,24)&&int(v.shaded,0,v.parts)&&['bar','circle'].includes(v.shape)){
  if(v.color!==undefined&&!color(v.color))return null;
  if(v.indices!==undefined&&(!Array.isArray(v.indices)||v.indices.length!==v.shaded||new Set(v.indices).size!==v.shaded||!v.indices.every(i=>int(i,0,v.parts-1))))return null;
  return {type:'fraction',parts:v.parts,shaded:v.shaded,shape:v.shape,...(v.color?{color:v.color}:{}),...(v.indices?{indices:v.indices}:{}),...(safeLabel(v.label)?{label:v.label}:{})};
 }
 if(v.type==='fraction_compare'&&Array.isArray(v.items)&&int(v.items.length,2,4)){
  const items=v.items.map(x=>validateVisual({...x,type:'fraction'}));return items.every(Boolean)?{type:'fraction_compare',items}:null;
 }
 // Legacy model response seen in device testing. Only accept the two observed groups.
 if(v.type==='image_analysis'&&v.left_basket&&v.right_basket){return validateVisual({type:'objects',groups:[{...v.left_basket,label:'㉠',columns:3},{...v.right_basket,label:'㉡',columns:3}],object:'ball'});}
 if(v.type==='objects'&&objectNames.includes(v.object)&&Array.isArray(v.groups)&&int(v.groups.length,1,12)){
  let total=0;const groups=[];for(const g of v.groups){if(!g||!safeLabel(g.label)||!Array.isArray(g.items??[g])||!int((g.items??[g]).length,1,8))return null;const items=g.items??[g];if(!items.every(x=>x&&color(x.color)&&int(x.count,1,60)&&(x.crossed===undefined||typeof x.crossed==='boolean')))return null;const count=items.reduce((a,x)=>a+x.count,0);total+=count;if(count>60||total>120)return null;const columns=g.columns??Math.min(5,count);if(!int(columns,1,12))return null;groups.push({label:g.label,columns,items:items.map(x=>({color:x.color,count:x.count,...(x.crossed?{crossed:true}:{})}))});}return {type:'objects',object:v.object,groups,...(v.schematic===true?{schematic:true}:{})};
 }
 if(['bar_chart','line_chart'].includes(v.type)&&Array.isArray(v.labels)&&Array.isArray(v.values)&&int(v.labels.length,2,12)&&v.labels.every(safeLabel)&&v.labels.length===v.values.length&&v.values.every(numeric)&&numeric(v.min)&&numeric(v.max)&&numeric(v.step)&&v.step>0&&v.max>v.min&&(v.max-v.min)/v.step<=20&&Math.abs((v.max-v.min)/v.step-Math.round((v.max-v.min)/v.step))<1e-8&&v.values.every(n=>n>=v.min&&n<=v.max)&&(v.type!=='bar_chart'||v.min===0)&& (v.unit===undefined||safeLabel(v.unit))){return {type:v.type,labels:v.labels,values:v.values,min:v.min,max:v.max,step:v.step,unit:v.unit??''};}
 if(v.type==='triangle_height'){
  const dim=x=>safeLabel(x)&&/^\d+(?:\.\d+)?\s*(?:mm|cm|m|㎜|㎝)?$/.test(x)&&parseFloat(x)>0;
  if(!dim(v.base)||!dim(v.height)||!numeric(v.foot)||v.foot<0||v.foot>100||!colors.includes(v.color??'none'))return null;
  return {type:v.type,base:v.base,height:v.height,foot:v.foot,color:v.color??'none',...(v.schematic===true?{schematic:true}:{})};
 }
 if(v.type==='ruler'){
  if(!numeric(v.max)||v.max<=0||v.max>100||!numeric(v.step)||v.step<=0||v.max/v.step>100||Math.abs(v.max/v.step-Math.round(v.max/v.step))>1e-8||!Array.isArray(v.items)||!int(v.items.length,1,4))return null;
  if(!v.items.every(x=>x&&safeLabel(x.label)&&color(x.color)&&numeric(x.start)&&numeric(x.end)&&x.start>=0&&x.end>x.start&&x.end<=v.max))return null;
  return {type:v.type,max:v.max,step:v.step,unit:'cm',items:v.items.map(({label,color,start,end})=>({label,color,start,end}))};
 }
 if(v.type==='pie_chart'){
  if(!Array.isArray(v.items)||!int(v.items.length,2,8)||!v.items.every(x=>x&&safeLabel(x.label)&&color(x.color)&&numeric(x.percent)&&x.percent>0&&x.percent<100)||Math.abs(v.items.reduce((a,x)=>a+x.percent,0)-100)>1e-8)return null;
  return {type:v.type,items:v.items.map(({label,color,percent})=>({label,color,percent}))};
 }
 if(v.type==='cuboid'&&[v.width,v.depth,v.height].every(x=>safeLabel(x)&&/^\d+(?:\.\d+)?\s*(?:mm|cm|m|㎜|㎝|㎞)?$/.test(x)))return {type:'cuboid',width:v.width,depth:v.depth,height:v.height};
 if(v.type==='polygon'&&Array.isArray(v.points)&&int(v.points.length,3,12)&&v.points.every(p=>Array.isArray(p)&&p.length===2&&p.every(coord))&&new Set(v.points.map(p=>p.join(','))).size===v.points.length&&Array.isArray(v.edges)&&v.edges.length<=v.points.length&&v.edges.every(e=>e&&int(e.index,0,v.points.length-1)&&safeLabel(e.label))&&new Set(v.edges.map(e=>e.index)).size===v.edges.length&&(v.color===undefined||colors.includes(v.color))){
  const ps=v.points,n=ps.length, cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
  const on=(a,b,c)=>cross(a,b,c)===0&&c[0]>=Math.min(a[0],b[0])&&c[0]<=Math.max(a[0],b[0])&&c[1]>=Math.min(a[1],b[1])&&c[1]<=Math.max(a[1],b[1]);
  const intersects=(a,b,c,d)=>on(a,b,c)||on(a,b,d)||on(c,d,a)||on(c,d,b)||(Math.sign(cross(a,b,c))!==Math.sign(cross(a,b,d))&&Math.sign(cross(c,d,a))!==Math.sign(cross(c,d,b)));
  if(ps.reduce((a,p,i)=>a+p[0]*ps[(i+1)%n][1]-p[1]*ps[(i+1)%n][0],0)===0)return null;
  for(let i=0;i<n;i++)for(let j=i+1;j<n;j++)if(j!==i+1&&!(i===0&&j===n-1)&&intersects(ps[i],ps[(i+1)%n],ps[j],ps[(j+1)%n]))return null;
  const marks=v.rightAngles??[];if(!Array.isArray(marks)||new Set(marks).size!==marks.length||!marks.every(i=>int(i,0,n-1)))return null;
  for(const i of marks){const a=ps[(i+n-1)%n],b=ps[i],c=ps[(i+1)%n];if((a[0]-b[0])*(c[0]-b[0])+(a[1]-b[1])*(c[1]-b[1])!==0)return null;}
  return {type:'polygon',points:ps,edges:v.edges.map(e=>({index:e.index,label:e.label})),rightAngles:marks,color:v.color??'none'};
 }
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
 if(rows.length>=2)return validateVisual({type:'table',rows,colors:cs});
 // Explicit paired text such as 운동: 축구, 농구 / 학생 수: 18명, 12명.
 const paired=lines.map(l=>l.match(/^\s*([^:\n：]{1,15})[:：]\s*(.+)$/)).filter(Boolean).filter(m=>/^(?:운동|과일|종류|항목|요일|이름|학생 수|인원|개수|수량|권수|책 수|시간|자료값|횟수|색깔|색상|구분)$/.test(m[1].trim())).map(m=>[m[1].trim(),...m[2].split(/[,，]/).map(x=>x.trim())]);
 if(paired.length===2&&paired[0].length>=3&&paired[0].length===paired[1].length&&paired[1].slice(1).every(x=>/^\d+(?:\.\d+)?\s*(?:명|개|권|회|마리|시간|분|원|cm|m|kg|g|%)?$/.test(x)))return validateVisual({type:'table',rows:paired});return null;
}
export function focusCells(v,hint){
 if(v?.type!=='table'||typeof hint!=='string')return [];
 const nums=new Set(hint.match(/\d+(?:\.\d+)?/g)||[]), out=[], columns=new Set();
 const mentioned=x=>/^\d+(?:\.\d+)?(?:명|개|권|회|원)?$/.test(x)?nums.has(x.match(/^[\d.]+/)[0]):x.length>=2&&hint.includes(x);
 if(v.rows.length>=2&&v.rows[0].slice(1).every(x=>!/^\d/.test(x)))v.rows[0].forEach((x,j)=>{if(j>0&&mentioned(x))columns.add(j);});
 v.rows.forEach((r,i)=>r.forEach((x,j)=>{if(columns.has(j)||mentioned(x))out.push([i,j]);}));return out;
}
const el=(doc,tag,cls,text)=>{const n=doc.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;};
const svgEl=(doc,tag,attrs)=>{const n=doc.createElementNS('http://www.w3.org/2000/svg',tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,String(v));return n;};
function objectLayout(v){const cols=v.groups.length===1?1:2,w=cols===1?304:148;let y=6,groups=[];for(let i=0;i<v.groups.length;i+=cols){const row=v.groups.slice(i,i+cols).map((g,j)=>{const step=Math.min(33,(w-18)/g.columns),count=g.items.reduce((a,x)=>a+x.count,0);return {g,x:8+j*156,y,w,h:Math.ceil(count/g.columns)*step+34,step};});groups.push(...row);y+=Math.max(...row.map(r=>r.h))+8;}return {groups,height:y};}
export function renderVisual(doc,raw,hint='',preview=false){
 const v=validateVisual(raw);if(!v)return null;
 const box=el(doc,'div','visual-hint');box.append(el(doc,'div','visual-title',v.schematic?(preview?'문제 조건을 나타낸 예시 그림 · 원본과 비교해 주세요':'💡 시각 힌트 · 조건을 나타낸 예시 그림'):(preview?'사진에서 다시 그린 그림 · 원본과 비교해 주세요':'💡 시각 힌트 · 문제 그림')));
 if(v.type==='table'){
  const wrap=el(doc,'div','visual-table-wrap'),table=el(doc,'table','visual-table'),body=el(doc,'tbody');table.setAttribute('aria-label','문제에서 확인한 표');
  const focus=new Set(focusCells(v,hint).map(x=>x.join(',')));
  v.rows.forEach((r,i)=>{const tr=el(doc,'tr');r.forEach((x,j)=>{const td=el(doc,'td','visual-cell visual-'+v.colors[i][j]+(focus.has(`${i},${j}`)?' visual-focus':''),x);if(focus.has(`${i},${j}`))td.setAttribute('aria-label',x+' (힌트에서 언급)');tr.append(td);});body.append(tr);});table.append(body);wrap.append(table);box.append(wrap);
 }else{
  const H=v.type==='clock'?240:v.type==='fraction_compare'?v.items.length*125:v.type==='objects'?objectLayout(v).height:v.type==='ruler'?v.items.length*42+70:v.type==='pie_chart'?260:['polygon','cuboid','bar_chart','line_chart','triangle_height'].includes(v.type)?240:150;
  const W=v.type==='clock'?240:320;
  const svg=svgEl(doc,'svg',{viewBox:`0 0 ${W} ${H}`,role:'img','aria-label':'원본 문제의 재구성 그림'});
  if(H>220)svg.setAttribute('class','visual-tall');
  const add=(t,a)=>{const n=svgEl(doc,t,a);svg.append(n);return n;};
  const txt=(x,y,t,extra={})=>{const n=add('text',{x,y,'text-anchor':'middle','font-size':13,fill:'#403d58',...extra});n.textContent=t;return n;};
  const line=(x1,y1,x2,y2,extra={})=>add('line',{x1,y1,x2,y2,stroke:'#7764bd','stroke-width':1.5,...extra});
  const fraction=(f,cy,r)=>{const shaded=new Set(f.indices??Array.from({length:f.shaded},(_,i)=>i)),fill=i=>shaded.has(i)?palette[f.color??'purple']:'#fff';if(f.label)txt(15,cy+4,f.label);
   if(f.shape==='bar'){const w=270/f.parts;for(let i=0;i<f.parts;i++)add('rect',{x:38+i*w,y:cy-22,width:w,height:44,fill:fill(i),stroke:'#7764bd'});}
   else for(let i=0;i<f.parts;i++){const a=-Math.PI/2+2*Math.PI*i/f.parts,b=a+2*Math.PI/f.parts;add('path',{d:`M160 ${cy} L${160+r*Math.cos(a)} ${cy+r*Math.sin(a)} A${r} ${r} 0 0 1 ${160+r*Math.cos(b)} ${cy+r*Math.sin(b)} Z`,fill:fill(i),stroke:'#7764bd'});}};
  if(v.type==='fraction')fraction(v,75,61);
  else if(v.type==='fraction_compare')v.items.forEach((f,i)=>fraction(f,62+i*125,51));
  else if(v.type==='clock'){
   add('circle',{cx:120,cy:120,r:105,fill:'#fff',stroke:'#7764bd','stroke-width':3});for(let i=0;i<60;i++){const a=i*Math.PI/30;line(120+100*Math.sin(a),120-100*Math.cos(a),120+(i%5===0?92:97)*Math.sin(a),120-(i%5===0?92:97)*Math.cos(a));}for(let i=1;i<=12;i++){const a=i*Math.PI/6;txt(120+80*Math.sin(a),126-80*Math.cos(a),String(i),{'font-size':17});}
   for(const [a,len,width,c] of [[(v.hour%12+v.minute/60)*Math.PI/6,52,6,'#7764bd'],[v.minute*Math.PI/30,76,4,'#399b83']])line(120,120,120+len*Math.sin(a),120-len*Math.cos(a),{stroke:c,'stroke-width':width,'stroke-linecap':'round'});add('circle',{cx:120,cy:120,r:4,fill:'#403d58'});
  }else if(v.type==='objects'){
   const layout=objectLayout(v);layout.groups.forEach(({g,x,y,w,h,step})=>{const focus=!preview&&g.label.length>0&&(hint.includes(g.label)||hint.includes(g.label.replace('㉠','ㄱ').replace('㉡','ㄴ')));add('rect',{x,y,width:w,height:h,rx:8,fill:'#faf7ee',stroke:focus?'#7764bd':'#cbbf9e','stroke-width':focus?3:1});let i=0;for(const item of g.items)for(let k=0;k<item.count;k++,i++){const cx=x+9+step/2+(i%g.columns)*step,cy=y+9+step/2+Math.floor(i/g.columns)*step,r=step*.35,c=palette[item.color];if(v.object==='balloon'){add('ellipse',{cx,cy:cy-2,rx:r*.8,ry:r,fill:c,stroke:'#555'});add('path',{d:`M${cx} ${cy+r-2} l-2 4 h4 Z M${cx} ${cy+r+2} q4 4 0 7`,fill:'none',stroke:'#777'});}else if(v.object==='pencil'){add('rect',{x:cx-r*.3,y:cy-r,width:r*.6,height:r*1.6,rx:1,fill:c,stroke:'#555'});add('path',{d:`M${cx-r*.3} ${cy+r*.6} h${r*.6} L${cx} ${cy+r} Z`,fill:'#dcc29e',stroke:'#555'});}else if(v.object==='block')add('rect',{x:cx-r,y:cy-r,width:r*2,height:r*2,rx:2,fill:c,stroke:'#555'});else if(v.object==='apple'){add('path',{d:`M${cx} ${cy-r*.5} C${cx-r*1.6} ${cy-r*1.5} ${cx-r*1.2} ${cy+r} ${cx} ${cy+r} C${cx+r*1.2} ${cy+r} ${cx+r*1.6} ${cy-r*1.5} ${cx} ${cy-r*.5}Z`,fill:c,stroke:'#555'});line(cx,cy-r*.5,cx+2,cy-r*1.25,{stroke:'#68513c'});}else if(v.object==='star'){const pts=Array.from({length:10},(_,j)=>{const a=j*Math.PI/5-Math.PI/2,rr=j%2?r*.45:r;return `${cx+rr*Math.cos(a)},${cy+rr*Math.sin(a)}`;});add('polygon',{points:pts.join(' '),fill:c,stroke:'#555'});}else{add('circle',{cx,cy,r,fill:c,stroke:'#555','stroke-width':.8});if(v.object==='cookie')for(const [dx,dy] of [[-.3,-.3],[.3,.1],[-.15,.35]])add('circle',{cx:cx+dx*r,cy:cy+dy*r,r:r*.12,fill:'#78533b'});}if(item.crossed){line(cx-r,cy-r,cx+r,cy+r,{stroke:'#c44747','stroke-width':2});line(cx+r,cy-r,cx-r,cy+r,{stroke:'#c44747','stroke-width':2});}}txt(x+w/2,y+h-8,g.label);});
  }else if(v.type==='bar_chart'||v.type==='line_chart'){
   const x=50,w=258,top=22,base=196,dy=n=>base-(n-v.min)/(v.max-v.min)*(base-top),dx=i=>x+(i+.5)*w/v.labels.length;
   for(let k=0;k<=Math.round((v.max-v.min)/v.step);k++){const n=Number((v.min+k*v.step).toFixed(8)),y=dy(n);line(x,y,x+w,y,{stroke:'#ddd','stroke-width':1});txt(x-5,y+4,String(n),{'text-anchor':'end','font-size':10});}line(x,top,x,base);line(x,base,x+w,base);if(v.unit)txt(12,12,v.unit,{'text-anchor':'start','font-size':10});
   const bw=w/v.labels.length*.6;v.values.forEach((n,i)=>{const px=dx(i),y=dy(n),focus=!preview&&hint.includes(v.labels[i]);if(v.type==='bar_chart')add('rect',{x:px-bw/2,y,width:bw,height:base-y,fill:'#a4c9e8',stroke:focus?'#7764bd':'#557d9e','stroke-width':focus?3:1});else{if(i)line(dx(i-1),dy(v.values[i-1]),px,y,{stroke:'#557d9e'});add('circle',{cx:px,cy:y,r:focus?5:3,fill:'#7764bd'});}txt(px,215,v.labels[i],{'font-size':v.labels.length>7?9:11});});
  }else if(v.type==='triangle_height'){
   const a=35,b=285,y=179,x=a+(b-a)*v.foot/100,top=26;add('polygon',{points:`${a},${y} ${x},${top} ${b},${y}`,fill:palette[v.color],stroke:'#506b8c','stroke-width':2});line(x,top,x,y,{'stroke-dasharray':'5 4',stroke:'#506b8c','stroke-width':2});const side=x>270?-1:1;add('path',{d:`M${x} ${y-10} h${10*side} v10`,stroke:'#506b8c',fill:'none'});txt(x>230?x-27:x+27,100,v.height,{'font-size':13});line(a,198,b,198);line(a,192,a,204);line(b,192,b,204);txt(160,220,v.base);
  }else if(v.type==='ruler'){
   const start=26,end=294,dx=n=>start+n/v.max*(end-start),y=v.items.length*42+12;v.items.forEach((r,i)=>{add('rect',{x:dx(r.start),y:9+i*42,width:dx(r.end)-dx(r.start),height:27,fill:palette[r.color],stroke:'#555'});txt((dx(r.start)+dx(r.end))/2,27+i*42,r.label,{'font-size':11});});add('rect',{x:start,y,width:end-start,height:38,fill:'#fff4cf',stroke:'#555'});for(let i=0;i<=Math.round(v.max/v.step);i++){const n=Number((i*v.step).toFixed(6)),px=dx(n),major=Number.isInteger(n);line(px,y,px,y+(major?14:7),{stroke:'#555'});if(major&&(v.max<=12||n%5===0))txt(px,y+29,String(n),{'font-size':10});}txt(295,y+52,v.unit,{'font-size':11});
  }else if(v.type==='pie_chart'){
   let a=-Math.PI/2;for(const r of v.items){const b=a+2*Math.PI*r.percent/100,rr=105,px=t=>160+rr*Math.cos(t),py=t=>125+rr*Math.sin(t);add('path',{d:`M160 125 L${px(a)} ${py(a)} A105 105 0 ${r.percent>50?1:0} 1 ${px(b)} ${py(b)} Z`,fill:palette[r.color],stroke:'#fff','stroke-width':2});const m=(a+b)/2;txt(160+72*Math.cos(m),125+72*Math.sin(m),r.label,{'font-size':11});txt(160+72*Math.cos(m),139+72*Math.sin(m),`${r.percent}%`,{'font-size':11});a=b;}
  }else if(v.type==='cuboid'){
   add('polygon',{points:'45,75 105,35 270,35 210,75',fill:'#e1eafa',stroke:'#506b8c'});add('polygon',{points:'210,75 270,35 270,165 210,205',fill:'#9eb8da',stroke:'#506b8c'});add('rect',{x:45,y:75,width:165,height:130,fill:'#c5d7ed',stroke:'#506b8c'});line(45,205,105,165,{'stroke-dasharray':'4 4'});line(105,165,105,35,{'stroke-dasharray':'4 4'});line(105,165,270,165,{'stroke-dasharray':'4 4'});txt(128,225,v.width);txt(255,195,v.depth);txt(292,103,v.height,{'font-size':11});
  }else if(v.type==='polygon'){
   const pts=v.points.map(([x,y])=>[70+x*1.8,30+y*1.8]);add('polygon',{points:pts.map(p=>p.join(',')).join(' '),fill:palette[v.color],stroke:'#506b8c','stroke-width':2});
   for(const e of v.edges){const a=pts[e.index],b=pts[(e.index+1)%pts.length],dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy),x=(a[0]+b[0])/2,y=(a[1]+b[1])/2;txt(x+dy/len*12,y-dx/len*12+4,e.label,{'font-size':11,stroke:'#fff','stroke-width':3,'paint-order':'stroke'});}
   for(const i of v.rightAngles){const a=pts[(i+pts.length-1)%pts.length],b=pts[i],c=pts[(i+1)%pts.length],l1=Math.hypot(a[0]-b[0],a[1]-b[1]),l2=Math.hypot(c[0]-b[0],c[1]-b[1]),u=[(a[0]-b[0])/l1*8,(a[1]-b[1])/l1*8],w=[(c[0]-b[0])/l2*8,(c[1]-b[1])/l2*8];add('path',{d:`M${b[0]+u[0]} ${b[1]+u[1]} L${b[0]+u[0]+w[0]} ${b[1]+u[1]+w[1]} L${b[0]+w[0]} ${b[1]+w[1]}`,fill:'none',stroke:'#506b8c'});}
  }else{line(15,62,305,62);v.labels.forEach((x,i)=>{const px=22+i*276/(v.labels.length-1);line(px,55,px,70);if(v.marked.includes(i))add('circle',{cx:px,cy:62,r:5,fill:'#399b83'});txt(px,91,x,{'font-size':v.labels.length>8?9:12});});}
  box.append(svg);
 }
 return box;
}
