// «Горка» in Node: one to four players, a bad line, thumbs that do anything, leaving in the middle.
// No page and no network, see yard-post.mjs. Prints every part, ends by itself.
import assert from 'node:assert/strict';
import {post,nav,gap,random,reseed} from './yard-post.mjs';
import {names} from '../src/yard/keep.js';
import {list} from '../src/yard/games.js';
import {heightAt} from '../src/yard/terrain.js';
import {trees,bushes} from '../src/yard/layout.js';
import * as F from '../src/yard/sled-films.js';

const heroes=['girl','dog','cat','red'],stay={x:0,z:0},rnd=(()=>{let s=4711;return ()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296)})();
const G=p=>p.walk.games.find('sled'),top=F.at(...F.rest.big);
const own=p=>p.walk.who==='cat'?p.walk.cat:p.walk[p.walk.who];
const say=t=>console.log('ok',t);
// Everybody to the top of the hill, round the ring.
function gather(y){y.players.forEach(p=>G(p).rings.forEach((t,i)=>{if(t.where==='low'){const [s,u]=i?F.rest.small:F.rest.big;Object.assign(t,{where:'top',s,u,h:0,y:0,roll:0})}}));y.players.forEach(p=>{const w=p.walk;heroes.forEach((h,i)=>{const b=G(p).body(h);if(b&&!w.away(b)){b.x=top.x-1.5+i*.95;b.z=top.z-1.35-(i%2)*.35;b.goal=null;b.way=[]}})});y.run(.6)}
// After everything: on the ground, in a free place, nothing left of a pose.
function grounded(p,why){
  const w=p.walk;
  for(const h of heroes){
    const b=G(p).body(h);if(!b||w.away(b)||(h==='cat'||h==='red')&&!(h===(w.skin||'cat')?w.tom:w.mate).out)continue;
    if(b.perch)continue;
    assert(Math.abs(b.y-.018)<.03||b.air,`${why}: ${h} hangs at ${b.y}`);assert(nav.valid(b.x,b.z,.15),`${why}: ${h} stands in something ${b.x.toFixed(1)} ${b.z.toFixed(1)}`);
    assert(!b.fun||!b.fun.sled,`${why}: ${h} still sits`);assert(!b.tilt&&!b.bank&&!b.tumble&&!b.sink&&!b.rein,`${why}: ${h} is askew`);assert(!b.fx||!b.fx.sled||!(b.fx.white||b.fx.dizzy||b.fx.hay),`${why}: ${h} keeps his snow`)
  }
}
const quiet=p=>!G(p).run.ride&&!G(p).my.on;
function until(y,f,most,input){for(let t=0;t<most;t+=.1){if(f())return t;y.run(.1,input)}return -1}

// ---- The lists only grow at their end
const ID=list.findIndex(g=>g[0]==='sled');assert(ID>list.findIndex(g=>g[0]==='grand'));assert(names.indexOf('sled')>names.indexOf('grand'));
// The way, the heap and every place of the last pictures are free. Nobody rides into anything.
for(let s=F.top;s<=0;s+=.25)for(const u of [-1.05,0,1.05]){
  const p=F.at(s,u);if(s>-1.4)continue;assert(nav.valid(p.x,p.z,.3),`the run is not free at ${s} ${u}`);
  for(const t of trees.concat(bushes))assert(gap(p,{x:t.x,z:t.z})>(t.r||.3)+.55,`a tree or a bush beside the run at ${s} ${u}`)
}
F.cards.forEach((c,i)=>heroes.forEach(h=>{const [s,u]=F.standOf(i,h),p=F.at(s,u);assert(nav.valid(p.x,p.z,.3)&&F.rim(p.x,p.z)>1.04,`${c}: no room for ${h}`);heroes.forEach(q=>{if(q!==h)assert(gap(p,F.at(...F.standOf(i,q)))>.55,`${c}: ${h} and ${q} in one place`)})}));
say('the way, the heap and the places');

// ---- Every surprise with every crew, both seasons: the films on their own, step by step
{
  // A hop of a player's own, at a moment when no hump is near, as jump() in sled.js wants it.
  let free=.3;while(F.ownHops(0).some(h=>free>h.t-.75&&free<h.t+h.T+.1))free+=.05;
  const o=F.pose(),q=F.ringPose();let films=0;
  for(const winter of [true,false])for(let m=1;m<16;m++)for(let card=0;card<6;card++)for(const turn of [-1,1]){
    const crew=heroes.filter((h,i)=>m>>i&1);if(card===5&&(crew.length<2||!crew.includes('dog'))||card===2&&crew.length<2)continue;
    const r={v:0,summer:!winter,crew,seats:F.seatsOf(crew,winter,false),tail:false,s0:F.top,u:.3,vu:.2,t:0,wait:F.PUSH,skip:0,hops:F.ownHops(0).concat({t:free,h:.46,T:.56}),turn,phase:'ride',card,was:{},acts:{}};r.end=F.endsAt(card);films++;
    const last={};let fresh=true;
    const look=(h,t)=>{
      for(const k of ['s','u','y','h','tilt','bank','tumble'])assert(Number.isFinite(o[k]),`${F.cards[card]} ${crew} ${h}: ${k} at ${t}`);for(const k in o.f)assert(Number.isFinite(o.f[k])&&Math.abs(o.f[k])<=7,`${F.cards[card]} ${h}: ${k}=${o.f[k]} at ${t}`);
      assert(o.y>-2.4&&o.y<4.2,`${F.cards[card]} ${h} at ${o.y}`);
      // Nobody jumps from one picture to the next. Only out of the snow they shoot straight up.
      const l=last[h],pops=card===0&&r.phase==='end'&&Math.hypot(o.s-l[0],o.u-l[1])<.01;if(l&&!fresh)assert(Math.hypot(o.s-l[0],o.u-l[1],o.y-l[2])<(pops?.6:.36),`${F.cards[card]} of ${crew}: ${h} jumps ${Math.hypot(o.s-l[0],o.u-l[1],o.y-l[2]).toFixed(2)} m at ${t}`);last[h]=[o.s,o.u,o.y]
    };
    for(;r.t<r.wait+r.end;r.t+=1/30){F.ringRide(r,q);for(const h of crew){F.fresh(o);F.riding(r,h,q,o,winter);look(h,'t'+(r.t-r.wait).toFixed(2))}fresh=false}
    F.ringRide(r,q);r.hit={s:q.s,u:q.u,y:q.y,h:q.h};for(const h of crew){F.fresh(o);F.riding(r,h,q,o,winter);r.was[h]={s:o.s,u:o.u,y:o.y,h:o.h}}
    r.phase='end';for(r.e=0;r.e<F.lasts[card];r.e+=1/30){F.ringEnd(r,q);for(const h of crew){F.fresh(o);F.ending(r,h,q,o,winter);look(h,'e'+r.e.toFixed(2))}}
    // The last picture is where the walk goes on.
    r.e=F.lasts[card];for(const h of crew){F.fresh(o);F.ending(r,h,q,o,winter);const S=F.standOf(card,h);assert(Math.hypot(o.s-S[0],o.u-S[1])<.2&&o.y<.06,`${F.cards[card]} of ${crew}: ${h} ends at ${o.s.toFixed(2)} ${o.u.toFixed(2)} ${o.y.toFixed(2)}, not at ${S}`)}
    assert(F.score(r).every((c,i,a)=>c[0]<F.lasts[card]&&(!i||c[0]>=a[i-1][0])))
  }
  say(films+' films')
}
// ---- What one sees of them: from the front three faces side by side, nobody behind anybody. Reins only
// in summer and only in her hands. And whoever sees Lili covered from nose to tail looks at her.
for(const winter of [true,false]){
  const crew=['girl','dog','cat'],S=F.seatsOf(crew,winter,false),o=F.pose(),q=F.ringPose(),from=[2.2,-1.03],side=h=>Math.atan2(S[h][0]-from[1],from[0]-S[h][2]);
  assert(side('girl')-side('dog')>.07&&side('cat')-side('girl')>.07,'faces one behind the other: '+crew.map(h=>side(h).toFixed(2)));
  for(let card=0;card<6;card++){
    const r={v:0,summer:!winter,crew,seats:S,tail:false,s0:F.top,u:0,vu:0,t:3,wait:F.PUSH,skip:0,hops:F.ownHops(0),turn:1,phase:'ride',card,was:{},acts:{}};r.end=F.endsAt(card);
    F.ringRide(r,q);F.fresh(o);F.riding(r,'girl',q,o,winter);assert.equal(o.rein,winter?0:1);
    r.t=r.wait+r.end;F.ringRide(r,q);r.hit={s:q.s,u:q.u,y:q.y,h:q.h};for(const h of crew){F.fresh(o);F.riding(r,h,q,o,winter);r.was[h]={s:o.s,u:o.u,y:o.y,h:o.h}}r.phase='end';
    if(card===5){r.e=1.2;const d=F.standOf(5,'dog');F.ringEnd(r,q);for(const h of ['girl','cat']){F.fresh(o);F.ending(r,h,q,o,winter);const to=Math.atan2(d[1]-o.u,d[0]-o.s),off=Math.abs(Math.atan2(Math.sin(o.h+o.f.hy-to),Math.cos(o.h+o.f.hy-to)));assert(off<.5,`${h} looks past her: ${off.toFixed(2)}`)}}
    r.e=F.lasts[card]-.01;F.ringEnd(r,q);F.fresh(o);F.ending(r,'girl',q,o,winter);assert.equal(o.rein,0,F.cards[card]+': still the reins')
  }
}
say('faces and reins');

// ---- One player, whoever he is
for(const season of ['winter','summer'])for(const who of ['girl','dog','cat']){
  const y=post({season}),p=y.join(who,'A'),w=p.walk;y.run(.5);gather(y);
  if(who==='cat'){w.girl.x=w.dog.x=0;w.girl.z=20;w.dog.z=20.8;y.run(.1)}
  assert.equal(G(p).wish().rank,1);assert.equal(w.action().id,'sled-go',`${who}: ${w.action()&&w.action().id}`);
  const seen=[];
  for(let n=0;n<7;n++){
    // Every press is answered at once.
    const before=p.log.length;if(n)gather(y);w.use();y.run(.1);assert(G(p).run.ride||G(p).my.on,'nothing happened');assert(p.log.length>before);
    assert(until(y,()=>G(p).run.ride&&G(p).run.ride.phase==='ride',5)>=0,'it never goes off');const r=G(p).run.ride;seen.push(r.card);assert.equal(r.pilot,G(p).run.ride.crew.length===1?r.crew[0]:who==='cat'?'cat':who);
    if(who!=='cat')assert(r.crew.includes('girl')&&r.crew.includes('dog'),'nobody comes along: '+r.crew);
    const t=until(y,()=>quiet(p)||G(p).my.on==='after',16);assert(t>5&&t<14,'the ride takes '+t);y.run(4);assert(quiet(p));grounded(p,who+' after '+F.cards[r.card])
  }
  // Never the same twice running, and nothing comes back before all the others have been.
  seen.forEach((c,i)=>assert(!i||c!==seen[i-1],'twice: '+seen));const kinds=who==='cat'?5:6;assert(new Set(seen.slice(0,kinds)).size>=kinds-1,'too much of the same: '+seen);
  assert.equal(G(p).wish().rank,2);assert(w.games.find('sled'));
  say(`${season}, ${who} alone: ${seen.map(c=>F.cards[c]).join(' ')}`)
}

// ---- Up again: one press, the ring comes along, and off once more. A push on the stick ends it.
for(const who of ['girl','dog','cat']){
  const y=post({season:'winter'}),p=y.join(who,'A'),w=p.walk;y.run(.5);gather(y);w.use();until(y,()=>G(p).my.on==='after',18);assert.equal(w.action().id,'sled-more');w.use();y.run(.1);assert.equal(G(p).my.on,'up');
  y.run(1.5);let near=9;y.each=()=>{if(G(p).run.tow)near=Math.min(near,gap(w.girl,w.dog))};
  y.run(1.5);const t=G(p).run.tow;assert(t,'nobody pulls');assert(gap(F.at(G(p).rings[0].s,G(p).rings[0].u),G(p).body(t.by))<2.3,'the rope is too long');if(who==='cat')assert(t.cats.cat,'the cat walks');
  const s=until(y,()=>G(p).run.ride,22);assert(s>=0,who+': it never comes up');y.each=null;assert(near>.5,`${who}: the girl and Lili run through each other, ${near.toFixed(2)} m`);until(y,()=>G(p).my.on==='after',18);w.use();y.run(2);y.run(.6,()=>({x:1,z:0}));assert(!G(p).my.on,'the stick does not end it');
  // The hand opens at once. A cat only jumps off: whoever pulls brings the ring up and comes back.
  assert(until(y,()=>!G(p).run.tow,who==='cat'?22:3)>=0,'the rope is still in her hand');y.run(1);grounded(p,'off the rope');
  // Whoever goes away finds it at the top when he comes back.
  Object.assign(own(p),{x:0,z:20});y.run(12);assert.equal(G(p).rings[0].where,'top');say(who+' up again in '+s.toFixed(1)+' s')
}

// ---- The big one is still at the bottom, and somebody stands at the top: he takes the small one
for(const who of ['girl','dog','cat']){
  const y=post({season:'winter'}),p=y.join(who,'A'),w=p.walk;y.run(.5);gather(y);w.use();until(y,()=>G(p).my.on==='after',18);y.run(4);const s=F.at(F.rest.small[0]-.9,F.rest.small[1]-.6);Object.assign(own(p),{x:s.x,z:s.z});y.run(.1);
  assert.equal(w.action().id,'sled-small');w.use();y.run(3);assert.equal(G(p).run.ride.v,1);assert.equal(G(p).run.ride.crew.join(),who);until(y,()=>quiet(p),18);y.run(1);grounded(p,'the small one')
}
say('the small one');
// ---- Lili without a ring
{
  const y=post({season:'winter'}),p=y.join('dog','A'),w=p.walk;y.run(.4);const s=F.at(-18,.3);Object.assign(w.dog,{x:s.x,z:s.z,heading:F.down});y.run(.05);assert.equal(w.action().id,'sled-belly');w.use();y.run(1);
  assert.equal(G(p).run.ride.v,2);assert(w.dog.fun.splat>.9);assert.equal(G(p).rings[0].where,'top');until(y,()=>G(p).my.on==='after',16);y.run(4);assert(quiet(p));grounded(p,'on her belly');say('on her belly')
}

// ---- Two, three and four players, a good line and a bad one: the same ride on every screen
for(const lag of [[.03,.12],[.2,.9]])for(const crew of [['girl','dog'],['girl','cat'],['dog','cat'],['cat','red'],['girl','dog','cat'],['girl','dog','cat','red']]){
  const y=post({season:'winter',lag}),all=crew.map((h,i)=>y.join(h,'ABCD'[i]));y.run(1.5);gather(y);y.run(1);
  all[0].walk.use();y.run(lag[1]+.15);for(const p of all.slice(1))assert(p.walk.action()&&p.walk.action().id==='sled-go',`${p.hero}: ${p.walk.action()&&p.walk.action().id}`);all.slice(1).forEach(p=>p.walk.use());
  assert(until(y,()=>all.every(p=>G(p).run.ride&&G(p).run.ride.phase==='ride'),6)>=0,'not everybody goes: '+crew);y.run(1.5);
  const cards=new Set(all.map(p=>G(p).run.ride.card)),aboard=all.map(p=>G(p).run.ride.crew.join());assert.equal(cards.size,1,'another surprise on another screen');assert.equal(new Set(aboard).size,1,'not the same crew: '+aboard.join(' | '));for(const h of crew)assert(aboard[0].includes(h),h+' stays behind');
  // Nobody hangs beside the ring, on no screen.
  let worst=0;y.each=()=>{for(const p of all){const r=G(p).run.ride;if(!r||r.phase!=='ride'||r.t<r.wait+.2)continue;if(F.cards[r.card]==='race')continue;for(const h of r.crew){const t=G(p).rings[r.tail&&h==='red'?1:0],b=G(p).body(h);worst=Math.max(worst,gap(b,F.at(t.s,t.u)))}}};
  assert(until(y,()=>all.every(quiet),24)>=0,'it does not end');y.each=null;assert(worst<1.25,'beside the ring: '+worst.toFixed(2));y.run(1);all.forEach(p=>grounded(p,crew.join()));
  say(`${crew.join('+')}, late ${lag[1]} s, ${F.cards[[...cards][0]]}`)
}

// ---- Somebody goes in the middle of it, at any moment
{
  let n=0;
  for(const at of [.3,1,1.8,3,5,7.5,9,11,13])for(const who of [0,1]){
    const y=post({season:who?'winter':'summer'}),a=y.join('girl','A'),b=y.join('dog','B');y.run(1);gather(y);a.walk.use();y.run(.4);b.walk.use();y.run(at);
    const gone=who?b:a,left=who?a:b;y.leave(gone);assert(until(y,()=>quiet(left),26)>=0,`left at ${at}: the other one never gets off`);y.run(1);grounded(left,'left at '+at);n++
  }
  // Another portrait, home, another game: release() at any moment.
  for(let k=0;k<26;k++){const y=post({season:'winter'}),p=y.join(['girl','dog'][k%2],'A');y.run(.4);gather(y);p.walk.use();y.run(.2+k*.55);p.walk.stop();y.run(.1);assert(!G(p).my.on,'still at it after stop()');y.run(1.5);grounded(p,'stopped at '+(.2+k*.55).toFixed(2));n++}
  say(n+' times somebody goes in the middle')
}

// ---- Thumbs that do anything: pressing like mad, only steering, tapping everywhere
{
  for(const kind of ['press','steer','all']){
    const y=post({season:'winter'}),a=y.join('girl','A'),b=y.join('cat','B');y.run(1);gather(y);let n=0;
    const input=p=>{n++;const w=p.walk;if(kind!=='steer'&&rnd()<.25)w.use();if(kind==='all'){if(rnd()<.05)w.jump&&w.jump();if(rnd()<.04)w.send&&w.send({x:22+rnd()*12,z:10+rnd()*32});if(rnd()<.02)w.stop()}return kind==='press'?stay:rnd()<.7?{x:Math.sin(n*.011)*(rnd()<.9?1:0),z:Math.cos(n*.017)}:stay};
    y.run(45,input);until(y,()=>quiet(a)&&quiet(b),26);y.run(5);assert(quiet(a)&&quiet(b),kind+': it never comes to rest');for(const p of [a,b]){p.walk.stop();y.run(.8);grounded(p,kind)}
  }
  say('three kinds of thumbs')
}

// ---- Whoever lets go of the rope while he still rolls does not have it in his hand again at once
{
  const y=post({season:'winter'}),p=y.join('girl','A'),w=p.walk;y.run(.5);gather(y);w.use();until(y,()=>G(p).my.on==='after',18);y.run(4);const t=G(p).rings[0];
  const s=F.at(t.s-1.4,t.u);Object.assign(own(p),{x:s.x,z:s.z,goal:null,way:[]});y.run(1.2,()=>({x:Math.sin(F.down+Math.PI),z:Math.cos(F.down+Math.PI)}));assert(G(p).run.tow,'whoever walks up has no ring behind him');
  w.stop();for(let i=0;i<20;i++){y.run(.1);assert(!G(p).run.tow,'the rope is back in her hand after '+(i+1)/10+' s')}grounded(p,'let go');say('let go is let go')
}
// ---- Four players, late words, every fifth one lost: nobody sits on another
// screen for long after he has got off on his own, neither in the ring that runs nor in the one on its rope
{
  let long=0,off=0,pulled=0;
  // DICE=8 for eight throws of the dice, these two have everything in them.
  const dice=process.env.DICE?Array.from({length:+process.env.DICE},(_,i)=>i+1):[4,8];
  for(const k of dice){
    reseed(k*101);const y=post({season:k%2?'winter':'summer',lag:[.2,.8]}),crew=['girl','dog','cat','red'],all=crew.map((h,i)=>y.join(h,'ABCD'[i])),press=p=>{const a=p.walk.action();if(a&&/^sled/.test(a.id))p.walk.use();return !!a},carry=y.carry,ghost={};y.run(1.5);gather(y);
    // Not into the bench up there.
    for(const p of all)if(!p.walk.away(G(p).body('red')))Object.assign(G(p).body('red'),{x:top.x-.9,z:top.z-2.3});y.run(1);
    y.carry=(...v)=>{if(random()>.2)carry(...v)};
    y.each=()=>{for(const p of all)for(const h of crew){
      const q=all.find(o=>o.hero===h),r=G(p).run.ride,w=G(p).run.tow,Q=G(q).run,sits=p!==q&&(r&&r.phase==='ride'&&r.acts[h]&&!(Q.ride&&Q.ride.acts[h])&&(!Q.ride||Q.ride.phase==='ride')||w&&w.cats[h]&&!(Q.tow&&Q.tow.cats[h]));
      const id=p.hero+h;ghost[id]=sits?(ghost[id]||0)+1/30:0;long=Math.max(long,ghost[id])}};
    press(all[k%4]);y.run(1);all.forEach(p=>{if(p!==all[k%4])press(p)});until(y,()=>all.some(p=>G(p).run.ride&&G(p).run.ride.phase==='ride'),7);y.run(1.2+k*.3);
    // One of them has had enough in the middle of it.
    const one=all[(k+1)%4];if(G(one).run.ride&&G(one).run.ride.acts[one.hero]){one.walk.stop();off++}
    assert(until(y,()=>all.every(p=>!G(p).run.ride),26)>=0,'it does not end');
    // Up again, a cat like a king in the ring, and he jumps off on the way.
    const cat=all[2],up=p=>until(y,()=>{const a=p.walk.action();return !!a&&/^sled-(more|up)/.test(a.id)&&!!p.walk.use()},4);up(all[0]);y.run(1);up(cat);if(until(y,()=>G(cat).run.tow&&G(cat).run.tow.cats.cat,9)>=0){y.run(1.5);cat.walk.stop();pulled++}y.run(26);y.each=null;y.carry=carry;y.run(3);
    for(const p of all){p.walk.stop();y.run(1.2);grounded(p,'lost words '+k)}
  }
  assert(long<9,'somebody sits there who has long got off: '+long.toFixed(1)+' s');assert(off>0&&pulled>0,`tried too little: ${off} ${pulled}`);say(`lost words: ${off} got off in the ride, ${pulled} on the rope, on another screen for ${long.toFixed(1)} s at most`)
}

// ---- The words on the wire are few and short, and one that comes twice does no harm
{
  const y=post({season:'winter'}),a=y.join('girl','A'),b=y.join('dog','B');y.run(1);gather(y);const sent=[],tell=a.crew.tell;a.crew.tell=(...v)=>{if(v[0]==='game'&&v[1]===ID){sent.push(v);tell(...v);tell(...v)}else tell(...v)};
  a.walk.use();y.run(.4);b.walk.use();until(y,()=>quiet(a)&&quiet(b),26);assert(sent.length>3&&sent.length<30,'words: '+sent.length);assert(sent.every(v=>v.length<=10));grounded(a,'twice');grounded(b,'twice');
  // A late friend sees it from the middle on.
  gather(y);a.walk.use();y.run(4.5);const c=y.join('cat','C');y.run(1.5);assert(quiet(c)||G(c).run.ride);assert(until(y,()=>[a,b,c].every(quiet),26)>=0);[a,b,c].forEach(p=>grounded(p,'late'));say('words: '+sent.length+' for a ride')
}
console.log('yard-sled: all fine');process.exit(0);
