// The seesaw in the yard, without a screen: every hero on both ends, the friend who
// comes by himself, pushes and stops at any moment, and two to four players on one plank.
import assert from 'node:assert/strict';
import {makeWalk} from '../src/yard/walk.js';
import {yardNavigation} from '../src/yard/nav.js';
import {makeFriends} from '../src/yard/friends.js';
import {makeKadjarPlay} from '../src/yard/kadjar-play.js';
import {makeWinterPlay} from '../src/yard/winter-play.js';
import {makeSeesaw,board,flight} from '../src/yard/seesaw.js';
import {post} from './yard-post.mjs';
const nav=yardNavigation(),gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),{abs,max}=Math;
let seed=41;const random=()=>(seed=(Math.imul(seed,48271)>>>0)%2147483647)/2147483647;
assert('see' in makeWalk({nav}),'walk.js does not know the seesaw yet: its patches are missing');
const block=nav.blocks.find(b=>b.id==='seesaw'||b.x0<board.x&&b.x1>board.x&&b.z0<board.z&&b.z1>board.z);
const inside=a=>a.x>block.x0-.1&&a.x<block.x1+.1&&a.z>block.z0-.1&&a.z<block.z1+.1;
function begin(who='girl',season='summer'){
  const log=[],w=makeWalk({nav,season,random,emit:(n,d)=>{if(/^seesaw/.test(n))log.push([n,d,w.time])}});
  w.log=log;w.nav=nav;w.guests=makeFriends({walk:w,nav,random});w.car=makeKadjarPlay({walk:w,nav,season,random});
  w.tom=makeWinterPlay({walk:w,nav,season,random});w.see=makeSeesaw({walk:w,nav,random,emit:(n,d)=>log.push([n,d,w.time])});
  if(who!=='girl')w.swap(who);return w
}
const hero=w=>w.who==='cat'?w.cat:w[w.who],bodies=w=>[w.girl,w.dog].concat(w.tom.out?[w.cat]:[]);
const spread=(w,x,z)=>{const s=x>board.x?-1:1;[hero(w)].concat([w.dog,w.girl,w.cat].filter(a=>a!==hero(w))).forEach((a,i)=>{if(a!==w.cat||w.tom.out)Object.assign(a,{x:x+[0,.6,-.1][i]*s,z:z+[0,.25,.75][i]*(z>board.z?1:-1)})})};
function check(w,why=''){
  for(const a of bodies(w)){
    for(const k of ['x','y','z','heading','pace','speed'])assert(Number.isFinite(a[k]),k+' is '+a[k]+' '+why);
    assert(a.y>-.01&&a.y<board.pivot+flight.height+1,'he is at '+a.y.toFixed(2)+' '+why);
    if(a.perch)assert(w.see.riding()||w.see.has(a),'he sits here without the game '+why);
    else if(!w.see.has(a)&&a.y<.1&&!(w.tom.on&&a===w.cat))assert(!inside(a),'inside the seesaw at '+a.x.toFixed(2)+','+a.z.toFixed(2)+' '+why)
  }
  assert(abs(w.see.tilt)<board.max+.09,'the plank stands at '+w.see.tilt.toFixed(2)+' '+why)
}
const down=(w,why,who=bodies(w))=>{for(const a of who){
  assert(!a.perch&&!w.see.has(a),'still up there '+why);assert(!a.air||a===w.cat&&w.tom.on,'left in the air '+why);
  // On the carousel or on a bench he may stand.
  assert(nav.valid(a.x,a.z,.19)||a===w.cat&&w.tom.on||a.y>.1&&gap(a,board)>2,'no firm ground at '+a.x.toFixed(2)+','+a.z.toFixed(2)+' '+why)}};
// stop() helps down whoever has to do with the plank. An ordinary jump next to it goes on.
const halt=(w,why)=>{const who=bodies(w).filter(w.see.has);w.stop();down(w,why,who);return who};
const run=(w,s,x=0,z=0,dt=1/50)=>{for(let t=0;t<s;t+=dt){w.tick(dt,{x,z});check(w,w.act+' '+w.time.toFixed(2))}};
const until=(w,f,s=12)=>{for(let t=0;t<s;t+=.02){if(f())return true;run(w,.02)}return false};
const press=w=>{const a=w.action();assert.equal(a&&a.label,'Прыг!');w.use()};

// ---- Every hero, both ends, both friends, three frame rates
for(const who of ['girl','dog','cat'])for(const end of [1,2])for(const fps of [12,30,60]){
  const why=[who,end,fps].join(' '),w=begin(who),s=end===1?-1:1;
  spread(w,board.x+s*1.5,board.z+(fps===30?1.4:-1.4));run(w,.1,0,0,1/fps);
  const a=w.action();assert.equal(a&&a.label,'На качели!',why);assert.equal(a.icon,'seesaw');assert(w.use());
  const me=hero(w);assert(until(w,()=>me.perch&&!me.air),why+': does not sit down');
  assert.equal(me.perch,end,why+': the nearer end');assert(gap(me,w.see.seat(end,who))<.02);assert.equal(w.see.view().id,'seesaw');
  // A friend takes the other end by himself.
  assert(until(w,()=>w.see.friend()&&w.see.friend().perch===3-end&&!w.see.friend().air),why+': nobody comes');
  const pal=w.see.friend();run(w,.4);
  // One bounce, and he flies.
  const from=pal.y,n=w.log.length;press(w);let top=0,turned=0;
  assert(until(w,()=>w.see.flying(pal),2),why+': he does not fly');
  while(w.see.flying(pal)){top=max(top,pal.y);turned=max(turned,-w.see.pose(pal).flip);run(w,.02)}
  assert(top>from+2.1&&top<4,why+': flies '+top.toFixed(2)+' m high');assert(turned>.98,'half a turn: '+turned);
  assert(pal.perch===3-end&&!pal.air&&gap(pal,w.see.seat(3-end,pal===w.girl?'girl':pal===w.dog?'dog':'cat'))<.02,why+': lands on his seat');
  assert(w.log.slice(n).some(e=>e[0]==='seesaw-push'&&e[1].end===end));
  // He answers.
  assert(until(w,()=>w.see.flying(me),12),why+': he never answers');assert(until(w,()=>!w.see.flying(me),2));
  if(fps===30){assert(w.hop());run(w,2.6)}else{run(w,.5);run(w,2,0,fps===60?1:-1)}
  assert(!w.busy()&&!w.see.riding(),why+': does not get off');until(w,()=>!bodies(w).some(w.see.has),3);down(w,why);assert.equal(w.see.view(),null)
}
console.log('Every hero on both ends: up, a friend, a flight, an answer, down again');

// ---- Alone, with a cat on Lili's back, with an ordinary jump, and a change of heroes
{
  const w=begin('cat');spread(w,board.x-1.4,board.z-1.5);run(w,.1);w.play('guest',w.tom.mount);until(w,()=>w.tom.on);run(w,.6);assert(w.tom.on);
  const a=w.action();assert.equal(a.label,'На качели!');w.use();assert(until(w,()=>w.cat.perch&&!w.cat.air));assert(!w.tom.on,'he sits on Lili and on the plank');
  assert(until(w,()=>w.see.friend()&&w.see.friend().perch));
  // To the friend on the other end one changes without getting off.
  const other=w.see.friend()===w.dog?'dog':'girl';assert.equal(w.swap(other),other);run(w,.5);assert(w.see.riding()&&hero(w).perch,'thrown off by the portrait');
  until(w,()=>!hero(w).air);press(w);assert(until(w,()=>w.see.flying(w.cat),2),'the old hero does not fly');
  // To the one on the ground everybody gets off.
  const third=other==='dog'?'girl':'dog';until(w,()=>!w.see.flying(w.cat));assert.equal(w.swap(third),third);down(w,'after a change');assert(!w.busy());

  const v=begin('dog');Object.assign(v.dog,{x:board.x+.7,z:board.z-1.35});Object.assign(v.girl,{x:board.x+1.4,z:board.z-2});
  v.dog.heading=0;run(v,.1);v.hop();run(v,1.4,0,1);until(v,()=>v.dog.perch,3);assert(v.dog.perch,'a jump onto the plank ends on a seat: '+[v.dog.x,v.dog.y,v.dog.z]);v.stop();down(v,'after a jump');
  // A friend who hops onto it while the girl is played slips off again.
  const u=begin('girl');Object.assign(u.girl,{x:board.x,z:board.z-2});Object.assign(u.dog,{x:board.x,z:board.z,y:.63,floor:.63});run(u,1.5);down(u,'a friend on the plank')
}
// ---- stop() at any moment
{
  let up=0,fly=0;
  for(let i=0;i<360;i++){
    const w=begin(['girl','dog','cat'][i%3],i%2?'winter':'summer');spread(w,board.x+(random()-.5)*3,board.z+(random()<.5?-1:1)*(1.2+random()*.6));run(w,.1);
    if(i%4===0)w.swap('cat');
    if(!w.play('guest',w.see.ride))continue;
    for(let left=random()*random()*14;left>0;left-=.1){run(w,.1);if(random()<.25)w.use();if(random()<.01)w.hop()}
    up+=bodies(w).some(a=>a.perch);fly+=bodies(w).some(w.see.flying);const who=halt(w,'after stop '+i);run(w,.3);down(w,'a little later '+i,who.filter(a=>!a.air))
  }
  assert(up>150&&fly>25,'too tame: '+up+' '+fly);console.log('Stopped',up,'times on the plank,',fly,'times in the air: always back on the ground')
}
// ---- A child who mashes everything
{
  let steps=0,rides=0,flights=0;
  for(let k=0;k<20;k++){
    const w=begin(['girl','dog','cat'][k%3],k%2?'winter':'summer');spread(w,board.x-1,board.z-1.5);let x=0,z=0;
    for(let i=0;i<1500;i++,steps++){
      if(random()<.03){x=random()<.6?0:random()*2-1;z=x?random()*2-1:0}
      if(random()<.12)w.use();if(random()<.03)w.hop();if(random()<.012)w.swap(['girl','dog','cat'][random()*3|0]);if(random()<.004)w.stop();
      if(random()<.03)w.send({x:board.x+random()*4-2,z:board.z+random()*4-2});
      if(!w.busy()&&!bodies(w).some(w.see.has)&&gap(hero(w),board)>6)spread(w,board.x+(random()<.5?-1.2:1.2),board.z+(random()<.5?-1.4:1.4));
      run(w,.001,x,z,[.01,.02,.034,.085][random()*4|0])
    }
    rides+=w.log.filter(e=>e[0]==='seesaw-on').length;flights+=w.log.filter(e=>e[0]==='seesaw-fly').length;halt(w,'at the end of '+k)
  }
  assert(rides>80&&flights>60,'too tame: '+rides+' '+flights);console.log(steps,'random steps,',rides,'times up,',flights,'flights')
}

// ---- Several players. outing.js passes the push on, here the same in one line.
function seat(p){
  const w=p.walk;if(w.see)return p;
  w.see=makeSeesaw({walk:w,nav,random,emit:(n,d)=>{p.log.push([n,d]);if(n==='seesaw-push')p.crew.tell('seesaw',d.end)}});
  const add=p.heard.push;p.heard.push=function(e){if(e[1]==='seesaw')w.see.push(e[2][0]);return add.call(this,e)};
  return p
}
// The free friends on his leash come along, or the strap would pull him back at once.
const put=(p,x,z)=>{const w=p.walk;for(const [i,a] of [w.girl,w.dog].entries())if(!w.away(a))Object.assign(a,{x:board.x+x+(i?.5:-.5),z:board.z+z*1.9});Object.assign(p.crew.body(p.hero),{x:board.x+x,z:board.z+z})};
const mine=p=>p.crew.body(p.hero);
function fair(y,why){for(const p of y.players){const w=p.walk;
  for(const h of ['girl','dog','cat','red']){const a=p.crew.body(h);if((h==='cat'||h==='red')&&!(h===p.crew.skin()?w.tom:w.mate).out)continue;
    if(!w.away(a)&&!w.see.has(a)&&a.y<.1)assert(!inside(a),why+': '+h+' of '+p.hero+' is inside the seesaw');
    assert(a.y<board.pivot+flight.height+1)}
  assert(abs(w.see.tilt)<board.max+.09)}}
for(const [a,b] of [['girl','dog'],['girl','cat'],['dog','cat'],['dog','red'],['cat','red'],['girl','red']]){
  const y=post(),A=seat(y.join(a,'А')),B=seat(y.join(b,'Б',5)),C=seat(y.join(['girl','dog','cat','red'].find(h=>h!==a&&h!==b),'В',-3)),why=a+' and '+b;
  y.each=()=>fair(y,why);y.run(1.5);put(A,-1.2,-1.4);put(B,1.2,1.4);put(C,0,-3);y.run(1);
  A.walk.use();y.run(2);assert.equal(mine(A).perch,1,why);B.walk.use();y.run(2.5);assert.equal(mine(B).perch,2,why);
  for(const p of y.players)assert.deepEqual([a,b].map(h=>p.crew.body(h).perch),[1,2],why+' seen by '+p.hero);
  // The push of one, the flight of the other, on all three screens, and nobody jerks about.
  const top={},last={};let jerk=0;
  y.each=()=>{fair(y,why);for(const p of y.players){const q=p.crew.body(b);top[p.hero]=max(top[p.hero]||0,q.y);if(last[p.hero]!==undefined)jerk=max(jerk,abs(q.y-last[p.hero]));last[p.hero]=q.y}};
  press(A.walk);y.run(3.2);for(const p of y.players)assert(top[p.hero]>2.3,why+': '+p.hero+' sees him '+top[p.hero].toFixed(2)+' m high');
  assert(jerk<.36,why+': he jerks by '+jerk.toFixed(2)+' m');
  press(B.walk);top[a]=0;let me=0;y.each=()=>{me=max(me,mine(A).y)};y.run(3.4);assert(me>2.3,why+': no answer, '+me.toFixed(2));
  // Not at the same moment, but in the end every plank lies the same way.
  const lie=y.players.map(p=>p.walk.see.tilt);assert(Math.max(...lie)-Math.min(...lie)<.03,why+': '+lie.map(v=>v.toFixed(2)));
  // One gets off, the other stays. One closes the game up there, and somebody helps him down.
  y.each=()=>fair(y,why);A.walk.hop();y.run(2);assert(!mine(A).perch&&mine(B).perch===2,why+': the other one is thrown out');
  y.leave(B);y.run(3);const q=A.crew.body(b),gone=q===A.walk.cat?!A.walk.tom.out:q===A.walk.mate&&!A.walk.mate.out;assert(!q.perch&&(q.y<.1||gone),why+': he is still up there')
}
console.log('Six pairs of players: the same flight on three screens');
{
  // Both choose the same end in the same moment.
  const y=post(),A=seat(y.join('dog','А')),B=seat(y.join('cat','Б'));y.run(1);put(A,-1.1,-1.3);put(B,-1.1,1.3);y.run(.5);A.walk.use();B.walk.use();y.run(4);
  const e=[mine(A).perch,mine(B).perch];assert(e[0]!==e[1]&&e[0]&&e[1],'two on one seat: '+e);
  // A free friend sits there, until a real player comes for the seat.
  const z=post(),D=seat(z.join('girl','Г')),E=seat(z.join('cat','Д'));z.run(1);put(D,-1.2,-1.4);put(E,1,12);Object.assign(D.walk.dog,{x:board.x-1.8,z:board.z-1.5});z.run(.5);D.walk.use();z.run(6);
  assert(D.walk.dog.perch===2,'Lili does not come');put(E,1.2,1.5);z.run(1.5);assert(!D.walk.dog.perch,'Lili keeps the seat');z.run(.5);const o=E.walk.action();assert.equal(o&&o.label,'На качели!');E.walk.use();z.run(3);
  assert(D.walk.girl.perch===1&&mine(E).perch===2);
  // A new player for a friend does not throw me off.
  E.walk.hop();z.run(3);const F=seat(z.join('dog','Е'));z.run(2);assert(D.walk.girl.perch===1&&D.walk.see.riding(),'thrown off by a new player');assert(!F.walk.dog.perch)
}
{
  // All four press at once: two get the seats and only they hear how it goes; the other two have an answer
  // too, they send the riders up from below, as often as they like.
  for(const lag of [[.03,.12],[.1,.6]]){
    const y=post({lag}),all=['girl','dog','cat','red'].map((h,i)=>seat(y.join(h,h,i)));y.run(1.5);all.forEach((p,i)=>put(p,i%2?1.2:-1.2,i<2?-1.4:1.4));y.run(.5);
    for(const p of all)p.log.length=0;for(const p of all)p.walk.use();y.run(5);
    const up=all.filter(p=>mine(p).perch),low=all.filter(p=>!mine(p).perch);assert.equal(up.length,2,up.length+' sit');
    for(const p of up)assert.equal(p.log.filter(e=>e[0]==='seesaw-seat').length,1,p.hero+' is not told');
    for(const p of low){
      assert(!p.log.some(e=>e[0]==='seesaw-seat'),p.hero+' is told to bounce and has no seat');
      const l=mine(p);if(gap(l,board)>2.2)put(p,l.x<board.x?-1.3:1.3,l.z<board.z?-1.4:1.4);y.run(.6);
      const o=p.walk.action();assert(o&&o.id==='seesaw-toss',p.hero+' has nothing to do: '+(o&&o.label));for(const q of all)q.log.length=0;p.walk.use();y.run(2.4);
      assert(up.some(q=>q.log.some(e=>e[0]==='seesaw-fly'&&e[1].me)),'nobody flies when '+p.hero+' stamps');y.run(2);
    }
  }
}
{
  // Four yards, everybody does what he likes.
  const y=post({lag:[.02,.3]}),all=['girl','dog','cat','red'].map((h,i)=>seat(y.join(h,h,i*3)));y.run(1);all.forEach((p,i)=>put(p,i%2?1.2:-1.2,i<2?-1.5:1.5));
  y.each=()=>fair(y,'four');let flights=0;
  for(let i=0;i<520;i++){
    for(const p of all){
      if(random()<.35)p.walk.use();if(random()<.03)p.walk.hop();if(random()<.01)p.walk.stop();
      p.go=random()<.06?{x:random()*2-1,z:random()*2-1}:random()<.5?null:p.go;
      if(!p.walk.busy()&&!p.walk.see.has(mine(p))&&gap(mine(p),board)>4)put(p,random()<.5?-1.3:1.3,random()<.5?-1.5:1.5)
    }
    y.run(.14,p=>p.go)
  }
  for(const p of all){flights+=p.log.filter(e=>e[0]==='seesaw-fly'&&e[1].me).length;p.walk.stop()}y.run(2);
  for(const p of y.players){const a=mine(p);assert(!a.perch&&!a.air&&(nav.valid(a.x,a.z,.19)||p.walk.tom.on||gap(a,board)>2),p.hero+' is left there')}
  assert(flights>12,'only '+flights);console.log('Four players for',Math.round(520*.14),'s:',flights,'flights')
}
console.log('PASS · the seesaw')
