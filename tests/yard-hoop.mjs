// Basketball in Node: every way of the ball, one to four players on a slow post, the friends of the
// game, leaving and coming in the middle, stop() at any moment. No page, see yard-post.mjs.
import assert from 'node:assert/strict';
import {post,nav,gap,random,reseed} from './yard-post.mjs';
import {list} from '../src/yard/games.js';
import {court,blocks} from '../src/yard/layout.js';
import * as F from '../src/yard/play/hoop-flight.js';
import {hoopMedals,home} from '../src/yard/play/hoop.js';
import {medals} from '../src/yard/play/rules.js';

const heroes=['girl','dog','cat','red'],say=t=>console.log('ok',t),G=p=>p.walk.games.find('hoop'),own=p=>p.walk.lead(),still={x:0,z:0};
const put=(a,x,z,h=0)=>Object.assign(a,{x,z,heading:h,way:[],goal:null});
const until=(y,f,most,input)=>{for(let t=0;t<most;t+=.1){if(f())return t;y.run(.1,input)}return -1};
const count=(p,what)=>p.log.filter(([n,d])=>n==='game'&&d.game==='hoop'&&d.what===what).length;
// After everything: on the ground, in a free place, nothing left of a pose, and one ball in the court.
function calm(p,why){
  const w=p.walk,g=G(p);
  for(const h of heroes){
    const b=g.body(h),j=h==='cat'||h==='red'?h===(w.skin||'cat')?w.tom:w.mate:null;if(!b||w.away(b)||j&&(!j.out||j.on||j.den))continue;
    if(b.perch||b.air)continue;
    assert(Math.abs(b.y-.018)<.03,`${why}: ${h} hangs at ${b.y}`);assert(nav.valid(b.x,b.z,.12),`${why}: ${h} stands in something ${b.x.toFixed(2)} ${b.z.toFixed(2)}`)
  }
  assert(F.within(g.core,.05),why+': the ball has left the court')
}
const bare=(p,why)=>{for(const h of heroes){const b=G(p).body(h);if(b)assert(!(b.fun&&b.fun.hoop)&&!(b.fx&&b.fx.hoop)&&!b.sink&&!b.bank&&!b.tilt&&!b.creep&&!b.wiggle,`${why}: ${h} is left in his pose`)}};

// ---- The ways of the ball
{
  let n=0;const o={},ids=F.ends;
  for(let hoop=0;hoop<2;hoop++)for(let out=0;out<ids.length;out++)for(let seed=0;seed<60;seed++){
    const x=court.x0+.4+random()*(court.x1-court.x0-.8),z=court.z0+.3+random()*(court.z1-court.z0-.8),s={x,y:1.2,z,hoop,out,seed},p=F.shoot(s),r=F.rings[hoop];n++;
    assert.equal(p.goal>=0,F.goes(out),ids[out]);assert(p.T<11&&p.T>2,'it takes '+p.T);
    if(p.goal>=0){p.at(p.goal,o);assert(Math.hypot(o.x-r.x,o.z-r.z)<.08&&Math.abs(o.y-F.RIM)<.12,`${ids[out]}: not through the ring ${o.x-r.x} ${o.y} ${o.z-r.z}`)}
    let l=null;for(let t=0;t<=p.T;t+=1/60){
      p.at(t,o);assert(o.y>=F.low-1e-6&&o.y<6,`${ids[out]}: at ${o.y}`);if(l)assert(Math.hypot(o.x-l.x,o.y-l.y,o.z-l.z)<.26,`${ids[out]} jumps at ${t}`);
      // Never through the board: it hangs behind the ring.
      if(l&&o.y>F.RIM-.05&&o.y<F.RIM+.62&&Math.abs(o.z-r.z)<.62){const a=(l.x-r.x)*r.dir+.27,b=(o.x-r.x)*r.dir+.27;assert(a*b>0||ids[out]==='over',`${ids[out]} through the board at ${t} from ${x} ${z}`)}
      l={x:o.x,y:o.y,z:o.z}
    }
    assert(nav.valid(p.end.x,p.end.z,.1)&&heroesReach(p.end),`${ids[out]}: nobody gets at it ${p.end.x} ${p.end.z}`);
    p.at(p.T,o);assert(Math.abs(o.x-p.end.x)<1e-6);for(let i=1;i<p.cues.length;i++)assert(p.cues[i].t>=p.cues[i-1].t);
    const q=F.shoot(s);assert.deepEqual([q.T,q.goal,q.end],[p.T,p.goal,p.end],'another way on another screen')
  }
  say(n+' ways of the ball')
}
function heroesReach(e){for(let i=0;i<12;i++)if(nav.valid(e.x+Math.sin(i)*.5,e.z+Math.cos(i)*.5,.26))return true;return false}
assert.equal(new Set(hoopMedals.map(m=>m.id)).size,3);for(const m of hoopMedals)assert(medals.includes(m)&&m.name.split(' ').length<=3);
assert.equal(list.filter(g=>g[0]==='hoop').length,1);

// ---- One player, whoever he is, in both seasons: the button, the scale, every end, and off again
for(const season of ['summer','winter'])for(const who of ['girl','dog','cat']){
  reseed(40+who.length);const y=post({season}),p=y.join(who,'A'),w=p.walk,g=G(p),a=own(p);y.run(.4);
  assert(w.games.menu().some(c=>c.id==='hoop'&&c.title==='Баскетбол'));
  put(a,home.x+1.6,home.z+1);if(who!=='cat')put(who==='girl'?w.dog:w.girl,home.x+2.4,home.z+1.6);else{put(w.girl,home.x+3,home.z+1.6);put(w.dog,home.x+3.4,home.z+2)}
  y.run(.1);assert.equal(w.action()&&w.action().id,'hoop-go',who+': '+(w.action()&&w.action().id));
  w.use();assert(until(y,()=>g.holder()===who,4)>=0,who+' does not get it');assert.equal(w.action().id,'hoop-shoot');assert(w.action().hold);
  // Running with it: it comes along.
  y.run(1,()=>({x:-1,z:0}));assert.equal(g.holder(),who);assert(gap(g.core,a)<.75,'the ball stays behind');assert(a.fun&&a.fun.hoop);
  // A finger that stays: the scale runs, then he throws.
  put(a,g.home.x-3,-27.2,-Math.PI/2);y.run(.2);w.button();y.run(.3);w.button();assert(w.grab(true),'the button is not held');y.run(.2);const s1=w.games.gauge();assert(s1&&s1.to>s1.from+.1,'no scale');assert(w.games.busy());
  const x=a.x;y.run(.5,()=>({x:1,z:0}));assert(Math.abs(a.x-x)<.12,'he runs while he aims');
  until(y,()=>{const s=w.games.gauge();return s.value>s.from+.02&&s.value<s.to-.02},4);const n=g.core.n;w.grab(false);y.run(.05);assert(!w.games.gauge());assert.equal(g.core.n,n+1);assert(['swish','bank','dance','stuck'].includes(F.ends[g.core.shot.out]),F.ends[g.core.shot.out]);
  assert(until(y,()=>g.core.total===1,6)>=0,'no stroke on the board');assert.equal(count(p,'goal'),1);
  // His own feet again within three seconds.
  until(y,()=>!w.games.busy()&&!w.games.has(a),4);const x1=a.x;y.run(.5,()=>({x:1,z:0}));assert(a.x>x1+.3||g.riding,'he cannot walk');
  // Two taps do the same as a long press.
  assert(until(y,()=>g.holder(),25,q=>g.core.where==='lie'?null:null)>=0||g.fetch());if(g.holder()!==who){until(y,()=>{if(!g.holder()&&!g.my.seek)g.fetch();else if(g.holder()!==who&&!g.my.ask)g.ask();return g.holder()===who},30)}
  assert.equal(g.holder(),who,'he never gets it back');
  put(a,1.5,-26,-2);w.use();assert(w.games.busy());y.run(.4);assert(w.games.busy(),'a tap ends it');w.use();y.run(.1);assert(!g.my.charge,'the second tap does not');
  // Every end once.
  for(const e of F.ends){
    until(y,()=>g.core.where!=='air'&&!w.games.busy()&&g.my.after<=0,14);if(g.holder()!==who){g.release();const q={x:g.core.x,z:g.core.z};if(g.core.where==='held'){const b=g.body(g.holder());q.x=b.x;q.z=b.z}g.take(who)}
    put(a,2.2,-28,-Math.PI/2);y.run(.2);const t=g.core.total;assert(g.force(e),'he has no ball for '+e);const down=until(y,()=>g.core.done,9);assert(down>=0,e+' never ends');y.run(.1);assert.equal(g.core.total,t+(F.goes(F.ends.indexOf(e))?1:0),e);
    let up=0;until(y,()=>{up=Math.max(up,a.y);return !w.games.busy()&&!g.core.rider},6);if(e==='swish'&&who==='cat')assert(up>1.2,'he does not hang in the net: '+up);y.run(.4);calm(p,who+' '+e)
  }
  // Out of the court it stays behind, and nothing is left on anybody.
  until(y,()=>g.core.where!=='air',12);if(g.holder()!==who){g.release();g.take(who)}put(a,4.9,-20.6);y.run(1);assert.notEqual(g.holder(),who);
  heroes.forEach((h,i)=>{const b=g.body(h);if(b)put(b,-2+i*.7,-12)});y.run(7);assert(!w.games.has(w.dog)&&!w.games.has(w.girl));bare(p,who+' away');calm(p,who+' away');
  say(`${season}, ${who}: every end`)
}

// ---- Alone it is a game as well: the friends fetch it, throw it over and try it themselves
for(const who of ['girl','dog','cat']){
  reseed(7);const y=post({season:'summer'}),p=y.join(who,'A'),w=p.walk,g=G(p),a=own(p);y.run(.4);heroes.forEach((h,i)=>{const b=g.body(h);if(b)put(b,4+i*.8,-25)});
  g.take(who);let passes=0,shots=0,rests=0;const seen=new Set();let was=0;
  for(let t=0;t<150;t+=.1){
    y.run(.1);if(g.core.n!==was){was=g.core.n;if(g.core.where==='held')seen.add(g.holder());if(g.core.kind==='pass'&&g.core.by!==who)passes++;if(g.core.kind==='shot'&&g.core.by!==who)shots++}
    if(g.holder()===who&&g.core.t>1&&!g.my.charge)g.force(random()<.5?'dance':'front');
    if(g.core.where==='lie')rests++
  }
  assert(passes>=3,who+': nobody throws it over, '+passes);assert(shots>=1,who+': nobody else tries');assert(seen.size>=2);calm(p,who+' with friends');
  say(`${who} with the friends of the game: ${passes} passes, ${shots} throws of their own, ${g.core.total} strokes`)
}

// ---- Three in a row, from the middle, over the head
{
  const y=post(),p=y.join('girl','A'),w=p.walk,g=G(p),a=own(p),got=()=>p.log.filter(([n,d])=>n==='game'&&d.what==='medal').map(([,d])=>d.id);y.run(.3);
  const throw_=(x,z,h,e)=>{until(y,()=>g.core.where!=='air',12);if(g.holder()!=='girl'){g.release();g.take('girl')}put(a,x,z,h);y.run(.05);g.force(e);until(y,()=>g.core.done,8);y.run(.2)};
  throw_(1,-27,-1.5,'swish');throw_(1,-27,-1.5,'front');throw_(1,-27,-1.5,'swish');throw_(1,-27,-1.5,'bank');assert.deepEqual(got(),[]);throw_(1,-27,-1.5,'dance');assert.deepEqual(got(),['hoop-three']);
  throw_(5.4,-27.2,-1.5,'swish');assert.deepEqual(got(),['hoop-three','hoop-far']);
  throw_(1.4,-27.2,1.5,'swish');assert.deepEqual(got(),['hoop-three','hoop-far','hoop-back','hoop-three'].slice(0,got().length));assert(got().includes('hoop-back'));
  // Ten together: everybody dances.
  while(g.core.total<10)throw_(1,-27,-1.5,'swish');assert(p.log.some(([n,d])=>n==='game'&&d.what==='goal'&&d.ten));assert(g.core.party>0);
  // Whoever often misses has it easier.
  g.my.miss=0;const z0=g.zone(g.pick(a),a,0),z1=g.zone(g.pick(a),a,4);assert(z1.to-z1.from>(z0.to-z0.from)*1.5);const near=g.zone({hoop:0,back:false,d:1.5},a),far=g.zone({hoop:0,back:false,d:8},a);assert(near.to-near.from>far.to-far.from+.15);
  say('medals, ten strokes, a kind scale')
}

// ---- Several players, a good line and a bad one: the same ball, the same strokes
for(const lag of [[.03,.12],[.2,.8]])for(const crew of [['girl','dog'],['girl','cat'],['dog','cat'],['cat','red'],['girl','dog','cat','red']]){
  reseed(11);const y=post({season:'summer',lag}),all=crew.map((h,i)=>y.join(h,'ABCD'[i]));y.run(1.5);all.forEach((p,i)=>{const w=p.walk;heroes.forEach((h,k)=>{const b=G(p).body(h);if(b&&!w.away(b))put(b,3+k*1.1,-25.4)})});y.run(1.2);
  const [A,B]=all;G(A).take(A.hero);y.run(lag[1]+.5);for(const p of all)assert.equal(G(p).holder(),A.hero,p.hero+' does not see who has it');
  // «Мне!» and «Пас!»
  assert.equal(B.walk.action()&&B.walk.action().id,'hoop-ask',B.hero+': '+(B.walk.action()&&B.walk.action().id));B.walk.use();y.run(lag[1]+.3);assert.equal(A.walk.action().id,'hoop-pass');A.walk.use();
  assert(until(y,()=>all.every(p=>G(p).holder()===B.hero),5)>=0,'the pass does not arrive: '+all.map(p=>G(p).holder()));
  // «Цап!»
  put(own(A),own(B).x+.9,own(B).z);y.run(1.3+lag[1]);assert.equal(A.walk.action()&&A.walk.action().id,'hoop-snatch');A.walk.use();y.run(lag[1]+.4);assert(all.every(p=>G(p).holder()===A.hero),'snatched');
  // The same throw everywhere, at the same moment of his clock.
  for(const e of ['dance','over','swish']){
    if(G(A).holder()!==A.hero){until(y,()=>all.every(p=>G(p).core.where!=='air'),14);G(A).release();y.run(.2);G(A).take(A.hero);y.run(lag[1]+.4)}
    put(own(A),1.8,-26.6,-1.6);y.run(.3);G(A).force(e);y.run(lag[1]+.4);const q=all.map(p=>G(p).core);assert(q.every(c=>c.kind==='shot'&&c.shot.seed===q[0].shot.seed&&c.shot.out===q[0].shot.out),'another throw');
    assert(Math.max(...q.map(c=>c.t))-Math.min(...q.map(c=>c.t))<lag[1]+.35,'out of time');until(y,()=>all.every(p=>G(p).core.done),10);y.run(.5)
  }
  y.run(7,p=>p===A?{x:0,z:0}:null);assert.equal(new Set(all.map(p=>G(p).core.total)).size,1,'strokes '+all.map(p=>G(p).core.total));all.forEach(p=>calm(p,crew.join()));
  // Whoever comes later sees the ball and the strokes. Whoever goes with it leaves it here.
  if(crew.length===2){
    const free=heroes.find(h=>!crew.includes(h)),C=y.join(free,'C');y.run(9);assert.equal(G(C).core.total,G(A).core.total,'the late one sees other strokes');
    G(A).release();G(A).take(A.hero);y.run(lag[1]+.5);assert.equal(G(C).holder(),A.hero);y.leave(A);y.run(12);const l=[B,C].map(p=>G(p));assert.equal(l[0].holder(),l[1].holder(),'two screens, two balls');[B,C].forEach(p=>calm(p,'one has gone'));
    for(const p of [B,C])assert(!G(p).holder()||G(p).body(G(p).holder()),'nobody has it')
  }
  say(`${crew.join('+')}, late ${lag[1]} s`)
}
// ---- Two at the ball in the same moment: one of them has it, on every screen the same
{
  const y=post({lag:[.2,.5]}),a=y.join('girl','A'),b=y.join('dog','B');y.run(1.5);put(own(a),5,-26.5);put(own(b),6.2,-26.5);y.run(1);G(a).take('girl');G(b).take('dog');y.run(3);assert.equal(G(a).holder(),G(b).holder());assert.equal(G(a).holder(),'girl');say('two at once')
}
// ---- He changes his hero in the middle of it: the friend has the ball now and throws it over
{
  const y=post({season:'winter'}),p=y.join('girl','A'),w=p.walk,g=G(p);y.run(.4);put(w.girl,3,-27);put(w.dog,4.4,-26);g.take('girl');y.run(.4);y.move(p,'dog');y.run(.2);assert.equal(g.holder(),'girl');
  assert(until(y,()=>g.core.by!=='girl'||g.core.where==='air',12)>=0,'she keeps it');y.run(8);calm(p,'another hero');say('another hero')
}
// ---- The season changes while the ball is in the air: a new yard, a new game, the same players
{
  for(const at of [.4,1.2,2.6]){
    const y=post({season:'summer'}),all=[y.join('girl','A'),y.join('cat','B')];y.run(1.2);put(own(all[0]),1.8,-27,-1.5);put(own(all[1]),3,-25);G(all[0]).take('girl');y.run(.4);G(all[0]).force('swish');y.run(at);
    // The old walk is stopped, as the page does it, then a new one takes its place.
    for(const p of all){const at=p.crew.seen;p.walk.stop();const w=p.dress('winter');p.crew.bind(w);if(p.hero==='girl')w.who='girl';else{w.who='girl';w.swap('cat')}}
    y.run(2);all.forEach(p=>{bare(p,'a new season');calm(p,'a new season')});put(own(all[0]),home.x+.4,home.z+.6);y.run(.6,p=>p===all[0]?{x:-.3,z:-.3}:null);if(!G(all[0]).holder())G(all[0]).fetch();assert(until(y,()=>all.every(p=>G(p).holder()),6)>=0,'no ball in the new yard');assert.equal(G(all[0]).holder(),G(all[1]).holder())
  }
  say('another season')
}
// ---- stop() at any moment, thumbs that do anything
{
  for(const who of ['girl','dog','cat'])for(const e of ['swish','dance','bonk','over'])for(const at of [0,.1,.5,1,1.4,2,2.6,3.2]){
    const y=post({season:at>1?'winter':'summer'}),p=y.join(who,'A'),w=p.walk,g=G(p);y.run(.2);put(own(p),1.6,-27.6,-1.5);g.take(who);y.run(.1);if(at===0)g.begin();else g.force(e);y.run(at);w.stop();assert(!w.games.busy(),'still busy');assert(!w.games.view(1.3));bare(p,`${who} ${e} stopped at ${at}`);y.run(.6);calm(p,`${who} ${e} stopped at ${at}`)
  }
  say('stop() at any moment');reseed(99);
  for(const crew of [['girl'],['dog'],['cat'],['girl','dog','cat','red'],['girl','cat']]){
    const y=post({season:crew.length%2?'winter':'summer',lag:[.03,.3]}),all=crew.map((h,i)=>y.join(h,'ABCD'[i])),way={};y.run(1);all.forEach((p,i)=>put(own(p),3+i,-26));
    for(let i=0;i<260;i++){
      for(const p of all){const w=p.walk,q=random();if(q<.3)w.use();else if(q<.36)w.hop();else if(q<.4)w.grab(true);else if(q<.5)w.grab(false);else if(q<.52)w.stop();else if(q<.56){const t=w.games.things()[0];if(t&&t.tap)t.tap()}
        const a=own(p);way[p.hero]=random()<.45?{x:0,z:0}:a.z>-23||a.x<-3||a.x>14?{x:Math.sign(5.5-a.x)*.7,z:-.8}:{x:random()*2-1,z:random()*2-1}}
      y.run(.35,p=>way[p.hero]);for(const p of all)assert(F.within(G(p).core,.05))
    }
    y.run(12);const n=all.map(p=>G(p).core.total);assert(Math.max(...n)-Math.min(...n)<=1,'strokes '+n);all.forEach(p=>calm(p,'thumbs '+crew));say(`thumbs of ${crew}: ${n[0]} strokes`)
  }
}
console.log('PASS · basketball')
