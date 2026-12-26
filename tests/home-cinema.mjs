// The cinema in the nursery: the rules of src/home/cinema.js without a page. Lili alone from the kitchen shelf to the
// last finale; the cord in time, too early and too late; four players with a slow post and lost words; somebody
// vanishes with the projector in his hands, on the cord, before the wall; another game begins. SEED=5: other dice.
import assert from 'node:assert/strict';
import {navigation} from '../src/navigation.js';
import {resetJump,settle,leapStep,driveScale,settleTimers} from '../src/leap.js';
import {makeHousehold,paces} from '../src/home-crew.js';
import {makeHomeGames} from '../src/home/games.js';
import {makeCinema,cinemaMedals,cast,spot,star,shows,need,lamp,lens,wall,ask,beside,hook,reach,ears,huge,HOME,HELD,FLOOR,arrow,cell,titles} from '../src/home/cinema.js';
import {films,paint} from '../src/home/cinema-shows.js';
import {cinemaIcons} from '../src/home/cinema-icons.js';
import {cinemaGaps,cinemaRecipes} from '../src/home/cinema-sounds.js';
import {roomAt} from '../src/world.js';
import {heroes} from '../src/yard/crew.js';
import {blocks} from './home-floor.mjs';

const nav=navigation(blocks()),{hypot,abs}=Math,gap=(a,b)=>hypot(a.x-b.x,a.z-b.z),roomOf=p=>{const r=roomAt(p.x,p.z);return r?r.id:''};
let seed=+process.env.SEED||31;const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
const puss=h=>h==='cat'||h==='red';
assert.deepEqual(shows,['fish','mouse','rabbit','rocket','bones','disco','movie','octopus','ufo'],'the place of a show goes over the network');assert.deepEqual(films.map(f=>f.id),shows);
for(const p of [ask,beside,hook])assert(nav.valid(p.x,p.z,.252),'nobody can stand there '+p.x+' '+p.z);
for(const id of ['cinema','cinema-go','cinema-shelf','cinema-cord','cinema-sun','cinema-paw','cinema-next'].concat(cinemaMedals.map(m=>m.icon)))assert(cinemaIcons.includes('id="'+id+'-icon"'),id);
{const kitchen={},fine=v=>assert(Number.isFinite(v)&&v>0,'a sound with '+v);for(const k of ['tone','puff','throat','flutter','chime'])kitchen[k]=(t,a,b,c)=>{fine(t);fine(a);fine(b);if(typeof c==='number')assert(c<1)};const all=cinemaRecipes(kitchen);assert.deepEqual(Object.keys(all).sort(),Object.keys(cinemaGaps).sort());for(const id in all)for(let n=0;n<12;n++)all[id](1,1,{n})}
// Every star stays in the picture, moves without a jerk, can be caught by everybody and does not stand still for long.
for(let n=0;n<shows.length;n++)for(let k=0;k<need;k++){
  let on=0,all=0,before=null,far=0;const at={};
  for(let t=0;t<24;t+=1/60){const s=star(n,k,t);assert(s.u>-.12&&s.u<1.12&&s.v>.1&&s.v<.98,shows[n]+' leaves the picture '+s.u+' '+s.v);if(s.on){on++;assert(s.u>-.02&&s.u<1.02);at[Math.floor(s.u*5)]=1}all++;if(before&&n!==6&&n!==2)far=Math.max(far,hypot(s.u-before[0],s.v-before[1]));before=[s.u,s.v]}
  assert(on/all>.5,shows[n]+' is hardly ever there');assert(far<.07,shows[n]+' jumps '+far);assert(Object.keys(at).length>=3,shows[n]+' stays in one place')
}
for(const h of heroes){const m=huge[h]*.92,o=spot(-2.6,m);assert(cast(o.x,reach[h]+.018,o.z).y>2.2,h+' does not reach the top');const p=cast(o.x,1,o.z);assert(abs(p.z+2.6)<1e-9);assert(cast(8.8,ears[h],-2.6).m<huge[h])}
// Every sheet of every show can be drawn, with nothing but numbers.
{
  const c=new Proxy({},{get:(o,k)=>k in o?o[k]:k==='createLinearGradient'?()=>({addColorStop(){}}):(...v)=>{for(const x of v)if(typeof x==='number')assert(Number.isFinite(x),String(k)+' '+v);if(k==='arc')assert(v[2]>=0,'a circle of '+v[2]);if(k==='ellipse')assert(v[2]>=0&&v[3]>=0)},set(o,k,v){o[k]=v;return true}});
  const f={n:0,count:0,t:0,born:0,since:99,taunt:99,jump:99,fright:0,z:-2.4,y:1.8},S={};
  const g={film:f,now:{inn:true},out:()=>f.count<need&&f.t>=f.born,actor:()=>star(f.n,f.count,f.t-f.born,S),live:()=>true,here:()=>true,area:()=>true,bodyOf:h=>h,mark:()=>({z:-2.5,y:1.9,m:2})};
  for(f.n=0;f.n<9;f.n++)for(f.count=0;f.count<=need;f.count++)for(let i=0;i<70;i++){f.since=i*.1;f.t=i*.1+3;f.born=f.since<2?f.t+1:f.t-f.since;f.taunt=i%9?99:.5;f.fright=i%11?0:1;f.jump=i%13?99:.3;paint(c,g,'dog')}
}

// ---- The page in short, as in home-shelf.mjs
const other=[['rounds',()=>({})],['cinema',makeCinema],['sofa',({w,tell})=>{let on=false;return {offers:()=>[],has:b=>on&&b===w.lead(),busy:()=>on,start(){on=true},release(){on=false},hear(){}}}]];
function person(s){
  const p={s,route:[],events:[],stick:null,raw:null,busy:false};
  const body=h=>p.house?p.house.here(h)?p.house.body(h):null:h==='dog'?p.solo:null,me=()=>p.house?p.house.hero:'dog';
  const host={me,body,nav,here:h=>p.house?p.house.here(h):h==='dog',live:h=>p.house?h===me()||p.house.crew.here(h):h==='dog',mine:h=>p.house?h===me()||p.house.crew.mine(h):h==='dog',
    other:h=>p.busy&&h===me(),free:()=>!p.busy,room:()=>roomOf(s.p),roomOf,go(q){p.route=nav.path(s.p,[q]).concat([{x:q.x,z:q.z}])},halt(){p.route=[];s.speed=0},film:()=>false};
  p.play=()=>{p.games=makeHomeGames({host,random,games:other,emit:d=>p.events.push(d),tell:(...v)=>{assert(v.length<=9&&v.every(Number.isFinite),v);p.told=(p.told||0)+1;if(p.house)p.house.tell('game',...v)}});s.games={holds:p.games.holds,fit:p.games.fit};p.c=p.games.find('cinema')};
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
  p.press=()=>{p.games.button();assert(p.games.grab(true),'there is nothing to hold')};p.let=()=>p.games.grab(false);
  p.view=()=>[p.c.proj.kind,p.c.proj.kind===HELD?p.c.proj.who:'',+p.c.blind.shut,p.c.film.n,p.c.film.count];
  return p
}
const state=(x,z)=>{const s={mode:'chase',p:{x,y:.018,z},heading:Math.PI,speed:0,room:'kitchen',activity:0,floor:.018};resetJump(s);return s};
function sane(p){
  const c=p.c,b=p.house?null:p.solo,f=p.s.fun;if(b)assert(Number.isFinite(b.x+b.y+b.z+b.heading));if(f)for(const k in f)assert(Number.isFinite(f[k]),'the pose has no number for '+k);
  const o=c.place({});assert(Number.isFinite(o.x+o.y+o.z));assert(c.film.count<=need&&c.film.count>=0);assert(c.blind.p>-.01&&c.blind.p<1.01);const v=c.view();if(v)for(const k of ['x','y','z','tx','ty','tz','fov'])assert(Number.isFinite(v[k]),'the lens has no '+k)
}
function alone(){
  const s=state(4.3,-4.1),p=person(s);p.solo={hero:'dog',tumble:0,get x(){return s.p.x},set x(v){s.p.x=v},get y(){return s.p.y},set y(v){s.p.y=v},get z(){return s.p.z},set z(v){s.p.z=v},get pace(){return s.speed*2.42},set pace(v){s.speed=v/2.42}};
  for(const k of ['heading','speed','air','v','windup','impact','floor','fun','quiet'])Object.defineProperty(p.solo,k,{get:()=>s[k],set(v){s[k]=v}});
  p.play();p.go=(sec,dt=1/30)=>{for(let n=Math.round(sec/dt);n--;){p.drive(dt);sane(p)}};return p
}
const put=(p,x,z)=>{Object.assign(p.s.p,{x,z,y:.018});p.s.floor=.018;p.s.air=false;p.route=[]};
const use=(p,id)=>{const o=p.games.action();assert(o,'no button, '+id+' was wanted');assert.equal(o.id,id);p.games.use();return o};
// A player who can do it: to where the shadow of the paw meets the star, and strike.
function play1(p,run,limit=30){
  const c=p.c,h=p.games.w.me(),was=c.film.count;let t=0;
  while(c.film.count===was&&t<limit){run(1/30);t+=1/30;if(!c.now.inn){p.raw=null;return t}if(!c.out()||c.doing[h]){p.raw=null;continue}
    const s=c.actor(),b=p.games.w.lead(),m=Math.max(1.95,Math.min(huge[h]*.9,(s.y+.02-lens.y)/(reach[h]-lens.y))),o=spot(s.z,m),x=o.x-b.x,z=o.z-b.z,d=hypot(x,z);
    p.raw=d>.04?{a:z/Math.max(d,.25),f:x/Math.max(d,.25)}:null;const k=c.mark(h);if(s.on&&abs(k.z-s.z)<.16&&k.y>s.y-.1&&!c.giant(h)){const o=p.games.action();if(o&&o.id==='cinema-paw')p.games.use()}}
  p.raw=null;return t
}
const pull=(p,run,how)=>{const h=p.games.w.me();p.press();for(let i=0;i<200;i++){run(1/60);const q=p.c.pulls[h];if(!q)break;const to=how==='early'?Math.max(.1,q.from-.15):how==='late'?2:(q.from+q.to)/2;if(q.p>=to)break}p.let()};

// ---- Another show: the arrows, the strip, a finger from the seat, and the same for everybody
{
  const p=alone(),c=p.c;p.go(.2);c.hear('red',1,900,FLOOR,lamp.x,lamp.z,3);c.hear('red',2,900,1,1);put(p,8.45,-2.7);p.s.room='playroom';p.go(2);assert(c.now.inn&&c.dark());assert.equal(c.film.n,0);
  // A finger there: one metre on the wall is two hundred pixels.
  const tap=(z,y)=>p.games.tap(null,q=>q.x>wall.x-.2?hypot(q.z-z,q.y-y)*200:999),at=i=>arrow(i,c.now.knob);
  assert(tap(at(1).z,at(1).y));assert.equal(c.film.n,1);assert(!c.doing.dog,'the arrow is a paw as well');assert(!tap(at(1).z,at(1).y)||c.film.n===1);p.go(.6);assert(tap(at(0).z,at(0).y));assert.equal(c.film.n,0);p.go(.6);tap(at(0).z,at(0).y);assert.equal(c.film.n,8,'before the first comes the last');
  p.go(.6);for(let i=0;i<9;i++){const q=cell(i,c.now.knob);assert(q.z>at(0).z+c.now.knob&&q.z<at(1).z-c.now.knob,'the strip lies under an arrow');tap(q.z+.05,q.y);assert.equal(c.film.n,i);p.go(.6)}
  // After a while the strip is gone, and there one strikes again. The arrows stay.
  p.go(6);assert.equal(c.now.strip,0);const n=c.film.n;tap(cell(2,c.now.knob).z,cell(2,c.now.knob).y);p.go(.3);assert.equal(c.film.n,n);tap(at(1).z,at(1).y);p.go(.6);assert.equal(c.film.n,(n+1)%9);assert(p.count('title')>=12);
  // No star ever comes under an arrow, and by day there are none.
  for(let n=0;n<9;n++)for(let k=0;k<need;k++)for(let t=0;t<20;t+=1/20){const s=star(n,k,t);if(s.on)for(const i of [0,1])for(const r of [.16,.21])assert(hypot(s.z-arrow(i,r).z,s.y-arrow(i,r).y)>r-.03,shows[n]+' hides behind an arrow')}
  c.hear('red',2,2000,0,0);p.go(.2);assert.equal(c.knobs().length,0);assert.equal(titles.length,9)
}
// ---- Lili alone at home, from the shelf to the last finale and back
{
  const p=alone(),b=p.solo,c=p.c,run=t=>p.go(t);p.go(.3);
  assert.equal(c.menu().length,1);put(p,0,-2);p.go(.1);assert.equal(p.games.action(),null,'in the lounge there is nothing of it');
  put(p,4.3,-4.1);p.go(.3);use(p,'cinema-take');p.go(4);assert.equal(c.proj.kind,HELD);assert.equal(p.count('wake'),1);assert(!p.games.busy()&&c.full(),'she cannot walk with it');
  // She has had enough of it: down on the floor, wherever that is, and up again. Or straight back on the shelf.
  const more=id=>p.games.extras().find(o=>o.id===id);assert.deepEqual(p.games.extras().map(o=>o.id),['cinema-put','cinema-home']);put(p,5.2,-1.6);p.go(.2);more('cinema-put').tap();p.go(1);assert.equal(c.proj.kind,FLOOR);assert(!c.set()&&!c.film.on&&!c.full()&&!p.games.busy()&&!p.games.extras().length,'she is not rid of it');assert(gap(c.proj,p.s.p)<.7&&nav.valid(c.proj.x,c.proj.z,.1));
  p.go(1.2);use(p,'cinema-take');p.go(3);assert.equal(c.proj.kind,HELD);more('cinema-home').tap();p.go(9);assert.equal(c.proj.kind,HOME,'it does not go back on the shelf');put(p,4.3,-4.1);p.go(.3);use(p,'cinema-take');p.go(4);put(p,2,-1.5);p.go(.2);assert.deepEqual(p.games.extras().map(o=>o.id),['cinema-put']);
  use(p,'cinema-bring');p.go(13);assert.equal(c.proj.kind,FLOOR);assert(c.set()&&c.film.on,'it does not stand before the wardrobe '+c.proj.x+' '+c.proj.z);
  // By day hardly anything, and everybody shrugs.
  p.go(2);assert(p.count('act',d=>d.kind==='shrug')>=1);assert(!c.now.inn);put(p,8.5,-2.7);p.go(1);assert(!c.now.inn,'by day there is nothing to catch');
  // The cord: too early, she goes up with it; in time; too late, everybody sneezes.
  use(p,'cinema-cord');p.go(3);assert(c.pulls.dog&&p.games.busy());assert(c.view());assert.equal(p.games.action().id,'cinema-pull');let high=0;pull(p,run,'early');for(let i=0;i<30;i++){p.go(1/30);high=Math.max(high,b.y)}assert(high>.25,'she does not fly '+high);p.go(.5);assert(b.y<.03&&!c.blind.shut);
  assert(p.games.gauge());pull(p,run,'late');p.go(.1);assert(c.blind.shut);assert.equal(p.count('act',d=>d.kind==='sneeze'),1);p.go(2);assert(!p.games.busy()&&c.dark());
  use(p,'cinema-in');p.go(3);assert(c.now.inn,'she does not get into the light');assert.equal(p.games.action().id,'cinema-paw');
  // Beside it: the star puts out its tongue. Like a giant: it hides.
  let s;for(let i=0;i<200;i++){p.go(1/30);s=c.actor();if(c.out()&&s.on&&abs(c.mark('dog').z-s.z)>.7)break}p.games.use();p.go(.4);assert.equal(p.count('miss'),1,'a miss is no miss');p.go(1.5);
  Object.assign(s,{});b.x=lens.x+.45;b.z=-2.62;p.go(.05);if(c.now.inn){p.games.w.lead();const o=p.games.action();assert.equal(o.id,'cinema-next','near the lamp the button is for the next one')}
  put(p,7.88,-2.2);p.go(.1);assert(c.giant('dog'));for(let i=0;i<60&&!(c.out()&&c.actor().on);i++)p.go(1/30);p.games.use();p.go(.4);assert(p.count('huge')>=1,'nobody is afraid of a giant');p.go(2);
  put(p,8.4,-2.7);p.go(1.2);
  const seen={};for(let n=0;n<shows.length;n++){assert(c.now.inn);seen[c.film.n]=1;for(let k=c.film.count;k<need;k++){const t=play1(p,run);assert(t<30,shows[c.film.n]+' cannot be caught')}p.go(2);assert.equal(p.count('finale',d=>d.n===c.film.n),1);p.go(5)}
  assert.equal(Object.keys(seen).length,shows.length);assert.equal(p.medal('cinema-all'),1);assert(p.medal('cinema-paw')>=1);
  // Out of the light backwards, and it does not suck her in again.
  p.raw={a:0,f:-1};p.stick={x:-1,z:0};p.go(1.5);assert(!c.now.inn&&!p.games.busy(),'she cannot get out');p.raw=p.stick=null;p.go(.5);assert(nav.valid(b.x,b.z,.24)&&b.y<.03);
  // It gets light again, and home it goes.
  put(p,hook.x,hook.z);p.go(8);use(p,'cinema-cord');p.go(2);assert(!c.blind.shut);put(p,beside.x,beside.z);p.go(9);const o=c.offers(b).find(o=>o.id==='cinema-take');assert(o);p.games.w.play(o.scene,{soft:true});p.go(2);assert.equal(c.proj.kind,HELD);assert(!c.film.on);use(p,'cinema-bring');p.go(14);assert.equal(c.proj.kind,HOME,'it does not come home');
  // Break it off everywhere: she stands on the floor and is free.
  for(const way of ['stop','jump','stick','close']){
    put(p,hook.x,hook.z);p.go(.5);use(p,'cinema-cord');p.go(1.6);assert(c.pulls.dog,way);p.press();p.go(.3);if(way==='stop')p.games.stop();else if(way==='jump')p.games.jump();else if(way==='close')p.games.close();else{p.let();p.go(1.3);p.raw={a:-1,f:0};p.stick={x:-1,z:0};p.go(.6);p.raw=p.stick=null}
    p.let();p.go(1.5);if(c.blind.shut){put(p,hook.x,hook.z);p.go(.3);use(p,'cinema-cord');p.go(2)}assert(!c.pulls.dog&&!p.games.busy()&&b.y<.03&&!b.tumble,way)
  }
  // Left lying somewhere it goes home by itself.
  put(p,4.3,-4.1);p.go(.4);use(p,'cinema-take');p.go(4);p.busy=true;p.go(.2);assert.equal(c.proj.kind,FLOOR,'somebody else has her and she still holds it');p.busy=false;put(p,0,3);p.go(50);assert.equal(c.proj.kind,HOME)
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
    run(seconds,dt=1/30){for(let n=Math.round(seconds/dt);n-->0;){
      t+=dt;for(let i=0;i<mail.length;)if(mail[i].at<=t){const {to,h,m}=mail.splice(i,1)[0];if(players.includes(to))to.house.take(h,m)}else i++;
      for(const p of players){p.house.frame(dt);p.drive(dt);sane(p)}}}};
  return f
}
const same=(f,why)=>{const a=f.players[0];for(const p of f.players)assert.deepEqual(p.view(),a.view(),why+': '+p.hero+' sees something else than '+a.hero)};
const agree=(f,why)=>{for(let k=0;k<90;k++){try{same(f,why);return}catch(e){if(k===89)throw e}f.run(.1)}};
const carry=(f,p)=>{put(p,4.3,-4.1);f.run(.4);use(p,'cinema-take');f.run(4);assert.equal(p.c.proj.who,p.hero);use(p,'cinema-bring');f.run(14);assert(p.c.set(),p.hero+' does not get it there '+JSON.stringify(p.c.proj))};
const close=(f,p)=>{put(p,hook.x,hook.z);f.run(.5);use(p,'cinema-cord');f.run(1.8);assert(p.c.pulls[p.hero],p.hero+' is not at the cord');pull(p,t=>f.run(t,1/60),'neat');f.run(1);assert(p.c.blind.shut)};

// Every hero by himself with the friends whom the game leads: they come, sit down, laugh, and may leave again.
for(const h of heroes){
  const f=flats(),p=f.join(h,'A');f.run(2);carry(f,p);close(f,p);use(p,'cinema-in');f.run(7);const c=p.c;assert(c.now.inn,h);
  const free=heroes.filter(q=>q!==h&&p.house.here(q));for(const q of free){const b=p.house.body(q);assert(c.guests[q],q+' does not come to the cinema of '+h);assert(b.x>6.2&&b.z<-1.3,q+' is not in the nursery')}
  for(let k=c.film.count;k<need;k++){const t=play1(p,t=>f.run(t),40);assert(t<40,h+' cannot catch '+shows[c.film.n]+' no '+k)}f.run(1);assert(p.count('act',d=>d.kind==='laugh')>=1);
  p.games.stop();f.run(.5);assert(!c.now.inn);put(p,hook.x,hook.z);f.run(8);use(p,'cinema-cord');f.run(2);assert(!c.blind.shut&&!Object.keys(c.guests).length,'the friends are kept')
}
{
  const f=flats(),g=f.join('girl','A'),d=f.join('dog','B'),c=f.join('cat','C');f.run(2.5);carry(f,g);agree(f,'the projector');assert(d.c.film.on&&c.c.film.on);
  close(f,c);agree(f,'the blinds');for(const p of f.players){put(p,8.3+.2*heroes.indexOf(p.hero),-2.3-.4*heroes.indexOf(p.hero));}f.run(2);for(const p of f.players)assert(p.c.now.inn,p.hero);
  // The star is at the same place for all, as near as the post allows.
  f.run(6);agree(f,'the film');{const a=g.c.film.t;for(const p of f.players)assert(abs(p.c.film.t-a)<.5,p.hero+' is '+(p.c.film.t-a)+' s off')}
  play1(d,t=>f.run(t));f.run(.7);agree(f,'one is caught');assert.equal(g.c.film.count,1);assert.equal(g.count('hit'),1,'she does not see it');
  // Two at once count at most twice, and all agree.
  play1(c,t=>f.run(t));play1(g,t=>f.run(t));agree(f,'three');assert(g.c.film.count>=2);
  // One comes late: he sees the same show at the same place.
  const e=f.join('red','D');f.run(3);agree(f,'one who comes late');assert(e.c.film.on&&e.c.blind.shut);
  // The one before the wall shuts his page. The show goes on.
  f.leave(d,true);f.run(9);agree(f,'one is gone');assert(g.c.film.on);play1(g,t=>f.run(t));agree(f,'and it goes on');
  // Another hero in the middle.
  f.leave(c);const r=f.join('cat','C');f.run(3);agree(f,'another hero');
  // On the cord, and away.
  put(e,hook.x,hook.z);f.run(9);e.games.w.play(e.c.offers(e.house.body('red')).find(o=>o.id==='cinema-cord').scene,{soft:true});f.run(2);agree(f,'light again');assert(!g.c.blind.shut);
  use(e,'cinema-cord');f.run(1.6);e.press();f.run(.5);assert(g.c.pulls.red&&g.c.blind.p>.05,'she does not see him pull');f.leave(e,true);f.run(9);assert(!g.c.pulls.red&&g.c.blind.p<.05);agree(f,'the cord');
  // With the projector in his paws, and away: it lies there and somebody else takes it.
  put(r,beside.x,beside.z);f.run(9);r.games.w.play(r.c.offers(r.house.body('cat')).find(o=>o.id==='cinema-take').scene,{soft:true});f.run(2);agree(f,'taken');assert.equal(g.c.proj.who,'cat');put(r,5.4,.9);f.run(1);f.leave(r,true);f.run(9);assert.equal(g.c.proj.kind,FLOOR,'it has gone with him');
  put(g,g.c.proj.x+.6,g.c.proj.z);f.run(.5);use(g,'cinema-take');f.run(3);assert.equal(g.c.proj.who,'girl');
  // Another game begins with her: it stays behind.
  g.games.find('sofa').start();f.run(.3);assert.equal(g.c.proj.kind,FLOOR);g.games.stop();f.run(.2);assert(!g.games.busy())
}
// ---- Another game takes one who stands before the wall: he is out of the cinema at once.
{
  const f=flats(),g=f.join('girl','A'),d=f.join('dog','B');f.run(2);carry(f,d);close(f,d);put(g,8.6,-2.4);put(d,8.3,-2.9);f.run(1.5);assert(g.c.now.inn&&d.c.now.inn);
  g.busy=true;f.run(.2);assert(!g.c.now.inn);g.busy=false;f.run(2);d.games.find('sofa').start();f.run(.2);assert(!d.c.now.inn);d.games.stop();d.games.close();f.run(1);agree(f,'closed')
}
// ---- Every fifth word is lost, all press whatever there is, and still they see the same in the end.
{
  const f=flats({lag:[.05,.5]});f.lose=.2;const all=heroes.map((h,i)=>f.join(h,'P'+i));f.run(2);all.forEach((p,i)=>put(p,i%2?4.4:8.4,i%2?-3.9:-2.2-.3*i));
  for(let i=0;i<420;i++){
    const p=all[Math.floor(random()*4)],n=random();
    if(n<.45){if(p.games.action()){if(p.games.grab(true)){f.run(.3+random()*1.4);p.let()}else p.games.use()}}
    else if(n<.7){const a=random()*6.28;p.stick={x:Math.sin(a),z:Math.cos(a)};p.raw={a:Math.cos(a),f:Math.sin(a)};f.run(random());p.stick=p.raw=null}
    else if(n<.74)p.games.jump();else if(n<.77)p.games.stop();else if(n<.80)p.games.voice();else if(n<.86)put(p,...[[4.3,-4.1],[8.4,-2.6],[hook.x,hook.z],[beside.x,beside.z]][Math.floor(random()*4)]);f.run(random()*.6)
  }
  f.lose=0;for(const p of all)p.games.stop();for(const p of all)if(p.c.proj.kind===HELD&&p.c.proj.who===p.hero)put(p,4.5,-1.5);f.run(12);agree(f,'after the storm');
  for(const p of all){assert(p.s.p.y<.6&&nav.valid(p.s.p.x,p.s.p.z,.2),p.hero+' is stuck');const rate=p.told/(f.players.length*60);assert(rate<9,'too many words '+rate)}
}
console.log('PASS · the cinema in the nursery: alone, all four, a slow post, somebody vanishes, another game begins')
