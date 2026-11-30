// Owner, 30 Nov 2026: a course whose final is past (and no exam ahead) is finished automatically.
const test=require('node:test'),assert=require('node:assert/strict');
test('finishedCourse: past final and nothing ahead = finished; final ahead or only a midterm past = not finished',async()=>{
 const {finishedCourse}=await import('../workers/gemini-mcp/study-digest.mjs');
 const now=Date.parse('2026-11-30T12:00:00+07:00');
 const ex=[{course:'acc',title:'Accounting final',date:'2026-11-25'},{course:'eco',title:'สอบปลายภาค Economics',date:'2026-11-27'},
  {course:'math',title:'Math final',date:'2026-12-01'},{course:'math',title:'Math midterm',date:'2026-10-01'},{course:'zh',title:'Chinese midterm',date:'2026-10-05'}];
 assert.equal(finishedCourse('acc',ex,now),true);
 assert.equal(finishedCourse('eco',ex,now),true);
 assert.equal(finishedCourse('math',ex,now),false);
 assert.equal(finishedCourse('zh',ex,now),false,'only a midterm past');
 assert.equal(finishedCourse('eng',ex,now),false,'no exams');
 assert.equal(finishedCourse('math',ex,Date.parse('2026-12-02T09:00:00+07:00')),true,'the day after the final');
});
