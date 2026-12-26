import http from 'node:http';
import {createHash} from 'node:crypto';
import {performance} from 'node:perf_hooks';
import {WebSocketServer, WebSocket} from 'ws';
import Redis from 'ioredis';
import {authorized,trialPlay} from '../lib/access.js';
import {around,instanceId,makeCall,makePost,pace,pack,stamp,unpack,week} from '../lib/yard-post.js';
import {lineDiary} from '../lib/line-diary.js';

// One link of the family opens four yards, each with a place for the girl,
// Lili, Winter and Ginger. A place is a short lease: nobody has to give it back.
const path = '/api/yard';
const code = /^[a-f0-9]{32}$/;
const yards = 4, heroes = 4, places = yards*heroes;
const interval = 5000, deaf = interval*3, grace = 6000, debounce = 120;
// The shared base counts every command, 500 000 in a month. So it hears of us only with every second
// beat: 10 s, and a server that dies without a word leaves its places taken for at most 25 s more.
const beats = 2, lease = 25000, stale = interval*beats*2.5;
// Whoever has lost his place to his own next line hears his friends a moment longer, until that one does,
// and an event that was on its way over the old line still counts.
const tail = 1500;
// The other way round: a friend has said something here, and the packet with it is still on its way to the
// server he comes from. So he is told what was said in the last moment. His page knows what it knows.
const echoes = 700;
// Whoever finds a yard full may wait in a line for it: at most `bench` children for one yard. When a
// hero becomes free he is kept `hold` long for the first of them, and for nobody else. No beat renews that.
// Whoever does not come leaves the line, so a child who has gone away stops nobody.
const bench = 8, hold = 15000;
// Whoever plays while others wait gets more than the ordinary grace when his line breaks: before there was
// a line nobody took his hero from him in that time, and a page tries again only after 5, 10 and 16 s.
const patience = 20000;
// Those who wait and those who play may say one of `phrases` pictures to each other, never a word of
// their own. The list is in src/wait-icons.js. One in `breath`, more is not passed on. To the other servers
// a picture goes at once, and what is said `together` after it is one command more, not one for each.
const phrases = 10, breath = 1500, together = 700;
// Every change of a place, a turn, a name or the weather costs about nine commands. A page may make a `handful`
// of them at once, and then one in `slowly` ms: a child who drums on the buttons only waits a little.
const handful = 10, slowly = 2000;
// A request may get stuck on its way to the base and be carried out when nobody waits for it any more. So it
// takes nothing from a line of the same child that is younger than the request. The clocks of two servers
// are never quite the same: that much does not count. It has to be less than the pause of a page whose line has
// broken, 320 ms, or what it asked for last would still take the place from its next line. A request counts from
// the moment when it came: it may have waited here, see `slowly`, and then nothing is allowed for the clocks.
const slack = 250;
// When the month is used up every command fails. Then nobody is sent to the base for so long.
const pause = 30*60000, spent = /max .*(request|bandwidth).*limit exceeded/i;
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
// Bodies without their clock are no move: whoever draws them would count with no number from then on.
const validMove = d => !!d && typeof d === 'object' && !Array.isArray(d) &&
  Object.keys(d).every(key => Object.hasOwn(parts,key) && parts[key](d[key])) && (!d.b || Object.hasOwn(d,'k'));

const requests = {
  near:m => keys(m,2) && typeof m.i === 'string' && /^[a-f0-9]{16}$/.test(m.i),
  hi:m => keys(m,4) && typeof m.home === 'string' && code.test(m.home) &&
    typeof m.peer === 'string' && code.test(m.peer) && cleanName(m.name) !== null,
  name:m => keys(m,2) && cleanName(m.name) !== null,
  sit:m => keys(m,4) && counter(m.y,yards) && m.y > 0 && counter(m.h,heroes-1) && flag(m.s),
  up:m => keys(m,1),
  season:m => keys(m,2) && flag(m.s),
  wait:m => keys(m,2) && counter(m.y,yards) && m.y > 0,
  say:m => keys(m,2) && counter(m.n,phrases-1)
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

// A place is stored as socket ID (32), private peer ID (32) and the name. The list has the 16 places
// first, then the season of every yard, then the lines, eight spots for every yard, and at last what
// is kept for somebody: one for every place. In Redis and without it. Each of them runs out by itself.
// A socket ID is the number of the instance and one of its own, each begins with a time of birth.
const lineAt = places+yards, callAt = lineAt+yards*bench, total = callAt+places;
const ownerOf = place => place.slice(0,32), peerOf = place => place.slice(32,64);
const shapes = [[places,/^[a-f0-9]{64}/],[yards,/^[01]$/],[yards*bench,/^[a-f0-9]{64}\d{10}[0-4]/],[places,/^[1-8][a-f0-9]{32}$/]]
  .flatMap(([count,shape]) => Array(count).fill(shape));
const wholeList = list => Array.isArray(list) && list.length === total &&
  list.every((v,n) => v === null || typeof v === 'string' && shapes[n].test(v));
// A spot in the line: both IDs, a ticket of ten digits (who came first), the hero who is kept for
// this child (1-4, 0: none yet) and the name. What is kept has the number of the spot and the peer.
const ticketOf = spot => spot.slice(64,74), heroOf = spot => +spot[74];
function describe(list) {
  const y = [];
  for (let n = 0; n < yards; n++) {
    const row = list.slice(n*heroes,(n+1)*heroes);
    const yard = {s:row.some(Boolean) && list[places+n] === '1' ? 1 : 0,h:row.map(p => p ? p.slice(64) : null)};
    const line = list.slice(lineAt+n*bench,lineAt+(n+1)*bench).map((v,i) => ({v,i})).filter(q => q.v)
      .sort((a,b) => ticketOf(a.v) < ticketOf(b.v) ? -1 : 1);
    // For everybody else a hero who is kept is taken already, by the name of the child who comes.
    for (const {v} of line) if (heroOf(v)) yard.h[heroOf(v)-1] ??= v.slice(75);
    // `w` also says that one may wait here at all: a page of before does not look at it, and a server
    // of before never sends it.
    if (line.length || yard.h.every(h => h !== null)) yard.w = line.map(({v,i}) => [i+1,v.slice(75),heroOf(v)-1]);
    y.push(yard);
  }
  // `o`: when the lines were born that have a place or a turn. If one of them is older than a gap of mine, then
  // nobody has been forgotten meanwhile but me, see remind() in src/yard-link.js.
  const o = list.filter((v,n) => v && (n < places || n >= lineAt && n < callAt)).map(v => v.slice(16,27));
  return JSON.stringify(o.length ? {t:'yards',y,o} : {t:'yards',y});
}

// Is there anything to put right in the lines? The questions of settle(), without its answers: so a look at
// the list costs one command, and the script below is asked only when somebody has to be called or sent away.
function restless(list) {
  for (let y = 0; y < yards; y++) {
    const called = [];
    let waits = false;
    for (let i = lineAt+y*bench; i < lineAt+(y+1)*bench; i++) if (list[i]) {
      const h = heroOf(list[i]), place = y*heroes+h-1;
      if (!h) waits = true;
      else if (list[place] || list[callAt+place] !== (i-lineAt)%bench+1+peerOf(list[i])) return true;
      else called[h] = true;
    }
    for (let h = 1; h <= heroes; h++) {
      const place = y*heroes+h-1;
      if (!called[h] && (list[callAt+place] || waits && !list[place])) return true;
    }
  }
  return false;
}

// Without Redis everybody is on this one server. The rules are those of the scripts below.
function localYards(events, instance) {
  const homes = new Map();
  const nothing = async () => {};
  const blank = () => Array(total).fill(null);
  // Whatever runs out by itself in Redis has a timer here.
  function put(home, i, value, ms) {
    clearTimeout(home.timers[i]);
    home.list[i] = value;
    if (value) homes.set(home.tag,home);
    if (ms) {
      home.timers[i] = setTimeout(() => { put(home,i,null); events.changed(home.tag,instance); },ms);
      home.timers[i].unref();
    }
    if (!value && homes.get(home.tag) === home && !home.list.some((v,n) => v && (n < places || n >= lineAt))) homes.delete(home.tag);
  }
  function settle(home) {
    const {list} = home;
    for (let y = 0; y < yards; y++) {
      const line = [], called = [];
      for (let i = lineAt+y*bench; i < lineAt+(y+1)*bench; i++) if (list[i]) {
        const v = list[i], h = heroOf(v);
        if (!h) line.push(i);
        // He was called and has not come.
        else if (!list[callAt+y*heroes+h-1]) put(home,i,null);
        else called[h] = true;
      }
      line.sort((a,b) => ticketOf(list[a]) < ticketOf(list[b]) ? -1 : 1);
      for (let h = 1; h <= heroes; h++) {
        const place = y*heroes+h-1;
        if (list[callAt+place] && !called[h]) put(home,callAt+place,null);
        if (list[place] || called[h] || !line.length) continue;
        const i = line.shift(), v = list[i];
        put(home,callAt+place,(i-lineAt)%bench+1+peerOf(v),hold);
        list[i] = v.slice(0,74)+h+v.slice(75);
      }
    }
  }
  return {
    open:nothing, close:nothing, hear:nothing, move:nothing, chat:nothing, echo:nothing,
    async list({tag}) {
      const home = homes.get(tag);
      if (home) settle(home);
      return home?.list.slice() || blank();
    },
    async act(c, action, target, season) {
      const {tag} = c.home, home = homes.get(tag) || {tag,list:blank(),timers:[],turned:[]};
      const {list,turned} = home, self = c.id+c.peer;
      const seasonOf = place => places+Math.floor(place/heroes);
      const taken = place => {
        const first = place-place%heroes;
        return list.slice(first,first+heroes).filter(Boolean).length;
      };
      const find = (from,to) => list.findIndex((v,n) => n >= from && n < to && v && peerOf(v) === c.peer);
      settle(home);
      const mine = find(0,places), old = mine < 0 ? '' : ownerOf(list[mine]);
      const spot = find(lineAt,callAt), was = spot < 0 ? '' : ownerOf(list[spot]), holder = old || was || c.id;
      // Too late, see the script below.
      if (holder !== c.id && holder.slice(16,27) > stamp(c.asked+slack)) return null;
      const over = () => {
        if (spot < 0) return;
        const h = heroOf(list[spot]);
        if (h) put(home,callAt+Math.floor((spot-lineAt)/bench)*heroes+h-1,null);
        put(home,spot,null);
      };
      const done = got => {
        settle(home);
        if (holder !== c.id) events.lost(holder);
        events.changed(tag,instance);
        return got;
      };
      const keep = place => {
        put(home,place,self+c.name);
        return done({place,season:+(list[seasonOf(place)] === '1')});
      };
      // The name may be a new one, the turn stays.
      const stay = i => {
        put(home,i,self+list[i].slice(64,75)+c.name);
        return done({spot:i-lineAt});
      };
      if (action === 'sit') {
        const call = list[callAt+target];
        if (list[target] && target !== mine || call && call.slice(1) !== c.peer) return null;
        if (!taken(target)) {
          list[seasonOf(target)] = String(season);
          turned[seasonOf(target)] = undefined;
        }
        if (mine >= 0 && mine !== target) put(home,mine,null);
        over();
        return keep(target);
      }
      if (action === 'hello') return old ? keep(mine) : was ? stay(spot) : null;
      if (action === 'wait') {
        const first = lineAt+target*bench, here = list.slice(first,first+bench);
        if (spot >= first && spot < first+bench) return stay(spot);
        const free = here.indexOf(null);
        if (free < 0) return null;
        if (mine >= 0) put(home,mine,null);
        over();
        const last = Math.max(0,...here.filter(Boolean).map(v => +ticketOf(v)));
        put(home,first+free,self+String(last+1).padStart(10,'0')+'0'+c.name);
        return done({spot:first+free-lineAt});
      }
      const seat = old === c.id, line = was === c.id;
      if (!seat && !line) return null;
      if (action === 'name') return seat ? keep(mine) : stay(spot);
      if (action === 'leave') {
        const first = lineAt+Math.floor(mine/heroes)*bench, wanted = seat && list.slice(first,first+bench).some(Boolean);
        put(home,seat ? mine : spot,list[seat ? mine : spot],wanted ? patience : grace);
        return null;
      }
      if (action === 'up') {
        if (seat) put(home,mine,null);
        if (line) over();
      } else if (seat) {
        const n = seasonOf(mine), now = performance.now();
        if (list[n] !== String(season) && !(now-turned[n] < calm)) {
          list[n] = String(season);
          turned[n] = now;
        }
      }
      return done(null);
    },
    stop() {}
  };
}

// The line, for both scripts below. `list` has all 68 values and is kept true. After every change,
// and with every heartbeat, all is put right at once: whoever was called and has not come leaves the
// line, what is kept for nobody is free again, and a free hero is kept for the first who waits. So
// nobody ever waits while a place is free, and nobody comes in between.
const lineRules = `
local function put(i, value, ttl) redis.call('SET', KEYS[i], value, 'PX', ttl) list[i] = value end
local function drop(i) redis.call('DEL', KEYS[i]) list[i] = false end
local function mark(i, h)
  put(i, string.sub(list[i],1,74) .. h .. string.sub(list[i],76), math.max(1,redis.call('PTTL', KEYS[i])))
end
local function settle()
  local news = false
  for y = 0,3 do
    local line, called = {}, {}
    for s = 1,8 do
      local i = 20+y*8+s
      local v = list[i]
      if v then
        local h = tonumber(string.sub(v,75,75))
        if h > 0 and list[52+y*4+h] ~= s .. string.sub(v,33,64) then
          drop(i)
          news = true
        elseif h > 0 and not list[y*4+h] then
          called[h] = true
        else
          line[#line+1] = i
        end
      end
    end
    table.sort(line, function(a,b) return string.sub(list[a],65,74) < string.sub(list[b],65,74) end)
    for h = 1,4 do
      local call = 52+y*4+h
      if list[call] and not called[h] then
        drop(call)
        news = true
      end
      if line[1] and not list[y*4+h] and not called[h] then
        local i = table.remove(line,1)
        put(call, (i-21)%8+1 .. string.sub(list[i],33,64), hold)
        mark(i, h)
        news = true
      end
    end
    -- A server of before knows of no line and has given his hero away: he waits on, still the first.
    for _,i in ipairs(line) do if string.sub(list[i],75,75) ~= '0' then mark(i, 0) end end
  end
  return news
end`;

// Everything that changes a place happens in this one script, so two fingers on
// one button cannot both win and a move never leaves a player with two places.
// Pub/Sub carries socket and instance IDs only: no home, no peer, no name.
const placeScript = `
local action, me, peer, name, ttl, grace, channel, instance, target, season, calm, hold, patience, asked, never = unpack(ARGV)
local list = redis.call('MGET', unpack(KEYS,1,68))
local function say(text) redis.call('PUBLISH', channel, text) end
${lineRules}
local function yard(i) return math.floor((i-1)/4) end
local function taken(i)
  local n = 0
  for k = yard(i)*4+1, yard(i)*4+4 do if list[k] then n = n+1 end end
  return n
end
local news = settle()
local mine, spot
for i = 1,16 do
  if list[i] and string.sub(list[i],33,64) == peer then mine = i end
end
for i = 21,52 do
  if list[i] and string.sub(list[i],33,64) == peer then spot = i end
end
local old = mine and string.sub(list[mine],1,32)
local was = spot and string.sub(list[spot],1,32)
local holder = old or was or me
local function done(place, winter, i)
  settle()
  -- His line of before hears that he is here now, see revoked().
  if holder ~= me then say('x' .. holder) end
  say('c' .. instance)
  return {place, winter, i}
end
local function refuse()
  if news then say('c' .. instance) end
  return {0,'0',0}
end
-- The second half of the number of a line begins with its birth. This request is older than the line on
-- which the child is by now: it comes too late. What is his own he may always change, whatever his clock says.
local birth = string.sub(holder,17,27)
if holder ~= me and birth > asked and birth < never then return refuse() end
local function over()
  if not spot then return end
  local h = tonumber(string.sub(list[spot],75,75))
  if h > 0 then drop(52+math.floor((spot-21)/8)*4+h) end
  drop(spot)
end
local function keep(i)
  put(i, me .. peer .. name, ttl)
  redis.call('PEXPIRE', KEYS[17+yard(i)], ttl)
  return done(i, redis.call('GET', KEYS[17+yard(i)]) or '0', 0)
end
-- The name may be a new one, the turn stays.
local function stay(i)
  put(i, me .. peer .. string.sub(list[i],65,75) .. name, ttl)
  return done(0, '0', i-20)
end
if action == 'sit' then
  local i = tonumber(target)
  local call = list[52+i]
  if list[i] and i ~= mine or call and string.sub(call,2) ~= peer then return refuse() end
  if taken(i) == 0 then
    redis.call('SET', KEYS[17+yard(i)], season, 'PX', ttl)
    redis.call('DEL', KEYS[69+yard(i)])
  end
  if mine and mine ~= i then drop(mine) end
  over()
  return keep(i)
elseif action == 'hello' then
  if mine then return keep(mine) end
  if spot then return stay(spot) end
  return refuse()
elseif action == 'wait' then
  local first, last, free = 12+tonumber(target)*8, 0, nil
  if spot and spot > first and spot <= first+8 then return stay(spot) end
  for i = first+1, first+8 do
    if list[i] then last = math.max(last,tonumber(string.sub(list[i],65,74)))
    elseif not free then free = i end
  end
  if not free then return refuse() end
  if mine then drop(mine) end
  over()
  put(free, me .. peer .. string.format('%010d',last+1) .. '0' .. name, ttl)
  return done(0, '0', free-20)
end
local seat, line = old == me, was == me
if not seat and not line then return refuse() end
if action == 'name' then
  if seat then return keep(mine) end
  return stay(spot)
elseif action == 'leave' then
  local wanted = false
  if seat then for s = 1,8 do wanted = wanted or list[20+yard(mine)*8+s] end end
  redis.call('PEXPIRE', KEYS[seat and mine or spot], wanted and patience or grace)
  -- The weather of a yard whose players are all away for a moment lasts as long as their places.
  if wanted then redis.call('PEXPIRE', KEYS[17+yard(mine)], ttl) end
  say((wanted and 'p' or 'g') .. instance)
  return refuse()
elseif action == 'up' then
  if seat then drop(mine) end
  if line then over() end
elseif action == 'season' and seat then
  local now, lock = KEYS[17+yard(mine)], KEYS[69+yard(mine)]
  if redis.call('GET', now) ~= season and redis.call('SET', lock, '1', 'NX', 'PX', calm) then
    redis.call('SET', now, season, 'PX', ttl)
  end
end
return done(0, '0', 0)`;

// The heartbeat of one server for one home: renew the places and the turns of its own sockets, the season
// of each yard once, put the lines right and read the list.
const beatScript = `
local ttl, channel, instance, hold = unpack(ARGV,1,4)
local list, renewed = redis.call('MGET', unpack(KEYS)), {}
${lineRules}
for n = 5, #ARGV, 2 do
  local i = tonumber(ARGV[n])
  if list[i] and string.sub(list[i],1,32) == ARGV[n+1] then
    redis.call('PEXPIRE', KEYS[i], ttl)
    local s = 17+math.floor((i-1)/4)
    if i <= 16 and not renewed[s] then
      redis.call('PEXPIRE', KEYS[s], ttl)
      renewed[s] = true
    end
  end
end
if settle() then redis.call('PUBLISH', channel, 'c' .. instance) end
return list`;

// Two Redis connections per active instance, as in api/duo.js. Channel 0 of a home
// tells of changes, channels 1-4 carry the moves of one yard each.
function redisYards(url, events, instance) {
  // mute: this base does not answer PING on a line that listens.
  let pool, mute = false;
  const channel = (tag,y) => prefix+tag+':'+y;
  const keysOf = tag => {
    const list = [];
    for (let n = 1; n <= places; n++) list.push(prefix+'{'+tag+'}:'+n);
    for (let n = 1; n <= yards; n++) list.push(prefix+'{'+tag+'}:s'+n);
    for (let n = 1; n <= yards*bench; n++) list.push(prefix+'{'+tag+'}:w'+n);
    for (let n = 1; n <= places; n++) list.push(prefix+'{'+tag+'}:c'+n);
    return list;
  };
  function stop() {
    const old = pool;
    pool = undefined;
    clearInterval(old?.pulse);
    old?.sub.disconnect();
    old?.cmd.disconnect();
  }
  function fail() {
    stop();
    events.unavailable();
  }
  // The answer to another question, or none that I know. Then every next one is in the wrong place, too, and
  // nothing that comes over this connection may be believed. It cuts the lines of everybody, so the log says why.
  function sound(fits, answer) {
    if (fits) return answer;
    console.warn('yard: a wrong answer of the shared base, a new connection to it');
    fail();
    throw new Error('A wrong answer of the base');
  }
  function heard(name, packet) {
    const tag = name.slice(prefix.length,-2), y = Number(name.slice(-1));
    if (!y) {
      const type = packet[0], source = packet.slice(1);
      if (type === 'x' && code.test(source)) events.lost(source);
      else if (type === 'c') events.changed(tag,source);
      // A line has broken: nothing is different yet, and the base says nothing when its time is over.
      else if (type === 'g') events.soon(tag,source,grace);
      else if (type === 'p') events.soon(tag,source,patience);
      else if (type === 'b' && source === instance) events.alive(tag,0);
      else if (type === 's' && !source.startsWith(instance) && /^([1-4](h[0-3]|w[1-8])\d){1,64}$/.test(source.slice(16))) {
        for (let i = 16; i < source.length; i += 4) events.chat(tag,+source[i],source[i+1],+source[i+2],+source[i+3]);
      }
      return;
    }
    // My own echo: this subscription hears.
    if (packet === 'b'+instance) return events.alive(tag,y);
    // A packet has at most 128 moves, and each may have grown on the way: 1e6 is written out as seven digits.
    if (packet.startsWith(instance) || packet.length > maxFrame*128*3) return;
    if (packet[16] === 'B') {
      for (const [hero,move] of unpack(packet.slice(17),validMove)) events.move(tag,y,hero,move);
      return;
    }
    // One move alone, as the version before sends it.
    const hero = Number(packet[16]);
    let move;
    try { move = JSON.parse(packet.slice(17)); } catch { return; }
    if (counter(hero,heroes-1) && validMove(move)) events.move(tag,y,hero,move);
  }
  function connect() {
    if (pool) return pool.ready;
    // Whatever was still on its way when the rest began ends here.
    if (events.resting()) throw new Error('The common yard rests');
    const options = {lazyConnect:true, connectTimeout:3000, commandTimeout:3500,
      enableOfflineQueue:false, maxRetriesPerRequest:0, retryStrategy:() => null};
    const cmd = new Redis(url, options), sub = cmd.duplicate();
    const current = pool = {cmd, sub};
    const failed = () => { if (current === pool) fail(); };
    for (const client of [cmd,sub]) {
      client.on('error', error => { events.refused(error); failed(); });
      client.on('close', failed);
    }
    sub.on('message', (name, packet) => { if (current === pool) heard(name,packet); });
    // Free of charge, and it finds a line that only looks alive. One answer may be late. If not even the
    // first one comes, this base does not know the question: then a new line, and it is never asked again.
    // For the open question would take the answer of the next SUBSCRIBE, and no yard would open any more.
    // Whatever was asked before a miss came out belongs to the same silence: then all of it is one late answer.
    let missed = 0, late = 0, answers = false;
    const silent = asked => asked >= late && (late = performance.now(), ++missed > 1);
    current.ask = async () => {
      if (mute || sub.status !== 'ready') return;
      const asked = performance.now();
      try {
        await sub.ping();
        missed = 0;
        answers = true;
      } catch (error) {
        if (!/timed out/i.test(error.message) || answers && !silent(asked)) return;
        mute = !answers;
        failed();
      }
    };
    // The same for everything that is said on this line: a base that was asked in vain once is never asked PING again.
    current.wire = async job => {
      const asked = performance.now();
      try {
        await job;
        missed = 0;
      } catch (error) {
        if (/timed out/i.test(error.message) && silent(asked)) failed();
        throw error;
      }
    };
    current.pulse = setInterval(current.ask,interval);
    current.pulse.unref();
    current.ready = Promise.all([cmd.connect(), sub.connect()])
      .then(() => current)
      .catch(error => { failed(); throw error; });
    return current.ready;
  }
  return {
    async open(home) {
      const {sub,ask,wire} = await connect();
      if (!home.dead) await wire(sub.subscribe(channel(home.tag,0)));
      // At once, before the first yard is opened.
      await ask();
    },
    async close(home) {
      // Sent before a next home with the same code can subscribe again.
      await pool?.wire(pool.sub.unsubscribe(channel(home.tag,0)));
    },
    async hear(home, y, on) {
      if (!on && !pool) return;
      // The same wait for both, so that the last wish is also the last command.
      const {sub,wire} = await connect();
      await wire(on ? sub.subscribe(channel(home.tag,y)) : sub.unsubscribe(channel(home.tag,y)));
    },
    async list(home, held) {
      const {cmd} = await connect(), all = keysOf(home.tag), mine = [];
      if (!held?.length) {
        const list = await cmd.mget(all);
        if (!restless(sound(wholeList(list),list))) return list;
      }
      for (const {id,at} of held || []) mine.push(at+1,id);
      const list = await cmd.eval(beatScript,all.length,...all,lease,channel(home.tag,0),instance,hold,...mine);
      return sound(wholeList(list),list);
    },
    // Friends who see each other's names and not each other: that is a subscription which is not there.
    // So every beat goes once through the channel of the moves itself. Channel 0: see echo() below.
    async echo(home, y) {
      await pool?.cmd.publish(channel(home.tag,y),'b'+instance);
    },
    async act(c, action, target=0, season=0) {
      if ((action === 'leave' || action === 'up') && !pool) return null;
      const now = Date.now(), {cmd} = await connect(), all = keysOf(c.home.tag);
      // The four that keep the weather calm come after the list and live five seconds.
      for (let n = 1; n <= yards; n++) all.push(prefix+'{'+c.home.tag+'}:q'+n);
      const got = await cmd.eval(placeScript,all.length,...all,action,c.id,c.peer,c.name,
        lease,grace,channel(c.home.tag,0),instance,target+1,season,calm,hold,patience,stamp(c.asked+slack),stamp(now+week));
      const [place,winter,spot] = sound(Array.isArray(got) && got.length === 3 && counter(got[0],places) &&
        /^[01]$/.test(got[1]) && counter(got[2],yards*bench),got);
      return place ? {place:place-1,season:Number(winter)} : spot ? {spot:spot-1} : null;
    },
    async chat(home, words) {
      await pool?.cmd.publish(channel(home.tag,0),'s'+instance+words);
    },
    // `old`: an instance of the version before is among them. It knows only single moves.
    async move(home, y, list, old) {
      const to = channel(home.tag,y), cmd = pool?.cmd;
      if (!old) await cmd?.publish(to,instance+'B'+pack(list));
      else await Promise.all(list.map(({hero,move}) => cmd?.publish(to,instance+hero+JSON.stringify(move))));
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
  let draining = false, restUntil = 0;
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
  const instance = instanceId(), clients = new Map(), homes = new Map();
  const resting = () => performance.now() < restUntil;
  const events = {changed,soon,lost:revoked,move,chat,alive,unavailable,refused,resting};
  const store = url && !offline ? redisYards(url,events,instance) : localYards(events,instance);
  for (const name of ['open','hear','list','act','echo','move','chat']) {
    const work = store[name];
    store[name] = async (...a) => {
      try { return await work(...a); } catch (error) { refused(error); throw error; }
    };
  }

  function send(ws, data) {
    if (ws.readyState !== WebSocket.OPEN) return;
    if (ws.bufferedAmount > dropOver) return ws.terminate();
    ws.send(data);
  }
  // 1013 without 'off' means «come again»: only a missing configuration is final. When the month is used up a page
  // of before takes «off» as final, a new one says that the yard rests and asks again much later, see yard-link.js.
  const goodNight = '{"t":"off","why":"rest"}';
  function retry(ws) {
    if (ws.readyState !== WebSocket.OPEN) return;
    if (resting()) send(ws,goodNight);
    ws.close(1013);
  }
  function unavailable() {
    // The next socket must subscribe anew, so forget the homes of the lost connection.
    for (const home of homes.values()) bury(home);
    for (const {ws} of clients.values()) retry(ws);
  }
  function refused(error) {
    if (!spent.test(error?.message) || resting()) return;
    restUntil = performance.now()+pause;
    console.warn('yard: the shared base has used up its commands, the common yard rests');
    for (const {ws} of clients.values()) retry(ws);
    store.fail();
  }
  function alive(tag, y) {
    const home = homes.get(tag), ear = home?.heard[y];
    if (!ear) return;
    ear.seen = performance.now();
    home.again = 0;
  }

  function enter(tag) {
    let home = homes.get(tag);
    if (home) return home;
    // elsewhere: friends who play in that yard sit on other servers, too. apart: the same, and those who
    // wait for it. called: whom a hero is kept for. words: pictures that have not gone out yet.
    home = {tag,members:new Set(),heard:[],elsewhere:Array(yards).fill(true),apart:Array(yards).fill(true),changes:0,
      others:[],posts:[],calls:[],said:[],called:[],words:'',looked:0,beats:0,missed:0,late:0,again:0};
    homes.set(tag,home);
    home.ready = listen(home);
    home.ready.catch(() => {});
    home.beat = setInterval(() => beat(home),interval);
    home.beat.unref();
    return home;
  }
  // Channel 0 of a home, and from now on its echo is expected as that of the yards, see echo().
  const listen = home => store.open(home).then(() => { home.heard[0] = {on:true,done:true,seen:performance.now()}; });
  function bury(home) {
    home.dead = true;
    clearInterval(home.beat);
    clearTimeout(home.soon);
    clearTimeout(home.spread);
    if (homes.get(home.tag) === home) homes.delete(home.tag);
  }
  // Several changes in a row become one list.
  function changed(tag, source) {
    const home = homes.get(tag);
    if (!home) return;
    if (source !== instance) {
      // Somebody on another server: send the moves there until the list says who.
      home.changes++;
      home.elsewhere.fill(true);
      home.apart.fill(true);
    }
    if (home.soon) return;
    home.soon = setTimeout(() => {
      home.soon = undefined;
      refresh(home,false);
    },debounce);
    home.soon.unref();
  }
  // A place, a turn or what is kept for somebody runs out then, and only a look tells. It is not left to the
  // next beat: somebody may wait for it. The server it was on looks first, and if the next one is called all
  // hear of it. The others look only if they have not done so since. `over`: it has found its end already.
  function soon(tag, source, ms, over) {
    const at = performance.now()+ms;
    setTimeout(() => {
      const home = homes.get(tag);
      if (home && home.looked < at && !over?.()) changed(tag,instance);
    },ms+(source === instance ? 0 : 400)).unref();
  }
  // What a list says, whoever has asked for it.
  function learn(home, list) {
    home.list = list;
    for (let n = 0; n < places && url; n++) {
      const call = list[callAt+n];
      if (call && call !== home.called[n]) {
        const spot = list[lineAt+Math.floor(n/heroes)*bench+Number(call[0])-1];
        // Whoever waits anew has made us forget all calls, see jobs.wait(): that is no end.
        soon(home.tag,spot?.slice(0,16),hold,() => home.called[n] !== undefined && home.called[n] !== call);
      }
      home.called[n] = call;
    }
  }
  // A page wants to hear something every five seconds. What I know myself costs nothing. Only when a look has
  // got no answer the next one follows with the next beat: the leases outlive one of them, and not two.
  function beat(home) {
    gather(home);
    home.beats = (home.beats+1)%beats;
    const known = url && home.state && (home.beats || home.missed);
    if (known) for (const c of home.members) if (c.ready) send(c.ws,home.state);
    if (!known || home.missed) refresh(home,true).then(() => echo(home));
  }
  function echo(home) {
    // Over channel 0 the call and the pictures come. Mostly it breaks together with the others, and whoever plays
    // can do without: so it has a beat of its own only where somebody waits.
    const now = performance.now(), waited = [...home.members].some(c => c.line);
    for (let y = 0; y <= yards && url && !home.dead; y++) {
      const ear = home.heard[y];
      if (!ear?.on || !ear.done) continue;
      if (!y && !waited) { ear.seen = now; continue; }
      if (now-ear.seen > stale) {
        // Nothing has come back for long. Once this home subscribes anew, then all of it is in doubt.
        if (home.again++) return store.fail();
        home.heard[y] = undefined;
        listen(home).then(() => tune(home)).catch(() => store.fail());
      }
      store.echo(home,y).catch(() => {});
    }
  }
  // My friends sit on a younger server: one page after the other is asked to try a new line. The host
  // promises nothing. If the line leads elsewhere it is refused before it has cost a command, see `near`.
  // Whoever only waits is not asked: he hears no moves, and his turn is worth more than the few commands.
  function gather(home) {
    for (let y = 1; y <= yards; y++) {
      const at = home.others[y-1], own = [...home.members].filter(c => c.ready && c.seat?.y === y && open(c));
      const n = (home.calls[y] ||= makeCall())(at?.to,own.length);
      if (n >= 0) send(own[n].ws,JSON.stringify({t:'meet',i:at.to}));
    }
  }
  async function refresh(home, beat) {
    if (home.dead) return;
    const members = [...home.members], {changes} = home;
    // A line that is closing has said goodbye already: its place runs out and is not renewed.
    const held = beat ? members.filter(c => c.seat && open(c)).map(c => ({c,id:c.id,seat:c.seat,at:c.seat.place})) : undefined;
    const lined = members.filter(c => c.line && open(c)).map(c => ({c,id:c.id,line:c.line,at:c.line.at}));
    const from = performance.now();
    try {
      const list = await store.list(home,held && held.concat(lined));
      if (home.dead) return;
      home.missed = 0;
      home.looked = from;
      learn(home,list);
      if (changes === home.changes) {
        for (let n = 0; n < yards; n++) {
          home.others[n] = around(list.slice(n*heroes,(n+1)*heroes),instance);
          home.elsewhere[n] = home.others[n].others > 0;
          home.apart[n] = home.elsewhere[n] || list.slice(lineAt+n*bench,lineAt+(n+1)*bench).some(v => v && !v.startsWith(instance));
        }
      }
      if (held) for (const {c,seat} of held) {
        // A place that is being changed right now is checked by the next heartbeat.
        const place = list[seat.place];
        if (c.seat === seat && !c.busy && !(place && ownerOf(place) === c.id)) lost(c.id);
      }
      for (const {c,line,at} of lined) if (c.line === line && !c.busy && !(list[at] && ownerOf(list[at]) === c.id)) {
        // Called and not come, or the same tab waits through another line now. `o`: that is no answer.
        c.line = null;
        leaves(c,line);
        send(c.ws,JSON.stringify({t:'line',y:line.y,n:0,o:1}));
      }
      const state = describe(list);
      if (!beat && state === home.state) return;
      home.state = state;
      for (const c of home.members) if (c.ready) send(c.ws,state);
    } catch (error) {
      // One answer may be late, the places outlive that, and two looks in one silence are one late answer, see
      // connect(). When the base is gone all are told by `fail`.
      if (home.dead || from < home.late) return;
      home.late = performance.now();
      if (++home.missed < 2) return;
      // Nobody asks PING on the connection for commands. It only looks alive: whoever comes back needs a new one.
      if (/timed out/i.test(error.message)) return store.fail();
      for (const c of members) retry(c.ws);
    }
  }

  // A younger line of the same child has taken a place or a turn from this one. Whatever he has asked for here and has
  // not gone out yet is void: he asks there now, or has gone from there, too. The word may be old, and he sits
  // elsewhere by now: the list knows. In the queue of his own requests, so that no answer to them is overtaken: the
  // word may even come before the answer that he has the place at all.
  function revoked(owner) {
    const c = clients.get(owner);
    if (!c?.seat && !c?.busy) return;
    for (const q of c.asks) q.void = q.t !== 'up';
    c.hurry?.();
    run(c,async () => {
      const {seat} = c, place = seat && (await store.list(c.home))[seat.place];
      if (seat && c.seat === seat && !(place && ownerOf(place) === c.id)) lost(c.id);
    });
  }
  function lost(owner) {
    const c = clients.get(owner);
    if (!c?.seat) return;
    const {seat} = c;
    c.seat = null;
    leaves(c,seat);
    // What he has said here goes out before what he says over his next line.
    c.home.posts[seat.y]?.flush();
    send(c.ws,'{"t":"out"}');
  }
  // `at`: his place, or his turn in the line. Moves are only for a place, pictures for both.
  const plays = at => !!at && at.place >= 0;
  // He may still speak for a moment, but not for a hero or an animal that is somebody else's by now.
  const strange = (c, at) => {
    const now = at === c.tail && c.home.list?.[at.place ?? at.at];
    return !!now && peerOf(now) !== c.peer;
  };
  function leaves(c, at) {
    c.tail = at;
    setTimeout(() => {
      if (c.tail !== at) return;
      c.tail = null;
      if (!c.home.dead) tune(c.home).catch(() => retry(c.ws));
    },tail).unref();
  }
  // Listen only to the yards where somebody from this server plays. Everybody who needs a yard waits
  // until it is really heard, also for a subscription that somebody else has begun. If it fails, all of
  // them come again, and it is tried anew. `own`: the yard he needs, 0 for none. The other ones are not his affair.
  function tune(home, own) {
    const jobs = [];
    for (let y = 1; y <= yards && !home.dead; y++) {
      const on = [...home.members].some(c => c.seat?.y === y || plays(c.tail) && c.tail.y === y);
      let ear = home.heard[y];
      if (on !== !!ear?.on) {
        const next = ear = home.heard[y] = {on,done:false,seen:0};
        ear.job = store.hear(home,y,on).then(() => {
          next.done = true;
          next.seen = performance.now();
        },error => {
          if (home.heard[y] === next) home.heard[y] = undefined;
          throw error;
        });
        ear.job.catch(() => {});
      }
      if (ear && !ear.done && (own ?? y) === y) jobs.push(ear.job);
    }
    return Promise.all(jobs);
  }
  // The moves of my heroes in this yard for the friends on other servers, see makePost.
  const post = (home, y) => home.posts[y] ||= makePost(list => {
    if (home.dead || !home.elsewhere[y-1]) return;
    return store.move(home,y,list,home.others[y-1]?.old).catch(() => {
      for (const c of home.members) if (c.seat?.y === y) retry(c.ws);
    });
  });
  // Without `from` it has come from another server, in a packet: `p` tells the page how often they come.
  function move(tag, y, hero, d, from) {
    const home = homes.get(tag);
    if (!home) return;
    if (!from) d.p = pace(home.others[y-1]?.others);
    // A page of before leaves out all zeros at the end, and in the very middle that is nearly everything.
    // Who, where and which way he looks: whoever draws him needs these four.
    for (const row of d.b || []) while (row.length && row.length < 4) row.push(0);
    const data = JSON.stringify(d), frame = '{"t":"m","h":'+hero+',"d":'+data+'}';
    for (const c of home.members) {
      const at = c.seat || c.tail;
      if (c === from || !plays(at) || at.y !== y) continue;
      c.diary.told();
      // The next position replaces a missed one, but an event is told only once.
      if (!d.e?.length && c.ws.bufferedAmount > skipOver) continue;
      send(c.ws,frame);
    }
    if (from && d.e?.length) keep(home,{y,who:'h'+hero,frame});
    if (from && home.elsewhere[y-1]) post(home,y).put(hero,d,home.others[y-1]?.others);
  }
  function keep(home, word) {
    const now = performance.now();
    home.said = home.said.filter(q => now-q.at < echoes);
    home.said.push({...word,at:now});
  }
  // To somebody who has come over: what he may have missed on the way. Whoever waits hears only pictures.
  function retell(c, at, me) {
    const now = performance.now();
    for (const q of c.home.said) if (q.y === at.y && q.who !== me && now-q.at < echoes && (q.picture || plays(at))) send(c.ws,q.frame);
  }

  // One of the pictures, to everybody who plays in this yard or waits for it. `who`: 'h' and a hero,
  // or 'w' and a spot in the line.
  function chat(tag, y, who, id, n, from) {
    const home = homes.get(tag);
    if (!home) return;
    const frame = JSON.stringify({t:'say',[who]:id,n});
    for (const c of home.members) if (c !== from && (c.seat || c.line || c.tail)?.y === y) send(c.ws,frame);
    if (!from) return;
    keep(home,{y,who:who+id,frame,picture:true});
    if (home.apart[y-1]) {
      home.words += ''+y+who+id+n;
      if (!home.spread) spread(home);
    }
  }
  // One word that does not get through is no reason to cut the line of the child: when the base is gone all
  // are told by `fail`.
  function spread(home) {
    const {words} = home;
    clearTimeout(home.spread);
    home.spread = undefined;
    home.words = '';
    if (!words) return;
    store.chat(home,words).catch(() => {});
    home.spread = setTimeout(() => spread(home),together);
    home.spread.unref();
  }

  // The requests of one socket run one after another. So «up» of a closing page is
  // done before its place gets the grace, and answers come in the order of questions.
  function run(c, job) {
    c.busy++;
    c.last = c.last.then(job).catch(() => retry(c.ws)).then(() => { c.busy--; });
    return c.last;
  }
  // How long this page has to wait before it may change anything. 0: now, and it has paid for that.
  function early(c) {
    const now = performance.now(), debt = Math.max(0,c.debt-now), ms = debt-(handful-1)*slowly;
    if (ms <= 0) c.debt = now+debt+slowly;
    return Math.max(0,ms);
  }
  // Here nothing changes, so it costs nothing.
  const same = (c, t, m) => t === 'wait' ? c.line?.y === m.y : t === 'name' ? !c.seat && !c.line : t === 'season' ? !c.seat : t !== 'sit';
  // What a page asks for. While it has to wait, a later word of the same kind makes the earlier one pointless, and
  // whoever goes wants nothing of before: so the child gets what he asked for last. But every question has its answer,
  // in its turn, for the page counts on that: what is pointless by now was in vain.
  function ask(c, t, m) {
    for (const q of c.asks) q.over ||= q.t === t || t === 'up';
    const q = {t,over:false}, came = Date.now();
    c.asks.push(q);
    c.hurry?.();
    run(c,async () => {
      let ms;
      c.asked = came;
      while (open(c) && !q.void && (ms = same(c,t,m) ? 0 : early(c)) && !q.over) await new Promise(done => {
        // Nobody who has just come over from another server has to wait here: nothing is allowed for its clock, see `slack`.
        c.asked = came-slack;
        const timer = setTimeout(done,ms);
        c.hurry = () => { clearTimeout(timer); done(); };
      });
      c.asks.shift();
      // Nothing of a closed line is done any more but its leaving.
      if (!open(c) && t !== 'up') return;
      if (!q.void && (!ms || !q.over)) return jobs[t](c,m);
      if (t === 'sit') send(c.ws,JSON.stringify({t:'no',y:m.y,h:m.h}));
      if (t === 'wait') send(c.ws,JSON.stringify({t:'line',y:m.y,n:0}));
    });
  }
  async function seated(c, got, back) {
    const {place,season:s} = got, y = Math.floor(place/heroes)+1, h = place%heroes;
    c.seat = {place,y,h};
    c.line = null;
    await tune(c.home,y);
    if (c.seat?.place !== place) return;
    send(c.ws,JSON.stringify({t:'in',y,h,s}));
    if (back) retell(c,c.seat,'h'+h);
  }
  function waits(c, spot, back) {
    const y = Math.floor(spot/bench)+1, n = spot%bench+1;
    c.line = {at:lineAt+spot,y,n};
    send(c.ws,JSON.stringify({t:'line',y,n}));
    if (back) retell(c,c.line,'w'+n);
  }
  // Is anybody of ours here? For somebody who plays that is whoever plays in his yard: only then the moves cost
  // less. For a child who waits it is whoever waits for it as well. Where he is, the last list says, it costs no
  // command. If it does not know him, everybody will do.
  function ours(home, peer) {
    const at = home.list ? home.list.findIndex((v,n) => v && n < callAt && (n < places || n >= lineAt) && peerOf(v) === peer) : -1;
    const y = at < 0 ? 0 : (at < places ? Math.floor(at/heroes) : Math.floor((at-lineAt)/bench))+1, here = q => !!q && (!y || q.y === y);
    return [...home.members].some(q => open(q) && (here(q.seat) || !(at >= 0 && at < places) && here(q.line)));
  }
  const open = c => c.ws.readyState === WebSocket.OPEN;
  const jobs = {
    async hi(c) {
      await c.home.ready;
      if (!open(c)) return;
      const got = await store.act(c,'hello');
      if (got?.spot >= 0) waits(c,got.spot,true);
      else if (got) await seated(c,got,true);
      const list = await store.list(c.home);
      learn(c.home,list);
      c.ready = true;
      c.home.state ||= describe(list);
      send(c.ws,describe(list));
      // The base answers again, so its silence is over. But what the last beat has not renewed must not wait for the next.
      if (c.home.missed) { c.home.missed = 0; refresh(c.home,true); }
    },
    async sit(c, {y,h,s}) {
      const got = await store.act(c,'sit',(y-1)*heroes+h,s);
      if (got) await seated(c,got);
      else send(c.ws,JSON.stringify({t:'no',y,h}));
    },
    async wait(c, {y}) {
      if (c.line?.y === y) return waits(c,c.line.at-lineAt);
      const got = await store.act(c,'wait',y-1);
      if (!got) return send(c.ws,JSON.stringify({t:'line',y,n:0}));
      // Whoever changes his mind twice may be called to the same hero from the same spot. That looks like the call of
      // before and has a time of its own, so learn() takes every call for a new one.
      c.home.called = [];
      if (c.seat) {
        c.seat = null;
        await tune(c.home,0);
      }
      waits(c,got.spot);
    },
    async up(c) {
      if (!c.seat && !c.line) return;
      c.seat = c.line = null;
      await Promise.all([store.act(c,'up'),tune(c.home,0)]);
    },
    async name(c) {
      if (c.seat || c.line) await store.act(c,'name');
    },
    async season(c, m) {
      if (c.seat) await store.act(c,'season',0,m.s);
    }
  };
  async function release(c) {
    const {home} = c;
    if ((c.seat || c.line) && !home.dead) await store.act(c,'leave');
  }
  function forget(c) {
    const {home} = c;
    clients.delete(c.id);
    home.members.delete(c);
    if (!home.dead) {
      c.seat = c.line = null;
      tune(home).catch(() => {});
      if (!home.members.size) {
        // The last words of those who have just gone over to another server.
        home.posts.forEach(q => q.flush());
        spread(home);
        bury(home);
        store.close(home).catch(() => {});
      }
    }
    if (!clients.size) store.stop();
  }

  sockets.on('connection', ws => {
    ws.on('error', () => ws.terminate());
    if (offline) send(ws,'{"t":"off"}');
    if (offline || resting()) return retry(ws);
    const c = {ws,id:instance+instanceId(),seat:null,line:null,tail:null,busy:0,last:Promise.resolve(),asks:[],debt:0,diary:lineDiary()};
    // The diary: how good this line was, one sentence in the log at its end. Nobody is named in it.
    const moves = [], others = [], words = [], {diary} = c;
    let lastPong = performance.now(), spoke = -breath;
    const heartbeat = setInterval(() => {
      if (performance.now()-lastPong >= deaf) return ws.terminate();
      if (!open(c)) return;
      if (!c.home) return ws.close(1008);
      diary.asked();
      ws.ping();
    },interval);
    heartbeat.unref();
    const over = setTimeout(() => ws.close(1012),turnover);
    over.unref();
    ws.on('pong', () => { lastPong = performance.now(); diary.answered(); });
    ws.on('close', () => {
      const said = c.home && diary.end();
      if (said) console.log(said);
      clearInterval(heartbeat);
      clearTimeout(over);
      c.hurry?.();
      if (c.home) run(c,() => release(c)).then(() => forget(c));
    });
    function crowded(times, limit) {
      const now = performance.now();
      while (times.length && now-times[0] >= 1000) times.shift();
      return times.push(now) > limit;
    }
    // An error that gets out of here would end the server, and the yards of all families with it.
    ws.on('message', (raw, binary) => {
      diary.heard();
      try { hear(raw,binary); } catch (error) {
        console.warn('yard: '+error.stack);
        retry(ws);
      }
    });
    function hear(raw, binary) {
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
        const at = c.seat || d.e?.length && c.tail;
        if (!plays(at) || strange(c,at)) return;
        move(c.home.tag,at.y,at.h,d,c);
        if (!c.seat) c.home.posts[at.y]?.flush();
        return;
      }
      if (t === 'say') {
        if (!c.home || !requests.say(m) || crowded(words,burst)) return ws.close(1008);
        // Tapping like a woodpecker is no fault. It is only not passed on. And whoever is just going over to
        // his next line is still heard.
        const at = c.seat || c.line || c.tail, now = performance.now();
        if (!at || now-spoke < breath || strange(c,at)) return;
        spoke = now;
        return chat(c.home.tag,at.y,plays(at) ? 'h' : 'w',plays(at) ? at.h : at.n,m.n,c);
      }
      if (crowded(others,othersPerSecond) || typeof t !== 'string' || !Object.hasOwn(requests,t) ||
          !requests[t](m) || (t === 'hi' || t === 'near') !== !c.home) return ws.close(1008);
      if (t === 'near') return void (c.near = m.i);
      if (t === 'hi') {
        // This line was to lead to his friends. If none of them is here, or it is the older server again,
        // the page keeps the line it has. So he only ever goes to somebody, and never to and fro.
        const here = homes.get(tagOf(m.home));
        if (c.near && (instance < c.near || !here || !ours(here,m.peer))) return ws.close(4001);
        c.peer = m.peer;
        c.name = cleanName(m.name);
        c.home = enter(tagOf(m.home));
        c.home.members.add(c);
        clients.set(c.id,c);
      }
      if (t === 'name') {
        const name = cleanName(m.name);
        if (name === c.name) return;
        c.name = name;
      }
      ask(c,t,m);
    }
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
