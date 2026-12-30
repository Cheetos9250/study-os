// Finished subjects: left out of the Gemini summary, last in Mock exam (30 Dec 2026).
const test=require('node:test'),assert=require('node:assert'),fs=require('node:fs'),path=require('node:path');
const G=require('../scripts/study-gemini.js'),read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const D={cats:[['a','Chapter A']],cards:[],quiz:[['a','Question?',['x','y'],0]]};
const wrong='{"ans":{"0":1}}',now=Date.parse('2026-12-30T05:00:00Z');
const build=done=>G.buildContext({now,wrongPerCourse:5,exams:[{course:'old',title:'Exam',date:'2027-01-10',cats:['a']}],courses:[{key:'old',name:'Old subject',done,D,study:wrong},{key:'new',name:'New subject',D,study:null}]});
test('a finished subject has no section or wrong questions, but exams keep chapter names',()=>{
  assert.match(build(false),/## Old subject[\s\S]*Questions I got wrong/);
  const t=build(true);
  assert.doesNotMatch(t,/Old subject|Questions I got wrong/);
  assert.match(t,/## New subject/);assert.match(t,/Chapters: Chapter A/);
});
test('the pages use the shared Archive rule',()=>{
  assert.match(read('pages/gemini.html'),/done:gone\.has\(c\.key\)/);
  const T=require('../scripts/study-today.js'),line=read('study/mock.html').match(/const COURSES=(.*?),data=\{\};/)[1];
  const order=new Function('T','return '+line)({...T,archived:()=>new Set(['acc','eco','math','iacc'])}).map(c=>c.key);
  assert.deepEqual(order,['bmath','acc','eco','math']);
});
