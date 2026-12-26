// The little carousel and the training machine in Node: one to four players, a bad line, somebody vanishes
// in the middle, another game begins. No page and no network, see yard-post.mjs. Ends by itself.
import assert from 'node:assert/strict';
import {post,nav,gap,reseed} from './yard-post.mjs';
import * as F from '../src/yard/play/spin-films.js';
import * as R from '../src/yard/play/spin-ride.js';
import {spinMedals,enough} from '../src/yard/play/spin.js';

const {hub,pace:F0}=F,heroes=['girl','dog','cat','red'],S=p=>p.walk.games.find('spin'),own=p=>p.walk.who==='cat'?p.walk.cat:p.walk[p.walk.who],say=t=>console.log('ok',t);
const log=(p,game,what)=>p.log.filter(l=>l[0]==='game'&&l[1].game===game&&l[1].what===what).map(l=>l[1]);
const until=(y,f,most,input)=>{for(let t=0;t<most;t+=.1){if(f())return t;y.run(.1,input)}return -1};
const place=(p,x,z)=>{const b=own(p);b.x=x;b.z=z;b.goal=null;b.way=[]};
const beside=(p,k=0)=>place(p,hub.x-1.5+.1*k,hub.z+[.2,-.9,.9,-.3][k]);
const sits=(p,h=p.hero)=>S(p).on[h]&&S(p).on[h].stage==='on';
// A finger that draws circles, so many radians a second; more than zero is clockwise on the screen. Zero: it goes up.
const hand=(p,speed)=>{
  const G=p.walk.games,q=p.hand||(p.hand={on:false,a:0}),at=()=>({x:300+90*Math.cos(q.a),y:300+90*Math.sin(q.a),travel:99});
  if(!speed){if(q.on)G.finger(2,at());q.on=false;return}
  if(!q.on&&!(q.on=G.finger(0,at())))return;for(let i=0;i<2;i++){q.a+=speed/60;G.finger(1,at())}
};
// The yellow button, held or let go.
const brake=(p,on)=>{if(on===!!p.held)return;if(!on){p.walk.grab(false);p.held=false;return}const o=p.walk.action();if(o&&o.id==='spin-brake'){assert(o.hold);p.held=p.walk.grab(true)}};
// Somebody who plays it: circles until so many seconds are left, then the brake until it is slow. True: he brakes just now.
const rider=(p,left=1.5,speed=6.4)=>{const g=S(p),q=g.on[p.hero];if(!q||q.stage!=='on'){hand(p,0);brake(p,false);p.stops=false;return}if(q.left<left)p.stops=true;if(g.disc.w<1.5)p.stops=false;hand(p,p.stops?0:speed);brake(p,!!p.stops)};
const still=p=>{hand(p,0);brake(p,false);p.stops=false};
function grounded(p,why){
  const w=p.walk;
  for(const h of heroes){
    const b=S(p).body(h);if(!b||(h==='cat'||h==='red')&&!((h===(w.skin||'cat')?w.tom:w.mate)||{}).out||b.perch||w.away(b))continue;
    assert(b.y<.05&&!b.air,why+': '+p.hero+' sees '+h+' in the air '+b.y);assert(nav.valid(b.x,b.z,.2),why+': '+h+' stands in something '+b.x.toFixed(2)+' '+b.z.toFixed(2));
    assert(!(b.fun&&(b.fun.spin||b.fun.gym)),why+': '+h+' keeps his pose');assert(!S(p).on[h],why+': '+h+' still sits there')
  }
}
// ---- Only the numbers: robots with slow eyes and wrong decisions, a hundred rides each
{
  let seed=1;const dice=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296),med=(a,k=.5)=>a.slice().sort((x,y)=>x-y)[Math.floor(a.length*k)];
  function ridden(kind,s,late,wrong){
    seed=s;for(let i=0;i<5;i++)dice();const d=R.ride(),q={grip:1,left:9,saves:0,firm:1},dt=1/60,past=[],v0=kind==='perfect'?7:kind==='quick'?6+2.5*dice():4.8+2.6*dice();let t=0,all=0,mode='go',till=0,plan=null,star=0,busy=0;
    for(let i=0;i<60*400;i++){
      t=i*dt;past.push([d.w,q.left,d.n]);const [w,left,n]=past[Math.max(0,past.length-1-Math.round(late*60))];let F=0,stop=false;
      if(kind==='kicks'){if(i%25===0){R.kick(d);busy=t}}
      else if(kind==='circles')F=v0;
      else if(kind!=='idle'){
        if(mode==='go'){
          F=v0*(1+.25*Math.sin(t*3)*dice());if(!plan&&w>F0.wild)plan={wrong:dice()<wrong,early:dice()<.4,at:t,only:kind==='child'&&dice()<.35,limit:1.9-.9*dice()};
          if(plan&&(plan.wrong?plan.early?t-plan.at>1+2*dice():left<.3:kind==='perfect'?left<.95:left<plan.limit||n>=8&&dice()<.004))mode='stop'
        }
        if(mode==='stop'){F=0;stop=!plan.only;if(left<1.2&&dice()<.03)plan.only=false;if(w<R.slow-.1){mode='rest';till=t+.5+dice()*(kind==='perfect'?0:1.2);stop=false;plan=null}}
        else if(mode==='rest'&&t>till)mode='go'
      }
      if(F||stop)busy=t;if(d.w<F0.wild&&(t-busy>R.bored||t-star>R.calm(q.saves)))return {t,all,fell:false};
      d.brake=stop?1:0;R.pull(d,F,dt);if(R.count(d,dt))star=t;R.hold(q,d.w,dt);if(d.w<R.slow&&d.n){all+=d.n;d.n=0;q.saves++}if(q.grip<=0)return {t,all,fell:true}
    }
    return {t,all,fell:false}
  }
  const table={};for(const [name,kind,late,wrong] of [['idle','idle',0,0],['only kicks','kicks',0,0],['never lets go','circles',0,0],['child 450 ms, 35 %','child',.45,.35],['child 350 ms, 20 %','child',.35,.2],['quick 250 ms, 5 %','quick',.25,.05],['perfect','perfect',.05,0]]){
    const r=Array.from({length:100},(_,i)=>ridden(kind,i*77+3,late,wrong)),q=table[name]={t:med(r.map(k=>k.t)),most:Math.max(...r.map(k=>k.t)),all:med(r.map(k=>k.all)),medal:r.filter(k=>k.all>=enough).length,fell:r.filter(k=>k.fell).length};
    if(process.env.TABLE)console.log(name.padEnd(20),'median',q.t.toFixed(0)+' s, most '+q.most.toFixed(0)+' s · stars saved',q.all,'· medal '+q.medal+' % · fell '+q.fell+' %')
  }
  assert(table.idle.most<20&&table.idle.all===0,'it plays by itself');assert(table['only kicks'].all===0&&table['only kicks'].most<60,'kicks are enough');assert(table['never lets go'].fell===100&&table['never lets go'].most<20&&table['never lets go'].all===0,'one cannot lose');
  for(const k of ['child 450 ms, 35 %','child 350 ms, 20 %'])assert(table[k].t>15&&table[k].t<50&&table[k].medal>=25&&table[k].medal<=80,k+' '+JSON.stringify(table[k]));
  assert(table['quick 250 ms, 5 %'].t>45&&table['quick 250 ms, 5 %'].t<100&&table['quick 250 ms, 5 %'].medal>85);assert(table.perfect.most<180&&table.perfect.all>=enough,'without an end');
  say('robots: nothing plays by itself, who never lets go falls, a child gets the medal now and then')
}
// ---- Alone, for each hero: up, circles, a star, the brake, saved, on again, off, home again
for(const season of ['summer','winter'])for(const hero of heroes){
  reseed();const book={},y=post({season,given:{pro:{open:()=>false,grant:()=>false,best:id=>id in book?book[id]:null,record:(id,n)=>!(book[id]>=n)&&(book[id]=n,true)}}}),p=y.join(hero,'Соня'),way=season==='summer'?1:-1;y.run(2);for(const h of ['girl','dog']){const b=S(p).body(h);if(h!==hero){b.x=hub.x-2.6;b.z=hub.z+1.4;b.goal=null}}beside(p);y.run(.2);
  const g=S(p);assert(g.sit(),hero+' may not sit down');assert(until(y,()=>sits(p),6)>=0,hero+' does not sit');const b=own(p);assert(gap(b,hub)<.6,'on the chair');
  assert(p.walk.games.prompt()&&!p.walk.games.gauge(),'a button and no scale');assert(g.hint(),'no hand shows how it goes');
  // Slowly it is only fun, and everybody holds on. The disc goes the way the finger goes.
  y.each=()=>hand(p,2.6*way);y.run(6);assert(sits(p),hero+' has lost hold though it was slow');assert(g.disc.w>1.4&&g.disc.w<F0.wild,'it hardly turns '+g.disc.w);assert.equal(g.disc.dir,-way,'it turns the other way');assert(g.my.taught);assert.equal(g.disc.n,0);
  // Faster: a star for each turn. The brake: they are mine.
  y.each=()=>hand(p,6.2*way);assert(until(y,()=>g.disc.n>=3,15)>0,'no stars');assert(g.on[hero].legs>.1,'nothing to be seen on the body');y.each=()=>{hand(p,0);brake(p,true)};
  const t0=until(y,()=>g.my.pocket>0,4);assert(t0>0&&t0<2.4,hero+' needs too long to stop '+t0);assert(sits(p),'thrown off though he has braked');assert.equal(log(p,'spin','save').length,1);assert.equal(book.spin,g.my.pocket);y.run(.8);assert(g.on[hero].grip>.6,'he finds no hold again');
  // Again, and now nobody lets go. What he had saved stays, the rest is scattered. A second before one hand is off.
  const had=g.my.pocket;let off=0;brake(p,false);y.each=()=>{hand(p,6.4*way);const q=g.on[hero];if(q&&q.stage==='on'&&q.off>.5)off+=1/30};
  const t=until(y,()=>g.my.on==='fly',25);assert(t>1,hero+' never flies off '+t);assert(off>.9,hero+': one does not see it coming '+off.toFixed(2));still(p);y.each=null;y.run(.1);assert.equal(log(p,'spin','lost').length,1,'the stars are not scattered');assert.equal(g.disc.n,0);
  assert(until(y,()=>log(p,'spin','sum').length,4)>0);assert.equal(log(p,'spin','sum')[0].n,had);
  assert(until(y,()=>g.prompt()&&g.prompt().id==='spin-again',4)>=0,'nothing to begin again');assert(until(y,()=>!g.my.on,8)>0,'the flight does not end');
  assert(g.dizzy[hero],'not dizzy');y.run(.2);{const o=p.walk.action();assert(o&&o.id==='spin','not offered again at once: '+(o&&o.id));o.tap();assert(until(y,()=>sits(p),9)>0,'he does not come back')}
  p.walk.games.jump();y.run(5);assert(!g.dizzy[hero]);y.run(6);assert(until(y,()=>!Object.keys(g.on).length&&!Object.keys(g.air).length,12)>=0,'a friend stays up there '+Object.keys(g.on));y.run(3);p.walk.stop();y.run(.5);grounded(p,season+' '+hero)
}
say('every hero, summer and winter: up, circles, stars, brake, saved, off, again, and nobody stays there');
// ---- «Ещё раз!» while he still lies there, a tap of a child who does not understand, and nobody who does anything
{
  reseed(5);const y=post(),p=y.join('girl','Соня'),g=S(p);y.run(2);beside(p);y.run(.1);g.sit();until(y,()=>sits(p),6);y.each=()=>hand(p,7);until(y,()=>g.my.on==='fly',25);y.each=null;hand(p,0);until(y,()=>g.prompt(),6);g.prompt().tap();assert(until(y,()=>sits(p),14)>0,'again!');
  // Kicks: fun, never wild. A short touch goes the same way.
  let n=0;y.each=()=>{if(n++%14===0){g.finger(0,{x:5,y:5});assert.equal(g.finger(2,{x:5,y:5,travel:0}),false);assert(g.tap())}};y.run(9);assert(g.disc.w>1&&g.disc.w<F0.wild,'kicks '+g.disc.w);
  // Nothing at all: the hand on the picture comes back, then she gets down.
  y.each=null;let shown=false;const t=until(y,()=>{shown=shown||g.hint();return !g.my.on},26);assert(shown,'nobody helps her');assert(t>8&&t<22,'does nothing for '+t);y.run(4);p.walk.stop();y.run(4);grounded(p,'bored');
  // To and fro is no circle, and against the turn one brakes.
  beside(p);y.run(4);g.sit();until(y,()=>sits(p),6);y.each=()=>{const q=p.k=(p.k||0)+1;if(q===1)g.finger(0,{x:0,y:0});g.finger(1,{x:q%2?90:0,y:0})};y.run(3);assert(g.disc.w<.5,'scratching turns it '+g.disc.w);g.finger(2,{x:0,y:0,travel:99});
  y.each=()=>hand(p,6);y.run(3);const w=g.disc.w,dir=g.disc.dir;y.each=()=>hand(p,-6);y.run(1);assert(g.disc.w<w-1,'the other way does not brake');y.run(3);assert.equal(g.disc.dir,-dir);still(p);y.each=null;p.walk.stop();y.run(4);grounded(p,'both ways')
}
say('again at once, kicks, doing nothing, scratching, the other way round');
// ---- The arrow, the stick, stopping at any moment
{
  reseed(5);const y=post(),p=y.join('girl','Соня');y.run(2);
  for(let k=0;k<26;k++){
    p.walk.stop();y.run(5);beside(p,k%4);y.run(.1);const g=S(p);assert(k%3===1?g.push():g.sit(),'round '+k);y.each=()=>k%5===4?rider(p):hand(p,2+k%5*1.5);y.run(.2+k*.31);y.each=null;
    if(k%4===0)p.walk.stop();else if(k%4===1)p.walk.games.jump();else if(k%4===2)y.run(5,()=>({x:.9,z:.1}));else p.walk.stop();
    still(p);y.run(4);p.walk.stop();y.run(4);grounded(p,'left in round '+k);assert(!g.my.finger&&!g.my.brake&&!g.disc.n,'something stays in round '+k)
  }
}
say('left at any moment: arrow, stick, stop');
// ---- «Космонавт»: who never brakes does not get it, who brakes in time does
{
  reseed(11);const y=post(),p=y.join('girl','Соня');y.run(2);let got=0,tries=0;const g=S(p);
  for(;tries<4&&!got;tries++){beside(p);y.run(.1);g.sit();until(y,()=>sits(p),6);y.each=()=>rider(p);until(y,()=>!sits(p)||log(p,'spin','medal').length,90);got=log(p,'spin','medal').length;y.each=null;still(p);p.walk.stop();y.run(6)}
  assert(got,'nobody can get the medal');say('the medal after '+tries+' rides of somebody who brakes in time');
  p.log.length=0;for(let k=0;k<4;k++){beside(p);y.run(.1);g.sit();until(y,()=>sits(p),6);y.each=()=>hand(p,7);until(y,()=>!sits(p),40);y.each=null;hand(p,0);p.walk.stop();y.run(6)}
  assert(!log(p,'spin','medal').length&&!log(p,'spin','save').length,'too easy: who never brakes gets it as well');assert(spinMedals.length===1&&spinMedals[0].id==='spin-space')
}
// ---- Two, three and four on a bad line: everybody sees the same
for(const n of [2,3,4]){
  reseed(20+n);const y=post({lag:[.05,.35]}),P=heroes.slice(0,n).map((h,i)=>y.join(h,'P'+i));y.run(3);P.forEach(beside);y.run(.6);
  P.forEach((p,i)=>i===1?S(p).push():S(p).sit());const all=()=>P.every(p=>P.every(q=>sits(p,q.hero)));assert(until(y,all,9)>=0,n+': not all of them sit on every screen');
  const seats=P.map(p=>P.map(q=>S(p).on[q.hero].i).join());y.run(2);const now=P.map(p=>P.map(q=>S(p).on[q.hero].i).join());assert(now.every(s=>s===now[0]),'places differ '+now+' was '+seats);assert.equal(new Set(now[0].split(',')).size,n,'two on one chair');
  // One alone draws, slowly, then all of them, and some of them the other way: together it is faster.
  y.each=()=>hand(P[0],2.4);y.run(5);const one=S(P[0]).disc.w;y.each=()=>P.forEach((p,i)=>hand(p,i%2?-1.6:1.6));y.run(5);const w=P.map(p=>S(p).disc.w);assert(Math.max(...w)-Math.min(...w)<.8,'speeds '+w);assert(one>1,'one alone '+one);assert(Math.min(...w)>(n-1)*1.1,n+' together '+w);
  const a=P.map(p=>S(p).disc.a%(2*Math.PI));for(const k of a){const d=Math.atan2(Math.sin(k-a[0]),Math.cos(k-a[0]));assert(Math.abs(d)<1.1,'angles '+a)}assert.equal(new Set(P.map(p=>S(p).disc.dir)).size,1,'one turns it the other way');
  // Stars are for all who are on it, and one of them brakes for everybody.
  y.each=()=>P.forEach((p,i)=>hand(p,i?0:6.4));assert(until(y,()=>P.every(p=>S(p).disc.n>=2),16)>=0,'stars '+P.map(p=>S(p).disc.n));const string=P.map(p=>S(p).disc.n);assert(Math.max(...string)-Math.min(...string)<=2,'strings '+string);
  y.each=()=>{hand(P[0],0);brake(P[1],true)};assert(until(y,()=>P.every(p=>S(p).my.pocket>0),5)>0,'not everybody has them '+P.map(p=>S(p).my.pocket));brake(P[1],false);y.each=null;const pockets=P.map(p=>S(p).my.pocket);assert(Math.max(...pockets)-Math.min(...pockets)<=2,'pockets '+pockets);
  // One vanishes in the middle, the others go on.
  const gone=P.pop();hand(gone,0);y.leave(gone);y.run(4);{const there=P.map(p=>!!S(p).on[gone.hero]),owner=P.find(p=>!p.walk.away(S(p).body(gone.hero)));assert(!there.some(k=>k)||owner&&S(owner).on[gone.hero],gone.hero+' sits there and nobody moves him')}
  assert(P.some(p=>sits(p)||S(p).air[p.hero]),'the others were thrown off by it');
  y.each=()=>P.forEach(p=>hand(p,5));const flew=()=>P.every(p=>log(p,'spin','off').some(d=>d.who===p.hero));assert(until(y,flew,60)>=0,'not all of them fly off');y.each=null;P.forEach(still);y.run(14);for(const p of P){p.walk.stop()}y.run(3);for(const p of P)grounded(p,n+' players')
}
say('two to four players on a bad line: circles add up, stars for all, one vanishes');
// ---- A tablet that sleeps for 6 and for 15 seconds, in the middle of it, and goes on
for(const nap of [6,15]){
  reseed(40+nap);const y=post({lag:[.05,.2]}),a=y.join('girl','A'),b=y.join('dog','B');y.run(3);beside(a,0);beside(b,1);y.run(.5);S(a).sit();S(b).sit();assert(until(y,()=>[a,b].every(p=>sits(p,'girl')&&sits(p,'dog')),9)>=0);
  y.each=()=>hand(a,2.6);y.run(3);b.asleep=true;y.run(nap);assert(sits(a),'his sleep throws her off');b.asleep=false;y.run(4);assert(sits(b)&&sits(a),'after '+nap+' s he has lost his place');for(const p of [a,b])assert(sits(p,'girl')&&sits(p,'dog'),p.hero+' does not see both after '+nap+' s');assert(Math.abs(S(a).disc.w-S(b).disc.w)<.8,'speeds after '+nap);
  y.each=null;hand(a,0);for(const p of [a,b])p.walk.stop();y.run(5);for(const p of [a,b]){p.walk.stop();y.run(1);grounded(p,'nap '+nap)}
}
say('a tablet sleeps in the middle and comes back');
// ---- Somebody else begins another game, and one who comes in the middle
{
  reseed(3);const y=post({lag:[.05,.2]}),a=y.join('girl','A'),b=y.join('dog','B');y.run(3);beside(a,0);beside(b,1);y.run(.5);S(a).sit();S(b).sit();until(y,()=>sits(a)&&sits(b),8);y.each=()=>hand(a,2.8);y.run(4);
  const c=y.join('cat','C');y.run(3);assert(sits(c,'girl')&&sits(c,'dog'),'who comes later does not see them sit');
  assert(b.walk.games.rounds.cards.length,'no rounds');const card=b.walk.games.rounds.cards.find(k=>!b.walk.games.rounds.why(k.name));assert(card,'no round to begin');b.walk.games.rounds.start(card.name);y.run(1.5);assert(sits(a),'the call throws her off');assert(a.walk.games.rounds.join()&&c.walk.games.rounds.join(),'she may not join');y.each=null;hand(a,0);y.run(3);for(const p of [a,b,c])assert(!S(p).on.dog&&!S(p).on.girl,p.hero+' plays '+card.name+' and still sits there');
  assert(!S(a).my.on&&!S(b).my.on)
}
say('another game begins, a late comer sees the ride');
// ---- Whoever is played and stands by gets the rail, and not the friend whom nobody plays
{
  reseed(8);const y=post({lag:[.05,.2]}),a=y.join('girl','A'),b=y.join('red','B');y.run(3);beside(a,0);beside(b,1);y.run(.5);S(a).sit();y.run(6);assert(sits(a));assert(b.walk.games.offers(own(b)).some(o=>o.id==='spin-push'),'the rail is taken '+Object.keys(S(b).on));
  S(b).push();assert(until(y,()=>[a,b].every(p=>S(p).on.red&&S(p).on.red.i>3&&sits(p,'red')),8)>=0,'he does not push');y.each=()=>hand(b,3);y.run(4);assert(S(a).disc.w>1.2&&S(b).disc.w>1.2,'his circles do not turn it');y.each=null;hand(b,0);for(const p of [a,b])p.walk.stop();y.run(6);for(const p of [a,b]){p.walk.stop();y.run(1);grounded(p,'the rail')}
}
say('the rail is for whoever is played');

// ======== The training machine
const G=p=>p.walk.games.find('gym'),up=(p,h=p.hero)=>!!G(p).on[h]&&G(p).on[h].stage==='on';
const {rig}=await import('../src/yard/play/gym-films.js'),{gymMedals,inRow}=await import('../src/yard/play/gym.js');
const by=(p,k=0)=>place(p,rig.x+[-.1,-1.6,.6,-.3][k],rig.z+[1.1,.3,1.2,-1.2][k]);
const beat=(p,sure=true)=>{const g=G(p),q=g.gauge();if(!q)return;if(sure&&q.value>q.from+.01&&q.value<q.to-.01)g.press()};
const clean=(p,why)=>{for(const h of heroes)assert(!G(p).on[h],why+': '+h+' still trains');grounded(p,why)};
for(const season of ['summer','winter'])for(const hero of heroes){
  reseed();const y=post({season}),p=y.join(hero,'Соня');y.run(2);for(const h of ['girl','dog'])if(h!==hero){const b=S(p).body(h);b.x=rig.x-1.2;b.z=rig.z+2;b.goal=null}by(p);y.run(.2);const g=G(p);
  assert(p.walk.games.offers(own(p)).some(o=>o.id==='gym'),hero+': no button');assert(g.come(),hero+' may not train');assert(until(y,()=>up(p),6)>=0,hero+' does not get on');
  y.each=()=>beat(p);assert(until(y,()=>log(p,'gym','medal').length,40)>0,hero+': no medal after '+g.m.rep);assert(g.m.rep>=inRow);
  assert(until(y,()=>g.who(1)&&up(p,g.who(1)),25)>=0,hero+': nobody comes to pull');assert(until(y,()=>log(p,'gym','won').length,60)>0,hero+': the tug never ends '+g.m.pull);
  y.each=null;y.run(5);p.walk.games.jump();y.run(6);p.walk.stop();y.run(5);clean(p,season+' '+hero)
}
assert(gymMedals.length===1);say('the machine, every hero: twelve in a row, a rival comes, somebody wins, nobody is stuck');
{
  // Thirty strides, and down one gets, also in the middle of the row.
  reseed(4);const y=post(),p=y.join('girl','Соня');y.run(2);for(const h of ['dog']){p.walk[h].x=-20;p.walk[h].z=-4}by(p);y.run(.1);G(p).come();until(y,()=>up(p),6);y.each=()=>beat(p);assert(until(y,()=>!G(p).my.on,140)>0,'no end '+G(p).m.rep);y.each=null;y.run(5);clean(p,'enough')
}
{
  // A cat who does nothing falls asleep, and only hammering gives nothing.
  reseed(9);const y=post(),p=y.join('cat','К');y.run(2);by(p);y.run(.1);G(p).come();until(y,()=>up(p),6);y.run(7);assert(G(p).on.cat.sleep>.9,'he does not sleep');G(p).press();y.run(.3);assert(G(p).on.cat.sleep<.4,'he sleeps on');
  p.log.length=0;let n=0;y.each=()=>{if(n++%8===0)G(p).press()};y.run(40);y.each=null;assert(!log(p,'gym','medal').length,'hammering is enough');p.walk.stop();y.run(4);
  for(let k=0;k<20;k++){by(p,k%4);y.run(.1);G(p).come(k%5===4?1:0);y.each=()=>beat(p);y.run(.2+k*.8);y.each=null;if(k%3===0)p.walk.stop();else if(k%3===1)p.walk.games.jump();else y.run(4,()=>({x:.9,z:.1}));y.run(4);p.walk.stop();y.run(5);clean(p,'left the machine in round '+k)}
}
say('asleep, hammering, left at any moment');
{
  reseed(31);const y=post({lag:[.05,.35]}),a=y.join('girl','A'),b=y.join('dog','B'),c=y.join('red','C');y.run(3);by(a,0);by(b,1);by(c,2);y.run(.5);G(a).come();y.run(.5);G(b).come();G(c).come();
  assert(until(y,()=>[a,b,c].every(p=>up(p,'girl')&&(up(p,'dog')||up(p,'red'))),10)>=0,'not both on every screen '+[a,b,c].map(p=>Object.keys(G(p).on)));
  y.run(3);for(const p of [a,b,c])assert(crowdOf(p)<=2,'three on two places');
  const rival=up(a,'dog')?b:c;y.each=()=>beat(a);assert(until(y,()=>[a,b,c].every(p=>log(p,'gym','won').length),40)>0,'who has won? '+[a,b,c].map(p=>log(p,'gym','won').length+'/'+G(p).m.pull.toFixed(2)));for(const p of [a,b,c])assert.equal(log(p,'gym','won')[0].who,'girl');y.each=null;y.run(6);
  // The other one is stronger, then he vanishes in the middle of it.
  by(rival,1);y.run(.1);G(rival).come();until(y,()=>up(a,rival.hero),8);y.each=()=>beat(rival);y.run(2);y.leave(rival);y.each=null;y.run(6);const left=[a,b,c].filter(p=>p!==rival);// Either he is gone, or now the game leads him on the screen of one of them.
  {const owner=left.find(p=>!p.walk.away(G(p).body(rival.hero)));for(const p of left)assert(!G(p).on[rival.hero]||G(owner).on[rival.hero],'he pulls and nobody moves him')}
  for(const p of left)p.walk.stop();y.run(5);for(const p of left)clean(p,'three on a bad line')
}
function crowdOf(p){return heroes.filter(h=>up(p,h)).length}
say('three players at the machine on a bad line, one vanishes');
