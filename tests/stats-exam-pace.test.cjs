// Stats and Home must give one pace for the same exam (30 Dec 2026).
const test=require('node:test'),assert=require('node:assert'),fs=require('node:fs'),path=require('node:path');
const root=path.join(__dirname,'..'),T=require('../scripts/study-today.js'),M=require('../scripts/study-motivation.js');
const src=fs.readFileSync(path.join(root,'pages/stats.html'),'utf8').replace(/\r\n/g,'\n').match(/function renderReady\(\)\{[\s\S]*?reload\.<\/p>';\}/)[0];
const now=Date.parse('2026-12-30T05:00:00Z');
const D={cats:[['a','A'],['b','B'],['z','Z']],cards:[],quiz:[...Array(20)].map((_,i)=>[i<10?'a':'b','q',['x','y'],0])};
function stats(cats,ans,date='2027-01-04',gone=[]){
  const el={},store={[T.SETTINGS_KEY]:JSON.stringify({exams:[{id:'t',course:'bmath',title:'Midterm',date,cats,confirmed:true}]}),'study-bmath':JSON.stringify({ans})};
  new Function('window','$','T','S','read','now','data','esc',src+';renderReady();')({StudyMotivation:M},()=>el,{...T,archived:()=>new Set(gone)},{lastDays:()=>[],answersPerDay:()=>({})},k=>store[k]||null,now,{bmath:D},x=>x);
  return el.innerHTML;
}
test('an exam with chapters uses the same runway as Home',()=>{
  const r=T.runway([{id:'t',course:'bmath',date:'2027-01-04',cats:['a']}],{bmath:T.summarize(D,null,'{"ans":{"0":0,"1":1}}',now)},now)[0];
  assert.deepEqual([r.left,r.perDay],[9,3]);
  const h=stats(['a'],{0:0,1:1});
  assert.ok(h.includes(': 9 left in its chapters, 3 a day.'));assert.ok(!h.includes('finishes the bank'));assert.match(h,/Behind/);
});
test('finished chapters are on track even when the bank is not done',()=>{
  const h=stats(['a'],Object.fromEntries([...Array(10)].map((_,i)=>[i,0])));
  assert.match(h,/its chapters are done\./);assert.match(h,/On track/);
});
test('without chapters, or with chapters that have no questions, the whole bank counts',()=>{
  for(const cats of [[],['z']])assert.match(stats(cats,{}),/4 a day finishes the bank in time/);
});
test('on exam day there is no daily pace and no Behind tag, like Home',()=>{
  const h=stats(['a'],{},'2026-12-30');
  assert.match(h,/Midterm in <b>0 days<\/b>\./);assert.doesNotMatch(h,/finishes the bank|Behind|On track/);
});
test('finished subjects stay out of readiness and of the "next sessions" advice',()=>{
  assert.match(stats(['a'],{},undefined,['acc','eco','math','iacc']),/BMATH|Foundation Mathematics/);
  const h=stats(['a'],{},undefined,T.COURSES.map(c=>c.key));
  assert.match(h,/Term finished\./);assert.doesNotMatch(h,/Foundation Mathematics|Could not load/);
  assert.match(fs.readFileSync(path.join(root,'pages/stats.html'),'utf8'),/!gone\.has\(c\.key\)\)accOnly/);
});
