// What the common yard costs, and how it looks nevertheless: node tests/yard-thrift.mjs, about 45 seconds.
// The shared base of the family has 500 000 commands in a month, and friends are often on two servers. No
// browser and no existing database: own servers, a disposable Redis, and a door in front of it that can fail.
import assert from 'node:assert/strict';
import {spawn,spawnSync} from 'node:child_process';
import {createHash,randomBytes} from 'node:crypto';
import {once} from 'node:events';
import {createServer as tcp,connect} from 'node:net';
import {tmpdir} from 'node:os';
import {setTimeout as sleep} from 'node:timers/promises';
import {fileURLToPath} from 'node:url';
import Redis from 'ioredis';
import WebSocket from 'ws';
import {sessionCookie} from '../lib/access.js';
import {around,bornAt,instanceId,makeCall,makePost,pace,pack,stamp,unpack,week} from '../lib/yard-post.js';
import {makeCrew} from '../src/yard/crew.js';

// ---- The packets, in time that is turned by hand
const real = {now:performance.now,set:globalThis.setTimeout,clear:globalThis.clearTimeout};
let T = 1e6, jobs = [];
performance.now = () => T;
globalThis.setTimeout = (fn,ms) => { const j = {at:T+Math.max(0,ms||0),fn,unref() {}}; jobs.push(j); return j; };
globalThis.clearTimeout = j => { jobs = jobs.filter(q => q !== j); };
function turn(ms) {
  for (const end = T+ms;;) {
    const j = jobs.reduce((a,b) => b.at <= end && (!a || b.at < a.at) ? b : a,null);
    if (!j) { T = end; return; }
    jobs.splice(jobs.indexOf(j),1);
    T = Math.max(T,j.at);
    j.fn();
  }
}
function office() {
  const o = {packs:[],at:[]};
  o.post = makePost(list => { o.packs.push(list.map(q => q.move)); o.at.push(T); });
  o.all = () => [].concat(...o.packs);
  return o;
}
{
  // Two heroes run for ten seconds: every move goes along, in order, and few packets.
  const o = office();
  for (let k = 0; k < 100; k++) { for (const h of [0,1]) o.post.put(h,{k:2*k+h,b:[[h,k]]},1); turn(100); }
  turn(500);
  assert.deepEqual(o.all().map(m => m.k),Array.from({length:200},(_,i) => i));
  assert(o.packs.length <= 35,o.packs.length+' packets in ten seconds');
  assert(o.at.every((t,i) => !i || t-o.at[i-1] <= pace(1)+110),'the friends wait too long for the next one');
}
{
  // Nobody moves: a sign of life. A page takes a friend for lost after four seconds, and she needs the words that lie about.
  const o = office();
  for (let k = 0; k < 60; k++) { o.post.put(1,{k,b:[[1,5,5]],...(k%4 ? {} : {w:[k]})},1); turn(500); }
  assert(o.packs.length <= 18,o.packs.length+' packets for one who stands still');
  assert(o.at.every((t,i) => !i || t-o.at[i-1] <= 2600));
  assert.deepEqual(o.all().filter(m => m.w).map(m => m.w[0]),Array.from({length:15},(_,i) => 4*i).filter(k => k <= o.all().pop().k));
  // He goes on: the friends hear of it at once, and how he stood a moment ago.
  o.packs.length = 0; o.post.put(1,{k:99,b:[[1,6,5]]},1); turn(60);
  if (!o.packs.length) turn(pace(1));
  assert.deepEqual(o.all().slice(-2).map(m => m.k),[59,99]);
}
{
  // One event is out at once. Many in a row do not cost many packets, and none is lost.
  const o = office();
  o.post.put(2,{k:0,b:[[2,1]],e:[[1,0]]},1); turn(50);
  assert.equal(o.packs.length,1);
  for (let k = 1; k <= 60; k++) { o.post.put(2,{k,b:[[2,1]],e:[[1,k]]},1); turn(50); }
  turn(400);
  assert.deepEqual(o.all().map(m => m.e[0][1]),Array.from({length:61},(_,i) => i));
  assert(o.packs.length <= 13,o.packs.length+' packets for three seconds of events');
}
{
  // After a gap in the Wi-Fi everything comes at once. No packet is so long that the other server throws it away.
  const got = [], post = makePost(list => { got.push(...unpack(pack(list),() => true)); });
  for (let k = 0; k < 300; k++) post.put(k%3,{k,b:[[k%3,k]],e:[[1,k]]},1);
  turn(1000);
  assert.deepEqual(got.map(q => q[1].k),Array.from({length:300},(_,i) => i),'a long packet is lost');
}
assert(pace(1) >= 250 && pace(1) <= pace(2) && pace(2) <= pace(3) && pace(3) <= 450);
assert.deepEqual(unpack(pack([{hero:3,move:{k:1}},{hero:0,move:{k:2}}]),() => true),[[3,{k:1}],[0,{k:2}]]);
for (const bad of ['','{','null','7','{"a":1}','[1,2]','[[4,{}]]','[["0",{}]]',JSON.stringify(Array(200).fill([0,{}]))]) assert.deepEqual(unpack(bad,() => true),[]);

// ---- Where they meet: on the youngest server, and it is asked for only so often
{
  const [a,b,c] = [5,3,1].map(h => (Date.now()-h*3600000).toString(16).padStart(11,'0')+'abcde'), old = 'c3'.repeat(8), at = i => i+key()+'Имя';
  assert(a < b && b < c && c < instanceId() && bornAt(a) && !bornAt(old) && instanceId().length === 16 && instanceId() !== instanceId());
  assert.deepEqual(around([at(a),null,at(a),null],a),{others:0,old:false,to:''});
  assert.deepEqual(around([at(a),at(b),at(c),null],a),{others:2,old:false,to:c});
  assert.deepEqual(around([at(a),at(b),at(c),null],c),{others:2,old:false,to:''});
  assert.equal(around([at(a),at(old),null,null],a).to,'','a server of the version before cannot be found');
  assert.equal(around([at(a),at(old),null,null],a).old,true);
  assert.equal(around([null,at(c),null,null],a).to,'','nobody of mine is there');
  assert(stamp(Date.now()-3000) < instanceId() && instanceId() < stamp(Date.now()+3000) && stamp(Date.now()+week) < 'c3'.repeat(8),'their births can be compared as text');
  const call = makeCall(), asked = [];
  for (let s = 0; s < 7200; s += 5) { const n = call(c,2); if (n >= 0) asked.push([s,n]); T += 5000; }
  assert.deepEqual(asked.slice(0,5),[[0,0],[5,1],[15,0],[35,1],[75,0]]);
  assert(asked.length === 10 && asked[9][0] < 600,'it asks for ever: '+asked.length);
  assert.equal(call(c,1),0,'one has come over, now the other one');
  assert.equal(call(c,1),-1);
  assert.equal(call('',1),-1);
  assert.equal(call(c,1),0);
}

// ---- How it looks: he runs as evenly as over one server, only a little later
// `far`: he is on another server. 'both': every six seconds he goes over there, or comes back.
function watch(far, others, seed) {
  jobs = [];
  const body = () => ({x:.4,y:.018,z:.3,floor:.018,heading:0,pace:0,speed:0,air:false,v:0,windup:0,impact:0,way:[],out:true});
  const flat = () => { const l = {girl:body(),dog:body(),cat:body(),red:body()}; l.cat.out = l.red.out = false; return {l,body:h => l[h],handed() {},heard() {}}; };
  const A = flat(), B = flat(), random = () => ((seed = Math.imul(seed,1664525)+1013904223>>>0)/4294967296), last = [0,0], heard = [];
  let dice = 5;
  const lag = () => 8+((dice = Math.imul(dice,1664525)+1013904223>>>0)/4294967296)*14;
  const wire = (way,fn) => { const at = last[way] = Math.max(last[way],T+lag()); setTimeout(fn,at-T); };
  const post = makePost(list => { for (const {move} of list) wire(1,() => b.take(1,{...move,p:pace(others)})); });
  const from0 = T, away = () => far === 'both' ? Math.floor((T-from0)/6000)%2 : far; let was = 0;
  const a = makeCrew({place:'home',now:() => T/1000,send:m => { const there = away(); if (was && !there) wire(0,() => post.flush()); was = there; wire(0,() => there ? post.put(1,m,others) : wire(1,() => b.take(1,m))); }});
  const b = makeCrew({place:'home',now:() => T/1000+37,hear:(h,n,v) => heard.push([n,v[0],T])});
  a.open('dog',['А','Б',null,null]); b.open('girl',['А','Б',null,null]); a.bind(A); b.bind(B);
  const q = A.l.dog, truth = [], seen = [], told = []; let w = {t:0};
  for (let i = 0; i < 60*45; i++) {
    turn(1000/60);
    if ((w.t -= 1/60) < 0) {
      w = {t:.4+random()*1.8,go:random() < .25 ? 0 : 1.2+random()*1.2,h:(random()*2-1)*3};
      told.push(i); a.tell('bark',told.length);
    }
    q.heading += Math.max(-.12,Math.min(.12,w.h-q.heading));
    q.pace += Math.max(-.15,Math.min(.15,w.go-q.pace));
    q.x += Math.sin(q.heading)*q.pace/60; q.z += Math.cos(q.heading)*q.pace/60;
    a.pose(1/60); a.flush(); b.pose(1/60);
    truth.push({x:q.x,z:q.z,pace:q.pace}); seen.push({x:B.l.dog.x,z:B.l.dog.z});
  }
  const off = (i,d) => Math.hypot(seen[i].x-truth[i-d].x,seen[i].z-truth[i-d].z), from = 300, n = seen.length-from;
  let best = {e:1e9};
  for (let d = 0; d < 50; d++) { let e = 0; for (let i = from; i < seen.length; i++) e += off(i,d)/n; if (e < best.e) best = {d,e}; }
  let uneven = 0, fast = 0, worst = 0;
  for (let i = from; i < seen.length; i++) {
    const step = Math.hypot(seen[i].x-seen[i-1].x,seen[i].z-seen[i-1].z)*60;
    uneven += (step-truth[i-best.d].pace)**2/n; fast = Math.max(fast,step); worst = Math.max(worst,off(i,best.d));
  }
  assert.deepEqual(heard.map(e => e[1]),told.map((_,i) => i+1).slice(0,heard.length),'his voice is lost or in disorder');
  assert(told.length-heard.length < 3);
  return {late:best.d/60,uneven:Math.sqrt(uneven),fast,worst};
}
for (const [others,limit] of [[1,.5],[2,.55],[3,.62]]) for (const seed of [3,14,27]) {
  const one = watch(false,1,seed), two = watch(true,others,seed), say = JSON.stringify([one,two]);
  assert(two.uneven < one.uneven*1.25+.02,'he runs unevenly: '+say);
  assert(two.fast < 3.6 && two.worst < .12,'he jumps: '+say);
  assert(two.late < limit && one.late < .19,'he is seen too late: '+say);
  if (seed === 3) console.log(`${others+1} servers: seen ${(two.late*1000).toFixed(0)} ms later (one server ${(one.late*1000).toFixed(0)}), steps uneven by ${two.uneven.toFixed(2)} m/s (${one.uneven.toFixed(2)})`);
}
for (const seed of [3,14,27]) {
  const q = watch('both',2,seed);
  assert(q.fast < 6,'he jumps when he goes over to another server: '+JSON.stringify(q));
}
{
  // He says one thing over his old line and the next one over the new one, and the packet with the first comes last.
  jobs = [];
  const heard = [], flat = {girl:{out:true},dog:{out:false},cat:{out:false},red:{out:false}}, gone = [];
  const crew = makeCrew({place:'home',now:() => T/1000,hear:(h,n,v) => heard.push(h+v[0]),emit:(n,d) => { if (n === 'gone') gone.push(d.hero); }});
  crew.open('girl',['А','Б','В',null]); crew.bind({body:h => flat[h],handed() {},heard() {}});
  const say = (h,k,n,p) => crew.take(h,{k:Math.round(T)+k,b:[[h,5,5]],c:[1],...(n ? {e:[[1,n]]} : {}),...(p ? {p} : {})}), run = s => { for (let i = 0; i < s*30; i++) { turn(1000/30); crew.pose(1/30); } };
  say(1,0,0,300); say(2,0,0,300); run(.1);
  say(1,-20,2); say(2,-90,8,300); say(1,-120,1,300); say(2,-60,9,300); run(1);
  assert.deepEqual(heard.filter(q => q[0] === 'd'),['dog1','dog2'],'first the second word and then the first');
  assert.deepEqual(heard.filter(q => q[0] === 'c'),['cat8','cat9']);
  // He stands still, so he says something every two seconds, and the Wi-Fi has a gap of three: he has not gone.
  say(1,0,0,300); say(2,0,0); run(4.8);
  assert.deepEqual(gone,['cat'],'a friend who only stands still is told goodbye');
  run(2.5);
  assert.deepEqual(gone,['cat','dog'],'he is not there any more');
}
{
  // A cat who sits still up on the wall: two of his messages may be two seconds apart. He does not fall down for that.
  jobs = [];
  const crew = makeCrew({now:() => T/1000}), body = y => ({x:5,z:7,y,floor:y,heading:0,pace:0,speed:0,air:false,v:0,windup:0,impact:0,way:[]});
  const walk = {girl:body(.018),dog:body(.018),cat:body(1.2),tom:{out:true,on:false,wants:null,den:null},tasks:[],who:'girl',busy:() => false,stop() {},nav:{move:() => .018,valid:() => true}};
  crew.open('girl',['А',null,'К',null]); crew.bind(walk);
  const say = p => crew.take(2,{k:Math.round(T),b:[[2,500,700,100,0,120]],c:[0],...(p ? {p} : {})}), run = s => { for (let i = 0; i < s*30; i++) { turn(1000/30); crew.pose(1/30); } };
  say(300); run(.3); for (let i = 0; i < 4; i++) { say(300); run(2); assert(walk.cat.y > 1.1,'he falls from the wall while he sits there'); }
  run(2); assert(walk.cat.y < .1,'nobody is there any more, and he hangs in the air');
}
{
  // In the very middle of the flat, with nothing but zeros to say: she is still there, and it ends.
  const page = spawnSync(process.execPath,['--input-type=module','-e',`import {makeCrew} from ${JSON.stringify(new URL('../src/yard/crew.js',import.meta.url).href)};
    const c=makeCrew({place:'home',send:m=>{console.log(JSON.stringify(m.b));process.exit()}});c.open('girl',['А','Б',null,null]);c.bind({body:h=>h==='girl'?{x:0,z:0,y:0,heading:0,out:true}:{out:false},handed(){},heard(){}});c.flush(true)`],{timeout:5000});
  assert.equal(String(page.stdout).trim(),'[[0,0,0,0]]','the page stands still for ever');
}
performance.now = real.now; globalThis.setTimeout = real.set; globalThis.clearTimeout = real.clear;

// ---- Two servers and one Redis: what does it cost?
if (spawnSync('redis-server',['--version']).status !== 0) {
  console.log('PASS · thrift of the common yard: packets, meeting, looks · SKIP the costs: redis-server unavailable');
  process.exit(0);
}
function key() { return randomBytes(16).toString('hex'); }
const root = fileURLToPath(new URL('../',import.meta.url)), password = key(), children = new Set(), sockets = new Set();
const cookie = (await sessionCookie(password)).split(';')[0], tagOf = home => createHash('sha256').update(home).digest('hex');
const guard = setTimeout(() => { console.error('Timed out'); for (const c of children) c.kill(); process.exit(1); },58000);
async function start(command, args, options, ready) {
  const child = spawn(command,args,{...options,stdio:['ignore','pipe','pipe']});
  children.add(child); child.words = '';
  child.once('exit',() => children.delete(child));
  return new Promise((resolve,reject) => {
    child.once('error',reject);
    child.once('exit',() => reject(new Error(command+' stopped')));
    child.stderr.on('data',d => { child.words += d; });
    child.stdout.on('data',d => { const m = ready.exec(String(d)); if (m) resolve({child,origin:m[1]}); });
  });
}
const app = (REDIS_URL, extra={}) => start(process.execPath,['server.mjs'],{cwd:root,env:{PATH:process.env.PATH,HOST:'127.0.0.1',PORT:'0',FAMILY_PASSWORD:password,VERCEL:'1',REDIS_URL,...extra}},/Listening on (http:\S+)/);
const free = async () => { const s = tcp().listen(0,'127.0.0.1'); await once(s,'listening'); const {port} = s.address(); await new Promise(done => s.close(done)); return port; };

// The door in front of Redis. `answer(command)` may give an error of its own, or another answer (*, : or $), or wait, or
// swallow it (null); `mute` keeps back what Redis says, `still` only what it says to those who listen, `late` only to the others. lines: how many have come.
async function door(port) {
  const d = {answer:null,mute:false,still:false,late:false,lines:0,seen:[],ups:new Set()};
  const server = tcp(down => {
    const up = connect(port,'127.0.0.1');
    d.lines++;
    let rest = Buffer.alloc(0), last = Promise.resolve(), kept = [];
    d.ups.add(up);
    const waits = () => d.mute || (up.sub ? d.still : d.late);
    const flow = setInterval(() => { if (!waits()) { kept.forEach(q => down.write(q)); kept = []; } },20);
    up.on('data',q => { if (up.deaf && q.includes('unsubscribe')) { up.deaf = false; return; } if (waits() || kept.length) kept.push(q); else down.write(q); });
    for (const [one,other] of [[up,down],[down,up]]) { one.on('error',() => {}); one.on('close',() => { clearInterval(flow); d.ups.delete(up); other.destroy(); }); }
    down.on('data',q => {
      rest = Buffer.concat([rest,q]);
      for (;;) {
        // *3\r\n$3\r\nSET\r\n…
        let at = rest.indexOf('\r\n'), words = [];
        if (at < 0) return;
        const n = +rest.subarray(1,at); at += 2;
        for (let i = 0; i < n; i++) {
          const e = rest.indexOf('\r\n',at); if (e < 0) return;
          const l = +rest.subarray(at+1,e); if (rest.length < e+2+l+2) return;
          words.push(rest.subarray(e+2,e+2+l).toString()); at = e+2+l+2;
        }
        const raw = rest.subarray(0,at); rest = rest.subarray(at);
        last = last.then(async () => {
          const no = d.answer ? await d.answer(words,up) : '';
          d.seen.push(words[0].toLowerCase());
          if (words[0].toLowerCase() === 'subscribe') up.sub = true;
          if (no) down.write(/^[*:$]/.test(no) ? no : '-'+no+'\r\n'); else if (no !== null) up.write(raw);
        });
      }
    });
  });
  server.listen(0,'127.0.0.1');
  await once(server,'listening');
  return Object.assign(d,{url:'redis://127.0.0.1:'+server.address().port,close:() => server.close()});
}

function socket(app, home, name='', peer=key(), greets=true) {
  const ws = new WebSocket(app.origin.replace('http:','ws:')+'/api/yard',{origin:app.origin,headers:{cookie}}), c = {ws,peer,home,log:[],read:0,send:m => ws.readyState === 1 && ws.send(JSON.stringify(m))};
  sockets.add(ws); ws.on('error',() => {});
  ws.on('message',d => { c.log.push(JSON.parse(d)); });
  c.closed = new Promise(done => ws.once('close',code => { c.code = code; done(code); }));
  c.greet = () => c.send({t:'hi',home,peer,name});
  ws.once('open',() => { if (greets) c.greet(); });
  c.see = async (fits,label,ms=9000) => {
    const end = Date.now()+ms;
    for (;;) {
      while (c.read < c.log.length) { const m = c.log[c.read++]; if (fits(m)) return m; }
      if (c.code) throw new Error('Closed with '+c.code+': '+label);
      if (Date.now() > end) throw new Error('Timed out: '+label);
      await sleep(15);
    }
  };
  return c;
}
async function player(app, home, h, y=1, s=0) {
  const c = socket(app,home); await c.see(m => m.t === 'yards','the first list');
  c.send({t:'sit',y,h,s}); await c.see(m => m.t === 'in','a place'); c.h = h; return c;
}
// A child before a full yard.
async function waiter(app, home, name='', y=1) {
  const c = socket(app,home,name); await c.see(m => m.t === 'yards','the first list');
  c.send({t:'wait',y}); c.n = (await c.see(m => m.t === 'line' && m.n,'a turn')).n; return c;
}

const port = await free();
await start('redis-server',['--bind','127.0.0.1','--port',String(port),'--save','','--appendonly','no','--protected-mode','yes'],{cwd:tmpdir(),env:{PATH:process.env.PATH}},/(ready to accept connections)/i);
const store = 'redis://127.0.0.1:'+port, db = new Redis(store);
db.on('error',() => {}); // at the very end it is gone before me
const a = await app(store), b = await app(store); // b is the younger one

// Everything that Redis does is one command, also inside a script. Each home is counted by itself.
const spy = (await db.monitor()).on('error',() => {}), counts = new Map(), kinds = new Map(), told = [];
spy.on('monitor',(_,words) => {
  // The games for two write the code of their room itself, see lookIn().
  const m = /yard:v1:\{?([a-f0-9]{64})|duo:v1:\{([a-f0-9]{32})\}/.exec(words.join(' ')); if (!m) return;
  m[1] = m[1] || m[2];
  counts.set(m[1],(counts.get(m[1]) || 0)+1);
  const k = m[1]+' '+words[0].toLowerCase(); kinds.set(k,(kinds.get(k) || 0)+1);
  // What goes over channel 0 of a home: a change, a broken line, pictures.
  if (/^publish$/i.test(words[0]) && /:0$/.test(words[1])) told.push([m[1],words[2]]);
});
async function cost(name, places, mode, limit, waits=[]) {
  const home = key(), tag = tagOf(home), all = await Promise.all(places.map((at,h) => mode === 'lobby' ? socket(at,home) : player(at,home,h)));
  for (const at of waits) all.push(await waiter(at,home));
  let k = 0;
  const timer = setInterval(() => {
    k++;
    for (const c of all) if (c.n) continue; else if (mode === 'run') c.send({t:'m',k,b:[[c.h,k%900,k%700,k%600,242,2]],c:[0]}); else if (mode === 'stand' && !(k%5)) c.send({t:'m',k,b:[[c.h,5,7,1,0,2]],c:[0]});
  },100);
  await sleep(3000);
  const before = counts.get(tag) || 0, news = all.map(c => c.log.length);
  await sleep(10000);
  const each = ((counts.get(tag) || 0)-before)/10;
  clearInterval(timer);
  // The pages hear the list as often as before: they take a server for lost that is silent for twelve seconds.
  all.forEach((c,i) => assert(c.log.slice(news[i]).filter(m => m.t === 'yards').length >= 2,name+': a page hears no list'));
  assert(!all.some(c => c.n && c.log.some(m => m.t === 'm' || m.t === 'meet')),name+': a move for somebody who waits, or he is asked to go elsewhere');
  assert(each <= limit,`${name}: ${each} commands a second, the limit is ${limit}: `+[...kinds].filter(q => q[0].startsWith(tag)).map(q => q[0].slice(65)+' '+q[1]).join(', '));
  for (const c of all) c.ws.close();
  return `${name} ${each.toFixed(1)} a second, ${(500000/3600/Math.max(each,.001)).toFixed(0)} hours a month`;
}

// «Кто играет?» looks in at the games for two as long as it is open, see src/peep.js: cheaper than anybody there.
async function lookIn() {
  const room = key(), paid = () => counts.get(room) || 0, say = (role,visible) => ({t:'hall',room,role,peer:key(),mode:'race',visible});
  const line = async (app, first) => { const ws = new WebSocket(app.origin.replace('http:','ws:')+'/api/duo',{origin:app.origin,headers:{cookie}}); sockets.add(ws); ws.log = []; ws.on('error',() => {}); ws.on('message',d => ws.log.push(JSON.parse(d))); await once(ws,'open'); ws.send(JSON.stringify(first)); return ws; };
  async function during(ms) { await sleep(300); const before = paid(); await sleep(ms); return (paid()-before)/ms*1000; }
  const one = await line(a,say('dog',0)), empty = await during(9000);
  assert(one.log.length >= 3 && one.log.every(m => m.cat === 'gone' && m.dog === 'here'),'he hears nothing of the empty room');
  assert(empty <= .5,'a look into an empty room: '+empty+' commands a second');
  // Somebody waits there: his place costs the same as ever, so only the looks are counted.
  const waits = await line(b,{t:'join',room,role:'cat',peer:key()}); await sleep(3300);
  assert.equal(one.log[one.log.length-1].cat,'ready');
  const looks = () => (kinds.get(room+' exists') || 0)+(kinds.get(room+' mget') || 0), before = looks(); await sleep(9000);
  assert(looks()-before <= 8,(looks()-before)+' commands in nine seconds');
  one.close(); waits.close(); await sleep(300);
  const after = paid(); await sleep(3500); assert.equal(paid(),after,'he has gone, and the base is still asked');
  return `a look at the games for two ${empty.toFixed(1)} a second, ${((looks()-before)/9).toFixed(1)} when somebody is there`;
}

// The month is used up. One line in the log, one calm word to the pages, and then nobody asks the base any more.
async function limitReached() {
  const at = await door(port), c = await app(at.url), home = key(), one = await player(c,home,0), two = await player(c,home,1), more = await Promise.all([2,3].map(h => player(c,home,h))), idle = await waiter(c,home);
  at.answer = words => /^(ping|auth|info|hello|client)$/i.test(words[0]) ? '' : 'ERR max requests limit exceeded. Limit: 500000, Usage: 500002. See https://upstash.com/docs/redis/troubleshooting/max_requests_limit for details';
  // Somebody is through the door and has not said who he is, and a second word waits behind the first.
  const early = [socket(c,home,'',key(),false),socket(c,key(),'',key(),false)];
  await Promise.all(early.map(q => once(q.ws,'open')));
  const lines = at.lines;
  one.send({t:'name',name:'Ия'});one.send({t:'season',s:1});
  for (const q of [one,two,...more,idle]) {
    assert.deepEqual(await q.see(m => m.t === 'off','the word'),{t:'off',why:'rest'});
    assert.equal(await q.closed,1013);
  }
  await sleep(100);
  const before = at.seen.filter(w => w !== 'ping').length;
  for (const q of early) {
    q.greet();
    assert.equal(await q.closed,1013);
    assert.deepEqual(q.log,[{t:'off',why:'rest'}]);
  }
  await sleep(300);
  assert.equal(at.lines,lines,'a new connection to a base that rests');
  for (let i = 0; i < 8; i++) {
    const next = socket(c,home);
    assert.equal(await next.closed,1013);
    assert.deepEqual(next.log,[{t:'off',why:'rest'}]);
  }
  assert.equal(at.seen.filter(w => w !== 'ping').length,before,'the base is still asked');
  assert.match(c.child.words,/^yard: [^\n]+\n$/,'one line');
  for (const word of [home,one.peer,password,tagOf(home),'127.0.0.1','Ия']) assert(!c.child.words.includes(word));
  c.child.kill();
  // A server that is born into it cannot even say hello.
  at.answer = words => /^(ping|auth|info)$/i.test(words[0]) ? '' : 'ERR max requests limit exceeded. Limit: 500000, Usage: 500002.';
  const late = await app(at.url), three = socket(late,home);
  assert.equal(await three.closed,1013);
  assert.deepEqual(three.log,[{t:'off',why:'rest'}]);
  assert.match(late.child.words,/^yard: [^\n]+\n$/);
  late.child.kill(); at.close();
}

// An answer that belongs to another question. Nobody believes it, and everybody comes again over a new connection and
// finds his place. In the middle of it a friend knocks with `near`: that looks into the last list, and the server lives on.
async function wrongAnswer() {
  const at = await door(port), c = await app(at.url), CRLF = String.fromCharCode(13,10), nobody = '$-1'+CRLF, list = (n,first=nobody) => '*'+n+CRLF+first+nobody.repeat(n-1);
  let gone = false;
  c.child.once('exit',() => { gone = true; });
  // `ask`: which question gets the wrong answer. A place and no list, a list with a piece of something else in it, a list
  // that is too short. And for a tap on a hero: a number, a list, a place that does not exist.
  for (const [ask,text] of [['mget','*3'+CRLF+':1'+CRLF+'$1'+CRLF+'0'+CRLF+':0'+CRLF],['mget',list(68,':1'+CRLF)],['mget',list(68,'$2'+CRLF+'no'+CRLF)],['mget',list(20)],
    ['eval',':1'+CRLF],['eval',list(68)],['eval','*3'+CRLF+':17'+CRLF+'$1'+CRLF+'0'+CRLF+':0'+CRLF]]) {
    const home = key(), one = await player(c,home,0), other = await player(c,key(),0), lines = at.lines;
    let told = false;
    at.answer = words => { if (told || words[0].toLowerCase() !== ask) return ''; told = true; return text; };
    // His own word gets it, or the look after it.
    one.send({t:'sit',y:1,h:2,s:0});
    const say = ask+' '+text.slice(0,9).replace(/\s+/g,' ');
    for (const end = Date.now()+3000; !told && Date.now() < end;) await sleep(10);
    await sleep(120);
    const near = new WebSocket(c.origin.replace('http:','ws:')+'/api/yard',{origin:c.origin,headers:{cookie}});
    near.on('error',() => {}); sockets.add(near);
    near.on('open',() => { near.send(JSON.stringify({t:'near',i:'0'.repeat(16)}));near.send(JSON.stringify({t:'hi',home,peer:key(),name:''})); });
    await sleep(200);
    assert(told && !gone && c.child.exitCode === null,'the server has come to its end: '+say);
    assert.deepEqual(await Promise.race([Promise.all([one.closed,other.closed]),sleep(1000)]),[1013,1013],'somebody believes it: '+say);
    const back = socket(c,home,'',one.peer);
    assert.equal((await back.see(m => m.t === 'in','his place: '+say)).h,ask === 'mget' ? 2 : 0);
    assert(at.lines > lines,'the same connection again: '+say);
    for (const q of [back,near]) (q.ws || q).close();
  }
  // It cuts the lines of all families, so the log has to say it, and nothing of theirs.
  assert.equal(c.child.words,'yard: a wrong answer of the shared base, a new connection to it\n'.repeat(7));
  c.child.kill(); at.close();
}

// What the scripts were asked to do, one after the other.
const wish = words => words[0].toLowerCase() === 'eval' ? words[3+Number(words[2])] : '';
// A child who drums on the buttons, ten times in a second, as nobody can for long. He is not thrown out, every question
// has its answer, he gets what he asked for last, and the base has heard of it only now and then.
async function drumming() {
  const home = key(), tag = tagOf(home), cost = () => counts.get(tag) || 0, c = socket(a,home); await c.see(m => m.t === 'yards','the first list');
  // As quick as a child can choose, nothing is held back.
  for (const y of [1,2,3]) { c.send({t:'wait',y});assert((await c.see(m => m.t === 'line' && m.y === y,'a turn',900)).n === 1); }
  // Once more the same, or no other name: nothing is different then, and nobody is asked.
  await sleep(500);
  const calm = cost();
  for (let i = 0; i < 8; i++) { c.send({t:'wait',y:3});if (i%2) c.send({t:'name',name:''}); }
  for (let i = 0; i < 8; i++) assert.deepEqual(await c.see(m => m.t === 'line','the same turn',900),{t:'line',y:3,n:1});
  assert(cost()-calm <= 1,'nothing has changed, and it costs '+(cost()-calm));
  await sleep(1000);
  const before = cost(), asked = [], from = c.log.length;
  for (let k = 0; k < 90; k++) {
    const y = k%2+1;
    if (k%5 === 4) c.send({t:'sit',y,h:k%4,s:0}); else c.send({t:'wait',y});
    asked.push(k%5 === 4 ? 'h'+(k%4) : 'y'+y); await sleep(100);
  }
  c.send({t:'wait',y:4}); asked.push('y4');
  assert((await c.see(m => m.t === 'line' && m.y === 4,'what he asked for last',4500)).n === 1);
  const paid = cost()-before, told = c.log.slice(from).filter(m => /^(line|in|no)$/.test(m.t));
  assert(paid < 230,paid+' commands for ten seconds of drumming');
  assert.deepEqual(told.filter((m,i) => !(m.t === 'line' && !m.n && told[i-1]?.t === 'line' && told[i-1].y === m.y)).map(m => m.t === 'line' ? 'y'+m.y : 'h'+m.h),asked,'a question without an answer, or in disorder');
  assert.equal(c.ws.readyState,1); c.ws.close();
  return 'ten seconds of drumming on the buttons cost '+paid+' commands';
}
// He goes, and the base is slow: nothing of all that he had asked for keeps his place now. Only a word that he goes counts.
async function backlog() {
  const at = await door(port), c = await app(at.url), guest = await player(c,key(),0);
  for (const up of [false,true]) {
    const one = await player(c,key(),0), place = 'lili:yard:v1:{'+tagOf(one.home)+'}:1', done = [];
    at.answer = async words => {
      if (!wish(words) || words[3] !== place) return '';
      if (done.push(wish(words)) === 1) await sleep(700);
      return '';
    };
    for (let k = 0; k < 7; k++) one.send(k%2 ? {t:'season',s:1} : {t:'name',name:'Я'+k});
    await sleep(200);
    if (up) one.send({t:'up'});
    one.ws.close();
    await sleep(1000);
    assert.deepEqual(done,['name',up ? 'up' : 'leave'],'what nobody wants any more is done all the same');
    const left = await db.pttl(place);
    assert(up ? left < 0 : left > 0 && left <= 6000,'his place is kept for '+left+' ms');
  }
  assert.equal(guest.ws.readyState,1);
  c.child.kill(); at.close();
}

// The names are there, and the friends do not see each other: a subscription that is not there. Everybody who
// needs it waits for it, and when it fails all of them come again.
async function noSubscription() {
  const at = await door(port), c = await app(at.url), home = key(), channel = 'lili:yard:v1:'+tagOf(home)+':1';
  const friend = await player(b,home,3);
  let fail = true;
  at.answer = async words => {
    if (words[0].toLowerCase() !== 'subscribe' || words[1] !== channel || !fail) return '';
    fail = false; await sleep(700); return 'ERR try again';
  };
  const one = socket(c,home), two = socket(c,home);
  await Promise.all([one,two].map(q => q.see(m => m.t === 'yards','the first list')));
  one.send({t:'sit',y:1,h:0,s:0}); await sleep(200); two.send({t:'sit',y:1,h:1,s:0});
  assert.deepEqual(await Promise.all([one.closed,two.closed]),[1013,1013]);
  assert(![one,two].some(q => q.log.some(m => m.t === 'in')),'he is in the yard and hears nobody');
  const again = [one,two].map(q => socket(c,home,'',q.peer));
  await Promise.all(again.map(q => q.see(m => m.t === 'in','the place is still his')));
  friend.send({t:'m',k:3});
  await Promise.all(again.map(q => q.see(m => m.t === 'm' && m.d.k === 3,'his friend')));

  // It vanishes without a word, the line itself is well. The echo of the heartbeat does not come back.
  for (const up of at.ups) if (up.sub) { up.deaf = true; up.write(`*2\r\n$11\r\nUNSUBSCRIBE\r\n$${channel.length}\r\n${channel}\r\n`); }
  const from = Date.now();
  await sleep(500);
  friend.send({t:'m',k:4}); await sleep(600);
  assert(!again[0].log.some(m => m.t === 'm' && m.d.k === 4),'the test has not cut it');
  // One late answer of the base is no reason to send everybody away.
  let once = true;
  at.answer = words => { const no = once && /^eval$/i.test(words[0]) && words[1].includes('renewed'); if (no) once = false; return no ? 'ERR try again' : ''; };
  const timer = setInterval(() => friend.send({t:'m',k:5}),500);
  await again[0].see(m => m.t === 'm' && m.d.k === 5,'it is not looked for',42000);
  clearInterval(timer);
  assert(!once && again.every(q => q.ws.readyState === 1 && !q.log.some(m => m.t === 'out')),'he is thrown out for it');
  c.child.kill(); at.close();
  return ((Date.now()-from)/1000).toFixed(0)+' s until a lost subscription is there again';
}

// A base that does not answer PING on a line that listens. The open question would swallow the answer of the next
// SUBSCRIBE, and no yard would open any more. So everybody comes once more, and then all is well.
async function noPing() {
  const at = await door(port); let asked = 0;
  at.answer = (words,up) => { if (up.sub && /^ping$/i.test(words[0])) { asked++; return null; } return ''; };
  const c = await app(at.url), home = key(), first = socket(c,home);
  first.see(m => m.t === 'yards','the list').then(() => first.send({t:'sit',y:1,h:3,s:0}),() => {});
  assert.equal(await Promise.race([first.closed,sleep(6000)]),1013,'he waits for ever');
  const one = await player(c,home,0);
  await sleep(6000);
  const two = await player(c,home,1,2), three = await player(c,home,2,2);
  two.send({t:'m',k:3});
  await three.see(m => m.t === 'm' && m.d.k === 3,'his friend');
  assert(one.ws.readyState === 1 && asked === 1,'it is asked again and again');
  c.child.kill(); at.close();
}

// Four play on one server and three wait, two of them on another. The base hears of them only every ten seconds, but
// a hero who is given up is offered within a second, and after fifteen seconds without an answer to the next one: not
// with the next beat. A turn never runs out in between, and one change is not a storm of commands.
async function calledFar() {
  const home = key(), tag = tagOf(home), four = [], from = Date.now(), turn = n => 'lili:yard:v1:{'+tag+'}:w'+n;
  for (let h = 0; h < 4; h++) four.push(await player(a,home,h));
  const one = await waiter(b,home,'Оля'), two = await waiter(a,home,'Ия'), three = await waiter(b,home,'Юра');
  let least = 1e9;
  const look = setInterval(() => { for (const n of [1,2,3]) db.pttl(turn(n)).then(ms => { if (ms >= 0) least = Math.min(least,ms); },() => {}); },400);
  const called = (c, name, h, ms) => c.see(m => m.t === 'yards' && m.y[0].w?.some(q => q[1] === name && q[2] === h),name+' is called',ms);
  // Between two beats of both servers, and so is the end of the fifteen seconds.
  await sleep(12150-(Date.now()-from));
  // The questions of this test are commands, too: the last of them are not counted.
  clearInterval(look); await sleep(150);
  assert(least > 9000 && least < 25000,'a turn has only '+least+' ms left between two beats');
  const before = counts.get(tag), given = Date.now();
  four[2].send({t:'up'});
  await Promise.all([one,two,three,four[0]].map(c => called(c,'Оля',2,1500)));
  assert(Date.now()-given < 1000,'called after '+(Date.now()-given)+' ms');
  await sleep(600);
  const cost = counts.get(tag)-before;
  assert(cost <= 12,cost+' commands for one hero who is given up');
  // She is not there. The next one is on the server of those who play, and everybody hears of it.
  await Promise.all([one,two,three].map(c => called(c,'Ия',2,17000)));
  const late = Date.now()-given;
  assert(late > 14500 && late < 16300,'the next one is called after '+late+' ms');
  assert(one.log.some(m => m.t === 'line' && m.n === 0) && ![two,three].some(c => c.log.some(m => m.t === 'line' && !m.n)),'she is told, and nobody else');
  two.send({t:'sit',y:1,h:2,s:0}); await two.see(m => m.t === 'in','he comes in');
  // Whoever is called and closes the page: the next one has the hero with the end of his grace, on whatever server.
  const last = await waiter(a,home,'Ева');
  four[1].send({t:'up'}); await called(last,'Юра',1,1500);
  const gone = Date.now(); three.ws.terminate();
  await called(last,'Ева',1,9000);
  assert(Date.now()-gone > 5500 && Date.now()-gone < 7300,'after '+(Date.now()-gone)+' ms');
  for (const c of [...four,one,two,last]) c.ws.close();
  return 'called on another server with '+cost+' commands, the next one after '+(late/1000).toFixed(1)+' s';
}

// Called, he says no, and yes again at once: he has the same spot and the same hero, and fifteen seconds of his own. Their
// end is not left to the next beat either, which comes after ten and after twenty seconds. `slow`: a look from before he
// said no has its answer only afterwards, and there he is still called. His own words are on their way for half a second.
async function calledTwice(slow) {
  const at = slow && await door(port), c = slow ? await app(at.url) : a, home = key(), from = Date.now(), one = await waiter(c,home);
  await sleep(1600-(Date.now()-from));
  if (slow) {
    at.late = true; at.seen.length = 0;
    await db.publish('lili:yard:v1:'+tagOf(home)+':0','c'+'f'.repeat(16));
    while (!at.seen.includes('mget')) await sleep(5);
    at.answer = async words => { if (wish(words) === 'up') await sleep(500); return ''; };
  }
  one.send({t:'up'});one.send({t:'wait',y:1});
  if (slow) { await sleep(60); at.late = false; }
  assert.equal((await one.see(m => m.t === 'line','once more',1000)).n,1);
  await one.see(m => m.t === 'line' && !m.n,'he did not come',20000);
  const late = Date.now()-from;
  assert(late > 16400 && late < 18300,'the end of the second call is seen after '+late+' ms');
  one.ws.close();
  if (slow) { c.child.kill(); at.close(); }
}

// Called, and she does not come. Just before her time is over the one behind her taps on a hero who is taken: that is no
// news for the base, and his own turn comes not a moment later for it.
async function calledNext() {
  const from = Date.now(), home = key(), four = [], till = ms => sleep(ms-(Date.now()-from));
  for (let h = 0; h < 4; h++) four.push(await player(a,home,h));
  const one = await waiter(a,home,'Оля'), two = await waiter(a,home,'Ия'), called = (name, ms) => two.see(m => m.t === 'yards' && m.y[0].w?.some(q => q[1] === name && q[2] === 0),name+' is called',ms);
  // The server looks by itself after ten, twenty and thirty seconds.
  await till(7000);
  const given = Date.now();
  four[0].send({t:'up'}); await called('Оля',1500);
  await till(20900);
  two.send({t:'sit',y:1,h:2,s:0}); await two.see(m => m.t === 'no','the hero is taken',1000);
  await called('Ия',12000);
  const late = Date.now()-given;
  assert(late > 14500 && late < 16500,'the next one is called after '+late+' ms');
  for (const c of [...four,one,two]) c.ws.close();
}

// A picture is one command for all the other servers, and none if everybody is here. Those that follow at once go together.
async function pictures() {
  const home = key(), tag = tagOf(home), four = [], said = () => told.filter(q => q[0] === tag && q[1][0] === 's').map(q => q[1].slice(17));
  for (let h = 0; h < 4; h++) four.push(await player(a,home,h));
  const here = await waiter(a,home); await sleep(400);
  four[0].send({t:'say',n:1}); await here.see(m => m.t === 'say' && m.h === 0 && m.n === 1,'a picture on the same server'); await sleep(300);
  assert.deepEqual(said(),[],'nobody is elsewhere, and still it costs a command');
  const far = await waiter(b,home); await sleep(400);
  for (const c of [four[1],four[2],four[3],here]) c.send({t:'say',n:4});
  const got = new Set();
  while (got.size < 4) { const m = await far.see(q => q.t === 'say' && q.n === 4,'pictures from the other server',1500); got.add(m.h >= 0 ? 'h'+m.h : 'w'+m.w); }
  assert.deepEqual([...got].sort(),['h1','h2','h3','w1']);
  assert(said().length === 2 && said().join('').length === 16,'four pictures at once: '+said());
  far.send({t:'say',n:7}); await Promise.all([...four,here].map(c => c.see(m => m.t === 'say' && m.w === 2 && m.n === 7,'the answer',1000)));
  assert.equal(said().length,3);
  // Nonsense on the channel does nothing at all.
  const mark = here.log.length;
  for (const text of ['','1','1h','1h4','5h11','1w01','1w91','1h41','1h111','1h111h','xh11',' 1h11']) await db.publish('lili:yard:v1:'+tag+':0','s'+'f'.repeat(16)+text);
  await sleep(200);
  assert.deepEqual(here.log.slice(mark).filter(m => m.t === 'say'),[]);
  // Two say something and go at once, the last ones on their server: the second picture has waited for the next command.
  const also = await waiter(b,home);
  await sleep(1300); far.send({t:'say',n:2}); also.send({t:'say',n:6}); far.ws.close(); also.ws.close();
  await here.see(m => m.t === 'say' && m.n === 2,'the last word',1000);
  await here.see(m => m.t === 'say' && m.n === 6,'the very last word',450);
  for (const c of [...four,here]) c.ws.close();
}

// Somebody waits: his call and the pictures come over channel 0, and that can be lost without a word like every other.
// It is found, too. `mates`: three of the four play on his server, and their channel is well all the time.
async function lostCall(mates) {
  const at = await door(port), c = await app(at.url), home = key(), channel = 'lili:yard:v1:'+tagOf(home)+':0', four = [];
  for (let h = 0; h < 4; h++) four.push(await player(mates && h ? c : b,home,h));
  const one = await waiter(c,home), CRLF = String.fromCharCode(13,10);
  await sleep(1000);
  for (const up of at.ups) if (up.sub) { up.deaf = true; up.write(['*2','$11','UNSUBSCRIBE','$'+channel.length,channel,''].join(CRLF)); }
  await sleep(500);
  four[0].send({t:'say',n:3}); await sleep(600);
  assert(!one.log.some(m => m.t === 'say'),'the test has not cut it');
  const timer = setInterval(() => four[0].send({t:'say',n:5}),1600);
  await one.see(m => m.t === 'say' && m.n === 5,'it is not looked for',42000);
  clearInterval(timer);
  assert(one.ws.readyState === 1 && four.every(q => q.ws.readyState === 1 && !q.log.some(m => m.t === 'out')),'he is thrown out for it');
  for (const q of four) q.ws.close();
  c.child.kill(); at.close();
}

// The line on which the server listens only looks alive: nothing comes any more, and nothing breaks.
async function deadLine() {
  const at = await door(port), c = await app(at.url), home = key(), friend = await player(b,home,3), one = await player(c,home,0);
  await sleep(5500); // it has been answered once
  at.still = true;
  const from = Date.now();
  assert.equal(await Promise.race([one.closed,sleep(17000)]),1013,'nobody finds out');
  assert(Date.now()-from > 5000,'one late answer is no proof');
  at.still = false;
  const back = socket(c,home,'',one.peer);
  await back.see(m => m.t === 'in','his place');
  friend.send({t:'m',k:3});
  await back.see(m => m.t === 'm' && m.d.k === 3,'his friend');
  c.child.kill(); at.close();
}

// Each of the two lines to the base is slow once, and much was asked in that moment. That is one late answer all the same:
// whoever waits for it himself comes again, and nobody else on this server notices anything.
async function oneSilence() {
  const at = await door(port), c = await app(at.url), asked = []; let first = 0;
  at.answer = (words,up) => {
    first ||= Date.now();
    if (up.sub ? at.still : at.late) asked.push([words[0].toLowerCase(),Date.now()]);
    return '';
  };
  const home = key(), all = [await player(c,home,0),await player(c,home,1)], solo = await player(c,key(),0), till = ms => sleep(ms-(Date.now()-first));
  // All these questions were open at the same time.
  const together = (...words) => { const q = asked.splice(0).slice(0,words.length);
    assert.deepEqual(q.map(v => v[0]).sort(),words); assert(q.at(-1)[1]-q[0][1] < 3400,'not one silence, so nothing is proved'); };
  // The one that listens. A child goes to another yard, that is two words, and after five seconds the pulse asks PING.
  await till(2800);
  at.still = true; solo.send({t:'sit',y:2,h:0,s:0});
  assert.equal(await Promise.race([solo.closed,sleep(4500)]),1013,'he waits for ever');
  await till(8800);
  together('ping','subscribe','unsubscribe');
  assert(all.every(q => q.ws.readyState === 1),'one late answer, and the lines of all are cut');
  at.still = false;
  // The one for commands. A friend elsewhere has a new name, and right after it comes the beat of the tenth second.
  const far = await player(b,home,2);
  await till(9600);
  at.late = true; far.send({t:'name',name:'Ия'});
  await till(14000);
  together('eval','mget');
  assert(all.every(q => q.ws.readyState === 1),'two looks in one silence, and the lines of all are cut');
  at.late = false;
  await all[0].see(m => m.t === 'yards' && m.y[0].h[2] === 'Ия','the new name');
  far.send({t:'m',k:3}); await all[1].see(m => m.t === 'm' && m.d.k === 3,'his friend');
  assert(all.every(q => q.ws.readyState === 1)); far.ws.close();
  c.child.kill(); at.close();
}

// Two late answers and a good one between them: that is not a base that is silent. `commands`: on the line for commands, and
// the good answer is a greeting. Otherwise on the line that listens, and a family that has gone was the last to say something.
async function goodBetween(commands) {
  const at = await door(port), c = await app(at.url), home = key(); let bad = 0;
  if (commands) {
    const one = await player(c,home,0), from = Date.now(), place = 'lili:yard:v1:{'+tagOf(home)+'}:1';
    // The beats of the tenth and of the fifteenth second fail, or whichever comes after the greeting.
    at.answer = words => /^eval$/i.test(words[0]) && words[1].includes('renewed') && bad < 2 ? (bad++, 'ERR try again') : '';
    while (!bad) await sleep(20);
    const next = socket(c,home); await next.see(m => m.t === 'yards','the list');
    await sleep(17000-(Date.now()-from));
    assert(bad === 2 && [one,next].every(q => q.ws.readyState === 1),'a good answer between two late ones does not count');
    assert(await db.pttl(place) > 21000,'and his place is not renewed');
  } else {
    // Nobody asks PING here any more, or that would be the good answer.
    at.answer = (words,up) => { if (bad || !up.sub || !/^ping$/i.test(words[0])) return ''; bad++; return null; };
    assert.equal(await socket(c,home).closed,1013);
    const papa = socket(c,home); await papa.see(m => m.t === 'yards','the list');
    const kids = [await player(c,key(),0),await player(c,key(),0)];
    for (const kid of kids) {
      at.seen.length = 0; at.still = true; kid.send({t:'sit',y:2,h:0,s:0});
      assert.equal(await Promise.race([kid.closed,sleep(4500)]),1013,'he waits for ever');
      at.still = false;
      await sleep(500);
      assert(papa.ws.readyState === 1,'a good answer between two late ones does not count');
      // The yard that he has left, and then his home.
      assert(at.seen.filter(w => w === 'unsubscribe').length === 2,'nothing is heard of those who go, so nothing is proved: '+at.seen);
    }
  }
  c.child.kill(); at.close();
}

// Four play in one yard. One of them goes to another one, and the base is slow with it: that is his affair alone. The others
// change their heroes, go, or wait, as if nothing were. And whoever has just gone is nobody to come to any more.
async function slowForOne() {
  const at = await door(port), c = await app(at.url), home = key(), channel = 'lili:yard:v1:'+tagOf(home)+':2';
  const [goes,changes,leaves,waits] = await Promise.all([0,1,2,3].map(h => player(c,home,h)));
  at.answer = async words => { if (words[0].toLowerCase() === 'subscribe' && words[1] === channel) await sleep(4500); return ''; };
  goes.send({t:'sit',y:2,h:0,s:0}); await sleep(300);
  changes.send({t:'sit',y:1,h:0,s:0});leaves.send({t:'up'});waits.send({t:'wait',y:1});
  await changes.see(m => m.t === 'in','his new hero',1000);
  await waits.see(m => m.t === 'line' && m.n,'his turn',1000);
  assert.equal(await Promise.race([goes.closed,sleep(5000)]),1013,'he is in the yard and hears nobody');
  await sleep(300);
  assert([changes,leaves,waits].every(q => q.ws.readyState === 1),'it is no affair of theirs, and they are cut');
  // One plays there still, with his friend on the other server. He goes, and the base is slow with that, too.
  const far = await player(b,home,3); await changes.see(m => m.t === 'yards' && m.y[0].h[3] !== null,'both');
  for (const q of [leaves,waits]) q.ws.close();
  await sleep(300);
  at.answer = async words => { if (wish(words) === 'leave') await sleep(1500); return ''; };
  changes.ws.close(); await sleep(200);
  const near = socket(c,home,'',far.peer,false); await once(near.ws,'open');
  near.send({t:'near',i:'0'.repeat(16)}); near.greet();
  assert.equal(await Promise.race([near.closed,sleep(1000)]),4001,'he comes to somebody who has gone');
  far.ws.close(); c.child.kill(); at.close();
}

// The same, but the very first PING was lost once, so nobody asks that any more. Papa only looks at the list all the time,
// and the connection stays because of him: whoever wants to play must not run against it for ever.
async function deafLine() {
  const at = await door(port), c = await app(at.url), home = key(); let first = true;
  at.answer = (words,up) => { if (!first || !up.sub || !/^ping$/i.test(words[0])) return ''; first = false; return null; };
  assert.equal(await socket(c,home).closed,1013);
  const papa = socket(c,home); await papa.see(m => m.t === 'yards','the list');
  const dead = new Set([...at.ups].filter(up => up.sub)), peer = key(), from = Date.now(); let tries = 0, one;
  assert.equal(dead.size,1);
  at.answer = (words,up) => dead.has(up) ? null : '';
  for (let sits = false; !sits;) {
    assert(++tries < 4,'he runs against it for ever');
    one = socket(c,home,'',peer); await one.see(m => m.t === 'yards' || m.t === 'in','he is there',4500).catch(() => {});
    one.send({t:'sit',y:1,h:0,s:0});
    sits = await Promise.race([one.see(m => m.t === 'in','a place',4500),one.closed]).then(m => m !== 1013,() => false);
  }
  assert.equal(tries,3,'one late answer is no proof');
  assert(Date.now()-from < 12000);
  one.ws.close(); c.child.kill(); at.close();
}

// The other line of a server, the one for commands, only looks alive. Nobody asks PING there, but two looks in a row
// without an answer tell it. Everybody is back before his place runs out: with a new line to the base, although
// another family is on this server as well.
async function deadCommands() {
  const at = await door(port), c = await app(at.url), homes = [key(),key()], from = Date.now(), all = await Promise.all(homes.flatMap(home => [0,1].map(h => player(c,home,h))));
  const far = await Promise.all([socket(b,homes[0]),player(b,homes[0],2),player(b,homes[0],3)]);
  await sleep(600);
  const dead = new Set([...at.ups].filter(up => !up.sub)); let lost = 0;
  assert.equal(dead.size,1);
  at.answer = (words,up) => { if (!dead.has(up)) return ''; lost++; return null; };
  await Promise.all(all.map(async q => {
    // They hear the list all the time, and somebody who waits elsewhere never sees a free hero.
    assert.equal(await Promise.race([q.closed,sleep(21500-(Date.now()-from))]),1013,'nobody finds out');
    const back = socket(c,q.home,'',q.peer), m = await back.see(m => m.t === 'in' || m.t === 'yards','the base again',2500);
    assert.deepEqual([m.t,m.h],['in',q.h],'his place has run out meanwhile');
  }));
  const late = Date.now()-from;
  assert(lost > 1 && late > 12000,'one look without an answer is no proof');
  assert(!far[0].log.some(m => m.t === 'yards' && m.y[0].h.includes(null) && m.y[0].h[3] !== null && m.y[0].h[2] !== null),'a hero was free for a moment');
  for (const q of far) q.ws.close();
  c.child.kill(); at.close();
  return 'a dead line for commands is replaced after '+(late/1000).toFixed(0)+' s';
}

// He has a place, and the answer that says so is slow. Meanwhile the same tab, opened twice, has taken it on another server,
// and that word comes first. Two on one hero, and not only until the next beat looks.
async function lateAnswer() {
  const at = await door(port), c = await app(at.url), home = key(), place = 'lili:yard:v1:{'+tagOf(home)+'}:1', friend = await player(b,home,1);
  const one = socket(c,home); await one.see(m => m.t === 'yards','the first list'); await sleep(300);
  at.late = true;
  one.send({t:'sit',y:1,h:0,s:0});
  for (let i = 0; i < 100 && !await db.get(place); i++) await sleep(10);
  const twin = socket(b,home,'',one.peer); await twin.see(m => m.t === 'in','his place');
  await sleep(200);
  assert(!one.log.some(m => m.t === 'in'),'the answer was not late, so nothing is proved');
  at.late = false;
  await one.see(m => m.t === 'out','he hears that it is not his any more',1000);
  await sleep(1700);
  one.send({t:'m',k:1});twin.send({t:'m',k:2});
  await friend.see(m => m.t === 'm' && m.d.k === 2,'who plays'); await sleep(500);
  assert(!friend.log.some(m => m.d?.k === 1),'two play one hero');
  // The word is an old one, he sits elsewhere since, and then he goes. That he goes is never void: nobody would play there.
  const other = await player(c,home,2), {length} = place, id = (await db.get(place.slice(0,length-1)+3)).slice(0,32), last = place.slice(0,length-1)+4;
  at.late = true;
  other.send({t:'sit',y:1,h:3,s:0});other.send({t:'up'});
  for (let i = 0; i < 100 && !await db.get(last); i++) await sleep(10);
  await db.publish('lili:yard:v1:'+tagOf(home)+':0','x'+id); await sleep(100);
  assert(await db.get(last) && !other.log.some(m => m.h === 3),'he has gone before the word came, so nothing is proved');
  at.late = false; await sleep(400);
  assert.equal(await db.get(last),null,'he has gone, and his place is renewed for ever');
  for (const q of [one,twin,friend,other]) q.ws.close();
  c.child.kill(); at.close();
}

// A word gets stuck on its way to the base, and the server gives it up. When it is carried out after all, the child is
// long on another server: it takes nothing from him there. A greeting, a tap on a hero, a wish to wait.
// `quick`: it was not the server that gave up. His Wi-Fi broke, and he was back as soon as a page can be.
async function lateWords(quick) {
  const at = await door(port), c = await app(at.url), homes = [key(),key(),key()], place = (n,k) => 'lili:yard:v1:{'+tagOf(homes[n])+'}:'+k;
  const first = await player(c,homes[0],0), taps = socket(c,homes[1]), waits = socket(c,homes[2]);
  await Promise.all([taps,waits].map(q => q.see(m => m.t === 'yards','the first list')));
  const four = await Promise.all([0,1,2,3].map(h => player(b,homes[2],h))), young = (await db.get(place(2,1))).slice(0,16), old = (await db.get(place(0,1))).slice(0,16), done = [];
  // Somebody else is on that server all the time, or it would throw its line to the base away, and the words with it.
  const guest = socket(c,key()); await guest.see(m => m.t === 'yards','the first list'); await sleep(300);
  spy.on('monitor',(_,words) => { const i = words.findIndex(w => /^(hello|sit|wait)$/.test(w)); if (i > 0 && words[i+1].startsWith(old)) done.push(words[i]); });
  let stuck = 0;
  at.answer = async (words,up) => { if (!up.sub && !stuck++) await sleep(6000); return ''; };
  first.ws.close(); const again = socket(c,homes[0],'',first.peer);
  taps.send({t:'sit',y:1,h:0,s:0}); waits.send({t:'wait',y:1});
  await Promise.all([[again,m => m.t === 'in'],[taps,m => m.t === 'in',{t:'sit',y:1,h:0,s:0}],[waits,m => m.t === 'line' && m.n,{t:'wait',y:1}]].map(async ([q,fits,word],n) => {
    if (quick) { await sleep(60); q.ws.terminate(); await sleep(330); }
    else assert.equal(await Promise.race([q.closed,sleep(5000)]),1013);
    const next = socket(b,q.home,'',q.peer);
    if (word) { await next.see(m => m.t === 'yards','the list'); next.send(word); }
    await next.see(fits,'on the other server',1000);
    assert.deepEqual(done,[],'the test is too slow');
    await sleep(quick ? 6000 : 3600);
    assert(!next.log.some(m => m.t === 'out' || m.t === 'line' && !m.n),['the greeting','the tap','the wish to wait'][n]+' of a dead line has put him out');
    assert.equal((await db.get(place(n,n < 2 ? 1 : 'w1'))).slice(0,16),young);
  }));
  assert.deepEqual(done.sort(),['hello','sit','wait'],'the words never came, so nothing is proved');
  assert.equal(guest.ws.readyState,1);
  for (const q of four) q.ws.close();
  c.child.kill(); at.close();
}

// The other way round: an honest request is never refused. He was on a server whose clock is a little ahead, for a moment
// only, and is back at once. And what is his own he may give back, although his server has set its clock back since he came.
async function clocks() {
  const set = 'let d=0;process.on("SIGUSR2",()=>{d=-9000});const n=Date.now;Date.now=()=>n.call(Date)+d';
  const c = await app(store,{NODE_OPTIONS:'--import=data:text/javascript,'+encodeURIComponent(set)}), home = key(), place = 'lili:yard:v1:{'+tagOf(home)+'}:', peer = key();
  const other = await player(c,home,2), back = socket(a,home,'',peer,false);
  await once(back.ws,'open');
  await db.set(place+1,(stamp(Date.now()+200)+'abcde').repeat(2)+peer,'PX',20000);
  back.greet();
  assert.equal((await back.see(m => m.t === 'in' || m.t === 'yards','his place')).t,'in','an honest greeting is refused');
  c.child.kill('SIGUSR2'); await sleep(100);
  other.send({t:'up'}); await sleep(200);
  assert.equal(await db.get(place+3),null,'he has gone, and his hero is taken');
  back.ws.close(); other.ws.close(); c.child.kill();
}

// Winter, and somebody waits. All who play have a gap in the Wi-Fi just before a beat: their places are kept for
// twenty seconds, and as long the yard has to know its weather.
async function winterStays() {
  const home = key(), at = 'lili:yard:v1:{'+tagOf(home)+'}:', four = [];
  for (let h = 0; h < 4; h++) four.push(await player(a,home,h,1,1));
  const one = await waiter(b,home);
  assert.equal(await db.get(at+'s1'),'1'); await db.pexpire(at+'s1',15500);
  for (const q of four) q.ws.terminate();
  await sleep(400);
  const [weather,...places] = await Promise.all(['s1',1,2,3,4].map(k => db.pttl(at+k)));
  assert(places.every(ms => ms > 18000 && ms < weather),'the weather lasts '+weather+' ms, the places '+places);
  one.ws.close();
}

// He has gone, and the answer of the base is slow. His place runs out after six seconds and is not renewed.
async function goodbye() {
  const at = await door(port), c = await app(at.url), home = key(), from = Date.now(), one = await player(c,home,2), place = 'lili:yard:v1:{'+tagOf(home)+'}:3';
  await sleep(9100-(Date.now()-from));
  at.mute = true; one.ws.terminate();
  await sleep(300);
  assert(await db.pttl(place) <= 6000);
  await sleep(1700); // the heartbeat of the tenth second
  const left = await db.pttl(place);
  at.mute = false;
  assert(left <= 5000,'a closed line is renewed for '+left+' ms');
  await sleep(200);
  c.child.kill(); at.close();
}

// Four real lines, two on each server. The host leads a new line anywhere, also back to where one is.
async function gather() {
  const home = key(), tag = tagOf(home), ways = [a,a,b,b], tries = [], pages = [];
  // After the start: first in vain, then to the friends, once more in vain, then to them.
  const later = [a,b,a,b];
  class Line {
    readyState = 0; bufferedAmount = 0;
    constructor() {
      const to = ways.shift() || later.shift() || b, first = pages.length < 4;
      this.ws = new WebSocket(to.origin.replace('http:','ws:')+'/api/yard',{origin:to.origin,headers:{cookie}});
      sockets.add(this.ws); if (!first) tries.push([to === b ? 'young' : 'old',Date.now()]);
      this.ws.on('error',() => {});
      this.ws.on('open',() => { if (!this.readyState) { this.readyState = 1; this.onopen?.(); } });
      this.ws.on('message',d => { this.onmessage?.({data:String(d)}); });
      this.ws.on('close',code => { this.readyState = 3; this.onclose?.({code}); });
    }
    send(text) { if (this.ws.readyState === 1) this.ws.send(text); }
    close() { this.readyState = 2; this.ws.close(); }
  }
  const nobody = {addEventListener() {},removeEventListener() {}};
  Object.assign(globalThis,{WebSocket:Line,window:nobody,document:{...nobody,hidden:false},location:{protocol:'http:',host:'x'}});
  const {yardLink} = await import('../src/yard-link.js');
  for (let h = 0; h < 4; h++) {
    const p = {h,n:0,bad:[],got:[[],[],[],[]],link:null}, list = pages;
    p.link = yardLink({home,peer:key(),name:'',on:{in(q) { p.in = q; },out() { p.bad.push('out'); },state(s) { if (s !== 'open') p.bad.push(s); },
      move(from,d) { if (from !== h) for (const e of d.e || []) p.got[from].push(e[1]); }}});
    p.link.sit(1,h,0); list.push(p);
  }
  await sleep(1500);
  // On a busy computer it takes a second more.
  for (let i = 0; i < 23 && !pages.every(p => p.in); i++) await sleep(200);
  assert(pages.every(p => p.in),'not everybody has a place');
  const servers = async () => new Set((await Promise.all([1,2,3,4].map(n => db.get('lili:yard:v1:{'+tag+'}:'+n)))).map(v => v && v.slice(0,16)));
  assert.equal((await servers()).size,2);
  let k = 0, on = true;
  const from = Date.now(), timer = setInterval(() => { k++; for (const p of pages) p.link.move({k:Date.now()%1e9,b:[[p.h,k%900]],...(on && k%3 === 0 ? {e:[[7,++p.n]]} : {})}); },100);
  let together = 0;
  while (!together && Date.now()-from < 40000) { await sleep(400); if ((await servers()).size === 1) together = (Date.now()-from)/1000; }
  assert(together,'they do not come together: '+tries.map(t => t[0]).join());
  await sleep(1500); on = false; await sleep(1000); clearInterval(timer);
  assert.equal([...await servers()][0],(await db.get('lili:yard:v1:{'+tag+'}:3')).slice(0,16));
  assert.deepEqual(tries.map(t => t[0]),['old','young','old','young'],'who is where he should be stays there');
  assert(tries.every((t,i) => !i || t[1]-tries[i-1][1] > 2000),'all of them at once');
  // Nobody has noticed anything, and every event has been heard once by everybody.
  for (const p of pages) {
    assert.deepEqual(p.bad,[]);
    for (const q of pages) if (p !== q) assert.deepEqual(p.got[q.h],Array.from({length:q.n},(_,i) => i+1),`${p.h} hears ${q.h}: events lost or told twice`);
  }
  // Together it costs next to nothing.
  const before = counts.get(tag); await sleep(5000); const each = (counts.get(tag)-before)/5;
  assert(each <= 1.8,'together, and still '+each+' commands a second');
  pages.forEach(p => p.link.close());
  return 'two and two on one server after '+together.toFixed(0)+' s';
}

let code = 0;
try {
  const lines = await Promise.all([
    cost('all on one server',[a,a,a,a],'run',1),cost('two and two',[a,a,b,b],'run',9),cost('two and two, standing still',[a,a,b,b],'stand',2.6),
    cost('only the lobby',[a,b],'lobby',.3),cost('all on one server, three wait there',[a,a,a,a],'run',1.3,[a,a,a]),
    cost('all on one server, three wait on another',[a,a,a,a],'run',1.7,[b,b,b]),cost('two and two, three wait',[a,a,b,b],'run',9.4,[a,b,b]),
    wrongAnswer(),drumming(),backlog(),calledFar(),calledTwice(),calledTwice(true),calledNext(),pictures(),lostCall(),lostCall(true),gather(),limitReached(),noSubscription(),deadLine(),oneSilence(),goodBetween(true),goodBetween(),slowForOne(),deafLine(),deadCommands(),lateAnswer(),lateWords(),lateWords(true),clocks(),winterStays(),goodbye(),noPing(),lookIn()]);
  for (const line of lines) if (line) console.log(line);
  assert.equal(a.child.words+b.child.words,'','a server printed something');
  console.log('PASS · thrift of the common yard: packets, meeting, looks, costs, those who wait, a base that fails or rests');
} catch (error) {
  console.error(error);
  code = 1;
}
clearTimeout(guard);
for (const ws of sockets) ws.terminate();
await Promise.all([...children].map(child => { const exit = once(child,'exit'); child.kill(); return exit; }));
process.exit(code);
