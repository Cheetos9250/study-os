/* Language OS uses the blue of its own icon, not the coral of Study OS, also while it loads (owner, 25 Dec 2026) */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const css=read('language-os/wordnest-bento.css'),shared=read('assets/study-bento.css'),html=read('language-os/index.html');
const sets=(s,start)=>{const out=[];let i=-1;while((i=s.indexOf(start,i+1))>=0){const m=/^[^{]*\{([^}]*)\}/.exec(s.slice(i));out.push(Object.fromEntries([...m[1].matchAll(/(--[a-z0-9-]+):([^;]+)/g)].map(x=>[x[1],x[2].trim()])))}return out};
const lum=h=>{const c=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255).map(v=>v<=.03928?v/12.92:((v+.055)/1.055)**2.4);return .2126*c[0]+.7152*c[1]+.0722*c[2]};
const contrast=(a,b)=>{const x=lum(a),y=lum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)};

test('every colour Study OS paints coral is blue in Language OS, in light and in both dark modes',()=>{
 for(const [start,panel] of [['html:root:root:root{','#ffffff'],['html:root:root:root:not([data-theme="light"]){','#1a1a1e'],['html:root:root:root[data-theme="dark"]{','#1a1a1e']]){
  const base=sets(shared,start)[0],own=sets(css,start)[0];assert.ok(own,start);
  for(const [k,v] of Object.entries(base)){if(!/^#[0-9a-f]{6}$/.test(v))continue;const [r,g,b]=[1,3,5].map(i=>parseInt(v.slice(i,i+2),16));if(r>g+20&&r>b+15)assert.ok(own[k],k+' is still coral in '+start);}
  for(const v of Object.values(own))if(/^#/.test(v)){const r=parseInt(v.slice(1,3),16),b=parseInt(v.slice(5,7),16);assert.ok(b>=r,v+' is not blue');}
  assert.ok(contrast(own['--a10-ink'],own['--a10'])>=4.5,'button text');assert.ok(contrast(own['--acc-t'],panel)>=4.5,'coloured text');assert.ok(contrast(own['--acc-t'],own['--acc-soft'])>=4.5,'badge');assert.ok(contrast(own['--hi-t'],own['--hi'])>=4.5,'highlight');}
 assert.ok(html.indexOf('assets/study-bento.css')<html.indexOf('wordnest-bento.css'),'its own colours come last');
});

test('the loading screen shows the icon of the app you open and its colour',()=>{
 const js=read('scripts/study-theme.js');assert.match(js,/querySelector\('link\[rel="apple-touch-icon"\]'\)/);assert.match(js,/border-top-color:var\(--splash,/);assert.match(css,/--splash:var\(--a10\)/);
 assert.ok(html.indexOf('rel="apple-touch-icon"')<html.indexOf('study-theme.js'),'the icon is known before the loading screen');
 const signin=read('pages/signin.html');assert.match(signin,/if\(l\)\{[^}]*icon-180\.png[^}]*--splash:#0278b5/);assert.ok(signin.indexOf('--splash')<signin.indexOf('study-theme.js'));
});
