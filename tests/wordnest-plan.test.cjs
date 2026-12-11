const test=require('node:test'),assert=require('node:assert'),fs=require('node:fs'),path=require('node:path');
const {DATES,defaultExam,stages,weeks,current,count}=require('../language-os/wordnest-plan.js');
const backup=require('../scripts/study-progress-backup.js'),restore=require('../scripts/study-progress-restore.js');
const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');

test('stages run back to back and end on the test day',()=>{
 const s=stages('2027-03-14');
 assert.deepEqual(s.map(x=>[x.from,x.to]),[['2026-12-14','2027-01-03'],['2027-01-04','2027-02-14'],['2027-02-15','2027-03-07'],['2027-03-08','2027-03-13'],['2027-03-14','2027-03-14']]);
});

test('the current stage: before the start, at the edges, on the day and after it',()=>{
 const s=stages('2027-03-14');
 assert.deepEqual(['2026-12-01','2027-01-03','2027-01-04','2027-03-13','2027-03-14','2027-03-15'].map(d=>current(s,d)),[0,0,1,3,4,-1]);
});

test('the first date offered leaves at least 60 days, or is the last one',()=>{
 assert.equal(defaultExam('2026-12-11'),'2027-03-14');
 assert.equal(defaultExam('2027-11-30'),DATES[DATES.length-1]);
});

test('words are counted by characters, in any chapter',()=>{
 const rows=[[1,'水'],[1,'茶'],[2,'书'],[3,'树']];
 const words=[{hz:'水',mid:'lesson-1'},{hz:'水',mid:'hsk-水'},{hz:'书',mid:'hsk-书'},{hz:'树',mid:'hsk-树'}];
 const seen={'lesson-1':{},'hsk-树':{}},c=count(rows,words,seen,[1,2]);
 assert.deepEqual([c.done,c.of,c.todo.map(w=>w.mid)],[1,3,['hsk-书']]);   // 茶 has no card, so it cannot be practised
 assert.deepEqual(count(rows,words,seen,[3]),{done:1,of:1,todo:[]});
});

test('the saved test date is backed up and checked on restore',()=>{
 const key='studyos.hskplan.v1',store=v=>({getItem:k=>k===key?v:null});
 assert.equal(backup.labelForKey(key),'HSK plan test date');
 assert.match(read('pages/progress-restore.html'),/"studyos\.hskplan\.v1"\) return "HSK plan test date"/);
 const good=backup.createSnapshot(store('{"exam":"2027-03-14"}'),'https://example.test');
 assert.doesNotThrow(()=>restore.plan(store(null),good,'https://example.test'));
 const bad=backup.createSnapshot(store('{"exam":"soon"}'),'https://example.test');
 assert.throws(()=>restore.plan(store(null),bad,'https://example.test'),/HSK plan/);
});

test('the page loads the plan after the test it links to, and writes only its own key',()=>{
 assert.match(read('language-os/index.html'),/wordnest-mock\.js\?v=\d+"><\/script>\s*<script src="\.\/wordnest-plan\.js\?v=\d+">/);
 const code=read('language-os/wordnest-plan.js');
 assert.deepEqual(code.match(/localStorage\.setItem\([A-Za-z]+/g),['localStorage.setItem(KEY']);
});

test('the path has one button a week, with no gaps up to the test day',()=>{
 const all=stages('2027-03-14').flatMap(weeks);
 assert.deepEqual(stages('2027-03-14').map(s=>weeks(s).length),[3,6,3,1,1]);
 assert.deepEqual([all[0].from,all[all.length-1].to],['2026-12-14','2027-03-14']);
 for(let i=1;i<all.length;i++)assert.equal(Date.parse(all[i].from)-Date.parse(all[i-1].to),86400000);
 assert.ok(fs.statSync(path.join(__dirname,'..','language-os/panda-3d.png')).size<200000);
});
