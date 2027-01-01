// Owner, 30 Nov 2026: the iPad pops up "A computer wants to sign in" with one-tap Approve.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path');
const src=fs.readFileSync(path.join(__dirname,'..','scripts/study-cloud.js'),'utf8');
test('only a device with the real key watches for waiting computers, only while visible, for 15 minutes',()=>{
 assert.match(src,/if \(!api \|\| !key\(\) \|\| isSession\(\)\) return;\n    startWatch\(\);/);
 assert.match(src,/document\.hidden \|\| Date\.now\(\) > watchUntil/);
 assert.match(src,/watchUntil = Date\.now\(\) \+ 15 \* 60000/);
 assert.match(src,/'\/pair\/pending', \{ 'X-Sync-Key': key\(\) \}/);
});
test('an older Worker or a refused key stops the watch; each code pops up once with review controls',()=>{
 assert.match(src,/j\.status === 404 \|\| j\.status === 405 \|\| j\.status === 403 \|\| j\.status === 401\) \{ watchOff = true/);
 assert.match(src,/!done\[p\.code\]\) \{ seenAdd\(p\.code, p\.expires\); askApprove\(p\)/);
 assert.match(src,/sessionStorage\.setItem\('studyos\.pair\.seen'/,'remembered across pages');
 assert.match(src,/data-a="no"/);
 assert.match(src,/if \(codeInput\.value !== p\.code\) return/);
 assert.match(src,/'\/pair\/approve', \{ 'X-Sync-Key': key\(\) \}, \{ code: codeInput\.value \}/);
});
