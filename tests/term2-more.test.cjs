'use strict';
/* Term 2 courses after release (25 Dec 2026): rows are append-only, and the Drive inbox knows both subjects. */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const T=require('../scripts/study-today.js'),I=require('../scripts/study-inbox.js'),S=require('../scripts/study-qsets.js');
const course=k=>T.parseCourseData(read('data/courses/'+k+'.js'));
/* [released rows, hash of those rows]: a saved answer belongs to a row number. After a release add a line; never change one. */
const RELEASED={iacc:[[142,'65017a865ccf0a7e'],[333,'0702e03018ac5b98']],bmath:[[264,'d31bf797caa73e7e'],[379,'24ac577185dde307'],[450,'b3edaeb47c92d069'],[495,'2ff1a1e7c2eae611']]};
const hash=rows=>crypto.createHash('sha256').update(JSON.stringify(rows)).digest('hex').slice(0,16);
test('released questions keep their row, so saved answers stay on the right question',()=>{
 for(const [k,list] of Object.entries(RELEASED)){const q=course(k).quiz;for(const [n,h] of list)assert.equal(hash(q.slice(0,n)),h,k+' rows 0-'+(n-1)+' changed: add new questions at the end only');}
});
test('no question is hidden as a repeat of another one',()=>{
 for(const k of ['iacc','bmath'])assert.deepEqual([...S.build(course(k).quiz.map((q,i)=>({id:i,cat:q[0],q:q[1]}))).hidden],[],k);
});
test('the inbox, the course engine and the Gemini prompt use the same subject names',()=>{
 const eng=read('scripts/study-course-engine.js'),prompt=read('docs/gemini-question-prompt.md');
 for(const [k,name,other] of [['iacc','Intermediate Accounting','Intermediate Accounting 1'],['bmath','Business Math','Foundation Mathematics for Business']]){
  assert.equal(I.subjectName(k),name);assert.equal(I.subjectName(name),name);assert.equal(I.subjectName(other),name);
  assert.ok(eng.includes(k+":'"+name+"'"),k);assert.ok(prompt.includes(name+': '+course(k).cats.filter(c=>/^c/.test(c[0])).map(c=>c[1]).join(', ')+'.'),k+' chapters in the prompt');}
 assert.equal(I.subjectName('accounting'),'Accounting');assert.equal(I.subjectName('math'),'Math for Life');
});
test('a chapter is found by its label, its name alone or its number, and the longest name wins',()=>{
 for(const k of ['iacc','bmath']){const cats=course(k).cats;
  for(const c of cats.filter(c=>/^c/.test(c[0])))for(const t of [c[1],c[1].replace(/^\d+ /,''),'Chapter '+c[1],'Ch '+Number(c[0].slice(1))])assert.equal(I.matchChapter(cats,t)[0],c[0],k+' '+t);}
});
test('an inbox file for a term 2 subject reaches only that course',()=>{
 const md='Subject: Intermediate Accounting\nChapter: Intangible assets\n\n---\nQuestion: Q1?\nA) a\nB) b\nC) c\nD) d\nAnswer: B\nExplanation: because.\n',rows=I.parse(md,{}).rows;
 assert.equal(rows.length,1);assert.equal(I.forCourse(rows,'Intermediate Accounting',course('iacc').cats).rows[0].Chapter,'09 Intangible assets');
 assert.equal(I.forCourse(rows,'Accounting',course('acc').cats).rows.length,0);
});
