// The little carousel and the training machine in Node: one to four players, a bad line, somebody vanishes
// in the middle, another game begins. No page and no network, see yard-post.mjs. Ends by itself.
import assert from 'node:assert/strict';
import {post,nav,gap,reseed} from './yard-post.mjs';
import * as F from '../src/yard/play/spin-films.js';
import {spinMedals} from '../src/yard/play/spin.js';
import {makeSkill} from '../src/skill.js';

const {hub}=F,heroes=['girl','dog','cat','red'],S=p=>p.walk.games.find('spin'),own=p=>p.walk.who==='cat'?p.walk.cat:p.walk[p.walk.who],say=t=>console.log('ok',t);
const log=(p,game,what)=>p.log.filter(l=>l[0]==='game'&&l[1].game===game&&l[1].what===what).map(l=>l[1]);
const until=(y,f,most,input)=>{for(let t=0;t<most;t+=.1){if(f())return t;y.run(.1,input)}return -1};
const place=(p,x,z)=>{const b=own(p);b.x=x;b.z=z;b.goal=null;b.way=[]};
const beside=(p,k=0)=>place(p,hub.x-1.5+.1*k,hub.z+[.2,-.9,.9,-.3][k]);
const sits=(p,h=p.hero)=>S(p).on[h]&&S(p).on[h].stage==='on';
// A thumb that presses in the green, as long as it is slower than `most`.
const thumb=(p,most=9)=>{const g=S(p),q=g.gauge();if(q&&g.disc.w+g.disc.boost<most&&q.value>q.from+.01&&q.value<q.to-.01)g.press()};
function grounded(p,why){
  const w=p.walk;
  for(const h of heroes){
    const b=S(p).body(h);if(!b||(h==='cat'||h==='red')&&!((h===(w.skin||'cat')?w.tom:w.mate)||{}).out||b.perch||w.away(b))continue;
    assert(b.y<.05&&!b.air,why+': '+p.hero+' sees '+h+' in the air '+b.y);assert(nav.valid(b.x,b.z,.2),why+': '+h+' stands in something '+b.x.toFixed(2)+' '+b.z.toFixed(2));
    assert(!(b.fun&&(b.fun.spin||b.fun.gym)),why+': '+h+' keeps his pose');assert(!S(p).on[h],why+': '+h+' still sits there')
  }
}
// ---- Alone, for each hero: up, faster, off, home again
for(const season of ['summer','winter'])for(const hero of heroes){
  reseed();const y=post({season}),p=y.join(hero,'Соня');y.run(2);for(const h of ['girl','dog']){const b=S(p).body(h);if(h!==hero){b.x=hub.x-2.6;b.z=hub.z+1.4;b.goal=null}}beside(p);y.run(.2);
  const g=S(p);assert(g.sit(),hero+' may not sit down');assert(until(y,()=>sits(p),6)>=0,hero+' does not sit');const b=own(p);assert(gap(b,hub)<.6,'on the chair');
  assert(p.walk.games.prompt()&&p.walk.games.gauge(),'button and scale');
  // Everybody holds on for a while when it is only fun.
  y.each=()=>thumb(p,2.6);y.run(6);assert(sits(p),hero+' has lost hold though it was slow');assert(g.disc.w>1.4,'it hardly turns '+g.disc.w);
  y.each=()=>thumb(p);const t=until(y,()=>g.my.on==='fly',25);assert(t>1,hero+' never flies off '+t);y.each=null;assert(until(y,()=>!g.my.on,8)>0,'the flight does not end');
  assert(g.dizzy[hero],'not dizzy');y.run(5);assert(!g.dizzy[hero]);y.run(6);assert(until(y,()=>!Object.keys(g.on).length&&!Object.keys(g.air).length,12)>=0,'a friend stays up there '+Object.keys(g.on));y.run(3);p.walk.stop();y.run(.5);grounded(p,season+' '+hero)
}
say('every hero, summer and winter: up, joy, off, dizzy, and nobody stays there');
// ---- The arrow, the stick, stopping at any moment
{
  reseed(5);const y=post(),p=y.join('girl','Соня');y.run(2);
  for(let k=0;k<26;k++){
    p.walk.stop();y.run(5);beside(p,k%4);y.run(.1);const g=S(p);assert(k%3===1?g.push():g.sit(),'round '+k);y.each=()=>thumb(p,1+k%5);y.run(.2+k*.31);y.each=null;
    if(k%4===0)p.walk.stop();else if(k%4===1)p.walk.games.jump();else if(k%4===2)y.run(5,()=>({x:.9,z:.1}));else p.walk.stop();
    y.run(4);p.walk.stop();y.run(4);grounded(p,'left in round '+k)
  }
}
say('left at any moment: arrow, stick, stop');
// ---- «Космонавт»: who only hammers does not get it, who keeps it just wild does
{
  reseed(11);const y=post(),p=y.join('girl','Соня');y.run(2);let got=0,tries=0;const g=S(p);
  for(;tries<6&&!got;tries++){beside(p);y.run(.1);g.sit();until(y,()=>sits(p),6);y.each=()=>thumb(p,3.85);until(y,()=>!sits(p)||log(p,'spin','medal').length,40);got=log(p,'spin','medal').length;y.each=null;p.walk.stop();y.run(6)}
  assert(got,'nobody can get the medal');say('the medal after '+tries+' rides that are kept just wild');
  p.log.length=0;for(let k=0;k<4;k++){beside(p);y.run(.1);g.sit();until(y,()=>sits(p),6);y.each=()=>thumb(p);until(y,()=>!sits(p),40);y.each=null;p.walk.stop();y.run(6)}
  assert(!log(p,'spin','medal').length,'too easy: always as fast as one can gets it as well');assert(spinMedals.length===1)
}
// ---- Two, three and four on a bad line: everybody sees the same
for(const n of [2,3,4]){
  reseed(20+n);const y=post({lag:[.05,.35]}),P=heroes.slice(0,n).map((h,i)=>y.join(h,'P'+i));y.run(3);P.forEach(beside);y.run(.6);
  P.forEach((p,i)=>i===1?S(p).push():S(p).sit());const all=()=>P.every(p=>P.every(q=>sits(p,q.hero)));assert(until(y,all,9)>=0,n+': not all of them sit on every screen');
  const seats=P.map(p=>P.map(q=>S(p).on[q.hero].i).join());y.run(2);const now=P.map(p=>P.map(q=>S(p).on[q.hero].i).join());assert(now.every(s=>s===now[0]),'places differ '+now+' was '+seats);assert.equal(new Set(now[0].split(',')).size,n,'two on one chair');
  y.each=()=>P.forEach(p=>thumb(p,2.7));y.run(8);const w=P.map(p=>S(p).disc.w);assert(Math.max(...w)-Math.min(...w)<.8,'speeds '+w);
  const a=P.map(p=>S(p).disc.a%(2*Math.PI));for(const k of a){const d=Math.atan2(Math.sin(k-a[0]),Math.cos(k-a[0]));assert(Math.abs(d)<1.1,'angles '+a)}
  // One vanishes in the middle, the others go on.
  const gone=P.pop();y.leave(gone);y.run(4);{const there=P.map(p=>!!S(p).on[gone.hero]),owner=P.find(p=>!p.walk.away(S(p).body(gone.hero)));assert(!there.some(k=>k)||owner&&S(owner).on[gone.hero],gone.hero+' sits there and nobody moves him')}
  assert(P.some(p=>sits(p)||S(p).air[p.hero]),'the others were thrown off by it');
  y.each=()=>P.forEach(p=>thumb(p));const flew=()=>P.every(p=>log(p,'spin','off').some(d=>d.who===p.hero));assert(until(y,flew,60)>=0,'not all of them fly off');y.each=null;y.run(14);for(const p of P){p.walk.stop()}y.run(3);for(const p of P)grounded(p,n+' players')
}
say('two to four players on a bad line, one of them vanishes');
// ---- Somebody else begins another game, and one who comes in the middle
{
  reseed(3);const y=post({lag:[.05,.2]}),a=y.join('girl','A'),b=y.join('dog','B');y.run(3);beside(a,0);beside(b,1);y.run(.5);S(a).sit();S(b).sit();until(y,()=>sits(a)&&sits(b),8);y.each=()=>thumb(a,3);y.run(4);
  const c=y.join('cat','C');y.run(3);assert(sits(c,'girl')&&sits(c,'dog'),'who comes later does not see them sit');
  assert(b.walk.games.rounds.cards.length,'no rounds');const card=b.walk.games.rounds.cards.find(k=>!b.walk.games.rounds.why(k.name));assert(card,'no round to begin');b.walk.games.rounds.start(card.name);y.run(1.5);assert(sits(a),'the call throws her off');assert(a.walk.games.rounds.join()&&c.walk.games.rounds.join(),'she may not join');y.each=null;y.run(3);for(const p of [a,b,c])assert(!S(p).on.dog&&!S(p).on.girl,p.hero+' plays '+card.name+' and still sits there');
  assert(!S(a).my.on&&!S(b).my.on)
}
say('another game begins, a late comer sees the ride');
{let hits=0;const k=makeSkill({wide:.27});for(let i=0;i<200;i++){const z=k.zone();assert(z.from>=.1&&z.to<=.96);hits++}assert(hits)}
