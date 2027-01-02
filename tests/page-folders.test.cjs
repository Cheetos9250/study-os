/* Pages moved from the repo root into pages/, study/ and subjects/ (owner, 1 Dec 2026). */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path'),vm=require('vm');
const ROOT=path.join(__dirname,'..');
const R=f=>fs.readFileSync(path.join(ROOT,f),'utf8');
const P=require('../scripts/study-pages.js');
const MOVED=Object.values(P.MAP);

test('every moved page is in its folder and gone from the root; the root keeps index and today',()=>{
 for(const [old,now] of Object.entries(P.MAP)){
  assert.ok(fs.existsSync(path.join(ROOT,now)),now);
  assert.ok(!fs.existsSync(path.join(ROOT,old)),old+' still at the root');
 }
 assert.deepEqual(fs.readdirSync(ROOT).filter(f=>f.endsWith('.html')).sort(),['404.html','index.html','today.html']);
 for(const d of Object.keys(P.FOLDERS))assert.deepEqual(fs.readdirSync(path.join(ROOT,d)).filter(f=>f.endsWith('.html')).sort(),P.FOLDERS[d].map(n=>n+'.html').sort(),d);
});

test('moved pages resolve from the site root (<base href="../">) and fix in-page # links',()=>{
 for(const f of MOVED){
  const s=R(f);
  assert.match(s,/^<!doctype html>[\s\S]{0,80}<head>\s*<meta charset="utf-8"><base href="\.\.\/"><script src="scripts\/study-folder\.js"><\/script>/i,f);
  assert.equal((s.match(/<base /g)||[]).length,1,f);
 }
 const js=R('scripts/study-folder.js');
 assert.match(js,/a\[href\^="#"\]/);assert.match(js,/location\.hash=/);assert.match(js,/defaultPrevented/);
});

test('every static link, script, style and picture on every page points at a file that exists',()=>{
 const pages=['index.html','today.html',...MOVED];
 const missing=[];
 for(const f of pages){
  const s=R(f),base=/<base href="([^"]+)"/.exec(s);
  const dir=path.posix.join(path.posix.dirname(f),base?base[1]:'.');
  for(const m of s.matchAll(/\b(?:src|href)="([^"]+)"/g)){
   const u=m[1];
   if(/^(?:[a-z]+:|\/\/|#|\?)/i.test(u)||/['+$\s{]/.test(u))continue;
   const file=path.posix.normalize(path.posix.join(dir,u.split(/[?#]/)[0]));
   if(!file||file.endsWith('/'))continue;
   if(!fs.existsSync(path.join(ROOT,file)))missing.push(f+' -> '+u);
  }
 }
 assert.deepEqual(missing,[]);
});

test('shared scripts link to the new folders, not the old root names',()=>{
 const names=Object.keys(P.MAP).map(n=>n.replace('.html','').replace('-','\\-')).join('|');
 const bad=new RegExp(`(?:href=|href:|\\.href=|page:|location\\.href=)['"](?:\\.\\./)?(?:${names})\\.html`);
 for(const f of fs.readdirSync(path.join(ROOT,'scripts')).filter(x=>x.endsWith('.js')).map(x=>'scripts/'+x).concat(['index.html','language-os/wordnest.js','language-os/wordnest-plus.js'],MOVED))
  assert.doesNotMatch(R(f).replace(/StudyLast\.mark\(\{href:'/g,''),bad,f); // StudyLast stores plain names
});

test('404.html sends an old address to the new folder with the same ?query and #part, and its list matches study-pages.js',()=>{
 const s=R('404.html');
 const map=JSON.parse(/var M=(\{[^}]+\})/.exec(s)[1]);
 assert.deepEqual(map,P.MAP);
 const code=/<script>([\s\S]*?)<\/script>/.exec(s)[1];
 const run=(pathname,search='',hash='')=>{let to=null;vm.runInNewContext(code,{location:{pathname,search,hash,hostname:'cheetos9250.github.io',replace:u=>{to=u;}},document:{addEventListener(){}}});return to;};
 assert.equal(run('/study-os/flashcards.html','?x=1','#a'),'/study-os/study/flashcards.html?x=1#a');
 assert.equal(run('/study-os/desk.html'),'/study-os/pages/desk.html');
 assert.equal(run('/study-os/acc.html','?tab=prac&q=1'),'/study-os/subjects/acc.html?tab=prac&q=1');
 assert.equal(run('/study-os/accounting-textbook.html','?q=QS-6-1'),'/study-os/subjects/accounting-textbook.html?q=QS-6-1');
 assert.equal(run('/study-os/study/flashcards.html'),null,'no redirect loop inside a folder');
 assert.equal(run('/study-os/nothing.html'),null);
});

test('service worker: v2 cache, precaches the new paths, redirects old root addresses, reads <base> when precaching',()=>{
 const s=R('sw.js');
 assert.match(s,/const VERSION = 'studyos-v104'/);
 assert.match(s,/importScripts\('scripts\/study-pages\.js'\)/);
 const core=JSON.parse(/const CORE = (\[[\s\S]*?\]);/.exec(s)[1].replace(/'/g,'"'));
 for(const c of core)if(c!=='./'&&!c.endsWith('/'))assert.ok(fs.existsSync(path.join(ROOT,c.split('?')[0])),c);
 assert.ok(core.includes('pages/desk.html')&&core.includes('subjects/acc.html')&&core.includes('study/flashcards.html'));
 assert.ok(core.includes('data/course-summaries.json?v=1'));
 assert.match(s,/req\.mode === 'navigate'[\s\S]{0,80}moved\(new URL\(req\.url\)\)[\s\S]{0,80}Response\.redirect\(to, 302\)/);
 assert.match(s,/<base\\s\+href=/);
 const ctx={self:{location:{href:'https://x.github.io/study-os/sw.js'},addEventListener(){}},URL,importScripts(){},caches:{},fetch(){},Response:{}};
 ctx.self.StudyPages=P;vm.runInNewContext(s+';this.moved=moved;',ctx);
 assert.equal(ctx.moved(new URL('https://x.github.io/study-os/grades.html?a=1')),'https://x.github.io/study-os/pages/grades.html?a=1');
 assert.equal(ctx.moved(new URL('https://x.github.io/study-os/index.html')),null);
 assert.equal(ctx.moved(new URL('https://x.github.io/study-os/pages/grades.html')),null);
});

test('Desk Home Screen app opens the new address and keeps its identity',()=>{
 const m=JSON.parse(R('desk.webmanifest'));
 assert.equal(m.id,'./desk.html','id stays, so the installed app is the same app');
 assert.equal(m.start_url,'./pages/desk.html');assert.equal(m.scope,'./');
 assert.equal(JSON.parse(R('manifest.webmanifest')).start_url,'./index.html');
});

test('StudyLast keeps storing plain names (no data change) and adds the same folders as study-pages.js',()=>{
 const L=require('../scripts/study-last.js');
 for(const [old,now] of Object.entries(P.MAP))if(/^subjects|^study/.test(now))assert.equal(L.path(old+'?q=1'),now+'?q=1');
 assert.equal(P.path('acc.html?tab=prac#x'),'subjects/acc.html?tab=prac#x');assert.equal(P.path('index.html'),'index.html');
});
