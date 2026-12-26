// Mischief in the hall and in the nursery: src/home/hall.js and blocks.js without a page. Lili alone in her bed, her
// dream, the umbrella in time, too early, too late and up to the lamp; hats, slippers, keys, the light; the tower with
// a good and a bad hand, the marble, the robot (more of it: home-tower.mjs). Then four players with a slow post and lost words, somebody vanishes in
// the middle, another game begins. SEED=5: other dice.
import assert from 'node:assert/strict';
import {navigation} from '../src/navigation.js';
import {resetJump,settle,leapStep,driveScale,settleTimers} from '../src/leap.js';
import {makeHousehold,paces} from '../src/home-crew.js';
import {makeHomeGames} from '../src/home/games.js';
import * as H from '../src/home/hall.js';
import {TALL,HX,CLOCK} from '../src/home/dream.js';
import * as B from '../src/home/blocks.js';
import {kinds,time as filmTime} from '../src/home/prank.js';
import {hallIcons,blocksIcons} from '../src/home/mischief-icons.js';
import {hallGaps,hallRecipes} from '../src/home/hall-parts.js';
import {blocksGaps,blocksRecipes} from '../src/home/blocks-parts.js';
import {roomAt} from '../src/world.js';
import {heroes} from '../src/yard/crew.js';
import {blocks} from './home-floor.mjs';

const nav=navigation(blocks()),{hypot,abs}=Math,gap=(a,b)=>hypot(a.x-b.x,a.z-b.z),roomOf=p=>{const r=roomAt(p.x,p.z);return r?r.id:''};
let seed=+process.env.SEED||31;const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
const puss=h=>h==='cat'||h==='red';
for(const q of [H.near,H.holder,H.hatter,H.ringer,H.door,H.seats[2],H.seats[3]].concat(B.spots))assert(nav.valid(q.x,q.z,.252),'nobody can stand there '+q.x+' '+q.z);
for(const q of H.slippers.concat(H.switches,B.homes,B.toys))assert(nav.valid(q.sx,q.sz,.252),'nobody can stand there '+q.sx+' '+q.sz);
for(const k of kinds.slice(1))assert(filmTime(k)>0,'a film without a length '+k);
for(const [medals,icons] of [[H.hallMedals,hallIcons],[B.blocksMedals,blocksIcons]]){assert(medals.length<=3);for(const m of medals)assert(icons.includes('id="'+m.icon+'-icon"'),m.icon)}
for(const f of H.foods)assert(hallIcons.includes('id="hall-'+f+'-icon"'),f);
for(const [gaps,make] of [[hallGaps,hallRecipes],[blocksGaps,blocksRecipes]]){const kitchen={},fine=v=>assert(Number.isFinite(v)&&v>0,'a sound with '+v);for(const k of ['tone','puff','throat','flutter','chime'])kitchen[k]=(t,a,b,c)=>{fine(t);fine(a);fine(b);if(typeof c==='number')assert(c<1&&c>0)};const all=make(kitchen);assert.deepEqual(Object.keys(all).sort(),Object.keys(gaps).sort());for(const id in all)for(let n=0;n<9;n++)all[id](1,1,{n})}
// The whole tower fits into three numbers that the post takes, and comes out of them again.
{const q=[-9,0,9,4,-3,8,-8,1],c=B.pack(q);assert(c.every(v=>v<=1e6));assert.deepEqual(B.unpack(c,q.length),q)}

// ---- The page in short, as in home-cinema.mjs
const other=[['rounds',()=>({})],['hall',H.makeHall],['blocks',B.makeBlocks],['sofa',({w,tell})=>{let on=false;return {offers:()=>[],has:b=>on&&b===w.lead(),busy:()=>on,start(){on=true},release(){on=false},hear(){}}}]];
function person(s){
  const p={s,route:[],events:[],stick:null,raw:null,busy:false};
  const body=h=>p.house?p.house.here(h)?p.house.body(h):null:h==='dog'?p.solo:null,me=()=>p.house?p.house.hero:'dog';
  const host={me,body,nav,here:h=>p.house?p.house.here(h):h==='dog',live:h=>p.house?h===me()||p.house.crew.here(h):h==='dog',mine:h=>p.house?h===me()||p.house.crew.mine(h):h==='dog',
    other:h=>p.busy&&h===me(),free:()=>!p.busy,room:()=>roomOf(s.p),roomOf,go(q){p.route=nav.path(s.p,[q]).concat([{x:q.x,z:q.z}])},halt(){p.route=[];s.speed=0},film:()=>false};
  p.play=()=>{p.games=makeHomeGames({host,random,games:other,emit:d=>p.events.push(d),tell:(...v)=>{assert(v.length<=9&&v.every(Number.isFinite),v);p.told=(p.told||0)+1;if(p.house)p.house.tell('game',...v)}});s.games={holds:p.games.holds,fit:p.games.fit};p.h=p.games.find('hall');p.b=p.games.find('blocks')};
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
  p.view=()=>[p.h.lights.bits,p.b.tw.n,p.b.tw.mode,p.b.tw.list.join(),p.b.runs.map(r=>r.on).join(),p.h.toss.items.concat(p.b.toss.items).map(o=>o.kind+(o.kind===1||o.kind===4?o.who:'')).join(),heroes.map(h=>p.h.sleepers[h]?h+p.h.sleepers[h].slot:'').join(),p.h.umb.phase?p.h.umb.h:'',heroes.map(h=>p.h.hat[h]||0).join()];
  return p
}
const state=(x,z)=>{const s={mode:'chase',p:{x,y:.018,z},heading:Math.PI,speed:0,room:'hall',activity:0,floor:.018};resetJump(s);return s};
function sane(p){
  const b=p.house?null:p.solo,f=p.s.fun;if(b)assert(Number.isFinite(b.x+b.y+b.z+b.heading));if(f)for(const k in f)assert(Number.isFinite(f[k]),'the pose has no number for '+k);
  for(const g of [p.h,p.b]){const v=g.view();if(v)for(const k of ['x','y','z','tx','ty','tz','fov'])assert(Number.isFinite(v[k]),'the lens has no '+k);if(v)assert(nav.valid(v.x,v.z,.05),'the lens is in the furniture '+v.x+' '+v.z);const q=g.gauge&&g.gauge();if(q)assert(q.value>=0&&q.value<=1&&q.from<q.to&&q.from>=0&&q.to<=1.001,JSON.stringify(q));for(const o of g.toss.items){const w=g.toss.where(o,{});assert(Number.isFinite(w.x+w.y+w.z))}}
  assert(p.b.tw.n>=0&&p.b.tw.n<=B.most);for(const r of p.b.runs){const w=p.b.where(r,{});assert(Number.isFinite(w.x+w.z+w.a));assert(w.x>6.2&&w.x<10.1&&w.z>-5.4&&w.z<-1.3,'it has run out of the room')}
}
function alone(){
  const s=state(.2,1.6),p=person(s);p.solo={hero:'dog',tumble:0,tilt:0,bank:0,get x(){return s.p.x},set x(v){s.p.x=v},get y(){return s.p.y},set y(v){s.p.y=v},get z(){return s.p.z},set z(v){s.p.z=v},get pace(){return s.speed*2.42},set pace(v){s.speed=v/2.42}};
  for(const k of ['heading','speed','air','v','windup','impact','floor','fun','quiet'])Object.defineProperty(p.solo,k,{get:()=>s[k],set(v){s[k]=v}});
  p.play();p.go=(sec,dt=1/30)=>{for(let n=Math.round(sec/dt);n--;){p.drive(dt);sane(p)}};return p
}
const put=(p,x,z)=>{Object.assign(p.s.p,{x,z,y:.018});p.s.floor=.018;p.s.air=false;p.route=[]};
const use=(p,id)=>{const o=p.games.action();assert(o,'no button, '+id+' was wanted');assert.equal(o.id,id);p.games.use();return o};
// The button is held until `f` says so.
const held=(p,run,f,limit=4)=>{p.press();for(let t=0;t<limit&&!f();t+=1/60)run(1/60);p.let()};
const mid=q=>(q.from+q.to)/2;
// A dreamer who flies: to the next good thing, round the clocks, till `f` says so. Or one who only lies there.
function dream(p,run,f,good=true){
  const d=p.h.dream;assert.equal(p.games.action().id,'hall-fly');if(good)p.press();let on=good;
  for(let i=0;i<60*120&&!f(d);i++){
    if(good&&i%5===0&&d.on){const a=d.items.filter(q=>!q.gone&&q.x>HX&&q.x<.95).sort((a,b)=>a.x-b.x),t=a.find(q=>q.kind!==CLOCK);let g=t?t.y:d.y;for(const c of a)if(c.kind===CLOCK&&c.x<.62&&abs(g-c.y)<.15)g=c.y>TALL/2?c.y-.18:c.y+.18;const up=d.y+d.v*.18<g;if(up!==on){on=up;if(up)p.press();else p.let()}}
    run(1/60);assert(d.y>.05&&d.y<TALL-.05&&d.z>=0&&d.z<=3&&d.items.length<40,'he flies out of his dream')
  }
  if(on)p.let();assert(f(d),'the dream does not come to it: '+d.n+' '+d.z)
}
// A hand that lets the cube go when it hangs `e` halves of a cube beside the topmost one.
function block(p,run,e=0){const g=p.b;for(let i=0;i<420&&!g.mayDrop();i++)run(1/60);assert(g.mayDrop(),'no cube comes');const x=()=>g.hanging({}).x-g.top()-e*B.size/2;let was=x();for(let i=0;i<900;i++){run(1/60);const v=x();if(v*was<=0&&abs(v-was)<.06)break;was=v}p.press();p.let();run(.6)}
const free=(p,why)=>{const b=p.games.w.lead();assert(!p.games.busy(),why+': she is not free');assert(b.y<.1&&nav.valid(b.x,b.z,.24),why+': she stands in something '+b.x+' '+b.y+' '+b.z)};

// ---- Lili alone at home: her bed
{
  const p=alone(),b=p.solo,h=p.h,run=t=>p.go(t);p.go(.3);assert.equal(h.menu().length,2);
  put(p,.36,2.7);p.go(.2);use(p,'hall-bed');for(let i=0;i<60&&!h.sleepers.dog;i++)p.go(1/30);assert(h.sleepers.dog,'she does not go to bed');let turned=0,was=b.heading;for(let i=0;i<84;i++){p.go(1/30);let d=b.heading-was;d-=Math.PI*2*Math.round(d/Math.PI/2);turned+=d;was=b.heading}assert(abs(turned)>5*Math.PI,'she does not turn round three times '+turned);
  p.go(1.5);assert(h.napping('dog'));assert(b.y>.1&&gap(b,H.bed)<.2);assert(h.view()&&!p.games.gauge(),'a scale in the dream');assert(h.dream.on);assert(p.count('snore')>=1||(p.go(3),p.count('snore')>=1));
  dream(p,run,d=>d.n>=24);assert(p.count('feast')>=2&&h.dream.sky===2);assert.equal(p.medal('hall-dream'),1);assert(p.count('bite')>=24&&p.count('film',d=>d.kind==='chomp')>3);
  // A finger on the picture lifts him, again and again.
  for(let i=0;i<3;i++){h.dream.y=.2;h.dream.v=-.2;p.games.tap({x:9,z:9},()=>99);assert(h.dream.v>.3,'the finger does not lift him');p.go(.1)}
  // The stick steers as well, and does not get her up. Firmly to the side does.
  const y0=h.dream.y;p.raw={a:0,f:y0>.3?-1:1};p.stick={x:0,z:1};p.go(1.1);assert(abs(h.dream.y-y0)>.1&&h.napping('dog'),'the stick does not steer');p.raw={a:1,f:0};p.go(1.6);p.raw=p.stick=null;p.go(1);free(p,'the bed');
  // Whoever does nothing is found by the clocks: three, and it bursts, and she jumps up. That is a lost game, and the next begins anew.
  put(p,.36,2.7);p.go(3);use(p,'hall-bed');p.go(4.4);p.events.length=0;dream(p,run,d=>d.over,false);assert.equal(p.count('miss'),3);assert.equal(p.count('burst'),1);p.go(.7);assert(!h.napping('dog'),'she sleeps on');assert.equal(p.count('startled'),1);p.go(3);free(p,'the bed');
  // A bark in the dream wakes her.
  put(p,.36,2.7);p.go(3);use(p,'hall-bed');p.go(4.6);assert(h.napping('dog')&&h.dream.on&&h.dream.n<24&&h.dream.z===3,'the old dream goes on');p.s.room='hall';p.events.length=0;p.games.voice();p.go(.7);assert.equal(p.count('burst'),1);assert(!h.napping('dog'),'she barks and sleeps on');p.go(3);free(p,'the bed');
  for(const way of ['stop','jump','close']){put(p,.36,2.7);p.go(3);use(p,'hall-bed');p.go(way==='stop'?1.6:4.5);assert(h.sleepers.dog,way);if(way==='stop')p.games.stop();else if(way==='jump')p.games.jump();else p.games.close();p.go(1.5);free(p,'the bed, '+way)}
}
// ---- The umbrella
{
  const p=alone(),b=p.solo,h=p.h,run=t=>p.go(t),take=()=>{put(p,-.25,4.45);p.go(2.2);use(p,'hall-umbrella');p.go(1.4);assert(h.umb.own,'no umbrella');assert.equal(p.games.action().id,'hall-open')};p.go(.3);
  take();held(p,run,()=>h.umb.t/1.35>=h.umb.from*.5);p.go(.1);assert.equal(h.umb.phase,H.umbrella.WEAK);p.go(2);free(p,'too early');
  take();held(p,run,()=>h.umb.t/1.35>=h.umb.to+.03);p.go(.1);assert.equal(h.umb.phase,H.umbrella.FLIP);p.go(2.2);free(p,'too late');
  take();held(p,run,()=>h.umb.t/1.35>=mid(h.umb));let high=0,n=0;
  for(let i=0;i<900&&h.umb.phase;i++){p.go(1/60);high=Math.max(high,b.y);const g=p.games.gauge();if(g&&g.value>g.from+.05&&p.games.action()){assert.equal(p.games.action().id,'hall-flap');p.games.use();n++;if(n>4)break}}
  assert(high>H.ceiling.dog*.9,'she does not reach the lamp '+high);assert(p.medal('hall-umbrella')>=1&&p.count('lamp')>=1);
  // Too high up: it folds, and plop.
  p.go(.5);assert.equal(h.umb.phase,H.umbrella.FLYING);for(let i=0;i<200&&!(p.games.gauge()&&p.games.gauge().value<.4&&p.games.action());i++)p.go(1/60);p.games.use();assert.equal(h.umb.phase,H.umbrella.WEAK);p.go(2.5);free(p,'the flight');
  // She flies where the stick says, not through the wall.
  take();held(p,run,()=>h.umb.t/1.35>=mid(h.umb));p.raw={a:0,f:-1};p.go(1.6);assert(b.z<4.1,'the stick does not lead her '+b.z);p.raw={a:1,f:0};p.go(3);p.raw=null;p.go(2);free(p,'the wall');
  take();p.raw={a:0,f:-1};p.stick={x:0,z:1};p.go(.6);p.raw=p.stick=null;p.go(.3);free(p,'she cannot put it back');take();p.press();p.go(.4);p.games.stop();p.let();p.go(1);free(p,'broken off')
}
// ---- Hats, slippers, keys, the light
{
  const p=alone(),h=p.h;p.go(.3);put(p,-.3,4.1);p.go(.5);for(let i=1;i<=6;i++){use(p,'hall-hat');p.go(1);assert.equal(h.hat.dog||0,i%6);p.go(1)}
  put(p,-.36,3.7);p.go(.5);use(p,'hall-ring');p.go(1);assert.equal(p.count('ring'),1);free(p,'the keys');
  put(p,-.42,3.12);p.go(1.5);use(p,'toss-take-6');p.go(1);assert(h.toss.held('dog')&&h.full());use(p,'toss-throw');p.go(2);assert(!h.toss.held('dog'));const o=h.toss.items.find(o=>o.kind===3);assert(o,'it does not lie on the floor');put(p,.3,.6);p.go(30);assert.equal(o.kind,0,'it does not come home');
  for(let i=0;i<3;i++){const s=H.switches[i];put(p,s.sx,s.sz);p.go(1.8);use(p,'hall-light');p.go(1);assert(h.lights.bits&1<<i,s.room+' stays bright');use(p,'hall-light');p.go(1);assert(!h.lights.bits)}
  put(p,H.switches[1].sx,H.switches[1].sz);p.go(6);for(let i=0;i<4;i++){use(p,'hall-light');p.go(.95)}assert.equal(p.medal('hall-disco'),1);assert(p.count('film',d=>d.kind==='cheer')>=1,'nobody dances');
  put(p,H.switches[0].sx,H.switches[0].sz);p.go(9);use(p,'hall-light');p.go(1);assert.equal(h.lights.bits,1);put(p,-1,-2);p.go(56);assert.equal(h.lights.bits,0,'it stays dark for ever')
}
// ---- The tower, the marble, the robot
{
  const p=alone(),b=p.solo,g=p.b,run=t=>p.go(t),start=()=>{g.thief.next=1e9;put(p,8.05,-3.5);p.go(2);use(p,'blocks-build');p.go(1.2);assert(g.build.on,'she does not build')};p.go(.3);
  start();for(let i=0;i<B.most;i++){block(p,run);assert.equal(g.tw.n,i+1);assert(g.view()&&g.lumps().length===1)}assert.equal(p.count('done'),1);
  assert.equal(p.games.action().id,'blocks-bang');p.games.use();p.go(3.5);assert.equal(g.tw.mode,B.STRUCK);free(p,'the leap');assert.equal(p.medal('blocks-tower'),1);p.go(4);assert.equal(g.tw.n,0);
  // Always too far to one side, and yet on the tower: it leans, and comes down on her head. That is a lost game. Whoever leans it back may go on.
  start();for(let i=0;i<8&&g.tw.mode===B.STANDS;i++)block(p,run,i?.6:0);assert.equal(g.tw.mode,B.FELL,'it stands like glued');p.go(5);assert(p.count('film',d=>d.kind==='buried')>=1);assert.equal(g.tw.n,0);assert(!g.build.on,'she builds on as if nothing had happened');
  start();for(let i=0;i<12;i++)block(p,run,i%2?.55:-.55);assert.equal(g.tw.n,12,'it cannot be balanced');p.games.jump();p.go(.3);free(p,'she jumps away');
  p.go(1);g.setAll(g.tw.list.slice(0,4),0,0);start();const n=g.tw.n;block(p,run,-1.9);p.go(1);assert.equal(g.tw.n,n);assert(p.count('own')===1);block(p,run,2.4);p.go(1);assert.equal(g.tw.n,n,'a cube beside it topples the tower');assert.equal(p.count('beside'),2);p.go(2.5);assert(!g.build.on,'two of them beside it are not the end');free(p,'two beside it');
  start();p.raw={a:0,f:-1};p.stick={x:0,z:1};p.go(.6);p.raw=p.stick=null;p.go(.3);free(p,'the stick');
  g.setAll([0,0,0,0,0,0],0,0);put(p,7.72,-4.7);p.go(1);assert.equal(p.games.action().id,'blocks-marble');held(p,run,()=>g.drawn()>=1);p.go(1.5);assert.equal(g.tw.mode,B.STRUCK,'the marble does not hit');assert.equal(p.medal('blocks-strike'),1);
  p.go(26);assert.equal(g.runs[0].on,0,'the marble does not come home');
  for(const [at,on] of [[()=>g.steam()+.1,1],[()=>.3,2],[()=>g.wind.max-.001,3]]){put(p,8.56,-4.7);p.go(1);assert.equal(p.games.action().id,'blocks-robot');held(p,run,()=>g.wind.i<0||g.wind.t>=at());p.go(.2);assert.equal(g.runs[1].on,on);put(p,7,-1.8);p.go(22);assert.equal(g.runs[1].on,0,'the robot does not come home')}
  g.setAll([1,0,-1],0,0);put(p,1,1);p.go(30);assert.equal(g.tw.n,0,'nobody tidies up');
  // Nobody else is at home: the robot creeps up to the tower. A bark, and it spins away; or it walks into it.
  start();for(let i=0;i<5;i++)block(p,run);g.thief.next=0;p.go(.1);assert(g.thief.near&&g.runs[1].on===4);assert.equal(p.games.action().id,'blocks-shoo');p.go(1);p.games.use();p.go(4);assert.equal(g.tw.n,5);assert.equal(g.tw.mode,0,'it has not been chased away');assert.equal(p.count('shoo'),1);
  p.go(12);assert(!g.runs[1].on);g.thief.next=0;p.go(7);assert.equal(g.tw.mode,B.STRUCK,'the robot does not get there');p.games.stop();p.go(20);
  // Past a standing tower on either side of it, and out of the corner behind it.
  g.setAll([0,0,0,0,0],0,0);g.thief.next=1e9;for(const [x,z,X] of [[7.66,-4.72,1],[8.7,-4.72,-1],[7.66,-4.3,1]]){put(p,x,z);p.stick={x:X,z:0};p.go(2);p.stick=null;assert(X>0?b.x>8.5:b.x<7.95,'she is stuck at the tower '+b.x+' '+b.z)}
  assert(!g.full());p.games.send(B.spots[0]);assert(g.full(),'on the way she picks up whatever lies there');p.go(3);p.games.stop();g.setAll([],0,0);
  // Whatever the marble does: it never leaves the room, and it stops.
  for(let i=0;i<200;i++){const r={i:i%2,on:i%2?1+i%3:1,x:7.4+random()*1.8,z:-4.8+random()*2.6,a:random()*7,p:i%2?6:1+random()*2.4},t=g.trace(r);assert(t.length<400);for(const q of t)assert(q[0]>6.2&&q[0]<10.1&&q[1]<-1.4&&q[1]>-5.4)}
}
// ---- Up to four, over a slow post
function flats({lag=[.05,.3]}={}){
  let t=50;const seats=[null,null,null,null],players=[],mail=[];
  const f={players,seats,lose:0,
    join(hero,name){
      const i=heroes.indexOf(hero);seats[i]=name;const s=state(.2,1.6),p=person(s);p.hero=hero;p.sizes=[];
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
const agree=(f,why)=>{for(let k=0;k<120;k++){try{same(f,why);return}catch(e){if(k===119)throw e}f.run(.1)}};
const bodyOf=p=>p.house.body(p.hero);
const toBed=(f,p)=>{put(p,.2,2.8);f.run(.6);const o=p.h.offers(bodyOf(p)).find(o=>o.id==='hall-bed');assert(o,p.hero+' finds no bed');p.games.w.play(o.scene,{soft:true});f.run(4.6);assert(p.h.napping(p.hero),p.hero+' does not sleep')};

// Every hero by himself with the friends whom the game leads.
for(const h of heroes){
  const f=flats(),p=f.join(h,'A');f.run(2);const pals=heroes.filter(q=>q!==h&&p.house.here(q));toBed(f,p);f.run(9);assert(pals.filter(q=>p.h.napping(q)).length>=1,'nobody lies down beside '+h);dream(p,t=>f.run(t),d=>d.n>=3);f.run(1);
  p.raw={a:-1,f:0};p.stick={x:-1,z:0};f.run(1.1);p.raw=p.stick=null;f.run(5);assert.deepEqual(Object.keys(p.h.sleepers),[],'they sleep on');for(const q of heroes){const b=p.house.body(q);if(b&&p.house.here(q))assert(b.y<.6&&nav.valid(b.x,b.z,.2),q+' is stuck after the nap of '+h+' '+b.x+' '+b.z)}
  put(p,-.36,3.7);f.run(1);p.games.w.play(p.h.offers(bodyOf(p)).find(o=>o.id==='hall-ring').scene,{});f.run(8);if(pals.length)assert(p.count('film',d=>d.h!==h&&(d.kind==='listen'||d.kind==='shrug'))>=1,'nobody runs to the door for '+h);
  put(p,8.05,-3.5);f.run(14);p.games.w.play(p.b.offers(bodyOf(p)).find(o=>o.id==='blocks-build').scene,{});f.run(1.4);assert(p.b.build.on);for(let i=0;i<4;i++)block(p,t=>f.run(t));assert(p.b.tw.n>=3||p.b.tw.mode,h+' cannot build');
  // The thief comes, once he is shouted at, once he is let.
  {let near=0;for(let i=0;i<900&&!near;i++){f.run(1/30);near=p.b.thief.near}assert(near,'no thief comes to '+h);const n=p.b.tw.n;assert.equal(p.games.action().id,'blocks-shoo');p.games.use();f.run(3);assert.equal(p.b.tw.n,n);assert.equal(p.b.tw.mode,0);assert.equal(p.count('shoo'),1);
    // Whoever stands there and does nothing has lost two cubes before the thief is back: he goes on building.
    p.b.thief.next=0;for(let i=0;i<1800&&!p.b.tw.mode;i++){f.run(1/60);if(p.b.mayDrop()&&p.b.crane.t>4&&abs(p.b.hanging({}).x-p.b.top())<.012)p.b.press()}assert.equal(p.b.tw.mode,B.STRUCK,'he does not touch it')}
  p.games.stop();f.run(8);free(p,'after the tower')
}
{
  const f=flats(),g=f.join('girl','A'),d=f.join('dog','B'),c=f.join('cat','C');f.run(2.5);
  toBed(f,d);agree(f,'one sleeps');toBed(f,c);agree(f,'two sleep');assert.notEqual(g.h.sleepers.dog.slot,g.h.sleepers.cat.slot);
  // She tickles: just right, then too long.
  put(g,.28,3.2);f.run(1);let o=g.games.action();assert.equal(o.id,'hall-tickle');held(g,t=>f.run(t),()=>g.games.w.hold.t/1.6>=mid(g.h.tickle));f.run(1);assert.equal(g.count('tickled',q=>q.res===1),1);const who=g.events.filter(q=>q.what==='tickled')[0].h,victim=f.players.find(p=>p.hero===who);assert.equal(victim.count('tickled'),1,'the sleeper knows nothing of it');
  f.run(1.5);held(g,t=>f.run(t),()=>g.games.w.hold.t/1.6>=g.h.tickle.to+.05);f.run(3);assert(f.players.some(p=>p.count('startled')),'nobody jumps up');agree(f,'one is awake');
  for(const p of [d,c])if(p.h.sleepers[p.hero])p.games.jump();f.run(2);agree(f,'all are awake');
  // Both sleep again, she calls out beside the bed: both are awake. From the kitchen nobody hears it.
  f.run(2);toBed(f,d);toBed(f,c);put(g,4.6,-1.6);g.s.room='kitchen';f.run(.4);g.games.voice();f.run(1);assert(d.h.napping('dog')&&c.h.napping('cat'),'woken from the kitchen');put(g,.28,3.4);g.s.room='hall';f.run(.4);g.games.voice();f.run(1.2);for(const p of [d,c])assert(!p.h.napping(p.hero),p.hero+' sleeps through it');f.run(3);agree(f,'called awake');
  // Two put their hand on the umbrella at the same moment: one has it.
  put(d,-.25,4.45);put(c,-.2,4.3);f.run(.5);for(const p of [d,c])p.games.w.play(p.h.offers(bodyOf(p)).find(o=>o.id==='hall-umbrella').scene,{});f.run(2.5);agree(f,'one umbrella');assert.equal([d,c].filter(p=>p.h.umb.own).length,1);
  const u=[d,c].find(p=>p.h.umb.own);put(g,.2,3.9);f.run(.4);held(u,t=>f.run(t),()=>u.h.umb.t/1.35>=mid(u.h.umb));f.run(.6);assert(g.count('film',q=>q.h==='girl'&&q.kind==='slip')>=1,'the bang does not reach her');assert(u.house.body(u.hero).y>.2);
  // In the air he shuts his page.
  f.leave(u,true);f.run(9);assert(!g.h.umb.phase,'the umbrella hangs in the air');agree(f,'one is gone');
  // Slippers: at a head, it is a hat for a while.
  const t=f.players.find(p=>p!==g);put(g,-.42,3.1);put(t,.35,1.6);f.run(1);g.games.w.play(g.h.offers(bodyOf(g)).find(o=>o.id==='toss-take-6').scene,{});f.run(1);assert(g.h.toss.held('girl'));g.s.heading=Math.atan2(.35+.42,1.6-3.1);g.games.use();f.run(1.4);assert.equal(t.count('hit')+g.count('hit'),1,'he is not hit');f.run(6);agree(f,'slippers');assert(!t.h.toss.items.some(o=>o.kind===4),'he wears it for ever');
  // A hat on two heads at once there is not; the light is the same for all.
  const wear=p=>p.games.w.play(p.h.offers(bodyOf(p)).find(o=>o.id==='hall-hat').scene,{});put(g,-.3,4.1);f.run(1);wear(g);f.run(1.5);put(g,.3,1);put(t,-.3,4.0);f.run(.5);wear(t);f.run(2);agree(f,'hats');assert.notEqual(g.h.hat.girl,g.h.hat[t.hero]);t.h.click(0);f.run(1);agree(f,'the light');assert.equal(g.h.lights.bits,1);
  // Somebody comes late and sees it all.
  const e=f.join('red','D');f.run(8);agree(f,'one who comes late')
}
// ---- Two build one tower, one of them leaves in the middle, another game begins with the other.
{
  const f=flats(),g=f.join('girl','A'),d=f.join('dog','B');f.run(2);for(const [p,x] of [[g,8.05],[d,8.6]]){put(p,x,-3.6);f.run(1);p.games.w.play(p.b.offers(bodyOf(p)).find(o=>o.id==='blocks-build').scene,{});f.run(1.6);assert(p.b.build.on,p.hero)}
  assert(gap(bodyOf(g),bodyOf(d))>.3);block(g,t=>f.run(t));f.run(.5);block(d,t=>f.run(t));f.run(.5);block(g,t=>f.run(t));agree(f,'three storeys');assert.equal(d.b.tw.n,3);
  const c=f.join('cat','C');f.run(3);agree(f,'a late one sees the tower');f.leave(d,true);f.run(9);agree(f,'she has gone');assert(g.b.tw.n>=3||g.b.tw.mode===0);
  g.games.find('sofa').start();f.run(.3);assert(!g.b.build.on,'another game has her and she still builds');g.games.stop();f.run(.5);free(g,'another game');
  put(c,8.56,-4.7);f.run(1);held(c,t=>f.run(t),()=>c.b.wind.t>=c.b.steam());f.run(1);agree(f,'the robot runs');const a=c.b.where(c.b.runs[1],{}),b=g.b.where(g.b.runs[1],{});assert(gap(a,b)<.35,'it is somewhere else '+gap(a,b));f.leave(c,true);f.run(30);assert.equal(g.b.runs[1].on,0)
}
// ---- Every fifth word is lost, all press whatever there is, and still they see the same in the end.
{
  const f=flats({lag:[.05,.5]});f.lose=.2;const all=heroes.map((h,i)=>f.join(h,'P'+i));f.run(2);const places=[[.3,2.8],[-.25,4.45],[-.3,4.1],[-.36,3.7],[-.42,3.1],[1.0,.4],[8.05,-3.6],[7.72,-4.7],[8.56,-4.7],[8.1,-4.9],[8.4,-3.2]];
  all.forEach((p,i)=>put(p,...places[i%2?0:6]));
  for(let i=0;i<520;i++){
    const p=all[Math.floor(random()*4)],n=random();
    if(n<.5){if(p.games.action()){if(p.games.grab(true)){f.run(.2+random()*1.4);p.let()}else p.games.use()}}
    else if(n<.66){const a=random()*6.28;p.stick={x:Math.sin(a),z:Math.cos(a)};p.raw={a:Math.cos(a),f:Math.sin(a)};f.run(random()*.7);p.stick=p.raw=null}
    else if(n<.71)p.games.jump();else if(n<.75)p.games.stop();else if(n<.79)p.games.voice();else if(n<.92&&!p.games.busy())put(p,...places[Math.floor(random()*places.length)]);f.run(random()*.6)
  }
  f.lose=0;for(const p of all)p.games.stop();for(const p of all)put(p,.2+.1*heroes.indexOf(p.hero),.8);f.run(75);agree(f,'after the storm');
  for(const p of all){free(p,'after the storm '+p.hero);const rate=p.told/(75+520*.6);assert(rate<9,'too many words '+rate);for(const h of heroes){const b=p.house.body(h);if(b&&p.house.here(h))assert(b.y<.6&&!b.tumble,h+' hangs in the air')}}
}
console.log('PASS · mischief in the hall and in the nursery: alone, all four, a slow post, somebody vanishes, another game begins')
