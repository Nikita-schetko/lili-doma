// «Вжух!» without a screen: thumbs of every kind on the roof of the bicycle shed, all six
// surprises, somebody who calls it off at any moment, and two to four players on a bad line.
import assert from 'node:assert/strict';
import {post,nav,random} from './yard-post.mjs';
import {makeWalk} from '../src/yard/walk.js';
import {makeFriends} from '../src/yard/friends.js';
import {makeKadjarPlay} from '../src/yard/kadjar-play.js';
import {makeWinterPlay} from '../src/yard/winter-play.js';
import {makeSeesaw} from '../src/yard/seesaw.js';
import {makeAntics,yardPlace,lonely} from '../src/yard/antics.js';
import {makeGames} from '../src/yard/games.js';
import {makeKeep} from '../src/yard/keep.js';
import {drift,shed,rim,heap,roofY,cards,lasts,entry,climbing,at} from '../src/yard/slide.js';
const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),{abs,max,min,PI}=Math,log=[];
const report=(...v)=>{if(process.env.LOG)console.log(...v)};

// ---- The place: free ground round it, nothing that others need is under the drift
for(const season of ['summer','winter']){
  const w=season==='winter';
  assert(roofY(shed.x,w)>2.6&&roofY(shed.eave,w)<2.15&&roofY(-8.8,w)>roofY(-8.5,w));
  for(let a=0;a<6.28;a+=.1)assert(heap(drift.x+Math.cos(a)*drift.rx*1.2,drift.z+Math.sin(a)*drift.rz*1.2)===0)
}
assert(rim(-7.8,11.4)>1.1&&rim(-7.9,9.4)>1&&nav.valid(-6.95,8.72,.21)&&nav.valid(-5.42,10.2,.3)&&nav.valid(-6.6,11.5,.21));

// ---- One child alone
function alone(season='winter',who='cat'){
  const emitted=[],emit=(n,d)=>{if(n==='game')emitted.push([d.what,w.time])},w=makeWalk({nav,season,random,emit});w.nav=nav;
  w.guests=makeFriends({walk:w,nav,random,emit});w.car=makeKadjarPlay({walk:w,nav,season,random,emit});w.tom=makeWinterPlay({walk:w,nav,season,random,emit});w.see=makeSeesaw({walk:w,nav,random,emit});
  w.antics=makeAntics(yardPlace({random,walk:w,crew:lonely(w),nav,emit,winter:season==='winter'}));
  w.games=makeGames({walk:w,nav,season,random,keep:makeKeep(),emit});w.emitted=emitted;w.G=w.games.find('slide');
  if(who!=='girl')w.swap(who);
  Object.assign(w.cat,{x:-6.2,z:7.4,heading:-1});Object.assign(w.girl,{x:-5,z:7.2});Object.assign(w.dog,{x:-4.6,z:8});return w
}
const bodies=w=>[w.girl,w.dog].concat(w.tom.out?[w.cat]:[]);
let was=new Map();
function check(w,why=''){
  for(const a of bodies(w)){
    for(const k of ['x','y','z','heading','pace','speed','tilt','bank','floor'])assert(a[k]===undefined||Number.isFinite(a[k]),k+' is '+a[k]+' '+why);
    assert(a.y>-.45&&a.y<3.75,'he is at the height '+a.y.toFixed(2)+' '+why);
    assert(!(a===w.girl&&a.y>.3),'the girl does not climb roofs '+why);
    // Nobody jumps through the picture: no step longer than the fastest flight.
    const o=was.get(a);if(o&&o.w===w){const d=Math.hypot(a.x-o.x,a.y-o.y,a.z-o.z);assert(d<.15,'a jump of '+d.toFixed(2)+' '+why+' '+JSON.stringify([o.x,o.y,o.z,a.x,a.y,a.z].map(v=>+v.toFixed(2))))}
    was.set(a,{w,x:a.x,y:a.y,z:a.z})
  }
}
const clean=(w,why)=>{for(const a of bodies(w)){
  assert(!w.G.has(a)&&!(a.fun&&a.fun.slide)&&!a.tilt&&!a.bank&&!a.tumble&&!a.cradle,'something is left on him '+why);
  assert(!a.air||a.y<.6,'left in the air '+why);
  assert(a.y<.1&&nav.valid(a.x,a.z,.19)||a.perch||a===w.cat&&w.tom.on,'no firm ground at '+[a.x,a.y,a.z].map(v=>v.toFixed(2))+' '+why)
}};
const state=w=>{const a=w.G.acts.cat||w.G.acts.red;return a?a.kind+(a.kind==='dive'?' '+cards[a.card]+' '+(a.t-entry(a)).toFixed(2):' '+a.t.toFixed(2)):w.G.run.phase||'-'};
const step=(w,x=0,z=0,dt=1/60)=>{w.tick(dt,{x,z});for(const h of ['girl','dog','cat','red'])w.antics.look(h);check(w,state(w))};
const run=(w,s,x,z)=>{for(let t=0;t<s;t+=1/60)step(w,x,z)};
const until=(w,f,s=20)=>{for(let t=0;t<s;t+=1/60){if(f())return true;step(w)}return false};

// The button is there, the bubble shows it first of all, and it stays a wish later on.
{
  const w=alone();run(w,.3);assert.equal(w.wish().id,'slide');assert(w.wish().say.includes('крыши'));
  Object.assign(w.cat,{x:-7.6,z:8.4});was=new Map();run(w,.2);const o=w.action();assert.equal(o.id,'slide-up',o&&o.id);
  assert(w.games.things().length>=3);w.use();assert(w.games.busy());assert(until(w,()=>w.G.acts.cat&&w.G.acts.cat.kind==='climb',4),'he does not go up');
  assert(until(w,()=>state(w).startsWith('top'),5));assert(abs(w.cat.y-roofY(w.cat.x,true))<.05);assert(w.games.view()&&w.games.view().high>2.6,'the lens stays below');
  const p=w.action();assert.equal(p.id,'slide-go');assert.equal(p.hop,3);assert(w.use()!==false);
  assert(until(w,()=>state(w).startsWith('dive'),1.3),'the press is not answered');
  assert(until(w,()=>!w.G.acts.cat,9));assert.equal(w.action().id,'slide-again');assert(until(w,()=>!w.games.busy(),5));clean(w,'after one round');
  assert.equal(w.G.prints.length+(w.G.now.swept?1:0)>0,true);const again=w.G.wish();assert(again&&again.rank===2);
  // Once is enough for the bubble: then somebody squeaks behind the shed, see choose() in games.js.
  assert.equal(w.wish().id,'kitten');
}
// Nobody wades into the drift or the hay. From every side, at full speed and on: he is stopped at its
// edge, a little of it flies, and he is led round it instead of standing there for good.
{
  let tries=0,flew=0;const deepest={cat:9,dog:9,girl:9};
  for(const season of ['winter','summer'])for(const who of ['cat','dog','girl'])for(let i=0;i<12;i++){
    const w=alone(season,who),a=w.lead(),h=i*PI/6,p={x:drift.x+Math.sin(h)*2.4,z:drift.z+Math.cos(h)*2.4};if(!nav.valid(p.x,p.z,.3)||!nav.clear(p,{x:p.x-Math.sin(h)*.8,z:p.z-Math.cos(h)*.8}))continue;
    for(const b of [w.girl,w.dog,w.cat])if(b!==a)Object.assign(b,{x:p.x+Math.sin(h)*1.4,z:p.z+Math.cos(h)*1.4,way:[],goal:null});
    Object.assign(a,{x:p.x,z:p.z,heading:h+PI,way:[],goal:null});tries++;let low=9,inside=0;const from={x:a.x,z:a.z};let gone=0;
    for(let t=0;t<4;t+=1/60){w.tick(1/60,{x:-Math.sin(h),z:-Math.cos(h)});const r=rim(a.x,a.z);low=min(low,r);if(r<.88)inside+=1/60;gone=max(gone,gap(a,from))}
    assert(inside<.05,who+' '+season+' from '+(h*57.3).toFixed(0)+': '+inside.toFixed(1)+' s inside, down to '+low.toFixed(2));deepest[who]=min(deepest[who],low);
    assert(gone>1.6,who+' stands still before it');flew+=w.emitted.filter(q=>q[0]==='bump').length>0
  }
  assert(tries>40&&flew>tries*.6,tries+' '+flew);report('the edge of the drift',JSON.stringify(deepest),'tries',tries,'flew',flew)
}
// The lens walks along the ridge with him: at the far end he is as big as at the near one.
{
  const w=alone();run(w,.2);w.G.start();assert(until(w,()=>state(w).startsWith('top'),9));const eye=[],zs=[];
  for(const z of [1,-1])for(let t=0;t<2.6;t+=1/60){step(w,0,z);if(!state(w).startsWith('top'))break;const v=w.games.view(),c=w.cat;if(!v||t<.3)continue;zs.push(c.z);eye.push(Math.hypot(v.x-Math.sin(v.yaw)*v.far-c.x,v.z+Math.cos(v.yaw)*v.far-c.z))}
  assert(max(...zs)-min(...zs)>1.8,'he does not walk it from end to end');report('ridge',min(...eye).toFixed(2),max(...eye).toFixed(2));
  assert(max(...eye)<min(...eye)*1.9,'far away he is small: the lens is '+min(...eye).toFixed(1)+' to '+max(...eye).toFixed(1)+' m from him');w.stop()
}
// Thumbs: every quarter of a second, every second, seldom, never, with the stick, and wild.
const seen={},whole=process.env.ONLY!=='crew';
if(whole)for(const season of ['winter','summer'])for(const [name,every,stick] of [['0.25',.25],['1',1],['2.5',2.5],['5',5],['never',0],['steer',0,()=>[random()*2-1,random()*2-1]],['down',0,(t,G)=>[G.run.phase==='top'?1:0,0]],['along',0,(t,G)=>[0,G.run.phase==='top'?Math.sin(t*.7)>0?1:-1:0]],['wild',.4,()=>random()<.4?[random()*2-1,random()*2-1]:[0,0]]]){
  const w=alone(season);run(w,.2);w.G.start();let next=0,s=[0,0],turn=0,rounds=0,played=[],longest=0,since=0,low=99,high=0;
  for(let t=0;t<62;t+=1/60){
    if(every&&(next-=1/60)<=0){next=every*(name==='wild'?random()*2:1);if(w.games.busy())w.use();else if(name!=='wild'||random()<.5){w.G.start()}}
    if(!every&&!w.games.busy()&&!w.cat.air)w.G.start();
    if(stick&&(turn-=1/60)<=0){turn=name==='down'?0:.5+random();s=stick(t,w.G)}
    step(w,...s);const a=w.G.acts.cat;if(a&&a.kind==='top'){low=min(low,w.cat.z);high=max(high,w.cat.z)}

    if(a&&a.kind==='dive'&&a.t<.008){played.push(a.card);rounds++;longest=max(longest,t-since);since=t}
  }
  for(const c of played)seen[c]=(seen[c]||0)+1;
  for(let i=1;i<played.length;i++)assert(played[i]!==played[i-1],'the same surprise twice running: '+played);
  if(name==='along')assert(low<9.6&&high>12.1,'he does not walk the ridge from end to end: '+low+' '+high);
  else if(name!=='steer')assert(rounds>=(every===5?3:name==='never'?2:4),name+' '+season+': only '+rounds+' rounds');
  if(played.length>=6&&name!=='wild')assert(new Set(played.slice(0,6)).size>=5,'surprises come back too early: '+played);
  report(season,name,'rounds',rounds,'cards',played.join(''),'longest',longest.toFixed(1));
  w.stop();was=new Map();run(w,1.2);clean(w,name+' '+season)
}
assert(!whole||Object.keys(seen).length===6,'never seen: '+cards.filter((c,i)=>!seen[i]));
// One round is short enough to do it again at once.
{
  const w=alone(),times=[];run(w,.2);w.G.start();let t0=w.time;
  for(let i=0;i<8;i++){until(w,()=>w.G.acts.cat&&w.G.acts.cat.kind==='climb');w.G.press();until(w,()=>w.G.acts.cat&&w.G.acts.cat.kind==='dive');until(w,()=>!w.G.acts.cat);times.push(w.time-t0);t0=w.time;w.use()}
  const mean=times.reduce((a,b)=>a+b)/8;report('a round',times.map(t=>t.toFixed(1)).join(' '));assert(mean<9.8,'a round takes '+mean.toFixed(1))
}
// ---- Called off at every moment, in every way
if(whole){
  const ways={stop:w=>w.stop(),girl:w=>w.swap('girl'),dog:w=>w.swap('dog'),
    tap(w){if(!w.games.tap({x:-3,z:4})){w.stop();w.send&&w.send({x:-3,z:4})}},hop:w=>w.hop(),
    ride(w){w.stop();w.tom.alight&&w.tom.on&&w.tom.alight()},film(w){w.antics.film('lick','cat','dog')},stick:w=>{for(let i=0;i<120;i++)step(w,-1,-.4)}};
  let n=0;
  for(const [name,go] of Object.entries(ways))for(let card=0;card<6;card++)for(let t=.1;t<13;t+=name==='stop'?.33:1.13){
    const w=alone(n%2?'winter':'summer');run(w,.15);w.G.force(card);w.G.start();
    for(let q=0;q<t;q+=1/60){if(w.G.acts.cat&&w.G.acts.cat.kind==='climb'&&!w.pressed){w.pressed=true;w.G.press()}step(w)}
    const at=state(w);was=new Map();go(w);was=new Map();n++;
    if(['stop','girl','dog'].includes(name)){for(const a of bodies(w))assert(a.y<.1||a.perch||a.air&&a.y<.6,name+' at '+at+' leaves '+(a===w.girl?'the girl':a===w.dog?'Lili':'him')+' at '+a.y.toFixed(2));assert(!w.games.busy())}
    until(w,()=>!w.games.busy(),40);run(w,3.4);if(!w.games.busy())clean(w,name+' at '+at)
  }
  report('called off',n,'times')
}
// ---- Several players
const kinds=y=>y.players.map(p=>{const G=p.walk.games.find('slide');return ['cat','red'].map(h=>G.acts[h]?G.acts[h].kind+(G.acts[h].kind==='dive'?G.acts[h].card:''):'-').join('/')}).join(' ');
const slide=p=>p.walk.games.find('slide'),body2=p=>p.crew.body(p.hero);
const free=(p,why)=>{for(const h of ['girl','dog','cat','red'])if(p.crew.here(h)||h===p.hero){const a=p.crew.body(h);if(!a)continue;assert(!(a.fun&&a.fun.slide)&&!a.tilt&&!a.cradle,p.hero+' sees something left on '+h+' '+why);assert(a.y<.12||a.perch,p.hero+' sees '+h+' at '+a.y.toFixed(2)+' '+why)}};
for(const lag of [[.03,.12],[.3,.9]])for(const team of [['cat','girl'],['cat','dog'],['cat','red'],['cat','red','girl','dog'],['red','girl','dog']]){
  const y=post({season:lag[0]>.1?'winter':'summer',lag}),ps=team.map((h,i)=>y.join(h,'P'+i));
  // The two whom nobody plays are near as well: on the strap, or trotting along.
  for(const p of ps){Object.assign(p.walk.girl,{x:-5.2,z:7.8});Object.assign(p.walk.dog,{x:-5.6,z:8.6})}
  for(const p of ps){const b=p.crew.body(p.hero);Object.assign(b,p.hero==='girl'?{x:-5.2,z:7.8}:p.hero==='dog'?{x:-6.6,z:11.6}:{x:-7+ps.indexOf(p)*.5,z:7.6})}y.run(1.2);
  const cats=ps.filter(p=>p.hero==='cat'||p.hero==='red'),clock=new Map(),met=new Set();let caught=0,rode=0,offered=0;
  y.each=()=>{for(const p of ps){const G=slide(p);for(const h of ['cat','red']){const a=G.acts[h];if(a&&a.kind==='dive'){met.add(p.hero+':'+a.card);if(a.card===5&&p.hero==='girl')caught++;if(a.card===4&&p.hero==='dog')rode++}}
    for(const h of ['girl','dog','cat','red']){const b=p.crew.body(h);if(b&&(p.crew.here(h)||h===p.hero))assert(b.y<3.8&&b.y>-.5&&!(h==='girl'&&b.y>.3),p.hero+' sees '+h+' at '+b.y)}}};
  for(let i=0;i<220;i++){
    for(const p of cats)if(!slide(p).run.on)slide(p).start();else if(random()<.5)p.walk.use();
    const g=ps.find(p=>p.hero==='girl');
    // She opens her arms now and then.
    if(g){const o=g.walk.action();if(o&&o.id==='slide-catch'){offered++;if(i%46<16)g.walk.use()}}
    y.run(.4)
  }
  if(team.includes('girl')){assert(offered>0,'she never sees her button');assert(caught>0,'she never catches him '+team)}
  if(team.includes('dog'))assert(rode>0,'Lili never looks for him '+team+[...met]);
  for(const p of cats)slide(p).release();const g=ps.find(p=>p.hero==='girl');if(g)g.walk.stop();y.each=null;y.run(9);for(const p of ps)free(p,team+' '+lag);
  // The avalanche fills them all, on every screen.
  for(const p of ps)assert(slide(p).prints.length>0||slide(p).now.swept,p.hero+' sees no holes');
  assert(ps.every(p=>abs(slide(p).prints.length-slide(ps[0]).prints.length)<=1),'not the same holes for all: '+ps.map(p=>slide(p).prints.length));
  report(team.join('+'),'lag',lag[0],[...met].join(' '),'arms',offered);
  // Somebody comes later and sees the holes of the others.
  const left=['girl','dog','cat','red'].find(h=>!team.includes(h));
  if(left){const q=y.join(left,'Late');y.run(3);assert(slide(q).prints.length>0||!ps.every(p=>slide(p).prints.length),'whoever comes later sees no holes')}
  // One goes away in the middle of his flight.
  const p=cats[0];slide(p).start();y.run(3.4);p.walk.use();y.run(1.3);y.leave(p);y.run(6);
  // Another game may make somebody hop just now: she comes down again within a moment.
  for(let i=0;;i++){try{for(const q of y.players)free(q,'after '+p.hero+' has left');break}catch(e){if(i===5)throw e;y.run(.5)}}
}
// The one who holds him has enough of it, or is called away: he hops down, nobody hangs in the air.
for(const [hero,card] of [['dog',4],['girl',5]])for(const how of ['stop','stick','leave','swap'])for(const e of [.3,1.2,2.4,3.4]){
  const y=post({season:'winter',lag:[.05,.2]}),c=y.join('cat','C'),p=y.join(hero,'P'),G=slide(c),why=[hero,how,e].join(' ');
  for(const q of [c,p]){Object.assign(q.walk.girl,{x:-5.3,z:9.2});Object.assign(q.walk.dog,{x:-7,z:11.6})}Object.assign(c.walk.cat,{x:-7,z:7.7});y.run(1);
  G.start();let n=0,arms=0;while(!(G.acts.cat&&G.acts.cat.kind==='dive'&&G.acts.cat.t-entry(G.acts.cat)>e)&&n++<900){
    const o=p.walk.action();if(o&&o.id==='slide-catch'&&!arms){arms=1;p.walk.use()}
    G.force(card);if(G.acts.cat&&G.acts.cat.kind==='top'&&G.acts.cat.t>1)c.walk.use();y.run(1/30)}
  assert(G.acts.cat&&G.acts.cat.card===card,why+': another surprise '+(G.acts.cat&&G.acts.cat.card));
  if(how==='stop')p.walk.stop();else if(how==='leave')y.leave(p);else if(how==='swap')y.move(p,hero==='dog'?'girl':'dog');
  if(how==='stick')y.run(1.2,q=>q===p?{x:1,z:0}:null);
  y.run(how==='leave'||hero==='girl'?6:2.4);for(const q of y.players)free(q,why)
}
// Two cats, one after the other: whoever has come out stays there and looks, the next one does not come out in him.
for(const season of ['winter','summer'])for(const first of ['cat','red'])for(let card=0;card<6;card++){
  const y=post({season,lag:[.03,.12]}),a=y.join(first,'A'),b=y.join(first==='cat'?'red':'cat','B');
  for(const p of [a,b]){Object.assign(p.walk.girl,{x:-3.4,z:5.2});Object.assign(p.walk.dog,{x:-3,z:5.8})}Object.assign(body2(a),{x:-7,z:7.7});Object.assign(body2(b),{x:-6.2,z:7.3});y.run(1);
  const go=p=>{const G=slide(p);G.start();for(let n=0;n<700&&!(G.acts[p.hero]&&G.acts[p.hero].kind==='dive');n++){G.force(card);if(G.acts[p.hero]&&G.acts[p.hero].kind==='top'&&G.acts[p.hero].t>.6)p.walk.use();y.run(1/30)}assert(G.acts[p.hero],p.hero+' does not slide');for(let n=0;n<400&&G.acts[p.hero];n++)y.run(1/30);G.release()};
  go(a);const at={x:body2(a).x,z:body2(a).z};go(b);let near=9;for(let n=0;n<12;n++){y.run(1/30);near=min(near,gap(body2(b),a.crew.body(a.hero)),gap(a.crew.body(b.hero),at))}
  assert(near>.55,season+' '+cards[card]+': '+b.hero+' comes out '+near.toFixed(2)+' m from '+a.hero)
}
// A word gets lost on the way, another one comes twice.
{
  const y=post({season:'winter',lag:[.05,.5]}),ps=['cat','red','girl','dog'].map(h=>y.join(h,h));
  for(const p of ps){Object.assign(p.walk.girl,{x:-5.2,z:7.8});Object.assign(p.walk.dog,{x:-6.6,z:11.7});const b=p.crew.body(p.hero);if(p.hero==='cat'||p.hero==='red')Object.assign(b,{x:p.hero==='cat'?-7:-6.4,z:7.6});
    const hear=p.walk.games.hear;p.walk.games.hear=(h,v)=>{const q=random();if(q<.25)return;hear(h,v);if(q>.75)hear(h,v)}}
  y.run(1.2);
  for(let i=0;i<260;i++){for(const p of ps.slice(0,2))if(!slide(p).run.on)slide(p).start();else if(random()<.5)p.walk.use();const o=ps[2].walk.action();if(o&&o.id==='slide-catch'&&i%50<20)ps[2].walk.use();y.run(.4)}
  for(const p of ps){slide(p).release();if(p.hero==='girl')p.walk.stop()}y.run(46);for(const p of ps)free(p,'on a line that loses words')
}
console.log('PASS · the slide: thumbs, six surprises, called off at any moment, one to four players')
