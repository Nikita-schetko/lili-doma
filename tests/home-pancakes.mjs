// A tiny flat with slow, interrupted messages. The real menu, camera, touch and
// the journey from the yard are exercised by home-pancakes.cjs.
import assert from 'node:assert/strict';
import {makePancakes,cooks,at,need} from '../src/home/pancakes.js';
import {sample,unpack} from '../src/home/pancakes-ink.js';
import {blocks} from './home-floor.mjs';
import {navigation} from '../src/navigation.js';
const nav=navigation(blocks());
let seed=1947;
const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
for(let k=0;k<100;k++){
  const points=Array.from({length:k+1},()=>[2*random()-1,2*random()-1]);
  const packet=sample(points),p=unpack(packet);assert(packet.length<=5&&packet.every(v=>v>0&&v<=1e6));
  assert.equal(p.length,Math.min(k+1,10));
  for(const [v,i] of [[points[0],0],[points[k],p.length-1]])assert(Math.hypot(v[0]-p[i][0],v[1]-p[i][1])<.05)
}
function kitchen(){
  let time=0,drop=null;
  const players={},mail=[],sent=[];
  function join(h){
    const bodies={};for(const id of cooks)bodies[id]={...at,hero:id};
    const w={get time(){return time},me:()=>h,lead:()=>bodies[h],live:id=>!!players[id],body:id=>players[id]&&bodies[id],
      kit:{rest(){},face(){},go(b,p){assert(nav.valid(p.x,p.z,.252),JSON.stringify(p));Object.assign(b,p);return true}}};
    const tell=(...p)=>{
      assert(p.length<=8&&p.every(v=>Number.isInteger(v)&&Math.abs(v)<=1e6),String(p));
      sent.push([h,p]);
      for(const i of Object.keys(players))if(h!==i&&!(drop&&drop(h,i,p)))mail.push({from:h,dest:i,p,at:time+.15})
    };
    const g=makePancakes({w,tell,random,heroOf:b=>b.hero});players[h]=g;
    for(const p of Object.values(players))if(p!==g)p.greet(h);
    return g
  }
  function go(dt=.45){
    for(let j=0;j<dt*30;j++){
      time+=1/30;
      while(mail.length&&mail[0].at<=time){
        const m=mail.shift(),p=players[m.dest];
        if(p)p.hear(m.from,...m.p)
      }
      for(const g of Object.values(players)){
        g.tick(1/30);const v=g.view();
        if(g.mine())assert(v&&Object.values(v).every(a=>typeof a!=='number'||Number.isFinite(a)))
      }
    }
  }
  return {join,go,sent,players,loss(f){drop=f},cut(h){delete players[h];for(const p of Object.values(players))p.gone(h)}}
}
function mix(g){need.forEach((n,i)=>{while(n--)g.act(0,i)})}
{
  const k=kitchen(),g=k.join('dog');g.open();g.search(true);g.fetch(0);k.go();
  assert.equal(g.q.items[0],1);
  mix(g);assert.equal(g.q.step,1);
  for(let j=0;j<8;j++)g.act(1);assert(g.angle());
  assert(g.art.mark(1,[[0,.2],[.2,.4]]));g.act(2);
  for(let j=0;j<4;j++)g.act(3);k.go();g.act(4);k.go(2);
  assert.equal(g.q.step,6);assert(!g.q.miss);
  g.act(6);g.act(8);assert.equal(g.q.step,0);assert.equal(g.art.count(),0);
  g.leave();assert.equal(g.q.sid,0);assert(!g.busy())
}
{
  const k=kitchen(),a=k.join('girl'),b=k.join('dog'),c=k.join('cat');
  a.open();b.open();k.go(1);assert.equal(b.q.owner,'girl');assert.equal(a.q.sid,b.q.sid);
  assert(!c.mine());assert(a.team().includes('dog'));mix(a);k.go();
  assert.equal(b.q.artist,'dog');assert(!a.angle());assert(b.angle());
  for(let i=0;i<8;i++)a.act(1);k.go();assert.equal(a.q.step,2);
  a.act(2);assert.equal(a.q.step,2,'cannot cut off the drawing');
  let lost=0;k.loss((from,to,p)=>from==='dog'&&p[0]===6&&!lost++);
  b.art.mark(1,[[0,.2],[.2,.4]]);b.act(2);k.go(6);
  assert.deepEqual(a.art.marks(true),b.art.marks(true),'artist repairs a lost message');
  b.act(3);k.go();assert.equal(a.q.amount,0);
  for(let i=0;i<4;i++)a.act(3);k.go();a.act(4);k.go();b.act(5,100+Math.round(b.q.offset*100));k.go(2);
  assert(!a.q.miss);assert.equal(b.q.step,6);
  b.art.mark(3,[[.3,0]]);a.art.mark(2,[[.1,.1],[.5,.7]]);k.go();
  b.art.mark(0,[[0,0]]);k.go();assert.deepEqual(a.art.marks(true),b.art.marks(true));assert.equal(a.art.marks(true).length,2);
  k.loss((from,to,p)=>p[0]===6);
  b.art.mark(3,[[-.3,0]]);a.art.mark(2,[[.1,.1],[.5,.7]]);k.go();
  assert.notDeepEqual(a.art.marks(true),b.art.marks(true));
  k.loss(null);k.go(8);
  assert.deepEqual(a.art.marks(true),b.art.marks(true),'simultaneous opposite losses heal');assert.equal(a.art.marks(true).length,4);
  const d=k.join('red');k.go();d.open();c.open();k.go(5);
  for(const g of [a,b,c,d]){
    assert.equal(g.q.step,6);assert.equal(g.team().length,4);
    assert.deepEqual(g.art.marks(true),a.art.marks(true),'late arrival gets the same pancake')
  }
  const old=k.sent.find(x=>x[1][0]===1)[1];a.act(6);k.go();
  k.loss((h,t,p)=>p[0]===4&&t==='red');a.act(8);k.go(3);
  for(const g of [b,c,d]){g.hear('girl',...old);assert.equal(g.q.sid,a.q.sid);assert.equal(g.q.cook,'dog');assert.equal(g.art.count(),0)}
  k.cut('girl');k.go(1);assert(b.host());assert.equal(d.q.owner,'dog');mix(b);k.go();
  assert.equal(c.q.artist,'cat');k.cut('cat');k.go();assert.equal(d.q.artist,'red');
  k.cut('red');k.go();for(let i=0;i<8;i++)b.act(1);assert(b.angle());
  b.release();assert(!b.mine())
}
{
  const k=kitchen(),a=k.join('girl'),b=k.join('dog');
  a.open();k.go();b.open();k.go();
  // The old chef can still hear the new one. Their differing recipe
  // revisions must not matter after one of them has taken over.
  k.loss((from,to,p)=>from==='girl'&&to==='dog'&&p[0]===1);
  a.act(0,0);a.act(0,0);k.go(11);assert(b.host());
  b.act(0,1);k.loss(null);k.go(12);
  assert(!a.host()&&b.host());assert.equal(a.q.owner,b.q.owner);
  assert.deepEqual(a.q.items,b.q.items);assert.equal(a.q.items[1],1)
}
{
  const k=kitchen(),a=k.join('girl'),b=k.join('dog'),c=k.join('cat');
  k.loss((from,to,p)=>from==='dog'&&to==='cat'&&p[0]===2);
  a.open();k.go();b.open();k.go();b.act(0,1);k.go();
  assert(c.team().includes('dog'));a.leave();k.go(5);
  assert.equal(c.q.sid,b.q.sid);assert.equal(c.q.owner,'dog');
  c.open();c.act(0,0);k.go();assert.deepEqual(b.q.items,[1,1,0,0]);
  // Missing both the join and the new roster also heals.
  const d=k.join('red');k.go();k.loss((from,to,p)=>to==='red'&&p[0]!==2);
  d.gone('cat');b.leave();k.go();k.loss(null);k.go(5);
  assert.equal(d.q.sid,c.q.sid);assert.equal(d.q.owner,'cat')
}
console.log('PASS · four cooks, lost secret, guest arriving for breakfast, role swap and silent exits')

// The same kitchen after serving. Lost taps, simultaneous choices and a
// change of host while chewing must not cost a second piece.
function breakfast(k,...p){
  const [a,b=a]=p;
  for(const child of p){child.open();k.go(.6)}
  mix(a);k.go();
  for(let j=0;j<8;j++)a.act(1);
  k.go();b.act(2);k.go();
  for(let j=0;j<4;j++)a.act(3);
  k.go();a.act(4);k.go();b.act(5,100+Math.round(a.q.offset*100));k.go(2);
  a.art.mark(3,[[.42,.27]]);k.go();a.act(6);k.go(2);
  for(const child of p)assert.equal(child.q.step,7)
}
{
  const k=kitchen(),players=cooks.map(k.join),[a,b,c,d]=players;
  breakfast(k,...players);
  const checks=phase=>{for(const g of players){
    assert.equal(g.meal.phase,phase);
    for(const key of ['ready','round','mask','series'])assert.equal(g.meal[key],a.meal[key]);
    assert(Math.abs(g.meal.t-a.meal.t)<.35)
  }};
  b.act(7,2);k.go(.45);checks('gift');assert.equal(a.meal.mask,4);
  k.go(3.8);checks('idle');
  let losses=0;k.loss((from,to,p)=>p[0]===12&&to==='girl'&&losses++<1);
  d.dine();k.go(1.3);checks('pick');assert.equal(a.meal.mask,15);
  const requests=players.map(()=>new Set());
  const saved=a.art.marks(true);
  for(let n=0;n<3;n++){
    checks('pick');assert.equal(a.meal.round,n);assert.equal(a.meal.ready,0);
    const packet=k.sent.find(([h,p])=>h==='red'&&p[0]===12)[1];
    a.hear('red',...packet);assert.equal(a.meal.phase,'pick');
    a.act(8);assert.equal(a.q.step,7);
    let sent=0;
    k.loss((from,to,p)=>from==='cat'&&to==='girl'&&p[0]===12&&sent++===0);
    for(const [i,g] of players.entries()){
      const h=cooks[i],food=g.wish(h);requests[i].add(food);
      assert.equal(g.target(),h);assert(!g.choose(h,(food+1)%3));assert(g.choose(h,food))
    }
    k.go(1.6);checks('bite');assert.equal(a.meal.ready,15);
    const tap=k.sent.filter(([h,p])=>h==='cat'&&p[0]===12).pop()[1];
    a.hear('cat',...tap);a.act(7,0);assert.equal(a.meal.phase,'bite');
    k.go(3.5);a.hear('cat',...tap);assert(!a.meal.ready||a.meal.phase==='done')
  }
  checks('done');assert.deepEqual(saved,a.art.marks(true));
  for(const set of requests)assert.equal(set.size,3);
  k.loss(null);b.dine();k.go();checks('pick');assert.equal(b.meal.round,0);
  for(const g of players.slice(1))g.leave();k.go(1);
  assert.equal(a.meal.mask,1);assert(a.choose('girl',a.wish('girl')));k.go();assert.equal(a.meal.phase,'bite')
}
{
  const k=kitchen(),a=k.join('girl'),b=k.join('dog');
  breakfast(k,a,b);a.dine();k.go();
  assert(a.choose('girl',a.wish('girl')));assert.equal(a.target(),'');assert(!a.choose('dog',a.wish('dog')));
  k.go(4.3);assert.equal(a.target(),'dog');a.choose('dog',a.wish('dog'));k.go(.75);
  assert.equal(b.meal.phase,'bite');k.cut('girl');k.go(3.5);
  assert(b.host());assert.equal(b.target(),'dog');assert.equal(b.meal.round,1);
  const c=k.join('cat');k.go(.6);c.open();k.go(1.2);
  assert.equal(c.meal.phase,'pick');assert.equal(c.meal.mask,6);assert.equal(c.meal.round,1);
  c.choose('cat',c.wish('cat'));b.choose('dog',b.wish('dog'));k.go(1);assert.equal(b.meal.phase,'bite');
  c.leave();k.go(3.4);assert.equal(b.meal.mask,2);assert.equal(b.meal.round,2);
  b.choose('dog',b.wish('dog'));k.go(4.2);assert.equal(b.meal.phase,'done');
  b.act(8);assert.equal(b.q.step,0);assert.equal(b.meal.phase,'idle');assert.equal(b.meal.ready,0)
}
{
  const k=kitchen(),a=k.join('girl'),b=k.join('dog'),c=k.join('cat');
  breakfast(k,a,b,c);a.dine();k.go();
  // Lost goodbye: the last diner must elect herself without a timeout.
  k.loss((h,t,p)=>h==='dog'&&t==='cat'&&p[0]===2&&p[2]===0);
  b.leave();k.go(.6);assert.deepEqual(c.team(),['girl','cat']);
  a.leave();k.go(.5);assert(c.host());
  assert(c.choose('cat',c.wish('cat')));k.go();assert.equal(c.meal.phase,'bite')
}
{
  const k=kitchen(),a=k.join('girl'),b=k.join('dog');
  breakfast(k,a,b);k.loss((h,t,p)=>p[0]===12);
  b.dine();b.leave();k.go(2);k.loss(null);b.open();k.go(1.5);
  assert.equal(a.meal.phase,'idle','returning does not repeat an old tap')
}
console.log('PASS · three shared courses, loss, duplicate choices, helping, rejoining, role swap mid-bite and fresh dishes')
