// Shared head initialization, favicon, and common metadata.
const headRoot=new URL('../',document.currentScript.src);
(() => {
 const favicon=document.createElement('link');favicon.rel='icon';favicon.type='image/svg+xml';favicon.href=new URL('assets/favicon.svg',headRoot);document.head.append(favicon);
 const theme=document.createElement('meta');theme.name='theme-color';theme.content='#0a0a0a';document.head.append(theme);
})();
// Reloading Home replays its full intro; internal navigation retains the route transition.
const isHomeReload=document.documentElement.dataset.route==='home'&&
 (performance.getEntriesByType('navigation')[0]?.type==='reload'||performance.navigation?.type===1);
try{
 if(isHomeReload){
  sessionStorage.removeItem('vidrata-route-arrival');
  sessionStorage.removeItem('vidrata-gradient-frame');
  sessionStorage.removeItem('vidrata-gradient-epoch');
 }else if(sessionStorage.getItem('vidrata-route-arrival')===document.documentElement.dataset.route){
  sessionStorage.removeItem('vidrata-route-arrival');
  document.documentElement.classList.add('route-arriving');
 }
}catch(e){}
let firstSiteVisit=true;
try{
 firstSiteVisit=sessionStorage.getItem('vidrata-site-visited')!=='1';
 sessionStorage.setItem('vidrata-site-visited','1');
}catch(e){try{firstSiteVisit=!document.referrer||new URL(document.referrer).origin!==location.origin}catch(e){}}

if(document.documentElement.dataset.route==='home'&&(location.hash==='#music'||location.hash==='#about'))location.replace(new URL(location.hash.slice(1)+'/',headRoot).href);
if(document.documentElement.dataset.route==='home'&&(firstSiteVisit||isHomeReload)&&!document.documentElement.classList.contains('route-arriving')&&!matchMedia('(prefers-reduced-motion: reduce)').matches){document.documentElement.classList.add('intro-wait');setTimeout(()=>document.documentElement.classList.remove('intro-wait'),4000)}
if(!matchMedia('(prefers-reduced-motion: reduce)').matches&&!document.documentElement.classList.contains('intro-wait'))document.documentElement.classList.add('route-arriving');
try{const frame=sessionStorage.getItem('vidrata-gradient-frame');if(frame&&frame.startsWith('data:image/jpeg;base64,'))document.documentElement.style.setProperty('--gradient-fallback','url("'+frame+'")')}catch(e){}

// Consent is first-party and the Google tag is loaded only after opt-in.
(() => {
 const style=document.createElement('link');style.rel='stylesheet';style.href=new URL('assets/consent.css',headRoot);document.head.append(style);
 const script=document.createElement('script');script.src=new URL('assets/consent.js',headRoot);script.async=true;document.head.append(script);
})();
