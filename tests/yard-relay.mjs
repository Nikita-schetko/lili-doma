// The shared yard for four: node tests/yard-relay.mjs. No browser and no existing
// database: it starts its own servers and a disposable Redis, about 40 seconds.
import assert from 'node:assert/strict';
import {spawn,spawnSync} from 'node:child_process';
import {createHash,randomBytes} from 'node:crypto';
import {once} from 'node:events';
import {mkdtemp,rm} from 'node:fs/promises';
import {createServer as tcp} from 'node:net';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {setTimeout as sleep} from 'node:timers/promises';
import {fileURLToPath} from 'node:url';
import Redis from 'ioredis';
import WebSocket from 'ws';
import {sessionCookie,viewerCookie} from '../lib/access.js';

const root = fileURLToPath(new URL('../',import.meta.url));
const key = () => randomBytes(16).toString('hex');
const password = key();
// Never hand deployment secrets or a developer's Redis URL to a process of this test.
const env = {PATH:process.env.PATH};
const children = new Set(), sockets = new Set();
const secrets = new Set(), printed = [];
const secret = () => { const k = key(); secrets.add(k); return k; };
const cookie = (await sessionCookie(password)).split(';')[0];
let directory;

function within(promise, label, ms=20000) {
  let timer;
  return Promise.race([promise,new Promise((_,reject) => {
    timer = setTimeout(() => reject(new Error('Timed out: '+label)),ms);
  })]).finally(() => clearTimeout(timer));
}

async function start(command, args, options, ready) {
  const child = spawn(command,args,{...options,stdio:['ignore','pipe','pipe']});
  children.add(child);
  child.once('exit',() => children.delete(child));
  return within(new Promise((resolve,reject) => {
    child.once('error',reject);
    child.once('exit',() => reject(new Error(command+' stopped before it was ready')));
    for (const stream of [child.stdout,child.stderr]) stream.on('data',chunk => {
      if (command === process.execPath) printed.push(String(chunk));
      const match = ready.exec(String(chunk));
      if (match) resolve({child,origin:match[1]});
    });
  }),command);
}

const app = (extra={}) => start(process.execPath,['server.mjs'],{cwd:root,
  env:{...env,HOST:'127.0.0.1',PORT:'0',FAMILY_PASSWORD:password,...extra}},/Listening on (http:\/\/127\.0\.0\.1:\d+)/);

async function redis(port) {
  if (!port) {
    const probe = tcp().listen(0,'127.0.0.1');
    await once(probe,'listening');
    port = probe.address().port;
    await new Promise(done => probe.close(done));
  }
  const {child} = await start('redis-server',['--bind','127.0.0.1','--port',String(port),'--save','',
    '--appendonly','no','--daemonize','no','--protected-mode','yes'],{cwd:directory,env},/ready to accept connections/i);
  return {child,port,url:'redis://127.0.0.1:'+port};
}

function socket(app, {path='/api/yard',origin=app.origin,headers={cookie}}={}) {
  const ws = new WebSocket(app.origin.replace('http:','ws:')+path,{origin,headers});
  const c = {ws,log:[],read:0,send:m => ws.send(JSON.stringify(m))};
  sockets.add(ws);
  ws.on('error',() => {});
  ws.on('message',raw => { c.log.push(JSON.parse(raw)); ws.emit('told'); });
  c.closed = new Promise(done => ws.once('close',code => { c.code = code; ws.emit('told'); done(code); }));
  // Read on until the message that fits. Whatever came before it is skipped.
  c.see = (fits,label,ms) => within((async () => {
    for (;;) {
      while (c.read < c.log.length) {
        const m = c.log[c.read++];
        if (fits(m)) return m;
      }
      if (c.code) throw new Error('Closed with '+c.code+': '+label);
      await once(ws,'told');
    }
  })(),label,ms);
  // `p`: a move from another server says how often its packets come, see packets() below.
  const plain = m => { if (m.t === 'm') delete m.d.p; return m; };
  c.expect = async (wanted,ms) => assert.deepEqual(plain(await c.see(m => m.t === wanted.t,wanted.t,ms)),wanted);
  c.yard = (y,fits,label,ms) => c.see(m => m.t === 'yards' && fits(m.y[y-1].h,m.y[y-1].s),label,ms);
  return c;
}
const open = c => within(once(c.ws,'open'),'open').then(() => c);
async function refused(app, options, status) {
  await assert.rejects(within(once(socket(app,options).ws,'open'),'refusal'),new RegExp(status));
}

async function hello(app, home, name='', peer=secret()) {
  const c = await open(socket(app));
  Object.assign(c,{peer,home});
  c.send({t:'hi',home,peer,name});
  return c;
}
async function lobby(app, home, name, peer) {
  const c = await hello(app,home,name,peer);
  c.first = await c.see(m => m.t === 'yards','first list');
  return c;
}
async function player(app, home, y, h, s=0, name='', peer) {
  const c = await lobby(app,home,name,peer);
  c.send({t:'sit',y,h,s});
  c.in = await c.see(m => m.t === 'in' || m.t === 'no','answer to sit');
  return c;
}
const empty = {t:'yards',y:Array(4).fill({s:0,h:[null,null,null,null]})};
const leave = (...list) => Promise.all(list.map(c => { c.ws.close(); return c.closed; }));

async function lobbies(a, b) {
  const home = secret(), one = await lobby(a,home), two = await lobby(b,home), other = await lobby(b,secret());
  for (const c of [one,two,other]) assert.deepEqual(c.first,empty);
  const papa = await player(a,home,1,1,1,'Папа');
  assert.deepEqual(papa.in,{t:'in',y:1,h:1,s:1});
  for (const c of [one,two,papa]) {
    const m = await c.yard(1,h => h[1] !== null,'Папа on the list');
    assert.deepEqual(m.y,[{s:1,h:[null,'Папа',null,null]},...empty.y.slice(1)]);
  }
  papa.send({t:'up'});
  for (const c of [one,two,papa]) await c.yard(1,(h,s) => !s && h.every(n => n === null),'free again');
  // Without any change the list still comes every five seconds.
  two.read = two.log.length;
  const from = Date.now();
  assert.deepEqual(await two.see(m => m.t === 'yards','regular list'),empty);
  assert(Date.now()-from < 9000);
  assert(other.log.every(m => JSON.stringify(m) === JSON.stringify(empty)),'another home heard of this one');
  await leave(one,two,papa,other);
}

async function race(a, b) {
  const home = secret(), left = await lobby(a,home,'А'), right = await lobby(b,home,'Б');
  for (let n = 0; n < 6; n++) {
    const y = n%4+1, h = n%3;
    for (const c of [left,right]) c.send({t:'sit',y,h,s:0});
    const got = await Promise.all([left,right].map(c => c.see(m => m.t === 'in' || m.t === 'no','race')));
    assert.deepEqual(got.map(m => m.t).sort(),['in','no'],'one place, one player');
    for (const m of got) assert.deepEqual([m.y,m.h],[y,h]);
    for (const c of [left,right]) c.send({t:'up'});
    await sleep(400);
  }
  await leave(left,right);
}

async function changePlace(a, b) {
  const home = secret(), watch = await lobby(b,home);
  const anna = await player(a,home,1,0,1,'Анна'), boris = await player(b,home,1,2,0,'Борис');
  assert.deepEqual(boris.in,{t:'in',y:1,h:2,s:1},'the season of a yard with people stays');
  await watch.yard(1,h => h[0] === 'Анна' && h[2] === 'Борис','both sit');
  const since = watch.log.length;
  anna.send({t:'sit',y:1,h:2,s:0});
  await anna.expect({t:'no',y:1,h:2});
  anna.send({t:'m',k:1});
  await boris.expect({t:'m',h:0,d:{k:1}});
  anna.send({t:'sit',y:3,h:3,s:0});
  await anna.expect({t:'in',y:3,h:3,s:0});
  await watch.yard(3,h => h[3] === 'Анна','moved');
  anna.send({t:'sit',y:3,h:1,s:1});
  await anna.expect({t:'in',y:3,h:1,s:0});
  await watch.yard(3,h => h[1] === 'Анна' && h[3] === null,'another hero');
  for (const m of watch.log.slice(since)) if (m.t === 'yards') {
    const names = m.y.map(y => y.h.join()).join().split(',');
    assert.equal(names.filter(n => n === 'Анна').length,1,'never in two places and never in none');
  }
  // Both want the same free place at once. The loser keeps the old one.
  for (const c of [anna,boris]) c.send({t:'sit',y:4,h:0,s:0});
  const got = await Promise.all([anna,boris].map(c => c.see(m => m.t === 'in' || m.t === 'no','race')));
  assert.deepEqual(got.map(m => m.t).sort(),['in','no']);
  const list = await watch.yard(4,h => h[0] !== null,'race on the list');
  assert.equal(got[0].t === 'in' ? list.y[0].h[2] : list.y[2].h[1],got[0].t === 'in' ? 'Борис' : 'Анна');
  await leave(anna,boris,watch);
}

const numbers = n => Array.from({length:n},(_,i) => i-1.5);
const full = {t:'m',k:2147483647,b:Array(4).fill(Array(18).fill(9)),e:Array(8).fill(Array(10).fill(-1)),
  w:numbers(12),n:[],c:[1e6,-1e6],f:Array(8).fill(Array(8).fill(7))};
async function parallel(a, b) {
  const home = secret();
  const [girl,dog,cat,red,alien] = await Promise.all([player(a,home,1,0),player(b,home,1,1),player(a,home,1,2),
    player(b,home,1,3),player(a,home,2,1)]);
  const away = await player(b,home,2,0), stranger = await player(b,secret(),1,0), watch = await lobby(a,home);
  for (const c of [girl,dog,cat,red,alien,away]) assert.equal(c.in.t,'in');
  const {t,...d} = full;
  dog.send(full);
  for (const c of [girl,cat,red]) await c.expect({t:'m',h:1,d});
  alien.send({t:'m',k:7});
  await away.expect({t:'m',h:1,d:{k:7}});
  red.send({t:'m',e:[[1,2]]});
  for (const c of [girl,dog,cat]) await c.expect({t:'m',h:3,d:{e:[[1,2]]}});
  // A page of before leaves out the zeros at the end. The friends need to know who, where and which way he looks.
  dog.send({t:'m',k:8,b:[[1],[0,150],[4,1,2,3,4]]});
  for (const c of [girl,cat,red]) await c.expect({t:'m',h:1,d:{k:8,b:[[1,0,0,0],[0,150,0,0],[4,1,2,3,4]]}});
  // Moves arrive in order, also from another server.
  for (let k = 0; k < 20; k++) girl.send({t:'m',k});
  for (let k = 0; k < 20; k++) for (const c of [dog,cat,red]) await c.expect({t:'m',h:0,d:{k}});
  await watch.yard(1,h => h[2] === '','all are on the list');
  cat.send({t:'up'});
  await watch.yard(1,h => h[2] === null,'the cat left');
  cat.send({t:'m',k:99}); // a late move without a place is no fault, but nobody hears it
  dog.send({t:'m',k:50});
  await red.expect({t:'m',h:1,d:{k:50}});
  await sleep(200);
  const heard = c => c.log.filter(m => m.t === 'm').map(m => [m.h,m.d.k]);
  assert.deepEqual(heard(alien),[]);
  assert.deepEqual(heard(stranger),[]);
  assert.deepEqual(heard(watch),[]);
  assert.deepEqual(heard(away),[[1,7]]);
  for (const c of [girl,dog,red]) assert(!heard(c).some(([h,k]) => h === c.in.h || k === 99),'own move or a move without a place');
  assert(!heard(cat).some(([,k]) => k === 50));
  await leave(girl,dog,cat,red,alien,away,stranger,watch);
}

async function names(a, b) {
  const home = secret(), watch = await lobby(b,home);
  const c = await player(a,home,2,0,0,' Анна-Лу 7 ');
  await watch.yard(2,h => h[0] === 'Анна-Лу 7','trimmed name');
  for (const [name,seen] of [['Юрии\u0306','Юрий'],['  ',''],['Zoë','Zoë'],['ДвенадцатьБк','ДвенадцатьБк'],['李','李']]) {
    c.send({t:'name',name});
    await watch.yard(2,h => h[0] === seen,'new name');
  }
  await sleep(1100); // no more than eight requests a second
  c.send({t:'up'});
  c.send({t:'name',name:'Потом'});
  c.send({t:'sit',y:2,h:1,s:0});
  await watch.yard(2,h => h[0] === null && h[1] === 'Потом','name for the next place');
  await leave(c,watch);
  await Promise.all(['ТринадцатьБук','<b>','а_б','🐶','Та\nся','а\u200bб',7,null,['Я']].map(async name => {
    const first = await hello(a,secret(),name);
    assert.equal(await within(first.closed,'bad name'),1008);
    const later = await lobby(b,secret(),'Я');
    later.send({t:'name',name});
    assert.equal(await within(later.closed,'bad new name'),1008);
  }));
}

async function seasons(a, b) {
  const home = secret(), watch = await lobby(b,home);
  const one = await player(a,home,4,1,1), away = await player(b,home,3,0,0);
  await watch.yard(4,(h,s) => s === 1,'winter');
  one.send({t:'season',s:0});
  await watch.yard(4,(h,s) => s === 0 && h[1] === '','alone: summer');
  const two = await player(b,home,4,2,1);
  assert.equal(two.in.s,0);
  // Whoever has a place may turn the weather, but nobody makes it flicker: five seconds it stays.
  // Too early is no fault: nobody is thrown out.
  for (const c of [two,one,two]) c.send({t:'season',s:1});
  watch.send({t:'season',s:1}); // nobody sits here, so nothing happens
  await sleep(700);
  assert.equal(watch.log.at(-1).y[3].s,0,'it turns again at once');
  assert.equal(away.log.at(-1).y[2].s,0,'the weather of another yard');
  await sleep(4900);
  // The season that is there already is no change, so the next one need not wait.
  one.send({t:'season',s:0});
  two.send({t:'season',s:1});
  for (const c of [watch,one,two]) await c.yard(4,(h,s) => s === 1 && h[1] === '' && h[2] === '','with a friend');
  one.send({t:'season',s:0});
  away.send({t:'season',s:1});
  const last = await watch.yard(3,(h,s) => s === 1,'the five seconds of one yard are not those of another');
  assert.equal(last.y[3].s,1);
  assert.deepEqual([one,two,watch,away].map(c => c.ws.readyState),Array(4).fill(WebSocket.OPEN));
  one.send({t:'up'});two.send({t:'up'});
  await watch.yard(4,(h,s) => s === 0 && h.every(n => n === null),'an empty yard');
  const three = await player(a,home,4,0,0);
  assert.equal(three.in.s,0,'an empty yard takes the season of the first');
  three.send({t:'season',s:1});
  await watch.yard(4,(h,s) => s === 1 && h[0] === '','and does not wait for those who were there before');
  await leave(one,two,three,watch,away);
}

async function badFrames(a) {
  const row = n => Array(n).fill(0), m = d => ({t:'m',...d});
  const bad = [m({b:[[1,2,3,4]]}),m({b:[[1,2,3,4]],e:[[1]],c:[0]}),m({k:-1}),m({k:1.5}),m({k:2147483648}),m({k:'1'}),m({k:null}),m({x:1}),m({h:1}),m({b:1}),m({b:[1]}),m({b:{}}),
    m({b:Array(5).fill([])}),m({b:[row(19)]}),m({e:Array(9).fill([])}),m({e:[row(11)]}),m({e:[['a']]}),m({e:[[null]]}),
    m({f:Array(9).fill([])}),m({f:[row(9)]}),m({f:[1]}),
    m({e:[[[]]]}),m({w:row(13)}),m({n:row(13)}),m({c:row(13)}),m({w:'123'}),m({w:[1000001]}),m({w:[true]}),
    '{"t":"m","w":[1e999]}','{"t":"m","__proto__":[1]}','{"t":"m","constructor":[1]}',
    {t:'sit',y:0,h:0,s:0},{t:'sit',y:5,h:0,s:0},{t:'sit',y:1,h:4,s:0},{t:'sit',y:1,h:-1,s:0},{t:'sit',y:1,h:0,s:2},
    {t:'sit',y:1,h:0},{t:'sit',y:'1',h:0,s:0},{t:'sit',y:1,h:0,s:0,take:1},{t:'up',y:1},{t:'season',s:'1'},{t:'season'},
    {t:'wait'},{t:'wait',y:0},{t:'wait',y:5},{t:'wait',y:'1'},{t:'wait',y:1,h:1},{t:'say'},{t:'say',n:-1},{t:'say',n:10},{t:'say',n:1.5},{t:'say',n:'1'},{t:'say',n:[1]},{t:'say',n:1,text:'Я'},
    {t:'near',i:'0'.repeat(16)},{t:'hi',home:key(),peer:key(),name:''},{t:'toString'},{t:'yards'},{t:['up']},{},[],'null','1','"up"','{','',Buffer.from('{"t":"up"}')];
  await Promise.all(bad.map(async frame => {
    const c = await player(a,secret(),1,0);
    c.ws.send(typeof frame === 'string' || Buffer.isBuffer(frame) ? frame : JSON.stringify(frame));
    assert.equal(await within(c.closed,'bad frame '+JSON.stringify(frame)),1008);
  }));
  const hi = {t:'hi',home:key(),peer:key(),name:''};
  await Promise.all([{...hi,home:'bad'},{...hi,home:[hi.home]},{...hi,peer:hi.peer.toUpperCase()+'g'},{...hi,x:1},{t:'hi'},{t:'near'},{t:'near',i:'x'},{t:'near',i:'0'.repeat(16),y:1},
    {t:'up'},{t:'sit',y:1,h:0,s:0},{t:'m',k:1},{t:'wait',y:1},{t:'say',n:1}].map(async frame => {
    const c = await open(socket(a));
    c.send(frame);
    assert.equal(await within(c.closed,'bad first frame'),1008);
    assert.deepEqual(c.log,[]);
  }));
  // A socket that never says who it is does not stay.
  assert.equal(await within((await open(socket(a))).closed,'silent socket'),1008);
}

async function limits(a) {
  const home = secret(), one = await player(a,home,1,0), two = await player(a,home,1,1);
  one.ws.send(JSON.stringify({t:'m',k:1}).padEnd(1024));
  await two.expect({t:'m',h:0,d:{k:1}});
  await sleep(1100);
  for (let k = 0; k < 24; k++) one.send({t:'m',k});
  for (let k = 0; k < 24; k++) await two.expect({t:'m',h:0,d:{k}});
  assert.equal(one.ws.readyState,WebSocket.OPEN);
  await sleep(1100);
  // A burst after a Wi-Fi gap: the late positions are lost, the events are not.
  for (let k = 0; k < 40; k++) one.send(k === 39 ? {t:'m',k,e:[[1]]} : {t:'m',k});
  for (let k = 0; k < 24; k++) await two.expect({t:'m',h:0,d:{k}});
  await two.expect({t:'m',h:0,d:{k:39,e:[[1]]}});
  assert.equal(one.ws.readyState,WebSocket.OPEN);
  await sleep(1100);
  for (let k = 0; k < 97; k++) one.send({t:'m',k});
  assert.equal(await within(one.closed,'97 moves'),1008);
  two.ws.send(JSON.stringify({t:'m',k:1}).padEnd(1025));
  assert.equal(await within(two.closed,'long frame'),1008);
  const busy = await lobby(a,home);
  await sleep(1100);
  for (let k = 0; k < 16; k++) busy.send({t:'name',name:'Я'+k});
  await sleep(1100);
  assert.equal(busy.ws.readyState,WebSocket.OPEN);
  for (let k = 0; k < 17; k++) busy.send({t:'up'});
  assert.equal(await within(busy.closed,'17 requests'),1008);
}

async function shortGap(a, b) {
  const home = secret(), watch = await lobby(b,home);
  const one = await player(a,home,1,1,1,'Лу');
  await watch.yard(1,h => h[1] === 'Лу','sits');
  const since = watch.log.length;
  one.ws.terminate();
  const other = await player(b,home,1,1);
  assert.deepEqual(other.in,{t:'no',y:1,h:1},'the place waits for its owner');
  // The same tab says hi again, here through the other server.
  const back = await hello(b,home,'Лу',one.peer);
  await back.expect({t:'in',y:1,h:1,s:1});
  await back.yard(1,h => h[1] === 'Лу','list after the place');
  await sleep(7000);
  assert(watch.log.slice(since).every(m => m.y[0].h[1] === 'Лу'),'nobody saw the gap');
  // The same tab once more: the older socket loses the place, the friends see nothing.
  const twin = await hello(a,home,'Лу',one.peer);
  await twin.expect({t:'in',y:1,h:1,s:1});
  await back.expect({t:'out'});
  back.send({t:'m',k:1});
  await leave(back);
  await sleep(300);
  assert.equal(watch.log.at(-1).y[0].h[1],'Лу');
  const from = Date.now();
  twin.ws.terminate();
  await watch.yard(1,h => h[1] === null,'free after the grace');
  const took = Date.now()-from;
  assert(took > 5500 && took < 14000,'grace took '+took+' ms');
  // «Up» right before closing leaves no grace.
  const quick = await player(a,home,1,3,0,'Ю');
  await watch.yard(1,h => h[3] === 'Ю','sits');
  quick.send({t:'up'});quick.ws.close();
  const gone = Date.now();
  await watch.yard(1,h => h[3] === null,'free at once');
  assert(Date.now()-gone < 4500);
  await leave(watch,other);
}

// In this process, because the test has to hold back the server's side of a socket.
async function slowReceiver() {
  for (const name of ['REDIS_URL','VERCEL','VERCEL_ENV']) delete process.env[name];
  const {createServer} = await import('../api/yard.js');
  const server = createServer(), wires = [];
  server.on('connection',wire => wires.push(wire));
  server.listen(0,'127.0.0.1');
  await once(server,'listening');
  const here = {origin:'http://127.0.0.1:'+server.address().port}, home = secret();
  try {
    assert.equal((await fetch(here.origin+'/api/yard')).status,426);
    assert.equal((await fetch(here.origin+'/')).status,404);
    wires.length = 0;
    const slow = await player(here,home,1,0), [wire] = wires;
    const [one,two,three] = await Promise.all([1,2,3].map(h => player(here,home,1,h)));
    const big = k => ({t:'m',k,b:Array(4).fill(Array(18).fill(123456.78901))});
    assert(JSON.stringify({...big(200),e:[[1]]}).length <= 1024);
    wire.cork();
    for (let k = 0; k < 10; k++) one.send(big(k));
    for (let k = 100; k < 105; k++) one.send({t:'m',k});
    for (let k = 200; k < 205; k++) one.send({t:'m',k,e:[[k]]});
    await two.see(m => m.d?.k === 204,'fast receiver');
    assert.equal(two.log.filter(m => m.t === 'm').length,20,'a fast receiver misses nothing');
    wire.uncork();
    await slow.see(m => m.d?.k === 204,'slow receiver');
    const got = slow.log.filter(m => m.t === 'm').map(m => m.d.k);
    assert.deepEqual(got.filter(k => k >= 200),[200,201,202,203,204],'every event arrives');
    assert(got.filter(k => k < 100).length >= 7 && !got.some(k => k >= 100 && k < 200),'late positions are skipped');
    await sleep(1100);
    wire.cork();
    for (let k = 0; k < 24; k++) for (const c of [one,two,three]) c.send({...big(k),e:[[1]]});
    // Sooner than the heartbeat would notice the missing pong.
    assert.equal(await within(slow.closed,'hopeless receiver',9000),1006);
    assert.equal(one.ws.readyState,WebSocket.OPEN);
  } finally {
    server.shutdown();
    server.closeAllConnections();
  }
}

async function doors(local) {
  assert.equal((await fetch(local.origin+'/api/yard')).status,426);
  assert.equal((await fetch(local.origin+'/api/duo')).status,426);
  await refused(local,{path:'/api/other'},400);
  await refused(local,{path:'/api/yard?home='+key()},403);
  await refused(local,{origin:'https://cross-origin.invalid'},403);
  await refused(local,{origin:null},403);
  // The room for two lives on the same port as before.
  const duo = await open(socket(local,{path:'/api/duo'}));
  duo.send({t:'join',room:key(),peer:key(),role:'dog'});
  await duo.expect({t:'waiting'});
  await leave(duo);
  // Vercel without a database: a final answer, not an endless reconnect.
  for (const REDIS_URL of ['','not-a-redis-address']) {
    const edge = await app({VERCEL:'1',REDIS_URL});
    const c = socket(edge);
    assert.equal(await within(c.closed,'offline'),1013);
    assert.deepEqual(c.log,[{t:'off'}]);
    edge.child.kill();
  }
}

async function familyOnly(edge, store, db) {
  const viewer = (await viewerCookie(password,key())).split(';')[0];
  for (const headers of [{},{cookie:viewer},{cookie:cookie.slice(0,-1)+(cookie.endsWith('0') ? '1' : '0')}]) {
    await refused(edge,{headers},401);
  }
  const trial = await app({VERCEL:'1',VERCEL_ENV:'preview',FAMILY_TRIAL:'open',FAMILY_PASSWORD:''});
  await refused(trial,{headers:{},origin:trial.origin.replace('http:','https:')},401);
  trial.child.kill();
  // Production does not know the word, a trial does.
  const real = await app({VERCEL:'1',VERCEL_ENV:'production',FAMILY_TRIAL:'play'});
  await refused(real,{headers:{},origin:real.origin.replace('http:','https:')},401);
  real.child.kill();
  const trials = {VERCEL:'1',VERCEL_ENV:'preview',FAMILY_TRIAL:'play',FAMILY_PASSWORD:''};
  const play = await app(trials);
  const home = secret(), at = {headers:{},origin:play.origin.replace('http:','https:')};
  const guest = await open(socket(play,at));
  guest.send({t:'hi',home,peer:secret(),name:'Ия'});
  await guest.see(m => m.t === 'yards','list in a trial');
  guest.send({t:'sit',y:1,h:1,s:0});
  await guest.expect({t:'in',y:1,h:1,s:0});
  play.child.kill();
  // With the shared base two servers of one trial are one yard, in drawers of its own.
  const [p,q] = await Promise.all([app({...trials,REDIS_URL:store.url}),app({...trials,REDIS_URL:store.url})]);
  const join = async (server,h,name) => {
    const c = await open(socket(server,{headers:{},origin:server.origin.replace('http:','https:')}));
    c.send({t:'hi',home,peer:secret(),name});
    await c.see(m => m.t === 'yards','list in a shared trial');
    c.send({t:'sit',y:1,h,s:0});
    await c.expect({t:'in',y:1,h,s:0});
    return c;
  };
  const [one,two] = await Promise.all([join(p,0,'Ия'),join(q,1,'Лу')]);
  await one.yard(1,h => h[0] === 'Ия' && h[1] === 'Лу','the friend on the other server');
  await two.yard(1,h => h[0] === 'Ия' && h[1] === 'Лу','the friend on the other server');
  two.send({t:'m',k:7});
  await one.expect({t:'m',h:1,d:{k:7}});
  const tag = createHash('sha256').update(home).digest('hex'), drawers = (await db.keys('*')).filter(k => k.includes(tag));
  assert(drawers.length >= 3 && drawers.every(k => k.startsWith('lili:trial:')),'a trial has drawers of its own');
  p.child.kill();q.child.kill();
}

// A yard on two servers: what one server says to the other, and what the version before says and hears.
const prefix = 'lili:yard:v1:', tagOf = home => createHash('sha256').update(home).digest('hex');
async function packets(a, b, db, overheard) {
  const home = secret(), tag = tagOf(home), moves = prefix+tag+':1';
  const on = channel => overheard.filter(line => line.startsWith(channel+' '));
  const [one,two,three] = await Promise.all([player(a,home,1,0),player(a,home,1,1),player(b,home,1,2)]);
  await three.yard(1,h => h[0] === '' && h[1] === '','the friends on the other server');
  await sleep(300);
  // Positions, and events in a row, from two heroes: all of them arrive, each one once and in order.
  const before = on(moves).length, from = Date.now();
  let k = 0;
  for (let n = 0; n < 40; n++) {
    k++;
    for (const [i,c] of [one,two].entries()) c.send({t:'m',k,b:[[i,k,9]],...(n%2 ? {} : {e:[[7,k]]})});
    await sleep(50);
  }
  for (const h of [0,1]) await three.see(m => m.t === 'm' && m.h === h && m.d.k === 40,'the last one');
  for (const h of [0,1]) {
    const got = three.log.filter(m => m.t === 'm' && m.h === h).map(m => m.d);
    assert.deepEqual(got.map(d => d.k),Array.from({length:40},(_,i) => i+1),'a move is missing or comes twice');
    assert.deepEqual(got.filter(d => d.e).map(d => d.e[0][1]),Array.from({length:20},(_,i) => 2*i+1));
    assert(got.every(d => d.p === 300),'the page is not told how often the packets come');
  }
  const seconds = (Date.now()-from)/1000, packs = on(moves).length-before;
  assert(packs <= seconds*3.6+2,packs+' packets in '+seconds.toFixed(1)+' s');
  // Who is on the same server has it at once and without a word about packets.
  assert(two.log.filter(m => m.t === 'm').every(m => !('p' in m.d)));
  // The largest packet there is: a second full of the longest messages, and every number grows on the way.
  const long = '{"t":"m","k":1000,"b":['+Array(4).fill('['+Array(18).fill('1e6').join()+']').join()+'],"e":['+Array(8).fill('['+Array(10).fill('1e6').join()+']').join()+'],"f":['+Array(7).fill('['+Array(8).fill('1e6').join()+']').join()+'],"w":['+Array(6).fill('1e6').join()+']}';
  assert(long.length <= 1024);
  // On a busy computer they may go out in two packets. Then once more, until all of them were in one.
  for (let k = 1000; k < 4000 && !on(moves).some(line => line.length > 131072); k += 1000) {
    await sleep(1100);
    for (let n = 0; n < 92; n++) one.ws.send(long.replace('1000',String(k+n)));
    await three.see(m => m.t === 'm' && m.h === 0 && m.d.k === k+91,'the last one of a long packet',3000);
    assert.deepEqual(three.log.filter(m => m.t === 'm' && m.h === 0 && m.d.k >= k).map(m => m.d.k),Array.from({length:92},(_,i) => k+i));
  }
  assert(on(moves).some(line => line.length > 131072),'no packet was that long, so nothing is proved');
  await sleep(1100);
  // A server that he leaves at once has told his last word before.
  three.send({t:'m',k:9,e:[[8,8]]});three.ws.close();
  await one.see(m => m.t === 'm' && m.h === 2 && m.d.e?.[0][1] === 8,'the last word');

  // An instance of the version before: its number is only dice, it says one move at a time and knows no packet.
  const old = 'f'.repeat(16), place = prefix+'{'+tag+'}:4';
  await db.set(place,old+key().slice(16)+key()+'Ия','PX',20000);
  await db.publish(prefix+tag+':0','c'+old);
  await one.yard(1,h => h[3] === 'Ия','a friend on a server of before');
  await db.publish(moves,old+'3'+JSON.stringify({k:5,b:[[3,1,2]],e:[[1]]}));
  assert.deepEqual((await one.see(m => m.t === 'm' && m.h === 3,'its move')).d.e,[[1]]);
  const since = on(moves).length;
  one.send({t:'m',k:70,b:[[0,1,1]]});two.send({t:'m',k:71,b:[[1,1,1]],e:[[2]]});
  await sleep(700);
  const single = on(moves).slice(since).map(line => line.slice(moves.length+1)).filter(p => p[16] !== undefined && !/^b/.test(p));
  assert.deepEqual(single.map(p => [p[16],JSON.parse(p.slice(17)).k]),[['0',70],['1',71]],'the version before understands nothing');
  // Nonsense on the channel does nothing at all.
  for (const text of ['','B',old+'B',old+'B[]',old+'B{"a":1}',old+'B[[0]]',old+'B[[9,{"k":1}],[1,{"x":1}],null,[0,{"k":-1}]]',old+'B'+'['.repeat(900),old+'7{}',old+'0[']) await db.publish(moves,text);
  await db.publish(moves,old+'B'+JSON.stringify([[2,{k:1}],[0,{b:[['x']]}],[3,{k:2}]]));
  await one.see(m => m.t === 'm' && m.h === 3 && m.d.k === 2,'the good ones among them');
  assert(!one.log.some(m => m.t === 'm' && m.d.x));
  await db.del(place);
  await leave(one,two);
}
// The word that somebody has taken his place comes late: he sits on another one by now, and that is his.
async function oldWord(a, db) {
  const home = secret(), tag = tagOf(home), one = await player(a,home,1,0,0,'Ли'), friend = await player(a,home,1,1);
  const owner = async h => (await db.get(prefix+'{'+tag+'}:'+(h+1)))?.slice(0,32), mine = await owner(0);
  one.send({t:'sit',y:1,h:2,s:0});
  await one.expect({t:'in',y:1,h:2,s:0});
  await db.publish(prefix+tag+':0','x'+mine);
  await sleep(500);
  assert(!one.log.some(m => m.t === 'out'),'an old word has thrown him out');
  one.send({t:'m',k:4});
  await friend.expect({t:'m',h:2,d:{k:4}});
  // A true one counts at once.
  await db.set(prefix+'{'+tag+'}:3',key()+one.peer+'Ли','PX',20000);
  await db.publish(prefix+tag+':0','x'+mine);
  await one.expect({t:'out'},1500);
  // What he had sent before he heard of it is not lost: he has only gone over to a new line. Where he is, the new line says.
  one.send({t:'m',k:5});one.send({t:'m',k:6,e:[[3]]});
  await friend.expect({t:'m',h:2,d:{k:6,e:[[3]]}});
  friend.send({t:'m',k:7});
  await one.expect({t:'m',h:1,d:{k:7}});
  await sleep(1600);
  one.send({t:'m',k:8,e:[[3]]});friend.send({t:'m',k:9});
  await sleep(300);
  assert.equal(friend.log.filter(m => m.t === 'm').pop().d.k,6);
  assert.equal(one.log.filter(m => m.t === 'm').pop().d.k,7);
  await db.del(prefix+'{'+tag+'}:3');
  await leave(one,friend);
}
// He goes over to the server of his friend, who has just said something: the packet with it goes to where he was.
async function lastMoment(a, b) {
  const home = secret(), one = await player(a,home,1,0), friend = await player(b,home,1,1);
  await friend.yard(1,h => h[0] === '','both');
  friend.send({t:'m',k:1});friend.send({t:'m',k:2,e:[[5]]});
  const next = await hello(b,home,'',one.peer);
  await next.expect({t:'in',y:1,h:0,s:0});
  await next.expect({t:'m',h:1,d:{k:2,e:[[5]]}},250);
  assert(!next.log.some(m => m.d?.k === 1),'a position of before is no news');
  await leave(one,next,friend);
  // What he has said over his old line, a packet is still waiting with it, comes before what he says over the new one.
  // `late`: one more was on its way when his place was gone already.
  for (const late of [false,true]) {
    const place = secret(), old = await player(a,place,1,0), mate = await player(b,place,1,1);
    await mate.yard(1,h => h[0] === '','both');
    old.send({t:'m',k:1});await mate.expect({t:'m',h:0,d:{k:1}});
    old.send({t:'m',k:2,e:[[5]]});
    const line = await hello(b,place,'',old.peer);
    await line.expect({t:'in',y:1,h:0,s:0});
    await old.expect({t:'out'});
    if (late) old.send({t:'m',k:3,e:[[6]]});
    await sleep(60);
    line.send({t:'m',k:4,e:[[7]]});
    await mate.see(m => m.t === 'm' && m.d.k === 4,'the last word');
    await sleep(500);
    assert.deepEqual(mate.log.filter(m => m.t === 'm').map(m => m.d.k),late ? [1,2,3,4] : [1,2,4],'his words come in disorder');
    await leave(old,line,mate);
  }
}
// The old line of a page may speak for a moment longer. But not when his hero is somebody else's already. `drums`: more of
// his words wait there, and he hears only after them that the place is lost.
async function notHis(a, b, drums) {
  const home = secret(), one = await player(a,home,1,0,0,'Ли'), friend = await player(a,home,1,1);
  if (drums) { for (let k = 0; k < 11; k++) one.send({t:'sit',y:1,h:0,s:0}); await sleep(300); }
  const next = await hello(b,home,'Ли',one.peer); await next.expect({t:'in',y:1,h:0,s:0}); if (!drums) await one.expect({t:'out'});
  one.send({t:'m',k:1,e:[[1]]});
  await friend.expect({t:'m',h:0,d:{k:1,e:[[1]]}});
  next.send({t:'sit',y:1,h:2,s:0}); await next.expect({t:'in',y:1,h:2,s:0});
  const other = await player(b,home,1,0,0,'Ия'); assert.equal(other.in.t,'in');
  await friend.yard(1,h => h[0] === 'Ия' && h[2] === 'Ли','another child has him');
  one.send({t:'m',k:2,e:[[1]]});one.send({t:'say',n:3});
  await sleep(300);
  assert(!friend.log.some(m => m.t === 'm' && m.d.k === 2 || m.t === 'say'),'he speaks as a hero who is not his');
  other.send({t:'say',n:4}); await friend.expect({t:'say',h:0,n:4});
  await leave(one,next,other,friend);
}
// A child has drummed on the buttons, so his last word has to wait a little on the server. Meanwhile his Wi-Fi is gone,
// which that server does not know yet, and he is back on another one: what waits here takes nothing from him there.
async function drummed(a, b) {
  await Promise.all([{t:'sit',y:1,h:3,s:0},{t:'wait',y:3}].map(async word => {
    const home = secret(), old = await lobby(a,home);
    for (let k = 0; k < 10; k++) old.send({t:'sit',y:1,h:k%2,s:0});
    old.send(word);
    await sleep(500);
    assert(!old.log.some(m => m.t === 'no' || m.t === 'line'),'the word has not waited, so nothing is proved');
    const next = await hello(b,home,'',old.peer); await next.expect({t:'in',y:1,h:1,s:0});
    next.send({t:'sit',y:2,h:2,s:0}); await next.expect({t:'in',y:2,h:2,s:0});
    await sleep(2100);
    assert(!next.log.some(m => m.t === 'out'),'a '+word.t+' of a dead line has put him out');
    await old.see(m => m.t === 'no' || m.t === 'line' && !m.n && !m.o,'in vain: '+word.t,2000);
    next.send({t:'up'}); await next.yard(2,h => h.every(n => n === null),'he has gone from there, and is nowhere');
    assert.deepEqual(next.log[next.read-1],empty);
    await leave(old,next);
  }));
}
// The same, but the network itself has told his page, so the next line is there at once, and that may be less than two
// clocks differ. There he has what he wished for last, or he goes. What waits on the old line is void as soon as the next
// one has taken a place or a turn from it, and where there was nothing to take it still comes too late.
async function drummedQuick(a, b) {
  await Promise.all(['stays','goes','waits','nothing'].map(async how => {
    const home = secret(), old = await lobby(a,home), word = {t:'sit',y:1,h:3,s:0}, wish = {y:1,h:3};
    const mates = how === 'nothing' ? await Promise.all([0,1].map(h => player(b,home,1,h))) : [];
    for (let k = 0; k < 10; k++) old.send(how === 'waits' ? {t:'wait',y:k%2+1} : {t:'sit',y:1,h:k%2,s:0});
    for (let k = 0; k < 10; k++) await old.see(m => /^(in|no|line)$/.test(m.t),'an answer');
    old.send(word);
    await sleep(90);
    const next = await hello(b,home,'',old.peer);
    if (how === 'nothing') await next.see(m => m.t === 'yards','he has nothing');
    else await next.expect(how === 'waits' ? {t:'line',y:2,n:1} : {t:'in',y:1,h:1,s:0});
    assert(!old.log.some(m => m.t === 'in' && m.h === 3),'the word has not waited, so nothing is proved');
    if (how === 'stays' || how === 'nothing') { next.send(word); await next.expect({t:'in',...wish,s:0}); }
    else { next.send({t:'up'}); await next.see(m => m.t === 'yards' && !m.o,'he has gone'); }
    await sleep(2300);
    assert(!next.log.some(m => m.t === 'out'),'a word of a dead line has put him out: '+how);
    if (how === 'goes' || how === 'waits') assert.deepEqual(next.log.filter(m => m.t === 'yards').pop(),empty,'he has gone, and a word of a dead line brings him back: '+how);
    // It has its answer, once, and before the word that the place is lost.
    assert.deepEqual(old.log.filter(m => m.h === 3 || m.t === 'out'),[{t:'no',...wish},...(how === 'stays' || how === 'goes' ? [{t:'out'}] : [])]);
    // It was no dead line at all, but the same tab, opened twice: there a child taps, and it counts.
    old.send({t:'sit',y:4,h:2,s:0}); await old.expect({t:'in',y:4,h:2,s:0},5000);
    await leave(old,next,...mates);
  }));
}
// A line says where it wants to go, before it says who it is.
async function near(a, b) {
  const born = (Date.now()+60000).toString(16).padStart(11,'0')+'00000', long = (Date.now()-86400000).toString(16).padStart(11,'0')+'00000';
  // A younger one, the older one again, and one where none of his friends is: he would only run after them for ever.
  for (const [i,friend,ok] of [[long,true,true],[born,true,false],[long,false,false]]) {
    const home = secret(), other = friend ? await player(a,home,1,0) : await lobby(a,home), c = await open(socket(a));
    c.send({t:'near',i});c.send({t:'hi',home,peer:secret(),name:''});
    if (ok) { await c.see(m => m.t === 'yards','it stays'); await leave(c); }
    else {
      assert.equal(await within(c.closed,'refused'),4001);
      assert.deepEqual(c.log,[],'the server has heard more than where he wants to go');
    }
    await leave(other);
  }
  // The ordinary change: only to somebody of ours, and he himself is one, on the line that he leaves.
  const home = secret(), one = await player(a,home,1,0), again = await open(socket(a)), away = await open(socket(b));
  for (const c of [again,away]) { c.send({t:'near',i:'0'.repeat(16)});c.send({t:'hi',home,peer:one.peer,name:''}); }
  assert.equal(await within(away.closed,'nobody there'),4001);
  await again.expect({t:'in',y:1,h:0,s:0});
  // Somebody of the family plays there, but in another yard: with him it would cost no less than where he is.
  const far = await player(b,home,2,0), astray = await open(socket(b)), right = await open(socket(b));
  astray.send({t:'near',i:'0'.repeat(16)});astray.send({t:'hi',home,peer:one.peer,name:''});
  assert.equal(await within(astray.closed,'only another yard'),4001);
  const mate = await player(b,home,1,2); assert.equal(mate.in.t,'in');
  right.send({t:'near',i:'0'.repeat(16)});right.send({t:'hi',home,peer:one.peer,name:''});
  await right.expect({t:'in',y:1,h:0,s:0});
  await leave(one,again,far,right,mate);
  const late = await lobby(b,secret());
  late.send({t:'near',i:long});
  assert.equal(await within(late.closed,'too late'),1008);
}

// The same for those who wait: four play on b, one child waits on a and one on b.
async function nearTheLine(a, b) {
  const home = secret(), four = await Promise.all(['Ма','Лу','Па','Ян'].map((name,h) => player(b,home,1,h,0,name)));
  const one = await waits(a,home,1,'Оля'), two = await waits(b,home,1,'Ия');
  await row(one,w => w?.length === 2,'both on the list');
  const go = async (app, peer) => { const c = await open(socket(app)); c.send({t:'near',i:'0'.repeat(16)});c.send({t:'hi',home,peer,name:''});return c; };
  // Somebody who plays would be alone on a, and every step of his would cost a command there.
  assert.equal(await within((await go(a,four[0].peer)).closed,'only a child who waits is there'),4001);
  // Whoever waits is among his own there, also over the line that he leaves himself, and where the friends play.
  const [same,other,play] = [await go(a,one.peer),await go(a,two.peer),await go(b,one.peer)];
  await same.expect({t:'line',y:1,n:1});await other.expect({t:'line',y:1,n:2});await play.expect({t:'line',y:1,n:1});
  await one.expect({t:'line',y:1,n:0,o:1});await two.expect({t:'line',y:1,n:0,o:1});
  assert.deepEqual((await row(play,w => w?.length === 2,'the order')).w.map(q => q[0]),[1,2],'a change has cost him his turn');
  await leave(one,two,same,other);
  // Nobody of ours is there any more.
  assert.equal(await within((await go(a,one.peer)).closed,'nobody waits there'),4001);
  await leave(play,...four);
}
// A child who waits goes over to the server of the friend who has just said something, or says something himself.
async function lastPicture(a, b) {
  const home = secret(), four = await crew(b,b,home), one = await waits(a,home,1,'Оля'), eye = await waits(a,home,1,'Ия');
  await row(one,w => w?.length === 2,'both on the list');
  four[1].send({t:'say',n:6});four[1].send({t:'m',k:3,e:[[4]]});
  const next = await hello(b,home,'Оля',one.peer);
  await next.expect({t:'line',y:1,n:1});
  await next.expect({t:'say',h:1,n:6},400);
  await one.expect({t:'line',y:1,n:0,o:1});
  assert(!next.log.concat(one.log).some(m => m.t === 'm'),'a move for somebody who waits');
  // His own word was still on its way over the old line, and so was one for him.
  one.send({t:'say',n:2});
  for (const c of [eye,four[0],four[3]]) await c.see(m => m.t === 'say' && m.w === 1 && m.n === 2,'the last picture',1500);
  eye.send({t:'say',n:8});
  await one.see(m => m.t === 'say' && m.w === 2 && m.n === 8,'what comes in the last moment',500);
  await sleep(1700);
  one.send({t:'say',n:3});four[2].send({t:'say',n:9});
  await next.see(m => m.t === 'say' && m.h === 2 && m.n === 9,'the friends');
  await sleep(900);
  assert(![eye,next,...four].some(c => c.log.some(m => m.t === 'say' && m.n === 3)) && !one.log.some(m => m.t === 'say' && m.n === 9),'the old line still counts');
  await leave(one,next,eye,...four);
}

async function lostLease(a, db) {
  const home = secret(), c = await player(a,home,3,2,0,'Ия'), watch = await lobby(a,home);
  const tag = createHash('sha256').update(home).digest('hex');
  const mine = (await db.keys('*')).filter(k => k.includes(tag));
  assert.equal(mine.length,2,'one place and one season');
  for (const k of mine) {
    const ttl = await db.pttl(k);
    assert(ttl > 0 && ttl <= 25000,'every key runs out by itself');
  }
  await db.del(...mine);
  await c.expect({t:'out'},12000);
  await watch.yard(3,h => h[2] === null,'lost place');
  // A turn in the line and a hero who is kept run out by themselves, too.
  const w = await waits(a,home,4,'Лу'), other = secret(), ours = await waits(a,other,2,'Ян');
  const left = await db.keys('*{'+createHash('sha256').update(other).digest('hex')+'}*');
  assert.equal(left.length,2,'a turn and what is kept for it');
  for (const k of left) {
    const ttl = await db.pttl(k);
    // A turn is renewed every ten seconds like a place, a hero who is kept never.
    assert(ttl > 0 && ttl <= (/:c\d+$/.test(k) ? 15000 : 25000),'every key runs out by itself');
  }
  await db.del(...left);
  await ours.expect({t:'line',y:2,n:0,o:1},12000);
  await leave(c,watch,w,ours);
}

async function restart(store, b, watchers) {
  const a = await app({VERCEL:'1',REDIS_URL:store.url}), home = secret();
  // A server that leaves in good order hands its players over within the grace.
  const one = await player(a,home,2,1,1,'Рита'), watch = await lobby(b,home);
  const exit = once(a.child,'exit');
  a.child.kill('SIGTERM');
  assert.equal(await within(one.closed,'server leaves'),1012);
  const moved = await hello(b,home,'Рита',one.peer);
  await moved.expect({t:'in',y:2,h:1,s:1});
  await within(exit,'clean end of the server');
  // Redis goes away: come again, but no final «off».
  watchers.disconnect();
  const stopped = once(store.child,'exit');
  store.child.kill();
  await stopped;
  for (const c of [moved,watch]) {
    assert.equal(await within(c.closed,'Redis stopped'),1013);
    assert(!c.log.some(m => m.t === 'off'));
  }
  const early = await hello(b,home);
  assert.equal(await within(early.closed,'no Redis'),1013);
  await redis(store.port);
  const again = await player(b,home,2,1,0,'Рита',one.peer), friend = await player(b,home,2,0);
  assert.deepEqual(again.in,{t:'in',y:2,h:1,s:0});
  again.send({t:'m',k:3});
  await friend.expect({t:'m',h:1,d:{k:3}});
  await leave(again,friend);
}

// A full yard and those who wait before it.
const crew = (a, b, home, y=1) => Promise.all(['Ма','Лу','Па','Ян'].map((name,h) => player(h%2 ? b : a,home,y,h,0,name)));
async function waits(app, home, y, name, peer) {
  const c = await lobby(app,home,name,peer);
  c.send({t:'wait',y});
  c.line = await c.see(m => m.t === 'line','answer to wait');
  return c;
}
const row = (c, fits, label, ms) => c.see(m => m.t === 'yards' && fits(m.y[0].w,m.y[0].h),label,ms).then(m => m.y[0]);

async function theLine(a, b) {
  const home = secret(), watch = await lobby(b,home), players = await crew(a,b,home);
  // Only where one may wait the list says anything of it. A page of before finds what it always found.
  let list = await watch.yard(1,h => h.every(n => n !== null),'full');
  assert.deepEqual(list.y,[{s:0,h:['Ма','Лу','Па','Ян'],w:[]},...empty.y.slice(1)]);
  const one = await waits(a,home,1,'Оля'), two = await waits(b,home,1,''), three = await waits(a,home,1,'Юра');
  assert.deepEqual([one,two,three].map(c => c.line),[1,2,3].map(n => ({t:'line',y:1,n})));
  assert.deepEqual((await row(watch,w => w?.length === 3,'three wait')).w,[[1,'Оля',-1],[2,'',-1],[3,'Юра',-1]]);
  // Whoever waits hears no moves and leads nobody.
  players[0].send({t:'m',k:5});one.send({t:'m',k:6});
  await players[3].expect({t:'m',h:0,d:{k:5}});
  await sleep(200);
  for (const c of [one,two,three]) assert(!c.log.some(m => m.t === 'm'),'a move for somebody who waits');
  assert(!players.some(c => c.log.some(m => m.d?.k === 6)));
  // The same tab asks once more, and with a new name: its turn stays.
  two.send({t:'wait',y:1});await two.expect({t:'line',y:1,n:2});
  two.send({t:'name',name:'Ия'});
  assert.deepEqual((await row(watch,w => w?.[1]?.[1] === 'Ия','new name')).w.map(q => q[0]),[1,2,3]);
  // Winter is free: he is kept for the first, and for nobody else.
  players[2].send({t:'up'});
  const kept = await row(watch,w => w?.some(q => q[2] >= 0),'called');
  assert.deepEqual(kept,{s:0,h:['Ма','Лу','Оля','Ян'],w:[[1,'Оля',2],[2,'Ия',-1],[3,'Юра',-1]]});
  for (const c of [two,three,watch,players[0],players[2]]) {
    c.send({t:'sit',y:1,h:2,s:0});
    await c.expect({t:'no',y:1,h:2});
  }
  assert.equal((await row(watch,w => w,'regular list')).h[0],'Ма','a player who asked for him has lost his own hero');
  one.send({t:'sit',y:1,h:2,s:1});
  await one.expect({t:'in',y:1,h:2,s:0});
  assert.deepEqual(await row(watch,w => w?.length === 2,'in'),{s:0,h:['Ма','Лу','Оля','Ян'],w:[[2,'Ия',-1],[3,'Юра',-1]]});
  // Two places at once, for two. The one says no: it is free for everybody.
  players[0].send({t:'up'});players[3].send({t:'up'});
  const both = await row(watch,w => w?.every(q => q[2] >= 0),'both called');
  assert.deepEqual(both.w.map(q => q[1]),['Ия','Юра']);assert.deepEqual(both.w.map(q => q[2]).sort(),[0,3]);
  const [,,his] = both.w[1];
  three.send({t:'up'});
  await row(watch,(w,h) => h[his] === null,'free');
  three.send({t:'sit',y:1,h:his,s:0});
  await three.expect({t:'in',y:1,h:his,s:0});
  // From the line into a yard of one's own: the hero is free at once.
  two.send({t:'sit',y:2,h:1,s:1});
  await two.expect({t:'in',y:2,h:1,s:1});
  list = await watch.yard(1,h => h[3-his] === null,'free again');
  assert.equal(list.y[0].w,undefined);assert.equal(list.y[1].h[1],'Ия');
  // From a place into a line: one person has one place.
  const last = await player(b,home,1,3-his,0,'Ева');
  two.send({t:'wait',y:1});await two.expect({t:'line',y:1,n:1});
  list = await watch.see(m => m.t === 'yards' && m.y[0].w?.length === 1,'moved to the line');
  assert.deepEqual(list.y[1],{s:0,h:[null,null,null,null]});
  await leave(watch,one,two,three,last,...players);
}

// Leases: a broken line, a closed page, a child who does not answer. Nobody else waits for long.
async function turns(a, b) {
  const home = secret(), watch = await lobby(b,home), players = await crew(a,b,home);
  const one = await waits(a,home,1,'Оля'), two = await waits(b,home,1,'Ия'), three = await waits(a,home,1,'Юра');
  // Another line with the same number, here through the other server: the turn stays, the older one hears of it.
  const again = await hello(b,home,'Оля',one.peer);
  await again.expect({t:'line',y:1,n:1});
  // `o`: that is no answer, he has not asked.
  await one.expect({t:'line',y:1,n:0,o:1});
  assert.equal(one.ws.readyState,WebSocket.OPEN);
  await leave(one);
  await sleep(300);
  again.ws.terminate();
  await sleep(1500);
  const back = await hello(a,home,'Оля',one.peer);
  await back.expect({t:'line',y:1,n:1});
  await sleep(6500);
  assert.deepEqual(watch.log.at(-1).y[0].w.map(q => q[1]),['Оля','Ия','Юра'],'nobody is overtaken because of a gap');
  // The page of the second one is gone for good.
  two.ws.terminate();
  let from = Date.now();
  await row(watch,w => w?.length === 2,'the grace of a turn');
  assert(Date.now()-from > 5500 && Date.now()-from < 14000);
  // Called and silent: after 15 seconds it is the turn of the next one, and the silent one hears why.
  players[1].send({t:'up'});
  await row(watch,w => w?.[0]?.[2] === 1,'called');
  from = Date.now();
  assert.deepEqual((await row(watch,w => w?.length === 1,'the next one',19000)).w,[[3,'Юра',1]]);
  assert(Date.now()-from > 14000 && Date.now()-from < 17500,'kept for '+(Date.now()-from)+' ms');
  await back.expect({t:'line',y:1,n:0,o:1});
  back.send({t:'wait',y:1});
  await back.expect({t:'line',y:1,n:1});
  assert.deepEqual((await row(watch,w => w?.length === 2,'once more')).w,[[3,'Юра',1],[1,'Оля',-1]],'at the end');
  // The one who is called closes his page: the hero comes to the next one with the grace, not later.
  from = Date.now();
  three.ws.terminate();
  assert.deepEqual((await row(watch,w => w?.length === 1 && w[0][2] === 1,'the next one')).w,[[1,'Оля',1]]);
  assert(Date.now()-from < 12000);
  back.send({t:'sit',y:1,h:1,s:0});
  await back.expect({t:'in',y:1,h:1,s:0});
  await leave(watch,back,...players);
}

// Whoever plays while somebody waits: a gap in the Wi-Fi of some seconds does not cost him his hero, or he
// would lose him only because there is a line. Whoever does not come back makes room after 20 seconds.
async function blink(a, b) {
  const home = secret(), watch = await lobby(b,home), players = await crew(a,b,home), one = await waits(b,home,1,'Оля');
  const from = Date.now();
  players[1].ws.terminate();players[2].ws.terminate();
  await sleep(11000);
  assert(!watch.log.some(m => m.t === 'yards' && m.y[0].w?.some(q => q[2] >= 0)),'called to the hero of somebody who is on his way back');
  const back = await hello(a,home,'Лу',players[1].peer);
  await back.expect({t:'in',y:1,h:1,s:0});
  const called = await row(watch,w => w?.[0]?.[2] >= 0,'the other one is gone',20000);
  assert.deepEqual(called,{s:0,h:['Ма','Лу','Оля','Ян'],w:[[1,'Оля',2]]});
  assert(Date.now()-from > 19000 && Date.now()-from < 28000,'kept for '+(Date.now()-from)+' ms');
  await leave(watch,back,one,players[0],players[3]);
}

async function fullLine(a, b) {
  const home = secret(), players = await crew(a,b,home,3), all = [];
  for (let n = 1; n <= 8; n++) all.push(await waits(n%2 ? a : b,home,3,'Я'+n));
  assert.deepEqual(all.map(c => c.line.n),[1,2,3,4,5,6,7,8]);
  const late = await waits(b,home,3,'Поздно');
  assert.deepEqual(late.line,{t:'line',y:3,n:0},'eight are enough');
  // Whoever has a place somewhere does not lose it for nothing.
  late.send({t:'sit',y:1,h:0,s:0});await late.expect({t:'in',y:1,h:0,s:0});
  late.send({t:'wait',y:3});await late.expect({t:'line',y:3,n:0});
  late.send({t:'name',name:'Тут'});await late.see(m => m.t === 'yards' && m.y[0].h[0] === 'Тут','still there');
  // Another eight may wait before another yard, and the first who goes makes room.
  late.send({t:'wait',y:1});await late.expect({t:'line',y:1,n:1});
  await late.see(m => m.t === 'yards' && m.y[0].w?.[0]?.[2] >= 0,'an empty yard calls at once');
  all[2].send({t:'up'});await sleep(200);
  late.send({t:'wait',y:3});await late.expect({t:'line',y:3,n:3});
  const m = await late.see(m => m.t === 'yards' && m.y[2].w?.length === 8,'full again');
  assert.deepEqual(m.y[2].w.map(q => q[0]),[1,2,4,5,6,7,8,3],'the number of a spot is not the turn');
  assert.deepEqual(m.y[0],{s:0,h:[null,null,null,null]});
  // All four go: four are called, in the order of the line.
  for (const c of players) c.send({t:'up'});
  const called = await late.see(m => m.t === 'yards' && m.y[2].w?.filter(q => q[2] >= 0).length === 4,'four called');
  assert.deepEqual(called.y[2].w.filter(q => q[2] >= 0).map(q => q[0]),[1,2,4,5]);
  await leave(late,...all,...players);
}

async function pictures(a, b) {
  const home = secret(), players = await crew(a,b,home), one = await waits(b,home,1,'Оля'), two = await waits(a,home,1,'Ия');
  const other = await player(a,home,2,0), looks = await lobby(b,home), stranger = await player(b,secret(),1,0);
  one.send({t:'say',n:1});
  for (const c of [...players,two]) await c.expect({t:'say',w:1,n:1});
  players[1].send({t:'say',n:3});
  for (const c of [players[0],players[2],players[3],one,two]) await c.expect({t:'say',h:1,n:3});
  // A child who drums on them: one gets through, and nobody is thrown out.
  await sleep(1600);
  for (let k = 0; k < 40; k++) one.send({t:'say',n:k%10});
  await sleep(1600);
  one.send({t:'say',n:9});
  await two.expect({t:'say',w:1,n:0});await two.expect({t:'say',w:1,n:9});
  looks.send({t:'say',n:2});other.send({t:'say',n:4});
  await sleep(300);
  assert.equal(one.ws.readyState,WebSocket.OPEN);
  for (const c of [other,looks,stranger]) assert(!c.log.some(m => m.t === 'say'),'heard in another yard, or without a place');
  assert(![...players,one,two].some(c => c.log.some(m => m.t === 'say' && (m.n === 2 || m.n === 4))));
  assert(!one.log.some(m => m.t === 'say' && m.w === 1) && !players[1].log.some(m => m.t === 'say' && m.h === 1),'my own word comes back');
  // That is no child any more.
  for (let k = 0; k < 97; k++) one.send({t:'say',n:1});
  assert.equal(await within(one.closed,'97 pictures'),1008);
  await leave(two,other,looks,stranger,...players);
}

async function game(a, b) {
  await Promise.all([lobbies(a,b),race(a,b),changePlace(a,b),parallel(a,b),drummed(a,b),drummedQuick(a,b),names(a,b),seasons(a,b),
    badFrames(a),limits(a),shortGap(a,b),theLine(a,b),turns(a,b),blink(a,b),fullLine(a,b),pictures(a,b)]);
}

async function main() {
  directory = await mkdtemp(join(tmpdir(),'yard-relay-'));
  const local = await app();
  const together = Promise.all([game(local,local),doors(local),slowReceiver()]);
  together.catch(() => {}); // reported below, after Redis has started
  if (spawnSync('redis-server',['--version'],{env}).status !== 0) {
    await together;
    return 'one server only, SKIP Redis: redis-server unavailable';
  }
  const store = await redis();
  const [a,b,doomed] = await Promise.all([0,1,2].map(() => app({VERCEL:'1',REDIS_URL:store.url})));
  const db = new Redis(store.url,{retryStrategy:() => null}), spy = db.duplicate(), overheard = [];
  for (const c of [db,spy]) c.on('error',() => {});
  spy.on('pmessage',(_,channel,packet) => overheard.push(channel+' '+packet));
  await spy.psubscribe('*');

  // A server that dies without a word: its places run out with the lease, while
  // the lease of a friend on a living server is renewed.
  async function killed() {
    const home = secret(), friend = await player(b,home,1,3,0,'Ян'), watch = await lobby(b,home);
    const one = await player(doomed,home,1,2,0,'Ким');
    await watch.yard(1,h => h[2] === 'Ким','sits');
    doomed.child.kill('SIGKILL');
    await one.closed;
    const from = Date.now();
    const last = await watch.yard(1,h => h[2] === null,'lease ran out',40000);
    assert(Date.now()-from > 8000,'a lease of 25 seconds, renewed every ten');
    assert.equal(last.y[0].h[3],'Ян','the friend still plays');
    assert(!friend.log.some(m => m.t === 'out'));
    await leave(watch,friend);
  }
  await Promise.all([together,game(a,b),familyOnly(a,store,db),lostLease(b,db),killed(),
    packets(a,b,db,overheard),oldWord(a,db),lastMoment(a,b),notHis(a,b),notHis(a,b,true),near(a,b),nearTheLine(a,b),lastPicture(a,b)]);

  const channels = new Set(overheard.map(line => line.split(' ')[0]));
  assert(overheard.length > 100 && [...channels].every(name => /^lili:(trial:)?yard:v1:[a-f0-9]{64}:[0-4]$/.test(name)));
  // The older socket of a tab hears of its loss at once, not with the next heartbeat.
  assert(overheard.some(line => /:0 x[a-f0-9]{32}$/.test(line)));
  const everything = overheard.join('\n')+'\n'+(await db.keys('*')).join('\n')+'\n'+printed.join('\n');
  for (const word of secrets) assert(!everything.includes(word),'a home or peer code left the server');
  assert(!/[А-Яа-яЁё]/.test(everything),'a name left the server');
  await restart(store,b,{disconnect() { db.disconnect(); spy.disconnect(); }});
  // Besides that only the diary of a line that has ended: times, and nobody in it.
  assert(printed.join('').split('\n').every(line => !line || /^Listening on \S+$/.test(line) ||
    /^line: \d+ s, delay \d+ ms, at worst \d+ ms, the page was silent \d+ times(, longest \d+ s)?$/.test(line)),'a server printed something');
  return 'two servers through Redis and one server alone';
}

try {
  const how = await main();
  console.log('PASS · shared yard: lobby, places, names, seasons, moves, limits, short gaps, leases, the line before a full yard, pictures · '+how);
} catch (error) {
  console.error(error);
  process.exitCode = 1;
} finally {
  for (const ws of sockets) ws.terminate();
  await Promise.all([...children].map(child => {
    const exit = once(child,'exit');
    child.kill();
    return exit;
  }));
  if (directory) await rm(directory,{recursive:true,force:true});
}
