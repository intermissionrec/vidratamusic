(() => {
  'use strict';
  if (window.vidrataConsent) return;
  const ID = 'G-EX0G6VR75V', KEY = 'vidrata-consent-v1', TTL = 180 * 86400000;
  const root = new URL('../', document.currentScript.src);
  const empty = {analytics:false, media:false};
  const get = () => {
    try {
      const c = JSON.parse(localStorage.getItem(KEY));
      if (c && typeof c.analytics === 'boolean' && typeof c.media === 'boolean' && Number.isFinite(c.time) && Date.now() - c.time < TTL) return c;
    } catch {}
    return null;
  };
  let choice = get(), loaded = false, mediaStarted = false, ready = false;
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
  function startMedia(){
    if (!ready || !choice?.media || mediaStarted) return;
    mediaStarted = true;
    document.querySelectorAll('iframe[data-consent-src]').forEach(frame=>{
      frame.src = frame.dataset.consentSrc;
      frame.hidden = false;
    });
    document.querySelectorAll('.vd-media-placeholder').forEach(el=>el.remove());
    document.querySelectorAll('[data-consent-script]').forEach(marker=>{
      if(marker.dataset.loaded)return;
      marker.dataset.loaded='1';
      const script = document.createElement('script');
      script.src = new URL(marker.dataset.consentScript,location.href);
      script.async = false;
      marker.after(script);
    });
  }
  let panel, analyticsCheck, mediaCheck, previousFocus;
  function setDetails(open){
    panel.querySelector(".vd-consent-details").hidden = !open;
    panel.querySelector(".vd-settings-toggle").setAttribute("aria-expanded",String(open));
  }
  function show(focus=false){
    if (!panel) return;
    previousFocus = document.activeElement;
    analyticsCheck.checked = !!choice?.analytics;
    mediaCheck.checked = !!choice?.media;
    setDetails(focus);
    panel.hidden = false;
    if(focus) analyticsCheck.focus({preventScroll:true});
  }
  function close(){
    panel.hidden = true;
    if(previousFocus && previousFocus !== document.body && previousFocus.isConnected) previousFocus.focus({preventScroll:true});
  }
  function save(analytics, media){
    const old = choice || empty;
    choice = {analytics,media,time:Date.now()};
    let stored = false;
    try{localStorage.setItem(KEY,JSON.stringify(choice));stored = true;}catch{}
    if(!analytics) {eraseAnalytics(); if(loaded)window.gtag('consent','update',denied);}
    close();
    if(stored && ((old.analytics && !analytics && loaded) || (old.media && !media && mediaStarted))){
      location.reload(); return;
    }
    if(!stored && !media && mediaStarted) {
      document.querySelectorAll('iframe[data-consent-src]').forEach(f=>{f.removeAttribute('src');f.hidden=true;});
      mediaStarted=false; makePlaceholders();
    }
    if(analytics)afterIntro(startAnalytics);
    if(media)startMedia();
  }

  window.vidrataConsent = {event,open:()=>show(true)};
  function makePlaceholders(){
    document.querySelectorAll('iframe[data-consent-src]').forEach(frame=>{
      if(frame.previousElementSibling?.classList.contains('vd-media-placeholder'))return;
      frame.hidden = true;
      const isYT = /youtube/i.test(frame.dataset.consentSrc);
      const box = document.createElement('div');
      box.className = 'music-player vd-media-placeholder '+(isYT?'youtube-player':'spotify-player');
      box.innerHTML = '<div class="vd-media-label">'+(isYT?'YOUTUBE':'SPOTIFY')+'</div><p>За вградения плеър е необходимо съгласие за външно съдържание.</p><button type="button" class="vd-consent-btn">НАСТРОЙКИ <span aria-hidden="true">↗</span></button>';
      box.querySelector('button').addEventListener('click',()=>show(true));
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
        <p>Използваме бисквитки за статистика (Google Analytics) и за вградените плеъри на YouTube и Spotify. <a class="vd-policy-link">Политика за поверителност</a> · <button type="button" class="vd-settings-toggle" aria-expanded="false" aria-controls="vd-consent-details">Настройки</button></p>
        <div class="vd-consent-actions">
          <button type="button" class="vd-consent-btn" data-choice="reject">САМО НЕОБХОДИМИТЕ</button>
          <button type="button" class="vd-consent-btn" data-choice="accept">ПРИЕМАМ ВСИЧКИ</button>
        </div>
        <div class="vd-consent-details" id="vd-consent-details" hidden>
          <div class="vd-consent-options">
            <label><span>Статистика <small>Google Analytics</small></span><input id="vd-analytics" type="checkbox" role="switch"><i aria-hidden="true"></i></label>
            <label><span>Външно съдържание <small>YouTube / Spotify</small></span><input id="vd-media" type="checkbox" role="switch"><i aria-hidden="true"></i></label>
          </div>
          <button type="button" class="vd-consent-btn vd-save-choice" data-choice="save">ЗАПАЗИ ИЗБОРА</button>
        </div>
      </div>`;
    panel.querySelector('.vd-policy-link').href = new URL('privacy/',root).href;
    document.body.append(panel);
    analyticsCheck = panel.querySelector('#vd-analytics');
    mediaCheck = panel.querySelector('#vd-media');
    panel.querySelector('.vd-settings-toggle').onclick=()=>setDetails(panel.querySelector('.vd-consent-details').hidden);
    panel.querySelector('[data-choice="reject"]').onclick=()=>save(false,false);
    panel.querySelector('[data-choice="accept"]').onclick=()=>save(true,true);
    panel.querySelector('[data-choice="save"]').onclick=()=>save(analyticsCheck.checked,mediaCheck.checked);
    // Keep reopening accessible from the original footer; never trigger the portrait pulse.
    const trigger = document.createElement('button');
    trigger.type='button';trigger.className='vd-consent-trigger';trigger.textContent='БИСКВИТКИ';
    panel.id='vd-consent-panel';trigger.setAttribute('aria-controls','vd-consent-panel');
    trigger.addEventListener('click',()=>show(true));
    const copyright=document.querySelector('.copyright');
    if(copyright)copyright.before(trigger);
    else document.querySelector('.vd-privacy-actions')?.append(trigger);
    if(choice?.media)startMedia();else makePlaceholders();
    if(choice?.analytics)afterIntro(startAnalytics);
    if(!choice) afterIntro(()=>{if(!choice)show();});
    document.addEventListener('click',e=>{
      if(e.target.closest?.('.discover'))event('discover_click');
    },true);
    window.addEventListener('storage',e=>{
      if(e.key!==KEY && e.key!==null)return;
      const next=get();
      if((loaded && !next?.analytics) || (mediaStarted && !next?.media)) {
        eraseAnalytics();location.reload();return;
      }
      choice=next;
      if(choice?.analytics)startAnalytics();
      if(choice?.media)startMedia();
      if(choice)close();else show();
    });
    window.addEventListener('pageshow',e=>{
      if(!e.persisted)return;
      const next=get();
      if(!!next?.analytics!==!!choice?.analytics || !!next?.media!==!!choice?.media || !!next!==!!choice)location.reload();
    });
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
