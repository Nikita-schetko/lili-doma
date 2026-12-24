// The cat hunts pigeons, without a screen: with the real birds of pigeons.js and with
// a made-up flock, in both seasons, cut off at any moment and with everything at once.
import assert from 'node:assert/strict';
import * as T from 'three';
import {makeWalk} from '../src/yard/walk.js';
import {yardNavigation} from '../src/yard/nav.js';
import {makeFriends} from '../src/yard/friends.js';
import {makeWinterPlay} from '../src/yard/winter-play.js';
import {makePigeons} from '../src/yard/pigeons.js';
import {makeHunt,poses,spring,close,gifts,white,sail,wear} from '../src/yard/hunt.js';
import {pigeons as spots,floorY,spruce,blocks} from '../src/yard/layout.js';
// Whatever is tall and wide. A lamp post is thin enough to be missed.
const walls=blocks.filter(b=>b.h>2&&b.x1-b.x0>.5&&b.z1-b.z0>.5);
const nav=yardNavigation(),gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),bent=[...Object.keys(poses),'sneeze','tumble'];
let seed=71;const random=()=>(seed=(Math.imul(seed,48271)>>>0)%2147483647)/2147483647;

// Two birds of paper that know nothing but how to go up when they are told.
function paper(){
  const flocks=[{x:-6.1,z:16.4},{x:3.1,z:19.3}].map((p,id)=>({id,x:p.x,z:p.z,grounded:true,state:'ground',rest:0,
    birds:[0,1,2].map(i=>({i:id*3+i,x:p.x+.7*Math.sin(i*2.1),y:floorY,z:p.z+.7*Math.cos(i*2.1),yaw:0}))}));
  const up=f=>{if(!f.grounded)return false;f.grounded=false;f.state='air';f.rest=9;for(const b of f.birds)b.y=3;return true};
  return {flocks,up,nearest:p=>flocks.filter(f=>f.grounded).sort((a,b)=>gap(a,p)-gap(b,p))[0]||null,scatter:up,alert(){},
    update(dt){for(const f of flocks)if(!f.grounded&&(f.rest-=dt)<0){f.grounded=true;f.state='ground';for(const b of f.birds)b.y=floorY}return 0}}
}
function begin(season='winter',fake=false){
  const log=[],emit=(n,d)=>{if(n!=='fill'&&n!=='lap')log.push(n==='prank'?n+' '+d.id:n);if(/^hunt/.test(n)){last[n]=d;for(const k in d)assert(typeof d[k]==='boolean'||Number.isFinite(d[k]),n+' says '+k+'='+d[k])}},last={};
  const w=makeWalk({nav,season,random,emit});w.log=log;w.last=last;w.nav=nav;w.t=0;
  w.guests=makeFriends({walk:w,nav,random,emit});w.tom=makeWinterPlay({walk:w,nav,season,random,emit});
  w.hunt=makeHunt({walk:w,nav,season,random,emit});
  w.birds=fake?paper():makePigeons(new T.Scene(),spots,season);w.threats=[w.dog,w.girl,w.cat];w.touch=9;
  return w
}
const lies=c=>bent.some(k=>Math.abs(c[k]||0)>.02);
function check(w,why){
  const {cat:c,hunt:h}=w;
  for(const k of ['x','y','z','heading','pace','v',...bent])assert(Number.isFinite(c[k]||0),k+' is NaN '+why);
  for(const a of [w.girl,w.dog])assert([a.x,a.y,a.z,a.heading].every(Number.isFinite),'a friend is NaN '+why);
  for(const k of Object.keys(poses))assert((c[k]||0)>=0&&(c[k]||0)<=1,k+' is '+c[k]+' '+why);
  if(h.on)assert(w.busy()&&w.act==='guest'&&h.flock,'a hunt without its scene '+why);
  else assert(!c.low&&!h.glance&&!h.phase,'something is left of the hunt '+why);
  w.idle=h.on?0:(w.idle||0)+w.dt;
  if(w.idle>.75)assert(!lies(c),'he is stuck in the low pose '+why+' '+bent.map(k=>k+(c[k]||0).toFixed(2)));
  if(!w.tom.on&&!w.tom.den&&!w.tom.arc&&c.y<.1)assert(nav.valid(c.x,c.z,.15),'he is inside something '+why);
  for(const g of h.guests)assert([g.x,g.y,g.z,g.yaw,g.look,g.pace].every(Number.isFinite),'a guest is NaN '+why);
  if(w.birds.birds)for(const b of w.birds.birds){
    const p=b.k>0&&b.twin?b.twin:b;
    assert([p.x,p.y,p.z,p.yaw,p.pitch,p.fold].every(Number.isFinite),'a bird is NaN '+why);
    if(b.flock.state==='air')for(const q of walls)assert(!(b.y<q.h&&b.x>q.x0&&b.x<q.x1&&b.z>q.z0&&b.z<q.z1),'a pigeon bursts into '+q.id+' '+why);
    // Nobody is ever touched. Guests come by themselves.
    if(!(b.k>0)&&w.tom.out&&(h.on||w.tom.arc))w.touch=Math.min(w.touch,Math.hypot(b.x-c.x,b.y-c.y,b.z-c.z))
  }
}
function run(w,s,x=0,z=0,dt=1/30){for(let t=0;t<s-1e-9;t+=dt){w.dt=dt;w.t+=dt;w.tick(dt,{x,z});const n=w.birds.update(dt,w.t,w.threats,w.hunt.guests);if(n)w.flock(n);check(w,w.act+' '+w.time.toFixed(1))}}
// All three next to a flock, `far` metres away, the cat in front.
function put(w,f,far,from=0){
  for(let k=0;k<48;k++){
    const a=from+k*Math.PI/24,c={x:f.x+Math.sin(a)*far,z:f.z+Math.cos(a)*far},g={x:c.x+Math.sin(a)*1.4,z:c.z+Math.cos(a)*1.4};
    if(!nav.valid(c.x,c.z,.4)||!nav.clear(c,f)||!nav.valid(g.x,g.z,.6)||gap(c,w.threshold)<2.6||gap(c,spruce)<4.9||w.tom.benches.some(b=>gap(b,c)<2.3))continue;
    Object.assign(w.girl,{x:g.x,z:g.z,way:[],goal:null});Object.assign(w.dog,{x:g.x+.6*Math.cos(a),z:g.z-.6*Math.sin(a),way:[],goal:null});
    if(w.who!=='cat')w.swap('cat');
    Object.assign(w.cat,{x:c.x,z:c.z,heading:a+Math.PI,way:[],goal:null});return a
  }
  assert.fail('no room next to the flock')
}
const until=(w,done,limit,why,x=0,z=0,dt=1/30)=>{let t=0;while(!done()){run(w,dt,x,z,dt);assert((t+=dt)<limit,'too long: '+why)}return t};

// ---- A child who only presses the button, at every flock, in both seasons
for(const season of ['winter','summer'])for(const fps of [12,30,60]){
  let long=0,stars=0,n=0,near=9;
  for(let i=0;i<4;i++){
    const w=begin(season),dt=1/fps,f=w.birds.flocks[i];put(w,f,7,i);run(w,.4,0,0,dt);
    const a=w.action();assert(a&&a.id==='hunt'&&a.label==='Охота!'&&a.icon==='hunt','no hunt offered: '+(a&&a.id));
    assert(w.use());run(w,.6,0,0,dt);assert(w.hunt.on&&w.cat.creep>.9&&w.cat.low,'he does not go flat');
    assert.equal(w.action().id,'stalk');w.use();run(w,.3,0,0,dt);assert(w.cat.wiggle>.5,'too early he wiggles');
    const t=until(w,()=>w.action()&&w.action().id==='pounce',16,'creeping',0,0,dt);
    assert(gap(w.cat,f)<=spring+.13&&f.grounded&&w.action().label==='Прыг!'&&w.action().icon==='pounce');long=Math.max(long,t);
    w.use();until(w,()=>w.tom.arc,2,'the leap',0,0,dt);until(w,()=>w.hunt.phase==='flop',2,'the landing',0,0,dt);
    assert(!f.grounded,'they are still there');assert(w.cat.flop>.3);
    until(w,()=>!w.hunt.on,8,'the feather',0,0,dt);
    for(const e of ['hunt-start','hunt-leap','hunt-flop','hunt-feather','hunt-count','hunt-sneeze','prank birds'])assert.equal(w.log.filter(q=>q===e).length,1,e+' '+w.log);
    assert(w.hunt.feathers>=1&&w.hunt.feathers<=3&&w.cat.plume>3,'the feather stays on');stars+=w.hunt.feathers;n++;near=Math.min(near,w.touch);
    run(w,wear+1,0,0,dt);assert(!w.cat.plume&&!lies(w.cat))
  }
  assert(near>.42,'a pigeon is touched: '+near.toFixed(2)+' m');
  console.log(season,fps+' fps: up to',(long+.9).toFixed(0)+' s of creeping,',stars+' feathers in',n+' hunts, nobody nearer than',near.toFixed(2)+' m')
}
// ---- What the button says near a flock: the first hunt is an adventure, after it a stranger at his feet
// is more interesting, and so is Lili's back, which he has not tried yet
{
  const w=begin('summer'),f=w.birds.flocks[0],c=w.guests.find('ugol'),joke=id=>w.tom.pranks.find(q=>q.id===id);put(w,f,5);run(w,.4);
  assert.equal(w.action().id,'hunt');
  const come=()=>Object.assign(c,{x:w.cat.x+Math.cos(w.cat.heading),z:w.cat.z-Math.sin(w.cat.heading),y:floorY,place:'ground',pose:'sit',guest:1,act:function*(){for(;;)yield}()});
  joke('birds').done=true;come();run(w,.2);assert.equal(w.action().at,c,'the old joke wins: '+w.action().label);assert.equal(w.wish().face,'cat-ugol');
  // The hunt is not lost, only later: without her it is offered again.
  c.known=true;c.sated=99;run(w,.2);const o=w.action();assert(o&&(o.id==='hunt'||o.id==='tom-ride'),'nothing to do near the birds');assert(w.hunt.offers().length);
  Object.assign(w.dog,{x:w.cat.x+.9,z:w.cat.z,way:[],goal:null});w.tick(1/60,{x:0,z:0});assert.equal(w.action().id,'tom-ride','the ride is lost behind an old joke');
  joke('birds').done=false;run(w,.2);assert.equal(w.action().id,'hunt','an adventure right before his eyes')
}
// ---- The stick: near and quiet brings three feathers, running on under their eyes one
{
  const play=(bold,push)=>{
    const w=begin(bold?'summer':'winter'),f=w.birds.flocks[0];put(w,f,6.5);run(w,.4);assert(w.use());
    let fast=0,t=0;
    while(gap(w.cat,f)>close+.12&&t<25){
      const x=f.x-w.cat.x,z=f.z-w.cat.z,l=Math.hypot(x,z),k=w.hunt.glance&&!bold?0:push,o={x:w.cat.x,z:w.cat.z};
      run(w,1/30,x/l*k,z/l*k);if(t>1.2)fast=Math.max(fast,gap(o,w.cat)*30);t+=1/30;assert(f.grounded,'a creeping cat scares nobody')
    }
    assert(t<25&&fast<1.45,'he creeps with '+fast.toFixed(2)+' m/s');
    if(bold){while(!w.hunt.noticed&&t<60){run(w,1/30,.5,.02);t+=1/30;if(!w.hunt.on)break}}
    w.use();until(w,()=>!w.hunt.on,12,'the rest');return {stars:w.hunt.last,seen:w.hunt.noticed}
  };
  let shy=0;for(let i=0;i<4;i++){const a=play(false,i%2?1:.3);assert.equal(a.stars,3,'quiet and near: '+JSON.stringify(a))}
  for(let i=0;i<4;i++){const a=play(true,1);assert(a.stars>=1);if(a.seen){shy++;assert(a.stars<3)}}
  assert(shy>0,'nobody ever looks round');
  console.log('Quiet and near: three feathers. Seen',shy+' times out of 4, and still a feather')
}
// ---- Nothing is done: he hunts alone. Behind a fence or a bench he does not wait for ever
{
  const w=begin(),f=w.birds.flocks[3];put(w,f,6);run(w,.4);w.use();until(w,()=>!w.hunt.on,30,'alone');assert(w.hunt.feathers>0);
  let most=0,tries=0;
  for(let i=0;i<60;i++){
    const w=begin(i%2?'winter':'summer'),f=w.birds.flocks[i%4],a=random()*7,r=2+random()*7,p={x:f.x+Math.sin(a)*r,z:f.z+Math.cos(a)*r};
    if(!nav.valid(p.x,p.z,.3))continue;
    w.swap('cat');Object.assign(w.girl,{x:p.x,z:p.z});Object.assign(w.dog,{x:p.x,z:p.z+.1});Object.assign(w.cat,p);w.tick(1e-3,null);
    if(!w.hunt.offers().length)continue;
    tries++;w.play('guest',w.hunt.stalk);most=Math.max(most,until(w,()=>!w.hunt.on,60,'from '+p.x.toFixed(1)+','+p.z.toFixed(1)))
  }
  assert(tries>20);console.log('Alone from',tries+' places, at most',most.toFixed(0)+' s')
}
// ---- Whatever happens in the middle: up on his feet, and the others go on
{
  const ways={
    'the stick held away':w=>{const f=w.hunt.flock,x=w.cat.x-f.x,z=w.cat.z-f.z,l=Math.hypot(x,z);run(w,.9,x/l,z/l);if(w.hunt.phase==='creep'||w.log.indexOf('hunt-leap')<0)assert(!w.hunt.on,'it goes on')},
    'stop':w=>w.stop(),
    'another hero':w=>assert.equal(w.swap('girl'),'girl'),
    'somebody scares them':w=>{const f=w.hunt.flock;if(w.birds.up)w.birds.up(f);else Object.assign(w.girl,{x:f.x,z:f.z});run(w,.1);assert(!f.grounded);until(w,()=>!w.hunt.on,12,'the funny leap');assert(w.hunt.feathers>=1,'no feather for the effort')},
    'the voice':w=>{w.hunt.call();run(w,1);until(w,()=>!w.hunt.on,40,'after a voice')},
    'the arrow':w=>{w.hop();run(w,.2);until(w,()=>!w.hunt.on,40,'after the arrow')}
  };
  let n=0;
  for(const [name,work] of Object.entries(ways))for(let s=.05;s<16;s+=name==='stop'||name==='another hero'?.31:1.7)for(const fake of [false,true]){
    const w=begin(n++%2?'winter':'summer',fake),f=w.birds.flocks[0];put(w,f,5);run(w,.4);assert(w.use());
    run(w,s);if(!w.hunt.on)continue;
    work(w);
    const leapt=w.hunt.phase==='leap'||w.hunt.phase==='flop';
    // At once, or after the last little step, he stands on his own paws and can walk.
    w.stop();assert(!w.hunt.on&&!w.busy()&&!w.tom.arc,name+' does not end it');run(w,.7);
    if(leapt&&w.who==='cat')assert(w.log.includes('prank birds'),name+': the joke does not count');
    assert(!lies(w.cat)&&w.cat.y<.1&&!w.cat.air,name+' at '+s.toFixed(1)+' s: he lies there');
    assert(!w.girl.crouch&&!(w.dog.sit>.01),name+': a friend goes on waiting');
    w.swap('cat');const at={x:w.cat.x,z:w.cat.z};let went=0;for(const [x,z] of [[1,0],[0,1],[-1,0],[0,-1]]){run(w,.5,x,z);went=Math.max(went,gap(at,w.cat))}
    assert(went>.4,name+': he cannot walk')
  }
  console.log('Cut off at',n+' moments in six ways')
}
// ---- What a bag of feathers brings
for(const g of gifts){
  const w=begin('summer'),f=w.birds.flocks[2];put(w,f,5);run(w,.4);w.hunt.feathers=g.at-1;w.use();until(w,()=>!w.hunt.on,30,'a gift');
  assert.equal(w.last['hunt-gift'].kind,g.kind);assert(w.hunt.guests.length===(g.kind===3?6:1));if(g.kind<3)assert.equal(w.hunt.guests[0].i,white);
  let worst=0,t=0;
  for(const [x,z] of [[0,1],[1,0],[0,-1],[0,0],[-1,.3],[0,0]]){
    run(w,2.6,x,z);t+=2.6;
    if(t>3)for(const q of w.hunt.guests)worst=Math.max(worst,gap(q,w.cat));
    if(w.hunt.on)break
  }
  assert(worst<(g.kind===2?.1:3.2),'a guest is lost: '+worst.toFixed(1));
  // On Lili's back there is no room for them, and after a while they fly home.
  if(g.kind===1){w.tom.on=true;run(w,.1);assert(!w.hunt.guests.length);w.tom.on=false}else run(w,g.seconds);
  assert(!w.hunt.guests.length,'they stay for ever');run(w,3);assert(w.birds.birds.every(b=>!b.k),'a bird does not come home');
  console.log('Gift',g.kind+': at most',worst.toFixed(1)+' m behind')
}
// ---- Another player's cat: the numbers of his signs are enough
{
  const w=begin();w.mate={x:-6,z:0,y:floorY,floor:floorY,heading:0,pace:0,speed:0,air:false,creep:0,out:true,on:false,den:null};
  w.hunt.hear(w.mate,[1,-6,2,1,.76]);run(w,.4);assert(w.mate.tumble>.05);run(w,1);assert(!w.mate.tumble&&!w.mate.flip);
  w.hunt.hear(w.mate,[2,6]);assert(Math.abs(w.mate.plume-sail-6)<1e-9);w.hunt.hear(w.mate,[3]);
  for(const k of [1,2,3]){w.hunt.hear(w.mate,[4,k,4]);for(let i=0;i<60;i++){w.mate.z+=.05;w.mate.pace=1.5;run(w,1/30)}assert(w.hunt.guests.length&&gap(w.hunt.guests[0],w.mate)<2.4);w.mate.pace=0}
  run(w,9);assert(!w.hunt.guests.length&&!w.mate.plume)
}
// ---- The kitten runs beside him: the pigeons walk behind her, and none of them stands in her
for(const kind of [1,2,3])for(const [f,p] of [[-.75,.1],[-.6,-.35],[-.5,.45],[-1.1,0]]){
  const w=begin('summer');w.swap('cat');Object.assign(w.cat,{x:-6,z:0,heading:0,way:[],goal:null});
  const k=w.guests.little={x:-6,y:floorY,z:-.8,heading:0,on:0,seen:true};w.hunt.hear(w.cat,[4,kind,9]);let near=9,n=0;
  // At a walk and standing about, and she keeps her place near him.
  for(let i=0;i<270;i++){
    if(i%90<55){w.cat.z+=.03;w.cat.pace=1}else w.cat.pace=0;k.x+=(w.cat.x+p-k.x)*.12;k.z+=(w.cat.z+f-k.z)*.12;run(w,1/30);
    for(const g of w.hunt.guests)if(i>45&&g.y<.12){near=Math.min(near,gap(g,k));n++}
  }
  if(kind!==2)assert(n>60,'no pigeons behind him '+kind);assert(near>.26,'a pigeon stands in the kitten: '+near.toFixed(2)+' '+kind+' '+f)
}
// ---- Mashing: 30 000 random steps with stick, taps, arrows, heroes and stops at once
let hunts=0,feathers=0;
for(let round=0;round<4;round++){
  const w=begin(round%2?'winter':'summer',round===3);let x=0,z=0;put(w,w.birds.flocks[0],5);
  for(let i=0;i<7500;i++){
    const h=w.hunt.on;
    if(random()<.03){const a=random()*7,k=random()<(h?.7:.45)?0:random()<.5?.4:1;x=Math.sin(a)*k;z=Math.cos(a)*k}
    if(random()<(h?.02:.05))w.use();
    if(random()<(h?.0015:.004))w.swap(['girl','dog','cat','cat',undefined][Math.floor(random()*5)]);
    if(random()<.012)w.hop();if(random()<(h?.0015:.004))w.stop();if(random()<.01)w.hunt.call();if(random()<.01)w.hunt.look();
    if(random()<.01)w.hunt.tap({x:w.cat.x+random()*8-4,z:w.cat.z+random()*8-4});
    if(random()<.012)w.send(random()<.7?w.birds.flocks[Math.floor(random()*w.birds.flocks.length)]:{x:random()*56-36,z:random()*108-36});
    if(random()<.007){if(w.who!=='cat')w.swap('cat');if(w.hunt.offers().length)w.play('guest',w.hunt.stalk)}
    if(w.over)w.over=false;
    const dt=random()<.05?.085:.02;w.dt=dt;w.t+=dt;w.tick(dt,{x,z});const n=w.birds.update(dt,w.t,w.threats,w.hunt.guests);if(n)w.flock(n);check(w,'mashing '+round+'/'+i+' '+w.act);
    if(!h&&w.hunt.on)hunts++
  }
  feathers+=w.hunt.feathers;assert(w.touch>.3,'touched while mashing: '+w.touch.toFixed(2));
  w.stop();run(w,1);assert(!lies(w.cat)&&!w.hunt.on)
}
assert(hunts>15&&feathers>10,hunts+' hunts, '+feathers+' feathers');
console.log('PASS · the hunt for pigeons: 24 whole hunts, 30000 random steps with',hunts+' hunts and',feathers+' feathers')
