// The red monkey bars in Node: the girl hand over hand, upside down, Lili and the shoe, a cat on top; one to
// four players on a bad line, somebody vanishes in the middle, another game begins. No page, no network.
import assert from 'node:assert/strict';
import {post,nav,gap,reseed} from './yard-post.mjs';
import * as F from '../src/yard/play/climb-films.js';
import {climbMedals,shoeFor} from '../src/yard/play/climb.js';

const {rig,last}=F,heroes=['girl','dog','cat','red'],C=p=>p.walk.games.find('climb'),own=p=>p.walk.who==='cat'?p.walk.cat:p.walk[p.walk.who],say=t=>console.log('ok',t);
const log=(p,what)=>p.log.filter(l=>l[0]==='game'&&l[1].game==='climb'&&l[1].what===what).map(l=>l[1]),medals=p=>log(p,'medal').map(d=>d.id);
const until=(y,f,most,input)=>{for(let t=0;t<most;t+=.1){if(f())return t;y.run(.1,input)}return -1};
const place=(b,x,z)=>{b.x=x;b.z=z;b.goal=null;b.way=[]},is=(p,h,...s)=>!!C(p).on[h]&&s.includes(C(p).on[h].stage);
const near=(p,k=0)=>place(own(p),...[[11.5,3.95],[10.4,4.1],[12.4,3.3],[12.4,1.7]][k]);
// A thumb that presses in the green.
const thumb=p=>{const g=C(p),q=g.gauge();if(q&&p.hero!=='cat'&&p.hero!=='red'&&q.value>q.from+.02&&q.value<q.to-.02)g.press()};
const upThere=(y,p)=>{assert(C(p).come(),p.hero+' may not climb');assert(until(y,()=>is(p,p.hero,'up','top','snap'),8)>=0,p.hero+' does not arrive')};
const toBars=(y,p)=>{upThere(y,p);assert(until(y,()=>is(p,'girl','hang'),8,q=>q===p?{x:0,z:-1}:null)>=0,'never at the bars')};
function grounded(p,why){
  const w=p.walk;
  for(const h of heroes){
    const b=C(p).body(h);if(!b||(h==='cat'||h==='red')&&!((h===(w.skin||'cat')?w.tom:w.mate)||{}).out||b.perch||w.away(b))continue;
    assert(b.y<.05&&!b.air,why+': '+p.hero+' sees '+h+' in the air '+b.y);assert(nav.valid(b.x,b.z,.2),why+': '+h+' stands in something '+b.x.toFixed(2)+' '+b.z.toFixed(2));
    assert(!(b.fun&&b.fun.climb)||C(p).jobs[h]||C(p).shoe.by===h,why+': '+h+' keeps his pose');assert(!C(p).on[h]&&!C(p).air[h],why+': '+h+' is still up there')
  }
}
const start=(hero,season='summer')=>{const y=post({season}),p=y.join(hero,'Соня');y.run(2);const w=p.walk;for(const [h,x] of [['girl',9.4],['dog',9.0]])if(h!==hero)place(w[h],x,4.6);near(p);y.run(.2);return [y,p,C(p)]};

// ---- Places: hands on the bars, feet off the ground, all doors free
assert.equal(climbMedals.length,3);
for(const h of ['girl','cat'])for(const d of F.doorsOf(h))assert(nav.valid(d.x,d.z,.22),'a door is shut '+h);
for(let n=0;n<=last;n++)assert(abs(F.hangX(n)-rig.x)<rig.end,'she hangs beside the bars');
function abs(x){return Math.abs(x)}
{const o={h:.7,tilt:-2.2,bank:.3};F.pin(o,.1,1.2,.2,3,4,5);const s=Math.sin,c=Math.cos,x1=.1*c(.3)-1.2*s(.3),y1=.1*s(.3)+1.2*c(.3),y2=y1*c(-2.2)-.2*s(-2.2),z2=y1*s(-2.2)+.2*c(-2.2);assert(abs(o.x+x1*c(.7)+z2*s(.7)-3)+abs(o.y+y2-4)+abs(o.z-x1*s(.7)+z2*c(.7)-5)<1e-9,'pin')}
// ---- The girl alone: all bars in the green is a medal, the stick alone takes her across without one
for(const season of ['summer','winter']){
  reseed(4);const [y,p,g]=start('girl',season);toBars(y,p);assert(own(p).y>.4,'she stands on the ground');y.each=()=>thumb(p);
  assert(until(y,()=>g.on.girl&&g.on.girl.pos>=last,12)>0,'the thumb does not get across');y.run(.6);y.each=null;assert.deepEqual(medals(p),['climb-across']);assert.equal(log(p,'across').length,1);
  g.press();assert(g.my.on==='fly','the last press jumps down');y.run(4);if(g.shoe.by)g.giveBack();y.run(9);p.walk.stop();y.run(1);grounded(p,season)
}
{
  const [y,p,g]=start('girl');toBars(y,p);const t=until(y,()=>g.on.girl&&g.on.girl.pos>=last,20,()=>({x:-1,z:0}));assert(t>4,'the stick is too quick or never there '+t);assert(!medals(p).length);
  assert(until(y,()=>g.on.girl.pos<=last-2,8,()=>({x:1,z:0}))>0,'no way back');assert(until(y,()=>!g.my.on,8,()=>({x:0,z:1}))>0,'down on the stick is down');y.run(1);assert(own(p).y<.05)
}
say('hand over hand: thumb with a medal, stick without, summer and winter');
// ---- Too hasty: a hand slips; calm: it holds again; hasty twice: over the ground and a laugh
{
  const [y,p,g]=start('girl');toBars(y,p);y.run(.1);g.press();assert(is(p,'girl','slip'),'a hasty press costs nothing');y.run(.5);g.press();assert(is(p,'girl','hang'),'calm does not help');
  y.run(.1);g.press();y.run(.2);g.press();assert(g.my.on==='fly','hammering goes unpunished');const f=g.air.girl;assert(f.kind===F.THROWN);assert(until(y,()=>!g.my.on,6)>0);assert(!medals(p).length);y.run(1);assert(nav.valid(own(p).x,own(p).z,.2))
  // Left alone she takes hold again by herself.
  if(g.shoe.by)g.giveBack();near(p);y.run(.2);toBars(y,p);y.run(.05);g.press();assert(is(p,'girl','slip'));y.run(1.7);assert(is(p,'girl','hang'))
}
say('a slip, a second one, and by herself');
// ---- Upside down: hello, a somersault
{
  const [y,p,g]=start('girl');toBars(y,p);y.run(.4);assert.equal(p.walk.games.pink().icon,'climb-bat');g.flip();y.run(1.2);assert(is(p,'girl','bat'));const b=own(p);assert(b.y>1.9&&abs(b.tilt)>2.6,'not upside down '+b.y+' '+b.tilt);
  assert(until(y,()=>is(p,'dog','nose')||g.shoe.by,8)>=0,'nobody comes to say hello');place(p.walk.dog,p.walk.dog.x,p.walk.dog.z);g.press();y.run(.3);assert.deepEqual(medals(p),['climb-bat']);assert(log(p,'hello')[0].to);
  g.flip();y.run(1);assert(is(p,'girl','hang'),'she does not get up again');g.flip();y.run(1);for(let k=0;k<30;k++)y.run(.1,()=>({x:Math.sin(k*.27)>0?1:-1,z:0}));g.jump();assert(log(p,'off').pop().flips===1,'no somersault from a big swing');y.run(3);assert(b.y<.05)
}
say('upside down, hello, up again, a somersault');
// ---- Lili and the shoe: she gets it when a hand slips, runs, and gives it back
{
  reseed(9);const [y,p,g]=start('girl');toBars(y,p);assert(until(y,()=>is(p,'dog','snap'),9)>=0,'Lili does not come');y.run(.6);y.each=()=>{if(!g.shoe.by&&is(p,'girl','hang'))g.press()};assert(until(y,()=>g.shoe.by==='dog',30)>0,'she never gets it');y.each=null;
  g.jump();y.run(2);assert.equal(p.walk.games.wish(0).icon,'climb-shoe','the bubble does not show the shoe');const d=p.walk.dog,at={x:d.x,z:d.z};y.run(2);assert(p.walk.games.has(d));
  // After her: she is caught in the end, by legs and a button.
  const t=until(y,()=>{const a=own(p);return gap(a,d)<1.4},25,()=>{const a=own(p),n=gap(a,d)||1;return {x:(d.x-a.x)/n,z:(d.z-a.z)/n}});assert(t>=0,'nobody can catch her');assert(p.walk.games.offers(own(p)).some(o=>o.id==='climb-take'));g.giveBack();y.run(.2);assert(!g.shoe.by&&!g.jobs.dog);
  // Nobody runs after her: it comes back alone.
  toBars((near(p),y.run(.3),y),p);y.each=()=>{if(!g.shoe.by&&is(p,'girl','hang'))g.press()};until(y,()=>g.shoe.by,40);y.each=null;p.walk.stop();y.run(1);assert(g.shoe.by);y.run(shoeFor+1);assert(!g.shoe.by,'the shoe is lost for ever')
}
{
  // As Lili: she calls the girl, who climbs and is robbed, and then runs after her.
  reseed(12);const [y,p,g]=start('dog');assert(p.walk.games.offers(own(p)).some(o=>o.id==='climb-call'));place(own(p),10.6,3.9);y.run(.1);g.callGirl();assert(until(y,()=>is(p,'girl','hang'),12)>0,'the girl does not climb');
  assert(p.walk.games.offers(own(p)).some(o=>o.id==='climb-shoe'));g.come();assert(until(y,()=>is(p,'dog','snap'),6)>=0);y.each=()=>thumb(p);assert(until(y,()=>g.shoe.by==='dog',14)>0,'the thumb never gets the shoe');y.each=null;y.run(2);assert(!g.my.on,'Lili is not free with it');
  assert(until(y,()=>g.jobs.girl&&g.jobs.girl.kind==='chase',8)>=0,'the girl does not run after her');assert(until(y,()=>!g.shoe.by,30)>0,'she never gets it back');p.walk.stop();y.run(3);grounded(p,'Lili')
}
say('the shoe: slipped off, chased, given back; Lili calls and leaps');
// ---- The cats: up, along the top and back slowly, too quick, the paw on her fingers
for(const hero of ['cat','red']){
  const [y,p,g]=start(hero);near(p,2);y.run(.2);upThere(y,p);const q=g.on[hero],walk=(x,k,most)=>until(y,()=>g.on[hero]&&(g.on[hero].x-rig.x)*x>.86,most,()=>({x:x*k,z:0}));
  assert(own(p).y>2,'not on top');assert(walk(-1,.5,9)>0&&walk(1,.5,9)>0&&walk(-1,.5,9)>0,'too slow');assert.deepEqual(medals(p),['climb-top'],hero);
  let fell=false;for(let k=0;k<14&&!fell;k++){const s=k%2?-1:1;until(y,()=>!g.on[hero]||g.on[hero].stage!=='top'||(g.on[hero].x-rig.x)*s>.9,3,()=>({x:s,z:0}));fell=!g.on[hero]||is(p,hero,'dangle')}
  assert(fell,'he may run as he likes');y.run(2.4);if(g.my.on){g.callGirl();if(until(y,()=>is(p,'girl','hang')&&is(p,hero,'top'),14)>=0){q.x;g.on[hero].x=p.walk.girl.x-.4;y.run(.1);assert.equal(p.walk.games.prompt().icon,'climb-swat');g.press();y.run(.1);assert(is(p,'girl','slip'),'his paw does not tickle')}}
  g.jump();y.run(3);assert(!g.my.on);y.run(30);p.walk.stop();y.run(3);grounded(p,hero)
}
say('both cats: along the top, too quick, four paws, a paw on her fingers');
// ---- Left at any moment
{
  reseed(5);const [y,p,g]=start('girl');
  for(let k=0;k<22;k++){
    p.walk.stop();if(g.shoe.by)g.giveBack();y.run(4);near(p);y.run(.1);assert(g.come(),'round '+k);y.run(.3+k*.37,()=>({x:-.2,z:-1}));if(k%3===1){g.flip();y.run(.1*k)}
    if(k%4===1)p.walk.games.jump();else if(k%4===2)y.run(5,()=>({x:0,z:1}));else p.walk.stop();
    y.run(4);p.walk.stop();y.run(4);grounded(p,'left in round '+k)
  }
}
say('left at any moment');
// ---- Two to four players on a bad line: the same on every screen, one vanishes in the middle
for(const n of [2,3,4]){
  reseed(20+n);const y=post({lag:[.05,.35]}),P=heroes.slice(0,n).map((h,i)=>y.join(h,'P'+i));y.run(3);P.forEach(near);y.run(.6);const [a,b,c]=P;
  C(a).come();if(c)C(c).come();assert(until(y,()=>P.every(p=>is(p,'girl','hang')),14,q=>q===a?{x:0,z:-1}:null)>=0,n+': not all see her hang');C(b).come();assert(until(y,()=>P.every(p=>is(p,'dog','snap')),8)>=0,n+': not all see Lili below');if(c)assert(P.every(p=>is(p,'cat','top')),'not all see the cat on top');
  y.each=()=>thumb(a);y.run(2);y.each=null;y.run(1);const pos=P.map(p=>Math.round(C(p).on.girl.pos));assert(pos.every(k=>k===pos[0]),'bars '+pos);for(const p of P)assert(abs(p.walk.girl.x-F.hangX(pos[0]))<.35&&p.walk.girl.y>.4,p.hero+' sees her elsewhere');
  if(c){C(c).on.cat.x=c.walk.girl.x-.4;y.run(.6);C(c).press();y.run(1.1);assert(P.every(p=>log(p,'swat').length&&log(p,'stage').some(d=>d.stage==='slip')||p===c),'not all see the paw')}
  y.each=()=>{if(C(b).my.on)thumb(b)};assert(until(y,()=>P.every(p=>C(p).shoe.by==='dog'),30)>0,n+': not all see the shoe go');y.each=null;C(a).jump();y.run(3);
  const g=own(a);place(g,b.walk.dog.x+.8,b.walk.dog.z);y.run(.6);const take=a.walk.games.offers(g).find(o=>o.id==='climb-take');assert(take,'no button to take it back');take.tap();y.run(1);assert(P.every(p=>!C(p).shoe.by),'the shoe is back only on some');
  // Up again, and she is gone.
  near(a);y.run(1);C(a).come();until(y,()=>P.every(p=>is(p,'girl','hang')),14,q=>q===a?{x:0,z:-1}:null);y.leave(a);P.shift();y.run(5);for(const p of P)if(is(p,'girl','hang'))assert(P.some(q=>!q.walk.away(q.walk.girl)),'nobody moves her');
  // The cat's player has stopped, but his last call may still be on its way: whoever climbs for him comes down by herself.
  y.run(45);for(const p of P)p.walk.stop();y.run(1);for(const p of P)p.walk.stop();const still=()=>P.every(p=>!Object.keys(C(p).on).length&&!Object.keys(C(p).air).length&&!C(p).shoe.by);assert(until(y,still,70)>=0,n+': somebody stays up there '+P.map(p=>Object.keys(C(p).on)+':'+C(p).shoe.by));y.run(2);for(const p of P)grounded(p,n+' players')
}
say('two to four players on a bad line, the girl vanishes');
// ---- One who comes in the middle, and another game begins
{
  reseed(3);const y=post({lag:[.05,.2]}),a=y.join('girl','A'),b=y.join('dog','B');y.run(3);near(a,0);near(b,1);y.run(.5);toBars(y,a);C(b).come();until(y,()=>is(b,'dog','snap'),8);
  const c=y.join('cat','C');y.run(3);assert(is(c,'girl','hang','slip')&&is(c,'dog','snap','leap'),'who comes later does not see them');
  const card=b.walk.games.rounds.cards.find(k=>!b.walk.games.rounds.why(k.name));assert(card,'no round to begin');b.walk.games.rounds.start(card.name);y.run(1.5);assert(C(a).my.on,'the call throws her off');a.walk.games.rounds.join();y.run(6);
  assert(!C(a).my.on&&!C(b).my.on,'they stay up there in a round');for(const p of [a,b,c])assert(!C(p).on.girl&&!C(p).shoe.by,p.hero+' still sees her there')
}
say('a late comer, another game begins');
console.log('PASS · monkey bars');process.exit(0)
