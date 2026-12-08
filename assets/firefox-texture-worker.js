// Firefox-only: generate identical noise and preblurred title pixels off the main thread.
self.onmessage=({data:{id,kind,width,height,title,tileW,tileH}})=>{
 try{
 let bytes;
 if(kind==='noise'){
 const grainBytes=new Uint8Array(width*height);
 // Precalculate the two Box-Muller terms once, rather than evaluating
 // millions of logarithms and cosines during each document startup.
 const radius=new Float64Array(65536), cosine=new Float64Array(65536);
 for(let i=0;i<65536;i++){radius[i]=Math.sqrt(-2*Math.log((i+1)/65537));cosine[i]=Math.cos(2*Math.PI*i/65536);}
 let seed=0x74a6b32d;
 function nextNoise(){seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return seed&65535;}
 for(let i=0;i<grainBytes.length;i++){const u=nextNoise(),v=nextNoise();grainBytes[i]=Math.round(Math.max(0,Math.min(255,128+19*radius[u]*cosine[v])));}

 bytes=grainBytes;
 }else{
 const g=new OffscreenCanvas(tileW,tileH);const c=g.getContext('2d',{willReadFrequently:true});
 c.font='italic 900 160px Arial';const m=c.measureText(title),cap=c.measureText('H').actualBoundingBoxAscent||116;
 const left=m.actualBoundingBoxLeft,right=m.actualBoundingBoxRight,scale=tileH*.78/cap;
 c.save();c.translate(left*tileW/(left+right),tileH*.11+cap*scale);c.scale(tileW/(left+right),scale);c.fillStyle='white';c.fillText(title,0,0);c.restore();
 const tmp=new OffscreenCanvas(tileW,tileH);const tc=tmp.getContext('2d',{willReadFrequently:true});
 if(!('filter' in tc))throw Error('Offscreen canvas blur unsupported');
 tc.filter='blur(5.5px)';tc.drawImage(g,0,0);tc.filter='none';
 const soft=tc.getImageData(0,0,tileW,tileH);tc.clearRect(0,0,tileW,tileH);tc.filter='blur(1.15px)';tc.drawImage(g,0,0);tc.filter='none';
 const core=tc.getImageData(0,0,tileW,tileH);
 for(let j=0;j<core.data.length;j+=4){core.data[j]=core.data[j+3];core.data[j+1]=soft.data[j+3];core.data[j+2]=0;core.data[j+3]=255;}

 bytes=core.data;
 }
 self.postMessage({id,buffer:bytes.buffer},[bytes.buffer]);
 }catch(e){self.postMessage({id,error:String(e)});}
};
