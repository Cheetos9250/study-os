const test=require('node:test'),assert=require('node:assert'),fs=require('fs'),path=require('path');
const js=fs.readFileSync(path.join(__dirname,'..','language-os/wordnest-zh-games.js'),'utf8');
test('Sentences is a game tile and saves no card progress',()=>{
 assert.match(js,/\['sentence','✍️','Sentences'/);
 assert.match(js,/if\(w\.sent\)\{if\(window\.WordNestSync\)WordNestSync\.count\(correct,'zs:'\+w\.mid\);return;\}/);
});
test('every story line used has the story file shape',()=>{
 const j=JSON.parse(fs.readFileSync(path.join(__dirname,'..','language-os/stories.json'),'utf8'));
 assert.ok(j.filter(s=>s.level<=3).flatMap(s=>s.lines).every(l=>typeof l[0]==='string'&&typeof l[1]==='string'&&l[1]));
});
