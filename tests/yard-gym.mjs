// The training machine in Node: the two feet, robots who play it, each hero, a tug, a bad line, somebody vanishes or sleeps
// in the middle, another game begins. No page and no network, see yard-post.mjs. Ends by itself, under a minute.
import assert from 'node:assert/strict';
import {post,nav,reseed,random} from './yard-post.mjs';
import {rig,KNOT,SHRUG} from '../src/yard/play/gym-films.js';
import {gymMedals,inRow,callAt} from '../src/yard/play/gym.js';
import {makeSteps,strong,patience,twist,surprises,bored} from '../src/yard/play/gym-steps.js';
import {makePro} from '../src/pro.js';

const heroes=['girl','dog','cat','red'],G=p=>p.walk.games.find('gym'),own=p=>p.walk.who==='cat'?p.walk.cat:p.walk[p.walk.who],say=t=>console.log('ok',t);
const log=(p,what)=>p.log.filter(l=>l[0]==='game'&&l[1].game==='gym'&&l[1].what===what).map(l=>l[1]);
const until=(y,f,most,input)=>{for(let t=0;t<most;t+=.1){if(f())return t;y.run(.1,input)}return -1};
const place=(p,x,z)=>{const b=own(p);b.x=x;b.z=z;b.goal=null;b.way=[]},up=(p,h=p.hero)=>!!G(p).on[h]&&G(p).on[h].stage==='on';
const by=(p,k=0)=>place(p,rig.x+[-.1,-1.6,.6,-.3][k],rig.z+[1.1,.3,1.2,-1.2][k]);
function clean(p,why){
  const w=p.walk;
  for(const h of heroes){
    assert(!G(p).on[h],why+': '+p.hero+' sees '+h+' still train');const b=G(p).body(h);if(!b||(h==='cat'||h==='red')&&!((h===(w.skin||'cat')?w.tom:w.mate)||{}).out||b.perch||w.away(b))continue;
    assert(b.y<.05&&!b.air,why+': '+h+' in the air '+b.y);assert(nav.valid(b.x,b.z,.2),why+': '+h+' stands in something '+b.x.toFixed(2)+' '+b.z.toFixed(2));assert(!(b.fun&&b.fun.gym),why+': '+h+' keeps his pose')
  }
}
// A thumb that looks at the glow and presses it, `gap` seconds after it has lit up; with `wrong` it takes the other foot now and then.
function thumb(p,gap=.35,wrong=0){let seen='',due=0,was=0;return ()=>{const g=G(p),f=g.glows(),now=g.steps.t;if(!g.pads()||f<0){seen='';was=now;return}const sign=g.steps.n+' '+g.steps.slips+' '+g.steps.since.toFixed(1);if(g.steps.since<gap-.001||now-was<gap*.5&&seen===sign)return;seen=sign;was=now;g.pads().down(random()<wrong?1-f:f)}}

// ---- The feet by themselves
{
  const heard=[],s=makeSteps({random:()=>.99,cue:(w,d)=>heard.push([w,d])}),go=t=>{for(;t>1e-9;t-=.01)s.step(.01)};
  s.begin();for(let i=0;i<10;i++){go(.4);assert.equal(s.press(i%2),1,'step '+i)}assert.equal(s.n,10);assert.equal(s.want,0,'they take turns');
  // The wrong foot is a stumble: the count stays, the pace is gone, and a finger that comes too soon does no harm.
  go(.3);assert.equal(s.press(1),-1);assert(s.n===10&&s.row===0&&s.pace===0&&!s.over);assert.equal(s.press(1),0);assert(!s.over,'he may look for his feet');
  go(.5);for(let i=0;i<4;i++){assert.equal(s.press(s.want),1);go(.4)}assert.equal(s.press(1-s.want),-1);assert(!s.over,'four clean steps, and all is well again');
  go(.5);s.press(s.want);go(.4);assert.equal(s.press(1-s.want),-1);assert(s.over,'twice within four steps');assert.deepEqual(heard[heard.length-1],['knot',{n:15,why:'wrong'}]);assert.equal(s.press(0),0);
  // Both at once is no step on two feet.
  s.begin();go(1);s.press(0);go(.03);assert.equal(s.press(1),-1,'both at once');s.begin();go(1);s.press(0);go(.1);assert.equal(s.press(1),1,'quick is allowed');
  // Late is a stumble as well, but only when the machine has way on; and whoever does nothing at all gets off.
  s.begin(60);go(1);s.press(0);for(let i=0;i<5;i++){go(.4);s.press(s.want)}heard.length=0;go(patience(65)*1.8+.1);assert.equal(heard[0][0],'slip');assert.equal(heard[0][1].why,'late');go(bored);assert.equal(heard[heard.length-1][0],'bored');
  s.begin();heard.length=0;go(bored+.1);assert.deepEqual(heard,[['bored',{n:0}]]);
  // A tug is left, right, left, right, and nothing of it counts as a step or as a knot.
  s.begin(40);s.pull(true);for(let i=0;i<30;i++){go(.2);assert.equal(s.press(s.want),1);assert.equal(s.want,1-s.last)}assert.equal(s.n,40);for(let i=0;i<4;i++){go(.5);s.press(1-s.want)}assert(!s.over);s.pull(false);assert.equal(s.n,40)
}
{
  // The same foot twice: never before the twelfth step, surely soon after it, and never three times running while one learns.
  let seed=5;const dice=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296),first=[];
  for(let k=0;k<60;k++){const s=makeSteps({random:dice}),took=[];s.begin();while(s.n<60){s.step(.2);took.push(s.want);assert.equal(s.press(s.want),1)}let i=1;while(took[i]!==took[i-1])i++;first.push(i);for(i=2;i<60;i++)assert(!(took[i]===took[i-1]&&took[i]===took[i-2]),'three times running')}
  assert(Math.min(...first)>=surprises&&Math.max(...first)<=surprises+3,'first surprise '+Math.min(...first)+' '+Math.max(...first));assert(twist(20)<twist(80)&&patience(20)>patience(80))
}
// ---- Robots: nobody, one button, both, drumming without a look, two children, a grown-up, a machine. Seconds and steps are what
// the game was tuned for: a child gets 25…50 s, whoever does nothing is out within 20, and nobody goes on for ever.
{
  let seed=1;const dice=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296),bell=()=>(dice()+dice()+dice()-1.5)*1.15,med=a=>a.sort((x,y)=>x-y)[a.length>>1];
  const go=(k,o)=>{
    seed=k*7919+13;const s=makeSteps({random:dice,cue:(w,d)=>{if(w==='step')best=Math.max(best,d.row)}});let best=0,due=1.3,foot=0,seen='';s.begin();
    for(let i=0;i<60*400&&!s.over;i++){
      if(o.every){if((due-=1/60)<0){due=o.every;if(o.how==='one')s.press(0);else if(o.how==='both'){s.press(0);s.step(.01);s.press(1)}else{s.press(foot);foot=1-foot}}}
      else if(o.delay){const sign=s.n+' '+s.slips;if(sign!==seen){seen=sign;const twice=s.last>=0&&s.want===s.last;foot=dice()<(twice?o.slip:o.plain)?1-s.want:s.want;due=Math.max(.04,o.delay+o.sd*bell())+(s.trip<.42?.67:0)+(s.n?0:.8)}if((due-=1/60)<0){due=.25;s.press(foot);foot=s.want}}
      s.step(1/60)
    }
    assert(s.over,'it never ends');return {n:s.n,t:s.t,best}
  },many=o=>{const r=Array.from({length:80},(_,i)=>go(i,o));return {n:med(r.map(q=>q.n)),t:med(r.map(q=>q.t)),medal:r.filter(q=>q.best>=strong).length/80,most:Math.max(...r.map(q=>q.t))}};
  const said=(name,r)=>console.log('   '+name.padEnd(28)+Math.round(r.t)+' s, '+r.n+' steps, medal '+Math.round(r.medal*100)+' %');
  let r=many({});said('nobody presses',r);assert(r.most<20&&!r.n);for(const how of ['one','both']){r=many({how,every:.3});said(how==='one'?'one button only':'both at once',r);assert(r.most<6&&r.n<5,how+' '+r.n)}
  r=many({how:'drum',every:.25});said('drums without a look',r);assert(r.t<15&&r.medal<.15,'drumming is enough '+r.t+' '+r.medal);
  r=many({delay:.45,sd:.12,plain:.04,slip:.35});said('child, 450 ms',r);assert(r.t>=20&&r.t<=50&&r.medal>.25,'a child '+r.t);r=many({delay:.35,sd:.1,plain:.03,slip:.2});said('child, 350 ms',r);assert(r.t>=25&&r.t<=50&&r.medal>.5,'a quicker child '+r.t);
  r=many({delay:.25,sd:.05,plain:.008,slip:.05});said('grown-up, 250 ms',r);assert(r.t>=45&&r.t<=90,'a grown-up '+r.t);r=many({delay:.05,sd:0,plain:0,slip:0});said('machine, never wrong',r);assert(r.most<180)
}
say('the two feet and the robots');
// ---- Each hero, both seasons: from the button to the knot, at once again, the medal, a friend to pull against
for(const season of ['summer','winter'])for(const hero of heroes){
  reseed();const kept={},y=post({season,given:{pro:makePro({read:()=>null,write:v=>{kept.v=v}})}}),p=y.join(hero,'Соня');y.run(2);for(const h of ['girl','dog'])if(h!==hero){const b=G(p).body(h);b.x=rig.x-1.2;b.z=rig.z+2;b.goal=null}by(p);y.run(.2);const g=G(p);
  const o=p.walk.games.offers(own(p)).find(o=>o.id==='gym');assert(o,hero+': no button');assert.equal(p.walk.games.pads(),null);o.tap();assert(until(y,()=>up(p),6)>=0,hero+' does not get on');
  assert(!p.walk.games.gauge()&&!p.walk.games.prompt(),'a scale is left');const b=p.walk.games.pads();assert(b&&b.list.length===2&&b.list[0].lit&&!b.list[1].lit,'the left foot glows first');assert.equal(g.teach(),0,'the first time a hand shows it');
  y.each=thumb(p);until(y,()=>g.m.rep>=6,12);assert.equal(g.teach(),-1,'the hand goes away');assert(until(y,()=>log(p,'medal').length,30)>0,hero+': no medal after '+g.m.rep);assert(g.m.rep>=inRow&&g.m.row>=inRow);
  assert(until(y,()=>g.who(1)&&up(p,g.who(1)),40)>=0,hero+': nobody comes to pull');assert(g.m.rep>=callAt);assert(until(y,()=>log(p,'won').length,40)>0,hero+': the tug never ends '+g.m.pull);
  if(!up(p)){until(y,()=>!g.my.on,8);assert(g.come(0));until(y,()=>up(p),6)}y.run(3);y.each=null;
  // Twice the wrong foot. She whirls, sits there, the number is said, and the button says «once more».
  until(y,()=>g.glows()>=0,3);p.log.length=0;for(let k=0;k<3&&g.my.on==='train';k++){g.press(1-g.steps.want);until(y,()=>g.glows()>=0||g.my.on!=='train',3)}
  const mine=log(p,'off').find(d=>d.who===hero);assert(mine&&mine.kind===KNOT,hero+' does not fall '+(mine&&mine.kind));assert.equal(p.walk.games.pads(),null);y.run(1.6);const n=log(p,'done')[0];assert(n&&n.n>0,'the number is not said');assert.equal(g.my.on,'fly');
  const more=p.walk.games.prompt();assert(more&&more.id==='gym-more','no «once more» while she sits there');more.tap();assert.equal(g.my.on,'train');assert(until(y,()=>up(p),6)>=0,'not up again');assert.equal(g.steps.n,0,'it begins anew');
  p.walk.games.jump();y.run(6);p.walk.stop();y.run(5);clean(p,season+' '+hero);assert(kept.v.best.gym>=inRow,'the record is lost')
}
assert(gymMedals.length===1&&inRow===20);say('every hero: button, steps, medal, a rival, the knot, at once again, the record stays');
{
  // Who does nothing gets off by himself, a cat has fallen asleep by then. Whoever only drums gets nothing.
  for(const hero of ['girl','dog','cat']){
    reseed(9);const y=post(),p=y.join(hero,'К');y.run(2);by(p);y.run(.1);G(p).come();until(y,()=>up(p),6);y.run(7);if(hero==='cat')assert(G(p).on.cat.sleep>.9,'he does not sleep');else assert(up(p));
    const t=until(y,()=>!up(p),20);assert(t>3&&t<8,hero+' off after '+(t+7));assert.equal(log(p,'off').pop().kind,SHRUG);y.run(6);p.walk.stop();y.run(4);clean(p,hero+' got off')
  }
  reseed(9);const y=post(),p=y.join('cat','К');y.run(2);by(p);y.run(.1);G(p).come();until(y,()=>up(p),6);y.run(7);G(p).press(0);y.run(.3);assert(G(p).on.cat.sleep<.4,'he sleeps on');
  p.log.length=0;let n=0;y.each=()=>{if(n++%8===0)G(p).press(n%16<8?0:1)};y.run(30);y.each=null;assert(!log(p,'medal').length,'drumming is enough');p.walk.stop();y.run(4);
  // Left at any moment, by the stick, the arrow or the walk that stops.
  for(let k=0;k<20;k++){by(p,k%4);y.run(.1);G(p).come(k%5===4?1:0);y.each=thumb(p,.3,.1);y.run(.2+k*.8);y.each=null;if(k%3===0)p.walk.stop();else if(k%3===1)p.walk.games.jump();else y.run(4,()=>({x:.9,z:.1}));y.run(4);p.walk.stop();y.run(5);clean(p,'left the machine in round '+k)}
}
{
  // She has not taken «once more» while she sat there: it is still on the button when she stands.
  reseed(3);const y=post(),p=y.join('girl','К');y.run(2);by(p);y.run(.1);const g=G(p);g.come();y.each=thumb(p);until(y,()=>g.m.rep>=10,20);y.each=null;for(let k=0;k<3&&g.my.on==='train';k++){g.press(1-g.steps.want);until(y,()=>g.glows()>=0||g.my.on!=='train',3)}
  assert(until(y,()=>!g.my.on,5)>0);y.run(.2);assert(p.walk.games.offers(own(p)).some(o=>o.id==='gym-more'),'the button has gone');y.run(6);assert(p.walk.games.offers(own(p)).some(o=>o.id==='gym'),'it says «once more» for ever')
}
say('nobody presses, asleep, drumming, left at any moment');
