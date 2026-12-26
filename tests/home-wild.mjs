// Children who press everything. One to four of them at home on a slow line, with dice for hands: any button that
// is offered, a card, a key held too long, the stick, a leap, a finger on a thing or on the floor, a round that is
// called, joined, left, the pause, another hero, the page shut. In all games of the flat at once. Every now and then
// a child lets go of everything, and then what must always hold is looked at: he stands on the floor where one can
// stand, no pose is left on him, he can walk off, no game has him any more, and every button did something.
// No page, no three, no network. SEED=5 RUNS=40 SECONDS=300 LOUD=1; without them half a minute.
// A fault names its seed and second: SEED=30 RUNS=1 TRACE=cat,59,64 shows that hero from second 59 to 64.
import assert from 'node:assert/strict';
import * as T from 'three';
import {navigation} from '../src/navigation.js';
import {resetJump,settle,leapStep,driveScale,settleTimers,prepareJump} from '../src/leap.js';
import {makeHousehold,paces} from '../src/home-crew.js';
import {makeHomeAntics} from '../src/home-antics.js';
import {makeHomeNooks} from '../src/home-nooks.js';
import {makeHomeGames,list} from '../src/home/games.js';
import {roomAt} from '../src/world.js';
import {heroes} from '../src/yard/crew.js';
import {blocks} from './home-floor.mjs';

const nav=navigation(blocks()),{hypot,sin,cos,abs,min,max,PI,floor}=Math,gap=(a,b)=>hypot(a.x-b.x,a.z-b.z),roomOf=p=>{const r=roomAt(p.x,p.z);return r?r.id:''};
const first=+process.env.SEED||1,runs=+process.env.RUNS||8,seconds=+process.env.SECONDS||150,loud=!!process.env.LOUD,step=1/24;
let seed=1;const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296),pick=l=>l[floor(random()*l.length)];

// ---- What goes wrong is collected: the same fault is told once, with the last things the hands did.
const faults=new Map();let run=0;
function fault(p,key,text=''){
  const q=faults.get(key);if(q){q.n++;return}
  faults.set(key,{n:1,text:'seed '+run+' at '+(p.now?p.now():0).toFixed(1)+' s, '+p.hero+': '+text+'\n      '+p.did.slice(-7).join(' · ')})
}

// ---- The page in short, as main.js and home/play.js have it: the order in which a finger, a key and the stick are asked.
const world=()=>({scene:new T.Scene(),camera:new T.PerspectiveCamera(),lightDevice:false,project:()=>({x:0,y:0,front:false,far:1}),sees:()=>true});
function person(s,hero){
  const p={s,hero,route:[],stick:null,paused:false,did:[],events:0,told:0,said:'',world:world(),holding:false};
  const me=()=>p.house?p.house.hero:'dog',body=h=>p.house?p.house.here(h)?p.house.body(h):null:h==='dog'?p.solo:null;p.body=body;p.me=me;
  const go=q=>{p.route=nav.path(s.p,[q]);if(p.route.length)p.route.push({x:q.x,z:q.z})},halt=()=>{p.route=[];s.speed=0};p.go=go;
  p.play=()=>{
    p.antics=makeHomeAntics({s,nav,world:p.world,show(){},play(){},flash(){},glass(){},model:()=>null,go,stop:halt,say(){},
      busy:()=>p.paused||s.air||p.nooks.busy()||p.nooks.coming()||p.games.busy()||p.games.mute()});
    p.nooks=s.nooks=makeHomeNooks({s,world:p.world,nav,antics:p.antics,show(o){p.pink=o},play(){},sound:{},go(q){p.nooks.free();if(!p.auto)p.games.call();go(q)},stop:halt,paused:()=>p.paused,practice:()=>true,random,
      busy:()=>p.paused||p.games.busy()||!!p.games.only()&&!p.games.nooks()});
    const other=h=>!body(h)||(h===me()?p.nooks.busy():p.nooks.held(body(h)))||!!s.antics&&s.antics.held(body(h));
    const host={me,body,nav,nooks:p.nooks.rules,here:h=>p.house?p.house.here(h):h==='dog',live:h=>p.house?h===me()||p.house.crew.here(h):h==='dog',mine:h=>p.house?h===me()||p.house.crew.mine(h):h==='dog',
      other,free:()=>!p.paused&&!p.nooks.busy()&&!p.nooks.coming()&&!(s.antics&&s.antics.held(body(me()))),room:()=>roomOf(s.p),roomOf,go(q){p.nooks.free();go(q)},halt,
      film:(kind,a,b,x)=>p.house?p.antics.antics.film(kind,a,b,x):false};
    p.games=makeHomeGames({host,random,emit:d=>{p.events++;p.last=d.game+':'+d.what},tell:(...v)=>{p.told++;assert(v.length<=9&&v.every(Number.isFinite),'a word that is none: '+v);if(p.house)p.house.tell('game',...v)}});
    s.games={holds:p.games.holds,fit:p.games.fit,keeps:p.games.keeps,nooks:p.games.nooks};p.rounds=p.games.rounds;if(p.house)p.antics.open(p.house)
  };
  p.drive=dt=>{
    const cat=/cat|red/.test(me()),q=p.paused?null:p.stick;s.room=roomOf(s.p)||s.room;settleTimers(s,dt);if(p.house)p.antics.frame(p.paused?0:dt,p.paused);p.nooks.tick(p.paused?0:dt);
    if(!p.paused||p.house&&p.house.crew.company())for(let k=0;k<2;k++)p.games.tick(dt/2,{x:q?q.x:0,z:q?q.z:0,a:q?q.x:0,f:q?-q.z:0});
    p.shown=p.paused||p.nooks.busy()&&!p.games.whisper()?null:p.games.button();p.games.gauge();for(const g of p.games.all)if(g.busy&&g.busy())played[g.name]=(played[g.name]||0)+dt;
    if(!p.paused)for(let k=0;k<2;k++){
      if(p.nooks.steer(q?q.x:0,q?q.z:0,dt/2)){s.speed=0;p.route=[];continue}
      if(p.games.steer(q?q.x:0,q?-q.z:0,dt/2)){p.route=[];continue}
      if(q){p.route=[];p.antics.call();p.nooks.call();p.games.call()}
      while(p.route.length&&gap(p.route[0],s.p)<.03)p.route.shift();
      let v=q;if(!v&&p.route.length){const b=p.route[0],d=gap(b,s.p);v={x:(b.x-s.p.x)/d,z:(b.z-s.p.z)/d}}
      const x=v?v.x:0,z=v?v.z:0,n=min(1,hypot(x,z)),ox=s.p.x,oz=s.p.z;s.speed=n;if(n>.015)s.heading=Math.atan2(x,z);
      leapStep(s,s.p,dt/2,cat);const w=dt/2*driveScale(s,cat)*paces[me()]*p.games.speed();s.floor=nav.move(s.p,x*w,z*w);settle(s,s.p);
      if(!roomAt(s.p.x,s.p.z)){s.p.x=ox;s.p.z=oz}
      if(hypot(s.p.x-ox,s.p.z-oz)<2e-5&&!s.air)s.speed=0
    }
    if(!p.blind)for(const h of heroes)if(p.body(h))p.nooks.rules.look(h);
    const v=p.games.view();if(v)for(const k in v)if(typeof v[k]==='number'&&!Number.isFinite(v[k]))fault(p,'the lens is nowhere: '+k)
  };
  // The keys of main.js
  p.jump=()=>{if(p.paused||p.nooks.knock()||p.games.jump())return;if(!s.air)prepareJump(s,/cat|red/.test(me()))};
  p.floor=(x,z)=>{if(p.paused)return;const q={x,z},far=()=>1e9;if(p.games.busy()){if(p.games.tap(q,far))return;p.games.stop()}else if(p.games.only()&&p.games.tap(q,far))return;else if(p.nooks.tap(0,0))return;p.nooks.free();p.games.call();go(q)};
  return p
}
const state=(x,z)=>{const s={mode:'chase',p:{x,y:.018,z},heading:PI,speed:0,room:'hall',activity:0,floor:.018,bark:0};resetJump(s);return s};
function flats({lag,lose}){
  let t=50;const seats=[null,null,null,null],players=[],mail=[];
  const f={players,get t(){return t},
    alone(){const s=state(0,-2);s.mode='free';const p=person(s,'dog');p.now=()=>t-50;
      p.solo={hero:'dog',tilt:0,bank:0,tumble:0,sink:0,get x(){return s.p.x},set x(v){s.p.x=v},get y(){return s.p.y},set y(v){s.p.y=v},get z(){return s.p.z},set z(v){s.p.z=v},get pace(){return s.speed*2.42},set pace(v){s.speed=v/2.42}};
      for(const k of ['heading','speed','air','v','windup','impact','floor','fun','bark','quiet'])Object.defineProperty(p.solo,k,{get:()=>s[k],set(v){s[k]=v}});p.play();players.push(p);return p},
    join(hero,name,at){
      const i=heroes.indexOf(hero);assert.equal(seats[i],null);seats[i]=name;const s=state(0,2.5),p=person(s,hero);p.now=()=>t-50;p.name=name;
      const send=m=>{const text=JSON.stringify({t:'m',...m});assert(text.length<1000&&!text.includes('null'),text);assert(!m.e||m.e.length<=8&&m.e.every(r=>r.length<=10&&r.every(Number.isFinite)),text);
        for(const q of players)if(q!==p){if(random()<lose)continue;const at=max(q.late||0,t+lag*(.2+random()));q.late=at;mail.push({at,to:q,h:i,m:JSON.parse(text)})}return true};
      p.house=s.house=makeHousehold({s,nav,hero,seats,send,random,now:()=>t,held:a=>s.nooks&&s.nooks.held(a)?2:p.games&&p.games.holds(a)||!!s.antics&&s.antics.held(a),emit:(n,d)=>{if(n==='come'&&p.games)p.games.greet(d.hero)},
        toys:{pack:m=>m,receive(){},reset(){}},hear:(h,n,v)=>{if(n==='game')p.games.hear(h,v);else if(n==='nook')p.nooks.hear(v);else if(n==='antic')p.antics.hear(v)}});
      const from=at||p.house.start;Object.assign(s.p,{x:from.x,z:from.z});p.play();players.push(p);for(const q of players)q.house.seats(seats);return p
    },
    // `silent`: the page was shut, not a word of goodbye.
    leave(p,silent){if(silent)p.house.tell=()=>{};p.antics.close();p.nooks.reset();p.games.close();seats[heroes.indexOf(p.hero)]=null;p.house.close();players.splice(players.indexOf(p),1);for(const q of players)q.house.seats(seats)},
    run(time){for(let n=max(1,Math.round(time/step));n--;){
      t+=step;for(let i=0;i<mail.length;)if(mail[i].at<=t){const {to,h,m}=mail.splice(i,1)[0];if(players.includes(to))to.house.take(h,m)}else i++;
      for(const p of players){if(p.house)p.house.frame(step);p.drive(step);always(p)}}}};
  return f
}

// ---- What must hold in every single frame
function always(p){
  if(process.env.TRACE){const [w,x,y]=process.env.TRACE.split(','),n=p.now();if(p.hero===w&&n>+x&&n<+y){const b=p.body(w);console.log(n.toFixed(2),[b.x,b.y,b.z,b.floor,b.heading].map(v=>v.toFixed(2)).join(' '),b.air?'air':'',nav.valid(b.x,b.z,.24)?'':'IN',names(p),p.last,p.games.has(b)?"has":"",p.did[p.did.length-1],p.nooks.busy()?'nook':'',p.antics.acting(w),p.stick?'stick':'',p.route.length)}}
  for(const h of heroes){
    const a=p.body(h);if(!a)continue;
    for(const k of ['x','y','z','heading','pace','speed','tilt','bank','tumble'])if(!Number.isFinite(a[k]===undefined?0:a[k]))fault(p,h+' '+k+' is no number',p.last);
    if(p.house&&!p.house.crew.mine(h))continue;
    if(a.y>2.4||a.y<-.5)fault(p,h+' is at the ceiling or in the cellar',a.y.toFixed(2)+' '+p.last);
    if(!roomAt(a.x,a.z)&&!(a.z>4.9))fault(p,h+' is outside of the flat',a.x.toFixed(2)+' '+a.z.toFixed(2)+' '+p.last)
    if(!p.games.has(a)&&!p.nooks.held(a)&&a.floor<.05&&!a.air&&!nav.valid(a.x,a.z,.2)&&!p.games.holds(a))fault(p,h+' stands in the furniture',[a.x,a.y,a.z,a.floor].map(v=>v.toFixed(2))+' '+p.last)
  }
}
const names=p=>p.games.all.filter(g=>g.busy&&g.busy()).map(g=>g.name).join()||'a scene';
const having=(p,b)=>p.games.all.filter(g=>g.has&&g.has(b)).map(g=>g.name).join();
// ---- And when a child has let go of everything
function free(f,p){
  p.stick=null;p.holding=false;p.games.grab(false);p.paused=false;p.did.push('LETS GO');if(p.rounds.now())p.rounds.quit();
  if(p.nooks.busy()||p.nooks.coming())p.nooks.free();p.games.stop();if(p.nooks.busy())for(let i=0;i<4&&p.nooks.busy();i++){p.nooks.free();f.run(1)}
  // Free for a moment at least: who stands before the film begins to look at it again by himself.
  let held=null;for(let i=0;i<16;i++){f.run(.25);if(!f.players.includes(p))return;const now=p.games.busy()?names(p).split(','):[];held=held?held.filter(n=>now.indexOf(n)>=0):now}
  const b=p.body(p.me());
  if(held.length)fault(p,held+' does not let go',p.last);
  else if(!p.games.busy()&&p.games.has(b))fault(p,having(p,b)+' still has him',p.last);
  else if(!p.games.busy()&&(b.y>b.floor+.03&&!b.air||b.y>.9))fault(p,'he hangs in the air',b.y.toFixed(2)+' over '+b.floor.toFixed(2)+' '+p.last);
  else if(b.floor<.05&&!nav.valid(b.x,b.z,.24))fault(p,'he is let go in the furniture',b.x.toFixed(2)+' '+b.z.toFixed(2)+' '+p.last);
  // What is still on him. Twice: a laugh that has just come from another player passes by itself.
  const marks=()=>{const l=[];if(p.games.busy()||p.antics.acting(p.me())||p.nooks.held(b)||p.s.speed<.5)return l;
    for(const k of ['tilt','bank','tumble','sink'])if(abs(b[k]||0)>.03)l.push([k+' is left on him',b[k].toFixed(2)]);
    // With a slipper in his mouth he looks like that.
    if(b.fun&&b.fun.k>.05&&!p.games.full())l.push(['a pose is left on him',Object.keys(b.fun).filter(k=>abs(b.fun[k])>.02).map(k=>k+' '+(+b.fun[k]).toFixed(2)).join()]);
    if(b.quiet&&b.quiet.k>.05)l.push(['a quiet pose is left on him','']);return l};let old=null;
  // He walks off wherever he likes.
  const goals=[[0,-2],[0,2.5],[4.6,-1.4],[8.2,-2.8],[4.4,.9]].map(([x,z])=>({x,z})).filter(q=>gap(q,b)>1.5),to=pick(goals),x=b.x,z=b.z;let far=0;
  for(let i=0;i<34;i++){const w=nav.path(p.s.p,[to]),g=w.find(a=>gap(a,p.s.p)>.12)||to,d=gap(g,p.s.p)||1;p.stick={x:(g.x-p.s.p.x)/d,z:(g.z-p.s.p.z)/d};f.run(.1);far=max(far,hypot(b.x-x,b.z-z));
    // On the way: whoever stands may well sway to a song or look at the film of the others.
    if(i===7)old=marks();if(i>30&&old){const now=marks();if(now.length||i===33){for(const [k,t] of now)if(old.some(o=>o[0]===k))fault(p,k,t+' '+p.last);old=null}}}
  // Into a corner? Then he tries it another way.
  for(let i=0;i<4&&far<.7;i++){p.stick={x:[1,0,-1,0][i],z:[0,1,0,-1][i]};f.run(.8);far=max(far,hypot(b.x-x,b.z-z))}
  p.stick=null;if(far<.7&&!p.paused)fault(p,'he cannot walk off',far.toFixed(2)+' m, '+(names(p)||p.last))
}

// ---- The hands
const sign=p=>[p.events,p.told,p.games.busy(),!!p.games.ordered(),p.rounds.now()?p.rounds.now().id+p.rounds.now().players().join():'',p.shown?p.shown.id:'',p.nooks.busy(),p.nooks.coming(),p.games.holds(p.body(p.me())),p.antics.acting(p.me()),p.s.air].join('|');
const looking=[],played={};
function hands(f,p){
  const n=random(),did=t=>p.did.push(p.now().toFixed(1)+' '+t);
  if(p.paused){if(n<.6){p.paused=false;did('goes on')}return}
  if(n<.40){
    const o=p.shown;if(!o)return;const was=sign(p);did('['+o.id+']');
    if(o.hold){p.games.grab(true);p.holding=true;p.until=p.now()+pick([.05,.2,.5,.9,1.4,2.5,6])}
    // The second tap of two quick ones is swallowed, see yard/steady.js.
    else{p.games.press();const twice=p.now()-(p.tapped||-9)<.5;p.tapped=p.now();if(!twice&&!(p.now()-(p.tried||{})[o.id]<4))looking.push({p,o,was,t:p.now()});(p.tried||(p.tried={}))[o.id]=p.now()}
  }else if(n<.50){
    const list=p.games.menu().filter(c=>!c.off&&!p.games.busy()&&!p.games.only()&&(!c.id.startsWith('round:')||random()<.35)),c=list.length&&pick(list);if(!c||p.nooks.busy())return;did('card '+c.id);
    if(c.go)c.go();else if(c.at)p.games.send(c.at,c.then)
  }else if(n<.62){const a=random()*6.28,k=pick([1,1,.5]);p.stick={x:sin(a)*k,z:cos(a)*k};p.push=p.now()+pick([.1,.4,1,3]);did('stick')}
  else if(n<.70){p.jump();did('jump')}
  else if(n<.74){did('voice');p.games.voice()}
  else if(n<.82){const l=p.games.busy()||!p.games.all?[]:p.games.things();if(l.length&&!p.nooks.busy()){const q=pick(l);did('finger on a thing');q.tap()}else{did('floor');p.floor(-2+random()*11,-5+random()*9)}}
  else if(n<.85){did('floor');p.floor(-2+random()*11,-5+random()*9)}
  else if(n<.87){if(p.rounds.now()){did('leaves the round');p.rounds.quit()}}
  else if(n<.90){if(p.rounds.open()){did('joins');p.rounds.join()}}
  else if(n<.93){did('pink');if(!p.nooks.press())p.antics.press()}
  else if(n<.945){did('pause');p.paused=true}
}
function play(n){
  run=n;seed=n*7919+13;for(let i=0;i<20;i++)random();
  const many=n%4,f=flats({lag:pick([.1,.4,1]),lose:pick([0,.05,.2])}),order=heroes.slice().sort(()=>random()-.5);
  if(many===0)f.alone();else for(let i=0;i<=many;i++)f.join(order[i],'P'+i);
  f.run(2);let next=10+random()*15,home=f.players.length;
  const end=f.t+seconds;while(f.t<end){
    for(const p of f.players.slice()){
      if(p.holding&&p.now()>p.until){p.holding=false;p.games.grab(false)}
      if(p.stick&&p.now()>p.push)p.stick=null;
      if(random()<.45)hands(f,p)
    }
    f.run(.2);
    for(let i=0;i<looking.length;){const q=looking[i],age=q.p.now()-q.t;if(age<1.2){if(sign(q.p)!==q.was){looking.splice(i,1);continue}i++;continue}looking.splice(i,1);if(f.players.includes(q.p)&&!q.p.paused&&sign(q.p)===q.was)fault(q.p,'the button «'+(q.o.label||q.o.id)+'» does nothing',q.o.id)}
    if((next-=.2)<0){
      next=10+random()*15;const p=pick(f.players);
      if(p.house&&random()<.35){
        // Another hero, chosen at home: he goes on from there. Or the page is shut and he comes back.
        const {name}=p,at={x:p.s.p.x,z:p.s.p.z},silent=random()<.5,all=heroes.filter(h=>!f.players.some(q=>q.hero===h)).concat(p.hero),hero=pick(all);p.did.push('BECOMES '+hero);const did=p.did;
        f.leave(p,silent);if(silent)f.run(random()*6);const q=f.join(hero,name,silent||!nav.valid(at.x,at.z,.25)?null:at);q.did=did;f.run(.3)
      }else free(f,p)
    }
  }
  // The end: all let go, whoever is led has time to finish.
  for(const p of f.players.slice())free(f,p);
  for(const p of f.players)if(p.rounds.now())p.rounds.quit();f.run(45);
  for(const p of f.players)if(p.rounds.now())fault(p,'a round without anybody in it goes on',p.rounds.now().name+' '+p.rounds.now().key);
  // What one sees of the others. A word is a second under way: only what does not pass counts.
  const seen={};for(let i=0;i<8;i++){f.run(.5);for(const p of f.players)for(const h of heroes){
    const a=p.body(h),q=f.players.find(q=>q.hero===h),own=q||f.players.find(q=>!q.house||q.house.crew.mine(h)),bad=[];if(!a)continue;
    if(p.games.has(a)&&own&&own!==p&&!own.games.has(own.body(h)))bad.push([having(p,a)+' has somebody else for ever',h]);
    if(a.y>1.2)bad.push([h+' is seen up there for ever',a.y.toFixed(2)]);if(p.house&&q&&q!==p&&gap(q.s.p,a)>.5)bad.push([h+' is seen elsewhere',gap(q.s.p,a).toFixed(2)]);
    for(const [k,t] of bad){const n=p.hero+k;seen[n]=(seen[n]||0)+1;if(seen[n]===8)fault(p,k,t+' '+p.last)}}}
  for(const p of f.players){p.games.close()}
}
// ---- No gap between the furniture out of which there is no way
{
  const e=.03,X=440,Z=414,at=c=>[-2.8+c%X*e,-6.9+floor(c/X)*e],ok=new Uint8Array(X*Z);for(let c=0;c<X*Z;c++)ok[c]=nav.valid(...at(c),.2525)?1:0;
  const parts=[];for(let s=0;s<X*Z;s++)if(ok[s]===1){const q=[s];ok[s]=2;for(let k=0;k<q.length;k++)for(const d of [1,-1,X,-X])if(ok[q[k]+d]===1){ok[q[k]+d]=2;q.push(q[k]+d)}parts.push({n:q.length,at:at(s).map(v=>v.toFixed(2)).join()})}
  assert.equal(parts.length,1,'closed gaps in the flat at '+parts.filter(p=>p.n<9999).map(p=>p.at))
}
// ---- And no top of anything from which no way leads down again
{
  const all=blocks(),bad=new Set();
  for(const b of all)if(!b.wall&&b.h<1.45)for(let x=b.x0-.24;x<b.x1+.24;x+=.06)for(let z=b.z0-.24;z<b.z1+.24;z+=.06){
    const y=b.h+.01;if(abs(nav.move({x,y,z},0,0)-y)>.002||all.some(o=>o.h>y+.046&&x>o.x0-.252&&x<o.x1+.252&&z>o.z0-.252&&z<o.z1+.252))continue;
    let off=false;for(let i=0;i<16&&!off;i++){const p={x,y,z};for(let t=0;t<60&&!off;t++)off=(p.y=nav.move(p,sin(i*.393)*.05,cos(i*.393)*.05))<.05}if(!off)bad.add(b.id+' '+b.x.toFixed(2)+','+b.z.toFixed(2))}
  assert.deepEqual([...bad],[],'up there one is caught')
}
// ---- Nobody falls through the sofa he leaps on, however long a step of the clock is
for(const dt of [1/60,1/48])for(const cat of [false,true])for(let i=0;i<700;i++){
  const s={p:{x:1.45+random()*.5,y:.568,z:-4.6+random()*3},speed:0,floor:.568},a=random()*6.28,from=random()*.6,to=from+.1+random()*1.2;resetJump(s);prepareJump(s,cat);
  for(let t=0;t<1.8;t+=dt){settleTimers(s,dt);const k=t>from&&t<to?dt*2.3:0;leapStep(s,s.p,dt,cat);s.floor=nav.move(s.p,sin(a)*k,cos(a)*k);settle(s,s.p)}
  assert(s.floor>.05||s.air||nav.valid(s.p.x,s.p.z,.24),'he has leapt into the sofa '+s.p.x.toFixed(2)+' '+s.p.z.toFixed(2))
}
// ---- Whoever stands in something comes out beside it, never through the wall at the end of it
for(const [x,z] of [[9.7,-2.23],[9.0,.2],[1.2,2.9],[2,-3]])for(const [dx,dz] of [[-.05,0],[.05,0],[0,-.05],[0,.05]]){const p={x,y:.05,z};nav.move(p,dx,dz);assert(nav.valid(p.x,p.z,.25)&&gap(p,{x,z})<1.1,'from '+x+','+z+' to '+p.x.toFixed(2)+','+p.z.toFixed(2))}
// ---- Each round to its end, and away from it while the kind words are still on the screen
for(const name of ['tag','hide']){
  const f=flats({lag:.1,lose:0}),p=f.join('dog','A'),q=f.join('girl','B');f.run(2);assert(p.rounds.start(name),name+': '+p.rounds.why(name));f.run(1);assert(q.rounds.join(),name);for(let i=0;i<4000&&p.rounds.now()&&p.rounds.now().key!=='end';i++)f.run(.1);
  assert(p.rounds.now(),name+' has no end');assert(p.rounds.quit());f.run(3);assert(!p.games.busy());f.run(9);assert(!p.rounds.now()&&!q.rounds.now());f.leave(p);f.leave(q)
}
const began=Date.now();for(let n=first;n<first+runs;n++){try{play(n)}catch(e){console.error('seed '+n);throw e}if(loud)console.log('seed '+n+' '+((Date.now()-began)/1000).toFixed(0)+' s, faults '+faults.size)}
if(loud)console.log('seconds in a game: '+Object.keys(played).map(k=>k+' '+played[k].toFixed(0)).join(', '));
for(const [k,q] of faults)console.log('  · '+k+' ×'+q.n+'\n    '+q.text);
assert.equal(faults.size,0,'the flat does not bear wild hands');assert.equal(list.length,12);
console.log('PASS · wild hands in the flat: '+runs+' × '+seconds+' s, one to four players, all games at once')
