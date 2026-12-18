const test=require('node:test'),assert=require('node:assert'),fs=require('fs');
const K='studyos.formulas.v1';
test('own formulas are backed up, validated on restore and labelled',()=>{
 assert.ok(require('../scripts/study-progress-backup.js').keys.includes(K));
 assert.ok(fs.readFileSync('scripts/study-progress-restore.js','utf8').includes('"'+K+'"'));
 assert.ok(fs.readFileSync('pages/progress-restore.html','utf8').includes(K));
 assert.ok(fs.readFileSync('scripts/study-progress-backup.js','utf8').includes('Your own formulas'));
});
test('the Formulas page uses that key and offline-caches the calculator',()=>{
 assert.ok(fs.readFileSync('study/formulas.html','utf8').includes(K));
 assert.ok(fs.readFileSync('sw.js','utf8').includes('scripts/study-formula-calc.js'));
});
