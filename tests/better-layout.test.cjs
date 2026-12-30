/* Better layout (30 Dec 2026): chapters with progress on Practice and Flashcards; one red button on Home. */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const T=require('../scripts/study-today.js'),R=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const p=(id,label,quiz,answered,correct,cards=0,seen=0,due=0)=>({id,label,quiz,answered,correct,cards,seen,due});
const sum={per:{a:p('a','One',10,4,3),b:p('b','Two <b>',20,0,0,8,2,1),c:p('c','Three',5,5,5),d:p('d','Four',5,0,0),e:p('e','Empty',0,0,0)}};
const href=id=>'x.html?tab=prac&cat='+id;
test('next exam chapters come first, the rest are folded, empty chapters are left out',()=>{
 const h=T.chapterRows(sum,['d','b'],'prac',href,false),[head,rest]=h.split('<details>');
 assert.match(h,/In your next exam/);assert.ok(head.includes('cat=b')&&head.includes('cat=d')&&!head.includes('cat=a'));
 assert.ok(rest.includes('cat=a')&&rest.includes('cat=c'));assert.match(rest,/2 more chapters/);assert.ok(!h.includes('Empty'));
});
test('numbers: answered of questions with % right; cards seen with due; text is escaped',()=>{
 const h=T.chapterRows(sum,[],'prac',href,true);
 assert.match(h,/<b>75%<\/b> 4 \/ 10/);assert.match(h,/width:40%/);assert.match(h,/x\.html\?tab=prac&amp;cat=a/);assert.ok(h.includes('Two &lt;b&gt;')&&!h.includes('In your next exam'));assert.match(h,/<details open>/);
 assert.match(T.chapterRows(sum,[],'cards',href),/<b>1 due<\/b> 2 \/ 8/);
 assert.equal(T.chapterRows(undefined,[],'prac',href),'');
});
test('pages use it, and Home hides the second Start button under the exam card',()=>{
 assert.match(R('study/practice.html'),/T\.chapterRows\(/);assert.match(R('study/flashcards.html'),/T\.chapterRows\(/);
 assert.match(R('assets/study-bento.css'),/#continue\.eb-mode:not\(\[hidden\]\)\) #planBox:has\(#startNow\) :is\(\.empty,\.ar-acts\)/); // a load error in #planBox stays visible
 assert.match(R('index.html'),/ex0\.d===0\?now-864e5:now/);
});
