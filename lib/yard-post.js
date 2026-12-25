// What the instances of the common yard say to each other about moves, see api/yard.js. Every PUBLISH is
// one of the 500 000 commands the family has in a month. So the moves of all heroes of one instance go
// together, a few times a second, and friends who are spread over instances are called together again.
// No socket and no Redis in here: tests/yard-thrift.mjs plays it.
import {randomBytes} from 'node:crypto';

// The number of an instance begins with its birth in milliseconds, so of two the greater one is the younger.
// The same for one line of a page. One of a version before is only dice and hardly ever looks like a time of
// this week.
const digits = 11;
export const week = 7*86400000;
export const stamp = at => at.toString(16).padStart(digits,'0');
export const instanceId = () => stamp(Date.now())+randomBytes(3).toString('hex').slice(1);
export function bornAt(instance) {
  const at = parseInt(instance.slice(0,digits),16);
  return Math.abs(Date.now()-at) < week ? at : 0;
}

// Who sits where in one yard. `others`: how many instances there are besides mine. `old`: one of them
// knows only single moves. `to`: the youngest one, if some of my friends are there and it is not mine.
// The youngest, because the host leads new lines there, and because it will live longest.
export function around(places, instance) {
  const all = [];
  for (const p of places) {
    const one = p && p.slice(0,16);
    if (one && !all.includes(one)) all.push(one);
  }
  const others = all.filter(one => one !== instance), young = others.filter(bornAt).sort().pop() || '';
  return {others:others.length,old:!others.every(bornAt),to:all.includes(instance) && young > instance ? young : ''};
}

// The packets of one yard. All positions go along, not only the newest: the friends see the same way as
// before, only a little later, see `wait` in crew.js. The more instances, the longer the pause between two.
export const pace = (others=1) => 250+50*Math.max(1,others);
// `full`: after a gap in the Wi-Fi everything comes at once, and unpack() takes no longer packet than that.
const nap = 2000, moment = 30, full = 128;
export function makePost(send) {
  let list = [], timer, due = Infinity, sent = -1e9;
  const last = [];
  function flush() {
    clearTimeout(timer);
    due = Infinity;
    const out = list;
    list = [];
    if (!out.length) return;
    sent = performance.now();
    return send(out);
  }
  return {
    flush,
    put(hero, move, others=1) {
      const body = move.b && JSON.stringify([move.b,move.f,move.c]), event = !!move.e?.length;
      // He stands still: the second message of that kind says so, after that a sign of life is enough.
      // A page takes a friend for lost after four seconds.
      const times = body && !event && last[hero]?.body === body ? last[hero].times+1 : 0;
      last[hero] = {body,times};
      const idle = times > 1 && !move.w && !move.n, now = performance.now();
      const before = idle ? list.findIndex(q => q.hero === hero && q.idle) : -1;
      if (before >= 0) list.splice(before,1);
      list.push({hero,move,idle});
      if (list.length >= full) return void flush();
      const at = Math.max(now+moment,sent+(times > 1 ? nap : pace(others)));
      if (at >= due) return;
      clearTimeout(timer);
      due = at;
      timer = setTimeout(flush,at-now);
      timer.unref();
    }
  };
}

export const pack = list => JSON.stringify(list.map(({hero,move}) => [hero,move]));
export function unpack(text, valid) {
  let list;
  try { list = JSON.parse(text); } catch { return []; }
  if (!Array.isArray(list) || list.length > full) return [];
  return list.filter(q => Array.isArray(q) && [0,1,2,3].includes(q[0]) && valid(q[1]));
}

// When a page is asked to try another line, see `gather` in api/yard.js. At once, then more and more
// seldom, and after `tries` in vain no more until something has changed: a friend has come over, or a
// still younger instance is there.
const tries = 10, first = 5000, seldom = 60000;
export function makeCall() {
  let key = '', n = 0, at = 0;
  return (to, mine) => {
    const now = performance.now();
    if (!to || !mine) { key = ''; return -1; }
    if (key !== to+mine) { key = to+mine; n = at = 0; }
    if (n >= tries || now < at) return -1;
    // A little less than the beat that asks, or every second one would miss it.
    at = now+Math.min(seldom,first*2**n)-500;
    return n++%mine;
  };
}
