import {ipAddress} from '@vercel/functions';
import {attemptKey, authorized, configured, hideCode, loginError, matchesCode, matchesPass, matchesPassword,
  parentCode, parentPass, privateHeaders, resident} from '../lib/access.js';
import {attempt, readJson, withBase} from '../lib/base.js';
import {clean} from '../src/study-rules.js';
import {cleanWork} from '../src/parent-record.js';

// The settings of the grown up and what was solved, for public/parent.html. One hash of the common base:
//   rules  the settings as study-rules.js knows them    code  his four digits, only as a slow hash
//   w:ID   the notebook of one browser, see src/parent-record.js
// GET is what the game asks for once when it starts: one command. Everything else happens a few times a
// day. The login of the family stands before all of it, here once more than in the middleware.
export const book = 'family:parent:v1';
const maxBytes = 8192, notebooks = 12;
// The code is one for the family, so its attempts are too: five in an hour, no matter from where.
const tries = 5, hour = 3600;
// Whoever has forgotten it needs the password of the family, which is counted as at the entrance: api/family.js.
const doors = 8, doorSeconds = 600;

// A notebook takes the place of its own older one. When there are too many the oldest goes.
const keep = `
  local id = 'w:'..ARGV[1]
  if redis.call('HEXISTS', KEYS[1], id) == 0 then
    local all, n, old, when = redis.call('HGETALL', KEYS[1]), 0, nil, nil
    for i = 1, #all, 2 do
      if string.sub(all[i],1,2) == 'w:' then
        local at = tonumber(string.match(all[i+1],'"at":(%d+)')) or 0
        n = n+1
        if not when or at < when then old, when = all[i], at end
      end
    end
    if n >= tonumber(ARGV[3]) then redis.call('HDEL', KEYS[1], old) end
  end
  redis.call('HSET', KEYS[1], id, ARGV[2])
`;

const reply = (status,extra={}) => new Response(null,{status,headers:{...privateHeaders,...extra}});
const say = (data,status=200,extra={}) => new Response(JSON.stringify(data),{status,
  headers:{...privateHeaders,'Content-Type':'application/json; charset=utf-8',...extra}});
const parsed = text => { try { return JSON.parse(text); } catch { return null; } };

// Everything the page shows once the code was right.
async function inside(all,password,hidden) {
  const work = Object.keys(all).filter(k => k.startsWith('w:')).map(k => cleanWork(parsed(all[k]))).filter(Boolean);
  return say({pass:await parentPass(password,hidden),rules:all.rules ? clean(parsed(all.rules)) : null,work});
}

async function settle(body,request,password,cookies) {
  const has = (...keys) => Object.keys(body).length === keys.length && keys.every(k => k in body);
  if (has('work')) {
    const work = cleanWork(body.work);
    if (!work) return reply(400);
    // The sums of a guest with an invitation for a day are nobody's business here.
    if (!await resident(cookies,password)) return reply(204);
    // His clock may be wrong, ours decides which notebook is the oldest.
    work.at = Math.floor(Date.now()/1000);
    await withBase(db => db.eval(keep,1,book,work.id,JSON.stringify(work),notebooks));
    return reply(204);
  }
  if (has('enter')) {
    if (!parentCode(body.enter)) return reply(400);
    return withBase(async db => {
      const {left,wait} = await attempt(db,book+':tries',tries,hour);
      if (wait) return say({why:'wait'},429,{'Retry-After':String(wait)});
      const all = await db.hgetall(book);
      if (!all.code) return say({why:'none'},409);
      if (!await matchesCode(body.enter,all.code)) return say({why:'code',left},403);
      await db.del(book+':tries');
      return inside(all,password,all.code);
    });
  }
  // The first code, a new one instead of a forgotten one, a new one from inside.
  if (has('code') || has('code','password') || has('code','pass')) {
    if (!parentCode(body.code)) return reply(400);
    const first = has('code');
    if (first && !await resident(cookies,password)) return say({why:'password'},403);
    return withBase(async db => {
      if ('password' in body) {
        const {wait} = await attempt(db,'family:v1:'+await attemptKey(password,ipAddress(request) || 'shared'),doors,doorSeconds);
        if (wait) return say({why:'wait'},429,{'Retry-After':String(wait)});
        if (!matchesPassword(body.password,password)) return say({why:'password'},403);
      }
      if ('pass' in body && !await matchesPass(body.pass,password,await db.hget(book,'code'))) return say({why:'pass'},403);
      const hidden = await hideCode(body.code);
      if (first) { if (!await db.hsetnx(book,'code',hidden)) return say({why:'exists'},409); }
      else {
        await db.hset(book,'code',hidden);
        await db.del(book+':tries');
      }
      return inside(await db.hgetall(book),password,hidden);
    });
  }
  if (has('pass','rules') || has('pass','forget')) {
    if ('forget' in body && !/^[0-9a-f]{8}$/.test(body.forget)) return reply(400);
    return withBase(async db => {
      if (!await matchesPass(body.pass,password,await db.hget(book,'code'))) return say({why:'pass'},403);
      if ('forget' in body) await db.hdel(book,'w:'+body.forget);
      else await db.hset(book,'rules',JSON.stringify(clean(body.rules)));
      return reply(204);
    });
  }
  return reply(400);
}

async function parent(request) {
  const url = new URL(request.url), post = request.method === 'POST';
  if (url.href !== url.origin + '/api/parent') return reply(404);
  if (!post && request.method !== 'GET') return reply(405,{Allow:'GET, POST'});
  const error = post ? loginError(request,'/api/parent') : 0;
  if (error) return reply(error);
  const password = process.env.FAMILY_PASSWORD, cookies = request.headers.get('cookie');
  if (!configured(password)) return reply(503);
  if (!await authorized(cookies,password)) return reply(401);
  if (!process.env.REDIS_URL) return reply(503);
  try {
    if (!post) {
      const [rules,code] = await withBase(db => db.hmget(book,'rules','code'));
      return say({rules:rules ? clean(parsed(rules)) : null,code:!!code});
    }
    const {error:broken, body} = await readJson(request,maxBytes);
    if (broken) return reply(broken);
    if (!body || typeof body !== 'object' || Array.isArray(body)) return reply(400);
    return await settle(body,request,password,cookies);
  } catch {
    return reply(503);
  }
}

export default {fetch:parent};
