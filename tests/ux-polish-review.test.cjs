const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const ROOT=path.join(__dirname,'..'),R=f=>fs.readFileSync(path.join(ROOT,f),'utf8');
const HTML=['index.html','language-os/index.html',...['study','subjects','pages'].flatMap(d=>fs.readdirSync(path.join(ROOT,d)).filter(f=>f.endsWith('.html')).map(f=>d+'/'+f))];

test('a preload line matches a script the page really loads, with the same version',()=>{
  const nav=R('scripts/study-nav.js'),late=nav.match(/study-pro\.js\?v=\d+(?=',navSrc)/)[0];let pages=0;
  for(const f of HTML){const h=R(f),pre=[...h.matchAll(/<link rel="preload" as="script" href="([^"]+)"/g)].map(m=>m[1]);if(!pre.length)continue;pages++;
    const src=new Set([...h.matchAll(/<script[^>]* src="([^"]+)"/g)].map(m=>m[1]));
    assert.equal(new Set(pre).size,pre.length,f+': no file twice');
    for(const p of pre)assert.ok(src.has(p)||p.endsWith(late),f+': '+p+' is preloaded but not loaded');
    const base=h.indexOf('<base ');if(base>0)assert.ok(base<h.indexOf('rel="preload" as="script"'),f+': <base> comes first');
  }
  assert.ok(pages>=10,'home, course pages and Language OS have preload lines');
});

test('Language OS: one Back up and one Restore, in the same panel for both languages',()=>{
  const h=R('language-os/index.html'),sync=R('language-os/wordnest-sync.js');
  assert.equal(h.split('data-action="cloud-backup"').length,2);
  assert.equal(h.split('id="fullRestoreInput"').length,2);
  assert.doesNotMatch(h,/export-data|import-data|importInput/);
  assert.doesNotMatch(sync,/cloud-backup|fullRestoreInput/);
});

test('Language OS: Restore still reads the older Export JSON files',async()=>{
  const u=R('language-os/unified-progress.js'),from=u.indexOf('async function cFullRestore'),src=u.slice(from,u.indexOf('\n}',from)+2);
  let got=null;const run=new Function('importData','cTell','CLOUD',src+';return cFullRestore;')(x=>{got=x;},()=>{},{busy:false});
  const old={progress:{a:{}},days:{},custom:[],settings:{}};
  await run({size:100,text:async()=>JSON.stringify(old)});
  assert.deepEqual(got,old);
});

test('Language OS: Words come in batches of 20 on a phone and 50 on a wide screen',()=>{
  const m=R('language-os/index.html').match(/function rowBatch\(\)\{[^}]*\}/);assert.ok(m);
  const n=w=>new Function('innerWidth',m[0]+';return rowBatch();')(w);
  assert.equal(n(390),20);assert.equal(n(1180),50);
});

test('Language OS: skip is neutral only in Speak',()=>{
  const z=R('language-os/wordnest-zh-games.js');
  assert.match(z,/skip=G\.mode==='speak'&&G\.answer===2/);
  assert.match(R('language-os/wordnest-duo.css'),/\.zg-fb\.skip/);
});

/* round 2 (28 Dec 2026) */
test('Language OS: the typed line keeps the letters as they were typed',()=>{
  const T=require('../language-os/wordnest-tools.js'),line=s=>T.diffHTML(s,'umbrella').split('Correct:')[0].replace(/<[^>]+>/g,'');
  assert.equal(line('UMBRELLAX'),'You typed: UMBRELLAX');assert.equal(line('Umbela'),'You typed: Umbela');
});

test('Language OS: Speak never asks for a card with a sign in it, but keeps number words',()=>{
  const z=R('language-os/wordnest-zh-games.js'),ok=new Function(z.match(/const sayable=[^;]+;/)[0]+'return sayable;')();
  assert.equal(ok({hz:'喝8+1'}),false);for(const hz of ['520','老师','你好！'])assert.ok(ok({hz}),hz);
  assert.match(z,/mode==='speak'\)all=all\.filter\(sayable\)/);assert.match(z,/k==='speak'&&!sayable\(w\)\)k='meaning'/);
});

test('Language OS: the result counts skipped words apart and lists a missed sentence once',()=>{
  const z=R('language-os/wordnest-zh-games.js'),line=z.match(/const skipped=G\.skipped[^\n]+/)[0],score=z.match(/const score=\[total[^;]+;/)[0];
  const run=G=>new Function('G',line+score+'return [score,miss.length];')({t0:0,...G});
  const w={hz:'我是老师',py:'wǒ shì lǎo shī'};
  assert.deepEqual(run({items:[{}],score:0,skipped:1,missed:[]}),['1 skipped',0]);
  assert.deepEqual(run({items:[{},{},{},{again:true}],score:1,skipped:0,missed:[w,{...w}]}),['1 / 3 correct',1]);
  assert.deepEqual(run({items:[{},{},{}],score:1,skipped:1,missed:[w]}),['1 / 2 correct · 1 skipped',1]);
});

test('Formulas: a search covers every subject',()=>{
  assert.match(R('study/formulas.html'),/term\?\[course\]\.concat\(ks\.filter/);
});

test('a page skips the change animation when it opens a subject page, and subject pages still have none',()=>{
  const t=R('scripts/study-theme.js');
  assert.match(t,/if\(!\/\\\/subjects\\\/\/\.test\(location\.pathname\)\)\{var vt=/);
  assert.match(t,/pageswap[\s\S]{0,200}skipTransition\(\)/);
});

test('Language OS: Forward opens what Back closed, but never the speaking test, which has ended by then',()=>{
  const src=R('language-os/index.html').match(/window\.addEventListener\('popstate',(e=>\{[\s\S]*?\})\);\ndocument/)[1];
  const run=pageName=>{const ui={page:pageName,game:null},log=[];
    const pop=new Function('ui','log',`let inGame=true,left=null;const isZh=()=>true,quitButton=()=>null,render=()=>log.push('render '+ui.page),page=n=>{ui.page=n},history={back:()=>log.push('back')},window={};return ${src};`)(ui,log);
    pop({state:null});assert.equal(ui.page,'zhgames');pop({state:{game:1}});return [ui.page,...log];};
  assert.deepEqual(run('zhread'),['zhread','render zhread']);
  assert.deepEqual(run('zhoral'),['zhgames','back']);
});
