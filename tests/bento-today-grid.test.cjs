const test=require('node:test');const assert=require('node:assert');const fs=require('fs');
const js=fs.readFileSync('scripts/study-bento-today.js','utf8');
test('Bento grid script never writes storage',()=>{assert.doesNotMatch(js,/setItem|removeItem|\.clear\(/);});
test('Today loads the Bento grid script',()=>{assert.match(fs.readFileSync('index.html','utf8'),/study-bento-today\.js/);});
