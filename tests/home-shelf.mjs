// «Плюх с полки»: the rules of src/home/shelf.js without a page. Lili alone pulls everything down, one thing after
// the other; a cat with Lili below; the girl who does not look; four players with a slow post and lost words;
// leaving in the middle, coming late, another hero, gone(), letting go at any moment. SEED=5 for other dice.
import assert from 'node:assert/strict';
import {navigation} from '../src/navigation.js';
import {resetJump,settle,leapStep,driveScale,settleTimers} from '../src/leap.js';
import {makeHousehold,paces} from '../src/home-crew.js';
import {makeHomeGames} from '../src/home/games.js';
import {makeShelf,shelfMedals,things,green,pace,HOME,FALL,FLOOR,WORN,CUP,SPOON,LID,FLOUR,COOKIES,MILK,POT,PEAS} from '../src/home/shelf.js';
import {acts,last} from '../src/home/shelf-films.js';
import {roomAt} from '../src/world.js';
import {heroes} from '../src/yard/crew.js';
import {blocks} from './home-floor.mjs';
import {cues} from '../src/home/shelf-films.js';
import {shelfRecipes,shelfGaps,shelfIcons} from '../src/home/shelf-parts.js';
import {gaps} from '../src/yard/sounds-more.js';

const nav=navigation(blocks()),{hypot,sin,cos,abs}=Math,gap=(a,b)=>hypot(a.x-b.x,a.z-b.z),roomOf=p=>{const r=roomAt(p.x,p.z);return r?r.id:''};
let seed=+process.env.SEED||31;const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
const puss=h=>h==='cat'||h==='red';
assert.deepEqual(things.map(o=>o.id),['cup','spoon','lid','flour','cookies','milk','pot','peas'],'the place of a thing goes over the network');
assert.equal(shelfMedals.length,3);assert(acts.slice(1).every(k=>last[k]>0));
// Everybody has room where he stands, and what falls falls on the free floor.
for(const o of things){
  assert(nav.valid(o.dog.x,o.dog.z,.252),o.id+': Lili stands in the furniture');assert(nav.valid(o.land.x,o.land.z,.10),o.id+' falls into the furniture');
  const block=blocks().find(b=>o.cat.x>b.x0&&o.cat.x<b.x1&&o.cat.z>b.z0&&o.cat.z<b.z1);assert(block&&o.cat.y>=block.h-.03,o.id+': the cat sits on nothing');
}
const games=[['rounds',()=>({})],['shelf',makeShelf]];

// Every sound has a recipe of sound numbers, every medal and button a picture.
{
  let n=0;const fine=v=>{n++;assert(Number.isFinite(v)&&v>0,'a sound with the number '+v)},kitchen={};
  for(const k of ['tone','puff','throat','flutter','chime'])kitchen[k]=(t,a,b,c,d)=>{fine(t);const [hz,time,loud,more]=k==='throat'||k==='flutter'?[1,a,b,c]:[a,b,c,d];fine(hz);fine(time);fine(loud);assert(loud<1.2,k+' is too loud');if(more){for(const w of ['to','q','attack'])if(more[w]!==undefined)fine(more[w]);for(const w of ['pitch','mouth'])if(more[w])for(const q of more[w])fine(q[1])}};
  const all=shelfRecipes(kitchen);for(const id in all){assert(shelfGaps[id]>0,id+' may come again and again');for(let k=0;k<10;k++)all[id](1,1,{n:k,voice:k%4})}assert(n>400);assert.deepEqual(Object.keys(all).sort(),Object.keys(shelfGaps).sort());
  for(const k in cues)for(const [t,name] of cues[k])assert(t<last[k]&&(all[name]||gaps[name]!==undefined||['lap','sneeze','brr','flaps','oof','gasp','giggle','dizzy'].includes(name)),k+' '+name);
  for(const m of shelfMedals)assert(shelfIcons.includes('id="'+m.icon+'-icon"'),m.icon)
}
// ---- The page in short, as in home-games.mjs
function person(s){
  const p={s,route:[],events:[],stick:null,raw:null,busy:false};
  const body=h=>p.house?p.house.here(h)?p.house.body(h):null:h==='dog'?p.solo:null,me=()=>p.house?p.house.hero:'dog';
  const host={me,body,nav,here:h=>p.house?p.house.here(h):h==='dog',live:h=>p.house?h===me()||p.house.crew.here(h):h==='dog',mine:h=>p.house?h===me()||p.house.crew.mine(h):h==='dog',
    other:h=>p.busy&&h===me(),free:()=>!p.busy,room:()=>roomOf(s.p),roomOf,go(q){p.route=nav.path(s.p,[q]).concat([{x:q.x,z:q.z}])},halt(){p.route=[];s.speed=0},film:()=>false};
  p.play=()=>{p.games=makeHomeGames({host,random,games,emit:d=>p.events.push(d),tell:(...v)=>{assert(v.length<=9&&v.every(Number.isFinite),v);p.told=(p.told||0)+1;if(p.house)p.house.tell('game',...v)}});s.games={holds:p.games.holds,fit:p.games.fit};p.shelf=p.games.find('shelf')};
  p.drive=dt=>{
    const cat=puss(me()),q=p.stick,r=p.raw||{a:0,f:0};settleTimers(s,dt);
    for(let k=0;k<2;k++){
      p.games.tick(dt/2,{x:q?q.x:0,z:q?q.z:0,a:r.a,f:r.f});
      if(p.games.steer(r.a,r.f,dt/2)){p.route=[];continue}
      if(q){p.route=[];p.games.call()}
      while(p.route.length&&gap(p.route[0],s.p)<.03)p.route.shift();
      let v=q;if(!v&&p.route.length){const b=p.route[0],d=gap(b,s.p);v={x:(b.x-s.p.x)/d,z:(b.z-s.p.z)/d}}
      const x=v?v.x:0,z=v?v.z:0,n=Math.min(1,hypot(x,z)),ox=s.p.x,oz=s.p.z;s.speed=n;if(n>.015)s.heading=Math.atan2(x,z);
      leapStep(s,s.p,dt/2,cat);const w=dt/2*driveScale(s,cat)*paces[me()]*p.games.speed();s.floor=nav.move(s.p,x*w,z*w);settle(s,s.p);
      if(hypot(s.p.x-ox,s.p.z-oz)<2e-5&&!s.air)s.speed=0
    }
  };
  p.count=(what,f=()=>true)=>p.events.filter(d=>d.what===what&&f(d)).length;p.medal=id=>p.count('medal',d=>d.id===id);
  p.kinds=()=>p.shelf.now.map(o=>o.kind);p.press=()=>{p.games.button();assert(p.games.grab(true),'there is nothing to hold')};p.let=()=>p.games.grab(false);
  return p
}
const state=(x,z)=>{const s={mode:'chase',p:{x,y:.018,z},heading:Math.PI,speed:0,room:'kitchen',activity:0,floor:.018};resetJump(s);return s};
function alone(){
  const s=state(4.8,-2.2),p=person(s);p.solo={hero:'dog',get x(){return s.p.x},set x(v){s.p.x=v},get y(){return s.p.y},set y(v){s.p.y=v},get z(){return s.p.z},set z(v){s.p.z=v},get pace(){return s.speed*2.42},set pace(v){s.speed=v/2.42}};
  for(const k of ['heading','speed','air','v','windup','impact','floor','fun','quiet'])Object.defineProperty(p.solo,k,{get:()=>s[k],set(v){s[k]=v}});
  p.play();p.go=(sec,dt=1/30)=>{for(let n=Math.round(sec/dt);n--;){p.drive(dt);sane(p)}};return p
}
function sane(p){
  const b=p.house?null:p.solo;if(b)assert(Number.isFinite(b.x+b.y+b.z+b.heading));
  const f=p.s.fun;if(f)for(const k in f)assert(Number.isFinite(f[k]),'the pose has no number for '+k);
  for(let i=0;i<8;i++){const o=p.shelf.here(i);assert(Number.isFinite(o.x+o.y+o.z),things[i].id);assert(o.y>=0,things[i].id+' is under the floor');if(p.shelf.now[i].kind!==WORN)assert(o.x>2.6&&o.x<6.25&&o.z>-4.9&&o.z<.05,things[i].id+' has left the kitchen '+o.x.toFixed(2)+' '+o.z.toFixed(2))}
}
const put=(p,x,z)=>{Object.assign(p.s.p,{x,z,y:.018});p.s.floor=.018;p.s.air=false;p.route=[]};
const use=(p,id)=>{const o=p.games.action();assert(o,'no button, '+id+' was wanted');assert.equal(o.id,id);p.games.use();return o};
// How long the finger stays on it until it is so far.
const until=(p,i,at)=>(at-p.shelf.now[i].p)/pace;

// ---- Lili alone at home
{
  const p=alone(),b=p.solo;p.go(.3);
  assert.equal(p.shelf.menu().length,1);
  // In the lounge there is nothing of all this.
  put(p,0,-2);p.go(.1);assert.equal(p.games.action(),null);
  // The table: up with the paws, a pull, let go too early, once more in the green.
  put(p,4.7,-3.2);p.go(.2);use(p,'shelf-stand');p.go(1.6);assert(p.shelf.up.dog&&p.games.busy(),'she does not stand up');const i=p.shelf.up.dog.i;assert.equal(things[i].place,'table');
  assert(b.y<.05&&b.fun&&b.fun.rear>.8&&b.fun.hands>.8,'she does not have her paws on the table');
  const lens=p.shelf.view();assert(lens&&lens.tx!==undefined);
  p.press();p.go(.8);assert(p.games.gauge().value>.25);assert(p.let());p.go(.2);assert.equal(p.kinds()[i],HOME);const before=p.shelf.now[i].p;assert(before>.25&&before<.4);assert.equal(p.shelf.doing.dog.kind,'sly','she does not look innocent');
  p.go(2);p.press();p.go(until(p,i,.75));p.let();p.go(.05);assert.equal(p.kinds()[i],FALL);p.go(1.4);assert.equal(p.kinds()[i],FLOOR,'it does not come down');assert(!p.shelf.up.dog&&!p.games.busy());assert.equal(p.shelf.live.streak,1);
  // Cookies are eaten one by one, milk is licked up.
  const eat=(what,item,n)=>{let k=0;while(p.shelf.now[item].c&&k<9){const o=p.shelf.now[item];put(p,Math.min(5.2,o.x+.5),o.z);if(!nav.valid(b.x,b.z,.252))put(p,5,-2.4);p.go(.5);const q=p.games.action();assert(q&&q.id===what,what+' is not offered but '+(q&&q.id));p.games.use();p.go(3);k++}assert.equal(p.shelf.now[item].c,0,what+' has no end');assert(k<=n)};
  const other=i===COOKIES?MILK:COOKIES;put(p,4.8,-3.1);p.go(.3);
  // The other one, held too long: it comes down on her own head.
  p.games.w.send(things[other].dog,()=>0);p.go(2);const q=p.shelf.things().length;assert(q>0);
  while(!p.shelf.up.dog){const o=p.games.action();if(o&&o.id==='shelf-stand'){p.games.use();p.go(1.5)}else{put(p,things[other].dog.x+.02,things[other].dog.z);p.shelf.things().filter(t=>abs(t.x-things[other].x)<.1&&abs(t.z-things[other].z)<.1)[0].tap();p.go(1.5)}}
  assert.equal(p.shelf.up.dog.i,other);p.press();p.go(until(p,other,1)+.2);assert.equal(p.kinds()[other],FALL,'held for ever it still stands');p.let();p.go(.8);assert(['bonk','splash','munch'].includes(p.shelf.doing.dog.kind));assert(p.shelf.view(),'nobody sees her face');p.go(2.2);assert.equal(p.shelf.live.streak,0);
  eat('shelf-eat',COOKIES,6);eat('shelf-lap',MILK,4);
  // The top shelf: she runs against the cupboard until the flour comes down, and she is a ghost.
  put(p,5.2,-1.72);p.go(.3);const flour=p.shelf.things().filter(t=>abs(t.z-things[FLOUR].z)<.1&&t.y>1.9)[0];flour.tap();p.go(1.2);assert.equal(p.shelf.up.dog.i,FLOUR);
  let bumps=0;while(p.shelf.now[FLOUR].kind===HOME&&bumps<8){p.press();p.go(.95);p.let();bumps++;p.go(1.2)}
  assert(bumps>1&&bumps<5,'bumps '+bumps);p.go(1.4);assert(p.shelf.ghost.dog,'no ghost');assert.equal(p.kinds()[FLOUR],FLOOR);p.go(2);
  assert(p.games.action(),'nothing to do with the flour');
  // By and by she shakes it off by herself.
  put(p,4.4,-1.2);p.go(20);assert(!p.shelf.ghost.dog,'white for ever');
  // The lid sings, the pot is under it and falls upon her head.
  const down=(k,at)=>{put(p,things[k].dog.x-.02*(things[k].dx<0?1:-1),things[k].dog.z);p.shelf.things().filter(t=>abs(t.x-things[k].x)<.05&&abs(t.z-things[k].z)<.05)[0].tap();p.go(1);assert.equal(p.shelf.up.dog.i,k,things[k].id);p.press();p.go(until(p,k,at));p.let();p.go(1.5)};
  assert(!p.shelf.things().some(t=>abs(t.z-things[POT].z)<.05&&t.y<1.05),'the pot can be had with the lid on it');
  down(LID,.75);assert.equal(p.kinds()[LID],FLOOR);down(POT,.8);assert.equal(p.kinds()[POT],WORN);assert.equal(p.shelf.now[POT].who,'dog');p.go(1);
  assert(p.games.speed()===1);put(p,4.6,-1);p.go(2.5);p.shelf.offers(b).find(o=>o.id==='shelf-doff').tap();p.go(1);assert.equal(p.kinds()[POT],FLOOR);
  down(CUP,.8);assert.equal(p.shelf.now[CUP].kind,WORN,'no cup on her nose');assert.equal(p.shelf.now[CUP].mode,'nose');p.go(8);assert.equal(p.kinds()[CUP],FLOOR,'the cup sticks');
  assert(p.medal('shelf-sly')>=1,'three in the green and no medal');
  const wild=()=>p.shelf.now.filter(o=>o.kind!==HOME).length;const n=wild();down(SPOON,.8);assert.equal(wild(),n+1);
  put(p,5.2,-2.23);p.go(.3);p.shelf.things().filter(t=>abs(t.z-things[PEAS].z)<.1&&t.y>1.9)[0].tap();p.go(1);bumps=0;while(p.shelf.now[PEAS].kind===HOME&&bumps<8){p.press();p.go(1);p.let();bumps++;p.go(1.3)}
  p.go(1.5);assert.equal(wild(),8);assert.equal(p.medal('shelf-all'),1);
  // Over the peas nobody stays on his feet.
  const o=p.shelf.now[PEAS];put(p,Math.max(4.4,o.x-.8),o.z);p.stick={x:1,z:0};p.go(.45);p.stick=null;assert.equal(p.count('act',d=>d.kind==='slip'),1,'she does not slip');p.go(2);
  // Nobody sweeps: the broom comes by itself, and everything stands in its place again.
  put(p,4.6,-.8);p.go(34);assert(p.count('wand',d=>d.on)>=1,'no broom');assert.deepEqual(p.kinds(),Array(8).fill(HOME),'something is still on the floor');p.go(3);assert(!p.shelf.wand());
  // Let go of her in the middle of it, by all ways: she is on the floor and free.
  for(const way of ['stop','jump','stick','menu']){
    put(p,4.7,-3.2);p.go(.3);use(p,'shelf-stand');p.go(1.5);assert(p.shelf.up.dog,way);p.press();p.go(.4);
    if(way==='stop')p.games.stop();else if(way==='jump')p.games.jump();else if(way==='stick'){p.raw={a:0,f:-1};p.go(.2);p.raw=null}else{p.games.close();assert(!b.fun)}
    p.let();p.go(.3);assert(!p.shelf.up.dog&&b.y<.03&&nav.valid(b.x,b.z,.24),way);p.go(1);assert(!p.games.steer(0,1,.01),way)
  }
  assert(!p.events.some(d=>d.what==='cue'&&!d.name))
}
// ---- Up to four, over a slow post
function flats({lag=[.05,.3]}={}){
  let t=50;const seats=[null,null,null,null],players=[],mail=[];
  const f={players,seats,lose:0,
    join(hero,name){
      const i=heroes.indexOf(hero);seats[i]=name;const s=state(4.6,-1.2),p=person(s);p.hero=hero;p.sizes=[];
      const send=m=>{const text=JSON.stringify({t:'m',...m});p.sizes.push(text.length);assert(text.length<1000,text);assert(!m.e||m.e.length<=8&&m.e.every(r=>r.length<=10&&r.every(Number.isFinite)),text);
        if(f.lose&&random()<f.lose&&m.e)m=Object.assign({},m,{e:undefined});
        for(const q of players)if(q!==p){const at=Math.max(q.last||0,t+lag[0]+random()*(lag[1]-lag[0]));q.last=at;mail.push({at,to:q,h:i,m:JSON.parse(JSON.stringify(m))})}return true};
      p.house=makeHousehold({s,nav,hero,seats,send,random,now:()=>t,held:a=>p.games?p.games.holds(a):0,emit:(n,d)=>{if(n==='come'&&p.games)p.games.greet(d.hero)},
        hear:(h,n,v)=>{if(n==='game')p.games.hear(h,v)}});
      Object.assign(s.p,{x:p.house.start.x,z:p.house.start.z});p.play();players.push(p);for(const q of players)q.house.seats(seats);return p
    },
    leave(p,silent){if(silent)p.house.tell=()=>{};p.games.close();seats[heroes.indexOf(p.hero)]=null;p.house.close();players.splice(players.indexOf(p),1);for(const q of players)q.house.seats(seats)},
    run(seconds,dt=1/30){for(let n=Math.round(seconds/dt);n--;){
      t+=dt;for(let i=0;i<mail.length;)if(mail[i].at<=t){const {to,h,m}=mail.splice(i,1)[0];if(players.includes(to))to.house.take(h,m)}else i++;
      for(const p of players){p.house.frame(dt);p.drive(dt);sane(p);check(p)}}}};
  return f
}
function check(p){for(const h of heroes){const a=p.house.body(h);if(p.house.here(h)&&p.house.crew.mine(h)&&a.floor<.05&&!a.air)assert(nav.valid(a.x,a.z,.2),h+' stands in the furniture '+a.x.toFixed(2)+' '+a.z.toFixed(2))}}
const same=(f,why)=>{const a=f.players[0];for(const p of f.players){assert.deepEqual(p.kinds(),a.kinds(),why+': '+p.hero+' sees something else than '+a.hero);p.shelf.now.forEach((o,i)=>{if(o.kind===FLOOR)assert(hypot(o.x-a.shelf.now[i].x,o.z-a.shelf.now[i].z)<.02&&o.c===a.shelf.now[i].c,why+': '+things[i].id)})}};

// Something may be on its way through the post just now: within a few seconds they agree.
const agree=(f,why)=>{for(let k=0;k<60;k++){try{same(f,why);return}catch(e){if(k===59)throw e}f.run(.1)}};

// A cat, and Lili whom the game leads: she comes, sits below him and gets it on the head.
{
  const f=flats(),c=f.join('cat','C');f.run(2);assert(c.house.here('dog'));put(c,5.3,-1.2);f.run(1.2);
  const o=c.games.action();assert.equal(o.id,'shelf-up');c.games.use();assert(c.games.busy());f.run(1.6);const e=c.shelf.up.cat;assert(e&&e.mode==='sit');assert(abs(c.s.p.y-things[e.i].cat.y)<.01&&!c.s.air,'he is not up there '+c.s.p.y);assert.equal(c.games.holds(c.house.body('cat')),3);
  f.run(4);const d=c.house.body('dog');assert(gap(d,{x:5.06,z:things[e.i].z})<.45,'Lili does not come to beg '+d.x+' '+d.z);assert(d.fun&&d.fun.sit>.6);
  // Early, he washes himself; late, he nearly falls after it.
  c.press();f.run(.7);c.let();f.run(.1);assert.equal(c.shelf.doing.cat.kind,'sly');assert(c.s.fun.sit>.5);f.run(2);const i=e.i;c.press();f.run(until(c,i,1)+.1);assert.equal(c.shelf.doing.cat.kind,'whoops');c.let();f.run(1);assert(c.shelf.doing.dog,'it does not fall on her head');f.run(2.2);
  // Then he goes on by himself to what still stands, and the stick chooses another one.
  assert(e.i!==i||c.shelf.now[e.i].kind===HOME,'he does not go on');f.run(1);const at=c.shelf.up.cat.i;c.raw={a:-1,f:0};f.run(.1);c.raw=null;f.run(1.4);assert(things[c.shelf.up.cat.i].z<things[at].z,'the stick does nothing');
  // One after the other with nothing but the button.
  for(let k=0;k<12&&c.shelf.now.some(o=>o.kind===HOME);k++){const u=c.shelf.up.cat;if(!u)break;if(u.mode!=='sit'||c.shelf.now[u.i].kind!==HOME){f.run(.8);continue}c.press();f.run(until(c,u.i,.8));c.let();f.run(3.4)}
  assert(c.shelf.now.every(o=>o.kind!==HOME),'the button alone does not do it '+c.kinds());assert.equal(c.medal('shelf-all'),1);assert(c.medal('shelf-sly')>=1);
  const q=c.games.action();assert.equal(q.id,'shelf-down');c.games.use();f.run(1.2);assert(!c.shelf.up.cat&&c.s.p.y<.03&&!c.s.air&&nav.valid(c.s.p.x,c.s.p.z,.25));f.run(75);assert(c.kinds().every(k=>k===HOME),'the broom does not come '+c.kinds())
}
// The girl and the led Lili: she does not look, she turns round, in time and too late.
{
  const f=flats(),g=f.join('girl','A');f.run(2);put(g,4.75,-2.7);g.house.body('dog').x=4.9;g.house.body('dog').z=-1.4;f.run(1);
  let o=g.games.action();assert.equal(o&&o.id,'shelf-peek');g.press();f.run(.6);assert(g.games.busy()&&g.games.steer(0,1,.01));assert(g.s.fun.shield>.5,'she looks');
  let n=0;while(!(g.shelf.up.dog&&g.shelf.now[g.shelf.up.dog.i].p>.72)&&n++<240)f.run(1/30);assert(n<240,'Lili does not dare');const i=g.shelf.up.dog.i;assert(g.shelf.view());g.let();f.run(1.1);
  assert.equal(g.shelf.now[i].kind,WORN,'not caught '+g.kinds());assert.equal(g.shelf.now[i].who,'girl');assert.equal(g.medal('shelf-catch'),1);f.run(2.5);assert.equal(g.kinds()[i],HOME);assert(!g.games.busy());
  // A tap is only a hint.
  f.run(1);o=g.games.action();assert.equal(o.id,'shelf-peek');g.games.use();f.run(.1);assert.equal(g.count('hint'),1);f.run(2);assert(!g.games.busy());
  // Early: nobody has done anything. Then too late.
  g.press();n=0;while(!(g.shelf.up.dog&&g.shelf.now[g.shelf.up.dog.i].p>.3)&&n++<240)f.run(1/30);const j=g.shelf.up.dog.i;g.let();f.run(.2);assert.equal(g.shelf.doing.girl.kind,'spy');assert.equal(g.shelf.doing.dog.kind,'sly');f.run(2.5);assert(!g.shelf.up.dog);
  g.press();n=0;while(g.shelf.now[j].kind===HOME&&n++<300)f.run(1/30);assert(n<300);f.run(1.2);g.let();assert(g.count('act',d=>d.h==='girl'&&d.kind==='oi')>=1,'no «Ой!»');f.run(3);assert(!g.games.busy());
  // She sweeps it up, a tap is enough.
  const s=g.shelf.now[j];if(s.kind===FLOOR){put(g,Math.min(5.2,s.x+.4),s.z);if(!nav.valid(g.s.p.x,g.s.p.z,.252))put(g,5,-2.4);f.run(.4);o=g.games.action();if(o.id==='shelf-eat'){g.games.use();f.run(3);o=g.games.action()}g.games.press&&0;assert(g.games.button());while(g.games.button().id==='shelf-eat'){g.games.use();f.run(3)}assert.equal(g.games.action().id,'shelf-sweep');g.press();f.run(.1);assert(g.games.busy());g.let();f.run(2.6);assert.equal(g.kinds()[j],HOME);assert(!g.games.busy())}
}
// Four at home. A cat pushes, the girl catches, Ryzhik gets a helmet; one comes late, one goes in the middle.
{
  const f=flats(),g=f.join('girl','A'),d=f.join('dog','B'),c=f.join('cat','C');f.run(2.5);
  put(c,5.3,-3.2);put(g,4.7,-3.7);put(d,4.6,-1);f.run(1.2);use(c,'shelf-up');f.run(1.6);assert.equal(c.shelf.up.cat.i,LID);
  for(const p of f.players){assert(p.shelf.up.cat,p.hero+' does not see him up there');assert(abs(p.house.body('cat').y-things[LID].cat.y)<.05,p.hero)}
  c.press();f.run(.8);assert(d.shelf.now[LID].p>.15&&d.shelf.now[LID].p<.5,'the others do not see it creep');assert(d.house.body('cat').fun.paw>.5,'nor his paw');
  let o=g.games.action();assert.equal(o.id,'shelf-catch');g.games.use();f.run(.9);assert.equal(c.shelf.doing.girl.kind,'catch','he does not see her hands');c.let();f.run(.1);
  assert(c.shelf.now[LID].kind===FALL,'let go in the green, and nothing '+c.shelf.now[LID].p);f.run(1.2);assert.equal(g.medal('shelf-catch'),1);assert.equal(d.shelf.now[LID].who,'girl');same(f,'caught');f.run(3);
  // The pot onto whoever stands below.
  const mount=i=>{if(!c.shelf.up.cat){put(c,5.3,things[i].z);f.run(.5);c.games.use();f.run(1.6)}let n=0;while(c.shelf.up.cat.i!==i&&n++<8){const dir=things[i].z>things[c.shelf.up.cat.i].z?1:-1;c.raw={a:dir,f:0};f.run(.1);c.raw=null;f.run(1.4)}assert.equal(c.shelf.up.cat.i,i)};
  // Hands that go up while it is already in the air are in time as well.
  if(c.shelf.up.cat.i!==LID)mount(LID);c.press();f.run(until(c,LID,.8));o=g.games.action();assert.equal(o.id,'shelf-catch');c.let();f.run(.12);g.games.use();f.run(1.6);for(const p of f.players)assert.deepEqual([p.shelf.now[LID].kind,p.shelf.now[LID].who,p.shelf.now[LID].mode],[WORN,'girl','hold'],p.hero+' does not see that she has caught it late');f.run(3.2);assert.equal(c.kinds()[LID],HOME);
  c.press();f.run(until(c,LID,.8));c.let();f.run(.3);assert(c.shelf.now[LID].kind!==HOME);
  put(g,4.5,-1);f.run(1);const e=f.join('red','D');f.run(2);same(f,'one who comes late');put(e,5.15,-3.4);f.run(.6);if(c.shelf.up.cat.i!==POT)mount(POT);c.press();f.run(until(c,POT,.8));c.let();f.run(1.5);
  for(const p of f.players){assert.equal(p.shelf.now[POT].kind,WORN,p.hero);assert.equal(p.shelf.now[POT].who,'red')}
  // Bong.
  {const b=e.s.p;put(d,Math.max(4.45,b.x-.6),b.z)}f.run(1.8);let k=0;assert.equal(d.shelf.offers(d.house.body('dog')).filter(o=>o.id==='shelf-bam').length,1);d.games.w.play(d.shelf.offers(d.house.body('dog')).find(o=>o.id==='shelf-bam').scene,{soft:true});f.run(1.2);assert(e.count('bong')===1&&c.count('bong')===1,'nobody hears it');
  // Flour from high above: whoever is near is a ghost, on all screens the same ones.
  put(d,5.1,-1.8);put(g,4.4,-1.6);put(e,4.4,-4.2);f.run(.5);mount(FLOUR);c.press();f.run(until(c,FLOUR,.8));c.let();f.run(2);for(const p of f.players)assert.deepEqual(Object.keys(p.shelf.ghost).sort(),['dog','girl'],p.hero);same(f,'flour');
  // The cat's player shuts his page up there. Nobody is left on the shelf.
  mount(PEAS);c.press();f.run(.5);f.leave(c,true);f.run(9);for(const p of f.players){assert(!p.shelf.up.cat,p.hero);if(p.house.here('cat'))assert(p.house.body('cat').y<.1)}
  // He with the helmet goes too: the pot lies on the floor.
  f.leave(e,true);f.run(9);for(const p of f.players)assert(p.kinds()[POT]!==WORN,p.hero);same(f,'the pot');
  // Another hero in the middle of it.
  put(d,things[CUP].dog.x-.05,things[CUP].dog.z);f.run(.5);let q=d.games.action();while(q.id!=='shelf-stand'){put(d,things[CUP].dog.x-.05,things[CUP].dog.z);f.run(.5);q=d.games.action();if(q.id==='shelf-puff'||q.id==='shelf-shake'){d.games.use();f.run(2.5);q=d.games.action()}if(d.shelf.now[CUP].kind!==HOME)break}
  d.games.use();f.run(1.6);d.press();f.run(.3);f.leave(d);const r=f.join('red','B');f.run(3);assert(!g.shelf.up.dog);same(f,'another hero');
  // She sweeps, and everything goes home on both screens.
  for(let n=0;n<14&&g.shelf.now.some(o=>o.kind!==HOME);n++){const o=g.shelf.now.find(o=>o.kind===FLOOR);if(!o){f.run(1);continue}for(const [u,v] of [[0,.7],[0,-.7],[-.6,.4],[.5,.5],[-.6,-.4],[-.9,0]])if(nav.valid(o.x+u,o.z+v,.252)){put(g,o.x+u,o.z+v);break}f.run(.4);const b=g.games.button();if(!b||b.id!=='shelf-sweep'){g.games.use();f.run(2.5);continue}g.press();f.run(1.5);g.let();f.run(1.2)}
  f.run(2);same(f,'swept');assert(g.kinds().every(k=>k===HOME),'she cannot get it tidy '+g.kinds());
  assert.equal(Math.max(...f.players.map(p=>Math.max(...p.sizes)))<1000,true)
}
// ---- Every fifth word is lost, all press whatever there is, and still they see the same in the end.
{
  const f=flats({lag:[.05,.5]});f.lose=.2;const all=heroes.map((h,i)=>f.join(h,'P'+i));f.run(2);all.forEach((p,i)=>put(p,4.5+.2*i,-3.6+i*.8));
  for(let i=0;i<360;i++){
    const p=all[Math.floor(random()*4)],n=random();
    if(n<.40){const o=p.games.action();if(o&&!o.hold)p.games.use();else if(o){p.games.button();p.games.grab(true)}}
    else if(n<.62)p.games.grab(false);else if(n<.72)p.stick={x:sin(i),z:cos(i)};else if(n<.84)p.stick=null;else if(n<.87)p.games.jump();else if(n<.89)p.games.stop();else if(n<.97){p.raw={a:random()<.5?-1:1,f:0};f.run(.1);p.raw=null}else put(p,4.5+.7*random(),-.6-3.6*random());
    f.run(.2)
  }
  for(const p of all){p.stick=p.raw=null;p.games.grab(false);p.games.stop()}f.lose=0;f.run(4);
  for(const p of all){assert(!p.games.busy(),p.hero);assert(p.s.p.y<.03,p.hero+' hangs up there');assert(!p.shelf.up[p.hero])}
  f.run(4);agree(f,'after a wild time');f.run(80);for(const p of all)assert(p.kinds().every(k=>k===HOME),p.hero+' '+p.kinds());agree(f,'tidy');
  for(const p of all)for(const h of heroes)if(p.house.here(h)&&!p.shelf.doing[h])assert(!p.house.body(h).fun||p.house.body(h).fun.k<1.01);
  const words=all.reduce((n,p)=>n+p.told,0);assert(words/(4*170)<3,'too many words '+words)
}
console.log('PASS · shelf: Lili alone, a cat and Lili below, the girl who does not look, four with a slow post, late, gone, let go, lost words')
