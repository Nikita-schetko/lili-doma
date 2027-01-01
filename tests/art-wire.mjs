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
