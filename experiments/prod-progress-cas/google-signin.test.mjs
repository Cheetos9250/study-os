// Sign in with Google: only a Google-signed token for this app and the allowed address gets a 30-day session token,
// which then works like the key for sync but cannot approve or revoke other devices. Fake keys and addresses only.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import entry,{ProductionProgressDO,verifyGoogleIdToken,googleConfigured} from './worker.mjs';

const ORIGIN='https://cheetos9250.github.io',KEY='FAKE_PROD_KEY_TEST_ONLY_0123456789',HOST='https://vocabloom-progress-cas-prod.kasidit09022550.workers.dev';
const CLIENT='123-test.apps.googleusercontent.com',EMAIL='owner@example.test';
const b64u=b=>Buffer.from(b).toString('base64url');
const pair=await crypto.subtle.generateKey({name:'RSASSA-PKCS1-v1_5',modulusLength:2048,publicExponent:new Uint8Array([1,0,1]),hash:'SHA-256'},true,['sign','verify']);
const other=await crypto.subtle.generateKey({name:'RSASSA-PKCS1-v1_5',modulusLength:2048,publicExponent:new Uint8Array([1,0,1]),hash:'SHA-256'},true,['sign','verify']);
const jwk=Object.assign(await crypto.subtle.exportKey('jwk',pair.publicKey),{kid:'k1',alg:'RS256',use:'sig'});
async function token(claims={},{key=pair.privateKey,kid='k1',alg='RS256'}={}){
 const h=b64u(JSON.stringify({alg,kid,typ:'JWT'}));
 const p=b64u(JSON.stringify({iss:'https://accounts.google.com',aud:CLIENT,email:EMAIL,email_verified:true,exp:Math.floor(Date.now()/1000)+600,...claims}));
 const sig=await crypto.subtle.sign('RSASSA-PKCS1-v1_5',key,new TextEncoder().encode(h+'.'+p));
 return h+'.'+p+'.'+b64u(new Uint8Array(sig));
}
function fixture(extra={}){
 const objects=new Map();
 const env={PROGRESS_CAS_ENABLED:'true',PROGRESS_WRITES_ENABLED:'true',PROGRESS_MIGRATION_VERIFIED:'true',PROGRESS_SYNC_KEY:KEY,
  GOOGLE_CLIENT_ID:CLIENT,GOOGLE_ALLOWED_EMAIL:EMAIL,...extra,
  PROD_PROGRESS_DO:{idFromName:s=>s,get(id){if(!objects.has(id)){const d=new Map();
   objects.set(id,new ProductionProgressDO({storage:{kv:{get:k=>structuredClone(d.get(k)),put:(k,v)=>{d.set(k,structuredClone(v));}}}}));}return objects.get(id);}}};
 const req=(method,path,{headers={},body,origin=ORIGIN}={})=>entry.fetch(new Request(HOST+path,{method,headers:{...(origin?{Origin:origin}:{}),...headers},body:body===undefined?undefined:JSON.stringify(body)}),env);
 return {req};
}
const realFetch=globalThis.fetch,realNow=Date.now;
test.beforeEach(()=>{globalThis.fetch=async u=>{assert.equal(String(u),'https://www.googleapis.com/oauth2/v3/certs');return new Response(JSON.stringify({keys:[jwk]}));};});
test.afterEach(()=>{globalThis.fetch=realFetch;Date.now=realNow;});

test('verify: right token passes; wrong app, address, issuer, expiry, signature or unverified email fail',async()=>{
 const keys=[jwk];
 assert.deepEqual(await verifyGoogleIdToken(await token(),CLIENT,EMAIL,keys),{ok:true});
 assert.ok((await verifyGoogleIdToken(await token({email:'OWNER@example.test'}),CLIENT,' owner@example.test ',keys)).ok,'case and spaces do not matter');
 for(const [claims,why] of [[{aud:'999-other.apps.googleusercontent.com'},'wrong app'],[{email:'someone@example.test'},'not allowed'],
   [{iss:'https://evil.example'},'wrong issuer'],[{exp:Math.floor(Date.now()/1000)-5},'expired'],[{email_verified:false},'email not verified']])
  assert.equal((await verifyGoogleIdToken(await token(claims),CLIENT,EMAIL,keys)).error,why);
 assert.equal((await verifyGoogleIdToken(await token({},{key:other.privateKey}),CLIENT,EMAIL,keys)).error,'bad signature');
 assert.equal((await verifyGoogleIdToken(await token({},{kid:'nope'}),CLIENT,EMAIL,keys)).error,'unknown key');
 assert.equal((await verifyGoogleIdToken(await token({},{alg:'none'}),CLIENT,EMAIL,keys)).error,'bad token');
 assert.equal((await verifyGoogleIdToken('a.b',CLIENT,EMAIL,keys)).error,'bad token');
 const t=await token();const [h,,s]=t.split('.');
 const forged=h+'.'+b64u(JSON.stringify({iss:'accounts.google.com',aud:CLIENT,email:EMAIL,email_verified:true,exp:9e9}))+'.'+s;
 assert.equal((await verifyGoogleIdToken(forged,CLIENT,EMAIL,keys)).error,'bad signature','changed claims break the signature');
});
test('config: client id only when both settings look right',()=>{
 assert.ok(googleConfigured({GOOGLE_CLIENT_ID:CLIENT,GOOGLE_ALLOWED_EMAIL:EMAIL}));
 assert.ok(!googleConfigured({GOOGLE_CLIENT_ID:CLIENT}));
 assert.ok(!googleConfigured({GOOGLE_CLIENT_ID:'abc',GOOGLE_ALLOWED_EMAIL:EMAIL}));
});
test('routes: config, sign in, then the session syncs but cannot approve; strangers get nothing',async()=>{
 const f=fixture();
 assert.deepEqual(await (await f.req('GET','/auth/google/config')).json(),{clientId:CLIENT});
 assert.equal((await fixture({GOOGLE_ALLOWED_EMAIL:''}).req('GET','/auth/google/config').then(r=>r.json())).clientId,'');
 assert.equal((await f.req('POST','/auth/google',{body:{credential:await token()},origin:null})).status,403,'site origin required');
 assert.equal((await f.req('POST','/auth/google',{body:{credential:await token({email:'x@example.test'})}})).status,401);
 const r=await f.req('POST','/auth/google',{body:{credential:await token()}});
 assert.equal(r.status,200);
 const j=await r.json();
 assert.match(j.token,/^pst_[a-f0-9]{64}$/);
 assert.ok(j.expires>Date.now()+29*86400_000&&j.expires<=Date.now()+30*86400_000+1000,'about 30 days');
 assert.equal((await f.req('GET','/home',{headers:{'X-Sync-Key':j.token}})).status!==401,true,'session works like the key');
 assert.equal((await f.req('POST','/pair/pending',{headers:{'X-Sync-Key':j.token}})).status,403,'cannot approve other devices');
 assert.equal((await f.req('POST','/pair/logout',{headers:{'X-Sync-Key':j.token}})).status,200,'can sign out');
 assert.equal((await f.req('GET','/home',{headers:{'X-Sync-Key':j.token}})).status,401,'signed out');
 Date.now=()=>realNow()+31*86400_000;
 const j2=await (await fixture().req('POST','/auth/google',{body:{credential:await token({exp:Math.floor(Date.now()/1000)+600})}})).json();
 assert.match(j2.token,/^pst_/);
});
test('not configured: sign-in refused, existing key sync untouched',async()=>{
 const f=fixture({GOOGLE_CLIENT_ID:''});
 assert.equal((await f.req('POST','/auth/google',{body:{credential:await token()}})).status,503);
 assert.notEqual((await f.req('GET','/home',{headers:{'X-Sync-Key':KEY}})).status,401);
});
