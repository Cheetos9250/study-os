// New term (owner, 5 Dec 2026: "make it ready for next term"): the old term rolls over by itself, without touching saved data.
// See docs/new-term.md.
const test=require('node:test'),assert=require('node:assert/strict');
const T=require('../scripts/study-today.js');
const AFTER_TERM=Date.parse('2026-12-05T10:00:00+07:00');

test('fresh device after the term: every finished course is in Archive and nothing is coming up',()=>{
 const s=T.loadSettings(null);
 assert.deepEqual([...T.archivedKeys(s.exams,AFTER_TERM)].sort(),['acc','eco','math']);
 const plan=T.buildPlan(s.exams,{},s,AFTER_TERM);
 assert.deepEqual(plan.upcoming,[],'no exam ahead');
});

test('adding a new-term exam for a course brings it back from Archive; old exams and the timetable stay',()=>{
 const saved={exams:T.DEFAULT_EXAMS.map(e=>({...e,cats:[...e.cats]})),timetable:[{id:'c1',day:1,start:'09:00',end:'10:00',name:'Old class',course:'acc'}],done:{x:{c5:'2026-11-20'}},tasks:{}};
 saved.exams.push({id:'acc-mid-2027',course:'acc',title:'Accounting midterm',date:'2027-02-10',cats:[],confirmed:false});
 const s=T.loadSettings(JSON.stringify(saved));
 const arch=T.archivedKeys(s.exams,AFTER_TERM);
 assert.equal(arch.has('acc'),false,'acc has an exam ahead');
 assert.equal(arch.has('eco'),true);
 assert.equal(s.exams.length,saved.exams.length,'no exam dropped');
 assert.equal(s.timetable.length,1,'timetable kept until the owner replaces it');
 assert.deepEqual(s.done,saved.done,'chapter ticks kept');
});

test('a deleted old default is not added back (so clearing last term sticks)',()=>{
 const saved={exams:[],seenDefaults:T.DEFAULT_EXAMS.map(e=>e.id)};
 assert.equal(T.loadSettings(JSON.stringify(saved)).exams.length,0);
});
