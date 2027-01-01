import {artId,artLimit,artPage,artPin,artSlots,artTag,artWords} from './art-format.js';

// Test sessions on one localhost server use independent galleries. The local
// server gets only a namespace, never the link that opened the room.
let group='';
export async function localGallery(room){
  group='';
  if(!room)return true;
  try{
    const bytes=new TextEncoder().encode('local studio '+room);
    const hash=await window.crypto.subtle.digest('SHA-256',bytes);
    for(const n of new Uint8Array(hash,0,8))group+=('0'+n.toString(16)).slice(-2);
    return true
  }catch(e){return false}
}

// A draft and pending changes fit small synchronous writes. Keep the full album
// in IndexedDB so a large picture won't use up the game's settings and tickets.
function gallery(name){
  const db=new Promise(resolve=>{
    try{
      const req=indexedDB.open(name,1);
      req.onupgradeneeded=()=>req.result.createObjectStore('pages',{keyPath:'id'});
      req.onsuccess=()=>resolve(req.result);
      req.onerror=req.onblocked=()=>resolve(null)
    }catch(e){resolve(null)}
  });
  const run=async page=>{
    const store=await db;if(!store)return false;
    return new Promise(resolve=>{
      try{
        const tx=store.transaction('pages',page?'readwrite':'readonly'),s=tx.objectStore('pages');
        const result=page?s.put(page):s.getAll();
        tx.oncomplete=()=>resolve(page?true:result.result);
        tx.onabort=tx.onerror=()=>resolve(false)
      }catch(e){resolve(false)}
    })
  };
  return {read:()=>run(),write:run,close(){db.then(d=>{if(d)d.close()})}}
}

async function ask(body){
  const opt={credentials:'same-origin',mode:'same-origin',referrerPolicy:'origin',cache:'no-store',redirect:'error'};
  if(body)Object.assign(opt,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
  if(group)opt.headers=Object.assign({},opt.headers,{'X-Art-Group':group});
  const r=await fetch('/api/art',opt);
  if(!r.ok)throw Object.assign(new Error('Archive unavailable'),{status:r.status});
  return r.status===204?null:r.json()
}

export function makeArchive({shared=false,change=()=>{},request=ask,storage,cache}={}){
  const prefix='lili.3d.art.'+(shared?'family.'+(group?group+'.':''):'device.');
  if(storage===undefined)try{storage=localStorage}catch(e){}
  if(!cache)cache=gallery(prefix+'v1');
  const read=k=>{try{return JSON.parse(storage.getItem(prefix+k))}catch(e){return null}};
  const write=(k,v)=>{
    try{
      if(v===null)storage.removeItem(prefix+k);
      else storage.setItem(prefix+k,JSON.stringify(v));
      return true
    }catch(e){return false}
  };
  let state='local',closed=false,dirty=false,pull=false,work=null;
  const notify=()=>{if(!closed)change()};
  const status=s=>{if(s!==state){state=s;notify()}};
  const pages=new Map(),outbox=new Map(),durable=new Set(),moves=new Map(),placed={};
  const index=read('index')||{};
  const ids=Array.isArray(index.ids)?index.ids.filter(artId).slice(0,artLimit):[];
  for(const s of artSlots){
    if(index.pins&&artId(index.pins[s]))placed[s]=index.pins[s];
    const q=read('move.'+s);
    if(artPin(q)&&q.slot===s)moves.set(s,q)
  }
  // A tab may have closed immediately after Save. Restore its outbox before
  // exposing the gallery, even if IndexedDB or the server isn't ready yet.
  try{
    for(let i=0;i<storage.length;i++){
      const key=storage.key(i);
      if(!key||!key.startsWith(prefix+'out.'))continue;
      const item=artPage(read(key.slice(prefix.length)));
      if(item){
        pages.set(item.id,item);outbox.set(item.id,item);
        if(!ids.includes(item.id))ids.unshift(item.id)
      }
    }
  }catch(e){}
  function pins(){
    const result=Object.assign({},placed);
    moves.forEach(({slot,id})=>{if(id)result[slot]=id;else delete result[slot]});
    return result
  }
  const items=()=>ids.map(id=>pages.get(id)).filter(Boolean);
  const remember=()=>write('index',{ids,pins:placed});
  const ready=cache.read().then(list=>{
    if(closed||!list)return;
    for(const row of list){
      const page=artPage(row);
      if(!page)continue;
      if(shared&&row.pending===true){
        durable.add(page.id);if(!outbox.has(page.id))outbox.set(page.id,page)
      }
      if(pages.has(page.id))continue;
      pages.set(page.id,page);
      if(!ids.includes(page.id))ids.push(page.id)
    }
    if(list.length)notify()
  });
  async function refresh(){
    const data=await request();
    if(!data||!Array.isArray(data.ids)||data.ids.length>artLimit||!data.ids.every(artId)||!data.pins)throw Error('Bad index');
    const missing=data.ids.filter(id=>!pages.has(id));
    // Load only originals this browser hasn't seen, in bounded replies.
    for(let i=0;i<missing.length;i+=6){
      const batch=missing.slice(i,i+6),rows=await request({read:batch});
      if(!Array.isArray(rows)||rows.length!==batch.length)throw Error('Bad pages');
      for(let j=0;j<rows.length;j++){
        const page=artPage(rows[j]);
        if(!page||page.id!==batch[j])throw Error('Bad page');
        pages.set(page.id,page);
        await cache.write(page)
      }
    }
    const saved=new Set(data.ids);
    const local=ids.filter(id=>!saved.has(id));
    ids.splice(0,ids.length,...local,...data.ids);
    for(const slot of artSlots){
      const id=data.pins[slot];
      if(saved.has(id))placed[slot]=id;else delete placed[slot]
    }
    remember();notify()
  }
  async function apply(){
    let answer=shared?'saved':'local';
    // Persist every new drawing before trying the first network operation.
    // Safari may still have IndexedDB space when the small sync queue is full.
    const queue=Array.from(outbox);
    for(const [id,page] of queue){
      if(!durable.has(id)&&await cache.write(shared?Object.assign({pending:true},page):page))durable.add(id)
    }
    for(const [id,page] of queue){
      if(shared){
        try{await request({save:page})}
        catch(e){
          if(e.status===507||e.status===409){answer=e.status===507?'full':'error';continue}
          throw e
        }
      }
      if(!durable.has(id)&&!shared){
        if(!read('out.'+id))answer='error';
        continue
      }
      if(shared&&durable.has(id))await cache.write(page);
      durable.delete(id);outbox.delete(id);remember();write('out.'+id,null)
    }
    for(const [slot,q] of Array.from(moves)){
      if(shared&&outbox.has(q.id))continue;
      if(shared){
        try{await request({pin:q})}
        catch(e){
          if(e.status!==409)throw e;
          if(moves.get(slot)===q){moves.delete(slot);write('move.'+slot,null)}
          pull=true;answer='conflict';continue
        }
      }
      if(q.id)placed[slot]=q.id;else delete placed[slot];
      const next=moves.get(slot);
      remember();
      if(next===q){moves.delete(slot);write('move.'+slot,null)}
      else if(next){next.from=q.id;write('move.'+slot,next)}
    }
    return answer
  }
  // Serialize writes and reloads, including a change made while a response
  // is in flight. Each edit is local first. Never poll the shared database.
  async function sync(){
    await ready;
    let result='local';
    do{
      dirty=false;
      if(!closed&&shared)status('sync');
      try{
        result=await apply();
        if(shared&&pull){pull=false;await refresh()}
      }catch(e){
        const safe=Array.from(outbox.keys()).every(id=>durable.has(id)||read('out.'+id));
        result=safe?'local':'error'
      }
    }while(dirty&&!closed);
    work=null;status(result);
    return result==='saved'||!shared&&result==='local'
  }
  function flush(){
    if(closed)return Promise.resolve(false);
    if(!work)work=sync();
    return work
  }
  function load(){if(shared){pull=true;dirty=true}return flush()}
  function edited(){dirty=true;notify();flush()}
  function save(item){
    const page=artPage(item);
    if(closed||!page||!page.lines.length)return false;
    const old=pages.get(page.id);
    if(old)return JSON.stringify(old)===JSON.stringify(page);
    if(ids.length>=artLimit){status('full');return false}
    outbox.set(page.id,page);pages.set(page.id,page);
    if(!ids.includes(page.id))ids.unshift(page.id);
    write('out.'+page.id,page);edited();return true
  }
  function pin(slot,id){
    const q={slot,id,from:placed[slot]||''};
    if(closed||!artPin(q)||id&&!pages.has(id))return false;
    moves.set(slot,q);write('move.'+slot,q);edited();return true
  }
  function draft(item){
    const page=item===null?null:artPage(item);
    if(closed||item!==null&&!page)return false;
    return write('draft',page)
  }
  // A short-lived copy for a late visitor. Never cache it or put it in the
  // retry queue. The live channel can always recover the original by offset.
  async function publish(tag,words){
    if(!shared||closed||!artTag(tag)||!artWords(words))return false;
    try{await request({publish:{tag,words:words.slice()}});return !closed}catch(e){return false}
  }
  async function snapshot(tag){
    if(!shared||closed||!artTag(tag))return null;
    try{
      const copy=await request({snapshot:tag});
      if(!closed&&copy&&copy.tag===tag&&artWords(copy.words))return copy.words
    }catch(e){}
    return null
  }
  const listen=event=>{if(shared&&typeof window!=='undefined'){
    window[event]('online',load);window[event]('focus',load)
  }};
  listen('addEventListener');
  function close(){
    closed=true;listen('removeEventListener');
    (work||ready).then(()=>cache.close())
  }
  return {load,flush,close,pin,pins,items,draft,save,publish,snapshot,resume:()=>artPage(read('draft')),status:()=>state}
}
