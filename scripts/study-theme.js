/* Study OS screen settings: theme auto (follow device) / dark / light, the collapsed sidebar, and focus mode.
   Writes only its own three keys (studyos.theme.v1, studyos.nav.v1, studyos.focus.v1); none is study data or part of backups.
   Loaded in <head>, so a collapsed sidebar is applied before the first paint. */
(function(){
 'use strict';
 var KEY='studyos.theme.v1',root=document.documentElement;
 function read(){try{var v=localStorage.getItem(KEY);return v==='dark'||v==='light'?v:'auto';/* warm paper removed (owner, 1 Dec 2026): a saved 'warm' now reads as auto */}catch(e){return 'auto';}}
 /* warm = the light theme with warm paper colours (class .warm), so every light-mode rule still applies */
 function apply(m){root.classList.toggle('warm',m==='warm');if(m==='auto')root.removeAttribute('data-theme');else root.setAttribute('data-theme',m==='warm'?'light':m);}
 var mode=read();apply(mode);
 /* the pages have their own dark colours: the Dark Reader extension must not paint over them, it hides thin lines (owner, 25 Dec 2026) */
 if(!document.querySelector('meta[name="darkreader-lock"]')){var lock=document.createElement('meta');lock.name='darkreader-lock';document.head.appendChild(lock);}
 /* page-change animation opt-in: it must be known before the first paint, a later stylesheet is too late and logs an error */
 /* not on subject pages: WebKit crashes while the transition runs into the Accounting quiz on landscape tablets (23 Dec 2026) */
 try{if(!/\/subjects\//.test(location.pathname)){var vt=document.createElement('style');vt.textContent='@view-transition{navigation:auto}';document.head.appendChild(vt);
  /* leaving for a subject page, which has no animation: skip it here, or the browser logs an error */
  addEventListener('pageswap',function(e){var v=e.viewTransition,to=e.activation&&e.activation.entry;if(v&&to&&/\/subjects\//.test(to.url)){v.ready.catch(function(){});v.finished.catch(function(){});v.skipTransition();}});}}catch(e){}
 /* loading screen (owner, 22 Dec 2026): the app logo and a small ring until the page has loaded, so the window is never an empty dark box.
    It shows only after 150 ms (fast loads see nothing), never blocks clicks, and goes away when the page is finished (loaded, sidebar and side panel placed) or after 8 s at the latest. */
 try{if(window.top===window.self){
  var dk=mode==='dark'||(mode==='auto'&&window.matchMedia&&matchMedia('(prefers-color-scheme: dark)').matches);
  var st=document.createElement('style');
  st.textContent='#studySplash{position:fixed;inset:0;z-index:2147483000;display:grid;place-content:center;justify-items:center;gap:22px;background:var(--bg,'+(dk?'#0f1117':'#f6f6f6')+');pointer-events:none;opacity:0;animation:ssIn .2s .15s forwards;transition:opacity .25s}#studySplash.off{opacity:0!important;animation:none}#studySplash img{width:64px;height:64px;border-radius:14px}#studySplash i{width:22px;height:22px;border-radius:50%;border:2px solid rgba(128,128,128,.3);border-top-color:var(--splash,#f46e58);animation:ssSpin .8s linear infinite}@keyframes ssIn{to{opacity:1}}@keyframes ssSpin{to{transform:rotate(360deg)}}@media(prefers-reduced-motion:reduce){#studySplash i{animation:none;border-color:var(--splash,#f46e58)}}@media print{#studySplash{display:none}}';
  document.head.appendChild(st);
  var sp=document.createElement('div');sp.id='studySplash';sp.setAttribute('role','status');sp.setAttribute('aria-label','Loading');
  /* the page's own app icon: Language OS shows its own */
  var own=document.querySelector('link[rel="apple-touch-icon"]'),me=document.currentScript,ic=own?own.href:me&&me.src?new URL('../assets/apple-touch-icon.png',me.src).href:'assets/apple-touch-icon.png';
  sp.innerHTML='<img src="'+ic+'" alt=""><i></i>';
  root.appendChild(sp);
  var gone=false,hide=function(){if(gone)return;gone=true;sp.classList.add('off');setTimeout(function(){if(sp.parentNode)sp.parentNode.removeChild(sp);},300);};
  /* leave only when the page is really finished: loaded, and the menu and side panel built (sn-ready); else the old layout shows for a moment */
  var tick=setInterval(function(){
   if(document.readyState!=='complete'||(document.querySelector('script[src*="study-nav.js"]')&&!root.classList.contains('sn-ready')))return;
   clearInterval(tick);hide();
  },80);
  addEventListener('pageshow',function(e){if(e.persisted)hide();});
  setTimeout(function(){clearInterval(tick);hide();},8000);
  /* the page finished loading but study-pro.js never came (connection lost): give its space back and show the parts it would have moved.
     Counted from the load event, not from the start: a slow load must not give the space back and take it again. */
  addEventListener('load',function(){setTimeout(function(){
   if(!root.classList.contains('sn-ready')){root.classList.remove('pro','pro-hasfind','pro-grades');root.classList.add('sn-ready');}
  },1000);});
 }}catch(e){}
 var NAV_KEY='studyos.nav.v1',collapsed=false;
 try{collapsed=localStorage.getItem(NAV_KEY)==='collapsed';}catch(e){}
 if(collapsed)root.classList.add('sn-collapsed');
 /* Keep the space for the menu and the side panel from the first paint, so the page does not move when study-nav.js and
    study-pro.js build them later (24 Dec 2026). The page list must match PAGES in study-pro.js (tests/layout-jump.test.cjs). */
 var PANEL=/^(index|practice|flashcards|calendar|grades|formulas|hub|archive|mock|mistakes|pdf-sets|stats|classroom|gemini|feedback|progress-backup|progress-restore)\.html$/;
 function frame(path,q,wide){
  var file=(path.split('/').pop()||'index.html').toLowerCase(),c=[];
  if(/\/language-os\//.test(path)||/^(desk|signin)\.html$/.test(file)||/[?&]sheet=1\b/.test(q))return c;
  c.push('sn-on');
  var cram=/[?&]cram=1\b/.test(q),prac=/[?&]tab=prac\b/.test(q),sum=/[?&]tab=sum\b/.test(q),panel=PANEL.test(file);
  if(/^(acc|eco|math|iacc|bmath|eng|zh|textbook)\.html$/.test(file)){
   if(sum||(!prac&&!cram)){c.push('cardpage');panel=true;}
   else if(prac&&!cram&&!/^(eng|zh)/.test(file)){c.push('runner');panel=true;}
  }
  if(wide&&panel){c.push('pro','pro-hasfind');if(file==='grades.html')c.push('pro-grades');}
  return c;
 }
 try{frame(location.pathname,location.search,!!(window.matchMedia&&matchMedia('(min-width:1100px)').matches)).forEach(function(k){root.classList.add(k);});}catch(e){}
 function setCollapsed(on){collapsed=!!on;root.classList.toggle('sn-collapsed',collapsed);try{if(collapsed)localStorage.setItem(NAV_KEY,'collapsed');else localStorage.removeItem(NAV_KEY);}catch(e){}return collapsed;}
 /* Focus mode (default on): the owner studies with practice questions and notes, so summaries and flashcards are hidden. Data is untouched. */
 var FOCUS_KEY='studyos.focus.v1',focus=true;
 try{focus=localStorage.getItem(FOCUS_KEY)!=='off';}catch(e){}
 if(focus)root.classList.add('focus');
 function setFocus(on){focus=!!on;root.classList.toggle('focus',focus);try{localStorage.setItem(FOCUS_KEY,focus?'on':'off');}catch(e){}return focus;}
 var ICON={auto:'🌓',dark:'🌙',light:'☀️',warm:'📜'},LABEL={auto:'Theme: Auto',dark:'Theme: Dark',light:'Theme: Light',warm:'Theme: Warm paper'},NEXT={auto:'dark',dark:'light',light:'auto',warm:'auto'};
 function cycle(){mode=NEXT[mode];apply(mode);try{if(mode==='auto')localStorage.removeItem(KEY);else localStorage.setItem(KEY,mode);}catch(e){}return mode;}
 /* Ask the browser to keep this site's data instead of clearing it under storage pressure (iPadOS honours this best for home-screen apps). */
 try{if(navigator.storage&&navigator.storage.persisted&&navigator.storage.persist)navigator.storage.persisted().then(function(p){if(!p)return navigator.storage.persist();}).catch(function(){});}catch(e){}
 /* Offline support: register sw.js (site root, next to this scripts/ folder) on https only. It caches site files, never study data. */
 try{var cs=document.currentScript;if('serviceWorker' in navigator&&location.protocol==='https:'&&cs&&cs.src){var swu=new URL('../sw.js',cs.src);window.addEventListener('load',function(){navigator.serviceWorker.register(swu.href,{scope:new URL('./',swu).href}).catch(function(){});});}}catch(e){}
/* iPhone/iPad home-screen app: pull down to reload (navigator.standalone exists only there); not inside a sheet's iframe */
 try{if(navigator.standalone===true&&window.top===window.self&&document.currentScript){var pl=document.createElement('script');pl.src=new URL('study-pull.js?v=1',document.currentScript.src).href;pl.async=true;document.head.appendChild(pl);}}catch(e){}
 /* read-only view of Today's running Pomodoro (studyos.pomo.v1 is written by index.html and language-os/wordnest-pomo.js) */
 function pomo(){try{var s=JSON.parse(localStorage.getItem('studyos.pomo.v1')||'null');return s&&s.endAt?s:null;}catch(e){return null;}}
 window.StudyTheme={pomo:pomo,mode:function(){return mode;},cycle:cycle,ICON:ICON,LABEL:LABEL,collapsed:function(){return collapsed;},setCollapsed:setCollapsed,focus:function(){return focus;},setFocus:setFocus};
 function mount(){
  if(document.getElementById('studyThemeBtn')||document.getElementById('studyNav')||document.querySelector('script[src*="study-nav.js"]'))return;
  var b=document.createElement('button');b.id='studyThemeBtn';b.type='button';
  b.style.cssText='position:fixed;left:max(12px,env(safe-area-inset-left));bottom:max(12px,env(safe-area-inset-bottom));z-index:60;width:44px;height:44px;border-radius:50%;border:1px solid rgba(127,127,127,.45);background:rgba(127,127,127,.18);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);font-size:20px;line-height:1;cursor:pointer;padding:0';
  function paint(){b.textContent=ICON[mode];b.title=LABEL[mode]+' (tap to change)';b.setAttribute('aria-label',LABEL[mode]+' (tap to change)');}
  b.onclick=function(){cycle();paint();};
  paint();document.body.appendChild(b);
 }
 /* wait for the whole page: study-nav.js sits at the end of it and brings its own theme button */
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount);else mount();
})();
