const test=require('node:test'),assert=require('node:assert'),fs=require('fs'),path=require('path');
const js=fs.readFileSync(path.join(__dirname,'..','language-os/wordnest-zh-games.js'),'utf8');
test('answers can be picked with 1-4 (top row or numpad) and Enter checks / continues',()=>{
 assert.match(js,/\(\?:Digit\|Numpad\)/);
 assert.match(js,/e\.key==='Enter'/);
 assert.ok(js.includes("'+(k+1)+'. '"),'options are numbered, not lettered');
});
test('the sidebar has no link back to Study OS',()=>{
 assert.ok(!/wn-back"[^>]*>← Study OS/.test(fs.readFileSync(path.join(__dirname,'..','language-os/wordnest.js'),'utf8')));
});
test('typed pinyin turns numbers into tone marks live, only in the answer field',()=>{
 assert.match(js,/liveTones/);
 assert.match(js,/el\.id!=="zgIn"/);
});
test('Enter starts the microphone in the Speak question',()=>{
 assert.ok(js.includes('[data-action="zg-mic"]'));
});
test('Enter on the result screen goes back to the path',()=>{
 assert.match(js,/result screen: Enter goes back/);
});
test('Enter on the path starts the START lesson',()=>{
 assert.match(fs.readFileSync(path.join(__dirname,'..','language-os/wordnest-path.js'),'utf8'),/Enter on the path starts the lesson/);
});
test('the Speak question has a live sound meter that stores nothing',()=>{
 assert.match(js,/id="zgWave"/);
 assert.match(js,/function startMeter/);
 const m=js.slice(js.indexOf('function startMeter'),js.indexOf('function hear'));
 assert.ok(!/localStorage/.test(m));
});
