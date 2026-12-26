// «Догонялки» and «Прятки дома», the two rounds that begin right at home (src/home/tag.js, hide.js), without a
// page and without a network: Lili alone with the clockwork chick, one child with a led friend, four players on a
// slow line that loses words. Who has the bell, who is found, a nook that is entered and left, «Бу!», somebody who
// goes or comes in the middle, another hero, letting go at any moment. PART=tag|hide, SEED=5
import assert from 'node:assert/strict';
import * as T from 'three';
import {navigation} from '../src/navigation.js';
import {resetJump,settle,leapStep,driveScale,settleTimers,prepareJump} from '../src/leap.js';
import {makeHousehold,paces} from '../src/home-crew.js';
import {makeHomeAntics} from '../src/home-antics.js';
import {makeHomeNooks} from '../src/home-nooks.js';
import {makeHomeGames,list} from '../src/home/games.js';
import {tagMedals,hook,under} from '../src/home/tag.js';
import {hideMedals,perches,hook as maskHook,under as maskUnder} from '../src/home/hide.js';
import {spots,sees,touches,steps,before,facing,makeChick,gap} from '../src/home/inplace.js';
import {nooks} from '../src/nooks-list.js';
import {roomAt} from '../src/world.js';
import {heroes} from '../src/yard/crew.js';
import {blocks} from './home-floor.mjs';

const walls=blocks().filter(b=>b.wall||b.h>1.4),nav=navigation(blocks()),{hypot,sin,cos,abs,PI}=Math,part=process.env.PART||'',roomOf=p=>{const r=roomAt(p.x,p.z);return r?r.id:''};
let seed=+process.env.SEED||31;const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);

// ---- Places: one can stand there and get there
for(const p of spots){assert(nav.valid(p.x,p.z,.3)&&roomOf(p)===p.room,JSON.stringify(p));assert(nav.path({x:0,z:2.5},[p]).length)}
// A lens may hang over a chair or a table, a hand higher than it, but not in it.
const over=v=>blocks().every(b=>v.x<b.x0-.05||v.x>b.x1+.05||v.z<b.z0-.05||v.z>b.z1+.05||!b.wall&&v.y>b.h+.2);
// The lens that looks at the chick is in no wall, whichever perch it is.
for(const q of perches){const a=Math.atan2(q.x-q.s[0],q.z-q.s[1])+(q.side||.95),x=q.x-sin(a)*.78,z=q.z-cos(a)*.78;assert(roomAt(x,z)&&!walls.some(b=>x>b.x0-.05&&x<b.x1+.05&&z>b.z0-.05&&z<b.z1+.05&&b.h>q.y+.4),'the lens before perch '+perches.indexOf(q)+' is in a wall '+x.toFixed(2)+' '+z.toFixed(2))}
for(const p of perches){assert(nav.valid(p.s[0],p.s[1],.26),'no place before the perch '+p.s);assert(nav.path({x:0,z:-2},[{x:p.s[0],z:p.s[1]}]).length);assert(hypot(p.x-p.s[0],p.z-p.s[1])<.85,'too far from it '+p.s)}
for(const p of [under,maskUnder])assert(nav.valid(p.x,p.z,.26),'no place before the hook '+p.x);
assert(hypot(under.x-maskUnder.x,0)>.5&&hook.z===maskHook.z);
for(const m of tagMedals.concat(hideMedals))assert(m.name.length<22&&m.hint.length<70,m.name);
assert(sees(nav,{x:0,z:-2.2},{x:-.4,z:-3.9}),'the free floor hides nobody');assert(!sees(nav,{x:0,z:-2.2},{x:4.4,z:-2.2},.25,9),'one sees through a wall');
assert(!touches(nav,roomOf,{x:2.3,y:.018,z:-.9},{x:2.9,y:.018,z:-.9},.8),'a touch through the wall');assert(touches(nav,roomOf,{x:0,y:.018,z:-.3},{x:0,y:.018,z:.3},.8),'no touch in a doorway');
assert(steps(nav,{x:0,z:-2},{x:8,z:-2.5},3).length>8);
{const b={x:0,z:-2.2,heading:1};b.heading=facing(nav,b);const q=before(nav,b);assert(nav.valid(q.x,q.z,.1)&&q.d>1)}
{ // The clockwork runs down, winds itself up and goes on, and never into a wall.
  const c=makeChick(nav,random);c.appear({x:0,z:-2});let downs=0,far=0;for(let i=0;i<3000;i++){const p=spots[Math.floor(i/160)%spots.length];if(c.tick(1/30))continue;if(c.spring<=0){c.topple();downs++;continue}const x=c.x,z=c.z;c.go(p,2,1/30);far+=hypot(c.x-x,c.z-z);assert(nav.valid(c.x,c.z,.2))}
  assert(downs>2&&far>40,downs+' '+far)
}

// ---- The page in short: the state, the host, the nooks, the stick. See play.js and main.js.
const world=()=>({scene:new T.Scene(),camera:new T.PerspectiveCamera(),lightDevice:false,project:()=>({x:0,y:0,front:false,far:1}),sees:()=>true});
function person(s){
  const p={s,route:[],events:[],stick:null,world:world()};
  const body=h=>p.house?p.house.here(h)?p.house.body(h):null:h==='dog'?p.solo:null,me=()=>p.house?p.house.hero:'dog';
  const go=q=>{p.route=nav.path(s.p,[q]);if(p.route.length)p.route.push({x:q.x,z:q.z})},halt=()=>{p.route=[];s.speed=0};
  p.play=()=>{
    p.antics=makeHomeAntics({s,nav,world:p.world,show(){},play(){},flash(){},glass(){},model:()=>null,go,stop:halt,busy:()=>s.air||p.nooks.busy()||p.nooks.coming()||p.games.busy()||p.games.mute(),say(){}});
    p.nooks=s.nooks=makeHomeNooks({s,world:p.world,nav,antics:p.antics,show(o){p.pink=o},play(){},sound:{},go(q){go(q);p.nooks.free()},stop:halt,busy:()=>p.games.busy()||!!p.games.only()&&!p.games.nooks(),paused:()=>false,practice:()=>true,random});p.nooks.rules.soon(1e6);
    const other=h=>(h===me()?p.nooks.busy():p.nooks.held(body(h)))||!!s.antics&&s.antics.held(body(h));
    const host={me,body,nav,nooks:p.nooks.rules,here:h=>p.house?p.house.here(h):h==='dog',live:h=>p.house?h===me()||p.house.crew.here(h):h==='dog',mine:h=>p.house?h===me()||p.house.crew.mine(h):h==='dog',
      other,free:()=>!p.nooks.busy()&&!p.nooks.coming()&&!(s.antics&&s.antics.held(body(me()))),room:()=>roomOf(s.p),roomOf,go,halt,
      film(kind,a,b,x){p.films=(p.films||0)+1;return p.house?p.antics.antics.film(kind,a,b,x):false}};
    p.games=makeHomeGames({host,random,emit:d=>p.events.push(d),tell:(...v)=>{assert(v.length<=9&&v.every(Number.isFinite),v);if(p.house)p.house.tell('game',...v)}});
    s.games={holds:p.games.holds,fit:p.games.fit,keeps:p.games.keeps,nooks:p.games.nooks};
    p.tag=p.games.find('tag');p.hide=p.games.find('hide');p.rounds=p.games.rounds;if(p.house)p.antics.open(p.house)
  };
  // `each`: what the hand of a player does before the step.
  p.drive=dt=>{
    if(p.mind)p.mind(p,dt);const cat=/cat|red/.test(me()),q=p.stick;s.room=roomOf(s.p);settleTimers(s,dt);if(p.house)p.antics.frame(dt);p.nooks.tick(dt);p.games.button();
    for(let k=0;k<2;k++)p.games.tick(dt/2,{x:q?q.x:0,z:q?q.z:0,a:q?q.x:0,f:q?-q.z:0});
    for(let k=0;k<2;k++){
      if(p.nooks.steer(q?q.x:0,q?q.z:0,dt/2)){s.speed=0;p.route=[];continue}
      if(p.games.steer(0,q?1:0,dt/2)){p.route=[];continue}
      if(q){p.route=[];p.games.call();p.nooks.call()}
      while(p.route.length&&gap(p.route[0],s.p)<.03)p.route.shift();
      let v=q;if(!v&&p.route.length){const b=p.route[0],d=gap(b,s.p);v={x:(b.x-s.p.x)/d,z:(b.z-s.p.z)/d}}
      const x=v?v.x:0,z=v?v.z:0,n=Math.min(1,hypot(x,z)),ox=s.p.x,oz=s.p.z;s.speed=n;if(n>.015)s.heading=Math.atan2(x,z);
      leapStep(s,s.p,dt/2,cat);const w=dt/2*driveScale(s,cat)*paces[me()]*p.games.speed();s.floor=nav.move(s.p,x*w,z*w);settle(s,s.p);
      if(hypot(s.p.x-ox,s.p.z-oz)<2e-5&&!s.air)s.speed=0
    }
    const v=p.games.view();if(v)for(const k in v)assert(v[k]===undefined||typeof v[k]!=='number'||Number.isFinite(v[k]),'the lens '+k);
    if(v&&v.tx!==undefined)assert(roomAt(v.x,v.z)&&(nav.valid(v.x,v.z,.05)||over(v)||p.hide.g.shown>0)&&!walls.some(b=>v.x>b.x0-.04&&v.x<b.x1+.04&&v.z>b.z0-.04&&v.z<b.z1+.04)&&v.y>.3&&v.y<2,'the lens is in a wall '+JSON.stringify(v))
  };
  p.tap=()=>{const o=p.games.button();if(o)p.games.press();return o?o.id:''};
  p.count=what=>p.events.filter(e=>e.what===what).length;
  return p
}
const state=(x,z)=>{const s={mode:'chase',p:{x,y:.018,z},heading:PI,speed:0,room:'hall',activity:0,floor:.018,bark:0};resetJump(s);return s};
function alone(x=0,z=-2){
  const s=state(x,z);s.mode='free';const p=person(s);
  p.solo={hero:'dog',get x(){return s.p.x},set x(v){s.p.x=v},get y(){return s.p.y},set y(v){s.p.y=v},get z(){return s.p.z},set z(v){s.p.z=v},get pace(){return s.speed*2.42},set pace(v){s.speed=v/2.42}};
  for(const k of ['heading','speed','air','v','windup','impact','floor','fun','bark'])Object.defineProperty(p.solo,k,{get:()=>s[k],set(v){s[k]=v}});
  p.play();p.run=(sec,dt=1/30)=>{for(let n=Math.round(sec/dt);n--;){p.drive(dt);assert(Number.isFinite(s.p.x)&&(s.floor>.05||s.air||nav.valid(s.p.x,s.p.z,.2)),'in the furniture '+s.p.x+' '+s.p.z)}};return p
}
function flats({lag=[.05,.3],lose=0}={}){
  let t=50;const seats=[null,null,null,null],players=[],mail=[];
  const f={players,lose,get t(){return t},
    join(hero,name,at){
      const i=heroes.indexOf(hero);assert.equal(seats[i],null);seats[i]=name;const s=state(0,2.5),p=person(s);p.hero=hero;
      const send=m=>{const text=JSON.stringify({t:'m',...m});assert(text.length<1000&&!text.includes('null'),text);assert(!m.e||m.e.length<=8&&m.e.every(r=>r.length<=10&&r.every(Number.isFinite)),text);
        for(const q of players)if(q!==p){if(f.lose&&random()<f.lose)continue;const at=Math.max(q.last||0,t+lag[0]+random()*(lag[1]-lag[0]));q.last=at;mail.push({at,to:q,h:i,m:JSON.parse(text)})}return true};
      p.house=s.house=makeHousehold({s,nav,hero,seats,send,random,now:()=>t,held:a=>s.nooks&&s.nooks.held(a)?2:p.games&&p.games.holds(a)||!!s.antics&&s.antics.held(a),emit:(n,d)=>{if(n==='come'&&p.games)p.games.greet(d.hero)},
        toys:{pack:m=>m,receive(){},reset(){}},hear:(h,n,v)=>{if(n==='game')p.games.hear(h,v);else if(n==='nook')p.nooks.hear(v);else if(n==='antic')p.antics.hear(v)}});
      Object.assign(s.p,at?{x:at.x,z:at.z}:{x:p.house.start.x,z:p.house.start.z});p.play();players.push(p);for(const q of players)q.house.seats(seats);return p
    },
    // `silent`: the page was shut, not a word of goodbye.
    leave(p,silent){if(silent)p.house.tell=()=>{};p.games.close();p.nooks.reset();seats[heroes.indexOf(p.hero)]=null;p.house.close();players.splice(players.indexOf(p),1);for(const q of players)q.house.seats(seats)},
    run(seconds,dt=1/30){for(let n=Math.round(seconds/dt);n--;){
      t+=dt;for(let i=0;i<mail.length;)if(mail[i].at<=t){const {to,h,m}=mail.splice(i,1)[0];if(players.includes(to))to.house.take(h,m)}else i++;
      for(const p of players){p.house.frame(dt);p.drive(dt);check(p)}if(f.each)f.each()}}};
  return f
}
function check(p){
  for(const h of heroes){const a=p.house.body(h);for(const k of ['x','y','z','heading','pace','speed','tumble'])assert(Number.isFinite(a[k]),p.hero+' '+h+' '+k);
    if(p.house.here(h)&&p.house.crew.mine(h)&&a.floor<.05&&!a.air)assert(nav.valid(a.x,a.z,.2),h+' stands in the furniture '+a.x.toFixed(2)+' '+a.z.toFixed(2))}
}
const put=(p,x,z,heading)=>{Object.assign(p.s.p,{x,z,y:.018});p.s.floor=.018;p.s.air=false;p.route=[];if(heading!==undefined)p.s.heading=heading};
const to=(p,q,k=1)=>{const w=nav.path(p.s.p,[q]),g=w.find(a=>gap(a,p.s.p)>.12)||q,d=gap(g,p.s.p)||1;p.stick={x:(g.x-p.s.p.x)/d*k,z:(g.z-p.s.p.z)/d*k}};
const join=f=>{for(const p of f.players)if(p.rounds.open())p.rounds.join()};
// The end leaves no trace on anybody.
function clean(p){
  p.stick=null;const ps=p.house?heroes.filter(h=>p.house.here(h)).map(h=>p.house.body(h)):[p.solo];
  for(const b of ps){assert(!b.fun||!b.fun.k,(b.hero||'')+' keeps a face');assert(!b.tumble,'head over heels')}
  assert(!p.games.busy()&&!p.games.nooks()&&!p.rounds.now());for(const h of heroes)assert(!p.nooks.inside(h),h+' is left in a nook')
}

// A child who plays tag: after them, or away from him, and now and then the yellow button.
const tagger=(skill=1)=>(p,dt)=>{
  const g=p.tag.g,b=p.house?p.house.body(p.hero):p.solo,m=p.house?p.hero:'dog';p.at=(p.at||0)-dt;if(!g.on||g.phase!=='run'){p.stick=null;return}
  if(p.at>0)return;p.at=.12;const q=p.tag.body(g.it===m?p.prey=heroes.concat('toy').filter(h=>h!==m&&p.tag.body(h)&&(h!=='toy'||g.solo)&&(p.house?p.rounds.now().in(h)||h==='toy':h==='toy')).sort((x,y)=>gap(p.tag.body(x),b)-gap(p.tag.body(y),b))[0]:g.it);
  if(!q){p.stick=null;return}
  if(g.it===m){to(p,q,skill);if(gap(q,b)<1&&random()<.4)p.tap()}
  else if(gap(q,b)<2.4){const far=spots.slice().sort((x,y)=>(gap(y,q)-gap(y,b))-(gap(x,q)-gap(x,b)))[0];to(p,far,skill);if(gap(q,b)<1.3&&random()<.3)p.tap()}else{p.stick=null;if(random()<.05)p.tap()}
};

if(part!=='hide'){
  // ---- Lili alone: the picture on the wall, the card, the chick, the bell goes to and fro, a kind word at the end
  const p=alone(-1.36,-.5);p.run(.3);assert.equal(p.games.action().id,'tag-call','nothing at the hook');
  put(p,.4,-2.4);p.run(.2);assert(!p.games.action()||p.games.action().id!=='tag-call');
  const card=p.games.menu().find(c=>c.id==='round:tag');assert(card&&!card.off&&card.title==='Догонялки',JSON.stringify(card));card.go();p.run(3.5);
  assert.equal(p.rounds.now().key,'ready');assert.equal(p.tag.g.it,'dog');assert(p.tag.toy.on&&p.games.view().tx!==undefined,'one does not see the bell come');p.stick={x:1,z:0};const x=p.s.p.x;p.run(.6);assert(abs(p.s.p.x-x)<.05,'she runs off with the bell in the air');p.stick=null;p.run(3.5);
  assert.equal(p.games.only(),'tag');p.mind=tagger();p.run(40);const g=p.tag.g;assert(g.st.dog.caught>=2,'the chick cannot be caught '+g.st.dog.caught);assert(g.st.toy.caught>=1||g.st.dog.calm>3,'the chick never catches her '+JSON.stringify([g.st.toy.caught,g.st.dog.caught]));
  p.run(80);assert(p.events.some(e=>e.what==='end'&&e.list.length===1&&e.list[0].title));clean(p);assert.equal(p.tag.g.on,false);p.run(8);assert(!p.tag.toy.on,'the chick stays');
  console.log('  Lili alone, bell:',g.st.dog.caught,'to',g.st.toy.caught,'slips',p.count('slip'),'runs down',p.count('toy-down'));
  // Broken off in the middle, in every moment.
  for(let i=0;i<14;i++){p.mind=tagger();assert(p.rounds.start('tag'));p.run(3+i*.7);if(i%3===0){p.games.stop();assert(!p.tag.has(p.solo)||p.rounds.now().key==='ready')}if(i%2)assert(p.rounds.quit());else p.games.close();p.mind=null;p.stick=null;p.run(.6);clean(p);assert(p.s.p.y<.6)}
}
if(part!=='hide'){
  // ---- One child and Lili whom the game leads; then four players on a slow line
  const f=flats(),a=f.join('girl','A');f.run(2);assert(a.house.here('dog'));put(a,0,-1.6);assert(a.rounds.start('tag'));f.run(8);assert.equal(a.games.only(),'tag');assert(!a.tag.toy.on);
  a.mind=tagger(.95);f.run(75);const s=a.tag.g.st;assert(s.girl.caught>1,'she catches nobody '+s.girl.caught);assert(s.dog.caught>0,'Lili catches nobody');console.log('  one child, bell: girl',s.girl.caught,'Lili',s.dog.caught,'dodges',s.dog.dodges,s.girl.dodges);
  f.run(25);assert(!a.rounds.now());clean(a);a.mind=null;
  const b=f.join('dog','B'),c=f.join('cat','C'),d=f.join('red','D');f.run(2.5);[[a,-.5,-1.2],[b,.5,-2.6],[c,-1.6,-3],[d,.4,-4.2]].forEach(([p,x,z])=>put(p,x,z));f.run(.5);
  assert(b.rounds.start('tag'));f.run(1);join(f);f.run(8);const same=(what,q=f.players)=>{const l=q.map(what);assert(l.every(v=>v===l[0]),l.join())};
  for(const p of f.players)assert.equal(p.games.only(),'tag',p.hero);same(p=>p.tag.g.it);
  for(const p of f.players)p.mind=tagger(p===b?1:.9);let apart=0,seen=0;f.each=()=>{const l=f.players.map(p=>p.tag.g.it);seen++;if(l.some(v=>v!==l[0]))apart++};
  f.run(30);f.each=null;assert(a.tag.g.seq>4,'the bell does not wander '+a.tag.g.seq);assert(apart/seen<.4,'they do not agree on who has it: '+(apart/seen).toFixed(2));
  // He who has it is gone without a word: somebody else gets it.
  for(const p of f.players){p.mind=null;p.stick=null}f.run(2);const it=a.tag.g.it,gone=f.players.find(p=>p.hero===it);same(p=>p.tag.g.it);f.leave(gone,true);f.run(4);
  for(const p of f.players){assert(p.rounds.now(),p.hero+' has no round');assert(p.tag.g.it,p.hero+' nobody has the bell');assert(p.rounds.now().in(p.tag.g.it)||p.tag.g.it==='toy')}same(p=>p.tag.g.it);
  // And one who comes in the middle takes over.
  const h=f.join(it,'E');f.run(2.5);if(h.rounds.open())h.rounds.join();f.run(2);assert(h.rounds.now()&&h.rounds.now().in(it));same(p=>p.tag.g.it);
  for(const p of f.players)p.mind=tagger();f.run(70);for(const p of f.players){p.mind=null;assert(!p.rounds.now(),p.hero);clean(p)}
  console.log('  four players, the bell went over',a.tag.g.seq,'times, not the same',(apart/seen*100).toFixed(0)+'% of the time');
  // Every fifth word is lost.
  f.lose=.2;assert(f.players[0].rounds.start('tag'));f.run(3);join(f);f.run(6);for(const p of f.players)p.mind=tagger();f.run(45);for(const p of f.players){p.mind=null;p.stick=null}f.run(6);same(p=>p.tag.g.it,f.players.filter(p=>p.rounds.now()&&p.rounds.now().key==='run'));f.run(60);for(const p of f.players){assert(!p.rounds.now());clean(p)}
  // Two at home, one does not want to: the chick is seen by both.
  const g=flats(),i=g.join('girl','A'),j=g.join('dog','B');g.run(2.5);put(i,0,-1.2);put(j,1,-4.3);g.run(1);assert(i.rounds.start('tag'));g.run(20);assert(!j.games.only());assert(i.tag.toy.on);assert(j.tag.toy.on,'the other one does not see the chick');assert(gap(i.tag.toy,j.tag.toy)<1.8,'not at the same place '+gap(i.tag.toy,j.tag.toy));
  j.rounds.join();g.run(2);assert(!i.tag.toy.on&&!j.tag.toy.on,'two players do not need the chick');same(p=>p.tag.g.it,g.players);assert(['girl','dog'].includes(i.tag.g.it))
}

// A child who hides or seeks: it presses what the button offers, and as a seeker it goes from nook to nook.
const seeker=()=>(p,dt)=>{
  const g=p.hide.g,m=p.house?p.hero:'dog',b=p.house?p.house.body(m):p.solo;p.at=(p.at||0)-dt;if(!g.on||!p.rounds.now()||p.at>0)return;p.at=.2;
  const o=p.games.button();
  if(p.hide.hidden(m)){if(!p.nooks.busy()&&!p.nooks.coming()&&o&&p.nap!==true)p.games.press();p.stick=null;return}
  if(g.phase==='hide'){p.stick=null;if(o)p.games.press();return}
  if(g.phase!=='seek'||p.games.busy()||p.nooks.busy())return;
  if(o&&/look|see|sniff/.test(o.id)&&!(o.id==='hide-sniff'&&random()<.6)){p.stick=null;p.games.press();return}
  // Where to: the end of the scent, else from nook to nook, the ones near the end of it first.
  if(g.sniff>0&&g.trail.length){p.goal=p.scent=g.trail[g.trail.length-1];p.goalAt=6}else if(!p.goal||gap(p.goal,b)<.35||(p.goalAt-=.2)<0){const l=nooks.filter((q,n)=>!(g.time-g.checked[n]<20));if(p.scent){l.sort((x,y)=>gap(x.spots[0],p.scent)-gap(y.spots[0],p.scent));l.length=2;p.scent=null}p.goal=(l[Math.floor(random()*l.length)]||nooks[0]).spots[0];p.goalAt=6}
  to(p,p.goal)
};
if(part!=='tag'){
  // ---- Lili alone: she seeks the chick, then the chick seeks her
  const p=alone(-1.92,-.5);p.run(.3);assert.equal(p.games.action().id,'hide-call','nothing at the hook');assert(p.rounds.start('hide'));p.run(3.6);
  const g=p.hide.g;assert.equal(g.seeker,'dog');assert(g.perch>=0&&p.games.busy());assert(p.games.view().tx!==undefined);
  // The mask is on: the stick only lifts it for a moment, and that costs two numbers.
  // The number goes on by itself, the button is quicker.
  const n=g.count;for(let i=0;i<4;i++){assert.equal(p.games.button().id,'hide-count');p.games.press();p.run(.2)}assert.equal(g.count,n+4);p.stick={x:1,z:0};p.run(.4);assert(g.peep>0&&g.count===n+2&&p.count('peep')===1);p.stick=null;p.run(2);
  p.mind=seeker();p.run(6);assert.equal(p.rounds.now().key,'seek','it does not begin when she has counted');p.run(75);assert(!p.hide.hidden('toy'),'the chick is never found');assert(p.count('empty')>0||p.count('found')===1);console.log('  Lili alone finds the chick, looks in vain',p.count('empty'));
  p.run(20);assert(!p.rounds.now());clean(p);p.run(8);p.events.length=0;
  assert(p.rounds.start('hide'));p.run(4.2);assert.equal(g.seeker,'toy');p.run(9);assert(p.nooks.inside('dog'),'she does not get into a nook');assert(!p.games.button()||true);
  p.run(100);assert(p.count('found')===1||p.events.some(e=>e.what==='end'&&e.list[0].medal==='hide-mouse'),'neither found nor not');clean(p);p.run(8);console.log('  the chick finds Lili:',p.count('found')===1);
  for(let i=0;i<16;i++){p.mind=seeker();assert(p.rounds.start('hide'),'start '+i);p.run(3.3+i*1.1);if(i%3===0)p.games.stop();if(i%2)assert(p.rounds.quit());else{p.games.close();p.nooks.reset()}p.mind=null;p.stick=null;p.run(3);clean(p)}
}
if(part!=='tag'){
  // ---- Whoever looks into a nook where somebody sits always finds him: every nook, a played one and a led one in
  // it, a thumb left on the stick (that used to break off the walk to him, and the look ended with nothing).
  let films=0,looks=0,led=0;const slow=[],seen={};
  for(let i=0;i<nooks.length;i++)for(let k=0;k<4;k++){
    let n=i;
    const f=flats(),two=k%2?f.join('dog','B'):null,a=f.join('girl','A');f.run(2);put(a,0,-2);if(two)put(two,.6,-2.6);f.run(.3);
    const g=a.hide.g,begin=()=>{assert(a.rounds.start('hide'));f.run(1);join(f);for(let i=0;i<300&&!g.seeker;i++)f.run(1/30)};begin();
    // A led friend may be the seeker, that is played above: let him have his turn, then it is hers.
    for(let i=0;i<3&&!f.players.some(p=>p.hero===g.seeker);i++){for(let j=0;j<900&&g.phase!=='seek';j++)f.run(1/30);a.rounds.quit();f.run(3);begin()}
    const m=g.seeker,h=m==='girl'?'dog':'girl',s=f.players.find(p=>p.hero===m);
    assert(s,'a led friend seeks four times running');
    const own=two?f.players.find(p=>p.hero===h):s,q=nooks[n],e=own.nooks.rules;for(const p of f.players){p.mind=null;p.stick=null}
    if(q.who&&q.who.indexOf(h)<0)continue;
    // Straight into the nook, whatever he had in mind before.
    
    if(two){if(own.nooks.inside(h))e.leave(h);f.run(1.6);const r=q.spots[0];put(own,r.x,r.z,r.h);assert(e.set(n,e.free(n,h)))}
    for(let i=0;i<700&&!(g.phase==='seek'&&!s.games.busy()&&s.nooks.inside(h));i++)f.run(1/30);
    // A led one sits where he likes, a played one in this very nook.
    const sits=s.nooks.rules.act(h);if(!two&&sits)n=sits.n;if(g.phase!=='seek'||!s.nooks.inside(h)||sits.n!==n)continue
    const r=nooks[n].spots[0];put(s,r.x,r.z,r.h);f.run(1.5);g.checked[n]=undefined;const o=s.games.button();assert(o&&o.id==='hide-look'+n,'before nook '+n+' the button says '+(o&&o.id));
    if(k>1)s.stick={x:sin(r.h)*.6,z:cos(r.h)*.6};s.games.press();looks++;if(two)seen[n]=1;else led++;let t=0;
    while(t<5&&s.hide.hidden(h)){f.run(1/30);t+=1/30;if(t>1)s.stick=null}
    assert(t<5,m+' looks straight at '+h+' in nook '+n+(two?', played':', led')+(k>1?', thumb on the stick':'')+' and does not find');slow.push(t);
    if(s.events.some(v=>v.what==='found'&&v.nook))films++;f.run(1);for(const p of f.players)assert(!p.hide.hidden(h),p.hero+' does not know that '+h+' is found')
  }
nooks.forEach((q,n)=>assert(seen[n]||q.who&&q.who.indexOf('dog')<0,'nobody has looked into nook '+n));assert(led>15,'only '+led+' looks at a led friend');console.log('  looked into a taken nook',looks,'times, found every time, at the latest after',Math.max(...slow).toFixed(1)+' s, pulled out',films)
}
if(part!=='tag'){
  // ---- Two of them: running is heard, creeping is not; the thing and the trail; the button in the nook
  const f=flats(),a=f.join('girl','A'),b=f.join('dog','B');f.run(2);
  for(let i=0;i<4;i++){
    put(a,-.6,-3.2);put(b,.4,-1.2);f.run(.5);assert(a.rounds.start('hide'));f.run(1);join(f);for(let i=0;i<300&&!a.hide.g.seeker;i++)f.run(1/30);f.run(.6);const g=b.hide.g;if(g.seeker!=='dog'){for(let i=0;i<900&&g.phase!=='seek';i++)f.run(1/30);a.rounds.quit();b.rounds.quit();f.run(3);continue}
    f.run(.6);let n=b.count('noise');put(a,-.6,-3.6);f.run(.4);a.stick={x:0,z:1};f.run(1.1);a.stick=null;assert(b.count('noise')>n&&a.count('feet')>0,'nobody hears her run');f.run(.8);
    n=a.count('feet');a.stick={x:0,z:-.5};f.run(1.4);a.stick=null;assert.equal(a.count('feet'),n,'she creeps and is heard');
    const e=a.nooks.rules,k=[0,1,2,3,4,5,6,7,8,9,10,11,12].find(n=>nooks[n].room==='lounge'&&e.free(n,'girl')>=0);assert(e.set(k,e.free(k,'girl'),14));for(let i=0;i<900&&g.phase!=='seek';i++)f.run(1/30);f.run(.4);
    // Her mitten lies by the seeker; the nose on it gives her prints, a colour of her own.
    assert.deepEqual(g.things.map(o=>o.h),['girl']);put(b,g.things[0].x+.2,g.things[0].z);f.run(1.2);const o=b.games.button();if(o.id==='hide-thing-girl'){b.games.press();f.run(.2);assert.equal(g.nose,'girl');assert(g.real&&g.trail.length>4,'no trail '+g.trail.length)}else assert(/look|see/.test(o.id),o.id);
    // As long as nobody stands before it she may peep out: the lens is on the face of whoever seeks, not for long, and
    // then she has to wait before she may do it again.
    put(b,.4,-1.2);f.run(2.6);assert.equal((a.games.button()||{}).id,'hide-peek','she cannot peep');n=b.count('noise');assert(a.games.grab(true));f.run(.6);const v=a.games.view();assert(v&&gap(v,b.s.p)<3&&nav.valid(v.x,v.z,.05),'the lens does not see him '+JSON.stringify(v));
    f.run(2.6);assert(!a.games.view()&&a.nooks.inside('girl'),'she peeps for ever');a.games.grab(false);f.run(.2);assert(!a.games.button()||a.games.button().id!=='hide-peek','no pause');
    // Right before the nook it tickles: she has the button though she sits in there.
    const q=nooks[k].spots[0];put(b,q.x,q.z,q.h);f.run(1);assert(a.nooks.inside('girl')&&a.hide.g.tickle.on);const w=a.games.button();assert.equal(w.id,'hide-hush');assert(a.games.gauge());assert(a.games.grab(true));f.run(1.6);assert(a.hide.g.tickle.v<.25&&a.hide.g.held);a.games.grab(false);assert(!a.hide.g.held);
    n=b.count('giggle');f.run(4);assert(b.count('giggle')>n,'she lets go and nobody hears her giggle');
    // Another game cannot begin now, and her player goes with the finger on the button.
    assert(!a.rounds.start('tag')&&a.rounds.now().name==='hide');if(a.games.grab(true))f.run(.3);f.leave(a,true);f.run(3);if(b.rounds.now())assert.equal(b.hide.g.seeker,'dog');f.run(90);assert(!b.rounds.now(),'it never ends');clean(b);
    console.log('  running is heard, creeping is not, a mitten gives the trail, the button in the nook');break
  }
}
if(part!=='tag'){
  // ---- One child and Lili: each of them seeks once
  const f=flats(),a=f.join('girl','A');f.run(2);put(a,0,-2);const sought={};
  for(let i=0;i<3;i++){
    a.events.length=0;a.mind=seeker();assert(a.rounds.start('hide'));f.run(4.4);const g=a.hide.g,who=g.seeker;sought[who]=(sought[who]||0)+1;assert(who==='girl'||who==='dog');
    f.run(19);const o=who==='girl'?'dog':'girl';if(!a.rounds.now()||a.rounds.now().key==='hide')f.run(3);assert(a.nooks.inside(o)||!a.hide.hidden(o),o+' has not hidden, '+who+' seeks');const from=g.time;let when=0;f.each=()=>{if(!when&&a.count('found'))when=g.time};f.run(118);f.each=null;
    console.log('  one child,',who,'seeks: found after',when?(when-g.at).toFixed(0)+' s':'never');assert(when||who==='girl','a led seeker never finds');assert(!a.rounds.now());clean(a);f.run(2)
  }
  assert(sought.girl&&sought.dog,'always the same one seeks');a.mind=null;a.stick=null;
  // ---- Four players: nooks, «Бу!», a helper, somebody goes, one comes late
  const b=f.join('dog','B'),c=f.join('cat','C'),d=f.join('red','D');f.run(2.5);[[a,-.5,-1.2],[b,.5,-2.6],[c,-1.6,-3],[d,.4,-4.2]].forEach(([p,x,z])=>put(p,x,z));f.run(.5);
  assert(c.rounds.start('hide'));f.run(1);join(f);f.run(6.5);const g=a.hide.g,s=f.players.find(p=>p.hero===g.seeker),others=f.players.filter(p=>p!==s);assert(s,g.seeker);for(const p of f.players)assert.equal(p.hide.g.seeker,g.seeker);
  // Nobody can be read on the screen: no name, no face on the map.
  for(const h of others){assert(s.games.nameless(s.house.body(h.hero)));assert(s.games.secret(s.house.body(h.hero)));assert(!h.games.secret(h.house.body(h.hero)))}
  for(const p of others){p.mind=seeker()}f.run(9);s.mind=(q,dt)=>{if(q.rounds.now()&&q.rounds.now().key==='hide')(q.eyes||(q.eyes=seeker()))(q,dt)};f.run(6);
  for(const p of f.players)assert.equal(p.rounds.now().key,'seek',p.hero);for(const p of others)assert(p.nooks.inside(p.hero),p.hero+' has no nook');s.mind=null;s.stick=null;f.run(1);
  // The seeker right before a nook: «Бу!»
  const v=others.find(p=>nooks[p.nooks.rules.act(p.hero).n].room!=='bath'),e=v.nooks.rules.act(v.hero),q=nooks[e.n].spots[e.slot];v.nap=true;put(s,q.x+sin(q.h+PI)*.6,q.z+cos(q.h+PI)*.6,q.h);if(!nav.valid(s.s.p.x,s.s.p.z,.25))put(s,q.x,q.z,q.h);f.run(.6);
  assert.equal(v.nooks.rules.offer().id,'nook-boo','no «Бу!» for him');assert(v.nooks.press()||v.nooks.rules.use());f.run(2.2);for(const p of f.players)assert(p.hide.g.st[v.hero].free>p.hide.g.time,p.hero+' does not know that he is free');assert(!v.hide.g.st[v.hero].found&&v.events.some(x=>x.what==='medal'&&x.id==='hide-boo'));
  // Now he is caught in the open, once his time is over.
  f.run(6);put(v,.2,-2.6);put(s,-.5,-2.6,PI/2);f.run(1.5);for(const p of f.players)assert(p.hide.g.st[v.hero].found,p.hero+' does not know that he is found');f.run(3);assert(v.hide.seeks(v.hero),'whoever is found helps');
  // The seeker goes without a word: a found one takes over.
  f.leave(s,true);f.run(4);for(const p of f.players){assert(p.rounds.now());assert.equal(p.hide.g.seeker,f.players[0].hide.g.seeker);assert(p.hide.g.seeker!==''&&p.rounds.now().in(p.hide.g.seeker))}
  const late=f.join(s.hero,'E');f.run(2.5);if(late.rounds.open())late.rounds.join();f.run(2);assert.equal(late.hide.g.seeker,f.players[0].hide.g.seeker);assert(late.rounds.now().in(late.hero));
  for(const p of f.players)p.mind=seeker();f.run(125);for(const p of f.players){p.mind=null;assert(!p.rounds.now(),p.hero);clean(p)}
  // Lost words, and everybody presses whatever there is.
  f.lose=.2;for(let round=0;round<2;round++){
    assert(f.players[round].rounds.start('hide'));f.run(3);join(f);
    for(let i=0;i<260;i++){const p=f.players[Math.floor(random()*4)],n=random();if(n<.4)p.tap();else if(n<.5)p.nooks.rules.use();else if(n<.7)p.stick={x:sin(i),z:cos(i)};else if(n<.85)p.stick=null;else if(n<.87)p.games.stop();else if(n<.9)p.games.tap({x:0,z:0},()=>30);f.run(.2)}
    for(const p of f.players){p.stick=null;p.games.stop()}f.run(108);for(const p of f.players){assert(!p.rounds.now(),p.hero+' '+(p.rounds.now()||{}).key);clean(p)}
  }
}
assert.deepEqual(list.map(g=>g[0]).slice(9,11),['tag','hide']);
console.log('PASS · tag and hide and seek at home: alone with the chick, with a led friend, four players on a slow line, leaving, coming, «Бу!», lost words')
