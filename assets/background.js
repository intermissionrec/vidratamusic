const backgroundReduced={matches:false};
const morphCanvas=document.querySelector('#gradient-morph');
let morphReady=false;
// A connected mouse takes precedence over touchscreen capabilities or a narrow window.
const desktopPointer=matchMedia('(any-pointer: fine)').matches&&matchMedia('(any-hover: hover)').matches;
const mobileEffects=!desktopPointer&&(matchMedia('(pointer: coarse)').matches||matchMedia('(any-pointer: coarse)').matches||navigator.maxTouchPoints>0);
const firefoxDesktop=!mobileEffects&&/Firefox\/\d+/i.test(navigator.userAgent);
document.documentElement.dataset.effectsMode=mobileEffects?'mobile':'desktop';
const mobileLowPower=mobileEffects&&(navigator.deviceMemory<=2||navigator.hardwareConcurrency<=2||navigator.connection?.saveData);
let mobileQuality=mobileLowPower?0:1;
let morphVersion=0;
const gradientW=mobileEffects?720:2160,gradientH=mobileEffects?480:1440;
if(firefoxDesktop&&document.querySelector('.original')){
 const assetRoot=new URL('./',document.currentScript.src);
 function startFirefoxPipeline(){
 const workerURL=new URL('firefox-texture-worker.js',assetRoot);
 let worker=null,workerID=0;const jobs=new Map();
 try{worker=new Worker(workerURL);worker.onmessage=({data})=>{const j=jobs.get(data.id);if(j){jobs.delete(data.id);data.error?j.reject(Error(data.error)):j.resolve(data.buffer);}};worker.onerror=()=>{for(const j of jobs.values())j.reject(Error('Texture worker unavailable'));jobs.clear();worker?.terminate();worker=null;};}catch(e){}
 function textureJob(kind,args){return new Promise((resolve,reject)=>{if(!worker){reject(Error('Texture worker unavailable'));return;}const id=++workerID;jobs.set(id,{resolve,reject});worker.postMessage({id,kind,...args});});}
 // Cached, exact pre-generated noise. A slow or failed download must never delay first paint.
 const grainURL=new URL('firefox-grain.bin',assetRoot);
 const noiseJob=new Promise(resolve=>{
  let settled=false,timer=0;
  const finish=value=>{if(settled)return;settled=true;clearTimeout(timer);resolve(value);};
  let fallbackStarted=false;
  const fallback=()=>{if(fallbackStarted||settled)return;fallbackStarted=true;textureJob('noise',{width:gradientW,height:gradientH}).then(finish,()=>finish(null));};
  timer=setTimeout(fallback,220);
  (async()=>{try{
   const response=await fetch(grainURL,{cache:'only-if-cached',mode:'same-origin'});if(!response.ok||!response.body||!('DecompressionStream'in window))throw Error('Grain unavailable');
   const bytes=await new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
   if(bytes.byteLength!==gradientW*gradientH)throw Error('Unexpected grain size');finish(bytes);
  }catch(e){fallback();
   // Prime the cache only after the visible startup, never compete with portrait downloads.
   setTimeout(()=>fetch(grainURL,{cache:'force-cache',priority:'low'}).catch(()=>{}),4500);
  }})();
 });
 const songs=["МИНАЛИ","BANDOLERO","БЕЛЯ","MOVIE","PICK UP THE PHONE","LEGACY","КЪСИ ДЪЛГИ","В.О.М.У.","ВАДЯ ЛЕВ","САМОЛЕТЕН РЕЖИМ","GTA","LEGATO","MONEY $$$","ДОБРИ","WOW","IG МОДЕЛИ","СМЕТКАТА"];
 const tileW=768,tileH=384,earlyTitles=new Map();
 function requestTitlePixels(i){if(!earlyTitles.has(i))earlyTitles.set(i,textureJob('title',{title:songs[i],tileW,tileH}).catch(()=>null));return earlyTitles.get(i);}
 requestTitlePixels(0);requestTitlePixels(1);
 const yieldFrame=()=>new Promise(resolve=>setTimeout(resolve,0));
 async function initFirefoxGradient(){
try{
 const mg=morphCanvas.getContext('webgl',{alpha:false,preserveDrawingBuffer:true,antialias:false});
 if(!mg)throw Error('WebGL unavailable');
 morphCanvas.width=gradientW;morphCanvas.height=gradientH;
 const compile=(type,source)=>{const sh=mg.createShader(type);mg.shaderSource(sh,source);mg.compileShader(sh);return sh};
 const pr=mg.createProgram();
 mg.attachShader(pr,compile(mg.VERTEX_SHADER,'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}'));
 mg.attachShader(pr,compile(mg.FRAGMENT_SHADER,`precision highp float;
 uniform float t;uniform vec2 size;uniform sampler2D filmNoise;
 uniform sampler2D titles;uniform vec4 pulses[4];uniform vec4 screenRect;
 uniform vec2 viewSize;uniform float bandWidth;uniform float pulseCount;uniform float titleIndex[4];uniform float trail[4];uniform float fade[4];
 vec3 gradient(vec2 uv){
 
 
 // A luminous, irregular color frontier; the contour itself flexes over time.
 float edge=.39+.12*sin(uv.x*5.1+.6)+.085*sin(uv.x*12.5+1.3)*cos(t*.37)+.045*sin(uv.x*19.+t*.51);
 edge+=.055*sin(t*.31)*sin(uv.x*7.4);
 float d=uv.y-edge;
 vec3 charcoal=vec3(.075,.071,.073);
 vec3 wine=vec3(.29,.012,.027);
 vec3 dusty=vec3(.64,.105,.135);
 vec3 ash=vec3(.22,.16,.18);
 vec3 deep=vec3(.085,.078,.081);
 vec3 color=mix(charcoal,wine,smoothstep(-.23,.035,d));
 color=mix(color,dusty,smoothstep(-.13,.12,d));
 color=mix(color,ash,smoothstep(.055,.38,d));
 color=mix(color,deep,smoothstep(.25,.78,d));
 float grain=(texture2D(filmNoise,vec2(uv.x,1.-uv.y)).r-.5)*.35;
 // Tighter, subtler film grain in neutral shadows; preserve red and light areas.
 float luminance=dot(color,vec3(.2126,.7152,.0722));
 float chroma=max(color.r,max(color.g,color.b))-min(color.r,min(color.g,color.b));
 float shadow=(1.-smoothstep(.085,.18,luminance))*(1.-smoothstep(.045,.13,chroma));
 float fine=(texture2D(filmNoise,fract(vec2(uv.x,1.-uv.y)+vec2(.371,.619))).r-.5)*.19;
 grain=mix(grain,fine,shadow);
 return clamp(color+vec3(grain),0.,1.);
 }
 void main(){
 vec2 uv=vec2(gl_FragCoord.x,size.y-gl_FragCoord.y)/size;
 vec2 point=uv*screenRect.zw+screenRect.xy;
 vec2 shift=vec2(0.);float rim=0.;float bandSum=0.;
 if(pulseCount>0.){
 for(int i=0;i<4;i++){
 if(float(i)>=pulseCount)break;
 vec4 q=pulses[i];vec2 delta=point-q.xy;float d=(length(delta)-q.z)/bandWidth;
 float band=exp(-d*d*1.6)*q.w;
 shift+=delta/max(length(delta),.001)*sin(d*2.)*band*bandWidth*7.;
 bandSum+=band;float edge=(d+.65)*3.2;rim+=exp(-edge*edge)*q.w;
 }}
 vec2 refracted=clamp(uv+shift/max(screenRect.zw,vec2(1.)),0.,1.);
 vec3 bg=gradient(uv);
 float alpha=smoothstep(.015,.30,clamp(bandSum,0.,1.));
 if(alpha>0.)bg=mix(bg,mix(gradient(refracted),vec3(.83),clamp(rim*.16,0.,1.)),alpha);
 // Sample cached core and soft glow, with original moving light envelope.
 if(pulseCount>0.){
 vec2 v=vec2((point.x-40.)/max(1.,viewSize.x-80.),point.y/viewSize.y);
 if(v.x>=0.&&v.x<=1.&&v.y>=0.&&v.y<=1.){
 for(int i=0;i<4;i++){
 if(float(i)>=pulseCount)break;
 vec4 q=pulses[i];float d=(length(point-q.xy)-q.z)/bandWidth;
 float spill=20./bandWidth,linger=trail[i];
 float outer=3.6+spill;
 float halo=smoothstep(-5.5-spill-linger,-1.2,d)*(1.-smoothstep(0.,outer,d))*.32;
 float core=exp(-d*d*1.5)*.94+smoothstep(-2.4-spill-linger*.7,-1.4,d)*(1.-smoothstep(-.65,outer,d))*.12;
 vec2 tile=vec2(mod(titleIndex[i],4.),floor(titleIndex[i]/4.));
 vec2 mask=texture2D(titles,(tile+clamp(v,vec2(.001,.002),vec2(.999,.998)))/vec2(4.,5.)).rg;
 vec3 ink=vec3(.90,.63,.63)*mask.g*halo*fade[i]+vec3(1.,.784,.765)*mask.r*core*fade[i];
 bg=1.-(1.-bg)*(1.-clamp(ink*.70,0.,1.));
 }}}
 gl_FragColor=vec4(bg,1.);
 }`));
 const parallel=mg.getExtension('KHR_parallel_shader_compile');
 mg.linkProgram(pr);mg.flush();
 if(parallel){while(!mg.getProgramParameter(pr,parallel.COMPLETION_STATUS_KHR))await new Promise(r=>setTimeout(r,30));}
 else await new Promise(r=>setTimeout(r,650));
 if(!mg.getProgramParameter(pr,mg.LINK_STATUS))throw Error(mg.getProgramInfoLog(pr));mg.useProgram(pr);
 await yieldFrame();
 const buf=mg.createBuffer();mg.bindBuffer(mg.ARRAY_BUFFER,buf);mg.bufferData(mg.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),mg.STATIC_DRAW);
 const pos=mg.getAttribLocation(pr,'p');mg.enableVertexAttribArray(pos);mg.vertexAttribPointer(pos,2,mg.FLOAT,false,0,0);
 // A single full-size random texture: no coordinate hash, tiling or repeated pattern.
 const noiseResult=await noiseJob;let grainBytes;
 if(noiseResult)grainBytes=new Uint8Array(noiseResult);else{
 grainBytes=new Uint8Array(gradientW*gradientH);
 // Precalculate the two Box-Muller terms once, rather than evaluating
 // millions of logarithms and cosines during each document startup.
 const radius=new Float64Array(65536), cosine=new Float64Array(65536);
 for(let i=0;i<65536;i++){radius[i]=Math.sqrt(-2*Math.log((i+1)/65537));cosine[i]=Math.cos(2*Math.PI*i/65536);}
 let seed=0x74a6b32d;
 function nextNoise(){seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return seed&65535;}
 for(let i=0;i<grainBytes.length;i++){if(i&&i%262144===0)await yieldFrame();const u=nextNoise(),v=nextNoise();grainBytes[i]=Math.round(Math.max(0,Math.min(255,128+19*radius[u]*cosine[v])));}

 }
 await yieldFrame();
 const noiseTex=mg.createTexture();mg.activeTexture(mg.TEXTURE0);mg.bindTexture(mg.TEXTURE_2D,noiseTex);
 mg.texParameteri(mg.TEXTURE_2D,mg.TEXTURE_MIN_FILTER,mg.NEAREST);mg.texParameteri(mg.TEXTURE_2D,mg.TEXTURE_MAG_FILTER,mg.NEAREST);mg.texParameteri(mg.TEXTURE_2D,mg.TEXTURE_WRAP_S,mg.CLAMP_TO_EDGE);mg.texParameteri(mg.TEXTURE_2D,mg.TEXTURE_WRAP_T,mg.CLAMP_TO_EDGE);
 mg.texImage2D(mg.TEXTURE_2D,0,mg.LUMINANCE,gradientW,gradientH,0,mg.LUMINANCE,mg.UNSIGNED_BYTE,grainBytes);mg.uniform1i(mg.getUniformLocation(pr,'filmNoise'),0);
 const U={};for(const n of ['pulses[0]','titleIndex[0]','trail[0]','fade[0]','screenRect','viewSize','pulseCount','bandWidth','size','titles'])U[n]=mg.getUniformLocation(pr,n);
 const atlasTex=mg.createTexture();mg.activeTexture(mg.TEXTURE1);mg.bindTexture(mg.TEXTURE_2D,atlasTex);
 for(const k of [mg.TEXTURE_WRAP_S,mg.TEXTURE_WRAP_T])mg.texParameteri(mg.TEXTURE_2D,k,mg.CLAMP_TO_EDGE);
 for(const k of [mg.TEXTURE_MIN_FILTER,mg.TEXTURE_MAG_FILTER])mg.texParameteri(mg.TEXTURE_2D,k,mg.LINEAR);
 mg.texImage2D(mg.TEXTURE_2D,0,mg.RGBA,1,1,0,mg.RGBA,mg.UNSIGNED_BYTE,new Uint8Array(4));mg.uniform1i(U.titles,1);mg.activeTexture(mg.TEXTURE0);

 const atlasReady=new Set();
 let atlasAllocated=false;
 const titleJobs=new Map();
 function prepareTitle(i){if(atlasReady.has(i))return Promise.resolve();if(titleJobs.has(i))return titleJobs.get(i);const work=buildTitle(i).finally(()=>titleJobs.delete(i));titleJobs.set(i,work);return work;}
 async function buildTitle(i){
 const pixels=await requestTitlePixels(i);earlyTitles.delete(i);
 await yieldFrame();
 if(!atlasAllocated){mg.activeTexture(mg.TEXTURE1);mg.bindTexture(mg.TEXTURE_2D,atlasTex);mg.texImage2D(mg.TEXTURE_2D,0,mg.RGBA,tileW*4,tileH*5,0,mg.RGBA,mg.UNSIGNED_BYTE,null);mg.activeTexture(mg.TEXTURE0);atlasAllocated=true;}
 let core;if(pixels)core=new Uint8ClampedArray(pixels);else{
 const g=document.createElement('canvas');g.width=tileW;g.height=tileH;const c=g.getContext('2d',{willReadFrequently:true});
 c.font='italic 900 160px Arial';const m=c.measureText(songs[i]),cap=c.measureText('H').actualBoundingBoxAscent||116;
 const left=m.actualBoundingBoxLeft,right=m.actualBoundingBoxRight,scale=tileH*.78/cap;
 c.save();c.translate(left*tileW/(left+right),tileH*.11+cap*scale);c.scale(tileW/(left+right),scale);c.fillStyle='white';c.fillText(songs[i],0,0);c.restore();
 const tmp=document.createElement('canvas');tmp.width=tileW;tmp.height=tileH;const tc=tmp.getContext('2d',{willReadFrequently:true});
 tc.filter='blur(5.5px)';tc.drawImage(g,0,0);tc.filter='none';
 const soft=tc.getImageData(0,0,tileW,tileH);tc.clearRect(0,0,tileW,tileH);tc.filter='blur(1.15px)';tc.drawImage(g,0,0);tc.filter='none';
 core=tc.getImageData(0,0,tileW,tileH);
 for(let j=0;j<core.data.length;j+=4){core.data[j]=core.data[j+3];core.data[j+1]=soft.data[j+3];core.data[j+2]=0;core.data[j+3]=255;}
}
 mg.activeTexture(mg.TEXTURE1);mg.bindTexture(mg.TEXTURE_2D,atlasTex);mg.texSubImage2D(mg.TEXTURE_2D,0,(i%4)*tileW,Math.floor(i/4)*tileH,tileW,tileH,mg.RGBA,mg.UNSIGNED_BYTE,core.data||core);mg.activeTexture(mg.TEXTURE0);atlasReady.add(i);
 }
 const queue=[],pv=new Float32Array(16),ids=new Float32Array(4),tr=new Float32Array(4),fa=new Float32Array(4);
 let song=0,quality=0,desktopSlow=0,raf=0,pulseGeneration=0;
 window.VidrataBackdrop={async pulse(x,y,band){if(mobileEffects)return;const id=song++%songs.length,gen=pulseGeneration;await prepareTitle(id);prime((id+2)%songs.length);if(gen!==pulseGeneration||document.hidden)return;queue.push({x,y,band,start:performance.now(),id});if(queue.length>4)queue.shift();clearTimeout(gradientTimer);if(!raf)raf=requestAnimationFrame(morph);},cancel(){pulseGeneration++;queue.length=0;}};
 // Prime the first title and maintain one-title lookahead when visitors click.
 function prime(i){if(atlasReady.has(i)||titleJobs.has(i))return;requestTitlePixels(i);if('requestIdleCallback'in window)requestIdleCallback(()=>prepareTitle(i),{timeout:1500});else setTimeout(()=>prepareTitle(i),100);}
 prime(0);prime(1);
 const clock=mg.getUniformLocation(pr,'t');mg.uniform2f(mg.getUniformLocation(pr,'size'),gradientW,gradientH);mg.viewport(0,0,gradientW,gradientH);
 let prev=-100;const start=performance.now();let epoch=Date.now();try{const saved=Number(sessionStorage.getItem("vidrata-gradient-epoch"));if(saved>0&&saved<=epoch)epoch=saved;else sessionStorage.setItem("vidrata-gradient-epoch",String(epoch))}catch(e){}
 let gradientTimer=0,slowFrames=0,lastTick=0;
 function morph(now){
  raf=0;if(document.hidden)return;
  while(queue.length&&now-queue[0].start>=1950)queue.shift();
  const active=queue.length>0;
  const interval=mobileEffects?1000/(mobileQuality===1?24:12):active?16:42;
  const loading=(document.documentElement.classList.contains("intro-wait")||document.documentElement.classList.contains("intro-play"));
  if((!loading||!morphReady)&&now-prev>=interval-1){

   mg.uniform1f(U.pulseCount,queue.length);
   if(active){
    const b=morphCanvas.getBoundingClientRect(),v=document.querySelector('#site').getBoundingClientRect();
    const w=Math.max(b.width,b.height*1.5),h=w/1.5;
    mg.uniform4f(U.screenRect,b.left+(b.width-w)/2-v.left,b.top+(b.height-h)/2-v.top,w,h);mg.uniform2f(U.viewSize,v.width,v.height);
    mg.uniform1f(U.bandWidth,queue[0].band);
    queue.forEach((q,i)=>{const x=q.x-v.left,y=q.y-v.top,age=now-q.start,d=Math.max(Math.hypot(x,y),Math.hypot(v.width-x,y),Math.hypot(x,v.height-y),Math.hypot(v.width-x,v.height-y))+100;pv.set([x,y,d*age/1450,Math.max(0,Math.min(1,(1-age/1450)*4))],i*4);ids[i]=q.id;tr[i]=d/1450*500/q.band;fa[i]=Math.max(0,Math.min(1,(1950-age)/350));});
    mg.uniform4fv(U['pulses[0]'],pv);mg.uniform1fv(U['titleIndex[0]'],ids);mg.uniform1fv(U['trail[0]'],tr);mg.uniform1fv(U['fade[0]'],fa);
   }
   mg.uniform1f(clock,backgroundReduced.matches?0:Math.max(0,(performance.timeOrigin+now-epoch)/1000));
   mg.drawArrays(mg.TRIANGLE_STRIP,0,4);prev=now;morphVersion++;
   if(!morphReady){morphReady=true;morphCanvas.style.opacity="0";morphCanvas.style.transition="opacity 650ms ease";morphCanvas.classList.add("ready");requestAnimationFrame(()=>requestAnimationFrame(()=>morphCanvas.style.opacity="1"));}
  }
  if(mobileEffects&&!loading&&lastTick&&mobileQuality===1){
   slowFrames=now-lastTick>85?slowFrames+1:Math.max(0,slowFrames-1);
   if(slowFrames>=8)mobileQuality=0;
  }
  lastTick=now;
  if(!backgroundReduced.matches&&(!mobileEffects||mobileQuality!==0)){
   if(active&&!mobileEffects)raf=requestAnimationFrame(morph);else gradientTimer=setTimeout(()=>{raf=requestAnimationFrame(morph)},Math.max(0,interval-12));
  }
 }
 document.addEventListener('visibilitychange',()=>{if(document.hidden){clearTimeout(gradientTimer);cancelAnimationFrame(raf);raf=0;lastTick=0;queue.length=0;}else if(!backgroundReduced.matches){clearTimeout(gradientTimer);if(!raf)raf=requestAnimationFrame(morph);}});
 morph(start);
}catch(err){console.warn('VIDRATA background renderer unavailable',err);morphCanvas.style.display='none';}

}
 // Static grain artwork is already behind the canvas. Do not start any
 // shader compilation, worker jobs or texture downloads during the intro.
 initFirefoxGradient();
 }
 const root=document.documentElement;
 let pipelineScheduled=false;
 function scheduleFirefoxPipeline(){
  if(pipelineScheduled||root.classList.contains('intro-wait')||root.classList.contains('intro-play'))return;
  pipelineScheduled=true;
  introObserver.disconnect();
  // Give the final intro frame and deferred glasses setup room to settle.
  requestAnimationFrame(()=>requestAnimationFrame(()=>setTimeout(startFirefoxPipeline,250)));
 }
 const introObserver=new MutationObserver(scheduleFirefoxPipeline);
 introObserver.observe(root,{attributes:true,attributeFilter:['class']});
 scheduleFirefoxPipeline();

}else{
try{
 const mg=morphCanvas.getContext('webgl',{alpha:false,preserveDrawingBuffer:true,antialias:false});
 if(!mg)throw Error('WebGL unavailable');
 morphCanvas.width=gradientW;morphCanvas.height=gradientH;
 const compile=(type,source)=>{const sh=mg.createShader(type);mg.shaderSource(sh,source);mg.compileShader(sh);if(!mg.getShaderParameter(sh,mg.COMPILE_STATUS))throw Error(mg.getShaderInfoLog(sh));return sh};
 const pr=mg.createProgram();
 mg.attachShader(pr,compile(mg.VERTEX_SHADER,'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}'));
 mg.attachShader(pr,compile(mg.FRAGMENT_SHADER,`precision highp float;
 uniform float t;uniform vec2 size;uniform sampler2D filmNoise;
 
 void main(){
 vec2 uv=vec2(gl_FragCoord.x,size.y-gl_FragCoord.y)/size;
 // A luminous, irregular color frontier; the contour itself flexes over time.
 float edge=.39+.12*sin(uv.x*5.1+.6)+.085*sin(uv.x*12.5+1.3)*cos(t*.37)+.045*sin(uv.x*19.+t*.51);
 edge+=.055*sin(t*.31)*sin(uv.x*7.4);
 float d=uv.y-edge;
 vec3 charcoal=vec3(.075,.071,.073);
 vec3 wine=vec3(.29,.012,.027);
 vec3 dusty=vec3(.64,.105,.135);
 vec3 ash=vec3(.22,.16,.18);
 vec3 deep=vec3(.085,.078,.081);
 vec3 color=mix(charcoal,wine,smoothstep(-.23,.035,d));
 color=mix(color,dusty,smoothstep(-.13,.12,d));
 color=mix(color,ash,smoothstep(.055,.38,d));
 color=mix(color,deep,smoothstep(.25,.78,d));
 float grain=(texture2D(filmNoise,gl_FragCoord.xy/size).r-.5)*.35;
 // Tighter, subtler film grain in neutral shadows; preserve red and light areas.
 float luminance=dot(color,vec3(.2126,.7152,.0722));
 float chroma=max(color.r,max(color.g,color.b))-min(color.r,min(color.g,color.b));
 float shadow=(1.-smoothstep(.085,.18,luminance))*(1.-smoothstep(.045,.13,chroma));
 float fine=(texture2D(filmNoise,fract(gl_FragCoord.xy/size+vec2(.371,.619))).r-.5)*.19;
 grain=mix(grain,fine,shadow);
 gl_FragColor=vec4(clamp(color+vec3(grain),0.,1.),1.);
 }`));
 mg.linkProgram(pr);if(!mg.getProgramParameter(pr,mg.LINK_STATUS))throw Error(mg.getProgramInfoLog(pr));mg.useProgram(pr);
 const buf=mg.createBuffer();mg.bindBuffer(mg.ARRAY_BUFFER,buf);mg.bufferData(mg.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),mg.STATIC_DRAW);
 const pos=mg.getAttribLocation(pr,'p');mg.enableVertexAttribArray(pos);mg.vertexAttribPointer(pos,2,mg.FLOAT,false,0,0);
 // A single full-size random texture: no coordinate hash, tiling or repeated pattern.
 const grainBytes=new Uint8Array(gradientW*gradientH);
 // Precalculate the two Box-Muller terms once, rather than evaluating
 // millions of logarithms and cosines during each document startup.
 const radius=new Float64Array(65536), cosine=new Float64Array(65536);
 for(let i=0;i<65536;i++){radius[i]=Math.sqrt(-2*Math.log((i+1)/65537));cosine[i]=Math.cos(2*Math.PI*i/65536);}
 let seed=0x74a6b32d;
 function nextNoise(){seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return seed&65535;}
 for(let i=0;i<grainBytes.length;i++){const u=nextNoise(),v=nextNoise();grainBytes[i]=Math.round(Math.max(0,Math.min(255,128+19*radius[u]*cosine[v])));}
 const noiseTex=mg.createTexture();mg.activeTexture(mg.TEXTURE0);mg.bindTexture(mg.TEXTURE_2D,noiseTex);
 mg.texParameteri(mg.TEXTURE_2D,mg.TEXTURE_MIN_FILTER,mg.NEAREST);mg.texParameteri(mg.TEXTURE_2D,mg.TEXTURE_MAG_FILTER,mg.NEAREST);mg.texParameteri(mg.TEXTURE_2D,mg.TEXTURE_WRAP_S,mg.CLAMP_TO_EDGE);mg.texParameteri(mg.TEXTURE_2D,mg.TEXTURE_WRAP_T,mg.CLAMP_TO_EDGE);
 mg.texImage2D(mg.TEXTURE_2D,0,mg.LUMINANCE,gradientW,gradientH,0,mg.LUMINANCE,mg.UNSIGNED_BYTE,grainBytes);mg.uniform1i(mg.getUniformLocation(pr,'filmNoise'),0);
 const clock=mg.getUniformLocation(pr,'t');mg.uniform2f(mg.getUniformLocation(pr,'size'),gradientW,gradientH);mg.viewport(0,0,gradientW,gradientH);
 let prev=-100;const start=performance.now();let epoch=Date.now();try{const saved=Number(sessionStorage.getItem("vidrata-gradient-epoch"));if(saved>0&&saved<=epoch)epoch=saved;else sessionStorage.setItem("vidrata-gradient-epoch",String(epoch))}catch(e){}
 let gradientTimer=0,slowFrames=0,lastTick=0;
 function morph(now){
  if(document.hidden&&(mobileEffects||firefoxDesktop))return;
  const interval=mobileEffects?1000/(mobileQuality===1?24:12):firefoxDesktop?42:33;
  const loading=(mobileEffects||firefoxDesktop)&&(document.documentElement.classList.contains("intro-wait")||document.documentElement.classList.contains("intro-play"));
  if((!loading||!morphReady)&&now-prev>=interval-1){
   mg.uniform1f(clock,backgroundReduced.matches?0:Math.max(0,(performance.timeOrigin+now-epoch)/1000));
   mg.drawArrays(mg.TRIANGLE_STRIP,0,4);prev=now;morphVersion++;
   if(!morphReady){morphReady=true;morphCanvas.classList.add("ready");}
  }
  if(mobileEffects&&!loading&&lastTick&&mobileQuality===1){
   slowFrames=now-lastTick>85?slowFrames+1:Math.max(0,slowFrames-1);
   if(slowFrames>=8)mobileQuality=0;
  }
  lastTick=now;
  if(!backgroundReduced.matches&&(!mobileEffects||mobileQuality!==0)){
   if(mobileEffects||firefoxDesktop)gradientTimer=setTimeout(()=>requestAnimationFrame(morph),Math.max(0,interval-12));
   else requestAnimationFrame(morph);
  }
 }
 document.addEventListener('visibilitychange',()=>{if(document.hidden){clearTimeout(gradientTimer);lastTick=0;}else if((mobileEffects||firefoxDesktop)&&!backgroundReduced.matches){clearTimeout(gradientTimer);requestAnimationFrame(morph);}});
 morph(start);
}catch(err){morphCanvas.style.display='none';}

}
function saveGradientFrame(){
 if(!morphReady)return;
 try{sessionStorage.setItem('vidrata-gradient-frame',morphCanvas.toDataURL('image/jpeg',.87))}catch(e){}
}
