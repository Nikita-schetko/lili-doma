// The bicycle in Node: one to four players, a bad line, thumbs that do anything, leaving in the middle.
// No page and no network, see yard-post.mjs. Prints every part, ends by itself. ONLY=name plays one part.
import assert from 'node:assert/strict';
import {post,nav,gap,reseed} from './yard-post.mjs';
import {list} from '../src/yard/games.js';
import {medals} from '../src/yard/play/rules.js';
import {bikeMedals,steady} from '../src/yard/play/bike.js';
import * as P from '../src/yard/play/bike-places.js';
import * as F from '../src/yard/play/bike-films.js';
import {freely} from '../src/tickets.js';

const {sin,cos,abs,PI,hypot,max,min}=Math,heroes=['girl','dog','cat','red'],stay={x:0,z:0},ID=list.findIndex(g=>g[0]==='bike');
const part=(name,f)=>{if(process.env.ONLY&&process.env.ONLY!==name)return;reseed();const t=Date.now();f();console.log('ok',name,((Date.now()-t)/1000).toFixed(1)+' s')};
const G=p=>p.walk.games.find('bike'),own=p=>p.walk.lead();
const heard=(p,from=0)=>p.log.slice(from).filter(l=>l[0]==='game'&&l[1].game==='bike').map(l=>l[1]),did=(p,what,from=0)=>heard(p,from).filter(d=>d.what===what);
const won=(p,id,from=0)=>did(p,'medal',from).some(d=>d.id===id);
const until=(y,f,most,input)=>{for(let t=0;t<most;t+=1/30){if(f())return t;y.run(1/30,input)}return -1};
// Everything put to a place, as if one had ridden there.
function put(p,x,z,h,v=0){const g=G(p),r=g.run.ride;Object.assign(g.b,{x,z,h,y:0});Object.assign(r,{v,w:0,air:false,jump:null,g:0,up:false,skid:0,hold:0,back:0,o:0,sway:0,tip:0,veer:0,sp:0,nx:x+sin(h)*.44,nz:z+cos(h)*.44});r.wheel.on=false}
const towards=(p,q)=>{const b=G(p).b,dx=q[0]-b.x,dz=q[1]-b.z,l=hypot(dx,dz)||1;return {x:dx/l,z:dz/l}};
function start(hero='girl',o={}){
  const y=post(Object.assign({season:'summer'},o)),p=y.join(hero,'А'),g=G(p),a=own(p);y.run(.5);
  Object.assign(a,{x:g.b.x+1.2,z:g.b.z+.2,pace:0});if(hero!=='girl')Object.assign(p.walk.girl,{x:g.b.x+2.4,z:g.b.z-1});y.run(.1);return {y,p,g,w:p.walk}
}
// The yellow button twice, the second time it stays down.
function twice(q){const w=q.w;assert(w.grab(true));q.y.run(.1);w.grab(false);q.y.run(.1);assert(w.grab(true));assert(q.g.run.ride.wheel.on,'twice, and nothing');w.grab(false);q.g.run.ride.wheel.on=true}
function mount(q){assert.equal(q.w.action().id,'bike-go');q.w.use();q.y.run(.7);assert.equal(q.g.run.ride.stage,'go');return q}
// After everything: on the ground, in a free place, nothing left of a pose.
function grounded(p,why){
  const w=p.walk;for(const h of heroes){
    const b=p.crew.body(h);if(!b||(h==='cat'||h==='red')&&!(h===(w.skin||'cat')?w.tom:w.mate).out)continue;if(b.perch||w.tom.on&&b===w.cat||w.tom.den&&b===w.cat)continue;
    assert(!b.fun||!b.fun.bike,why+': '+h+' still sits');assert(!b.tilt&&!b.bank&&!b.tumble&&!b.sink,why+': '+h+' is askew');
    if(w.away(b)||w.act)continue;
    // A thumb on the arrow may have put a pet up on a bench: there it stands on something, it does not hang.
    if(h!=='girl'&&b.y>.1&&!b.air&&abs(nav.move({x:b.x,y:b.y+.02,z:b.z},0,0,b.radius)-b.y)<.03)continue;
    assert(abs(b.y-.018)<.03||b.air,why+': '+h+' hangs at '+b.y);assert(nav.valid(b.x,b.z,.15),why+': '+h+' stands in something '+b.x.toFixed(1)+' '+b.z.toFixed(1))
  }
}

part('places',()=>{
  assert(ID>0&&bikeMedals.length===6);assert(bikeMedals.every(m=>/^bike-/.test(m.id)&&m.name&&m.hint&&medals.indexOf(m)>=0));
  const free=(x,z,r,why)=>assert(nav.valid(x,z,r)&&P.inYard(x,z),why+' '+x.toFixed(1)+' '+z.toFixed(1));
  free(P.stand.x,P.stand.z,.4,'the stand');P.lap.forEach(q=>free(q[0],q[1],.32,'the lap'));P.rows.forEach(r=>{assert.equal(r.at.length,r.tune.length);r.at.forEach(q=>free(q[0],q[1],.32,'a bubble'));r.at.slice(1).forEach((q,i)=>assert(hypot(q[0]-r.at[i][0],q[1]-r.at[i][1])>1.2,'two bubbles at once'))});
  P.ducks.forEach(q=>{free(q.x,q.z,.3,'a duck');for(const s of [-1,1])free(q.x+s*.62,q.z,.3,'beside a duck')});
  P.ramps.forEach(q=>{for(let z=-7;z<=7;z+=.5)free(q.x,q.z+z,.32,'before and behind a ramp');assert(abs(P.rampAt(q.x,q.z)-P.ramp.high)<1e-9&&P.rampAt(q.x+P.ramp.half+.01,q.z)===0)});P.puddles.forEach(q=>free(q.x,q.z,.32,'a puddle'));
  P.stars.forEach(q=>free(q.x,q.z,.32,'a star'));P.chalks.forEach(q=>{for(const s of [-1,1])free(q.x+s*.8,q.z,.3,'beside the chalk')});assert(P.stars.filter(q=>q.up).every(q=>P.ramps.some(p=>abs(p.x-q.x)<.2&&abs(p.z-q.z)<1.6)),'too high for anybody');
  // There is a way round each of the ramps for whoever walks there.
  P.ramps.forEach(q=>assert([-1,1].some(s=>nav.valid(q.x+s*(P.ramp.half+.45),q.z,.22)),'the ramp shuts the path'));
  assert(P.shrubs.length>4)
});

part('films',()=>{
  const b={x:0,y:0,z:0,h:.7,tilt:0,bank:0,tumble:0,rise:0,steer:0,pedal:0,roll:0,spin:0},o=F.pose(),still={v:2,w:.4,o:0,mirth:0,calm:0,land:0,bump:0,push:true,at:{x:1,z:2,h:.7},into:{x:1.6,z:2.8},side:1,reach:2,from:{x:-1,y:0,z:0,h:2},to:{x:1,y:0,z:0,h:0}};
  for(const [f,long] of [[F.mounting,F.MOUNT],[F.hopping,F.OFF],[F.crashing,F.CRASH],[F.toppling,F.TOPPLE],[F.sliding,F.SLIDE],[(...a)=>F.sliding(a[0],Object.assign(a[1],{wet:1,side:-1}),a[2],a[3]),F.SLIDE]]){
    let last=null;for(let t=0;t<=long+.02;t+=1/60){
      f(b,Object.assign({},still,{t}),o,t);for(const k of ['x','y','z','h','tilt','bank','tumble','sink'])assert(Number.isFinite(o[k]),f.name+' '+k+' at '+t);for(const k in o.f)assert(Number.isFinite(+o.f[k]),f.name+' '+k+' at '+t);
      assert(o.y>-.01&&o.y<1.6,f.name+' height '+o.y);if(last)assert(hypot(o.x-last.x,o.z-last.z)<.12&&abs(o.y-last.y)<.14,f.name+' jumps at '+t.toFixed(2)+': '+hypot(o.x-last.x,o.z-last.z).toFixed(2)+' '+abs(o.y-last.y).toFixed(2));last={x:o.x,y:o.y,z:o.z}
    }
  }
  // Her hands are at the bar and her feet on the pedals, in every bend.
  for(let s=-.6;s<=.6;s+=.2)for(let q=0;q<6;q++){F.riding(Object.assign({},b,{steer:s,pedal:q}),Object.assign({},still,{air:false}),o,1);const f=o.f;assert(abs(hypot(f.rx-f.lx,f.rz-f.lz)-.34)<.01&&f.grip>.9);assert(abs(hypot(f.uy-P.bike.crank.y,f.uz-P.bike.crank.z)-P.bike.crank.r)<.01)}
});

part('alone',()=>{
  // Round the corner through the bubbles: a tune. Nothing of it is seen before somebody rides.
  let q=start(),{y,p,g,w}=q;assert.equal(g.now.grow,0);assert.equal(g.lumps().length,1);mount(q);assert.equal(w.action().id,'bike-start');
  let i=0;const l=P.rows[0].at.concat([[4,25.5]]);assert(!g.gauge());assert(until(y,()=>i>=l.length,14,()=>{const c=l[i]||l[l.length-1];if(hypot(c[0]-g.b.x,c[1]-g.b.z)<.75)i++;return towards(p,l[min(i,l.length-1)])})>0,'the row takes too long');
  const pops=did(p,'pop');assert(pops.length>=8);pops.slice(0,8).forEach((d,n)=>assert.equal(d.note,P.rows[0].tune[n]));assert(won(p,'bike-tune'));assert.equal(w.action().id,'bike-fast');assert(w.action().hold);assert(g.run.ride.v<=5.01&&g.run.ride.v>3.5);
  // She lets go: it rolls on for a while, and then one may get off.
  const z=g.b.x,roll=until(y,()=>g.run.ride.v===0,8);assert(roll>1.2&&roll<5&&g.b.x-z>2,'rolls for '+roll);y.run(.7);assert.equal(w.action().id,'bike-off');w.use();y.run(1);assert(!w.games.busy());grounded(p,'got off');assert(g.now.moved);y.run(9);assert.equal(g.now.grow,0);
  // Far away. The card in the window calls it, and she sits on it.
  Object.assign(w.girl,{x:-6,z:-12});y.run(.2);const card=()=>w.games.menu().find(c=>c.id==='bike');assert.equal(card().off,'');card().go();assert(g.run.call);assert(until(y,()=>g.run.ride&&g.run.ride.stage==='go',8)>0,'it does not come');assert(gap(g.b,{x:-6,z:-12})<2);assert(won(p,'bike-tune'));

  // ---- The ramp: from both sides, with and without the arrow, and at a walk one simply rolls over it.
  for(const s of [-1,1])for(const [v,arrow] of [[5,1],[3.3,1],[5,0],[1.3,0]]){
    const n=p.log.length,r=P.ramps[0];until(y,()=>g.run.ride.stage==='go',4);put(p,r.x,r.z-s*4,s>0?0:PI,v);let high=0,air=0,pressed=false;
    for(let t=0;t<3.4;t+=1/30){y.run(1/30,()=>({x:0,z:s*(v>2?1:.26)}));const c=g.run.ride;high=max(high,g.b.y);if(c.air){air+=1/30;if(arrow&&!pressed&&c.jump.big&&c.jump.t>.15){pressed=true;assert(w.hop())}}}
    if(v>2){assert(high>.9&&high<1.9&&air>.9&&air<1.9,'the jump: '+high.toFixed(2)+' m, '+air.toFixed(2)+' s');assert(did(p,'trick',n).length===1);assert.equal(won(p,'bike-trick',n),!!arrow)}
    else assert(high<.8,'too high for a walk: '+high)
  }
  // A small hop on the way: nothing but fun. The arrow is never the arrow of the walk.
  put(p,13.9,-10,0,3);let n=p.log.length;assert(w.hop());y.run(.2);assert(g.run.ride.air&&g.b.y>.1);y.run(1);assert(did(p,'land',n).length===1&&!g.run.ride.air);

  // ---- On one wheel: twice in a row at a walk, and a thumb that lifts and lowers in time has it for three seconds
  put(p,14.3,-16,0,1.6);y.run(.1,()=>({x:0,z:.3}));twice(q);n=p.log.length;let held=true;until(y,()=>won(p,'bike-wheel',n),9,()=>{const a=w.action(),r=g.run.ride;if(!held&&r.o<.5&&a&&a.hold){a.hold.down();held=true}else if(held&&r.o>.6){a.hold.up();held=false}const s=w.games.gauge();if(r.o>.3)assert(s&&s.value>0&&s.value<=1&&s.from<s.to&&!s.warm);return {x:0,z:g.b.z>-3?-1:1}});assert(won(p,'bike-wheel',n),'nobody can do that');
  // Too long: she slides off, laughs, and it comes back to her. Not longer than three seconds.
  g.run.ride.wheel.on=false;until(y,()=>g.run.ride.stage==='go'&&g.run.ride.o<.05,4);put(p,14.3,-16,0,1.6);y.run(.1,()=>({x:0,z:.3}));n=p.log.length;twice(q);assert(until(y,()=>g.run.ride.stage==='topple',4,()=>({x:0,z:1}))>.6);const away=[];const t=until(y,()=>g.run.ride.stage==='go',4,()=>{away.push(gap(g.b,w.girl));return {x:0,z:1}});assert(t>1&&t<3&&max(...away)>1.4,'topple '+t);assert.deepEqual(did(p,'film',n).map(d=>d.cue),['slip','bottom','drop','laugh','ring','back']);

  // ---- Into the green, into the straw
  const bush=P.shrubs.find(q=>nav.valid(q.x,q.z+2.4,.35)&&nav.valid(q.x,q.z+1.2,.35)&&P.inYard(q.x,q.z+2.4));assert(bush);
  put(p,bush.x,bush.z+2.4,PI,4);n=p.log.length;assert(until(y,()=>g.run.ride.stage==='crash',2,()=>({x:0,z:-1}))>=0,'rides through a bush');y.run(1.7);assert(gap(w.girl,bush)<.3);assert(until(y,()=>g.run.ride.stage==='go',3)>0);assert(g.run.ride.leaves>5);assert(did(p,'film',n).every(d=>d.kind==='bush')&&did(p,'film',n).length===5);
  put(p,-6.7,6,0,4);n=p.log.length;assert(until(y,()=>g.run.ride.stage==='crash',2,()=>({x:0,z:1}))>=0,'rides through the straw');y.run(3);assert(did(p,'film',n).every(d=>d.kind==='hay'));
  // ---- Round on the spot at full speed
  put(p,-5,-4.4,0,4.6);n=p.log.length;y.run(1.2,()=>({x:0,z:-1}));assert.equal(did(p,'skid',n).length,1);assert(cos(g.b.h)<-.8);
  // The end of the yard. Nothing lets her out: not the passage, not the hill, not the way to the cars.
  for(const [x,z,ax,az] of [[-7,24,0,1],[14,0,1,0],[-6,-15,0,-1],[-6.5,20,-1,0],[13.9,24,1,1],[8,25,0,1]]){put(p,x,z,Math.atan2(ax,az),4);y.run(6,()=>({x:ax,z:az}));until(y,()=>g.run.ride.stage==='go',4);assert(P.inYard(g.b.x,g.b.z)&&nav.valid(g.b.x,g.b.z,.2),'out at '+g.b.x.toFixed(1)+' '+g.b.z.toFixed(1))}
  // And never stuck: from every one of those corners she finds back.
  for(const c of P.lap.filter((_,k)=>k%6===0)){let k=0;const way=nav.path(g.b,[{x:c[0],z:c[1]}]).concat({x:c[0],z:c[1]});assert(until(y,()=>k>=way.length,26,()=>{const a=way[min(k,way.length-1)];if(hypot(a.x-g.b.x,a.z-g.b.z)<.8)k++;return towards(p,[a.x,a.z])})>=0,'stuck at '+g.b.x.toFixed(1)+' '+g.b.z.toFixed(1)+' on the way to '+c)}
  // The ducks, slowly round every one of them: one gets on.
  put(p,14.6,23.2,PI,1.4);n=p.log.length;until(y,()=>g.b.z<9,14,()=>{const k=P.ducks.findIndex(d=>d.z<g.b.z-.1);if(k<0)return {x:0,z:-.6};const s=k%2?-1:1,q=towards(p,[13.9+s*.72,P.ducks[k].z-.15]);return {x:q.x*.5,z:q.z*.5}});assert.equal(did(p,'squeak',n).length,0,'over a duck');assert.equal(g.now.ducks,1);
  put(p,13.9,23.2,PI,3);until(y,()=>g.b.z<17,5,()=>({x:0,z:-1}));assert(did(p,'squeak',n).length>=2);
  // stop() at any moment leaves nothing behind.
  for(let k=0;k<14;k++){w.stop();y.run(.1);grounded(p,'stopped '+k);assert(!w.games.busy()&&!g.ring.n&&!g.ring.pro);Object.assign(w.girl,{x:g.b.x+1,z:g.b.z});y.run(.6);if(!g.mount())continue;const s=k*.37;y.run(s,()=>({x:sin(k),z:cos(k)}));if(k%3===0&&w.action()&&w.action().hold)w.action().hold.down();if(k%4===0)w.hop();y.run(.3,()=>({x:sin(k),z:cos(k)}))}
  w.stop();y.run(12);grounded(p,'the end')
});

part('friends',()=>{
  // Whoever is not the girl races her: she rides a lap by herself and waits for him.
  for(const hero of ['cat','dog']){const q=start(hero),{y,p,g,w}=q;assert.equal(w.action().id,'bike-ask');w.use();until(y,()=>g.run.ride&&g.run.ride.stage==='go',8);let far=0;const me=w.lead(),t=until(y,()=>!g.run.ride,140,()=>{const c=F.on(g.b,1.1,0,0,{});far=max(far,gap(me,g.b));if(!nav.clear(me,c)){const a=nav.path(me,[c]).find(v=>gap(v,me)>.45);if(a)Object.assign(c,a)}const l=gap(me,c);return l>.3?{x:(c.x-me.x)/l,z:(c.z-me.z)/l}:stay});assert(t>25&&t<130&&far<12,hero+' races: '+t.toFixed(0)+' s, '+far.toFixed(1)+' m');
    assert(did(p,'tune').length>=2&&did(p,'jump').length>=2&&did(p,'splash').length>=1&&did(p,'star').length>18,'what a dull lap: '+['tune','jump','splash','star'].map(k=>did(p,k).length));assert.equal(did(p,'medal').length,0,'a medal for looking on');assert.equal(did(p,'film').filter(d=>d.kind==='wet').length,0);y.run(3);grounded(p,'the race is over');
    // He has lost interest: the girl does not wait for ever.
    assert(until(y,()=>{Object.assign(me,{x:g.b.x+1,z:g.b.z-1});return g.ready()&&g.offers(me).length},20)>=0,'she never wants to again');g.ask();assert(until(y,()=>g.run.ride,6)>=0);assert(until(y,()=>!g.run.ride,60)>0);grounded(p,'left alone')}
  {const q=start('girl'),{y,p,g,w}=q;Object.assign(w.dog,{x:g.b.x+2,z:g.b.z-1});mount(q);let near=0,all=0;y.run(9,()=>{const k=P.lap.findIndex((c,i)=>i<12&&hypot(c[0]-g.b.x,c[1]-g.b.z)<1.2);all++;if(gap(w.dog,g.b)<2.6)near++;return towards(p,P.lap[min(11,(q.k=max(q.k||0,k+1)))])});
    assert(near/all>.7,'Lili does not keep up: '+(near/all).toFixed(2));w.stop();y.run(2);grounded(p,'all together')}
});

// ---- The sprint: who does nothing falls, who keeps an eye on the scale does not
// A thumb that sees the scale `late` seconds ago and pushes half to the other side.
function thumb(q,late,course=()=>({x:0,z:1}),seen=[]){
  return ()=>{const {g,y}=q;seen.push([y.t,g.gauge()&&g.run.ride.sp>.1?g.run.ride.sway:0]);while(seen.length>1&&seen[1][0]<=y.t-late)seen.shift();
    const s=seen[0][1],c=course(),a=Math.atan2(c.x,c.z)-(abs(s)>.15?sign(s)*PI/4:0);return {x:sin(a),z:cos(a)}}
}
const sign=Math.sign;
part('balance',()=>{
  const q=start(),{y,p,g,w}=q;mount(q);const times=[];
  for(let k=0;k<12;k++){
    until(y,()=>g.run.ride.stage==='go',5);put(p,14,-15,0,3.4);y.run(.1,()=>({x:0,z:1}));const n=p.log.length;g.skill.done(true);assert.equal(w.action().id,'bike-fast');w.grab(true);
    let t=0,swerved=0;for(;t<6&&g.run.ride.stage==='go';t+=1/30){g.b.x=14;y.run(1/30,()=>({x:0,z:1}));if(!swerved&&did(p,'veer',n).length)swerved=t;if(g.b.z>-1){g.b.z=-15;g.run.ride.nz=-14.56}}
    w.grab(false);assert.equal(g.run.ride.stage,'slide','straight on for '+t.toFixed(1)+' s and nothing');assert(swerved&&t-swerved>.4,'no warning');times.push(t);
    const c=did(p,'film',n);y.run(2.9);assert.deepEqual(did(p,'film',n).map(d=>d.cue),['skid','bottom','frog','laugh','ring','back']);assert(did(p,'film',n).every(d=>d.kind==='dry'));assert.equal(c.length>=0,true)
  }
  const mean=times.reduce((a,c)=>a+c)/times.length;assert(mean>1.6&&mean<3.6,'falls after '+mean.toFixed(1)+' s');
  // How long does one keep it who looks at the scale, quick and slow?
  const kept=late=>{let good=0,n=0,fast=0;for(let k=0;k<14;k++){until(y,()=>g.run.ride.stage==='go',5);put(p,14,-15,0,3.4);y.run(.1,()=>({x:0,z:1}));w.grab(true);let t=0;const f=thumb(q,late,()=>({x:clamp((14-g.b.x)*.35),z:1}));for(;t<4.6&&g.run.ride.stage==='go';t+=1/30){if(g.b.z>-1){g.b.z=-15;g.run.ride.nz=-14.56}y.run(1/30,f);fast=max(fast,g.run.ride.v)}if(process.env.LOUD)console.log(late,t.toFixed(1),g.run.ride.stage,g.b.x.toFixed(1),p.log.slice(-6).filter(l=>l[0]==='game').map(l=>l[1].what+' '+(l[1].kind||'')).join());w.grab(false);n++;if(g.run.ride.stage==='go')good++}return [good/n,fast]};
  const clamp=v=>max(-.4,min(.4,v)),quick=kept(.12),slow=kept(.28);assert(quick[0]>.7&&quick[1]>6.2,'nobody can keep that: '+quick);assert(slow[0]>.45,'too hard for a slow thumb: '+slow);console.log('   falls after '+mean.toFixed(1)+' s; keeps it for 4.6 s: quick '+quick[0].toFixed(2)+', slow '+slow[0].toFixed(2));
  // Five good seconds are a medal. A finger on the button alone rides straight on and never falls.
  until(y,()=>g.run.ride.stage==='go',5);const n=p.log.length;put(p,14,-15,0,4);w.grab(true);const f=thumb(q,.08,()=>({x:clamp((14-g.b.x)*.35),z:1}));for(let t=0;t<30&&!won(p,'bike-gale',n);t+=1/30){if(g.run.ride.stage==='go'&&g.b.z>-1){g.b.z=-15;g.run.ride.nz=-14.56}if(!g.run.ride.fast&&g.run.ride.stage==='go')w.grab(false),w.grab(true);y.run(1/30,f)}w.grab(false);assert(won(p,'bike-gale',n),'no medal for the wind');
  until(y,()=>g.run.ride.stage==='go',5);put(p,14,-15,0,2);w.grab(true);y.run(2.6);assert.equal(g.run.ride.stage,'go');assert(g.b.z>-6&&g.run.ride.sway===0&&g.run.ride.v<=5.01);w.grab(false);w.stop();y.run(1);grounded(p,'after the sprint')
});
part('puddles',()=>{
  const q=start(),{y,p,g,w}=q;mount(q);const c=P.puddles[0],up=()=>({x:0,z:1});
  // Straight on: a splash. In a bend: down she goes, sits in the middle of it, has a frog on her head and rides on.
  put(p,c.x,c.z-2.2,0,4.4);let n=p.log.length;y.run(1,up);assert(did(p,'splash',n).length===1&&g.run.ride.stage==='go');
  put(p,c.x-.2,c.z-1.9,0,4);n=p.log.length;assert(until(y,()=>g.run.ride.stage==='slide',2,()=>g.b.z>c.z-.75?{x:1,z:.2}:up())>0,'a bend in a puddle, and nothing');y.run(1.4);assert(gap(w.girl,c)<.15,'she sits beside the puddle');assert(until(y,()=>g.run.ride.stage==='go',3)>0);assert(g.run.ride.frog>6&&g.now.soaked>7);assert(did(p,'film',n).every(d=>d.kind==='wet'));
  // A sprint through it, too. Jumped over it: dry.
  put(p,c.x,c.z-3,0,5);w.grab(true);assert(until(y,()=>g.run.ride.stage==='slide',3,up)>0,'a sprint through a puddle');w.grab(false);until(y,()=>g.run.ride.stage==='go',4);
  put(p,c.x,c.z-1.9,0,5);n=p.log.length;y.run(.12,up);w.hop();y.run(.8,up);assert.equal(did(p,'splash',n).length,0,'wet in the air');
  // At every place and with a wall ahead: she ends on free ground and gets on again.
  let seed=5;const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  for(let k=0;k<60;k++){until(y,()=>g.run.ride.stage==='go',4);const a=P.lap[k%P.lap.length],h=rnd()*6.3;put(p,a[0],a[1],h,5);g.run.ride.sp=1;g.run.ride.sway=k%2?1:-1;g.run.ride.tip=steady.fall;y.run(1/30,()=>({x:sin(h),z:cos(h)}));if(g.run.ride.stage!=='slide')continue;const r=g.run.ride;assert(nav.valid(r.into.x,r.into.z,.18),'she sits in something');until(y,()=>r.stage==='go',4);assert(nav.valid(g.b.x,g.b.z,.2)&&P.inYard(g.b.x,g.b.z),'it lies in something at '+g.b.x.toFixed(1)+' '+g.b.z.toFixed(1))}
  w.stop();y.run(1);grounded(p,'after the puddles')
});

// ---- Stars: a robot that rides from star to star, with a sprint on the straights when it is told so
// Round bushes and straw and corners, like anybody with eyes.
function around({g,w},s){
  // In a puddle straight on.
  if(P.puddles.some(c=>hypot(c.x-g.b.x,c.z-g.b.z)<c.r+.35))return {x:g.b.x+3*sin(g.b.h),z:g.b.z+3*cos(g.b.h)};
  const heaps=w.games.lumps().filter(l=>!l.bike).concat(P.shrubs);if(nav.clear(g.b,s,heaps))return s;return nav.path(g.b,[s],heaps).find(v=>gap(v,g.b)>.7)||s}
function rider(q,sprint=false){
  const {g,p,w}=q,look=thumb(q,.18,()=>{const i=g.next();if(i<0)return {x:0,z:0};const s=around(q,P.stars[i]),dx=s.x-g.b.x,dz=s.z-g.b.z,l=hypot(dx,dz)||1;return {x:dx/l,z:dz/l}});let down=false;
  return ()=>{
    const r=g.run.ride;if(!r)return null;const i=g.next();if(i<0){if(down){w.grab(false);down=false}return stay}
    const s=P.stars[i],d=hypot(s.x-g.b.x,s.z-g.b.z),off=abs(turnTo(g.b.h,Math.atan2(s.x-g.b.x,s.z-g.b.z)));
    // Not towards a puddle, not in a bend.
    const wet=P.puddles.some(c=>hypot(c.x-g.b.x,c.z-g.b.z)<4&&(c.x-g.b.x)*sin(g.b.h)+(c.z-g.b.z)*cos(g.b.h)>-1),z2=P.stars[(i+1)%P.stars.length],on2=abs(turnTo(Math.atan2(s.x-g.b.x,s.z-g.b.z),Math.atan2(z2.x-s.x,z2.z-s.z))),go=sprint&&r.stage==='go'&&(d>5.5||d>2&&on2<.2)&&off<(down?.3:.15)&&!wet&&!(g.ring.count>0);
    if(go!==down){if(go){if(w.action()&&w.action().id==='bike-fast'){w.grab(true);down=true}}else{w.grab(false);down=false}}
    if(!down&&d<3&&off>1.1)return (v=>({x:v.x*.45,z:v.z*.45}))(look());return look()
  }
}
const turnTo=(a,c)=>Math.atan2(sin(c-a),cos(c-a));
part('stars',()=>{
  // The memory of «Профи»: opened by a lap without a fall.
  const have={},pro={open:id=>!!have[id],grant(id){if(have[id])return false;have[id]=1;return true},t:null,best:()=>pro.t,record(id,v){if(pro.t!==null&&v>=pro.t)return false;pro.t=v;return true}},paid=[];
  const q=start('girl',{given:{pro,tickets:Object.assign({},freely,{fee(id,then){paid.push(id);then();return true}})}}),{y,p,g,w}=q,cards=()=>w.games.menu().filter(c=>/^bike/.test(c.id));
  assert.equal(cards().length,2);assert(/круг/.test(cards()[1].off));mount(q);assert.deepEqual(paid,['bike']);
  let n=p.log.length,ride=rider(q);let t=until(y,()=>did(p,'lap',n).length,120,ride);assert(t>20&&t<75,'a lap of stars: '+t);assert(did(p,'star',n).length===P.stars.length);let end=did(p,'lap',n)[0];console.log('   a lap '+t.toFixed(0)+' s, falls: '+did(p,'film',n).filter(d=>d.cue==='hit'||d.cue==='skid'||d.cue==='slip').map(d=>d.kind+' '+d.bx.toFixed(1)+' '+d.bz.toFixed(1)).join(', '));assert(end.clean&&end.opened&&have.bike);assert(won(p,'bike-lap',n));
  y.run(5);assert.equal(g.ring.n,0,'the stars are back');assert.equal(cards()[1].off,'');
  // With a fall in it: the lap counts, but it does not open anything.
  delete have.bike;n=p.log.length;until(y,()=>g.ring.n>3,40,ride);const bush=P.shrubs.find(q=>nav.valid(q.x,q.z+2.4,.35)&&nav.valid(q.x,q.z+1.2,.35)&&P.inYard(q.x,q.z+2.4));put(p,bush.x,bush.z+2,PI,4);until(y,()=>g.run.ride.stage==='crash',2,()=>({x:0,z:-1}));assert.equal(g.ring.falls,1);until(y,()=>g.run.ride.stage==='go',4);put(p,-6,14,0,2);t=until(y,()=>did(p,'lap',n).length,150,ride);assert(t>0);assert(!did(p,'lap',n)[0].clean&&!have.bike);y.run(5);have.bike=1;
  // «Профи»: beats, one star after the other, paws. With a sprint there is one more than without.
  const results=[];for(const sprint of [false,true,true]){n=p.log.length;put(p,-6.3,15,0,0);cards()[1].go();y.run(.1);assert(g.ring.pro&&g.ring.count>2,'no beats');assert.equal(w.action(),null);const x=g.b.z;y.run(2.2,()=>({x:0,z:1}));assert(abs(g.b.z-x)<.3,'off before the start');ride=rider(q,sprint);
    t=until(y,()=>did(p,'goal',n).length,150,ride);assert(t>0,'no end: '+JSON.stringify([g.ring.i,g.ring.n,g.b.x,g.b.z]));assert.deepEqual(did(p,'count',n).map(d=>d.n),[3,2,1]);assert(did(p,'go',n).length===1);results.push([g.ring.t,did(p,'goal',n)[0].paws,g.ring.falls]);if(process.env.LOUD)console.log(did(p,'film',n).filter(d=>d.cue==='hit'||d.cue==='skid'||d.cue==='slip').map(d=>d.kind+' '+d.bx.toFixed(1)+' '+d.bz.toFixed(1)).join(', '));y.run(7);assert(!g.ring.pro&&g.ring.n<3)}
  console.log('   «Профи»:',results.map(v=>v[0].toFixed(1)+' s, paws '+v[1]+', falls '+v[2]).join(' | '));assert(paid.filter(v=>v==='pro').length===3);assert(min(results[1][0],results[2][0])<results[0][0],'a sprint is no quicker');
  // Off in the middle: nothing is left of it. From the other end of the yard: the bicycle comes, and off they go.
  cards()[1].go();y.run(6,ride);w.stop();y.run(.3);assert(!g.ring.pro&&!g.ring.n);Object.assign(w.girl,{x:-6,z:-12});y.run(.2);cards()[1].go();assert(until(y,()=>g.ring.pro,12)>0,'the race does not begin');w.stop();y.run(9);grounded(p,'the end of the race')
});
// Friends see it as well. A player vanishes in the middle, and somebody else begins another game.
part('lost',()=>{
  for(const lag of [[.03,.12],[.3,1]]){
    const y=post({season:'summer',lag}),t=y.join('girl','Т'),d=y.join('dog','П',12),c=y.join('cat','А',-7);y.run(2);const g=G(t),q={y,p:t,g,w:t.walk};
    const on=()=>{t.walk.stop();y.run(.5);Object.assign(t.walk.girl,{x:g.b.x+1.1,z:g.b.z});y.run(.3);assert(g.mount(),'she cannot get on');until(y,()=>g.run.ride&&g.run.ride.stage==='go',4)};
    on();g.launch();const from=y.players.map(p=>p.log.length);y.run(lag[1]*2+.3);for(const p of y.players)assert(G(p).ring.pro,'no race for '+p.hero);const ride=rider(q);y.run(14,p=>p===t?ride():null);
    for(const [k,p] of y.players.entries())assert(did(p,'star',from[k]).length>4,p.hero+' sees no stars go');
    // To the end of it: the same paws on every screen, and afterwards the stars are back for all of them.
    assert(until(y,()=>g.ring.goal>0,90,p=>p===t?ride():null)>0,'no end');const paws=g.ring.paws;y.run(lag[1]+.3);for(const [k,p] of y.players.entries()){assert.equal(G(p).ring.paws,paws,p.hero+' sees other paws');assert.equal(did(p,'goal',from[k]).length,1);assert.equal(won(p,'bike-pro',from[k]),p===t&&paws===3)}y.run(8);for(const p of y.players)assert(!G(p).ring.pro&&G(p).ring.n<4,'the stars are not back');
    // She falls into a puddle: everybody sees it, and she sits at the same place.
    const u=P.puddles[0];until(y,()=>g.run.ride.stage==='go'&&!g.run.ride.air,4);put(t,u.x,u.z-1.6,0,4.6);g.run.ride.sp=1;until(y,()=>g.run.ride.stage==='slide',2,p=>p===t?{x:0,z:1}:null);assert.equal(g.run.ride.stage,'slide');y.run(1.1+lag[1]);for(const p of y.players)assert(did(p,'film',from[p.i]||0).some(l=>l.kind==='wet'),p.hero+' has seen no puddle');y.run(3);for(const p of y.players)assert(gap(G(p).b,g.b)<2.5,'somewhere else');
    // Another game calls her in the middle of it: she gets off for it, nobody is stuck.
    const card=d.walk.games.menu().find(k=>/^round:/.test(k.id)&&!k.off);if(card){card.go();y.run(1.2+lag[1]);const offer=t.walk.action();if(offer&&offer.id==='round-join')t.walk.use();y.run(12);for(const p of y.players)p.walk.stop();y.run(3)}
    // Gone in the middle of the race, in the middle of a fall.
    if(!g.run.ride)on();g.launch();y.run(4,p=>p===t?ride():null);if(g.run.ride){until(y,()=>g.run.ride.stage==='go',5);put(t,14,0,0,5);g.run.ride.sp=1;g.run.ride.sway=1;g.run.ride.tip=2;y.run(.5)}
    y.leave(t);y.run(10);for(const p of y.players){const k=G(p);assert(!k.run.ride&&!k.ring.pro,'a ghost races');for(const z of y.players)z.walk.stop();y.run(1);grounded(p,'she is gone')}
  }
});

// ---- Several of them
const speeds=[];
function same(y,why,far=.05){const all=y.players.map(p=>G(p).b);for(const b of all)assert(hypot(b.x-all[0].x,b.z-all[0].z)<far,why+': '+all.map(q=>q.x.toFixed(2)+' '+q.z.toFixed(2)).join(' | '))}
part('together',()=>{
  for(const lag of [[.03,.12],[.25,1.1]]){
    const y=post({season:'summer',lag}),t=y.join('girl','Т'),d=y.join('dog','П',12),c=y.join('cat','А',-7),r=y.join('red','С',3);y.run(2);
    const g=G(t),wt=t.walk;Object.assign(wt.girl,{x:g.b.x+1.1,z:g.b.z});Object.assign(d.walk.dog,{x:g.b.x+2,z:g.b.z+3});Object.assign(own(c),{x:g.b.x+1,z:g.b.z+1.4});Object.assign(own(r),{x:g.b.x-1,z:g.b.z+2.6});y.run(1.6);
    // As long as somebody plays her nobody else has a button there.
    assert(!/^bike/.test((c.walk.action()||{}).id));
    wt.use();y.run(1.2+lag[1]*2);for(const p of y.players)assert(G(p).run.ride,'nobody sees her ride');
    const said=y.players.map(p=>p.heard.length),sizes=y.players.map(p=>p.sizes.length),from=y.players.map(p=>p.log.length),t0=y.t;
    let i=0,off=0,frames=0,behind=0;const l=P.lap;y.each=()=>{const b=G(d).b,v=d.walk.girl;frames++;if(y.t-t0<18)behind=max(behind,gap(d.walk.dog,b));if(G(d).run.ride&&hypot(b.x-v.x,b.z-v.z)>.02&&G(d).run.ride.stage==='go')off++;};
    y.run(26,p=>p===t?(()=>{const q=l[i%l.length];if(hypot(q[0]-g.b.x,q[1]-g.b.z)<.85)i++;return towards(t,l[i%l.length])})():p===d?(()=>{const a=d.walk.dog,b=G(d).b,m=hypot(b.x-a.x,b.z-a.z);return m>1.2?{x:(b.x-a.x)/m,z:(b.z-a.z)/m}:null})():null);y.each=null;
    assert(off/frames<.02,'the bicycle is not under her');assert(behind<6,'Lili cannot keep up: '+behind.toFixed(1));
    // Everybody hears the bubbles and sees the jumps, the medal is hers alone.
    for(const [k,p] of y.players.entries()){assert(did(p,'pop',from[k]).length>=11,p.hero+' has heard '+did(p,'pop',from[k]).length);assert(did(p,'jump',from[k]).length>=1);assert.equal(won(p,'bike-tune',from[k]),p===t)}
    const words=d.heard.filter(q=>q[1]==='game'&&q[2][0]===ID).length/(y.t-t0+4);speeds.push(words);assert(words<2.2,'she talks too much: '+words.toFixed(2)+' in a second');
    // The bell.
    const n=r.log.length;until(y,()=>g.run.ride.stage==='go',4);assert(wt.games.voice('girl'));y.run(lag[1]*2+.2);assert.equal(did(r,'bell',n).length,1);
    // Somebody comes late and sees her ride.
    y.leave(r);y.run(1);const s=y.join('red','К',40);y.run(2+2*lag[1]);assert(G(s).run.ride,'the late one does not see it');
    // She crashes, everybody sees it; she gets off, and it stands at the same place for all of them.
    const bush=P.shrubs.find(q=>nav.valid(q.x,q.z+2.4,.35)&&nav.valid(q.x,q.z+1.2,.35));put(t,bush.x,bush.z+2.4,PI,4);until(y,()=>g.run.ride.stage==='crash',3,p=>p===t?{x:0,z:-1}:null);y.run(lag[1]*2+.5);for(const p of y.players)assert(G(p).run.ride.stage==='crash'||did(p,'film').length>1,'no crash for '+p.hero);
    until(y,()=>g.run.ride.stage==='go',4);y.run(3);assert.equal(wt.action().id,'bike-off');wt.use();y.run(3+3*lag[1]);same(y,'parked');for(const p of y.players){assert(!G(p).run.ride);grounded(p,'parked')}
    // Called, and it comes to her on every screen.
    Object.assign(wt.girl,{x:3,z:10});y.run(1);wt.games.menu().find(c=>c.id==='bike').go();y.run(9);assert(g.run.ride);until(y,()=>false,2);wt.stop();y.run(6);same(y,'called');
    // Her player leaves in the middle of a ride: the others see her get off, and nobody hangs in the air.
    Object.assign(wt.girl,{x:g.b.x+1,z:g.b.z});y.run(1);assert(g.mount());y.run(3,p=>p===t?{x:0,z:1}:null);y.leave(t);y.run(9);same(y,'she has left');for(const p of y.players){assert(!G(p).run.ride,'a ghost rides');grounded(p,'she has left')}
    // Now she is a friend of the game, and whoever asks gets his race, whoever leads her.
    for(const [k,p] of y.players.entries()){if(p.hero==='dog')continue;const q=G(p).b;Object.assign(own(p),{x:q.x+.9+.3*k,z:q.z+.8});p.walk.girl.x=q.x+2;p.walk.girl.z=q.z-1}y.run(2+lag[1]);
    if(gap(c.walk.girl,G(c).b)<13){assert.equal(c.walk.action().id,'bike-ask');c.walk.use();y.run(8+3*lag[1]);assert(y.players.some(p=>G(p).run.ride),'nobody races him');y.run(6);
      // In the middle of the lap a child takes her portrait and rides on with her own thumb.
      const e=y.join('girl','Т',5);y.run(4);for(const p of y.players)grounded_or_riding(p);y.run(2,p=>p===e?{x:0,z:1}:null)}
    for(const p of y.players)p.walk.stop();y.run(12);for(const p of y.players){assert(!G(p).run.ride,'still rides');grounded(p,'the end')}same(y,'the end')
  }
  console.log('   words in a second:',speeds.map(v=>v.toFixed(2)).join(' '))
});
function grounded_or_riding(p){const g=G(p);if(!g.run.ride)grounded(p,'after the change')}

// ---- Thumbs that do anything, players who come and go, become somebody else, the season changes
part('chaos',()=>{
  let seed=31;const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  for(let round=0;round<4;round++){
    const y=post({season:'summer',lag:[[.03,.12],[.2,.9]][round%2]}),names=['А','Б','В','Г'];let n=0;y.join('girl',names[n++]);y.join(['cat','dog','red','cat'][round],names[n++]);y.run(1);
    const thumbs=new Map();for(let step=0;step<90;step++){
      for(const p of y.players){
        const a=own(p),g=G(p),k=rnd(),act=p.walk.action();
        if(!p.walk.busy()&&k<.35)Object.assign(a,{x:g.b.x+.9,z:g.b.z+.5,y:.018});
        if(k<.5&&act){if(act.hold){act.hold.down();if(rnd()<.6)act.hold.up(rnd())}else p.walk.use()}else if(k<.65)p.walk.hop();else if(k<.72)p.walk.games.voice(p.hero);else if(k<.77)p.walk.stop();else if(k<.80){const c=p.walk.games.menu().find(c=>c.id==='bike');if(c&&!c.off)c.go()}
        thumbs.set(p,rnd()<.2?null:{x:sin(rnd()*6.3),z:cos(rnd()*6.3)})
      }
      const k=rnd(),free=heroes.filter((h,i)=>!y.seats[i]);
      if(k<.05&&y.players.length<4&&free.length)y.join(free[Math.floor(rnd()*free.length)],names[n++%4]+n,rnd()*20);else if(k<.10&&y.players.length>1)y.leave(y.players[Math.floor(rnd()*y.players.length)]);
      else if(k<.15&&free.length)y.move(y.players[Math.floor(rnd()*y.players.length)],free[Math.floor(rnd()*free.length)]);
      y.run(.25+rnd()*.9,p=>thumbs.get(p))
    }
    for(const p of y.players)p.walk.stop();y.run(14);
    for(const p of y.players){const g=G(p);assert(!g.run.ride&&!g.run.call,'round '+round+' '+p.hero+': '+JSON.stringify([!!g.run.ride,!!g.run.call]));grounded(p,'round '+round)}same(y,'round '+round,.1);
    // The season turns: no bicycle in the snow, and in the next summer it stands at the shed.
    for(const p of y.players){p.walk.stop();const w=p.dress('winter');p.crew.bind(w);w.who=p.hero==='girl'||p.hero==='dog'?p.hero:'cat'}
    for(const p of y.players){const g=G(p);assert(!g.b&&!g.menu&&!g.offers)}y.run(1)
  }
});
