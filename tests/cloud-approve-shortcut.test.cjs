// Owner, 30 Nov 2026: no digging for Cloud sync. #approve on the iPad opens the approve box; a computer without the key shows its code by itself once per visit.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path');
const src=fs.readFileSync(path.join(__dirname,'..','scripts/study-cloud.js'),'utf8');
test('#approve opens the approve box on a signed-in device, including a session device',()=>{
 assert.match(src,/\/\^#approve\(\?:=\(\\d\{6\}\)\)\?\$\//);
 assert.match(src,/if \(key\(\)\) open\(\{ approve: h\[1\] \|\| '' \}\)/);
 assert.match(src,/if \(isSession\(\)\) try \{ admin = \(root\.prompt\('Enter your sync key to approve this computer\.'\)/,
  'session devices ask for the key needed to approve');
 assert.match(src,/history\.replaceState/,'the code is removed from the address bar');
 assert.match(src,/root\.prompt\('Type the 6-digit code shown on the computer\.', pre \|\| ''\)/,'still asks: one tap to confirm');
});
test('a computer without the key starts sign-in by itself, once per browser session, never on touch devices',()=>{
 assert.match(src,/\(pointer: fine\)/);assert.match(src,/\(pointer: coarse\)/);
 assert.match(src,/sessionStorage\.getItem\('studyos\.pair\.asked'\)/);
 /* replaced by the sign-in page (owner, 3 Dec 2026) */assert.match(src,/if \(!bot && !key\(\) && !skip && !\/\\\/pages\\\/signin\\\.html\$\/\.test\(location\.pathname\)\)/);
 assert.match(src,/navigator\.webdriver/,'never under browser automation');
 assert.match(src,/start === 'pair' && api && !key\(\) && !pairing/);
 assert.match(src,/We sent a sign-in request to your iPad/,'GitHub-style waiting text (owner, 3 Dec 2026)');
});
