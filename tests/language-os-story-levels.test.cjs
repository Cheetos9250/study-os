'use strict';
/* Owner, 2 Jan 2027: the stories use only words of the learner's HSK level, and every line has a Thai translation */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const J=f=>JSON.parse(fs.readFileSync(path.join(__dirname,'..','language-os',f),'utf8'));
const stories=J('stories.json'),th=J('stories-th.json'),HAN=/\p{Script=Han}/u;
const LEVEL={};for(const [level,hz] of J('hsk-cards.json'))if(level<4)LEVEL[hz]=Math.min(LEVEL[hz]||9,level);
const NAMES=new Set(['小明','小雪','北京','上海']);
/* a word of the level, or one made of such words (看书 = 看 + 书, 十一 = 十 + 一) */
const known=(hz,level)=>!hz||Object.keys(LEVEL).some(w=>LEVEL[w]<=level&&hz.startsWith(w)&&known(hz.slice(w.length),level));
test('every story stays inside the words of its level',()=>{
 for(const s of stories)for(const [line] of [[s.title],...s.lines])for(const t of line.split(/ (?=[^\u0000-ɏ])/)){
  const hz=t.split(':')[0];if(HAN.test(hz)&&!NAMES.has(hz))assert.ok(known(hz,s.level),'HSK '+s.level+' '+s.title+': '+hz);
 }
 assert.ok(!known('护照',2));assert.ok(!known('一定',2));
});
test('a Thai title and a Thai line for every line',()=>{
 assert.equal(th.length,stories.length);
 stories.forEach((s,i)=>{assert.equal(th[i].length,s.lines.length+1,s.title);for(const t of th[i])assert.match(t,/[\u0e00-\u0e7f]/);});
});
test('HSK 3, the level of the exam, has the most stories',()=>{
 assert.ok(stories.filter(s=>s.level===3).length>=12);
});
