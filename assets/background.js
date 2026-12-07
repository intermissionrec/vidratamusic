const backgroundReduced=matchMedia('(prefers-reduced-motion: reduce)');
const morphCanvas=document.querySelector('#gradient-morph');
let morphReady=false;
try{
 const mg=morphCanvas.getContext('webgl',{alpha:false,preserveDrawingBuffer:true,antialias:false});
 if(!mg)throw Error('WebGL unavailable');
 morphCanvas.width=2160;morphCanvas.height=1440;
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
 const grainBytes=new Uint8Array(2160*1440);
 // Precalculate the two Box-Muller terms once, rather than evaluating
 // millions of logarithms and cosines during each document startup.
 const radius=new Float64Array(65536), cosine=new Float64Array(65536);
 for(let i=0;i<65536;i++){radius[i]=Math.sqrt(-2*Math.log((i+1)/65537));cosine[i]=Math.cos(2*Math.PI*i/65536);}
 let seed=0x74a6b32d;
 function nextNoise(){seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return seed&65535;}
 for(let i=0;i<grainBytes.length;i++){const u=nextNoise(),v=nextNoise();grainBytes[i]=Math.round(Math.max(0,Math.min(255,128+19*radius[u]*cosine[v])));}
 const noiseTex=mg.createTexture();mg.activeTexture(mg.TEXTURE0);mg.bindTexture(mg.TEXTURE_2D,noiseTex);
 mg.texParameteri(mg.TEXTURE_2D,mg.TEXTURE_MIN_FILTER,mg.NEAREST);mg.texParameteri(mg.TEXTURE_2D,mg.TEXTURE_MAG_FILTER,mg.NEAREST);mg.texParameteri(mg.TEXTURE_2D,mg.TEXTURE_WRAP_S,mg.CLAMP_TO_EDGE);mg.texParameteri(mg.TEXTURE_2D,mg.TEXTURE_WRAP_T,mg.CLAMP_TO_EDGE);
 mg.texImage2D(mg.TEXTURE_2D,0,mg.LUMINANCE,2160,1440,0,mg.LUMINANCE,mg.UNSIGNED_BYTE,grainBytes);mg.uniform1i(mg.getUniformLocation(pr,'filmNoise'),0);
 const clock=mg.getUniformLocation(pr,'t');mg.uniform2f(mg.getUniformLocation(pr,'size'),2160,1440);mg.viewport(0,0,2160,1440);
 let prev=-100;const start=performance.now();let epoch=Date.now();try{const saved=Number(sessionStorage.getItem("vidrata-gradient-epoch"));if(saved>0&&saved<=epoch)epoch=saved;else sessionStorage.setItem("vidrata-gradient-epoch",String(epoch))}catch(e){}
 function morph(now){if(now-prev>=33){mg.uniform1f(clock,backgroundReduced.matches?0:Math.max(0,(performance.timeOrigin+now-epoch)/1000));mg.drawArrays(mg.TRIANGLE_STRIP,0,4);prev=now;if(!morphReady){morphReady=true;morphCanvas.classList.add("ready");}}if(!backgroundReduced.matches)requestAnimationFrame(morph);}
 morph(start);
}catch(err){morphCanvas.style.display='none';}

function saveGradientFrame(){
 if(!morphReady)return;
 try{sessionStorage.setItem('vidrata-gradient-frame',morphCanvas.toDataURL('image/jpeg',.87))}catch(e){}
}
