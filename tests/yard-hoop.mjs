// Basketball in Node: every way of the ball, one to four players on a slow post, the friends of the
// game, leaving and coming in the middle, stop() at any moment. No page, see yard-post.mjs.
import assert from 'node:assert/strict';
import {post,nav,gap,random,reseed} from './yard-post.mjs';
import {list} from '../src/yard/games.js';
import {court,blocks} from '../src/yard/layout.js';
import * as F from '../src/yard/play/hoop-flight.js';
import {hoopMedals,home} from '../src/yard/play/hoop.js';
import {medals} from '../src/yard/play/rules.js';
import {makeAim,runs,judge,spots,MINUTE} from '../src/yard/play/hoop-aim.js';
import {makePro} from '../src/pro.js';
import {freely} from '../src/tickets.js';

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
// Turns the clock in small steps until the little ball is in the middle of the green.
const green=(y,p)=>{for(let i=0;i<600;i++){const s=p.walk.games.gauge();if(s&&s.value>s.from+.03&&s.value<s.to-.03)return true;y.run(1/60)}assert.fail('it never comes into the green')};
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
assert.equal(new Set(hoopMedals.map(m=>m.id)).size,5);for(const m of hoopMedals)assert(medals.includes(m)&&m.name.split(' ').length<=3);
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
  put(a,2.55,-27.2,-Math.PI/2);y.run(.2);w.button();y.run(.3);w.button();assert(w.grab(true),'the button is not held');y.run(.2);const s1=w.games.gauge();assert(s1&&s1.to>s1.from+.1,'no scale');assert(w.games.busy());
  const x=a.x;y.run(.5,()=>({x:1,z:0}));assert(Math.abs(a.x-x)<.12,'he runs while he aims');
  green(y,p);const n=g.core.n;w.grab(false);y.run(.05);assert(!w.games.gauge());assert.equal(g.core.n,n+1);assert(['swish','bank','dance','stuck'].includes(F.ends[g.core.shot.out]),F.ends[g.core.shot.out]);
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
  const throw_=(x,z,h,e)=>{until(y,()=>g.core.where!=='air',12);if(g.holder()!=='girl'){g.release();g.take('girl')}put(a,x,z,h);g.my.look=0;y.run(.05);g.force(e);until(y,()=>g.core.done,8);y.run(.2)};
  throw_(1,-27,-1.5,'swish');throw_(1,-27,-1.5,'front');throw_(1,-27,-1.5,'swish');throw_(1,-27,-1.5,'bank');assert.deepEqual(got(),[]);throw_(1,-27,-1.5,'dance');assert.deepEqual(got(),['hoop-three']);
  throw_(5.4,-27.2,-1.5,'swish');assert.deepEqual(got(),['hoop-three','hoop-far']);
  throw_(1.4,-27.2,1.5,'swish');assert.deepEqual(got(),['hoop-three','hoop-far','hoop-back','hoop-three'].slice(0,got().length));assert(got().includes('hoop-back'));
  // Ten together: everybody dances.
  while(g.core.total<10)throw_(1,-27,-1.5,'swish');assert(p.log.some(([n,d])=>n==='game'&&d.what==='goal'&&d.ten));assert(g.core.party>0);
  // Whoever often misses has it easier, and it never lies in the same place twice.
  const zone=(d,flat=0)=>g.aim.zone({d,flat}),wide=(d,flat)=>{let n=0;for(let i=0;i<60;i++){const z=zone(d,flat);n+=(z.to-z.from)/60}return n};
  for(let i=0;i<9;i++)g.aim.done(true);let was=-1;const got_=new Set();for(let i=0;i<80;i++){const z=zone(3);assert.notEqual(z.place,was,'the same place twice');was=z.place;got_.add(z.place);assert(z.from>=.03&&z.to<=.98&&z.to-z.from<.2)}assert.equal(got_.size,3);
  const w0=wide(3);for(let i=0;i<9;i++)g.aim.done(false);assert(wide(3)>w0*1.4,'no mercy');assert(wide(1.6)>wide(7)*1.25);assert(wide(3)>wide(3,1)*1.15);assert(zone(1.6).half>zone(7).half*1.1);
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

// ---- How often does one hit? A hand that lets go for the middle of the green, but its guess is off by
// half of the time it needs, and one that only presses when it sees the green. Neither may have it easy.
{
  reseed(5);const N=()=>Math.sqrt(-2*Math.log(random()+1e-9))*Math.cos(6.2832*random()),table=[];
  const share=(lag,o,reads,n=1500)=>{
    const aim=makeAim({random});let hit=0,near=0;
    for(let i=0;i<n;i++){
      const z=aim.zone(o),c={t:0,u:0,v:0,...z,mid:(z.from+z.to)/2,width:z.to-z.from},k={...c},into=q=>q.v>=q.from&&q.v<=q.to;let enter=-1,mid=-1;
      // Half a second to look where it is.
      for(let T=0;mid<0&&T<9;T+=1/120){const v=k.v,was=into(k);runs(k,1/120);if(T<.45)continue;if(enter<0&&into(k)&&!was)enter=T;const m=(k.from+k.to)/2;if(enter>=0&&(v-m)*(k.v-m)<=0)mid=T}
      const at=reads?mid+N()*lag*.5:enter+lag*(1+.25*N());while(c.t<at)runs(c,1/120);
      const e=F.ends[judge(c,c.v,random())],ok=F.goes(F.ends.indexOf(e));if(ok)hit++;if(e==='tease'||e==='dance')near++;aim.done(ok)
    }
    return [hit/n,near/n]
  };
  for(const d of [2,3,4.5,7])for(const lag of [.12,.25])for(const reads of [true,false]){const [hit,near]=share(lag,{d},reads);table.push(`${d} m ${lag*1000} ms ${reads?'reckons':'only sees'} ${Math.round(hit*100)}%`);
    assert(hit>.12&&hit<.78,'too easy or too hard: '+table[table.length-1]);if(reads)assert(near>.2,'nothing dances on the ring')}
  const all=[2,3,4.5].map(d=>(share(.12,{d},true)[0]+share(.25,{d},true)[0])/2),mean=(all[0]+all[1]+all[2])/3;assert(mean>.45&&mean<.7,'about half: '+mean);
  say(table.join(', '))
}
const pro=(open=true)=>makePro({read:()=>open?{open:{hoop:1}}:null,write(){}}),paid=[],given=(open)=>({pro:pro(open),tickets:Object.assign({},freely,{fee(id,then){paid.push(id);then();return true}})}),cardOf=w=>w.games.menu().find(c=>c.id==='hoop-pro');
const fives=(p,phase)=>p.log.filter(([n,d])=>n==='game'&&d.game==='hoop'&&d.what==='five'&&d.phase===phase);
// He throws as soon as he can: `e` says what comes of it.
const one=(y,p,e)=>{const g=G(p);assert(until(y,()=>g.five.ready()||!g.five.running(),9)>=0,p.hero+' does not get to the next spot: '+g.holder()+' '+g.core.where);if(!g.five.running())return;g.begin();y.run(.6);assert(g.my.charge,'no scale');g.my.charge=null;assert(g.force(e));until(y,()=>g.core.done||g.core.kind!=='shot'||!g.five.running(),8)};
// ---- «Пять точек»: it opens, a goal from every spot, the burning ball, and off again
for(const who of ['girl','dog','cat']){
  reseed(3);const q=given(false),y=post({season:who==='dog'?'winter':'summer',given:q}),p=y.join(who,'A'),w=p.walk,g=G(p),a=own(p);y.run(.4);put(a,3,-26);
  assert(/три гола/.test(cardOf(w).off));for(let i=0;i<3;i++){until(y,()=>g.core.where!=='air',12);if(g.holder()!==who){g.release();g.take(who)}put(a,1.5,-26.4,-2);y.run(.05);g.force('bank');until(y,()=>g.core.done,8);y.run(.2)}
  assert(q.pro.open('hoop'));assert.equal(count(p,'hot'),1);until(y,()=>g.core.where!=='air',12);if(g.holder()!==who){g.release();g.take(who)}
  const c=cardOf(w);assert.equal(c.off,'');assert(c.pro&&c.ticket==='pro');put(a,c.at.x+.5,c.at.z+.3);paid.length=0;c.then();assert.deepEqual(paid,['pro']);assert(g.five.running()&&w.games.busy());y.run(3);assert.equal(g.five.own().left,MINUTE,'the clock runs before he has begun');
  let burnt=false;for(let i=0;i<14&&g.five.running();i++){one(y,p,i===1?'front':i===2?'bank':'swish');if(i===1)assert.equal(g.five.own().got,1,'a miss counts');burnt=burnt||g.core.hot}
  assert(burnt,'it never burns');assert.equal(fives(p,'end').length,1);const end=fives(p,'end')[0][1];assert(end.won&&end.n===5&&end.best&&end.time<MINUTE,JSON.stringify(end));assert.equal(q.pro.best('hoop'),end.time);assert(p.log.some(([n,d])=>n==='game'&&d.what==='medal'&&d.id==='hoop-pro'));
  y.run(4);assert(!w.games.busy()&&!g.five.runner());const x=a.x;y.run(.6,()=>({x:1,z:0}));assert(a.x>x+.3,'he cannot walk');
  // Another one, and he does nothing but miss: a kind word at the end, and one more go.
  put(a,1,-29);cardOf(w).then();if(!g.five.running()){until(y,()=>!cardOf(w).off,9);cardOf(w).then()}let n=0;while(g.five.running()&&n++<40)one(y,p,n===3?'bank':n%2?'tease':'front');const l=fives(p,'end').pop()[1];assert(!l.won&&l.n===1,JSON.stringify(l));assert(n>7,'only '+n+' throws in a minute');
  y.run(1.5);assert.equal(w.action().id,'hoop-again');w.use();assert(g.five.running());y.run(2);
  // The stick for a good second, and he is free. stop() at any moment as well.
  y.run(2.4,()=>({x:0,z:1}));assert(!g.five.running(),'he cannot get out of it');y.run(1);calm(p,who+' five');
  for(const at of [.1,.9,2.2,3.4]){put(a,1,-29);if(g.holder()!==who){g.release();g.take(who)}g.five.start();until(y,()=>g.five.ready(),6);g.begin();y.run(at);if(at>1&&g.my.charge)g.up(1);w.stop();assert(!w.games.busy()&&!g.five.runner(),'left over at '+at);bare(p,'five stopped at '+at);y.run(.7);calm(p,'five stopped at '+at)}
  say(`${who}: five spots in ${end.time} s, ${n} throws of somebody who misses`)
}
// ---- With others: they see it, their friends keep off, one jumps into it, one goes, another game begins
for(const lag of [[.03,.12],[.2,.8]]){
  reseed(21);const y=post({season:'summer',lag,given:given()}),A=y.join('girl','A'),B=y.join('dog','B');y.run(1.5);put(own(A),1,-29.4);put(own(B),4,-26);y.run(1);const a=G(A),b=G(B);assert(a.five.start()!==false);y.run(lag[1]+1.4);
  assert.equal(b.five.runner()&&b.five.runner().h,'girl');assert.equal(cardOf(B.walk).off,'busy');one(y,A,'swish');y.run(lag[1]+.4);assert.equal(b.five.runner().got,1);assert.equal(b.five.runner().i,1);
  // «Сбей!» He jumps before her, and it is no goal, on both screens the same.
  assert(until(y,()=>a.five.ready(),9)>=0);const s=spots[a.five.own().hoop][1];put(own(B),s.x-.7,s.z+.5);a.begin();y.run(lag[1]+.3);assert.equal(B.walk.action()&&B.walk.action().id,'hoop-block',JSON.stringify(B.walk.action()));
  a.my.charge=null;const total=a.core.total;a.force('swish');for(let i=0;i<100&&!(b.core.kind==='shot'&&!b.core.done);i++)y.run(1/60);own(B).air=true;own(B).y=.5;y.run(.12);y.run(lag[1]+.3);
  assert.equal(count(B,'swat'),1,'he does not hit it');assert.equal(count(A,'swat'),1,'she does not see it');// On a very slow post the word comes when her goal has counted already: then it stays a goal.
  const kept=lag[1]>.5&&a.five.own().got===3;assert(kept||a.five.own().got===1);assert(B.log.some(([n,d])=>n==='game'&&d.id==='hoop-block'));assert.equal(a.my.row,kept?2:1,'it counts as a miss');
  one(y,A,'bank');y.run(lag[1]+.3);assert.equal(b.five.runner().got,kept?7:3);y.run(6);assert.equal(b.core.total,a.core.total);
  // Somebody calls for another game: her minute is over at once.
  if(lag[1]<.5){assert(until(y,()=>a.five.ready(),9)>=0);const r=B.walk.games.rounds,c=r.cards.find(c=>!r.why(c.name));if(c){r.start(c.name);y.run(1);A.walk.games.rounds.join();y.run(20);assert(!a.five.running(),'two games at once');assert(!b.five.runner());r.quit();A.walk.games.rounds.quit();y.run(9)}put(own(A),1,-29);if(!a.five.why()){a.five.start();y.run(2)}}
  assert(a.five.running()||a.five.start()!==undefined);y.run(1.5);y.leave(A);y.run(8);assert(!b.five.runner(),'the clock of somebody who has gone');put(own(B),3,-26);y.run(1);b.release();assert(b.take('dog'));calm(B,'she has gone');
  say('five spots, two players, late '+lag[1])
}
// ---- «Дуй!» It dances on the ring, and whoever blows hard enough has it in
{
  let turned=0,cold=0;
  for(const [mine_,puffs] of [[true,9],[false,9],[true,1]]){
    const y=post({lag:[.03,.12]}),A=y.join('girl','A'),B=y.join('cat','B');y.run(1.5);put(own(A),1.6,-27,-1.5);put(own(B),3,-25);y.run(.5);
    for(let k=0;k<6;k++){
      const g=G(A);until(y,()=>g.core.where!=='air',12);g.release();y.run(.3);g.take('girl');y.run(.4);put(own(A),1.6,-27,-1.5);g.force('tease');const p=mine_?A:B,total=g.core.total;assert(until(y,()=>G(p).shaky(),4)>=0);assert.equal(p.walk.action().id,'hoop-blow');
      for(let i=0;i<puffs;i++){p.walk.use();y.run(.12)}until(y,()=>g.core.done,6);if(g.core.total>total){if(puffs>5)turned++;else cold++}y.run(1);assert.equal(G(B).core.done,true)
    }
    y.run(7);assert.equal(G(A).core.total,G(B).core.total)
  }
  assert(turned>=8,'blowing does not help: '+turned);assert.equal(cold,0,'one puff is enough');say('they blow at it: '+turned+' of 12')
}
console.log('PASS · basketball')
