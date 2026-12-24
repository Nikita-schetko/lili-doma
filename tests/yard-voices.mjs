// A bark and a meow change something in the yard: who looks up, who answers, who
// comes, who takes off. Without a page. Nobody is stuck in it, however often she barks.
import assert from 'node:assert/strict';
import {yardNavigation} from '../src/yard/nav.js';
import {makeWalk} from '../src/yard/walk.js';
import {makeFriends} from '../src/yard/friends.js';

const nav=yardNavigation(),gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),turn=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
let seed=5;const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
function yard(known=[]){
  const log=[],walk=makeWalk({nav,season:'summer',random,emit:(n,d)=>log.push([n,d])});walk.nav=nav;
  const f=walk.guests=makeFriends({walk,nav,known,random,emit:(n,d)=>log.push([n,d])});
  const run=(s,each)=>{for(let t=0;t<s;t+=1/60){walk.tick(1/60,{x:0,z:0});each&&each()}};
  // Both friends stand `d` metres from a neighbour, where there is room.
  const near=(q,d)=>{for(let i=0;i<32;i++){const a=i*.2+1,p={x:q.x+Math.sin(a)*d,z:q.z+Math.cos(a)*d};if(!nav.valid(p.x,p.z,.6))continue;Object.assign(walk.dog,p,{way:[],goal:null});Object.assign(walk.girl,{x:p.x+.3,z:p.z+.5,way:[],goal:null});if(nav.valid(p.x+.3,p.z+.5,.3))return true}return false};
  return {walk,f,log,run,near}
}
const facing=(a,p)=>Math.abs(turn(a.heading,Math.atan2(p.x-a.x,p.z-a.z)));
{
  // ---- Dogs
  const {walk,f,log,run,near}=yard();run(1);const d=f.find('graf');assert(near(d,7.5));run(.1);log.length=0;
  const me={x:walk.dog.x,z:walk.dog.z};f.hear();run(1.2);
  assert(facing(d,me)<.35,'he does not turn to the bark: '+facing(d,me).toFixed(2));assert(d.master.speed<.1,'his person walks on');
  assert(log.some(q=>q[0]==='voice'&&q[1].id==='graf'),'he does not answer');assert(log.filter(q=>q[0]==='voice').length<=4,'the whole yard barks');
  run(1.5);assert(!d.mind,'he listens for ever');run(4);log.length=0;assert(near(d,7.5));f.hear(true,walk.dog);
  let tilted=0;run(1.2,()=>{tilted=Math.max(tilted,Math.abs(d.look))});assert(tilted>.3,'no head to one side at a meow');assert(!log.some(q=>q[0]==='voice'&&q[1].id==='graf'&&!q[1].quiet),'he barks at a meow');
  // She barks without a pause: his walk goes on all the same.
  // Every step counts: at the end of his way he turns round and passes the same place again.
  run(4);const at={x:d.master.x,z:d.master.z};let far=0;assert(near(d,12));for(let i=0;i<40;i++){f.hear();run(.7,()=>{far+=gap(d.master,at);at.x=d.master.x;at.z=d.master.z})}assert(far>1.5,'his person never gets any further: '+far.toFixed(2))
}
for(const known of [[],['dymka','musya','snezhok','ryzhik','ugol']]){
  // ---- Cats: one comes to a meow, sits down and goes home again
  for(const id of ['dymka','musya','snezhok']){
    const {walk,f,log,run}=yard(known);run(.5);const c=f.find(id),home={...c.perch};
    let at=null;for(let i=0;i<40&&!at;i++){const a=i*.31,p={x:c.ground.x+Math.sin(a)*4,z:c.ground.z+Math.cos(a)*4};if(nav.valid(p.x,p.z,.6)&&nav.clear(p,c.ground))at=p}
    Object.assign(walk.dog,at,{way:[],goal:null});Object.assign(walk.girl,{x:at.x+.3,z:at.z+.5,way:[],goal:null});run(.2);log.length=0;f.hear(true,walk.dog);
    let least=99;run(9,()=>{if(c.place==='ground')least=Math.min(least,gap(c,at))});assert(log.some(q=>q[0]==='mew'),id+' does not answer');
    assert(least<(known.length?1.4:2.4),id+' does not come: '+least.toFixed(2));assert(known.length||least>1,id+' comes too close for a stranger');
    run(16);// Up there he may be out for a walk along the ledge.
    assert(c.place==='perch'&&(c.stroll||gap(c,home)<.1&&!c.act),id+' does not go home: '+c.place)
  }
}
{
  // ---- Everything at once, from anywhere, for a long time
  const {walk,f,log,run}=yard(['dymka','graf']);
  for(let i=0;i<700;i++){
    const q=f.everyone[Math.floor(random()*f.everyone.length)],p={x:q.x+random()*8-4,z:q.z+random()*8-4};
    if(random()<.1&&nav.valid(p.x,p.z,.5)&&!walk.busy()){Object.assign(walk.dog,p,{way:[],goal:null});Object.assign(walk.girl,{x:p.x,z:p.z,way:[],goal:null})}
    if(random()<.7)f.hear(random()<.5,walk.dog);if(random()<.05)walk.use();run(.35);
    for(const a of f.everyone)for(const k of ['x','y','z','heading','speed'])assert(Number.isFinite(a[k]),a.id+' '+k)
  }
  walk.stop();run(45);for(const a of f.everyone){assert(!a.mind&&!a.alert,a.id+' listens for ever');if(a.kind==='cat')assert(a.place!=='ground'||a.act,a.id+' is left on the ground')}
}
console.log('PASS · the yard answers a bark and a meow')
