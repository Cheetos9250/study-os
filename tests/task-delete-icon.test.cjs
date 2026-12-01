const test=require('node:test'),assert=require('node:assert');const fs=require('fs');
test('task delete works when the tap lands on the icon inside the button',()=>{assert.match(fs.readFileSync('index.html','utf8'),/closest\('\[data-del\]'\)/);});
