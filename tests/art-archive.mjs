// Real API with a disposable local Redis. No real password, pictures or disk snapshot.
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {existsSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {createServer} from 'node:net';
import {makeArchive} from '../src/home/art-archive.js';
import {artPage,artSlots} from '../src/home/art-format.js';
import middleware from '../middleware.js';
import {sessionCookie,viewerCookie} from '../lib/access.js';
import api from '../api/art.js';
import {withBase} from '../lib/base.js';

const drawing=(id,n=12)=>({id,lines:[[0,0,11,48,n,29,50,960,720,100],[3,4,1,6,0,0,0]]});
const memory=()=>{
  const data=new Map(),cache=new Map();
  const storage={get length(){return data.size},getItem:k=>data.get(k)||null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k),key:i=>Array.from(data.keys())[i]};
  return {storage,cache:{async read(){return Array.from(cache.values())},async write(v){cache.set(v.id,v);return true},close(){}}}
};
const one=drawing('one'),two=drawing('two');
assert.deepEqual(artPage({...one,who:'ignored'}),one);
for(const v of [null,{},drawing('a b'),drawing('!'),drawing('a'.repeat(49)),drawing('a',961),drawing('a',-1),drawing('a',2.5),{id:'a',lines:Array(1001).fill(one.lines[0])}])assert.equal(artPage(v),null);
{
  const device=memory(),p=makeArchive({...device,request:()=>assert.fail('private page sent')});
  assert.equal(await p.publish(42,[12]),false);assert.equal(await p.snapshot(42),null);
  const mutable=drawing('one');
  assert(p.draft(mutable));assert(p.save(mutable));mutable.lines[0][4]=999;
  assert(p.pin('frame',one.id));assert(!p.pin('other',one.id));assert(!p.pin('fridge','missing'));
  assert(!p.save(drawing('one',17)));assert(await p.flush());p.close();
  const next=makeArchive(device);
  assert(await next.load());assert.equal(next.status(),'local');assert.deepEqual(next.items(),[one]);
  assert.deepEqual(next.pins(),{frame:'one'});assert.deepEqual(next.resume(),one);
  assert(next.draft(null));assert.equal(next.resume(),null);next.close()
}
{
  // Both a localStorage quota error and an offline save. On reload the
  // original must be uploaded once, even with an older failed request ahead.
  const device=memory(),received=[];
  device.storage.setItem=()=>{throw Error('quota')};
  const off=makeArchive({...device,shared:true,request:async()=>{throw Error('offline')}});
  assert(off.save(one));assert.equal(await off.flush(),false);
  assert(off.save(two));assert.equal(await off.flush(),false);assert.equal(off.status(),'local');off.close();
  const reopen=()=>makeArchive({...device,shared:true,request:async body=>{
    if(body){received.push(body.save);return null}
    return {ids:received.map(p=>p.id),pins:{}}
  }});
  const on=reopen();assert(await on.load());assert.deepEqual(received,[one,two]);assert.equal(on.status(),'saved');on.close();
  const last=reopen();assert(await last.load());assert.deepEqual(received,[one,two]);last.close()
}
if(!process.env.PATH.split(':').some(d=>existsSync(d+'/redis-server'))){console.log('SKIP: no redis-server');process.exit(0)}
const probe=createServer();probe.listen(0,'127.0.0.1');await once(probe,'listening');const {port}=probe.address();await new Promise(r=>probe.close(r));
const redis=spawn('redis-server',['--port',String(port),'--bind','127.0.0.1','--dir',tmpdir(),'--save','','--appendonly','no'],{env:{PATH:process.env.PATH},stdio:['ignore','pipe','ignore']});
try{
  await new Promise((resolve,reject)=>{
    const timer=setTimeout(()=>reject(Error('No local base')),5000);
    redis.stdout.on('data',c=>{if(/ready to accept connections/i.test(String(c))){clearTimeout(timer);resolve()}})
  });
  const secret='выдумано-для-проверки-альбома',origin='https://example.test';
  process.env.FAMILY_PASSWORD=secret;
  process.env.REDIS_URL='redis://127.0.0.1:'+port;
  const family=(await sessionCookie(secret)).split(';')[0],guest=(await sessionCookie(secret,Math.floor(Date.now()/1000)+3000)).split(';')[0];
  const viewer=(await viewerCookie(secret,'1'.repeat(32))).split(';')[0];
  const req=(body,cookie=family,headers={},path='/api/art')=>new Request(origin+path,{method:body?'POST':'GET',
    headers:{cookie,origin,'Content-Type':'application/json',...headers},body:body?JSON.stringify(body):undefined});
  for(const run of [middleware,api.fetch]){
    for(const body of [undefined,{save:one},{read:['one']},{pin:{slot:'frame',id:'one',from:''}},{snapshot:42},{publish:{tag:42,words:[12]}}]){
      for(const cookie of ['',viewer])assert.equal((await run(req(body,cookie))).status,401);
      assert.equal((await run(req(body,guest))).status,403)
    }
    assert.equal((await run(req({save:one},family,{origin:'https://foreign.example.test'}))).status,403);
    assert.equal((await run(req({save:one},family,{'Content-Type':'text/plain'}))).status,415)
  }
  for(const cookie of [family,guest,viewer]){
    const r=await middleware(req(null,cookie,{},'/api/home'));
    assert.equal(r.headers.has('x-lili-art'),cookie===family)
  }
  process.env.VERCEL_ENV='preview';process.env.FAMILY_TRIAL='open';
  for(const run of [middleware,api.fetch])assert.equal((await run(req())).status,404);
  delete process.env.FAMILY_TRIAL;delete process.env.VERCEL_ENV;
  const call=async body=>{
    const r=await api.fetch(req(body));
    assert.match(r.headers.get('cache-control'),/no-store/);
    if(!r.ok)throw Object.assign(Error('Cannot sync'),{status:r.status});
    return r.status===204?null:r.json()
  };
  const status=async body=>(await api.fetch(req(body))).status;
  assert.deepEqual(await call(),{ids:[],pins:{}});
  for(const body of [{save:drawing('bad',1000)},{save:{id:'a',lines:[]}},{read:Array(7).fill('a')},{pin:{slot:'bad',id:'one',from:''}}])assert.equal(await status(body),400);
  assert.equal(await status({pin:{slot:'shirt',id:'missing',from:''}}),404);
  const testDevice=()=>Object.assign(memory(),{shared:true,request:call});
  const left=testDevice(),right=testDevice();
  const a=makeArchive(left),b=makeArchive(right);
  // Even a maximum roll is one expiring key outside the index. No draft, pin
  // or saved artwork is created. A new sheet immediately replaces the old one.
  const large=Array(26000).fill(90000000);
  large[0]=-12008;
  for(const tag of [0,1.25,'1',1000000]){
    assert.equal(await status({publish:{tag,words:[]}}),400);
    assert.equal(await status({snapshot:tag}),400)
  }
  for(const words of [[-12009],[90000001],[1.1],[null],['1'],large.concat(0)]){
    assert(!await a.publish(42,words));
    assert.equal(await status({publish:{tag:42,words}}),400)
  }
  assert(await a.publish(42,large));
  assert.deepEqual(await b.snapshot(42),large);
  assert.deepEqual(await call(),{ids:[],pins:{}});
  assert.equal(a.items().length,0);assert.equal(a.resume(),null);
  assert(await b.publish(999999,[10,55,0]));assert.equal(await a.snapshot(42),null);
  assert.deepEqual(await a.snapshot(999999),[10,55,0]);
  await withBase(async db=>{
    const key='family:{art}:live:v1';
    assert.equal(await db.dbsize(),1);
    const ttl=await db.ttl(key);assert(ttl>0&&ttl<=90);
    await db.expire(key,0)
  });
  assert.equal(await b.snapshot(999999),null);
  assert(a.save(one));assert(a.pin('frame','one'));assert(await a.flush());
  assert(await b.load());assert.deepEqual(b.items(),[one]);assert.equal(b.pins().frame,'one');
  assert.equal(await status({save:one}),204);assert.equal(await status({save:drawing('one',17)}),409);
  assert(b.save(two));assert(b.pin('frame','two'));assert(await b.flush());
  assert(a.pin('frame',''));assert(!await a.flush());assert.equal(a.status(),'conflict');
  assert.equal(a.pins().frame,'two');assert.deepEqual(a.items(),[two,one]);
  assert(a.pin('frame',''));assert(await a.flush());assert(await b.load());assert.deepEqual(b.pins(),{});
  a.close();b.close();
  // An offline save and placement must survive a tab being discarded before reconnection.
  const third=drawing('three');
  let offline=true;
  const device=Object.assign(testDevice(),{request(body){if(offline)throw Error('offline');return call(body)}});
  const c=makeArchive(device);
  assert(!await c.publish(9,[9]));assert.equal(await c.snapshot(9),null);
  c.save(third);c.pin('rug',third.id);c.draft(two);
  assert(!await c.load());assert.equal(c.status(),'local');c.close();
  const d=makeArchive(device);assert.deepEqual(d.items(),[third]);assert.deepEqual(d.resume(),two);
  const stranger=makeArchive({storage:device.storage,cache:memory().cache,shared:false});await stranger.load();
  assert.equal(stranger.resume(),null);assert.deepEqual(stranger.items(),[]);stranger.close();
  offline=false;assert(await d.load());assert.equal(d.status(),'saved');assert.deepEqual(d.items(),[third,two,one]);
  assert.deepEqual((await call()).pins,{rug:third.id});
  assert.equal(await d.snapshot(9),null,'offline projections never upload later');
  for(const s of artSlots)assert(d.pin(s,third.id));
  assert(await d.flush());assert.equal(Object.keys((await call()).pins).length,artSlots.length);d.close();
  const big={id:'x'.repeat(48),lines:Array.from({length:1000},()=>[3,4,11,48,...Array(20).fill([960,720,100]).flat()])};
  assert(JSON.stringify(big).length>240000);assert.equal(await status({save:big}),204);
  assert.deepEqual(await call({read:[big.id]}),[big]);big.lines[0].push(0,0,0);
  assert.equal(await status({save:big}),400);assert.equal(await status({read:['x'.repeat(270001)]}),413);
  console.log('PASS · private album, drafts, offline recovery, three devices, 90s live copy, stale frames and 20000 points')
}finally{redis.kill('SIGTERM');await once(redis,'exit')}
