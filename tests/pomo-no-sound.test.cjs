const test=require('node:test'),assert=require('node:assert');const fs=require('fs');
test('Pomodoro plays no background sound',()=>{assert.match(fs.readFileSync('index.html','utf8'),/function soundPick\(\)\{return 'off';\}/);});
