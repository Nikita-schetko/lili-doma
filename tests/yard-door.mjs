// The way home and out again (door.js): every way in, steering away, a second press, a film that
// nobody ends, thumbs, one to four children on a bad line. Nobody may ever be left in the wall.
import assert from 'node:assert/strict';
import {post,nav,random,gap} from './yard-post.mjs';
import {makeWalk} from '../src/yard/walk.js';
import {makeFriends} from '../src/yard/friends.js';
import {makeKadjarPlay} from '../src/yard/kadjar-play.js';
import {makeWinterPlay} from '../src/yard/winter-play.js';
import {makeSeesaw} from '../src/yard/seesaw.js';
import {makeAntics,yardPlace,lonely} from '../src/yard/antics.js';
import {makeGames} from '../src/yard/games.js';
import {makeKeep} from '../src/yard/keep.js';
import {local,spot,knob,mat,overSill,sill} from '../src/yard/door.js';
import {makeRope} from '../src/yard/leash.js';
import {front,home} from '../src/yard/layout.js';
import {hall} from '../src/stairs-hall.js';
// What is behind the door.
import './yard-lift.mjs';

const step=1/30;
// One child alone, as outing.js sets it up. `home` is called behind the curtain.
function alone(who,season='summer'){
  const log=[],y={log,t:0,went:0,at:0};
  const emit=(n,d)=>log.push([n,d,y.t]),w=y.w=makeWalk({nav,season,random,emit});w.nav=nav;
  w.guests=makeFriends({walk:w,nav,random,emit});w.car=makeKadjarPlay({walk:w,nav,season,random,emit});w.tom=makeWinterPlay({walk:w,nav,season,random,emit});w.see=makeSeesaw({walk:w,nav,random,emit});
  w.antics=makeAntics(yardPlace({random,walk:w,crew:lonely(w),nav,emit,winter:season==='winter'}));
  w.games=makeGames({walk:w,nav,season,random,keep:makeKeep(),emit});
  const d=y.door=w.games.find('door');
  d.hooks({leave(){if(!d.enter())y.home()},home:()=>y.home(),say(){},trail(){y.trail=true}});
  y.home=()=>{y.went++;y.at=y.t;y.inside=[w.girl,w.dog,w.cat].filter(b=>local(b).u<.05&&(b!==w.cat||w.tom.out))};
  if(who!=='girl')w.swap(who);
  y.run=(s,f=()=>null)=>{for(let n=Math.round(s/step);n--;){y.t+=step;const q=f()||{x:0,z:0};for(let k=0;k<2;k++)w.tick(step/2,q);for(const b of [w.girl,w.dog,w.cat])assert(Number.isFinite(b.x+b.y+b.z+b.heading+b.speed));if(y.each)y.each()}};
  y.put=(b,x,z)=>Object.assign(b,{x,z,way:[],goal:null,air:false,stuck:0});
  y.until=(s,f,input)=>{for(let k=0;k<s*30;k++){if(f())return true;y.run(step,input)}return false};
  return y
}
// A cat on a bench is where he likes to be.
const fine=(y,note)=>{for(const b of [y.w.girl,y.w.dog,...(y.w.tom.out&&!y.w.tom.on?[y.w.cat]:[])])if(b.y<.12)assert(nav.valid(b.x,b.z,.17)||y.door.has(b),note+': in the wall '+b.x.toFixed(2)+' '+b.z.toFixed(2)+' '+(b===y.w.girl?'girl':b===y.w.dog?'dog':'cat'))};

// ---- The way there is free, the signposts stand beside it
for(const v of [-.6,0,.6])assert(nav.valid(...Object.values(spot(.75,v)),.26),'the mat is not free');
assert(gap(mat,home)<.8);assert.equal(front.waymarks.length,3);
for(const p of front.waymarks){
  assert(!nav.valid(p.x,p.z,.1),'one walks through the signpost');
  for(const r of [.9,1.1])assert([0,1,2,3,4,5].filter(i=>nav.valid(p.x+r*Math.cos(i),p.z+r*Math.sin(i),.3)).length>4,'it stands in the way');
  assert(nav.path({x:p.x+.9,z:p.z},[mat]).length,'no way home from the signpost')
}

// ---- It opens before one is there, shuts behind one, and offers the button
for(const who of ['girl','dog','cat']){
  // Not in the first eight seconds of a walk, see below.
  const y=alone(who),b=y.w.lead();y.run(8);y.put(b,0,-10.4);y.run(1);assert.equal(y.door.open(),0,who+': open from afar');
  assert(y.door.mark(),who+': no picture over the door '+[gap(b,knob).toFixed(1),y.w.busy(),y.w.over]);
  y.until(9,()=>gap(b,knob)<1.3,()=>({x:-1,z:0}));assert(y.door.open()>.9,who+': still shut '+y.door.open());
  y.run(.3);const o=y.w.action();if(who!=='cat')assert.equal(o&&o.id,'leave',who+' at the door: '+(o&&o.id));
  assert.equal(y.went,0,'drawn in by accident');assert(!y.door.mark());
  y.run(8);assert.equal(y.went,0,'drawn in while standing');
  y.until(5,()=>gap(b,knob)>5,()=>({x:1,z:0}));y.run(1.2);assert(y.door.open()<.02,who+': it stays open')
}
// ---- The way home is no game. The button asks only before the door, looking at it, not right at
// the start, and not in the middle of a game; and a press meant for what was there before is nothing.
for(const who of ['girl','dog','cat']){
  const y=alone(who),b=y.w.lead(),asks=()=>y.door.offers().length>0,at=(u,v,to)=>{y.put(b,...Object.values(spot(u,v)));b.heading=Math.atan2(knob.x-b.x,knob.z-b.z)+to;b.speed=b.pace=0};
  for(let t=0;t<7.6;t+=.2){at(1.6,.1,0);y.run(.2);assert(!asks(),who+' is asked home after '+t.toFixed(1)+' s')}
  y.run(.6);at(1.6,.1,0);assert(asks(),who+' is not asked before the door');assert.equal(y.door.offers()[0].label,'Домой');
  y.door.offers()[0].tap();assert.equal(y.went+(y.door.phase()?1:0),0,who+': a late finger ends the walk');
  y.run(.6);at(1.6,.1,0);assert(asks());
  for(const to of [1.6,-1.6,3.1]){at(1.6,.1,to);assert(!asks(),who+' looks away and is asked home '+to)}
  at(3.4,0,0);assert(!asks(),who+' is asked from afar');
  // On the mat she may have come along the wall; only her back says that she wants into the yard.
  at(.75,0,1.6);b.heading=Math.PI/2*3-1.6;assert(asks(),who+' stands on the mat');b.heading=Math.PI/2;assert(!asks(),who+' looks into the yard and is asked home');
  at(1.6,.1,0);assert(asks());y.w.games.busy=()=>true;assert(!asks(),who+' is asked in the middle of a game');
}
// ---- In: with the button, from the mat, both seasons, everybody whom I lead
let longest=0;
for(const season of ['summer','winter'])for(const who of ['girl','dog','cat'])for(let n=0;n<8;n++){
  const y=alone(who,season),{w}=y;y.run(.4+random());y.put(w.lead(),...Object.values(spot(.6+random()*1.5,random()*1.6-.8)));y.run(random()*.5);
  const t=y.t;y.door.enter();assert(w.games.busy());
  assert(y.until(5,()=>y.went),who+' did not get in');
  // Going there from the mat, up the steps to the lift: .6 s more than when there was a room behind the door.
  longest=Math.max(longest,y.at-t);assert(y.at-t<3.15,who+' '+season+': the film took '+(y.at-t).toFixed(2));
  assert(y.inside.includes(w.lead()),who+' himself is not inside: '+JSON.stringify(local(w.lead())));
  if(who==='girl')assert(y.inside.includes(w.dog),'Lili stayed outside '+local(w.dog).u.toFixed(2));
  y.door.release();y.run(.1);fine(y,'after the film')
}
// ---- Winter does not live here. Led by the game he comes along to the mat, sits down beside it, says one
// «мяу» and stays. The film is as long as without him. Nobody runs through him or shuts him in.
{
  const [a,b]=['with','without'].map(()=>({n:0,sum:0}));let sat=0,said=0,all=0;
  for(const season of ['summer','winter'])for(const who of ['girl','dog'])for(let n=0;n<14;n++){
    const from=[.6+random()*1.5,random()*1.6-.8],beside=[from[0]+.4+random()*1.4,random()*2.4-1.2],times=[];
    for(const led of [true,false]){
      const y=alone(who,season),{w}=y;y.run(.4);if(led)w.tom.come();y.put(w.lead(),...Object.values(spot(...from)));if(led)y.put(w.cat,...Object.values(spot(...beside)));y.run(.1);
      const t=y.t;let near=9;y.each=()=>{if(y.door.phase()==='in'&&led){assert(local(w.cat).u>.3,'Winter goes in with '+who+' '+local(w.cat).u.toFixed(2));if(y.t-t>.9)for(const q of [w.girl,w.dog])near=Math.min(near,gap(q,w.cat))}};
      y.door.enter();assert(y.until(5,()=>y.went));times.push(y.at-t);assert(y.at-t<3.15,'with Winter it took '+(y.at-t).toFixed(2));
      if(!led)continue;
      all++;assert(!y.inside.includes(w.cat));assert(gap(w.cat,spot(.95,.82))<.12,'he is not at the mat '+gap(w.cat,spot(.95,.82)).toFixed(2));if(w.cat.quiet&&w.cat.quiet.sit>.5)sat++;said+=y.log.filter(([k,d])=>k==='game'&&d.what==='mew').length;assert(near>.3,'somebody runs through him '+near.toFixed(2));
      // The film is over: he is as free as ever, on his four paws.
      y.door.release();y.run(1);assert(!w.cat.quiet&&!y.door.has(w.cat),'he goes on sitting');fine(y,'Winter at the mat')
    }
    a.sum+=times[0];b.sum+=times[1]
  }
  assert(sat===all&&said===all,'he sat '+sat+' and said '+said+' of '+all);assert(Math.abs(a.sum-b.sum)<all*.12,'the film waits for him: '+(a.sum/all).toFixed(2)+' and '+(b.sum/all).toFixed(2))
}
// ---- Out again: he still sits there, gets up when they come, and never comes out of the door. If he is
// played himself, or somebody has him, or friends are in the yard, there is no cat at the mat.
for(const season of ['summer','winter'])for(const who of ['girl','dog'])for(const push of [0,1]){
  const y=alone(who,season),{w}=y;if(who==='dog')w.swap('dog');y.door.appear(true);const seat=spot(.95,.82);
  assert(w.tom.out&&gap(w.cat,seat)<.01,'nobody waits at the door');let least=9,sits=false,up=0,near=9;
  y.each=()=>{least=Math.min(least,local(w.cat).u);if(w.cat.quiet&&w.cat.quiet.sit>.6)sits=true;else if(sits&&!up)up=y.t;for(const q of [w.girl,w.dog])if(y.door.phase()==='out')near=Math.min(near,gap(q,w.cat))};
  y.run(5,()=>push?{x:1,z:.15}:null);assert(sits&&up&&up<2.6,'he does not get up: '+up);assert(least>.6,'he comes out of the door '+least);assert(near>.3,'they run into him '+near.toFixed(2));assert(!w.cat.quiet&&!y.door.has(w.cat));assert.equal(y.log.filter(([k,d])=>k==='game'&&d.what==='mew').length,1);fine(y,'the welcome');
  y.run(6,()=>push?{x:1,z:0}:null);assert(gap(w.cat,w.lead())<4.5,'he stays behind '+gap(w.cat,w.lead()).toFixed(1));fine(y,'after the welcome')
}
{
  const y=alone('cat');y.door.appear(true);assert(local(y.w.cat).u<-1,'I am he, and he sits outside');y.run(4);fine(y,'I am Winter');
  // On Lili's back he is not carried in: down first, then to the mat.
  for(let n=0;n<6;n++){
    const r=alone('dog');r.run(.4);r.w.tom.come();r.put(r.w.dog,...Object.values(spot(1.5+n*.25,.3)));r.put(r.w.cat,r.w.dog.x+.5,r.w.dog.z+.3);r.run(.1);assert(r.w.play('guest',r.w.tom.mount));assert(r.until(4,()=>r.w.tom.on&&!r.w.busy()),'he does not get on');
    const t=r.t;r.each=()=>assert(r.w.tom.on&&!r.door.phase()||local(r.w.cat).u>.3,'Lili carries him in');r.door.enter();assert(r.until(5,()=>r.went)&&r.at-t<3.15);r.run(.2);assert(!r.w.tom.on&&gap(r.w.cat,spot(.95,.82))<.6&&r.w.cat.y<.1,'he is not at the mat '+gap(r.w.cat,spot(.95,.82)).toFixed(2));r.each=null;r.door.release();r.run(1);fine(r,'off her back')
  }
  // Stopped at every moment, in and out: he stands on the ground and no pose is left on him.
  for(let t=.1;t<3;t+=.21)for(const way of ['in','out']){const s=alone('girl');s.run(.3);if(way==='in'){s.w.tom.come();s.put(s.w.girl,...Object.values(spot(1,0)));s.put(s.w.cat,...Object.values(spot(1.9,-.7)));s.door.enter()}else s.door.appear(true);s.run(t);if(random()<.5)s.w.stop();else s.w.swap('cat');s.run(1.2);if(!s.door.phase()){assert(!s.w.cat.quiet,'a pose is left');fine(s,'Winter, '+way+' broken off at '+t.toFixed(2))}}
  // Two in the yard: one goes home and Winter with nobody to lead him now belongs to the other one.
  const f=post({}),g=f.join('girl','Т'),d=f.join('dog','Л');for(const p of [g,d])p.walk.games.find('door').hooks({leave(){},home(){},say(){}});f.run(1.5);
  g.walk.tom.come();f.run(1);assert(d.walk.tom.out);g.walk.stop();for(const p of [g,d])p.walk.over=false;Object.assign(g.walk.girl,spot(1.2,0));Object.assign(g.walk.cat,spot(1.8,.6));f.run(.2);assert(g.walk.games.find('door').enter());f.run(1.6);
  assert(gap(g.walk.cat,spot(.95,.82))<.2&&gap(d.walk.cat,g.walk.cat)<.3,'on the other screen he sits elsewhere');g.walk.games.find('door').release();f.leave(g);f.run(4);
  assert(d.walk.tom.out&&d.crew.mine('cat')&&nav.valid(d.walk.cat.x,d.walk.cat.z,.17),'Winter is lost');
  // Both go home together: whoever goes in last has him then, and he goes on sitting there.
  for(const lag of [.12,.5]){
    const f=post({lag:[.03,lag]}),g=f.join('girl','Т'),d=f.join('dog','Л'),doors=[g,d].map(p=>p.walk.games.find('door')),seat=spot(.95,.82);let went=0,far=0,sits=0;
    f.run(1.5);g.walk.tom.come();f.run(1);[g,d].forEach((p,i)=>{p.walk.stop();doors[i].hooks({leave(){},home(){went++;doors[i].release();f.leave(p)},say(){}})});
    Object.assign(g.walk.girl,spot(1.2,0));Object.assign(g.walk.cat,spot(1.8,.6));Object.assign(d.walk.dog,spot(2.4,-.3));f.run(.2);assert(doors[0].enter());f.run(1.1);assert(doors[1].enter());
    f.each=()=>{if(went===1&&f.players.includes(d)&&d.crew.mine('cat')&&doors[1].phase()==='in'){far=Math.max(far,gap(d.walk.cat,seat));if(d.walk.cat.quiet&&d.walk.cat.quiet.sit>.5)sits++}};f.run(6);assert.equal(went,2);assert(far<.4,'he runs after her against the wall '+far.toFixed(2));assert(sits>6,'he does not sit for the second one '+sits)
  }
  const e=f.join('girl','Т');e.walk.games.find('door').hooks({});f.run(.5);e.walk.games.find('door').appear(true);assert(!e.walk.games.find('door').has(e.walk.cat),'a second Winter at the mat while a friend has him')
}
// ---- A second press makes it shorter
for(const who of ['girl','dog','cat']){
  const y=alone(who,'winter');y.run(.4);y.put(y.w.lead(),...Object.values(spot(1.2,.2)));y.door.enter();y.run(.2);
  const o=y.w.action();assert.equal(o.id,'leave');assert(y.w.use());assert(y.until(1,()=>y.went),'the second press did nothing');assert(y.at<1.3,'not shorter: '+y.at)
}
// ---- From anywhere: he runs there by himself and goes in, nothing is asked
{
  const at=[[2,2],[10,8],[-3,20],[front.waymarks[0].x+1,front.waymarks[0].z-1],[front.waymarks[1].x+1,front.waymarks[1].z+1],[-20,-14],[14,-6]];
  for(const who of ['girl','dog','cat'])for(const [x,z] of at){
    if(!nav.valid(x,z,.3))continue;
    const y=alone(who);y.run(.3);y.put(y.w.lead(),x,z);y.run(.3);
    assert(y.door.go(),'not from '+x+' '+z);assert(y.trail,'no trail');assert(y.door.going());assert.equal(y.w.wish().id,'home');
    assert(y.until(75,()=>y.went),who+' never came home from '+x+' '+z+', now '+y.w.lead().x.toFixed(1)+' '+y.w.lead().z.toFixed(1));assert.equal(y.went,1);y.door.release();fine(y,'home from afar')
  }
  // The stick calls it off.
  const y=alone('girl');y.run(.3);y.put(y.w.girl,2,2);y.door.go();y.run(1);assert(y.door.going());y.run(.3,()=>({x:1,z:0}));assert(!y.door.going(),'steering does not call it off');y.run(9);assert.equal(y.went,0)
}
// ---- Right through the open door, on purpose; along the wall nobody is drawn in
for(const who of ['girl','dog','cat']){
  const y=alone(who),b=y.w.lead();y.run(.3);y.put(b,...Object.values(spot(3.2,0)));y.run(.2);
  assert(y.until(4,()=>y.door.phase()==='in',()=>({x:-1,z:0})),who+' does not get through');assert(y.until(4,()=>y.went));
  const q=alone(who);q.run(.3);q.put(q.w.lead(),...Object.values(spot(.5,1.2)));
  for(let k=0;k<6;k++)q.run(1.2,()=>({x:-.45,z:k%2?1:-1}));assert.equal(q.went,0,who+' was drawn in from the side')
}
// ---- Turning round at the last moment: then not
{
  const y=alone('girl');y.run(.3);y.put(y.w.girl,...Object.values(spot(2,0)));y.door.enter();y.run(.45);
  y.run(.6,()=>({x:1,z:0}));assert.equal(y.door.phase(),'','the stick does not call the film off');y.run(3);assert.equal(y.went,0);fine(y,'turned round')
}
// ---- Out again
for(const season of ['summer','winter'])for(const who of ['girl','dog','cat'])for(const push of [0,1])for(const party of [0,1]){
  const y=alone(who,season),{w}=y,b=w.lead();if(party&&who!=='cat')w.tom.come&&w.tom.come();
  y.door.appear();assert(local(b).u<-1);let first=0;
  y.each=()=>{if(!first&&local(b).u>.4)first=y.t};
  y.run(.45);y.run(2.6,()=>push?{x:1,z:0}:null);
  assert.equal(y.door.phase(),'');assert(first&&first<2,who+' came out late: '+first);fine(y,'out');
  if(push)assert(local(b).u>2.2,'the stick did nothing: '+local(b).u.toFixed(2));
  y.run(7);assert(y.door.open()<.02,who+': it stays open after coming out '+y.door.open());assert.equal(y.went,0)
}
// ---- Nobody ends the film: after four seconds all stand in the yard again
for(const who of ['girl','dog','cat']){
  const y=alone(who);let called=0;y.door.hooks({leave(){y.door.enter()},home(){called++}});y.run(.3);y.put(y.w.lead(),...Object.values(spot(1,0)));y.door.enter();y.run(6);
  assert.equal(called,1);assert.equal(y.door.phase(),'');fine(y,'the held-up film');
  const q=alone(who);q.door.hooks({});q.run(.3);q.put(q.w.lead(),...Object.values(spot(1,0)));q.door.enter();q.run(6);assert.equal(q.door.phase(),'');fine(q,'no way in');
  // Stopped at every moment.
  for(let t=.1;t<2.4;t+=.23){const s=alone(who,'winter');s.run(.3);s.put(s.w.lead(),...Object.values(spot(1,0)));s.door.enter();s.run(t);s.w.stop();assert.equal(s.door.phase(),'');fine(s,'stopped at '+t.toFixed(2));const o=alone(who);o.door.appear();o.run(t);o.w.stop();fine(o,'stopped on the way out at '+t.toFixed(2));o.run(1);fine(o,'a second later')}
  for(let t=.1;t<2.4;t+=.23)for(const next of ['girl','dog','cat']){if(next===who)continue;const s=alone(who);s.run(.3);s.put(s.w.lead(),...Object.values(spot(1,0)));s.door.enter();s.run(t);s.w.swap(next);s.run(5);if(!s.went)fine(s,'a portrait at '+t.toFixed(2))}
}
// ---- The light has begun and somebody touches a portrait: nobody will come home behind it, so
// it is taken away at once and does not lie over the picture. Not when the way home has begun.
for(const who of ['girl','dog','cat'])for(const next of ['girl','dog','cat']){
  if(next===who)continue;
  for(let late=.03;late<.4;late+=.09){
    const y=alone(who),said=what=>y.log.filter(([n,d])=>n==='game'&&d.what===what).length;y.run(.3);y.put(y.w.lead(),...Object.values(spot(1,0)));y.door.enter();
    assert(y.until(4,()=>said('light')),who+': no light');y.run(late);const went=y.went;
    y.w.swap(next);y.run(.2);assert.equal(y.door.phase(),'');assert.equal(said('dark'),went?0:1,who+' to '+next+' after '+late.toFixed(2)+': the light stays over the picture');
    y.run(3);assert.equal(y.went,went)
  }
}
// ---- Where a finger counts: all of the sign, the door down to its foot, the whole signpost
{
  const y=alone('girl');y.run(.3);y.put(y.w.girl,-5,-10);
  const all=y.door.things(),hit=(p,h,m,far)=>all.some(q=>Math.hypot(q.x-p.x,q.z-p.z,q.y-h)<m&&(!far||q.r>=36));
  for(let v=-1.3;v<=1.3;v+=.1)assert(hit(spot(1.28,v),3.02,.42),'the sign does nothing at '+v.toFixed(1));
  assert(hit(spot(1.28,-.86),3.5,.3),'the little house does nothing');for(let h=.15;h<2;h+=.1)assert(hit(spot(-.4,0),h,.42),'the door does nothing at '+h.toFixed(2));
  for(const {x,z,to} of front.waymarks){const n=Math.hypot(...to);for(let a=-.3;a<1.05;a+=.1)assert(hit({x:x+to[0]/n*a,z:z+to[1]/n*a},1.56,.42),'the board does nothing at '+a.toFixed(1));assert(hit({x,z},2.3,.3),'the bird house does nothing')}
  for(const q of all){y.w.stop();y.put(y.w.girl,-5,-10);q.tap();assert(y.door.going(),'a touch without an answer')}
}
// ---- The leash lies on the step and on the mat, wherever the two of them stand
{
  const rope=overSill(makeRope());
  for(const [a,b] of [[1.6,-.2],[.47,-2.2],[.9,.2],[2.2,-1]])for(const v of [-.6,0,.5]){
    const hand=Object.assign(spot(a,v),{y:.62}),neck=Object.assign(spot(b,.1),{y:sill+.34});rope.reset(hand,neck,2.4,.03);
    for(let i=0;i<60;i++)rope.step(1/60,hand,neck,2.4,.03);
    for(const p of rope.points.slice(1,-1)){const u=local(p).u;assert(p.y>=(u<.41?sill:Math.abs(local(p).v)<.7&&u<1.05?.036:.018)+.008,'the leash is torn by the step at '+u.toFixed(2)+' '+p.y.toFixed(3))}
  }
}
// ---- The yellow button has something better to offer than the way home
{
  const y=alone('dog');y.run(.3);const o=y.w.action();assert(o===null||o.id!=='leave'||gap(y.w.dog,knob)<2.6);
  for(const who of ['girl','dog']){const q=alone(who);q.run(8.6);q.put(q.w.lead(),...Object.values(spot(2.2,.2)));q.w.lead().heading=Math.atan2(knob.x-q.w.lead().x,knob.z-q.w.lead().z);q.put(who==='girl'?q.w.dog:q.w.girl,...Object.values(spot(2.3,.95)));q.run(.05);const a=q.w.action();assert(a,'nothing at all');q.log.push(a.id)}
}
// ---- Thumbs: every quarter of a second, now and then, only steering, nothing, all sorts
let films=0,homes=0;
for(const who of ['girl','dog','cat'])for(const [every,stick] of [[.25,0],[1,0],[2.5,.4],[5,.6],[0,1],[0,0],[-1,.5]]){
  const y=alone(who,random()<.5?'winter':'summer'),{w}=y;let next=0,dir=null,turn=0,last='';
  y.door.hooks({leave(){if(!y.door.enter())y.home()},home(){homes++;y.door.release();y.door.appear()},say(){}});y.home=()=>{homes++;w.stop()};
  y.run(.3);y.put(w.lead(),...Object.values(spot(1.6,.4)));
  y.each=()=>{const p=y.door.phase();if(p&&p!==last)films++;last=p;
    if(p!==''&&y.door.busy())assert(local(w.lead()).u>hall.back+.3,'through the wall with the lift');
    if(every&&y.t>next){next=y.t+(every>0?every:random()*3);const r=random();if(r<.5)w.use();else if(r<.62)y.door.go();else if(r<.7)w.hop();else if(r<.76)w.games.tap&&w.games.tap();else if(r<.82){const o=w.antics.offer();if(o)w.antics.use()}else if(r<.86)w.swap(['girl','dog','cat'][Math.floor(random()*3)])}
    if(y.t>turn){turn=y.t+.4+random()*2;const a=random()*6.3;dir=random()<stick?{x:random()<.4?-1:Math.cos(a),z:Math.sin(a)*(random()<.4?.1:1)}:null}
    // A mat is a good place to test a door.
    if(random()<.002&&!w.busy()&&!w.games.busy())y.put(w.lead(),...Object.values(spot(1.6,.4)))};
  y.run(105,()=>dir);w.stop();y.run(1.5);fine(y,who+' thumbs '+every)
}
assert(films>150&&homes>40,'hardly anything happened: '+films+' '+homes);
// ---- One to four children, a good line and a bad one. Whoever goes in leaves the yard for the
// others, whom he led comes out again by himself, whom somebody else plays is never taken along.
let visits=0;
for(const lag of [[.03,.12],[.3,1.4]])for(const crowd of [['girl'],['girl','dog'],['dog','cat'],['girl','dog','cat'],['girl','dog','cat','red']])for(const season of ['summer','winter']){
  const y=post({lag,season}),out=[];
  const enter=(hero)=>{
    const p=y.join(hero,hero.toUpperCase()),d=p.walk.games.find('door');p.door=d;
    d.hooks({leave(){d.enter()},say(){},home(){
      visits++;p.took=[p.walk.girl,p.walk.dog,p.walk.cat].filter(b=>d.has(b));for(const b of p.took)assert(b===p.walk.lead()||p.walk.alone(b),'took somebody away');
      d.release();out.push([p.hero,y.t+2+random()*3]);y.leave(p)}});return p
  };
  const watch=()=>{for(const p of y.players)for(const b of [p.walk.girl,p.walk.dog])if((b===p.walk.lead()||p.walk.alone(b))&&!p.walk.games.busy()&&!p.door.has(b)&&!p.walk.busy())
    {b.bad=nav.valid(b.x,b.z,.17)?0:(b.bad||0)+1;assert(b.bad<75,'left in the wall: '+p.hero+' '+b.x.toFixed(2)+' '+b.z.toFixed(2))}};
  y.each=watch;
  for(const h of crowd){const p=enter(h);p.door.appear();y.run(.6)}
  for(let n=0;n<26;n++){
    y.run(.5+random()*1.6,p=>p.dir);
    for(const p of y.players.slice()){const r=random();p.dir=r<.3?{x:random()*2-1,z:random()*2-1}:null;if(r>.55)p.door.go();else if(r>.48)p.walk.use();else if(r>.44)p.walk.stop()}
    for(let i=out.length;i--;)if(out[i][1]<y.t){enter(out.splice(i,1)[0][0]).door.appear()}
  }
  for(const p of y.players){p.dir=null;p.walk.stop()}y.run(6);
  for(const p of y.players)for(const b of [p.walk.girl,p.walk.dog])if(b===p.walk.lead()||p.walk.alone(b))assert(nav.valid(b.x,b.z,.17),p.hero+': at the end in the wall '+b.x.toFixed(2)+' '+b.z.toFixed(2))
}
assert(visits>60,'too few visits '+visits);
// ---- At the screen of a friend nobody blinks away: whom the game has led beside him while her
// player was at home goes in a puff, and only when she is not to be seen any more she stands
// behind the door, which opens in time.
let puffs=0;
for(const lag of [[.03,.12],[.3,1.4]])for(const [stays,goes] of [['dog','girl'],['girl','dog'],['red','girl'],['dog','cat']])for(const [x,z] of [[-8,-10],[4,6],[-10.4,-10.9]]){
  const y=post({lag}),b=y.join(stays,'B');b.walk.games.find('door').hooks({});y.run(1.5);
  let a=y.join(goes,'A');a.walk.games.find('door').hooks({});y.run(2.5);
  const seen=b.crew.body(goes);y.leave(a);y.run(6);Object.assign(b.walk.lead(),{x,z,way:[],goal:null});if(b.walk.cat===b.walk.lead())b.walk.tom.out=true;
  if(goes!=='cat')Object.assign(seen,{x:x+.7,z:z+.5,way:[],goal:null});y.run(1);
  const shown=goes!=='cat'||b.walk.tom.out,vanished=b.log.filter(q=>q[0]==='vanish'&&q[1].hero===goes).length;let last=null,far=0,through=0;
  // On a bad line a running dog makes up for a late message with one long step: in 2400 runs with other
  // dice 2.8 m at most, 4 of them above 2.5. On a good line it is never more than .25.
  const step=lag[1]>1?3:1.2;
  y.each=()=>{
    const q={x:seen.x,z:seen.z,gone:seen.gone||0};
    if(last&&gap(q,last)>step&&shown){far++;assert(last.gone>.6,goes+' blinks away before the eyes of '+stays+', gone '+last.gone.toFixed(2)+', '+gap(q,last).toFixed(1)+' m')}
    const {u,v}=local(seen);if(u>-.8&&u<-.6&&Math.abs(v)<.5&&!q.gone)through=Math.max(through,1-b.walk.games.find('door').open());last=q};
  a=y.join(goes,'A');a.walk.games.find('door').hooks({});a.walk.games.find('door').appear();y.run(5);y.each=null;
  if(shown){assert(far===1||!far&&lag[1]>1,'no jump at all? '+far);assert.equal(b.log.filter(q=>q[0]==='vanish'&&q[1].hero===goes).length,vanished+1);puffs++}
  assert(through<.45,'she comes through the closed door '+through.toFixed(2));
  assert(!seen.gone&&!seen.next&&gap(seen,a.walk.lead())<1.2,'she is not where her player is');assert(local(seen).u>1,'she did not come out')
}
assert(puffs>17,'too few '+puffs);
// ---- All four go out in the same second: each has a place of his own before the door.
for(const crowd of [['girl','dog','cat','red'],['cat','red'],['girl','cat'],['dog','red']]){
  const y=post({lag:[.03,.12]});
  for(const h of crowd){const p=y.join(h,h);p.walk.games.find('door').hooks({})}
  for(const p of y.players)p.walk.games.find('door').appear();y.run(5);
  for(const p of y.players)for(const q of y.players)if(p!==q){const d=gap(p.walk.lead(),q.walk.lead());assert(d>.6,p.hero+' stands in '+q.hero+' before the door, '+d.toFixed(2)+' m')}
}
console.log('PASS · the door: every way in and out, '+films+' films under thumbs, '+visits+' visits of one to four children, the way in at most '+longest.toFixed(2)+' s')
