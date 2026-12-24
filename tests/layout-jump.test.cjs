/* The menu and side-panel space is reserved before the first paint (scripts/study-theme.js), so pages do not jump. */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path');
const R=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const T=R('scripts/study-theme.js');
const src=T.slice(T.indexOf(' var PANEL='),T.indexOf(' try{frame('));
const frame=new Function(src+';return frame;')();
const has=(p,q,w)=>frame('/study-os/'+p,q||'',w!==false);

test('the early page list matches the pages study-pro.js builds a panel on',()=>{
 const P=R('scripts/study-pro.js');
 const a=[...P.slice(P.indexOf('var PAGES={'),P.indexOf('/* pages with nothing')).matchAll(/^ '([\w-]+\.html)':/gm)].map(m=>m[1]);
 const b=[...P.match(/\[('mock\.html'[^\]]*)\]/)[1].matchAll(/'([\w-]+\.html)'/g)].map(m=>m[1]);
 const early=T.match(/PANEL=\/\^\(([^)]*)\)/)[1].split('|').map(x=>x+'.html');
 assert.deepEqual(early.sort(),[...a,...b].sort());
});
test('every page with the menu gets sn-on early, the others never do',()=>{
 for(const d of ['.','pages','study','subjects','language-os'])for(const f of fs.readdirSync(path.join(__dirname,'..',d)).filter(f=>f.endsWith('.html'))){
  const p=(d==='.'?'':d+'/')+f,s=R(p);if(!s.includes('study-theme.js'))continue;
  assert.equal(has(p).includes('sn-on'),s.includes('study-nav.js'),p);
  assert.ok(s.indexOf('study-theme.js')<s.search(/<main|<div class="(page|container)"/)||!s.includes('study-nav.js'),p+' loads the theme before its content');
 }
});
test('course modes get the same classes as study-pro.js sets',()=>{
 assert.deepEqual(has('subjects/acc.html','?tab=prac'),['sn-on','runner','pro','pro-hasfind']);
 assert.deepEqual(has('subjects/eng.html','?tab=prac'),['sn-on']);
 assert.deepEqual(has('subjects/acc.html','?tab=prac&cram=1'),['sn-on']);
 assert.deepEqual(has('subjects/zh.html','?tab=sum'),['sn-on','cardpage','pro','pro-hasfind']);
 assert.deepEqual(has('subjects/math.html','',false),['sn-on','cardpage']);
 assert.deepEqual(has('subjects/cycle.html'),['sn-on']);
 assert.deepEqual(has(''),['sn-on','pro','pro-hasfind']);
 assert.deepEqual(has('pages/stats.html','?sheet=1'),[]);
});
test('a flashcard tells a screen reader only the side that shows',()=>{
 const E=R('scripts/study-course-engine.js');
 assert.match(E,/class="face back" aria-hidden="true"/);
 assert.equal(E.split("sides(").length-1,3);
 assert.doesNotMatch(E,/aria-label="Card, tap to flip"/);
});
test('a slow load does not give the panel space back before the page has finished loading',()=>{
 assert.match(T,/addEventListener\('load',function\(\)\{setTimeout\(function\(\)\{\s*if\(!root\.classList\.contains\('sn-ready'\)\)\{root\.classList\.remove\('pro'/);
 assert.match(T,/setTimeout\(function\(\)\{clearInterval\(tick\);hide\(\);\},8000\);/);
});
