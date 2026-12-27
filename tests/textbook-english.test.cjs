/* The accounting textbook deck and full page are in English (owner, 27 Dec 2026): no Thai left in the data, the slides or the scripts. */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path');
const root=path.join(__dirname,'..'),read=f=>fs.readFileSync(path.join(root,f),'utf8'),thai=/[\u0E01-\u0E3A\u0E40-\u0E5B]/;
test('no Thai in the textbook data, page or slide scripts',()=>{
 for(const f of ['data/courses/textbook.js','subjects/textbook.html','scripts/study-slides.js','scripts/study-lesson.js'])assert.doesNotMatch(read(f),thai,f);
});
test('no Thai on any slide in any state',()=>{
 const T=require('../scripts/study-today.js'),{split,html}=require('../scripts/study-slides.js'),D=T.parseCourseData(read('data/courses/textbook.js'));let n=0;
 for(const [c,l] of D.cats)for(const s of split(D.sum.filter(x=>x.cat===c),['1',l]))for(let k=0;k<=s.open;k++){n++;assert.doesNotMatch(html(s,k,s.c?1:undefined,{}),thai,c+' '+s.h);}
 assert.ok(n>1000,n);
});
