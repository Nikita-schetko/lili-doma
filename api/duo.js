import http from 'node:http';
import {randomBytes,createHash} from 'node:crypto';
import {performance} from 'node:perf_hooks';
import {WebSocketServer, WebSocket} from 'ws';
import Redis from 'ioredis';
import {authorized,trialPlay,viewerRoom} from '../lib/access.js';

const id = () => randomBytes(8).toString('hex');
const code = /^[a-f0-9]{32}$/;
const interval = 5000, lease = interval * 3;
const maxPayload = 512, movesPerSecond = 35;
const hallEvery = 2500, hallLease = 10000, modeLease = 25000, editsPerSecond = 8;
const lookEvery = 3000; // whoever only looks in from «Кто играет?», see `looks`
const prefix = 'lili:duo:v1:';
const viewer = Symbol('viewer');
const watchPrefix = prefix+'watch:';
const watchChannel = room => watchPrefix+createHash('sha256').update(room).digest('hex');
const maxAudience = 24;
const flag = value => value === 0 || value === 1;
const counter = (value,max=2147483647) => Number.isInteger(value) && value >= 0 && value <= max;

const gameMode = mode => mode === 'race' || mode === 'hide' || mode === 'walk';
function validEntry(m) {
  const hall = m?.t === 'hall';
  const take = m?.t === 'join' && m.role === 'dog' && m.take === 1;
  return (hall || m?.t === 'join') && Object.keys(m).length === (hall ? 6 : take ? 5 : 4) &&
    (!hall || (flag(m.visible) && gameMode(m.mode))) &&
    (m.role === 'cat' || m.role === 'dog') &&
    typeof m.room === 'string' && code.test(m.room) &&
    typeof m.peer === 'string' && code.test(m.peer);
}

function validSpectator(m) {
  return m?.t === 'spectate' && Object.keys(m).length === 2 &&
    typeof m.room === 'string' && code.test(m.room);
}

function validMove(m) {
  if (m?.t !== 'move') return false;
  let fields = Object.keys(m).length;
  // Extra animation cues are optional. Count only known, bounded values.
  if('c' in m){
    if(m.c!==1||m.g!==0||m.ms!==60000||m.n!==0||m.i!==0||m.d!==0||m.u!==0)return false;
    fields--
  }
  if('j' in m){
    if(!Number.isInteger(m.j)||(m.a ? Math.abs(m.j)>1800 : !counter(m.j,200)))return false;
    fields--;
  }
  for(const key of ['paper','foam'])if(key in m){
    const v=m[key],paper=key==='paper';
    if(!Array.isArray(v)||v.length!==3||!counter(v[0],65535)||v[0]<2||
      !counter(v[1],paper?7300:18300)||!counter(v[2],paper?0:127))return false;
    fields--
  }
  for(const key of ['bass','treble'])if(key in m){
    const v=m[key];
    if(m.c!==1||!Array.isArray(v)||v.length!==3||!counter(v[0])||v[0]<2||
      v[0]%2!==Number(key==='treble')||!counter(v[1],2000)||v[2]!==0)return false;
    fields--
  }
  if('wash' in m){
    const v=m.wash;
    if(m.c!==1||!Array.isArray(v)||v.length!==4||!counter(v[0])||v[0]<2||
      !counter(v[1],15)||!counter(v[2],4)||v[2]<1||!counter(v[3],3000)||
      (v[2]===3?v[1]!==15:v[3]!==0))return false;
    fields--
  }
  // A hiding place at home, see nooks.js: which one, and the last tug with its count.
  if('nook' in m){
    const v=m.nook;
    if(m.c!==1||!Array.isArray(v)||v.length!==3||!counter(v[0],32999)||v[0]&&v[0]<1000||!counter(v[1],60000)||!counter(v[2],29)||v[1]&&v[2]<10)return false;
    fields--
  }
  if('soap' in m){
    const v=m.soap;
    if(m.wash?.[2]!==2||!Array.isArray(v)||v.length!==2||
       !counter(v[0])||!v[0]||!counter(v[1],6000))return false;
    fields--
  }
  if('jet' in m){
    const v=m.jet;
    if(m.wash?.[2]!==2||!Array.isArray(v)||v.length!==2||
       !counter(v[0],296)||v[0]<207||!counter(v[1],376)||v[1]<342)return false;
    fields--
  }
  if('toy' in m){
    const v=m.toy;
    if(m.c!==1||!Array.isArray(v)||v.length!==6||!counter(v[0])||v[0]<2||
      !counter(v[1],3)||v[1]<1||!counter(v[2],[0,7,5,6][v[1]])||
      !counter(v[3],60000)||!flag(v[4])||!counter(v[5],2))return false;
    fields--
  }
  // The five hide-and-seek fields are an indivisible extension of the old packet.
  if (fields !== 13 && !(fields === 18 && flag(m.g) &&
    counter(m.d,20000) && counter(m.u,20000) && counter(m.i,100) && counter(m.k,1000))) return false;
  return [m.x,m.y,m.z,m.h,m.s].every(Number.isFinite) &&
    Math.abs(m.x) <= 32 && Math.abs(m.z) <= 32 && Math.abs(m.y) <= 8 &&
    Math.abs(m.h) <= 100000 && m.s >= 0 && m.s <= 1 &&
    flag(m.a) && flag(m.b) && flag(m.p) &&
    counter(m.v) && counter(m.r) && counter(m.n) && counter(m.ms,3600000);
}

function sameOrigin(req, vercel) {
  const {host,origin} = req.headers;
  if (req.url !== '/api/duo' || !host || !origin || !/^[a-z0-9.:\[\]-]+$/i.test(host)) return false;
  // Only the deployment proxy may report TLS. Never take the host from a
  // client-supplied forwarded header or accept URLs containing credentials.
  const proto = vercel && req.headers['x-forwarded-proto'];
  if (proto && proto !== 'https' && proto !== 'http') return false;
  const tls = req.socket.encrypted || proto === 'https' ||
    (vercel && ['preview','production'].includes(process.env.VERCEL_ENV));
  try {
    const expected = new URL((tls ? 'https://' : 'http://') + host);
    return origin === expected.origin;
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

// Only occupancy and a same-peer flag leave the server. A menu socket is
// never a participant, even when the same tab already has a game socket.
function hallState(c, own, other, mine, visible, hidden, mode) {
  const me = own ? (other ? 'play' : 'ready') : 'here';
  const them = other ? (own ? 'play' : 'ready') : visible ? 'menu' : hidden ? 'away' : 'gone';
  return {t:'hall',cat:c.role==='cat'?me:them,dog:c.role==='dog'?me:them,
    mine:mine?1:0,mode:gameMode(mode)?mode:'hide'};
}

// Whoever begins with `visible:0` looks in from «Кто играет?». He takes no lease, nobody sees him, and he
// chooses no game. His own place, which may lag behind when he has just left, is none that he could join.
const seen = (c, own, other, there, mode) => hallState(c,own && own !== c.peer,other && other !== c.peer,false,there,false,mode);

function localRooms(deliver, screens) {
  const seats = new Map(), menus = new Map(), choices = new Map();
  function status(c) {
    if (screens.has(c.channel)) screens.status(c.channel,
      seats.get(c.key+'cat')?.id || '', seats.get(c.key+'dog')?.id || '');
  }
  return {
    watch(action, group) {
      if (action !== 'leave') status(group);
    },
    hall(action, c) {
      if (c.looks) return action === 'leave' ? undefined :
        seen(c,seats.get(c.seat)?.peer,seats.get(c.opposite)?.peer,
          [...menus.get(c.opposite) || []].some(q => q.visible),choices.get(c.room)?.mode);
      let group = menus.get(c.seat);
      if (action === 'leave') {
        group?.delete(c);
        if (!group?.size) menus.delete(c.seat);
        return;
      }
      if (!group) menus.set(c.seat, group = new Set());
      group.add(c);
      const own = seats.get(c.seat), other = seats.get(c.opposite);
      const mine = own?.peer === c.peer;
      let choice = choices.get(c.room);
      if (c.role === 'cat' && (!own || mine) &&
          (action === 'choose' || !choice || choice.id === c.id)) {
        clearTimeout(choice?.timer);
        const room = c.room;
        const timer = setTimeout(() => choices.delete(room), modeLease);
        timer.unref();
        choices.set(room, choice = {id:c.id,mode:c.mode,timer});
      }
      const observers = menus.get(c.opposite);
      let visible = false;
      if (observers) for (const observer of observers) {
        if (observer.visible) { visible=true; break; }
      }
      return hallState(c, own, other, mine, visible, observers?.size, choice?.mode);
    },
    presence(action, c) {
      const current = seats.get(c.seat), other = seats.get(c.opposite);
      if (action === 'join') {
        if (current && current.peer !== c.peer && !c.take) return deliver(c.id, 'full');
        seats.set(c.seat, c);
        status(c);
        if (current) deliver(current.id, 'full');
        deliver(c.id, 'peer', other?.id || '');
        if (other) deliver(other.id, 'peer', c.id);
      } else if (action === 'leave' && current === c) {
        seats.delete(c.seat);
        status(c);
        if (other) deliver(other.id, 'peer', '');
      }
    },
    move(c, data) {
      if (c.other) deliver(c.other, 'move', c.id, data);
      screens.frame(c.channel,c.role,c.id,data);
    }
  };
}

// Redis messages carry opaque socket IDs only, so delayed frames from a
// previous owner can be dropped. Never publish the room or private peer.
const cameraLua = `
local function signal(token, enabled)
  if token and token ~= '' then
    redis.call('PUBLISH', prefix .. string.sub(token,1,16), string.sub(token,1,32) .. 'eyes' .. enabled)
  end
end
local function status(cat, dog)
  redis.call('PUBLISH', channel, 'seats' .. string.sub(cat or '',1,32) .. ':' .. string.sub(dog or '',1,32))
end
`;

// One short lease and one channel subscription per observing server, not
// per viewer. Neither player seat is ever written by this script.
const watchScript = `
local action, instance, ttl, prefix, channel = unpack(ARGV)
${cameraLua}
local cat = redis.call('GET', KEYS[1])
local dog = redis.call('GET', KEYS[2])
local t = redis.call('TIME')
local now = t[1]*1000 + math.floor(t[2]/1000)
redis.call('ZREMRANGEBYSCORE', KEYS[3], '-inf', now)
if action == 'leave' then
  redis.call('ZREM', KEYS[3], instance)
  if redis.call('ZCARD', KEYS[3]) == 0 then
    signal(cat, '0')
    signal(dog, '0')
  end
else
  redis.call('ZADD', KEYS[3], now+ttl, instance)
  redis.call('PEXPIRE', KEYS[3], ttl)
  signal(cat, '1')
  signal(dog, '1')
  status(cat, dog)
end
return 1`;

// One lease per role, with both keys in the same Redis hash slot. A new socket
// for the same peer can take over. A late close may only delete its own lease.
// A token consists of instance ID (16), socket ID (16) and private peer ID (32).
const seatsScript = `
local action, me, ttl, prefix, take, role, channel = unpack(ARGV)
${cameraLua}
local owner = redis.call('GET', KEYS[1])
local other = redis.call('GET', KEYS[2]) or ''
local function seatsChanged(active)
  if redis.call('EXISTS', KEYS[3]) == 0 then return end
  if active ~= '' then signal(active, '1') end
  if role == 'cat' then status(active, other) else status(other, active) end
end
local function send(token, event)
  redis.call('PUBLISH', prefix .. string.sub(token, 1, 16), string.sub(token, 1, 32) .. event)
end
if action == 'join' then
  if owner and string.sub(owner, 33) ~= string.sub(me, 33) and not (role == 'dog' and take == '1') then
    send(me, 'full')
    return 0
  end
  redis.call('SET', KEYS[1], me, 'PX', ttl)
  seatsChanged(me)
  if owner and owner ~= me then send(owner, 'full') end
  if other ~= '' then send(other, 'peer' .. string.sub(me, 1, 32)) end
elseif action == 'leave' then
  if owner == me then
    redis.call('DEL', KEYS[1])
    seatsChanged('')
    if other ~= '' then send(other, 'peer') end
  end
  return 0
elseif owner ~= me then
  send(me, owner and 'full' or 'lost')
  return 0
else
  redis.call('PEXPIRE', KEYS[1], ttl)
end
send(me, 'peer' .. string.sub(other, 1, 32))
return 1`;

// Each menu connection holds its own short lease in exactly one visibility
// set. No game key or subscription is modified. Expiry also covers a killed
// function and closing a stale socket cannot remove a newer tab.
const hallScript = `
local action, id, peer, visible, mode, ttl, keep = unpack(ARGV)
if action == 'leave' then
  redis.call('ZREM', KEYS[3], id)
  redis.call('ZREM', KEYS[4], id)
  return
end
local t = redis.call('TIME')
local now = t[1]*1000 + math.floor(t[2]/1000)
local active = visible == '1' and 3 or 4
redis.call('ZREM', KEYS[7-active], id)
redis.call('ZREMRANGEBYSCORE', KEYS[active], '-inf', now)
redis.call('ZADD', KEYS[active], now+ttl, id)
redis.call('PEXPIRE', KEYS[active], ttl)
local own = redis.call('GET', KEYS[1])
local other = redis.call('EXISTS', KEYS[2])
local mine = own and string.sub(own,33) == peer
local choice = redis.call('GET', KEYS[7]) or ''
if mode ~= '' and (not own or mine) and
   (action == 'choose' or choice == '' or string.sub(choice,1,32) == id) then
  choice = id .. mode
  redis.call('SET', KEYS[7], choice, 'PX', keep)
end
local function present(key)
  return redis.call('ZCOUNT', key, '(' .. now, '+inf')
end
return {own and 1 or 0, other, mine and 1 or 0, present(KEYS[5]), present(KEYS[6]), string.sub(choice,33)}`;

// Only two Redis connections per active instance. Moves are transient and
// addressed to the receiving instance. Room and peer codes stay out of PubSub.
function redisRooms(url, instance, deliver, unavailable, screens) {
  let pool;
  function stop() {
    const old = pool;
    pool = undefined;
    old?.sub.disconnect();
    old?.cmd.disconnect();
  }
  function connect() {
    if (pool) return pool.ready;
    const options = {lazyConnect:true, connectTimeout:3000, commandTimeout:3500,
      enableOfflineQueue:false, maxRetriesPerRequest:0, retryStrategy:() => null};
    const cmd = new Redis(url, options), sub = cmd.duplicate();
    const current = pool = {cmd, sub};
    const failed = () => {
      if (current === pool) {
        stop();
        unavailable();
      }
    };
    for (const client of [cmd,sub]) {
      client.on('error', failed);
      client.on('close', failed);
    }
    sub.on('message', (channel, packet) => {
      if (current !== pool) return;
      if (channel !== prefix+instance) {
        if (!screens.has(channel) || packet.length > 35+maxPayload) return;
        if (packet.startsWith('seats')) {
          const [cat,dog] = packet.slice(5).split(':');
          if ((cat===''||code.test(cat)) && (dog===''||code.test(dog))) screens.status(channel,cat,dog);
          return;
        }
        const role = packet.slice(0,3), source = packet.slice(3,35);
        if ((role!=='cat' && role!=='dog') || !code.test(source)) return;
        let move;
        try { move=JSON.parse(packet.slice(35)); } catch { return; }
        if (validMove(move)) screens.frame(channel,role,source,JSON.stringify(move));
        return;
      }
      const target = packet.slice(0,32), type = packet.slice(32,36);
      if (type === 'move') {
        if (packet.length > 68+maxPayload) return;
        let m;
        try { m = JSON.parse(packet.slice(68)); } catch { return; }
        if (validMove(m)) deliver(target,type,packet.slice(36,68),JSON.stringify(m));
      } else if (type === 'eyes' && packet.length === 37) {
        deliver(target,type,packet[36]);
      } else if (type === 'peer' || type === 'full' || type === 'lost') {
        const source = packet.slice(36);
        if (source === '' || code.test(source)) deliver(target,type,source);
      }
    });
    current.ready = Promise.all([cmd.connect(), sub.connect()])
      .then(() => sub.subscribe(prefix + instance))
      .then(() => cmd)
      .catch(error => { failed(); throw error; });
    return current.ready;
  }
  return {
    async watch(action, group) {
      if (action === 'leave' && !pool) return;
      const cmd = await connect();
      const {key,channel} = group;
      const current = pool;
      if (!current || current.cmd !== cmd) return;
      if (action === 'leave') {
        // A replacement group may already own this instance's subscription.
        if (screens.has(channel)) return;
        await Promise.all([current.sub.unsubscribe(channel),
          cmd.eval(watchScript,3,key+'cat',key+'dog',key+'watch',action,instance,lease,prefix,channel)]);
        return;
      }
      if (action === 'join') await current.sub.subscribe(channel);
      if (!screens.active(group)) return;
      await cmd.eval(watchScript,3,key+'cat',key+'dog',key+'watch',action,instance,lease,prefix,channel);
    },
    async hall(action, c) {
      if (action === 'leave' && (!pool || c.looks)) return;
      const cmd = await connect();
      const a = c.seat, b = c.opposite;
      if (c.looks) {
        // The script below has eleven commands, and every one counts for the family. An empty room costs one here.
        const mode = prefix+'{'+c.room+'}:mode', any = await cmd.exists(a,b,mode,b+':menu');
        const all = any ? await cmd.mget(a,b,mode) : [];
        const [own,other,choice] = all.map(v => v?.slice(32));
        return seen(c,own,other,any > all.filter(Boolean).length,choice);
      }
      const state = await cmd.eval(hallScript,7,
        a,b,a+':menu',a+':away',b+':menu',b+':away',prefix+'{'+c.room+'}:mode',
        action,c.id,c.peer,c.visible,c.role==='cat'?c.mode:'',hallLease,modeLease);
      if (state) return hallState(c,...state);
    },
    async presence(action, c) {
      if (action !== 'join' && !pool) return;
      const cmd = await connect();
      if (action !== 'leave' && c.ws.readyState !== WebSocket.OPEN) return;
      if (action === 'renew' && performance.now()-c.seen > interval*2.5) {
        // A silent subscriber cannot safely claim a seat or relay a round.
        stop();
        unavailable();
        return;
      }
      await cmd.eval(seatsScript,3,c.seat,c.opposite,c.key+'watch',action,c.id+c.peer,lease,prefix,
        action==='join' && c.take ? 1 : 0,c.role,c.channel);
    },
    async move(c, data) {
      let forwarding;
      if (c.other?.startsWith(instance)) deliver(c.other,'move',c.id,data);
      else if (c.other) forwarding=pool.cmd.publish(prefix+c.other.slice(0,16), c.other+'move'+c.id+data);
      // A slow spectator must never interfere with a player's connection.
      if (pool && c.broadcastUntil > performance.now()) {
        pool.cmd.publish(c.channel,c.role+c.id+data).catch(()=>{});
      }
      await forwarding;
    },
    stop
  };
}

function httpOnly(req,res) {
  res.writeHead(req.url === '/api/duo' ? 426 : 404, {'Cache-Control':'no-store'});
  res.end();
}

export function createServer(handler=httpOnly) {
  const server = http.createServer(handler);
  const vercel = process.env.VERCEL === '1' || process.env.VERCEL === 'true';
  // A trial with the network never meets the rooms of the family.
  const guests = trialPlay(), url = guests ? '' : process.env.REDIS_URL?.trim();
  const offline = url ? !redisConfigured(url) : vercel && !guests;
  let draining = false;
  const sockets = new WebSocketServer({
    server, path:'/api/duo', maxPayload, maxFragments:32, maxBufferedChunks:128,
    perMessageDeflate:false, closeTimeout:2000,
    verifyClient({req},done) {
      if (!sameOrigin(req,vercel)) return done(false,403);
      if (draining || sockets.clients.size >= 512) return done(false,503);
      if(!vercel||guests)return done(true);
      // Verify again at upgrade, independent of the edge routing configuration.
      const cookie=req.headers.cookie, password=process.env.FAMILY_PASSWORD;
      authorized(cookie,password).then(async ok=>{
        if (ok) return true;
        const room = await viewerRoom(cookie,password);
        if (typeof room !== 'string' || !code.test(room)) return false;
        req[viewer] = room;
        return true;
      }).then(ok=>ok?done(true):done(false,401),()=>done(false,503));
    }
  });
  const instance = id(), clients = new Map();
  const audience = new Map();
  const screens = {
    has:channel => audience.has(channel),
    active:group => audience.get(group.channel) === group,
    status(channel,cat,dog) {
      const group = audience.get(channel);
      if (!group) return;
      group.seen = performance.now();
      group.cat = cat;
      group.dog = dog;
      const state = JSON.stringify({t:'watching',cat:+!!cat,dog:+!!dog});
      if (state === group.state) return;
      group.state = state;
      for (const ws of group.members) send(ws,state);
    },
    frame(channel,role,source,data) {
      const group = audience.get(channel);
      if (!group || group[role] !== source) return;
      const frame = '{"t":"frame","role":"'+role+'","move":'+data+'}';
      for (const ws of group.members) {
        // Skip late motion samples instead of building a backlog on slow Wi-Fi.
        if (ws.bufferedAmount < 4096) send(ws,frame);
      }
    }
  };
  const rooms = url && !offline ? redisRooms(url, instance, deliver, unavailable, screens) : localRooms(deliver,screens);
  let releasing = 0;

  function send(ws, data) {
    if (ws.readyState !== WebSocket.OPEN) return;
    if (ws.bufferedAmount > 32768) return ws.terminate();
    ws.send(data);
  }
  function finish(ws, type) {
    if (ws.readyState !== WebSocket.OPEN) return;
    send(ws, JSON.stringify({t:type}));
    ws.close(type === 'offline' ? 1013 : 1000);
  }
  // 'offline' ends the client's retry loop. Reserved for missing/invalid
  // configuration. A transient outage instead lets the same peer reconnect.
  function retry(ws) {
    if (ws.readyState === WebSocket.OPEN) ws.close(1013);
  }
  function unavailable() {
    for (const {ws} of clients.values()) retry(ws);
  }
  function watch(c,room) {
    const channel = watchChannel(room);
    let group = audience.get(channel);
    if (group && group.members.size >= maxAudience) return c.ws.close(1013);
    if (!group) {
      group = {channel,key:prefix+'{'+room+'}:',members:new Set(),seen:performance.now()};
      audience.set(channel,group);
    }
    c.screen = group;
    clients.set(c.id,c);
    group.members.add(c.ws);
    if (group.members.size === 1) {
      function update(action) {
        Promise.resolve(rooms.watch(action,group)).catch(()=>{
          for (const ws of group.members) retry(ws);
        });
      }
      update('join');
      if (url) {
        group.timer=setInterval(()=>update('renew'),interval);
        group.timer.unref();
      }
    } else if (group.state) send(c.ws,group.state);
  }
  function unwatch(group,ws) {
    group.members.delete(ws);
    if (group.members.size) return;
    clearInterval(group.timer);
    audience.delete(group.channel);
    return rooms.watch('leave',group);
  }

  function deliver(target, type, source, data) {
    const c = clients.get(target);
    if (!c || c.hall || c.screen || c.ws.readyState !== WebSocket.OPEN) return;
    if (type === 'eyes') {
      c.broadcastUntil = source==='1' ? performance.now()+lease : 0;
      return;
    }
    if (type === 'full') return finish(c.ws,'full');
    if (type === 'lost') return retry(c.ws);
    if (type === 'peer') c.seen = performance.now();
    if (type === 'peer' && c.other !== source) {
      c.other = source;
      send(c.ws, source ? '{"t":"paired"}' : '{"t":"waiting"}');
    }
    if (type === 'move' && source && source === c.other) send(c.ws,data);
  }

  sockets.on('connection', (ws,req) => {
    ws.on('error', () => ws.terminate());
    if (offline) return finish(ws,'offline');
    const c = {ws,id:instance+id()};
    const last = [];
    let hallTimer, lastPong = performance.now();
    function report(action) {
      if (ws.readyState !== WebSocket.OPEN) return;
      Promise.resolve(rooms.hall(action,c))
        .then(state => send(ws,JSON.stringify(state)))
        .catch(() => retry(ws));
    }
    const heartbeat = setInterval(() => {
      if (ws.readyState !== WebSocket.OPEN) return;
      if (performance.now()-lastPong >= lease) return ws.terminate();
      if (c.screen) {
        if (!c.screen.state || (url && performance.now()-c.screen.seen > interval*2.5)) return retry(ws);
        ws.ping();
        return send(ws,c.screen.state);
      }
      if (!c.seat) return ws.close(1008);
      if (!c.hall && c.other === undefined) return retry(ws);
      ws.ping();
      if (url && !c.hall) rooms.presence('renew',c).catch(() => retry(ws));
    }, interval);
    heartbeat.unref();
    ws.on('pong', () => { lastPong = performance.now(); });
    ws.on('close', () => {
      clearInterval(heartbeat);
      clearInterval(hallTimer);
      clients.delete(c.id);
      if (c.seat || c.screen) {
        // The last client can leave while previous releases are still in flight.
        releasing++;
        const leaving = c.screen ? unwatch(c.screen,ws) :
          c.hall ? rooms.hall('leave',c) : rooms.presence('leave',c);
        Promise.resolve(leaving).catch(() => {}).finally(() => {
          releasing--;
          if (!clients.size && !releasing) rooms.stop?.();
        });
      }
    });
    ws.on('message', (raw, binary) => {
      if (ws.readyState !== WebSocket.OPEN) return;
      if (binary) return ws.close(1003);
      if (c.screen) return ws.close(1008);
      let m;
      try { m = JSON.parse(raw.toString()); } catch { return ws.close(1007); }
      if (!c.seat) {
        if (validSpectator(m) && (!req[viewer] || req[viewer] === m.room)) return watch(c,m.room);
        if (req[viewer] || !validEntry(m)) return ws.close(1008);
        const key = prefix+'{'+m.room+'}:';
        c.seat = key+m.role;
        c.opposite = key+(m.role === 'cat' ? 'dog' : 'cat');
        c.peer = m.peer;
        c.role = m.role;
        c.take = m.take === 1;
        clients.set(c.id,c);
        if (m.t === 'hall') {
          Object.assign(c,{hall:true,room:m.room,role:m.role,visible:m.visible,mode:m.mode,looks:!m.visible});
          report('choose');
          hallTimer = setInterval(() => report('poll'), c.looks ? lookEvery : hallEvery);
          hallTimer.unref();
          return;
        }
        c.channel = watchChannel(m.room);
        c.key = key;
        Promise.resolve(rooms.presence('join',c)).catch(() => retry(ws));
        return;
      }
      const now = performance.now();
      while (last.length && now-last[0] >= 1000) last.shift();
      if (c.hall) {
        if (last.length >= editsPerSecond || m?.t !== 'hall' || !validEntry(m) ||
            m.room !== c.room || m.peer !== c.peer || m.role !== c.role) return ws.close(1008);
        last.push(now);
        if (m.visible === c.visible && m.mode === c.mode) return;
        const changed = m.mode !== c.mode;
        c.visible = m.visible;
        c.mode = m.mode;
        if (m.visible) c.looks = false;
        report(changed ? 'choose' : 'poll');
        return;
      }
      if (last.length >= movesPerSecond || !validMove(m)) return ws.close(1008);
      last.push(now);
      if (c.other === undefined || (!c.other && !screens.has(c.channel) && !(c.broadcastUntil>now))) return;
      const data = JSON.stringify(m);
      if (Buffer.byteLength(data) > maxPayload) return ws.close(1009);
      Promise.resolve(rooms.move(c,data)).catch(() => retry(ws));
    });
  });
  // Close upgraded sockets explicitly so ordinary leave notifications run.
  server.shutdown = () => {
    if (draining) return;
    draining = true;
    server.close();
    for (const ws of sockets.clients) ws.close(1012);
  };
  server.on('close', () => {
    if (!clients.size && !releasing) rooms.stop?.();
  });
  return server;
}

export default createServer();
