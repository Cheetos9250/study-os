'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const ROOT=path.join(__dirname,'..'),read=p=>fs.readFileSync(path.join(ROOT,p),'utf8');
const PAGES={
 acc:['acc-textbook-mcq.js','acc-journal-pics.js','study-scratch.js','study-qdiff.js','textbook-sos-render.js','je-grid.js','fs-grid.js','acc-snapshot.js','acc-extra.js','acc-topics.js','study-qsets.js','study-inbox.js'],
 eco:['eco-practice-mcq.js','eco-exam-mcq.js','eco-adas-pics.js','textbook-sos-render.js','study-scratch.js','study-qdiff.js','eco-snapshot.js','study-qsets.js','study-inbox.js'],
 math:['math-practice-mcq.js','textbook-sos-render.js','study-scratch.js','study-qdiff.js','study-qsets.js','study-inbox.js'],
 iacc:['textbook-sos-render.js','study-scratch.js','study-qdiff.js','study-qsets.js','study-inbox.js'],
 bmath:['textbook-sos-render.js','study-matrix.js','study-scratch.js','study-qdiff.js','study-qsets.js','study-inbox.js']
};
function loadedFor(html,tab){
 const loads=[],ctx={window:{},location:{search:'?tab='+tab},URLSearchParams,document:{write:s=>loads.push(s)}};
 const blocks=[...html.matchAll(/<script>([\s\S]*?)<\/script>/gi)].map(x=>x[1]);
 vm.runInNewContext(blocks.find(x=>x.includes('window.StudyCourseTab=')),ctx);
 for(const code of blocks.filter(x=>x.includes('document.write')))vm.runInNewContext(code,ctx);
 return loads.map(x=>x.match(/src="([^"]+)"/)[1]);
}
test('course pages request only resources for their selected first tab',()=>{
 for(const [course,practice] of Object.entries(PAGES)){
  const html=read('subjects/'+course+'.html'),base='data/courses/'+course+'.js';
  for(const tab of ['cards','sum','prac']){
   const active=loadedFor(html,tab);
   assert.ok(html.includes('src="'+base),course+' keeps base course data');
   assert.equal(active.some(x=>x.includes('study-lesson.js')),tab==='sum',course+' lesson helper for '+tab);
   assert.deepEqual(active.filter(x=>practice.some(file=>x.includes(file))).map(x=>x.split('/').pop().split('?')[0]).sort(),tab==='prac'?practice.slice().sort():[],course+' practice-only scripts for '+tab);
   for(const file of practice.concat('study-lesson.js'))assert.doesNotMatch(html,new RegExp('<link rel="preload" as="script" href="[^"]*'+file.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'[^"]*"'),course+' does not preload gated '+file);
   if(course==='acc'||course==='eco'){
    const snapshot=course+'-snapshot.js';
    assert.equal(active.some(x=>x.endsWith(snapshot+'?v=1')),tab==='prac',course+' snapshot data for '+tab);
   }
  }
 }
});
test('hidden course views do not build their lesson or practice DOM on the cards tab',()=>{
 const engine=read('scripts/study-course-engine.js');
 assert.match(engine,/window\.StudyCourseTab==='cards'\|\|window\.StudyCourseTab==='sum'\?\[\]:D\.quiz\.map/);
 assert.match(engine,/function buildDeck\(keep\)\{ if\(window\.StudyCourseTab==='cards'\|\|window\.StudyCourseTab==='sum'\)\{deck=\[\];return;\}/);
 assert.match(engine,/function renderQ\(\)\{\n  if\(window\.StudyCourseTab==='cards'\|\|window\.StudyCourseTab==='sum'\)return;/);
 assert.match(engine,/if\(window\.StudyCourseTab==='sum'\)renderSum\(\)/);
 assert.match(engine,/if\(window\.StudyCourseTab!=='cards'&&window\.StudyCourseTab!=='sum'\)loadStatic\(\)/);
});
