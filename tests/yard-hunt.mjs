// The cat hunts pigeons, without a screen: with the real birds of pigeons.js and with a made-up
// flock, in both seasons, alone, with friends of the game and with other players on a slow post,
// cut off at any moment and with everything at once.
import assert from 'node:assert/strict';
import * as T from 'three';
import {makeWalk} from '../src/yard/walk.js';
import {yardNavigation} from '../src/yard/nav.js';
import {makeFriends} from '../src/yard/friends.js';
import {makeWinterPlay} from '../src/yard/winter-play.js';
import {makePigeons} from '../src/yard/pigeons.js';
import {makeGames,list} from '../src/yard/games.js';
import {makeKeep} from '../src/yard/keep.js';
import {makeHunt,poses,ring,ends,films,gifts,huntMedals,white,sail,wear,longest,plane,sight} from '../src/yard/hunt.js';
import {pigeons as spots,floorY,spruce,blocks} from '../src/yard/layout.js';
import {post} from './yard-post.mjs';
// Whatever is tall and wide. A lamp post is thin enough to be missed.
const walls=blocks.filter(b=>b.h>2&&b.x1-b.x0>.5&&b.z1-b.z0>.5);
const nav=yardNavigation(),gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),bent=[...Object.keys(poses),'sneeze','tumble'];
let seed=71;const random=()=>(seed=(Math.imul(seed,48271)>>>0)%2147483647)/2147483647;

// Two flocks of paper that know nothing but how to go up when they are told.
function paper(){
  const flocks=[{x:-6.1,z:16.4},{x:3.1,z:19.3}].map((p,id)=>({id,x:p.x,z:p.z,grounded:true,state:'ground',rest:0,
    birds:[0,1,2].map(i=>({i:id*3+i,x:p.x+.7*Math.sin(i*2.1),y:floorY,z:p.z+.7*Math.cos(i*2.1),yaw:0}))}));
  const up=f=>{if(!f.grounded)return false;f.grounded=false;f.state='air';f.rest=9;for(const b of f.birds)b.y=3;return true};
  return {flocks,up,nearest:p=>flocks.filter(f=>f.grounded).sort((a,b)=>gap(a,p)-gap(b,p))[0]||null,scatter:up,alert(){},
    update(dt){for(const f of flocks)if(!f.grounded&&(f.rest-=dt)<0){f.grounded=true;f.state='ground';for(const b of f.birds)b.y=floorY}return 0}}
}
// The kitten makes him creep as well, and the bubble has other wishes: here is only this game.
const only=list.filter(g=>g[0]==='hunt');
const sane=(n,d,last)=>{last[n]=d;for(const k in d)assert(typeof d[k]==='boolean'||typeof d[k]==='string'&&/^(how|game|what|id|kind|who)$/.test(k)||k==='by'||Number.isFinite(d[k])||d[k]===undefined,n+' says '+k+'='+d[k])};
function begin(season='winter',fake=false){
  const log=[],last={},emit=(n,d)=>{if(n==='fill'||n==='lap')return;const game=n==='game'&&d.game==='hunt';log.push(n==='prank'?n+' '+d.id:game?'+'+d.what+(d.id?' '+d.id:''):n);if(/^hunt/.test(n)||game)sane(game?'+'+d.what:n,d,last)};
  const w=makeWalk({nav,season,random,emit});w.log=log;w.last=last;w.nav=nav;w.t=0;
  w.guests=makeFriends({walk:w,nav,random,emit});w.tom=makeWinterPlay({walk:w,nav,season,random,emit});
  w.hunt=makeHunt({walk:w,nav,season,random,emit});w.games=makeGames({walk:w,nav,season,random,keep:makeKeep(),emit,games:only});
  w.birds=fake?paper():makePigeons(new T.Scene(),spots,season);w.threats=[w.dog,w.girl,w.cat];w.touch=9;
  return w
}
const lies=c=>bent.some(k=>Math.abs(c[k]||0)>.02);
function check(w,why){
  const {cat:c,hunt:h}=w;
  for(const k of ['x','y','z','heading','pace','v','tilt','bank',...bent])assert(Number.isFinite(c[k]||0),k+' is NaN '+why);
  for(const a of [w.girl,w.dog])assert([a.x,a.y,a.z,a.heading,a.throw||0].every(Number.isFinite),'a friend is NaN '+why);
  for(const k of Object.keys(poses))assert((c[k]||0)>=0&&(c[k]||0)<=1,k+' is '+c[k]+' '+why);
  if(h.on)assert(w.busy()&&w.act==='guest'&&h.flock,'a hunt without its scene '+why);
  else if(!h.wild)assert(!c.low&&!h.glance&&!h.phase&&!h.gauge(),'something is left of the hunt '+why);
  const quiet=!h.on&&!h.wild;
  if(quiet&&w.birds.birds)for(const f of w.birds.every)assert(!f.host||f.host.by===undefined||w.crew,'the birds still listen to him '+why);
  w.idle=!quiet?0:(w.idle||0)+w.dt;
  if(w.idle>.75){assert(!lies(c),'he is stuck in the low pose '+why+' '+bent.map(k=>k+(c[k]||0).toFixed(2)));assert(Math.abs(c.tilt||0)<.01,'he hangs in the air '+why)}
  assert(quiet||c.y<1.7,'too high: '+c.y+' '+why);
  if(!w.tom.on&&!w.tom.den&&!w.tom.arc&&c.y<.1)assert(nav.valid(c.x,c.z,.15),'he is inside something '+why+' '+[c.x,c.y,c.z,h.phase,h.how,h.end].join(' '));
  const g=h.gauge();if(g)assert(g.value>=0&&g.value<=1&&g.from<g.to&&g.to<=1,'a wrong scale '+why);
  const s=h.view();if(s)assert([s.x,s.y,s.z,s.yaw,s.far,s.high].every(Number.isFinite),'the lens is NaN '+why);
  for(const g of h.guests)assert([g.x,g.y,g.z,g.yaw,g.look,g.pace].every(Number.isFinite),'a guest is NaN '+why);
  if(w.birds.birds)for(const b of w.birds.birds){
    const p=b.k>0&&b.twin?b.twin:b;
    assert([p.x,p.y,p.z,p.yaw,p.pitch,p.fold].every(Number.isFinite),'a bird is NaN '+why);
    if(b.flock.state==='air')for(const q of walls)assert(!(b.y<q.h&&b.x>q.x0&&b.x<q.x1&&b.z>q.z0&&b.z<q.z1),'a pigeon of '+b.flock.id+' bursts into '+q.id+' at '+[b.x,b.y,b.z,b.gx,b.gz].map(v=>v.toFixed(1))+' '+why);
    // In a leap nobody is touched but the one he has caught. Guests come by themselves, and in his face they
    // flap only when he has come too near.
    if(!(b.k>0)&&w.tom.out&&h.how!=='near'&&h.phase!=='creep'&&h.on)w.touch=Math.min(w.touch,Math.hypot(b.x-c.x,b.y-c.y,b.z-c.z))
  }
}
function step(w,dt,x=0,z=0){w.dt=dt;w.t+=dt;w.tick(dt,{x,z});const n=w.birds.update(dt,w.t,w.threats,w.hunt.guests);if(n)w.flock(n);check(w,w.act+' '+w.time.toFixed(1))}
function run(w,s,x=0,z=0,dt=1/30){for(let t=0;t<s-1e-9;t+=dt)step(w,dt,x,z)}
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
// Somebody who plays it as it is meant: `want` metres, and still as a stone while they look. `bold`
// does not care who looks. Then the button, and `taps` presses a second while he flies.
function creep(w,want,{bold=false,push=.8,dt=1/30,limit=70}={}){
  const h=w.hunt;let t=0;
  while(h.on&&h.phase==='creep'&&h.d>want&&t<limit){
    const p=h.spot(h.flock),l=gap(p,w.cat)||1,go=bold||w.action().id!=='freeze'?push:0;
    step(w,dt,(p.x-w.cat.x)/l*go,(p.z-w.cat.z)/l*go);t+=dt
  }
  assert(t<limit,'he does not get there');return t
}
function pounce(w,dt=1/30){const h=w.hunt;until(w,()=>{if(h.on&&h.phase==='creep'&&w.action().id==='pounce')w.use();return h.phase!=='creep'},14,'the button',0,0,dt)}
function rest(w,taps=0,dt=1/30){
  const h=w.hunt,o={high:0,round:0,t:0};let a=null,due=0;const seen=new Set();
  while(h.on){
    if(h.phase==='fly'){assert.equal(w.action().id,'hold');if(taps&&(due-=dt)<0){due=1/taps;w.use()}o.high=Math.max(o.high,w.cat.y);const b=w.birds.birds&&w.birds.birds.find(b=>b.k>0&&gap(b.twin||b,w.cat)<.7);if(b)o.bird=(o.bird||0)+dt;
      if(a!==null){let d=w.cat.heading-a;d=Math.atan2(Math.sin(d),Math.cos(d));o.round+=Math.abs(d)}a=w.cat.heading}
    step(w,dt);o.t+=dt;assert(o.t<16,'it never ends')
  }
  return o
}
const start=(w,deck)=>{w.hunt.deck=deck||null;w.stop();if(!w.hunt.on){until(w,()=>w.hunt.offers().length,3,'no hunt here');w.play('guest',w.hunt.stalk);step(w,1/60)}assert(w.hunt.on)};
const calm=(w,f)=>until(w,()=>f.grounded&&f.state==='ground'&&!w.busy(),80,'they come back');
const count=(w,e)=>w.log.filter(q=>q===e).length;

assert.deepEqual(huntMedals.map(m=>m.id),['hunt-paws','hunt-ghost','hunt-plane']);
assert(ring.face<ring.near&&ring.near<ring.far&&ring.far<ring.leap&&plane<longest);
for(const how of ['far','near','gone'])for(const e of ends[how])assert(films.includes(e),'no film '+e);
assert(films.length<30);

// ---- As it is meant, at every flock, in both seasons: he has got one
for(const season of ['winter','summer'])for(const fps of [12,30,60]){
  let long=0,stars=0,n=0,near=9,turned=0;
  for(let i=0;i<4;i++){
    const w=begin(season),dt=1/fps,f=w.birds.flocks[i];put(w,f,6,i);run(w,.4,0,0,dt);
    const a=w.action();assert(a&&a.id==='hunt'&&a.label==='Охота!'&&a.icon==='hunt','no hunt offered: '+(a&&a.id));
    assert(w.use());run(w,.6,0,0,dt);assert(w.hunt.on&&w.cat.creep>.9&&w.cat.low,'he does not go flat');
    // From afar the button makes him wiggle and nothing else.
    until(w,()=>w.action().id!=='freeze',9,'they look',0,0,dt);assert.equal(w.action().id,'stalk');w.use();run(w,.3,0,0,dt);assert(w.cat.wiggle>.5&&w.hunt.phase==='creep','too early he wiggles');
    long=Math.max(long,creep(w,(ring.near+ring.far)/2,{dt}));assert(f.grounded,'a careful cat scares nobody');
    until(w,()=>w.action().id==='pounce',14,'the button',0,0,dt);assert(w.action().hop===3&&w.action().label==='Прыг!');
    pounce(w,dt);until(w,()=>w.hunt.phase==='fly',3,'the catch',0,0,dt);assert(!f.grounded,'the others are still there');
    const o=rest(w,3.5,dt);
    assert.equal(w.hunt.how,'right');assert(o.high>.4,'she does not lift him: '+w.hunt.end+' '+o.high.toFixed(2));assert(o.bird>1,'no bird in his paws '+o.bird);turned+=o.round;assert(o.round>Math.PI*(w.hunt.end==='white'?.8:1.4),'not round: '+w.hunt.end+' '+o.round.toFixed(1));
    assert(w.hunt.held>2.4&&w.hunt.held<=longest+.1,'held '+w.hunt.held);
    for(const e of ['hunt-start','hunt-leap','hunt-flop','hunt-feather','hunt-count','prank birds','+fly','+away','+medal hunt-paws'])assert.equal(count(w,e),1,e+' '+w.log);
    assert.equal(count(w,'+medal hunt-plane'),w.hunt.held>=plane?1:0);assert.equal(count(w,'+medal hunt-ghost'),w.hunt.noticed?0:1);
    assert(w.hunt.feathers>=2&&w.cat.plume>3,'the feather stays on');stars+=w.hunt.feathers;n++;near=Math.min(near,w.touch);
    run(w,wear+1,0,0,dt);assert(!w.cat.plume&&!lies(w.cat)&&w.cat.y<.1)
  }
  assert(near>.3,'a pigeon is touched: '+near.toFixed(2)+' m');
  console.log(season,fps+' fps: up to',long.toFixed(0)+' s of creeping,',stars+' feathers in',n+' hunts,',(turned/n/Math.PI/2).toFixed(1)+' rounds each, nobody else nearer than',near.toFixed(2)+' m')
}
// ---- Whoever does nothing just lies there and wags. Nothing leaps by itself any more
{
  const w=begin('summer');put(w,w.birds.flocks[0],3);run(w,.4);start(w);let wag=0;
  for(let i=0;i<34*30&&w.hunt.on;i++){step(w,1/30);wag+=w.cat.wiggle>.5;assert.equal(w.hunt.phase,'creep')}
  assert(w.hunt.on,'he gives up too soon');assert(wag>120,'he does not wag');assert(count(w,'+hint')>=1&&count(w,'+hint')<=3,'hints: '+count(w,'+hint'));assert(!count(w,'hunt-leap'));
  until(w,()=>!w.hunt.on,80,'he falls asleep over it');assert(!count(w,'hunt-leap')&&!w.hunt.feathers)
}
// ---- How far it is decides, and no leap is like the one before
{
  let all=new Set();
  for(const [want,how] of [[(ring.leap+ring.far)/2+.2,'far'],[(ring.near+ring.far)/2,'right'],[ring.near-.28,'near']]){
    const w=begin(how==='near'?'summer':'winter');let was='';const f=w.birds.flocks[0];
    for(let i=0;i<9;i++){
      calm(w,f);put(w,f,4.2,i);w.birds.lone.grounded=false;run(w,.3);start(w,{kind:'flock'});if(w.hunt.flock!==f){w.stop();continue}creep(w,want);if(w.hunt.on&&w.hunt.phase==='creep')pounce(w);const got=w.hunt.how;
      // Too near they may have seen him before he could press.
      assert(got===how||how==='near'&&got==='gone','from '+want.toFixed(2)+' m: '+got+' not '+how);
      if(how==='far'){until(w,()=>w.hunt.phase==='flop',4,'on his belly');assert(f.grounded,'they do not even fly away');assert(gap(w.cat,f)>.6&&gap(w.cat,f)<2.6,'not before their feet')}
      rest(w,i%2*3);if(how==='far')assert(f.grounded&&w.hunt.offers().length+1,'once more, please');
      if(got===how){assert.notEqual(w.hunt.end,was,'twice the same');was=w.hunt.end;all.add(was)}
      if(how==='right')assert(w.hunt.last>=2);else assert(w.hunt.last<2);run(w,.2)
    }
  }
  assert(all.size>=9,'too few ends: '+[...all]);console.log('Ends seen:',[...all].join(' '))
}
// ---- Under their eyes: they notice him, the alarm fills, and up they go. Still as a stone nothing happens
{
  let gone=0,looks=0;
  for(let i=0;i<8;i++){
    const w=begin(i%2?'winter':'summer'),f=w.birds.flocks[i%4];put(w,f,5.6,i);run(w,.4);start(w,{kind:'flock'});creep(w,1.8,{bold:true,push:1});
    if(w.hunt.on&&w.hunt.phase==='creep')run(w,.1);looks+=w.hunt.noticed>0;if(w.hunt.on&&w.hunt.phase==='creep')pounce(w);const how=w.hunt.how;rest(w);if(how==='gone'){gone++;assert(!f.grounded&&w.hunt.last<=1)}
  }
  assert(looks>=4,'nobody sees a cat that runs: '+looks);assert(gone>=2,'they never leave: '+gone);
  const w=begin('summer'),f=w.birds.flocks[0];put(w,f,2);run(w,.4);start(w,{kind:'flock'});let most=0,ask=0;
  for(let i=0;i<25*30;i++){step(w,1/30);if(!w.hunt.on)break;most=Math.max(most,w.hunt.alarm);if(w.hunt.peep()&&!w.hunt.peep().quiet)ask++}
  assert(w.hunt.on&&most<.05,'they are afraid of a stone: '+most);assert(ask>90&&ask<600,'they look up '+(ask/30).toFixed(1)+' s of 25')
}
// ---- The guard: beside her eyes he may creep, before them not
{
  const w=begin('summer'),f=w.birds.flocks[2];put(w,f,4.6);run(w,.4);start(w,{kind:'guard'});assert.equal(w.hunt.kind,'guard');
  let hot=0,cold=0;for(let i=0;i<40*30&&w.hunt.on;i++){const b=w.hunt.beam();assert(b&&Number.isFinite(b.yaw));if(b.hot&&w.hunt.W.mode==='look'){hot++;assert.equal(w.action().id,'freeze')}else cold++;step(w,1/30)}
  assert(hot>20&&cold>hot,'she looks '+hot+' of '+(hot+cold));
  calm(w,f);put(w,f,4.6);run(w,.4);start(w,{kind:'guard'});creep(w,1.9);assert.equal(w.hunt.phase,'creep');pounce(w);rest(w,3);assert.equal(w.hunt.how,'right');assert(f.guard<0,'she is on guard for ever')
}
// ---- The clever one on the bench, and the white one, who is the strongest of all
{
  const w=begin('summer'),l=w.birds.lone;let ok=0;
  for(let k=0;k<48&&!ok;k++){const a=k*Math.PI/24,p={x:l.x+Math.sin(a)*3.4,z:l.z+Math.cos(a)*3.4};if(nav.valid(p.x,p.z,.4)){w.swap('cat');Object.assign(w.cat,p);Object.assign(w.girl,{x:p.x,z:p.z+.4});Object.assign(w.dog,{x:p.x+.4,z:p.z});run(w,.3);ok=w.hunt.near()===l}}
  assert(ok,'nobody on the bench');start(w);assert.equal(w.hunt.kind,'lone');creep(w,1.8);if(w.hunt.phase==='creep')pounce(w);rest(w,3);assert(w.hunt.how==='right','the clever one: '+w.hunt.how);
  run(w,2);assert(!l.grounded||l.state!=='ground'||gap(l,w.cat)>1,'she sits there as before');
  let caught=false;
  for(let i=0;i<14&&!caught;i++){const v=begin('winter'),f=v.birds.flocks.find(f=>f.birds.some(b=>b.i===white));put(v,f,4,i);run(v,.3);start(v,{kind:'flock'});creep(v,1.9);pounce(v);rest(v,4);caught=v.hunt.end==='white'}
  assert(caught,'the white one is never caught')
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
// ---- Behind a fence or a bench he does not wait for ever, wherever it began
{
  let most=0,tries=0;
  for(let i=0;i<60;i++){
    const w=begin(i%2?'winter':'summer'),f=w.birds.flocks[i%4],a=random()*7,r=2+random()*7,p={x:f.x+Math.sin(a)*r,z:f.z+Math.cos(a)*r};
    if(!nav.valid(p.x,p.z,.3))continue;
    w.swap('cat');Object.assign(w.girl,{x:p.x,z:p.z});Object.assign(w.dog,{x:p.x,z:p.z+.1});Object.assign(w.cat,p);w.tick(1e-3,null);
    if(!w.hunt.offers().length)continue;
    tries++;w.play('guest',w.hunt.stalk);most=Math.max(most,until(w,()=>!w.hunt.on,75,'from '+p.x.toFixed(1)+','+p.z.toFixed(1)))
  }
  assert(tries>20);console.log('Alone from',tries+' places, at most',most.toFixed(0)+' s')
}
// ---- The friends help: crumbs from her hand, a small «вуф» from Lili, and the card in the window
{
  // The same dice for this part, whatever has happened above.
  seed=71;const w=begin('summer'),f=w.birds.flocks[0];put(w,f,5);w.swap('girl');Object.assign(w.girl,{x:f.x+3.4*Math.sin(Math.atan2(w.cat.x-f.x,w.cat.z-f.z)),z:f.z+3.4*Math.cos(Math.atan2(w.cat.x-f.x,w.cat.z-f.z))});run(w,.3);
  const o=w.games.find('hunt').offers(w.girl)[0];assert(o&&o.label==='Крошки!','she cannot feed them');w.play('guest',o.scene);const from={x:f.x,z:f.z};run(w,3.5);
  assert.equal(count(w,'+crumbs'),1);assert(gap(f,from)>.5&&f.grounded,'they do not run to the crumbs');assert(gap(f,w.last['+crumbs'])<.6,'not at the crumbs: '+JSON.stringify([f.x,f.z,f.state,f.goal,f.fed,from,w.girl.x,w.girl.z,w.last['+crumbs']]));
  const cards=w.games.menu().filter(c=>/^hunt/.test(c.id));assert.deepEqual(cards.map(c=>c.id),['hunt','hunt-crumbs']);assert.equal(cards[0].off,'cat');assert(cards.every(c=>c.title&&c.icon));
  w.stop();w.swap('cat');run(w,1);const card=w.games.menu().find(c=>c.id==='hunt');assert(card.go||card.at,'no way to the hunt');
  // From his own door as well: the card has to begin a hunt there, wherever the nearest flock is.
  {const c=w.cat,x=c.x,z=c.z;let tried=0;for(const [dx,dz] of [[.6,.4],[1.2,0],[1.6,1],[1.5,-.8],[2,.4],[1,1.5]]){w.stop();Object.assign(c,{x:w.threshold.x+dx,z:w.threshold.z+dz,goal:null,way:[]});if(!nav.valid(c.x,c.z,.22))continue;run(w,.1);const k=w.games.menu().find(q=>q.id==='hunt');if(k.off)continue;
    if(k.go)k.go();else w.send(k.at,k.then);for(let i=0;i<300&&!w.hunt.on;i++)run(w,.05);assert(w.hunt.on,`the card does nothing at the door: ${dx} ${dz}`);tried++}assert(tried>1,'the door has not been tried: '+tried);w.stop();run(w,1);Object.assign(c,{x,z})}
  if(card.go)card.go();else{assert(nav.valid(card.at.x,card.at.z,.2)&&gap(card.at,f)>3);Object.assign(w.cat,card.at);run(w,.3);card.then()}
  run(w,.2);assert(w.hunt.on,'the card does not begin it');
  // Free friends help him now and then, all by themselves.
  let own=0;for(let i=0;i<6;i++){const v=begin(i%2?'winter':'summer'),g=v.birds.flocks[i%4];put(v,g,5.4,i);run(v,.3);for(let n=0;n<4;n++){v.log.length=0;start(v,{kind:'flock'});run(v,16);own+=count(v,'+crumbs')+count(v,'+drive')+count(v,'+jingle');v.stop();run(v,2);calm(v,g);put(v,g,5.4,i);run(v,.2);assert(!v.girl.throw&&!v.dog.shake)}}
  assert(own>=6,'nobody helps him: '+own);console.log('Friends without a player helped',own+' times in 24 hunts')
}
// ---- She feeds them, and a cat whom nobody plays gets ideas: a hunt of his own, never her loss
{
  let plots=0,rights=0;
  for(let i=0;i<14;i++){
    const w=begin(i%2?'winter':'summer'),f=w.birds.flocks[i%4];put(w,f,5,i);w.swap('girl');run(w,.3);const l=gap(w.girl,f)||1;Object.assign(w.girl,{x:f.x+(w.girl.x-f.x)/l*3.4,z:f.z+(w.girl.z-f.z)/l*3.4,way:[]});run(w,.1);
    const o=w.games.find('hunt').offers(w.girl)[0];if(!o)continue;w.play('guest',o.scene);let t=0;while(t<45&&!w.hunt.wild){step(w,1/30);t+=1/30}
    if(!w.hunt.wild)continue;plots++;assert(!w.hunt.on&&!w.busy(),'her stick is taken away');let far=0;const at={x:w.girl.x,z:w.girl.z};
    while(w.hunt.wild&&t<120){step(w,1/30,t%2<1?.4:-.4,0);t+=1/30;far=Math.max(far,gap(at,w.girl))}
    assert(!w.hunt.wild&&far>.2,'she cannot walk meanwhile');rights+=w.hunt.how==='right';assert(!w.hunt.feathers&&!count(w,'+medal hunt-paws'),'his catch is not hers')
  }
  assert(plots>=5,'he never thinks of it: '+plots);console.log('A free cat hunted',plots+' times, and had one',rights+' times')
}
// ---- Whatever happens in the middle: up on his feet, and the others go on
{
  const ways={
    'the stick held away':w=>{const f=w.hunt.flock,x=w.cat.x-f.x,z=w.cat.z-f.z,l=Math.hypot(x,z);const was=w.hunt.phase;run(w,3.4,x/l,z/l);if(was==='creep'&&w.log.indexOf('hunt-leap')<0)assert(!w.hunt.on,'it goes on')},
    'stop':w=>w.stop(),
    'another hero':w=>assert.equal(w.swap('girl'),'girl'),
    'somebody scares them':w=>{const f=w.hunt.flock,was=w.hunt.phase;if(w.birds.up)w.birds.up(f);else Object.assign(w.girl,{x:f.x,z:f.z});run(w,.1);if(was==='creep')assert(!f.grounded);until(w,()=>!w.hunt.on,16,'the funny leap');if(was==='creep')assert(w.hunt.feathers>=1,'no feather for the effort')},
    'the voice':w=>{w.hunt.call();run(w,1);until(w,()=>!w.hunt.on,80,'after a voice')},
    'the arrow':w=>{for(let i=0;i<20;i++){w.hop();run(w,.2)}until(w,()=>!w.hunt.on,80,'after the arrow')}
  };
  let n=0;const met=new Set();
  for(const [name,work] of Object.entries(ways))for(let s=.05;s<13;s+=name==='stop'||name==='another hero'?.31:1.7)for(const fake of [false,true]){
    const w=begin(n++%2?'winter':'summer',fake),f=w.birds.flocks[0];w.hunt.alone=null;put(w,f,4.4);run(w,.4);start(w);
    // By turns he only waits, or he goes on as far as he comes in this time.
    let t=0,want=[1.9,2.9,1.25][n%3];while(t<s&&w.hunt.on){const h=w.hunt,p=h.flock,go=h.phase==='creep'&&h.d>want&&w.action().id!=='freeze'?.9:0,l=h.d||1;if(h.phase==='creep'&&h.d<=want&&w.action().id==='pounce')w.use();step(w,1/30,(p.x-w.cat.x)/l*go,(p.z-w.cat.z)/l*go);t+=1/30}
    if(!w.hunt.on)continue;met.add(w.hunt.phase);
    work(w);
    const leapt=['leap','fly','flop'].includes(w.hunt.phase);
    // At once, or after the last little step, he stands on his own paws and can walk.
    w.stop();assert(!w.hunt.on&&!w.busy()&&!w.tom.arc,name+' does not end it');run(w,.7);
    if(leapt&&w.who==='cat')assert(w.log.includes('prank birds'),name+': the joke does not count');
    assert(!lies(w.cat)&&w.cat.y<.1&&!w.cat.air,name+' at '+s.toFixed(1)+' s: he lies there '+JSON.stringify([w.cat.y,w.cat.air,w.cat.v,w.cat.floor,w.who,w.tom.out,bent.map(k=>w.cat[k]||0),w.log.slice(-5)]));
    assert(!w.girl.crouch&&!(w.dog.sit>.01)&&!w.girl.throw,name+': a friend goes on waiting');
    if(w.birds.birds){run(w,3);assert(w.log.includes('hunt-gift')||w.birds.birds.every(b=>!b.k),name+': the bird stays in his paws')}
    w.swap('cat');const at={x:w.cat.x,z:w.cat.z};let went=0;for(const [x,z] of [[1,0],[0,1],[-1,0],[0,-1]]){run(w,.5,x,z);went=Math.max(went,gap(at,w.cat))}
    assert(went>.4,name+': he cannot walk')
  }
  assert.deepEqual([...met].sort(),['creep','flop','fly','leap']);
  console.log('Cut off at',n+' moments in six ways')
}
// ---- What a bag of feathers brings
for(const g of gifts){
  const w=begin('summer'),f=w.birds.flocks[2];put(w,f,4);run(w,.4);start(w,{kind:'flock'});w.hunt.feathers=g.at-1;creep(w,1.9);pounce(w);rest(w);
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
  w.hunt.hear(w.mate,[1,-6,2,-1,.76]);run(w,.4);assert(w.mate.tumble<-.05,'backwards as well');run(w,1);assert(!w.mate.tumble);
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
// ---- Lili, led by the game, is so glad that she spoils it. She is sorry at once, and there is a feather
{
  let sorry=0;
  for(const season of ['summer','winter','summer','winter']){
    const w=begin(season),f=w.birds.flocks[0];put(w,f,4.8);const l=gap(w.cat,f);Object.assign(w.dog,{x:w.cat.x+(w.cat.x-f.x)/l*1.2,z:w.cat.z+(w.cat.z-f.z)/l*1.2,way:[],goal:null});run(w,.3);start(w,{kind:'flock',plan:'spoil'});
    until(w,()=>w.hunt.phase!=='creep'||!w.hunt.on||w.hunt.end==='grump',20,'she never comes');if(w.hunt.end!=='grump')continue;const bag=w.hunt.feathers;until(w,()=>!w.hunt.on,16,'he is cross for ever');
    assert.equal(count(w,'+spoil'),1);assert.equal(count(w,'+grump'),1);assert.equal(count(w,'+peace'),1,'she is not sorry');assert(w.hunt.feathers===bag+1&&w.cat.plume>0);assert(!Object.keys(w.hunt.feuds).length);run(w,3);assert(!w.cat.fun&&!lies(w.cat));sorry++
  }
  assert(sorry>=3,'she spoilt it only '+sorry+' times')
}
// ---- Several players on a slow post: each has pigeons of his own, and all see the same hunt
{
  const dress=(p,season)=>{const w=p.walk;w.hunt=makeHunt({walk:w,nav,season,random,emit:(n,d)=>p.log.push([n,d])});w.birds=makePigeons(new T.Scene(),spots,season);w.threats=[w.dog,w.girl,w.cat];w.wt=0;w.hunt.alone=null};
  const party=(season,heroes)=>{const y=post({season,lag:[.05,.4]}),ps=heroes.map((h,i)=>{const p=y.join(h,'P'+i);dress(p,season);return p});y.each=()=>{for(const p of y.players){const w=p.walk;w.wt+=1/30;const n=w.birds.update(1/30,w.wt,w.threats.concat(w.mate.out?[w.mate]:[]),w.hunt.guests);if(n)w.flock(n);for(const b of w.birds.birds)assert(Number.isFinite(b.x+b.y+b.z))}};return {y,ps}};
  const place=(p,f,far,a)=>{const w=p.walk;for(let k=0;k<48;k++){const q={x:f.x+Math.sin(a+k*.13)*far,z:f.z+Math.cos(a+k*.13)*far};if(nav.valid(q.x,q.z,.4)&&nav.clear(q,f)){Object.assign(w.lead(),{x:q.x,z:q.z,way:[],goal:null});return}}assert.fail('no place')};
  const drive=(p,want)=>q=>{if(q!==p)return null;const h=p.walk.hunt;if(!h.on||h.phase!=='creep'||h.d<=want||p.walk.action().id==='freeze')return null;const s=h.spot(h.flock),l=h.d||1;return {x:(s.x-p.walk.cat.x)/l*.8,z:(s.z-p.walk.cat.z)/l*.8}};
  // Neither in his paws nor on the way home for ever. A gift may walk behind him.
  const hangs=w=>w.hunt.guests.some(g=>g.now)||w.birds.birds.some(b=>b.k&&!b.guest);
  let shown=0,messages=0,seconds=0;seed=71;
  for(const [season,want,how] of [['summer',1.9,'right'],['winter',1.9,'right'],['summer',2.75,'far'],['winter',1.2,'near']]){
    const {y,ps:[c,g,d]}=party(season,['cat','girl','dog']),f=()=>c.walk.birds.flocks[0];place(c,f(),4.6,0);place(g,f(),4.2,1.6);place(d,f(),5.2,-1.6);y.run(2);
    c.walk.play('guest',c.walk.hunt.stalk);c.walk.hunt.deck={kind:'flock'};y.run(.8);assert(c.walk.hunt.on);
    // Her crumbs and Lili's «вуф» arrive in his hunt.
    const p=g.walk.hunt.prey();assert(p&&p.cat===g.walk.cat,'she does not see that he hunts');
    for(const q of [g,d]){const o=q.walk.games.find('hunt').offers(q.walk.lead())[0];assert(o&&/^hunt-/.test(o.id),q.hero+' cannot help');assert(q.walk.games.find('hunt').wish(),'no bubble');if(q===g)q.walk.play('guest',o.scene)}
    y.run(3);assert(c.log.some(([n,v])=>n==='game'&&v.what==='crumbs'),'her crumbs never arrive');assert(gap(c.walk.birds.flocks[0],g.walk.birds.flocks[0])<.9,'two flocks in two places');
    const before=c.sizes.length;let far=0,t=0,flown=0,peeps=0;
    while(c.walk.hunt.on&&t<90){
      const h=c.walk.hunt;if(h.phase==='creep'&&h.d<=want&&c.walk.action().id==='pounce')c.walk.use();if(h.phase==='fly'&&random()<.1)c.walk.use();
      y.run(1/30,drive(c,want));t+=1/30;for(const q of [g,d]){far=Math.max(far,h.phase==='creep'?gap(c.walk.birds.flocks[0],q.walk.birds.flocks[0]):0);const s=q.walk.hunt.films.get(q.walk.cat);if(s&&s.name)flown+=1/60;if(q.walk.hunt.peep())peeps++;assert(!q.walk.hunt.on)}
    }
    assert(t<90,'it never ends');const got=c.walk.hunt.how;assert(got===how||how==='near'&&got==='gone',how+' became '+got);
    assert(far<1.6,'the flocks are '+far.toFixed(1)+' m apart');assert(flown>.6,'nobody sees his face: '+flown.toFixed(1));assert(peeps>5||!c.log.some(([n,v])=>n==='game'&&v.what==='look'),'no «?» on the other screens');shown+=flown;
    // Not one message per frame.
    messages+=c.log.length;seconds+=t;const talk=g.heard.filter(([h,n,v])=>n==='game'&&h==='cat').length;assert(talk<30+t*2.2,talk+' words in '+t.toFixed(0)+' s');
    y.run(9);for(const q of y.players){assert(!q.walk.hunt.prey(),'a hunt without an end');for(const fl of q.walk.birds.every)assert(!fl.host,'the birds wait for ever');assert(!hangs(q.walk),'a bird hangs in the air')}
    assert(!g.log.some(([n,v])=>n==='game'&&v.what==='medal'&&/^hunt/.test(v.id)),'a medal for somebody else')
  }
  // He leaves in the middle of it, somebody comes late, he becomes another hero, the weather turns.
  for(let i=0;i<22;i++){
    const {y,ps:[c,g]}=party(i%2?'winter':'summer',['cat','girl']),f=c.walk.birds.flocks[0];place(c,f,4.4,0);place(g,f,4.6,1.8);y.run(1.6);c.walk.play('guest',c.walk.hunt.stalk);c.walk.hunt.deck={kind:i%3?'flock':'guard'};
    let t=0;const till=.4+i*.42;while(t<till){const h=c.walk.hunt;if(h.on&&h.d<=1.9&&h.phase==='creep'&&c.walk.action().id==='pounce')c.walk.use();y.run(1/30,drive(c,1.9));t+=1/30}
    const late=y.join('dog','L');dress(late,y.season);y.run(2);
    if(i%4===0)y.leave(c);else if(i%4===1)y.move(c,'red');else if(i%4===2)c.walk.stop();else{const w=c.walk;w.stop();c.dress('summer');c.crew.bind(c.walk);c.walk.who='girl';c.walk.swap('cat');dress(c,'summer')}
    y.run(9);for(const q of y.players){const w=q.walk;assert(!w.hunt.prey(),'case '+i+': still hunting');for(const fl of w.birds.every)assert(!fl.host,'case '+i+': the birds wait for ever');assert(!hangs(w),'case '+i+': a bird hangs in the air');for(const a of [w.cat,w.mate])assert(!(Math.abs(a.tilt||0)>.02),'case '+i+': he hangs there')}
  }
  // Two cats on one flock: nothing breaks, and each of them gets his own bird.
  for(let i=0;i<6;i++){
    const {y,ps:[a,b]}=party(i%2?'winter':'summer',['cat','red']),f=a.walk.birds.flocks[i%2];place(a,f,4.2,0);place(b,f,4.2,1.7);y.run(1.6);a.walk.play('guest',a.walk.hunt.stalk);y.run(.7);b.walk.play('guest',b.walk.hunt.stalk);let t=0;
    while((a.walk.hunt.on||b.walk.hunt.on)&&t<100){for(const p of [a,b]){const h=p.walk.hunt;if(h.phase==='creep'&&h.d<=2&&h.on&&p.walk.action().id==='pounce')p.walk.use()}y.run(1/30,q=>drive(q,2)(q));t+=1/30}
    assert(t<100,'two cats never end');y.run(9);for(const p of [a,b])assert(p.walk.birds.every.every(f=>!f.host)&&!hangs(p.walk),'two cats: something is left')
  }
  // ---- Whoever runs, barks or shouts near them has spoilt it. The cat grumbles at him, and he may make it up.
  const cross=(season,hunter,other,how,more=0)=>{
    const {y,ps}=party(season,[hunter,other,...(more?['dog']:[])]),[c,g]=ps,f=c.walk.birds.flocks[0];place(c,f,4.4,0);place(g,f,how==='far'?7.4:5.2,1.7);if(more)place(ps[2],f,8.5,-1.8);y.run(2);
    const w=c.walk,h=w.hunt;h.deck={kind:'flock',plan:''};w.play('guest',h.stalk);y.run(1.2);assert(h.on);const l=g.walk.lead(),n=hunter==='red'?3:2;
    const saw=(p,what)=>p.log.filter(([n,v])=>n==='game'&&v.game==='hunt'&&v.what===what).length;return {y,ps,c,g,f,w,h,l,n,saw}
  };
  const heads=q=>{for(const p of q.y.players)p.walk.birds.shout(q.l.x,q.l.z,q.soft||false)};
  let made=0;
  for(const [season,hunter,other,how] of [['summer','cat','girl','run'],['winter','red','girl','run'],['summer','cat','dog','bark'],['winter','cat','girl','call'],['summer','red','cat','call'],['winter','cat','red','run']]){
    const q=cross(season,hunter,other,how),{y,c,g,w,h,l,saw}=q,name=hunter+' '+other+' '+how;
    if(how==='run'){for(let t=0;t<4&&h.phase==='creep';t+=1/30){const b=g.walk.lead(),d=gap(b,q.f)||1;y.run(1/30,p=>p===g?{x:(q.f.x-b.x)/d,z:(q.f.z-b.z)/d}:null)}}
    else{q.soft=how==='call';heads(q);y.run(.2)}
    assert(h.end==='grump'&&!q.f.grounded,name+': nobody is scared: '+h.end+' '+h.phase);y.run(1.3);assert(w.cat.fun&&w.cat.fun.lash>.5&&w.cat.fun.droop>.5,name+': he does not lash his tail');
    assert(Math.abs(Math.atan2(Math.sin(w.cat.heading-Math.atan2(l.x-w.cat.x,l.z-w.cat.z)),Math.cos(w.cat.heading-Math.atan2(l.x-w.cat.x,l.z-w.cat.z))))<.9,name+': he looks elsewhere');
    y.run(2.6);for(const p of y.players){assert.equal(saw(p,'grump'),1,name+': '+p.hero+' hears nothing of it');assert(Object.keys(p.walk.hunt.feuds).length===1,p.hero+' does not know that he is cross')}
    assert(!h.on&&!w.busy(),name+': he has to stay');const bag=h.feathers,o=g.walk.games.find('hunt').offers(g.walk.lead())[0];assert(o&&o.id==='hunt-peace'&&o.label==='Мир!',name+': no way to make it up');assert.equal(g.walk.games.find('hunt').wish().icon,'hunt-peace');assert(!c.walk.games.find('hunt').offers(w.lead()).length,'he makes it up with himself');
    o.tap();for(let t=0;t<9&&Object.keys(h.feuds).length;t+=.1)y.run(.1);y.run(.8);for(const p of y.players){assert.equal(saw(p,'peace'),1,name+': no peace on the screen of '+p.hero);assert(!Object.keys(p.walk.hunt.feuds).length)}
    assert(h.feathers===bag+1&&w.cat.plume>0,name+': no feather');made++;y.run(6);assert(!w.cat.fun&&!(Math.abs(w.cat.tilt||0)>.02)&&!lies(w.cat),name+': something is left: '+JSON.stringify(w.cat.fun));for(const fl of w.birds.every)assert(!fl.host)
  }
  {
    // On tiptoe one may come along, from further away one may bark, and he may miaow himself.
    let q=cross('summer','cat','girl','run');for(let t=0;t<3;t+=1/30)q.y.run(1/30,p=>p===q.g?{x:.55*Math.sin(t*3),z:.55*Math.cos(t*3)}:null);assert(q.h.on&&q.h.phase==='creep','a quiet friend scares them: '+q.h.end);q.h.call();q.y.run(.3);assert(q.h.on&&q.h.phase==='creep','his own voice');
    q=cross('winter','cat','dog','far');heads(q);q.y.run(.4);assert(q.h.on&&q.h.phase==='creep','a bark from afar: '+q.h.end);
    // Nobody says sorry: it passes. And whoever has done it, or he himself, is gone in the middle of it.
    q=cross('summer','cat','girl','call');q.soft=true;heads(q);q.y.run(5);assert(Object.keys(q.h.feuds).length);q.y.run(14);for(const p of q.y.players){assert(!Object.keys(p.walk.hunt.feuds).length&&q.saw(p,'huff')===1,'cross for ever');assert(!p.walk.cat.fun)}
    q=cross('summer','cat','girl','call',1);q.soft=true;heads(q);q.y.run(1.5);q.y.leave(q.g);q.y.run(18);for(const p of q.y.players)assert(!Object.keys(p.walk.hunt.feuds).length&&!p.walk.cat.fun,'she has gone, and '+p.hero+' sees him cross for ever');
    q=cross('winter','cat','girl','call',1);q.soft=true;heads(q);q.y.run(1.5);q.y.leave(q.c);q.y.run(18);for(const p of q.y.players)assert(!Object.keys(p.walk.hunt.feuds).length&&!p.walk.cat.fun,'he has gone, and '+p.hero+' sees him cross for ever');
    // Another game begins for all of them in the middle of it.
    q=cross('summer','cat','girl','call',1);q.soft=true;heads(q);q.y.run(1);const card=q.g.walk.games.rounds.cards.find(k=>!q.g.walk.games.rounds.why(k.name));assert(card,'no round');q.g.walk.games.rounds.start(card.name);q.y.run(1);q.c.walk.games.rounds.join();q.y.run(18);assert(!q.h.on&&!Object.keys(q.h.feuds).length,'cross in the middle of another game')
  }
  console.log('With others: four hunts in',seconds.toFixed(0)+' s, his face',shown.toFixed(0)+' s on their screens; 22 times cut off, 6 times two cats')
}
// ---- Mashing: 30 000 random steps with stick, taps, arrows, heroes and stops at once
let hunts=0,feathers=0,wilds=0;
for(let round=0;round<4;round++){
  const w=begin(round%2?'winter':'summer',round===3);let x=0,z=0;put(w,w.birds.flocks[0],5);
  for(let i=0;i<7500;i++){
    const h=w.hunt.on,wild=w.hunt.wild;
    if(random()<.03){const a=random()*7,k=random()<(h?.5:.45)?0:random()<.5?.4:1;x=Math.sin(a)*k;z=Math.cos(a)*k;if(h&&random()<.6){const f=w.hunt.flock,l=gap(f,w.cat)||1;x=(f.x-w.cat.x)/l*k;z=(f.z-w.cat.z)/l*k}}
    if(random()<(h?.02:.05))w.use();
    if(random()<(h?.0015:.004))w.swap(['girl','dog','cat','cat',undefined][Math.floor(random()*5)]);
    if(random()<.012)w.hop();if(random()<(h?.0015:.004))w.stop();if(random()<.004)w.hunt.call();if(random()<.01)w.hunt.look();
    if(random()<.01)w.hunt.tap({x:w.cat.x+random()*8-4,z:w.cat.z+random()*8-4});
    if(random()<.012)w.send(random()<.7?w.birds.flocks[Math.floor(random()*w.birds.flocks.length)]:{x:random()*56-36,z:random()*108-36});
    if(random()<.007){if(w.who!=='cat')w.swap('cat');if(w.hunt.offers().length)w.play('guest',w.hunt.stalk)}
    if(random()<.003)w.hunt.crumbs(w.cat.x+random()*6-3,w.cat.z+random()*6-3);if(random()<.003)w.hunt.drive(w.dog.x,w.dog.z);
    if(random()<.004)w.hunt.word(Math.floor(random()*10),random()<.5?2:3,...Array.from({length:Math.floor(random()*7)},()=>random()*26-4));
    if(w.over)w.over=false;
    const dt=random()<.05?.085:.02;step(w,dt,x,z);
    if(!h&&w.hunt.on)hunts++;if(!wild&&w.hunt.wild)wilds++
  }
  feathers+=w.hunt.feathers;assert(w.touch>.2,'touched while mashing: '+w.touch.toFixed(2));
  w.stop();run(w,1);assert(!lies(w.cat)&&!w.hunt.on)
}
assert(hunts>15&&feathers>0,hunts+' hunts, '+feathers+' feathers');
console.log('PASS · the hunt for pigeons: 30000 random steps with',hunts+' hunts,',wilds+' of a free cat and',feathers+' feathers')
