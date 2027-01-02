/* Study OS navigation: left sidebar on wide screens, bottom tab bar on narrow ones.
   Reads and writes no study data. The theme control uses window.StudyTheme. */
(function(){
 'use strict';
 if(typeof document==='undefined'||document.getElementById('studyNav'))return;
 var TABS=[
  {id:'today',href:'index.html',icon:'home',label:'Home'},
  {id:'practice',href:'study/practice.html',icon:'practice',label:'Practice'},
  {id:'lessons',href:'pages/hub.html',icon:'lessons',label:'Lessons'},
  {id:'cards',href:'study/flashcards.html',icon:'cards',label:'Flashcards'}
 ];
 var MORE=[
  {href:'pages/calendar.html',label:'Calendar',icon:'calendar'},
  {href:'pages/grades.html',label:'Grades',icon:'grades'},
  /* Stats left the menu (owner, 1 Dec 2026): Today shows the key numbers; page still opens by link */
  /* owner, 1 Dec 2026: fewer tools. Calendar moved here (exams are edited there); Formulas, Desk display,
     Share with Gemini and Feedback left the menu (pages still open by link). */
  {href:'study/formulas.html',label:'Formulas',icon:'formula'},
  {href:'pages/archive.html',label:'Archive',icon:'archive'},
  /* Back up / Restore left the menu (owner, 1 Dec 2026): pages stay, cloud sync covers it */
 ];
 var file=(location.pathname.split('/').pop()||'index.html').toLowerCase();
 // Course pages show one mode (?tab=cards|sum|prac); highlight the matching section.
 var mode=(typeof URLSearchParams==='function'?new URLSearchParams(location.search).get('tab'):'')||'cards';
 var course=/^(acc|eco|math|iacc|bmath|eng|zh)\.html$/.test(file)?({cards:'cards',sum:'lessons',prac:'practice'}[mode]||'cards'):'';
 var active=course||{'':'today','index.html':'today','flashcards.html':'cards','practice.html':'practice','accounting-textbook.html':'practice','pdf-sets.html':'practice','mock.html':'practice','hub.html':'lessons','textbook.html':'lessons','calendar.html':'calendar','today.html':'calendar','je-drill.html':'practice','cycle.html':'practice','mistakes.html':'practice','grades.html':'','classroom.html':'today'}[file]||'';
 /* Line icons, 24px grid, 1.8 stroke. */
 var ICONS={
  user:'<circle cx="12" cy="8.5" r="4"/><path d="M4.5 20.5c1.2-3.8 4.2-5.5 7.5-5.5s6.3 1.7 7.5 5.5"/>',
  formula:'<path d="M10.5 4.5c-2.6-.6-3.3.7-3.7 2.8L4.6 17.8c-.3 1.6-1 2.2-2.1 1.9M4 10h6M13.5 11l7 9M20.5 11l-7 9"/>',
  archive:'<rect x="3.5" y="4.5" width="17" height="4" rx="1"/><path d="M5 8.5v10a1.5 1.5 0 0 0 1.5 1.5h11a1.5 1.5 0 0 0 1.5-1.5v-10M10 12.5h4"/>',
  today:'<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6"/>',
  cards:'<rect x="3.5" y="6.5" width="13" height="14" rx="2"/><path d="M7.5 3.5h11a2 2 0 0 1 2 2v12"/>',
  practice:'<path d="M14.5 4.5l5 5L9 20H4v-5z"/><path d="M12.5 6.5l5 5"/>',
  lessons:'<path d="M4 5.5A2 2 0 0 1 6 3.5h13v15H6a2 2 0 0 0-2 2z"/><path d="M4 20.5v-15M8 8h7M8 11.5h5"/>',
  calendar:'<rect x="3.5" y="5" width="17" height="15.5" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
  more:'<circle cx="5.5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="18.5" cy="12" r="1.3"/>',
  home:'<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V20h5v-6h4v6h5V9.5"/>',
  search:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5 20.5 20.5"/>',
  tutor:'<path d="M5 5.5h14a1.5 1.5 0 0 1 1.5 1.5v8.5A1.5 1.5 0 0 1 19 17h-7l-4.5 3.5V17H5a1.5 1.5 0 0 1-1.5-1.5V7A1.5 1.5 0 0 1 5 5.5z"/><path d="M9 11.2h.01M12 11.2h.01M15 11.2h.01"/>',
  stats:'<path d="M4 19.5h16"/><path d="M4 15l4.5-4.5 3.5 3 7-7.5"/><path d="M15 6h4v4"/>',
  desk:'<rect x="3.5" y="4.5" width="17" height="12" rx="2"/><path d="M9 20h6M12 16.5V20"/>',
  grades:'<path d="M4 20h16"/><path d="M7 16v-5M12 16V6M17 16v-8"/>',
  feedback:'<path d="M4.5 5.5h15v10h-9l-4 3.5v-3.5h-2z"/><path d="M12 8.2v3.2M12 13.4h.01"/>',
  backup:'<path d="M12 4v11M7.5 10.5 12 15l4.5-4.5"/><path d="M4.5 17.5v2h15v-2"/>',
  restore:'<path d="M12 15V4M7.5 8.5 12 4l4.5 4.5"/><path d="M4.5 17.5v2h15v-2"/>',
  fold:'<rect x="3.5" y="4.5" width="17" height="15" rx="2.5"/><path d="M3.5 8.5h17"/>',
  unfold:'<rect x="3.5" y="4.5" width="17" height="15" rx="2.5"/><path d="M9.5 4.5v15M5.8 8h1.6M5.8 10.5h1.6M5.8 13h1.6"/>',
  sync:'<path d="M7 18.5h10a4 4 0 0 0 .6-7.95A6 6 0 0 0 6.1 9.2 4.7 4.7 0 0 0 7 18.5z"/>',
  auto:'<circle cx="12" cy="12" r="8.5"/><path d="M12 3.5v17a8.5 8.5 0 0 0 0-17z" fill="currentColor"/>',
  warm:'<path d="M6 3.5h9l3 3v14H6z"/><path d="M15 3.5v3h3M9 11h6M9 14.5h6M9 18h4"/>',
  dark:'<path d="M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10z"/>',
  light:'<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6"/>'
 };
 function svg(k){return '<svg class="sn-ic" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">'+(ICONS[k]||'')+'</svg>';}
 var css=''
 +'#studyNav{--sn-bg:#fff;--sn-fg:#111;--sn-mute:#474747;--sn-line:#111;--sn-hi:#efefed;--sn-on:var(--acc-t,var(--acc,#d43a2a));--sn-pill:#111;--sn-pill-ink:#fff;font-family:-apple-system,BlinkMacSystemFont,Segoe UI,Sukhumvit Set,Noto Sans Thai,system-ui,sans-serif;position:fixed;z-index:70;background:var(--sn-bg);color:var(--sn-fg);box-sizing:border-box}'
 +'@media(prefers-color-scheme:dark){:root:not([data-theme="light"]) #studyNav{--sn-bg:#0e0e0f;--sn-fg:#f0f0ee;--sn-mute:#a9a9a6;--sn-line:#f0f0ee;--sn-hi:#232325;--sn-on:var(--acc,#ff8a7a);--sn-pill:#f0f0ee;--sn-pill-ink:#0e0e0f}}'
 +':root.warm #studyNav{--sn-bg:#fbf4e4;--sn-fg:#3a2e22;--sn-mute:#6b5a45;--sn-line:#3a2e22;--sn-hi:#f1e6cd;--sn-pill:#3a2e22;--sn-pill-ink:#fbf4e4}'
 +':root[data-theme="dark"] #studyNav{--sn-bg:#0e0e0f;--sn-fg:#f0f0ee;--sn-mute:#a9a9a6;--sn-line:#f0f0ee;--sn-hi:#232325;--sn-on:var(--acc,#ff8a7a);--sn-pill:#f0f0ee;--sn-pill-ink:#0e0e0f}'
 +'#studyNav a,#studyNav button{color:inherit;text-decoration:none;font:inherit;background:none;border:0;cursor:pointer;display:flex;align-items:center;gap:12px;border-radius:14px;min-height:44px;box-sizing:border-box}'
 +'#studyNav a:focus-visible,#studyNav button:focus-visible{outline:3px solid #2f6bff;outline-offset:2px}'
 +'#studyNav .sn-ic{width:22px;height:22px;flex:none}'
 +'#studyNav .sn-tab{font-weight:700;color:var(--sn-mute)}#studyNav a,#studyNav button{border-radius:6px}'
 +'#studyNav .sn-tab[aria-current="page"]{background:var(--sn-pill);color:var(--sn-pill-ink);font-weight:900}'
 +'#studyNav .sn-tab[aria-current="page"] .sn-ic{color:inherit}'
 +'#studyNav .sn-more{display:none}'
 +'#studyNav .sn-xt{display:none}'
 +'@media(min-width:900px){'
 +' html.sn-on body{padding-left:224px!important}'
 +' #studyNav{overflow:hidden;overscroll-behavior:none;touch-action:none;scrollbar-width:none;left:0;top:0;bottom:0;height:100vh;height:100lvh;width:224px;max-height:100dvh;border-right:3px solid var(--sn-line);padding:max(20px,env(safe-area-inset-top)) 12px 16px max(12px,env(safe-area-inset-left));display:flex;flex-direction:column;gap:2px}'
 +' #studyNav .sn-brand{font:700 25px/1 -apple-system,BlinkMacSystemFont,Segoe UI,Sukhumvit Set,Noto Sans Thai,system-ui,sans-serif;padding:4px 12px 22px;min-height:0;margin-right:54px}'
 /* sidebar never scrolls: item height follows the visible height (dvh also shrinks when the browser toolbar is shown) */
 +' #studyNav{padding-top:max(clamp(8px,1.8dvh,20px),env(safe-area-inset-top));padding-bottom:clamp(6px,1.5dvh,16px);gap:0}'
 +' #studyNav a,#studyNav button{min-height:clamp(30px,4.2dvh,44px)}'
 +' #studyNav .sn-brand{padding-bottom:clamp(6px,1.8dvh,22px)}'
 +' html.sn-on{overscroll-behavior-y:none}'
 +' #studyNav .sn-brand b{color:var(--sn-on);font-weight:700;margin-left:.25em}'
 /* Safari rubber-band scrolling moves fixed elements; extend the sidebar colour above and below so no gap shows */
 +' #studyNav::before,#studyNav::after{content:"";position:fixed;left:0;width:224px;box-sizing:border-box;height:100vh;background:var(--sn-bg);border-right:3px solid var(--sn-line);pointer-events:none}'
 +' #studyNav::before{top:-100vh}#studyNav::after{top:100vh}'
 +' #studyNav .sn-tab{padding:0 12px;font-size:14px}'
 +' #studyNav .sn-tab:hover{background:var(--sn-hi);color:var(--sn-fg)}'
 +' #studyNav::-webkit-scrollbar{display:none}'
 +' #studyNav .sn-foot{margin-top:auto;display:grid;gap:2px;border-top:2px solid var(--sn-line);padding-top:12px}'
 +' #studyNav .sn-foot a,#studyNav .sn-foot button{padding:0 12px;font-size:14px;color:var(--sn-mute);width:100%;text-align:left}'
 +' #studyNav .sn-foot a:hover,#studyNav .sn-foot button:hover{background:var(--sn-hi);color:var(--sn-fg)}'
 +' #studyNav .sn-fold{position:absolute;top:max(12px,env(safe-area-inset-top));right:10px;display:flex;justify-content:center;width:48px;min-height:44px;padding:0;color:var(--sn-fg);background:var(--sn-hi);border:0;border-radius:999px}'
 +' #studyNav .sn-fold:hover{filter:brightness(.94)}'
 +' #studyNav .sn-fold span{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}'
 +' #studyNav .sn-fold:hover{background:var(--sn-hi);color:var(--sn-fg)}'
  +' html.sn-on.sn-collapsed body{padding-left:0!important;padding-top:calc(88px + env(safe-area-inset-top))!important}'
  /* collapsed = floating pill tab bar at the top (owner, 2 Dec 2026: like the GitHub iPad app) */
  +' html.sn-collapsed #studyNav{top:calc(env(safe-area-inset-top) + 8px);left:0;right:0;margin:0 auto;bottom:auto;width:-webkit-fit-content;width:fit-content;height:auto;transform:none;display:flex;flex-direction:row;align-items:center;gap:2px;padding:6px;border-radius:999px;background:var(--sn-bg);border:1px solid rgba(128,128,128,.28)!important;box-shadow:0 2px 10px rgba(0,0,0,.08);overflow:visible}'
  +'@media(prefers-color-scheme:dark){:root:not([data-theme="light"]).sn-collapsed #studyNav{background:#1f2027}}:root[data-theme="dark"].sn-collapsed #studyNav{background:#1f2027}'
  +' html.sn-collapsed #studyNav::before,html.sn-collapsed #studyNav::after{display:none}'
  /* solid top band behind the pill, like the GitHub app: content never shows under the clock/battery (owner, 2 Dec 2026) */
  +' html.sn-collapsed body::before{content:\"\";position:fixed;left:0;right:0;top:0;height:calc(env(safe-area-inset-top) + 72px);background:#f6f8fa;border-bottom:1px solid rgba(0,0,0,.08);z-index:89;pointer-events:none}'
  +' html.sn-collapsed #studyNav{z-index:90}'
  +' html.sn-collapsed #studyNav .sn-brand{display:none}'
  +' html.sn-collapsed #studyNav .sn-tabs{display:flex;flex-direction:row;gap:2px;margin:0;padding:0}'
  +' html.sn-collapsed #studyNav .sn-tab,html.sn-collapsed #studyNav .sn-more{width:auto;min-height:44px;padding:0 16px;border-radius:999px!important;margin:0;gap:6px;display:flex;flex:none;flex-direction:row;justify-content:center}'
  +' html.sn-collapsed #studyNav .sn-tab .sn-ic{display:none}'
  +' html.sn-collapsed #studyNav .sn-tab span{font-size:17px;font-weight:500;letter-spacing:-.01em}'
  /* glass bubble under the current tab that slides to the tapped tab (owner, 2 Dec 2026) */
  +' html.sn-collapsed #studyNav .sn-tabs{position:relative}'
  +' html.sn-collapsed #studyNav .sn-tab{position:relative;z-index:1;background:transparent!important;border-color:transparent!important;color:var(--sn-fg)!important;opacity:1!important;-webkit-font-smoothing:antialiased;transition:color .2s}html.sn-collapsed #studyNav .sn-tabs{touch-action:none}'
  +' html.sn-collapsed #studyNav .sn-tab[aria-current="page"]{color:var(--sn-fg)!important}'
  +' html.sn-collapsed #studyNav a,html.sn-collapsed #studyNav button{-webkit-touch-callout:none;-webkit-user-select:none;user-select:none;-webkit-user-drag:none;-webkit-tap-highlight-color:transparent}'
  +' #studyNav .sn-bub{display:none}'
  +' html.sn-collapsed #studyNav .sn-bub{display:block;position:absolute;top:0;bottom:0;left:0;width:0;border-radius:999px;background:rgba(120,125,140,.14);border:1px solid transparent;transition:translate .38s cubic-bezier(.3,1.3,.5,1),width .38s cubic-bezier(.3,1.3,.5,1),background .2s,box-shadow .2s,scale .2s;pointer-events:none}'
  +' html.sn-collapsed #studyNav .sn-bub.sn-glass{scale:1.12;background:linear-gradient(180deg,rgba(255,255,255,.95),rgba(240,244,250,.85));border-color:rgba(255,255,255,.9);box-shadow:0 8px 22px -6px rgba(0,0,0,.28),inset 0 1px 0 #fff,0 0 0 .5px rgba(0,0,0,.1)}'
  +'@media(prefers-color-scheme:dark){:root:not([data-theme="light"]).sn-collapsed #studyNav .sn-bub{background:rgba(255,255,255,.1)}:root:not([data-theme="light"]).sn-collapsed #studyNav .sn-bub.sn-glass{background:linear-gradient(180deg,#4a4d58,#34363f);border-color:rgba(255,255,255,.2);box-shadow:0 8px 22px -6px rgba(0,0,0,.7),inset 0 1px 0 rgba(255,255,255,.18)}:root:not([data-theme="light"]).sn-collapsed #studyNav .sn-tab[aria-current="page"]{color:#5aa9ff!important}}'
  +':root[data-theme="dark"].sn-collapsed #studyNav .sn-bub{background:rgba(255,255,255,.1)}:root[data-theme="dark"].sn-collapsed #studyNav .sn-bub.sn-glass{background:linear-gradient(180deg,#4a4d58,#34363f)}:root[data-theme="dark"].sn-collapsed #studyNav .sn-tab[aria-current="page"]{color:#5aa9ff!important}'
  +'@media(prefers-reduced-motion:reduce){#studyNav .sn-bub{transition:none!important}}'
  +' html.sn-collapsed #studyNav .sn-fold{position:static;width:44px;min-height:44px;margin:0;border-radius:50%;border:0!important;background:none;color:var(--sn-fg)}'
  +' html.sn-collapsed #studyNav .sn-fold span,html.sn-collapsed #studyNav .sn-more span{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}'
  +' html.sn-collapsed #studyNav .sn-tabs .sn-more{display:none!important}'
  +' #snRight{display:none}'
  +' html.sn-collapsed #snRight{display:flex;position:fixed;top:calc(env(safe-area-inset-top) + 8px);right:calc(env(safe-area-inset-right) + 16px);gap:2px;padding:6px;border-radius:999px;background:var(--sn-bg);border:1px solid rgba(128,128,128,.28);box-shadow:0 2px 10px rgba(0,0,0,.08)}'
  +' html.sn-collapsed #snRight button{width:44px;height:44px;min-height:44px;display:grid;place-items:center;border-radius:50%;border:0!important;background:none;color:var(--sn-fg);padding:0;margin:0}'
  +' html.sn-collapsed #snRight button:hover{background:var(--sn-hi)}'
  +'@media(prefers-color-scheme:dark){:root:not([data-theme="light"]).sn-collapsed #snRight{background:#1f2027}}:root[data-theme="dark"].sn-collapsed #snRight{background:#1f2027}'
  +' html.sn-collapsed #studyNav .sn-foot{display:none;position:fixed;top:calc(env(safe-area-inset-top) + 72px);right:calc(env(safe-area-inset-right) + 16px);left:auto;min-width:220px;padding:8px;border-radius:18px;background:var(--sn-bg);border:1px solid var(--sn-line);box-shadow:0 14px 34px -14px rgba(0,0,0,.4);flex-direction:column}'
  +' html.sn-collapsed #studyNav.sn-open .sn-foot{display:flex}'
 +'}'
 +'@media(max-width:899.98px){'
 +' html.sn-on body{padding-bottom:calc(72px + env(safe-area-inset-bottom))!important}'
 +' #studyNav{left:0;right:0;bottom:0;border-top:3px solid var(--sn-line);padding:4px max(6px,env(safe-area-inset-right)) max(6px,env(safe-area-inset-bottom)) max(6px,env(safe-area-inset-left));display:flex}'
 +' #studyNav .sn-brand,#studyNav .sn-fold{display:none!important}'
 +' #studyNav::after{content:"";position:absolute;left:0;right:0;top:100%;height:100vh;background:var(--sn-bg);pointer-events:none}'
 +' #studyNav .sn-tabs{display:flex;flex:1}'
 +' #studyNav .sn-tab,#studyNav .sn-more{flex:1;flex-direction:column;gap:3px;justify-content:center;font-size:12px;padding:6px 2px;min-height:56px}'
 +' #studyNav .sn-more{display:flex;color:var(--sn-mute);font-weight:600}'
 +' #studyNav .sn-tab[aria-current="page"]{background:none;color:var(--sn-fg)}#studyNav .sn-tab[aria-current="page"] .sn-ic{color:var(--sn-on)}'
 +' #studyNav .sn-foot{display:none;position:absolute;right:8px;bottom:calc(100% + 8px);background:var(--sn-bg);border:3px solid var(--sn-line);border-radius:4px;padding:6px;min-width:200px;box-shadow:0 12px 30px -8px rgba(0,0,0,.3)}'
 +' #studyNav.sn-open .sn-foot{display:grid;gap:2px}'
 +' #studyNav .sn-foot a,#studyNav .sn-foot button{padding:0 12px;font-size:14px;width:100%;text-align:left;color:var(--sn-fg)}'
 +'}'
 /* Pomodoro "time's up" popup: red panel, ink frame, same in light and dark */
 +'#snAlert{position:fixed;inset:0;z-index:95;display:flex;align-items:center;justify-content:center;padding:16px;background:rgba(0,0,0,.45);font-family:-apple-system,BlinkMacSystemFont,Segoe UI,Sukhumvit Set,Noto Sans Thai,system-ui,sans-serif}'
 +'#snAlert .sa-box{background:#c21f2f;color:#fff;border:3px solid #111;border-radius:6px;box-shadow:6px 6px 0 #111;padding:22px 22px 18px;width:min(380px,100%);box-sizing:border-box;text-align:center;animation:snPop .28s cubic-bezier(.2,1.4,.4,1)}'
 +'#snAlert h2{font:700 34px/1.1 -apple-system,BlinkMacSystemFont,Segoe UI,Sukhumvit Set,Noto Sans Thai,system-ui,sans-serif;margin:0 0 8px;color:#fff}'
 +'#snAlert h2::before,#snAlert h2::after{display:none}'
 +'#snAlert p{margin:0 0 18px;font-size:16px;line-height:1.5;font-weight:700}'
 +'#snAlert .sa-row{display:flex;gap:10px;justify-content:center;flex-wrap:wrap}'
 +'#snAlert button,#snAlert a{font:inherit;font-weight:900;min-height:44px;padding:0 22px;border-radius:6px;border:2.5px solid #111;background:#fff;color:#111;cursor:pointer;display:inline-flex;align-items:center;text-decoration:none}'
 +'#snAlert a{background:#111;color:#fff}'
 +'#snAlert button:focus-visible,#snAlert a:focus-visible{outline:3px solid #fff;outline-offset:2px}'
 +'@keyframes snPop{from{transform:scale(.85);opacity:0}to{transform:none;opacity:1}}'
 +'@media(prefers-reduced-motion:reduce){#snAlert .sa-box{animation:none}}'
 /* search: a field-like button under the brand in the sidebar, an item in More on phones */
 +'#studyNav .sn-find{display:none}#studyNav .sn-find kbd{margin-left:auto;font:700 12px var(--ui,inherit);border:1.5px solid currentColor;border-radius:4px;padding:0 5px;opacity:.6}'
 +'@media(min-width:900px){#studyNav .sn-xt{display:flex;align-items:center;gap:10px;min-height:40px}#studyNav .sn-xt .sn-ic{transition:transform .15s}#studyNav .sn-xt[aria-expanded="true"] .sn-ic{transform:rotate(90deg)}#studyNav:not(.sn-xopen) .sn-foot .sn-x{display:none}}'
 +'@media(min-width:900px){#studyNav .sn-find{display:flex;margin:0 0 10px;padding:0 12px;min-height:42px;border:2px solid var(--sn-line)!important;border-radius:6px;color:var(--sn-mute);font-size:14px;font-weight:700}#studyNav .sn-find:hover{color:var(--sn-fg);background:var(--sn-hi)}#studyNav .sn-foot .sn-find-m{display:none}html.sn-collapsed #studyNav .sn-find{display:none}}'
 /* Sidebar look (owner approved the prototype, 18 Dec 2026): flat panel, hairline, grey current item,
    Workspace group under the main tabs, Account and theme at the bottom. Colours come from study-bento.css. */
 +'@media(min-width:900px){'
 +' html:root:root:root #studyNav{--sn-bg:var(--panel);--sn-fg:var(--text);--sn-mute:var(--text);--sn-line:var(--line);--sn-hi:var(--panel-2);--sn-pill:var(--panel-2);--sn-pill-ink:var(--text);font-family:var(--ui)}'
 +' html:root:root:root:not(.sn-collapsed) #studyNav{border-right:1px solid var(--line)!important}'
 +' html:root:root:root:not(.sn-collapsed) #studyNav::before,html:root:root:root:not(.sn-collapsed) #studyNav::after{border-right:1px solid var(--line)!important}'
 +' html:not(.sn-collapsed) #studyNav .sn-brand{display:flex!important;align-items:center;gap:10px;font:600 16px var(--ui,system-ui);padding:0 0 0 8px;margin:0 48px 14px 0;min-height:44px!important}'
 +' html:not(.sn-collapsed) #studyNav .sn-brand b{color:inherit;font-weight:600;margin:0}'
 +' html:not(.sn-collapsed) #studyNav .sn-brand .sn-bt{margin-right:-6px}'
 +' #studyNav .sn-brand .sn-logo{width:28px;height:28px;border-radius:7px;flex:none}'
 +' html:not(.sn-collapsed) #studyNav .sn-fold{width:36px;background:transparent;border-radius:6px;color:var(--muted)}'
 +' html:not(.sn-collapsed) #studyNav .sn-find{display:none}'
 +' html:root:root:root:not(.sn-collapsed) #studyNav :is(.sn-tab,.sn-foot a){border-radius:14px!important;font-size:14px;font-weight:500;color:var(--text);gap:10px;border:0!important}'
 +' html:not(.sn-collapsed) #studyNav :is(.sn-tab,.sn-foot a) .sn-ic{width:20px;height:20px;color:var(--muted)}'
 +' html:not(.sn-collapsed) #studyNav .sn-tab[aria-current="page"] .sn-ic,html:not(.sn-collapsed) #studyNav .sn-foot a[aria-current="page"] .sn-ic{color:var(--text)}'
 +' html:root:root:root:not(.sn-collapsed) #studyNav .sn-foot a[aria-current="page"]{background:var(--panel-2)}'
 +' html:root:root:root:not(.sn-collapsed) #studyNav .sn-foot{margin-top:clamp(4px,1.5dvh,16px);border-top:0!important;padding:0;gap:0}'
 +' html:not(.sn-collapsed) #studyNav .sn-foot::before{content:"WORKSPACE";display:block;padding:0 12px 4px;font:600 12px var(--ui,system-ui);letter-spacing:.08em;color:var(--muted)}'
 +' html:root:root:root:not(.sn-collapsed) #studyNav .sn-foot .sn-theme{position:absolute;right:12px;bottom:max(8px,env(safe-area-inset-bottom));width:44px;min-height:44px;padding:0;justify-content:center;color:var(--muted);border-radius:14px}'
 +' html:not(.sn-collapsed) #studyNav .sn-foot .sn-theme span{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}'
 +' html:root:root:root:not(.sn-collapsed) #studyAcct{left:12px;top:auto;bottom:max(8px,env(safe-area-inset-bottom));width:148px;height:44px;border-radius:14px;border:0!important;background:transparent;box-shadow:none;display:flex;align-items:center;gap:10px;padding:0 8px;justify-content:flex-start;color:var(--text)}'
 +' html:root:root:root:not(.sn-collapsed) #studyAcct:hover{background:var(--panel-2)}'
 +' html:not(.sn-collapsed) #studyAcct::after{content:"Account";font:500 14px var(--ui,system-ui)}'
 +' html:not(.sn-collapsed) #studyAcct img,html:not(.sn-collapsed) #studyAcct b,html:not(.sn-collapsed) #studyAcct svg{width:26px;height:26px;border-radius:50%;flex:none;display:grid;place-items:center;font-size:12px}'
 +' html:not(.sn-collapsed) #studyAcct svg{box-sizing:border-box;padding:4px;background:var(--panel-2)}'
 +' html:root:root:root:not(.sn-collapsed) #studyNav .sn-tabs{margin-top:0}'
 +'}'
 +'@media print{#studyNav{display:none}html.sn-on body{padding:0!important}}';
 /* Red popup when a Pomodoro ends (Today calls it, other pages call it from the nav countdown). */
 function timesUp(mins){
  if(!document.body)return;
  if(!document.getElementById('studyNavCss')){var st=document.createElement('style');st.id='studyNavCss';st.textContent=css+SHEETCSS;document.head.appendChild(st);}
  var old=document.getElementById('snAlert');if(old)old.remove();
  var brk=mins===5||mins===15,prev=document.activeElement;
  var d=document.createElement('div');d.id='snAlert';d.setAttribute('role','alertdialog');d.setAttribute('aria-modal','true');d.setAttribute('aria-labelledby','snAlertT');d.setAttribute('aria-describedby','snAlertM');
  d.innerHTML='<div class="sa-box"><h2 id="snAlertT">Time\u2019s up!</h2><p id="snAlertM">'+(brk?'Break is over. Back to study.':'Pomodoro done. Take a break.')+'</p>'
   +'<div class="sa-row">'+(active==='today'?'':'<a href="index.html">Open Today</a>')+'<button type="button">OK</button></div></div>';
  function close(){d.remove();document.removeEventListener('keydown',key);if(prev&&prev.focus)try{prev.focus();}catch(e){}}
  function key(e){if(e.key==='Escape')close();}
  d.querySelector('button').onclick=close;d.addEventListener('click',function(e){if(e.target===d)close();});document.addEventListener('keydown',key);
  document.body.appendChild(d);d.querySelector('button').focus();
 }
 function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
 /* Small pages open as a card sheet over the current page, like an iPad form sheet (owner, 2 Dec 2026) */
 var SHEETCSS='#snSheet{position:fixed;inset:0;z-index:96;display:flex;align-items:center;justify-content:center;padding:max(24px,env(safe-area-inset-top)) 16px 16px;background:rgba(0,0,0,0);transition:background .25s}#snSheet.ss-in{background:rgba(0,0,0,.32)}#snSheet .ss-card{width:min(760px,100%);height:min(60vh,560px);height:min(60dvh,560px);display:flex;flex-direction:column;background:#f2f2f7;border-radius:28px;overflow:hidden;box-shadow:0 24px 60px -20px rgba(0,0,0,.45);transform:translateY(40px);opacity:0;transition:transform .32s cubic-bezier(.2,.9,.3,1),opacity .2s}#snSheet.ss-in .ss-card{transform:none;opacity:1}#snSheet .ss-head{display:grid;grid-template-columns:52px 1fr 52px;align-items:center;padding:12px 14px 6px}#snSheet .ss-head b{text-align:center;font:600 17px/1.2 -apple-system,system-ui,sans-serif;color:#111}#snSheet .ss-x{width:48px;height:48px;border-radius:50%;border:1px solid rgba(0,0,0,.08);background:#fff;color:#111;display:grid;place-items:center;cursor:pointer;box-shadow:0 1px 3px rgba(0,0,0,.08)}#snSheet iframe{flex:1;width:100%;border:0;background:transparent}@media(prefers-color-scheme:dark){:root:not([data-theme="light"]) #snSheet .ss-card{background:#1c1c1e}:root:not([data-theme="light"]) #snSheet .ss-head b{color:#f2f2f7}:root:not([data-theme="light"]) #snSheet .ss-x{background:#2c2c2e;color:#f2f2f7;border-color:rgba(255,255,255,.1)}}:root[data-theme="dark"] #snSheet .ss-card{background:#1c1c1e}:root[data-theme="dark"] #snSheet .ss-head b{color:#f2f2f7}:root[data-theme="dark"] #snSheet .ss-x{background:#2c2c2e;color:#f2f2f7}html.sn-sheet-open{overflow:hidden}@media(max-width:700px){#snSheet{align-items:flex-end;padding:0}#snSheet .ss-card{width:100%;height:92dvh;border-radius:24px 24px 0 0}}@media(prefers-reduced-motion:reduce){#snSheet,#snSheet .ss-card{transition:none}}html.sn-insheet #studyNav,html.sn-insheet #snRight,html.sn-insheet #snPomo{display:none!important}html.sn-insheet body{padding:0 0 24px!important;background:transparent!important}html.sn-insheet body::before{display:none!important}html.sn-insheet a[href="./"]{display:none!important}html.sn-insheet main>a,html.sn-insheet main>h1,html.sn-insheet main>p.muted,html.sn-insheet .panel>p:not([id]),html.sn-insheet .panel .notice,html.sn-insheet .panel>ul.muted,html.sn-insheet .panel:not(:has(button,input)),html.sn-insheet .panel:has(#backupFile),html.sn-insheet #storage{display:none!important}html.sn-insheet main{padding-top:8px!important}';
 var SHEET={'pages/progress-backup.html':'Back up','pages/progress-restore.html':'Restore','pages/stats.html':'Stats'};
 var INSHEET=(function(){try{return window.self!==window.top&&/[?&]sheet=1/.test(location.search);}catch(e){return false;}})();
 if(INSHEET)document.documentElement.classList.add('sn-insheet');
 function sheetKey(a){try{var u=new URL(a.href,location.href);if(u.origin!==location.origin)return null;var m=u.pathname.match(/(pages\/[\w-]+\.html)$/);return m&&SHEET[m[1]]?m[1]:null;}catch(e){return null;}}
 function openSheet(key){var old=document.getElementById('snSheet');if(old)old.remove();
  var prev=document.activeElement,d=document.createElement('div');d.id='snSheet';d.setAttribute('role','dialog');d.setAttribute('aria-modal','true');d.setAttribute('aria-label',SHEET[key]);
  d.innerHTML='<div class="ss-card"><div class="ss-head"><button type="button" class="ss-x" aria-label="Close"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg></button><b>'+esc(SHEET[key])+'</b><span></span></div><iframe title="'+esc(SHEET[key])+'" src="'+key+'?sheet=1"></iframe></div>';
  document.body.appendChild(d);document.documentElement.classList.add('sn-sheet-open');requestAnimationFrame(function(){d.classList.add('ss-in');});
  function close(){d.classList.remove('ss-in');document.documentElement.classList.remove('sn-sheet-open');document.removeEventListener('keydown',key2);setTimeout(function(){d.remove();},260);if(prev&&prev.focus)try{prev.focus();}catch(e){}}
  function key2(e){if(e.key==='Escape')close();}
  window.StudySheet.close=close;d.querySelector('.ss-x').onclick=close;d.addEventListener('click',function(e){if(e.target===d)close();});document.addEventListener('keydown',key2);d.querySelector('.ss-x').focus();}
 if(!INSHEET)document.addEventListener('click',function(e){if(e.defaultPrevented||e.metaKey||e.ctrlKey||e.shiftKey||e.button)return;var a=e.target.closest&&e.target.closest('a[href]');if(!a||a.target)return;var k=sheetKey(a);if(!k)return;
  if(location.pathname.match(/pages\/[\w-]+\.html$/)&&location.pathname.endsWith(k))return;e.preventDefault();var ov=document.getElementById('ssDlg');if(ov)ov.hidden=true;openSheet(k);},true);
 window.StudySheet={open:openSheet,close:function(){}};
 /* Faster page changes (owner, 3 Dec 2026): warm the next page as soon as a finger touches a link, and the menu pages when idle */
 (function(){var done={};function warm(href){try{var u=new URL(href,document.baseURI);if(u.origin!==location.origin||u.pathname===location.pathname||done[u.pathname])return;done[u.pathname]=1;var l=document.createElement('link');l.rel='prefetch';l.href=u.pathname;document.head.appendChild(l);}catch(e){}}
  document.addEventListener('pointerdown',function(e){var a=e.target.closest&&e.target.closest('a[href]');if(a&&!a.target)warm(a.href);},{passive:true,capture:true});
  document.addEventListener('mouseover',function(e){var a=e.target.closest&&e.target.closest('a[href]');if(a&&!a.target)warm(a.href);},{passive:true});
  var idle=window.requestIdleCallback||function(f){return setTimeout(f,1500);};idle(function(){TABS.forEach(function(t){warm(t.href);});});})();
 /* Hide the floating top menu while scrolling down, show it on scroll up (owner, 3 Dec 2026: avoids the iPadOS top blur) */
 (function(){var last=0,tick=0,R=document.documentElement;function on(){tick=0;var y=window.scrollY||0;
  if(!R.classList.contains('sn-collapsed')||y<40){R.classList.remove('sn-hide');last=y;return;}
  if(y>last+6){R.classList.add('sn-hide');var n=document.getElementById('studyNav');if(n)n.classList.remove('sn-open');}else if(y<last-6)R.classList.remove('sn-hide');
  if(Math.abs(y-last)>6)last=y;}
  window.addEventListener('scroll',function(){if(!tick){tick=1;requestAnimationFrame(on);}},{passive:true});})();
 if(INSHEET)document.addEventListener('keydown',function(e){if(e.key==='Escape')try{parent.StudySheet.close();}catch(_){}});
 function mount(){
  if(document.getElementById('studyNav'))return;
  if(course&&typeof URLSearchParams==='function'&&new URLSearchParams(location.search).get('sync')==='1')document.documentElement.classList.add('show-sync');
  var st=document.createElement('style');st.id='studyNavCss';st.textContent=css+SHEETCSS;document.head.appendChild(st);
  var nav=document.createElement('nav');nav.id='studyNav';nav.setAttribute('aria-label','Main');
  var h='<a class="sn-brand" href="index.html" aria-label="Study OS home"><img class="sn-logo" src="assets/favicon.svg" alt=""><span class="sn-bt">Study</span> <b>OS</b></a><button type="button" class="sn-fold" aria-pressed="false"></button><button type="button" class="sn-find" aria-label="Search (press /)">'+svg('search')+'<span>Search</span><kbd>/</kbd></button><div class="sn-tabs">';
  var FOCUS=!!(window.StudyTheme&&window.StudyTheme.focus&&window.StudyTheme.focus());
  TABS.forEach(function(t){h+='<a class="sn-tab" data-sn="'+t.id+'" href="'+t.href+'"'+(t.id===active?' aria-current="page"':'')+' title="'+esc(t.label)+'">'+svg(t.icon)+'<span>'+esc(t.label)+'</span></a>';});
  h+='<button type="button" class="sn-more" aria-expanded="false" aria-controls="snFoot">'+svg('more')+'<span>More</span></button></div>';
  h+='<div class="sn-foot" id="snFoot"><button type="button" class="sn-find-m">'+svg('search')+'<span>Search</span></button><button type="button" class="sn-theme"></button>'+((course||window.StudyCloud)?'<button type="button" class="sn-sync">'+svg('sync')+'<span>Cloud sync</span></button>':'');
  /* More tools toggle removed (owner, 1 Dec 2026): Grades and Calendar show directly */
  MORE.forEach(function(m){h+='<a href="'+m.href+'"'+(m.href.split('/').pop()===file?' aria-current="page"':'')+' title="'+esc(m.label)+'">'+svg(m.icon)+'<span>'+esc(m.label)+'</span></a>';});
  h+='</div>';
  nav.innerHTML=h;document.body.appendChild(nav);
  /* app switcher (owner, 18 Dec 2026): on a wide screen the Study OS name opens a small menu with the other app in this site */
  (function(){var br=nav.querySelector('.sn-brand');if(!br)return;var m=document.createElement('div');m.className='sn-swm';m.setAttribute('role','menu');m.hidden=true;
   m.innerHTML='<a role="menuitem" href="index.html" aria-current="true">Study OS</a><a role="menuitem" href="language-os/">Language OS</a>';nav.appendChild(m);
   br.setAttribute('aria-haspopup','menu');br.setAttribute('aria-expanded','false');
   function close(){m.hidden=true;br.setAttribute('aria-expanded','false');}
   br.addEventListener('click',function(e){if(!matchMedia('(min-width:900px)').matches||document.documentElement.classList.contains('sn-collapsed'))return;e.preventDefault();m.hidden=!m.hidden;br.setAttribute('aria-expanded',String(!m.hidden));if(!m.hidden)m.querySelector('a').focus();});
   document.addEventListener('click',function(e){if(!m.hidden&&!m.contains(e.target)&&!br.contains(e.target))close();});
   document.addEventListener('keydown',function(e){if(e.key==='Escape'&&!m.hidden){close();br.focus();}});})();/* web fonts dropped (1 Dec 2026): Bento uses the device's own font */document.documentElement.classList.add('sn-on');
  var xt=nav.querySelector('.sn-xt');
  if(xt){var cur=[].some.call(nav.querySelectorAll('.sn-x'),function(a){return (a.getAttribute('href')||'').split('?')[0].toLowerCase()===file;});
   function setX(o){nav.classList.toggle('sn-xopen',o);xt.setAttribute('aria-expanded',String(o));}
   setX(cur);xt.onclick=function(e){e.stopPropagation();setX(!nav.classList.contains('sn-xopen'));};}
  (function(){var tabs=nav.querySelector('.sn-tabs');if(!tabs)return;var b=document.createElement('span');b.className='sn-bub';b.setAttribute('aria-hidden','true');tabs.insertBefore(b,tabs.firstChild);
   function to(el,anim){if(!el){b.style.opacity='0';return;}b.style.opacity='1';if(!anim)b.style.transition='none';b.style.width=el.offsetWidth+'px';b.style.translate=el.offsetLeft+'px';if(!anim){b.offsetWidth;b.style.transition='';}}
   function cur(){return tabs.querySelector('.sn-tab[aria-current="page"]');}
   function place(){if(document.documentElement.classList.contains('sn-collapsed'))to(cur(),false);}
   place();window.addEventListener('resize',place);if(document.fonts&&document.fonts.ready)document.fonts.ready.then(place);
   new MutationObserver(place).observe(document.documentElement,{attributes:true,attributeFilter:['class']});
   nav.addEventListener('dragstart',function(e){e.preventDefault();});nav.addEventListener('contextmenu',function(e){if(document.documentElement.classList.contains('sn-collapsed'))e.preventDefault();});
   [].forEach.call(nav.querySelectorAll('a'),function(a){a.setAttribute('draggable','false');});
   function glass(on){b.classList.toggle('sn-glass',!!on);}
   var list=[].slice.call(tabs.querySelectorAll('a.sn-tab')),drag=null;
   function at(x){var best=null,d=1e9;list.forEach(function(t){var r=t.getBoundingClientRect(),c=(r.left+r.right)/2,k=Math.abs(x-c);if(k<d){d=k;best=t;}});return best;}
   function go(a){var c=cur();if(a===c){glass(false);place();return;}if(c)c.removeAttribute('aria-current');a.setAttribute('aria-current','page');b.dataset.go='1';to(a,true);setTimeout(function(){glass(false);},280);setTimeout(function(){location.href=a.href;},90);}
   tabs.addEventListener('pointerdown',function(e){if(!document.documentElement.classList.contains('sn-collapsed'))return;var a=e.target.closest&&e.target.closest('a.sn-tab');if(!a)return;
    drag={x0:e.clientX,moved:false,id:e.pointerId,start:a};glass(true);to(a,true);try{tabs.setPointerCapture(e.pointerId);}catch(_){}});
   var raf=0,px=null,tgt=0;
   function loop(){if(!drag){raf=0;return;}var d=tgt-px;px+=d*.3;var v=Math.min(Math.abs(d)/40,1);
    b.style.translate=px+'px';b.style.setProperty('--sx',(1.2+v*.18).toFixed(3));b.style.setProperty('--sy',(1.2-v*.08).toFixed(3));
    raf=Math.abs(d)>.3||v>.01?requestAnimationFrame(loop):(b.style.setProperty('--sx','1.2'),b.style.setProperty('--sy','1.2'),0);}
   tabs.addEventListener('pointermove',function(e){if(!drag||e.pointerId!==drag.id)return;if(Math.abs(e.clientX-drag.x0)>6)drag.moved=true;if(!drag.moved)return;
    if(px===null||!raf&&!drag.started){px=parseFloat(b.style.translate)||0;drag.started=1;}
    var tr=tabs.getBoundingClientRect(),w=b.offsetWidth,L=list[list.length-1],F=list[0];var x=e.clientX-tr.left-tabs.clientLeft-w/2;x=Math.max(F.offsetLeft,Math.min(L.offsetLeft+L.offsetWidth-w,x));tgt=x;b.style.transition='none';nav.classList.add('sn-dragging');
    if(!raf)raf=requestAnimationFrame(loop);
    var t=at(e.clientX);list.forEach(function(l){l.classList.toggle('sn-hot',l===t);});});
   function end(e,cancel){if(!drag||e.pointerId!==drag.id)return;var d=drag;drag=null;if(raf)cancelAnimationFrame(raf);raf=0;px=null;b.style.transition='';b.style.removeProperty('--sx');b.style.removeProperty('--sy');nav.classList.remove('sn-dragging');list.forEach(function(l){l.classList.remove('sn-hot');});
    if(cancel){glass(false);place();return;}var t=d.moved?at(e.clientX):d.start;if(t)go(t);}
   tabs.addEventListener('pointerup',function(e){end(e,false);});tabs.addEventListener('pointercancel',function(e){end(e,true);});
   list.forEach(function(a){a.addEventListener('click',function(e){if(document.documentElement.classList.contains('sn-collapsed')&&!e.metaKey&&!e.ctrlKey&&!e.shiftKey)e.preventDefault();});
    a.addEventListener('keydown',function(e){if(e.key==='Enter'&&document.documentElement.classList.contains('sn-collapsed')){e.preventDefault();location.href=a.href;}});});})();
  var more=nav.querySelector('.sn-more');
  if(!nav.querySelector('.sn-tab[aria-current="page"]'))more.classList.add('on');
  (function(){var r=document.createElement('div');r.className='sn-right';r.id='snRight';r.innerHTML='<button type="button" class="sn-r-find" aria-label="Search">'+svg('search')+'</button><button type="button" class="sn-r-more" aria-label="More" aria-expanded="false" aria-controls="snFoot">'+svg('more')+'</button>';document.body.appendChild(r);
   r.querySelector('.sn-r-find').onclick=function(){nav.classList.remove('sn-open');openSearch();};
   var rm=r.querySelector('.sn-r-more');rm.onclick=function(e){e.stopPropagation();var o=nav.classList.toggle('sn-open');rm.setAttribute('aria-expanded',o?'true':'false');};})();
  more.onclick=function(e){e.stopPropagation();var o=nav.classList.toggle('sn-open');more.setAttribute('aria-expanded',o?'true':'false');};
  document.addEventListener('click',function(e){if(!nav.contains(e.target)){nav.classList.remove('sn-open');more.setAttribute('aria-expanded','false');}});
  [].forEach.call(nav.querySelectorAll('.sn-find,.sn-find-m'),function(b){b.onclick=function(){nav.classList.remove('sn-open');openSearch();};});
  /* Account button top left, like GitHub (owner, 3 Dec 2026): Google picture or first letter; opens the account sheet
     (sign out, approve a computer). The old Cloud sync menu item is hidden. */
  function snAcct(){
   if(document.getElementById('studyAcct')||(!window.StudyCloud&&!course))return;
   var cs=document.createElement('style');cs.textContent='#studyNav .sn-sync{display:none!important}'
    +'#studyAcct{position:fixed;z-index:91;top:calc(env(safe-area-inset-top) + 12px);left:16px;width:44px;height:44px;padding:0;border-radius:50%;border:1px solid rgba(128,128,128,.25);background:var(--panel,#f5f7fb);color:var(--text,#1c1f2b);display:grid;place-items:center;overflow:hidden;cursor:pointer;box-shadow:0 2px 8px rgba(0,0,0,.08)}'
    +'#studyAcct img{width:100%;height:100%;object-fit:cover}#studyAcct b{font:700 17px var(--ui,system-ui)}#studyAcct svg{width:22px;height:22px}'
    +'#studyAcctMenu{position:fixed;z-index:95;min-width:220px;padding:8px;border-radius:16px;background:var(--panel,#fff);color:var(--text,#111);border:1px solid rgba(128,128,128,.2);box-shadow:0 10px 30px rgba(0,0,0,.18);font:14px var(--ui,system-ui)}'
    +'#studyAcctMenu p{margin:0;padding:4px 10px}#studyAcctMenu .am-n{font-weight:700}#studyAcctMenu .am-s{font-size:14px;color:var(--muted,#666);padding-bottom:8px}'
    +'#studyAcctMenu button{display:block;width:100%;text-align:left;min-height:44px;padding:0 10px;border:0;border-radius:10px;background:none;color:inherit;font:600 14px var(--ui,system-ui);cursor:pointer}#studyAcctMenu button:hover{background:var(--panel-2,#eaeef6)}#studyAcctMenu .am-out{color:#d6453d}'
    +'@media(max-width:899.98px){#studyAcct{position:absolute;left:auto;right:16px}}@media(min-width:900px){html:not(.sn-collapsed) #studyAcct{left:240px}html:not(.sn-collapsed) #studyNav .sn-tabs{margin-top:28px}}';
   document.head.appendChild(cs);
   var ab=document.createElement('button');ab.type='button';ab.id='studyAcct';ab.setAttribute('aria-label','Account');
   function face(){var a=window.StudyCloud&&StudyCloud.account?StudyCloud.account():{};var on=!!(window.StudyCloud&&StudyCloud.signedIn&&StudyCloud.signedIn());
    ab.classList.toggle('off',!on);
    ab.innerHTML=a.picture?'<img alt="" referrerpolicy="no-referrer" src="'+esc(a.picture)+'">':a.name?'<b>'+esc(a.name.charAt(0).toUpperCase())+'</b>':svg('user');}
   /* small drop-down under the button (owner: no pop-up in the middle of the screen) */
   var mn=null;
   function closeMenu(){if(mn){mn.remove();mn=null;}}
   ab.onclick=function(e){var C=window.StudyCloud;if(!C)return;e.stopPropagation();
    if(C.signedIn&&!C.signedIn()&&C.signinUrl){location.href=C.signinUrl();return;}
    if(mn)return closeMenu();
    var a=C.account?C.account():{},ses=C.isSession&&C.isSession(),end=C.sessionEnd?C.sessionEnd():0,r=ab.getBoundingClientRect();
    mn=document.createElement('div');mn.id='studyAcctMenu';mn.setAttribute('role','menu');
    mn.style.top=(r.bottom+8)+'px';if(r.left>innerWidth/2)mn.style.right=(innerWidth-r.right)+'px';else mn.style.left=r.left+'px';
    mn.innerHTML=(a.name?'<p class="am-n">'+esc(a.name)+'</p>':'')
     +'<p class="am-s">'+(ses&&end?'Signed in until '+new Date(end).toLocaleDateString('en-GB',{day:'numeric',month:'short'}):'Synced on this device')+'</p>'
     +(ses?'':'<button type="button" role="menuitem" data-m="approve">Approve a computer</button>')
     +'<button type="button" role="menuitem" data-m="out" class="am-out">Sign out</button>';
    mn.onclick=function(ev){var b=ev.target.closest('[data-m]');if(!b)return;var m=b.getAttribute('data-m');closeMenu();
     if(m==='approve')C.open({approve:''});
     else if(m==='out'&&C.logout)C.logout();};
    document.body.appendChild(mn);};
   document.addEventListener('click',function(e){if(mn&&!mn.contains(e.target))closeMenu();});
   document.addEventListener('keydown',function(e){if(e.key==='Escape')closeMenu();});
   document.body.appendChild(ab);face();setTimeout(face,1500);
   if(window.StudyCloud&&StudyCloud.onStatus)StudyCloud.onStatus(face);
  }
  /* pages that only load study-cloud.js for its pop-ups (Formulas, Stats…) get the Account button once it has loaded */
  window.StudyNavAcct=snAcct;snAcct();
  var sy=nav.querySelector('.sn-sync');
  if(sy)sy.onclick=function(){if(!course&&window.StudyCloud){nav.classList.remove('sn-open');window.StudyCloud.open();return;}var on=document.documentElement.classList.toggle('show-sync');nav.classList.remove('sn-open');var bar=document.querySelector('.cloud-sync-bar');if(on&&bar&&bar.scrollIntoView)bar.scrollIntoView({block:'center'});};
  var fo=nav.querySelector('.sn-focus');if(fo)fo.onclick=function(){window.StudyTheme.setFocus(!window.StudyTheme.focus());location.reload();};
  var tb=nav.querySelector('.sn-theme'),T=window.StudyTheme;
  /* a tap or click must not leave a focus ring behind; the keyboard keeps it */
  tb.addEventListener('click',function(e){if(e.detail)tb.blur();});
  function paint(){if(!T){tb.hidden=true;return;}var m=T.mode();tb.innerHTML=svg(m)+'<span>'+esc(T.LABEL[m])+'</span>';tb.setAttribute('aria-label',T.LABEL[m]+' (tap to change)');}
  tb.onclick=function(){if(T){T.cycle();paint();}};paint();
  var fb=nav.querySelector('.sn-fold'),tog;
  function paintFold(){var on=!!(T&&T.collapsed&&T.collapsed());fb.innerHTML=svg(on?'unfold':'fold')+'<span>'+(on?'Expand sidebar':'Collapse sidebar')+'</span>';fb.setAttribute('aria-pressed',String(on));fb.title=on?'Expand sidebar':'Collapse sidebar';}
  if(!T||!T.setCollapsed)fb.hidden=true;else{fb.onclick=function(){var next=!T.collapsed(),R=document.documentElement;function sw(){T.setCollapsed(next);paintFold();}
   /* sn-tog runs the pop and the slide in study-bento.css; no view transition: it crashes WebKit here */
   R.classList.add('sn-tog');sw();clearTimeout(tog);tog=setTimeout(function(){R.classList.remove('sn-tog');},450);};paintFold();}
 }
 /* running Pomodoro from Today (state read through StudyTheme.pomo): a small countdown on every other page */
 function pomo(){
  var P=window.StudyTheme&&window.StudyTheme.pomo;if(active==='today'||!document.body||!P||!P())return;
  var a=document.createElement('a');a.id='snPomo';a.href='index.html';a.setAttribute('aria-label','Pomodoro timer, open Today');
  a.style.cssText='position:fixed;top:max(10px,env(safe-area-inset-top));right:max(12px,env(safe-area-inset-right));z-index:70;display:inline-flex;align-items:center;gap:6px;min-height:36px;padding:0 12px;border:2.5px solid var(--ink,#111);border-radius:999px;background:var(--panel,#fff);color:var(--text,#111);font:700 14px/1 var(--num,ui-monospace,monospace);text-decoration:none;font-variant-numeric:tabular-nums';
  document.body.appendChild(a);
  var done=false,seen=false,t=setInterval(paint,500);paint();
  function paint(){var s=P();if(!s){clearInterval(t);a.remove();return;}var l=Math.ceil((s.endAt-Date.now())/1000);
   if(l<=0){if(!done){done=true;a.textContent='Time\u2019s up';try{navigator.vibrate&&navigator.vibrate(300);}catch(e){}
     // Popup only when it ends while this page is open, not when a page opens after it already ended.
     if(seen)timesUp(s.mins);setTimeout(function(){clearInterval(t);a.remove();},60000);}return;}
   seen=true;
   a.textContent='\u23F1 '+String(Math.floor(l/60)).padStart(2,'0')+':'+String(l%60).padStart(2,'0');}
 }
 /* Site search: scripts/study-search.js is loaded the first time search opens. */
 var navSrc=(document.currentScript&&document.currentScript.src)||'';
 function openSearch(q){
  if(window.StudySearch){window.StudySearch.open(q);return;}
  var sc=document.createElement('script');sc.src=navSrc?new URL('study-search.js?v=10',navSrc).href:'scripts/study-search.js?v=10';
  sc.onload=function(){if(window.StudySearch)window.StudySearch.open(q);};document.head.appendChild(sc);
 }
 document.addEventListener('keydown',function(e){
  /* Ctrl+K / ⌘K opens search from anywhere, even while typing (TASK 24); / opens it when no text field has focus */
  if((e.key==='k'||e.key==='K')&&(e.ctrlKey||e.metaKey)&&!e.altKey&&!e.shiftKey){e.preventDefault();openSearch();return;}
  if(e.key!=='/'||e.metaKey||e.ctrlKey||e.altKey)return;var a=document.activeElement;
  if(a&&(/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)||a.isContentEditable))return;e.preventDefault();openSearch();
 });
 /* Page-open counts on this device (scripts/study-usage.js); the nav itself still reads and writes no study data. */
 if(!window.StudyUsage){var us=document.createElement('script');us.src=navSrc?new URL('study-usage.js?v=3',navSrc).href:'scripts/study-usage.js?v=2';document.head.appendChild(us);}
 /* Storage-full warning (scripts/study-storage.js): measures saved-data size only, reads no study data. */
 /* sign-in popups on every page (owner, 30 Nov 2026): pages without sync load study-cloud.js for its popups only */
 if(!window.StudyCloud&&!document.querySelector('script[src*="study-cloud.js"]')){window.STUDY_CLOUD_POPUP_ONLY=true;var cl=document.createElement('script');cl.src=navSrc?new URL('study-cloud.js?v=21',navSrc).href:'scripts/study-cloud.js?v=21';cl.onload=function(){if(window.StudyNavAcct)window.StudyNavAcct();};document.head.appendChild(cl);}
 if(!window.StudyStorage){var sg=document.createElement('script');sg.src=navSrc?new URL('study-storage.js?v=2',navSrc).href:'scripts/study-storage.js?v=2';document.head.appendChild(sg);}
 /* Two-pane layout on wide screens (scripts/study-pro.js): moves page parts into a side panel, stores nothing. */
 if(!window.StudyPro){var pr=document.createElement('script');pr.src=navSrc?new URL('study-pro.js?v=17',navSrc).href:'scripts/study-pro.js?v=11';document.head.appendChild(pr);}
 window.StudyNav={TABS:TABS,active:active,timesUp:timesUp,search:openSearch};
 if(document.body)pomo();else document.addEventListener('DOMContentLoaded',pomo);
 if(document.body)mount();else document.addEventListener('DOMContentLoaded',mount);
})();
