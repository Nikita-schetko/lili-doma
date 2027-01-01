import assert from 'node:assert/strict';
import {makeArtWire,painters} from '../src/home/art-wire.js';
import {artPage} from '../src/home/art-format.js';
let time=0,mail=[],loss=0,seed=193;
const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
const friends=painters.map((h,i)=>{
  const events=[],now={who:'girl',session:71238,looking:false},body={near:true};
  const w={me:()=>h,get time(){return time},lead:()=>body,body:name=>friends[painters.indexOf(name)].body,live:()=>true};
  const tell=(...v)=>{
    assert(v.length<=8&&v.every(x=>Number.isFinite(x)&&Math.abs(x)<=1e6));
    for(const p of friends)if(p.i!==i&&rand()>loss){
      const d=()=>mail.push({due:time+.05+.25*rand(),p,h,v:v.map(x=>Math.round(x*100)/100)});
      d();if(rand()<.09)d()
    }
  };
  const wire=makeArtWire({w,now,emit:(k,d)=>events.push({k,d}),tell,near:b=>b.near});
  return {i,now,wire,events,body}
});
const [host,dog,cat,red]=friends,A=host.wire;
function run(s){
  for(let j=0;j<s*50;j++){
    time+=.02;const due=mail.filter(m=>m.due<=time);mail=mail.filter(m=>m.due>time);
    for(const m of due)m.p.wire.hear(m.h,...m.v);
    for(const p of friends)p.wire.tick()
  }
}
function mark(a,n){
  assert(a.begin(1,4,13,0,720,7));
  for(let j=1;j<=n;j++)assert(a.move(j*12,j*6,53));assert(a.move(960,720,100))
}
A.replace([]);dog.wire.look();run(3);assert(!dog.wire.can());
dog.wire.tip(68,51);run(1);assert(host.events.some(ev=>ev.k==='art-tip'));
assert(!dog.wire.begin(1,4,13,1,2,3));assert(!A.show().length);
A.invite('dog');run(1);assert(dog.wire.can());
loss=.15;mark(A,46);mark(dog.wire,36);run(1);cat.wire.look();red.wire.look();run(7);
loss=0;run(13);
function equal(){
  assert(artPage({id:'test',lines:A.show()}));
  for(const p of friends.slice(1))if(p.now.looking)assert.deepEqual(p.wire.show(),A.show(),painters[p.i])
}
equal();assert.equal(A.show().length,2);assert.equal(A.show()[1].length,118);
A.invite('cat');run(1);mark(cat.wire,5);run(2);assert(cat.wire.revert());run(4);equal();
assert.equal(A.show().length,2);
A.clearLayer(1);run(4);equal();assert(!dog.wire.can());assert.equal(A.show().length,1);
const tag=A.a.tag;
A.replace([]);run(3);equal();A.hear('cat',100,tag,-.03);assert(!A.show().length);
A.hear('dog',100,A.a.tag,-.02,1);assert(!A.show().length);
dog.body.near=false;run(3);assert(!dog.now.looking&&!A.a.visitors.dog);
cat.wire.close();red.wire.close();run(1);assert.deepEqual(A.a.visitors,{});
console.log('PASS · artist + 3 guests, lost and duplicate packets, late entry, read-only, hints, erase layer and replace sheet')

// With a family connection the owner offers a short-lived prefix for a large
// page. Live ink keeps flowing and the prefix never overwrites a new sheet.
dog.body.near=true;let copy=null,reads=0;
const buf={
  async publish(tag,words){copy={tag,words};return true},
  async snapshot(tag){reads++;return copy&&copy.tag===tag?copy.words:null}
};
const settle=async s=>{for(let j=0;j<Math.round(10*s);j++){run(.1);await new Promise(resolve=>setImmediate(resolve))}};
A.storage(buf);dog.wire.storage(buf);
const big=[0,0,3,7];for(let i=0;i<20000;i++)big.push(i%960,i%720,i%100);
A.replace([big]);dog.wire.look();await settle(4);
assert(reads>0&&dog.wire.ready());equal();assert.equal(A.show()[0].length,big.length);
A.replace([]);await settle(1);assert.equal(dog.wire.show().length,0);
A.invite('dog');await settle(1);mark(dog.wire,4);await settle(1);equal();
A.clearLayer(1);await settle(1);A.invite('dog');await settle(1);mark(dog.wire,2);await settle(1);equal();
console.log('PASS · 20000 points in under 4 simulated seconds and re-invite after removing a layer')

A.replace([]);cat.wire.look();red.wire.look();run(3);
for(const h of painters.slice(1))A.invite(h);
run(2);loss=.15;
for(const f of friends){assert(f.wire.allowed());mark(f.wire,50)}
run(5);loss=0;run(15);equal();
assert.equal(A.show().length,4);assert.equal(new Set(A.show().map(l=>l[0])).size,4);
for(const f of friends)assert(!f.wire.waiting());
for(const f of friends.slice(1))assert(f.wire.revert());
run(5);equal();assert.deepEqual(A.show().map(l=>l[0]),[0]);
console.log('PASS · four painters at once, three simultaneous undos and a surviving original')

assert(cat.wire.begin(0,2,9,99,99,50));run(2);
mark(dog.wire,2);run(2);equal();
assert(cat.wire.begin(1,5,15,777,666,50));A.clearLayer(1);run(1);
assert(cat.wire.move(777,678,50));run(4);equal();
assert(!dog.wire.can());assert.equal(A.show().length,3);
const drawn=A.show()[2];assert.deepEqual(drawn.slice(0,6),[2,1,5,15,777,666]);
assert.deepEqual(drawn.slice(7,9),[777,678]);
console.log('PASS · clearing one guest leaves another guest’s in-flight line unbroken')
