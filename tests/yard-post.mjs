// A post office for the tests of the common yard: every player has a walk of his own
// in Node, the messages between them are carried with delays. No page, no network.
import assert from 'node:assert/strict';
import {yardNavigation} from '../src/yard/nav.js';
import {makeWalk} from '../src/yard/walk.js';
import {makeFriends} from '../src/yard/friends.js';
import {makeKadjarPlay} from '../src/yard/kadjar-play.js';
import {makeWinterPlay} from '../src/yard/winter-play.js';
import {makeSeesaw} from '../src/yard/seesaw.js';
import {makeCrew,heroes,signs} from '../src/yard/crew.js';
import {makeAntics,yardPlace,kinds} from '../src/yard/antics.js';
import {makeGames,list} from '../src/yard/games.js';
import {makeKeep} from '../src/yard/keep.js';

export const nav=yardNavigation(),gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
let seed=77;
// Every part of a long test begins with the same dice: something new elsewhere in the game must not
// change what happens in it.
export const reseed=(n=77)=>{seed=n};
export const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
// ---- One yard on the wire
// `given`: tickets or a «Профи» of its own for makeGames().
export function post({lag=[.03,.12],season='summer',games=list,given={}}={}){
  let t=100;const seats=[null,null,null,null],players=[],mail=[];
  const post={season,players,seats,get t(){return t},
    // One message on its way. A line that hangs, blinks or mixes them up: yard-storm.mjs has its own.
    mail,carry(p,q,h,m){const at=Math.max(q.last||0,t+lag[0]+random()*(lag[1]-lag[0]));q.last=at;mail.push({at,to:q,h,m})},
    join(hero,name,skew=0){
      const i=heroes.indexOf(hero);assert.equal(seats[i],null,hero+' is taken');
      const p={hero,name,log:[],heard:[],sizes:[]};
      const emit=(n,d)=>{p.log.push([n,d]);if(p.crew&&p.share&&!p.quiet)p.share(n,d)};
      p.crew=makeCrew({now:()=>t+skew,emit:(n,d)=>{p.log.push([n,d]);if(n==='come'&&p.keep){p.keep.share();p.walk.games.greet(d.hero)}},hear:(h,n,v)=>{p.heard.push([h,n,v]);p.quiet=true;hear(p,h,n,v);p.quiet=false},
        send(m){
          const text=JSON.stringify({t:'m',...m});p.sizes.push(text.length);
          // The same rules as on the server.
          assert(text.length<1024,'too long: '+text.length);
          assert(m.b.length<=4&&m.b.every(r=>r.length<=18&&r.every(v=>Number.isFinite(v)&&Math.abs(v)<=1e6)),text);
          assert(!m.e||m.e.length<=8&&m.e.every(r=>r.length<=10&&r.every(Number.isFinite)),text);
          for(const k of ['w','n','c'])assert(!m[k]||m[k].length<=12&&m[k].every(Number.isFinite),text);
          for(const q of players)if(q!==p)post.carry(p,q,heroes.indexOf(p.hero),JSON.parse(text))
        }});
      p.share=(n,d)=>share(p,n,d);
      p.keep=makeKeep({tell:(...v)=>{if(!p.quiet)p.crew.tell('keep',...v)}});
      // His walk; a new one when the weather turns, see yard-season.mjs.
      p.dress=season=>{
      const w=p.walk=makeWalk({nav,season,random,emit});w.nav=nav;
      w.guests=makeFriends({walk:w,nav,random,emit});w.car=makeKadjarPlay({walk:w,nav,season,random,emit});w.tom=makeWinterPlay({walk:w,nav,season,random,emit});w.see=makeSeesaw({walk:w,nav,random,emit});
      w.antics=makeAntics(yardPlace({random,walk:w,crew:p.crew,emit,winter:season==='winter'}));
      w.games=makeGames({...given,walk:w,nav,season,random,keep:p.keep,emit,games,tell:(...v)=>{if(!p.quiet)p.crew.tell('game',...v)}});
      return w};
      const w=p.dress(season);
      seats[i]=name;players.push(p);p.crew.open(hero,seats);p.crew.bind(w);
      if(hero!=='girl'&&hero!=='dog'){w.who='girl';w.swap('cat')}else w.who=hero;
      for(const q of players)q.crew.sit(seats);
      return p
    },
    // His page has gone without a word: his name stands in the list until the server notices.
    silence(p){players.splice(players.indexOf(p),1)},
    forget(hero){seats[heroes.indexOf(hero)]=null;for(const q of players)q.crew.sit(seats)},
    leave(p){seats[heroes.indexOf(p.hero)]=null;players.splice(players.indexOf(p),1);for(const q of players)q.crew.sit(seats)},
    move(p,hero){
      const i=heroes.indexOf(hero);assert.equal(seats[i],null);seats[heroes.indexOf(p.hero)]=null;seats[i]=p.name;
      const slot=hero==='red'?'cat':hero;if(slot==='cat'||p.walk.who==='cat')p.walk.stop();
      p.crew.become(hero);p.hero=hero;
      if(p.walk.who!==slot){if(p.walk.swap(slot)!==slot){p.walk.stop();p.walk.swap(slot)}}else if(slot==='cat')p.walk.tom.come();
      for(const q of players)q.crew.sit(seats)
    },
    run(seconds,input=()=>null,dt=1/30){
      for(let n=Math.round(seconds/dt);n--;){
        t+=dt;
        for(let i=0;i<mail.length;)if(mail[i].at<=t){const {to,h,m}=mail.splice(i,1)[0];if(players.includes(to))to.crew.take(h,m)}else i++;
        for(const p of players){
          // The page of a tablet that sleeps draws nothing, but its line still hears the others.
          if(p.asleep)continue;
          const q=input(p)||{x:0,z:0};for(let k=0;k<2;k++)p.walk.tick(dt/2,q);p.crew.flush();check(p)}
        post.each&&post.each()
      }
    }};
  return post
}
// What outing.js passes on, in short.
const pleas=['','water','ball'];
function share(p,n,d){
  const c=p.crew,w=p.walk;
  if(n==='mess')c.tell(n,d.x,d.z);else if(n==='bagged')c.tell(n);else if(n==='binned')c.tell(n,d.x,d.z);else if(n==='pour'||n==='drunk'||n==='grab')c.tell(n,d.x,d.z);
  else if(n==='throw')c.tell(n,d.to.x,d.to.z,d.height,d.flight);else if(n==='give'||n==='drop')c.tell('give');else if(n==='lights')c.tell(n,d);
  else if(n==='tom-shake')c.tell('shake',d.fall.x,d.fall.y,d.fall.z,d.fall.tx,d.fall.ty,d.fall.tz,+d.fall.hit);else if(n==='tom-plop')c.tell('plop',d.x,d.z,+d.hit);
  else if(n==='seesaw-push')c.tell('seesaw',d.end);
  else if(n==='car-toot')c.tell('toot');
  else if(n==='beg'){if(d.live)c.tell('ask',pleas.indexOf(d.what))}
  else if(n==='progress')c.tell('count',w.tasks.indexOf(d.task))
}
function hear(p,h,n,v){
  if(n==='antic'){p.walk.antics.hear(...v);return}
  if(n==='game'){p.walk.games.hear(h,v);return}
  if(n==='keep'){p.keep.hear(...v);return}
  if(n==='seesaw'){p.walk.see.push(v[0]);return}
  const w=p.walk,c=p.crew,j=h==='red'!==(p.hero==='red')&&(h==='red'||p.hero==='red')?w.mate:w.tom;
  if(n==='bark'&&!w.guests.playing())w.guests.hear(false,w.dog,!!v[0]);if(n==='love')w.guests.fright.soothe(v[0],v[2]);
  if(n==='mess')w.mess={x:v[0],z:v[1]};if(n==='bagged'){w.mess=null;w.bag=true}if(n==='binned')w.bag=false;
  if(n==='pour')w.bowl={x:v[0],z:v[1],at:w.time+2.7,since:w.time};if(n==='give')w.fetched=false;if(n==='toot')w.car.hello(true);if(n==='ask'&&w.who==='girl')w.asked={what:pleas[v[0]],at:w.time};if(n==='drunk')w.bowl=null;if(n==='throw')w.thrownTo({x:v[0],z:v[1]},v[3]);if(n==='grab')w.toy=null;
  if(n==='lights')w.lights=v[0];if(n==='count')w.count(w.tasks[v[0]].id,w.dog);if(n==='hop'&&c.mine('dog'))w.nudge();
  if(n==='shake')j.fall={age:0,time:.44,x:v[0],y:v[1],z:v[2],tx:v[3],ty:v[4],tz:v[5],hit:!!v[6]};
  if(n==='plop'){j.heap={age:0,x:v[0],z:v[1],shake:0,hit:!!v[2],heading:w.dog.heading};if(v[2]&&c.mine('dog'))w.play('snowed')}
}
function check(p){
  const w=p.walk;
  for(const a of [w.girl,w.dog,w.cat].concat(w.mate.out?[w.mate]:[]))for(const k of ['x','y','z','heading','pace','speed'])assert(Number.isFinite(a[k]),p.hero+' '+k);
}
export const to=(a,b,f=1)=>{const x=b.x-a.x,z=b.z-a.z,l=Math.hypot(x,z);return l<.3?null:{x:x/l*f,z:z/l*f}};
export const body=(p,h)=>p.crew.body(h);


// ---- What a check may say of a body, whatever else goes on in the yard.
// Some games put one onto something, or right against it: there he may be up in the air, and this one thing
// does not count as a wall. Only as long as the game says that it has him: the step after that he stands free.
const own={spin:'carousel',swing:'swing',gym:'bars',climb:'ladder'};
export const onto=(w,a)=>{const g=w.games&&w.games.all.find(g=>g.has&&g.has(a)||g.name==='hoop'&&a===w.girl&&g.my.leap);return g?g.name:''};
// In «Прятки» one sits in the middle of a bush, see yard-seek.mjs.
const hidden=(w,a)=>{const s=w.games&&w.games.find('seek'),q=s&&s.now.on&&s.now.st[['girl','dog'].find(h=>w[h]===a)];return !!q&&(q.mode==='place'||!!q.pop)};
export function free(w,a,r){
  if(nav.valid(a.x,a.z,r)||hidden(w,a))return true;const but=own[onto(w,a)];
  return !!but&&nav.blocks.every(b=>b.id===but||!(a.x>b.x0-r&&a.x<b.x1+r&&a.z>b.z0-r&&a.z<b.z1+r))&&nav.rounds.every(c=>c.id===but||Math.hypot(a.x-c.x,a.z-c.z)>=c.r+r)
}
