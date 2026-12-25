/* The HSK 3 practice paper has the question types of the HSK 3.0 sample paper on chinesetest.cn (25 Dec 2026). */
const test=require('node:test'),assert=require('node:assert'),fs=require('node:fs'),path=require('node:path');
const {score,right,items,turns}=require('../language-os/wordnest-mock.js');
const {signUp}=require('../language-os/wordnest-plan.js');
const {questions}=require('../language-os/wordnest-oral.js');
const L=path.join(__dirname,'..','language-os'),read=f=>fs.readFileSync(path.join(L,f),'utf8'),FILES=['hsk3-mock.json','hsk3-mock-2.json'];
const known=new Set(JSON.parse(read('hsk-cards.json')).filter(r=>r[0]<=3).map(r=>r[1]).join('')+JSON.parse(read('study-decks.json')).decks.find(d=>d.key==='zh').cards.map(c=>c[1]).join(''));

for(const file of FILES){
const {sections,speaking}=JSON.parse(read(file)),by=Object.fromEntries(sections.map(s=>[s.id,s]));

test(file+': parts: pictures, conversations, talks; matching, blanks, texts; characters, sentences',()=>{
 assert.deepEqual(by.listening.parts.map(p=>[(p.pics||[]).length,p.items.length]),[[6,5],[5,5],[0,10],[0,10]]);
 assert.deepEqual(by.reading.parts.map(p=>[(p.bank||[]).length,p.items.length]),[[6,5],[5,5],[6,5],[6,5],[0,10]]);
 assert.deepEqual(by.writing.parts.map(p=>p.items.length),[5,5]);
 for(const it of [...by.listening.parts[2].items,...by.listening.parts[3].items,...by.reading.parts[4].items])assert.equal(it.o.length,3);
});

test(file+': a shared picture, sentence or word is the answer of one question only',()=>{
 for(const p of sections.flatMap(s=>s.parts).filter(p=>p.pics||p.bank))assert.equal(new Set(p.items.map(i=>i.a)).size,p.items.length,p.title);
});

test(file+': conversations have a man and a woman, a question at the end, and no label is read aloud',()=>{
 const [a,b,c,d]=by.listening.parts;
 for(const it of [...a.items,...b.items])assert.match(turns(it.say).map(t=>t[0]).join(''),/^(男女|女男)$/);
 for(const it of c.items)assert.match(turns(it.say).map(t=>t[0]).join(''),/^(男女|女男)问$/);
 for(const it of d.items)assert.deepEqual(turns(it.say).map(t=>t[0]),['','问']);
 for(const it of items(by.listening))for(const [,line] of turns(it.say))assert.ok(line&&!/[男女问]：/.test(line),line);
});

test(file+': the last two texts have two questions each, and every photo exists with its credit',()=>{
 const t=by.reading.parts[4].items.map(i=>i.text);
 assert.deepEqual([t[6]===t[7],t[8]===t[9],new Set(t).size],[true,true,8]);
 const credits=fs.readFileSync(path.join(L,'pics/scene/CREDITS.md'),'utf8');
 for(const p of sections.flatMap(s=>s.parts.flatMap(p=>[...(p.pics||[]),...p.items.map(i=>i.pic).filter(Boolean)]))){
  assert.ok(fs.existsSync(path.join(L,'pics/scene',p+'.jpg')),p);assert.ok(credits.includes('| '+p+'.jpg |'),p);}
});

test(file+': a sentence counts only with its word in it and the mark of the owner',()=>{
 const it=by.writing.parts[1].items[0],good=it.model[0],bad='我很好。';
 assert.deepEqual([right(it,good,true),right(it,good),right(it,good,false),right(it,bad,true),right(it,undefined,true)],[true,false,false,false,false]);
 for(const x of by.writing.parts[1].items)for(const m of x.model)assert.ok(m.includes(x.word),m);
 assert.equal(score([by.writing],{writing5:good},{writing5:true}).parts[0].points,10);
});

test(file+': speaking has 8 sentences, 5 pictures and 2 questions with the times of the test',()=>{
 const q=questions(speaking);
 assert.deepEqual(q.map(x=>x.kind+x.secs+(x.prep||'')),[...Array(8).fill('repeat10'),...Array(5).fill('pic15'),...Array(2).fill('ask90180')]);
 for(const x of q){if(x.pic)assert.ok(fs.existsSync(path.join(L,'pics/scene',x.pic+'.jpg')),x.pic);for(const m of x.model||[x.say])assert.match(m,/[。！？]$/);}
});

test(file+': only characters of the HSK 1-3 lists and the lessons, sizes and times of the test, one right answer each',()=>{
 assert.deepEqual([...new Set([...read(file)].filter(c=>/\p{Script=Han}/u.test(c)&&!known.has(c)))],[]);
 assert.deepEqual(sections.map(s=>[items(s).length,s.minutes]),[[30,23],[30,30],[10,20]]);
 for(const it of sections.flatMap(items)){const c=it.o||it.bank||it.pics;if(c)assert.ok(it.a>=0&&it.a<c.length&&new Set(c).size===c.length,it.say||it.text);else if(!it.word)assert.match(it.a,/^\p{Script=Han}$/u);}
});
}

test('the page loads both papers and the speaking screen, and speaking saves and sends nothing',()=>{
 const mock=read('wordnest-mock.js'),oral=read('wordnest-oral.js');
 for(const f of FILES)assert.ok(mock.includes('./'+f+'?v='),f);
 assert.match(read('index.html'),/wordnest-oral\.js\?v=\d+"><\/script>\s*<script src="\.\/wordnest-mock\.js/);
 assert.doesNotMatch(oral,/localStorage|sessionStorage|indexedDB|fetch\(|XMLHttp|sendBeacon/);
});

test('sign-up dates of 14 March 2027',()=>assert.deepEqual(signUp('2027-03-14'),{paper:'2027-02-15',computer:'2027-03-04'}));
