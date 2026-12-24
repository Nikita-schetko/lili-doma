import http from 'node:http';
import {randomBytes,createHash} from 'node:crypto';
import {performance} from 'node:perf_hooks';
import {WebSocketServer, WebSocket} from 'ws';
import Redis from 'ioredis';
import {authorized,trialPlay} from '../lib/access.js';

// One link of the family opens four yards, each with a place for the girl,
// Lili, Winter and Ginger. A place is a short lease: nobody has to give it back.
const path = '/api/yard';
const id = () => randomBytes(8).toString('hex');
const code = /^[a-f0-9]{32}$/;
const yards = 4, heroes = 4, places = yards*heroes;
const interval = 5000, lease = interval*3, grace = 6000, debounce = 120;
// Whoever has a place may turn the weather of his yard: the players vote among themselves, see
// src/yard/season-vote.js. But so long it stays, whatever anybody sends.
const calm = 5000;
// Vercel cuts a line at `maxDuration`, 300 s in vercel.json, and leads the next one to another instance:
// a trial without Redis falls apart then. A page changes over by itself after 240 s, see src/yard-link.js.
// Whoever has not done so is asked to come again before the host does it.
const turnover = 285000;
// After a Wi-Fi gap everything that waited arrives at once. Up to `burst` moves in a
// second only positions get lost, more than that is not a player.
const maxFrame = 1024, movesPerSecond = 24, burst = 96, othersPerSecond = 16;
const skipOver = 8192, dropOver = 65536;
// A trial has drawers of its own there, far from the family.
const prefix = trialPlay() ? 'lili:trial:yard:v1:' : 'lili:yard:v1:';
// The home code opens the yard, so Redis only ever sees its hash.
const tagOf = home => createHash('sha256').update(home).digest('hex');
const flag = value => value === 0 || value === 1;
const counter = (value,max) => Number.isInteger(value) && value >= 0 && value <= max;
const keys = (m,count) => Object.keys(m).length === count;

// A tablet may send й as two characters. Compose it before counting letters.
function cleanName(value) {
  if (typeof value !== 'string') return null;
  const name = value.normalize('NFC').trim();
  return /^[\p{L}\p{Nd} -]{0,12}$/u.test(name) ? name : null;
}

const numbers = (row,max) => Array.isArray(row) && row.length <= max &&
  row.every(v => Number.isFinite(v) && Math.abs(v) <= 1e6);
const rows = (list,count,max) => Array.isArray(list) && list.length <= count &&
  list.every(row => numbers(row,max));
const parts = {
  k:v => counter(v,2147483647), b:v => rows(v,4,18), e:v => rows(v,8,10),
  w:v => numbers(v,12), n:v => numbers(v,12), c:v => numbers(v,12), f:v => rows(v,8,8)
};
const validMove = d => !!d && typeof d === 'object' && !Array.isArray(d) &&
  Object.keys(d).every(key => Object.hasOwn(parts,key) && parts[key](d[key]));

const requests = {
  hi:m => keys(m,4) && typeof m.home === 'string' && code.test(m.home) &&
    typeof m.peer === 'string' && code.test(m.peer) && cleanName(m.name) !== null,
  name:m => keys(m,2) && cleanName(m.name) !== null,
  sit:m => keys(m,4) && counter(m.y,yards) && m.y > 0 && counter(m.h,heroes-1) && flag(m.s),
  up:m => keys(m,1),
  season:m => keys(m,2) && flag(m.s)
};

function sameOrigin(req, vercel) {
  const {host,origin} = req.headers;
  if (req.url !== path || !host || !origin || !/^[a-z0-9.:\[\]-]+$/i.test(host)) return false;
  // Only the deployment proxy may report TLS. See api/duo.js, the rule is the same.
  const proto = vercel && req.headers['x-forwarded-proto'];
  if (proto && proto !== 'https' && proto !== 'http') return false;
  const tls = req.socket.encrypted || proto === 'https' ||
    (vercel && ['preview','production'].includes(process.env.VERCEL_ENV));
  try {
    return origin === new URL((tls ? 'https://' : 'http://') + host).origin;
  } catch {
    return false;
  }
}

function redisConfigured(url) {
  if (!/^rediss?:\/\//i.test(url)) return false;
  try {
    const target = new URL(url);
    return !!target.hostname && ['redis:','rediss:'].includes(target.protocol);
  } catch {
    return false;
  }
}

// A place is stored as socket ID (32), private peer ID (32) and the name. The list
// has the 16 places first and then the season of every yard, in Redis and without it.
const ownerOf = place => place.slice(0,32), peerOf = place => place.slice(32,64);
function describe(list) {
  const y = [];
  for (let n = 0; n < yards; n++) {
    const row = list.slice(n*heroes,(n+1)*heroes);
    y.push({s:row.some(Boolean) && list[places+n] === '1' ? 1 : 0,h:row.map(p => p ? p.slice(64) : null)});
  }
  return JSON.stringify({t:'yards',y});
}

// Without Redis everybody is on this one server. The rules are those of placeScript.
function localYards(events, instance) {
  const homes = new Map();
  const nothing = async () => {};
  return {
    open:nothing, close:nothing, hear:nothing, move:nothing,
    async list(home) {
      return homes.get(home.tag)?.list.slice() || Array(places+yards).fill(null);
    },
    async act(c, action, target, season) {
      const {tag} = c.home;
      let home = homes.get(tag);
      if (!home) homes.set(tag,home={list:Array(places+yards).fill(null),timers:[],turned:[]});
      const {list,timers,turned} = home;
      const seasonOf = place => places+Math.floor(place/heroes);
      const taken = place => {
        const first = place-place%heroes;
        return list.slice(first,first+heroes).filter(Boolean).length;
      };
      const free = place => {
        clearTimeout(timers[place]);
        list[place] = null;
        if (homes.get(tag) === home && !list.slice(0,places).some(Boolean)) homes.delete(tag);
      };
      const hold = place => {
        clearTimeout(timers[place]);
        list[place] = c.id+c.peer+c.name;
        homes.set(tag,home);
        events.changed(tag,instance);
        return {place,season:+(list[seasonOf(place)] === '1')};
      };
      const mine = list.findIndex((p,n) => n < places && p && peerOf(p) === c.peer);
      const old = mine < 0 ? '' : ownerOf(list[mine]);
      if (action === 'sit' && (!list[target] || target === mine)) {
        if (!taken(target)) {
          list[seasonOf(target)] = String(season);
          turned[seasonOf(target)] = undefined;
        }
        if (mine >= 0 && mine !== target) free(mine);
        if (old && old !== c.id) events.lost(old);
        return hold(target);
      }
      if (action === 'hello' && old) {
        if (old !== c.id) events.lost(old);
        return hold(mine);
      }
      if (action === 'sit' || action === 'hello' || old !== c.id) {
        if (!list.slice(0,places).some(Boolean)) homes.delete(tag);
        return null;
      }
      if (action === 'name') return hold(mine);
      if (action === 'leave') {
        timers[mine] = setTimeout(() => { free(mine); events.changed(tag,instance); },grace);
        timers[mine].unref();
        return null;
      }
      if (action === 'up') free(mine);
      else {
        const n = seasonOf(mine), now = performance.now();
        if (list[n] !== String(season) && !(now-turned[n] < calm)) {
          list[n] = String(season);
          turned[n] = now;
        }
      }
      events.changed(tag,instance);
      return null;
    },
    stop() {}
  };
}

// Everything that changes a place happens in this one script, so two fingers on
// one button cannot both win and a move never leaves a player with two places.
// Pub/Sub carries socket and instance IDs only: no home, no peer, no name.
const placeScript = `
local action, me, peer, name, ttl, grace, channel, instance, target, season, calm = unpack(ARGV)
local list = redis.call('MGET', unpack(KEYS,1,16))
local function say(text) redis.call('PUBLISH', channel, text) end
local function yard(i) return math.floor((i-1)/4) end
local function taken(i)
  local n = 0
  for k = yard(i)*4+1, yard(i)*4+4 do if list[k] then n = n+1 end end
  return n
end
local mine
for i = 1,16 do
  if list[i] and string.sub(list[i],33,64) == peer then mine = i end
end
local old = mine and string.sub(list[mine],1,32)
local function hold(i)
  redis.call('SET', KEYS[i], me .. peer .. name, 'PX', ttl)
  redis.call('PEXPIRE', KEYS[17+yard(i)], ttl)
  if old and old ~= me then say('x' .. old) end
  say('c' .. instance)
  return {i, redis.call('GET', KEYS[17+yard(i)]) or '0'}
end
if action == 'sit' then
  local i = tonumber(target)
  if list[i] and i ~= mine then return {0,'0'} end
  if taken(i) == 0 then
    redis.call('SET', KEYS[17+yard(i)], season, 'PX', ttl)
    redis.call('DEL', KEYS[21+yard(i)])
  end
  if mine and mine ~= i then redis.call('DEL', KEYS[mine]) end
  return hold(i)
elseif action == 'hello' then
  if mine then return hold(mine) end
  return {0,'0'}
end
if old ~= me then return {0,'0'} end
if action == 'name' then
  return hold(mine)
elseif action == 'leave' then
  redis.call('PEXPIRE', KEYS[mine], grace)
  say('g' .. instance)
  return {0,'0'}
elseif action == 'up' then
  redis.call('DEL', KEYS[mine])
elseif action == 'season' then
  local now, lock = KEYS[17+yard(mine)], KEYS[21+yard(mine)]
  if redis.call('GET', now) ~= season and redis.call('SET', lock, '1', 'NX', 'PX', calm) then
    redis.call('SET', now, season, 'PX', ttl)
  end
end
say('c' .. instance)
return {0,'0'}`;

// The heartbeat of one server for one home: renew the places of its own sockets
// and read the list. The echo proves that our subscription still hears.
const beatScript = `
local ttl, channel, instance = unpack(ARGV,1,3)
local list = redis.call('MGET', unpack(KEYS))
for n = 4, #ARGV, 2 do
  local i = tonumber(ARGV[n])
  if list[i] and string.sub(list[i],1,32) == ARGV[n+1] then
    redis.call('PEXPIRE', KEYS[i], ttl)
    redis.call('PEXPIRE', KEYS[17+math.floor((i-1)/4)], ttl)
  end
end
redis.call('PUBLISH', channel, 'b' .. instance)
return list`;

// Two Redis connections per active instance, as in api/duo.js. Channel 0 of a home
// tells of changes, channels 1-4 carry the moves of one yard each.
function redisYards(url, events, instance) {
  let pool;
  const channel = (tag,y) => prefix+tag+':'+y;
  const keysOf = tag => {
    const list = [];
    for (let n = 1; n <= places; n++) list.push(prefix+'{'+tag+'}:'+n);
    for (let n = 1; n <= yards; n++) list.push(prefix+'{'+tag+'}:s'+n);
    return list;
  };
  function stop() {
    const old = pool;
    pool = undefined;
    old?.sub.disconnect();
    old?.cmd.disconnect();
  }
  function fail() {
    stop();
    events.unavailable();
  }
  function heard(name, packet) {
    const tag = name.slice(prefix.length,-2), y = Number(name.slice(-1));
    if (!y) {
      const type = packet[0], source = packet.slice(1);
      if (type === 'x' && code.test(source)) events.lost(source);
      else if (type === 'c') events.changed(tag,source);
      else if (type === 'g') events.changed(tag,source,grace);
      else if (type === 'b' && source === instance) events.alive(tag);
      return;
    }
    if (packet.startsWith(instance) || packet.length > maxFrame*4) return;
    const hero = Number(packet[16]);
    let move;
    try { move = JSON.parse(packet.slice(17)); } catch { return; }
    if (counter(hero,heroes-1) && validMove(move)) events.move(tag,y,hero,move);
  }
  function connect() {
    if (pool) return pool.ready;
    const options = {lazyConnect:true, connectTimeout:3000, commandTimeout:3500,
      enableOfflineQueue:false, maxRetriesPerRequest:0, retryStrategy:() => null};
    const cmd = new Redis(url, options), sub = cmd.duplicate();
    const current = pool = {cmd, sub};
    const failed = () => { if (current === pool) fail(); };
    for (const client of [cmd,sub]) {
      client.on('error', failed);
      client.on('close', failed);
    }
    sub.on('message', (name, packet) => { if (current === pool) heard(name,packet); });
    current.ready = Promise.all([cmd.connect(), sub.connect()])
      .then(() => current)
      .catch(error => { failed(); throw error; });
    return current.ready;
  }
  return {
    async open(home) {
      const {sub} = await connect();
      if (!home.dead) await sub.subscribe(channel(home.tag,0));
    },
    async close(home) {
      // Sent before a next home with the same code can subscribe again.
      await pool?.sub.unsubscribe(channel(home.tag,0));
    },
    async hear(home, y, on) {
      if (!on && !pool) return;
      // The same wait for both, so that the last wish is also the last command.
      const {sub} = await connect();
      await (on ? sub.subscribe(channel(home.tag,y)) : sub.unsubscribe(channel(home.tag,y)));
    },
    async list(home, held) {
      const {cmd} = await connect(), all = keysOf(home.tag);
      if (!held) return cmd.mget(all);
      const mine = [];
      for (const {id,seat} of held) mine.push(seat.place+1,id);
      return cmd.eval(beatScript,all.length,...all,lease,channel(home.tag,0),instance,...mine);
    },
    async act(c, action, target=0, season=0) {
      if ((action === 'leave' || action === 'up') && !pool) return null;
      const {cmd} = await connect(), all = keysOf(c.home.tag);
      // The four that keep the weather calm come after the list and live five seconds.
      for (let n = 1; n <= yards; n++) all.push(prefix+'{'+c.home.tag+'}:q'+n);
      const [place,winter] = await cmd.eval(placeScript,all.length,...all,action,c.id,c.peer,c.name,
        lease,grace,channel(c.home.tag,0),instance,target+1,season,calm);
      return place ? {place:place-1,season:Number(winter)} : null;
    },
    async move(home, y, hero, data) {
      await pool?.cmd.publish(channel(home.tag,y),instance+hero+data);
    },
    fail, stop
  };
}

// The sockets of one server. Give it the 'upgrade' events of /api/yard.
export function yardSockets() {
  const vercel = process.env.VERCEL === '1' || process.env.VERCEL === 'true';
  // A trial without REDIS_URL keeps its yards in the memory of one instance: enough for a look, but
  // friends may land on two of them. With it they always meet.
  const guests = trialPlay(), url = process.env.REDIS_URL?.trim();
  const offline = url ? !redisConfigured(url) : vercel && !guests;
  let draining = false;
  const sockets = new WebSocketServer({
    // ws answers a longer frame with 1009. The game knows one code for every bad frame.
    noServer:true, path, maxPayload:maxFrame*4, maxFragments:32, maxBufferedChunks:128,
    perMessageDeflate:false, closeTimeout:2000,
    verifyClient({req},done) {
      if (!sameOrigin(req,vercel)) return done(false,403);
      if (draining || sockets.clients.size >= 512) return done(false,503);
      if (!vercel || guests) return done(true);
      // Checked again behind the middleware. A viewer cookie is not a family cookie.
      authorized(req.headers.cookie,process.env.FAMILY_PASSWORD)
        .then(ok => ok ? done(true) : done(false,401),() => done(false,503));
    }
  });
  const instance = id(), clients = new Map(), homes = new Map();
  const events = {changed,lost,move,alive,unavailable};
  const store = url && !offline ? redisYards(url,events,instance) : localYards(events,instance);

  function send(ws, data) {
    if (ws.readyState !== WebSocket.OPEN) return;
    if (ws.bufferedAmount > dropOver) return ws.terminate();
    ws.send(data);
  }
  // 1013 without 'off' means «come again»: only a missing configuration is final.
  function retry(ws) {
    if (ws.readyState === WebSocket.OPEN) ws.close(1013);
  }
  function unavailable() {
    // The next socket must subscribe anew, so forget the homes of the lost connection.
    for (const home of homes.values()) bury(home);
    for (const {ws} of clients.values()) retry(ws);
  }
  function alive(tag) {
    const home = homes.get(tag);
    if (home) home.seen = performance.now();
  }

  function enter(tag) {
    let home = homes.get(tag);
    if (home) return home;
    home = {tag,members:new Set(),heard:[],elsewhere:Array(yards).fill(true),changes:0,seen:performance.now()};
    homes.set(tag,home);
    home.ready = store.open(home);
    home.ready.catch(() => {});
    home.beat = setInterval(() => refresh(home,true),interval);
    home.beat.unref();
    return home;
  }
  function bury(home) {
    home.dead = true;
    clearInterval(home.beat);
    clearTimeout(home.soon);
    if (homes.get(home.tag) === home) homes.delete(home.tag);
  }
  // Several changes in a row become one list.
  function changed(tag, source, wait=0) {
    const home = homes.get(tag);
    if (!home) return;
    if (source !== instance) {
      // Somebody on another server: send the moves there until the list says who.
      home.changes++;
      home.elsewhere.fill(true);
    }
    if (wait) return void setTimeout(() => changed(tag,instance),wait).unref();
    if (home.soon) return;
    home.soon = setTimeout(() => {
      home.soon = undefined;
      refresh(home,false);
    },debounce);
    home.soon.unref();
  }
  async function refresh(home, beat) {
    if (home.dead) return;
    if (beat && url && performance.now()-home.seen > interval*2.5) return store.fail();
    const members = [...home.members], {changes} = home;
    const held = beat ? members.filter(c => c.seat).map(c => ({c,id:c.id,seat:c.seat})) : undefined;
    try {
      const list = await store.list(home,held);
      if (home.dead) return;
      if (changes === home.changes) {
        for (let n = 0; n < yards; n++) {
          home.elsewhere[n] = list.slice(n*heroes,(n+1)*heroes).some(p => p && !p.startsWith(instance));
        }
      }
      if (held) for (const {c,seat} of held) {
        // A place that is being changed right now is checked by the next heartbeat.
        const place = list[seat.place];
        if (c.seat === seat && !c.busy && !(place && ownerOf(place) === c.id)) lost(c.id);
      }
      const state = describe(list);
      if (!beat && state === home.state) return;
      home.state = state;
      for (const c of home.members) if (c.ready) send(c.ws,state);
    } catch {
      if (!home.dead) for (const c of members) retry(c.ws);
    }
  }

  function lost(owner) {
    const c = clients.get(owner);
    if (!c?.seat) return;
    c.seat = null;
    tune(c.home).catch(() => retry(c.ws));
    send(c.ws,'{"t":"out"}');
  }
  // Listen only to the yards where somebody from this server plays.
  function tune(home) {
    const jobs = [];
    for (let y = 1; y <= yards && !home.dead; y++) {
      const on = [...home.members].some(c => c.seat?.y === y);
      if (on === !!home.heard[y]) continue;
      home.heard[y] = on;
      jobs.push(store.hear(home,y,on));
    }
    return Promise.all(jobs);
  }
  function move(tag, y, hero, d, from) {
    const home = homes.get(tag);
    if (!home) return;
    const data = JSON.stringify(d), frame = '{"t":"m","h":'+hero+',"d":'+data+'}';
    for (const c of home.members) {
      if (c === from || c.seat?.y !== y) continue;
      // The next position replaces a missed one, but an event is told only once.
      if (!d.e?.length && c.ws.bufferedAmount > skipOver) continue;
      send(c.ws,frame);
    }
    if (from && home.elsewhere[y-1]) store.move(home,y,hero,data).catch(() => retry(from.ws));
  }

  // The requests of one socket run one after another. So «up» of a closing page is
  // done before its place gets the grace, and answers come in the order of questions.
  function run(c, job) {
    c.busy++;
    c.last = c.last.then(job).catch(() => retry(c.ws)).then(() => { c.busy--; });
    return c.last;
  }
  async function seated(c, got) {
    const {place,season:s} = got, y = Math.floor(place/heroes)+1, h = place%heroes;
    c.seat = {place,y,h};
    await tune(c.home);
    if (c.seat?.place === place) send(c.ws,JSON.stringify({t:'in',y,h,s}));
  }
  const open = c => c.ws.readyState === WebSocket.OPEN;
  const jobs = {
    async hi(c) {
      await c.home.ready;
      if (!open(c)) return;
      const got = await store.act(c,'hello');
      if (got) await seated(c,got);
      const list = await store.list(c.home);
      c.ready = true;
      send(c.ws,describe(list));
    },
    async sit(c, {y,h,s}) {
      if (!open(c)) return;
      const got = await store.act(c,'sit',(y-1)*heroes+h,s);
      if (got) await seated(c,got);
      else send(c.ws,JSON.stringify({t:'no',y,h}));
    },
    async up(c) {
      if (!c.seat) return;
      c.seat = null;
      await Promise.all([store.act(c,'up'),tune(c.home)]);
    },
    async name(c, m) {
      c.name = cleanName(m.name);
      if (c.seat) await store.act(c,'name');
    },
    async season(c, m) {
      if (c.seat) await store.act(c,'season',0,m.s);
    }
  };
  async function release(c) {
    const {home} = c;
    if (c.seat && !home.dead) await store.act(c,'leave');
  }
  function forget(c) {
    const {home} = c;
    clients.delete(c.id);
    home.members.delete(c);
    if (!home.dead) {
      c.seat = null;
      tune(home).catch(() => {});
      if (!home.members.size) {
        bury(home);
        store.close(home).catch(() => {});
      }
    }
    if (!clients.size) store.stop();
  }

  sockets.on('connection', ws => {
    ws.on('error', () => ws.terminate());
    if (offline) {
      send(ws,'{"t":"off"}');
      return ws.close(1013);
    }
    const c = {ws,id:instance+id(),seat:null,busy:0,last:Promise.resolve()};
    const moves = [], others = [];
    let lastPong = performance.now();
    const heartbeat = setInterval(() => {
      if (performance.now()-lastPong >= lease) return ws.terminate();
      if (!open(c)) return;
      if (!c.home) return ws.close(1008);
      ws.ping();
    },interval);
    heartbeat.unref();
    const over = setTimeout(() => ws.close(1012),turnover);
    over.unref();
    ws.on('pong', () => { lastPong = performance.now(); });
    ws.on('close', () => {
      clearInterval(heartbeat);
      clearTimeout(over);
      if (c.home) run(c,() => release(c)).then(() => forget(c));
    });
    function crowded(times, limit) {
      const now = performance.now();
      while (times.length && now-times[0] >= 1000) times.shift();
      return times.push(now) > limit;
    }
    ws.on('message', (raw, binary) => {
      if (!open(c)) return;
      if (binary || raw.length > maxFrame) return ws.close(1008);
      let m;
      try { m = JSON.parse(raw.toString()); } catch { return ws.close(1008); }
      if (!m || typeof m !== 'object' || Array.isArray(m)) return ws.close(1008);
      const {t,...d} = m;
      if (t === 'm') {
        const many = crowded(moves,movesPerSecond);
        if (!c.home || moves.length > burst || !validMove(d)) return ws.close(1008);
        if (many && !(d.e && d.e.length)) return;
        // A move may still be on its way when the place is already gone.
        if (c.seat) move(c.home.tag,c.seat.y,c.seat.h,d,c);
        return;
      }
      if (crowded(others,othersPerSecond) || typeof t !== 'string' || !Object.hasOwn(requests,t) ||
          !requests[t](m) || (t === 'hi') !== !c.home) return ws.close(1008);
      if (t === 'hi') {
        c.peer = m.peer;
        c.name = cleanName(m.name);
        c.home = enter(tagOf(m.home));
        c.home.members.add(c);
        clients.set(c.id,c);
      }
      run(c,() => jobs[t](c,m));
    });
  });

  return {
    upgrade(req, socket, head) {
      sockets.handleUpgrade(req,socket,head,ws => sockets.emit('connection',ws,req));
    },
    // Close every socket so that its place gets the ordinary grace.
    shutdown() {
      draining = true;
      for (const ws of sockets.clients) ws.close(1012);
    }
  };
}

function httpOnly(req,res) {
  res.writeHead(req.url === path ? 426 : 404, {'Cache-Control':'no-store'});
  res.end();
}

// One http server for both rooms. ws refuses every path but its own, so the
// listeners that were there before get only what is not for the yard.
export function addYard(server) {
  const others = server.listeners('upgrade');
  const yard = yardSockets(), stop = server.shutdown;
  server.removeAllListeners('upgrade');
  server.on('upgrade', (req,socket,head) => {
    if (!others.length || req.url.split('?')[0] === path) return yard.upgrade(req,socket,head);
    for (const other of others) other.call(server,req,socket,head);
  });
  server.shutdown = () => {
    if (stop) stop();
    else server.close();
    yard.shutdown();
  };
  return server;
}

export const createServer = (handler=httpOnly) => addYard(http.createServer(handler));

export default createServer();
