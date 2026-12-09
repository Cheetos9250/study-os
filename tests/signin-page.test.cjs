const test=require('node:test'),assert=require('node:assert'),fs=require('fs'),path=require('path');
const rd=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
test('sign-in page: first screen for a device that is not signed in; Google first, other ways and "without sync" below',()=>{
 const h=rd('pages/signin.html'),c=rd('scripts/study-cloud.js');
 assert.match(h,/<base href="\.\.\/">/);assert.match(h,/scripts\/study-cloud\.js\?v=\d+/);
 assert.match(h,/C\.googleSignIn\(tok\)/);assert.match(h,/response_type:'id_token'/);assert.match(h,/payload\(tok\)\.nonce!==n/,'one-time nonce checked');assert.match(h,/Sign in another way/);assert.match(h,/Use without sync/);
 assert.match(h,/studyos\.signin\.skip\.v1/);
 assert.doesNotMatch(h,/localStorage\.setItem\((?!'studyos\.signin\.skip\.v1')/,'stores nothing else');
 assert.match(c,/pages\/signin\.html\?next=/);assert.match(c,/studyos\.signin\.skip\.v1/);
 assert.match(c,/googleSignIn: googleSignIn, googleClientId: googleClientId, signedIn:/);
 assert.match(c,/Other ways to sign in<\/summary>/,'old ways tucked away in the Cloud sync window');
});
test('next= only goes back to a page of this site',()=>{
 const h=rd('pages/signin.html'),m=h.match(/return (\/\^.*?\$\/)\.test\(n\)/);assert.ok(m);
 const re=eval(m[1]);
 for(const ok of ['index.html','pages/grades.html','subjects/acc.html?tab=prac','language-os/?lang=en'])assert.ok(re.test(ok),ok);
 for(const bad of ['https://evil.example/x.html','//evil.example/a.html','javascript:alert(1)','../x.html'])assert.ok(!re.test(bad),bad);
});
