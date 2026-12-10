const effectAssetRoot=new URL('./',document.currentScript.src);
const effectAsset=name=>window.VidrataLocalTextures?.[name]||new URL(name,effectAssetRoot).href;
if(window.VidrataLocalTextures){
 for(const img of document.querySelectorAll('.original,.lens-tint,.portrait-fallback')){
  const name=new URL(img.src).pathname.split('/').pop();
  if(window.VidrataLocalTextures[name])img.src=window.VidrataLocalTextures[name];
 }
}
const reduced={matches:false};
const firefoxPulse=!mobileEffects&&/Firefox\/\d+/i.test(navigator.userAgent);
const canvas=document.querySelector('#mercury'),portrait=document.querySelector('.original');
// Render pulses above the backdrop and song ink, but below the entire portrait group.
canvas.style.zIndex='0';
// Continuously deform luminous contours, with grain fixed to texture coordinates.
const reflection=document.querySelector('.lens-reflection');
// Resolve the lens mask against the script, including the embedded local-file texture.
const reflectionMask='url("'+effectAsset('glasses.png')+'")';
reflection.style.maskImage=reflectionMask;
reflection.style.webkitMaskImage=reflectionMask;
const reflectionEpoch=performance.now();
let reflectionTimer=0;
let glintCenter=-.2,glintAlpha=0;
function reflect(now){const phase=((now-reflectionEpoch+15000)%20000)/20000,t=Math.max(0,Math.min(1,(phase-.89)/.11));glintCenter=.30+.40*t;glintAlpha=reduced.matches?0:Math.sin(Math.PI*t);reflection.style.setProperty('--glint',(glintCenter*100)+'%');reflection.style.setProperty('--glint-alpha',glintAlpha);if(!reduced.matches&&(!(mobileEffects||firefoxPulse)||!document.hidden)){if((mobileEffects||firefoxPulse)&&phase<.89){reflectionTimer=setTimeout(()=>requestAnimationFrame(reflect),Math.max(16,(.89-phase)*20000));}else if(mobileEffects||firefoxPulse){reflectionTimer=setTimeout(()=>requestAnimationFrame(reflect),25);}else requestAnimationFrame(reflect);}}
reflect(performance.now());
document.addEventListener("visibilitychange",()=>{if(mobileEffects||firefoxPulse){clearTimeout(reflectionTimer);if(!document.hidden)reflect(performance.now());}});
// Each lens is its own small, reset-on-reload Easter egg.
const lensOverlay=document.querySelector('.lens-tint'),breakCanvas=document.querySelector('.glass-break-layer');let bc=mobileEffects||firefoxPulse?null:breakCanvas.getContext('2d');
const W=1024,H=683,states=[{hits:0,broken:false,lines:[],shards:[]},{hits:0,broken:false,lines:[],shards:[]}];
const lensCenters=[[438,404],[590,401]];
const composite=document.querySelector('.portrait-composite');let compositeCtx=firefoxPulse||mobileEffects?null:composite.getContext('2d');
if(mobileEffects){composite.width=1024;composite.height=683;breakCanvas.width=1;breakCanvas.height=1;breakCanvas.style.display="none";canvas.style.display="none";}
function composePortrait(){
 // The existing pre-combined fallback already includes both tinted lenses. Only composite when a lens actually breaks.
 if(firefoxPulse||mobileEffects)return;
 if(!portrait.complete||!portrait.naturalWidth||!lensOverlay.complete||!lensOverlay.naturalWidth)return;
 if(!compositeCtx)compositeCtx=composite.getContext('2d');
 const w=composite.width,h=composite.height;compositeCtx.clearRect(0,0,w,h);
 compositeCtx.filter='brightness(1.10) contrast(1.10)';compositeCtx.drawImage(portrait,0,0,w,h);compositeCtx.filter='none';
 for(let i=0;i<2;i++)if(!states[i].broken)compositeCtx.drawImage(lensOverlay,i*lensOverlay.naturalWidth/2,0,lensOverlay.naturalWidth/2,lensOverlay.naturalHeight,i*w/2,0,w/2,h);
 composite.parentElement.classList.add('composited');composite.dispatchEvent(new Event('portraitupdated'));
}
const reliablePortrait=firefoxPulse||mobileEffects;
const fallbackPortrait=document.querySelector('.portrait-fallback');
let lensLayersReady=false,showBrokenPortrait=false;
const imageReady=img=>img.complete&&img.naturalWidth>0;
function refreshReliablePortrait(){
 if(!reliablePortrait)return;
 const combinedReady=imageReady(fallbackPortrait);
 const useLayers=(!combinedReady&&imageReady(portrait))||(showBrokenPortrait&&lensLayersReady);
 // Keep a decoded image in the scene. Avoid SVG filters on these browsers:
 // a failed GPU filter surface can make an otherwise decoded image invisible.
 fallbackPortrait.style.filter='none';
 portrait.style.filter='brightness(1.10) contrast(1.10)';
 composite.style.display='none';
 fallbackPortrait.style.visibility=useLayers?'hidden':'visible';
 portrait.style.visibility=useLayers?'visible':'hidden';
 lensOverlay.style.visibility=useLayers&&imageReady(lensOverlay)?'visible':'hidden';
 reflection.style.visibility=combinedReady||useLayers?'visible':'hidden';
}
if(reliablePortrait){
 composite.parentElement.classList.remove('composited');
 for(const img of [fallbackPortrait,portrait,lensOverlay]){
  img.addEventListener('load',refreshReliablePortrait);
  img.addEventListener('error',refreshReliablePortrait);
 }
 const decodeImage=async img=>{
  if(img.decode){try{await img.decode()}catch(e){return false}}
  else if(!img.complete)await new Promise(r=>{img.addEventListener('load',r,{once:true});img.addEventListener('error',r,{once:true})});
  return imageReady(img);
 };
 Promise.all([decodeImage(portrait),decodeImage(lensOverlay)]).then(results=>{
  lensLayersReady=results.every(Boolean);refreshReliablePortrait();
 });
 refreshReliablePortrait();
 window.addEventListener('pageshow',refreshReliablePortrait);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshReliablePortrait()});
}else{
 portrait.addEventListener('load',composePortrait);lensOverlay.addEventListener('load',composePortrait);composePortrait();
}

const glassHits=new WeakSet();
function initGlass(){
if(!bc)bc=breakCanvas.getContext('2d');
const hitMask=document.createElement('canvas');hitMask.width=W;hitMask.height=H;const hc=hitMask.getContext('2d',{willReadFrequently:true});
const bufferScale=mobileEffects?1:2;
const cracks=firefoxPulse?null:document.createElement('canvas');if(cracks){cracks.width=W*bufferScale;cracks.height=H*bufferScale;}const cc=firefoxPulse?bc:cracks.getContext('2d');bc.scale(bufferScale,bufferScale);if(!firefoxPulse)cc.scale(bufferScale,bufferScale);
const shardGlass=firefoxPulse?null:document.createElement('canvas');if(shardGlass){shardGlass.width=W*bufferScale;shardGlass.height=H*bufferScale;}const sg=shardGlass?.getContext('2d');
let hitAlpha=null;
let maskReady=false,breakFrame=0,audioCtx;
function prepareMask(){hc.clearRect(0,0,W,H);hc.drawImage(lensOverlay,0,0,W,H);if(firefoxPulse)hitAlpha=hc.getImageData(0,0,W,H).data;else{sg.clearRect(0,0,W*bufferScale,H*bufferScale);sg.drawImage(lensOverlay,0,0,W*bufferScale,H*bufferScale);sg.globalCompositeOperation='source-in';sg.fillStyle='rgba(146,40,51,.33)';sg.fillRect(0,0,W*bufferScale,H*bufferScale);sg.globalCompositeOperation='source-over';}maskReady=true;}
if(lensOverlay.complete&&lensOverlay.naturalWidth)prepareMask();else lensOverlay.addEventListener('load',prepareMask,{once:true});
const glassRecording=new Audio(effectAsset('glass-break-trimmed.wav'));glassRecording.preload='auto';glassRecording.volume=.324;
let glassBuffer=null;
try{
 const AC=window.AudioContext||window.webkitAudioContext;
 if(AC){audioCtx=new AC({latencyHint:'interactive'});
 fetch(effectAsset('glass-break-trimmed.wav')).then(r=>{if(!r.ok)throw Error('Audio unavailable');return r.arrayBuffer()}).then(b=>audioCtx.decodeAudioData(b)).then(b=>{glassBuffer=b}).catch(()=>{});
 const unlock=()=>{if(audioCtx.state==='suspended')audioCtx.resume().catch(()=>{});};
 window.addEventListener('pointerdown',unlock,{capture:true});window.addEventListener('keydown',unlock,{capture:true});
 }
}catch(e){}
function glassSound(){
 if(glassBuffer&&audioCtx&&audioCtx.state==='running'){
 const source=audioCtx.createBufferSource(),gain=audioCtx.createGain();source.buffer=glassBuffer;gain.gain.value=.324;source.connect(gain).connect(audioCtx.destination);source.start();return;
 }
 glassRecording.currentTime=0;glassRecording.play().catch(()=>{});
}
function hideBroken(){const clip=states[0].broken?(states[1].broken?'inset(0 100% 0 0)':'inset(0 0 0 50%)'):(states[1].broken?'inset(0 50% 0 0)':'none');lensOverlay.style.clipPath=clip;reflection.style.clipPath=clip;if(firefoxPulse){showBrokenPortrait=true;refreshReliablePortrait();}else composePortrait();}
function addCrack(st,x,y){
 const angle=Math.random()*Math.PI*2;
 for(let k=0;k<2;k++){
 let a=angle+k*Math.PI*.72,pts=[[x,y]],px=x,py=y;
 for(let j=0;j<5;j++){a+=(Math.random()-.5)*.65;px+=Math.cos(a)*(8+Math.random()*10);py+=Math.sin(a)*(8+Math.random()*10);pts.push([px,py]);}
 st.lines.push({pts,width:.48+Math.random()*.15});
 }
}
function cutCell(poly,a,b){
 const nx=b[0]-a[0],ny=b[1]-a[1],m=(b[0]*b[0]+b[1]*b[1]-a[0]*a[0]-a[1]*a[1])/2;
 const out=[];for(let j=0;j<poly.length;j++){const p=poly[j],q=poly[(j+1)%poly.length],d=p[0]*nx+p[1]*ny-m,e=q[0]*nx+q[1]*ny-m;
 if(d<=0)out.push(p);if((d<=0)!=(e<=0)){const t=d/(d-e);out.push([p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t]);}}return out;
}
function shatter(i,x,y){
 const st=states[i];st.broken=true;st.lines=[];hideBroken();glassSound();
 if(!reduced.matches&&!firefoxPulse){
 const [cx,cy]=lensCenters[i],seeds=[];
 const rows=mobileEffects?3:5,cols=mobileEffects?5:7;for(let row=0;row<rows;row++)for(let col=0;col<cols;col++)seeds.push([cx-60+col*120/(cols-1)+(Math.random()-.5)*17,cy-42+row*84/(rows-1)+(Math.random()-.5)*16]);
 for(const a of seeds){let poly=[[cx-75,cy-58],[cx+75,cy-58],[cx+75,cy+58],[cx-75,cy+58]];
 for(const b of seeds)if(a!==b&&poly.length)poly=cutCell(poly,a,b);
 if(poly.length<3)continue;
 const mx=poly.reduce((n,p)=>n+p[0],0)/poly.length,my=poly.reduce((n,p)=>n+p[1],0)/poly.length;
 st.shards.push({poly,mx,my,vx:(Math.random()-.5)*16,vy:12+Math.random()*30,rot:(Math.random()-.5)*1.6,start:performance.now()+Math.random()*70});
 }
 }
}
// Pre-rasterized transparent shard sprites: no canvas copies or readbacks at impact.
const shardTiles=[[[397,345,32,38,0,0],[419,345,33,30,66,0],[446,345,29,33,134,0],[461,345,32,32,194,0],[362,367,34,25,260,0],[383,374,32,25,330,0],[409,366,23,27,396,0],[426,366,29,27,444,0],[448,372,29,32,504,0],[465,373,27,23,564,0],[481,372,27,28,620,0],[362,389,31,28,676,0],[389,394,28,24,740,0],[410,390,22,27,798,0],[429,387,25,29,844,0],[444,397,31,28,896,0],[469,391,28,23,960,0],[490,378,24,32,0,78],[382,412,27,27,50,78],[402,412,23,31,106,78],[420,411,27,30,154,78],[442,414,29,30,210,78],[466,409,27,27,270,78],[410,431,28,32,326,78],[425,436,32,27,384,78],[452,434,27,29,450,78],[465,430,28,33,506,78]],[[555,342,27,36,564,78],[571,342,26,34,620,78],[592,342,31,28,674,78],[617,342,27,37,738,78],[514,367,32,29,794,78],[538,362,28,30,860,78],[553,374,33,24,918,78],[578,364,29,28,0,154],[601,360,19,34,60,154],[614,360,25,35,100,154],[632,370,34,26,152,154],[531,385,27,25,222,154],[551,393,32,28,278,154],[580,387,37,25,344,154],[590,395,27,24,420,154],[614,388,32,34,476,154],[638,387,28,29,542,154],[514,402,32,31,600,154],[535,406,29,29,666,154],[559,413,29,35,726,154],[572,402,26,30,786,154],[591,415,28,20,840,154],[609,398,28,33,898,154],[550,426,34,34,0,226],[579,425,27,32,70,226],[581,432,34,28,126,226],[608,428,31,32,196,226]]];
const shardAtlas=firefoxPulse?new Image():null;
if(shardAtlas){shardAtlas.src=effectAsset('firefox-glass-shards.png');shardAtlas.decode?.().catch(()=>{});}
function animateFirefoxShards(i){
 const layer=breakCanvas.parentElement,rect=breakCanvas.getBoundingClientRect();
 const scaleX=rect.width/W,scaleY=rect.height/H;
 const wrapper=document.createElement('div');Object.assign(wrapper.style,{position:'absolute',left:breakCanvas.offsetLeft+'px',top:breakCanvas.offsetTop+'px',width:breakCanvas.offsetWidth+'px',height:breakCanvas.offsetHeight+'px',pointerEvents:'none',zIndex:'5'});
 const animations=[];
 for(const [x,y,w,h,ax,ay] of shardTiles[i]){
 const sprite=document.createElement('div');
 Object.assign(sprite.style,{position:'absolute',left:x/W*100+'%',top:y/H*100+'%',width:w/W*100+'%',height:h/H*100+'%',pointerEvents:'none',backgroundImage:'url("'+effectAsset('firefox-glass-shards.png')+'")',backgroundRepeat:'no-repeat',backgroundSize:1024/(w*2)*100+'% '+1024/(h*2)*100+'%',backgroundPosition:(ax/(1024-w*2)*100)+'% '+(ay/(1024-h*2)*100)+'%',transformOrigin:'center'});
 wrapper.append(sprite);
 const vx=(Math.random()-.5)*16,vy=12+Math.random()*30,rot=(Math.random()-.5)*1.6;
 const frames=Array.from({length:8},(_,j)=>{const t=1.3*j/7;return {offset:j/7,transform:'translate('+vx*t*scaleX+'px,'+(vy*t+330*t*t)*scaleY+'px) rotate('+rot*t+'rad)',opacity:1-Math.max(0,(t-.9)/.4)};});
 animations.push({sprite,frames,delay:Math.random()*70});
 }
 layer.append(wrapper);
 for(const a of animations)a.sprite.animate(a.frames,{duration:1300,delay:a.delay,fill:'both'});
 setTimeout(()=>wrapper.remove(),1450);
}

function drawBreak(now){
 breakFrame=0;bc.clearRect(0,0,W,H);if(!firefoxPulse)cc.clearRect(0,0,W,H);
 for(const st of states){if(st.broken)continue;for(const line of st.lines){
 const {pts,width}=line;function trace(dx,dy){cc.beginPath();pts.forEach(([x,y],i)=>i?cc.lineTo(x+dx,y+dy):cc.moveTo(x+dx,y+dy));}
 cc.lineJoin='round';cc.lineCap='round';trace(.24,.30);cc.strokeStyle='rgba(12,9,9,.42)';cc.lineWidth=width+.25;cc.stroke();
 trace(-.14,-.18);cc.strokeStyle='rgba(255,240,232,.28)';cc.lineWidth=width;cc.stroke();
 }}
 cc.globalCompositeOperation='destination-in';cc.drawImage(lensOverlay,0,0,W,H);cc.globalCompositeOperation='source-over';if(firefoxPulse)return;bc.drawImage(cracks,0,0,W,H);
 let moving=false;
 for(const st of states){st.shards=st.shards.filter(q=>now-q.start<1300);for(const q of st.shards){moving=true;const t=Math.max(0,(now-q.start)/1000);bc.save();bc.globalAlpha=1-Math.max(0,(t-.9)/.4);bc.translate(q.mx+q.vx*t,q.my+q.vy*t+330*t*t);bc.rotate(q.rot*t);bc.translate(-q.mx,-q.my);bc.beginPath();q.poly.forEach(([x,y],i)=>i?bc.lineTo(x,y):bc.moveTo(x,y));bc.closePath();bc.clip();bc.drawImage(shardGlass,0,0,W,H);
 const glint=bc.createLinearGradient(q.mx-12,q.my-15,q.mx+15,q.my+12);
 glint.addColorStop(0,'rgba(255,225,230,.28)');glint.addColorStop(.22,'rgba(255,220,225,.10)');glint.addColorStop(.48,'rgba(255,218,225,0)');glint.addColorStop(.72,'rgba(55,5,15,.10)');glint.addColorStop(1,'rgba(255,220,225,.18)');
 bc.globalCompositeOperation='source-atop';bc.fillStyle=glint;bc.fillRect(q.mx-50,q.my-50,100,100);bc.strokeStyle='rgba(255,218,225,.31)';bc.lineWidth=.65;bc.stroke();bc.restore();}}
 if(moving)breakFrame=requestAnimationFrame(drawBreak);
}
site.addEventListener('pointerdown',e=>{
 if((firefoxPulse&&!lensLayersReady)||!maskReady||panel.classList.contains('open')||e.target.closest('button,a,.glass-menu,.frame-brand'))return;
 const r=portrait.getBoundingClientRect(),x=(e.clientX-r.left)/r.width*W,y=(e.clientY-r.top)/r.height*H;
 if(x<0||x>=W||y<0||y>=H||(firefoxPulse?hitAlpha?.[(Math.floor(y)*W+Math.floor(x))*4+3]||0:hc.getImageData(Math.floor(x),Math.floor(y),1,1).data[3])<96)return;
 const i=x<W/2?0:1,st=states[i];if(st.broken)return;
 glassHits.add(e);
 st.hits++;if(st.hits>=6){shatter(i,x,y);if(firefoxPulse)animateFirefoxShards(i);}else addCrack(st,x,y);
 if(!breakFrame)breakFrame=requestAnimationFrame(drawBreak);
},firefoxPulse);

}
if(!mobileEffects){
 if(firefoxPulse&&document.documentElement.classList.contains('intro-wait')){
  const root=document.documentElement;const watch=new MutationObserver(()=>{if(!root.classList.contains('intro-wait')&&!root.classList.contains('intro-play')){watch.disconnect();setTimeout(initGlass,0);}});watch.observe(root,{attributes:true,attributeFilter:['class']});
 }else initGlass();
}
if(firefoxPulse){
 canvas.style.display='none';
 const portraitGroup=document.querySelector('.portrait-exposure'),grain=site.querySelector('.grain');
 let lastClick=-Infinity,shakes=[];
 function blocked(e){
 const b=site.getBoundingClientRect(),f=parseFloat(getComputedStyle(site).getPropertyValue('--frame'))||12;
 const x=e.clientX,y=e.clientY;
 if(x<b.left+f||x>=b.right-f||y<b.top+f||y>=b.bottom-f)return true;
 if(e.target.closest('button,a,.glass-menu,.frame-brand'))return true;
 const r=site.querySelector('.frame-brand').getBoundingClientRect(),c=parseFloat(getComputedStyle(site.querySelector('.frame-brand'),'::after').width)||27;
 // The two curved joins between the logo inset and the outer frame.
 if(x>=r.right&&x<r.right+c&&y>=r.top+f&&y<r.top+f+c&&Math.hypot(x-r.right-c,y-r.top-f-c)>=c-1)return true;
 if(y>=r.bottom&&y<r.bottom+c&&x>=r.left+f&&x<r.left+f+c&&Math.hypot(x-r.left-f-c,y-r.bottom-c)>=c-1)return true;
 return false;
 }

 const offsets=[[0,0,0],[-2,.8,.09],[1.6,-1.2,.26],[-1.2,.6,.44],[.6,-.4,.65],[-.2,.12,.83],[0,0,1]];
 site.addEventListener('pointerdown',e=>{
 if(glassHits.has(e)||blocked(e)||panel.classList.contains('open')||performance.now()-lastClick<1200||!window.VidrataBackdrop)return;
 lastClick=performance.now();
 window.VidrataBackdrop.pulse(e.clientX,e.clientY,Math.max(7,portrait.getBoundingClientRect().width*.015));
 shakes.forEach(a=>a.cancel());
 shakes=[portraitGroup,grain].map((el,i)=>el.animate(offsets.map(([x,y,offset])=>({transform:'translate('+x*(i?.5:1)+'px,'+y*(i?.5:1)+'px)',offset})),{duration:420,easing:'linear'}));
 });
 new MutationObserver(()=>{if(panel.classList.contains('open'))window.VidrataBackdrop?.cancel()}).observe(panel,{attributes:true,attributeFilter:['class']});
}else{
const gl=mobileEffects?null:canvas.getContext('webgl',{alpha:true,premultipliedAlpha:false,antialias:false});
if(!mobileEffects&&!gl)console.warn('VIDRATA: WebGL unavailable for desktop pulse effects');
if(gl){
 const vertex=`attribute vec2 pos;void main(){gl_Position=vec4(pos,0.,1.);}`;
 let fragment=`precision highp float;
 uniform vec2 resolution;uniform vec4 rect;uniform sampler2D photo;uniform sampler2D backdrop;uniform sampler2D inkLight;uniform sampler2D lensMask;uniform vec2 lensGlint;uniform vec2 lensBroken;uniform vec4 bgRect;
 uniform vec3 drops[6];uniform float time;uniform float power;uniform vec4 pulses[6];
 float field(vec2 p){
   float f=0.;
   for(int i=0;i<6;i++){vec2 d=p-drops[i].xy;float radius=drops[i].z;f+=radius*radius/(dot(d,d)+22.);}
   return f;
 }
 vec4 subjectAt(vec2 p){
 vec2 uv=(p-rect.xy)/rect.zw;
 if(uv.x<0.||uv.y<0.||uv.x>1.||uv.y>1.)return vec4(0.);
 vec4 sampleColor=texture2D(photo,uv);
 // Match the soft inward feather in the displayed portrait, never blur its RGB.
 vec2 px=vec2(1.0/2048.0,1.0/1365.0);
 float edge=sampleColor.a;
 for(int j=-2;j<=2;j++){for(int i=-2;i<=2;i++){edge=min(edge,texture2D(photo,uv+vec2(float(i),float(j))*px*1.25).a);}}
 sampleColor.a*=smoothstep(0.,.92,edge);
 
 
 
 vec4 tint=texture2D(lensMask,uv);tint.a*=1.-(uv.x<.5?lensBroken.x:lensBroken.y);
 
 float glint=1.-smoothstep(0.,.06,abs(uv.x+.25*(uv.y-.5)-lensGlint.x));
 sampleColor.rgb=mix(sampleColor.rgb,vec3(1.,.88,.82),.18*glint*lensGlint.y*tint.a);
 return sampleColor;
 }
 vec3 backgroundAt(vec2 p){
 vec3 bg=texture2D(backdrop,clamp((p-bgRect.xy)/bgRect.zw,0.,1.)).rgb;
 vec4 ink=texture2D(inkLight,clamp(p/resolution,0.,1.));
 bg=mix(bg,1.-(1.-bg)*(1.-ink.rgb),ink.a);
 return bg;
 }
 vec3 sceneAt(vec2 p){
 vec4 fg=subjectAt(p);
 return mix(backgroundAt(p),fg.rgb,fg.a);
 }
 void main(){
 vec2 p=vec2(gl_FragCoord.x,resolution.y-gl_FragCoord.y);
 vec2 uv=(p-rect.xy)/rect.zw;
 vec4 orig=subjectAt(p);
 float f=field(p);float wave=.075*sin(p.x*.026+p.y*.017+time*1.8)+.035*sin(p.y*.058-p.x*.025-time*2.);
 f+=wave*min(f,1.);
 float inside=smoothstep(.93,1.02,f);
 float bandWidth=max(7.,rect.z*.015);
 float pulseBand=0.;float pulseRim=0.;vec2 displacement=vec2(0.);
 for(int k=0;k<6;k++){
   vec4 pulse=pulses[k];
   vec2 delta=p-pulse.xy;
   float wavePosition=(length(delta)-pulse.z)/bandWidth;
   float band=exp(-wavePosition*wavePosition*1.6)*pulse.w;
   float edge=exp(-pow((wavePosition+.65)*3.2,2.))*pulse.w;
   pulseBand+=band;pulseRim+=edge;
   displacement+=normalize(delta+vec2(.0001))*sin(wavePosition*2.0)*band*.105;
 }
 pulseBand=clamp(pulseBand,0.,1.);pulseRim=clamp(pulseRim,0.,1.);
  float rim=smoothstep(.83,.94,f)*(1.-smoothstep(1.08,1.34,f));
 if(inside+rim+pulseBand+pulseRim<.001){gl_FragColor=vec4(0.);return;}
 vec2 grad=vec2(field(p+vec2(2.,0.))-field(p-vec2(2.,0.)),field(p+vec2(0.,2.))-field(p-vec2(0.,2.)));
 vec2 normal=grad/max(length(grad),.0025);
 // Clear liquid glass: bend the existing photograph instead of inverting it.
 float thickness=smoothstep(.93,2.4,f);
 float bevel=exp(-pow((f-1.08)*2.8,2.));
 vec2 refractUV=uv+normal*(.028*bevel+.013*thickness*smoothstep(.0025,.018,length(grad)))*inside;
 vec3 px=sceneAt(rect.xy+refractUV*rect.zw);
 float fresnel=pow(clamp(bevel,0.,1.),1.4);
 float topReflection=pow(max(0.,dot(normal,normalize(vec2(-.65,-1.)))),5.);
 float bottomReflection=pow(max(0.,dot(normal,normalize(vec2(.75,1.)))),7.);
 vec3 glass=px*.96+vec3(.025);
 glass=mix(glass,vec3(.86),fresnel*(.10+.48*topReflection));
 glass=mix(glass,vec3(.06),fresnel*.24*bottomReflection);
 float glint=pow(max(0.,dot(normal,normalize(vec2(-.72,-.89)))),18.);
 vec3 color=mix(glass,vec3(.97),rim*(.12+.48*glint));
 vec2 pulseUV=uv+clamp(displacement,vec2(-.085),vec2(.085));
 vec3 pulsePx=backgroundAt(rect.xy+pulseUV*rect.zw);
 vec3 pulseColor=mix(pulsePx,vec3(.83),clamp(pulseRim*.16,0.,1.));
 float hoverAlpha=max(inside,rim*.95)*power;
 float pulseAlpha=smoothstep(.015,.30,pulseBand);
 
  float combined=hoverAlpha+pulseAlpha*(1.-hoverAlpha);
 color=(color*hoverAlpha+pulseColor*pulseAlpha*(1.-hoverAlpha))/max(combined,.0001);
 gl_FragColor=vec4(color,combined);
 }`;
 // Firefox-only: preserve the active pulse, omit the retired cursor and portrait sampling.
 if(firefoxPulse)fragment=`precision highp float;
 uniform vec2 resolution;uniform vec4 rect,bgRect;
 uniform sampler2D backdrop,inkLight;uniform vec4 pulses[6];
 vec3 backgroundAt(vec2 p){
 vec3 bg=texture2D(backdrop,clamp((p-bgRect.xy)/bgRect.zw,0.,1.)).rgb;
 vec4 ink=texture2D(inkLight,clamp(p/resolution,0.,1.));
 bg=mix(bg,1.-(1.-bg)*(1.-ink.rgb),ink.a);
 return bg;
 }
 void main(){
 vec2 p=vec2(gl_FragCoord.x,resolution.y-gl_FragCoord.y);
 vec2 uv=(p-rect.xy)/rect.zw;
 float bandWidth=max(7.,rect.z*.015);
 float pulseBand=0.;float pulseRim=0.;vec2 displacement=vec2(0.);
 for(int k=0;k<6;k++){
   vec4 pulse=pulses[k];
   if(pulse.w<=0.)continue;
   vec2 delta=p-pulse.xy;
   float wavePosition=(length(delta)-pulse.z)/bandWidth;
   float band=exp(-wavePosition*wavePosition*1.6)*pulse.w;
   float rimDistance=(wavePosition+.65)*3.2;
   float edge=exp(-rimDistance*rimDistance)*pulse.w;
   pulseBand+=band;pulseRim+=edge;
   displacement+=normalize(delta+vec2(.0001))*sin(wavePosition*2.0)*band*.105;
 }
 pulseBand=clamp(pulseBand,0.,1.);pulseRim=clamp(pulseRim,0.,1.);
 if(pulseBand+pulseRim<.001){gl_FragColor=vec4(0.);return;}
 vec2 pulseUV=uv+clamp(displacement,vec2(-.085),vec2(.085));
 vec3 pulsePx=backgroundAt(rect.xy+pulseUV*rect.zw);
 vec3 pulseColor=mix(pulsePx,vec3(.83),clamp(pulseRim*.16,0.,1.));
 float pulseAlpha=smoothstep(.015,.30,pulseBand);
 gl_FragColor=vec4(pulseColor*pulseAlpha/max(pulseAlpha,.0001),pulseAlpha);
 }`;

 if(mobileEffects){
  // The cursor blob was retired: remove its unused per-pixel branch on touch devices.
  fragment=fragment.replace('for(int j=-2;j<=2;j++){for(int i=-2;i<=2;i++){edge=min(edge,texture2D(photo,uv+vec2(float(i),float(j))*px*1.25).a);}}','edge=min(edge,texture2D(photo,uv+vec2(px.x,0.)).a);edge=min(edge,texture2D(photo,uv-vec2(px.x,0.)).a);edge=min(edge,texture2D(photo,uv+vec2(0.,px.y)).a);edge=min(edge,texture2D(photo,uv-vec2(0.,px.y)).a);');
  fragment=fragment.replace(/  float rim=smoothstep[\s\S]*?gl_FragColor=vec4\(color,combined\);/, `if(pulseBand+pulseRim<.001){gl_FragColor=vec4(0.);return;}
  vec2 pulseUV=uv+clamp(displacement,vec2(-.085),vec2(.085));
  vec3 pulsePx=backgroundAt(rect.xy+pulseUV*rect.zw);
  vec3 pulseColor=mix(pulsePx,vec3(.83),clamp(pulseRim*.16,0.,1.));
  gl_FragColor=vec4(pulseColor,smoothstep(.015,.30,pulseBand));`);
 }
 function shader(type,source){const sh=gl.createShader(type);gl.shaderSource(sh,source);gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));return sh}
 try{
 const program=gl.createProgram();gl.attachShader(program,shader(gl.VERTEX_SHADER,vertex));gl.attachShader(program,shader(gl.FRAGMENT_SHADER,fragment));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));gl.useProgram(program);
 const buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);const loc=gl.getAttribLocation(program,'pos');gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,2,gl.FLOAT,false,0,0);
 const uniforms={};['resolution','rect','photo','drops[0]','time','power','pulses[0]','backdrop','bgRect','lensMask','lensGlint','lensBroken','inkLight'].forEach(n=>uniforms[n]=gl.getUniformLocation(program,n));
 const tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
 // Upload the exact user-supplied RGBA lens layer.
 const lensTex=gl.createTexture();gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,lensTex);
 for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);
 for(const k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.LINEAR);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4));gl.uniform1i(uniforms.lensMask,2);gl.activeTexture(gl.TEXTURE0);
 const lensImage=document.querySelector('.lens-tint');
 function uploadLens(){gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,lensTex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,lensImage);gl.activeTexture(gl.TEXTURE0);}
 if(!firefoxPulse){if(lensImage.complete&&lensImage.naturalWidth)uploadLens();else lensImage.addEventListener('load',uploadLens,{once:true});}
 const bgImage=new Image();const bgTex=gl.createTexture();
 let bgReady=false,photoReady=false,ready=false;
 function uploadBg(){gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,bgTex);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,bgImage);gl.uniform1i(uniforms.backdrop,1);gl.activeTexture(gl.TEXTURE0);bgReady=true;ready=photoReady&&bgReady;if(ready)requestAnimationFrame(()=>wake());}
 bgImage.onload=uploadBg;bgImage.src=effectAsset('gradient-red-initial.jpg');
 function upload(){if(!firefoxPulse){gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,tex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,composite);}photoReady=true;ready=photoReady&&bgReady;if(ready)requestAnimationFrame(()=>wake());}
 composite.addEventListener('portraitupdated',upload);if(composite.parentElement.classList.contains('composited'))upload();
 const portraitGroup=document.querySelector('.portrait-exposure');
 let frame=0,pulseStates=[],lastClick=-Infinity;
 const ink=site.querySelector('.pulse-ink');
 const lightCanvas=document.createElement('canvas');ink.append(lightCanvas);
 const lightCtx=lightCanvas.getContext('2d');
 const scratch=document.createElement('canvas'),sc=scratch.getContext('2d');
 const inkTex=gl.createTexture();gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,inkTex);
 for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);
 for(const k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.LINEAR);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4));
 gl.uniform1i(uniforms.inkLight,3);gl.activeTexture(gl.TEXTURE0);
 const songTitles=["МИНАЛИ", "BANDOLERO", "БЕЛЯ", "MOVIE", "PICK UP THE PHONE", "LEGACY", "КЪСИ ДЪЛГИ", "В.О.М.У.", "ВАДЯ ЛЕВ", "САМОЛЕТЕН РЕЖИМ", "GTA", "LEGATO", "MONEY $$$", "ДОБРИ", "WOW", "IG МОДЕЛИ", "СМЕТКАТА"];
 let inkIndex=0;
 const glyphCache=new Map();
 function titleGlyph(title,color){
   const key=title+'|'+color;
   if(glyphCache.has(key))return glyphCache.get(key);
   const tmp=document.createElement('canvas'),ctx=tmp.getContext('2d',{willReadFrequently:true});
   const glyphScale=mobileEffects?.5:1;const font='italic 900 '+240*glyphScale+'px Arial';
   ctx.font=font;
   tmp.width=Math.ceil(ctx.measureText(title).width)+160*glyphScale;tmp.height=400*glyphScale;
   ctx.font=font;ctx.textBaseline='alphabetic';ctx.fillStyle=color;
   ctx.fillText(title,80*glyphScale,300*glyphScale);
   const w=tmp.width,h=tmp.height,data=ctx.getImageData(0,0,w,h).data;
   let l=w,t=h,r=-1,b=-1;
   for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(data[(y*w+x)*4+3]>8){
     l=Math.min(l,x);t=Math.min(t,y);r=Math.max(r,x);b=Math.max(b,y);
   }
   const glyph=document.createElement('canvas');
   glyph.width=Math.max(1,r-l+1);glyph.height=Math.max(1,b-t+1);
   if(r>=l&&b>=t)glyph.getContext('2d').drawImage(tmp,l,t,glyph.width,glyph.height,0,0,glyph.width,glyph.height);
   // Normalize against the uppercase cap line, not the title's descenders.
   const capHeight=ctx.measureText('H').actualBoundingBoxAscent;
   const result={image:glyph,top:t,baseline:300*glyphScale,capHeight};
   if(mobileEffects&&glyphCache.size>=8)glyphCache.delete(glyphCache.keys().next().value);glyphCache.set(key,result);return result;
 }

 function paintLight(now,b,r){
   const w=Math.max(1,Math.round(b.width)),h=Math.max(1,Math.round(b.height));
   const inkScale=mobileEffects?(mobileQuality?.75:.5):1;const iw=Math.max(1,Math.round(w*inkScale)),ih=Math.max(1,Math.round(h*inkScale));
   if(lightCanvas.width!==iw||lightCanvas.height!==ih){lightCanvas.width=scratch.width=iw;lightCanvas.height=scratch.height=ih;}
   lightCtx.setTransform(iw/w,0,0,ih/h,0,0);sc.setTransform(iw/w,0,0,ih/h,0,0);
   lightCtx.clearRect(0,0,w,h);
   const band=Math.max(7,r.width*.015);
   for(const q of pulseStates){
     if(!q.title)continue;
     const age=now-q.start,progress=Math.max(0,age/1450);
     const distance=Math.max(Math.hypot(q.x,q.y),Math.hypot(w-q.x,q.y),Math.hypot(q.x,h-q.y),Math.hypot(w-q.x,h-q.y))+100;
     const radius=distance*progress;
     const strength=Math.max(0,Math.min(1,(1950-age)/350));
     const linger=distance/1450*500/band;
     const width=Math.max(1,w-80),height=h*.78;
     const x=(w-width)/2,y=(h-height)/2;
     function expose(blur,color,glow,stops,extent){
       sc.clearRect(0,0,w,h);
       sc.globalCompositeOperation='source-over';
       sc.shadowColor='#ff9496';sc.shadowBlur=glow;sc.filter='blur('+blur+'px)';
       const glyph=titleGlyph(q.title,color);
       const verticalScale=height/Math.max(1,glyph.capHeight);
       const top=y+(glyph.top-(glyph.baseline-glyph.capHeight))*verticalScale;
       sc.drawImage(glyph.image,x,top,width,glyph.image.height*verticalScale);
       sc.shadowBlur=0;sc.filter='none';
       sc.globalCompositeOperation='destination-in';
       const outer=Math.max(1,radius+band*extent);
       const g=sc.createRadialGradient(q.x,q.y,0,q.x,q.y,outer);
       g.addColorStop(0,'transparent');
       for(const [offset,alpha] of stops)g.addColorStop(Math.max(0,Math.min(1,(radius+offset*band)/outer)),'rgba(0,0,0,'+alpha*strength+')');
       sc.fillStyle=g;sc.fillRect(0,0,w,h);sc.globalCompositeOperation='source-over';
       lightCtx.drawImage(scratch,0,0,w,h);
     }
     // Diffuse afterglow lingers just behind the moving bright glass rim.
     const spill=20/band;
     expose(9,'#e6a0a1',24,[[-5.5-spill-linger,0],[-4-spill-linger*.70,.07],[-2.5-linger*.45,.18],[-1.2,.28],[0,.32],[1.6,.14],[3.6+spill,0]],3.6+spill);
     // A gently softened, high-energy highlight follows the actual ripple.
     expose(1.25,'#ffc8c3',19,[[-2.4-spill-linger*.7,0],[-1.4-linger*.40,.12],[-.65,.47],[0,.94],[.65,.47],[1.2,.17],[2.2,.06],[3.6+spill,0]],3.6+spill);
   }
   gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,inkTex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,lightCanvas);gl.activeTexture(gl.TEXTURE0);
 }
 let lastPulseRender=-Infinity,lastMorphVersion=-1,slowPulseFrames=0;
 function render(now){
 frame=0;if(!ready)return;
 if(mobileEffects&&now-lastPulseRender<(mobileQuality?32:40)){frame=requestAnimationFrame(render);return;}
 if(mobileEffects&&now-lastPulseRender>80&&now-lastPulseRender<200){if(++slowPulseFrames>=5)mobileQuality=0;}else slowPulseFrames=Math.max(0,slowPulseFrames-1);lastPulseRender=now;
 const b=canvas.getBoundingClientRect(),dpr=Math.min(devicePixelRatio||1,1.5,1920/Math.max(1,b.width),1080/Math.max(1,b.height));
 const impactAge=Number.isFinite(lastClick)?Math.max(0,now-lastClick):420;
 const kick=impactAge<420?Math.exp(-impactAge/115):0;
 const sx=kick>0?kick*(5*Math.cos(impactAge*.055)-2*Math.sin(impactAge*.031)):0;
 const sy=kick>0?kick*2.8*Math.sin(impactAge*.068):0;
 
 const offsets=[[0,0,0],[-2,.8,.09],[1.6,-1.2,.26],[-1.2,.6,.44],[.6,-.4,.65],[-.2,.12,.83],[0,0,1]];
 const tShake=Math.min(1,impactAge/420);let dx=0,dy=0;
 if(!reduced.matches&&tShake<1){for(let j=1;j<offsets.length;j++){if(tShake<=offsets[j][2]){const a=offsets[j-1],b=offsets[j],v=(tShake-a[2])/(b[2]-a[2]);dx=a[0]+(b[0]-a[0])*v;dy=a[1]+(b[1]-a[1])*v;break;}}}
 portraitGroup.style.transform=dx||dy?'translate('+dx+'px,'+dy+'px)':'';
 site.querySelector('.grain').style.transform=dx||dy?'translate('+dx*.5+'px,'+dy*.5+'px) scale('+(1+Math.abs(dx)*.001)+')':'';
 const r=composite.getBoundingClientRect();
 const w=Math.max(1,Math.round(b.width*dpr)),h=Math.max(1,Math.round(b.height*dpr));
 if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;gl.viewport(0,0,w,h)}
 const values=new Float32Array(18);
 const opacity=0;
 if(morphReady&&((!mobileEffects&&!firefoxPulse)||lastMorphVersion!==morphVersion)){lastMorphVersion=morphVersion;gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,bgTex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,morphCanvas);gl.activeTexture(gl.TEXTURE0);}
 const gr=site.querySelector(".grain").getBoundingClientRect();
 const cover=Math.max(gr.width/bgImage.naturalWidth,gr.height/bgImage.naturalHeight);
 const bw=bgImage.naturalWidth*cover,bh=bgImage.naturalHeight*cover;
 gl.uniform4f(uniforms.bgRect,(gr.left-b.left+(gr.width-bw)*.5)*dpr,(gr.top-b.top+(gr.height-bh)*.5)*dpr,bw*dpr,bh*dpr);
 gl.uniform2f(uniforms.resolution,w,h);gl.uniform4f(uniforms.rect,(r.left-b.left)*dpr,(r.top-b.top)*dpr,r.width*dpr,r.height*dpr);gl.uniform3fv(uniforms['drops[0]'],values);gl.uniform1f(uniforms.time,now*.001);gl.uniform2f(uniforms.lensGlint,glintCenter,glintAlpha);gl.uniform2f(uniforms.lensBroken,+states[0].broken,+states[1].broken);gl.uniform1f(uniforms.power,opacity);
 pulseStates=pulseStates.filter(q=>now-q.start<1950&&!panel.classList.contains('open'));
 paintLight(now,b,r);
 const pulseValues=new Float32Array(24);
 pulseStates.forEach((q,i)=>{
 const progress=Math.max(0,(now-q.start)/1450);
 const maxDistance=Math.max(Math.hypot(q.x,q.y),Math.hypot(b.width-q.x,q.y),Math.hypot(q.x,b.height-q.y),Math.hypot(b.width-q.x,b.height-q.y))+100;
 const age=now-q.start;
 const localKick=age<420?Math.exp(-age/115):0;
 const localX=localKick*(5*Math.cos(age*.055)-2*Math.sin(age*.031));
 const localY=localKick*2.8*Math.sin(age*.068);
 pulseValues.set([(q.x+localX)*dpr,(q.y+localY)*dpr,maxDistance*progress*dpr,Math.min(1,Math.max(0,(1-progress)*4))],i*4);
 });
 gl.uniform4fv(uniforms['pulses[0]'],pulseValues);
 const pulsing=pulseStates.length>0;
  gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
 if(pulsing||impactAge<420)frame=requestAnimationFrame(render);
 }
 function wake(){if(firefoxPulse&&!pulseStates.length)return;if(!frame&&ready&&!reduced.matches)frame=requestAnimationFrame(render)}
 function blocked(e){
 const b=site.getBoundingClientRect(),f=parseFloat(getComputedStyle(site).getPropertyValue('--frame'))||12;
 const x=e.clientX,y=e.clientY;
 if(x<b.left+f||x>=b.right-f||y<b.top+f||y>=b.bottom-f)return true;
 if(e.target.closest('button,a,.glass-menu,.frame-brand'))return true;
 const r=site.querySelector('.frame-brand').getBoundingClientRect(),c=parseFloat(getComputedStyle(site.querySelector('.frame-brand'),'::after').width)||27;
 // The two curved joins between the logo inset and the outer frame.
 if(x>=r.right&&x<r.right+c&&y>=r.top+f&&y<r.top+f+c&&Math.hypot(x-r.right-c,y-r.top-f-c)>=c-1)return true;
 if(y>=r.bottom&&y<r.bottom+c&&x>=r.left+f&&x<r.left+f+c&&Math.hypot(x-r.left-f-c,y-r.bottom-c)>=c-1)return true;
 return false;
 }
 site.addEventListener('pointerdown',e=>{if(glassHits.has(e)||blocked(e)||panel.classList.contains('open'))return;const b=canvas.getBoundingClientRect(),r=portrait.getBoundingClientRect();const now=performance.now();if(now-lastClick<1200)return;lastClick=now;pulseStates=pulseStates.filter(q=>now-q.start<1950);if(pulseStates.length<6)pulseStates.push({x:e.clientX-b.left,y:e.clientY-b.top,start:now,title:songTitles[inkIndex++%songTitles.length]});
 wake()});
 window.addEventListener('hashchange',wake);
 }catch(err){console.warn('Mercury rendering unavailable',err)}
}

}
// Mobile-only: retain the lightweight intro, with no portrait tap interactions.
if(mobileEffects&&!reduced.matches){
 const ns='http://www.w3.org/2000/svg';
 const make=(tag,attrs={})=>{const el=document.createElementNS(ns,tag);for(const [key,value] of Object.entries(attrs))el.setAttribute(key,String(value));return el;};
 // Draw the frame using two continuous SVG paths instead of four animated masks.
 if(document.documentElement.classList.contains('intro-wait')){
  const box=site.getBoundingClientRect(),w=box.width,h=box.height,f=parseFloat(getComputedStyle(site).getPropertyValue('--frame'))||8,r=20;
  const svg=make('svg',{viewBox:`0 0 ${w} ${h}`,class:'mobile-intro-frame','aria-hidden':'true'});
  const paths=[`M0 ${f/2} H${w-r} Q${w-f/2} ${f/2} ${w-f/2} ${r} V${h-r} Q${w-f/2} ${h-f/2} ${w-r} ${h-f/2} H${w}`,`M${f/2} 0 V${h-r} Q${f/2} ${h-f/2} ${r} ${h-f/2} H${w-r}`];
  for(const d of paths)svg.append(make('path',{d,pathLength:1,fill:'none',stroke:'#0a0a0a','stroke-width':f,'stroke-linecap':'round','stroke-dasharray':1,'stroke-dashoffset':1}));
  site.append(svg);document.documentElement.classList.add('mobile-lite-intro');
  setTimeout(()=>{svg.remove();document.documentElement.classList.remove('mobile-lite-intro')},6500);
 }
}

// Firefox intro: animate only transform and opacity, not stroke or clipping.
if(firefoxPulse&&document.documentElement.classList.contains('intro-wait')){
 const root=document.documentElement;root.classList.add('ff-compositor-intro');
 const frame=document.createElement('div');frame.className='ff-intro-frame';frame.setAttribute('aria-hidden','true');
 for(const edge of ['top','left','right','bottom']){const el=document.createElement('i');el.className='ff-edge ff-'+edge;frame.append(el);}
 site.append(frame);
 setTimeout(()=>{frame.remove();root.classList.remove('ff-compositor-intro');},6500);
}
// Independent optical surface, sampled from the same two photograph layers.
(()=>{
 const c=document.querySelector('#nav-glass');if(getComputedStyle(c).display==='none')return;const g=c.getContext('webgl',{alpha:true,premultipliedAlpha:false});if(!g)return;
 const vs='attribute vec2 pos;void main(){gl_Position=vec4(pos,0.,1.);}';
 const fs=`precision highp float;
 uniform vec2 size,origin;uniform vec4 fgRect,bgRect;uniform sampler2D fg,bg;uniform float dim;
 vec3 sampleScene(vec2 p){
 vec3 b=texture2D(bg,clamp((p-bgRect.xy)/bgRect.zw,0.,1.)).rgb;
 vec2 uv=(p-fgRect.xy)/fgRect.zw;vec4 f=vec4(0.);
 if(uv.x>=0.&&uv.x<=1.&&uv.y>=0.&&uv.y<=1.){f=texture2D(fg,uv);}
 return mix(b,f.rgb,f.a)*(1.-dim*.8);
 }
 void main(){
 vec2 p=vec2(gl_FragCoord.x,size.y-gl_FragCoord.y),center=size*.5;
 float radius=min(25.,min(center.x,center.y));
 vec2 q=abs(p-center)-(center-vec2(radius));
 float d=length(max(q,0.))+min(max(q.x,q.y),0.)-radius;
 if(d>0.){gl_FragColor=vec4(0.);return;}
 vec2 n=normalize(sign(p-center)*max(q,vec2(0.01)));
 if(max(q.x,q.y)<0.)n=abs(q.x)>abs(q.y)?vec2(0.,sign(p.y-center.y)):vec2(sign(p.x-center.x),0.);
 float edge=exp(d/9.);float bend=edge*edge*22.;
 vec3 base=sampleScene(origin+p-n*bend);
 float top=max(0.,-n.y),bottom=max(0.,n.y);
 float rim=exp(d/1.8);
 base=mix(base,vec3(.85),rim*(.22+.56*top));
 base=mix(base,vec3(.05),edge*.17*bottom);
 base=mix(base,vec3(.64),.07+edge*.08);
 gl_FragColor=vec4(base, .96);
 }`;
 function compile(t,s){const a=g.createShader(t);g.shaderSource(a,s);g.compileShader(a);if(!g.getShaderParameter(a,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(a));return a}
 try{const prog=g.createProgram();g.attachShader(prog,compile(g.VERTEX_SHADER,vs));g.attachShader(prog,compile(g.FRAGMENT_SHADER,fs));g.linkProgram(prog);if(!g.getProgramParameter(prog,g.LINK_STATUS))return;g.useProgram(prog);const buf=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,buf);g.bufferData(g.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),g.STATIC_DRAW);const a=g.getAttribLocation(prog,'pos');g.enableVertexAttribArray(a);g.vertexAttribPointer(a,2,g.FLOAT,false,0,0);
 const U={};['size','origin','fgRect','bgRect','fg','bg','dim'].forEach(n=>U[n]=g.getUniformLocation(prog,n));let loaded=0;
 const imgs=[document.querySelector('.original'),new Image()];
 function load(i){g.activeTexture(g.TEXTURE0+i);const t=g.createTexture();g.bindTexture(g.TEXTURE_2D,t);for(const k of [g.TEXTURE_WRAP_S,g.TEXTURE_WRAP_T])g.texParameteri(g.TEXTURE_2D,k,g.CLAMP_TO_EDGE);for(const k of [g.TEXTURE_MIN_FILTER,g.TEXTURE_MAG_FILTER])g.texParameteri(g.TEXTURE_2D,k,g.LINEAR);g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,imgs[i]);g.uniform1i(U[i?'bg':'fg'],i);loaded++;draw()}
 let frame=0;function draw(){if(loaded!==2)return;const b=c.getBoundingClientRect(),r=imgs[0].getBoundingClientRect(),sc=document.querySelector('.scene').getBoundingClientRect();const w=Math.round(b.width),h=Math.round(b.height);if(!w||!h)return;if(c.width!==w||c.height!==h){c.width=w;c.height=h;g.viewport(0,0,w,h)}const scale=Math.max(sc.width/imgs[1].naturalWidth,sc.height/imgs[1].naturalHeight),bw=imgs[1].naturalWidth*scale,bh=imgs[1].naturalHeight*scale;g.uniform2f(U.size,w,h);g.uniform2f(U.origin,b.left,b.top);g.uniform4f(U.fgRect,r.left,r.top,r.width,r.height);g.uniform4f(U.bgRect,sc.left+(sc.width-bw)/2,sc.top+(sc.height-bh)/2,bw,bh);g.uniform1f(U.dim,panel.classList.contains('open')?1:0);g.drawArrays(g.TRIANGLE_STRIP,0,4)}
 function refresh(){cancelAnimationFrame(frame);let start=performance.now();function step(now){draw();if(now-start<550)frame=requestAnimationFrame(step)}frame=requestAnimationFrame(step)}
 imgs[1].onload=()=>load(1);imgs[1].src=effectAsset('gradient-grain.jpg');if(imgs[0].complete&&imgs[0].naturalWidth)load(0);else imgs[0].addEventListener('load',()=>load(0),{once:true});
 new ResizeObserver(draw).observe(menu);window.addEventListener('resize',draw);window.addEventListener('hashchange',refresh);menu.addEventListener('click',refresh);menu.classList.add('optical');
 }catch(e){console.warn('Glass navigation fallback',e)}
})();
// Wait for the actual photographic assets; never trap visitors behind a loader.
(()=>{
 const root=document.documentElement;if(!root.classList.contains('intro-wait'))return;
 const imgReady=img=>img.decode?img.decode().catch(()=>{}):new Promise(resolve=>{if(img.complete)return resolve();img.addEventListener('load',resolve,{once:true});img.addEventListener('error',resolve,{once:true})});
 const backdrop=new Image();backdrop.src=effectAsset('gradient-red-initial.jpg');
 const assets=[...document.querySelectorAll((firefoxPulse||mobileEffects)?'.portrait-fallback,.brand img':'.original,.lens-tint,.portrait-fallback,.brand img'),backdrop];
 let released=false;
 function begin(){if(released)return;released=true;requestAnimationFrame(()=>requestAnimationFrame(()=>{
 document.addEventListener('animationstart',event=>{
  const name=event.animationName;
  if(!mobileEffects&&!firefoxPulse&&(name==='intro-logo'||name==='intro-menu'))document.getElementById(name+'-sweep')?.beginElement?.();
 });
 root.classList.replace('intro-wait','intro-play');
 setTimeout(()=>root.classList.remove('intro-play'),firefoxPulse?1800:2340);
 }));}
 Promise.race([Promise.all(assets.map(imgReady)),new Promise(r=>setTimeout(r,firefoxPulse?1200:2500))]).then(begin);
})();
