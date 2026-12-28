/* Language OS Pomodoro: the same timer and history as Study OS Today. */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path');
const P=require('../wordnest-pomo.js'),R=f=>fs.readFileSync(path.join(__dirname,'../..',f),'utf8');
const day=require('../../scripts/study-today.js').dayKey,END=Date.parse('2026-12-28T17:30:00Z');          // 00:30 on the 29th in Thailand
test('a saved timer is read safely',()=>{
 for(const bad of [null,'','x','[]','5','{"mins":7}'])assert.deepEqual(P.parse(bad),{mins:25,left:1500},String(bad));
 assert.deepEqual(P.parse('{"mins":5,"left":9999}'),{mins:5,left:300});
 assert.deepEqual(P.parse('{"mins":25,"left":90,"sub":"acc"}'),{mins:25,sub:'acc',left:90},'the subject picked on Today is kept');
 assert.equal(P.secs(P.parse('{"mins":25,"endAt":10500}'),1000),10);assert.equal(P.secs({mins:25,endAt:1},1000),0);assert.equal(P.fmt(1499),'24:59');
 assert.deepEqual([{mins:25,endAt:9},{mins:25,left:90},{mins:25,left:1500},{mins:25,left:0}].map(s=>P.used(s,1)),[true,true,false,false],'a paused timer stays on the screen of a lesson');
});
test('a finished 25 minutes counts once, on the Thai day, and keeps the rest of the history',()=>{
 const old={days:{'2026-12-29':25},logs:{'2026-12-28':[{t:1,n:'x'}]},lastEnd:1};
 const o=P.addSession(JSON.stringify(old),END,25,'',day);
 assert.deepEqual(o,{days:{'2026-12-29':50},logs:old.logs,lastEnd:END});
 assert.equal(P.addSession(JSON.stringify(o),END,25,'',day),null);
 assert.equal(P.addSession(null,END,5,'',day),null,'a break is not study time');
 assert.deepEqual(P.addSession(null,END,25,'acc',day).bySub,{'2026-12-29':{acc:25}});
 assert.throws(()=>P.addSession('{broken',END,25,'',day),'unreadable history is never replaced');
});
test('Language OS and Today use the same timer, and Today takes over changes made elsewhere',()=>{
 const js=R('language-os/wordnest-pomo.js'),i=R('index.html');
 assert.match(R('language-os/index.html'),/wordnest-pomo\.js\?v=/);
 for(const k of ['studyos.pomo.v1','studyos.pomolog.v1'])assert.ok(js.includes("'"+k+"'")&&i.includes("'"+k+"'"),k);
 assert.match(i,/addEventListener\('storage',e=>\{if\(e\.key===POMO_KEY\)againPomo\(\);\}\)/);
 assert.match(i,/addEventListener\('pageshow',e=>\{if\(e\.persisted\)againPomo\(\);\}\)/);
});
