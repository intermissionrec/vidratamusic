// Shared header. Runs synchronously before navigation.js.
(() => {
 const script=document.currentScript;
 const base=new URL('../',script.src).href;
 const html="<header class=\"header\"><div class=\"frame-brand\"><a class=\"brand\" href=\"__ROOT__\" data-route-link aria-label=\"Vidrata — начало\"><img src=\"__ROOT__assets/logo.png\" alt=\"VIDRATA\"></a></div><nav class=\"nav glass-menu\" aria-label=\"Основна навигация\"><canvas id=\"nav-glass\" aria-hidden=\"true\"></canvas><div class=\"menu-head\"><button class=\"menu-toggle\" type=\"button\" aria-label=\"Отвори менюто\" aria-expanded=\"false\" aria-controls=\"menu-links\"><span class=\"burger\" aria-hidden=\"true\"><i></i><i></i><i></i></span></button></div><div class=\"menu-reveal\" id=\"menu-links\" inert><div class=\"menu-list\"><a href=\"__ROOT__\" data-route-link data-page=\"home\">НАЧАЛО</a><a href=\"__ROOT__music/\" data-route-link data-page=\"music\">МУЗИКА</a><a href=\"__ROOT__about/\" data-route-link data-page=\"about\">ЗА МЕН</a></div></div></nav></header>";
 script.insertAdjacentHTML('beforebegin',html.replaceAll('__ROOT__',base));
 const active=document.querySelector('.menu-list [data-page="'+document.documentElement.dataset.route+'"]');
 if(active){active.classList.add('active');active.setAttribute('aria-current','page');}
})();
