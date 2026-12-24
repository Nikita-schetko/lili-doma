// «Кто пищит?»: the kitten behind the shed. The whole quest is played by thumbs of every
// kind, alone and with others, cut off at every moment, on a good line and on a bad one.
import assert from 'node:assert/strict';
import {post,nav,random,gap,body} from './yard-post.mjs';
import {makeWalk} from '../src/yard/walk.js';
import {makeFriends} from '../src/yard/friends.js';
import {makeWinterPlay} from '../src/yard/winter-play.js';
import {makeHunt} from '../src/yard/hunt.js';
import {makeAntics,yardPlace,lonely,plain} from '../src/yard/antics.js';
import {makeGames} from '../src/yard/games.js';
import {makeKeep} from '../src/yard/keep.js';
import {makeKitten,nest,laps,pause} from '../src/yard/kitten.js';
import {scenes,lengths} from '../src/yard/kitten-films.js';
import {floorY,eastern} from '../src/yard/layout.js';
import {props} from '../src/yard/front.js';

const dt=1/60,kitten=w=>w.games.find('kitten'),games=[['kitten',makeKitten]];
function alone(who='cat',season='summer',bits=0){
  const log=[],emit=(n,d)=>log.push(n==='game'?d.what:n),w=makeWalk({nav,season,random,emit});w.nav=nav;w.log=log;
  w.guests=makeFriends({walk:w,nav,random,emit});w.tom=makeWinterPlay({walk:w,nav,season,random,emit});w.hunt=makeHunt({walk:w,nav,season,random,emit});
  w.antics=makeAntics(yardPlace({random,walk:w,crew:lonely(w),nav,emit,winter:season==='winter'}));
  w.keep=makeKeep({read:()=>({kitten:bits})});w.games=makeGames({walk:w,nav,season,random,keep:w.keep,emit,games});
  if(who!=='girl')w.swap(who);
  // The tip of his tail, as kitten-parts.js would find it.
  w.step=(push={x:0,z:0})=>{const K=kitten(w),b=K.boss()&&K.bodyOf(K.boss()),t=K.spots.tail;if(b){t.ok=true;t.y=.05;t.x=b.x-Math.sin(b.heading)*.35;t.z=b.z-Math.cos(b.heading)*.35}w.tick(dt,push);sane(w);w.t=(w.t||0)+dt};
  return w
}
const numbers=Object.keys(plain);
function sane(w){
  const K=kitten(w),k=K.k;
  for(const n in k)if(typeof k[n]==='number')assert(Number.isFinite(k[n]),'kitten '+n);
  for(const a of [w.girl,w.dog,w.cat]){assert(Number.isFinite(a.x+a.z+a.y+a.heading));if(a.fun)for(const n of numbers)assert(Number.isFinite(a.fun[n]),'fun '+n)}
  for(const n of ['turn','look','meow','wag','grab','shut','wide','mouth','droop','crest','kick','twist'])assert(Math.abs(k[n])<=1.36,n+' '+k[n]);
  assert(k.squash>-.75&&k.squash<.6,'squash '+k.squash);assert(k.y>=floorY-1e-6&&k.y+k.up<1.6,'height '+(k.y+k.up))
}
// Nobody hangs in the air, nobody keeps a face of the film.
function calm(w,why){
  const K=kitten(w),k=K.k;
  for(const a of [w.girl,w.dog,w.cat]){assert(!a.fun||!(a.fun.k>0),why+': a face is left');assert(a.y<.05||a===w.cat&&w.tom.on||a.perch,why+': in the air '+a.y);assert(nav.valid(a.x,a.z,.1),why+': in a wall '+a.x.toFixed(2)+' '+a.z.toFixed(2))}
  assert(!w.busy(),why+': still busy');assert(!w.games.busy(),why+': the game is busy');
  assert(!K.film(),why+': a film');if(k.seen&&K.mode()!=='hide')assert(nav.valid(k.x,k.z,.04)||k.on>.5,why+': she is in a wall '+K.mode()+' '+k.x.toFixed(2)+' '+k.z.toFixed(2));
  assert(!(w.cat.creep>.2),why+': he still lies '+w.cat.creep)
}
// A thumb that follows the golden crumbs.
let way=[],wayAt=0;
function steer(w,at,near=.35){
  const a=w.cat;if(!at||gap(a,at)<near){way=[];return null}
  if(!way.length||--wayAt<0){way=nav.path(a,[at])||[];wayAt=30}
  while(way.length>1&&gap(way[0],a)<.3)way.shift();
  const q=way[0]||at,l=gap(q,a)||1;return {x:(q.x-a.x)/l,z:(q.z-a.z)/l}
}
// ---- One child, one cat: from the first squeak to the big face under the lime
const times=[];
for(const season of ['summer','winter'])for(const every of [.25,1,2.5,5,0]){
  const w=alone('cat',season),K=kitten(w);let press=0,t=0;const seen=new Set();
  for(;t<240&&!w.keep.has('kitten',1);t+=dt){
    const q=w.wish();if(q)seen.add(q.icon);
    if(t<4)assert(!q||q.id!=='kitten','too early');
    const at=q&&q.id==='kitten'?K.mode()==='court'||K.film()?null:q.at:null;
    w.step(at?steer(w,at,every?.35:.6)||undefined:undefined);
    // Whatever else the button offers on the way is only sometimes tempting.
    if(every&&(press+=dt)>every&&t>5){press=0;const o=w.action();if(o&&(/^kitten/.test(o.id)||random()<.25))w.use()}
  }
  assert(w.keep.has('kitten',0)&&w.keep.has('kitten',1),season+' every '+every+' s: not at her mother, mode '+K.mode()+' at '+w.cat.x.toFixed(1)+' '+w.cat.z.toFixed(1)+' busy '+w.act);
  assert(seen.has('kitten-ears')&&seen.has('kitten-mama'),'bubbles '+[...seen]);
  for(let i=0;i<120;i++)w.step();calm(w,'after the quest');assert.equal(K.mode()==='follow'||K.mode()==='ride',true,K.mode());times.push(season+' '+(every||'only steers')+': '+Math.round(t)+' s');
}
console.log(times.join(', '));
// ---- One who does nothing, one who presses everything anywhere
{
  const w=alone('cat');for(let t=0;t<60;t+=dt)w.step();calm(w,'did nothing');assert.equal(kitten(w).mode(),'hide');assert(w.log.filter(n=>n==='pi').length>=5,'she squeaks');
  for(const who of ['cat','girl','dog'])for(const bits of [0,1,3]){
    const v=alone(who,'summer',bits);if(who==='cat')Object.assign(v.cat,{x:-7,z:13});let push={x:0,z:0};
    for(let t=0;t<90;t+=dt){
      if(random()<.02)push=random()<.4?{x:0,z:0}:{x:random()*2-1,z:random()*2-1};
      if(random()<.05)v.use();if(random()<.02)v.hop();if(random()<.01)v.games.voice('cat');if(random()<.01)for(const q of v.games.things())q.tap();if(random()<.006){v.games.tap({x:kitten(v).k.x,z:kitten(v).k.z})}if(random()<.0015)v.swap(['girl','dog','cat'][Math.floor(random()*3)]);
      v.step(push)
    }
    v.stop();for(let t=0;t<4;t+=dt)v.step();if(!v.busy())calm(v,'random '+who+' '+bits)
  }
}
// ---- Cut off at every moment of every film, in every way
{
  let cuts=0;
  for(const kind in lengths)for(let i=0;i<12;i++)for(const how of ['stop','push','swap','away']){
    const who=kind==='pet'?'girl':kind==='sniff'?'dog':'cat',w=alone(who,'summer',kind==='peek'?0:kind==='meet'?0:kind==='mama'?1:3),K=kitten(w);
    if(kind==='peek'||kind==='meet'){Object.assign(w.cat,{x:-8.4,z:13.2});w.step()}
    else if(kind==='mama'){Object.assign(w.cat,{x:K.mother.x+2.4,z:K.mother.z+.6});K.lead('cat');K.set('follow',{x:w.cat.x+.4,z:w.cat.z+.3,y:floorY});for(let j=0;j<20;j++)w.step()}
    else{const a=w.lead();Object.assign(a,{x:-3.2,z:-10.5});Object.assign(who==='cat'?w.dog:w.cat,{x:-2,z:-9.5});if(who==='cat')K.lead('cat');else w.tom.out=false;K.set(who==='cat'?'follow':'home',{x:-3.8,z:-10.4,y:floorY});for(let j=0;j<5;j++)w.step()}
    K.begin(kind);let t=0;for(;t<22&&!(K.film()&&K.film().kind===kind);t+=dt){w.step();if(kind==='meet'&&Math.floor(t*2)%3===0)w.use()}
    if(!K.film()&&kind==='crown')continue;
    assert(K.film(),kind+' does not begin: '+K.mode()+' '+w.act);
    const T=lengths[kind]*i/12;while(K.film()&&K.film().t<T)w.step();
    if(!K.film())continue;cuts++;
    if(how==='stop')w.stop();else if(how==='swap')w.swap(who==='girl'?'dog':'girl');else if(how==='away'){w.stop();Object.assign(w.cat,{x:-6,z:-6})}
    else for(let t=0;t<3&&K.film();t+=dt)w.step({x:.7,z:.7});
    for(let t=0;t<(how==='push'?3.5:1.2);t+=dt)w.step();
    // Pushed away from her hole she only waits for him to come back.
    if(how==='push'&&K.film())for(let t=0;t<16&&K.film();t+=dt)w.step();
    if(!(how==='push'&&w.busy()))calm(w,kind+' cut by '+how+' at '+T.toFixed(1));
    if(kind==='meet')assert(w.keep.has('kitten',0),'she has forgotten him: '+how);if(kind==='mama')assert(w.keep.has('kitten',1),'she has forgotten her mother: '+how)
  }
  console.log(cuts+' films cut off')
}
// ---- The bubble is never empty for long, and never the same twice running
{
  const w=alone('cat','summer',3),K=kitten(w);for(const q of w.tom.pranks)q.done=true;
  // He knows everybody in the yard by now.
  w.tom.wish=()=>null;
  Object.assign(w.cat,{x:-3.2,z:-10.5});const wants=[];let empty=0,last=null;
  for(let t=0;t<600;t+=dt){
    const q=w.wish(),key=q&&q.icon;if(key!==last){if(key)wants.push(key);last=key}
    empty=q?0:empty+dt;assert(empty<45||w.busy(),'nothing to wish for '+empty.toFixed(0)+' s, mode '+K.mode());
    // He does what is asked if it is about her.
    if(q&&q.id==='kitten'&&!w.busy()&&random()<.01)w.use();
    w.step()
  }
  assert(new Set(wants).size>=6,'only '+[...new Set(wants)]);for(let i=1;i<wants.length;i++)assert(wants[i]!==wants[i-1]);
  console.log(wants.length+' wishes in ten minutes: '+[...new Set(wants)].join(', '))
}
// ---- She runs out on every later walk, sits with her mother if no cat is out
{
  const w=alone('girl','summer',3);w.tom.out=false;for(let t=0;t<2;t+=dt)w.step();const K=kitten(w);
  assert.equal(K.mode(),'home');assert(gap(K.k,K.mother)<1.2);
  w.swap('cat');for(let t=0;t<9;t+=dt)w.step();assert(gap(K.k,w.cat)<1.4,'she is '+gap(K.k,w.cat).toFixed(1)+' m away, '+K.mode())
}
// ---- Two to four players: one kitten on all screens
for(const [name,lag] of [['good',[.03,.12]],['bad',[.1,.9]]])for(const crew of [['cat'],['cat','girl'],['cat','red'],['red','dog'],['cat','red','girl','dog']]){
  const y=post({games,lag}),p=crew.map(h=>y.join(h,'И'+h));
  // On the bad line a word is sometimes said twice, and sometimes it is lost.
  if(name==='bad')for(const q of p){const tell=q.crew.tell;q.crew.tell=(n,...v)=>{if(n==='game'&&v[1]!==2&&random()<.2)return;tell(n,...v);if(n==='game'&&random()<.2)tell(n,...v)}}
  y.run(1.5);const a=p[0],K=kitten(a.walk),me=()=>body(a,a.hero);Object.assign(me(),{x:-8,z:14});y.run(1);
  let t=0,both=0,film=0;y.each=()=>{for(const q of p){const k=kitten(q.walk);assert(Number.isFinite(k.k.x+k.k.z+k.k.heading));if(q!==a&&K.film()){film++;if(k.film()&&k.film().kind===K.film().kind)both++}}};
  for(;t<60&&!a.keep.has('kitten',0);t+=.5){a.walk.use();y.run(.5)}
  assert(a.keep.has('kitten',0),crew+' on a '+name+' line: no friend after '+t+' s, '+K.mode());y.run(2.5);
  if(crew.length>1)assert(both>film*.5,crew+' '+name+': the others see '+both+' of '+film);
  Object.assign(me(),{x:K.mother.x+2.6,z:K.mother.z+.8});y.run(2.5);for(t=0;t<30&&!a.keep.has('kitten',1);t+=.5){a.walk.use();y.run(.5)}
  assert(a.keep.has('kitten',1),crew+' '+name+': no mother');y.run(4);
  for(const q of p){assert(q.keep.has('kitten',1),q.hero+' has not heard of it');assert.equal(kitten(q.walk).boss(),a.hero,q.hero+' sees her with '+kitten(q.walk).boss())}
  // She walks after him on every screen by herself.
  let far=0;y.each=()=>{for(const q of p)far=Math.max(far,gap(kitten(q.walk).k,body(q,a.hero)))};y.run(8,q=>q===a?{x:Math.sin(y.t*.7),z:Math.cos(y.t*.7)}:null);y.each=null;y.run(2);
  assert(far<2.6,crew+' '+name+': '+far.toFixed(2)+' m behind');
  for(const q of p)assert(gap(kitten(q.walk).k,K.k)<1.3,'two places for one kitten: '+gap(kitten(q.walk).k,K.k).toFixed(2));
  if(crew.includes('red')&&crew.includes('cat')){
    const b=p[crew.indexOf('red')===0?0:1];Object.assign(body(b,b.hero),{x:me().x+3,z:me().z});y.run(1.5);
    for(let n=0;n<(name==='bad'?6:1)&&K.boss()!==b.hero;n++){b.walk.games.voice(b.hero);y.run(1.5)}
    for(const q of p)if(name==='good')assert.equal(kitten(q.walk).boss(),b.hero,'she goes to whoever has called last');
    y.leave(b);p.splice(p.indexOf(b),1);y.run(6);for(const q of p)assert.equal(kitten(q.walk).boss(),'cat','he has gone, she stays with Winter')
  }
  // Somebody comes later and finds her here.
  const free=['girl','dog','red','cat'].find(h=>!p.some(q=>q.hero===h)&&!crew.includes(h));
  if(free){const c=y.join(free,'Поздно');y.run(5);assert(c.keep.has('kitten',1));assert.equal(kitten(c.walk).boss()&&true,true);assert.equal(kitten(c.walk).mode()!=='hide',true)}
}
// ---- What four testers have found
// She arrives on his back or asleep: before the film she is on her own feet, mother and child
// touch, and nothing stands between the lens and the three of them, not even the old stump.
{
  const stump=props.find(q=>q.kind==='stump');assert(stump);let least=9,n=0;
  for(const season of ['summer','winter'])for(const tall of [false,true])for(const on of [1,0])for(const [dx,dz] of [[2.4,.6],[-1.5,2.6],[4,-2],[.4,-3]]){
    const w=alone('cat',season,1),K=kitten(w),a=w.cat,m=w.guests.find('musya');assert(m);K.spots.tall=tall;Object.assign(a,{x:K.tree.x+dx,z:K.tree.z+dz});if(!nav.valid(a.x,a.z,.21))continue;
    Object.assign(w.girl,{x:a.x+1.1,z:a.z+.8});Object.assign(w.dog,{x:a.x+1.6,z:a.z-.3});K.lead('cat');K.set('follow',{x:a.x+.4,z:a.z+.3,y:floorY});for(let j=0;j<4;j++)w.step();
    if(on){K.ride(true);for(let j=0;j<40&&!(K.k.on>.6);j++)w.step();assert(K.k.on>.6,'she is not on his back')}K.begin('mama');let t=0,near=9,seen=0,shown=0;
    for(;t<26&&!(K.film()&&K.film().kind==='mama');t+=dt)w.step();assert(K.film(),'no meeting from '+dx+','+dz);
    for(;K.film()&&K.film().kind==='mama';){
      const f=K.film(),v=w.games.view();assert(K.k.on<.02&&!K.k.seat,'she sits on his back at '+f.t.toFixed(1));near=Math.min(near,gap(K.k,m));
      if(v){const x=Math.sin(-v.yaw),z=Math.cos(-v.yaw);for(const q of [K.k,m,a]){seen++;
        // The line from him to the lens, against the stump.
        const l=v.far*(tall?1.38:1),px=v.x+x*l-q.x,pz=v.z+z*l-q.z;let clear=true;for(let u=0;u<=1;u+=.05){const h=.2+u*(v.high||.6);if(h<stump.h+.05&&Math.abs(q.x+px*u-stump.x)<stump.w/2&&Math.abs(q.z+pz*u-stump.z)<stump.d/2)clear=false}if(clear)shown++}}
      w.step()
    }
    assert(near<.42,'mother and child never touch: '+near.toFixed(2));assert(shown===seen&&seen>300,'the stump is in the picture: '+shown+' of '+seen);least=Math.max(least===9?0:least,near);n++;assert(w.keep.has('kitten',1))
  }
  assert(n>=24,'only '+n);console.log(n+' meetings under the lime, from his back and on foot, always nearer than '+least.toFixed(2)+' m')
}
// The little games beside furniture, walls and trees: nobody inside anything, and there is always a place.
{
  let n=0,moved=0,none=0,films=0;const kinds=['nap','song','roll','tail'];
  // The number of a thing decides season, side and game, so what came with the hill is asked last.
  const old=(list,fresh)=>list.filter(q=>!fresh.includes(q)),row=(blocks,rounds)=>blocks.filter(q=>q.h>.2).concat(rounds.filter(q=>q.h>.3).map(q=>({x0:q.x-q.r,x1:q.x+q.r,z0:q.z-q.r,z1:q.z+q.r,h:q.h})));
  for(const [i,q] of row(old(nav.blocks,eastern.blocks),old(nav.rounds,eastern.rounds)).concat(row(eastern.blocks,eastern.rounds)).entries()){
    const side=i%4,x=side<2?(q.x0+q.x1)/2:side===2?q.x0-.24:q.x1+.24,z=side>1?(q.z0+q.z1)/2:side?q.z0-.24:q.z1+.24;
    if(!nav.valid(x,z,.21)||Math.hypot(x,z)>70)continue;
    // Behind some trees at the edge nobody ever comes.
    const way=nav.path({x:-3.2,z:-10.5},[{x,z}]),end=way&&way[way.length-1];if(!end||gap(end,{x,z})>.3)continue;
    const w=alone('cat',i%2?'winter':'summer',3),K=kitten(w),a=w.cat,kind=kinds[n++%4];Object.assign(a,{x,z,heading:i});K.lead('cat');
    const p=K.plan(a,kind);if(!p){none++;continue}moved+=gap(p,a)>.1;assert(nav.valid(p.x,p.z,.2),kind+': he has no place at '+[x,z]);
    // Behind him she waits for his tail, that is the narrowest of them: at every place.
    for(const play of n%5?['tail']:kind==='tail'?[kind]:[kind,'tail']){
    const w=alone('cat',i%2?'winter':'summer',3),K=kitten(w),a=w.cat;Object.assign(a,{x,z,heading:i});K.lead('cat');
    Object.assign(w.girl,{x:p.x+1.6,z:p.z+1.2});Object.assign(w.dog,{x:p.x-1.5,z:p.z+1.3});K.set('follow',{x:x+.01,z:z+.01,y:floorY});for(let j=0;j<4;j++)w.step();
    K.begin(play);let t=0,bad=0;for(;t<9&&!K.film();t+=dt)w.step();assert(K.film(),play+' beside '+(q.id||'a tree')+' at '+x.toFixed(1)+','+z.toFixed(1)+' does not begin');assert(t<6,play+' begins after '+t.toFixed(1)+' s');films++;
    while(K.film()){const k=K.k;if(!(k.on>.02)&&!nav.valid(k.x,k.z,0))bad+=dt;w.step()}
    // On the way there she may brush past a thin post.
    assert(bad<(play==='tail'?.15:.1),play+' beside '+(q.id||'a tree')+' at '+x.toFixed(1)+','+z.toFixed(1)+': '+bad.toFixed(1)+' s inside')
    }
  }
  assert(n>60&&moved>10&&films>=12,n+' '+moved+' '+films);assert(none===0,'no place at all at '+none+' of '+n);console.log(n+' places beside things, he steps aside at '+moved+' of them, '+films+' films, none for '+none)
}
// A finger on the sky is a finger too, in every film and before her hole.
for(const kind in lengths){
  const w=alone(kind==='pet'?'girl':kind==='sniff'?'dog':'cat','summer',kind==='peek'||kind==='meet'?0:kind==='mama'?1:3),K=kitten(w),a=w.lead();Object.assign(a,{x:-3.2,z:-10.5});if(a===w.cat)K.lead('cat');
  K.start(kind,w.who,0);for(let j=0;j<9;j++){assert.equal(w.games.tap(null),true,kind+': no answer');w.step()}w.stop()
}
// The little games rest, then they are there again. A meow or a finger on her brings them back at once.
{
  assert(pause>=25);const little=w=>w.games.offers(w.lead()).some(o=>/^kitten-(play|roll|song|nap|tail|crown)/.test(o.id));
  const fresh=()=>{const w=alone('cat','summer',3),K=kitten(w);w.tom.pranks.forEach(q=>{q.done=true});Object.assign(w.cat,{x:-3.2,z:-10.5});Object.assign(w.girl,{x:-1.8,z:-10});Object.assign(w.dog,{x:-1.6,z:-11});K.lead('cat');K.set('follow',{x:-3.6,z:-10.4,y:floorY});
    let t=0;for(;t<20&&!little(w);t+=dt)w.step();assert(little(w),'no little game at all');K.begin('roll');for(t=0;t<9&&!K.film();t+=dt)w.step();while(K.film())w.step();return w};
  let w=fresh(),t=0;for(;t<60&&!little(w);t+=dt)w.step();assert(t>=24&&t<45,'the next little game after '+t.toFixed(1)+' s');
  w=fresh();for(t=0;t<3;t+=dt)w.step();assert(!little(w));w.games.voice('cat');for(t=0;t<6&&!little(w);t+=dt)w.step();assert(t<5,'she does not hear him: '+t.toFixed(1));
  w=fresh();for(t=0;t<2;t+=dt)w.step();w.games.things().filter(q=>q.at===kitten(w).k||gap(q,kitten(w).k)<.2)[0].tap();for(t=0;t<9&&!little(w)&&!kitten(w).film();t+=dt)w.step();assert(t<8.9,'a finger on her brings nothing')
}
// Friends since a moment: her mother's face is in his bubble, before everything else that waits.
for(const season of ['summer','winter']){
  const w=alone('cat',season),K=kitten(w);Object.assign(w.cat,{x:-7.6,z:14});for(let t=0;t<60&&!w.keep.has('kitten',0);t+=.25){w.use();for(let i=0;i<15;i++)w.step()}
  for(let t=0;t<12&&(K.film()||w.busy());t+=dt)w.step();let t=0;for(;t<8&&!(w.wish()&&w.wish().icon==='kitten-mama');t+=dt)w.step();
  assert(t<1.5,'her mother is in the bubble after '+t.toFixed(1)+' s, before it '+(w.wish()||{}).icon);const q=w.games.wish();assert.equal(q.rank,0);assert(gap(q.at,K.mother)<3);
  for(t=0;t<20;t+=dt){w.step();assert(w.busy()||(w.wish()||{}).icon==='kitten-mama','then '+(w.wish()||{}).icon)}
}
// At the lime the button means her mother, whoever else stands there: a strange dog right beside him as well.
for(const [dx,dz] of [[2.4,.6],[-1.5,2.6],[4,-2],[.4,-3]])for(const id of ['vjuga','borya','puf']){
  const w=alone('cat','summer',1),K=kitten(w),a=w.cat,d=w.guests.find(id);Object.assign(a,{x:K.tree.x+dx,z:K.tree.z+dz});if(!nav.valid(a.x,a.z,.21))continue;assert(d,id);
  Object.assign(w.girl,{x:a.x+1.1,z:a.z+.8});Object.assign(w.dog,{x:a.x+1.6,z:a.z-.3});K.lead('cat');K.set('follow',{x:a.x+.4,z:a.z+.3,y:floorY});for(let j=0;j<6;j++)w.step();
  Object.assign(d,{x:a.x+.9,z:a.z+.2});const o=w.action();assert.equal(o&&o.id,'kitten-mama','beside '+id+' the button says '+(o&&o.label))
}
// Under the spruce she waits beside the place where the snow comes down, in the picture, and shakes herself.
for(const season of ['summer','winter'])for(const [x,z] of [[-3.2,13.2],[1.6,14],[-1,18.6],[1.2,17]]){
  const w=alone('cat',season,3),K=kitten(w);if(!nav.valid(x,z,.3))continue;Object.assign(w.cat,{x,z});Object.assign(w.girl,{x:x-.9,z:z-.6});Object.assign(w.dog,{x:x-1.3,z});K.lead('cat');K.set('follow',{x:x+.4,z,y:floorY});for(let j=0;j<20;j++)w.step();
  assert(w.play('guest',w.tom.hide));for(let t=0;t<14&&!(w.tom.den&&!w.tom.arc);t+=dt)w.step();const d=w.tom.den;assert(d,'no place in the spruce');for(let t=0;t<3;t+=dt)w.step();
  let near=9,falls=0,hops=0;for(let t=0;t<11&&w.tom.den;t+=dt){const o=w.action();if(o&&o.id==='plop'&&w.tom.load>=1)w.use();if(w.tom.heap)falls++;near=Math.min(near,gap(K.k,d.land));hops=Math.max(hops,K.k.y+K.k.up-floorY);w.step()}
  assert(falls>0&&near>1.1,'she sits under the bough: '+near.toFixed(2));assert(hops>.06,'she does not even look up')
}
// Two cats who both remember her come at the same moment: one kitten, on both screens, whoever joins.
for(const [name,lag] of [['good',[.03,.12]],['bad',[.1,.9]]])for(const crew of [['cat','red'],['red','cat'],['cat','red','girl']]){
  const y=post({games,lag}),p=crew.map(h=>y.join(h,'И'+h));for(const q of p)q.keep.add('kitten',0);
  for(const [i,q] of p.entries())Object.assign(body(q,q.hero),{x:-6+i*1.4,z:-6});let apart=0,longest=0;
  y.each=()=>{const K=p.map(q=>kitten(q.walk));if(!K.every(q=>q.k.seen)){apart=0;return}apart=gap(K[0].k,K[1].k)>2.6||K[0].boss()!==K[1].boss()?apart+1/30:0;longest=Math.max(longest,apart)};
  y.run(16,q=>q===p[0]?{x:Math.sin(y.t*.5),z:Math.cos(y.t*.5)}:q===p[1]?{x:-Math.sin(y.t*.4),z:-.6}:null);y.each=null;y.run(3);
  const K=p.map(q=>kitten(q.walk));for(const q of K){assert.equal(q.boss(),K[0].boss(),name+': each screen has its own kitten');assert(gap(q.k,K[0].k)<1.6)}
  assert(longest<(name==='bad'?5.5:2.5),name+' '+crew+': two kittens for '+longest.toFixed(1)+' s')
}
// After the meeting Musya sits down with them. If two cats begin a joke right there, she goes up to
// her bough first: a film draws them on their way to each other, and that way led through her.
for(const [ox,oz] of [[.6,.1],[-.5,.5],[.1,-.7],[.8,-.2]]){
  const y=post({games}),c=y.join('cat','И'),r=y.join('red','Р'),K=kitten(c.walk);c.keep.add('kitten',0);y.run(1);
  Object.assign(body(c,'cat'),{x:K.mother.x+2.4,z:K.mother.z+.8});Object.assign(body(r,'red'),{x:K.mother.x+4,z:K.mother.z+1.6});y.run(3);
  let t=0;for(;t<40&&!c.keep.has('kitten',1);t+=.5){c.walk.use();y.run(.5)}for(;t<60&&K.film();t+=.2)y.run(.2);
  const all=[c,r].map(q=>q.walk.guests.find('musya'));assert(all[0].y<.2,'she does not sit with them');
  Object.assign(body(c,'cat'),{x:all[0].x+ox,z:all[0].z+oz});Object.assign(body(r,'red'),{x:all[0].x-ox,z:all[0].z-oz});y.run(.4);
  assert(r.walk.antics.film('rub','red','cat',0));for(t=0;t<4&&all.some(m=>m.y<.5);t+=.1)y.run(.1);assert(t<1.6,'Musya sits between two who rub their heads for '+t.toFixed(1)+' s')
}
for(const k in lengths)assert(scenes[k],k);
console.log('PASS · «Кто пищит?»: every thumb, every cut, one to four players')
