
(() => {
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const mobile=()=>matchMedia('(max-width:760px)').matches;
 const gallery=document.getElementById('gallery'),track=document.getElementById('track');
 const works=[...track.querySelectorAll('.work')];
 const count=document.getElementById('gallery-count');
 let trigger=null;
 const img=document.getElementById('hero-img');
 document.getElementById('tone').addEventListener('click',e=>{
   const on=img.parentElement.classList.toggle('color');
   e.currentTarget.setAttribute('aria-pressed',String(on));
   e.currentTarget.textContent=on?'צילום בשחור־לבן':'צילום צבעוני';
 });
 let current=0;
 function update(p){
   current=0;
 const firstRight=works[0].getBoundingClientRect().right;
 let best=Infinity;
 works.slice(0,5).forEach((w,i)=>{
   const d=Math.abs(w.getBoundingClientRect().right-Math.min(innerWidth,1440));
   if(d<best){best=d;current=i;}
 });
 if(p>.96)current=4;
 count.textContent=String(current+1).padStart(2,'0')+' / 05';
   document.getElementById('gallery-progress').style.transform='scaleX('+p+')';
 }
 const distance=()=>Math.max(0,track.getBoundingClientRect().width-gallery.clientWidth);
 if(window.gsap && window.ScrollTrigger){
  gsap.registerPlugin(ScrollTrigger);
  const mm=gsap.matchMedia();
  mm.add('(prefers-reduced-motion: no-preference)',()=>{
   const tl=gsap.timeline({defaults:{ease:'power3.out'}});
   tl.from('.hero h1 .mask>span',{yPercent:110,duration:1.15,stagger:.12})
     .from('.hero-photo',{clipPath:'inset(0 0 100% 0)',duration:1.25,ease:'power3.inOut',clearProps:'clipPath'},.15)
     .from('#hero-img',{scale:1.09,duration:1.8,clearProps:'transform'},.15)
     .from('.hero-side,.hero-note',{opacity:0,y:16,duration:.9,stagger:.08},.65);
   gsap.utils.toArray('.reveal').forEach(el=>gsap.from(el,{y:35,opacity:0,duration:1,ease:'power2.out',scrollTrigger:{trigger:el,start:'top 90%',once:true}}));
   gsap.utils.toArray('.reveal-img').forEach(el=>gsap.from(el,{clipPath:'inset(8% 0 0 0)',opacity:.2,duration:1.1,ease:'power3.out',clearProps:'clipPath,opacity',scrollTrigger:{trigger:el,start:'top 90%',once:true}}));
  });
  mm.add('(min-width:761px) and (prefers-reduced-motion: no-preference)',()=>{
   const tween=gsap.to(track,{x:distance,ease:'none',scrollTrigger:{
    trigger:'.works-pin',start:'top top',end:()=>'+='+distance(),pin:true,scrub:.6,invalidateOnRefresh:true,
    onUpdate:self=>update(self.progress)
   }});
   trigger=tween.scrollTrigger;
   return ()=>{trigger=null;gsap.set(track,{clearProps:'transform'});};
  });
  document.fonts.ready.then(()=>ScrollTrigger.refresh());
  window.addEventListener('load',()=>ScrollTrigger.refresh());
 }
 function go(dir){
  if(mobile() || reduced || !trigger){
   const i=Math.max(0,Math.min(4,current+dir));
   const delta=works[i].getBoundingClientRect().right-(gallery.getBoundingClientRect().right-20);
   gallery.scrollBy({left:delta,behavior:reduced?'auto':'smooth'});
   current=i;count.textContent=String(i+1).padStart(2,'0')+' / 05';
   return;
  }
  const i=Math.max(0,Math.min(5,current+dir));
  // Native track positions are measured relative to the first item.
  const first=works[0].getBoundingClientRect();
  const offset=i===5?distance():Math.min(distance(),first.right-works[i].getBoundingClientRect().right);
  const y=trigger.start+(trigger.end-trigger.start)*(offset/Math.max(1,distance()));
  window.scrollTo({top:y,behavior:'smooth'});
 }
 document.getElementById('next').addEventListener('click',()=>go(1));
 document.getElementById('prev').addEventListener('click',()=>go(-1));
 if(!reduced && matchMedia('(hover:hover) and (pointer:fine)').matches && window.gsap){
  const c=document.querySelector('.cursor');c.style.opacity='0';
  const x=gsap.quickTo(c,'x',{duration:.25,ease:'power3.out'}),y=gsap.quickTo(c,'y',{duration:.25,ease:'power3.out'});
  window.addEventListener('pointermove',e=>{x(e.clientX);y(e.clientY);c.style.opacity='1';},{passive:true});
  document.addEventListener('pointerleave',()=>c.style.opacity='0');
  document.documentElement.addEventListener('mouseleave',()=>c.style.opacity='0');
  document.addEventListener('pointerover',e=>{
   const photo=e.target.closest('.work a,.hero-photo');
   const link=e.target.closest('a,button,summary');
   c.classList.toggle('active',!!photo);c.classList.toggle('link',!!link&&!photo);
   c.firstElementChild.textContent=photo?'לצפייה':'';
  });
 }
})();
