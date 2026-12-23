/* A mock exam answer reschedules the question, and grade buttons work when the tap lands on their icon. */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');

test('a question missed in a mock exam is rescheduled although it was answered right before',()=>{
  const src=read('study/mock.html'),fn=src.slice(src.indexOf('function save(D){'),src.indexOf('async function finish'));
  const now=Date.now(),day=86400000,store={'study-acc':JSON.stringify({ans:{7:1},ats:{7:now-day},rv:{7:[1,now+30*day]}})};
  const ctx={st:{course:'acc',qs:[{i:'7'},{i:'8'}],ans:{7:0}},read:k=>store[k],localStorage:{setItem:(k,v)=>{store[k]=v;}},
    rowOf:()=>['c','q',[],1],Date,JSON,Object};
  ctx.window=ctx;vm.createContext(ctx);vm.runInContext(read('scripts/study-review.js'),ctx);vm.runInContext(fn,ctx);
  assert.equal(ctx.save({}),true);
  const o=JSON.parse(store['study-acc']);
  assert.equal(o.ans[7],0);assert.equal(o.rv[7][0],0,'no longer old');assert.ok(o.rv[7][1]<=now+2*day,'due soon');
  assert.equal(o.rv[8],undefined,'unanswered question is left alone');
});

test('grade buttons are found from the icon inside them',()=>{
  assert.match(read('pages/grades.html'),/e\.target\.closest\('\[data-add-item\],\[data-del-item\],\[data-del-course\],\[data-edit\]'\)/);
});
