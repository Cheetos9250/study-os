const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path');
const r=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
const lum=c=>{const [a,b,d]=c.map(v=>{v/=255;return v<=.03928?v/12.92:((v+.055)/1.055)**2.4;});return .2126*a+.7152*b+.0722*d;};
test('light mode: text on a correct answer has at least 4.5:1 contrast on its green tint',()=>{
 const m=r('assets/study-bento.css').match(/html\.runner\{--q-ok:(#\w{6});--q-okt:(#\w{6})/),ok=rgb(m[1]),bg=ok.map(v=>v*.18+246*.82);
 assert.ok((lum(bg)+.05)/(lum(rgb(m[2]))+.05)>=4.5);
});
test('the Report issue link is not faded',()=>{
 assert.doesNotMatch(r('scripts/study-course-engine.js').match(/<a class="report" style="[^"]*"/)[0],/opacity/);
});
