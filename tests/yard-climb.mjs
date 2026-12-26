// The red monkey bars in Node: the girl swings and catches the next bar, misses, falls, turns round at the end;
// robots that play like children; upside down, Lili and the shoe, a cat who balances on the rail; one to
// four players on a bad line, somebody vanishes in the middle, another game begins. No page, no network.
import assert from 'node:assert/strict';
import {post,nav,gap,reseed,random} from './yard-post.mjs';
import {list} from '../src/yard/games.js';
import * as F from '../src/yard/play/climb-films.js';
import {climbMedals,shoeFor,barsOf,ROUNDS} from '../src/yard/play/climb.js';

const {rig,last}=F,heroes=['girl','dog','cat','red'],C=p=>p.walk.games.find('climb'),own=p=>p.walk.who==='cat'?p.walk.cat:p.walk[p.walk.who],say=t=>console.log('ok',t);
const log=(p,what)=>p.log.filter(l=>l[0]==='game'&&l[1].game==='climb'&&l[1].what===what).map(l=>l[1]),medals=p=>log(p,'medal').map(d=>d.id);
const until=(y,f,most,input)=>{for(let t=0;t<most;t+=.1){if(f())return t;y.run(.1,input)}return -1};
const place=(b,x,z)=>{b.x=x;b.z=z;b.goal=null;b.way=[]},is=(p,h,...s)=>!!C(p).on[h]&&s.includes(C(p).on[h].stage);
const near=(p,k=0)=>place(own(p),...[[11.5,3.95],[10.4,4.1],[12.4,3.3],[12.4,1.7]][k]);
// A thumb that knows how: when her hand is at the bar, when the shoe is over the nose, and against the lean.
const thumb=p=>{
  const g=C(p),h=p.hero,q=g.on[h];if(!q||g.my.on!=='up')return;
  if(h==='girl'){if(q.stage==='slip'?q.t>.7:F.near(q)&&(q.flow<4||Math.abs(q.u-.5)*q.T<.05||q.u>.5))g.press()}else if(h==='dog'){if(q.stage==='snap'&&q.t>.3&&Math.abs(q.eye-q.x)<.13)g.press()}
  else if(q.stage==='dangle'?q.t>.4&&q.saved>=9:q.push&&Math.abs(q.lean)>.15)g.pads().down(q.push>0?0:1)
};
// A press that goes wrong for sure: on the way back.
const wrong=p=>{const g=C(p),q=g.on.girl;if(q&&q.stage==='hang'&&F.free(q)&&q.t>.3&&q.since>.35&&!F.near(q)){g.press();return true}return false};
const upThere=(y,p)=>{assert(C(p).my.on==='up'||C(p).come(),p.hero+' may not climb');assert(until(y,()=>is(p,p.hero,'up','top','snap'),8)>=0,p.hero+' does not arrive')};
const toBars=(y,p)=>{upThere(y,p);assert(until(y,()=>is(p,'girl','hang'),8)>=0,'never at the bars')};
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
// ---- The picture and the rule are one: her hand is at the next bar exactly as long as a press counts
{
  const [y,p,g]=start('girl');toBars(y,p);const q=g.on.girl,o={x:0,y:0,z:0,h:0,tilt:0,bank:0,f:{}};let seen=0,off=0;
  for(let k=0;k<240&&g.on.girl===q&&q.stage==='hang';k++){
    y.run(1/60,()=>null,1/60);if(!F.free(q)||q.turn<F.ROUND)continue;F.shaped(q,Object.assign(o,{x:0,y:0,z:0,h:0,tilt:0,bank:0,f:{}}),0);
    const n=F.inside(o,F.hangX(q.pos+q.a),rig.y-.035,rig.z+q.hand*.13*q.a).slice(),h=q.hand<0?[o.f.rx,o.f.ry,o.f.rz]:[o.f.lx,o.f.ly,o.f.lz],d=Math.hypot(n[0]-h[0],n[1]-h[1],n[2]-h[2]);
    if(F.near(q)){seen++;assert(d<.05,'her hand is not at the bar though it counts: '+d)}else if(F.stretch(q)<.7){off++;assert(d>.08,'her hand is at the bar and it does not count: '+d)}
    assert.equal(!!g.next()&&g.next().on,F.near(q),'the bar shines in the wrong moment')
  }
  assert(seen>20&&off>20,'she does not swing '+seen+' '+off);
  // Body and pose go back and forth through the same turning.
  const w=F.inside(F.pin({h:.7,tilt:-.4,bank:.3},.1,1.2,.2,3,4,5),3,4,5);assert(abs(w[0]-.1)+abs(w[1]-1.2)+abs(w[2]-.2)<1e-9,'inside')
}
// ---- The light keeps its word: whoever answers it within four tenths of a second has the bar, it never only blinks, and a
// press while it shines is never without an answer
{
  reseed(11);const [y,p,g]=start('girl');toBars(y,p);let on=-1,t=0,lights=0;
  while(lights<22){
    y.run(1/60,()=>null,1/60);t+=1/60;const q=g.on.girl;assert(q&&q.stage==='hang'&&t<90,'she has fallen though every light was answered: '+lights);const lit=!!g.next()&&g.next().on;
    if(!lit){assert(on<0,'the light went out after '+(t-on).toFixed(2)+' s, bar '+q.n);continue}
    if(on<0)on=t;if(t-on<.4-.008*lights)continue;const n=q.n;g.press();assert(g.on.girl===q&&q.n>n&&q.stage==='hang','the bar shines and a press does nothing, bar '+n);on=-1;lights++
  }
}
// ---- The girl alone: across and back again, always quicker, a medal when she is down again
for(const season of ['summer','winter']){
  reseed(4);const [y,p,g]=start('girl',season);toBars(y,p);const b=own(p);assert(b.y>.4,'she stands on the ground');y.each=()=>thumb(p);const slow=g.on.girl.T;
  assert(until(y,()=>g.on.girl&&g.on.girl.pos>=last,16)>0,'the thumb does not get across');y.run(1);assert(g.on.girl.a<0,'she does not turn round');assert(abs(Math.sin(b.heading)-1)<.05,'she goes back backwards');assert(!medals(p).length,'a medal over her face');
  assert(until(y,()=>g.on.girl&&g.on.girl.a>0,16)>0,'she does not come back');assert(g.on.girl.T<slow*.8,'it does not get quicker');assert(log(p,'grab').some(d=>d.hit===3),'she never flies over a bar');
  const n=g.on.girl.n;assert(n>=12);y.each=null;g.jump();assert(g.my.on==='fly','the arrow jumps down');y.run(4);assert.deepEqual(medals(p),['climb-across']);assert.equal(log(p,'score').length,1);assert.equal(log(p,'score')[0].n,n);if(g.shoe.by)g.giveBack();y.run(9);p.walk.stop();y.run(1);grounded(p,season)
}
assert.deepEqual([1,2,5,11,21,22,112].map(barsOf),['1 перекладина','2 перекладины','5 перекладин','11 перекладин','21 перекладина','22 перекладины','112 перекладин']);
{
  // The stick does not lead her any more, only down is down. From a big swing over once more in the air.
  const [y,p,g]=start('girl');toBars(y,p);until(y,()=>false,5,()=>({x:-1,z:0}));assert.equal(g.on.girl.pos,0,'the stick plays for her');assert(until(y,()=>!g.my.on,8,()=>({x:0,z:1}))>0,'down on the stick is not down');y.run(1);assert(own(p).y<.05);
  near(p);y.run(4);toBars(y,p);y.each=()=>thumb(p);until(y,()=>g.on.girl&&g.on.girl.flow>=8,20);y.each=null;g.jump();assert(log(p,'off').pop().flips===1,'no somersault from a big swing');y.run(4);grounded({hero:'girl',walk:p.walk},'from the swing')
}
say('across and back, quicker and quicker, a bar left out, the medal afterwards; summer and winter');
// ---- Too early: a hand closes on nothing. A press, and it is up again. Once more before two clean ones: down
{
  const best={},given={pro:{best:id=>id in best?best[id]:null,record:(id,v)=>{if(best[id]>=v)return false;best[id]=v;return true}}};
  reseed(6);const y=post({given}),p=y.join('girl','Соня');y.run(2);place(p.walk.dog,-6,14);near(p);y.run(.2);const g=C(p);let last_=0;
  for(const round of [7,3,9]){
    toBars(y,p);y.each=()=>thumb(p);assert(until(y,()=>g.on.girl.n>=round,20)>0);y.each=null;const n=g.on.girl.n;assert(until(y,()=>wrong(p),4)>=0);assert(is(p,'girl','slip'),'a press on the way back costs nothing');
    y.run(.3);g.press();assert(is(p,'girl','slip'),'hammering helps');y.run(.4);g.press();assert(is(p,'girl','hang'),'a press does not bring the hand up');assert(g.on.girl.flow<=n/2+1,'the swing is not gone');
    assert(until(y,()=>wrong(p),4)>=0);assert(!g.on.girl&&g.my.on==='fly'&&g.air.girl.kind!==F.JUMP,'the second one goes unpunished');
    // On the ground, near the lens, and what she has reached is said. «Ещё раз!» while she still laughs.
    y.run(1);const s=log(p,'score').pop();assert(s&&s.n===n&&s.fell,'nobody says how far she got');assert.equal(!!s.best,last_>0&&n>last_,'record '+n+' after '+last_);last_=Math.max(last_,n);assert.equal(best.climb,last_);
    y.run(.6);const o=p.walk.action();assert.equal(o.label,'Ещё раз!',round+': not at once again');
    if(round===7){o.tap();assert.equal(g.my.on,'up');y.run(.1);continue}
    y.run(3);assert(!g.my.on);grounded(p,'down');assert.equal(p.walk.action().id,'climb-again');p.walk.action().tap()
  }
  // Two clean ones between, and she may miss again.
  assert(until(y,()=>is(p,'girl','hang'),9)>=0);y.each=()=>thumb(p);until(y,()=>g.on.girl.n>=7,20);y.each=null;until(y,()=>wrong(p),4);y.run(.7);g.press();const k=g.on.girl.n;y.each=()=>thumb(p);until(y,()=>g.on.girl.n>=k+2,9);y.each=null;assert(until(y,()=>wrong(p),4)>=0);assert(is(p,'girl','slip'),'she is not forgiven')
}
{
  // Left alone she takes hold again by herself, gets tired, and sits on the ground within twenty seconds.
  const [y,p,g]=start('girl');upThere(y,p);const t=until(y,()=>g.my.on==='fly',22);assert(t>6&&t<18,'who does nothing hangs there for '+t);assert(log(p,'stage').some(d=>d.stage==='hang'&&d.was==='slip'));y.run(5);assert(!g.my.on)
}
say('a miss, the hand up again, down on her bottom, the record, once more; who does nothing comes down');
// ---- Robots: how long children hold out. `late`: he sees what was; `bad`: so often he presses just anywhere
{
  let dice=1;const rnd=()=>((dice=Math.imul(dice,1664525)+1013904223>>>0)/4294967296),bell=()=>Math.sqrt(-2*Math.log(1-rnd()))*Math.cos(2*Math.PI*rnd()),med=a=>a.slice().sort((p,q)=>p-q)[a.length>>1];
  function go(hero,seed,late,bad){
    reseed(seed);dice=seed*31+7;best=0;const y=post({games}),p=y.join(hero,'A');y.run(.5);const g=C(p);place(p.walk.dog,2,12);if(hero==='cat')place(p.walk.girl,1,13);near(p,hero==='cat'?2:0);y.run(.1);g.come();let t=0,plan=-1,side=1,from=-1;const old=[];
    while(t<200){
      y.run(1/60,()=>null,1/60);t+=1/60;const q=g.on[hero];if(!q){if(!g.my.on||g.my.on==='fly')break;continue}best=max(best,q.legs);if(from<0&&(q.stage==='hang'||q.stage==='top'))from=t;
      if(hero==='girl'){
        old.push({u:q.u,T:q.T,s:q.stage,free:F.free(q)});const o=old[max(0,old.length-1-Math.round(late*60))];if(o.s==='slip'){if(rnd()<1/30)g.press();plan=-1;continue}if(o.s!=='hang'||!o.free){plan=-1;continue}
        if(plan<0){const w=F.open(q);let d=(((w.from+w.to)/2-(o.u+late/o.T)+2)%1)*o.T;if(d<.1)d+=o.T;plan=t+(rnd()<bad?rnd()*o.T:d+bell()*late*.28)}if(t>=plan){plan=-1;g.press();old.length=0}
      }else{
        old.push({p:abs(q.lean)>.1?q.push:0,s:q.stage});const o=old[max(0,old.length-1-Math.round(late*60))];if(plan<0){if(o.s==='dangle'&&q.stage==='dangle'&&q.saved>=9)plan=t+rnd()*.5;else if(o.p&&q.push){plan=t+abs(bell())*late*.4;side=rnd()<bad?o.p:-o.p}}
        if(plan>=0&&t>=plan){plan=-1;if(g.pads())g.pads().down(side>0?1:0);old.length=0}
      }
    }
    return t-max(0,from)
  }
  let best=0;const max=Math.max,games=[['rounds',()=>({})],list.find(q=>q[0]==='climb')],out=[];
  for(const [hero,late,bad,least,most] of [['girl',.4,.28,16,50],['girl',.25,.05,40,90],['girl',.05,0,45,150],['cat',.4,.28,20,55],['cat',.25,.05,38,90],['cat',.05,0,30,150]]){const t=med([3,10,17,24,31,38,45,52,59,66,73].map(s=>go(hero,s,late,bad)));out.push(hero+' '+t.toFixed(0)+' s');assert(t>=least&&t<=most,hero+' with '+late+' s: '+t.toFixed(1)+' s up there')}
  // The medal of the cat, four times there and back: about every second go of the weakest child, not each of them.
  let won=0;for(let k=0;k<24;k++){go('cat',3+7*k,.4,.28);if(best>=ROUNDS*2)won++}assert(won>=8&&won<=17,'the medal of the cat: '+won+' of 24 goes');
  say('robots: '+out.join(', ')+', medal of the cat '+won+' of 24')
}
// ---- Upside down: hello, a somersault
{
  const [y,p,g]=start('girl');toBars(y,p);y.run(.4);assert.equal(p.walk.games.pink().icon,'climb-bat');g.flip();y.run(1.2);assert(is(p,'girl','bat'));const b=own(p);assert(b.y>1.9&&abs(b.tilt)>2.6,'not upside down '+b.y+' '+b.tilt);
  assert(until(y,()=>is(p,'dog','nose')||g.shoe.by,8)>=0,'nobody comes to say hello');place(p.walk.dog,p.walk.dog.x,p.walk.dog.z);g.press();y.run(.3);assert(log(p,'hello')[0].to);assert(!medals(p).length,'the medal lies over her face');
  // Exactly half a turn is a trap for the model.
  for(let k=0;k<60;k++){y.run(1/30);assert(abs(abs(b.tilt)-Math.PI)>1e-3||abs(g.on.girl.swing)>.01)}
  g.flip();y.run(1);assert(is(p,'girl','hang'),'she does not get up again');g.flip();y.run(1);for(let k=0;k<30;k++)y.run(.1,()=>({x:Math.sin(k*.27)>0?1:-1,z:0}));g.jump();assert(log(p,'off').pop().flips===1,'no somersault from a big swing');y.run(3);assert(b.y<.05);assert.deepEqual(medals(p),['climb-bat'])
}
say('upside down, hello, up again, a somersault');
// ---- Lili and the shoe: she gets it when a hand slips, runs, and gives it back
{
  reseed(9);const [y,p,g]=start('girl');toBars(y,p);assert(until(y,()=>is(p,'dog','snap'),9)>=0,'Lili does not come');y.run(.6);y.each=()=>{if(!g.shoe.by){if(!is(p,'girl','hang','slip')&&!g.my.on)g.come();thumb(p)}};assert(until(y,()=>g.shoe.by==='dog',30)>0,'she never gets it');y.each=null;
  g.jump();y.run(2);assert.equal(p.walk.games.wish(0).icon,'climb-shoe','the bubble does not show the shoe');const d=p.walk.dog,at={x:d.x,z:d.z};y.run(2);assert(p.walk.games.has(d));
  // After her: she is caught in the end, by legs and a button.
  const t=until(y,()=>{const a=own(p);return gap(a,d)<1.4},25,()=>{const a=own(p),n=gap(a,d)||1;
    // Round the bars, not into them.
    if((a.z-rig.z)*(d.z-rig.z)<0&&abs(a.x-rig.x)<1.8)return {x:d.x>rig.x?1:-1,z:0};return {x:(d.x-a.x)/n,z:(d.z-a.z)/n}});assert(t>=0,'nobody can catch her');assert(p.walk.games.offers(own(p)).some(o=>o.id==='climb-take'));g.giveBack();y.run(.2);assert(!g.shoe.by&&!g.jobs.dog);
  // Nobody runs after her: it comes back alone.
  toBars((near(p),y.run(.3),y),p);y.each=()=>{if(!g.shoe.by){if(!g.my.on)g.come();else if(!wrong(p))thumb(p)}};until(y,()=>g.shoe.by,40);y.each=null;p.walk.stop();y.run(1);assert(g.shoe.by);y.run(shoeFor+1);assert(!g.shoe.by,'the shoe is lost for ever')
}
{
  // As Lili: she calls the girl, who climbs and is robbed, and then runs after her.
  reseed(12);const [y,p,g]=start('dog');assert(p.walk.games.offers(own(p)).some(o=>o.id==='climb-call'));place(own(p),10.6,3.9);y.run(.1);g.callGirl();assert(until(y,()=>is(p,'girl','hang'),12)>0,'the girl does not climb');
  assert(p.walk.games.offers(own(p)).some(o=>o.id==='climb-shoe'));g.come();assert(until(y,()=>is(p,'dog','snap'),6)>=0);y.each=()=>thumb(p);assert(until(y,()=>g.shoe.by==='dog',14)>0,'the thumb never gets the shoe');y.each=null;y.run(2);assert(!g.my.on,'Lili is not free with it');
  assert(until(y,()=>g.jobs.girl&&g.jobs.girl.kind==='chase',8)>=0,'the girl does not run after her');assert(until(y,()=>!g.shoe.by,30)>0,'she never gets it back');p.walk.stop();y.run(3);grounded(p,'Lili')
}
say('the shoe: slipped off, chased, given back; Lili calls and leaps');
// ---- The cats: along the rail by themselves, a gust, the other side; hanging by the front paws; four paws
for(const hero of ['cat','red']){
  reseed(2);const [y,p,g]=start(hero);near(p,2);y.run(.2);upThere(y,p);place(p.walk.girl,2,13);const q=()=>g.on[hero];
  assert(own(p).y>2,'not on top');y.each=()=>{place(p.walk.girl,2,13);thumb(p)};y.run(1.2);assert(abs(own(p).z-rig.z-rig.half)<.02,'he does not run on the rail');const v=q().pace;
  assert(until(y,()=>q()&&q().legs>=2,16)>0,'he does not run there and back by himself');assert(until(y,()=>q()&&q().legs>=ROUNDS*2,24)>0,'he does not get so far');assert.deepEqual(log(p,'walker').map(d=>d.n),[1,2,3,4]);assert(q()&&q().gusts>4&&q().pace>v,'it does not get harder');assert(!medals(p).length);
  // The wrong side makes it worse, both are lit when he hangs there, and either brings him up again. Only once.
  y.each=null;assert(until(y,()=>q()&&q().push&&abs(q().lean)>.12,6)>=0);const l=abs(q().lean);g.pads().down(q().push>0?1:0);assert(abs(q().lean)>l+.2,'the wrong side helps');assert(until(y,()=>is(p,hero,'dangle'),6)>=0,'he cannot fall over');y.run(.5);assert(g.pads().list.every(k=>k.lit));g.pads().down(1);y.run(.6);assert(is(p,hero,'top'),'he does not get up again');
  assert(until(y,()=>g.my.on==='fly',9)>=0,'he may hang there as often as he likes');y.run(1.6);const s=log(p,'score').pop();assert(s.n>=4&&s.fell);assert.equal(p.walk.action().label,'Ещё раз!');y.run(2);assert.deepEqual(medals(p),['climb-top'],hero);assert(!g.my.on);
  // Who presses nothing is down again soon, who hammers on both as well.
  for(const mad of [0,1]){near(p,2);y.run(4);upThere(y,p);let k=0;y.each=()=>{place(p.walk.girl,2,13);if(mad&&++k%5===0&&g.pads())g.pads().down(k%2)};const t=until(y,()=>g.my.on==='fly',30);assert(t>2&&t<26,(mad?'hammering':'nothing')+' keeps him up there for '+t);y.each=null;y.run(4)}
  // The paw on her fingers.
  p.walk.stop();near(p,2);y.run(4);upThere(y,p);y.each=()=>{const g=C(p),q=g.on[hero];if(q&&q.push)g.pads()&&g.pads().down(q.push>0?0:1)};g.callGirl();assert(until(y,()=>{const o=p.walk.games.prompt();return is(p,'girl','hang')&&!!o&&o.icon==='climb-swat'},24)>=0,'he never gets at her fingers');g.press();y.run(.1);assert(is(p,'girl','slip'),'his paw does not tickle');y.each=null;
  g.jump();y.run(3);assert(!g.my.on);y.run(30);p.walk.stop();y.run(3);grounded(p,hero)
}
say('both cats: along the rail, the wrong side, hanging, four paws, a paw on her fingers');
// ---- Lili: three times nothing but air, and she lies down for a moment
{
  reseed(12);const [y,p,g]=start('dog');place(own(p),10.6,3.9);g.callGirl();assert(until(y,()=>is(p,'girl','hang'),12)>0);g.come();until(y,()=>is(p,'dog','snap'),6);
  for(let k=0;k<3;k++){assert(until(y,()=>{const q=g.on.dog;return q&&q.stage==='snap'&&q.t>.4&&abs(q.eye-q.x)>.3},8)>=0);g.press();assert(!g.on.dog.got,'she gets it though it is not there');y.run(.2)}
  assert(until(y,()=>is(p,'dog','pout'),4)>=0,'she never gives up');g.press();assert(is(p,'dog','pout'));assert(until(y,()=>is(p,'dog','snap'),4)>=0,'she pouts for ever');y.each=()=>thumb(p);assert(until(y,()=>g.shoe.by==='dog',9)>0);y.each=null;
  // Who does nothing at all is free again after a while.
  const [Y,P,G]=start('dog');place(own(P),10.6,3.9);G.callGirl();assert(until(Y,()=>is(P,'girl','hang'),12)>0);G.come();const t=until(Y,()=>!G.my.on,40);assert(t>5&&t<24,'Lili stands there for '+t)
}
say('Lili jumps for the shoe: too early, a pout, and there it is');
// ---- Left at any moment
{
  reseed(5);const [y,p,g]=start('girl');
  for(let k=0;k<22;k++){
    p.walk.stop();if(g.shoe.by)g.giveBack();y.run(4);near(p);y.run(.1);assert(g.come(),'round '+k);y.run(.3+k*.37);if(k%3===1){g.flip();y.run(.1*k)}
    if(k%4===1)p.walk.games.jump();else if(k%4===2)y.run(5,()=>({x:0,z:1}));else p.walk.stop();
    y.run(4);p.walk.stop();y.run(4);grounded(p,'left in round '+k)
  }
}
say('left at any moment');
// ---- Two to four players on a bad line: the same on every screen, one vanishes in the middle
for(const n of [2,3,4]){
  reseed(20+n);const y=post({lag:[.05,.35]}),P=heroes.slice(0,n).map((h,i)=>y.join(h,'P'+i));y.run(3);P.forEach(near);y.run(.6);const [a,b,c]=P;
  // The cat has somebody at his buttons all the time, or he would be down in five seconds.
  const keep=f=>{y.each=()=>{if(c&&up)if(C(c).my.on)thumb(c);else C(c).come();if(f)f()}};let up=true;keep();
  C(a).come();if(c)C(c).come();assert(until(y,()=>P.every(p=>is(p,'girl','hang')),14)>=0,n+': not all see her hang');C(b).come();assert(until(y,()=>P.every(p=>is(p,'dog','snap')),8)>=0,n+': not all see Lili below');if(c)assert(P.every(p=>is(p,'cat','top')),'not all see the cat on top');
  keep(()=>thumb(a));y.run(2);keep();y.run(1);const pos=P.map(p=>Math.round(C(p).on.girl.pos));assert(pos.every(k=>k===pos[0]),'bars '+pos);// She swings about her bar on every screen.
  for(const p of P){const q=C(p).on.girl;assert(abs(p.walk.girl.x-F.hangX(pos[0]))<1.05&&p.walk.girl.y>.4,p.hero+' sees her elsewhere '+(p.walk.girl.x-F.hangX(pos[0])));assert(abs(q.A-C(a).on.girl.A)<.12&&q.a===C(a).on.girl.a&&abs(q.flow-C(a).on.girl.flow)<=1,p.hero+' sees another swing '+[q.A,q.a,q.flow])}
  if(c){keep(()=>thumb(a));const at=until(y,()=>{const o=c.walk.games.prompt();return !!o&&o.icon==='climb-swat'},24);keep();assert(at>=0,'the cat does not come by');C(c).press();y.run(1.1);assert(P.every(p=>log(p,'swat').length&&log(p,'stage').some(d=>d.stage==='slip')||p===c),'not all see the paw')}
  up=false;keep(()=>{if(C(b).my.on)thumb(b);if(!C(a).my.on)C(a).come()});assert(until(y,()=>P.every(p=>C(p).shoe.by==='dog'),30)>0,n+': not all see the shoe go');y.each=null;C(a).jump();y.run(3);
  const g=own(a);place(g,b.walk.dog.x+.8,b.walk.dog.z);y.run(.6);const take=a.walk.games.offers(g).find(o=>o.id==='climb-take');assert(take,'no button to take it back');take.tap();y.run(1);assert(P.every(p=>!C(p).shoe.by),'the shoe is back only on some');
  // Up again, and she is gone.
  near(a);y.run(1);C(a).come();until(y,()=>P.every(p=>is(p,'girl','hang')),14);y.leave(a);P.shift();y.run(5);for(const p of P)if(is(p,'girl','hang'))assert(P.some(q=>!q.walk.away(q.walk.girl)),'nobody moves her');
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
// ---- A tablet that sleeps for 6 and for 15 seconds: afterwards everybody sees her swing again, and the same bar
for(const hero of ['girl','cat'])for(const long of [6,15]){
  reseed(31);const y=post({lag:[.05,.3]}),a=y.join(hero,'A'),b=y.join('dog','B');y.run(3);near(a,hero==='cat'?2:0);near(b,3);if(hero==='cat')place(a.walk.girl,2,13);y.run(.5);upThere(y,a);y.each=()=>{if(C(a).my.on)thumb(a)};y.run(5);
  const n=()=>C(a).on[hero]&&C(a).on[hero][hero==='cat'?'run':'n'];assert(n()>=2);a.asleep=true;y.run(long);a.asleep=false;y.run(3.2);
  assert(C(a).on[hero]&&C(a).my.on==='up',hero+' has been thrown out after '+long+' s');const q=C(b).on[hero];assert(q&&['hang','slip','top','dangle'].includes(q.stage),'after '+long+' s nobody sees '+hero+' up there again');
  if(hero==='girl'){y.each=null;y.run(1.2);if(is(a,'girl','hang')&&is(b,'girl','hang'))assert.equal(Math.round(C(b).on.girl.pos),Math.round(C(a).on.girl.pos))}
  y.each=null;C(a).jump();y.run(4);assert(!C(b).on[hero]&&!C(b).air[hero],'he stays up there for the others');const at=C(b).body(hero);assert(at.y<.05,'in the air for the others')
}
say('a tablet that sleeps comes back to its bar');
// ---- A line that swallows words: the next one puts it right
{
  reseed(8);const y=post({lag:[.05,.2]}),a=y.join('girl','A'),b=y.join('dog','B'),carry=y.carry;let lost=0;y.run(3);near(a);near(b,3);y.run(.5);
  y.carry=(p,q,h,m)=>{if(m.e&&random()<.3){lost++;m=Object.assign({},m);delete m.e}carry(p,q,h,m)};
  upThere(y,a);y.each=()=>thumb(a);y.run(14);y.each=null;y.run(2.5);assert(lost>3);if(is(a,'girl','hang')){assert(is(b,'girl','hang'),'she has gone for the others');assert.equal(Math.round(C(b).on.girl.pos),Math.round(C(a).on.girl.pos));assert.equal(C(b).on.girl.a,C(a).on.girl.a)}
  y.carry=carry;C(a).jump();y.run(8);assert(!C(b).on.girl&&!C(b).air.girl)
}
say('lost words');
console.log('PASS · monkey bars');process.exit(0)
