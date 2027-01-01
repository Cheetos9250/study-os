/**
 * REVIEW CANDIDATE ONLY — NO WRANGLER CONFIG, NO DEPLOY, NO LIVE DATA.
 *
 * A new, separately named Production CAS service — NOT a replacement for the
 * existing Notion /quiz, /cards, /review Worker, nor for Staging.
 *
 * Requires a new SQLite-backed Durable Object namespace and a NEW independent
 * secret. Merely committing this file must NEVER activate or deploy it.
 */
const SUBJECTS=['acc','eco','math','eng','zh','iacc','bmath','today','home','extra','scratch'];
const SUBJECT_SET=new Set(SUBJECTS);
const MAX_BYTES=350_000;
// 'home' carries the Today cover, icon and card images (data URLs), so it gets more room.
const MAX_HOME_BYTES=1_900_000;
const PROD_HOST='vocabloom-progress-cas-prod.kasidit09022550.workers.dev';
const ORIGIN='https://cheetos9250.github.io';
const PROTOCOL='vocabloom-cas-prod-candidate-v1';
const JSON_HEADERS={
 'Content-Type':'application/json; charset=utf-8',
 'Cache-Control':'no-store',
 'X-Content-Type-Options':'nosniff'
};
const record=x=>!!x&&typeof x==='object'&&!Array.isArray(x);
const initialCourse=()=>({study:{ans:{},ats:{},known:[],rst:0},srs:{s:{},m:{day:0,newDone:0}}});
// 'today' holds the Study OS planner settings (studyos.today.v1: exams, plan ticks, timetable).
const initialToday=()=>({today:{}});
// 'home' holds studyos.home.v1 (tasks, cover, icon, card images) and studyos.grades.v1.
const initialHome=()=>({home:{},grades:{}});
// 'extra' holds studyos.excel.v1, studyos.pdfsets.v1 (answers and notes only; PDF files never leave the device)
// and studyos.accounting.textbook.progress.v1 (textbook answers, journal and statement rows).
const initialExtra=()=>({excel:{},pdfsets:{},textbook:{}});
const extraValidator=x=>record(x)&&record(x.excel)&&record(x.pdfsets)&&record(x.textbook)&&Object.keys(x).every(k=>k==='excel'||k==='pdfsets'||k==='textbook');
const homeValidator=x=>record(x)&&record(x.home)&&record(x.grades)&&Object.keys(x).every(k=>k==='home'||k==='grades');
// 'scratch' holds studyos.scratch.v1 (Apple Pencil strokes per question): {scratch:{<course:id>: strokes}}, up to the larger limit.
const initialScratch=()=>({scratch:{}});
const scratchValidator=x=>record(x)&&record(x.scratch)&&Object.keys(x).every(k=>k==='scratch');
const todayValidator=x=>record(x)&&record(x.today)&&Object.keys(x).every(k=>k==='today');
const courseValidator=x=>record(x)&&record(x.study)&&record(x.study.ans)&&
 record(x.study.ats)&&(x.study.known===undefined||Array.isArray(x.study.known))&&
 (x.study.rst===undefined||Number.isFinite(x.study.rst))&&
 record(x.srs)&&record(x.srs.s)&&record(x.srs.m);
function json(value,status=200,revision){
 const h=new Headers(JSON_HEADERS);
 if(revision!==undefined){
  const tag='"'+String(revision)+'"';
  h.set('ETag',tag);
  // Survives Cloudflare's transformation of strong HTTP ETags to weak ETags.
  h.set('X-Sync-Revision',tag);
 }
 return new Response(JSON.stringify(value),{status,headers:h});
}
const ISO_DUE=/^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2}(:\d{2})?([+-]\d{2}:\d{2}|Z)?)?$/;
function cleanClassroom(list){
 if(!Array.isArray(list)||list.length>400)return null;
 const out=[];
 for(const t of list){
  if(!record(t))return null;
  const id=String(t.id||''),title=String(t.title||'').slice(0,160),course=String(t.course||'').slice(0,80);
  const due=t.due==null?null:String(t.due),url=t.url==null?'':String(t.url);
  if(!/^[A-Za-z0-9_-]{1,80}$/.test(id)||!title)return null;
  if(due!==null&&!ISO_DUE.test(due))return null;
  if(url&&!/^https:\/\/classroom\.google\.com\//.test(url))return null;
  out.push({id,title,course,due,url,done:t.done===true});
 }
 return out;
}
function safeEqual(a,b){
 a=String(a||'');b=String(b||'');
 let diff=a.length^b.length;
 for(let i=0;i<Math.max(a.length,b.length);i++)
  diff|=(a.charCodeAt(i)||0)^(b.charCodeAt(i)||0);
 return diff===0;
}
// Note images: one immutable entry per picture, keyed by the first 32 hex digits of SHA-256 of its data URL.
const MAX_IMAGE_BYTES=1_500_000;
const IMAGE_ID=/^[a-f0-9]{32}$/;
const IMAGE_DATA=/^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+\/]+={0,2}$/;
async function sha32(text){
 const d=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text));
 return [...new Uint8Array(d)].map(b=>b.toString(16).padStart(2,'0')).join('').slice(0,32);
}
const PAIR_MS=5*60_000,SESSION_MS=12*3600_000,MAX_PAIRS=20,MAX_SESSIONS=10;
const PAIR_START_WINDOW_MS=10*60_000,PAIR_START_LIMIT=5,MAX_PAIR_START_CLIENTS=500;
const SESSION_TOKEN=/^pst_[a-f0-9]{64}$/,POLL_TOKEN=/^pp_[a-f0-9]{64}$/;
// Sign in with Google (owner, 3 Dec 2026): the site sends a Google ID token; it must be signed by Google, made for
// this app (GOOGLE_CLIENT_ID, a public var) and belong to the one allowed address (GOOGLE_ALLOWED_EMAIL, a secret).
// Then the device gets the same kind of session token (pst_…) as "Approve from iPad", for 30 days. No key leaves the server.
const GOOGLE_SESSION_MS=30*86400_000,GOOGLE_ISS=new Set(['accounts.google.com','https://accounts.google.com']);
const GOOGLE_CERTS='https://www.googleapis.com/oauth2/v3/certs';
let googleJwks={at:0,keys:[]};
function b64uBytes(s){s=String(s).replace(/-/g,'+').replace(/_/g,'/');s+='==='.slice((s.length+3)%4);const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u;}
async function googleKeys(){
 if(googleJwks.keys.length&&Date.now()-googleJwks.at<3600_000)return googleJwks.keys;
 const r=await fetch(GOOGLE_CERTS);const j=await r.json().catch(()=>({}));
 if(Array.isArray(j.keys)&&j.keys.length)googleJwks={at:Date.now(),keys:j.keys};
 return googleJwks.keys;
}
export function googleConfigured(env){
 return /^[0-9A-Za-z-]+\.apps\.googleusercontent\.com$/.test(String(env.GOOGLE_CLIENT_ID||''))&&/^[^@\s]+@[^@\s]+$/.test(String(env.GOOGLE_ALLOWED_EMAIL||'').trim());
}
export async function verifyGoogleIdToken(token,clientId,allowedEmail,keys,now=Date.now()){
 const no=error=>({ok:false,error});
 const parts=String(token||'').split('.');if(parts.length!==3||token.length>4096)return no('bad token');
 let h,p;try{const d=new TextDecoder();h=JSON.parse(d.decode(b64uBytes(parts[0])));p=JSON.parse(d.decode(b64uBytes(parts[1])));}catch{return no('bad token');}
 if(!h||h.alg!=='RS256')return no('bad token');
 const jwk=(keys||[]).find(k=>k&&k.kid===h.kid&&k.kty==='RSA');if(!jwk)return no('unknown key');
 let good=false;
 try{const key=await crypto.subtle.importKey('jwk',{kty:'RSA',n:jwk.n,e:jwk.e,alg:'RS256',ext:true},{name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'},false,['verify']);
  good=await crypto.subtle.verify('RSASSA-PKCS1-v1_5',key,b64uBytes(parts[2]),new TextEncoder().encode(parts[0]+'.'+parts[1]));}catch{good=false;}
 if(!good)return no('bad signature');
 if(!GOOGLE_ISS.has(p.iss))return no('wrong issuer');
 if(p.aud!==clientId)return no('wrong app');
 if(!(Number(p.exp)*1000>now))return no('expired');
 if(!(p.email_verified===true||p.email_verified==='true'))return no('email not verified');
 if(String(p.email||'').toLowerCase()!==String(allowedEmail||'').trim().toLowerCase())return no('not allowed');
 return {ok:true};
}
function randomHex(n){return [...crypto.getRandomValues(new Uint8Array(n))].map(b=>b.toString(16).padStart(2,'0')).join('');}
function randomCode(){return String(crypto.getRandomValues(new Uint32Array(1))[0]%1_000_000).padStart(6,'0');}
function requesterDevice(userAgent){
 const platform=/iPad/i.test(userAgent)?'iPad':/iPhone/i.test(userAgent)?'iPhone':/Android/i.test(userAgent)?'Android':/Windows/i.test(userAgent)?'Windows':/(Macintosh|Mac OS)/i.test(userAgent)?'Mac':/Linux/i.test(userAgent)?'Linux':'Unknown device';
 const browser=/Edg|Edge/i.test(userAgent)?'Edge':/OPR|Opera/i.test(userAgent)?'Opera':/Firefox|FxiOS/i.test(userAgent)?'Firefox':/CriOS|Chrome/i.test(userAgent)?'Chrome':/Safari/i.test(userAgent)?'Safari':'Browser';
 return platform+' · '+browser;
}
export class ProductionProgressDO {
 constructor(ctx){this.ctx=ctx;}
 async image(request){
  const id=request.headers.get('X-Image-Id')||'';
  if(!IMAGE_ID.test(id))return json({error:'Bad image id'},400);
  if(request.method==='GET'){
   const v=this.ctx.storage.kv.get('img:'+id);
   if(typeof v!=='string')return json({error:'Not found'},404);
   return new Response(v,{status:200,headers:{'Content-Type':'text/plain; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
  }
  const declared=Number(request.headers.get('Content-Length'));
  if(Number.isFinite(declared)&&declared>MAX_IMAGE_BYTES)return json({error:'Payload too large'},413);
  const raw=await request.text();
  if(new TextEncoder().encode(raw).byteLength>MAX_IMAGE_BYTES)return json({error:'Payload too large'},413);
  if(!IMAGE_DATA.test(raw))return json({error:'Not an image data URL'},400);
  if(await sha32(raw)!==id)return json({error:'Image id does not match its content'},400);
  if(typeof this.ctx.storage.kv.get('img:'+id)==='string')return json({ok:true,stored:false},200);
  this.ctx.storage.kv.put('img:'+id,raw);
  return json({ok:true,stored:true},201);
 }
 // Sign-in from another device ("Approve from iPad"): a computer asks for a 6-digit code, a device that holds the
 // sync key approves it, and the computer gets a session token (pst_…) that works like the key for 12 hours.
 // Only SHA-256 hashes of poll and session tokens are stored. One object holds every pairing and session.
 async pair(request){
  const op=request.headers.get('X-Pair-Op')||'',now=Date.now();
  const body=request.method==='POST'?await request.json().catch(()=>({})):{};
  const pollHash=op==='poll'?await sha32(request.headers.get('X-Pair-Poll')||''):'';
  const clientHash=op==='start'?await sha32(request.headers.get('X-Pair-Client-IP')||'unknown'):'';
  const tokenHash=op==='check'||op==='logout'?await sha32(request.headers.get('X-Session-Token')||''):'';
  const fresh=op==='start'?{code:randomCode(),poll:'pp_'+randomHex(32)}:op==='approve'||op==='grant'?{token:'pst_'+randomHex(32)}:null;
  const freshHash=fresh?await sha32(fresh.poll||fresh.token):'';
  // No await below this line: synchronous kv get + put is atomic in a SQLite-backed Durable Object.
  const pairs=this.ctx.storage.kv.get('pairs')||{},sess=this.ctx.storage.kv.get('sessions')||{};
  for(const c of Object.keys(pairs))if(pairs[c].exp<now)delete pairs[c];
  let expired=false;
  for(const h of Object.keys(sess))if(sess[h]<now){delete sess[h];expired=true;}
  const save=()=>{this.ctx.storage.kv.put('pairs',pairs);this.ctx.storage.kv.put('sessions',sess);};
  if(op==='start'){
   if(Object.keys(pairs).length>=MAX_PAIRS){save();return json({error:'Too many sign-in requests, try again in a few minutes'},429);}
   const rates=this.ctx.storage.kv.get('pairStartRates')||{};
   for(const h of Object.keys(rates))if(now-rates[h].at>=PAIR_START_WINDOW_MS)delete rates[h];
   let rate=rates[clientHash];
   if(!rate||now-rate.at>=PAIR_START_WINDOW_MS)rate=rates[clientHash]={at:now,count:0};
   if(rate.count>=PAIR_START_LIMIT){this.ctx.storage.kv.put('pairStartRates',rates);return json({error:'Too many sign-in requests, try again later'},429);}
   rate.count++;
   const rateClients=Object.keys(rates);
   if(rateClients.length>MAX_PAIR_START_CLIENTS){
    rateClients.sort((a,b)=>rates[a].at-rates[b].at);
    while(rateClients.length>MAX_PAIR_START_CLIENTS)delete rates[rateClients.shift()];
   }
   this.ctx.storage.kv.put('pairStartRates',rates);
   let code=fresh.code;while(pairs[code])code=randomCode();
   const country=String(body.country||'');
   const device=String(body.device||'').slice(0,64);
   pairs[code]={poll:freshHash,exp:now+PAIR_MS,info:{device:device||'Unknown device',country:/^[A-Z]{2}$/.test(country)?country:'',requestedAt:now}};save();
   return json({code,poll:fresh.poll,expires:now+PAIR_MS},201);
  }
  if(op==='approve'){
   const code=String(body.code||'').replace(/\D/g,''),p=pairs[code];
   if(!/^\d{6}$/.test(code)||!p||p.token){save();return json({error:'Code not found or expired'},404);}
   const ids=Object.keys(sess).sort((a,b)=>sess[a]-sess[b]);while(ids.length>=MAX_SESSIONS)delete sess[ids.shift()];
   sess[freshHash]=now+SESSION_MS;p.token=fresh.token;p.texp=now+SESSION_MS;save();
   return json({ok:true,expires:p.texp},200);
  }
  // Google sign-in already checked by the Worker entry: issue a 30-day session token.
  if(op==='grant'){
   const ids=Object.keys(sess).sort((a,b)=>sess[a]-sess[b]);while(ids.length>=MAX_SESSIONS)delete sess[ids.shift()];
   sess[freshHash]=now+GOOGLE_SESSION_MS;save();
   return json({token:fresh.token,expires:now+GOOGLE_SESSION_MS},200);
  }
  if(op==='poll'){
   const code=Object.keys(pairs).find(c=>pairs[c].poll===pollHash);
   if(!code){save();return json({error:'Expired'},404);}
   const p=pairs[code];
   if(!p.token){save();return json({pending:true},202);}
   delete pairs[code];save();
   return json({token:p.token,expires:p.texp},200);
  }
  // iPad popup: a key holder sees basic details for waiting sign-in requests.
  if(op==='pending'){save();return json({pending:Object.keys(pairs).filter(c=>!pairs[c].token).map(c=>({code:c,expires:pairs[c].exp,device:pairs[c].info?.device||'Unknown device',country:pairs[c].info?.country||'',requestedAt:pairs[c].info?.requestedAt||pairs[c].exp-PAIR_MS}))},200);}
  if(op==='check'){if(expired)save();               // runs on every request (the drawing board polls), so write only when needed
   return sess[tokenHash]?json({ok:true,expires:sess[tokenHash]},200):json({error:'Unauthorized'},401);}
  if(op==='logout'){delete sess[tokenHash];save();return json({ok:true},200);}
  if(op==='revoke'){const n=Object.keys(sess).length;for(const h of Object.keys(sess))delete sess[h];save();return json({ok:true,revoked:n},200);}
  return json({error:'Unknown endpoint'},404);
 }
 // Classroom assignments (owner, 1 Dec 2026: "tasks add themselves"): the owner's Apps Script replaces the whole
 // list; Study OS reads it. It is a copy of Classroom, not study progress, so it never touches the progress records.
 async classroom(request){
  if(request.method==='GET'){const v=this.ctx.storage.kv.get('classroom');return json(v||{at:0,tasks:[]},200);}
  const body=await request.json().catch(()=>null);
  const tasks=cleanClassroom(body&&body.tasks);
  if(!tasks)return json({error:'Bad task list'},400);
  this.ctx.storage.kv.put('classroom',{at:Date.now(),tasks});
  return json({ok:true,count:tasks.length,open:tasks.filter(t=>!t.done).length},200);
 }
 // iPad drawing board (owner, 10 Dec 2026): the iPad posts pen strokes, the computer reads them.
 // Kept in memory only, never in storage, so it cannot touch study progress. A restart just empties it
 // (the new epoch tells the reader to start over).
 async board(request){
  const b=this.strokes||(this.strokes={epoch:crypto.randomUUID(),seq:0,list:[]});
  if(request.method==='GET'){
   const after=Number(new URL(request.url).searchParams.get('after'));
   return json({epoch:b.epoch,seq:b.seq,guide:b.guide||'',at:b.at||0,events:b.list.filter(e=>e.n>after)},200);
  }
  const raw=await request.text();
  if(raw.length>MAX_BOARD_BYTES)return json({error:'Payload too large'},413);
  let body;try{body=JSON.parse(raw)}catch{return json({error:'Invalid JSON'},400)}
  const event=cleanBoardEvent(body);
  if(!event)return json({error:'Bad stroke'},400);
  // the character the computer is asking for: the iPad shows it faintly. Kept apart from the strokes.
  if('guide' in event){b.guide=event.guide;b.at=event.at;return json({ok:true,seq:b.seq},200);}
  b.list.push({n:++b.seq,...event});
  if(b.list.length>40)b.list.shift();
  return json({ok:true,seq:b.seq},200);
 }
 async fetch(request){
  const kind=request.headers.get('X-Progress-Subject');
  if(kind==='board')return this.board(request);
  if(kind==='classroom')return this.classroom(request);
  if(kind==='image')return this.image(request);
  if(kind==='pair')return this.pair(request);
  const initial=kind==='today'?initialToday:kind==='home'?initialHome:kind==='extra'?initialExtra:kind==='scratch'?initialScratch:initialCourse;
  const validator=kind==='today'?todayValidator:kind==='home'?homeValidator:kind==='extra'?extraValidator:kind==='scratch'?scratchValidator:courseValidator;
  const max=kind==='home'||kind==='extra'||kind==='scratch'?MAX_HOME_BYTES:MAX_BYTES;
  if(request.method==='GET'){
   const stored=this.ctx.storage.kv.get('record')??{revision:0,value:initial()};
   return json(stored.value,200,stored.revision);
  }
  if(request.method!=='PUT')return json({error:'Method not allowed'},405);
  const expected=request.headers.get('If-Match');
  if(!expected||!/^"[0-9]+"$/.test(expected))
   return json({error:'Strong If-Match revision required'},428);
  const type=request.headers.get('Content-Type')||'';
  if(!/^application\/json(?:\s*;|$)/i.test(type))
   return json({error:'JSON content type required'},415);
  const declared=Number(request.headers.get('Content-Length'));
  if(Number.isFinite(declared)&&declared>max)
   return json({error:'Payload too large'},413);
  const raw=await request.text();
  if(new TextEncoder().encode(raw).byteLength>max)
   return json({error:'Payload too large'},413);
  let submitted;
  try{submitted=JSON.parse(raw)}catch{return json({error:'Invalid JSON'},400)}
  if(!validator(submitted))return json({error:'Invalid progress schema'},400);
  // Synchronous kv.get + kv.put without await forms an atomic critical section
  // for SQLite-backed Durable Objects. Never insert an await between them.
  const current=this.ctx.storage.kv.get('record')??{revision:0,value:initial()};
  if(expected!=='"'+current.revision+'"')
   return json({error:'Revision conflict',revision:current.revision},409,current.revision);
  const next={revision:current.revision+1,value:submitted};
  this.ctx.storage.kv.put('record',next);
  return json({ok:true,revision:next.revision},200,next.revision);
 }
}
const MAX_BOARD_BYTES=8192;
/* {next:true}, {guide:'' or one Chinese character} or {p:[[x,y],…]} with 2–300 points inside the unit square */
function cleanBoardEvent(v){
 if(v&&v.next===true)return {next:true};
 if(v&&typeof v.guide==='string'&&/^\p{Script=Han}?$/u.test(v.guide))return {guide:v.guide,at:Number.isInteger(v.at)&&v.at>=0&&v.at<100?v.at:0};   // at: the stroke to write next
 const p=v&&v.p;
 const unit=n=>typeof n==='number'&&n>=0&&n<=1;
 if(!Array.isArray(p)||p.length<2||p.length>300||!p.every(q=>Array.isArray(q)&&q.length===2&&unit(q[0])&&unit(q[1])))return null;
 return {p};
}
function applyCors(response,origin){
 const r=new Response(response.body,{status:response.status,headers:response.headers});
 if(origin===ORIGIN){
  r.headers.set('Access-Control-Allow-Origin',ORIGIN);
  r.headers.set('Access-Control-Allow-Methods','GET, PUT, POST, OPTIONS');
  r.headers.set('Access-Control-Allow-Headers','X-Sync-Key, Content-Type, If-Match, X-Pair-Poll');
  r.headers.set('Access-Control-Expose-Headers','ETag, X-Sync-Revision');
  r.headers.set('Vary','Origin');
 }
 return r;
}
export default {
 async fetch(request,env){
  const origin=request.headers.get('Origin');
  const url=new URL(request.url);
  const cors=r=>applyCors(r,origin);
  // Hard boundary: not the existing study-api Worker and not the staging one.
  if(url.hostname!==PROD_HOST||String(env.PROGRESS_CAS_ENABLED)!=='true')
   return cors(json({error:'Production candidate deployment guard denied'},503));
  if(origin&&origin!==ORIGIN)
   return json({error:'Origin not allowed'},403);
  if(request.method==='OPTIONS'){
   if(origin!==ORIGIN)return json({error:'Origin required'},403);
   return cors(new Response(null,{status:204,headers:{'Cache-Control':'no-store'}}));
  }
  const hasDO=!!env.PROD_PROGRESS_DO&&typeof env.PROD_PROGRESS_DO.idFromName==='function'&&typeof env.PROD_PROGRESS_DO.get==='function';
  const keyOk=typeof env.PROGRESS_SYNC_KEY==='string'&&env.PROGRESS_SYNC_KEY.length>=24;
  const pairDO=(op,headers={},body)=>{
   const stub=env.PROD_PROGRESS_DO.get(env.PROD_PROGRESS_DO.idFromName('vocabloom:production-progress:v1:pairing'));
   const h=new Headers({'X-Progress-Subject':'pair','X-Pair-Op':op,'Content-Type':'application/json',...headers});
   return stub.fetch(new Request('https://do/pair',{method:'POST',headers:h,body:JSON.stringify(body||{})}));
  };
  const pm=url.pathname.match(/^\/pair\/(start|poll|approve|revoke|logout|pending)$/);
  if(pm&&request.method!=='POST')return cors(json({error:'Method not allowed'},405));
  if(pm&&(!keyOk||!hasDO))return cors(json({error:'Not configured'},503));
  // The computer that wants to sign in has no key yet: start and poll need none (start only from the site itself).
  if(pm&&pm[1]==='start'){
   if(origin!==ORIGIN)return json({error:'Origin required'},403);
   const country=String(request.cf&&request.cf.country||'').toUpperCase();
   return cors(await pairDO('start',{'X-Pair-Client-IP':request.headers.get('CF-Connecting-IP')||''},{device:requesterDevice(request.headers.get('User-Agent')||''),country:/^[A-Z]{2}$/.test(country)?country:''}));
  }
  if(pm&&pm[1]==='poll'){const t=request.headers.get('X-Pair-Poll')||'';if(!POLL_TOKEN.test(t))return cors(json({error:'Expired'},404));return cors(await pairDO('poll',{'X-Pair-Poll':t}));}
  if(url.pathname==='/auth/google/config'){
   if(request.method!=='GET')return cors(json({error:'Method not allowed'},405));
   return cors(json({clientId:keyOk&&hasDO&&googleConfigured(env)?env.GOOGLE_CLIENT_ID:''},200));
  }
  if(url.pathname==='/auth/google'){
   if(request.method!=='POST')return cors(json({error:'Method not allowed'},405));
   if(origin!==ORIGIN)return json({error:'Origin required'},403);
   if(!keyOk||!hasDO||!googleConfigured(env))return cors(json({error:'Not configured'},503));
   const raw=await request.text();if(raw.length>8192)return cors(json({error:'Payload too large'},413));
   let b={};try{b=JSON.parse(raw);}catch{}
   const v=await verifyGoogleIdToken(String(b&&b.credential||''),env.GOOGLE_CLIENT_ID,env.GOOGLE_ALLOWED_EMAIL,await googleKeys());
   if(!v.ok)return cors(json({error:'This Google account is not allowed'},401));
   return cors(await pairDO('grant'));
  }
  const classroomStub=()=>env.PROD_PROGRESS_DO.get(env.PROD_PROGRESS_DO.idFromName('vocabloom:production-progress:v1:classroom'));
  const classroomInner=(method,body)=>new Request('https://do/classroom',{method,headers:{'X-Progress-Subject':'classroom','Content-Type':'application/json'},body});
  if(url.pathname==='/classroom'&&request.method==='POST'){
   const tok=String(env.CLASSROOM_PUSH_TOKEN||''),auth=request.headers.get('Authorization')||'';
   if(tok.length<24||!hasDO)return json({error:'Not configured'},503);
   if(!safeEqual(auth,'Bearer '+tok))return json({error:'Unauthorized'},401);
   const raw=await request.text();if(raw.length>MAX_BYTES)return json({error:'Payload too large'},413);
   return classroomStub().fetch(classroomInner('POST',raw));
  }
  const given=request.headers.get('X-Sync-Key')||'';
  let full=keyOk&&safeEqual(given,env.PROGRESS_SYNC_KEY),session=false;
  if(!full&&keyOk&&hasDO&&SESSION_TOKEN.test(given))session=(await pairDO('check',{'X-Session-Token':given})).status===200;
  if(!full&&!session)return cors(json({error:'Unauthorized'},401));
  if(pm){
   if(pm[1]==='logout')return session?cors(await pairDO('logout',{'X-Session-Token':given})):cors(json({error:'Only a signed-in computer can sign out'},400));
   if(!full)return cors(json({error:'Approve and revoke need the sync key'},403));
   if(pm[1]==='pending')return cors(await pairDO('pending'));
   if(pm[1]==='approve'){let b={};try{b=JSON.parse(await request.text());}catch{}return cors(await pairDO('approve',{},{code:String(b&&b.code||'')}));}
   return cors(await pairDO('revoke'));
  }
  const writesEnabled=String(env.PROGRESS_WRITES_ENABLED)==='true'&&
   String(env.PROGRESS_MIGRATION_VERIFIED)==='true';
  if(url.pathname==='/__prod/health'&&request.method==='GET')
   return cors(json({
    productionCandidate:true,protocol:PROTOCOL,
    state:writesEnabled?'writes-enabled':'read-only',
    subjects:SUBJECTS
   },200));
  if(url.pathname==='/classroom'){
   if(request.method!=='GET')return cors(json({error:'Method not allowed'},405));
   if(!hasDO)return cors(json({error:'Not configured'},503));
   return cors(await classroomStub().fetch(classroomInner('GET')));
  }
  const im=url.pathname.match(/^\/img\/([a-f0-9]{32})$/);
  if(im){
   if(request.method==='PUT'&&!writesEnabled)
    return cors(json({error:'Migration approval and write enablement required'},423));
   if(request.method!=='GET'&&request.method!=='PUT')return cors(json({error:'Method not allowed'},405));
   if(!env.PROD_PROGRESS_DO||typeof env.PROD_PROGRESS_DO.idFromName!=='function'||typeof env.PROD_PROGRESS_DO.get!=='function')
    return cors(json({error:'Dedicated production Durable Object binding missing'},503));
   const stub=env.PROD_PROGRESS_DO.get(env.PROD_PROGRESS_DO.idFromName('vocabloom:production-progress:v1:images'));
   const inner=new Request(request);inner.headers.set('X-Progress-Subject','image');inner.headers.set('X-Image-Id',im[1]);
   return cors(await stub.fetch(inner));
  }
  if(url.pathname==='/board'){
   if(request.method!=='GET'&&request.method!=='POST')return cors(json({error:'Method not allowed'},405));
   if(!hasDO)return cors(json({error:'Not configured'},503));
   const stub=env.PROD_PROGRESS_DO.get(env.PROD_PROGRESS_DO.idFromName('vocabloom:production-progress:v1:board'));
   const inner=new Request(request);inner.headers.set('X-Progress-Subject','board');
   return cors(await stub.fetch(inner));
  }
  const m=url.pathname.match(/^\/progress\/([a-z]+)$/);
  if(!m||!SUBJECT_SET.has(m[1]))return cors(json({error:'Unknown endpoint'},404));
  if(request.method==='PUT'&&!writesEnabled)
   return cors(json({error:'Migration approval and write enablement required'},423));
  if(request.method!=='GET'&&request.method!=='PUT')
   return cors(json({error:'Method not allowed'},405));
  if(!env.PROD_PROGRESS_DO||typeof env.PROD_PROGRESS_DO.idFromName!=='function'||
    typeof env.PROD_PROGRESS_DO.get!=='function')
   return cors(json({error:'Dedicated production Durable Object binding missing'},503));
  const id=env.PROD_PROGRESS_DO.idFromName('vocabloom:production-progress:v1:'+m[1]);
  const stub=env.PROD_PROGRESS_DO.get(id);
  // Tell the object which schema applies; the client cannot choose it (it follows the URL subject).
  const inner=new Request(request);inner.headers.set('X-Progress-Subject',m[1]==='today'||m[1]==='home'||m[1]==='extra'||m[1]==='scratch'?m[1]:'course');
  return cors(await stub.fetch(inner));
 }
};