import Redis from 'ioredis';

// The common base for a single question: no line stays open after it. It counts every command, 500 000 in a
// month, so the client itself asks nothing on the way in: neither INFO nor its own name.
export async function withBase(work) {
  const url = new URL(process.env.REDIS_URL);
  if (!url.hostname || !['redis:', 'rediss:'].includes(url.protocol)) throw new Error('Unavailable');
  const db = new Redis(url.href, {
    lazyConnect:true, connectTimeout:2000, commandTimeout:2500, enableReadyCheck:false, disableClientInfo:true,
    enableOfflineQueue:false, maxRetriesPerRequest:0, retryStrategy:()=>null
  });
  db.on('error', () => {}); // Never include connection details in runtime logs.
  try {
    await db.connect();
    return await work(db);
  } finally {
    db.disconnect();
  }
}

// Assign the expiry in the very command that creates the key. Subsequent
// increments are atomic and never push the end of the window forward.
const countAttempt = `
  local n = 1
  if not redis.call('SET', KEYS[1], '1', 'EX', ARGV[1], 'NX') then
    n = redis.call('INCR', KEYS[1])
  end
  return {n, redis.call('TTL', KEYS[1])}
`;
// Counted before anybody looks whether the attempt was right. {left} of them, or {wait} in seconds.
export async function attempt(db,key,limit,windowSeconds) {
  const [count,ttl] = await db.eval(countAttempt, 1, key, windowSeconds);
  if (!(count > 0) || !(ttl >= 0)) throw new Error('Unavailable');
  return {left:Math.max(0,limit-count), wait:count > limit ? Math.max(1,ttl) : 0};
}

// The body of a request, never more than `maxBytes` of it: {body} or {error}, the status to answer with.
export async function readJson(request,maxBytes) {
  if (Number(request.headers.get('content-length')) > maxBytes) return {error:413};
  if (!request.body) return {error:400};
  try {
    const reader = request.body.getReader();
    const bytes = new Uint8Array(maxBytes);
    let length = 0;
    for (;;) {
      const {done,value} = await reader.read();
      if (done) break;
      if (length+value.length > maxBytes) {
        reader.cancel().catch(()=>{});
        return {error:413};
      }
      bytes.set(value,length);
      length+=value.length;
    }
    return {body:JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes.subarray(0,length)))};
  } catch {
    return {error:400};
  }
}
