// The storm in the flat: four players at home in Node, and the line of ONE of them hangs, breaks, comes late, in a heap or
// in the wrong order while a round goes on or while they sit at the cinema, on the top bunk, at the shelf. Afterwards nobody
// may be stuck. The bad weather is in storm.mjs, the same as in yard-storm.mjs. No page and no network.
// GAME=cinema WEATHER=dead60 VICTIM=dog only those, ALL=1 everything (long), SEED=5 other dice, LOG=1, KEEP=1 lists all faults.
import assert from 'node:assert/strict';
import {navigation} from '../src/navigation.js';
import {resetJump,settle,leapStep,driveScale,settleTimers,prepareJump} from '../src/leap.js';
import {makeHousehold,mats,paces} from '../src/home-crew.js';
import {makeHomeGames,list} from '../src/home/games.js';
import {roomAt} from '../src/world.js';
import {blocks} from './home-floor.mjs';
import {stormy,weathers,heroes,roll} from './storm.mjs';

const {env}=process,nav=navigation(blocks()),{hypot,sin,cos,abs,PI}=Math,gap=(a,b)=>hypot(a.x-b.x,a.z-b.z),roomOf=p=>{const r=roomAt(p.x,p.z);return r?r.id:''};
let seed=1;const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);roll(random);

// ---- The page in short, see home-games.mjs: the state, the host, the stick.
function person(s){
  const p={s,route:[],stick:null,log:[]},h=()=>p.house;
  const host={me:()=>h().hero,body:q=>h().here(q)?h().body(q):null,nav,here:q=>h().here(q),live:q=>q===h().hero||h().crew.here(q),mine:q=>q===h().hero||h().crew.mine(q),
    other:()=>false,free:()=>true,room:()=>roomOf(s.p),roomOf,go(q){p.route=nav.path(s.p,[q]).concat([{x:q.x,z:q.z}])},halt(){p.route=[];s.speed=0},film:()=>false};
  p.play=()=>{p.games=makeHomeGames({host,random,emit:d=>p.log.push(d),tell:(...v)=>{assert(v.length<=9&&v.every(Number.isFinite),'told: '+v);h().tell('game',...v)}});s.games={holds:p.games.holds,fit:p.games.fit};p.rounds=p.games.rounds};
  p.drive=dt=>{
    const cat=/cat|red/.test(h().hero),q=p.stick;settleTimers(s,dt);
    for(let k=0;k<2;k++){
      const a=q?-q.x:0,f=q?-q.z:0;p.games.tick(dt/2,{x:q?q.x:0,z:q?q.z:0,a,f});
      if(p.games.steer(a,f,dt/2)){p.route=[];continue}
      if(q){p.route=[];p.games.call()}
      while(p.route.length&&gap(p.route[0],s.p)<.03)p.route.shift();
      let v=q;if(!v&&p.route.length){const b=p.route[0],d=gap(b,s.p);v={x:(b.x-s.p.x)/d,z:(b.z-s.p.z)/d}}
      const x=v?v.x:0,z=v?v.z:0,n=Math.min(1,hypot(x,z)),ox=s.p.x,oz=s.p.z;s.speed=n;if(n>.015)s.heading=Math.atan2(x,z);
      leapStep(s,s.p,dt/2,cat);const w=dt/2*driveScale(s,cat)*paces[h().hero]*p.games.speed();s.floor=nav.move(s.p,x*w,z*w);settle(s,s.p);
      if(hypot(s.p.x-ox,s.p.z-oz)<2e-5&&!s.air)s.speed=0
    }
  };
  return p
}
function flats(){
  let t=50;const lag=[.03,.16],y={players:[],seats:[null,null,null,null],mail:[],get t(){return t},
    carry(p,q,h,m){const at=Math.max(q.last||0,t+lag[0]+random()*(lag[1]-lag[0]));q.last=at;y.mail.push({at,to:q,h,m})},
    sit(q){q.house.seats(y.seats)},
    join(hero,name){
      const i=heroes.indexOf(hero),s={mode:'chase',p:{x:0,y:.018,z:2.5},heading:PI,speed:0,room:'hall',activity:0,floor:.018};resetJump(s);y.seats[i]=name;const p=person(s);p.hero=hero;p.name=name;
      const send=m=>{const text=JSON.stringify({t:'m',...m});assert(text.length<1000,text);for(const q of y.players)if(q!==p)y.carry(p,q,i,JSON.parse(text));return true};
      p.house=makeHousehold({s,nav,hero,seats:y.seats,send,random,now:()=>t,held:a=>p.games?p.games.holds(a):0,emit:(n,d)=>{if(n==='come'&&p.games)p.games.greet(d.hero)},hear:(h,n,v)=>{if(n==='game')p.games.hear(h,v)}});
      Object.assign(s.p,{x:p.house.start.x,z:p.house.start.z});p.play();y.players.push(p);for(const q of y.players)q.house.seats(y.seats);return p
    },
    run(seconds,hands,dt=.05){for(let n=Math.round(seconds/dt);n-->0;){
      t+=dt;for(let i=0;i<y.mail.length;)if(y.mail[i].at<=t){const {to,h,m}=y.mail.splice(i,1)[0];to.house.take(h,m)}else i++;
      for(const p of y.players){p.stick=hands?hands(p):null;p.house.frame(dt);p.drive(dt);for(const h of heroes){const a=p.house.body(h);for(const k of ['x','y','z','heading','pace','speed'])assert(Number.isFinite(a[k]),p.hero+' '+h+' '+k)}}
    }}};
  return y
}
const G=(p,name)=>p.games.find(name),own=p=>p.house.body(p.hero),put=(p,x,z)=>{Object.assign(p.s.p,{x,z,y:.018});p.s.floor=.018;p.s.air=false;p.route=[]};
const until=(y,f,most,hands)=>{for(let t=0;t<most;t+=.1){if(f())return true;y.run(.1,hands)}return !!f()};

// ---- The games: the rounds by themselves, all others by their cards in the window.
const scenes={};
{const y=flats(),[a]=[y.join('girl','A'),y.join('dog','B'),y.join('cat','C'),y.join('red','D')];y.run(2);for(const c of a.rounds.cards)scenes[c.name]={round:true,long:14+c.phases.reduce((n,q)=>n+q[1],0)+7};
  for(const p of y.players)for(const c of p.games.menu())if(!/^round/.test(c.id)){const g=list.map(q=>q[0]).find(n=>c.id.indexOf(n)===0)||c.id;(scenes[g]=scenes[g]||{cards:[]}).cards.push(c.id)}}

function clean(y){
  const bad=[];
  for(const p of y.players){
    const g=p.games,say=t=>bad.push(p.hero+' '+t),r=p.rounds.now();
    if(r)say('is still in the round '+r.name+' '+r.key);if(g.busy())say('is busy with '+g.all.filter(q=>q.busy&&q.busy()).map(q=>q.name));
    if(g.holds(own(p)))say('is held by a game');
    for(const k of ['view','gauge'])if(g[k]())say('has a '+k+' left: '+JSON.stringify(g[k]()).slice(0,90));if(g.full())say('has something in his hands');
    for(const h of heroes){
      if(!p.house.here(h))continue;const b=p.house.body(h);if(g.secret(b))say('does not see '+h+': hidden');
      for(const k of ['tilt','bank','tumble','sink'])if(abs(b[k]||0)>.05)say(`sees ${h} with ${k}=${b[k].toFixed(2)}`);
      if(!b.air){const q={x:b.x,y:b.y+.02,z:b.z},f=nav.move(q,0,0);if(b.y-Math.max(.018,f)>.12)say(`sees ${h} in the air, ${b.y.toFixed(2)} m at ${b.x.toFixed(1)} ${b.z.toFixed(1)}`)}
      if((h===p.hero||p.house.crew.mine(h))&&b.y<.05&&!nav.valid(b.x,b.z,.2))say(`has ${h} inside something at ${b.x.toFixed(1)} ${b.z.toFixed(1)}`)
    }
    for(const q of y.players)if(q!==p){if(!p.house.here(q.hero)){say('does not see '+q.hero+' at all');continue}const d=gap(p.house.body(q.hero),own(q));if(d>.9)say(`sees ${q.hero} ${d.toFixed(1)} m beside his place`)}
  }
  return bad
}
function walks(y){
  const L=y.players,from=L.map(p=>({x:own(p).x,z:own(p).z,far:0}));
  // Behind the desk in the nursery one gets out only as one has got in, with a leap.
  for(let i=0;i<16;i++){if(i>7)L.forEach((p,k)=>{if(from[k].far<=.5)prepareJump(p.s,/cat|red/.test(p.hero))});y.run(.9,p=>{const f=from[L.indexOf(p)];f.far=Math.max(f.far,gap(own(p),f));return f.far>.7?null:{x:sin(i*PI/4*3),z:cos(i*PI/4*3)}})}
  return L.filter((p,k)=>from[k].far<=.5).map(p=>p.hero+' cannot walk at '+own(p).x.toFixed(1)+' '+own(p).z.toFixed(1)+' '+p.games.all.filter(q=>q.busy&&q.busy()).map(q=>q.name))
}
let storms=0,played=0;
function play(id,weather,victim,dice){
  const sc=scenes[id],w=weathers[weather],why=`${id}, ${victim}: ${weather}, dice ${dice}`,bad=[],t0=Date.now();seed=dice*7919+id.length*31;
  const y=stormy(flats()),P=heroes.map((h,i)=>y.join(h,'ABCD'[i])),him=P[heroes.indexOf(victim)];y.run(2);
  for(const p of P)p.hand={x:0,z:0,t:0,tap:random()*2,up:0};
  let still=false,first=0;
  const hands=dt=>{for(const p of P){
    const h=p.hand;if((h.t-=dt)<=0){const a=random()*2*PI,k=random()<(sc.round?.3:.8)?0:1;h.x=sin(a)*k;h.z=cos(a)*k;h.t=.4+random()*1.6}
    if(h.up&&(h.up-=dt)<=0){h.up=0;p.games.grab(false)}
    if(!still&&(h.tap-=dt)<=0){h.tap=.6+random()*2;const a=p.games.action();if(a&&(a.id.indexOf(id)===0||p.games.busy()||sc.round&&p.rounds.only()===id)&&!(/off|down|Слез/.test(a.id+a.label)&&random()<.8)){if(a.hold){p.games.button();if(p.games.grab(true))h.up=.2+random()*.8}else p.games.use()}else if(random()<.1)p.games.jump()}
  }},input=p=>p.hand.x||p.hand.z?p.hand:null,dt=.1,go=(s,f)=>{for(let t=0;t<s;t+=dt){if(f&&f(t))return t;hands(dt);y.watch();y.run(dt,input)}return -1};
  if(sc.round){
    const c=P[dice%4];if(!c.rounds.start(id))return [why+': cannot begin, '+c.rounds.why(id)];y.run(1);for(const p of P)if(p.rounds.open())p.rounds.join();
    first=c.rounds.now().id;if(!until(y,()=>P.every(p=>p.rounds.now()&&p.rounds.now().at>0),18))bad.push(why+': it does not begin for all')
  }else{
    P.forEach((p,i)=>{const l=p.games.menu().filter(c=>sc.cards.includes(c.id)&&!c.off),c=l[(dice+i)%Math.max(1,l.length)];if(!c)return;if(c.at){for(let k=0;k<20;k++){const a=i*PI/2+k*.8,x=c.at.x+sin(a)*(.3+k*.04),z=c.at.z+cos(a)*(.3+k*.04);if(nav.valid(x,z,.26)){put(p,x,z);break}}y.run(.3);if(c.then)c.then()}else if(c.go)c.go();y.run(.6)});y.run(2)
  }
  go(sc.round?random()*Math.min(40,sc.long*.4):1+random()*6);const amid=P.filter(p=>p.games.busy()||p.rounds.only()===id).length;w.go(y,him);go(w.last,t=>{if(w.tick)w.tick(y,him,t);return false});y.heal(him);y.set(him,'');go(9.5);
  if(sc.round){
    const now=()=>P.map(p=>p.rounds.now()),says=()=>P.map((p,i)=>{const r=p.rounds.now();return p.hero+': '+(r?`${r.key} ${r.t.toFixed(1)} boss ${r.host} [${r.players()}]`:'none')}).join(' | '),l=now(),on=l.filter(Boolean),others=l.filter((r,i)=>P[i]!==him),mine=him.rounds.now(),edge=r=>r.left<1.5||r.t<1.5;
    if(env.LOG)console.log('  ',why,says());
    if(others.some(Boolean)&&!others.every(Boolean)&&others.some(r=>r&&r.key!=='end'))bad.push(why+': some of those who stayed are out of it: '+says());
    if(on.length&&!on.every(edge)){for(const [f,t] of [[r=>r.id,'two rounds'],[r=>r.host,'more than one boss'],[r=>r.key,'not in the same phase']])if(new Set(on.map(f)).size>1)bad.push(why+': '+t+': '+says());
      if(!mine&&others.every(r=>r&&r.in(him.hero)&&r.key!=='end'))bad.push(why+': the others think he plays: '+says())}
    // Somebody may have begun a new one meanwhile, that is no fault.
    if(go(sc.long+30,()=>P.every(p=>!p.rounds.now()||p.rounds.now().id!==first))<0)bad.push(why+': it does not end: '+says())
  }
  still=true;for(const p of P){p.rounds.quit();if(p.hand.up){p.hand.up=0;p.games.grab(false)}p.hand.x=p.hand.z=0}
  // Each gets off as a child does: the button, the arrow, and in the end the menu.
  for(let k=0;k<8&&P.some(p=>p.games.busy());k++){for(const p of P)if(p.games.busy()&&!p.games.jump()){const a=p.games.action();if(a&&!a.hold)p.games.use()}y.run(1.6)}
  for(const p of P)p.games.stop();y.run(11);for(const p of P)p.games.stop();
  // As long as a film runs in the dark whoever stands there looks at it. So they go out into the hall.
  if(id==='cinema')for(const p of P){const [x,z]=mats[p.hero];put(p,x,z)}
  y.run(2.5);
  for(const t of clean(y))bad.push(why+': afterwards '+t);for(const t of walks(y))bad.push(why+': '+t);
  storms++;played+=y.t-50;if(env.LOG)console.log(bad.length?'BAD':'ok ',why,((Date.now()-t0)/1000).toFixed(1)+' s of',(y.t-50).toFixed(0),'playing '+amid);return bad
}
const pick=(v,all)=>v?v.split(',').filter(n=>all.includes(n)):all,ids=pick(env.GAME,Object.keys(scenes)),names=pick(env.WEATHER,Object.keys(weathers).filter(n=>env.ALL||!weathers[n].rare||env.WEATHER)),base=+env.SEED||0,plan=[],faults=[],began=Date.now();
if(env.LOG)console.log(JSON.stringify(scenes));
if(env.ALL||env.GAME||env.WEATHER||env.VICTIM)for(const id of ids)for(const w of names)for(const v of env.VICTIM?env.VICTIM.split(','):env.ALL?heroes:[heroes[(ids.indexOf(id)+names.indexOf(w)+base)%4]])plan.push([id,w,v,base+plan.length%7]);
else ids.forEach((id,i)=>{for(let k=0;k<(scenes[id].round?3:2);k++)plan.push([id,names[(i*3+k*4+base)%names.length],heroes[(i+k*2+base)%4],base+i+k])});
for(const q of plan){let bad;try{bad=play(...q)}catch(e){bad=[q.join()+': '+(e.stack||e).split('\n').slice(0,4).join(' / ')]}faults.push(...bad);if(bad.length&&!env.KEEP)break}
for(const t of faults)console.log('FAULT',t);
console.log(`home storm: ${storms} storms in ${ids.length} games, ${(played/60).toFixed(0)} minutes of play in ${((Date.now()-began)/1000).toFixed(0)} s, faults ${faults.length}`);
assert(!faults.length,faults.length+' faults')
