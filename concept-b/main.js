
(() => {
 const $ = s => document.querySelector(s);
 const abs = p => new URL(p, location.href).href.replaceAll('%7B','{').replaceAll('%7D','}');
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const mobile=matchMedia('(max-width:760px)').matches;
 const params=new URLSearchParams(location.search);
 const stops=[
  {lon:35.377,lat:32.775,service:'המשרד ומכון ההעתקות',short:'המשרד',title:'כאן מתחיל כל גיליון.',text:'במשרד שלנו בגליל התחתון מתכננים תוכניות תנועה ומדפיסים אותן. אפשר להגיע עם רעיון, מדידה או תוכנית אדריכלית.',photo:'../img/real/copy-office-1200.webp',caption:'מכון ההעתקות במשרד',plan:'rb',link:'../about/',bearing:-22},
  {lon:35.105,lat:32.659,service:'הסדרי תנועה זמניים',short:'הסדרים זמניים',title:'העבודה מתחילה.\nהתנועה ממשיכה.',text:'תכנון הסטות תנועה, סגירת נתיבים ושלבי ביצוע, עם סימון ותמרור לכל שלב.',photo:'../img/real/road-barriers-1200-r2.webp',caption:'תיחום עבודות בדרך',plan:'temp',link:'../services/temp-traffic-48h/',bearing:18},
  {lon:35.250,lat:32.927,service:'כבישים וצמתים',short:'כבישים וצמתים',title:'תוכנית שמתאימה\nלפני השטח.',text:'תכנון גאומטרי של כבישים וצמתים, כולל סימון, תמרור ומעגלי תנועה.',photo:'../img/real/road-works-1200-r2.webp',caption:'כביש בעבודות פיתוח',plan:'road',link:'../services/',bearing:-35},
  {lon:35.289,lat:32.609,service:'נספחי תנועה וחניה',short:'תנועה וחניה',title:'כל מקום חניה\nנבדק מראש.',text:'נספחי תנועה וחניה להיתר בנייה, מאזן חניה ובדיקת תמרון בהתאם לתוכנית האדריכלית.',photo:'../img/real/drainage-1200-r2.webp',caption:'עבודות פיתוח ותשתית',plan:'parking',link:'../products/planning-services/',bearing:28},
  {lon:35.000,lat:32.805,service:'הדפסה וסריקה',short:'הדפסות וסריקות',title:'מהקובץ\nאל שולחן העבודה.',text:'הדפסת תוכניות בפלוטר וסריקה רחבה. מעלים קובץ, מקבלים מחיר ובוחרים איסוף או משלוח.',photo:'../img/real/scanner-1200-r2.webp',caption:'סורק רחב במשרד',plan:'junction',link:'../plan-printing/',bearing:-12}
 ];
 let map=null,ready=false,index=0,playing=!reduced,timer=null,unfoldFrame=0,initialized=false;
 let markers=[];
 const timeline=$('.timeline'),panel=$('.panel');
 const list=$('#stops');
 stops.forEach((s,i)=>{
   const b=document.createElement('button');b.type='button';b.className='stop';
   b.innerHTML='<span class="n">'+String(i+1).padStart(2,'0')+'</span><strong>'+s.short+'</strong><i class="bar"></i>';
   b.setAttribute('aria-label','תחנה '+(i+1)+': '+s.service);
   b.addEventListener('click',()=>{setPlaying(false);go(i);});
   list.appendChild(b);
 });

 function setPlaying(on){
   playing=on;
   clearTimeout(timer);
   timeline.classList.toggle('paused',!on);
   $('#play').textContent=on?'השהיה':'הפעלה';
   $('#play').setAttribute('aria-label',on?'השהיית המסע':'הפעלת המסע');
   $('#tour-status').textContent=on?'מסע אוטומטי בין עבודות המשרד':'המסע מושהה · אפשר לבחור תחנה';
   if(on)timer=setTimeout(()=>go((index+1)%stops.length),6500);
   const v=$('#mobile-video');
   if(!$('#fallback').hidden){if(on)v.play().catch(()=>{});else v.pause();}
 }
 function coords(s,t=1){
   const dx=(mobile?.032:.060),dy=(mobile?.018:.034);
   const height=dy*2*Math.max(.015,t);
   return [[s.lon-dx,s.lat+dy],[s.lon+dx,s.lat+dy],[s.lon+dx,s.lat+dy-height],[s.lon-dx,s.lat+dy-height]];
 }
 function showOverlay(i){
   if(!map||!ready||i!==index)return;
   const s=stops[i];
   cancelAnimationFrame(unfoldFrame);
   if(map.getLayer('plan'))map.removeLayer('plan');
   if(map.getSource('plan'))map.removeSource('plan');
   map.addSource('plan',{type:'image',url:abs('../concept-assets/'+s.plan+'-overlay.webp'),coordinates:coords(s,reduced?1:0)});
   map.addLayer({id:'plan',type:'raster',source:'plan',paint:{'raster-opacity':0,'raster-opacity-transition':{duration:0},'raster-fade-duration':0}});
   if(reduced){map.setPaintProperty('plan','raster-opacity',1);return;}
   const start=performance.now();
   function frame(now){
    if(i!==index||!map.getSource('plan'))return;
    const p=Math.max(0,Math.min(1,(now-start)/1100)),e=1-Math.pow(1-p,3);
    map.getSource('plan').setCoordinates(coords(s,e));
    map.setPaintProperty('plan','raster-opacity',Math.min(1,p*2));
    if(p<1)unfoldFrame=requestAnimationFrame(frame);
   }
   unfoldFrame=requestAnimationFrame(frame);
 }
 function updatePanel(i){
   const s=stops[i];
   panel.classList.add('changing');
   setTimeout(()=>{
    if(i!==index)return;
    $('#stop-label').textContent='תחנה '+String(i+1).padStart(2,'0')+' / 05';
    $('#sheet').textContent='HRAM · '+String(i+1).padStart(3,'0');
    $('#service-name').textContent=s.service;
    $('#stop-title').replaceChildren();
    s.title.split('\n').forEach((line,j)=>{if(j)$('#stop-title').appendChild(document.createElement('br'));$('#stop-title').appendChild(document.createTextNode(line));});
    $('#stop-text').textContent=s.text;
    $('#stop-photo').src=s.photo;$('#stop-photo').alt=s.caption;
    $('#photo-caption').textContent=s.caption;
    $('#stop-plan').src='../concept-assets/'+s.plan+'-ink.webp';
    $('#stop-link').href=s.link;
    panel.classList.remove('changing');
   },initialized?220:0);
 }
 function camera(s){
   return {center:[s.lon,s.lat],zoom:mobile?10.15:10.65,pitch:mobile?48:59,bearing:s.bearing,
    padding:mobile?{top:130,bottom:340,left:0,right:0}:{top:65,bottom:135,left:100,right:390}};
 }
 let moveHandler=null;
 function go(i,initial=false){
   clearTimeout(timer);
   index=(i+stops.length)%stops.length;
   updatePanel(index);
   [...list.children].forEach((b,j)=>{
    b.classList.remove('active');b.removeAttribute('aria-current');
    if(j===index){void b.offsetWidth;b.classList.add('active');b.setAttribute('aria-current','step');}
   });
   markers.forEach((m,j)=>m.getElement().classList.toggle('active',j===index));
   if(map&&ready){
    cancelAnimationFrame(unfoldFrame);
    if(moveHandler){map.off('moveend',moveHandler);moveHandler=null;}
    if(map.getLayer('plan'))map.removeLayer('plan');
    if(map.getSource('plan'))map.removeSource('plan');
    const s=stops[index];
    if(reduced){map.jumpTo(camera(s));showOverlay(index);}
    else{
      const target=index;
      moveHandler=()=>{moveHandler=null;showOverlay(target);};
      map.once('moveend',moveHandler);
      map.flyTo({...camera(s),duration:initial?3200:3600,curve:1.15,essential:true});
    }
   }
   const v=$('#mobile-video');
   if(!$('#fallback').hidden && !playing && v.readyState>0){
     try{v.currentTime=Math.min(v.duration-.1,index*v.duration/stops.length);}catch(e){}
   }
   initialized=true;
   if(playing)timer=setTimeout(()=>go((index+1)%stops.length),6500);
 }
 function initMap(){
   $('#fallback').hidden=true;
   $('#stage').classList.remove('is-fallback');
   $('#mobile-video').pause();
   $('#map-status').hidden=false;
   if(typeof maplibregl==='undefined'){useFallback();return;}
   const source=name=>({type:'raster',tiles:[abs('./tiles/'+name+'/{z}/{x}/{y}.webp')],bounds:[33.7501,31.3538,36.5624,33.7242],tileSize:256,minzoom:9,maxzoom:11});
   try{
    map=new maplibregl.Map({
      container:'map',attributionControl:false,renderWorldCopies:false,
      style:{version:8,sources:{
       dem:{type:'raster-dem',tiles:[abs('./tiles/dem/{z}/{x}/{y}.png')],bounds:[33.7501,31.3538,36.5624,33.7242],tileSize:256,minzoom:9,maxzoom:11,encoding:'terrarium'},
       relief:source('relief'),satellite:source('satellite')
      },layers:[
       {id:'background',type:'background',paint:{'background-color':'#26332f'}},
       {id:'relief',type:'raster',source:'relief',paint:{'raster-fade-duration':0,'raster-contrast':.15}},
       {id:'satellite',type:'raster',source:'satellite',layout:{visibility:'visible'},paint:{'raster-fade-duration':0}}
      ],terrain:{source:'dem',exaggeration:1.8}},
      center:[35.28,32.80],zoom:8.8,pitch:35,bearing:-10,maxPitch:75,minZoom:8.5,maxZoom:13,
      maxBounds:[[34.65,32.30],[35.93,33.30]],
      canvasContextAttributes:{antialias:true,preserveDrawingBuffer:true},
      pixelRatio:Math.min(devicePixelRatio,1.5),fadeDuration:0
    });
   }catch(e){map=null;useFallback();return;}
   let started=false;
   map.on('style.load',()=>{
    if(started)return;started=true;
    ready=true;$('#map-status').hidden=true;
    stops.forEach((s,i)=>{
      const el=document.createElement('button');el.type='button';el.className='marker'+(i===index?' active':'');
      el.setAttribute('aria-label','תחנה '+(i+1)+': '+s.service);
      el.innerHTML='<span class="pin">'+String(i+1).padStart(2,'0')+'</span><span class="name">'+s.short+'</span>';
      el.addEventListener('click',e=>{e.stopPropagation();setPlaying(false);go(i);});
      markers.push(new maplibregl.Marker({element:el,anchor:'left',offset:[-15,0]}).setLngLat([s.lon,s.lat]).addTo(map));
    });
    [['הים התיכון',34.96,32.98],['הכנרת',35.59,32.82]].forEach(([name,lon,lat])=>{
      const el=document.createElement('div');el.className='map-label';el.textContent=name;
      new maplibregl.Marker({element:el}).setLngLat([lon,lat]).addTo(map);
    });
    go(index,true);
   });
   map.on('dragstart',()=>setPlaying(false));
   map.on('error',e=>{
     const msg=e && e.error ? e.error.message : '';
     console.warn('Map:',msg);
   });
   map.on('webglcontextlost',()=>{ready=false;useFallback();});
 }
 function useFallback(){
   if(map){try{map.remove();}catch(e){}map=null;}
   ready=false;
   $('#stage').classList.add('is-fallback');
   $('#fallback').hidden=false;$('#map-status').hidden=true;
   const v=$('#mobile-video');v.preload='metadata';v.load();
   if(!reduced && playing)v.play().catch(()=>{});
 }
 $('#prev').addEventListener('click',()=>{setPlaying(false);go(index-1);});
 $('#next').addEventListener('click',()=>{setPlaying(false);go(index+1);});
 $('#play').addEventListener('click',()=>setPlaying(!playing));
 $('#enable-map').addEventListener('click',initMap);
 $('#zoom-in').addEventListener('click',()=>{if(map){setPlaying(false);map.zoomIn({duration:reduced?0:400});}});
 $('#zoom-out').addEventListener('click',()=>{if(map){setPlaying(false);map.zoomOut({duration:reduced?0:400});}});
 $('#north').addEventListener('click',()=>{if(map){setPlaying(false);map.easeTo({bearing:0,pitch:40,duration:reduced?0:800});}});
 let satellite=true;
 $('#basemap').addEventListener('click',()=>{
   if(!map||!ready)return;
   satellite=!satellite;
   map.setLayoutProperty('satellite','visibility',satellite?'visible':'none');
   map.setPaintProperty('background','background-color',satellite?'#26332f':'#d5d4c3');
   if(map.getLayer('plan'))map.moveLayer('plan');
   $('#stage').classList.toggle('satellite',satellite);
   $('#basemap').textContent=satellite?'תבליט':'לוויין';
   $('#basemap').setAttribute('aria-pressed',String(satellite));
 });
 document.addEventListener('visibilitychange',()=>{
   if(document.hidden){clearTimeout(timer);}
   else if(playing){clearTimeout(timer);timer=setTimeout(()=>go((index+1)%stops.length),6500);}
 });
 new ResizeObserver(()=>{if(map)map.resize();}).observe($('#stage'));
 // Pause the tour while visitors read the sections below.
 const observer=new IntersectionObserver(entries=>{
   const visible=entries[0].isIntersecting;
   if(!visible && playing){clearTimeout(timer);timeline.classList.add('paused');}
   if(visible && playing){clearTimeout(timer);timeline.classList.remove('paused');timer=setTimeout(()=>go((index+1)%stops.length),6500);}
 },{threshold:.15});
 observer.observe($('#stage'));

 window.hramMap={go:(i)=>{setPlaying(false);go(i);},get map(){return map;},get index(){return index;},setPlaying};
 if(params.has('cinematic'))document.body.classList.add('cinematic');
 if(mobile && !params.has('interactive'))useFallback();else initMap();
 go(0,true);setPlaying(playing);
})();
