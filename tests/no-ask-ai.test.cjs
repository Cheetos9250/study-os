const test=require('node:test'),assert=require('node:assert');const fs=require('fs');
/* Owner, 5 Dec 2026: Ask AI and the AI tutor are removed (owner does not use them). */
test('no Ask AI or AI tutor left in the site',()=>{
 for(const f of ['pages/tutor.html','scripts/study-tutor.js','scripts/study-ask-inline.js','language-os/wordnest-ai.js'])assert.ok(!fs.existsSync(f),f);
 for(const f of ['scripts/study-course-engine.js','study/mock.html','study/mistakes.html','subjects/je-drill.html','language-os/index.html','language-os/wordnest-zh-games.js','language-os/wordnest-plus.js','sw.js','404.html','scripts/study-pages.js'])
  assert.doesNotMatch(fs.readFileSync(f,'utf8'),/tutor\.html|Ask AI|wordnest-ai\.js|study-ask-inline|data-action="ai-(word|quiz)"/,f);});
