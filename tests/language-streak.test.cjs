const test=require('node:test'),assert=require('node:assert');
const W=require('../scripts/study-wordnest.js');
const now=Date.parse('2027-01-03T10:00:00+07:00'); /* crosses a month and a year */
const map=ago=>Object.fromEntries(ago.map(n=>[W.dayKey(now-n*864e5),1]));
const s=ago=>W.streak(map(ago),now);
test('Language OS streak with one rest day a week',()=>{
 assert.equal(s([]),0);
 assert.equal(s([0,1,2,3,4]),5);
 assert.equal(s([1,2]),2,'today still open');
 assert.equal(s([2,3]),2,'yesterday missed: rest day');
 assert.equal(s([0,2,3]),3,'the rest day adds nothing');
 assert.equal(s([3,4]),0,'today open and two days missed');
 assert.equal(s([0,3,4]),1,'two missed days end it');
 assert.equal(s([0,2,3,4,6,7]),4,'second gap 4 days after the first ends it');
 assert.equal(s([0,2,3,4,5,6,7,9,10]),9,'second gap 7 days after the first is a new rest');
 assert.equal(s([0,2,3,4,5,6,8,9]),6,'second gap 6 days after the first ends it');
});
test('Language OS page uses the shared streak',()=>{
 const h=require('node:fs').readFileSync(require('node:path').join(__dirname,'../language-os/index.html'),'utf8');
 assert.match(h,/scripts\/study-wordnest\.js\?v=\d+/);assert.match(h,/W\.answerStreak\(W\.perDay\(data\)/);
 /* a new name, so a cached older script (offline) shows 0 instead of crashing */
});
