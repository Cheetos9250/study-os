// Exam cards on Home: questions left and daily pace, or a link to choose chapters (30 Dec 2026).
const test=require('node:test'),assert=require('node:assert'),fs=require('node:fs'),path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8').replace(/\r\n/g,'\n');
const src=html.match(/function paceLine\(e,r,hasSubject\)\{[\s\S]*?\n\}/)[0];
const paceLine=new Function(src+';return paceLine;')();
const exam={id:'a b',d:66,cats:['mid1']};

test('shows questions left and the daily pace',()=>{
  assert.match(paceLine(exam,{left:130,perDay:2},true),/130 questions left · about 2 a day/);
  assert.match(paceLine(exam,{left:1,perDay:1},true),/1 question left/);
  assert.match(paceLine(exam,{left:0,perDay:0},true),/All questions done/);
});
test('asks for chapters when none are chosen, however far the exam is',()=>{
  assert.match(paceLine({...exam,cats:[]},undefined,true),/pages\/calendar\.html\?exam=a%20b">Choose chapters/);
});
test('stays quiet for subjects without content and on exam day',()=>{
  assert.equal(paceLine(exam,{left:5,perDay:1},false),'');
  assert.equal(paceLine({...exam,d:0},undefined,true),'');
});
test('the cards use the runway numbers',()=>{
  assert.ok(html.includes('paceLine(e,rw.find(x=>x.examId===e.id),!!summaries[e.course])'));
});
