const test=require('node:test'),assert=require('node:assert');const fs=require('fs');
test('calendar day cells show task and exam titles (read-only)',()=>{const c=fs.readFileSync('pages/calendar.html','utf8');assert.match(c,/class="ev ev-'\+x\.k\+'"/);assert.match(c,/\.day \.ev\{/);});
