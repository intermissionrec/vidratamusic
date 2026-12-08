const effectAssetRoot=new URL('./',document.currentScript.src);
const effectAsset=name=>window.VidrataLocalTextures?.[name]||new URL(name,effectAssetRoot).href;
if(window.VidrataLocalTextures){
 for(const img of document.querySelectorAll('.original,.lens-tint,.portrait-fallback')){
  const name=new URL(img.src).pathname.split('/').pop();
  if(window.VidrataLocalTextures[name])img.src=window.VidrataLocalTextures[name];
 }
}
const reduced={matches:false};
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
function reflect(now){const phase=((now-reflectionEpoch+15000)%20000)/20000,t=Math.max(0,Math.min(1,(phase-.89)/.11));glintCenter=.30+.40*t;glintAlpha=reduced.matches?0:Math.sin(Math.PI*t);reflection.style.setProperty('--glint',(glintCenter*100)+'%');reflection.style.setProperty('--glint-alpha',glintAlpha);if(!reduced.matches&&!document.hidden){if(phase<.89){reflectionTimer=setTimeout(()=>requestAnimationFrame(reflect),Math.max(16,(.89-phase)*20000));}else {reflectionTimer=setTimeout(()=>requestAnimationFrame(reflect),25);}}}
reflect(performance.now());
document.addEventListener("visibilitychange",()=>{clearTimeout(reflectionTimer);if(!document.hidden)reflect(performance.now());});
// Each lens is its own small, reset-on-reload Easter egg.
const lensOverlay=document.querySelector('.lens-tint'),breakCanvas=document.querySelector('.glass-break-layer'),bc=mobileEffects?null:breakCanvas.getContext('2d');
const W=1024,H=683,states=[{hits:0,broken:false,lines:[],shards:[]},{hits:0,broken:false,lines:[],shards:[]}];
const lensCenters=[[438,404],[590,401]];
const composite=document.querySelector('.portrait-composite'),compositeCtx=composite.getContext('2d');
if(mobileEffects){composite.width=1024;composite.height=683;breakCanvas.width=1;breakCanvas.height=1;breakCanvas.style.display="none";canvas.style.display="none";}
function composePortrait(){
 if(!portrait.complete||!portrait.naturalWidth||!lensOverlay.complete||!lensOverlay.naturalWidth)return;
 const w=composite.width,h=composite.height;compositeCtx.clearRect(0,0,w,h);
 compositeCtx.filter='brightness(1.10) contrast(1.10)';compositeCtx.drawImage(portrait,0,0,w,h);compositeCtx.filter='none';
 for(let i=0;i<2;i++)if(!states[i].broken)compositeCtx.drawImage(lensOverlay,i*lensOverlay.naturalWidth/2,0,lensOverlay.naturalWidth/2,lensOverlay.naturalHeight,i*w/2,0,w/2,h);
 composite.parentElement.classList.add('composited');composite.dispatchEvent(new Event('portraitupdated'));
}
portrait.addEventListener('load',composePortrait);lensOverlay.addEventListener('load',composePortrait);composePortrait();

const glassHits=new WeakSet();
if(!mobileEffects){
const hitMask=document.createElement('canvas');hitMask.width=W;hitMask.height=H;const hc=hitMask.getContext('2d',{willReadFrequently:true});
const bufferScale=mobileEffects?1:2;
const cracks=document.createElement('canvas');cracks.width=W*bufferScale;cracks.height=H*bufferScale;const cc=cracks.getContext('2d');bc.scale(bufferScale,bufferScale);cc.scale(bufferScale,bufferScale);
const shardGlass=document.createElement('canvas');shardGlass.width=W*bufferScale;shardGlass.height=H*bufferScale;const sg=shardGlass.getContext('2d');
let maskReady=false,breakFrame=0,audioCtx;
function prepareMask(){hc.clearRect(0,0,W,H);hc.drawImage(lensOverlay,0,0,W,H);sg.clearRect(0,0,W*bufferScale,H*bufferScale);sg.drawImage(lensOverlay,0,0,W*bufferScale,H*bufferScale);sg.globalCompositeOperation='source-in';sg.fillStyle='rgba(146,40,51,.33)';sg.fillRect(0,0,W*bufferScale,H*bufferScale);sg.globalCompositeOperation='source-over';maskReady=true;}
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
function hideBroken(){const clip=states[0].broken?(states[1].broken?'inset(0 100% 0 0)':'inset(0 0 0 50%)'):(states[1].broken?'inset(0 50% 0 0)':'none');lensOverlay.style.clipPath=clip;reflection.style.clipPath=clip;composePortrait();}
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
 if(!reduced.matches){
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
function drawBreak(now){
 breakFrame=0;bc.clearRect(0,0,W,H);cc.clearRect(0,0,W,H);
 for(const st of states){if(st.broken)continue;for(const line of st.lines){
 const {pts,width}=line;function trace(dx,dy){cc.beginPath();pts.forEach(([x,y],i)=>i?cc.lineTo(x+dx,y+dy):cc.moveTo(x+dx,y+dy));}
 cc.lineJoin='round';cc.lineCap='round';trace(.24,.30);cc.strokeStyle='rgba(12,9,9,.42)';cc.lineWidth=width+.25;cc.stroke();
 trace(-.14,-.18);cc.strokeStyle='rgba(255,240,232,.28)';cc.lineWidth=width;cc.stroke();
 }}
 cc.globalCompositeOperation='destination-in';cc.drawImage(lensOverlay,0,0,W,H);cc.globalCompositeOperation='source-over';bc.drawImage(cracks,0,0,W,H);
 let moving=false;
 for(const st of states){st.shards=st.shards.filter(q=>now-q.start<1300);for(const q of st.shards){moving=true;const t=Math.max(0,(now-q.start)/1000);bc.save();bc.globalAlpha=1-Math.max(0,(t-.9)/.4);bc.translate(q.mx+q.vx*t,q.my+q.vy*t+330*t*t);bc.rotate(q.rot*t);bc.translate(-q.mx,-q.my);bc.beginPath();q.poly.forEach(([x,y],i)=>i?bc.lineTo(x,y):bc.moveTo(x,y));bc.closePath();bc.clip();bc.drawImage(shardGlass,0,0,W,H);
 const glint=bc.createLinearGradient(q.mx-12,q.my-15,q.mx+15,q.my+12);
 glint.addColorStop(0,'rgba(255,225,230,.28)');glint.addColorStop(.22,'rgba(255,220,225,.10)');glint.addColorStop(.48,'rgba(255,218,225,0)');glint.addColorStop(.72,'rgba(55,5,15,.10)');glint.addColorStop(1,'rgba(255,220,225,.18)');
 bc.globalCompositeOperation='source-atop';bc.fillStyle=glint;bc.fillRect(q.mx-50,q.my-50,100,100);bc.strokeStyle='rgba(255,218,225,.31)';bc.lineWidth=.65;bc.stroke();bc.restore();}}
 if(moving)breakFrame=requestAnimationFrame(drawBreak);
}
site.addEventListener('pointerdown',e=>{
 if(!maskReady||panel.classList.contains('open')||e.target.closest('button,a,.glass-menu,.frame-brand'))return;
 const r=portrait.getBoundingClientRect(),x=(e.clientX-r.left)/r.width*W,y=(e.clientY-r.top)/r.height*H;
 if(x<0||x>=W||y<0||y>=H||hc.getImageData(Math.floor(x),Math.floor(y),1,1).data[3]<96)return;
 const i=x<W/2?0:1,st=states[i];if(st.broken)return;
 glassHits.add(e);
 st.hits++;if(st.hits>=6)shatter(i,x,y);else addCrack(st,x,y);
 if(!breakFrame)breakFrame=requestAnimationFrame(drawBreak);
});

}
canvas.style.display='none';
if(!mobileEffects){
 const portraitGroup=document.querySelector('.portrait-exposure'),grain=site.querySelector('.grain');
 let lastClick=-Infinity;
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
 let shakes=[];
 site.addEventListener('pointerdown',e=>{
 if(glassHits.has(e)||blocked(e)||panel.classList.contains('open')||performance.now()-lastClick<500)return;
 if(!window.VidrataBackdrop)return;
 lastClick=performance.now();
 window.VidrataBackdrop.pulse(e.clientX,e.clientY,Math.max(7,portrait.getBoundingClientRect().width*.015));
 shakes.forEach(a=>a.cancel());
 shakes=[portraitGroup,grain].map((el,i)=>el.animate(offsets.map(([x,y,offset])=>({transform:'translate('+x*(i?.5:1)+'px,'+y*(i?.5:1)+'px)',offset})),{duration:420,easing:'linear'}));
 });
 new MutationObserver(()=>{if(panel.classList.contains('open'))window.VidrataBackdrop?.cancel()}).observe(panel,{attributes:true,attributeFilter:['class']});
}
// Mobile-only: retain the lightweight intro, with no portrait tap interactions.
if(!reduced.matches){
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
 const assets=[...document.querySelectorAll('.original,.lens-tint,.portrait-fallback,.brand img'),backdrop];
 let released=false;
 function begin(){if(released)return;released=true;requestAnimationFrame(()=>requestAnimationFrame(()=>{
 document.addEventListener('animationstart',event=>{
  const name=event.animationName;
  if(!root.classList.contains('mobile-lite-intro')&&(name==='intro-logo'||name==='intro-menu'))document.getElementById(name+'-sweep')?.beginElement?.();
 });
 root.classList.replace('intro-wait','intro-play');
 setTimeout(()=>root.classList.remove('intro-play'),2340);
 }));}
 Promise.race([Promise.all(assets.map(imgReady)),new Promise(r=>setTimeout(r,2500))]).then(begin);
})();
