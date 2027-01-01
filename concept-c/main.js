
(() => {
 const $=s=>document.querySelector(s);
 const viewport=$('#viewport'),world=$('#world');
 const W=1682,H=1188;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const mobile=matchMedia('(max-width:760px)');
 let view={x:0,y:0,s:1},animation=0;
 const pointers=new Map();
 let drag=null,suppressClick=false,pinch=null;

 const ticks=$('#border-ticks'),ns='http://www.w3.org/2000/svg';
 function svg(tag,attrs,text){
  const e=document.createElementNS(ns,tag);
  for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v);
  if(text!==undefined)e.textContent=text;
  ticks.appendChild(e);
 }
 function label(x,y,t){svg('text',{x:x,y:y,'text-anchor':'middle','font-size':13,'font-family':'Heebo',fill:'#0D213F'},t);}
 for(let i=1;i<10;i++){
  const x=42+i*1598/10;
  svg('path',{d:'M'+x+' 12V42 M'+x+' 1146V1176',stroke:'#0D213F','stroke-width':1});
 }
 for(let i=0;i<10;i++){
  const x=42+(i+.5)*1598/10;
  for(const y of [32,1166])label(x,y,String(10-i));
 }
 for(let i=1;i<6;i++){
  const y=42+i*1104/6;
  svg('path',{d:'M12 '+y+'H42 M1640 '+y+'H1670',stroke:'#0D213F','stroke-width':1});
 }
 for(let i=0;i<6;i++){
  const y=42+(i+.5)*1104/6;
  for(const x of [27,1655])label(x,y+4,String.fromCharCode(65+i));
 }

 function render(){
  world.style.transform='translate('+view.x+'px,'+view.y+'px) scale('+view.s+')';
  $('#zoom-value').textContent=Math.round(view.s*100)+'%';
  let minor=40*view.s;
  while(minor<12)minor*=2;
  while(minor>80)minor/=2;
  const major=minor*5;
  const a=minor+'px '+minor+'px',b=major+'px '+major+'px';
  viewport.style.backgroundSize=[a,a,b,b].join(',');
  viewport.style.backgroundPosition=view.x+'px '+view.y+'px';
  const vw=viewport.clientWidth,vh=viewport.clientHeight;
  const m=$('#mini-view');
  m.style.left=(-view.x/view.s/W*100)+'%';
  m.style.top=(-view.y/view.s/H*100)+'%';
  m.style.width=(vw/view.s/W*100)+'%';
  m.style.height=(vh/view.s/H*100)+'%';
 }
 function cancel(){cancelAnimationFrame(animation);animation=0;}
 function animateTo(target,instant=false){
  cancel();
  if(reduced||instant){view=target;render();return;}
  const from={...view},start=performance.now(),duration=750;
  function step(now){
   const p=Math.min(1,(now-start)/duration);
   const e=p<.5?4*p*p*p:1-Math.pow(-2*p+2,3)/2;
   view={x:from.x+(target.x-from.x)*e,y:from.y+(target.y-from.y)*e,s:from.s+(target.s-from.s)*e};
   render();
   if(p<1)animation=requestAnimationFrame(step);else animation=0;
  }
  animation=requestAnimationFrame(step);
 }
 function fit(instant=false){
  const w=viewport.clientWidth,h=viewport.clientHeight;
  const wide=w>=1000;
  const side=wide?238:0;
  const pad=w<760?12:24;
  const aw=w-side;
  const s=Math.min((aw-pad*2)/W,(h-pad*2)/H);
  animateTo({s:s,x:(aw-W*s)/2,y:(h-H*s)/2},instant);
 }
 function focus(name,instant=false){
  const el=document.querySelector('[data-area="'+name+'"]');
  if(!el)return;
  if(el.dataset.layer)setLayer(el.dataset.layer,true);
  const x=el.offsetLeft,y=el.offsetTop,w=el.offsetWidth,h=el.offsetHeight;
  const vw=viewport.clientWidth,vh=viewport.clientHeight;
  const pad=vw<760?20:80;
  const availableH=vw<760?vh-55:vh;
  const side=vw>=1000?238:0;
  const aw=vw-side;
  const s=Math.min((aw-pad*2)/w,(availableH-pad*2)/h,2.2);
  animateTo({s:s,x:aw/2-(x+w/2)*s,y:availableH/2-(y+h/2)*s},instant);
 }
 function zoomAt(factor,x=viewport.clientWidth/2,y=viewport.clientHeight/2){
  cancel();
  const s=Math.max(.08,Math.min(6,view.s*factor));
  const k=s/view.s;
  view={s:s,x:x-(x-view.x)*k,y:y-(y-view.y)*k};
  render();
 }
 function local(e){const r=viewport.getBoundingClientRect();return{x:e.clientX-r.left,y:e.clientY-r.top};}
 viewport.addEventListener('wheel',e=>{
  e.preventDefault();
  const p=local(e);
  const delta=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?viewport.clientHeight:1);
  zoomAt(Math.exp(-delta*(e.ctrlKey ? .01 : .0015)),p.x,p.y);
 },{passive:false});

 function beginPinch(){
  const [a,b]=[...pointers.values()];
  pinch={distance:Math.hypot(a.x-b.x,a.y-b.y),mid:{x:(a.x+b.x)/2,y:(a.y+b.y)/2},view:{...view}};
  suppressClick=true;
 }
 viewport.addEventListener('pointerdown',e=>{
  if(e.pointerType==='mouse'&&e.button!==0&&e.button!==1)return;
  cancel();
  const p=local(e);
  if(pointers.size===0)suppressClick=false;
  pointers.set(e.pointerId,p);
  if(pointers.size===1)drag={start:p,view:{...view},id:e.pointerId,moved:false};
  if(pointers.size===2)beginPinch();
 });
 viewport.addEventListener('pointermove',e=>{
  const p=local(e);
  $('#coord-x').textContent=((p.x-view.x)/view.s/2).toFixed(2);
  $('#coord-y').textContent=((H-(p.y-view.y)/view.s)/2).toFixed(2);
  if(e.pointerType!=='touch'){
   const c=$('#crosshair');c.style.display='block';
   c.querySelector('.hx').style.top=p.y+'px';
   c.querySelector('.vy').style.left=p.x+'px';
  }
  if(!pointers.has(e.pointerId))return;
  pointers.set(e.pointerId,p);
  if(pointers.size>=2&&pinch){
   const [a,b]=[...pointers.values()];
   const d=Math.hypot(a.x-b.x,a.y-b.y);
   const mid={x:(a.x+b.x)/2,y:(a.y+b.y)/2};
   const s=Math.max(.08,Math.min(6,pinch.view.s*d/Math.max(1,pinch.distance)));
   const wx=(pinch.mid.x-pinch.view.x)/pinch.view.s;
   const wy=(pinch.mid.y-pinch.view.y)/pinch.view.s;
   view={s:s,x:mid.x-wx*s,y:mid.y-wy*s};
   suppressClick=true;render();return;
  }
  if(drag){
   const dx=p.x-drag.start.x,dy=p.y-drag.start.y;
   if(!drag.moved&&Math.hypot(dx,dy)>6){
    drag.moved=true;suppressClick=true;viewport.classList.add('dragging');
    try{viewport.setPointerCapture(e.pointerId);}catch(_){}
   }
   if(drag.moved){view={s:view.s,x:drag.view.x+dx,y:drag.view.y+dy};render();}
  }
 });
 function endPointer(e){
  pointers.delete(e.pointerId);
  pinch=null;
  if(pointers.size===1){
   const [id,p]=[...pointers.entries()][0];
   drag={start:p,view:{...view},id:id,moved:true};
  }else if(pointers.size===0){drag=null;viewport.classList.remove('dragging');}
 }
 window.addEventListener('pointerup',endPointer);
 window.addEventListener('pointercancel',endPointer);
 viewport.addEventListener('pointerleave',()=>$('#crosshair').style.display='none');
 viewport.addEventListener('click',e=>{
  if(suppressClick){e.preventDefault();e.stopPropagation();suppressClick=false;}
 },true);
 viewport.addEventListener('dragstart',e=>e.preventDefault());

 function setLayer(name,on){
  document.querySelectorAll('[data-layer="'+name+'"]').forEach(el=>{
   el.classList.toggle('off',!on);
   el.inert=!on;
   el.setAttribute('aria-hidden',String(!on));
  });
  const input=document.querySelector('[data-toggle="'+name+'"]');
  if(input)input.checked=on;
  $('#layer-total').textContent=[...document.querySelectorAll('[data-toggle]')].filter(i=>i.checked).length+' / 4';
 }
 document.querySelectorAll('[data-toggle]').forEach(input=>input.addEventListener('change',()=>setLayer(input.dataset.toggle,input.checked)));
 $('#grid').addEventListener('change',e=>viewport.classList.toggle('no-grid',!e.target.checked));
 function collapse(on){$('#layers').classList.toggle('collapsed',on);$('#layers-toggle').setAttribute('aria-expanded',String(!on));}
 $('#layers-toggle').addEventListener('click',()=>collapse(!$('#layers').classList.contains('collapsed')));
 document.querySelectorAll('[data-view]').forEach(b=>b.addEventListener('click',()=>focus(b.dataset.view)));
 $('#fit').addEventListener('click',()=>fit());
 $('#reset').addEventListener('click',()=>fit());
 $('#zoom-in').addEventListener('click',()=>zoomAt(1.25));
 $('#zoom-out').addEventListener('click',()=>zoomAt(.8));
 viewport.addEventListener('dblclick',e=>{
  if(e.target.closest('a,button'))return;
  const p=local(e);zoomAt(1.6,p.x,p.y);
 });
 window.addEventListener('keydown',e=>{
  if(e.target.matches('input,textarea,select')||e.ctrlKey||e.metaKey||e.altKey)return;
  const moves={ArrowLeft:[70,0],ArrowRight:[-70,0],ArrowUp:[0,70],ArrowDown:[0,-70]};
  if(moves[e.key]){e.preventDefault();cancel();view.x+=moves[e.key][0];view.y+=moves[e.key][1];render();}
  else if(e.key==='+'||e.key==='='){e.preventDefault();zoomAt(1.25);}
  else if(e.key==='-'){e.preventDefault();zoomAt(.8);}
  else if(e.key==='0'){e.preventDefault();fit();}
 });
 let lastWidth=innerWidth,lastHeight=innerHeight;
 window.addEventListener('resize',()=>{
  if(innerWidth!==lastWidth||Math.abs(innerHeight-lastHeight)>100){lastWidth=innerWidth;lastHeight=innerHeight;fit(true);}
 });
 window.hramSheet={fit:fit,focus:focus,setLayer:setLayer,zoomAt:zoomAt,get view(){return{...view};}};
 if(mobile.matches){collapse(true);focus('intro',true);}
 else fit(true);
})();
