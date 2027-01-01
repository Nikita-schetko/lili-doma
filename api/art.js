import {authorized,configured,loginError,privateHeaders,resident,trial} from '../lib/access.js';
import {withBase} from '../lib/base.js';
import {archiveRequest,liveSeconds} from '../lib/art.js';
import {artLimit,artSlots} from '../src/home/art-format.js';

// Same family gate as parent.js, with the stronger resident check for reads too.
// One index for quick visits, immutable originals fetched only when absent locally.
const index='family:{art}:index:v1',pages='family:{art}:pages:v1';
const add=`
  local old = redis.call('HGET', KEYS[2], ARGV[1])
  if old then return old == ARGV[2] and 204 or 409 end
  local n = redis.call('HLEN', KEYS[2])
  local bytes = tonumber(redis.call('HGET', KEYS[1], 'bytes') or 0) + #ARGV[2]
  if n >= tonumber(ARGV[3]) or bytes > tonumber(ARGV[4]) then return 507 end
  redis.call('HSET', KEYS[2], ARGV[1], ARGV[2])
  redis.call('HSET', KEYS[1], 'i:'..ARGV[1], n + 1, 'bytes', bytes)
  return 204
`;
// An old tablet coming back online must not silently replace another child's newer exhibit.
const hang=`
  local key='p:'..ARGV[1]
  if ARGV[2]~='' and redis.call('HEXISTS', KEYS[1], 'i:'..ARGV[2])==0 then return 404 end
  local old=redis.call('HGET', KEYS[1], key) or ''
  if old~=ARGV[2] and old~=ARGV[3] then return 409 end
  redis.call('HSET', KEYS[1], key, ARGV[2])
  return 204
`;
// One expiring projection for this family's desk. A newer sheet replaces it.
const live='family:{art}:live:v1';
const store={
  publish(copy){return withBase(db=>db.set(live,JSON.stringify(copy),'EX',liveSeconds))},
  async snapshot(){
    const text=await withBase(db=>db.get(live));
    return text?JSON.parse(text):null
  },
  async list(){
    const fields=await withBase(db=>db.hgetall(index)),pins={};
    const ids=Object.keys(fields).filter(k=>k.startsWith('i:')).sort((a,b)=>fields[b]-fields[a]).map(k=>k.slice(2));
    for(const slot of artSlots)if(fields['p:'+slot])pins[slot]=fields['p:'+slot];
    return {ids,pins}
  },
  async read(ids){return (await withBase(db=>db.hmget(pages,...ids))).map(s=>s&&JSON.parse(s))},
  save(page){return withBase(db=>db.eval(add,2,index,pages,page.id,JSON.stringify(page),artLimit,16*1024*1024))},
  pin({slot,id,from}){return withBase(db=>db.eval(hang,1,index,slot,id,from))}
};
const deny=status=>new Response(null,{status,headers:privateHeaders});
async function art(request){
  const url=new URL(request.url);
  if(url.href!==url.origin+'/api/art'||trial())return deny(404);
  if(request.method!=='GET'&&request.method!=='POST')return deny(405);
  const status=request.method==='POST'?loginError(request,'/api/art'):0;
  if(status)return deny(status);
  if(url.protocol!=='https:'||!configured(process.env.FAMILY_PASSWORD))return deny(503);
  try{
    const cookie=request.headers.get('cookie'),password=process.env.FAMILY_PASSWORD;
    if(!await authorized(cookie,password))return deny(401);
    if(!await resident(cookie,password))return deny(403);
    return await archiveRequest(request,store)
  }catch{return deny(503)}
}
export default {fetch:art};
