// The line before a full yard with many children at once: node tests/yard-wait.mjs, about 50 seconds.
// The real client (src/yard-link.js, one for every child, each with a page of its own) against the real
// server: once two servers with a disposable Redis, once one server alone. The children come, wait, play,
// give up their place, fall asleep, lose the line, load the page anew, do not answer or are simply gone.
// Whoever looks on checks every list: never two on one hero, nobody overtaken, no ghosts, and nobody
// waits while a place is free. A server that is started anew and has forgotten everybody, and one that has
// forgotten only the child whose Wi-Fi was away. And seven who say pictures to each other while their lines
// change over from server to server: each is seen once, in order.
import assert from 'node:assert/strict';
import {spawn,spawnSync} from 'node:child_process';
import {randomBytes} from 'node:crypto';
import {once} from 'node:events';
import {mkdtemp,readFile,rm} from 'node:fs/promises';
import {createServer as tcp} from 'node:net';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {setTimeout as sleep} from 'node:timers/promises';
import {fileURLToPath} from 'node:url';
import {build,buildSync} from 'esbuild';
import WebSocket from 'ws';
import {animals,phrases} from '../src/wait-icons.js';

const root = fileURLToPath(new URL('../',import.meta.url));
const key = () => randomBytes(16).toString('hex');
const env = {PATH:process.env.PATH};
const processes = new Set();
let directory;

// The server lets as many pictures pass as there are, and there is an animal for every spot.
const server = await readFile(root+'api/yard.js','utf8');
assert.equal(+/const phrases = (\d+)/.exec(server)[1],phrases.length);
assert.equal(+/const bench = (\d+)/.exec(server)[1],animals.length);
assert(phrases.concat(animals).every(q => q.body.length > 40 && (q.text || q.name).length <= 11));

// Every child gets the file with a window, a document and a store of his own. After four minutes a line
// changes over to a new one: here after seven seconds, so that it happens in the middle of everything.
const code = buildSync({entryPoints:[root+'src/yard-link.js'],bundle:true,format:'iife',globalName:'Y',write:false}).outputFiles[0].text;
const quick = code.replace(/shift = 24e4/,'shift = 7e3');
assert.notEqual(quick,code,'the length of a line is not where this test looks for it');
const pageOf = code => new Function('window','document','location','WebSocket','sessionStorage','fetch',code+';return Y'), page = pageOf(quick);

async function start(command, args, options, ready) {
  const child = spawn(command,args,{...options,stdio:['ignore','pipe','pipe']});
  processes.add(child);
  child.once('exit',() => processes.delete(child));
  return new Promise((resolve,reject) => {
    child.once('error',reject);
    child.once('exit',() => reject(new Error(command+' stopped before it was ready')));
    for (const stream of [child.stdout,child.stderr]) stream.on('data',chunk => {
      const match = ready.exec(String(chunk));
      if (match) resolve(child.at = match[1]);
    });
  });
}
const app = (extra={}) => start(process.execPath,['server.mjs'],{cwd:root,env:{...env,HOST:'127.0.0.1',PORT:'0',...extra}},/Listening on (http:\S+)/);
async function redis() {
  const probe = tcp().listen(0,'127.0.0.1');
  await once(probe,'listening');
  const {port} = probe.address();
  await new Promise(done => probe.close(done));
  await start('redis-server',['--bind','127.0.0.1','--port',String(port),'--save','','--appendonly','no'],{cwd:directory,env},/(ready) to accept connections/i);
  return 'redis://127.0.0.1:'+port;
}

// Always the same luck: a fault can be looked at again. SEED=7 node tests/yard-wait.mjs
const seed = Number(process.env.SEED || 5);
function dice(n) {
  let a = seed*7919+n*104729;
  return () => { a = a+0x6D2B79F5 | 0; let t = Math.imul(a^a>>>15,1|a); t = t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; };
}

async function family(label, servers, count, seconds) {
  const home = key(), t0 = performance.now(), now = () => (performance.now()-t0)/1000, faults = [], names = new Map();
  const seen = {in:0,missed:0,slept:0,cut:0,anew:0,gone:0,changed:0,pushed:0,most:0,lists:0};
  let calm = false;
  const fault = text => { if (faults.length < 12) faults.push(now().toFixed(1)+' s, '+label+': '+text); };

  function child(k) {
    const random = dice(k), store = new Map(), me = {k,name:'',at:0,asked:0,still:0,plays:false,turns:0,steady:0,places:0,left:0};
    const name = () => me.name = 'К'+k+'-'+(++me.turns);
    let list = null, win, doc, socket = null, due = 0, deaf = false;
    me.free = () => socket?.readyState === 1 && !me.asleep;
    class Line extends WebSocket {
      constructor() {
        if (me.gone) throw new Error('nobody is there any more');
        const origin = servers[Math.floor(random()*servers.length)];
        super(origin.replace('http','ws')+'/api/yard',{origin});
        this.on('error',() => {});
        this.once('open',() => { if (socket && socket.readyState === 1) seen.changed++; socket = this; });
      }
      send(text) {
        const m = JSON.parse(text);
        // From here on it is a new turn, whatever was before.
        if (m.t === 'wait') { me.at = 0; me.asked = now(); }
        super.send(text);
      }
    }
    function open() {
      win = new EventTarget();doc = new EventTarget();doc.hidden = false;me.asleep = false;
      const sessionStorage = {getItem:n => store.has(n) ? store.get(n) : null,setItem:(n,v) => store.set(n,v),removeItem:n => store.delete(n)};
      me.link = page(win,doc,new URL('http://game.test/'),Line,sessionStorage,undefined).yardLink({home,name:me.name || name(),on:{
        yards(y) { list = y; },
        in(p) { if (!p.again) { seen.in++;me.places++;due = now()+1.5+random()*(calm ? 1 : 5); } me.at = 0; },
        line(q, why) { if (q) { if (!me.at) me.at = now(); } else { me.at = 0; if (why === 'missed') { seen.missed++;due = now()+random()*2; } } },
        out() { me.outs = (me.outs || 0)+1; if (now()-me.steady > 25) fault(me.name+' was put out of his place without any fault of his'); due = now()+.5; },
        no() { due = now()+.3; }
      }});
    }
    function sleeps(seconds) {
      me.steady = now()+seconds;me.asleep = true;seen.slept++;doc.hidden = true;doc.dispatchEvent(new Event('visibilitychange'));
      setTimeout(() => { if (me.gone) return; me.asleep = false;doc.hidden = false;doc.dispatchEvent(new Event('visibilitychange')); },seconds*1000);
    }
    me.act = () => {
      if (me.gone || me.asleep) return;
      const {link} = me, place = link.place(), line = link.line();
      if (!calm && now() > 2 && now() > me.still) {
        const luck = random();
        if (luck < .010) return sleeps(random() < .5 ? 1+random()*4 : 21+random()*3);
        if (luck < .028) { me.steady = now()+3;seen.cut++;socket?.terminate();return; }
        if (luck < .040) {
          // The page is loaded anew. What had a place gives it back, a turn is kept for a moment.
          me.steady = now()+3;seen.anew++;win.dispatchEvent(new Event('pagehide'));link.close();me.at = line ? me.at : 0;return open();
        }
        // One of them goes in any case, or the end would prove nothing about those who have vanished.
        if (k > 9 && (luck < .044 || k === count && now() > seconds*.6 && !seen.gone)) { me.gone = now();me.played = !!place;seen.gone++;socket?.terminate();return; }
      }
      if (now() < due || !list || link.state() !== 'open') return;
      if (place) {
        // Enough: another one may play. Some go away, some want to come again.
        if (calm && me.places > 0) { me.done = true;link.close();me.gone = now();me.clean = true;return; }
        link.up();due = now()+random()*3;return;
      }
      const yard = list[0], mine = line && line.n && yard.w?.find(q => q[0] === line.n && q[1] === me.name);
      // Not everybody is patient: a finger on a hero who is kept for somebody else, or who is played.
      if (!calm && now() > me.still && random() < .05) {
        const h = yard.w?.find(q => q !== mine && q[2] >= 0)?.[2] ?? Math.floor(random()*4);
        if (yard.h[h] !== null) { seen.pushed++;due = now()+.6;return link.sit(1,h,0); }
      }
      if (line) {
        if (mine?.[2] >= 0 && !deaf) {
          // The first one who is called never answers, whatever else happens, and later some more.
          if (!calm && !seen.deaf) { deaf = true;me.still = now()+16; } else deaf = !calm && random() < .14;
          if (deaf) { seen.deaf = 1; me.steady = now()+20;setTimeout(() => { deaf = false; },17000); } else { due = now()+.4;link.sit(1,mine[2],0); } }
        return;
      }
      due = now()+.6;
      const free = yard.h.indexOf(null);
      name();link.rename(me.name);
      if (free >= 0) link.sit(1,free,0);else if (!yard.w) fault('full, and nobody may wait: '+JSON.stringify(yard));
      // With eight in the line he looks again in a moment, like a child in front of the list.
      else if (yard.w.length < 8) link.wait(1);
    };
    open();
    return me;
  }
  const kids = Array.from({length:count},(_,n) => child(n+1));

  // Whoever looks on, one on every server.
  const watchers = servers.map(origin => {
    const ws = new WebSocket(origin.replace('http','ws')+'/api/yard',{origin});
    ws.on('error',() => {});
    ws.on('open',() => ws.send(JSON.stringify({t:'hi',home,peer:key(),name:''})));
    ws.on('message',raw => { const m = JSON.parse(raw); if (m.t === 'yards') look(m.y); });
    return ws;
  });
  let last = null;
  const byName = name => kids.find(q => q.name === name);
  function look(y) {
    const {h,w=[]} = last = y[0];
    seen.lists++;seen.most = Math.max(seen.most,w.length);
    const show = JSON.stringify(y[0]);
    if (w.some(q => q[2] < 0) && h.includes(null)) fault('somebody waits while a place is free '+show);
    if (w.length > 8 || new Set(w.map(q => q[0])).size !== w.length) fault('too many in the line, or two on one spot '+show);
    let waits = false;
    for (const [,name,hero] of w) {
      if (hero < 0) waits = true;
      else if (waits) fault('called before those who came first '+show);
      if (hero >= 0 && h[hero] !== name) fault('kept for one and taken by another '+show);
    }
    const all = h.filter((name,n) => name !== null && !w.some(q => q[2] === n)).concat(w.map(q => q[1])).filter(Boolean);
    if (new Set(all).size !== all.length) fault('one child in two places '+show);
    for (const name of all) {
      const q = byName(name);
      // A name of before may stand there for the moment of a gap, but nobody who has gone.
      // Whoever played is waited for a little longer: perhaps it is only his Wi-Fi.
      if (q?.gone && now()-q.gone > (q.clean ? 3 : q.played ? 28 : 14)) fault(name+' has gone '+(now()-q.gone).toFixed(1)+' s ago '+show);
    }
    // Whoever had his turn before the other one even asked stands before him.
    const row = w.map(q => byName(q[1])).filter(q => q && q.at);
    row.forEach((b,j) => { for (let i = j+1; i < row.length; i++) if (row[i].at+.4 < b.asked) fault(row[i].name+' was overtaken by '+b.name+' '+show); });
  }
  // Two who play the same hero, each on a line that works, and not only for the moment of a change.
  const twice = new Map();
  const check = setInterval(() => {
    const on = new Map();
    for (const q of kids) {
      const p = !q.gone && q.free() && q.link.state() === 'open' && q.link.place();
      if (!p) continue;
      const where = p.y+':'+p.h, other = on.get(where);
      on.set(where,q);
      if (!other) continue;
      const pair = where+other.name+q.name, since = twice.get(pair) || now();
      twice.set(pair,since);
      if (now()-since > 1.5) fault('two on one hero: '+pair);
    }
  },200);
  const life = setInterval(() => { for (const q of kids) q.act(); },150);

  await sleep(seconds*1000);
  // From now on nothing goes wrong any more: whoever is there gets in, and then goes home.
  calm = true;for (const q of kids) q.places = 0;
  const until = now()+34;
  while (now() < until && kids.some(q => !q.gone)) await sleep(200);
  const stuck = kids.filter(q => !q.gone);
  if (stuck.length) fault('never got in: '+stuck.map(q => q.name+(q.asleep ? ' asleep' : '')+' '+JSON.stringify(q.link.line())).join()+' '+JSON.stringify(last));
  const end = now()+24;
  while (now() < end && last.h.some(n => n !== null) | !!last.w) await sleep(200);
  if (last.h.some(n => n !== null) || last.w) fault('ghosts at the end '+JSON.stringify(last));
  clearInterval(life);clearInterval(check);
  for (const q of kids) q.link.close();
  for (const ws of watchers) ws.terminate();
  assert.deepEqual(faults,[],'seed '+seed);
  // It has to have been a busy yard, or nothing was proved.
  assert(seen.in > count && seen.most >= 4 && seen.missed && seen.slept && seen.cut && seen.anew && seen.changed && seen.gone && seen.pushed,JSON.stringify(seen));
  return label+': '+count+' children, '+seen.in+' times in, '+seen.missed+' did not answer, '+seen.slept+' slept, '+seen.cut+' lost lines, '+seen.anew+' pages anew, '+seen.changed+' changes, '+seen.pushed+' pushed, '+seen.gone+' gone, '+seen.lists+' lists';
}

// The server is started anew and knows nobody. Everyone comes back on his own, sooner or later: those who
// played have their heroes again, and those who wait stand in the old order.
async function forgotten() {
  const home = key(), first = await app(), PORT = new URL(first).port, old = [...processes].find(p => p.at === first), log = [];
  function child(name) {
    const store = new Map(), me = {name,list:null}, doc = new EventTarget();
    doc.hidden = false;
    class Line extends WebSocket { constructor() { super(first.replace('http','ws')+'/api/yard',{origin:first});this.on('error',() => {}); } }
    me.link = page(new EventTarget(),doc,new URL('http://game.test/'),Line,{getItem:n => store.get(n) || null,setItem:(n,v) => store.set(n,v),removeItem:n => store.delete(n)},undefined).yardLink({home,name,on:{
      yards(y) { me.list = y; },out() { log.push(name+' was put out'); },line(q,why) { if (!q) log.push(name+' lost his turn: '+why); }}});
    return me;
  }
  const until = async (fits, label, ms=9000) => { for (const end = performance.now()+ms; !fits();) { if (performance.now() > end) assert.fail('forgotten: '+label+' '+log.join());await sleep(30); } };
  const four = ['Ма','Лу','Па','Ян'].map(child);
  await until(() => four.every(q => q.list),'nobody is there');
  four.forEach((q,h) => q.link.sit(1,h,0));
  await until(() => four.every(q => q.link.place()),'they do not sit');
  await until(() => four[0].list[0].w,'the yard is not full');
  const line = [];
  for (const name of ['Оля','Ия','Юра']) {
    const q = child(name);
    await until(() => q.list,name);
    q.link.wait(1);
    await until(() => q.link.line().n && q.list[0].w?.length === line.length+1,name+' does not wait');
    line.push(q);
  }
  await sleep(3200);
  old.kill('SIGKILL');
  await sleep(2500);
  await app({PORT});
  await until(() => line.every(q => q.link.line()?.n) && four[0].list[0].w?.length === 3,'the line is not there again',20000);
  await sleep(1000);
  assert.deepEqual(log,[]);
  assert.deepEqual(four.map(q => q.link.place()?.h),[0,1,2,3],'who waits has taken the hero of somebody who plays');
  assert.deepEqual(four[0].list[0].w.map(q => q[1]),['Оля','Ия','Юра'],'another order');
  for (const q of [...four,...line]) q.link.close();
  return 'a server that has forgotten everybody: four have their heroes again, three wait in the old order';
}

// The other way round: the server is well, and only the Wi-Fi of the one who waits is away, longer than his turn is kept.
// Meanwhile two heroes have become free. Nobody is on his way to them, so he is called as soon as he is back.
async function away() {
  const origin = await app(), home = key(), kids = [];
  function child(name) {
    const store = new Map(), doc = new EventTarget(), win = new EventTarget(), me = {name,win,list:null,at:'http://127.0.0.1:9',line:null};
    doc.hidden = false;
    class Line extends WebSocket { constructor() { super((me.off ? me.at : origin).replace('http','ws')+'/api/yard',{origin});me.line = this;this.on('error',() => {}); } }
    // A line of four minutes, as in life: by one of them she sees that the others were there all the time.
    me.link = pageOf(code)(win,doc,new URL('http://game.test/'),Line,{getItem:n => store.get(n) || null,setItem:(n,v) => store.set(n,v),removeItem:n => store.delete(n)},undefined).yardLink({home,name,on:{yards(y) { me.list = y; }}});
    kids.push(me);return me;
  }
  const until = async (fits, label, ms=9000) => { for (const end = performance.now()+ms; !fits();) { if (performance.now() > end) assert.fail('away: '+label);await sleep(20); } };
  const four = ['Ма','Лу','Па','Ян'].map(child), one = child('Оля');
  await until(() => kids.every(q => q.list),'nobody is there');
  four.forEach((q,h) => q.link.sit(1,h,0));
  await until(() => four.every(q => q.link.place()),'they do not sit');
  one.link.wait(1);
  await until(() => one.link.line().n && one.list[0].w?.length === 1,'she does not wait');
  one.off = true;one.line.terminate();
  await sleep(7000);
  four[1].link.up();four[2].link.up();
  await until(() => four[0].list[0].h.filter(h => h === null).length === 2 && !four[0].list[0].w,'her turn is still there');
  one.off = false;one.list = null;one.win.dispatchEvent(new Event('online'));
  await until(() => one.list,'she does not come back',3000);
  const back = performance.now();
  await until(() => one.list[0].w?.some(q => q[2] >= 0),'she stands before free heroes',2500);
  const late = performance.now()-back;
  for (const q of kids) q.link.close();
  return 'her own Wi-Fi was away, and '+(late/1000).toFixed(1)+' s after it is back she is called to a free hero';
}

// src/social.js alone passes the word between the line, «Кто играет?» and the card. Here with stand-ins for all of
// them and a clock that is turned by hand.
async function between() {
  const all = /(lobby|waiting|yard-link|peep)\.js$/, {outputFiles:[file]} = await build({entryPoints:[root+'src/social.js'],bundle:true,format:'iife',globalName:'S',write:false,plugins:[{name:'stand-ins',setup(b) {
    b.onResolve({filter:all},({path}) => ({path,namespace:'stand-in'}));
    b.onLoad({filter:all,namespace:'stand-in'},() => ({contents:'export const makeLobby = o => stand.lobby(o), makeWaiting = o => stand.queue(o), yardLink = o => stand.link(o), makePeep = o => stand.peep(o), breath = 1900;'}));
  }}]});
  const make = new Function('stand','setTimeout','clearTimeout',file.text+';return S.makeSocial');
  function stage() {
    let jobs = [], now = 0, inYard = false, showing = false;
    const s = {said:[],seen:[],looks:false,curtain:false,busy:false,turn:null,shown:null,place:null,line:null}, nothing = () => {}, does = what => () => { s.said.push(what); };
    s.tick = ms => { for (now += ms;;) { const j = jobs.filter(j => j.at <= now).sort((a,b) => a.at-b.at)[0]; if (!j) return; jobs = jobs.filter(q => q !== j); j.fn(); } };
    const stand = {
      lobby(o) { s.window = o; return {open() { showing = true; },close() { showing = false; },showing:() => showing,name:() => 'Петя',busy(on) { s.busy = on; },line(q) { s.turn = q; },yards:nothing,state:nothing,mine:nothing,say(m) { s.seen.push(['window',m]); },no:nothing}; },
      queue(o) { s.card = o; return {show(next) { s.shown = next; },hide:nothing,calling:() => '',missed:nothing,refused:nothing,hear(m) { s.seen.push(['card',m]); },murmur:nothing}; },
      peep() { return {open() { s.looks = true; },close() { s.looks = false; }}; },
      link(o) { s.on = o.on; return {place:() => s.place,line:() => s.line,up() { s.place = s.line = null;s.said.push('up'); },sit:does('sit'),wait:nothing,wake:nothing,close:does('close'),rename:nothing,state:() => 'open',why:() => '',move:nothing,season:nothing,talk:nothing}; }
    };
    const outing = {busy:() => false,active:() => inYard && !s.curtain,party:() => inYard && s.party,open(team) { inYard = true;s.party = !!team;s.team = team;s.said.push(team ? 'in' : 'alone'); },seats:nothing,weather:nothing,wished:nothing,lost:nothing};
    const ui = {menu() { s.said.push('menu');inYard = false;social.left(); },free:nothing,visit() { inYard = false;s.said.push('home'); },seats:nothing,say:nothing,flat:nothing};
    const social = make(stand,(fn,ms) => { const j = {fn,at:now+(ms || 0)}; jobs.push(j); return j; },j => { jobs = jobs.filter(q => q !== j); })({sound:{},outing,home:key(),ui});
    s.row = (...w) => s.on.yards([{s:0,h:['Ма','Лу','Па','Ян'],w},...Array.from({length:3},() => ({s:0,h:[null,null,null,null]}))]);
    s.waits = n => { s.line = {y:1,n};if (n) s.on.line({y:1,n}); };
    social.open();return s;
  }
  // Called, he taps the hero in the window, and then the cross of the card that lies over it.
  let s = stage();s.waits(1);s.row([1,'Петя',1]);assert.equal(s.shown.w,1);
  s.window.onPlay({y:1,h:1,s:0});assert.equal(s.busy,true);s.card.decline();
  assert.deepEqual(s.said,['sit','up']);assert.equal(s.busy,false,'the window waits for ever for an answer that nobody gives any more');
  // From the yard home, and from there for a walk alone: his hero is given back.
  s = stage();s.place = {y:1,h:1,s:0};s.on.in({y:1,h:1,s:0,again:false});s.team.home();s.window.onAlone();assert.deepEqual(s.said,['in','home','menu','up','alone']);assert.equal(s.place,null);
  // A short gap, and the server has given his spot to another child, who is called.
  s = stage();s.waits(1);s.row([1,'Петя',-1]);s.waits(0);s.on.state('wait');s.tick(1500);s.on.state('open');
  s.row([1,'Лёва',2]);assert.equal(s.shown.w,0,'the call of another child is shown to him');assert.deepEqual(s.turn,{y:1,n:0});
  s.waits(2);s.row([1,'Лёва',2],[2,'Петя',-1]);assert.equal(s.shown.w,2);assert.deepEqual(s.turn,{y:1,n:2});
  // During his own call the line breaks. For a moment nothing changes, then the card goes, and it comes back with the line.
  s = stage();s.waits(1);s.row([1,'Петя',2]);s.waits(0);s.on.state('wait');s.tick(2000);assert.equal(s.shown.w,1);s.on.state('open');s.waits(1);s.tick(3000);s.row([1,'Петя',2]);assert.equal(s.shown.w,1);
  s.waits(0);s.on.state('wait');s.tick(2600);assert.equal(s.shown.w,0,'the card promises a hero, and nobody knows whether he is still kept');assert.equal(s.turn.n,0);
  s.on.state('open');s.waits(1);s.row([1,'Петя',2]);assert.equal(s.shown.w,1);
  // A child who has just come says something before the list names him: the picture waits for his face, but not for long.
  s = stage();s.waits(1);s.row([1,'Петя',-1]);s.on.say({t:'say',h:1,n:2});assert.equal(s.seen.length,1);s.on.say({t:'say',w:2,n:3});assert.equal(s.seen.length,1,'nobody is there to say it');
  s.tick(300);s.row([1,'Петя',-1],[2,'Лёва',-1]);assert.deepEqual(s.seen.pop(),['window',{t:'say',w:2,n:3}]);s.row([1,'Петя',-1],[2,'Лёва',-1]);s.on.say({t:'say',w:2,n:4});assert.equal(s.seen.length,2,'once, and then at once');
  s.on.say({t:'say',w:3,n:5});s.tick(1500);s.row([1,'Петя',-1],[2,'Лёва',-1]);s.tick(1500);s.row([1,'Петя',-1],[2,'Лёва',-1],[3,'Ия',-1]);assert.equal(s.seen.length,2,'an old picture over the face of somebody else');
  // The look at the games for two begins and ends with the window, whoever closes it, and a base that rests is not asked.
  for (const out of ['onAlone','onClose','onFlat']) { s = stage();assert(s.looks);s.window[out]();assert(!s.looks,out+': the window is closed, and it still looks'); }
  s = stage();s.place = {y:1,h:1,s:0};s.on.in({y:1,h:1,s:0,again:false});assert(!s.looks,'he plays, and it still looks');
  s = stage();s.on.state('off','rest');assert(!s.looks,'the shared base rests, and it is asked');
  // While the curtain falls his place is lost. In the window that opens he wants to go for a walk alone: not into the yard of the others.
  s = stage();s.place = {y:1,h:1,s:0};s.on.in({y:1,h:1,s:0,again:false});s.curtain = true;s.on.out();s.window.onAlone();s.curtain = false;assert.deepEqual(s.said,['in','menu','alone']);
  return 'between the line, the window and the card: nobody waits for an answer that never comes, no call of another child';
}

// Four play and three wait, on two servers, and all the time somebody's line changes over to the other one or to
// the same. What one says is seen by everybody else once, in his order, and by himself never. Nobody loses anything.
async function pictures(servers) {
  const home = key(), log = [], kids = [];
  let changes = 0, on = true;
  function child(name, k) {
    const store = new Map(), doc = new EventTarget(), random = dice(k+40), me = {name,k,list:null,said:[],seen:new Map()};
    let lines = 0;
    doc.hidden = false;
    class Line extends WebSocket {
      constructor() {
        const origin = servers[lines++ ? Math.floor(random()*servers.length) : k%2];
        super(origin.replace('http','ws')+'/api/yard',{origin});
        this.on('error',() => {});
        // The network is never even: every line is slower or quicker than the others.
        const slow = 5+random()*60;
        this.late = (fn) => setTimeout(fn,slow);
      }
      set onmessage(fn) { this.told = fn; if (!this.wired) { this.wired = true;this.on('message',d => this.late(() => this.told?.({data:String(d)}))); } }
      send(text) { this.late(() => { if (this.readyState === 1) super.send(text); }); }
    }
    me.link = page(new EventTarget(),doc,new URL('http://game.test/'),Line,{getItem:n => store.get(n) || null,setItem:(n,v) => store.set(n,v),removeItem:n => store.delete(n)},undefined).yardLink({home,name,on:{
      yards(y) { me.list = y; },in(p) { if (p.again) changes++;me.me = 'h'+p.h; },out() { log.push(name+' was put out'); },state(s) { if (me.me && s !== 'open' && on) log.push(name+' '+s); },
      line(q, why) { if (!q) log.push(name+' lost his turn: '+why);else { if (me.me) changes++;me.me = 'w'+q.n; } },
      say(m) { const who = m.h >= 0 ? 'h'+m.h : 'w'+m.w;if (who === me.me) log.push(name+' hears himself');if (!me.seen.has(who)) me.seen.set(who,[]);me.seen.get(who).push(m.n); }
    }});
    kids.push(me);return me;
  }
  const until = async (fits, label, ms=9000) => { for (const end = performance.now()+ms; !fits();) { if (performance.now() > end) assert.fail('pictures: '+label+' '+log.join());await sleep(20); } };
  const four = ['Ма','Лу','Па','Ян'].map(child);
  await until(() => four.every(q => q.list),'nobody is there');
  four.forEach((q,h) => q.link.sit(1,h,0));
  await until(() => four.every(q => q.link.place()) && four[0].list[0].w,'they do not sit');
  for (const [i,name] of ['Оля','Ия','Юра'].entries()) { const q = child(name,4+i);await until(() => q.list,name);q.link.wait(1);await until(() => q.link.line().n,name+' does not wait'); }
  await sleep(600);
  // Every child has its own pace and its own row of pictures.
  const talk = setInterval(() => { for (const q of kids) if (on && q.link.talk((q.k*3+q.said.length)%phrases.length)) q.said.push((q.k*3+q.said.length)%phrases.length); },90);
  await sleep(27000);
  on = false;await sleep(1800);clearInterval(talk);
  assert.deepEqual(log,[]);
  let words = 0;
  for (const q of kids) for (const other of kids) if (q !== other) { words += other.said.length;assert.deepEqual(q.seen.get(other.me),other.said,q.name+' sees what '+other.name+' says'); }
  assert(changes >= 14 && kids.every(q => q.said.length >= 11),'not busy enough: '+changes+' '+kids.map(q => q.said.length));
  for (const q of kids) q.link.close();
  return 'pictures of seven on two servers: '+words+' seen, once and in order, over '+changes+' changes of a line';
}

try {
  directory = await mkdtemp(join(tmpdir(),'yard-wait-'));
  const seconds = Number(process.env.SECONDS || 24), jobs = [forgotten(),away(),between()];
  jobs.push(family('one server',[await app()],13,seconds));
  if (spawnSync('redis-server',['--version'],{env}).status === 0) {
    const REDIS_URL = await redis(), password = key();
    const two = await Promise.all([0,1].map(() => app({REDIS_URL,FAMILY_PASSWORD:password})));
    jobs.push(family('two servers',two,13,seconds),pictures(two));
  } else console.log('SKIP two servers: redis-server unavailable');
  for (const line of await Promise.all(jobs)) console.log('PASS · the line · '+line);
} catch (error) {
  console.error(error);
  process.exitCode = 1;
} finally {
  await Promise.all([...processes].map(p => { const exit = once(p,'exit');p.kill();return exit; }));
  if (directory) await rm(directory,{recursive:true,force:true});
}
process.exit();
