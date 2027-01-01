import {artLimit,artPage,artId,artPin,artTag,artWords} from '../src/home/art-format.js';
import {privateHeaders} from './access.js';
import {readJson} from './base.js';

const reply=(status,data)=>new Response(data?JSON.stringify(data):null,{status,headers:{...privateHeaders,'Content-Type':'application/json; charset=utf-8'}});
// A full drawing has at most 20,000 triples plus 1,000 short headers.
export const artBytes=270000,liveSeconds=90;
export async function archiveRequest(request,store){
  if(request.method==='GET')return reply(200,await store.list());
  const {error,body}=await readJson(request,artBytes);
  if(error)return reply(error);
  if(!body||typeof body!=='object'||Object.keys(body).length!==1)return reply(400);
  if(body.publish){
    const {tag,words}=body.publish;
    if(!artTag(tag)||!artWords(words))return reply(400);
    await store.publish({tag,words});
    return reply(204)
  }
  if(artTag(body.snapshot)){
    const copy=await store.snapshot();
    return copy&&copy.tag===body.snapshot?reply(200,copy):reply(404)
  }
  if(body.save){
    const page=artPage(body.save);
    if(page&&page.lines.length)return reply(await store.save(page))
  }
  if(artPin(body.pin))return reply(await store.pin(body.pin));
  const ids=body.read;
  if(Array.isArray(ids)&&ids.length&&ids.length<=6&&ids.every(artId)){
    const items=await store.read(ids);
    return items.every(Boolean)?reply(200,items):reply(404)
  }
  return reply(400)
}

// Only the loopback development server uses this. No real family data or shared base.
function localStore(){
  const pages=new Map(),pins={};
  let live=null,expires=0,timer;
  return {
    publish(copy){
      clearTimeout(timer);
      live=copy;expires=Date.now()+liveSeconds*1000;
      timer=setTimeout(()=>{live=null},liveSeconds*1000);
      timer.unref()
    },
    snapshot(){return Date.now()<expires?live:null},
    list:()=>({ids:Array.from(pages.keys()).reverse(),pins}),
    read:ids=>ids.map(id=>pages.get(id)),
    save(page){
      const prior=pages.get(page.id);
      if(prior)return JSON.stringify(page)===JSON.stringify(prior)?204:409;
      if(pages.size>=artLimit)return 507;
      pages.set(page.id,page);return 204
    },
    pin({slot,id,from}){
      if(id&&!pages.has(id))return 404;
      const old=pins[slot]||'';
      if(old!==id&&old!==from)return 409;
      if(id)pins[slot]=id;else delete pins[slot];return 204
    }
  }
}
export function localArt(){
  const groups=new Map();
  return async(req,res)=>{
    const host=req.headers.host,origin='http://'+host,post=req.method==='POST';
    if(!/^(localhost|127\.0\.0\.1|\[::1\])(:[0-9]+)?$/.test(host)||
       req.headers.origin&&req.headers.origin!==origin||req.headers['sec-fetch-site']&&req.headers['sec-fetch-site']!=='same-origin'||
       post&&(req.headers.origin!==origin||req.headers['content-type']!=='application/json'))return res.writeHead(403).end();
    if(!post&&req.method!=='GET')return res.writeHead(405).end();
    try{
      const request=new Request(origin+'/api/art',{method:req.method,headers:req.headers,...(post?{body:req,duplex:'half'}:{})});
      const group=req.headers['x-art-group']||'';
      if(group&&!/^[0-9a-f]{16}$/.test(group))return res.writeHead(400).end();
      const store=groups.get(group)||localStore();
      if(post&&!groups.has(group))groups.set(group,store);
      const answer=await archiveRequest(request,store);
      res.writeHead(answer.status,Object.fromEntries(answer.headers)).end(await answer.text())
    }catch{res.writeHead(400).end()}
  }
}
