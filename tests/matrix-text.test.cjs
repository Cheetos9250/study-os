'use strict';
/* Matrices in question text are drawn as a grid (25 Dec 2026); the data stays plain text. */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const M=require('../scripts/study-matrix.js'),T=require('../scripts/study-today.js');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const cells=h=>[...h.matchAll(/<span>([^<]*)/g)].map(m=>m[1]),text=h=>h.replace(/<[^>]*>/g,'');
test('a matrix becomes a grid with the right columns and readable plain text',()=>{
 const h=M('If A = [[1, 2, 3], [4, 5, −6]], then');
 assert.match(h,/repeat\(3,auto\)/);assert.deepEqual(cells(h),['1','2','3','4','5','−6']);
 assert.match(h,/aria-label="Matrix 1, 2, 3; 4, 5, −6"/);assert.equal(text(h),'If A = 1, 2, 3; 4, 5, −6, then');
 assert.match(M('[[4], [11]]'),/repeat\(1,auto\)/);assert.equal((M('[[1, 2], [3, 4]] × [[2, 0], [1, 3]]').match(/class="mx"/g)||[]).length,2);
});
test('other brackets, uneven rows and ordinary text do not change',()=>{
 for(const t of ['[130, 100]','A = [−1, 4)','∀x[P(x)]','[x³ + x]₀²','[[1, 2], [3]]','plain','[[',''])assert.equal(M(t),t);
});
test('every matrix in the course data is drawn, and the three pages load the script before they draw',()=>{
 const D=T.parseCourseData(read('data/courses/bmath.js')),all=D.quiz.flatMap(q=>[q[1],...q[2],q[4]]).concat(D.cards.flatMap(c=>[c[1],c[2]]),D.sum.flatMap(s=>s.ex||[])).filter(t=>/\[\[/.test(t));
 assert.ok(all.length>20);for(const t of all)assert.doesNotMatch(text(M(t)),/\[\[/,t);
 for(const [f,after] of [['subjects/bmath.html','study-course-engine.js'],['study/mock.html','const rich='],['study/mistakes.html','const rich=']]){const s=read(f);assert.ok(s.includes('study-matrix.js')&&s.indexOf('study-matrix.js')<(f==='subjects/bmath.html'?s.lastIndexOf(after):s.indexOf(after)),f);}
});
