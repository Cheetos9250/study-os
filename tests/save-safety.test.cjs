'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const T=require('../scripts/study-today.js'),S=require('../scripts/study-course-storage.js');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
test('ticking a task keeps the earlier days (streak history)',()=>{
 const s=T.loadSettings(JSON.stringify({tasks:{'2026-11-15':{review:true}}}));
 const n=T.markChapter(s,{kind:'review',id:'review'},true,Date.parse('2026-11-16T03:00:00Z'));
 assert.deepEqual(Object.keys(n.tasks).sort(),['2026-11-15','2026-11-16']);
});
test('course guard accepts cloud-synced data, but not while a write is pending',()=>{
 const v=new Map();let full=false;
 const g=S.createGuard({getItem:k=>v.has(k)?v.get(k):null,setItem:(k,x)=>{if(full)throw Error('quota');v.set(k,x);}},['study-acc']);
 v.set('study-acc','from cloud');
 assert.equal(g.adopt(),true);assert.equal(g.write('study-acc','next answer'),true);assert.equal(g.hasConflicts(),false);
 full=true;g.write('study-acc','unsaved');assert.equal(g.adopt(),false);
});
test('sync never moves its merge base past a failed local write',()=>{
 const s=read('scripts/study-cloud.js'),part=s.slice(s.indexOf('function writeCourse('),s.indexOf('function syncAll('));
 assert.doesNotMatch(part,/ls\.set\(/);assert.match(s,/function keep\(k, v\) \{ if \(!ls\.set\(k, v\)\) throw/);
});
test('Language OS keeps the new-card limit the course page saved',()=>{
 assert.match(read('language-os/study-integration.js'),/return \{\.\.\.o,s:o\.s&&/);
});
test('a PDF is not left behind when the list cannot be saved, and a sync reload reopens it',()=>{
 const s=read('study/pdf-sets.html');
 assert.match(s,/if\(!save\(\)\) for\(const id of added\)\{ delete data\.sets\[id\]; idb\('del',id\)/);
 assert.match(s,/sessionStorage\.setItem\('studyos\.pdfsets\.open',cur\)/);
});
test('an amount typed only as a total does not also count as the equal plain line',()=>{
 const F=require('../scripts/fs-grid.js'),a=F.parse('| X — Balance Sheet |  |\n|---|---|\n| Cash | 500 |\n| **Total assets** | **500** |');
 const only=F.check([['Total assets','','500']],a);assert.equal(only.linesOk,0);assert.equal(only.totalsOk,1);
 assert.equal(F.check([['Cash','500',''],['Total assets','','500']],a).all,true);
});
test('the Gemini code Doc lists pages inside folders and retries after a failed read',()=>{
 const s=read('workers/gemini-mcp/study-os-doc.gs'),re=new RegExp(s.match(/\['pages', \/(.*)\/\],/)[1]);
 for(const p of ['index.html','pages/grades.html','study/practice.html','subjects/acc.html'])assert.match(p,re);
 assert.match(s,/if \(tree\.sha && !failed\)/);
});
