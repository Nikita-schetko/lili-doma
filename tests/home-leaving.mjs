// Leaving and coming back in the middle of the games of the flat, the sister of yard-leaving.mjs: a player goes home,
// closes the page, loads it anew, his tablet sleeps, he comes back as himself or as somebody else, in every phase of a
// round and at every thing that has a button. The others play on, nobody gets stuck, nothing stays behind.
//   node tests/home-leaving.mjs            some of each, about half a minute
//   ALL=1 node tests/home-leaving.mjs      each way at everything
//   ONLY=hide/seek/sleep/boss SEED=3       one of them, as the failure names it; SHOW=1 says what they were doing
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import * as T from 'three';
import {navigation} from '../src/navigation.js';
import {resetJump,settle,leapStep,driveScale,settleTimers} from '../src/leap.js';
import {makeHousehold,paces} from '../src/home-crew.js';
import {makeHomeGames} from '../src/home/games.js';
import {makeHomeNooks} from '../src/home-nooks.js';
import {makeHomeAntics} from '../src/home-antics.js';
import {roomAt} from '../src/world.js';
import {heroes} from '../src/yard/crew.js';
import {blocks} from './home-floor.mjs';

const nav=navigation(blocks()),{hypot,abs,PI}=Math,gap=(a,b)=>hypot(a.x-b.x,a.z-b.z),roomOf=p=>{const r=roomAt(p.x,p.z);return r?r.id:''};
let seed=31;const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);

// ---- The page in short, as in home-inplace.mjs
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
    p.rounds=p.games.rounds;if(p.house)p.antics.open(p.house)
  };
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
  };
  p.tap=()=>{const o=p.games.button();if(o)p.games.press();return o?o.id:''};
  p.count=what=>p.events.filter(e=>e.what===what).length;
  return p
}
const state=(x,z)=>{const s={mode:'chase',p:{x,y:.018,z},heading:PI,speed:0,room:'hall',activity:0,floor:.018,bark:0};resetJump(s);return s};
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
    // Gone without a word, the server does not know it yet.
    silence(p){players.splice(players.indexOf(p),1)},empty(hero){seats[heroes.indexOf(hero)]=null},forget(hero){seats[heroes.indexOf(hero)]=null;for(const q of players)q.house.seats(seats)},
    wake(p,name){seats[heroes.indexOf(p.hero)]=name;players.push(p);for(const q of players)q.house.seats(seats)},
    // `silent`: the page was shut, not a word of goodbye.
    leave(p,silent){if(silent)p.house.tell=()=>{};p.games.close();p.nooks.reset();seats[heroes.indexOf(p.hero)]=null;p.house.close();players.splice(players.indexOf(p),1);for(const q of players)q.house.seats(seats)},
    run(seconds,dt=1/30){for(let n=Math.round(seconds/dt);n--;){
      t+=dt;for(let i=0;i<mail.length;)if(mail[i].at<=t){const {to,h,m}=mail.splice(i,1)[0];if(players.includes(to))to.house.take(h,m)}else i++;
      for(const p of players)if(!p.asleep){p.house.frame(dt);p.drive(dt);check(p)}if(f.each)f.each()}}};
  return f
}
function check(p){
  for(const h of heroes){const a=p.house.body(h);for(const k of ['x','y','z','heading','pace','speed','tumble'])assert(Number.isFinite(a[k]),p.hero+' '+h+' '+k);
    if(p.house.here(h)&&p.house.crew.mine(h)&&a.floor<.05&&!a.air&&p.games.holds(a)<3)assert(nav.valid(a.x,a.z,.2),h+' stands in the furniture '+a.x.toFixed(2)+' '+a.z.toFixed(2))}
}
const put=(p,x,z,heading)=>{Object.assign(p.s.p,{x,z,y:.018});p.s.floor=.018;p.s.air=false;p.route=[];if(heading!==undefined)p.s.heading=heading};

// ---- What a child does: runs about, presses what there is, holds it a little.
const minds=new Map(),R=p=>p.rounds,key=p=>R(p).now()?R(p).now().key:'',let_=p=>p.games.grab(false);
function child(p,dt){
  let m=minds.get(p);if(!m)minds.set(p,m={t:0,press:.4+random()*.6});
  if((m.t-=dt)<=0){m.t=.5+random()*1.4;const q=p.house.body(heroes[Math.floor(random()*4)]),a=random()*6.28,d=q&&p.house.here(q.hero)?gap(q,p.s.p):0;
    p.stick=random()<.25?null:d>.5&&random()<.5?{x:(q.x-p.s.p.x)/d,z:(q.z-p.s.p.z)/d}:{x:Math.sin(a),z:Math.cos(a)}}
  if(!p.games.busy()&&!R(p).only())p.stick=null;
  if((m.press-=dt)<=0){m.press=.35+random()*.9;if(!let_(p)){const o=p.games.button();if(o&&(R(p).only()||p.games.busy()))if(!p.games.grab(true))p.games.press()}if(random()<.06)p.games.jump()}
}
const lazy=p=>{p.stick=null};
function step(f,s,mind=child){for(const p of f.players){p.mind=mind;if(mind!==child)p.stick=null}f.run(s,1/20)}

// ---- Nothing has stayed behind
const empty=o=>!o||typeof o!=='object'||Object.keys(o).every(k=>!o[k]||typeof o[k]==='object'&&empty(o[k]));
// And whoever stands in the kitchen dances as long as the loudspeaker plays.
const carries=(f,p,h)=>!!p.games.find('speaker').now()||p.games.all.some(g=>g.toss&&g.toss.items.some(o=>o.who===h))||f.players.some(q=>q.hero===h&&q.games.full());
function tidy(f,why){
  for(const p of f.players){
    const who=why+': '+p.hero;let_(p);assert.equal(R(p).now(),null,who+' still has a round, '+key(p));
    const busy=p.games.all.filter(g=>g.busy&&g.busy()).map(g=>g.name);assert(!busy.length&&!p.games.busy(),who+' is still busy: '+busy);
    assert(!p.games.only()&&!p.games.mute(),who+' is still kept from everything else');const v=p.games.all.filter(g=>g.view&&g.view()).map(g=>g.name);assert(!v.length,who+': the lens is stuck in '+v);
    for(const h of heroes){
      if(!p.house.here(h))continue;const b=p.house.body(h),has=p.games.all.filter(g=>g.has&&g.has(b)).map(g=>g.name);assert(!has.length,who+': '+h+' is still had by '+has);
      // A hat, a pie or a marble in the hands is no trace.
      if(!carries(f,p,h))assert(empty(b.fun),who+': a pose is left on '+h+' '+JSON.stringify(b.fun));for(const k of ['tilt','bank','tumble','sink'])assert(abs(b[k]||0)<.02,who+': '+h+' has '+k+' '+b[k]);
      if(p.house.crew.mine(h)&&!b.nook){const y=nav.move({x:b.x,y:b.y+.02,z:b.z},0,0,.05);assert(b.air||abs(b.y-y)<.06,who+': '+h+' hangs at '+b.y.toFixed(2)+' over '+y.toFixed(2))}
    }
    for(const q of f.players)if(q!==p){const a=p.house.body(q.hero);assert(p.house.here(q.hero),who+' does not see '+q.hero);assert(gap(a,q.s.p)<.4&&abs(a.y-q.s.p.y)<.3,who+' sees '+q.hero+' '+gap(a,q.s.p).toFixed(2)+' m away, '+(a.y-q.s.p.y).toFixed(2)+' up')}
  }
}
// Who has what in his hands, on every screen.
function holds(f){for(const p of f.players)for(const g of p.games.all)for(const k in g){const v=g[k],l=Array.isArray(v)?v:v&&typeof v==='object'?[v].concat(Object.keys(v).map(q=>v[q])):[];l.concat(...l.filter(Array.isArray)).forEach(o=>{if(o&&typeof o==='object')for(const n of ['who','h','by','holder','rider','hand'])if(heroes.indexOf(o[n])>=0)console.log('   ',p.hero,'·',g.name,k,n,o[n],JSON.stringify(o).slice(0,150))})}}
function clean(f,why){for(let i=0;;i++)try{tidy(f,why);return}catch(e){if(process.env.SHOW)console.log('  try',i,e.message.slice(0,220));if(i>8){if(process.env.SHOW)holds(f);throw e}if(i===5)for(const p of f.players){p.nooks.free();p.games.stop()}step(f,1.5,lazy)}}
function walks(f,P,why){
  const best=P.map(()=>0);
  for(let i=0;i<8&&best.some(b=>b<.4);i++){const from=P.map(p=>({x:p.s.p.x,z:p.s.p.z}));for(const p of f.players)p.mind=q=>{q.stick=P.includes(q)?{x:Math.sin(i*2.36+.4),z:Math.cos(i*2.36+.4)}:null};f.run(.6,1/20);P.forEach((p,k)=>{best[k]=Math.max(best[k],gap(from[k],p.s.p))})}
  P.forEach((p,k)=>assert(best[k]>.4,why+': '+p.hero+' cannot walk, '+best[k].toFixed(2)+' m, busy '+p.games.all.filter(g=>g.busy&&g.busy()).map(g=>g.name)+(p.nooks.busy()?' in a nook':'')));for(const p of f.players)p.stick=null
}

// ---- Everything that has a button, found once by walking about with an empty head.
const things=[];
{
  const f=flats();for(const h of heroes)f.join(h,'P'+h);step(f,1.5,lazy);
  for(const p of f.players)for(const g of p.games.all)if(g.offers&&g.name!=='rounds'){for(let i=0;i<900;i++){const x=-2.4+(i%30)*.43,z=-5.2+Math.floor(i/30)*.34;if(!nav.valid(x,z,.26))continue;put(p,x,z);
    let l=null;try{l=g.offers(p.house.body(p.hero))}catch(e){l=null}for(const o of l||[])if(gap(p.s.p,o.at)<=o.range&&(o.far||gap(p.s.p,o.at)<.9||roomOf(o.at)===roomOf(p.s.p))&&!things.some(q=>q.id===o.id&&q.hero===p.hero))things.push({game:g.name,id:o.id,hero:p.hero,x,z})}}
}
const kinds=Array.from(new Set(things.map(q=>q.game+':'+q.id))).sort(),games=['tag','hide'];

// ---- Somebody goes, and perhaps comes back
const ways=['bye','close','silent','reload','crash','slowload','other','nap','sleep','sleepaway'],roles=['boss','star','guest'];
function leaves(f,who,way,cast,why){
  const {hero}=who,name='P'+hero,free=heroes.find(h=>!cast.some(p=>p.hero===h));let back=null;
  if(way==='bye'){f.leave(who);step(f,6)}
  else if(way==='close'){f.leave(who,true);step(f,6)}
  else if(way==='silent'){f.silence(who);step(f,9);f.forget(hero);step(f,1)}
  else if(way==='reload'){f.leave(who,true);step(f,2);back=f.join(hero,name)}
  else if(way==='slowload'){f.leave(who,true);step(f,8);back=f.join(hero,name)}
  else if(way==='crash'){f.silence(who);step(f,1.6);f.empty(hero);back=f.join(hero,name)}
  else if(way==='other'){f.leave(who);step(f,1.5);back=f.join(free,name)}
  else if(way==='nap'){who.asleep=true;step(f,2.5);who.asleep=false}
  else if(way==='sleep'){who.asleep=true;step(f,15);who.asleep=false}
  else{who.asleep=true;step(f,10);f.silence(who);f.forget(hero);step(f,20);who.asleep=false;f.wake(who,name)}
  if(back){step(f,3,lazy);if(!R(back).only()&&!back.games.busy()){walks(f,[back],why+', back');for(const p of f.players)if(p!==back)assert(gap(p.house.body(back.hero),back.s.p)<1,why+': '+p.hero+' sees '+back.hero+' '+gap(p.house.body(back.hero),back.s.p).toFixed(1)+' m from where he is')}}
}
const crowd=way=>{const f=flats({lag:[.03,.25]}),four=way==='other'?heroes.slice().sort(()=>random()-.5).slice(0,3):heroes;return {f,cast:four.map(h=>f.join(h,'P'+h))}};
function scene(name,phase,way,role,n){
  const why=[name,phase,way,role].join('/');seed=1000+n;minds.clear();const {f,cast}=crowd(way);step(f,2,lazy);
  const boss=cast[Math.floor(random()*cast.length)];assert(R(boss).start(name),why+' does not begin: '+R(boss).why(name));step(f,.6,lazy);for(const p of cast)if(p!==boss)assert(R(p).join(),why+': '+p.hero+' cannot join');step(f,.8,lazy);
  for(let i=0;i<300&&key(boss)!==phase;i++){if(key(boss)!=='gather'&&i%4===3)R(boss).now().next();step(f,.7)}
  assert.equal(key(boss),phase,why+' never comes to it');step(f,phase==='gather'?.2:.3+random()*2.4);
  const g=boss.games.find(name).g,s=g&&(g.seeker||g.it||g.hunter),lead=heroes.indexOf(s)>=0?s:R(boss).now()?R(boss).now().order[0]:'',who=role==='boss'?boss:cast.find(p=>role==='star'?p.hero===lead:p!==boss&&p.hero!==lead)||cast.find(p=>p!==boss);
  leaves(f,who,way,cast,why);step(f,3);
  const live=f.players.filter(p=>R(p).now()),set=new Set(live.map(p=>R(p).now().id+' '+key(p)));if(set.size>1){step(f,2.6);const l=new Set(f.players.map(p=>R(p).now()?R(p).now().id+' '+key(p):'none'));assert(l.size===1,why+': they are in different rounds: '+[...l])}
  for(let i=0;i<60&&f.players.some(p=>R(p).now()&&key(p)!=='end');i++){for(const p of f.players)if(R(p).now()&&key(p)!=='gather'&&i>2)R(p).now().next();step(f,1)}
  for(const p of f.players){const v=R(p).view();assert(!v||key(p)==='end',why+': it never ends for '+p.hero+', '+key(p));assert(!v||Array.isArray(v.list)&&v.list.every(q=>q.title&&q.icon),why+': no kind word')}
  step(f,13,lazy);clean(f,why);walks(f,f.players,why)
}
function thing(id,hour,way,role,n){
  const why=[id,hour,way,role].join('/');seed=3000+n;minds.clear();let {f,cast}=crowd(way);const can=things.filter(q=>q.game+':'+q.id===id);
  if(!can.some(q=>cast.some(p=>p.hero===q.hero))){f.leave(cast.pop());cast.push(f.join(can[0].hero,'P'+can[0].hero))}
  step(f,2,lazy);const q=can.find(q=>cast.some(p=>p.hero===q.hero)),first=cast.find(p=>p.hero===q.hero),second=cast.filter(p=>p!==first)[Math.floor(random()*(cast.length-1))];
  put(first,q.x,q.z);step(f,.4,lazy);{const o=first.games.button();if(o&&!first.games.grab(true))first.games.press()}step(f,1.2,lazy);
  put(second,q.x,q.z);step(f,.3,lazy);{const o=second.games.button();if(o&&!second.games.grab(true))second.games.press()}
  const two=p=>p===first||p===second?child:lazy,go=s=>{for(const p of f.players)p.mind=two(p);f.run(s,1/20)};go(+hour);
  if(process.env.SHOW)console.log(why,first.hero,first.games.all.filter(g=>g.busy&&g.busy()).map(g=>g.name)+'',first.games.w.busy()?'scene':'','·',second.hero,second.games.all.filter(g=>g.busy&&g.busy()).map(g=>g.name)+'',second.games.w.busy()?'scene':'');
  leaves(f,role==='guest'?second:first,way,cast,why);step(f,4);for(const p of f.players){let_(p);p.nooks.free();p.games.stop();R(p).quit()}step(f,6,lazy);clean(f,why);walks(f,f.players,why)
}

// ---- Which of them. By default every phase and every button at least once, and every way at each game.
const steps={};{const f=flats(),a=f.join('girl','A');for(const c of R(a).cards)steps[c.name]=['gather'].concat(c.phases.map(q=>q[0]),['end'])}
assert.deepEqual(Object.keys(steps).sort(),games.slice().sort(),'a new round wants to be tried here too');
const number=q=>[q.join('')].map(s=>Array.from(s).reduce((n,c)=>(n*31+c.charCodeAt(0))%9973,+process.env.SEED||0))[0],hours=[.6,2.5,6];
function plan(part){
  const out=[],all=!!process.env.ALL,add=(...q)=>out.push(q.concat(number(q)));
  if(part==='things')kinds.forEach((id,i)=>{for(let k=0;k<(all?ways.length*2:2);k++)add(id,hours[(i+k)%3],ways[(i*3+k*7)%ways.length],k%2?'guest':'boss')});
  else if(all)for(const f of steps[part])for(const w of ways)for(const r of roles)add(part,f,w,r);
  else ways.forEach((w,i)=>add(part,steps[part][(i+(part==='hide'?1:0))%steps[part].length],w,roles[i%3]));
  return out
}
const run=q=>(steps[q[0]]?scene:thing)(...q),part=process.env.PART,only=process.env.ONLY,names=games.concat('things');
if(only){const q=only.split('/');run(q.concat(number(q)));console.log('ok',only)}
else if(part){
  const bad=[],l=plan(part);for(const q of l)try{run(q)}catch(e){bad.push(q.join('/')+'\n    '+String(e.stack||e).split('\n').slice(0,5).join('\n    '))}
  console.log(part+': '+(l.length-bad.length)+' of '+l.length);for(const b of bad)console.log('  FAIL '+b);process.exitCode=bad.length?1:0
}else{
  const file=fileURLToPath(import.meta.url),wait=names.slice(),said=[];let broken=0;
  const work=async()=>{for(;;){const g=wait.shift();if(!g)return;await new Promise(done=>{const c=spawn(process.execPath,[file],{env:Object.assign({},process.env,{PART:g}),stdio:['ignore','pipe','inherit']});let text='';c.stdout.on('data',d=>text+=d);c.on('close',code=>{if(code)broken++;said.push(text.trim());done()})})}};
  await Promise.all(Array.from({length:+process.env.JOBS||2},work));
  if(broken){console.log(said.join('\n'));process.exit(1)}
  console.log('PASS · кто ушёл и вернулся посреди игры дома: '+said.join('; ')+', кнопок '+kinds.length)
}
