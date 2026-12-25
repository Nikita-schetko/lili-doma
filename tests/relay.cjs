const assert = require('node:assert/strict');
const {spawn,spawnSync} = require('node:child_process');
const {randomBytes} = require('node:crypto');
const {once} = require('node:events');
const {mkdtempSync,rmSync} = require('node:fs');
const {createServer} = require('node:net');
const {tmpdir} = require('node:os');
const {join} = require('node:path');
const WebSocket = require('ws');

const children = new Set(), clients = new Set();
const key = () => randomBytes(16).toString('hex');
const move = {t:'move',x:3.12,y:.018,z:-2.19,h:1.35,s:.88,a:0,v:12,r:2,n:5,ms:39002,p:0,b:0};
const extended = {...move,g:1,d:20000,u:17000,i:100,k:1000};
const fresh = {...move,g:0,d:0,u:0,i:0,k:0};
// Do not pass deployment secrets, a developer's Redis URL or Node preloads
// to any process in this test.
const env = {PATH:process.env.PATH};
if (process.env.SystemRoot) env.SystemRoot = process.env.SystemRoot;
let redisDir,session;
const testPassword=key();

function deadline(promise, label, ms=6000) {
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error('Timed out waiting for '+label)),ms);
  });
  return Promise.race([promise,timeout]).finally(() => clearTimeout(timer));
}

function start(command,args,options,ready) {
  const child = spawn(command,args,{...options,stdio:['ignore','pipe','inherit']});
  children.add(child);
  return deadline(new Promise((resolve,reject) => {
    child.once('error',reject);
    child.once('exit',() => {
      children.delete(child);
      reject(new Error('Server exited before startup'));
    });
    child.stdout.on('data',chunk => {
      const match=ready.exec(String(chunk));
      if (match) resolve({child,origin:match[1]});
    });
  }),command);
}

function app(redis='',vercel='') {
  return start(process.execPath,['server.mjs'],{
    cwd:join(__dirname,'..'),
    env:{...env,HOST:'127.0.0.1',PORT:'0',REDIS_URL:redis,VERCEL:vercel,FAMILY_PASSWORD:testPassword}
  },/Listening on (http:\/\/127\.0\.0\.1:\d+)/);
}

// A disposable loopback Redis, never the developer's configured database.
async function redis(port) {
  if (!port) {
    const reserve = createServer();
    reserve.listen(0,'127.0.0.1');
    await once(reserve,'listening');
    port=reserve.address().port;
    await new Promise(resolve => reserve.close(resolve));
  }
  redisDir ??= mkdtempSync(join(tmpdir(),'lili-relay-'));
  const {child} = await start('redis-server',[
    '--bind','127.0.0.1','--port',String(port),'--save','','--appendonly','no',
    '--daemonize','no','--protected-mode','yes','--loglevel','notice'
  ],{cwd:redisDir,env},/ready to accept connections/i);
  return {child,port,url:'redis://127.0.0.1:'+port};
}

function socket(app,origin=app.origin,headers={},path='/api/duo') {
  headers={cookie:session,...headers};
  const ws=new WebSocket(app.origin.replace('http:','ws:')+path,{origin,headers});
  clients.add(ws);
  ws.on('error',()=>{});
  const queue=[];
  ws.on('message',buf => queue.push(JSON.parse(buf.toString())));
  const closed=new Promise(resolve => ws.once('close',code => {
    clients.delete(ws);
    resolve(code);
  }));
  return {
    ws,closed,queue,
    send:obj=>ws.send(JSON.stringify(obj)),
    async expect(expected,timeout) {
      if (!queue.length) await deadline(once(ws,'message'),'message '+expected.t,timeout);
      assert.deepEqual(queue.shift(),expected);
    }
  };
}

async function seat(app,room,role,peer=key()) {
  const c=socket(app);
  await deadline(once(c.ws,'open'),'socket');
  c.send({t:'join',room,role,peer});
  return c;
}

const watch=(room,role,peer=key(),mode='hide',visible=1)=>({t:'hall',room,role,peer,mode,visible});
const summary=(cat,dog,mode='hide',mine=0)=>({t:'hall',cat,dog,mine,mode});
async function observer(app,entry,expected){
  const c=socket(app);
  await deadline(once(c.ws,'open'),'hall connection');
  c.send(entry);
  await c.expect(expected);
  return c;
}

async function hall(a,b){
  const room=key(), cp=key(), dp=key();
  const cat=watch(room,'cat',cp,'race'),dog=watch(room,'dog',dp);
  const host=await observer(a,cat,summary('here','gone','race'));
  const tab=await observer(b,{...cat,visible:0},summary('here','gone','race'));
  const guest=await observer(b,dog,summary('menu','here','race'));
  const other=await observer(a,watch(key(),'dog'),summary('gone','here'));
  other.ws.close();
  // The most recent selection survives closing the menu, even while a
  // second tab belonging to the same player is still open but hidden.
  host.send({...cat,visible:0,mode:'walk'});
  await host.expect(summary('here','menu','walk'));
  await guest.expect(summary('away','here','walk'),4200); // periodic update, no request
  host.ws.close();tab.ws.close();
  await Promise.all([host.closed,tab.closed]);
  await guest.expect(summary('gone','here','walk'),4200);

  const joined=await seat(a,room,'cat',cp);
  await joined.expect({t:'waiting'});
  const me=await observer(b,{...cat,mode:'walk'},summary('ready','menu','walk',1));
  const stranger=await observer(a,watch(room,'cat'),summary('ready','menu','walk'));
  const pair=await seat(b,room,'dog',dp);
  await joined.expect({t:'paired'});
  await pair.expect({t:'paired'});
  guest.send({...dog,visible:0});
  await guest.expect(summary('play','play','walk',1));
  me.send({...cat,visible:0,mode:'walk'});
  await me.expect(summary('play','play','walk',1));
  joined.send(fresh);
  await pair.expect(fresh);
  stranger.send(watch(room,'cat',cp));
  assert.equal(await deadline(stranger.closed,'observer identity change'),1008);
  guest.ws.close();me.ws.close();
  await Promise.all([guest.closed,me.closed]);
  pair.send(fresh);
  await joined.expect(fresh); // menu close cannot release or replace a seat
  joined.ws.close();pair.ws.close();
  await Promise.all([joined.closed,pair.closed]);
}

// «Кто играет?» only looks in: he hears who is there, and nobody hears of him.
async function onlooker(a,b){
  const room=key(), cp=key(), host=await observer(a,watch(room,'cat',cp,'race'),summary('here','gone','race'));
  const look=watch(room,'dog',key(),'walk',0), eye=await observer(b,look,summary('menu','here','race'));
  await host.expect(summary('here','gone','race'),4200);
  host.ws.close();await host.closed;
  const cat=await seat(a,room,'cat',cp);
  await cat.expect({t:'waiting'});
  await eye.expect(summary('ready','here','race'),4200);
  // My own place, left a moment ago, is none that waits for me.
  const own=await observer(b,{...look,peer:cp},summary('gone','here','race'));
  own.ws.close();
  const dog=await seat(b,room,'dog');
  await Promise.all([cat,dog].map(c=>c.expect({t:'paired'})));
  await eye.expect(summary('play','play','race'),4200);
  cat.ws.close();await cat.closed;
  await dog.expect({t:'waiting'});
  await eye.expect(summary('gone','ready','race'),4200);
  assert.deepEqual([...cat.queue,...dog.queue],[]);
  eye.ws.close();dog.ws.close();
}

async function hallLimits(app){
  const entry=watch(key(),'cat');
  for(const edit of [{mode:'other'},{visible:false},{visible:2},{room:'bad'},
    {peer:123},{role:'host'},{mode:undefined},{extra:'x'}]){
    const c=socket(app);
    await deadline(once(c.ws,'open'),'bad menu socket');
    c.send({...entry,...edit});
    assert.equal(await deadline(c.closed,'bad menu frame'),1008);
  }
  for(const edit of [{room:key()},{role:'dog'},{peer:key()},{t:'join'},{visible:'0'}]){
    const c=await observer(app,entry,summary('here','gone'));
    c.send({...entry,...edit});
    assert.equal(await deadline(c.closed,'changed menu identity'),1008);
  }
  const fast=await observer(app,entry,summary('here','gone'));
  for(let i=0;i<9;i++)fast.send({...entry,visible:i%2});
  assert.equal(await deadline(fast.closed,'menu rate limit'),1008);
  const big=await observer(app,entry,summary('here','gone'));
  big.ws.send(JSON.stringify(entry).padEnd(513));
  assert.equal(await deadline(big.closed,'oversized menu frame'),1009);
}

const watching=(cat,dog)=>({t:'watching',cat,dog});
const frame=(role,move)=>({t:'frame',role,move});

async function screen(app,room,cat,dog,cookie=session) {
  const c=socket(app,app.origin,{cookie});
  await deadline(once(c.ws,'open'),'spectator');
  c.send({t:'spectate',room});
  await c.expect(watching(cat,dog));
  return c;
}

async function rejectedPacket(app,packet,cookie=session) {
  const c=socket(app,app.origin,{cookie});
  await deadline(once(c.ws,'open'),'invalid packet');
  c.send(packet);
  assert.equal(await deadline(c.closed,'rejected packet'),1008);
  assert.deepEqual(c.queue,[]);
}

async function viewerAccess(app) {
  const {viewerCookie}=await import('../lib/access.js');
  const room=key(), cookie=(await viewerCookie(testPassword,room)).split(';')[0];
  const entry={t:'spectate',room};
  const observer=await screen(app,room,0,0,cookie);
  for(const packet of [{...entry,room:key()},watch(room,'dog'),fresh,
      {t:'join',role:'dog',room,peer:key()},{t:'join',role:'dog',room,peer:key(),take:1}]) {
    await rejectedPacket(app,packet,cookie);
  }
  const bad=socket(app,app.origin,{cookie:cookie.slice(0,-1)+(cookie.endsWith('0')?'1':'0')});
  await assert.rejects(deadline(once(bad.ws,'open'),'invalid viewer login'),/401/);
  const dog=await seat(app,room,'dog');
  await dog.expect({t:'waiting'});
  await observer.expect(watching(0,1));
  dog.send(move);
  await observer.expect(frame('dog',move));
  observer.send({t:'join',room,role:'dog',peer:key(),take:1});
  assert.equal(await deadline(observer.closed,'viewer cannot take Lili'),1008);
  const second=await seat(app,room,'dog');
  await second.expect({t:'full'});
  dog.ws.close();
}

async function spectators(a,b,third) {
  const room=key(),entry={t:'spectate',room}, owner=key();
  for(const packet of [{...entry,role:'cat'}, {...entry,peer:key()}, {...entry,room:'bad'},
      {...entry,room:[key()]},{...entry,take:1},{t:'join',role:'cat',room,peer:key(),take:1},
      {t:'join',role:'dog',room,peer:key(),take:0},{...watch(room,'dog'),take:1}]) {
    await rejectedPacket(third,packet);
  }
  const guest=await screen(third,room,0,0);
  const other=await screen(a,key(),0,0);
  const cat=await seat(a,room,'cat');
  await cat.expect({t:'waiting'});
  await guest.expect(watching(1,0));
  const dog=await seat(b,room,'dog',owner);
  await cat.expect({t:'paired'});
  await dog.expect({t:'paired'});
  await guest.expect(watching(1,1));
  const local=await screen(a,room,1,1);
  const duplicate=await screen(third,room,1,1);
  const action={...fresh,c:1,n:0,ms:60000,toy:[3,2,5,53,1,2],wash:[6,11,2,0],jet:[264,358],soap:[1,781],nook:[1102,7,13],j:79,paper:[2,1345,0],foam:[7,326,91]};
  cat.send(action);await dog.expect(action);
  dog.send(move);await cat.expect(move);
  for(const c of [guest,local,duplicate]){
    await c.expect(frame('cat',action));
    await c.expect(frame('dog',move));
  }
  duplicate.send(move);
  assert.equal(await deadline(duplicate.closed,'read-only stream'),1008);
  assert.equal(cat.queue.length,0);
  assert.equal(other.queue.length,0);
  local.ws.close();
  await local.closed;
  const fake=await seat(b,room,'dog');
  await fake.expect({t:'full'});
  // Two explicit requests in a race. Only the last one may keep the seat.
  async function take(app) {
    const c=socket(app);
    await deadline(once(c.ws,'open'),'take seat');
    c.identity=key();
    c.send({t:'join',role:'dog',room,peer:c.identity,take:1});
    await c.expect({t:'paired'});
    return c;
  }
  const contenders=await Promise.all([take(a),take(b)]);
  await dog.expect({t:'full'});
  await cat.expect({t:'paired'});
  await cat.expect({t:'paired'});
  const loser=await deadline(Promise.race(contenders.map(c=>c.closed.then(()=>c))),'two concurrent requests');
  await loser.expect({t:'full'});
  const winner=contenders.find(c=>c!==loser);
  for(const stale of [owner,loser.identity]) {
    const reconnect=await seat(a,room,'dog',stale);
    await reconnect.expect({t:'full'});
  }
  winner.send(fresh);
  await cat.expect(fresh);
  await guest.expect(frame('dog',fresh));
  assert.equal(other.queue.length,0);
  await guest.expect(watching(1,1),7100); // heartbeat, stable pair
  await other.expect(watching(0,0));
  winner.ws.close();
  await cat.expect({t:'waiting'});
  await guest.expect(watching(1,0));
  cat.ws.close();
  await guest.expect(watching(0,0));
  other.ws.close();guest.ws.close();
  await Promise.all([other.closed,guest.closed]);
}

async function cleanAudience(a,b,url) {
  // Inspect only this disposable Redis. A passive subscriber must not
  // receive traffic after the last real viewing socket leaves.
  const Redis=require('ioredis');
  const {createHash}=require('node:crypto');
  const room=key(), prefix='lili:duo:v1:';
  const channel=prefix+'watch:'+createHash('sha256').update(room).digest('hex');
  const keyName=prefix+'{'+room+'}:watch';
  const db=new Redis(url), probe=db.duplicate();
  try {
    const cat=await seat(a,room,'cat'), dog=await seat(a,room,'dog');
    await cat.expect({t:'waiting'});await cat.expect({t:'paired'});await dog.expect({t:'paired'});
    const first=await screen(b,room,1,1),second=await screen(b,room,1,1);
    assert.equal(await db.zcard(keyName),1);
    assert.equal((await db.pubsub('NUMSUB',channel))[1],1);
    first.ws.close();await first.closed;
    dog.send(fresh);await cat.expect(fresh);await second.expect(frame('dog',fresh));
    second.ws.close();await second.closed;
    for(let i=0;i<60&&await db.exists(keyName);i++)await new Promise(resolve=>setTimeout(resolve,20));
    assert.equal(await db.exists(keyName),0);
    assert.equal((await db.pubsub('NUMSUB',channel))[1],0);
    const extra=[];
    probe.on('message',(_,packet)=>extra.push(packet));
    await probe.subscribe(channel);
    cat.send(move);await dog.expect(move);
    await new Promise(resolve=>setTimeout(resolve,90));
    assert.deepEqual(extra,[]);
    cat.ws.close();dog.ws.close();
  } finally {probe.disconnect();db.disconnect()}
}

async function protocol(a,b) {
  const room=key(), identity=key();
  const cat=await seat(a,room,'cat',identity);
  await cat.expect({t:'waiting'});
  const busy=await seat(b,room,'cat');
  await busy.expect({t:'full'});
  const dog=await seat(b,room,'dog');
  await Promise.all([cat.expect({t:'paired'}),dog.expect({t:'paired'})]);
  const elsewhere=await seat(a,key(),'dog');
  await elsewhere.expect({t:'waiting'});
  cat.send(move);
  await dog.expect(move);
  const reply={...move,p:1,b:1,a:1,v:17};
  dog.send(reply);
  await cat.expect(reply);

  const play={...fresh,j:167,paper:[3,1845,0],foam:[2,3760,21]};
  cat.send(play);await dog.expect(play);
  const falling={...fresh,a:1,j:-318};
  dog.send(falling);await cat.expect(falling);
  cat.ws.send(JSON.stringify(extended).padEnd(512));
  await dog.expect(extended);
  dog.send(fresh);
  await cat.expect(fresh);
  assert.equal(elsewhere.queue.length,0);

  const replacement=await seat(b,room,'cat',identity);
  await replacement.expect({t:'paired'});
  await cat.expect({t:'full'});
  await deadline(cat.closed,'replaced connection');
  await dog.expect({t:'paired'});
  const stillBusy=await seat(a,room,'cat');
  await stillBusy.expect({t:'full'});
  dog.send(reply);
  await replacement.expect(reply);
  replacement.send({...extended,comment:'unexpected'});
  assert.equal(await deadline(replacement.closed,'invalid move'),1008);
  await dog.expect({t:'waiting'});

  const next=await seat(a,room,'cat',identity);
  await Promise.all([next.expect({t:'paired'}),dog.expect({t:'paired'})]);
  dog.ws.close();
  await next.expect({t:'waiting'});
  next.ws.close();
  elsewhere.ws.close();
}

async function origins(local) {
  const https = local.origin.replace('http:','https:');
  const rejected=[
    socket(local,'https://cross-origin.invalid'),
    socket(local,null), socket(local,'null'), socket(local,local.origin+'/'),
    socket(local,https,{'x-forwarded-proto':'https'}),
    socket(local,'http://localhost:'+new URL(local.origin).port),
    socket(local,local.origin,{},'/api/duo?room=private')
  ];
  await Promise.all(rejected.map(c =>
    assert.rejects(deadline(once(c.ws,'open'),'origin rejection'),/401|403/)));
  const edge = await app('','1');
  const tls={'x-forwarded-proto':'https'};
  const guest=socket(edge,edge.origin.replace('http:','https:'),{...tls,cookie:''});
  await assert.rejects(deadline(once(guest.ws,'open'),'family login required'),/401/);
  const downgrade=socket(edge,edge.origin,tls);
  await assert.rejects(deadline(once(downgrade.ws,'open'),'TLS origin rejection'),/403/);
  const enabled=socket(edge,edge.origin.replace('http:','https:'),tls);
  await enabled.expect({t:'offline'});
}

async function invalidMoves(local) {
  const walk={...fresh,c:1,n:0,ms:60000};
  const invalid=[{...fresh,nook:[1001,0,0]},...[null,[1001,0],[999,0,0],[33000,0,0],[1001,-1,0],[1001,60001,12],[1001,3,30],[1001,3,2],[1001.5,0,0],['1001',0,0]].map(nook=>({...walk,nook})),{...walk,soap:[1,3]},...[null,[0,1],[1,6001],[2],[1,-1]].map(soap=>({...walk,soap,wash:[3,2,2,0]})),{...walk,jet:[264,350]},{...walk,wash:[3,15,3,900],jet:[230,365]},
    ...[null,[265],[206,358],[264,377],[208.5,356],[222,342,1]].map(jet=>({...walk,wash:[2,0,2,0],jet})),
    {...fresh,wash:[2,0,2,0]},...[null,[1,0,1,0],[2,16,2,0],[2,0,3,0],[2,15,3,3001],[2,2,5,0],[2,1,1,20],[2,1,2]].map(wash=>({...walk,wash})),{...fresh,toy:[2,1,2,0,0,1]},...[null,[1,1,2,0,0,2],[2,4,1,50,1,1],[2,1,8,0,0,1],[3,2,6,100,1,2],
    [4,3,7,0,0,0],[4,2,5,60001,1,1],[3,1,4,20,8,1],[2,1,0,0,0,3],[2,1,0,0,0]].map(toy=>({...walk,toy})),{...fresh,j:-1},{...fresh,j:201},{...fresh,j:2.5},{...fresh,foam:[2,31000,0]},
    {...fresh,paper:[2,400,1]},{...fresh,foam:[2,318,128]},{...fresh,foam:null},{...move,s:'fast'}, {...move,a:2}, {...move,ms:-1}, {...move,v:.5},
    {...move,r:null}, {...move,g:1}, {...move,g:1,k:1}, {...move,g:1,d:0,u:0},
    {...move,g:1,d:0,u:0,k:40}, {...extended,unknown:0}, {...extended,i:undefined,spot:3}];
  for (const [field,limit] of Object.entries({g:1,d:20000,u:20000,i:100,k:1000})) {
    for (const value of [-1,limit+1,.5,'0']) invalid.push({...extended,[field]:value});
  }
  for(const packet of invalid) {
    const bad=await seat(local,key(),'dog');
    await bad.expect({t:'waiting'});
    bad.send(packet);
    assert.equal(await deadline(bad.closed,'invalid state'),1008);
  }
}

async function limit(local) {
  const room=key(), fast=await seat(local,room,'cat');
  await fast.expect({t:'waiting'});
  const partner=await seat(local,room,'dog');
  await fast.expect({t:'paired'});
  await partner.expect({t:'paired'});
  for(let i=0;i<35;i++) fast.send({...extended,v:i});
  for(let i=0;i<35;i++) await partner.expect({...extended,v:i});
  await new Promise(resolve=>setTimeout(resolve,1050));
  for(let i=0;i<36;i++) fast.send({...move,v:i});
  assert.equal(await deadline(fast.closed,'rate limit'),1008);
  for(let i=0;i<35;i++) await partner.expect({...move,v:i});
  await partner.expect({t:'waiting'});
  partner.ws.close();
}

async function competingJoins(a,b) {
  const room=key();
  const contenders=await Promise.all([seat(a,room,'dog'),seat(b,room,'dog')]);
  await Promise.all(contenders.map(async c=>{
    if (!c.queue.length) await deadline(once(c.ws,'message'),'claim result');
  }));
  const winner=contenders.find(c=>c.queue[0].t==='waiting');
  const loser=contenders.find(c=>c.queue[0].t==='full');
  assert.ok(winner && loser);
  await winner.expect({t:'waiting'});
  await loser.expect({t:'full'});
  await deadline(loser.closed,'losing socket release');
  const host=await seat(winner===contenders[0]?b:a,room,'cat');
  await Promise.all([host.expect({t:'paired'}),winner.expect({t:'paired'})]);
  host.send(extended);
  await winner.expect(extended);
  host.ws.close();
  winner.ws.close();
}

async function restart(store,a,b) {
  const room=key(), catId=key(), dogId=key();
  const cat=await seat(a,room,'cat',catId);
  await cat.expect({t:'waiting'});
  const dog=await seat(b,room,'dog',dogId);
  await Promise.all([cat.expect({t:'paired'}),dog.expect({t:'paired'})]);
  const guestView=await screen(b,room,1,1);
  const exit=once(store.child,'exit');
  store.child.kill();
  await deadline(exit,'Redis exit');
  for(const c of [cat,dog,guestView]) {
    assert.equal(await deadline(c.closed,'retryable disconnect'),1013);
    assert.equal(c.queue.length,0);
  }
  const down=await seat(a,room,'cat',catId);
  assert.equal(await deadline(down.closed,'unavailable Redis'),1013);
  await redis(store.port);
  const back=await seat(a,room,'cat',catId);
  await back.expect({t:'waiting'});
  const guest=await seat(b,room,'dog',dogId);
  await Promise.all([back.expect({t:'paired'}),guest.expect({t:'paired'})]);
  guest.send(extended);
  await back.expect(extended);
  const drain=once(a.child,'exit');
  a.child.kill('SIGTERM');
  assert.equal(await deadline(back.closed,'graceful close'),1012);
  await guest.expect({t:'waiting'},4500);
  await deadline(drain,'clean shutdown');
  guest.ws.close();
}

async function main() {
  const {sessionCookie}=await import('../lib/access.js');
  session=(await sessionCookie(testPassword)).split(';')[0];
  const local=await app();
  const home=await fetch(local.origin+'/');
  assert.equal(home.status,200);
  assert.match(home.headers.get('content-type'),/text\/html/);
  await home.text();
  assert.equal((await fetch(local.origin+'/server.mjs')).status,404);
  assert.equal((await fetch(local.origin+'/api/duo')).status,426);
  await origins(local);
  await protocol(local,local);
  await hallLimits(local);
  await Promise.all([hall(local,local),onlooker(local,local),spectators(local,local,local)]);
  console.log('PASS · read-only spectators, frame isolation, heartbeat and explicit dog handoff');
  console.log('PASS · private menu, presence priority, identity, visibility, mode and limits, an onlooker nobody sees');

  const invalid=await seat(local,'bad','dog');
  assert.equal(await deadline(invalid.closed,'invalid room'),1008);
  const binary=socket(local);
  await once(binary.ws,'open');
  binary.ws.send(Buffer.from('{}'));
  assert.equal(await deadline(binary.closed,'binary frame'),1003);
  await invalidMoves(local);
  const oversized=socket(local);
  await once(oversized.ws,'open');
  oversized.ws.send(JSON.stringify(extended).padEnd(513));
  assert.equal(await deadline(oversized.closed,'payload limit'),1009);
  await limit(local);
  const disabled=socket(await app('invalid-redis-config','1'));
  await disabled.expect({t:'offline'});
  console.log('PASS · local pairing, reconnect, origin, validation, limits and offline mode');

  if (spawnSync('redis-server',['--version'],{env}).status !== 0) {
    console.log('SKIP · redis-server unavailable');
    return;
  }
  const store=await redis();
  const [a,b]=await Promise.all([app(store.url,'1'),app(store.url,'1')]);
  await protocol(a,b);
  await competingJoins(a,b);
  const third=await app(store.url,'1');
  await Promise.all([hall(a,b),onlooker(a,b),spectators(a,b,third),viewerAccess(b)]);
  await cleanAudience(a,b,store.url);
  console.log('PASS · spectator with scoped cookie, cross-process frames, atomic handoff and final unsubscribe');
  console.log('PASS · menu across instances without claiming seats or receiving moves');
  console.log('PASS · Redis pairing, competing claims and reconnect across separate processes');

  // Simulate an instance disappearing without an orderly WebSocket close.
  const room=key(), cat=await seat(a,room,'cat');
  await cat.expect({t:'waiting'});
  const dog=await seat(b,room,'dog');
  await dog.expect({t:'paired'});
  await cat.expect({t:'paired'});
  const lobby=key();
  await observer(a,watch(lobby,'cat'),summary('here','gone'));
  const watcher=await observer(b,watch(lobby,'dog'),summary('menu','here'));
  a.child.kill('SIGKILL');
  await dog.expect({t:'waiting'},24000);
  assert.deepEqual(watcher.queue.at(-1),summary('gone','here'));
  watcher.ws.close();
  const fresh=await seat(b,room,'cat');
  await fresh.expect({t:'paired'});
  await dog.expect({t:'paired'});
  dog.ws.close();
  fresh.ws.close();
  console.log('PASS · expired lease and seat reuse');
  const next=await app(store.url,'1');
  await restart(store,next,b);
  console.log('PASS · Redis outage, same-peer recovery and graceful server shutdown');
}

main().catch(error => {
  console.error(error);
  process.exitCode=1;
}).finally(async () => {
  for (const ws of clients) ws.terminate();
  await Promise.all([...children].map(child => {
    const done=once(child,'exit');
    child.kill();
    return done;
  }));
  if (redisDir) rmSync(redisDir,{recursive:true,force:true});
});
