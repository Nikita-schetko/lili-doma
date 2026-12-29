// The pancake is a stack of short strokes. A stroke belongs to a single player,
// who can only undo their own. Two points on a 31×31 grid fit in one word.
// Never send pixels or a stream of pointer positions.
const names=['girl','dog','cat','red'],per=32,limit=1000;
function point(p){
  const to=x=>15+Math.round(15*Math.max(-1,Math.min(1,x)));
  return 1+to(p[0])+31*to(p[1])
}
const read=n=>[((n-1)%31-15)/15,(Math.floor((n-1)/31)-15)/15];
export function sample(path){
  const n=Math.min(10,path.length),a=[];
  for(let i=0;i<n;i++){
    const p=point(path[Math.round(i*(path.length-1)/Math.max(1,n-1))]);
    if(i%2)a[a.length-1]+=p*1000;else a.push(p)
  }
  return a
}
export function unpack(words){
  const p=[];for(const u of words){p.push(read(u%1000));if(u>=1000)p.push(read(Math.floor(u/1000)))}return p
}
export function cookbook({q,tell,w,host}){
  const slots=new Map(),queue=new Set(),totals=[0,0,0,0],own=()=>names.indexOf(w.me());
  let due=0,sent=0,dirty=0,lastAsk=-5;
  function clear(){slots.clear();queue.clear();totals.fill(0);due=sent=0;dirty++}
  // Equal numbers of strokes do not imply equal layers. The sender may
  // have lost my berry just as I lost their jam.
  function count(){return totals.reduce((a,b)=>(a*65537+b)%999983,0)}
  function store(i,seq,type,data){
    const old=slots.get(i);if(old&&seq<=old.seq)return;
    slots.set(i,{i,seq,type,data});totals[Math.floor(i/per)]+=seq-(old?old.seq:0);dirty++
  }
  function send(i){const p=slots.get(i);if(p)tell(6,q.sid,i+128*(p.type+7*p.seq),...p.data)}
  function my(secret){
    const id=own()*per;
    return [...slots.values()].filter(x=>x.i>=id&&x.i<id+per&&(x.i%per<8)===secret&&x.type)
  }
  function mark(type,path){
    const secret=q.step===1||q.step===2;
    if(!q.joined||!Number.isInteger(type)||type<0||type>6||!path.length||!(secret&&q.artist===w.me()&&!q.secret||q.step===6))return false;
    const written=my(secret),id=own()*per;
    let i=type?id+(secret?0:8):written.length?written[written.length-1].i:-1;
    if(type)while(slots.has(i)&&slots.get(i).type)i++;
    if(i<id||i>=id+(secret?8:per))return false;
    const prev=slots.get(i),seq=prev?prev.seq+1:1;if(seq>limit)return false;
    store(i,seq,type,sample(path));send(i);return true
  }
  function request(){
    if(q.joined&&w.time-lastAsk>1.5){tell(7,q.sid,...totals);lastAsk=w.time}
  }
  function check(sum){if(count()!==sum&&q.joined&&!due)due=w.time+.25}
  function hear(h,n,key,...words){
    if(!q.joined||!q.crew[h])return;
    if(n===7){
      if(words.length!==3)return;
      const sums=[key,...words];for(const i of slots.keys()){
        const who=Math.floor(i/per);
        if((host()||who===own())&&totals[who]>sums[who])queue.add(i)
      }
      return
    }
    if(n!==6||!Number.isInteger(key)||key<0||!words.length||words.length>5)return;
    const i=key%128,seq=Math.floor(key/896),type=Math.floor(key/128)%7;
    if(!seq||seq>limit||h!==q.owner&&names[Math.floor(i/per)]!==h)return;
    if(words.some(x=>!Number.isInteger(x)||x%1000<1||x%1000>961||Math.floor(x/1000)>961))return;
    store(i,seq,type,words)
  }
  function tick(){
    if(due&&w.time>=due){due=0;request()}
    if(queue.size&&w.time>=sent){const i=queue.values().next().value;queue.delete(i);send(i);sent=w.time+.13}
  }
  function marks(show){return [...slots.values()].filter(a=>a.type&&(show||a.i%per>=8)).sort((a,b)=>(a.i%per-b.i%per)||a.i-b.i)}
  return {mark,marks,clear,check,count,request,tick,hear,send,any:()=>slots.size>0,get dirty(){return dirty}}
}
