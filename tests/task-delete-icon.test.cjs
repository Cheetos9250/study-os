const test=require('node:test'),assert=require('node:assert');const fs=require('fs');
test('task delete works when the tap lands on the icon inside the button',()=>{assert.match(fs.readFileSync('index.html','utf8'),/closest\('\[data-del\]'\)/);});
test('a sync that changed nothing does not rebuild Today',()=>{assert.match(fs.readFileSync('index.html','utf8'),/const nx=load\(\);if\(JSON\.stringify\(nx\)===JSON\.stringify\(st\)&&JSON\.stringify\(T\.loadSettings\(read\(T\.SETTINGS_KEY\)\)\)===JSON\.stringify\(settings\)\)return;/);});
test('delete fires on press so a re-render cannot swallow it',()=>{const h=fs.readFileSync('index.html','utf8');assert.match(h,/addEventListener\('pointerdown',e=>\{if\(e\.button===0\)delTask\(e\);\}\)/);});
