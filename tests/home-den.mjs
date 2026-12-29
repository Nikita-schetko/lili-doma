// Build a fort in one to four real households, including late arrivals,
// simultaneous actions, lost words, a closed tab and an interruption.
import {corner,door,place} from '../src/home/den.js';
import assert from 'node:assert/strict';
import {navigation} from '../src/navigation.js';
import {resetJump,settle,leapStep,driveScale,settleTimers} from '../src/leap.js';
import {makeHousehold,paces} from '../src/home-crew.js';
import {makeHomeGames} from '../src/home/games.js';
import {roomAt} from '../src/world.js';
import {heroes} from '../src/yard/crew.js';
import {blocks} from './home-floor.mjs';
const nav=navigation(blocks()),{hypot,PI}=Math,roomOf=p=>{const r=roomAt(p.x,p.z);return r?r.id:''},gap=(a,b)=>hypot(a.x-b.x,a.z-b.z);
let seed=+process.env.SEED||7;const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
function person(s){
  const p={s,route:[],events:[],stick:null},me=()=>p.house?p.house.hero:'dog',body=h=>p.house?p.house.here(h)?p.house.body(h):null:h==='dog'?p.solo:null;
  const go=q=>{p.route=nav.path(s.p,[q]);if(p.route.length)p.route.push({x:q.x,z:q.z})},halt=()=>{p.route=[];s.speed=0};
  p.play=()=>{
    const host={me,body,nav,nooks:null,here:h=>!!body(h),live:h=>p.house?h===me()||p.house.crew.here(h):h==='dog',mine:h=>p.house?h===me()||p.house.crew.mine(h):h==='dog',other:()=>false,free:()=>true,room:()=>roomOf(s.p),roomOf,go,halt,film:()=>false};
    p.games=makeHomeGames({host,random,emit:d=>p.events.push(d),tell:(...v)=>{assert(v.length<=9&&v.every(Number.isFinite),v);if(p.house)p.house.tell('game',...v)}});
    s.games={holds:p.games.holds,fit:p.games.fit,keeps:p.games.keeps,nooks:p.games.nooks};p.den=p.games.find('den');p.rounds=p.games.rounds
  };
  p.drive=dt=>{
    const cat=/cat|red/.test(me()),q=p.stick;s.room=roomOf(s.p);settleTimers(s,dt);p.games.button();
    for(let k=0;k<2;k++)p.games.tick(dt/2,{x:q?q.x:0,z:q?q.z:0,a:q?q.x:0,f:q?-q.z:0});
    for(let k=0;k<2;k++){
      if(p.games.steer(0,q?1:0,dt/2)){p.route=[];continue}if(q){p.route=[];p.games.call()}
      while(p.route.length&&gap(p.route[0],s.p)<.03)p.route.shift();let v=q;if(!v&&p.route.length){const b=p.route[0],d=gap(b,s.p);v={x:(b.x-s.p.x)/d,z:(b.z-s.p.z)/d}}
      const x=v?v.x:0,z=v?v.z:0,n=Math.min(1,hypot(x,z)),ox=s.p.x,oz=s.p.z;s.speed=n;if(n>.015)s.heading=Math.atan2(x,z);
      leapStep(s,s.p,dt/2,cat);const w=dt/2*driveScale(s,cat)*paces[me()]*p.games.speed();s.floor=nav.move(s.p,x*w,z*w);settle(s,s.p);if(hypot(s.p.x-ox,s.p.z-oz)<2e-5&&!s.air)s.speed=0
    }
    const v=p.games.view();if(v){for(const k in v)assert(typeof v[k]!=='number'||Number.isFinite(v[k]),k);assert(roomOf(v)==='lounge'&&nav.valid(v.x,v.z,.05),'the lens is in the furniture '+JSON.stringify(v))}
  };
  p.tap=()=>{const o=p.games.button();if(o)p.games.press();return o?o.id:''};p.count=w=>p.events.filter(e=>e.game==='den'&&e.what===w).length;return p
}
const state=(x,z)=>{const s={mode:'chase',p:{x,y:.018,z},heading:PI,speed:0,room:'hall',activity:0,floor:.018,bark:0};resetJump(s);return s};
function alone(){
  const s=state(-1.28,-2.83);s.mode='free';const p=person(s);p.solo={hero:'dog'};for(const k of ['x','y','z'])Object.defineProperty(p.solo,k,{get:()=>s.p[k],set(v){s.p[k]=v}});Object.defineProperty(p.solo,'pace',{get:()=>s.speed*2.42,set(v){s.speed=v/2.42}});
  for(const k of ['heading','speed','air','v','windup','impact','floor','fun','bark','quiet'])Object.defineProperty(p.solo,k,{get:()=>s[k],set(v){s[k]=v}});
  p.play();p.run=(sec,dt=1/30)=>{for(let n=Math.round(sec/dt);n--;)p.drive(dt)};return p
}
function flats({lag=[.05,.3],lose=0}={}){
  let t=50;const seats=[null,null,null,null],players=[],mail=[],f={players,lose,
    join(hero,name,q={x:-1.31,z:-2.52}){
      const i=heroes.indexOf(hero);seats[i]=name;const s=state(q.x,q.z),p=person(s);p.hero=hero;
      const send=m=>{const text=JSON.stringify({t:'m',...m});assert(!text.includes('null'),text);for(const q of players)if(q!==p){if(f.lose&&random()<f.lose)continue;const at=Math.max(q.last||0,t+lag[0]+random()*(lag[1]-lag[0]));q.last=at;mail.push({at,to:q,h:i,m:JSON.parse(text)})}return true};
      p.house=s.house=makeHousehold({s,nav,hero,seats,send,random,now:()=>t,held:a=>p.games&&p.games.holds(a),emit:(n,d)=>{if(n==='come'&&p.games)p.games.greet(d.hero)},toys:{pack:m=>m,receive(){},reset(){}},hear:(h,n,v)=>{if(n==='game')p.games.hear(h,v)}});
      Object.assign(s.p,{x:q.x,z:q.z});p.play();players.push(p);for(const q of players)q.house.seats(seats);return p
    },
    leave(p,silent){if(silent)p.house.tell=()=>{};p.games.close();seats[heroes.indexOf(p.hero)]=null;p.house.close();players.splice(players.indexOf(p),1);for(const q of players)q.house.seats(seats)},
    run(sec,dt=1/30){for(let n=Math.round(sec/dt);n--;){t+=dt;for(let i=0;i<mail.length;)if(mail[i].at<=t){const {to,h,m}=mail.splice(i,1)[0];if(players.includes(to))to.house.take(h,m)}else i++;for(const p of players){p.house.frame(dt);p.drive(dt)}}}};return f
}
const clean=(p,why)=>{assert(!p.games.busy()&&!p.games.view(),why+': busy');for(const h of heroes){const b=p.house?p.house.here(h)&&p.house.body(h):h==='dog'&&p.solo;if(!b)continue;assert(!b.fun||!b.fun.k,why+': '+h+' keeps a pose');if(!p.house||p.house.crew.mine(h)||h===p.hero)assert(nav.valid(b.x,b.z,.2)&&b.y<.1,why+': '+h+' is left in the furniture '+b.x.toFixed(2)+' '+b.y.toFixed(2)+' '+b.z.toFixed(2))}};
const start=p=>p.games.menu().find(q=>q.id==='den').go();
const pad=(p,i)=>p.games.pads().down(i);
const at=a=>({x:a.z*100+700,y:340-a.y*100,front:true});
function touch(p,phase,v){
  const b=Object.assign(at(v),{at});assert(p.games.finger(phase,b))
}
function pull(p,i){
  touch(p,0,corner(i,0));touch(p,1,corner(i,.52));touch(p,2,corner(i,1))
}
function catchBug(p){
  const a=p.den.s.star,v=place(a.u,a.y,a.v);
  touch(p,0,v);touch(p,2,v)
}
assert(nav.valid(door.x,door.z,.252));
// She can play through by herself, go away and come back. A toy remains hers.
{
  const p=alone();p.run(.55);assert.equal(p.tap(),'den');
  p.run(2);const {s}=p.den;assert(p.den.mine());
  for(const aspect of [.46,1.33,2.2]){s.aspect=aspect;p.run(.3);assert(p.games.view().fov<125)}
  pull(p,0);assert.equal(s.pins,1);p.games.stop();p.run(.2);clean(p,'half built');
  start(p);p.run(2);assert.equal(s.pins,1);pull(p,1);
  assert.equal(s.pins,3);pad(p,2);p.run(2);assert.equal(s.secret,3);assert.equal(p.den.mine().mode,2);
  for(let i=0;i<5;i++){catchBug(p);catchBug(p);assert.equal(s.lights,i+1);p.run(.9)}
  pad(p,0);pad(p,2);p.run(2);assert(p.den.mine().doze>.99);assert.equal(p.den.mine().toy,1);
  assert(p.games.jump());p.run(2);clean(p,'out for a walk');assert.equal(s.lights,5);
  start(p);p.run(2);pad(p,0);assert.equal(p.den.mine().mode,1);p.run(.6);pad(p,2);assert.equal(p.den.mine().mode,2);
  pad(p,1);assert.equal(s.round,1);assert.equal(s.lights,0);
  p.stick={x:.8,z:0};p.run(.6);p.stick=null;p.run(.4);clean(p,'stick');
  p.games.extras().find(q=>q.id==='den-fold').tap();assert(!s.pins&&!s.secret&&!s.lights);
  for(let i=0;i<4;i++){start(p);p.run(.12+i*.43);p.games.close();p.run(.4);clean(p,'closed '+i)}
}
for(const lose of [0,.25]){
  const f=flats(),a=f.join('girl','A'),b=f.join('dog','B');
  f.run(1.5);start(a);start(b);f.run(2.5);
  f.lose=lose;pull(a,0);pull(b,1);f.run(2.7);f.lose=0;f.run(3.5);
  for(const p of [a,b])assert.equal(p.den.s.pins,3,'two corners travel separately');
  pad(a,2);pad(b,1);f.run(2);assert.equal(a.den.s.secret,2);assert.equal(b.den.s.secret,2);
  catchBug(a);catchBug(b);f.run(1.4);assert.equal(a.den.s.lights,1);assert.equal(b.den.s.lights,1);
  const c=f.join('cat','C'),d=f.join('red','D');
  f.run(4);
  for(const p of [c,d]){
    assert.equal(p.den.s.lights,1);assert.equal(p.den.s.secret,2);
    assert(p.den.guests.girl&&p.den.guests.dog);start(p)
  }
  f.run(3);pad(c,1);pad(d,1);f.run(3);
  for(const p of f.players)assert.equal(Object.keys(p.den.guests).length,4);
  f.lose=lose;
  pad(b,1);catchBug(c);pad(a,0);pad(d,2);f.run(2.5);f.lose=0;f.run(3.7);
  for(const p of f.players){
    assert.equal(p.den.s.lights,2);assert.equal(p.den.guests.girl.toy,1);
    assert.equal(p.den.guests.red.mode,3);assert(!p.games.extras().length)
  }
  f.leave(c,true);f.run(2);
  for(const p of f.players)assert(!p.den.guests.cat);
  for(let i=3;i<=5;i++){catchBug(i%2?a:b);f.run(1.8)}
  for(const p of f.players)assert.equal(p.den.s.lights,5);
  a.games.stop();b.games.stop();f.run(2);
  assert(!a.games.extras().some(x=>x.id==='den-fold'),'sleeping guest is still inside');
  d.games.stop();f.run(2);
  // Nobody there any more. First greeting lost, a second one must arrive.
  f.run(12);const late=f.join('cat','Late');f.lose=1;f.run(1.2);f.lose=0;f.run(5.5);
  assert.equal(late.den.s.pins,3);assert.equal(late.den.s.lights,5);
  const fold=d.games.extras().find(x=>x.id==='den-fold');
  assert(fold);f.lose=1;fold.tap();f.run(.7);f.lose=0;f.run(3.7);
  for(const p of f.players)assert.equal(p.den.s.pins,0);
  start(a);start(b);f.run(2.4);pull(a,0);pull(b,1);f.run(2.5);
  pad(a,0);f.run(1);pad(b,0);f.run(.65);
  assert(a.rounds.start('tag'));f.run(.7);assert(!a.den.mine()&&!a.games.view());
  b.games.close();assert(!b.den.mine());assert.equal(a.den.s.pins,3)
}
// She leaves the fort, not the flat. Only her game messages are lost, long
// enough to miss all the repeats. His older snapshot must elicit a correction.
for(const roof of [false,true]){
  const f=flats(),a=f.join('girl','A'),b=f.join('dog','B');
  f.run(1.5);start(a);start(b);f.run(2.5);
  pull(a,0);if(roof){pull(a,1);pad(a,1)}f.run(2);
  const tell=a.house.tell,seat=a.games.all.indexOf(a.den);
  let muted=true,replies=0;
  a.house.tell=(...v)=>{
    if(v[0]==='game'&&v[1]===seat){if(muted)return;replies++}
    tell(...v)
  };
  if(!roof){pull(a,1);pad(a,1)}
  catchBug(a);a.games.stop();f.run(12);
  assert(!a.den.mine()&&b.den.mine()&&!b.den.guests.girl);
  assert.equal(a.den.s.lights,1);assert.equal(b.den.s.lights,0);
  assert.equal(b.den.s.pins,roof?3:1);
  muted=false;
  f.run(6);
  assert.equal(b.den.s.pins,3);assert.equal(b.den.s.secret,2);
  assert.equal(b.den.s.lights,1,'missed a light when the other player left');
  assert(!b.den.guests.girl&&b.den.mine().mode===1);
  f.run(6);assert.equal(replies,1,'stop answering once the fort agrees')
}
console.log('PASS · a blanket fort, real fingers in space, a password, toys, lights, rest, four screens, lag, loss, latecomers, a different round')
