// The tower of the nursery: src/home/blocks.js without a page. A hand that is neat, crooked, beside it, asleep; the tower
// that leans, falls and is built again; the record; robots with the hands of a child and of a father. Then two and four
// of them build one tower in turns over a slow post, words are lost, somebody vanishes or his screen goes dark.
// SEED=5: other dice. PART=alone|crew.
import assert from 'node:assert/strict';
import {navigation} from '../src/navigation.js';
import {resetJump,settle,leapStep,driveScale,settleTimers} from '../src/leap.js';
import {makeHousehold,paces} from '../src/home-crew.js';
import {makeHomeGames} from '../src/home/games.js';
import {makePro} from '../src/pro.js';
import * as B from '../src/home/blocks.js';
import {roomAt} from '../src/world.js';
import {heroes} from '../src/yard/crew.js';
import {blocks} from './home-floor.mjs';

const nav=navigation(blocks()),{hypot,abs}=Math,gap=(a,b)=>hypot(a.x-b.x,a.z-b.z),roomOf=p=>{const r=roomAt(p.x,p.z);return r?r.id:''},part=process.env.PART||'';
let seed=+process.env.SEED||31;const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);

// ---- The numbers
for(const q of B.spots)assert(nav.valid(q.x,q.z,.252),'nobody can stand there '+q.x+' '+q.z);
for(const q of B.homes)assert(nav.valid(q.wx,q.wz,.252)&&gap({x:q.wx,z:q.wz},B.tower)>.38,'nobody can stand there '+q.wx+' '+q.wz);
for(let i=0;i<4;i++)for(let j=0;j<i;j++)assert(gap(B.spots[i],B.spots[j])>.45,'two of them stand in one place');
{ // A whole tower goes to the others and comes out again, and no number is more than the post takes (a million, api/yard.js).
  for(let k=0;k<200;k++){const n=k%(B.most+1),l=Array.from({length:n},()=>k<2?9:Math.floor(random()*19)-9),p=B.pack(l).map(v=>Math.round(v*100)/100);assert(p.every(v=>v<=1e6),'the post does not take it '+p);assert.deepEqual(B.unpack(p,n).map(v=>v+0),l.map(v=>v+0))}
}
{ // Weight: straight is nothing, a stair falls, a stair that turns back stands.
  assert.equal(B.strain([0,0,0,0]),0);assert(abs(B.strain([0,6,6,6]))>B.limit);assert(abs(B.strain([0,6,-6,6,-6,6]))<B.limit);assert(B.strain([0,4,4])>0&&B.strain([0,-4,-4])<0);assert(B.tilt([0,5,3])>0);
}
{ // The way of the cube: without a jump, over the tower again and again, wider and quicker with every storey, never through the ceiling.
  let pace0=0,wide0=0;
  for(let n=0;n<B.most;n++){
    let fast=0,wide=0,crossed=0,pause=0,was=null,own=0;
    for(let die=0;die<100;die+=7){was=null;for(let t=0;t<12;t+=1/60){const o=B.carry(n,die,t),x=o.x;assert(Number.isFinite(x+o.up+o.swing+o.weak));if(was!==null){const v=abs(x-was)*60;assert(v<4.2,'it jumps at storey '+n+' '+v);if(t>B.come+.1){fast=Math.max(fast,v);wide=Math.max(wide,abs(x));if(x*was<0)crossed++;const h=x-o.swing*.20;if(t>B.come+.7&&abs(h-own)<1e-5)pause++;own=h}}was=x}}
    assert(crossed>15*3,'it is hardly ever over the tower '+n+' '+crossed);if(n>1)assert(wide>=wide0-1e-3,'narrower at '+n);assert(n<8?pause<50:pause>200,'it stops at the wrong storey '+n+' '+pause);
    if(n%4===0){assert(fast>pace0*1.08,'not quicker at '+n+' '+fast+' '+pace0);pace0=fast}wide0=wide;assert(B.height(n)>n*B.size+.10&&B.height(n)+.5<2.85,'into the ceiling '+n)
  }
}

// ---- Hands of different ages, the rules without the room. `late`: he sees the cube so long ago and reckons on, which he
// misjudges by `err` of it; `slip`: so often he presses anywhere near. The game shall last a child half a minute, his
// father a minute, and for nobody for ever.
{
  const gauss=()=>Math.sqrt(-2*Math.log(random()+1e-9))*Math.cos(6.283*random()),med=a=>a.sort((x,y)=>x-y)[a.length>>1];
  function go({late,err,slip,wise}){
    let list=[],t=0,miss=0,calm=0;
    while(list.length<B.most){
      const n=list.length,die=Math.floor(random()*100),at=x=>B.carry(n,die,x).x,aim=-wise*B.strain(list)*B.size/2,from=B.come+.25+random()*.2;let press=B.spent,last=null,skip=random()<.35?1:0;
      if(random()<slip){for(let k=0;k<900;k++)if(at(from+k/60)*at(from+(k+1)/60)<=0){press=from+k/60;break}press=Math.max(B.come,press+(random()-.5)*.6)}
      else for(let k=0;k<900;k++){const now=from+k/60,a=at(now-late),est=a+(a-at(now-late-1/30))*30*late;if(last!==null&&(last-aim)*(est-aim)<=0&&!skip--){press=now+gauss()*err*late;break}last=est}
      t+=press+.47;const d=at(press)/B.unit;
      if(abs(d)>B.rim){t+=1.1;calm=0;if(++miss>1)break;continue}
      const next=list.concat(abs(d)<=B.neat?0:Math.max(-9,Math.min(9,Math.round(d))));if(abs(B.strain(next))>B.limit){t+=B.breath;break}list=next;if(++calm>=B.forgive)miss=0
    }
    return [list.length,t]
  }
  for(const [who,o,low,high] of [['a child',{late:.40,err:.22,slip:.27,wise:.1},20,50],['his father',{late:.25,err:.16,slip:.05,wise:.5},38,90],['a robot',{late:.03,err:.05,slip:0,wise:0},40,180]]){
    const r=Array.from({length:120},()=>go(o)),t=med(r.map(q=>q[1])),n=med(r.map(q=>q[0]));assert(t>low&&t<high,'the game lasts '+who+' '+t);assert(who==='a child'?n>=5&&n<=12&&r.some(q=>q[0]>=B.good):n>=B.good,who+' builds '+n)
  }
}

// ---- The page in short, as in home-mischief.mjs
const other=[['rounds',()=>({})],['blocks',B.makeBlocks],['sofa',({w})=>{let on=false;return {offers:()=>[],has:b=>on&&b===w.lead(),busy:()=>on,start(){on=true},release(){on=false},hear(){}}}]];
const purse=()=>{let kept=null;return makePro({read:()=>kept,write:v=>{kept=JSON.parse(JSON.stringify(v))}})};
function person(s){
  const p={s,route:[],events:[],stick:null,busy:false,asleep:false,pro:purse()};
  const body=h=>p.house?p.house.here(h)?p.house.body(h):null:h==='dog'?p.solo:null,me=()=>p.house?p.house.hero:'dog';
  const host={me,body,nav,here:h=>p.house?p.house.here(h):h==='dog',live:h=>p.house?h===me()||p.house.crew.here(h):h==='dog',mine:h=>p.house?h===me()||p.house.crew.mine(h):h==='dog',
    other:h=>p.busy&&h===me(),free:()=>!p.busy,room:()=>roomOf(s.p),roomOf,go(q){p.route=nav.path(s.p,[q]).concat([{x:q.x,z:q.z}])},halt(){p.route=[];s.speed=0},film:()=>false};
  p.play=()=>{p.games=makeHomeGames({host,random,games:other,pro:p.pro,emit:d=>p.events.push(d),tell:(...v)=>{assert(v.length<=9&&v.every(q=>Number.isFinite(q)&&abs(q)<=1e6),v.join());if(p.hears)return;p.told=(p.told||0)+1;if(p.house)p.house.tell('game',...v)}});s.games={holds:p.games.holds,fit:p.games.fit};p.b=p.games.find('blocks')};
  p.drive=dt=>{
    const cat=me()==='cat'||me()==='red',q=p.stick;settleTimers(s,dt);
    for(let k=0;k<2;k++){
      p.games.tick(dt/2,{x:q?q.x:0,z:q?q.z:0,a:0,f:0});
      if(p.games.steer(0,0,dt/2)){p.route=[];continue}
      if(q){p.route=[];p.games.call()}
      while(p.route.length&&gap(p.route[0],s.p)<.03)p.route.shift();
      let v=q;if(!v&&p.route.length){const b=p.route[0],d=gap(b,s.p);v={x:(b.x-s.p.x)/d,z:(b.z-s.p.z)/d}}
      const x=v?v.x:0,z=v?v.z:0,n=Math.min(1,hypot(x,z));s.speed=n;if(n>.015)s.heading=Math.atan2(x,z);
      leapStep(s,s.p,dt/2,cat);const w=dt/2*driveScale(s,cat)*paces[me()]*p.games.speed();s.floor=nav.move(s.p,x*w,z*w);settle(s,s.p)
    }
  };
  p.count=(what,f=()=>true)=>p.events.filter(d=>d.what===what&&f(d)).length;p.medal=id=>p.count('medal',d=>d.id===id);p.ends=()=>p.events.filter(d=>d.what==='result');
  p.view=()=>[p.b.tw.n,p.b.tw.mode,p.b.tw.list.join(),p.b.tw.gold,p.b.crane.who];return p
}
const state=(x,z)=>{const s={mode:'chase',p:{x,y:.018,z},heading:Math.PI,speed:0,room:'playroom',activity:0,floor:.018};resetJump(s);return s};
function sane(p){
  const f=p.s.fun;if(f)for(const k in f)assert(Number.isFinite(f[k]),'the pose has no number for '+k);
  const v=p.b.view();if(v){for(const k of ['x','y','z','tx','ty','tz','fov'])assert(Number.isFinite(v[k]),'the lens has no '+k);assert(nav.valid(v.x,v.z,.05),'the lens is in the furniture '+v.x+' '+v.z);assert(v.y<2.7&&v.fov<80)}
  assert(!p.games.gauge(),'a scale');const {tw}=p.b;assert(tw.n===tw.list.length&&tw.n<=B.most&&tw.list.every(q=>Number.isInteger(q)&&abs(q)<=9),tw.list.join());assert(p.b.flights.length<6)
}
function alone(){
  const s=state(8.1,-3.3),p=person(s);p.solo={hero:'dog',tumble:0,tilt:0,bank:0,get x(){return s.p.x},set x(v){s.p.x=v},get y(){return s.p.y},set y(v){s.p.y=v},get z(){return s.p.z},set z(v){s.p.z=v},get pace(){return s.speed*2.42},set pace(v){s.speed=v/2.42}};
  for(const k of ['heading','speed','air','v','windup','impact','floor','fun','quiet'])Object.defineProperty(p.solo,k,{get:()=>s[k],set(v){s[k]=v}});
  p.play();p.go=(sec,dt=1/60)=>{for(let n=Math.round(sec/dt);n--;){p.drive(dt);sane(p)}};return p
}
const put=(p,x,z)=>{Object.assign(p.s.p,{x,z,y:.018});p.s.floor=.018;p.s.air=false;p.route=[]};
const use=(p,id)=>{const o=p.games.action();assert(o,'no button, '+id+' was wanted');assert.equal(o.id,id);p.games.use();return o};
const free=(p,why)=>{const b=p.games.w.lead();assert(!p.games.busy(),why+': he is not free');assert(b.y<.1&&nav.valid(b.x,b.z,.24),why+': he stands in something '+b.x+' '+b.z)};
// The yellow button goes down when the cube is `units` beside the top (nine is half a cube): that is how the player does it.
const ready=(p,run,most=6)=>{for(let t=0;t<most;t+=1/60){if(p.b.mayDrop())return true;run(1/60)}return false};
function drop(p,run,units=0,tap=false){
  assert(ready(p,run),'no cube comes');const x0=()=>(p.b.hanging({}).x-p.b.top())/B.unit-units;
  let was=x0();for(let i=0;i<900;i++){run(1/60);if(!p.b.mayDrop())return false;const x=x0(),v=x-was;/* the next picture would not be nearer */if(abs(v)<9&&(x*was<=0||x*v<0&&abs(x)<=abs(v)/2))break;was=x}
  const n=p.b.tw.n;if(tap)assert(p.games.finger(0,{x:1,y:1}),'the picture does not listen');else{assert.equal(p.games.action().id,'blocks-put');p.games.grab(true);p.games.grab(false)}
  assert(!p.b.mayDrop()&&p.b.flights.some(f=>f.own),'not at once');run(.42);return p.b.tw.n>n
}
const start=(p,run)=>{const o=p.games.action();assert(o&&o.id==='blocks-build','no way to begin: '+(o&&o.id));p.games.use();run(1.3);assert(p.b.build.on,'he does not build')};

if(part!=='crew'){
  const p=alone(),g=p.b,run=t=>p.go(t);g.thief.next=1e9;run(.3);
  // Neat, neat, neat: gold, and it is straight again. Up to the ceiling, the flag, and one leap through it.
  start(p,run);assert(g.view()&&!g.pads);assert.equal(g.build.hint,true,'nobody shows him how');
  for(let i=0;i<B.most;i++){assert(drop(p,run,0,i%2),'storey '+(i+1)+' does not stand');assert.equal(g.tw.n,i+1);assert.equal(g.lumps().length,1)}
  assert.equal(p.count('block',d=>d.gold)+p.count('done',d=>d.gold),6);assert(g.tw.list.every(q=>q===0));assert.equal(p.count('done'),1);run(.3);assert.equal(p.ends().length,1);assert.equal(p.ends()[0].n,B.most);assert(p.ends()[0].record);assert.equal(p.pro.best('blocks-tower'),B.most);
  assert.equal(p.games.action().id,'blocks-bang');p.games.use();run(3.5);assert.equal(g.tw.mode,B.STRUCK);free(p,'the leap');assert.equal(p.medal('blocks-tower'),1);run(4);assert.equal(g.tw.n,0);

  // Crooked, always to the same side: it leans, sways, holds its breath, comes down on her, and that is the end. At once the button is there again.
  p.events.length=0;put(p,8.1,-3.4);run(.4);start(p,run);assert(!g.build.hint,'he is shown it for ever');let last=0;
  for(let i=0;i<9&&g.tw.mode===B.STANDS;i++){last=g.tw.n;drop(p,run,i?5.5:0)}
  assert.equal(g.tw.mode,B.FELL,'it stands like glued');assert(last>=2&&last<6,'it falls too soon or too late '+last);assert.equal(p.count('sway'),1);assert.equal(p.count('crash'),0,'it does not hold its breath');run(B.breath);assert.equal(p.count('crash'),1);assert.equal(p.count('film',d=>d.kind==='buried'),1);assert(!p.ends().length,'the word comes before the noise');run(.6);
  assert.equal(p.ends().length,1);assert.equal(p.ends()[0].n,last);assert(!p.ends()[0].record);assert.equal(p.games.action(),null,'a button in the middle of it');p.games.finger(0,{});assert(g.build.on,'a finger breaks it off');
  let waited=0;while(!(p.games.action()&&p.games.action().id==='blocks-build')){run(.1);waited+=.1;assert(waited<3.2,'one has to wait too long')}free(p,'after the fall');assert.equal(p.games.action().label,'Ещё раз!');
  start(p,run);assert(drop(p,run,0));assert.equal(g.tw.n,1,'the new one does not begin at the floor');
  // To the left and to the right in turns it stands.
  for(let i=0;i<9;i++)assert(drop(p,run,i%2?-5:5),'it cannot be balanced '+i);assert.equal(g.tw.n,10);
  // Beside it: on her own head, and the tower stands. After some good ones that is forgotten. Two of them end the game.
  p.events.length=0;assert(!drop(p,run,16));run(1);assert.equal(p.count('own'),1);assert.equal(p.count('film',d=>d.kind==='bonk'),1);assert.equal(g.tw.n,10);assert(!p.ends().length);assert(g.build.on);
  for(let i=0;i<B.forgive;i++)assert(drop(p,run,0));assert(!drop(p,run,-26));run(1);assert(!p.ends().length,'it is not forgotten');assert(!drop(p,run,30));run(1.1);assert.equal(p.ends().length,1);assert.equal(p.ends()[0].n,13);assert.equal(g.tw.mode,B.STANDS);run(2.3);free(p,'two beside it');
  // A new go is a new tower.
  start(p,run);run(1.2);assert.equal(g.tw.n,0,'she builds on the old one');
  // Whoever does nothing loses both cubes within twenty seconds, and gets no storey for it.
  p.events.length=0;let t=0;while(!p.ends().length&&t<30){run(.1);t+=.1}assert(t<20,'it goes on by itself '+t);assert.equal(p.ends()[0].n,0);assert.equal(g.tw.n,0);run(2.5);free(p,'asleep');
  // Away with a leap or the stick, back again: the tower still stands, and one goes on.
  start(p,run);assert(drop(p,run,0)&&drop(p,run,2));p.games.jump();run(.3);free(p,'the leap away');start(p,run);assert(drop(p,run,0));assert.equal(g.tw.n,3);p.stick={x:0,z:1};run(.6);p.stick=null;run(.3);free(p,'the stick');
  // Too many presses, or one before the cube is there: nothing.
  put(p,8.1,-3.4);run(.4);start(p,run);for(let i=0;i<30;i++){g.press();run(1/60)}assert(g.flights.length<=1);run(3);
  // The robot on the sly, while a cube hangs there: it waits. The finger on the picture chases it as well.
  p.games.stop();g.setAll([0,1,0,-1,0],0,B.STANDS);put(p,8.1,-3.4);run(.5);start(p,run);g.thief.next=0;run(.1);assert(g.thief.near);assert.equal(p.games.action().id,'blocks-shoo');run(1);assert(p.games.finger(0,{}));run(.1);assert.equal(p.count('shoo'),1);assert.equal(g.tw.n,5);
  g.thief.next=1e9;while(g.runs[B.ROBOT].on)run(.5);p.events.length=0;if(!g.build.on){put(p,8.1,-3.4);run(.4);start(p,run)}g.thief.next=0;run(6);assert.equal(g.tw.mode,B.STRUCK,'the robot does not get there');assert.equal(p.ends().length,1,'his go does not end with the tower');run(6);free(p,'the robot');
  // Another game begins in the middle of it.
  g.thief.next=1e9;put(p,8.1,-3.4);run(1);start(p,run);p.games.stop();p.games.find('sofa').start();run(.3);assert(!g.build.on);p.games.stop();run(.3);free(p,'another game')
}
// ---- The lamp hangs between the lens and the last storeys. Nothing of the flight is behind it, on no screen.
if(part!=='crew'){
  const p=alone(),g=p.b,run=t=>p.go(t),lamp={x:8.15,z:-3.38,low:2.22,high:2.67,r:.255};g.thief.next=1e9;run(.3);start(p,run);
  const hidden=(v,x,y)=>{for(let u=0;u<1;u+=.005){const Y=v.y+(y-v.y)*u;if(Y>lamp.low&&Y<lamp.high&&hypot(v.x+(x-v.x)*u-lamp.x,v.z+(B.tower.z-v.z)*u-lamp.z)<lamp.r)return true}return false};
  for(let n=0;n<B.most;n++){g.setAll(Array.from({length:n},(_,i)=>i%2?1:-1),0,B.STANDS);for(const aspect of [1.33,.46,2.16]){g.now.aspect=aspect;const v=Object.assign({},g.view());let gone=0,all=0;for(let die=0;die<100;die+=9)for(let t=B.come;t<6;t+=.05){const x=g.top()+B.carry(n,die,t).x;all++;if(hidden(v,x,B.height(n)+.06)||hidden(v,x,B.height(n)+.24))gone++}assert.equal(gone,0,'behind the lamp at storey '+(n+1)+', '+aspect+': '+Math.round(100*gone/all)+' %')}}
}
// ---- The marble that is drawn back, the robot that is wound up: one sees it on them.
if(part!=='crew'){
  const p=alone(),g=p.b,run=t=>p.go(t),hold=(id,sec)=>{const h=B.homes[id==='blocks-robot'?1:0];put(p,h.sx,h.sz);run(1);assert.equal(p.games.action().id,id);p.games.button();assert(p.games.grab(true));for(let t=0;t<sec;t+=1/60){run(1/60);if(g.wind.i>=0)assert.equal(p.games.action().id,id,'the button changes under the finger')}p.games.grab(false)};run(.3);
  g.setAll([0,1,-1,0,0,1],0,B.STANDS);hold('blocks-marble',.3);assert.equal(g.runs[0].on,1);run(5);assert.equal(g.tw.mode,B.STANDS,'hardly drawn back and it knocks it over');run(20);
  hold('blocks-marble',1.1);run(1.6);assert.equal(g.tw.mode,B.STRUCK,'the marble does not hit');assert.equal(p.medal('blocks-strike'),1);run(20);assert.equal(g.runs[0].on,0);
  const wound=[];for(const [sec,on] of [[.3,2],[1.0,1],[9,3]]){hold('blocks-robot',Math.min(sec,2.75));run(.1);wound.push(g.runs[1].on);assert.equal(g.runs[1].on,on,'wound up for '+sec);if(on===3)assert(!p.medal('blocks-robot'));put(p,7,-1.8);run(24);assert.equal(g.runs[1].on,0,'the robot does not come home')}
  // Three times until it steams, and not a moment too long.
  for(let i=0;i<3;i++){const h=B.homes[1];put(p,h.sx,h.sz);run(1);p.games.button();p.games.grab(true);for(let t=0;t<4&&g.wind.t<g.steam()+.2;t+=1/60)run(1/60);p.games.grab(false);run(.1);assert.equal(g.runs[1].on,1);put(p,7,-1.8);run(24)}assert.equal(p.medal('blocks-robot'),1);assert(p.count('steam')>=3)
}
// ---- Up to four, over a slow post
function flats({lag=[.05,.3]}={}){
  let t=50;const seats=[null,null,null,null],players=[],mail=[];
  const f={players,seats,lose:0,
    join(hero,name,x=8.1,z=-3.2){
      const i=heroes.indexOf(hero);seats[i]=name;const s=state(x,z),p=person(s);p.hero=hero;
      const send=m=>{const text=JSON.stringify({t:'m',...m});assert(text.length<1000,text);assert(!m.e||m.e.length<=8&&m.e.every(r=>r.length<=10&&r.every(v=>Number.isFinite(v)&&abs(v)<=1e6)),text);
        if(p.asleep)return true;if(f.lose&&random()<f.lose&&m.e)m=Object.assign({},m,{e:undefined});
        for(const q of players)if(q!==p){const at=Math.max(q.last||0,t+lag[0]+random()*(lag[1]-lag[0]));q.last=at;mail.push({at,to:q,h:i,m:JSON.parse(JSON.stringify(m))})}return true};
      p.house=makeHousehold({s,nav,hero,seats,send,random,now:()=>t,held:a=>p.games?p.games.holds(a):0,emit:(n,d)=>{if(n==='come'&&p.games)p.games.greet(d.hero)},hear:(h,n,v)=>{/* what one says while one listens is swallowed */if(n==='game'){p.hears=true;p.games.hear(h,v);p.hears=false}}});
      Object.assign(s.p,{x,z});p.play();p.b.thief.next=1e9;players.push(p);for(const q of players)q.house.seats(seats);return p
    },
    leave(p,silent){if(silent)p.house.tell=()=>{};p.games.close();seats[heroes.indexOf(p.hero)]=null;p.house.close();players.splice(players.indexOf(p),1);for(const q of players)q.house.seats(seats)},
    // Whoever is asleep gets his letters, all of them at once, when he wakes up.
    run(seconds,dt=1/60){for(let n=Math.round(seconds/dt);n-->0;){
      t+=dt;for(let i=0;i<mail.length;)if(mail[i].at<=t&&!mail[i].to.asleep){const {to,h,m}=mail.splice(i,1)[0];if(players.includes(to))to.house.take(h,m)}else i++;
      for(const p of players)if(!p.asleep){p.house.frame(dt);p.drive(dt);sane(p)}}}};
  return f
}
const same=(f,why)=>{const a=f.players[0];for(const p of f.players)assert.deepEqual(p.view(),a.view(),why+': '+p.hero+' sees something else than '+a.hero)};
const agree=(f,why)=>{for(let k=0;k<160;k++){try{same(f,why);return}catch(e){if(k===159)throw e}f.run(.1)}};
const bodyOf=p=>p.house.body(p.hero);
const builds=(f,p)=>{for(let i=0;i<90;i++){const o=p.b.offers(bodyOf(p)).find(o=>o.id==='blocks-build');if(o&&!p.games.w.busy()){p.games.w.play(o.scene,{soft:true});break}f.run(.1)}for(let i=0;i<60&&!p.b.build.on;i++)f.run(.1);assert(p.b.build.on,p.hero+' does not build')};
// Whose cube it is on his own screen drops it, `units` beside the middle.
const turn=(f,units=0,who=f.players)=>{for(let i=0;i<60*14;i++){const p=who.find(q=>q.b.mayDrop());if(p){drop(p,t=>f.run(t),units);return p.hero}f.run(1/60)}assert(false,'nobody gets the next cube '+JSON.stringify(f.players.map(p=>[p.hero,p.b.build.on,p.b.crane.who,p.b.crane.n,p.b.tw.n,p.b.tw.mode,Object.keys(p.b.team)])))};
if(part!=='alone'){
  // Each of the four alone with the friends whom the game leads.
  for(const h of heroes){
    const f=flats(),p=f.join(h,'A');p.b.thief.next=1e9;f.run(1.5);builds(f,p);for(let i=0;i<4;i++)turn(f,i%2?2:-3);assert.equal(p.b.tw.n,4);for(const q of heroes){const b=p.house.body(q);if(q!==h&&b&&p.house.here(q))assert(b.z<B.tower.z+.05&&gap(b,B.tower)<.9,q+' stands before the lens '+b.x+' '+b.z)}p.b.thief.next=0;for(let i=0;i<900&&!p.b.thief.near;i++)f.run(1/30);assert(p.b.thief.near,'no thief comes to '+h);assert.equal(p.games.action().id,'blocks-shoo');p.games.use();f.run(2);assert.equal(p.b.tw.mode,0);assert(p.b.build.on,h+' does not go on');
    p.b.thief.next=1e9;for(let i=0;i<8&&p.b.tw.mode===0;i++)turn(f,7);assert.equal(p.b.tw.mode,B.FELL);f.run(6);free(p,'the fall of '+h);for(const q of heroes){const b=p.house.body(q);if(b&&p.house.here(q))assert(b.y<.6&&nav.valid(b.x,b.z,.2),q+' is stuck')}
  }
  { // Two press the button at the same moment: each has a place of his own. Up to the ceiling: the word, the record and the medal are for both of them.
    const f=flats({lag:[.2,.4]}),g=f.join('girl','A',8.1,-3.2),d=f.join('dog','B',8.1,-3.2);f.run(1.5);for(const p of [g,d])p.games.w.play(p.b.offers(bodyOf(p)).find(o=>o.id==='blocks-build').scene,{soft:true});f.run(3);
    for(const p of [g,d]){assert(p.b.build.on);assert(gap(p.house.body('girl'),p.house.body('dog'))>.45,'they stand in each other')}
    for(let i=0;i<60&&g.b.tw.n<B.most;i++)turn(f,0);f.run(2);for(const p of [g,d]){assert.equal(p.ends().length,1,p.hero+' hears nothing');assert.equal(p.ends()[0].n,B.most);assert.equal(p.pro.best('blocks-tower'),B.most);assert.equal(p.games.action().id,'blocks-bang')}
    f.run(16);for(const p of [g,d]){free(p,'up there and nobody presses');assert.equal(p.medal('blocks-tower'),1,p.hero+' has no medal')}
  }
  { // The friend who looks on was on his way to the very place where the second one builds: he goes and sits elsewhere.
    const f=flats(),r=f.join('red','A',8.1,-3.2),g=f.join('girl','B',8.4,-2.6);f.run(1.5);builds(f,r);let was=false;for(let i=0;i<40&&!was;i++){f.run(.1);was=gap(r.house.body('dog'),B.spots[1])<1.2}
    g.b.build.i=1;Object.assign(g.s.p,{x:B.spots[1].x,z:B.spots[1].z});g.games.w.play(function*(){},{});g.b.build.on||builds(f,g);f.run(4);const at=r.house.body('dog');for(const p of [r,g])assert(gap(at,bodyOf(p))>.30,'the dog sits in '+p.hero+' '+gap(at,bodyOf(p)));
    // Between two cubes nobody has a button that does nothing.
    let idle=0;for(let i=0;i<4;i++){turn(f);for(let k=0;k<20;k++){f.run(1/60);for(const p of [r,g]){const o=p.games.action();if(o&&o.id==='blocks-put'&&p.b.crane.who!==p.hero)idle++}}}assert.equal(idle,0,'a button for nobody')
  }
  { // Four of them: somebody creeps up no more often than to one alone.
    const f=flats(),ps=heroes.map((h,i)=>f.join(h,'P'+i,7.9+.3*i,-2.9));f.run(1.5);for(const p of ps)builds(f,p);for(const p of ps)p.b.thief.next=11;ps[0].b.setAll([0,1,0,1,0],0,B.STANDS);
    for(let t=0;t<70;t+=.25){f.run(.25);for(const p of ps)if(p.b.thief.near)p.games.finger(0,{});if(ps[0].b.tw.n!==5||ps[0].b.tw.mode)ps[0].b.setAll([0,1,0,1,0],0,B.STANDS);for(const p of ps)if(!p.b.build.on&&!p.games.w.busy()){const o=p.b.offers(bodyOf(p)).find(o=>o.id==='blocks-build');if(o)p.games.w.play(o.scene,{soft:true})}}
    const n=ps.reduce((k,p)=>k+p.count('sneak'),0);assert(n>=1&&n<=5,'they creep up all the time: '+n)
  }
  // Two in turns, a third one comes and joins in, one shuts his page with the cube in the air.
  const f=flats(),g=f.join('girl','A',8.1,-3.2),d=f.join('dog','B',8.5,-3.0);f.run(1.5);builds(f,g);turn(f);builds(f,d);assert(gap(bodyOf(g),bodyOf(d))>.45);
  let line=[];for(let i=0;i<6;i++)line.push(turn(f,i%3-1));agree(f,'seven storeys');assert.equal(g.b.tw.n,7);for(let i=1;i<6;i++)assert.notEqual(line[i],line[i-1],'not in turns: '+line);
  const c=f.join('cat','C',8.2,-2.8);f.run(2);agree(f,'a late one sees the tower');builds(f,c);line=[];for(let i=0;i<6;i++)line.push(turn(f,0));assert.equal(new Set(line.slice(1,4)).size,3,'one of three gets no cube '+line);agree(f,'thirteen');assert.equal(c.b.tw.n,13);
  assert(f.players.every(p=>p.count('let')>=5&&p.count('block')+p.count('done')>=5));
  const wait=p=>{for(let i=0;i<2400&&!p.b.mayDrop();i++){const q=f.players.find(q=>q!==p&&q.b.mayDrop());if(q)drop(q,t=>f.run(t),0);else f.run(1/60)}assert(p.b.mayDrop(),p.hero+' is not given a cube')};
  g.b.setAll([0,1,-1,0,2],0,B.STANDS);f.run(1);wait(d);f.leave(d,true);turn(f);agree(f,'she has gone with the cube');
  // One goes dark for fifteen seconds in the middle: the other goes on alone, and then he is in his place again.
  wait(c);const at={x:bodyOf(c).x,z:bodyOf(c).z};c.asleep=true;f.run(6);const n=g.b.tw.n;if(n<B.most-1){turn(f,0,[g]);assert.equal(g.b.tw.n,n+1)}f.run(8);c.asleep=false;f.run(3);agree(f,'awake again');assert(!c.b.build.on||gap(bodyOf(c),at)<.3,'he stands elsewhere');for(const p of f.players)assert(gap(p.house.body('cat'),bodyOf(c))<.3);
  // One of them brings it down: both games end, and both see the same height.
  for(const p of f.players)p.games.stop();f.run(1);g.b.setAll([0,2,-2,1],0,B.STANDS);f.run(1);for(const p of f.players)if(!p.b.build.on)builds(f,p);for(const p of f.players)p.events.length=0;
  for(let i=0;i<9&&g.b.tw.mode===0;i++){turn(f,6);f.run(.5)}f.run(5);for(const p of f.players){assert.equal(p.ends().length,1,p.hero);assert.equal(p.ends()[0].n,g.ends()[0].n);assert.equal(p.count('crash'),1);assert(p.count('film',q=>q.kind==='buried')===1&&p.count('film',q=>q.kind==='hide')>=1&&p.count('film',q=>q.kind==='laugh')>=1,'nobody hides or laughs')}
  f.run(2);for(const p of f.players)free(p,'the common fall')
}
// ---- Every fifth word is lost, four of them press whatever they like, and in the end they see the same.
if(part!=='alone'){
  const f=flats({lag:[.05,.5]});f.lose=.2;const all=heroes.map((h,i)=>f.join(h,'P'+i,7.9+.3*i,-2.9));f.run(1.5);for(const p of all)builds(f,p);
  let best=0;for(let i=0;i<260;i++){
    const p=all[Math.floor(random()*4)],n=random();
    if(n<.62){const q=all.find(q=>q.b.mayDrop());if(q){for(let k=0;k<90&&abs(q.b.hanging({}).x-q.b.top())>.02+random()*.05;k++)f.run(1/60);q.b.press()}}
    else if(n<.67)p.games.jump();else if(n<.70)p.games.stop();else if(n<.74)p.games.voice();else if(n<.90&&!p.b.build.on&&!p.games.busy()){const o=p.b.offers(bodyOf(p)).find(o=>o.id==='blocks-build');if(o)p.games.w.play(o.scene,{soft:true})}
    else if(n<.93){p.asleep=true;f.run(2+random()*5);p.asleep=false}
    f.run(random()*.9);best=Math.max(best,p.b.tw.n)
  }
  f.lose=0;assert(best>=3,'nobody ever builds anything');for(const p of all)p.games.stop();f.run(8);agree(f,'after the storm');for(const p of all){free(p,'after the storm '+p.hero);const rate=p.told/(260*.9);assert(rate<9,'too many words '+rate)}
  // And once more, all of them, from the floor.
  for(const p of all)builds(f,p);const from=all[0].b.tw.n;/* one of these cubes may have hung there so long that its battery is just going flat */for(let i=0;i<5&&all[0].b.tw.n<from+2;i++){turn(f);f.run(.6)}agree(f,'they go on');assert(all[0].b.tw.n>=Math.min(B.most,from+2),'it does not go on '+from+' '+all[0].b.tw.n)
}
console.log('PASS · the tower: neat, gold, crooked, beside it, asleep, again; the marble, the robot; in turns, a slow post, somebody vanishes'+(part?' · '+part:''))
