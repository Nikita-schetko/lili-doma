// «Санки» in Node: Lili in her harness, the sledge that swings and goes over, one to four players, a
// good and a bad line, leaving in the middle. No page and no network, see yard-post.mjs.
import assert from 'node:assert/strict';
import {post,nav,gap,reseed} from './yard-post.mjs';
import {list} from '../src/yard/games.js';
import {sleighMedals} from '../src/yard/play/sleigh.js';
import * as S from '../src/yard/play/sleigh-run.js';
import * as F from '../src/yard/play/sleigh-films.js';

const heroes=['girl','dog','cat','red'],stay={x:0,z:0},{sin,cos,abs,hypot,PI}=Math;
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
  if(!g.run.on)return;const f=S.fence,e=.9;assert(T.x>f.x0-e&&T.x<f.x1+e&&T.z>f.z0-e&&T.z<f.z1+e&&(g.run.tip||nav.valid(T.x,T.z,.1)),`${why}: the sledge left the yard ${T.x.toFixed(1)} ${T.z.toFixed(1)}`);assert(T.y>=0&&T.y<1.3,`${why}: it flies ${T.y}`);
  for(const h of heroes){const a=g.run.acts[h],b=body(p,h);if(!a||a.stage==='go')continue;assert(Number.isFinite(b.x+b.z+b.y+b.heading+(b.bank||0)+(b.tilt||0)),`${why}: ${h}`);
    if(b.fun)for(const k in b.fun)assert(typeof b.fun[k]!=='number'||Number.isFinite(b.fun[k])&&abs(b.fun[k])<8,`${why}: ${h} ${k}=${b.fun[k]}`)}};

// ---- The way: the porch, the humps, the heaps are free and stay inside the fence
assert(list.some(g=>g[0]==='sleigh'));
assert(nav.valid(S.home.x,S.home.z,.4)&&S.inside(S.home.x,S.home.z),'its own place is not free');assert(S.open(nav,S.home.x,S.home.z,0,14)>12,'no straight way before it');
for(const q of S.humps){assert(nav.valid(q.x,q.z,.6),`a hump at ${q.x} ${q.z} is in something`);for(const k of [-2.5,-1.2,1.2,2.5])assert(nav.valid(q.x+sin(q.h)*k,q.z+cos(q.h)*k,.35),`no way to the hump at ${q.x} ${q.z}`)}
for(const q of S.heaps)assert(nav.valid(q.x,q.z,.4)&&S.inside(q.x,q.z),`a heap at ${q.x} ${q.z}`);
assert.equal(new Set(sleighMedals.map(m=>m.id)).size,sleighMedals.length);assert(sleighMedals.length<=3&&sleighMedals.every(m=>m.name&&m.hint&&!/-icon/.test(m.icon)));
say('the way, the humps, the heaps and the medals');

// ---- The falls on their own: wherever it happens nobody lands in anything, nobody jumps from one picture to the next
{
  let films=0;const o=F.pose();
  for(let i=0;i<420;i++){
    let x,z;do{x=S.fence.x0+rnd()*(S.fence.x1-S.fence.x0);z=S.fence.z0+rnd()*(S.fence.z1-S.fence.z0)}while(!nav.valid(x,z,.33));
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

// ---- Alone, as each of them
for(const hero of ['girl','dog','cat','red']){
  reseed(77);const y=post({season:'winter'}),p=y.join(hero,'A'),w=p.walk,g=G(p);y.run(.8);gather(y);
  assert.equal(call(p),'Запрягай!');const got=until(y,()=>g.run.acts.dog&&g.run.acts.dog.stage==='on'&&(hero==='dog'?g.run.acts.girl&&g.run.acts.girl.stage==='on':g.run.acts[hero].stage==='on'),9);assert(got>=0,hero+': nobody gets on '+JSON.stringify(g.run.acts));
  y.run(.6);assert(g.view(),'no camera');assert(/^Поехали/.test(w.action().label),hero+': '+w.action().label);
  // Off it goes, quicker and quicker, straight up the drive.
  y.run(1);const slow=g.run.team.v;let most=0,back=9;y.each=()=>{fine(p,hero);most=Math.max(most,g.run.team.v);if(g.run.team.v>1&&!g.run.tip)back=Math.min(back,gap(w.dog,g.run.team))};
  y.run(1.2,()=>({x:0,z:1}));const mid=g.run.team.v;y.run(2.6,()=>({x:0,z:1}));assert(slow<.3&&mid>1.6&&most>mid+1.2,`${hero}: no swing ${slow} ${mid} ${most}`);assert(back>1&&gap(w.dog,g.run.team)<2.4,`${hero}: the rope ${back}`);
  for(const h of heroes)if(h!=='dog'&&g.run.acts[h]&&g.run.acts[h].stage==='on')assert(gap(body(p,h),g.run.team)<1.0,`${h} is not on the sledge`);
  assert(events(p,'bells').length>5,'no bells');
  // Round and round at full speed without holding on: over it goes, and on it goes again by itself.
  const zig=()=>({x:Math.floor(y.t/2.2)%2?1:-1,z:Math.floor(y.t/3.1)%2?1:-1});
  const fell=until(y,()=>g.run.tip,60,zig);assert(fell>=0,hero+' never falls');assert.equal(w.action().label,'Ещё!');assert(!g.gauge());
  assert(until(y,()=>!g.run.tip,5)>=0,'the fall does not end');y.run(.2);assert(g.run.on&&g.run.acts.dog.stage==='on'&&g.my.on,'nobody goes on after a fall');
  // Every noise of the fall reaches the part that plays it.
  assert(events(p,'film').some(d=>d.cue==='over'));
  y.run(2);assert(g.run.team.v<.4,'it does not stop');assert(until(y,()=>/Приехали|Слезть/.test((w.action()||{}).label),4)>=0,'no way off');w.action().tap();y.run(1.2);y.each=null;grounded(p,hero+' after');
  assert(gap(own(p),g.run.team)<4,'too far off');
  // The sledge stands in the way like a bench, and it can be had again.
  assert.equal(g.lumps().length,2);y.run(1);say(`alone as ${hero}: up to ${most.toFixed(1)} m/s, first fall after ${fell.toFixed(0)} s`)
}

// Round the yard like a child, from one corner to the next at full speed.
const corners=[[-6,20],[8,25.6],[14,2],[13,-13],[4,-19.5],[-6,-19],[-6,0]];
const round=p=>{let i=0;return ()=>{const d=p.walk.dog,[x,z]=corners[i%corners.length];if(hypot(d.x-x,d.z-z)<1.8)i++;const X=x-d.x,Z=z-d.z,l=hypot(X,Z)||1;return {x:X/l,z:Z/l}}};
// ---- Whoever holds on falls less, and leaning at the right moment is a drift worth a medal
{
  const count=hold=>{reseed(5);const y=post({season:'winter'}),p=y.join('girl','A'),g=G(p);y.run(.8);gather(y);call(p);y.run(4);let n=0,was=null;
    y.each=()=>{fine(p,'hold');if(g.run.tip&&!was)n++;was=g.run.tip;if(hold){const a=p.walk.action();if(a&&a.hold){const T=g.run.team;abs(T.bal)>.3?g.my.held||a.hold.down():g.my.held&&a.hold.up(.3)}}};
    y.run(100,round(p));return [n,events(p,'medal').map(d=>d.id)]};
  const [free]=count(false),[held,won]=count(true);assert(free>=4,'too easy without holding on: '+free);assert(free<14,'one falls all the time: '+free);assert(held*2<free,`holding on does not help: ${held} of ${free}`);assert(won.includes('sleigh-drift'),'no drift: '+won);say(`100 s round the yard: ${free} falls, ${held} for whoever holds on, medals ${won.join(' ')||'none'}`)
}
// ---- A hump: just over it is a small hop, the arrow right before it is a flight. A long way without a fall.
for(const press of [false,true]){
  reseed(9);const y=post({season:'winter'}),p=y.join('girl','A'),g=G(p),q=S.humps[0];y.run(.8);gather(y);call(p);y.run(4);let top=0,done=false;
  y.each=()=>{fine(p,'hump');top=Math.max(top,g.run.team.y);const T=g.run.team,d=q.z-T.z;if(press&&!done&&d<1.7&&d>0&&abs(T.x-q.x)<1.2){done=true;assert(g.jump())}};
  until(y,()=>g.run.team.z>q.z+3||g.run.tip,14,()=>({x:(q.x-p.walk.dog.x)*.5,z:1}));y.each=null;y.run(1.2);
  assert(press?top>.5:top>.05&&top<.45,`${press?'with':'without'} the arrow it goes ${top.toFixed(2)} m up`);assert.equal(events(p,'medal').some(d=>d.id==='sleigh-hop'),press);say(`the hump ${press?'with':'without'} the arrow: ${top.toFixed(2)} m`)
}
{
  reseed(11);const y=post({season:'winter'}),p=y.join('dog','A'),g=G(p);y.run(.8);gather(y);call(p);y.run(4);
  // A finger on the ground: Lili finds the way there by herself.
  for(const at of [{x:-6,z:20},{x:8,z:25.6},{x:14,z:2},{x:4,z:-19.5},{x:-6,z:-19},{x:-6,z:0},{x:-6,z:20},{x:8,z:25.6}]){assert(g.tap(at));const t=until(y,()=>gap(p.walk.dog,at)<1.6||g.run.tip,30);fine(p,'goal');if(g.run.tip)y.run(3.4);else assert(t>=0,`she does not come to ${at.x} ${at.z}, she is at ${p.walk.dog.x.toFixed(1)} ${p.walk.dog.z.toFixed(1)}`)}
  assert(events(p,'medal').some(d=>d.id==='sleigh-long')||g.run.fell,'no long ride');say(`a finger leads her round the yard, ${g.run.way.toFixed(0)} m`)
}

// ---- Thumbs that do anything, for a long time: never off the ground, never out of the yard
for(const hero of ['girl','dog','cat']){
  reseed(31);const y=post({season:'winter'}),p=y.join(hero,'A'),g=G(p);y.run(.8);gather(y);let dir=0,push=1,n=0;y.each=()=>fine(p,'any '+hero);
  for(let i=0;i<150;i++){
    if(rnd()<.4)dir=rnd()*6.28;push=rnd()<.15?0:1;y.run(.4+rnd()*.6,()=>push?{x:sin(dir),z:cos(dir)}:stay);
    if(rnd()<.35)p.walk.jump&&p.walk.jump();const a=p.walk.action();if(a&&/^sleigh/.test(a.id)&&rnd()<(g.my.on?.25:.9)){if(a.hold){a.hold.down();y.run(.3);a.hold.up(.3)}else{a.tap();n++}}
    if(!g.my.on&&rnd()<.2)gather(y);if(rnd()<.05)p.walk.stop();if(rnd()<.03)g.tap({x:rnd()*30-12,z:rnd()*40-15})
  }
  y.each=null;p.walk.stop();y.run(1.5);if(G(p).run.on){G(p).end();y.run(1)}grounded(p,'any '+hero);say(`any thumb as ${hero}, ${n} buttons`)
}

// ---- Stopped at any moment, and I play somebody else in the middle of it
for(const at of [.1,.6,1.4,2.2,3.4,5,7])for(const hero of ['girl','dog','cat']){
  reseed(at*100);const y=post({season:'winter'}),p=y.join(hero,'A'),g=G(p);y.run(.8);gather(y);call(p);y.run(at,()=>at>4?{x:.3,z:1}:stay);if(at===7){const T=g.run.team;if(!g.run.tip)g.tip(1,1,T.x,T.z,T.h,4);y.run(.5)}
  p.walk.stop();y.run(1.2);grounded(p,`${hero} stopped after ${at}`);
}
say('stop() at any moment');
{
  reseed(3);const y=post({season:'winter'}),p=y.join('girl','A'),g=G(p),w=p.walk;w.tom.come();y.run(.8);gather(y);call(p);y.run(6,()=>({x:0,z:1}));assert(g.run.acts.cat,'the cat did not come along');
  for(const h of ['dog','girl','cat','dog']){const before=g.run.team.z;if(g.run.tip)y.run(3.4);w.swap(h);y.run(1.5,()=>({x:0,z:g.run.team.z>16?-1:1}));assert(g.run.on&&g.my.on,`as ${h} the ride is over`);assert(abs(g.run.team.z-before)<9);fine(p,'swap '+h)}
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
  const way=round(drives),words=all.map(p=>p.heard.length),t0=y.t;
  for(let k=0;k<45;k++){y.run(1,p=>p===drives?way():stay);if(!all.some(p=>G(p).run.tip)&&all.every(p=>G(p).run.on))near(y,why,2.5+lag[1]*2*S.TOP)}
  tips=Math.max(...seen);assert(tips>=1,`${why}: nobody falls`);assert(seen.every(n=>abs(n-tips)<=1),`${why}: not the same falls everywhere ${seen}`);
  y.run(3);assert(all.every(p=>G(p).run.on&&G(p).my.on),`${why}: somebody has lost the ride`);
  for(const p of all)for(const q of all)if(q.hero!=='dog'&&!G(p).run.tip)assert(gap(body(p,q.hero),G(p).run.team)<1.2,`${why}: ${p.hero} sees ${q.hero} beside the sledge`);
  // The driver has had enough: everybody down, on every screen.
  const off=until(y,()=>{const b=drives.walk.action();return b&&b.id==='sleigh-off'&&/Приехали/.test(b.label)&&b.tap()},8);assert(off>=0,`${why}: no «Приехали!» `+JSON.stringify(drives.walk.action()));y.each=null;y.run(3+lag[1]*3);
  for(const p of all)grounded(p,why+', '+p.hero);const T=all.map(p=>G(p).run.team);for(const t of T)assert(gap(t,T[0])<.1,`${why}: it stands in two places ${gap(t,T[0]).toFixed(2)}`);
  // Few words: events, never one per frame.
  const mineAt=list.findIndex(g=>g[0]==='sleigh');let rate=0;all.forEach((p,i)=>{const said=p.heard.slice(words[i]).filter(q=>q[1]==='game'&&q[2][0]===mineAt);assert(said.every(q=>q[2].length<=9),why+': too long a word');for(const h of crew)rate=Math.max(rate,said.filter(q=>q[0]===h).length/(y.t-t0))});
  assert(rate<4,`${why}: ${rate.toFixed(1)} words a second`);say(`${why}: ${seen.join('/')} falls, at most ${rate.toFixed(1)} words a second`)
}

// ---- The girl's player keeps the balance for Lili's player
{
  // The girl's thumb goes against the bend: `a` is to the right, a balance to the left is plus.
  const ride=good=>{
    reseed(41);const y=post({season:'winter'}),a=y.join('dog','A'),b=y.join('girl','B');y.run(1);gather(y);call(a);y.run(1.5);b.walk.action().tap();y.run(4);assert(!G(a).gauge(),'Lili sees a scale');let n=0,was=null,scale=0;const way=round(a);
    y.each=()=>{const t=G(b).run.tip;if(t&&!was)n++;was=t;if(G(b).gauge())scale++;assert(!G(a).gauge())};
    y.run(100,p=>{if(p===a)return way();const T=G(b).run.team,k=T.bal;return good&&abs(k)>.15?{x:-cos(T.h)*Math.sign(k),z:sin(T.h)*Math.sign(k),a:Math.sign(k)}:stay});assert(scale>20,'she sees no scale');return n
  };
  const free=ride(false),n=ride(true);assert(free>=4,'too easy: '+free);assert(n*2<=free,`leaning does not help: ${n} of ${free}`);say(`two: ${free} falls when she only sits, ${n} when she leans`)
}

// ---- Somebody goes, somebody comes, somebody becomes another one
for(const lag of [[.03,.12],[.2,.9]])for(const goes of ['girl','dog','cat']){
  reseed(61);const y=post({season:'winter',lag}),all=['girl','dog','cat'].map((h,i)=>y.join(h,'P'+i));y.run(1.2);gather(y);call(all[0]);y.run(2);for(const p of all.slice(1)){const b=p.walk.action();if(b&&/^sleigh/.test(b.id))b.tap();y.run(.6)}y.run(4,()=>({x:0,z:1}));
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
  reseed(81);const y=post({season:'winter'}),a=y.join('girl','A');y.run(1);gather(y);call(a);y.run(9,()=>({x:0,z:1}));if(G(a).run.tip)y.run(3.4);G(a).end();y.run(2);const T=G(a).run.team;assert(gap(T,S.home)>3);
  const b=y.join('dog','B');y.run(3);assert(gap(G(b).run.team,T)<.1,'the late one sees it at the porch');
  for(const p of [a,b])for(const h of ['girl','dog']){const q=body(p,h);if(p.walk.away(q)||T.z<-20)continue;Object.assign(q,{x:14,z:-16+(h==='dog'?1.5:0),goal:null,way:[]})}
  y.run(75);for(const p of [a,b])assert(gap(G(p).run.team,S.home)<.1,`it does not go home ${G(p).run.team.x.toFixed(1)} ${G(p).run.team.z.toFixed(1)}`);say('it stays where it was left, and goes home by and by')
}
// ---- Not in summer; and a new season in the middle takes everything away
{
  const y=post({season:'summer'}),p=y.join('girl','A');y.run(1);Object.assign(p.walk.girl,{x:S.home.x+1,z:S.home.z});Object.assign(p.walk.dog,{x:S.home.x+1,z:S.home.z+1.4});y.run(1);
  const g=G(p);assert(!g||!g.offers&&!g.menu&&!g.wish,'a sledge in summer');const a=p.walk.action();assert(!a||!/^sleigh/.test(a.id));
  const q=post({season:'winter'}),r=q.join('girl','A');q.run(1);gather(q);call(r);q.run(5,()=>({x:0,z:1}));r.dress('summer');r.crew.bind(r.walk);q.run(1);assert(!r.walk.girl.fun);say('not in summer')
}
console.log('PASS · the sledge')
