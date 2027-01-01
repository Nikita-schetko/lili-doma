// The page of the grown up without a browser: node tests/parent.mjs. A disposable Redis of its own; the
// password, the codes and the sums are invented here. The page itself is seen in tests/parent.cjs, over
// https in tests/login.mjs, the gate in tests/access.mjs.
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {existsSync,readFileSync} from 'node:fs';
import {createServer} from 'node:net';
import {tmpdir} from 'node:os';
import Redis from 'ioredis';
import api,{book} from '../api/parent.js';
import {hideCode,makeTicket,matchesCode,matchesPass,parentPass,sessionCookie} from '../lib/access.js';
import {cleanWork,kindOf,together,workOf} from '../src/parent-record.js';
import {isIPad} from '../src/ipad.js';
import {parentLink} from '../src/parent-link.js';
import {clean,defaults,makePupil} from '../src/study-rules.js';

const seconds=()=>Math.floor(Date.now()/1000);
const cookieOf=async(...a)=>(await sessionCookie(...a)).split(';')[0];
const origin='https://family.example.test',secret='выдумано-для-проверки',host={};
const ask=(body,more={},to='/api/parent')=>api.fetch(new Request(origin+to,{method:body===undefined?'GET':'POST',
  headers:{cookie:host.cookie,...(body===undefined?{}:{'Content-Type':'application/json',Origin:origin}),...more},body:body===undefined?undefined:JSON.stringify(body)}));

// ---- The notebook in short
{
  let day=100;const notes={v:null},sheet={v:null};
  const p=makePupil({book:{read:()=>notes.v,write:v=>{notes.v=v}},sheet:{read:()=>sheet.v,write:v=>{sheet.v=v}},day:()=>day});
  for(let l=0;l<30;l++){if(l===15)day++;for(const t of p.deal()){const ok=(l+t.level)%3!==0;p.note(t,ok,ok?t.answer:t.options.filter(o=>o!==t.answer)[0])}p.finish(1)}
  p.ran(true);p.ran(false);
  const w=workOf(p.history(),{id:'0a1b2c3d',kind:'pad',at:1234567890}),bytes=Buffer.byteLength(JSON.stringify({work:w}));
  assert.deepEqual(cleanWork(JSON.parse(JSON.stringify(w))),w,'What was made short stays as it is on the other side');
  assert.equal(w.sets,30);assert.deepEqual(w.runs,[1,2]);assert.equal(w.misses.length,10);assert(w.misses[0][4]>=w.misses[9][4],'The newest first');
  assert(bytes<4096,'One small record, but '+bytes+' bytes');
  const h=p.history();assert.equal(Object.values(w.topics).reduce((n,q)=>n+q[0]+q[1],0),h.topics.reduce((n,t)=>n+t.right+t.wrong,0));
  // Two tablets of one child.
  const two=together([w,{...w,id:'ffffffff',at:w.at+9,misses:[['plus','1 + 1 = □','3','2',500]]}]);
  assert.equal(two.sets,60);assert.equal(two.at,w.at+9);assert.equal(two.misses[0][3],'2');
  for(const id in w.topics){assert.equal(two.topics[id][0],2*w.topics[id][0]);assert(two.topics[id][3].length<=10)}
  for(const bad of [null,7,'x',[],{},{id:'0A1B2C3D'},{id:'0a1b2c3d9'},{id:['0a1b2c3d']}])assert.equal(cleanWork(bad),null);
  const odd=cleanWork({id:'0a1b2c3d',kind:'<b>',at:-1,sets:1e9,runs:'x',topics:{plus:[-5,'7',1,'012',NaN],alien:[1,1,1,'1',1],__proto__:[1]},misses:[['plus','a\n\u0000b'+'я'.repeat(900),{},null,1],['alien','','','',1],7],name:'someone'});
  assert.deepEqual(odd,{id:'0a1b2c3d',kind:'desk',at:0,sets:99999,perfect:0,runs:[0,0],topics:{plus:[0,0,1,'',0]},misses:[['plus','a b'+'я'.repeat(87),'[object Object]','',1]]});
  const ua='Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15) Safari/605';
  assert(isIPad({userAgent:'Mozilla/5.0 (iPad; CPU OS 12_5 like Mac OS X) Mobile'}));
  assert(isIPad({userAgent:ua,maxTouchPoints:5}));
  assert(isIPad({platform:'MacIntel',maxTouchPoints:5}));
  assert(!isIPad({userAgent:ua,platform:'MacIntel',maxTouchPoints:0}));
  assert(!isIPad({userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 17) Mobile',maxTouchPoints:5}));
  assert(!isIPad({userAgent:'Mozilla/5.0 (Linux; Android 15)',maxTouchPoints:10}));
  assert.equal(kindOf({userAgent:ua,maxTouchPoints:5}),'pad');assert.equal(kindOf({userAgent:ua,maxTouchPoints:0}),'desk');assert.equal(kindOf({userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 17) Mobile/15'}),'phone');assert.equal(kindOf({}),'desk');
  console.log('One small record without names, '+bytes+' bytes, nothing foreign in it OK');
}

// ---- What the game does: asks once, tells after a lesson, falls back to this browser
{
  let time=1000,jobs=[],asked=[],answer={ok:true,json:async()=>({rules:{grade:3,on:false},code:true})},applied=[],kept='';
  const study={history:()=>makePupil({book:{read:()=>null,write(){}},sheet:{read:()=>null,write(){}}}).history(),apply:v=>applied.push(v)};
  const make=site=>parentLink({study,site,ask:async(...a)=>{asked.push(a);if(answer instanceof Error)throw answer;return answer},now:()=>time,later:(fn,s)=>jobs.push([time+s,fn]),mark:{read:()=>kept,write:v=>{kept=v}},nav:{}});
  let link=make(true);assert.match(kept,/^[0-9a-f]{8}$/);const id=kept;assert.equal(make(true).id,id,'The same browser keeps its number');
  assert.equal(await link.start(),true);assert.deepEqual(applied,[{grade:3,on:false}]);assert.equal(asked.length,1);assert.equal(asked[0][1].method,undefined);
  await link.ended();await link.ended();await link.ended();assert.equal(asked.length,2,'Three lessons in a row, one letter at once');assert.equal(jobs.length,1,'and one later for the rest');
  time+=120;jobs.shift()[1]();assert.equal(asked.length,3);const sent=JSON.parse(asked[2][1].body);assert.deepEqual(Object.keys(sent),['work']);assert.equal(sent.work.id,id);
  answer=Error('no net');assert.equal(await make(true).start(),false);
  answer={ok:false,status:503};assert.equal(await make(true).start(),false);answer={ok:true,json:async()=>({rules:null})};assert.equal(await make(true).start(),false);
  answer={ok:true,json:async()=>{throw Error('no json')}};assert.equal(await make(true).start(),false);
  assert.equal(applied.length,1,'Without an answer the settings of this browser hold');
  asked=[];link=make(false);assert.equal(await link.start(),false);link.ended();assert.equal(asked.length,0,'At home nobody is asked');
  console.log('The game asks once and tells rarely, and does without OK');
}

// ---- The base
if(!process.env.PATH.split(':').some(d=>existsSync(d+'/redis-server'))){console.log('SKIP: no redis-server, the base was not tried');process.exit(0)}
const probe=createServer();probe.listen(0,'127.0.0.1');await once(probe,'listening');const {port}=probe.address();await new Promise(r=>probe.close(r));
const child=spawn('redis-server',['--port',String(port),'--bind','127.0.0.1','--dir',tmpdir(),'--save','','--appendonly','no'],{env:{PATH:process.env.PATH},stdio:['ignore','pipe','ignore']});
let db;const printed=[],real={log:console.log,error:console.error,warn:console.warn};
try{
  await new Promise((done,fail)=>{const t=setTimeout(()=>fail(Error('Redis did not start')),5000);child.once('exit',()=>fail(Error('Redis ended')));child.stdout.on('data',c=>{if(/ready to accept connections/i.test(String(c))){clearTimeout(t);done()}})});
  process.env.FAMILY_PASSWORD=secret;process.env.REDIS_URL='redis://127.0.0.1:'+port;db=new Redis(process.env.REDIS_URL,{retryStrategy:()=>null});
  host.cookie=await cookieOf(secret);const guest=await cookieOf(secret,seconds()+3600);
  for(const k in real)console[k]=(...a)=>printed.push(a.join(' '));

  // The door of the family first, everything else after it.
  for(const cookie of ['','__Host-family=v1.9999999999.'+'0'.repeat(64),await cookieOf('другой-выдуманный-ключ')])for(const body of [undefined,{enter:'0000'},{code:'1111'},{work:{id:'0a1b2c3d'}}])assert.equal((await ask(body,{cookie})).status,401);
  assert.equal((await ask({enter:'0000'},{Origin:'https://evil.example.test'})).status,403);
  assert.equal((await ask({enter:'0000'},{'Content-Type':'text/plain'})).status,415);
  assert.equal((await ask(undefined,{},'/api/parent?code=1234')).status,404,'A code never stands in an address');
  assert.equal((await api.fetch(new Request(origin+'/api/parent',{method:'DELETE',headers:{cookie:host.cookie}}))).status,405);
  assert.equal(await db.exists(book),0,'Nobody has written anything');

  // Before the first code: the game gets nothing and goes on, a guest for a day may not claim the page.
  assert.deepEqual(await (await ask()).json(),{rules:null,code:false});
  assert.equal((await ask({enter:'2580'})).status,409);
  for(const code of ['123','12345','12a4',1234,null,'١٢٣٤'])assert.equal((await ask({code})).status,400);
  let r=await ask({code:'2580'},{cookie:guest});assert.equal(r.status,403);assert.deepEqual(await r.json(),{why:'password'});
  r=await ask({code:'2580'});assert.equal(r.status,200);assert.match(r.headers.get('cache-control'),/no-store/);
  let {pass,rules,work}=await r.json();assert.equal(rules,null);assert.deepEqual(work,[]);
  assert.equal((await ask({code:'1111'})).status,409,'The first code cannot be replaced without the old one');

  // How it lies there: salted, slow, and never twice the same.
  const hidden=await db.hget(book,'code');assert.match(hidden,/^v1\.[0-9a-f]{32}\.[0-9a-f]{64}$/);assert(!hidden.split('.').includes('2580'));
  assert.notEqual(await hideCode('2580'),await hideCode('2580'));let t=performance.now();assert(await matchesCode('2580',hidden));t=performance.now()-t;assert(t>15,'Too fast to be slow: '+t+' ms');
  for(const bad of [null,'','2580','v1..','v1.'+'0'.repeat(32)+'.'+'0'.repeat(64)])assert.equal(await matchesCode('2580',bad),false);

  // Settings: only with the pass, only what is allowed, one record.
  const wish={...clean(defaults),grade:3,sums:7,trials:1,most:0,games:{bike:30,worm:0},topics:{...clean(defaults).topics,times2:'on',plus:'off'}};
  for(const bad of ['',null,pass.replace(/.$/,c=>c==='0'?'1':'0'),(seconds()+9999)+pass.slice(10),await parentPass('другой-выдуманный-ключ',hidden),await parentPass(secret,await hideCode('2580'))]){r=await ask({pass:bad,rules:wish});assert.equal(r.status,403);assert.deepEqual(await r.json(),{why:'pass'})}
  assert.equal((await ask({pass,rules:{...wish,sums:900,alien:'<script>',games:{bike:30,worm:0,alien:1}}})).status,204);
  let got=(await (await ask()).json()).rules;assert.deepEqual(got,clean({...wish,sums:20}));assert(!/alien|script/.test(await db.hget(book,'rules')));
  assert.equal((await ask({pass,rules:wish})).status,204);assert.deepEqual((await (await ask()).json()).rules,clean(wish));
  const sheet={v:null},player=makePupil({book:{read:()=>null,write(){}},sheet:{read:()=>sheet.v,write:v=>{sheet.v=v}}});player.apply((await (await ask()).json()).rules);
  assert.equal(player.deal().length,7);assert(player.open('times2')&&!player.open('plus'),'The game plays by them');

  // What the game asks at its start costs the base one command, and the client adds none of its own.
  const seen=[],watch=await db.monitor();watch.on('monitor',(_t,args)=>seen.push(args[0].toLowerCase()));await db.ping();
  const count=async f=>{await db.ping();await new Promise(r=>setTimeout(r,40));seen.length=0;await f();await db.ping();await new Promise(r=>setTimeout(r,40));return seen.filter(c=>c!=='ping')};
  assert.deepEqual(await count(()=>ask()),['hmget']);
  const w={id:'0a1b2c3d',kind:'pad',at:5,sets:3,perfect:1,runs:[2,4],topics:{plus:[14,1,0,'1111011111',20000]},misses:[['plus','32 + 5 = □','82','37',20000]]};
  assert.deepEqual((await count(()=>ask({work:w}))).filter(c=>!['hexists','hgetall','hdel','hset'].includes(c)),['eval'],'A lesson: one letter');
  watch.disconnect();

  // Notebooks: each browser one, its new one takes the place of the old, never more than twelve.
  assert.equal((await ask({work:{...w,sets:4}})).status,204);assert.equal((await db.hkeys(book)).filter(k=>k.startsWith('w:')).length,1);
  assert.equal((await ask({work:{...w,id:'99999999'}},{cookie:guest})).status,204);assert.equal(await db.hexists(book,'w:99999999'),0,'The sums of a guest are not kept');
  for(const bad of [{},null,{id:'x'},[w]])assert.equal((await ask({work:bad})).status,400);
  assert.equal((await ask({work:{...w,junk:'x'.repeat(9000)}})).status,413);
  await db.hset(book,'w:0a1b2c3d',JSON.stringify({...w,at:7}));
  for(let i=0;i<12;i++)assert.equal((await ask({work:{...w,id:'0000000'+i.toString(16)}})).status,204);
  const names=(await db.hkeys(book)).filter(k=>k.startsWith('w:'));assert.equal(names.length,12);assert(!names.includes('w:0a1b2c3d'),'The oldest made room');
  assert.deepEqual((await (await ask()).json()).rules,clean(wish),'and nothing else did');
  r=await (await ask({enter:'2580'})).json();assert.equal(r.work.length,12);assert(Math.abs(r.work[0].at-seconds())<5,'The clock of the server counts');assert.deepEqual(r.rules,clean(wish));
  pass=r.pass;assert.equal((await ask({pass,forget:'00000003'})).status,204);assert.equal(await db.hexists(book,'w:00000003'),0);assert.equal((await ask({pass,forget:'rules'})).status,400);
  assert.equal((await ask({pass:'',forget:'00000004'})).status,403);

  // Attempts: five in an hour for the whole family, the right one clears them, the sixth is not even looked at.
  for(let i=4;i>=0;i--){r=await ask({enter:'000'+i});assert.equal(r.status,403);assert.deepEqual(await r.json(),{why:'code',left:i})}
  r=await ask({enter:'2580'},{'x-real-ip':'192.0.2.99'});assert.equal(r.status,429);assert(+r.headers.get('retry-after')>3500);
  assert(await db.ttl(book+':tries')>3500);
  // Forgotten: the password of the family opens it, a wrong one is counted as at the entrance.
  r=await ask({code:'1470',password:'не-тот-пароль-совсем'});assert.equal(r.status,403);assert.deepEqual(await r.json(),{why:'password'});
  r=await ask({code:'1470',password:secret});assert.equal(r.status,200);const fresh=(await r.json()).pass;
  assert.equal((await ask({pass,rules:wish})).status,403,'The old pass died with the old code');assert.equal((await ask({pass:fresh,rules:wish})).status,204);
  assert.equal((await ask({enter:'2580'})).status,403);assert.equal((await ask({enter:'1470'})).status,200,'and nobody has to wait any more');
  r=await ask({code:'3691',pass:fresh});assert.equal(r.status,200);assert.equal((await ask({enter:'3691'})).status,200);assert.equal((await ask({code:'0000',pass:fresh})).status,403);
  for(let i=0;i<7;i++)r=await ask({code:'1470',password:'мимо-мимо-мимо-'+i});assert.equal(r.status,429,'Eight wrong passwords in ten minutes');
  // A pass is good for an hour.
  const now=Date.now,later=(await db.hget(book,'code')),good=await parentPass(secret,later);assert(await matchesPass(good,secret,later));Date.now=()=>now()+3601000;try{assert.equal(await matchesPass(good,secret,later),false)}finally{Date.now=now}

  // Rubbish on the base, no base at all: a clear answer and no half page.
  await db.hset(book,'rules','{rubbish');assert.deepEqual((await (await ask()).json()).rules,clean(null));
  delete process.env.REDIS_URL;assert.equal((await ask()).status,503);process.env.REDIS_URL='redis://127.0.0.1:1';assert.equal((await ask()).status,503);assert.equal((await ask({enter:'3691'})).status,503);
  delete process.env.FAMILY_PASSWORD;assert.equal((await ask()).status,503);
  assert.deepEqual(printed,[],'Nothing is written into the journal');
}finally{for(const k in real)console[k]=real[k];if(db)db.disconnect();child.kill('SIGTERM')}
console.log('The code is hidden, counted and replaceable, the settings are one record, a start costs one command OK');

// ---- It is packed, and nobody without the login gets it
{
  const gate=readFileSync(new URL('../middleware.js',import.meta.url),'utf8'),list=gate.slice(gate.indexOf('const viewerPaths'),gate.indexOf(']);'));
  assert(!/parent/.test(list));const pack=readFileSync(new URL('../scripts/pack.py',import.meta.url),'utf8');for(const f of ['public/parent.html','public/parent.js','public/parent.css','api/parent.js','lib/base.js'])assert(pack.includes("'"+f+"'"),f);
  const html=readFileSync(new URL('../public/parent.html',import.meta.url),'utf8'),js=readFileSync(new URL('../src/parent.js',import.meta.url),'utf8');
  for(const id of js.match(/\$\('([\w-]+)'\)/g).map(m=>m.slice(3,-2)))assert(html.includes('id="'+id+'"')||js.includes("id:'"+id+"'"),id);
  assert.equal((js.match(/innerHTML=(?!'')/g)||[]).length,0,'Foreign texts never become a page');
}
console.log('Page and script fit, packed, not for viewers OK')
