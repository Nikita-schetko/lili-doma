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
  c.expect = async (wanted,ms) => assert.deepEqual(await c.see(m => m.t === wanted.t,wanted.t,ms),wanted);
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
  const bad = [m({k:-1}),m({k:1.5}),m({k:2147483648}),m({k:'1'}),m({k:null}),m({x:1}),m({h:1}),m({b:1}),m({b:[1]}),m({b:{}}),
    m({b:Array(5).fill([])}),m({b:[row(19)]}),m({e:Array(9).fill([])}),m({e:[row(11)]}),m({e:[['a']]}),m({e:[[null]]}),
    m({f:Array(9).fill([])}),m({f:[row(9)]}),m({f:[1]}),
    m({e:[[[]]]}),m({w:row(13)}),m({n:row(13)}),m({c:row(13)}),m({w:'123'}),m({w:[1000001]}),m({w:[true]}),
    '{"t":"m","w":[1e999]}','{"t":"m","__proto__":[1]}','{"t":"m","constructor":[1]}',
    {t:'sit',y:0,h:0,s:0},{t:'sit',y:5,h:0,s:0},{t:'sit',y:1,h:4,s:0},{t:'sit',y:1,h:-1,s:0},{t:'sit',y:1,h:0,s:2},
    {t:'sit',y:1,h:0},{t:'sit',y:'1',h:0,s:0},{t:'sit',y:1,h:0,s:0,take:1},{t:'up',y:1},{t:'season',s:'1'},{t:'season'},
    {t:'hi',home:key(),peer:key(),name:''},{t:'toString'},{t:'yards'},{t:['up']},{},[],'null','1','"up"','{','',Buffer.from('{"t":"up"}')];
  await Promise.all(bad.map(async frame => {
    const c = await player(a,secret(),1,0);
    c.ws.send(typeof frame === 'string' || Buffer.isBuffer(frame) ? frame : JSON.stringify(frame));
    assert.equal(await within(c.closed,'bad frame '+JSON.stringify(frame)),1008);
  }));
  const hi = {t:'hi',home:key(),peer:key(),name:''};
  await Promise.all([{...hi,home:'bad'},{...hi,home:[hi.home]},{...hi,peer:hi.peer.toUpperCase()+'g'},{...hi,x:1},{t:'hi'},
    {t:'up'},{t:'sit',y:1,h:0,s:0},{t:'m',k:1}].map(async frame => {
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

async function lostLease(a, db) {
  const home = secret(), c = await player(a,home,3,2,0,'Ия'), watch = await lobby(a,home);
  const tag = createHash('sha256').update(home).digest('hex');
  const mine = (await db.keys('*')).filter(k => k.includes(tag));
  assert.equal(mine.length,2,'one place and one season');
  for (const k of mine) {
    const ttl = await db.pttl(k);
    assert(ttl > 0 && ttl <= 15000,'every key runs out by itself');
  }
  await db.del(...mine);
  await c.expect({t:'out'},12000);
  await watch.yard(3,h => h[2] === null,'lost place');
  await leave(c,watch);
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

async function game(a, b) {
  await Promise.all([lobbies(a,b),race(a,b),changePlace(a,b),parallel(a,b),names(a,b),seasons(a,b),
    badFrames(a),limits(a),shortGap(a,b)]);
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
    const last = await watch.yard(1,h => h[2] === null,'lease ran out',30000);
    assert(Date.now()-from > 8000,'a lease of 15 seconds');
    assert.equal(last.y[0].h[3],'Ян','the friend still plays');
    assert(!friend.log.some(m => m.t === 'out'));
    await leave(watch,friend);
  }
  await Promise.all([together,game(a,b),familyOnly(a,store,db),lostLease(b,db),killed()]);

  const channels = new Set(overheard.map(line => line.split(' ')[0]));
  assert(overheard.length > 100 && [...channels].every(name => /^lili:(trial:)?yard:v1:[a-f0-9]{64}:[0-4]$/.test(name)));
  // The older socket of a tab hears of its loss at once, not with the next heartbeat.
  assert(overheard.some(line => /:0 x[a-f0-9]{32}$/.test(line)));
  const everything = overheard.join('\n')+'\n'+(await db.keys('*')).join('\n')+'\n'+printed.join('\n');
  for (const word of secrets) assert(!everything.includes(word),'a home or peer code left the server');
  assert(!/[А-Яа-яЁё]/.test(everything),'a name left the server');
  await restart(store,b,{disconnect() { db.disconnect(); spy.disconnect(); }});
  assert(printed.every(line => /^Listening on \S+\n$/.test(line)),'a server printed something');
  return 'two servers through Redis and one server alone';
}

try {
  const how = await main();
  console.log('PASS · shared yard: lobby, places, names, seasons, moves, limits, short gaps, leases · '+how);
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
