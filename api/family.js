import {ipAddress} from '@vercel/functions';
import Redis from 'ioredis';
import {attemptKey, configured, inviteTicket, loginError, matchesPassword, privateHeaders, sessionCookie,
  ticketExpiry, validTarget, viewerCookie} from '../lib/access.js';

const maxBytes = 4096;
const limit = 8, windowSeconds = 600;

// Assign the expiry in the very command that creates the key. Subsequent
// increments are atomic and never push the end of the window forward.
const countAttempt = `
  local n = 1
  if not redis.call('SET', KEYS[1], '1', 'EX', ARGV[1], 'NX') then
    n = redis.call('INCR', KEYS[1])
  end
  return {n, redis.call('TTL', KEYS[1])}
`;

async function throttle(request, password) {
  const url = new URL(process.env.REDIS_URL);
  if (!url.hostname || !['redis:', 'rediss:'].includes(url.protocol)) throw new Error('Unavailable');
  // Vercel supplies x-real-ip. If absent, use a single shared bucket instead
  // of accepting a caller-selected forwarding chain or skipping the check.
  const key = await attemptKey(password, ipAddress(request) || 'shared');
  const db = new Redis(url.href, {
    lazyConnect:true, connectTimeout:2000, commandTimeout:2500,
    enableOfflineQueue:false, maxRetriesPerRequest:0, retryStrategy:()=>null
  });
  db.on('error', () => {}); // Never include connection details in runtime logs.
  try {
    await db.connect();
    const [count,ttl] = await db.eval(countAttempt, 1, 'family:v1:'+key, windowSeconds);
    if (!(count > 0) || !(ttl >= 0)) throw new Error('Unavailable');
    return count > limit ? Math.max(1,ttl) : 0;
  } finally {
    db.disconnect();
  }
}

function reply(status, extra={}) {
  return new Response(null, {status,headers:{...privateHeaders,...extra}});
}

async function login(request) {
  const error = loginError(request);
  if (error) return reply(error, error===405 ? {Allow:'POST'} : {});
  const password = process.env.FAMILY_PASSWORD;
  if (!configured(password) || !process.env.REDIS_URL) return reply(503);
  if (Number(request.headers.get('content-length')) > maxBytes) return reply(413);
  if (!request.body) return reply(400);

  let body;
  try {
    const reader = request.body.getReader();
    const bytes = new Uint8Array(maxBytes);
    let length = 0;
    for (;;) {
      const {done,value} = await reader.read();
      if (done) break;
      if (length+value.length > maxBytes) {
        reader.cancel().catch(()=>{});
        return reply(413);
      }
      bytes.set(value,length);
      length+=value.length;
    }
    body=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes.subarray(0,length)));
  } catch {
    return reply(400);
  }
  if (!body || Object.keys(body).length !== 1) return reply(400);

  try {
    if (typeof body.invite === 'string') {
      if (!validTarget(body.invite)) return reply(400);
      const ticket = await inviteTicket(password,body.invite,request.headers.get('cookie'));
      if (!ticket) return reply(401);
      return new Response(JSON.stringify({ticket}),{
        headers:{...privateHeaders,'Content-Type':'application/json; charset=utf-8'}
      });
    }
    if (typeof body.password !== 'string' && typeof body.ticket !== 'string') return reply(400);
    // One link for the whole family: ten devices at home may open it in ten minutes. A
    // valid signature cannot be guessed, only the wrong ones are counted.
    const deadline = typeof body.ticket === 'string' ? await ticketExpiry(body.ticket,password) : 0;
    const retry = deadline ? 0 : await throttle(request,password);
    if (retry) return reply(429,{'Retry-After':String(retry)});
    let cookie;
    if (typeof body.ticket === 'string') {
      if (!deadline) return reply(401);
      const target=body.ticket.split('.')[0];
      cookie=target.startsWith('watch=')
        ? await viewerCookie(password,target.slice('watch='.length),deadline)
        : await sessionCookie(password,deadline);
    } else {
      if (!matchesPassword(body.password,password)) return reply(401);
      cookie=await sessionCookie(password);
    }
    return cookie ? reply(204,{'Set-Cookie':cookie}) : reply(401);
  } catch {
    return reply(503);
  }
}

export default {fetch:login};
