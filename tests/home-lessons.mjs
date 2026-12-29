// Lessons at the desk (src/home/lessons.js) without a page: Lili alone, the girl with Lili beside her, a cat on the
// page and a whisper over a slow line, somebody who goes without a word, two who sit down at once, a stop at any moment.
import assert from 'node:assert/strict';
import {navigation} from '../src/navigation.js';
import {resetJump,settle,leapStep,driveScale,settleTimers} from '../src/leap.js';
import {makeHousehold,paces} from '../src/home-crew.js';
import {makeHomeGames} from '../src/home/games.js';
import {seat,at,beside,page,SIGH,LIE,lessonsMedals} from '../src/home/lessons.js';
import {readPage} from '../src/home/lesson-pages.js';
import {decode,codeOf} from '../src/study-topics.js';
import {roomAt} from '../src/world.js';
import {heroes} from '../src/yard/crew.js';
import {blocks} from './home-floor.mjs';
const nav=navigation(blocks()),{hypot,PI}=Math,roomOf=p=>{const r=roomAt(p.x,p.z);return r?r.id:''},gap=(a,b)=>hypot(a.x-b.x,a.z-b.z);
let seed=7;const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
for(const p of [at,beside]){assert(nav.valid(p.x,p.z,.252)&&roomOf(p)==='playroom');assert(nav.path({x:0,z:-2},[p]).length)}
assert(gap(at,seat)<.9&&gap(page,seat)<.7&&lessonsMedals.length===2);

function person(s){
  const p={s,route:[],events:[],stick:null},me=()=>p.house?p.house.hero:'dog',body=h=>p.house?p.house.here(h)?p.house.body(h):null:h==='dog'?p.solo:null;
  const go=q=>{p.route=nav.path(s.p,[q]);if(p.route.length)p.route.push({x:q.x,z:q.z})},halt=()=>{p.route=[];s.speed=0};
  p.play=()=>{
    const host={me,body,nav,nooks:null,here:h=>!!body(h),live:h=>p.house?h===me()||p.house.crew.here(h):h==='dog',mine:h=>p.house?h===me()||p.house.crew.mine(h):h==='dog',other:()=>false,free:()=>true,room:()=>roomOf(s.p),roomOf,go,halt,film:()=>false};
    p.games=makeHomeGames({host,random,emit:d=>p.events.push(d),tell:(...v)=>{assert(v.length<=9&&v.every(Number.isFinite),v);if(p.house)p.house.tell('game',...v)}});
    s.games={holds:p.games.holds,fit:p.games.fit,keeps:p.games.keeps,nooks:p.games.nooks};p.desk=p.games.find('lessons');p.rounds=p.games.rounds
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
    const v=p.games.view();if(v){for(const k in v)assert(typeof v[k]!=='number'||Number.isFinite(v[k]),k);assert(roomOf(v)==='playroom'&&nav.valid(v.x,v.z,.05),'the lens is in the furniture '+JSON.stringify(v))}
  };
  p.tap=()=>{const o=p.games.button();if(o)p.games.press();return o?o.id:''};p.count=w=>p.events.filter(e=>e.game==='lessons'&&e.what===w).length;return p
}
const state=(x,z)=>{const s={mode:'chase',p:{x,y:.018,z},heading:PI,speed:0,room:'hall',activity:0,floor:.018,bark:0};resetJump(s);return s};
function alone(){
  const s=state(8.2,-3.3);s.mode='free';const p=person(s);p.solo={hero:'dog'};for(const k of ['x','y','z'])Object.defineProperty(p.solo,k,{get:()=>s.p[k],set(v){s.p[k]=v}});Object.defineProperty(p.solo,'pace',{get:()=>s.speed*2.42,set(v){s.speed=v/2.42}});
  for(const k of ['heading','speed','air','v','windup','impact','floor','fun','bark','quiet'])Object.defineProperty(p.solo,k,{get:()=>s[k],set(v){s[k]=v}});
  p.play();p.run=(sec,dt=1/30)=>{for(let n=Math.round(sec/dt);n--;)p.drive(dt)};return p
}
function flats({lag=[.05,.3],lose=0}={}){
  let t=50;const seats=[null,null,null,null],players=[],mail=[],f={players,lose,
    join(hero,name,q={x:8.3,z:-3.2}){
      const i=heroes.indexOf(hero);seats[i]=name;const s=state(q.x,q.z),p=person(s);p.hero=hero;
      const send=m=>{const text=JSON.stringify({t:'m',...m});assert(!text.includes('null'),text);for(const q of players)if(q!==p){if(f.lose&&random()<f.lose)continue;const at=Math.max(q.last||0,t+lag[0]+random()*(lag[1]-lag[0]));q.last=at;mail.push({at,to:q,h:i,m:JSON.parse(text)})}return true};
      p.house=s.house=makeHousehold({s,nav,hero,seats,send,random,now:()=>t,held:a=>p.games&&p.games.holds(a),emit:(n,d)=>{if(n==='come'&&p.games)p.games.greet(d.hero)},toys:{pack:m=>m,receive(){},reset(){}},hear:(h,n,v)=>{if(n==='game')p.games.hear(h,v)}});
      Object.assign(s.p,{x:q.x,z:q.z});p.play();players.push(p);for(const q of players)q.house.seats(seats);return p
    },
    leave(p,silent){if(silent)p.house.tell=()=>{};p.games.close();seats[heroes.indexOf(p.hero)]=null;p.house.close();players.splice(players.indexOf(p),1);for(const q of players)q.house.seats(seats)},
    run(sec,dt=1/30){for(let n=Math.round(sec/dt);n--;){t+=dt;for(let i=0;i<mail.length;)if(mail[i].at<=t){const {to,h,m}=mail.splice(i,1)[0];if(players.includes(to))to.house.take(h,m)}else i++;for(const p of players){p.house.frame(dt);p.drive(dt)}}}};return f
}
const clean=(p,why)=>{assert(!p.games.busy()&&!p.games.view(),why+': busy');for(const h of heroes){const b=p.house?p.house.here(h)&&p.house.body(h):h==='dog'&&p.solo;if(!b)continue;assert(!b.fun||!b.fun.k,why+': '+h+' keeps a pose');if(!p.house||p.house.crew.mine(h)||h===p.hero)assert(nav.valid(b.x,b.z,.2)&&b.y<.1,why+': '+h+' is left in the furniture '+b.x.toFixed(2)+' '+b.y.toFixed(2)+' '+b.z.toFixed(2))}};
{ // ---- Lili alone: the button, up on the chair, the book, a right one, a slip, down again
  const p=alone();p.run(.5);p.games.send(at);p.run(3);assert.equal(p.tap(),'lessons-go');p.run(1.5);assert.equal(p.desk.now.who,'dog');p.run(SIGH);assert.equal(p.count('open'),1);assert(p.solo.y>.45&&gap(p.solo,seat)<.1&&p.solo.fun.k===1);assert(p.games.view().tx);
  for(const m of ['ask','right','wrong','end']){p.desk.feel(m);p.run(.6)}assert.equal(p.count('mood'),3);p.stick={x:1,z:0};p.run(1);assert(gap(p.solo,seat)<.1,'the stick pulls her off the chair');p.stick=null;p.desk.leave();p.run(.5);assert.equal(p.count('shut'),1);
  // The lesson was done: the break, his face in the lens, and the stick calls it off.
  assert(p.events.some(e=>e.what==='up'&&e.glad)&&p.desk.now.cheer&&p.games.view(),'no break');p.run(6);clean(p,'Lili');
  // From the card in the window, and the arrow gets her down.
  const c=p.games.menu().find(c=>c.id==='lessons');c.go();p.run(6);assert.equal(p.desk.now.who,'dog');assert(p.games.jump());p.run(.3);clean(p,'the arrow');
  for(let i=0;i<14;i++){p.games.send(at);p.run(1.6);p.tap();p.run(.2+i*.35);if(i%2)p.games.stop();else p.games.close();p.run(.4);clean(p,'stopped '+i)}
}
for(const lose of [0,.2]){ // ---- The girl, Lili led by the game sits beside her; then a cat and somebody who whispers
  const f=flats({lose}),a=f.join('girl','A');f.run(1.5);a.games.send(at);f.run(3);a.tap();f.run(8);assert.equal(a.desk.now.who,'girl');assert(a.count('open'));const d=a.house.body('dog');assert(gap(d,beside)<.5&&d.fun&&d.fun.sit===1,'Lili does not sit beside her '+gap(d,beside).toFixed(2));
  a.desk.feel('right');f.run(1);const c=f.join('cat','C',{x:8.6,z:-3.3});f.run(2);if(!lose)assert.equal(c.desk.now.who,'girl','the late one does not see who sits there');else c.desk.hear('girl',1,0,3,a.desk.now.session);
  c.games.send(beside);f.run(3);assert.equal(c.games.action()&&c.games.action().id,'lessons-look',JSON.stringify(c.games.action()));
  const prank=c.games.extras().find(o=>o.id==='lessons-visit');assert(prank,'the cat cannot lie on the page');prank.tap();f.run(2.5);assert.equal(c.desk.lie.who,'cat');assert(c.s.p.y>.7,'he does not lie on the desk '+c.s.p.y);if(!lose)assert.equal(a.count('lie'),1);
  f.run(LIE);assert(!c.desk.lie.who&&!c.games.busy()&&(!c.house.body('cat').fun||!c.house.body('cat').fun.k)&&nav.valid(c.s.p.x,c.s.p.z,.2)&&c.s.p.y<.1,'the cat stays on the desk');c.games.menu().find(q=>q.id==='lessons').go();f.run(.5);assert.equal(c.count('book'),1,'the chair is taken: the book opens where he is');
  a.desk.leave();f.run(1.5);if(!lose)assert(!c.desk.now.who);clean(a,'the girl');
}
{ // ---- Whoever does sums goes without a word; two sit down at the same moment
  const f=flats(),a=f.join('girl','A',{x:8.1,z:-3.9}),c=f.join('cat','C',{x:8.1,z:-3.6});f.run(1.5);c.games.send(at);f.run(2.5);c.tap();f.run(3);assert.equal(a.desk.now.who,'cat');f.leave(c,true);f.run(3);assert.equal(a.desk.now.who,'','the chair stays taken');clean(a,'gone without a word');
  const d=f.join('red','D',{x:8.1,z:-3.5});f.run(1.5);for(const p of [a,d]){p.games.send(at);}f.run(2.5);a.games.w.play(function*(){},{});const s=[a,d].map(p=>p.tap());f.run(4);assert(s.includes('lessons-go'));assert.equal(a.desk.now.who,d.desk.now.who,'each sees somebody else on the chair');for(const p of [a,d])p.games.stop();f.run(1.5);for(const p of [a,d])clean(p,p.hero)
}
{ // ---- His good-bye is lost, and his hallo: it comes right by itself
  const f=flats(),a=f.join('girl','A',{x:8.1,z:-3.9}),c=f.join('cat','C',{x:8.1,z:-3.4});f.run(1.5);f.lose=1;a.games.send(at);f.run(2.5);a.tap();f.run(1.5);assert.equal(c.desk.now.who,'');f.lose=0;f.run(4);assert.equal(c.desk.now.who,'girl','nobody told him');
  f.lose=1;a.desk.leave();f.run(.5);f.lose=0;a.games.send({x:8.4,z:-3});f.run(4);assert.equal(c.desk.now.who,'','she sits there for ever');clean(c,'the lost good-bye');clean(a,'her own')
}
// A page is just a few numbers. Reject impossible tasks, progress, choices and steps.
const code=codeOf('over',2,674),pageOf=(stage=0,choice=-1,barks=-1)=>({code,total:5,at:2,stage,choice,barks,eaten:0,redo:false});
for(const q of [[999999,500,0,-1,0],[code,505,0,-1,0],[code,500,1,4,0],[code,500,46,2,0],[code,500,0,110,0],[code,500,1,1,2],[code,500,1,1.5,0]])assert.equal(readPage(...q),null);
assert.deepEqual(readPage(0,100,0,-1,0).task,decode(0));assert.equal(readPage(code,2019,0,109,16).barks,99);
const last=(p,what)=>p.events.filter(e=>e.game==='lessons'&&e.what===what).pop();
{
  // Four players. The parent arrives mid-lesson, the others join during the explanation.
  const f=flats(),a=f.join('girl','A',at);f.run(1.5);a.tap();f.run(4);assert(a.desk.now.open);
  const id=a.desk.now.session,write=a.desk.pages.write;
  write(pageOf());const b=f.join('dog','B',beside);f.run(2);
  assert.equal(b.count('page'),0);assert.equal(b.tap(),'lessons-look');
  f.lose=1;f.run(.8);f.lose=0;f.run(2);assert.equal(b.count('page'),1);
  assert.deepEqual(last(b,'page').page.task,decode(code));assert.deepEqual(last(a,'readers').heroes,['dog']);
  assert(b.games.busy()&&b.games.view()&&b.games.has(b.house.body('dog')));
  const wrong=(decode(code).options.indexOf(decode(code).answer)+1)%4;
  assert(b.desk.pages.point(wrong));f.run(1);assert.equal(last(a,'point').i,wrong);assert.equal(a.count('point'),1);
  // A tap on the old question cannot become a hint on the next one.
  write(pageOf(1,wrong));f.run(.9);assert.equal(last(b,'page').page.choice,wrong);
  a.desk.hear('dog',7,id,1,wrong);assert.equal(a.count('point'),1);
  f.lose=1;write(pageOf(2,wrong));f.run(.6);f.lose=0;f.run(4);
  assert.equal(last(b,'page').page.stage,2,'a lost page was not recovered');
  const count=b.count('page');
  for(const [who,session,rev] of [['girl',id,1],['girl',id+1,4],['cat',id,4],['girl',id,3]])b.desk.hear(who,5,session,rev,code,502,0,-1,0);
  assert.equal(b.count('page'),count,'stale or duplicate page');
  const c=f.join('cat','C',beside),d=f.join('red','D',{x:3,z:-2});f.run(2);
  assert.equal(c.tap(),'lessons-look');assert(!d.games.extras().some(o=>o.id==='lessons-visit'));
  d.games.menu().find(o=>o.id==='lessons-look').go();f.run(9);
  for(const p of [b,c,d])assert.equal(last(p,'page')?.page.stage,2,p.hero);
  assert.deepEqual(last(a,'readers').heroes.slice().sort(),['cat','dog','red']);
  for(const [x,y] of [[b,c],[b,d],[c,d]])assert(gap(x.s.p,y.s.p)>.45,'overlapping visitors');
  // The same new clock, picture story and units on all three visitors' screens.
  for(const code of [760043,850001,899399]){
    write({...pageOf(),code});f.run(.8);
    for(const p of [b,c,d])assert.deepEqual(last(p,'page').page.task,decode(code),p.hero)
  }
  const beforeClose=b.count('page');
  b.desk.pages.close();f.run(.7);assert(!b.games.busy()&&!b.games.view()&&!b.games.has(b.house.body('dog')),'closed my view');
  assert(a.desk.now.open&&c.desk.now.looking&&d.desk.now.looking);
  write(pageOf(0,-1,10));write(pageOf(0,-1,11));write(pageOf(0,-1,0));f.run(.9);
  assert.equal(last(c,'page').page.barks,0);assert.equal(b.count('page'),beforeClose);
  f.leave(d,true);f.run(1);assert.deepEqual(last(a,'readers').heroes,['cat']);
  const n=c.count('shut');a.desk.leave();f.run(1.6);assert.equal(c.count('shut'),n+1);clean(c,'pupil got up');
  c.desk.hear('girl',1,0,3,id);assert(!c.desk.now.who,'old greeting opened the desk again');
}
{
  // A cat is the pupil, a girl looks on. No one should be trapped after a silent departure.
  const f=flats(),a=f.join('cat','C',at),b=f.join('girl','A',beside);
  f.run(2);a.tap();f.run(4);a.desk.pages.write(pageOf());b.tap();f.run(3);assert(b.desk.now.looking&&b.count('page'));
  b.desk.gone('cat');assert(!b.desk.now.looking);a.desk.greet();f.run(1.5);assert.equal(b.desk.now.who,'cat');
  b.tap();f.run(3);assert(b.desk.now.looking);f.leave(a,true);f.run(2);clean(b,'silent departure');assert(!b.desk.now.who&&!b.desk.now.looking)
}
console.log('PASS · lessons at the desk: live pages, four friends, lost and stale messages, alone, with Lili beside, a cat on the page, a whisper, gone, two at once, stopped');
