/* The HSK 3 practice paper has the question types of the HSK 3.0 sample paper on chinesetest.cn (25 Dec 2026). */
const test=require('node:test'),assert=require('node:assert'),fs=require('node:fs'),path=require('node:path');
const {score,right,items,turns}=require('../language-os/wordnest-mock.js');
const {signUp}=require('../language-os/wordnest-plan.js');
const L=path.join(__dirname,'..','language-os'),{sections}=JSON.parse(fs.readFileSync(path.join(L,'hsk3-mock.json'),'utf8'));
const by=Object.fromEntries(sections.map(s=>[s.id,s]));

test('parts: pictures, conversations, talks; matching, blanks, texts; characters, sentences',()=>{
 assert.deepEqual(by.listening.parts.map(p=>[(p.pics||[]).length,p.items.length]),[[6,5],[5,5],[0,10],[0,10]]);
 assert.deepEqual(by.reading.parts.map(p=>[(p.bank||[]).length,p.items.length]),[[6,5],[5,5],[6,5],[6,5],[0,10]]);
 assert.deepEqual(by.writing.parts.map(p=>p.items.length),[5,5]);
 for(const it of [...by.listening.parts[2].items,...by.listening.parts[3].items,...by.reading.parts[4].items])assert.equal(it.o.length,3);
});

test('a shared picture, sentence or word is the answer of one question only',()=>{
 for(const p of sections.flatMap(s=>s.parts).filter(p=>p.pics||p.bank))assert.equal(new Set(p.items.map(i=>i.a)).size,p.items.length,p.title);
});

test('conversations have a man and a woman, a question at the end, and no label is read aloud',()=>{
 const [a,b,c,d]=by.listening.parts;
 for(const it of [...a.items,...b.items])assert.match(turns(it.say).map(t=>t[0]).join(''),/^(男女|女男)$/);
 for(const it of c.items)assert.match(turns(it.say).map(t=>t[0]).join(''),/^(男女|女男)问$/);
 for(const it of d.items)assert.deepEqual(turns(it.say).map(t=>t[0]),['','问']);
 for(const it of items(by.listening))for(const [,line] of turns(it.say))assert.ok(line&&!/[男女问]：/.test(line),line);
});

test('the last two texts have two questions each, and every photo exists with its credit',()=>{
 const t=by.reading.parts[4].items.map(i=>i.text);
 assert.deepEqual([t[6]===t[7],t[8]===t[9],new Set(t).size],[true,true,8]);
 const credits=fs.readFileSync(path.join(L,'pics/scene/CREDITS.md'),'utf8');
 for(const p of sections.flatMap(s=>s.parts.flatMap(p=>[...(p.pics||[]),...p.items.map(i=>i.pic).filter(Boolean)]))){
  assert.ok(fs.existsSync(path.join(L,'pics/scene',p+'.jpg')),p);assert.ok(credits.includes('| '+p+'.jpg |'),p);}
});

test('a sentence counts only with its word in it and the mark of the owner',()=>{
 const it=by.writing.parts[1].items[0],good=it.model[0];
 assert.deepEqual([right(it,good,true),right(it,good),right(it,good,false),right(it,'他吃饭。',true),right(it,undefined,true)],[true,false,false,false,false]);
 for(const x of by.writing.parts[1].items)for(const m of x.model)assert.ok(m.includes(x.word),m);
 assert.equal(score([by.writing],{writing5:good},{writing5:true}).parts[0].points,10);
});

test('sign-up dates of 14 March 2027',()=>assert.deepEqual(signUp('2027-03-14'),{paper:'2027-02-15',computer:'2027-03-04'}));
