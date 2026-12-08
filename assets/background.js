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

function saveGradientFrame(){
 if(!morphReady)return;
 try{sessionStorage.setItem('vidrata-gradient-frame',morphCanvas.toDataURL('image/jpeg',.87))}catch(e){}
}
