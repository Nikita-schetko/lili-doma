// «Санки» in Node: Lili in her harness, the job of two (she runs, the girl keeps the balance), the lap over
// the pavements and the hill, snowballs, the closed road, one to four players, a good and a bad line,
// leaving in the middle. No page and no network, see yard-post.mjs.
import assert from 'node:assert/strict';
import {post,nav,gap,reseed} from './yard-post.mjs';
import {list} from '../src/yard/games.js';
import {sleighMedals} from '../src/yard/play/sleigh.js';
import * as S from '../src/yard/play/sleigh-run.js';
import * as F from '../src/yard/play/sleigh-films.js';
import * as W from '../src/yard/play/sleigh-lap.js';
import {freely} from '../src/tickets.js';
import {amateur} from '../src/pro.js';

const heroes=['girl','dog','cat','red'],stay={x:0,z:0},{sin,cos,abs,hypot,PI,sign,min,max}=Math;
const rnd=(()=>{let s=1791;return ()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296)})();
const G=p=>p.walk.games.find('sleigh'),own=p=>p.walk.lead(),slot=(p,h)=>p.walk[h==='red'||h==='cat'?h===(p.walk.skin||'cat')?'tom':'mate':h];
const body=(p,h)=>h==='girl'?p.walk.girl:h==='dog'?p.walk.dog:h===(p.walk.skin||'cat')?p.walk.cat:p.walk.mate;
const events=(p,what)=>p.log.filter(q=>q[0]==='game'&&q[1].game==='sleigh'&&(!what||q[1].what===what)).map(q=>q[1]);
const say=t=>console.log('ok',t);
function until(y,f,most,input){for(let t=0;t<most;t+=.1){if(f())return t;y.run(.1,input)}return -1}
// Everybody round the sledge, on every screen at the same place.
const spots={girl:[1.3,.2],dog:[1.6,1.5],cat:[-.4,-1.9],red:[1.2,-1.5]};
function gather(y){
  y.players.forEach(p=>{const T=G(p).run.team;Object.assign(T,{x:S.home.x,z:S.home.z,h:S.home.h});p.walk.stop();
    for(const h of heroes){const b=body(p,h);if(b)Object.assign(b,{x:T.x+spots[h][0],z:T.z+spots[h][1],y:.018,floor:.018,heading:0,goal:null,way:[]})}});y.run(.6)
}
function call(p,most=20){const a=p.walk.action();assert(a&&/^sleigh/.test(a.id),p.hero+' is not offered the sledge: '+(a&&a.id));assert(a.tap(),'the button does nothing');return a.label}
// After everything: on the ground, in a free place, nothing left of a pose.
function grounded(p,why){
  for(const h of heroes){
    const b=body(p,h);if(!b||p.walk.away(b)||(h==='cat'||h==='red')&&!(slot(p,h)&&slot(p,h).out))continue;if(b.perch)continue;
    assert(abs(b.y-.018)<.03||b.air,`${why}: ${h} hangs at ${b.y}`);
    {const T=G(p).run.team,n=sin(T.h),c=cos(T.h),x=b.x-T.x,z=b.z-T.z,k=Math.max(-.62,Math.min(.74,x*n+z*c)),d=hypot(x-n*k,z-c*k);assert(d>.3||b.air,`${why}: ${h} stands in the middle of the sledge, ${d.toFixed(2)}`)}
   assert(nav.valid(b.x,b.z,.15),`${why}: ${h} stands in something ${b.x.toFixed(1)} ${b.z.toFixed(1)}`)
  }
  for(const h of heroes){const b=body(p,h);if(!b)continue;assert(!b.fun||!b.fun.sleigh,`${why}: ${h} still sits`);assert(!b.sleigh&&!b.tilt&&!b.bank&&!b.tumble&&!b.sink,`${why}: ${h} is askew`);assert(!b.fx||!b.fx.sleigh,`${why}: ${h} keeps the snow`)}
  assert(!G(p).run.on&&!G(p).my.on,`${why}: the ride goes on`);assert(!p.walk.roams,`${why}: the camera stays free`);assert(!G(p).view()&&!G(p).gauge(),`${why}: camera or scale are left`)
}
const fine=(p,why)=>{const g=G(p),T=g.run.team;for(const k in T)assert(typeof T[k]!=='number'||Number.isFinite(T[k]),`${why}: ${k}=${T[k]}`);
  if(!g.run.on)return;assert(g.run.tip||nav.valid(T.x,T.z,.1),`${why}: the sledge is in something ${T.x.toFixed(1)} ${T.z.toFixed(1)}`);const d=body(p,'dog');if(g.run.acts.dog&&g.run.acts.dog.stage==='on'&&!g.run.tip&&!p.walk.away(d))assert(gap(d,S.kerb({x:d.x,z:d.z}))<.4,`${why}: Lili is on the road ${d.x.toFixed(1)} ${d.z.toFixed(1)}`);assert(T.y>=0&&T.y<1.6,`${why}: it flies ${T.y}`);
  for(const h of heroes){const a=g.run.acts[h],b=body(p,h);if(!a||a.stage==='go')continue;assert(Number.isFinite(b.x+b.z+b.y+b.heading+(b.bank||0)+(b.tilt||0)),`${why}: ${h}`);
    if(b.fun)for(const k in b.fun)assert(typeof b.fun[k]!=='number'||Number.isFinite(b.fun[k])&&abs(b.fun[k])<8,`${why}: ${h} ${k}=${b.fun[k]}`)}};

// ---- The way: the porch, the humps, the heaps are free and stay inside the fence
assert(list.some(g=>g[0]==='sleigh'));
assert(nav.valid(S.home.x,S.home.z,.4)&&S.inside(S.home.x,S.home.z),'its own place is not free');assert(S.open(nav,S.home.x,S.home.z,0,14)>12,'no straight way before it');
for(const q of S.humps){assert(nav.valid(q.x,q.z,.6),`a hump at ${q.x} ${q.z} is in something`);for(const k of [-2.5,-1.2,1.2,2.5])assert(nav.valid(q.x+sin(q.h)*k,q.z+cos(q.h)*k,.35),`no way to the hump at ${q.x} ${q.z}`)}
for(const q of S.heaps)assert(nav.valid(q.x,q.z,.4)&&S.inside(q.x,q.z),`a heap at ${q.x} ${q.z}`);
assert.equal(new Set(sleighMedals.map(m=>m.id)).size,sleighMedals.length);assert(sleighMedals.length<=4&&sleighMedals.every(m=>m.name&&m.hint&&!/-icon/.test(m.icon)));
for(const q of W.golds.concat(W.marks))assert(nav.valid(q.x,q.z,.4)&&S.inside(q.x,q.z),`a gate or a medal at ${q.x} ${q.z}`);assert(W.marks.length===8&&W.golds.length===8);
for(const q of W.men)assert(nav.valid(q.x,q.z,.25),`a snowman at ${q.x} ${q.z}`);
for(let i=0;i<W.N;i++){const a=W.way[i],b=W.way[(i+1)%W.N],l=gap(a,b);for(let d=0;d<l;d+=.1){const x=a.x+(b.x-a.x)*d/l,z=a.z+(b.z-a.z)*d/l;assert(nav.valid(x,z,.42)&&S.inside(x,z),`the lap is blocked at ${x.toFixed(1)} ${z.toFixed(1)}`)}}
say(`the way round, ${W.long.toFixed(0)} m, the humps, the heaps and the medals`);

// ---- The forces, on an empty plain. Full speed and a full bend: out she flies after a second. Leaning
// the right way she stays, clinging alone helps for two seconds, at a trot nobody ever falls.
{
  const plain={valid:()=>true,move(p,dx,dz){p.x+=dx;p.z+=dz;return 0}};
  function bend(top,mode){
    const R=S.makeTeam({x:0,z:20,h:PI}),L={x:0,z:18,heading:PI};R.gear=1;let lean=0,grip=1,most=0;
    for(let t=0;t<9;t+=1/60){
      const dt=1/60,on=t>4,h=on?L.heading+1.5:PI;if(!on)L.heading=PI;S.pull(R,L,{x:sin(h),z:cos(h),k:1},dt,plain);R.v=min(R.v,top);S.slide(R,L,dt,plain);
      const w=abs(R.load)>.15?(mode==='lean'?-1:mode==='wrong'?1:0)*sign(R.load):0;lean+=max(-dt*5,min(dt*5,w-lean));const c=mode==='cling'&&on&&grip>0;grip=S.tire(grip,c,dt);
      const s=S.sway(R,lean,c?1:0,dt);if(on)most=max(most,abs(R.bal));if(s)return t-4
    }
    return 99
  }
  const none=bend(5.2,''),wrong=bend(5.2,'wrong'),cling=bend(5.2,'cling');
  assert(none>.8&&none<1.4,'full speed, full bend, nobody does anything: '+none);assert(wrong<none,'the wrong side is no better: '+wrong);assert(bend(5.2,'lean')>8,'leaning does not hold her');assert(cling>1.9&&cling<4,'clinging alone: '+cling);assert(bend(2.4,'')>8&&bend(3.0,'')>8,'she falls at a trot');
  say(`the forces: out after ${none.toFixed(2)} s, ${wrong.toFixed(2)} s on the wrong side, ${cling.toFixed(1)} s for whoever only clings, never for whoever leans`)
}

// ---- The falls on their own: wherever it happens nobody lands in anything, nobody jumps from one picture to the next
{
  let films=0;const o=F.pose();
  for(let i=0;i<420;i++){
    let x,z;do{x=-30+rnd()*64;z=-31+rnd()*78}while(!nav.valid(x,z,.33)||!S.inside(x,z));
    const crew=heroes.filter((h,k)=>(i%15+1)>>k&1);if(!crew.some(h=>h!=='dog'))continue;films++;
    const h=rnd()*6.28,T=Object.assign(S.makeTeam(),{x,z,h,bal:1}),run={team:T,acts:{},lean:0,leans:{}};for(const q of crew)run.acts[q]={stage:'on',t:1};
    const tip=run.tip={t:0,side:i&1?1:-1,kind:i%3,x,z,h,v:1.6+rnd()*4,lean:.4,from:{}};F.plan(tip,nav);S.rest(T);
    const L={x:x+sin(h)*1.9,z:z+cos(h)*1.9};for(const q of crew){if(q==='dog'){tip.from.dog={...L,y:0,h,slip:0};continue}F.ride(run,q,F.fresh(o),0);tip.from[q]={x:o.x,z:o.z,y:o.y,h:o.h,slip:0}}
    const last={};
    for(;tip.t<F.LAST;tip.t+=1/30){F.wreck(tip,T);assert(abs(tip.over)<1.8);
      for(const q of crew){F.tipped(run,q,o,tip.t);for(const k of ['x','y','z','h','tilt','bank','tumble','sink'])assert(Number.isFinite(o[k]),`${q}: ${k}`);assert(o.y>=0&&o.y<1.6,`${q} at ${o.y}`);
        const l=last[q];if(l)assert(hypot(o.x-l[0],o.z-l[1],o.y-l[2])<.52,`fall ${i%3} of ${crew}: ${q} jumps ${hypot(o.x-l[0],o.z-l[1],o.y-l[2]).toFixed(2)} at ${tip.t.toFixed(2)}`);last[q]=[o.x,o.z,o.y]}}
    if(crew.includes('girl'))assert(nav.valid(tip.girl.x,tip.girl.z,.15),`she lands in something ${x.toFixed(1)} ${z.toFixed(1)}`);
    const cues=F.score(run);assert(cues.every((c,n)=>c[0]<F.LAST&&(!n||c[0]>=cues[n-1][0])))
  }
  say(films+' falls')
}

// ---- One who rides: `skill` leans, clings, both or nothing. For whoever sits behind Lili.
function rider(p,skill){
  const g=G(p),T=g.run.team;return ()=>{
    const a=p.walk.action();if(a&&a.hold&&/lean/.test(a.id)&&/hold|both/.test(skill)){if(abs(T.bal)>.5&&g.my.grip>.3&&!g.my.held)a.hold.down();else if(g.my.held&&abs(T.bal)<.25)a.hold.up()}
    const k=/lean|both/.test(skill)&&abs(T.bal)>.12?sign(T.bal):0;return k?{x:-cos(T.h)*k,z:sin(T.h)*k,a:k}:stay}
}
// Lili's own player: along the way, at full speed, or slowly before a bend.
function runner(p,careful){
  let w=-1,n=-1;const g=G(p);return ()=>{const d=p.walk.dog,m=g.run.lap.n%8;if(m!==n){n=m;w=W.find(d,m)}if(gap(d,W.way[w])<1.9&&w!==W.marks[m].i)w=(w+1)%W.N;const q=W.ahead(d,w,2),x=q.x-d.x,z=q.z-d.z,l=hypot(x,z)||1,k=careful&&gap(d,W.way[w])<3.4?.62:1;return {x:x/l*k,z:z/l*k}}
}
const press=(p,re)=>{const b=p.walk.action();if(b&&re.test(b.label)&&b.tap){b.tap();return true}return false};

// ---- Alone, as each of them
for(const hero of ['girl','dog','cat','red']){
  reseed(77);const y=post({season:'winter'}),p=y.join(hero,'A'),w=p.walk,g=G(p);y.run(.8);gather(y);
  assert.equal(call(p),'Запрягай!');const got=until(y,()=>g.run.acts.dog&&g.run.acts.dog.stage==='on'&&(hero==='dog'?g.run.acts.girl&&g.run.acts.girl.stage==='on':g.run.acts[hero].stage==='on'),9);assert(got>=0,hero+': nobody gets on '+JSON.stringify(g.run.acts));
  y.run(.6);assert(g.view(),'no camera');assert(/^Поехали/.test(w.action().label),hero+': '+w.action().label);assert(!w.antics.button()||w.antics.button().id!=='sleigh-ball','a snowball before it goes');
  // She waits until somebody says so. Then off it goes, quicker and quicker, straight up the drive.
  y.run(1);const slow=g.run.team.v;let most=0,back=9;y.each=()=>{fine(p,hero);most=max(most,g.run.team.v);if(g.run.team.v>1&&!g.run.tip)back=min(back,gap(w.dog,g.run.team))};
  assert(press(p,/Поехали/));const thumb=hero==='dog'?runner(p):()=>({x:sin(g.run.team.h),z:cos(g.run.team.h),a:0});
  y.run(1.2,thumb);const mid=g.run.team.v;y.run(2.4,thumb);assert(slow<.3&&mid>1.4&&most>mid+1.2,`${hero}: no swing ${slow} ${mid} ${most}`);assert(back>1&&gap(w.dog,g.run.team)<2.5,`${hero}: the rope ${back}`);
  for(const h of heroes)if(h!=='dog'&&g.run.acts[h]&&g.run.acts[h].stage==='on')assert(gap(body(p,h),g.run.team)<1.0,`${h} is not on the sledge`);
  assert(events(p,'bells').length>5,'no bells');assert(g.gauge()&&g.gauge().hot.length===2,'no scale');assert.equal(w.action().label,hero==='dog'?'Тпру!':'Держись!');
  // The pink button is a snowball now, for Lili it is the girl who throws.
  const pink=w.antics.button();assert(pink&&/^sleigh/.test(pink.id),hero+' has no snowball');assert(w.antics.press());assert(events(p,'toss').length>=1,'no ball');
  // Nobody cares for the balance: over it goes, and on it goes again by itself.
  const zig=()=>({x:Math.floor(y.t/2.2)%2?1:-1,z:Math.floor(y.t/3.1)%2?1:-1});
  const fell=until(y,()=>g.run.tip,70,hero==='dog'?zig:()=>({x:0,z:0,a:0}));assert(fell>=0,hero+' never falls');assert.equal(w.action().label,'Ещё!');assert(!g.gauge()&&!g.pink());
  assert(until(y,()=>!g.run.tip,5)>=0,'the fall does not end');y.run(.2);assert(g.run.on&&g.run.acts.dog.stage==='on'&&g.my.on,'nobody goes on after a fall');assert(!g.run.lap.clean,'the lap is still clean');
  // Every noise of the fall reaches the part that plays it.
  assert(events(p,'film').some(d=>d.cue==='over'));
  // «Тпру!»: Lili's player holds the button, the others pull the stick back.
  y.run(1.5,thumb);if(g.run.tip)y.run(3.4);
  if(hero==='dog'){const b=w.action();assert(b.hold,b.label);b.hold.down();y.run(1.2,thumb);assert(g.run.team.v<.3,'she does not brake '+g.run.team.v);assert.equal(w.action().label,'Тпру!');b.hold.up()}
  else assert(until(y,()=>g.run.team.v<.3&&!g.run.rolls,5,()=>({x:-sin(g.run.team.h),z:-cos(g.run.team.h),a:0}))>=0,hero+': she does not stop');
  assert(until(y,()=>/Приехали/.test((w.action()||{}).label),4)>=0,'no way off');w.action().tap();y.run(1.2);y.each=null;grounded(p,hero+' after');
  assert(gap(own(p),g.run.team)<4,'too far off');
  // The sledge stands in the way like a bench, and it can be had again.
  assert.equal(g.lumps().length,2);y.run(1);say(`alone as ${hero}: up to ${most.toFixed(1)} m/s, first fall after ${fell.toFixed(0)} s`)
}

// ---- The whole lap. Who only sits there falls again and again, leaning or clinging is much better, both
// together is a clean lap, a medal, and the star is open.
function lap(hero,skill,seed,{pro=false,laps=1}={}){
  reseed(seed);const y=post({season:'winter'}),p=y.join(hero,'A'),g=G(p);y.run(.8);gather(y);if(pro)g.callPro();else call(p);y.run(1.2);
  let falls=0,was=null,high=0,cues=0;const thumb=hero==='dog'?runner(p,skill==='careful'):rider(p,skill);
  y.each=()=>{fine(p,`${hero} ${skill}`);if(g.run.tip&&!was)falls++;was=g.run.tip;high=max(high,g.run.team.y)};
  const t0=y.t;assert(until(y,()=>{press(p,/Поехали|Съехать|Ещё круг/);return g.run.lap.laps>=laps},240,thumb)>=0,`${hero} ${skill} ${seed}: the lap never ends, gate ${g.run.lap.n} at ${g.run.team.x.toFixed(1)} ${g.run.team.z.toFixed(1)}`);y.each=null;
  const end=events(p,'lap');return {y,p,g,falls,high,end:end[end.length-1],t:y.t-t0,won:events(p,'medal').map(d=>d.id),men:events(p,'man').length}
}
{
  const sum={};for(const skill of ['none','lean','hold','both']){sum[skill]=0;for(const seed of [1,2,3])sum[skill]+=lap('girl',skill,seed).falls}
  assert(sum.none>=9,'too easy: '+sum.none);assert(sum.none<24,'nobody can ride like that: '+sum.none);assert(sum.lean*2<sum.none&&sum.hold*2<sum.none,`it does not help: ${JSON.stringify(sum)}`);assert(sum.both<=1,'even the best one falls: '+sum.both);
  const wild=lap('dog','full',1),good=lap('dog','careful',1);assert(wild.falls>=2,'Lili may run as she likes: '+wild.falls);assert(good.falls<wild.falls,`careful running does not help ${good.falls} ${wild.falls}`);
  assert(good.men>2,'no snowman was in the way');
  say(`three laps with the girl: ${sum.none} falls when she only sits, ${sum.lean} leaning, ${sum.hold} clinging, ${sum.both} with both; one with Lili: ${wild.falls} at full speed, ${good.falls} when she takes care`)
}
{
  const granted=[],times=[],was={grant:amateur.grant,record:amateur.record,open:amateur.open};Object.assign(amateur,{grant:id=>granted.push(id),record:(id,t)=>times.push(t),open:()=>granted.length>0});
  const shut=G(post({season:'winter'}).join('girl','A')).menu().find(c=>c.pro);assert(shut&&/круг/.test(shut.off)&&shut.ticket==='pro','the star is open from the beginning');
  let q=null;for(const seed of [3,4,5,6]){q=lap('girl','both',seed);if(q.end.clean)break}
  assert(q.end.clean&&q.won.includes('sleigh-long')&&granted.includes('sleigh'),'a clean lap opens nothing');assert(q.high>.5,'no flight on the hill');
  // Home again: she stops at the door and asks for more.
  const w=q.p.walk;assert(until(q.y,()=>w.action()&&w.action().label==='Ещё круг!',4)>=0,'nobody asks for more: '+(w.action()&&w.action().label));q.y.run(12);assert.equal(w.action().label,'Приехали!');w.action().tap();q.y.run(1.5);grounded(q.p,'after the lap');
  let gold=null;for(const seed of [1,3,4,5]){gold=lap('girl','both',seed,{pro:true});if(gold.end.gold)break}
  assert(gold.end.gold&&gold.won.includes('sleigh-gold')&&times.length,'nobody ever wins the gold: '+JSON.stringify(gold.end));const lazy=lap('girl','none',2,{pro:true});assert(!lazy.end.gold);
  Object.assign(amateur,was);say(`a clean lap in ${q.end.t.toFixed(0)} s, the gold in ${gold.end.t.toFixed(0)} s of ${W.PAR}`)
}
// ---- Not onto the road: along the kerb at most, and she says why. Everywhere else she may go.
for(const [x,z,to] of [[-26.2,2.5,[-1,0]],[-1,46.2,[0,1]],[9.5,46.2,[.3,1]]]){
  reseed(4);const y=post({season:'winter'}),p=y.join('dog','A'),g=G(p);y.run(.8);gather(y);call(p);y.run(4);Object.assign(p.walk.dog,{x,z,heading:Math.atan2(to[0],to[1])});Object.assign(g.run.team,{x:x-to[0]*1.9,z:z-to[1]*1.9,h:Math.atan2(to[0],to[1])});
  if(!nav.valid(g.run.team.x,g.run.team.z,.3))continue;y.each=()=>fine(p,'road');y.run(3.5,()=>({x:to[0],z:to[1]}));assert(events(p,'kerb').length>=1,`nobody says anything about the road at ${x} ${z}`);assert(g.run.sign,'no board');p.walk.stop();y.run(1)
}
say('the road is closed');
// ---- Snowballs: a snowman goes to pieces, a neighbour looks round and now and then throws back.
{
  reseed(8);const y=post({season:'winter'}),p=y.join('girl','A'),g=G(p);y.run(.8);gather(y);call(p);y.run(4);press(p,/Поехали/);y.run(1);const d=p.walk.guests.dogs.find(q=>q.master&&!q.master.sit);let back=0,wave=0;y.each=()=>{for(const q of p.walk.guests.dogs)if(q.master)wave=max(wave,q.master.wave)};
  for(let i=0;i<9;i++){const T=g.run.team;d.master.x=T.x+sin(T.h)*3;d.master.z=T.z+cos(T.h)*3;d.x=d.master.x+.6;d.z=d.master.z+.4;const n=g.run.balls.hits;assert(g.toss('girl'));y.run(1);assert(g.run.balls.hits>n||g.run.tip,'missed '+i);y.run(1.2);back=events(p,'back').length;if(g.run.tip)y.run(3.2)}
  y.each=null;assert(wave>.4,'nobody waves a mitten');assert(back>0,'nobody throws back');p.walk.stop();y.run(1);grounded(p,'after the snowballs');say(`snowballs: ${g.run.balls.hits} hits, ${back} came back`)
}
// ---- A ticket: whoever harnesses her pays once, whoever gets on rides for nothing. No ticket, no ride.
{
  const fee=freely.fee,paid=[];freely.fee=(id,then)=>{paid.push(id);then();return true};reseed(6);const y=post({season:'winter'}),a=y.join('girl','A'),b=y.join('cat','B');y.run(1);gather(y);call(a);y.run(1.5);assert(until(y,()=>press(b,/Садись/)||G(b).my.on,5)>=0);y.run(2);assert(G(b).my.on);assert.deepEqual(paid,['sleigh']);for(const p of y.players)p.walk.stop();y.run(9);
  freely.fee=()=>false;gather(y);const q=a.walk.action();assert(/^sleigh/.test(q.id));q.tap();y.run(1);assert(!G(a).run.on,'a ride without a ticket');freely.fee=fee;say('one ticket for all of them')
}
// ---- A hump: just over it is a small hop, the arrow right before it is a flight. A long way without a fall.
for(const press of [false,true]){
  reseed(9);const y=post({season:'winter'}),p=y.join('dog','A'),g=G(p),q=S.humps[0];y.run(.8);gather(y);call(p);y.run(4);let top=0,done=false;
  y.each=()=>{fine(p,'hump');top=max(top,g.run.team.y);const T=g.run.team,d=q.z-T.z;if(press&&!done&&d<1.7&&d>0&&abs(T.x-q.x)<1.2){done=true;assert(g.jump())}};
  until(y,()=>g.run.team.z>q.z+3||g.run.tip,14,()=>({x:(q.x-p.walk.dog.x)*.5,z:1}));y.each=null;y.run(1.2);
  assert(press?top>.5:top>.05&&top<.45,`${press?'with':'without'} the arrow it goes ${top.toFixed(2)} m up`);assert.equal(events(p,'medal').some(d=>d.id==='sleigh-hop'),press);say(`the hump ${press?'with':'without'} the arrow: ${top.toFixed(2)} m`)
}
for(const hero of ['dog','girl']){
  reseed(11);const y=post({season:'winter'}),p=y.join(hero,'A'),g=G(p);y.run(.8);gather(y);call(p);y.run(4);
  // A finger on the ground: Lili finds the way there by herself, for her own player and for the girl's.
  for(const at of [{x:-6,z:20},{x:8,z:25.6},{x:14,z:2},{x:4,z:-19.5},{x:-20,z:-19.5},{x:-26.2,z:2.5}]){assert(g.tap(at));const t=until(y,()=>gap(p.walk.dog,at)<1.6||g.run.tip,40);fine(p,'goal');if(g.run.tip)y.run(3.4);else assert(t>=0,`she does not come to ${at.x} ${at.z}, she is at ${p.walk.dog.x.toFixed(1)} ${p.walk.dog.z.toFixed(1)}`)}
  say(`a finger leads her round the yard, ${g.run.way.toFixed(0)} m`)
}

// ---- Thumbs that do anything, for a long time: never off the ground, never out of the yard
for(const hero of ['girl','dog','cat']){
  reseed(31);const y=post({season:'winter'}),p=y.join(hero,'A'),g=G(p);y.run(.8);gather(y);let dir=0,push=1,n=0;y.each=()=>fine(p,'any '+hero);
  for(let i=0;i<150;i++){
    if(rnd()<.4)dir=rnd()*6.28;push=rnd()<.15?0:1;y.run(.4+rnd()*.6,()=>push?{x:sin(dir),z:cos(dir)}:stay);
    if(rnd()<.35)p.walk.jump&&p.walk.jump();const a=p.walk.action();if(a&&/^sleigh/.test(a.id)&&rnd()<(g.my.on?.25:.9)){if(a.hold){a.hold.down();y.run(.3);a.hold.up(.3)}else{a.tap();n++}}
    if(!g.my.on&&rnd()<.2)gather(y);if(rnd()<.05)p.walk.stop();if(rnd()<.03)g.tap({x:rnd()*60-28,z:rnd()*70-20});if(rnd()<.2)p.walk.antics.press()
  }
  y.each=null;p.walk.stop();y.run(1.5);if(G(p).run.on){G(p).end();y.run(1)}grounded(p,'any '+hero);say(`any thumb as ${hero}, ${n} buttons`)
}

// ---- Stopped at any moment, and I play somebody else in the middle of it
for(const at of [.1,.6,1.4,2.2,3.4,5,7])for(const hero of ['girl','dog','cat']){
  reseed(at*100);const y=post({season:'winter'}),p=y.join(hero,'A'),g=G(p);y.run(.8);gather(y);call(p);y.run(min(at,2.5));if(at>2.5){press(p,/Поехали/);y.run(at-2.5,()=>({x:.3,z:1}))}if(at===7){const T=g.run.team;if(!g.run.tip)g.tip(1,1,T.x,T.z,T.h,4);y.run(.5)}
  p.walk.stop();y.run(1.2);grounded(p,`${hero} stopped after ${at}`);
}
say('stop() at any moment');
{
  reseed(3);const y=post({season:'winter'}),p=y.join('girl','A'),g=G(p),w=p.walk;w.tom.come();y.run(.8);gather(y);call(p);y.run(3);press(p,/Поехали/);y.run(3,()=>({x:0,z:1}));assert(g.run.acts.cat,'the cat did not come along');
  for(const h of ['dog','girl','cat','dog']){const before=g.run.team.z;if(g.run.tip){until(y,()=>!g.run.tip,6);y.run(.4)}w.swap(h);y.run(1.5,()=>({x:0,z:g.run.team.z>16?-1:1}));assert(g.run.on&&g.my.on,`as ${h} the ride is over`);assert(abs(g.run.team.z-before)<11);fine(p,'swap '+h)}
  y.run(2);w.stop();y.run(1.5);grounded(p,'after the swaps');say('another hero in the middle of the ride')
}

// ---- Together
// How far apart may they see it: as far as it runs while a word is on its way.
const near=(y,why,most)=>{const T=y.players.filter(p=>G(p).run.on).map(p=>G(p).run.team);for(const a of T)for(const b of T)assert(gap(a,b)<most,`${why}: the sledges are ${gap(a,b).toFixed(1)} m apart`)};
for(const lag of [[.03,.12],[.2,.9]])for(const crew of [['girl','dog'],['dog','cat'],['girl','cat'],['dog','girl','red'],['girl','dog','cat','red']]){
  const why=crew.join('+')+(lag[1]>.5?' on a bad line':'');reseed(21);
  const y=post({season:'winter',lag}),all=crew.map((h,i)=>y.join(h,'P'+i,i*.4)),[a]=all;y.run(1.2);gather(y);
  const [dogs]=all.filter(p=>p.hero==='dog');call(a);y.run(1.5+lag[1]*2);
  // The others see it and come, each by his own button.
  for(const p of all)if(p!==a){const t=until(y,()=>{const b=p.walk.action();return G(p).my.on||b&&/^sleigh/.test(b.id)&&b.tap()},6);assert(t>=0,`${why}: ${p.hero} is not offered a place, `+JSON.stringify(p.walk.action()&&p.walk.action().id));y.run(.3)}
  assert(until(y,()=>all.every(p=>all.every(q=>{const c=G(p).run.acts[q.hero];return c&&c.stage==='on'})),12)>=0,`${why}: not everybody sits `+all.map(p=>p.hero+JSON.stringify(G(p).run.acts)).join(' '));
  const drives=dogs||all.find(p=>p.hero==='girl')||a;let tips=0;const seen=all.map(()=>0),old=all.map(()=>null);
  y.each=()=>{for(const p of all)fine(p,why);all.forEach((p,i)=>{const t=G(p).run.tip;if(t&&!old[i])seen[i]++;old[i]=t})};
  const way=drives.hero==='dog'?runner(drives):()=>stay,words=all.map(p=>p.heard.length),t0=y.t;
  for(let k=0;k<45;k++){for(const p of all)press(p,/Поехали|Съехать|Ещё круг/);y.run(1,p=>p===drives?way():stay);if(!all.some(p=>G(p).run.tip)&&all.every(p=>G(p).run.on))near(y,why,2.5+lag[1]*2*S.TOP)}
  tips=Math.max(...seen);assert(tips>=1,`${why}: nobody falls`);assert(seen.every(n=>abs(n-tips)<=1),`${why}: not the same falls everywhere ${seen}`);
  y.run(3);assert(all.every(p=>G(p).run.on&&G(p).my.on),`${why}: somebody has lost the ride`);
  for(const p of all)for(const q of all)if(q.hero!=='dog'&&!G(p).run.tip)assert(gap(body(p,q.hero),G(p).run.team)<1.2,`${why}: ${p.hero} sees ${q.hero} beside the sledge`);
  // All of them are at the same gate.
  for(const p of all)assert(abs(G(p).run.lap.n-G(all[0]).run.lap.n)<=1&&G(p).run.lap.clean===G(all[0]).run.lap.clean,`${why}: laps `+all.map(p=>JSON.stringify(G(p).run.lap)));
  // The driver has had enough: everybody down, on every screen.
  const off=until(y,()=>{const b=drives.walk.action();if(b&&/Съехать/.test(b.label)&&drives.hero!=='dog')b.tap();return b&&b.id==='sleigh-off'&&/Приехали/.test(b.label)&&b.tap()},26,p=>{const T=G(p).run.team;return p===drives&&p.hero!=='dog'?{x:-sin(T.h),z:-cos(T.h),a:0}:stay});assert(off>=0,`${why}: no «Приехали!» `+JSON.stringify(drives.walk.action()));y.each=null;y.run(3+lag[1]*3);
  for(const p of all)grounded(p,why+', '+p.hero);const T=all.map(p=>G(p).run.team);for(const t of T)assert(gap(t,T[0])<.1,`${why}: it stands in two places ${gap(t,T[0]).toFixed(2)}`);
  // Few words: events, never one per frame.
  const mineAt=list.findIndex(g=>g[0]==='sleigh');let rate=0;all.forEach((p,i)=>{const said=p.heard.slice(words[i]).filter(q=>q[1]==='game'&&q[2][0]===mineAt);assert(said.every(q=>q[2].length<=9),why+': too long a word');for(const h of crew)rate=Math.max(rate,said.filter(q=>q[0]===h).length/(y.t-t0))});
  assert(rate<4,`${why}: ${rate.toFixed(1)} words a second`);say(`${why}: ${seen.join('/')} falls, at most ${rate.toFixed(1)} words a second`)
}

// ---- A line on which every word takes more than a second. Whoever sits behind Lili is seen there on her screen as well, all the way:
// while she runs, when she brakes hard, and after his screen and hers have been of two minds. And a goodbye that got lost.
for(const who of ['cat','girl']){
  const why='a slow line, '+who;reseed(5);const y=post({season:'winter',lag:[1.2,2]}),a=y.join('dog','A'),b=y.join(who,'B',3.7);y.run(1.5);gather(y);y.run(2);call(a);
  assert(until(y,()=>{const o=b.walk.action();return G(b).my.on||o&&/^sleigh/.test(o.id)&&o.tap()},9)>=0,why+': no place for him');assert(until(y,()=>[a,b].every(p=>{const c=G(p).run.acts[who];return c&&c.stage==='on'}),12)>=0,why+': he does not get on');
  let sits=0,off=0,t=0;const ride=n=>{y.each=()=>{const q=G(b).run,c=q.acts[who];if(!q.on||q.tip||!c||c.stage!=='on'||!G(a).run.on||G(a).run.tip)return;sits++;if(gap(body(a,who),G(a).run.team)>1.6)off++};y.run(n,p=>{if(p!==a)return stay;t+=1/30;const k=t%9;return k>7?stay:{x:sin(t*.35),z:cos(t*.35)}});y.each=null};
  ride(36);assert(sits>600,why+': no ride');assert.equal(off,0,`${why}: Lili sees him beside the sledge for ${(off/30).toFixed(1)} s`);
  // Her screen has lost him for some reason: he says so again.
  if(until(y,()=>!G(a).run.tip&&!G(b).run.tip&&G(b).run.acts[who]&&G(b).run.acts[who].t>2,9)>=0){delete G(a).run.acts[who];assert(until(y,()=>!!G(a).run.acts[who],9,p=>p===a?{x:0,z:.6}:stay)>=0,why+': he does not come back on her screen')}
  // He gets off, and that word is lost: soon she drives on without him.
  if(until(y,()=>G(b).run.on&&!G(b).run.tip&&G(b).run.acts[who]&&G(b).run.acts[who].stage==='on',9)>=0){delete G(b).run.acts[who];y.run(.1);y.run(14,p=>p===a?{x:sin(t*.35),z:cos(t*.35)}:stay);assert(!G(a).run.on||!G(a).run.acts[who],why+': he has long got off and still sits on her screen')}
}
say('on a slow line everybody sits where he sits');
// ---- His tablet stands still for some seconds: another app, a dark screen. Papa drives on. When he looks again he sits on both screens.
for(const away of [6,15])for(const seed of [1,2]){
  const why=`he looked away for ${away} s`;reseed(seed);const y=post({season:'winter',lag:[.08,.2]}),a=y.join('dog','A'),b=y.join('cat','B',3.7);y.run(1.5);gather(y);y.run(1);call(a);
  assert(until(y,()=>{const o=b.walk.action();return G(b).my.on||o&&/^sleigh/.test(o.id)&&o.tap()},9)>=0,why+': no place for him');assert(until(y,()=>[a,b].every(p=>{const c=G(p).run.acts.cat;return c&&c.stage==='on'}),12)>=0,why+': he does not get on');
  let t=0;const drive=p=>{if(p!==a)return stay;t+=1/30;const k=t%9;return k>7?stay:{x:sin(t*.35),z:cos(t*.35)}};
  y.run(6,drive);b.asleep=true;y.run(away,drive);b.asleep=false;y.run(5,drive);let off=0,sits=0;
  y.each=()=>{const c=G(b).run.acts.cat;if(!G(b).run.on||G(b).run.tip||!c||c.stage!=='on'||!G(a).run.on||G(a).run.tip)return;sits++;if(gap(body(a,'cat'),G(a).run.team)>1.6)off++};y.run(12,drive);y.each=null;
  assert(off<=sits*.1,`${why}: for ${(off/30).toFixed(1)} s of ${(sits/30).toFixed(1)} he is not on the sledge of Lili's screen`)
}
say('he looks away and comes back to his place');

// ---- Two players, a job for each: Lili runs at full speed, the girl's player does nothing, leans, or
// leans and clings. Both see how far it leans over.
{
  const ride=skill=>{
    let n=0;for(const seed of [41,42]){
      reseed(seed);const y=post({season:'winter'}),a=y.join('dog','A'),b=y.join('girl','B');y.run(1);gather(y);call(a);y.run(1.5);b.walk.action().tap();y.run(4);press(a,/Поехали/);let was=null,scale=0;const run=runner(a),sit=rider(b,skill);
      y.each=()=>{const t=G(b).run.tip;if(t&&!was)n++;was=t;if(G(b).gauge()&&G(a).gauge())scale++;fine(a,'two');fine(b,'two')};
      until(y,()=>{press(a,/Съехать/);return G(b).run.lap.laps>0},120,p=>p===a?run():sit());assert(G(a).run.lap.laps>0&&G(b).run.lap.laps>0,'the lap does not end for both of them');assert(scale>20,'one of them sees no scale')
    }
    return n
  };
  const free=ride('none'),lean=ride('lean'),both=ride('both');assert(free>=6,'too easy: '+free);assert(lean*2<=free&&both<=lean,`it does not help: ${lean} ${both} of ${free}`);say(`two players, two laps: ${free} falls when she only sits, ${lean} when she leans, ${both} when she clings as well`)
}
// ---- Somebody else begins another game in the middle of it: the ride is over for whoever is in it.
{
  reseed(43);const y=post({season:'winter'}),a=y.join('girl','A'),b=y.join('red','B');y.run(1);gather(y);call(a);y.run(3);press(a,/Поехали/);y.run(4);b.walk.stop();y.run(.5);
  const R=b.walk.games.rounds,name=R.cards.map(c=>c.name).find(n=>!R.why(n));assert(name,'no round to begin');assert(R.start(name));y.each=()=>{for(const p of y.players)fine(p,'another game')};y.run(3);
  for(const p of y.players){const q=p.walk.games.rounds;if(p.walk.action()&&p.walk.action().id==='round-join')p.walk.action().tap()}y.run(12);
  const d=y.players.map(p=>G(p));for(const p of y.players){const r=p.walk.games.rounds.now();for(const h of heroes)if(r&&r.in(h)&&G(p).run.acts[h])assert.fail(`${h} sits on the sledge and plays ${r.name}`)}
  a.walk.stop();b.walk.stop();y.run(9);y.each=null;assert(d.every(g=>!g.my.on));say('another game in the middle: '+name)
}

// ---- Somebody goes, somebody comes, somebody becomes another one
for(const lag of [[.03,.12],[.2,.9]])for(const goes of ['girl','dog','cat']){
  reseed(61);const y=post({season:'winter',lag}),all=['girl','dog','cat'].map((h,i)=>y.join(h,'P'+i));y.run(1.2);gather(y);call(all[0]);y.run(2);for(const p of all.slice(1)){const b=p.walk.action();if(b&&/^sleigh/.test(b.id))b.tap();y.run(.6)}y.run(1.5);for(const q of all)press(q,/Поехали/);y.run(3,()=>({x:0,z:1}));
  const p=all.find(q=>q.hero===goes);y.leave(p);y.each=()=>{for(const q of y.players)fine(q,goes+' has gone')};y.run(9,()=>({x:.4,z:1}));
  const late=y.join(goes,'L',.3);y.run(4,()=>({x:-.4,z:-1}));for(const q of y.players)if(q!==late&&G(q).run.on&&G(late).run.on)assert(gap(G(q).run.team,G(late).run.team)<2.5+lag[1]*2*S.TOP,`whoever comes late sees it elsewhere: ${goes} ${lag} `+y.players.map(p=>[p.hero,G(p).run.id,G(p).my.on,G(p).run.team.x.toFixed(1),G(p).run.team.z.toFixed(1),JSON.stringify(G(p).run.acts)].join(' ')).join(' | '));
  for(const q of y.players.slice())q.walk.stop();y.run(9);y.each=null;for(const q of y.players)grounded(q,`${goes} went and came`)
}
say('leaving and coming in the middle');
{
  reseed(71);const y=post({season:'winter'}),a=y.join('girl','A'),b=y.join('cat','B');y.run(1.2);gather(y);call(a);y.run(2);const c=b.walk.action();if(c&&/^sleigh/.test(c.id))c.tap();y.run(4,p=>p===a?{x:0,z:1}:stay);y.each=()=>{for(const q of y.players)fine(q,'another hero')};
  y.move(a,'dog');y.run(3,p=>p===a?{x:0,z:1}:stay);y.move(b,'girl');y.run(3);y.move(a,'red');y.run(5);for(const q of y.players)q.walk.stop();y.run(9);y.each=null;for(const q of y.players)grounded(q,'after changing heroes');say('they change their heroes on the sledge')
}
{
  // Whoever comes when it stands somewhere else sees it there; and when nobody wants it, it goes home.
  reseed(81);const y=post({season:'winter'}),a=y.join('girl','A');y.run(1);gather(y);call(a);y.run(3);press(a,/Поехали/);y.run(6,()=>({x:0,z:1}));if(G(a).run.tip)y.run(3.4);G(a).end();y.run(2);const T=G(a).run.team;assert(gap(T,S.home)>3);
  const b=y.join('dog','B');y.run(3);assert(gap(G(b).run.team,T)<.1,'the late one sees it at the porch');
  for(const p of [a,b])for(const h of ['girl','dog']){const q=body(p,h);if(p.walk.away(q)||T.z<-20)continue;Object.assign(q,{x:14,z:-16+(h==='dog'?1.5:0),goal:null,way:[]})}
  y.run(75);for(const p of [a,b])assert(gap(G(p).run.team,S.home)<.1,`it does not go home ${G(p).run.team.x.toFixed(1)} ${G(p).run.team.z.toFixed(1)}`);say('it stays where it was left, and goes home by and by')
}
// ---- Not in summer; and a new season in the middle takes everything away
{
  const y=post({season:'summer'}),p=y.join('girl','A');y.run(1);Object.assign(p.walk.girl,{x:S.home.x+1,z:S.home.z});Object.assign(p.walk.dog,{x:S.home.x+1,z:S.home.z+1.4});y.run(1);
  const g=G(p);assert(!g||!g.offers&&!g.menu&&!g.wish,'a sledge in summer');const a=p.walk.action();assert(!a||!/^sleigh/.test(a.id));
  const q=post({season:'winter'}),r=q.join('girl','A');q.run(1);gather(q);call(r);q.run(3);press(r,/Поехали/);q.run(3,()=>({x:0,z:1}));r.dress('summer');r.crew.bind(r.walk);q.run(1);assert(!r.walk.girl.fun);say('not in summer')
}
console.log('PASS · the sledge')
