import {Buffer} from 'node:buffer';
import {createCipheriv, createDecipheriv, createHash, createHmac, randomBytes, scrypt, timingSafeEqual} from 'node:crypto';

const name = '__Host-family';
const viewerName = '__Host-viewer';
const lifetime = 7 * 24 * 60 * 60;
const inviteLifetime = 24 * 60 * 60;
const seconds = () => Math.floor(Date.now() / 1000);

export const privateHeaders = {
  'Cache-Control': 'private, no-store, max-age=0',
  'CDN-Cache-Control': 'no-store',
  'Vercel-CDN-Cache-Control': 'no-store',
  'X-Robots-Tag': 'noindex, nofollow, noarchive',
  'Referrer-Policy': 'no-referrer',
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY'
};

// A trial may open without the password: only a Preview, and only the one deployment
// that was told so. `open` shows the game, `play` also lets its visitors meet.
// Production ignores both. A trial never sees the rooms of the family: its yard has keys of its own, see api/yard.js.
export const trial = () => process.env.VERCEL_ENV==='preview' && ['open','play'].includes(process.env.FAMILY_TRIAL);
export const trialPlay = () => trial() && process.env.FAMILY_TRIAL==='play';
// Everybody who opens the same trial is in the same yard. This is no family room.
export const trialRoom = host => digest('trial/'+host).toString('hex').slice(0,32);

export function configured(password) {
  return typeof password === 'string' && !/[\r\n]/.test(password) &&
    Array.from(password.trim()).length >= 16;
}

const digest = value => createHash('sha256').update(value, 'utf8').digest();
export function matchesPassword(entry, password) {
  return configured(password) && typeof entry === 'string' &&
    timingSafeEqual(digest(entry), digest(password));
}

// Derive the signing key once per warm worker. Rotation invalidates all
// sessions. Neither a user database nor a session store is needed.
let cached;
async function mac(password, purpose, value) {
  if (!configured(password)) throw new Error('Access unavailable');
  const fingerprint = digest(password);
  if (!cached || !timingSafeEqual(fingerprint, cached.fingerprint)) {
    const key = new Promise((resolve,reject) => {
      scrypt(password, 'family-access/v1', 32, (error,result) => error ? reject(error) : resolve(result));
    });
    cached = {fingerprint, key};
    key.catch(() => { if (cached?.key === key) cached = undefined; });
  }
  return createHmac('sha256', await cached.key).update(purpose + '\0' + value).digest('hex');
}

// An invitation grants access to this game, never the family password.
// It stays valid for the family until the password is rotated.
export async function makeTicket(password,target) {
  if(!/^(winter|lili|yard)=[0-9a-f]{32}$/.test(target))throw Error('Bad seat');
  return target+'.'+(await mac(password,'family-invite/v1',target)).slice(0,32);
}
// Invitations created in the waiting room cannot extend the inviting session.
// Include the role, room, optional game mode and deadline in the signed value.
export function validTarget(target) {
  return typeof target === 'string' && /^(?:(?:winter|lili|watch|yard)=[0-9a-f]{32}|duo=[0-9a-f]{32}(?:&hide)?)$/.test(target);
}

async function temporarySignature(password,target,expires) {
  return (await mac(password,'waiting-invite/v1',target+'.'+expires)).slice(0,32);
}

export async function waitingTicket(password,target,cookie) {
  if (!validTarget(target)) return null;
  const deadline = await sessionExpiry(cookie,password);
  const now = seconds();
  if (deadline <= now) return null;
  const expires = Math.min(deadline,now+inviteLifetime);
  return target+'.'+expires+'.'+await temporarySignature(password,target,expires);
}

// A guest with an invitation has a day at most. Whoever has more came with the password or the link of the family.
export async function resident(cookie,password) {
  return await sessionExpiry(cookie,password) > seconds()+inviteLifetime+60;
}

// The yard has one link for the whole family, so it may be a permanent one. A guest
// with a day of access must not turn it into a week: he can only pass on his own day.
export async function inviteTicket(password,target,cookie) {
  if (validTarget(target) && target.startsWith('yard=') &&
      await resident(cookie,password)) return makeTicket(password,target);
  return waitingTicket(password,target,cookie);
}

// Zero rejects the ticket. Permanent bookmarks use the ordinary session lifetime.
export async function ticketExpiry(ticket,password) {
  if (typeof ticket !== 'string') return 0;
  if (/^(winter|lili|yard)=[0-9a-f]{32}\.[0-9a-f]{32}$/.test(ticket)) {
    const expected = await makeTicket(password,ticket.split('.')[0]);
    return timingSafeEqual(digest(expected),digest(ticket)) ? Infinity : 0;
  }
  const parts = ticket.split('.');
  const [target,time,signature] = parts;
  if (parts.length !== 3 || !validTarget(target) || !/^[1-9]\d{9}$/.test(time) ||
      !/^[0-9a-f]{32}$/.test(signature)) return 0;
  const expires = Number(time), now = seconds();
  if (expires <= now || expires > now+inviteLifetime) return 0;
  const expected = await temporarySignature(password,target,expires);
  return timingSafeEqual(digest(expected),digest(signature)) ? expires : 0;
}

export async function matchesTicket(ticket,password) {
  return !!await ticketExpiry(ticket,password);
}

export function attemptKey(password, address) {
  return mac(password, 'attempts/v1', address);
}

export async function sessionCookie(password,deadline=Infinity) {
  const now = seconds(), expires = Math.min(now+lifetime,deadline);
  if (!(expires > now)) return null;
  const signature = await mac(password, 'session/v1', expires);
  return name + '=v1.' + expires + '.' + signature +
    '; Path=/; Max-Age=' + (expires-now) + '; Secure; HttpOnly; SameSite=Lax';
}

export async function authorized(cookieHeader, password) {
  return !!await sessionExpiry(cookieHeader,password);
}

function cookieValue(cookieHeader,key) {
  if (typeof cookieHeader !== 'string') return null;
  const values = cookieHeader.split(';').map(pair => pair.trim()).filter(pair => pair.startsWith(key+'='));
  return values.length===1 ? values[0].slice(key.length+1) : null;
}

async function sessionExpiry(cookieHeader, password) {
  if (!configured(password)) return 0;
  const match = /^v1\.([1-9]\d{9})\.([0-9a-f]{64})$/.exec(cookieValue(cookieHeader,name));
  if (!match) return 0;
  const remaining = Number(match[1]) - seconds();
  if (remaining <= 0 || remaining > lifetime) return 0;
  try {
    const signature = await mac(password,'session/v1',match[1]);
    const encoder = new TextEncoder();
    return timingSafeEqual(encoder.encode(signature), encoder.encode(match[2])) ? Number(match[1]) : 0;
  } catch {
    return 0;
  }
}

// Only the viewer cookie carries a room. Seal it with a separate key so the
// raw room code never appears in headers and the deadline cannot be changed.
async function viewerKey(password) {
  return Buffer.from(await mac(password,'viewer-session/v1','aes-256-gcm'),'hex');
}

export async function viewerCookie(password,room,deadline=seconds()+inviteLifetime) {
  const remaining=deadline-seconds();
  if (!configured(password)||typeof room!=='string'||!/^[0-9a-f]{32}$/.test(room)||
      !Number.isSafeInteger(deadline)||remaining<=0||remaining>inviteLifetime) return null;
  const prefix='v1.'+deadline+'.';
  const iv=randomBytes(12), cipher=createCipheriv('aes-256-gcm',await viewerKey(password),iv);
  cipher.setAAD(Buffer.from(prefix));
  const sealed=Buffer.concat([iv,cipher.update(Buffer.from(room,'hex')),cipher.final(),cipher.getAuthTag()]);
  return viewerName+'='+prefix+sealed.toString('hex')+
    '; Path=/; Max-Age='+remaining+'; Secure; HttpOnly; SameSite=Lax';
}

export async function viewerRoom(cookieHeader,password) {
  if (!configured(password)) return null;
  const match=/^v1\.([1-9]\d{9})\.([0-9a-f]{88})$/.exec(cookieValue(cookieHeader,viewerName));
  if (!match) return null;
  const remaining=Number(match[1])-seconds();
  if (remaining<=0||remaining>inviteLifetime) return null;
  try {
    const data=Buffer.from(match[2],'hex');
    const decipher=createDecipheriv('aes-256-gcm',await viewerKey(password),data.subarray(0,12));
    decipher.setAAD(Buffer.from('v1.'+match[1]+'.'));
    decipher.setAuthTag(data.subarray(28));
    return Buffer.concat([decipher.update(data.subarray(12,28)),decipher.final()]).toString('hex');
  } catch {
    return null;
  }
}

// The page for the grown up, api/parent.js. His code of four digits is kept as a slow hash with a salt of its
// own. After it he gets a pass for an hour that dies with the code: the salt is a part of what is signed.
const slow = {N:32768, r:8, p:1, maxmem:64*1024*1024};
const slowly = (code,salt) => new Promise((resolve,reject) =>
  scrypt('parent-code/v1/'+code, salt, 32, slow, (error,result) => error ? reject(error) : resolve(result)));
export const parentCode = code => typeof code === 'string' && /^\d{4}$/.test(code);
export async function hideCode(code) {
  const salt = randomBytes(16).toString('hex');
  return 'v1.'+salt+'.'+(await slowly(code,salt)).toString('hex');
}
const hiddenCode = /^v1\.([0-9a-f]{32})\.([0-9a-f]{64})$/;
export async function matchesCode(code,hidden) {
  const match = hiddenCode.exec(hidden || '');
  return !!match && parentCode(code) && timingSafeEqual(await slowly(code,match[1]),Buffer.from(match[2],'hex'));
}
const passLifetime = 60*60;
export async function parentPass(password,hidden) {
  const expires = seconds()+passLifetime;
  return expires+'.'+await mac(password,'parent-pass/v1',expires+'.'+hiddenCode.exec(hidden)[1]);
}
export async function matchesPass(pass,password,hidden) {
  const match = /^([1-9]\d{9})\.([0-9a-f]{64})$/.exec(typeof pass === 'string' ? pass : ''), code = hiddenCode.exec(hidden || '');
  if (!match || !code) return false;
  const left = Number(match[1])-seconds();
  return left > 0 && left <= passLifetime &&
    timingSafeEqual(digest(await mac(password,'parent-pass/v1',match[1]+'.'+code[1])),digest(match[2]));
}

// Middleware and the functions enforce the same narrow exception: what may be posted, and from where.
// The URL's origin comes from the platform, never a client-supplied proxy header.
export function loginError(request,path='/api/family') {
  const url = new URL(request.url);
  const headers = request.headers;
  if (url.href !== url.origin + path) return 404;
  if (request.method !== 'POST') return 405;
  if (url.protocol !== 'https:' || headers.get('origin') !== url.origin ||
      (headers.has('host') && headers.get('host').toLowerCase() !== url.host) ||
      (headers.has('sec-fetch-site') && headers.get('sec-fetch-site') !== 'same-origin') ||
      headers.has('upgrade')) return 403;
  if (!/^application\/json(?:\s*;\s*charset=utf-8)?$/i.test(headers.get('content-type') || '') ||
      headers.has('content-encoding')) return 415;
  return 0;
}
