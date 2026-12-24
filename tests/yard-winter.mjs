// Winter the cat in the yard, without a screen: a child who follows his bubble,
// one who mashes everything, and what happens to him while others are played.
import assert from 'node:assert/strict';
import {makeWalk} from '../src/yard/walk.js';
import {yardNavigation} from '../src/yard/nav.js';
import {makeFriends} from '../src/yard/friends.js';
import {makeKadjarPlay} from '../src/yard/kadjar-play.js';
import {makeWinterPlay} from '../src/yard/winter-play.js';
import {spruce,front} from '../src/yard/layout.js';
const nav=yardNavigation(),gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
let seed=23;const random=()=>(seed=(Math.imul(seed,48271)>>>0)%2147483647)/2147483647;
function begin(season='winter',car=false){
  const log=[],emit=(n,d)=>{if(n!=='fill'&&n!=='lap')log.push(n+(n==='prank'?' '+d.id:n==='tom-plop'?' '+d.hit:''));if(n==='car-ride')w.phase=d.phase};
  const w=makeWalk({nav,season,random,emit});w.log=log;w.nav=nav;
  w.guests=makeFriends({walk:w,nav,random,emit});
  if(car)w.car=makeKadjarPlay({walk:w,nav,season,random,emit});
  w.tom=makeWinterPlay({walk:w,nav,season,random,emit});
  return w
}
const steady=(w,why)=>{
  const t=w.tom,c=w.cat;
  for(const [n,a] of [['girl',w.girl],['dog',w.dog],['cat',c]]){
    assert([a.x,a.y,a.z,a.heading,a.pace].every(Number.isFinite),n+' is NaN '+why);
    if(n==='cat'&&(!t.out||t.on||t.den||t.arc))continue;
    if(a.y<.1&&!(w.car&&w.car.riding()))assert(nav.valid(a.x,a.z,.15),n+' is inside something '+why+' '+a.x.toFixed(2)+','+a.z.toFixed(2))
  }
  if(t.on)assert(gap(c,w.dog)<.01&&!t.den&&!t.arc,'he rides in the air '+why);
  if(t.den)assert(w.busy()&&w.act==='guest','a tree without its scene '+why);
  if(w.who==='cat')assert(t.out,'he is played in his window '+why);
  assert(!(t.fall&&!t.den)&&!(t.heap&&!t.out),'snow without a cat '+why);
  assert(!c.fun||w.busy(),'he goes on acting '+why);
  assert(c.y>-.01&&c.y<3.2,'the cat is at '+c.y+' '+why);
  assert(gap(w.girl,w.dog)<(w.loose()?17:Math.max(w.length,2.8)+1.6),'the leash is '+gap(w.girl,w.dog).toFixed(1)+' m '+why)
};
const run=(w,s,x=0,z=0,dt=1/30)=>{for(let t=0;t<s;t+=dt){w.tick(dt,{x,z});steady(w,w.act+' '+w.time.toFixed(1))}};

// ---- Up in the spruce with a finger that never rests: Lili comes nevertheless
for(const season of ['winter','summer'])for(const pause of [.3,.8,1.6,2.5,3]){
  const w=begin(season);run(w,1);w.swap('cat');run(w,1);
  const a=Math.atan2(w.cat.x-spruce.x,w.cat.z-spruce.z);Object.assign(w.cat,{x:spruce.x+Math.sin(a)*(spruce.r+1),z:spruce.z+Math.cos(a)*(spruce.r+1)});
  const near=(r,k)=>{for(let i=0;i<40;i++){const b=a+k*(.3+i*.05),q={x:spruce.x+Math.sin(b)*(spruce.r+r),z:spruce.z+Math.cos(b)*(spruce.r+r)};if(nav.valid(q.x,q.z,.32))return q}};
  Object.assign(w.girl,near(1.6,1));Object.assign(w.dog,near(1.2,-1));run(w,.2);
  const up=w.tom.offers().find(o=>o.id==='tom-den');assert(up,'no way up');w.play('guest',up.scene);
  let t=0,next=0,first=0;w.log.length=0;
  while(t<40&&!w.log.includes('tom-plop true')){const o=w.action();if(t>=next&&o&&o.id==='plop'){w.use();next=t+pause}run(w,1/30);t+=1/30;if(w.tom.den&&!w.tom.arc&&!first)first=t}
  const misses=w.log.filter(l=>l==='tom-plop false').length;
  assert(w.log.includes('tom-plop true'),season+': pressed every '+pause+' s he never hits, '+misses+' misses');
  assert(misses<=2,season+': '+misses+' misses, pressed every '+pause+' s')
}

// ---- A child who follows the bubble
for(const season of ['winter','summer'])for(const fps of [12,30,60]){
  const w=begin(season),dt=1/fps;run(w,1);
  assert.equal(w.swap('cat'),'cat');assert(gap(w.cat,w.girl)<3,'he comes out next to them');
  let t=0,quiet=0,first='';const jokes=()=>w.tom.pranks.every(q=>q.done),wishes=new Set();
  // The ride was the first wish of all, now it is one of several, and strangers are among them.
  for(;t<330&&!jokes();t+=dt){
    run(w,dt,0,0,dt);
    if((quiet-=dt)>0)continue;
    const want=w.wish(),a=w.action(),ids={ride:['tom-ride','tom-off'],den:['tom-den','plop','tom-off'],bench:['tom-bench','tom-off'],birds:['tom-off'],friend:['puss','puss-call','tom-off']}[want&&want.id]||[];
    if(!want)continue;
    first=first||want.id;wishes.add(want.id);
    if(a&&a.id==='plop'){if(w.tom.load>=1&&gap(w.dog,w.tom.den.land)<.4){w.use();quiet=.5}continue}
    if(w.tom.den){if(want.id!=='den')w.hop();quiet=2;continue}
    if(w.busy())continue;
    if(a&&ids.includes(a.id)){assert(w.use(),a.id+' works');quiet=.4;continue}
    if(want.id==='birds'&&gap(w.cat,want.at)<1.3){w.flock(1);continue}
    if(!w.ordered()||gap(w.ordered(),want.at)>1)w.send(want.at)
  }
  assert(jokes(),season+' '+fps+' unfinished '+w.tom.pranks.filter(q=>!q.done).map(q=>q.id)+' '+(w.wish()||{}).id+' '+w.act);
  assert.deepEqual(w.log.filter(n=>/^prank/.test(n)).sort(),['prank bench','prank birds','prank den','prank ride'],'each joke once');
  assert.notEqual(first,'ride','the ride is the first wish again');
  assert(w.log.includes('tom-plop true'),'the snow has met Lili');
  assert(!w.log.some(n=>/^progress|^done/.test(n))||season==='summer','a cat does not do the errands of Lili');
  console.log(season,fps+' fps: four jokes in',w.time.toFixed(0)+' s')
}
// ---- The yellow button of a played cat: what his father saw. A black cat sits at his feet
// and Lili stands two steps away: the button, the bubble and the trail mean the cat.
function scenery(known=[]){
  const w=begin('summer');w.guests=makeFriends({walk:w,nav,known,random,emit:n=>w.log.push(n)});run(w,.3);w.swap('cat');run(w,.2);
  const c=w.guests.find('ugol');Object.assign(w.cat,{x:-26.1,z:16.4,y:.018,heading:2,way:[],goal:null});
  Object.assign(w.girl,{x:-24.7,z:17.6,way:[],goal:null});Object.assign(w.dog,{x:-25,z:16.2,y:.018,way:[],goal:null});
  Object.assign(c,{x:-26.6,z:16.9,y:.018,place:'ground',pose:'sit',guest:1,act:function*(){for(;;)yield}()});return {w,c}
}
for(const done of [[],['ride'],['ride','den','bench','birds']]){
  const {w,c}=scenery();for(const q of w.tom.pranks)q.done=done.includes(q.id);
  run(w,.5);let a=w.action();assert(gap(w.cat,w.dog)<3,'Lili is not there');
  assert.equal(a.label,'Понюхаться','after '+done+' the button says '+a.label);assert.equal(a.at,c);assert.equal(a.face,'cat-ugol');
  const want=w.wish();assert.equal(want.id,'friend');assert.equal(want.icon,'cat');assert(gap(want.at,c)<1.2,'the trail leads away from her');
  // Lili comes as near as she likes, between the two of them.
  Object.assign(w.dog,{x:w.cat.x+.5,z:w.cat.z+.1});run(w,.1);assert.equal(w.action().at,c);
  // Friends now: she wants to play, and still nobody has to climb upon Lili.
  w.use();for(let t=0;t<20&&w.busy();t+=.1)run(w,.1);assert(c.known&&!w.cat.fun);run(w,7);
  a=w.action();assert(a&&a.at===c&&a.label==='Играть','then '+(a&&a.label));w.use();for(let t=0;t<25&&w.busy();t+=.1)run(w,.1);
  assert.notEqual((w.wish()||{}).who,c)
}
// The ride: right beside Lili, when nothing else is there. Turned down or done it waits a good while; a finger on her does not.
{
  const alone=()=>{const w=begin('winter');run(w,.3);w.swap('cat');Object.assign(w.cat,{x:-9,z:2.5,way:[],goal:null});Object.assign(w.girl,{x:-8,z:4,way:[],goal:null});Object.assign(w.dog,{x:-8.4,z:2.6,way:[],goal:null});w.tom.pranks.forEach(q=>{q.done=q.id!=='ride'});return w};
  const beside=(w,far)=>{const a=1.2;Object.assign(w.dog,{x:w.cat.x+far*Math.sin(a),z:w.cat.z+far*Math.cos(a),way:[],goal:null,pace:0});w.tick(1/30,{x:0,z:0})},rides=w=>{const a=w.action();return !!a&&a.id==='tom-ride'};
  let w=alone();beside(w,2.2);assert(!rides(w),'offered from afar');beside(w,1.1);assert(rides(w),'right beside her there is no ride');
  beside(w,1.55);assert(rides(w),'the button flickers');beside(w,1.9);assert(!rides(w));
  // Nobody presses it.
  let shown=0,first=0,back=0;for(let i=0;i<130*30;i++){beside(w,1);if(rides(w)){shown++;if(first&&!back)back=i/30}else if(shown&&!first)first=i/30}
  assert(first>4&&first<12,'it goes on offering for '+first.toFixed(0)+' s');assert(back-first>50,'back after '+(back-first).toFixed(0)+' s');
  // A tap on her is another matter.
  w=alone();for(let i=0;i<20*30;i++){beside(w,1);rides(w)}assert(!rides(w)&&w.tom.reach());assert(w.play('guest',w.tom.mount));run(w,3);assert(w.tom.on);
  assert.equal(w.action().id,'tom-off');w.use();run(w,2);assert(!w.tom.on);for(let i=0;i<30*30;i++){beside(w,1);assert(!rides(w),'at once again')}
  console.log('The ride is offered for',first.toFixed(0)+' s, then not for',(back-first).toFixed(0)+' s')
}
// One wish is not asked for ever: whoever does not follow it hears of something else.
{
  const w=begin('summer');run(w,.3);w.swap('cat');const heard=[];let since=0,longest=0,last='';
  Object.assign(w.cat,{x:-26,z:12});Object.assign(w.girl,{x:-25,z:12});Object.assign(w.dog,{x:-25.4,z:12.8});
  for(let t=0;t<180;t+=.1){run(w,.1);const q=w.wish(),key=q?q.id+(q.face||''):'';if(key!==last){last=key;since=0;if(key)heard.push(key)}else since+=.1;if(key)longest=Math.max(longest,since)}
  assert(longest<23,'one wish for '+longest.toFixed(0)+' s');assert(new Set(heard).size>4&&heard.some(q=>/^friend/.test(q)),'only '+heard);assert.notEqual(heard[0],'ride');
  // Asked by a finger he always has one.
  for(let t=0;t<60;t+=.1){run(w,.1);assert(w.tom.wish(true),'nothing to say')}
  // A stranger who comes along changes his mind at once.
  const c=w.guests.cats.find(q=>!heard.includes('friend'+q.icon));assert(c);Object.assign(c,{x:w.cat.x+1.2,z:w.cat.z,place:'ground',y:.018,act:function*(){for(;;)yield}()});for(const q of w.guests.everyone)if(q!==c)q.known=true;
  run(w,.5);assert.equal(w.wish().face,c.icon);
  // All friends, all jokes: he has no wish at all.
  c.known=true;w.tom.pranks.forEach(q=>{q.done=true});assert.equal(w.wish(),null);assert.equal(w.tom.wish(true),null);
  console.log('In three minutes he dreams of',[...new Set(heard)].join(', '))
}
// ---- The spruce answers from every side, and Lili always comes back under it
{
  let sides=0;
  for(let i=0;i<16;i++){
    const w=begin(),a=i*Math.PI/8,p={x:spruce.x+Math.sin(a)*3.4,z:spruce.z+Math.cos(a)*3.4};
    if(!nav.valid(p.x,p.z,.6))continue;
    Object.assign(w.girl,{x:p.x,z:p.z});Object.assign(w.dog,{x:p.x+.5*Math.cos(a),z:p.z-.5*Math.sin(a)});
    w.swap('cat');run(w,1.5);
    assert(w.play('guest',w.tom.hide));let t=0;
    while(!(w.tom.den&&!w.tom.arc)&&t<12){run(w,.1);t+=.1}
    const n=w.tom.den;assert(n,'no place in the tree from side '+i);sides++;
    assert(nav.valid(n.land.x,n.land.z,.28)&&nav.valid(n.girl.x,n.girl.z,.28));
    const v=w.tom.view(),x=-Math.sin(v.yaw),z=Math.cos(v.yaw);
    assert(nav.cameraSpace(n.land,x,z,v.far,1.7)>v.far*.8,'the lens is in a wall from side '+i);
    // He waits twelve seconds for a finger, see below: she is there for the same share of the time as before.
    let met=0;for(let s=0;s<11;s+=.1){run(w,.1);if(gap(w.dog,n.land)<.4)met++}
    assert(met>17,'Lili stays away: '+met);assert(w.tom.den===n,'he comes down too early');w.tom.call();
    // The voice brings her at once.
    while(gap(w.dog,n.land)<1)run(w,.1);
    w.tom.call();run(w,2.6);assert(gap(w.dog,n.land)<.5,'she does not hear him');
    // Too early is no harm, the next pillow is ready soon.
    w.hop();run(w,3);assert(!w.tom.den&&!w.busy()&&w.cat.y<.1,'he does not come down')
  }
  console.log('The spruce has room from',sides,'sides')
}
// ---- A joke is over at some time: one bench and the spruce do not hold a child who presses whatever shines
{
  const up=(season='winter')=>{const w=begin(season);Object.assign(w.girl,{x:-3.2,z:13.4});Object.assign(w.dog,{x:-2.8,z:13});w.swap('cat');run(w,1.5);assert(w.play('guest',w.tom.hide));for(let t=0;t<12&&!(w.tom.den&&!w.tom.arc);t+=.1)run(w,.1);assert(w.tom.den);return w};
  const id=w=>{const a=w.action();return a?a.id:''},den=w=>w.tom.offers().some(q=>q.id==='tom-den');
  // Nobody presses: down he comes, and the tree is offered again.
  let w=up(),t=0;while(w.tom.den&&t<30){run(w,.1);t+=.1}assert(t>10&&t<14.5,'he comes down after '+t.toFixed(1)+' s');
  // A meow from above is a finger too.
  w=up();run(w,9);w.tom.call();run(w,6);assert(w.tom.den,'he goes although he is called upon');
  for(const season of ['winter','summer'])for(const [name,miss] of [['two good ones',0],['a miss',1]]){
    w=up(season);let falls=0;
    for(t=0;t<40&&id(w)!=='tom-climbdown';t+=1/30){
      // A miss: something keeps Lili away.
      if(miss){w.dog.x=w.tom.den.off.x;w.dog.z=w.tom.den.off.z}
      if(id(w)==='plop'&&w.tom.load>=1&&!w.tom.fall)w.use();run(w,1/30)
    }
    falls=w.log.filter(n=>/^tom-plop/.test(n)).length;assert.equal(id(w),'tom-climbdown',name+': there is no way down, but '+id(w));assert.equal(falls,miss?1:2,name+' '+falls);
    assert.equal(w.action().label,'Слезть!');assert.equal(w.action().icon,'down');w.use();run(w,2.5);assert(!w.tom.den&&!w.busy()&&w.cat.y<.1,name+': he stays up');
    if(!miss)assert(!den(w),'up again at once');
    run(w,21);Object.assign(w.cat,{x:-3.2,z:13.4});run(w,.2);assert(miss&&!w.tom.pranks[1].done||den(w),'the tree is never offered again')
  }
  // The bench: after a jump another one, or twenty seconds.
  w=begin('summer');run(w,.3);w.swap('cat');w.tom.pranks.forEach(q=>{q.done=true});
  const seat=w.tom.benches.find(q=>!w.tom.taken(q)),stand=()=>{Object.assign(w.girl,{x:seat.x+3,z:seat.z+3,way:[],goal:null});Object.assign(w.dog,{x:seat.x+3.6,z:seat.z+3,way:[],goal:null});Object.assign(w.cat,{x:seat.x+.9,z:seat.z+.9,y:.018,way:[],goal:null})},sits=()=>w.tom.offers().some(q=>q.id==='tom-bench');
  stand();run(w,.1);assert(w.tom.bench()===seat&&sits(),'no jump at this bench');w.play('guest',w.tom.onBench(seat));for(t=0;t<8&&w.busy();t+=.1)run(w,.1);
  assert(w.cat.floor>.3||w.tom.resting('bench',seat));for(t=0;t<4&&w.cat.y>.1;t+=.1)run(w,.1,.6,.6);
  let again=0;for(t=0;t<30&&!again;t+=.1){stand();run(w,.1);if(sits())again=t}
  assert(again>12&&again<21,'the same jump again after '+again.toFixed(1)+' s');
  assert(!w.tom.resting('bench',w.tom.benches.find(q=>q!==seat)),'another bench rests too');
  console.log('He waits in the tree for a finger, two pillows and then down; the bench rests',again.toFixed(0)+' s')
}
// ---- He is there for the others too
{
  const w=begin();run(w,1);w.swap('cat');run(w,1);w.swap('girl');
  run(w,8,.9,.5);assert(gap(w.cat,w.girl)<3.4,'he stays behind: '+gap(w.cat,w.girl).toFixed(1));
  let far=0;for(const [x,z] of [[0,1],[1,0],[0,-1],[-1,0],[.7,.7]]){run(w,6,x,z);far=Math.max(far,gap(w.cat,w.girl))}
  run(w,4);assert(gap(w.cat,w.girl)<3.3);
  // Lili takes him for a ride and has her back free for a scene.
  w.swap('dog');run(w,1);w.play('guest',w.tom.mount);run(w,3);assert(w.tom.on);
  run(w,3,1,0);assert.equal(w.action().id==='tom-off'||!!w.action(),true);
  w.play('pat');run(w,1);assert(!w.tom.on,'he sits on her during a scene');run(w,3);
  // Far away and out of reach he turns up again by himself.
  Object.assign(w.cat,{x:-13,z:62,y:.018});run(w,9);assert(gap(w.cat,w.lead())<4,'he is lost');
  console.log('He keeps up, at most',far.toFixed(1),'m behind')
}
// ---- What the reviewers have found
{
  // Nobody walks through a neighbour.
  let close=9;
  for(const id of ['puf','graf','bonya','vjuga'])for(let k=0;k<3;k++){
    const w=begin('summer');run(w,.5+k);const d=w.guests.find(id);
    Object.assign(w.girl,{x:d.x+2.5,z:d.z+.4});Object.assign(w.dog,{x:d.x+3,z:d.z});w.swap('cat');run(w,.3);
    for(let i=0;i<120;i++){const x=d.x-w.cat.x,z=d.z-w.cat.z,l=Math.hypot(x,z)||1;run(w,1/30,x/l,z/l);close=Math.min(close,gap(w.cat,d))}
  }
  assert(close>.3,'he walks through a dog: '+close.toFixed(2));
  // Baton may be caught by a cat as well.
  let games=0;
  for(let k=0;k<6;k++){
    const w=begin('summer');run(w,.4);const d=w.guests.find('baton');Object.assign(w.girl,{x:d.x+1.6,z:d.z+.3});Object.assign(w.dog,{x:d.x+1.2,z:d.z});run(w,.4);
    const o=w.guests.offers(w.girl).find(q=>q.at===d);if(!o||!o.scene)continue;
    w.play('guest',o.scene);for(let t=0;t<25&&!w.guests.playing();t+=.1)run(w,.1);
    if(w.guests.playing()!=='baton')continue;
    while(w.busy())run(w,.1);w.swap('cat');games++;
    for(let t=0;t<60&&w.guests.playing();t+=.2){w.send({x:d.x,z:d.z});run(w,.2)}
    assert(w.guests.known().includes('baton'),'Baton does not see the cat')
  }
  assert(games>3,'only '+games+' games');
  // Over a high net nobody flies.
  const w=begin();Object.assign(w.girl,{x:-5.2,z:-27});Object.assign(w.dog,{x:-5.4,z:-27.6});w.swap('cat');run(w,.5);Object.assign(w.cat,{x:-9.4,z:-27.4});
  let last={x:w.cat.x,z:w.cat.z},leap=0;w.play('guest',w.tom.mount);for(let i=0;i<300;i++){run(w,1/30);if(w.tom.arc)leap=Math.max(leap,gap(last,w.dog));else last={x:w.cat.x,z:w.cat.z}}
  assert(leap<1.6,'a leap of '+leap.toFixed(1)+' m');
  // With a ball in her teeth she carries nobody, and a seat may be taken.
  w.stop();w.treasure='ball';assert.notEqual(w.wish().id,'ride');w.treasure='';
  assert(w.tom.benches.some(q=>w.tom.taken(q))&&!w.tom.taken(w.tom.bench()));
  console.log('Ten old findings stay away, the longest leap',leap.toFixed(2),'m')
}
// ---- In the car there are two seats
{
  const w=begin('winter',true),k=front.kadjar;
  Object.assign(w.girl,{x:k.x+1.7,z:k.z+3});Object.assign(w.dog,{x:k.x+2.2,z:k.z+3});
  w.swap('cat');run(w,1);w.play('guest',w.tom.mount);run(w,3);w.swap('girl');run(w,.5);
  assert(w.car.choose('ride')!==false,'the ride begins');
  let t=0;while(!w.car.riding()&&t<20){run(w,.1);t+=.1}
  assert(w.car.riding()&&!w.tom.on,'he sits on Lili in the car');
  assert.equal(w.swap('cat'),'girl','nobody jumps out on the way');
  const at={x:w.cat.x,z:w.cat.z};while(w.car.riding()&&t<140){run(w,.2,0,0,.05);t+=.2}
  assert(!w.car.riding()&&gap(at,w.cat)<9);run(w,8);assert(gap(w.cat,w.girl)<4,'he does not meet them');
  assert.equal(w.swap('cat'),'cat');
  console.log('He waits at the car park')
}
// ---- Mashing: stick, taps, jumps, buttons and heroes at once
const names=['girl','dog','cat','cat',undefined];
for(let round=0;round<8;round++){
  const w=begin(round%2?'winter':'summer',round>3);let x=0,z=0;
  for(let i=0;i<9000;i++){
    if(random()<.03){const a=random()*7,k=random()<.4?0:1;x=Math.sin(a)*k;z=Math.cos(a)*k}
    if(random()<.03)w.use();if(random()<.012)w.swap(names[Math.floor(random()*5)]);if(random()<.02)w.hop();
    if(random()<.01)w.send(random()<.4?{x:spruce.x+random()*8-4,z:spruce.z+random()*8-4}:{x:random()*56-36,z:random()*108-36});
    if(random()<.004)w.play('guest',w.tom.out?[w.tom.hide,w.tom.mount,w.tom.onBench(w.tom.benches[i%w.tom.benches.length])][i%3]:w.tom.hide.tom&&w.who==='cat'?w.tom.hide:function*(){});
    if(random()<.02)w.tom.call();if(random()<.002)w.stop();
    if(w.over)w.over=false;
    w.tick(random()<.05?.085:.02,{x,z});steady(w,'mashing '+round+'/'+i+' '+w.act)
  }
  // And after all that everything still answers.
  for(let t=0;t<90&&(w.busy()||w.car&&w.car.riding());t+=.1){if(w.tom.den)w.hop();run(w,.1)}
  w.stop();run(w,2);assert.equal(w.swap('girl'),'girl');assert.equal(w.swap('cat'),'cat');const from={x:w.cat.x,z:w.cat.z};
  let moved=0;for(const [a,b] of [[1,0],[0,1],[-1,0],[0,-1]]){run(w,.6,a,b);moved=Math.max(moved,gap(from,w.cat))}
  assert(moved>.5,'the cat is stuck after round '+round)
}
console.log('PASS · Winter in the yard: 6 walks, the button, the wishes, the spruce from all sides, a ride, 72000 random steps')
