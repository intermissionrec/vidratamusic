(() => {
  'use strict';
  if (window.vidrataConsent) return;
  const ID = 'G-EX0G6VR75V', KEY = 'vidrata-consent-v1', TTL = 180 * 86400000;
  const root = new URL('../', document.currentScript.src);
  const providers = ['youtube','spotify'];
  const empty = {analytics:null,youtube:false,spotify:false,time:0};
  const get = () => {
    try {
      const c = JSON.parse(localStorage.getItem(KEY));
      if(c && Number.isFinite(c.time) && Date.now()-c.time < TTL) {
        // Preserve previously recorded consent; older versions used one combined media flag.
        if(typeof c.analytics === 'boolean' && typeof c.media === 'boolean')
          return {analytics:c.analytics,youtube:c.media,spotify:c.media,time:c.time};
        if((c.analytics===null || typeof c.analytics==='boolean') &&
           providers.every(p=>typeof c[p]==='boolean')) return c;
      }
    } catch {}
    return {...empty};
  };
  let choice=get(), loaded=false, ready=false;
  const started=new Set();
  window.dataLayer = window.dataLayer || [];
  window.gtag = window.gtag || function(){window.dataLayer.push(arguments);};
  const denied = {ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied',analytics_storage:'denied'};
  window.gtag('consent','default',denied);
  window['ga-disable-'+ID] = true;

  function afterIntro(fn){
    const html=document.documentElement;
    if(!html.matches('.intro-wait,.intro-play')){fn();return;}
    let done=false;
    const finish=()=>{if(done)return;done=true;observer.disconnect();clearTimeout(timeout);fn();};
    const observer=new MutationObserver(()=>{if(!html.matches('.intro-wait,.intro-play'))finish();});
    observer.observe(html,{attributes:true,attributeFilter:['class']});
    const timeout=setTimeout(finish,6500);
  }
  function startAnalytics(){
    if (!choice?.analytics) return;
    if(loaded){
      if(window['ga-disable-'+ID]){
        window['ga-disable-'+ID]=false;
        window.gtag('consent','update',{...denied,analytics_storage:'granted'});
      }
      return;
    }
    loaded = true;
    window['ga-disable-'+ID] = false;
    window.gtag('consent','update',{...denied,analytics_storage:'granted'});
    window.gtag('js',new Date());
    window.gtag('config',ID,{allow_google_signals:false,allow_ad_personalization_signals:false,cookie_expires:15552000,cookie_update:false});
    const script = document.createElement('script');
    script.async = true;
    script.src = 'https://www.googletagmanager.com/gtag/js?id='+ID;
    document.head.append(script);
  }
  function eraseAnalytics(){
    window['ga-disable-'+ID] = true;
    for (const raw of document.cookie.split(';')){
      const name = raw.split('=')[0].trim();
      if (!/^_ga(?:_|$)/.test(name)) continue;
      for (const domain of ['',location.hostname,'.'+location.hostname,'.alexvidrata.com']){
        document.cookie = name+'=; Max-Age=0; Path=/; SameSite=Lax'+(domain?'; Domain='+domain:'');
      }
    }
  }
  if(!choice?.analytics)eraseAnalytics();
  function event(name, params={}){
    if (choice?.analytics && loaded) window.gtag('event',name,params);
  }
  function providerOf(frame){
    try{
      const hostname=new URL(frame.dataset.consentSrc).hostname;
      if(/(^|\.)youtube(?:-nocookie)?\.com$/i.test(hostname))return 'youtube';
      if(/(^|\.)spotify\.com$/i.test(hostname))return 'spotify';
    }catch{}
    return null;
  }
  function startMedia(){
    if(!ready)return;
    for(const provider of providers){
      if(!choice[provider] || started.has(provider))continue;
      const frames=[...document.querySelectorAll('iframe[data-consent-src]')].filter(f=>providerOf(f)===provider);
      if(!frames.length)continue;
      started.add(provider);
      for(const frame of frames){
        const placeholder=frame.previousElementSibling;
        if(placeholder?.classList.contains('vd-media-placeholder'))placeholder.remove();
        frame.src=frame.dataset.consentSrc;
        frame.hidden=false;
      }
      document.querySelectorAll('[data-consent-script]').forEach(marker=>{
        if((marker.dataset.consentProvider || 'youtube') !== provider || marker.dataset.loaded)return;
        marker.dataset.loaded='1';
        const script=document.createElement('script');
        script.src=new URL(marker.dataset.consentScript,location.href);
        script.async=false;
        marker.after(script);
      });
    }
  }
  let panel, youtubeCheck, spotifyCheck, previousFocus;
  function setDetails(open){
    if(!panel)return;
    panel.querySelector('.vd-consent-details').hidden=!open;
    youtubeCheck.checked=choice.youtube;
    spotifyCheck.checked=choice.spotify;
  }
  function show(settings=false){
    if(!panel)return;
    previousFocus=document.activeElement;
    setDetails(settings);
    panel.hidden=false;
    if(settings)youtubeCheck.focus({preventScroll:true});
  }
  function close(){
    if(!panel || panel.hidden)return;
    panel.hidden=true;
    if(previousFocus && previousFocus!==document.body && previousFocus.isConnected)previousFocus.focus({preventScroll:true});
  }
  function stopMedia(provider){
    document.querySelectorAll('iframe[data-consent-src]').forEach(frame=>{
      if(providerOf(frame)!==provider)return;
      frame.removeAttribute('src');frame.hidden=true;
    });
    started.delete(provider);
  }
  function commit(changes, dismiss=false){
    const old=choice;
    choice={...choice,...changes,time:Date.now()};
    let stored=false;
    try{localStorage.setItem(KEY,JSON.stringify(choice));stored=true;}catch{}
    if(!choice.analytics){
      eraseAnalytics();
      if(loaded && old.analytics)window.gtag('consent','update',denied);
    }
    const revoked=providers.filter(p=>old[p] && !choice[p] && started.has(p));
    if(stored && ((loaded && old.analytics && !choice.analytics) || revoked.length)){
      location.reload();return;
    }
    revoked.forEach(stopMedia);
    if(revoked.length)makePlaceholders();
    if(choice.analytics)afterIntro(startAnalytics);
    startMedia();
    if(dismiss && choice.analytics!==null)close();
    else if(dismiss)setDetails(false);
    else if(panel && !panel.hidden && !panel.querySelector('.vd-consent-details').hidden)setDetails(true);
  }

  window.vidrataConsent={event,open:()=>show(true)};
  function makePlaceholders(){
    document.querySelectorAll('iframe[data-consent-src]').forEach(frame=>{
      const provider=providerOf(frame);
      if(!provider || choice[provider] || frame.previousElementSibling?.classList.contains('vd-media-placeholder'))return;
      frame.hidden=true;
      const platform=provider==='youtube'?'YouTube':'Spotify';
      const box=document.createElement('div');
      box.className='music-player vd-media-placeholder '+provider+'-player';
      box.innerHTML='<p>При зареждане на плеъра '+platform+' може да обработва данни и да използва бисквитки.</p><button type="button" class="vd-consent-btn">ЗАРЕДИ '+platform.toUpperCase()+' <span aria-hidden="true">↗</span></button>';
      box.querySelector('button').addEventListener('click',()=>commit({[provider]:true}));
      frame.before(box);
    });
  }
  function init(){
    if(ready)return;
    ready=true;
    panel = document.createElement('aside');
    panel.className = 'vd-consent';
    panel.hidden = true;
    panel.setAttribute('aria-label','Настройки за бисквитки');
    panel.innerHTML = `
      <div class="vd-consent-body">
        <p>Използваме Google Analytics, за да измерваме посещаемостта на сайта. <a class="vd-policy-link">Политика за поверителност</a></p>
        <div class="vd-consent-actions">
          <button type="button" class="vd-consent-btn" data-choice="reject">ОТКАЗВАМ</button>
          <button type="button" class="vd-consent-btn" data-choice="accept">ПРИЕМАМ</button>
        </div>
        <div class="vd-consent-details" id="vd-consent-details" hidden>
          <div class="vd-consent-options">
            <label><span>YouTube <small>Вграден плеър</small></span><input id="vd-youtube" type="checkbox" role="switch"><i aria-hidden="true"></i></label>
            <label><span>Spotify <small>Вграден плеър</small></span><input id="vd-spotify" type="checkbox" role="switch"><i aria-hidden="true"></i></label>
          </div>
          <button type="button" class="vd-consent-btn vd-save-choice" data-choice="save">ЗАПАЗИ НАСТРОЙКИТЕ ЗА ПЛЕЪРИ</button>
        </div>
      </div>`;
    panel.querySelector('.vd-policy-link').href=new URL('privacy/',root).href;
    document.body.append(panel);
    youtubeCheck=panel.querySelector('#vd-youtube');
    spotifyCheck=panel.querySelector('#vd-spotify');
    panel.querySelector('[data-choice="reject"]').onclick=()=>commit({analytics:false},true);
    panel.querySelector('[data-choice="accept"]').onclick=()=>commit({analytics:true},true);
    panel.querySelector('[data-choice="save"]').onclick=()=>commit({youtube:youtubeCheck.checked,spotify:spotifyCheck.checked},true);
    // Keep reopening accessible from the original footer; never trigger the portrait pulse.
    const trigger = document.createElement('button');
    trigger.type='button';trigger.className='vd-consent-trigger';trigger.textContent='БИСКВИТКИ';
    panel.id='vd-consent-panel';trigger.setAttribute('aria-controls','vd-consent-panel');
    trigger.addEventListener('click',()=>show(true));
    const copyright=document.querySelector('.copyright');
    // The copyright group owns the existing footer reveal animation.
    if(copyright)copyright.prepend(trigger);
    else document.querySelector('.vd-privacy-actions')?.append(trigger);
    makePlaceholders();startMedia();
    if(choice?.analytics)afterIntro(startAnalytics);
    if(choice.analytics===null)afterIntro(()=>{if(choice.analytics===null)show();});
    document.addEventListener('click',e=>{
      if(e.target.closest?.('.discover'))event('discover_click');
    },true);
    window.addEventListener('storage',e=>{
      if(e.key!==KEY && e.key!==null)return;
      const next=get();
      if((loaded && !next.analytics) || providers.some(p=>started.has(p) && !next[p])){
        if(!next.analytics){eraseAnalytics();if(loaded)window.gtag('consent','update',denied);}
        location.reload();return;
      }
      choice=next;
      if(choice.analytics)afterIntro(startAnalytics);
      makePlaceholders();startMedia();
      if(choice.analytics===null)show();else close();
    });
    window.addEventListener('pageshow',e=>{
      if(!e.persisted)return;
      const next=get();
      if(next.analytics!==choice.analytics || providers.some(p=>next[p]!==choice[p]))location.reload();
    });
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
