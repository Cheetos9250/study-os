const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path');
test('Home hides Continue for a finished (archived) subject',()=>{
 const s=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
 assert.match(s,/\|\|T\.archived\(\)\.has\(L\.course\)\)\{el\.hidden=true;return;\}/);
});
