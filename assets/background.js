const backgroundReduced={matches:false};
const morphCanvas=document.querySelector('#gradient-morph');
let morphReady=false;
// A connected mouse takes precedence over touchscreen capabilities or a narrow window.
const desktopPointer=matchMedia('(any-pointer: fine)').matches&&matchMedia('(any-hover: hover)').matches;
const mobileEffects=!desktopPointer&&(matchMedia('(pointer: coarse)').matches||matchMedia('(any-pointer: coarse)').matches||navigator.maxTouchPoints>0);
document.documentElement.dataset.effectsMode=mobileEffects?'mobile':'desktop';
const mobileLowPower=mobileEffects&&(navigator.deviceMemory<=2||navigator.hardwareConcurrency<=2||navigator.connection?.saveData);
let mobileQuality=mobileLowPower?0:1;
let morphVersion=0;
const gradientW=mobileEffects?720:1440,gradientH=mobileEffects?480:960;
try{
 const mg=morphCanvas.getContext('webgl',{alpha:false,preserveDrawingBuffer:true,antialias:false});
 if(!mg)throw Error('WebGL unavailable');
 morphCanvas.width=gradientW;morphCanvas.height=gradientH;
 const compile=(type,source)=>{const sh=mg.createShader(type);mg.shaderSource(sh,source);mg.compileShader(sh);if(!mg.getShaderParameter(sh,mg.COMPILE_STATUS))throw Error(mg.getShaderInfoLog(sh));return sh};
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
 vec2 shift=vec2(0.);float rim=0.;float light=0.;float glow=0.;
 if(pulseCount>0.){
 for(int i=0;i<4;i++){
 if(float(i)>=pulseCount)break;
 vec4 q=pulses[i];vec2 delta=point-q.xy;
 float d=(length(delta)-q.z)/bandWidth;
 float b=exp(-d*d*1.6)*q.w;
 shift+=delta/max(length(delta),.001)*sin(d*2.)*b*bandWidth*5.;
 float edge=(d+.65)*3.2;rim+=exp(-edge*edge)*q.w;
 if(d<4.+20./bandWidth && d> -6.-trail[i]){
 vec2 v=vec2((point.x-40.)/max(1.,viewSize.x-80.),point.y/viewSize.y);
 if(v.x>=0.&&v.x<=1.&&v.y>=0.&&v.y<=1.){
 vec2 tile=vec2(mod(titleIndex[i],4.),floor(titleIndex[i]/4.));
 vec2 mask=texture2D(titles,(tile+clamp(v,vec2(.001,.002),vec2(.999,.998)))/vec2(4.,5.)).rg;
 float lead=4.+20./bandWidth;
 float after=6.+trail[i];
 float halo=smoothstep(-after,-1.,d)*(1.-smoothstep(0.,lead,d));
 float core=exp(-d*d*.65)*.82;
 light+=mask.r*(core+halo*.20)*fade[i];
 glow+=mask.g*halo*.43*fade[i];
 }
 }
 }}
 vec3 color=gradient(clamp(uv+shift/max(screenRect.zw,vec2(1.)),0.,1.));
 color=mix(color,vec3(.83),clamp(rim*.16,0.,1.));
 vec3 ink=vec3(1.,.57,.57)*clamp(light+glow,0.,1.);
 gl_FragColor=vec4(1.-(1.-color)*(1.-ink),1.);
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
 const U={};for(const n of ['pulses[0]','titleIndex[0]','trail[0]','fade[0]','screenRect','viewSize','pulseCount','bandWidth','size','titles'])U[n]=mg.getUniformLocation(pr,n);
 const atlasTex=mg.createTexture();mg.activeTexture(mg.TEXTURE1);mg.bindTexture(mg.TEXTURE_2D,atlasTex);
 for(const k of [mg.TEXTURE_WRAP_S,mg.TEXTURE_WRAP_T])mg.texParameteri(mg.TEXTURE_2D,k,mg.CLAMP_TO_EDGE);
 for(const k of [mg.TEXTURE_MIN_FILTER,mg.TEXTURE_MAG_FILTER])mg.texParameteri(mg.TEXTURE_2D,k,mg.LINEAR);
 mg.texImage2D(mg.TEXTURE_2D,0,mg.RGBA,1,1,0,mg.RGBA,mg.UNSIGNED_BYTE,new Uint8Array(4));mg.uniform1i(U.titles,1);mg.activeTexture(mg.TEXTURE0);
 const songs=["МИНАЛИ","BANDOLERO","БЕЛЯ","MOVIE","PICK UP THE PHONE","LEGACY","КЪСИ ДЪЛГИ","В.О.М.У.","ВАДЯ ЛЕВ","САМОЛЕТЕН РЕЖИМ","GTA","LEGATO","MONEY $$$","ДОБРИ","WOW","IG МОДЕЛИ","СМЕТКАТА"];
 let atlasReady=false;
 function prepareTitles(){
 if(atlasReady||mobileEffects)return;
 const a=document.createElement('canvas');a.width=2048;a.height=1280;const ac=a.getContext('2d');
 const g=document.createElement('canvas');g.width=512;g.height=256;const c=g.getContext('2d',{willReadFrequently:true});
 const temp=document.createElement('canvas');temp.width=512;temp.height=256;const tc=temp.getContext('2d',{willReadFrequently:true});
 songs.forEach((title,i)=>{
 c.clearRect(0,0,512,256);c.font='italic 900 100px Arial';const m=c.measureText(title),cap=c.measureText('H').actualBoundingBoxAscent||73;
 const left=m.actualBoundingBoxLeft,right=m.actualBoundingBoxRight,scale=199.68/cap;
 c.save();c.translate(left*512/(left+right),28.16+cap*scale);c.scale(512/(left+right),scale);c.fillStyle='white';c.fillText(title,0,0);c.restore();
 tc.clearRect(0,0,512,256);tc.filter='blur(4px)';tc.drawImage(g,0,0);tc.filter='none';
 const core=c.getImageData(0,0,512,256),soft=tc.getImageData(0,0,512,256);
 for(let j=0;j<core.data.length;j+=4){core.data[j]=core.data[j+3];core.data[j+1]=soft.data[j+3];core.data[j+2]=0;core.data[j+3]=255;}
 ac.putImageData(core,(i%4)*512,Math.floor(i/4)*256);
 });
 mg.activeTexture(mg.TEXTURE1);mg.bindTexture(mg.TEXTURE_2D,atlasTex);mg.texImage2D(mg.TEXTURE_2D,0,mg.RGBA,mg.RGBA,mg.UNSIGNED_BYTE,a);mg.activeTexture(mg.TEXTURE0);atlasReady=true;
 }
 const queue=[],pv=new Float32Array(16),ids=new Float32Array(4),tr=new Float32Array(4),fa=new Float32Array(4);
 let song=0,quality=0,desktopSlow=0,raf=0;
 window.VidrataBackdrop={pulse(x,y,band){if(mobileEffects)return;prepareTitles();queue.push({x,y,band,start:performance.now(),id:song++%songs.length});if(queue.length>4)queue.shift();clearTimeout(gradientTimer);if(!raf)raf=requestAnimationFrame(morph);},cancel(){queue.length=0;}};
 if(!mobileEffects&&document.querySelector('.original')){const preload=()=>prepareTitles();setTimeout(()=>{if('requestIdleCallback'in window)requestIdleCallback(preload,{timeout:2500});else preload();},2600);}
 const clock=mg.getUniformLocation(pr,'t');mg.uniform2f(mg.getUniformLocation(pr,'size'),gradientW,gradientH);mg.viewport(0,0,gradientW,gradientH);
 let prev=-100;const start=performance.now();let epoch=Date.now();try{const saved=Number(sessionStorage.getItem("vidrata-gradient-epoch"));if(saved>0&&saved<=epoch)epoch=saved;else sessionStorage.setItem("vidrata-gradient-epoch",String(epoch))}catch(e){}
 let gradientTimer=0,slowFrames=0,lastTick=0;
 function morph(now){
  raf=0;if(document.hidden)return;
  while(queue.length&&now-queue[0].start>=1950)queue.shift();
  const active=queue.length>0;
  const interval=mobileEffects?1000/(mobileQuality===1?24:12):active?(quality===2?33:16):42;
  const loading=(document.documentElement.classList.contains("intro-wait")||document.documentElement.classList.contains("intro-play"));
  if((!loading||!morphReady)&&now-prev>=interval-1){
   if(!mobileEffects&&active&&lastTick&&now-lastTick>32&&now-lastTick<250){if(++desktopSlow>=10&&quality<2){quality++;desktopSlow=0;const w=quality===1?1080:900; morphCanvas.width=w;morphCanvas.height=w*2/3;mg.viewport(0,0,w,w*2/3);mg.uniform2f(U.size,w,w*2/3);}}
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
   if(!morphReady){morphReady=true;morphCanvas.classList.add("ready");}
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

function saveGradientFrame(){
 if(!morphReady)return;
 try{sessionStorage.setItem('vidrata-gradient-frame',morphCanvas.toDataURL('image/jpeg',.87))}catch(e){}
}
