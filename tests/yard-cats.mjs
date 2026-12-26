// Two cats, two tempers, without a screen: the ninja and the hooligan, alone, as free friends and with other
// players on a slow post, broken off at any moment, and while somebody else begins another game.
import assert from 'node:assert/strict';
import {post,nav,gap,random,reseed} from './yard-post.mjs';
import {table,wall,crown,felled,films,lasts,pose,temper,most,catsMedals} from '../src/yard/play/cats.js';
import {manners} from '../src/yard/hunt.js';
import {plain} from '../src/yard/antics.js';
import {floorY} from '../src/yard/layout.js';
import {man} from '../src/yard/snowman.js';
const heroes=['girl','dog','cat','red'];
const cats=p=>p.walk.games.find('cats'),T=p=>cats(p).T,body=(p,h)=>p.crew.body?p.crew.body(h):null;
const bodyOf=(w,h)=>h==='girl'?w.girl:h==='dog'?w.dog:h===(w.skin==='red'?'red':'cat')?w.cat:w.mate;
const said=(p,what)=>p.log.filter(([n,d])=>n==='game'&&d.game==='cats'&&d.what===what).length,medal=(p,id)=>p.log.some(([n,d])=>n==='game'&&d.what==='medal'&&d.id===id);
const put=(p,h,x,z,heading=0)=>Object.assign(bodyOf(p.walk,h),{x,z,y:floorY,floor:floorY,heading,way:[],goal:null,pace:0});
// Other games may shine there as well: what counts is that mine is on the list.
const press=(p,id)=>{const o=cats(p).offers(p.walk.lead()).find(q=>q.id===id);assert(o,'there is no '+id+' here');if(o.tap)o.tap();else p.walk.play('guest',o.scene)};
const until=(yard,done,limit,why,input)=>{let t=0;while(!done()){yard.run(1/30,input);assert((t+=1/30)<limit,'too long: '+why)}return t};
const to=(p,h,q)=>{const a=bodyOf(p.walk,h),d=gap(a,q)||1;return {x:(q.x-a.x)/d,z:(q.z-a.z)/d}};
function sane(yard,why){
  for(const p of yard.players){
    for(const h of heroes){const a=bodyOf(p.walk,h);if(!a)continue;for(const k of ['x','y','z','heading','pace'])assert(Number.isFinite(a[k]),h+' '+k+' '+why);if(a.fun)for(const k in a.fun)assert(!(k in plain)||Number.isFinite(a.fun[k]),h+' fun.'+k+' '+why);
      if(a.ghost!==undefined)assert(a.ghost>=0&&a.ghost<=1);assert(a.y<2.6,h+' is too high '+why)}
    const t=T(p);assert(t.left>=0&&t.left<=most&&(!t.run||t.run.left>=0));const s=cats(p).view();if(s)assert([s.x,s.z,s.yaw,s.far,s.y,s.high].every(Number.isFinite),'the lens '+why)
  }
}
const parts=[];const part=(name,f)=>parts.push([name,f]);

part('films',()=>{
  for(const n of films.slice(1)){assert(lasts[n]>0,n);for(const h of heroes)for(let t=0;t<lasts[n]+.2;t+=.05){const f=Object.assign({},plain);pose(n,f,t,h);for(const k in f){assert(k in plain,n+' has an unknown word '+k);assert(Number.isFinite(f[k]),n+' '+k)}}}
  assert.equal(new Set(catsMedals.map(m=>m.id)).size,3);
  assert.equal(felled({x:wall.x,z:wall.z-2,h:0,v:4.5}).filter(Boolean).length,6,'straight and fast: all of them');
  assert(felled({x:wall.x+.45,z:wall.z-2,h:0,v:2.5}).filter(Boolean).length<6,'at the edge: some');
  assert(!felled({x:wall.x+2,z:wall.z-2,h:0,v:4}).some(Boolean),'past it: none');
  assert(manners.cat.notice<1&&manners.red.notice>1&&manners.cat.cross>manners.red.cross&&manners.red.drag>1,'two hunters');
  assert(temper.cat.wary<1&&temper.red.wary>1)
});
for(const season of ['winter','summer'])part('Winter alone '+season,()=>{
  reseed(5);const y=post({season}),p=y.join('cat','Аня'),w=p.walk;y.run(1);
  // He does not move a whisker.
  put(p,'cat',-5,-14);put(p,'dog',-3.4,-14.4);put(p,'girl',-3.4,-13.4);y.run(3.4);assert(T(p).ghost.cat>.95,'a shadow');assert(w.cat.r<.3,'pigeons do not see him');
  y.run(.5,()=>({x:1,z:0}));assert(T(p).ghost.cat<.3,'he moves and is there');assert(w.cat.r>.5&&w.cat.r<1);
  // «Бу!»
  y.run(.4);press(p,'cats-boo');let jumped=false,thin=0;until(y,()=>{jumped=jumped||w.dog.y>.1;thin=Math.max(thin,T(p).ghost.cat);return !w.busy()},8,'boo');assert(jumped&&thin>.9&&said(p,'boo')===1,'she hops '+[jumped,thin]);sane(y,'after boo');
  // The plate: creep while she looks away.
  put(p,'cat',table.x+4.6,table.z+1.6);put(p,'dog',table.x+3,table.z+2);until(y,()=>T(p).guard,20,'Lili takes the watch');
  until(y,()=>T(p).guard&&T(p).guard.mode==='look',9,'she looks');y.run(.9,q=>to(q,'cat',table));assert(said(p,'spotted')>=1,'she has seen him run');y.run(2.4);
  until(y,()=>cats(p).offers(w.cat).some(q=>q.id==='cats-grab'),40,'he gets there',q=>{const g=T(q).guard;return g&&g.mode==='away'&&g.t<g.len-.3?to(q,'cat',table):null});
  press(p,'cats-grab');until(y,()=>!w.busy(),9,'the theft');assert.equal(T(p).left,most-1);assert(medal(p,'cats-shadow'));y.run(1);assert(w.cat.y<.1,'down again');sane(y,'after the theft');
  // Up on the wall and not one of them falls.
  T(p).left=0;put(p,'cat',wall.x+1.3,wall.z+.4);y.run(.2);w.hop();until(y,()=>cats(p).top(),3,'on the top');assert(!T(p).hit);y.run(1);assert(Math.abs(w.cat.y-crown)<.03);y.run(1.4,()=>({x:1,z:0}));assert(w.cat.y<.1&&!T(p).hit);
  // Off a real wall, twice.
  let q=null;for(const b of nav.blocks)if(!q&&b.h>2&&b.x1-b.x0>3&&nav.valid(b.x1+.35,(b.z0+b.z1)/2,.2)&&nav.valid(b.x1+2,(b.z0+b.z1)/2,.4))q={x:b.x1+.35,z:(b.z0+b.z1)/2};
  if(!q)for(const b of nav.blocks)if(!q&&b.h>2)for(const [x,z] of [[b.x0-.35,(b.z0+b.z1)/2],[(b.x0+b.x1)/2,b.z1+.35],[(b.x0+b.x1)/2,b.z0-.35]])if(!q&&nav.valid(x,z,.2))q={x,z};
  assert(q,'no wall');put(p,'cat',q.x,q.z);y.run(.1);assert(w.hop());y.run(.36);const low=w.cat.y;assert(w.hop(),'once more, off the wall');let high=0;for(let i=0;i<40;i++){y.run(1/30);high=Math.max(high,w.cat.y)}assert(high>low+.35,'higher: '+low+' '+high);y.run(1);assert(w.cat.y<.1&&!w.cat.tumble);sane(y,'after the wall')
});
for(const season of ['winter','summer'])part('Ryzhik alone '+season,()=>{
  reseed(9);const y=post({season}),p=y.join('red','Папа'),w=p.walk;y.run(1);
  // On his belly through the little wall.
  put(p,'dog',-4,-14);put(p,'girl',-4.8,-13.6);put(p,'red',wall.x,wall.z-4.2);y.run(.9,()=>({x:0,z:1}));assert(w.cat.top>1,'he gets faster');press(p,'cats-flop');y.run(1.6);assert.equal(T(p).hit&&T(p).hit.n,6,'all of them');assert(medal(p,'cats-strike'));sane(y,'after the bang');
  y.run(12);assert(!T(p).hit,'they stand again');assert(!w.cat.flop||w.cat.flop<.05);
  // The whole string, and he runs in circles.
  let ate=0,got=0;
  for(let go=0;go<6;go++){
    T(p).left=most;put(p,'red',table.x+1.3,table.z+1);put(p,'dog',table.x+5,table.z+4);y.run(9);T(p).left=most;put(p,'red',table.x+1.3,table.z+1);y.run(.3);press(p,'cats-grab');until(y,()=>T(p).run,4,'he has them');assert(T(p).run.left===most);
    let a=random()*6;until(y,()=>!T(p).run,60,'the chase',()=>{const c=w.cat,d=w.dog,far=gap(c,d);if(go%2&&far>2.6)return null;let best=null,s=-9;for(let i=0;i<12;i++){const h=i*Math.PI/6,q={x:c.x+Math.sin(h)*1.2,z:c.z+Math.cos(h)*1.2};if(!nav.valid(q.x,q.z,.3)||Math.hypot(q.x+4,q.z+16)>9)continue;const v=gap(q,d)-.1*Math.abs(i*Math.PI/6-a);if(v>s){s=v;best=h}}if(best===null)return null;a=best;return {x:Math.sin(best),z:Math.cos(best)}});
    if(said(p,'win')>ate)ate++;else got++;y.run(4);sane(y,'after a chase');assert(!T(p).snack&&!T(p).run)
  }
  // While he runs there is one thing to press, and a finger on the ground does not end it.
  T(p).left=most;put(p,'red',table.x+1.3,table.z+1);put(p,'dog',table.x+7,table.z+5);y.run(9);T(p).left=most;put(p,'red',table.x+1.3,table.z+1);y.run(.3);press(p,'cats-grab');until(y,()=>T(p).run,4,'he has them');
  assert(w.games.busy()&&/^cats-/.test(w.action().id));assert(w.games.tap({x:-6,z:-14},()=>99)&&T(p).run);y.run(.5);assert(w.cat.pace>1||!T(p).run,'he runs there');until(y,()=>!T(p).run,60,'the end');y.run(4);assert(!w.games.busy());
  console.log('   ate them '+ate+' times, was caught '+got+' times');assert(ate&&medal(p,'cats-thief'));
  // «МЯУ!»
  put(p,'red',-5,-15);put(p,'girl',-4,-14);put(p,'dog',-6,-14);y.run(6);cats(p).called('red');let up=0;for(let i=0;i<20;i++){y.run(1/30);up=Math.max(up,w.dog.y)}assert(up>.1,'she hops');
  // He teases her.
  y.run(9);put(p,'red',-5,-15);put(p,'dog',-6.6,-15);y.run(.2);const o=cats(p).offers(w.cat).find(q=>q.id==='cats-boo');assert(o,'«Бу!»');w.play('guest',o.scene);until(y,()=>T(p).run,6,'he pulls her tail');until(y,()=>!T(p).run,14,'and she runs after him');y.run(5);sane(y,'after teasing')
});
// The big snowman stands too fast for him, but his head goes for a flight, on the screen of a friend as well.
part('the head of the big snowman',()=>{
  reseed(9);const y=post({season:'winter',lag:[.05,.2]}),p=y.join('red','Папа'),q=y.join('girl','Соня');y.run(.6);for(const b of [0,1,2,3,4,5,6])p.keep.add('snowman',b);y.run(1);
  const snow=z=>z.walk.games.find('snowman');assert(snow(q).made('up'),'the friend has no snowman');put(q,'girl',man.x+5,man.z+5);put(p,'dog',man.x+4,man.z+5);put(p,'red',man.x,man.z+4.4,Math.PI);
  until(y,()=>cats(p).offers(p.walk.cat).some(o=>o.id==='cats-flop'&&o.at===man),3,'no button at the snowman',z=>z===p?{x:0,z:-1}:null);press(p,'cats-flop');
  let high=0,his=0;for(let t=0;t<2;t+=1/30){y.run(1/30);high=Math.max(high,snow(p).mood.leap);his=Math.max(his,snow(q).mood.leap)}
  assert(high>.4&&his>.4,'his head stays where it is '+high.toFixed(2)+' '+his.toFixed(2));y.run(4);assert(!snow(p).mood.leap&&!snow(p).mood.spin&&snow(p).made('hat'));sane(y,'after the snowman')
});
part('free friends',()=>{
  // Whoever has been played last goes on walking there, with his own head.
  for(const who of ['cat','red']){
    reseed(who==='cat'?3:4);const y=post({season:'winter'}),p=y.join(who,'Аня');y.run(1);y.move(p,'girl');const w=p.walk;y.run(1);
    const c=()=>bodyOf(w,who);if(w.skin!==(who==='red'?'red':'cat')||!w.tom.out)w.tom.come();const real=w.skin==='red'?'red':'cat';
    for(const [x,z] of [[-5,-15],[table.x+3,table.z+3]]){put(p,'girl',x,z);put(p,'dog',x+1.2,z+.4);put(p,real,x-1,z-1);T(p).left=most;let did=false;
      for(let i=0;i<60&&!did;i++){cats(p).hurry();y.run(.5);did=T(p).run||said(p,'boo')||said(p,'float')||said(p,'tug')}assert(did,real+' has no ideas at '+x);until(y,()=>!T(p).run&&!w.aide.busy('cats'),70,'he comes back');y.run(3);sane(y,'friend');p.log.length=0}
    console.log('   '+who+' became the girl, free: '+real)
  }
});
part('four players',()=>{
  reseed(21);const y=post({season:'winter',lag:[.05,.4]}),g=y.join('girl','Соня'),d=y.join('dog','Папа',3),c=y.join('cat','Аня',-2),r=y.join('red','Гость',7);y.run(2);
  put(g,'girl',-4,-14);put(d,'dog',-6,-15);put(c,'cat',-7.4,-15);put(r,'red',table.x+1.2,table.z+1);y.run(1);
  // Winter frightens a Lili who has a player of her own.
  press(c,'cats-boo');let up=0;for(let i=0;i<90;i++){y.run(1/30);up=Math.max(up,d.walk.dog.y)}assert(up>.1,'she hops on her own screen');for(const p of [g,d,r])assert(said(p,'boo'),p.hero+' has seen it');y.run(2);
  assert(!c.walk.busy(),'free again');
  // Ryzhik steals, everybody sees it, she catches him by hand.
  put(d,'dog',table.x+6,table.z+3);put(r,'red',table.x+1.2,table.z+1);y.run(.6);press(r,'cats-grab');y.run(2);for(const p of y.players)assert(T(p).run&&T(p).run.h==='red'&&!T(p).left,p.hero+' does not see the string');
  assert.equal(d.walk.wish().id,'cats-catch','Lili is told');until(y,()=>!T(r).run,20,'she has him',p=>p===d?to(d,'dog',bodyOf(d.walk,'red')):null);y.run(1);for(const p of y.players)assert(!T(p).run&&said(p,'caught')===1,p.hero+' '+said(p,'caught'));y.run(4);sane(y,'share');
  // The wall falls the same on every screen, and he bangs into it.
  put(r,'red',wall.x+.1,wall.z-4);y.run(.4);y.run(.9,p=>p===r?{x:0,z:1}:null);assert(r.walk.hop());y.run(2);const n=T(r).hit.n;for(const p of y.players)assert(T(p).hit&&T(p).hit.n===n,p.hero+' sees another heap');
  // His player vanishes in the middle of it. The sausages are back after a while.
  y.run(30);put(r,'red',table.x+1.2,table.z+1);y.run(1);if(!T(r).left)for(const p of y.players)T(p).left=most;press(r,'cats-grab');y.run(1.6);assert(T(d).run);y.players.splice(y.players.indexOf(r),1);y.run(14);for(const p of y.players)assert(!T(p).run,p.hero+' still waits for him');y.run(26);for(const p of y.players)assert.equal(T(p).left,most);sane(y,'gone')
});
part('another game',()=>{
  // In the middle of everything somebody calls all of them into a round.
  reseed(33);const y=post({season:'winter'}),r=y.join('red','Папа'),d=y.join('dog','Соня');y.run(1);const names=r.walk.games.rounds.cards.map(q=>q.name);
  for(const at of [.3,1.4,3]){
    put(r,'red',table.x+1.2,table.z+1);put(d,'dog',table.x+5,table.z+3);for(const p of y.players)T(p).left=most;y.run(.4);const o=cats(r).offers(r.walk.cat).find(q=>q.id==='cats-grab');assert(o);r.walk.play('guest',o.scene);y.run(at);
    const name=names[Math.floor(random()*names.length)];d.walk.games.rounds.start(name);y.run(2);r.walk.games.rounds.join();y.run(3);if(r.walk.games.only())assert(!T(r).run,'he runs on in the middle of '+name);sane(y,name);
    d.walk.stop();r.walk.stop();if(d.walk.games.rounds.quit)for(const p of y.players)p.walk.games.rounds.quit();y.run(20)
  }
  // Stopped at any moment nothing of it stays.
  for(let i=0;i<14;i++){const z=post({season:'summer'}),c=z.join(i%2?'red':'cat','Аня');z.run(.6);put(c,c.hero,table.x+1.2,table.z+1);z.run(.2);const o=cats(c).offers(c.walk.cat).find(q=>q.id==='cats-grab');assert(o);c.walk.play('guest',o.scene);z.run(.15+i*.27);c.walk.stop();z.run(1.4);const b=c.walk.cat;assert(!c.walk.busy()&&!T(c).run&&!b.tumble&&(b.flop||0)<.05&&b.y<.1&&!cats(c).view(),'stopped at '+i+' '+[b.y,b.flop,b.tumble])}
});
const only=process.env.PART;
for(const [name,f] of parts)if(!only||name.includes(only)){const t=Date.now();f();console.log('ok '+name+' '+((Date.now()-t)/1000).toFixed(1)+' s')}
