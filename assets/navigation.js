const site=document.querySelector('#site'),panel=document.querySelector('#panel'),content=document.querySelector('#content'),cursor=document.querySelector('.cursor');
const menu=document.querySelector('.glass-menu'),toggle=menu.querySelector('.menu-toggle'),menuLinks=menu.querySelector('.menu-reveal');
function setMenu(open){menu.classList.toggle('expanded',open);toggle.setAttribute('aria-expanded',String(open));toggle.setAttribute('aria-label',open?'Затвори менюто':'Отвори менюто');menuLinks.inert=!open;}
toggle.addEventListener('click',()=>setMenu(!menu.classList.contains('expanded')));
document.addEventListener('click',e=>{if(!menu.contains(e.target))setMenu(false)});
let routeTimer=0;
const route=document.documentElement.dataset.route;
const siteRoot=new URL('../',document.currentScript.src);
function navigateTo(link){
 setMenu(false);
 const url=new URL(link,location.href);
 if(url.pathname===location.pathname&&url.search===location.search)return;
 clearTimeout(routeTimer);
 if(matchMedia('(prefers-reduced-motion: reduce)').matches){saveGradientFrame();location.assign(url.href);return}
 try{sessionStorage.setItem('vidrata-route-arrival',(/(?:^|\/)(music|about)(?:\.html|\/)?$/.exec(url.pathname)||[])[1]||'home')}catch(e){}
 site.classList.add('page-changing','page-out');
 routeTimer=setTimeout(()=>{saveGradientFrame();location.assign(url.href)},140);
}
document.querySelectorAll('a[data-route-link]').forEach(a=>a.addEventListener('click',e=>{
 if(e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
 e.preventDefault();navigateTo(a.href);
}));
document.addEventListener('keydown',e=>{if(e.key==='Escape'){if(menu.classList.contains('expanded')){setMenu(false);toggle.focus()}else if(route!=='home')navigateTo(siteRoot.href)}});
function finishArrival(){
 clearTimeout(routeTimer);site.classList.remove('page-out','page-changing');
 const root=document.documentElement;
 if(!root.classList.contains('route-arriving'))return;
 const images=[...document.querySelectorAll(route==='home'?'.portrait-fallback':'.about-image img')];
 const ready=Promise.allSettled(images.map(img=>img.decode?img.decode():Promise.resolve()));
 Promise.race([ready,new Promise(resolve=>setTimeout(resolve,100))]).then(()=>{
  requestAnimationFrame(()=>requestAnimationFrame(()=>{
   root.classList.add('route-entering');root.classList.remove('route-arriving');
   const target=document.querySelector(route==='home'?'.portrait-exposure':'.panel.open');
   const finish=()=>root.classList.remove('route-entering');
   target?.addEventListener('animationend',e=>{if(e.animationName==='route-resolve')finish()},{once:true});
   setTimeout(finish,900);
  }));
 });
}
finishArrival();window.addEventListener('pageshow',e=>{if(e.persisted){document.documentElement.classList.remove('route-arriving','route-entering');finishArrival()}});
document.addEventListener('contextmenu',e=>e.preventDefault());
document.addEventListener('dragstart',e=>e.preventDefault());
document.addEventListener('selectstart',e=>e.preventDefault());
document.getElementById('copyright-year').textContent=new Date().getFullYear();

// Warm the real destination documents and their route-specific resources
// after the current page has rendered, without starting third-party players.
const routeAssets={
 'home':['portrait-initial.webp','portrait.png','glasses.png','home-effects.js'],
 'about':['about-portrait.jpg'],
 'music':['music-player.js']
};
const warmed=new Set();
function warmRoute(href){
 if(navigator.connection?.saveData||/2g/.test(navigator.connection?.effectiveType||''))return;
 const url=new URL(href,location.href);
 if(url.origin!==location.origin)return;
 const name=url.pathname===siteRoot.pathname?'home':url.pathname.slice(siteRoot.pathname.length).replace(/\/$/,'');
 if(!Object.hasOwn(routeAssets,name)||url.pathname===location.pathname)return;
 for(const asset of [url.href,...routeAssets[name].map(a=>new URL("assets/"+a,siteRoot).href)]){
  if(warmed.has(asset))continue;warmed.add(asset);
  const link=document.createElement('link');link.rel='prefetch';link.href=asset;document.head.append(link);
 }
}
const otherRoutes=[...document.querySelectorAll('a[data-route-link]')];
for(const a of otherRoutes){
 a.addEventListener('pointerenter',()=>warmRoute(a.href),{passive:true});
 a.addEventListener('focus',()=>warmRoute(a.href));
 a.addEventListener('touchstart',()=>warmRoute(a.href),{passive:true});
}
function warmOtherPages(){
 const task=()=>otherRoutes.forEach(a=>warmRoute(a.href));
 if('requestIdleCallback' in window)requestIdleCallback(task,{timeout:2500});else setTimeout(task,300);
}
if(document.readyState==='complete')warmOtherPages();else window.addEventListener('load',warmOtherPages,{once:true});
