import {codeOf,decode,extras} from './study-topics.js';

// Compare the child's question, never the position of the correct button.
// Both clock topics can show 9:30, and 2 + 7 is the same practice as 7 + 2.
export function questionKey(t){
  if(t.kind==='clock')return t.ask+'@'+t.pic.clock.join(',');
  if(t.words)return t.words;
  if(t.kind==='sum'){
    const m=/^(\d+)([+*])(\d+)$/.exec(t.expr);
    if(m)return Math.min(+m[1],+m[3])+m[2]+Math.max(+m[1],+m[3])
  }
  return t.text
}

const limit=1000;
const clock=t=>t.kind==='clock'?t.pic.clock.join(','):'';
function samePicture(a,b){
  if(a.kind!==b.kind)return false;
  if(a.kind==='clock')return clock(a)===clock(b)||a.answer===b.answer;
  if(a.kind==='story')return a.expr===b.expr||a.words.split(/\d/,1)[0]===b.words.split(/\d/,1)[0];
  return false
}

// The small sets of clock faces must not run out just because the dice
// keep picking the same hour. Build an index of their original codes once.
const faces={};
function dialCodes(id,l){
  const key=id+l;
  if(!faces[key]){
    const expected=id==='minutes'?(l===1?36:132):(l===2?24:12);
    const seen=new Set(),codes=[];
    for(let i=0;i<10000&&codes.length<expected;i++){
      const code=codeOf(id,l,i),q=decode(code);
      if(!seen.has(q.answer)){codes.push(code);seen.add(q.answer)}
    }
    faces[key]=codes
  }
  return faces[key]
}

// Only numbers go in the local book. Order is oldest to newest. Each friend
// and the outdoor round have their own memory. Spectators only call decode().
export function makeDeck(saved,run=false){
  const memory=new Map(),recent=[];
  let turn=0;
  function keep(t){
    const key=questionKey(t);
    memory.delete(key);memory.set(key,{code:t.code,turn:++turn});
    if(memory.size>limit)memory.delete(memory.keys().next().value);
    recent.push(t);if(recent.length>5)recent.shift()
  }
  if(Array.isArray(saved))for(const code of saved.slice(-limit)){
    const t=decode(code);
    if(t)keep(Object.assign(t,{code}))
  }
  function pick(id,l,dice,list,after){
    const start=Math.floor(dice()*10000),extra=!run&&extras(id,l);
    const dial=id==='clock'||id==='minutes',first=extra&&(after?after.code>=750000:dice()<.45);
    const forbidden=after&&questionKey(after),reserved=new Set(list.map(questionKey));
    let best;
    function tryCode(code){
      if(run&&!code)return false; // zero means the board has not been filled in yet
      const t=decode(code),key=questionKey(t);
      if(after&&(key===forbidden||after.kind!=='compare'&&t.answer===after.answer))return false;
      if(run&&t.options.some(o=>o.length>=12))return false;
      const seen=memory.get(key),age=seen?seen.turn:0;
      // Fresh first. Prefer different starting hands and answers on this page.
      // On a short times table, return to the oldest question only as a last resort.
      const close=(dial||t.kind==='story')&&(recent.some(b=>samePicture(t,b))||list.some(b=>samePicture(t,b)));
      const repeat=reserved.has(key);
      const rank=repeat?4:seen?3:close?2:after&&dial&&t.ask!==after.ask?1:0;
      if(!best||rank<best.rank||rank===best.rank&&age<best.age)best={t:Object.assign(t,{code}),rank,age};
      return rank===0
    }
    // The stride explores different numbers even with a constant random source.
    // Start with the old family or the new one, then take turns.
    // With 20 easy sums, only a handful of suitable retries may remain.
    for(let i=0;i<48||i<256&&(!best||best.rank===4);i++){
      const seed=start+(i?turn*163:0)+(extra?Math.floor(i/2):i)*3571;
      const code=extra&&((i%2===0)===first)?extra.start+seed%extra.count:codeOf(id,l,seed);
      if(tryCode(code))return best
    }
    if(dial&&(!best||best.rank>=3)){
      for(const code of dialCodes(id,l))if(tryCode(code))return best;
      if(extra)for(let k=0;k<extra.count;k++)if(tryCode(extra.start+(k+start)%extra.count))return best
    }
    return best
  }
  return {pick,keep,codes:()=>Array.from(memory.values(),v=>v.code)}
}
