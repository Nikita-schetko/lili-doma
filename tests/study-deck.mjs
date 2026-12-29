import assert from 'node:assert/strict';
import {makePupil} from '../src/study-rules.js';
import {questionKey} from '../src/study-deck.js';
import {topics,make,codeOf,decode,dice} from '../src/study-topics.js';
import {readPage} from '../src/home/lesson-pages.js';

const memory=(v=null)=>({read:()=>v,write(x){v=JSON.parse(JSON.stringify(x))}});
const only=id=>({topics:Object.fromEntries(topics.map(t=>[t.id,t.id===id]))});
const key=expr=>questionKey({kind:'sum',expr,text:expr});
assert.equal(key('2+7'),key('7+2'));assert.equal(key('3*8'),key('8*3'));
assert.notEqual(key('9-2'),key('9-7'));
const clock=decode(760043);
assert.notEqual(questionKey(clock),questionKey(decode(760019)));
assert.equal(questionKey(clock),questionKey({...clock,options:clock.options.slice().reverse()}));

// The same 100 lessons whether the tab stays open or the browser restarts.
function series(reload){
  const book=memory(),random=dice(1),start=()=>makePupil({book,random}),seen=new Set();
  let p=start();
  for(let i=0;i<100;i++){
    if(reload)p=start();
    for(const t of p.deal(5)){
      const k=questionKey(t);assert(!seen.has(k),'repeat at '+seen.size+': '+k);seen.add(k)
    }
  }
  assert.equal(seen.size,500);assert.equal(book.read().pages.length,500);
  assert(!('pages' in p.history()));
  return book.read().pages
}
assert.deepEqual(series(false),series(true));
{
  const book=memory({pages:[-1,null,'1',999999,760043,760043,900000,750024],sets:9});
  const p=makePupil({book,random:dice(11)});
  p.ran(true);assert.deepEqual(book.read().pages,[760043]);
  p.note(clock,false,'9:30');
  const miss=p.history().topics.find(t=>t.id==='clock').misses[0];
  assert(miss.text.includes('9:30')&&miss.text.includes(clock.ask));assert.equal(p.sets,9);
  for(let i=0;i<55;i++)p.deal(20);
  assert.equal(book.read().pages.length,1000);assert(book.read().pages.every(Number.isInteger));
  const old=JSON.stringify(book.read());
  p.apply(only('clock'));
  const yard=new Set();
  for(let i=0;i<10;i++){
    const c=p.code();assert(c>0&&c<750000);const t=decode(c);
    assert.equal(t.topic,'clock');assert.equal(t.ask,'Который час?');yard.add(questionKey(t))
  }
  assert.equal(yard.size,10);assert.equal(JSON.stringify(book.read()),old)
}
for(const {id} of topics){
  // Old network and local numbers keep their meaning.
  for(const l of [1,2,3])for(const seed of [0,92,9999])
    assert.deepEqual(decode(codeOf(id,l,seed)),make(id,l,dice(seed)));
  for(const struggling of [false,true])for(const random of [dice(1),()=>0]){
    const p=makePupil({random});p.apply(only(id));
    if(struggling)for(let i=0;i<10;i++)p.note({topic:id,text:'1'},false);
    const lesson=p.deal(20),seen=new Set(lesson.map(questionKey));
    assert.equal(seen.size,20,id);assert(lesson.every(t=>t.topic===id));
    const t=lesson[0],q=p.again(t);
    assert(!seen.has(questionKey(q)),id);assert.equal(q.topic,id);assert(q.level<=t.level);
    if(t.kind!=='compare')assert.notEqual(q.answer,t.answer,id)
  }
}
for(const id of ['clock','minutes']){
  const p=makePupil({random:dice(1)});p.apply(only(id));
  const seen=new Set();
  for(let i=0;i<20;i++)for(const t of p.deal()){
    assert(!seen.has(questionKey(t)),id);seen.add(questionKey(t))
  }
}
for(const c of [750000,760043,800063,810000,850001,876123,890999,891000,899399]){
  const t=decode(c);assert(t);
  assert.deepEqual(readPage(c,500,0,-1,0).task,t);
  assert.deepEqual(readPage(c,500,-1,0,16).task,t)
}
for(const c of [-1,1.2,null,'1',750024,799999,899400,900000,999999])assert.equal(decode(c),null);
for(let c=870000;c<899400;c++){
  const t=decode(c),n=+t.answer;
  assert(t.options.includes(t.answer)&&new Set(t.options).size===4);
  assert(t.steps.length&&n>=0&&n<=100);
  if(t.kind==='length'){
    const [cm,d,u]=t.text.replace('□',t.answer).match(/\d+/g).map(Number);
    assert.equal(cm,d*10+u);assert.equal(t.value,cm);continue
  }
  if(t.kind==='missing'){
    const [a,b]=t.expr.split(/[+-]x=/).map(Number);
    assert.equal(t.expr.includes('+')?a+n:a-n,b);continue
  }
  const [a,b]=t.expr.split(/[+*/-]/).map(Number);
  if(t.kind==='story'){
    assert.equal(t.expr.includes('*')?a*b:a/b,n);
    assert(t.topic==='times9'?/^[6-9]$/.test(String(t.expr.includes('*')?a:b)):Number(t.topic.slice(-1))===(t.expr.includes('*')?a:b));continue
  }
  const plus=t.expr.includes('+');
  assert.equal(plus?a+b:a-b,n);assert(a<=100);
  if(t.topic==='ten')assert(Math.max(a,n)>10&&Math.max(a,n)<20&&Math.min(a,n)<10);
  const carry=plus?a%10+b%10>=10:a%10<b%10;
  assert.equal(carry,!['plus','minus'].includes(t.topic));
  if(carry)assert.equal(b>10,t.topic.endsWith('2'))
}
console.log('PASS · 500 distinct pages, reloads, single topics, retries, spectators and 29400 arithmetic codes');
