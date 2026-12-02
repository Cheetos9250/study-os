// Owner, 30 Nov 2026: courses whose final is past go to Archive (kept, still openable) and leave review counts.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path');
const T=require('../scripts/study-today.js');
const now=Date.parse('2026-11-30T12:00:00+07:00');
test('archivedKeys: past final and nothing ahead',()=>{
 const ex=[{course:'acc',title:'Accounting final',date:'2026-11-25'},{course:'eco',title:'สอบปลายภาค',date:'2026-11-27'},{course:'math',title:'Math final',date:'2026-12-01'},{course:'math',title:'Math midterm',date:'2026-10-01'}];
 assert.deepEqual([...T.archivedKeys(ex,now)].sort(),['acc','eco']);
 assert.deepEqual([...T.archivedKeys([],now)],[]);
});
test('pages list archived courses under Archive and leave them out of counts',()=>{
 const r=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
 for(const f of ['index.html','study/flashcards.html','study/practice.html','pages/hub.html']){const s=r(f);assert.match(s,/T\.archived\(/,f);}
 /* Archive is its own page (owner, 1 Dec 2026) */
 assert.match(r('pages/archive.html'),/T\.archived\(\)/);assert.match(r('scripts/study-nav.js'),/href:'pages\/archive\.html'/);
 assert.match(r('index.html'),/const LIVE=\(\)=>/);
 assert.match(r('index.html'),/T\.buildPlan\(settings\.exams,\(\(\)=>\{const a=T\.archived\(now\)/);
});
