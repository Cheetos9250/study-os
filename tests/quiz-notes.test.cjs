const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
test('quiz pages load the chapter notes panel before the nav scripts',()=>{
 for(const f of ['subjects/acc.html','subjects/eco.html','subjects/math.html']){
  const s=read(f);assert.match(s,/<script src="scripts\/study-course-mode\.js\?v=\d+"><\/script>\s*<script src="scripts\/study-quiz-notes\.js\?v=\d+"><\/script>(?:\s*<script src="scripts\/[a-z-]+\.js\?v=\d+"><\/script>)*\s*<script src="scripts\/study-course-nav\.js\?v=\d+"><\/script>/,f);
 }
});
test('quiz notes use the backed-up lesson notes key, one note per chapter, and re-read before writing',()=>{
 const s=read('scripts/study-quiz-notes.js');
 assert.match(s,/KEY='studyos\.notes\.v1'/);
 assert.match(s,/function key\(\)\{return ck\+':'\+chap;\}/);
 assert.match(s,/function save\(\)\{clearTimeout\(timer\);timer=null;var notes=all\(\)/);
 assert.doesNotMatch(s,/removeItem|\.clear\(|fetch\(|sessionStorage/);
 assert.match(s,/data-mode'\)!=='prac'/);
 assert.ok(require('../scripts/study-progress-backup.js').keys.includes('studyos.notes.v1'));
});
test('Lessons page re-reads notes before saving, so quiz notes are kept',()=>{
 assert.match(read('pages/hub.html'),/function saveNote\(k,text\)\{try\{const o=JSON\.parse\(localStorage\.getItem\(NOTES_KEY\)/);
});
test('quiz notes open full screen on a right-to-left swipe and leave screen edges to Safari',()=>{
 const s=read('scripts/study-quiz-notes.js');
 assert.match(s,/addEventListener\('touchstart'[\s\S]*?t\.clientX>16&&t\.clientX<innerWidth-16/);
 /* on the question card only the right edge zone opens the notes; swipes elsewhere on the card change questions (study-quiz-touch.js) */
 assert.match(s,/if\(dx<0&&!full&&!inPanel&&\(inCard\?sx>innerWidth-64:sx>innerWidth\*0\.45\)\)\{if\(panel\.hidden\)setOpen\(true\);setFull\(true\)/);
 assert.match(s,/else if\(dx>0&&full&&sx>28\)\{setFull\(false\);setOpen\(false\);\}/);
 assert.match(s,/aria-label="Full screen"/);
});
