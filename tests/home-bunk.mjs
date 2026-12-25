// The upper bunk (src/home/bunk.js) without a page: Lili alone pulls herself up, throws into the toy basket and slides down;
// up to four flats with a slow line: ladder, leaps, things that fly and come back, the basket on its rope, places that
// change hands, a player who goes in the middle, one who comes late, another hero, letting go at any moment, lost words.
//   SEED=5 node tests/home-bunk.mjs
import assert from 'node:assert/strict';
import {navigation} from '../src/navigation.js';
import {resetJump,settle,leapStep,driveScale,settleTimers,prepareJump} from '../src/leap.js';
import {makeHousehold,paces} from '../src/home-crew.js';
import {makeHomeGames} from '../src/home/games.js';
import {makeBunk,bunkMedals,states,crate} from '../src/home/bunk.js';
import * as F from '../src/home/bunk-films.js';
import {plain} from '../src/yard/antics.js';
import {roomAt} from '../src/world.js';
import {heroes} from '../src/yard/crew.js';
import {blocks} from './home-floor.mjs';

const nav=navigation(blocks()),{hypot,sin,cos,abs,max,min}=Math,gap=(a,b)=>hypot(a.x-b.x,a.z-b.z),roomOf=p=>{const r=roomAt(p.x,p.z);return r?r.id:''};
let seed=+process.env.SEED||31;const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
const games=[['rounds',()=>({})],['bunk',makeBunk]];

// ---- The films: every hero, every act, numbers all the way, and nobody through the ceiling, the beam or the floor
for(const act of F.acts.slice(1))for(const h of heroes)for(const p of [0,1,2,3])for(const arg of [0,1])for(let t=0;t<4;t+=.04){
  const q={h,act,t,p,arg,c:t,from:{x:9.2,y:.018,z:-1.7,heading:0,tilt:0,bank:0},heave:t,k:min(1,t/2),page:t},o={},f=Object.assign({},plain);F.film(q,o,f);
  for(const k of ['x','y','z','heading','tilt','bank'])assert(Number.isFinite(o[k]),act+' '+h+' '+k);for(const k in plain)assert(Number.isFinite(f[k]),act+' '+h+' f.'+k);
  assert(o.y>=0&&o.y<2.6,act+' '+h+' y '+o.y);
  if(o.x>7.9)assert(o.z<-.08,act+' '+h+' in the wall');
  if(t>F.length(q)-.01&&t<F.length(q)+.03&&F.downs.includes(act))assert(nav.valid(o.x,o.z,.252)&&o.y<.12,act+' '+h+' ends at '+[o.x,o.y,o.z].map(n=>n.toFixed(2)))
}
assert(nav.valid(F.landing.x,F.landing.z,.252)&&nav.valid(F.foot.x,F.foot.z,.252));
assert.equal(bunkMedals.length,3);

// ---- The page in short, as in home-games.mjs
function person(s){
  const p={s,route:[],events:[],stick:null,busy:false,medals:[]};
  const body=h=>p.house?p.house.here(h)?p.house.body(h):null:h==='dog'?p.solo:null,me=()=>p.house?p.house.hero:'dog';
  const host={me,body,nav,here:h=>p.house?p.house.here(h):h==='dog',live:h=>p.house?h===me()||p.house.crew.here(h):h==='dog',mine:h=>p.house?h===me()||p.house.crew.mine(h):h==='dog',
    other:h=>p.busy&&h===me(),free:()=>!p.busy,room:()=>roomOf(s.p),roomOf,go(q){p.route=nav.path(s.p,[q]).concat([{x:q.x,z:q.z}])},halt(){p.route=[];s.speed=0},film:()=>false};
  p.play=()=>{p.games=makeHomeGames({host,random,games,emit:d=>{p.events.push(d);if(d.what==='medal')p.medals.push(d.id)},tell:(...v)=>{assert(v.length<=9&&v.every(Number.isFinite),v.join());p.told=(p.told||0)+1;if(p.house)p.house.tell('game',...v)}});s.games={holds:p.games.holds,fit:p.games.fit};p.bunk=p.games.find('bunk')};
  p.drive=dt=>{
    const cat=/cat|red/.test(me()),q=p.stick;settleTimers(s,dt);
    for(let k=0;k<2;k++){
      p.games.tick(dt/2,{x:q?q.x:0,z:q?q.z:0,a:q?q.a||0:0,f:q?q.f||0:0});p.games.view();p.games.gauge();
      if(p.games.steer(0,q?1:0,dt/2)){p.route=[];continue}
      if(q){p.route=[];p.games.call()}
      while(p.route.length&&gap(p.route[0],s.p)<.03)p.route.shift();
      let v=q;if(!v&&p.route.length){const b=p.route[0],d=gap(b,s.p);v={x:(b.x-s.p.x)/d,z:(b.z-s.p.z)/d}}
      const x=v?v.x||0:0,z=v?v.z||0:0,n=Math.min(1,hypot(x,z)),ox=s.p.x,oz=s.p.z;s.speed=n;if(n>.015)s.heading=Math.atan2(x,z);
      leapStep(s,s.p,dt/2,cat);const w=dt/2*driveScale(s,cat)*paces[me()]*p.games.speed();s.floor=nav.move(s.p,x*w,z*w);settle(s,s.p);
      if(hypot(s.p.x-ox,s.p.z-oz)<2e-5&&!s.air)s.speed=0
    }
  };
  return p
}
const state=(x,z)=>{const s={mode:'chase',p:{x,y:.018,z},heading:Math.PI,speed:0,room:'hall',activity:0,floor:.018};resetJump(s);return s};
function flats({lag=[.05,.3]}={}){
  let t=50;const seats=[null,null,null,null],players=[],mail=[];
  const f={players,lose:0,
    join(hero,name){
      const i=heroes.indexOf(hero);seats[i]=name;const s=state(0,2.5),p=person(s);p.hero=hero;
      const send=m=>{const text=JSON.stringify({t:'m',...m});assert(text.length<1000,text);assert(!m.e||m.e.length<=8&&m.e.every(r=>r.length<=10&&r.every(Number.isFinite)),text);
        if(f.lose&&random()<f.lose&&m.e)m=Object.assign({},m,{e:undefined});
        for(const q of players)if(q!==p){const at=Math.max(q.last||0,t+lag[0]+random()*(lag[1]-lag[0]));q.last=at;mail.push({at,to:q,h:i,m:JSON.parse(JSON.stringify(m))})}return true};
      p.house=makeHousehold({s,nav,hero,seats,send,random,now:()=>t,held:a=>p.games?p.games.holds(a):0,emit:(n,d)=>{if(n==='come'&&p.games)p.games.greet(d.hero)},
        hear:(h,n,v)=>{if(n==='game')p.games.hear(h,v)}});
      Object.assign(s.p,{x:p.house.start.x,z:p.house.start.z});p.play();players.push(p);for(const q of players)q.house.seats(seats);return p
    },
    // `silent`: his page was shut, no last word.
    leave(p,silent){if(silent)p.house.tell=()=>{};p.games.close();seats[heroes.indexOf(p.hero)]=null;p.house.close();players.splice(players.indexOf(p),1);for(const q of players)q.house.seats(seats)},
    run(seconds,dt=1/30){for(let n=Math.round(seconds/dt);n--;){
      t+=dt;for(let i=0;i<mail.length;)if(mail[i].at<=t){const {to,h,m}=mail.splice(i,1)[0];if(players.includes(to))to.house.take(h,m)}else i++;
      for(const p of players){p.house.frame(dt);p.drive(dt);check(p)}}}};
  return f
}
function check(p){
  for(const h of heroes){
    const a=p.house.body(h);for(const k of ['x','y','z','heading','pace','speed'])assert(Number.isFinite(a[k]),p.hero+' '+h+' '+k);
    if(!p.house.here(h))continue;
    if(p.house.crew.mine(h)&&!p.bunk.riders[h]&&a.floor<.05&&!a.air)assert(nav.valid(a.x,a.z,.2),h+' stands in the furniture '+a.x.toFixed(2)+' '+a.z.toFixed(2));
    // Nobody hangs in the air or lies about on the bed without the game.
    if(p.house.crew.mine(h)&&!p.bunk.riders[h]&&!a.air)assert(a.y<.95,h+' was forgotten up there '+a.y)
  }
  for(const i of p.bunk.items)assert(Number.isFinite(i.x+i.y+i.z)&&i.st>=0&&i.st<6)
}
const put=(p,x,z)=>{Object.assign(p.s.p,{x,z,y:.018});p.s.floor=.018;p.s.air=false;p.route=[]};
const press=(p,want)=>{const o=p.games.action();assert(o,p.hero+': no button, wanted '+want);if(want)assert.equal(o.id,'bunk-'+want);p.games.use();return o.id};
const act=(p,h=p.hero)=>p.bunk.riders[h]?p.bunk.riders[h].act:'';
const push=(p,a,f=0)=>{p.stick=a||f?{x:-a,z:f,a,f}:null};
const hold=(p,f,sec)=>{p.games.button();assert(p.games.grab(true),'nothing to hold');f.run(sec);p.games.grab(false)};

// ---- Lili alone at home: she has nobody, and does it herself
{
  const s=state(8.9,-2.4),p=person(s);p.hero='dog';p.solo={hero:'dog',fun:null,quiet:null,tilt:0,bank:0,tumble:0,sink:0,get x(){return s.p.x},set x(v){s.p.x=v},get y(){return s.p.y},set y(v){s.p.y=v},get z(){return s.p.z},set z(v){s.p.z=v},get pace(){return s.speed*2.42},set pace(v){s.speed=v/2.42}};
  for(const k of ['heading','speed','air','v','windup','impact','floor'])Object.defineProperty(p.solo,k,{get:()=>s[k],set(v){s[k]=v}});
  p.play();const f={run(sec,dt=1/30){for(let n=Math.round(sec/dt);n--;){p.drive(dt);for(const i of p.bunk.items)assert(Number.isFinite(i.x+i.y+i.z))}}};f.run(.2);
  const B=p.bunk,go=()=>{put(p,9.3,-1.8);f.run(.2);press(p,'beg');f.run(1.6);assert.equal(act(p),'beg');assert(abs(s.p.x-F.foot.x)<.1);press(p,'self');f.run(1.6);assert.equal(act(p),'ride');
    for(let i=0;i<200&&act(p)==='ride';i++){if(B.strength(B.lift.t)>.8&&B.lift.heave>.5)press(p,'heave');f.run(1/30)}assert.equal(act(p),'over','she does not arrive')};
  go();f.run(1);assert.equal(act(p),'up');assert(s.p.y>1.7&&s.p.z>-1);assert(p.medals.includes('bunk-lift'),'five good pulls and no medal '+p.medals);assert.equal(p.games.holds(p.solo),3);
  // Nobody below: the ring runs to the toy basket and back, she lets go when it is on it.
  assert.equal(B.riders.dog.p,1);p.games.button();assert(p.games.grab(true));f.run(.1);assert(B.aim.on&&act(p)==='aim');let hit=false;
  for(let i=0;i<150&&!hit;i++){f.run(1/30);hit=gap(B.aim,crate)<.05}assert(hit,'the ring never comes to the basket');p.games.grab(false);assert.equal(act(p),'throw');f.run(1.8);assert(p.medals.includes('bunk-basket'));
  assert(B.items.some(i=>i.st===states.CRATE));f.run(12);assert(B.items.every(i=>i.st===states.BED),'the toy does not come home');
  // The stick leads from place to place, one push after the other, and stops at the ends.
  push(p,1);f.run(2);push(p,0);assert.equal(B.riders.dog.p,3);press(p,'dig');f.run(1.9);assert(B.items.some(i=>i.st!==states.BED),'nothing flies out of the bed');
  push(p,-1);f.run(.3);push(p,0);f.run(.4);assert.equal(B.riders.dog.p,2);press(p,'tent');f.run(1.2);assert(B.tent.on&&B.tent.k===1);press(p,'show');f.run(.4);assert.equal(act(p),'show');const n=B.riders.dog.arg;press(p,'show');f.run(.1);assert.notEqual(B.riders.dog.arg,n);
  push(p,-1);f.run(2);push(p,0);assert.equal(B.riders.dog.p,0);press(p,'slide');f.run(3);assert.equal(act(p),'');assert(s.p.y<.03&&gap(s.p,F.landing)<.05&&!p.games.busy());assert(!s.fun&&!p.solo.tilt);
  f.run(1.8);assert(!B.tent.on,'the tent stays up without anybody');assert(B.slide.k<1);f.run(2);assert.equal(B.slide.k,0);
  // A leap down from the middle, a tap on the floor from below, broken off at every moment.
  go();f.run(1);assert(p.games.jump());f.run(.3);assert(!p.games.jump()||act(p)==='hop');f.run(1.2);assert.equal(act(p),'');assert(nav.valid(s.p.x,s.p.z,.25));
  for(let i=0;i<30;i++){put(p,9.3,-1.8);f.run(.1);press(p,'beg');f.run(.3+i*.17);if(act(p)==='beg'&&p.games.action())p.games.use();f.run(i*.05);p.games.stop();assert(!p.games.busy()&&!s.fun&&s.p.y<.03,'let go at '+i);assert(nav.valid(s.p.x,s.p.z,.25),'left in the furniture');f.run(.2);assert.equal(act(p),'')}
  // Away from the ladder she stops begging as soon as the stick is pushed.
  put(p,9.3,-1.8);f.run(.1);press(p,'beg');f.run(2);assert.equal(act(p),'beg');push(p,0,-1);f.run(.5);push(p,0);assert.equal(act(p),'');
  // The card, and a finger on the bed.
  put(p,7.5,-3);const card=p.games.menu().find(c=>c.id==='bunk');assert(card&&!card.off);p.games.send(card.at,card.then);f.run(4);assert.equal(act(p),'beg');p.games.close();f.run(.3);assert(s.p.y<.03)
}
// ---- A girl alone with Lili whom the game leads: Lili brings back what flies, begs, is pulled up, comes down after her
{
  const f=flats(),a=f.join('girl','A');f.run(2);put(a,9.2,-1.9);Object.assign(a.house.body('dog'),{x:8.2,z:-2.6});f.run(.5);press(a,'up');f.run(1);assert.equal(act(a),'climb');assert(a.games.view());f.run(3);assert.equal(act(a),'up');assert.equal(a.bunk.riders.girl.p,0);
  const seen={},dog=()=>a.bunk.riders.dog;let raised=0,thrown=0;
  for(let i=0;i<4200&&!(seen.pick&&seen.ride&&seen.up&&thrown>3);i++){
    f.run(1/30);if(dog())seen[dog().act]=1;const o=a.games.action();
    if(o&&/heave/.test(o.id)&&a.bunk.strength(a.bunk.lift.t)>.8&&a.bunk.lift.heave>.5)a.games.use();
    else if(o&&/raise/.test(o.id)&&(seen.pick||i>1500)){a.games.use();raised++}
    else if(o&&/catch/.test(o.id))a.games.use();
    else if(act(a)==='up'&&i%40===0){if(a.bunk.riders.girl.p===0&&!dog()){push(a,1);f.run(.1);push(a,0)}else if(o&&o.hold){hold(a,f,.1);thrown++}}
  }
  assert(raised>0&&seen.ride&&seen.over,'Lili is not pulled up '+Object.keys(seen));assert(seen.pick,'Lili throws nothing back');assert(a.house.body('dog').y>1.7||act(a,'dog')!=='up');
  // She comes down when I do.
  a.games.stop();assert(!a.games.busy());f.run(20);for(let i=0;i<40&&dog()&&dog().act!=='beg';i++)f.run(.5);assert(!dog()||dog().act==='beg','she stays up there alone: '+act(a,'dog'));f.leave(a)
}
// ---- Lili with a player, the girl led by the game: she comes, climbs, pulls, and throws at those below
{
  const f=flats(),b=f.join('dog','B');f.run(2);put(b,9.2,-1.9);Object.assign(b.house.body('girl'),{x:8.2,z:-3});f.run(.3);press(b,'beg');f.run(1.5);assert.equal(b.games.action().id,'bunk-woof');b.games.use();
  for(let i=0;i<700&&act(b)!=='over';i++)f.run(1/30);assert.equal(act(b),'over','nobody helps her '+act(b,'girl'));f.run(1);
  b.games.jump();f.run(1.5);assert.equal(act(b),'');put(b,8.2,-2.6);const w=[];for(let i=0;i<900;i++){f.run(1/30);if(act(b,'girl')==='throw')w.push(i);if(act(b)==='bonk')w.hit=1}
  assert(w.length>0,'she throws nothing');f.run(20);assert.equal(act(b,'girl'),'','she stays up there for ever '+act(b,'girl'));f.leave(b)
}
// ---- Four players, a slow line: everybody sees the same
{
  const f=flats(),a=f.join('girl','A'),b=f.join('dog','B'),c=f.join('cat','C'),d=f.join('red','D'),all=[a,b,c,d];f.run(2.5);for(const p of all)assert.equal(p.house.present().length,4);
  const same=(what,k=.12)=>{for(const p of all)for(const h of heroes){const q=all.find(q=>q.hero===h),o=p.house.body(h),m=q.house.body(h);assert(gap(o,m)<k&&abs(o.y-m.y)<k,what+': '+p.hero+' sees '+h+' elsewhere '+[o.x-m.x,o.y-m.y,o.z-m.z].map(n=>n.toFixed(2))+' '+act(p,h)+' '+act(q,h))}};
  put(a,9.2,-1.9);put(b,8.2,-2.6);put(c,9.0,-2.1);put(d,7.6,-3.6);f.run(.6);press(a,'up');press(c,'leap');f.run(6);
  assert.equal(act(a),'up');assert.equal(act(c),'up');assert(a.house.body('girl').y>1.7);same('two up there');for(const p of all){assert.equal(act(p,'girl'),'up',p.hero);assert.equal(act(p,'cat'),'up',p.hero);assert.equal(p.games.has(p.house.body('cat')),true)}
  // She goes where he sits: they change places, on every screen.
  const pc=c.bunk.riders.cat.p;assert.equal(pc,1);push(a,1);f.run(.06);push(a,0);f.run(1.6);assert.equal(a.bunk.riders.girl.p,1);for(const p of all){assert.equal(p.bunk.riders.girl.p,1,p.hero);assert.equal(p.bunk.riders.cat.p,0,p.hero)}same('changed places');
  // A pillow at Lili: her own screen says that it was her, and everybody sees it lie there. She throws it back.
  put(b,8.6,-2.5);f.run(1.2);assert(a.games.tap({x:8.6,z:-2.5},q=>gap(q,{x:8.6,z:-2.5})*300+(q.y>1?999:0)));f.run(.9);assert.equal(act(a),'up');f.run(1);for(const p of all)assert(p.events.some(e=>e.game==='bunk'&&e.what==='cue'&&e.name==='bonk'&&e.h==='dog'),p.hero+' has not seen it hit her');
  f.run(.8);const lies=a.bunk.items.find(i=>i.st===states.FLOOR);assert(lies);for(const p of all){const i=p.bunk.items[lies.i];assert.equal(i.st,states.FLOOR,p.hero);assert(gap(i,lies)<.3)}
  put(b,lies.x-.4,lies.z-.3);if(!nav.valid(b.s.p.x,b.s.p.z,.252))put(b,8.5,-2.4);f.run(.4);const o=b.games.action();assert(o&&(o.id==='bunk-pick'),'no way to pick it up '+(o&&o.id));o.tap();f.run(1.2);
  let got=0;for(let i=0;i<60;i++){f.run(1/30);for(const p of [a,c]){const o=p.games.action();if(o&&o.id==='bunk-catch'){o.tap();got++}}}assert(got,'nobody up there may catch it');
  assert([a,c].some(p=>p.events.some(e=>e.what==='cue'&&e.name==='catch')));f.run(2);for(const p of all)assert.equal(p.bunk.items[lies.i].st,states.BED,p.hero);
  // Lili is pulled up by the cat at the gap, he with his teeth, and falls asleep on nobody.
  put(b,9.2,-1.9);f.run(.3);press(b,'beg');f.run(2.2);assert.equal(c.games.action().id,'bunk-raise');press(c,'raise');f.run(1.9);for(const p of all)assert.equal(act(p,'dog'),'ride',p.hero);
  for(let i=0;i<500&&act(b)==='ride';i++){f.run(1/30);const o=c.games.action();if(o&&o.id==='bunk-heave'&&c.bunk.strength(c.bunk.lift.t)>.7&&c.bunk.lift.heave>.4)o.tap()}
  f.run(1.6);assert.equal(act(b),'up');for(const p of all)assert(p.house.body('dog').y>1.7,p.hero);assert(c.medals.includes('bunk-lift'));same('Lili up there');
  // The fourth one: he leaps onto the tent, and it comes down on them.
  const free=[0,1,2,3].find(n=>!heroes.some(h=>a.bunk.riders[h]&&a.bunk.riders[h].p===n));assert(free!==undefined);const under=all.find(p=>p.bunk.riders[p.hero]&&p.bunk.riders[p.hero].p===2);assert(under);
  press(under,'tent');f.run(1.6);for(const p of all)assert(p.bunk.tent.on,p.hero+' sees no tent');put(d,9.0,-2.1);f.run(.3);press(d,'leap');f.run(4);for(const p of all){assert(!p.bunk.tent.on,p.hero+' still has the tent');assert.equal(new Set(heroes.map(h=>p.bunk.riders[h].p)).size,4,'two on one place')}
  for(const p of all)assert.equal(p.games.menu().find(c=>c.id==='bunk').off,'Там уже тесно! Подожди немножко.');
  // Somebody new sees them where they are, the player of the cat shuts his page, and the cat goes home or down.
  f.leave(c,true);f.run(4);for(const p of [a,b,d]){assert(!p.bunk.riders.cat,p.hero+' still sees him');if(p.house.here('cat'))assert(p.house.body('cat').y<.1)}
  const e=f.join('cat','E');f.run(3);for(const h of ['girl','dog','red']){assert(e.bunk.riders[h],'late, and does not know of '+h);assert(e.house.body(h).y>1.5,'late, and sees '+h+' below')}
  // All of them down the blanket, one after the other.
  for(const p of [a,b,d]){for(let i=0;i<90&&p.bunk.riders[p.hero].p;i++){push(p,-1);f.run(1/30)}push(p,0);f.run(.5);press(p,'slide');f.run(3)}for(const p of [a,b,d]){assert.equal(act(p),'');assert(p.s.p.y<.03)}
  // Another hero in the middle of it.
  put(d,9.0,-2.1);f.run(.4);press(d,'leap');f.run(3);assert.equal(act(d),'up');f.leave(d);f.run(3);for(const p of f.players)for(const h of heroes)if(p.house.here(h))assert(p.house.body(h).y<.1,p.hero+' '+h);
  // Four numbers a second at most from somebody who only sits there.
  put(a,9.2,-1.9);f.run(.3);press(a,'up');f.run(4);const n=a.told;f.run(10);assert(a.told-n<8,'too many words '+(a.told-n));a.games.stop()
}
// ---- A book, five pages and good night; the cat lies down on it
{
  const f=flats(),a=f.join('girl','A'),c=f.join('cat','C');f.run(2);put(a,9.2,-1.9);f.run(.3);press(a,'up');f.run(3.4);push(a,1);f.run(2);push(a,0);assert.equal(a.bunk.riders.girl.p,3);press(a,'read');f.run(1);
  put(c,9.0,-2.1);f.run(.3);press(c,'leap');f.run(3);push(c,1);f.run(.5);push(c,0);f.run(.5);if(c.bunk.riders.cat.p!==2){push(c,1);f.run(.2);push(c,0);f.run(.6)}assert.equal(c.bunk.riders.cat.p,2,'he pushes the reader away');press(c,'flop');f.run(3.2);assert.equal(act(c),'up');assert.equal(act(a),'read');
  for(let i=0;i<5;i++){press(a,'page');f.run(1)}assert.equal(c.bunk.riders.girl.arg,5);press(a,'page');f.run(3);assert.equal(act(c,'girl'),'nod');press(a,'wake');f.run(1);assert.equal(act(c,'girl'),'up')
}
// ---- Every fifth word is lost, everybody presses whatever there is, and in the end nobody is stuck
{
  const f=flats({lag:[.05,.5]});f.lose=.2;const all=heroes.map((h,i)=>f.join(h,'P'+i));f.run(2);all.forEach((p,i)=>put(p,7.6+i*.4,-2-(i%2)*.5));
  for(let i=0;i<500;i++){
    const p=all[Math.floor(random()*4)],n=random();
    if(n<.42){const o=p.games.action();if(o&&!o.hold)p.games.use();else if(o){p.games.button();p.games.grab(true)}}
    else if(n<.55)p.games.grab(false);else if(n<.72){const a=random()<.5?-1:1;push(p,a,0);if(!p.bunk.riders[p.hero])p.stick={x:8.8-p.s.p.x,z:-2-p.s.p.z,a:0,f:0}}else if(n<.86)push(p,0);else if(n<.91)p.games.jump();else if(n<.96)p.games.tap({x:8+random(),z:-3},()=>999);else if(n<.98)p.games.stop();
    f.run(.2)
  }
  for(const p of all){push(p,0);p.games.grab(false);p.games.stop()}f.lose=0;
  f.run(26);for(const p of all){assert(!p.games.busy(),p.hero);for(const h of heroes)assert(!p.bunk.riders[h],p.hero+' still sees '+h+' '+act(p,h));assert(p.s.p.y<.03||p.s.floor>.1);assert(p.bunk.items.every(i=>i.st===states.BED),'a toy is lost');assert(!p.bunk.tent.on&&!p.bunk.lift.phase)}
}
console.log('PASS · the upper bunk: Lili alone, a led friend, four players with a slow line, leaving, late, let go, lost words')
