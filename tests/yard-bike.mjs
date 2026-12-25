// The bicycle in Node: one to four players, a bad line, thumbs that do anything, leaving in the middle.
// No page and no network, see yard-post.mjs. Prints every part, ends by itself. ONLY=name plays one part.
import assert from 'node:assert/strict';
import {post,nav,gap,reseed} from './yard-post.mjs';
import {list} from '../src/yard/games.js';
import {medals} from '../src/yard/play/rules.js';
import {bikeMedals} from '../src/yard/play/bike.js';
import * as P from '../src/yard/play/bike-places.js';
import * as F from '../src/yard/play/bike-films.js';

const {sin,cos,abs,PI,hypot,max,min}=Math,heroes=['girl','dog','cat','red'],stay={x:0,z:0},ID=list.findIndex(g=>g[0]==='bike');
const part=(name,f)=>{if(process.env.ONLY&&process.env.ONLY!==name)return;reseed();const t=Date.now();f();console.log('ok',name,((Date.now()-t)/1000).toFixed(1)+' s')};
const G=p=>p.walk.games.find('bike'),own=p=>p.walk.lead();
const heard=(p,from=0)=>p.log.slice(from).filter(l=>l[0]==='game'&&l[1].game==='bike').map(l=>l[1]),did=(p,what,from=0)=>heard(p,from).filter(d=>d.what===what);
const won=(p,id,from=0)=>did(p,'medal',from).some(d=>d.id===id);
const until=(y,f,most,input)=>{for(let t=0;t<most;t+=1/30){if(f())return t;y.run(1/30,input)}return -1};
// Everything put to a place, as if one had ridden there.
function put(p,x,z,h,v=0){const g=G(p),r=g.run.ride;Object.assign(g.b,{x,z,h,y:0});Object.assign(r,{v,w:0,air:false,jump:null,g:0,up:false,skid:0,hold:0,back:0,o:0,nx:x+sin(h)*.44,nz:z+cos(h)*.44});r.wheel.on=false}
const towards=(p,q)=>{const b=G(p).b,dx=q[0]-b.x,dz=q[1]-b.z,l=hypot(dx,dz)||1;return {x:dx/l,z:dz/l}};
function start(hero='girl',o={}){
  const y=post(Object.assign({season:'summer'},o)),p=y.join(hero,'А'),g=G(p),a=own(p);y.run(.5);
  Object.assign(a,{x:g.b.x+1.2,z:g.b.z+.2,pace:0});if(hero!=='girl')Object.assign(p.walk.girl,{x:g.b.x+2.4,z:g.b.z-1});y.run(.1);return {y,p,g,w:p.walk}
}
function mount(q){assert.equal(q.w.action().id,'bike-go');q.w.use();q.y.run(.7);assert.equal(q.g.run.ride.stage,'go');return q}
// After everything: on the ground, in a free place, nothing left of a pose.
function grounded(p,why){
  const w=p.walk;for(const h of heroes){
    const b=p.crew.body(h);if(!b||(h==='cat'||h==='red')&&!(h===(w.skin||'cat')?w.tom:w.mate).out)continue;if(b.perch||w.tom.on&&b===w.cat||w.tom.den&&b===w.cat)continue;
    assert(!b.fun||!b.fun.bike,why+': '+h+' still sits');assert(!b.tilt&&!b.bank&&!b.tumble&&!b.sink,why+': '+h+' is askew');
    if(w.away(b)||w.act)continue;assert(abs(b.y-.018)<.03||b.air,why+': '+h+' hangs at '+b.y);assert(nav.valid(b.x,b.z,.15),why+': '+h+' stands in something '+b.x.toFixed(1)+' '+b.z.toFixed(1))
  }
}

part('places',()=>{
  assert(ID>0&&bikeMedals.length===3);assert(bikeMedals.every(m=>/^bike-/.test(m.id)&&m.name&&m.hint&&medals.indexOf(m)>=0));
  const free=(x,z,r,why)=>assert(nav.valid(x,z,r)&&P.inYard(x,z),why+' '+x.toFixed(1)+' '+z.toFixed(1));
  free(P.stand.x,P.stand.z,.4,'the stand');P.lap.forEach(q=>free(q[0],q[1],.32,'the lap'));P.rows.forEach(r=>{assert.equal(r.at.length,r.tune.length);r.at.forEach(q=>free(q[0],q[1],.32,'a bubble'));r.at.slice(1).forEach((q,i)=>assert(hypot(q[0]-r.at[i][0],q[1]-r.at[i][1])>1.2,'two bubbles at once'))});
  P.ducks.forEach(q=>{free(q.x,q.z,.3,'a duck');for(const s of [-1,1])free(q.x+s*.62,q.z,.3,'beside a duck')});
  P.ramps.forEach(q=>{for(let z=-7;z<=7;z+=.5)free(q.x,q.z+z,.32,'before and behind a ramp');assert(abs(P.rampAt(q.x,q.z)-P.ramp.high)<1e-9&&P.rampAt(q.x+P.ramp.half+.01,q.z)===0)});P.puddles.forEach(q=>free(q.x,q.z,.32,'a puddle'));
  // There is a way round each of the ramps for whoever walks there.
  P.ramps.forEach(q=>assert([-1,1].some(s=>nav.valid(q.x+s*(P.ramp.half+.45),q.z,.22)),'the ramp shuts the path'));
  assert(P.shrubs.length>4)
});

part('films',()=>{
  const b={x:0,y:0,z:0,h:.7,tilt:0,bank:0,tumble:0,rise:0,steer:0,pedal:0,roll:0,spin:0},o=F.pose(),still={v:2,w:.4,o:0,mirth:0,calm:0,land:0,bump:0,push:true,at:{x:1,z:2,h:.7},into:{x:1.6,z:2.8},side:1,reach:2,from:{x:-1,y:0,z:0,h:2},to:{x:1,y:0,z:0,h:0}};
  for(const [f,long] of [[F.mounting,F.MOUNT],[F.hopping,F.OFF],[F.crashing,F.CRASH],[F.toppling,F.TOPPLE]]){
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
  let q=start(),{y,p,g,w}=q;assert.equal(g.now.grow,0);assert.equal(g.lumps().length,1);mount(q);assert.equal(w.action().id,'bike-off');
  let i=0;const l=P.rows[0].at.concat([[4,25.5]]);assert(until(y,()=>i>=l.length,14,()=>{const c=l[i]||l[l.length-1];if(hypot(c[0]-g.b.x,c[1]-g.b.z)<.75)i++;return towards(p,l[min(i,l.length-1)])})>0,'the row takes too long');
  const pops=did(p,'pop');assert(pops.length>=8);pops.slice(0,8).forEach((d,n)=>assert.equal(d.note,P.rows[0].tune[n]));assert(won(p,'bike-tune'));assert(w.action().hold,'no button for the hind wheel');assert(g.run.ride.v<=5.01&&g.run.ride.v>3.5);
  // She lets go: it rolls on for a while, and then one may get off.
  const z=g.b.x,roll=until(y,()=>g.run.ride.v===0,8);assert(roll>1.2&&roll<5&&g.b.x-z>2,'rolls for '+roll);y.run(.1);assert.equal(w.action().id,'bike-off');w.use();y.run(1);assert(!w.games.busy());grounded(p,'got off');assert(g.now.moved);y.run(9);assert.equal(g.now.grow,0);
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

  // ---- On one wheel: a thumb that lifts and lowers in time has it for three seconds
  put(p,13.9,-16,0,4);n=p.log.length;let held=false;until(y,()=>won(p,'bike-wheel',n),9,()=>{const a=w.action(),r=g.run.ride;if(!held&&r.o<.5&&a&&a.hold){a.hold.down();held=true}else if(held&&r.o>.6){a.hold.up();held=false}const s=w.games.gauge();if(r.o>.3)assert(s&&s.value>0&&s.value<=1&&s.from<s.to);return {x:0,z:g.b.z>-3?-1:1}});assert(won(p,'bike-wheel',n),'nobody can do that');
  // Too long: she slides off, laughs, and it comes back to her. Not longer than three seconds.
  g.run.ride.wheel.on=false;until(y,()=>g.run.ride.stage==='go'&&g.run.ride.o<.05,4);put(p,13.9,-16,0,4);y.run(.1);n=p.log.length;w.action().hold.down();assert(until(y,()=>g.run.ride.stage==='topple',4,()=>({x:0,z:1}))>.6);const away=[];const t=until(y,()=>g.run.ride.stage==='go',4,()=>{away.push(gap(g.b,w.girl));return {x:0,z:1}});assert(t>1&&t<3&&max(...away)>1.4,'topple '+t);assert.deepEqual(did(p,'film',n).map(d=>d.cue),['slip','bottom','drop','laugh','ring','back']);

  // ---- Into the green, into the straw
  const bush=P.shrubs.find(q=>nav.valid(q.x,q.z+2.4,.35)&&nav.valid(q.x,q.z+1.2,.35)&&P.inYard(q.x,q.z+2.4));assert(bush);
  put(p,bush.x,bush.z+2.4,PI,4);n=p.log.length;assert(until(y,()=>g.run.ride.stage==='crash',2,()=>({x:0,z:-1}))>=0,'rides through a bush');y.run(1.7);assert(gap(w.girl,bush)<.3);assert(until(y,()=>g.run.ride.stage==='go',3)>0);assert(g.run.ride.leaves>5);assert(did(p,'film',n).every(d=>d.kind==='bush')&&did(p,'film',n).length===5);
  put(p,-6.7,6,0,4);n=p.log.length;assert(until(y,()=>g.run.ride.stage==='crash',2,()=>({x:0,z:1}))>=0,'rides through the straw');y.run(3);assert(did(p,'film',n).every(d=>d.kind==='hay'));
  // ---- Round on the spot at full speed
  put(p,-6,-10,0,4.6);n=p.log.length;y.run(1.2,()=>({x:0,z:-1}));assert.equal(did(p,'skid',n).length,1);assert(cos(g.b.h)<-.8);
  // The end of the yard. Nothing lets her out: not the passage, not the hill, not the way to the cars.
  for(const [x,z,ax,az] of [[-7,24,0,1],[14,0,1,0],[-6,-15,0,-1],[-6.5,20,-1,0],[13.9,24,1,1],[8,25,0,1]]){put(p,x,z,Math.atan2(ax,az),4);y.run(6,()=>({x:ax,z:az}));until(y,()=>g.run.ride.stage==='go',4);assert(P.inYard(g.b.x,g.b.z)&&nav.valid(g.b.x,g.b.z,.2),'out at '+g.b.x.toFixed(1)+' '+g.b.z.toFixed(1))}
  // And never stuck: from every one of those corners she finds back.
  for(const c of P.lap.filter((_,k)=>k%6===0)){let k=0;const way=nav.path(g.b,[{x:c[0],z:c[1]}]).concat({x:c[0],z:c[1]});assert(until(y,()=>k>=way.length,26,()=>{const a=way[min(k,way.length-1)];if(hypot(a.x-g.b.x,a.z-g.b.z)<.8)k++;return towards(p,[a.x,a.z])})>=0,'stuck at '+g.b.x.toFixed(1)+' '+g.b.z.toFixed(1)+' on the way to '+c)}
  // The ducks, slowly round every one of them: one gets on.
  put(p,14.6,23.2,PI,1.4);n=p.log.length;until(y,()=>g.b.z<9,14,()=>{const k=P.ducks.findIndex(d=>d.z<g.b.z-.1);if(k<0)return {x:0,z:-.6};const s=k%2?-1:1,q=towards(p,[13.9+s*.72,P.ducks[k].z-.15]);return {x:q.x*.5,z:q.z*.5}});assert.equal(did(p,'squeak',n).length,0,'over a duck');assert.equal(g.now.ducks,1);
  put(p,13.9,23.2,PI,3);until(y,()=>g.b.z<17,5,()=>({x:0,z:-1}));assert(did(p,'squeak',n).length>=2);
  // stop() at any moment leaves nothing behind.
  for(let k=0;k<14;k++){w.stop();y.run(.1);grounded(p,'stopped '+k);assert(!w.games.busy());Object.assign(w.girl,{x:g.b.x+1,z:g.b.z});y.run(.6);if(!g.mount())continue;const s=k*.37;y.run(s,()=>({x:sin(k),z:cos(k)}));if(k%3===0&&w.action()&&w.action().hold)w.action().hold.down();if(k%4===0)w.hop();y.run(.3,()=>({x:sin(k),z:cos(k)}))}
  w.stop();y.run(12);grounded(p,'the end')
});

part('friends',()=>{
  // A cat whom nobody plays comes along, Lili races beside her. She is the lead, they are led.
  {const q=start('cat'),{y,p,g,w}=q;assert.equal(w.action().id,'bike-ask');w.use();y.run(1.4);assert(g.run.ride&&g.run.seat&&g.run.seat.h==='cat');const done=until(y,()=>!g.run.ride,99);assert(done>25&&done<80,'a lap of '+done);
    assert(did(p,'tune').length>=2&&did(p,'jump').length>=2&&did(p,'splash').length>=2);assert.equal(did(p,'medal').length,0,'a medal for looking on');assert(g.run.dog===false);
    // Still in the basket: another lap, or out with the arrow.
    assert.equal(w.action().id,'bike-ask');w.use();y.run(4);assert(g.run.ride);
    // He takes the bar: with the stick the girl rides where he wants, and what he does counts.
    until(y,()=>g.run.ride.stage==='go'&&!g.run.ride.air,3);const n=p.log.length;put(p,P.ramps[0].x,P.ramps[0].z+4.4,PI,4.6);let hop=false;y.run(3,()=>{const r=g.run.ride;if(r.air&&r.jump.t>.2&&!hop)hop=w.hop();return {x:0,z:-1}});assert(won(p,'bike-trick',n));
    w.use();y.run(1);assert(!g.run.seat);assert(!w.games.busy());assert(g.run.ride);y.run(30);w.stop();y.run(8);grounded(p,'the cat is out')}
  {const q=start('dog'),{y,p,g,w}=q;w.use();until(y,()=>g.run.ride&&g.run.ride.stage==='go',8);let far=0;const t=until(y,()=>!g.run.ride,120,()=>{const d=w.dog,c=F.on(g.b,1.1,0,0,{});far=max(far,gap(d,g.b));const l=gap(d,c);return l>.3?{x:(c.x-d.x)/l,z:(c.z-d.z)/l}:stay});assert(t>25&&far<10,'the race: '+t.toFixed(0)+' s, '+far.toFixed(1)+' m');y.run(3);grounded(p,'the race is over');
    // Lili has lost interest: the girl does not wait for ever.
    Object.assign(w.dog,{x:g.b.x+1,z:g.b.z-1});y.run(.2);w.use();assert(until(y,()=>g.run.ride,6)>=0);assert(until(y,()=>!g.run.ride,60)>0);grounded(p,'left alone')}
  {const q=start('girl'),{y,p,g,w}=q;w.tom.out||(w.tom.come&&w.tom.come());y.run(.3);if(w.tom.out)Object.assign(w.cat,{x:g.b.x+1.6,z:g.b.z+2.2});Object.assign(w.dog,{x:g.b.x+2,z:g.b.z-1});mount(q);let seat=0,near=0,all=0;y.run(9,()=>{const k=P.lap.findIndex((c,i)=>i<12&&hypot(c[0]-g.b.x,c[1]-g.b.z)<1.2);if(g.run.seat)seat++;all++;if(gap(w.dog,g.b)<2.6)near++;return towards(p,P.lap[min(11,(q.k=max(q.k||0,k+1)))])});
    assert(near/all>.7,'Lili does not keep up: '+(near/all).toFixed(2));if(w.tom.out)assert(seat>60,'no cat in the basket');w.stop();y.run(2);grounded(p,'all together')}
});

// ---- Several of them
const speeds=[];
function same(y,why,far=.05){const all=y.players.map(p=>G(p).b);for(const b of all)assert(hypot(b.x-all[0].x,b.z-all[0].z)<far,why+': '+all.map(q=>q.x.toFixed(2)+' '+q.z.toFixed(2)).join(' | '))}
part('together',()=>{
  for(const lag of [[.03,.12],[.25,1.1]]){
    const y=post({season:'summer',lag}),t=y.join('girl','Т'),d=y.join('dog','П',12),c=y.join('cat','А',-7),r=y.join('red','С',3);y.run(2);
    const g=G(t),wt=t.walk;Object.assign(wt.girl,{x:g.b.x+1.1,z:g.b.z});Object.assign(d.walk.dog,{x:g.b.x+2,z:g.b.z+3});Object.assign(own(c),{x:g.b.x+1,z:g.b.z+1.4});Object.assign(own(r),{x:g.b.x-1,z:g.b.z+2.6});y.run(1.6);
    // A cat may sit down in it before anybody rides.
    assert.equal(c.walk.action().id,'bike-seat');c.walk.use();y.run(lag[1]*2+.6);for(const p of y.players)assert(G(p).run.seat&&G(p).run.seat.h==='cat','nobody sees the cat in the basket');assert.notEqual((r.walk.action()||{}).id,'bike-seat');
    wt.use();y.run(1.2+lag[1]*2);for(const p of y.players)assert(G(p).run.ride,'nobody sees her ride');
    const said=y.players.map(p=>p.heard.length),sizes=y.players.map(p=>p.sizes.length),from=y.players.map(p=>p.log.length),t0=y.t;
    let i=0,off=0,frames=0,behind=0;const l=P.lap;y.each=()=>{const b=G(d).b,v=d.walk.girl;frames++;if(y.t-t0<18)behind=max(behind,gap(d.walk.dog,b));if(G(d).run.ride&&hypot(b.x-v.x,b.z-v.z)>.02&&G(d).run.ride.stage==='go')off++;const k=G(d).run.seat,a=d.walk.cat;if(k&&k.t>.7&&!d.walk.away)assert.fail();if(k&&k.t>1)assert(hypot(a.x-b.x,a.z-b.z)<1.4,'the cat floats '+hypot(a.x-b.x,a.z-b.z).toFixed(2)+' m away')};
    y.run(26,p=>p===t?(()=>{const q=l[i%l.length];if(hypot(q[0]-g.b.x,q[1]-g.b.z)<.85)i++;return towards(t,l[i%l.length])})():p===d?(()=>{const a=d.walk.dog,b=G(d).b,m=hypot(b.x-a.x,b.z-a.z);return m>1.2?{x:(b.x-a.x)/m,z:(b.z-a.z)/m}:null})():null);y.each=null;
    assert(off/frames<.02,'the bicycle is not under her');assert(behind<6,'Lili cannot keep up: '+behind.toFixed(1));
    // Everybody hears the bubbles and sees the jumps, the medal is hers alone.
    for(const [k,p] of y.players.entries()){assert(did(p,'pop',from[k]).length>=11,p.hero+' has heard '+did(p,'pop',from[k]).length);assert(did(p,'jump',from[k]).length>=1);assert.equal(won(p,'bike-tune',from[k]),p===t)}
    const words=d.heard.filter(q=>q[1]==='game'&&q[2][0]===ID).length/(y.t-t0+4);speeds.push(words);assert(words<2.2,'she talks too much: '+words.toFixed(2)+' in a second');
    // The bell. The arrow of the cat, and out he is on every screen.
    const n=r.log.length;until(y,()=>g.run.ride.stage==='go',4);assert(wt.games.voice('girl'));y.run(lag[1]*2+.2);assert.equal(did(r,'bell',n).length,1);assert(c.walk.hop());y.run(1+lag[1]*2);for(const p of y.players)assert(!G(p).run.seat,'he still sits there');
    // Somebody comes late and sees her ride.
    y.leave(r);y.run(1);const s=y.join('red','К',40);y.run(2+2*lag[1]);assert(G(s).run.ride,'the late one does not see it');
    // She crashes, everybody sees it; she gets off, and it stands at the same place for all of them.
    const bush=P.shrubs.find(q=>nav.valid(q.x,q.z+2.4,.35)&&nav.valid(q.x,q.z+1.2,.35));put(t,bush.x,bush.z+2.4,PI,4);until(y,()=>g.run.ride.stage==='crash',3,p=>p===t?{x:0,z:-1}:null);y.run(lag[1]*2+.5);for(const p of y.players)assert(G(p).run.ride.stage==='crash'||did(p,'film').length>1,'no crash for '+p.hero);
    until(y,()=>g.run.ride.stage==='go',4);y.run(3);assert.equal(wt.action().id,'bike-off');wt.use();y.run(3+3*lag[1]);same(y,'parked');for(const p of y.players){assert(!G(p).run.ride);grounded(p,'parked')}
    // Called, and it comes to her on every screen.
    Object.assign(wt.girl,{x:3,z:10});y.run(1);wt.games.menu().find(c=>c.id==='bike').go();y.run(9);assert(g.run.ride);until(y,()=>false,2);wt.stop();y.run(6);same(y,'called');
    // Her player leaves in the middle of a ride: the others see her get off, and nobody hangs in the air.
    Object.assign(wt.girl,{x:g.b.x+1,z:g.b.z});y.run(1);assert(g.mount());y.run(3,p=>p===t?{x:0,z:1}:null);y.leave(t);y.run(9);same(y,'she has left');for(const p of y.players){assert(!G(p).run.ride,'a ghost rides');grounded(p,'she has left')}
    // Now she is a friend of the game, and whoever asks gets his ride, whoever leads her.
    for(const [k,p] of y.players.entries()){if(p.hero==='dog')continue;const q=G(p).b;Object.assign(own(p),{x:q.x+.9+.3*k,z:q.z+.8});p.walk.girl.x=q.x+2;p.walk.girl.z=q.z-1}y.run(2+lag[1]);
    if(gap(c.walk.girl,G(c).b)<13){assert.equal(c.walk.action().id,'bike-ask');c.walk.use();y.run(8+3*lag[1]);assert(y.players.some(p=>G(p).run.ride),'nobody drives him');y.run(6);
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
        if(k<.5&&act){if(act.hold){act.hold.down();if(rnd()<.6)act.hold.up()}else p.walk.use()}else if(k<.65)p.walk.hop();else if(k<.72)p.walk.games.voice(p.hero);else if(k<.77)p.walk.stop();else if(k<.80){const c=p.walk.games.menu().find(c=>c.id==='bike');if(c&&!c.off)c.go()}
        thumbs.set(p,rnd()<.2?null:{x:sin(rnd()*6.3),z:cos(rnd()*6.3)})
      }
      const k=rnd(),free=heroes.filter((h,i)=>!y.seats[i]);
      if(k<.05&&y.players.length<4&&free.length)y.join(free[Math.floor(rnd()*free.length)],names[n++%4]+n,rnd()*20);else if(k<.10&&y.players.length>1)y.leave(y.players[Math.floor(rnd()*y.players.length)]);
      else if(k<.15&&free.length)y.move(y.players[Math.floor(rnd()*y.players.length)],free[Math.floor(rnd()*free.length)]);
      y.run(.25+rnd()*.9,p=>thumbs.get(p))
    }
    for(const p of y.players)p.walk.stop();y.run(14);
    for(const p of y.players){const g=G(p);assert(!g.run.ride&&!g.run.seat&&!g.run.call,'round '+round+' '+p.hero+': '+JSON.stringify([!!g.run.ride,!!g.run.seat,!!g.run.call]));grounded(p,'round '+round)}same(y,'round '+round,.1);
    // The season turns: no bicycle in the snow, and in the next summer it stands at the shed.
    for(const p of y.players){p.walk.stop();const w=p.dress('winter');p.crew.bind(w);w.who=p.hero==='girl'||p.hero==='dog'?p.hero:'cat'}
    for(const p of y.players){const g=G(p);assert(!g.b&&!g.menu&&!g.offers)}y.run(1)
  }
});
