// «Снеговик без носа» (snowman.js) without pictures: thumbs of all kinds, every interruption,
// one to four players and a bad line. The snowman always gets done, and nobody hangs in the air.
import assert from 'node:assert/strict';
import {post,nav,random,gap} from './yard-post.mjs';
import {makeWalk} from '../src/yard/walk.js';
import {makeFriends} from '../src/yard/friends.js';
import {makeWinterPlay} from '../src/yard/winter-play.js';
import {makeKadjarPlay} from '../src/yard/kadjar-play.js';
import {makeSeesaw} from '../src/yard/seesaw.js';
import {makeAntics,yardPlace,lonely} from '../src/yard/antics.js';
import {makeGames} from '../src/yard/games.js';
import {makeKeep} from '../src/yard/keep.js';
import {makeSnowman,man,steps,story,face,family,full,park} from '../src/yard/snowman.js';

const only=process.argv[2]||'',part=(name,f)=>{if(!only||name.startsWith(only))f()};
const has=(k,n)=>k.has('snowman',steps[n]),bits=(...n)=>n.reduce((s,k)=>s|1<<steps[k],0);
const all=bits('base','second','up','eyes','arms','hat','nose','done');
// ---- One child at home
function alone(who='girl',marks=0,season='winter'){
  const log=[],keep=makeKeep({read:()=>({snowman:marks})}),emit=(n,d)=>log.push([n==='game'?'snow-'+d.what:n,d]),w=makeWalk({nav,season,random,emit});w.nav=nav;w.log=log;
  w.guests=makeFriends({walk:w,nav,random,emit});w.car=makeKadjarPlay({walk:w,nav,season,random,emit});w.tom=makeWinterPlay({walk:w,nav,season,random,emit});w.see=makeSeesaw({walk:w,nav,random,emit});
  w.antics=makeAntics(yardPlace({random,walk:w,crew:lonely(w),nav,emit,winter:season==='winter'}));
  w.games=makeGames({walk:w,nav,season,random,keep,emit,games:[['snowman',makeSnowman]]});
  if(who!=='girl')w.swap(who);
  const g=w.games.find('snowman').core,y=y0={w,g,keep,log,t:0,
    put(x,z){const a=w.lead();Object.assign(a,{x,z,way:[],goal:null});if(who!=='dog'&&who!=='girl')return;const b=who==='girl'?w.dog:w.girl;Object.assign(b,{x:x-.6,z:z+.7,way:[],goal:null})},
    run(s,x=0,z=0,dt=1/30){for(let n=Math.round(s/dt);n-->0;){y.t+=dt;const was=bodies(w).map(a=>[a,a.x,a.z]);w.tick(dt,{x,z});sound(w,g,dt,was)}}};
  return y
}
const bodies=w=>[w.girl,w.dog].concat(w.tom&&w.tom.out?[w.cat]:[],w.mate&&w.mate.out?[w.mate]:[]);
let worst=0,y0={};
// What must be true after every step.
function sound(w,g,dt,was,strict=true){
  for(const a of bodies(w)){
    assert(Number.isFinite(a.x+a.z+a.y+a.heading+a.pace),'not a number');
    if(a.fun)for(const k in a.fun)assert(a.fun[k]===null||typeof a.fun[k]!=='number'||Number.isFinite(a.fun[k]),'fun.'+k);
    const cat=a===w.cat||a===w.mate,up=cat&&(g.cats[a===w.cat?w.skin:w.skin==='cat'?'red':'cat']);
    if(up||a.perch||w.away(a)||cat&&(w.tom.arc||w.tom.on))continue;
    // Nobody inside him: soft, but solid.
    if(strict&&g.made('base')&&a.y<.6&&!w.busy())assert(gap(a,man)>.4,'inside the snowman '+gap(a,man).toFixed(2)+' '+(a===w.girl?'girl':a===w.dog?'dog':'cat')+' at '+a.x.toFixed(2)+' '+a.z.toFixed(2)+' '+(y0.why||'')+' '+(w.log||[]).slice(-5).map(l=>l[0])+' '+(g.film&&g.film.id));
    for(const [q,x,z] of was||[])if(q===a&&!w.car.out()&&gap(a,man)<5){const v=Math.hypot(a.x-x,a.z-z)/dt;worst=Math.max(worst,v);assert(v<8,'a leap of '+v.toFixed(1)+' m/s '+(a===w.girl?'girl':a===w.dog?'dog':'cat')+' '+(g.film&&g.film.id+' '+g.film.t)+' '+JSON.stringify(g.balls.map(b=>b.by))+' '+(w.log||[]).slice(-5).map(l=>l[0])+' from '+x.toFixed(2)+' '+z.toFixed(2)+' to '+a.x.toFixed(2)+' '+a.z.toFixed(2)+' '+(w.busy()?'busy':'')+(y0.why||''))}
  }
}
const quiet=(w,g)=>{
  // Everybody on the ground in a free place, nothing of the game left on him.
  for(const a of bodies(w)){
    if(a===w.cat&&(w.tom.on||w.tom.den||w.tom.arc||gap(a,man)>6)||a.perch)continue;
    assert(a.y<.1||a.air||a===w.cat&&Math.abs(a.y-a.floor)<.02,'hangs in the air '+a.y.toFixed(2)+' '+(a===w.girl?'girl':a===w.dog?'dog':a===w.cat?'cat':'mate')+' at '+a.x.toFixed(2)+' '+a.z.toFixed(2)+' floor '+a.floor+' '+(y0.log||[]).slice(-6).map(l=>l[0]));assert(a.y>.1||nav.valid(a.x,a.z,.1),'stuck at '+a.x.toFixed(2)+' '+a.z.toFixed(2));assert(!a.tumble,'head over heels')
  }
  assert(!g.film&&g.balls.every(q=>!q.by)&&!g.cats.cat&&!g.cats.red,'something goes on')
};
const steer=(w,o)=>{const a=w.lead(),x=o.x-a.x,z=o.z-a.z,l=Math.hypot(x,z);return l<.5?[0,0]:[x/l,z/l]};

// ---- 1. The tables of the films hold together
part('films',()=>{
  for(const id in story){
    const S=story[id];assert(S.T>1&&S.T<10,id);let last=0;for(const [t,n] of S.cues){assert(t>=last&&t<S.T&&n,id+' '+n);last=t}
    for(const h of ['girl','dog'])for(let t=0;t<=S.T;t+=.02)for(const x of [0,1,2,3]){
      const f={};for(const k of ['right','left','hx','hy','hz','tongue','mouth','wide','shut','lean','sit','laugh','puff','aim','rear','hands','hh','hd','squash','droop','neck','wag','kneel','turnaway'])f[k]=0;
      S.act(h,t,f,x);for(const k in f)if(typeof f[k]==='number')assert(Number.isFinite(f[k])&&Math.abs(f[k])<9,id+' '+h+' '+k+' '+f[k]);
      for(const k of ['right','left','aim','sit','kneel','rear'])assert(f[k]>-.01&&f[k]<1.01,id+' '+h+' '+k+' '+f[k]+' at '+t);
      if(S.way){const o={};S.way(h,t,o);if(o.s!==undefined){assert(Number.isFinite(o.s+o.f+o.ls+o.lf));assert(Math.hypot(o.s,o.f)>man.base+.13,id+' '+h+' walks through him at '+t.toFixed(2)+': '+Math.hypot(o.s,o.f).toFixed(2))}}
    }
  }
  // Free ground for all of them, and nobody's way goes through him.
  assert(nav.valid(man.x,man.z,.8)&&nav.valid(park.x,park.z,.5));for(const k in family)assert(nav.valid(family[k].at.x,family[k].at.z,.3));
  console.log('films: '+Object.keys(story).length)
});
// ---- 2. Only in winter
part('season',()=>{const y=alone('girl',0,'summer');y.w.games.all.forEach(g=>assert(!g.offers&&!g.tick));y.w.tick(.03,{x:0,z:0})});

// ---- 3. Thumbs
function play(y,every,o={}){
  const {w}=y,limit=o.limit||420;let next=0,d=[0,0],changed=0;const start=y.t;
  while(y.t-start<limit&&!(o.until||(()=>has(y.keep,'done')))()){
    if(y.t>=next){next=y.t+every;if(every&&w.action())w.use()}
    if(o.steer==='wish'){const q=w.wish();d=q&&!y.g.film&&(/^snow/.test(q.id)||w.bag||w.treasure)?steer(w,q.at):w.who==='cat'&&gap(w.cat,man)>3?steer(w,man):[0,0]}
    else if(o.steer==='wild'&&y.t>changed){changed=y.t+.3+random()*2;d=random()<.25?[0,0]:[random()*2-1,random()*2-1]}
    y.run(1/15,d[0],d[1])
  }
  return y.t-start
}
part('thumbs',()=>{
  const line=[];
  for(const who of ['girl','dog','cat'])for(const every of [.25,1,2.5,5]){
    const y=alone(who);if(who!=='cat')y.put(-5.4,-11.2);const t=play(y,every,{steer:'wish'});
    assert(has(y.keep,'done'),who+' with a thumb every '+every+' s: only '+y.keep.get('snowman').toString(2)+' '+y.g.stage);
    if(who==='girl'&&every>=1)assert(t>45&&t<200,'a round of '+t.toFixed(0)+' s');line.push(who+' '+every+': '+t.toFixed(0)+' s');
    y.run(4);const names=y.log.map(l=>l[0]);for(const n of ['snow-plop','snow-poke','snow-crunch','snow-stolen','snow-snap','snow-kiss','snow-photo'])assert(names.includes(n),who+' '+every+' never saw '+n);
    y.w.stop();y.run(1.5);
  }
  console.log(line.join(', '))
});
part('lazy',()=>{
  // Presses, but never steers: once she stands near it she still gets one.
  for(const every of [.25,1,2.5,5]){const y=alone('girl');y.put(-5,-11.4);play(y,every);assert(has(y.keep,'done'),'without steering, '+every+': '+y.g.stage)}
  // One press, and then only looks: he comes about by himself.
  {const y=alone('girl');y.put(-5,-11.4);y.run(1);assert(/Лепить/.test(y.w.action().label));y.w.use();const t=play(y,0,{limit:400});assert(has(y.keep,'done'),'looking on: '+y.g.stage);console.log('one press and patience: '+t.toFixed(0)+' s')}
  // Nothing at all: nothing begins, nobody is taken anywhere.
  for(const who of ['girl','dog','cat']){const y=alone(who);y.run(60);assert.equal(y.keep.get('snowman'),0);assert(!y.log.some(l=>/^snow-/.test(l[0])));quiet(y.w,y.g)}
  // Only steers: the walk is as it was.
  for(const who of ['girl','dog','cat']){const y=alone(who);play(y,0,{steer:'wild',limit:120,until:()=>false});y.run(3);assert.equal(y.keep.get('snowman'),0)}
  // Steers wildly and presses wildly: whatever comes of it, everything works afterwards.
  let done=0;for(let i=0;i<14;i++){const y=alone(['girl','dog','cat'][i%3]);if(i%2&&i%3!==2)y.put(-4.8,-11.4);play(y,[.25,.6,1.4][i%3],{steer:'wild',limit:220});done+=has(y.keep,'done');y.w.stop();y.run(2);quiet(y.w,y.g)}
  console.log('wild thumbs: '+done+' of 14 got their snowman')
});
// ---- 4. An answer within .15 s to every press while the game has the button
part('answer',()=>{
  const y=alone('girl');y.put(-5,-11.4);y.run(1);let presses=0;
  while(!has(y.keep,'done')&&y.t<400){
    const q=y.w.wish(),d=q&&!y.g.film&&/^snow/.test(q.id)?steer(y.w,q.at):[0,0];y.run(.3+random()*.8,...d);
    const o=y.w.action();if(!o||!/^snow/.test(o.id))continue;const n=y.log.length;y.w.use();presses++;y.run(.14);
    assert(y.log.slice(n).some(l=>/^snow-|sound/.test(l[0])),'no answer to «'+o.label+'» in '+y.g.stage)
  }
  assert(has(y.keep,'done'));
  // On Lili's back the cat gets down first.
  {const c=alone('cat');c.run(1);c.w.tom.on=true;assert.equal(c.w.games.offers(c.w.cat).length,0,'a button for a riding cat')}
  // The arrow and a finger on the ground are answered as well.
  const z=alone('girl');z.put(-5,-11.4);z.run(1);z.w.use();z.run(2);let n=z.log.length;assert(z.w.games.tap({x:-3,z:-10.2}));z.run(1);assert(z.g.balls[0].moved>.4,'the finger does not lead the ball');n=z.log.length;assert(z.w.games.tap(null));assert(z.log.length>n);n=z.log.length;assert(z.w.hop());assert(z.log.length>n&&!z.g.balls[0].by);
  console.log('answers: '+presses+' presses')
});
// ---- 5. At any moment something else
part('break',()=>{
  let n=0;const ways={stop:y=>y.w.stop(),dog:y=>y.w.swap('dog'),cat:y=>y.w.swap('cat'),home:y=>{y.w.stop()},prank:y=>{y.w.antics.use()},steer:y=>y.run(3,-1,.2),hop:y=>y.w.hop(),car:y=>{y.w.stop();Object.assign(y.w.girl,{x:-13,z:4,way:[]});y.run(1);y.w.use()}};
  for(const who of ['girl','dog','cat'])for(const name in ways)for(let i=0;i<14;i++){
    const y=alone(who);if(who!=='cat')y.put(-5.2,-11.3);const at=2+i*7.3+random()*4;play(y,1.1,{steer:'wish',limit:at});
    const kept=y.keep.get('snowman');y.why=who+' '+name+' at '+at.toFixed(1);ways[name](y);n++;y.run(.1);
    if(name==='stop'||name==='home'){quiet(y.w,y.g);for(const a of bodies(y.w))assert(!a.fun||a.fun.k<=1)}
    y.run(4);assert.equal(y.keep.get('snowman')&kept,kept,'a step is lost');
    if(name==='stop')for(const a of [y.w.girl,y.w.dog])assert(!a.fun||y.g.stolen||y.g.awake,'a face stays');
    // And on it goes.
    if(i%5===0){if(name==='car'){y.w.stop();if(y.w.car.riding())continue;y.put(-5.2,-11.3)}y.w.stop();const t=play(y,1,{steer:'wish'});assert(has(y.keep,'done'),who+' after '+name+' at '+at.toFixed(0)+': '+y.g.stage+' '+y.keep.get('snowman').toString(2)+' '+(y.w.car.riding()?'in the car':''))}
  }
  console.log('broken off '+n+' times')
});
// ---- 6. Later walks: the bird, the little ones, a new carrot
part('later',()=>{
  const y=alone('girl',all);assert(y.g.old);y.put(-5,-11.4);y.run(1);assert.equal(y.g.stage,'lili');play(y,1.2,{steer:'wish',until:()=>has(y.keep,'lili')});assert(has(y.keep,'lili'));y.run(8);assert.equal(y.g.stage,'','one a walk is enough');
  // Whoever wants to may bring him another carrot, and somebody eats it again.
  Object.assign(y.w.girl,{x:-4.3,z:-11.6,way:[]});y.w.stop();y.run(13);const o=y.w.games.offers(y.w.girl).find(o=>/Морковка/.test(o.label));assert(o,'no new carrot');o.tap();const n=y.log.length;play(y,1.3,{steer:'wish',until:()=>y.log.slice(n).some(l=>l[0]==='snow-photo'),limit:90});
  const seen=y.log.slice(n).map(l=>l[0]);for(const k of ['snow-squeak','snow-stolen','snow-snap','snow-photo'])assert(seen.includes(k),'again: no '+k);
  const z=alone('girl',all|bits('lili'));z.put(-5,-11.4);z.run(1);assert.equal(z.g.stage,'puss');play(z,1.2,{steer:'wish',until:()=>has(z.keep,'puss')});assert(has(z.keep,'puss'))
});
// ---- 7. Cats
part('cats',()=>{
  const y=alone('cat');Object.assign(y.w.cat,{x:-4.6,z:-12.6,y:.018,way:[],goal:null});Object.assign(y.w.girl,{x:-5,z:-10.7,way:[]});y.run(1);assert(/Лепить/.test(y.w.action().label),y.w.action().label);y.w.use();
  let rides=0,flips=0;for(let t=0;t<200&&!has(y.keep,'up');t+=.5){const o=y.w.action(),q=y.g.balls.find(q=>q.by&&q.r>.22);if(o&&/Прыг/.test(o.label)){y.w.use();rides++}else if(o&&/Ап/.test(o.label)&&random()<.3){y.w.use();flips++}const d=q&&!y.g.cats.cat?steer(y.w,q):y.g.cats.cat?[random()*2-1,random()*2-1]:[0,0];y.run(.5,...d)}
  assert(rides>0&&flips>0,'no circus');assert(has(y.keep,'up'),y.g.stage);
  play(y,1,{steer:'wish'});assert(has(y.keep,'done'));y.w.stop();Object.assign(y.w.cat,{x:-4.4,z:-11.5,y:.018,way:[],goal:null});y.run(1.5);
  const o=y.w.games.offers(y.w.cat).find(o=>/макушку/.test(o.label));assert(o,'not on his hat');o.tap();y.run(1.2);assert(y.w.cat.y>1.2,'the cat is at '+y.w.cat.y);assert(y.g.mood.slip>.7,'the hat does not slip');
  y.w.hop();y.run(1);quiet(y.w,y.g);y.run(1);assert(y.g.mood.slip<.05);
  // He presses from afar, and on his way a scene begins that is not his: he gets up there all the same.
  let met=0;for(let n=0;n<90&&met<2;n++){
    const z=alone('cat',bits('base','second','up','eyes','arms','hat'));Object.assign(z.w.cat,{x:-4.6,z:-12.6,y:.018,way:[],goal:null});Object.assign(z.w.girl,{x:-5,z:-10.7,way:[]});Object.assign(z.w.dog,{x:-4.4,z:-10.2,way:[]});
    for(let t=0;t<60&&!has(z.keep,'nose');t+=.1){const o=z.w.action();if(o&&!/Охота|Ещё/.test(o.label)&&random()<.2)z.w.use();z.run(.1)}
    Object.assign(z.w.cat,{x:man.x+.4,z:man.z+2.7,way:[],goal:null});z.run(random()*14);
    let o=null;for(let k=0;k<200&&!(o&&/макушку/.test(o.label));k++){z.run(.1);o=z.w.action()}
    assert(o&&/макушку/.test(o.label),'no way on to his hat');z.w.use();let film='',up=false;
    for(let t=0;t<3&&!up;t+=1/30){z.run(1/30);const c=z.g.cats.cat;up=!!(c&&c.on===2&&c.up);if(z.g.film&&!up)film=z.g.film.id}
    assert(up,'the press for his hat is lost in «'+film+'»');if(film)met++
  }
  assert(met>1,'no scene began on his way: '+met)
});

// ---- 8. Together
const four=['girl','dog','cat','red'];
function party(who,lag,marks){const y=post({season:'winter',...(lag?{lag}:{})}),ps=who.map((h,i)=>y.join(h,h,i*5));if(marks)ps[0].keep.add('snowman',0);y.run(1.2);return [y,ps]}
const G=p=>p.walk.games.find('snowman').core;
function brain(p,o){
  // A child: presses now and then, goes where the bubble points, sometimes somewhere else.
  // It has come for the snowman: the sledge and the rounds for everybody are always on offer too, and those two would play nothing else.
  p.next=p.next||0;p.dir=p.dir||null;const w=p.walk;
  if(o.t>p.next){p.next=o.t+(o.every||1)*(.6+random()*.8);const a=w.action();if(a&&!/^(shut|hide|sleigh-go|seek-call|worm-go|statue-go|potato-go|marks-start|kids-tag|round-join)$/.test(a.id))w.use();const q=w.wish(),l=w.lead();p.dir=random()<(o.wild||.15)?{x:random()*2-1,z:random()*2-1}:q&&(/^snow/.test(q.id)||w.bag||w.treasure)&&gap(q.at,l)>.6&&!G(p).film?'wish':w.who==='cat'&&gap(l,man)>3?'man':null}
  if(p.dir==='wish'){const q=w.wish(),l=w.lead();if(!q||gap(q.at,l)<.6)return null;const d=gap(q.at,l);return {x:(q.at.x-l.x)/d,z:(q.at.z-l.z)/d}}
  if(p.dir==='man'){const l=w.lead(),d=gap(l,man);return d<1.6?null:{x:(man.x-l.x)/d,z:(man.z-l.z)/d}}
  return p.dir
}
function together(who,o={}){
  const [y,ps]=party(who,o.lag);let t=0;
  // Not all of them stand at the door.
  while(t<(o.limit||420)&&!ps.every(p=>has(p.keep,'done'))){y.run(.5,p=>brain(p,Object.assign({t:y.t},o)));t+=.5;for(const p of ps)sound(p.walk,G(p),1,null,false);o.each&&o.each(y,ps,t)}
  for(const p of ps)assert(has(p.keep,'done'),who+' '+p.hero+' at '+G(p).stage+' '+p.keep.get('snowman').toString(2)+' film '+(G(p).film&&G(p).film.id+' '+G(p).film.t)+' | '+ps.map(q=>{const w=q.walk,l=w.lead();return q.hero+' at '+l.x.toFixed(1)+' '+l.z.toFixed(1)+' bag '+w.bag+' treasure '+!!w.treasure+' carry '+!!w.dog.carry+' busy '+w.busy()+' over '+w.over+' act '+(w.action()&&w.action().label)+' wish '+(w.wish()&&w.wish().id)}).join('; '));
  y.run(3);for(const p of ps)assert.equal(p.keep.get('snowman')&255,255);
  return t
}
part('together',()=>{
  const line=[];for(const who of [['girl'],['dog'],['cat'],['red'],['girl','dog'],['girl','cat'],['dog','cat'],['cat','red'],['girl','dog','cat'],four])line.push(who.join('+')+' '+together(who)+' s');
  console.log(line.join(', '))
});
part('bad',()=>{const line=[];for(const who of [['girl','dog'],['dog','red'],four])for(const lag of [[.3,1.4],[.05,2.6]])line.push(who.join('+')+' '+together(who,{lag,limit:520})+' s');console.log('bad line: '+line.join(', '))});
part('seen',()=>{
  // Every screen sees the same film over the same bodies, and the ball where its hero is.
  // The other screen is a message late or ahead: what it has shown within the last half second counts too.
  // Four times: Lili's player presses his own button, steers away or plays with her meanwhile, and the film goes on.
  for(let round=0;round<4;round++){
  const seen={},late={},[y,ps]=party(['girl','dog']);let far=0,t=0;
  while(t<300&&!ps.every(p=>has(p.keep,'done'))){y.run(.25,p=>brain(p,{t:y.t,every:1,wild:.05}));t+=.25;const a=G(ps[0]),b=G(ps[1]);if(b.film)late[b.film.id]=t;if(a.film&&a.film.t>.6)(seen[a.film.id]=seen[a.film.id]||[0,0])[t-late[a.film.id]<=.5?0:1]++;for(let k=0;k<2;k++)if(a.balls[k].by&&a.balls[k].by===b.balls[k].by)far=Math.max(far,gap(a.balls[k],b.balls[k]))}
  assert(Object.keys(seen).length>=6,Object.keys(seen).join());for(const k in seen)assert(seen[k][0]>=seen[k][1]*3,k+' only on one screen '+seen[k]);assert(far<1.2,'balls '+far);
  console.log('the same film on both: '+Object.keys(seen).map(k=>k+' '+seen[k].join('/')).join(', ')+'; ball at most '+far.toFixed(2)+' m apart')
  }
});
part('come',()=>{
  // One leaves in the middle, another one comes, seats change hands. What is done stays, he gets done.
  for(let i=0;i<10;i++){
    const [y,ps]=party([['girl','dog'],['girl','cat'],['dog','cat'],four][i%4]);let left=null;
    for(let t=0;t<440&&!ps.every(p=>has(p.keep,'done'));t+=.5){
      y.run(.5,p=>brain(p,{t:y.t}));
      if(t===8+i*6){const p=ps.pop();left=p.hero;y.leave(p)}
      if(t===22+i*6){const was=ps[0].keep.get('snowman'),q=y.join(left,'neu');ps.push(q);y.run(3);assert.equal(q.keep.get('snowman')&was,was,'the new one does not know what is done');if(!has(q.keep,'up'))for(let k=0;k<2;k++)if(G(ps[0]).balls[k].by&&G(ps[0]).balls[k].r>.15)assert(G(q).balls[k].r>.1,'the new one sees no ball')}
      if(t===40+i*4&&ps.length<4){const free=four.filter(h=>!ps.some(p=>p.hero===h));if(free.length)y.move(ps[0],free[0])}
    }
    for(const p of ps)assert(has(p.keep,'done'),i+': '+p.hero+' at '+G(p).stage)
  }
});
// ---- 9. What four testers have found
const button=(p,re)=>p.walk.games.offers(p.walk.lead()).find(o=>re.test(o.label)),at=(p,x,z)=>Object.assign(p.walk.lead(),{x,z,way:[],goal:null});
part('one',()=>{
  // Two cats press for the same ball, in the same second or one after the other: never two bodies in one place.
  // The second one pushes with his shoulder or has the other ball, and the ball is quicker for it.
  let shoved=0,least=9;
  for(let n=0;n<12;n++){
    const [y,ps]=party(['girl','cat','red'],n%3===2?[.3,1.4]:null),[girl,cat,red]=ps;at(girl,-4.9,-11.4);at(cat,-3.4,-10.2);at(red,-3.2,-10.4);y.run(.6);
    const start=button(girl,/Лепить/);assert(start);start.tap();const way=()=>({x:Math.sin(y.t*.9),z:Math.cos(y.t*.9)});
    for(let t=0;t<12&&!G(girl).balls.some(q=>q.by&&q.r>.25);t+=.25)y.run(.25,p=>p===girl?way():null);
    const q=G(girl).balls.find(q=>q.by&&q.r>.21);assert(q,'no ball to jump on');
    at(cat,q.x+.9,q.z+.3);at(red,q.x+.8,q.z-.5);cat.walk.lead().y=red.walk.lead().y=.018;y.run(.2,p=>p===girl?way():null);
    const a=button(cat,/Прыг на шар/),b=button(red,/Прыг на шар/);if(!a||!b)continue;
    // Every fourth time his finger still means the old button, a second and a half late.
    a.tap();if(n%2)y.run(n%4===3?1.5:.4,p=>p===girl?way():null);(n%4===1&&button(red,/Прыг на шар|Толкай/)||b).tap();y.run(n%3===2?3:1.3,p=>p===girl?way():null);
    // The push itself is over as soon as the ball is big enough: it counts whenever it was there.
    const pushed=new Set();
    for(let t=0;t<3;t+=.1){
      y.run(.1,p=>p===girl?way():null);
      for(const p of [cat,red])if(p.walk.action()&&/Толкай/.test(p.walk.action().label))pushed.add(p.hero);
      for(const p of ps){const c=p.crew.body('cat'),r=p.crew.body('red');if(p===girl&&!(c.out&&r.out))continue;const d=Math.hypot(c.x-r.x,c.z-r.z,(c.y-r.y)*.8);least=Math.min(least,d);assert(d>.24,'two cats in one place on the screen of '+p.hero+', '+d.toFixed(2)+' m, run '+n)}
      const up=['cat','red'].filter(h=>G(girl).cats[h]&&G(girl).cats[h].on<2&&!G(girl).cats[h].down).map(h=>G(girl).cats[h].on);assert(new Set(up).size===up.length,'two cats on one ball')
    }
    shoved+=pushed.size
  }
  assert(shoved>3,'nobody pushes: '+shoved);
  // His hat has room for one as well.
  for(let n=0;n<4;n++){
    const [y,ps]=party(['cat','red']);for(const p of ps)p.keep.add('snowman',0);for(let k=0;k<8;k++)ps[0].keep.add('snowman',k);y.run(1);at(ps[0],-4.2,-11.2);at(ps[1],-4.1,-12.4);y.run(.5);
    const a=button(ps[0],/макушку/),b=button(ps[1],/макушку/);assert(a&&b,'no way on to his hat');a.tap();if(n%2)y.run(.1);b.tap();y.run(2.5);
    for(const p of ps)assert(['cat','red'].filter(h=>G(p).cats[h]&&G(p).cats[h].on===2&&!G(p).cats[h].down).length===1,'on his hat at '+p.hero)
  }
  console.log('two cats and one ball: never nearer than '+least.toFixed(2)+' m, '+shoved+' times a shoulder')
});
part('gone',()=>{
  // The girl's player shuts the page while she lifts the head: he stays as he is seen, and it goes on.
  for(const cut of [.6,1.6,2.6,3.6,4.6]){
    const [y,ps]=party(['girl','dog','cat']),[girl,dog]=ps;girl.keep.add('snowman',0);girl.keep.add('snowman',1);at(girl,-4.6,-11.4);at(dog,-4.5,-10.1);y.run(1);
    const o=button(girl,/Поднять/);assert(o);o.tap();for(let t=0;t<6&&!(G(dog).film&&G(dog).film.t>cut);t+=.1)y.run(.1);assert(G(dog).film&&G(dog).film.id==='lift');
    // Her place is kept for a while, as the server does it.
    const shown=G(dog).film.t;y.players.splice(y.players.indexOf(girl),1);y.run(6.5);y.seats[0]=null;for(const p of y.players)p.crew.sit(y.seats);y.run(2);
    assert(has(dog.keep,'up'),'he falls to pieces again, '+shown.toFixed(1)+' s into the film');
    for(let t=0;t<300&&!has(dog.keep,'done');t+=.5)y.run(.5,p=>brain(p,{t:y.t}));assert(has(dog.keep,'done'),'without the girl: '+G(dog).stage)
  }
});
part('wait',()=>{
  // It is a friend's turn: his face on a button of its own; a press calls him; after six seconds it goes on by itself.
  const turns=[[['girl','dog'],8-1,'girl','dog',/Хрум/,'lili-icon'],[['girl','dog'],2,'dog','girl',/Поднять/,'girl-icon'],[['girl','cat'],5,'cat','girl',/Шапка|Ведёр/,'girl-icon']];
  for(const [who,upto,waits,turn,his,icon] of turns){
    const [y,ps]=party(who),A=ps.find(p=>p.hero===waits),B=ps.find(p=>p.hero===turn);
    for(let k=0;k<upto;k++)A.keep.add('snowman',k);at(ps[0],-4.6,-11.6);at(ps[1],-4.4,-10.2);y.run(1);
    let o=A.walk.action();assert(o&&o.id==='snow-wait'&&o.face===icon,waits+' does not see that he waits: '+(o&&o.id+' '+o.label+' '+o.face));assert(his.test((B.walk.action()||{}).label),turn+' has '+(B.walk.action()||{}).label);
    const n=B.log.length;A.walk.use();y.run(.6);assert(B.log.slice(n).some(l=>l[0]==='game'&&l[1].what==='called'),'nobody hears the call');assert(B.walk.action().hop>1,'his button does not hop');
    y.run(8);assert(ps.some(p=>G(p).film||p.log.some(l=>l[0]==='game'&&/crunch|heave|plop|stolen/.test(l[1].what))),waits+' waits for ever: '+G(A).stage)
  }
  // While a film runs the button has the picture of its step, not of nothing.
  const y=alone('girl',bits('base','second','up'));y.put(-4.6,-11.4);y.run(1);y.w.use();y.run(1.5);assert(y.g.film);assert.equal(y.w.action().label,'Давай!');assert.equal(y.w.action().icon,'snow-eyes')
});
part('led',()=>{
  // While he is being dressed the cats stay with the others: the bubble shows his hat, not the shed.
  for(const cat of ['cat','red']){
    const [y,ps]=party(['girl','dog',cat]),p=ps[2],q=p.walk;for(let k=0;k<3;k++)ps[0].keep.add('snowman',k);at(ps[0],-4.6,-11.6);at(ps[1],-4.4,-10.2);at(p,-1.6,-12);y.run(1);
    let away=0,all=0,top=0;
    for(let t=0;t<60&&!has(p.keep,'nose');t+=.25){y.run(.25,k=>k===p?null:brain(k,{t:y.t,wild:0,every:1}));const o=q.wish();if(!o||o.id!=='snowman')away++;all++}
    assert(has(p.keep,'nose'));assert(away<all*.1,'the bubble leads '+cat+' away '+away+' of '+all);
    y.run(1);let o=q.wish();assert(o&&o.icon==='snow-top','no way on to his hat: '+(o&&o.icon));
    for(let t=0;t<14&&!(G(p).cats[cat]);t+=.25){const b=button(p,/макушку/),l=q.lead(),w=q.wish();if(b){b.tap();y.run(1);top=1}else y.run(.25,k=>k===p&&w&&gap(w.at,l)>.4?{x:(w.at.x-l.x)/gap(w.at,l),z:(w.at.z-l.z)/gap(w.at,l)}:null)}
    assert(top,cat+' does not come on to his hat')
  }
});
part('lens',()=>{
  // Wherever a cat stands behind him: the lens goes round, he need not turn to glass, and the cat is in the picture.
  const y=alone('cat',bits('base','second','up','eyes','arms','hat','nose','done')),c=y.w.cat,G0=y.w.games.find('snowman');let round=0;
  for(let k=0;k<12;k++){
    const u=k/12*Math.PI*2,e={x:man.x-Math.sin(u)*3.2,z:man.z-Math.cos(u)*3.2,y:1.4};Object.assign(c,{x:man.x+Math.sin(u)*1.1,z:man.z+Math.cos(u)*1.1,y:.018,way:[],goal:null});if(!nav.valid(c.x,c.z,.2))continue;
    y.w.lens=e;y.run(.3);const s=G0.view();assert(s&&s.own,'the lens looks through him from '+k);
    y.run(1.6);const v=G0.view()||s,x=v.x-Math.sin(v.yaw)*v.far,z=v.z+Math.cos(v.yaw)*v.far,l=gap({x,z},c),f=Math.max(0,Math.min(1,((man.x-x)*(c.x-x)+(man.z-z)*(c.z-z))/(l*l)));
    assert(Math.hypot(x+(c.x-x)*f-man.x,z+(c.z-z)*f-man.z)>.45,'still behind him, '+k);round++
  }
  assert(round>8,'only '+round+' places')
});
part('lost',()=>{
  // Messages come twice, late or not at all: nonsense is ignored, nothing hangs.
  const y=alone('girl');y.put(-5,-11.4);y.run(1);
  for(let i=0;i<4000;i++){y.g.hear(four[i%4],...Array.from({length:Math.floor(random()*8)},()=>Math.floor(random()*18)-2));if(i%4===0)y.run(1/15)}
  y.run(14);y.w.stop();y.run(1);quiet(y.w,y.g);play(y,1,{steer:'wish'});assert(has(y.keep,'done'))
});
console.log('fastest '+worst.toFixed(1)+' m/s');
console.log('PASS · a snowman for every thumb, alone and together, broken off at any moment, on a bad line')
