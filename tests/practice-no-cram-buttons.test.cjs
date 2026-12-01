// Owner, 1 Dec 2026: no Cram Mode buttons on Practice when nothing is pinned (the cram=1 page still works).
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path');
const src=fs.readFileSync(path.join(__dirname,'..','scripts/study-pins.js'),'utf8');
test('nothing pinned → the Practice pins box is empty and hidden',()=>{
 assert.match(src,/if\(!keys\.some\(k=>parsePins\(pinText\(k\)\)\.length\)\)\{el\.innerHTML='';el\.hidden=true;return;\}/);
 assert.doesNotMatch(src,/'">Cram Mode · '\+NAMES\[k\]/);
});
