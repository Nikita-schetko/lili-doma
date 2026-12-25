import {ipAddress} from '@vercel/functions';
import {attemptKey, configured, inviteTicket, loginError, matchesPassword, privateHeaders, sessionCookie,
  ticketExpiry, validTarget, viewerCookie} from '../lib/access.js';
import {attempt, readJson, withBase} from '../lib/base.js';

const maxBytes = 4096;
const limit = 8, windowSeconds = 600;

async function throttle(request, password) {
  // Vercel supplies x-real-ip. If absent, use a single shared bucket instead
  // of accepting a caller-selected forwarding chain or skipping the check.
  const key = await attemptKey(password, ipAddress(request) || 'shared');
  return (await withBase(db => attempt(db,'family:v1:'+key,limit,windowSeconds))).wait;
}

function reply(status, extra={}) {
  return new Response(null, {status,headers:{...privateHeaders,...extra}});
}

async function login(request) {
  const error = loginError(request);
  if (error) return reply(error, error===405 ? {Allow:'POST'} : {});
  const password = process.env.FAMILY_PASSWORD;
  if (!configured(password) || !process.env.REDIS_URL) return reply(503);
  const {error:broken, body} = await readJson(request,maxBytes);
  if (broken) return reply(broken);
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
