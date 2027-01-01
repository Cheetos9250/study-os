const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path');
const src=fs.readFileSync(path.join(__dirname,'..','scripts/study-cloud.js'),'utf8');

test('the pending approval dialog shows request details and an initially empty code field',()=>{
 for(const field of ['pairAskDevice','pairAskCountry','pairAskTime'])assert.match(src,new RegExp('id="'+field+'"'));
 assert.match(src,/pairAskDevice'\)\.textContent = String\(p\.device \|\| 'Unknown device'\)/);
 assert.match(src,/pairAskCountry'\)\.textContent =/);
 assert.match(src,/pairAskTime'\)\.textContent =/);
 assert.match(src,/<input id="pairAskCode" type="text" inputmode="numeric" pattern="\[0-9\]\{6\}" maxlength="6" autocomplete="off"/);
 assert.doesNotMatch(src,/<input id="pairAskCode"[^>]*value=/,'the code field has no prefilled value');
});

test('approval stays disabled until the exact code is typed and submits only the entered value',()=>{
 assert.match(src,/var matches = codeInput\.value === p\.code;\s*approveButton\.disabled = !matches/);
 assert.match(src,/if \(codeInput\.value !== p\.code\) return/);
 assert.match(src,/'\/pair\/approve', \{ 'X-Sync-Key': key\(\) \}, \{ code: codeInput\.value \}/);
});
