// «Гав!» and the cats of the yard run, without a page. Every cat, known or not, from up there and
// from the ground; who only pricks his ears; two eyes, the offended back, the lick that makes it
// good; whatever cuts in, nobody stays in the air and nobody keeps his fright; up to four players.
import assert from 'node:assert/strict';
import {yardNavigation} from '../src/yard/nav.js';
import {makeWalk} from '../src/yard/walk.js';
import {makeFriends} from '../src/yard/friends.js';
import {makeWinterPlay} from '../src/yard/winter-play.js';
import {makeHunt} from '../src/yard/hunt.js';
import {makeGames} from '../src/yard/games.js';
import {makeKeep} from '../src/yard/keep.js';
import {makeAntics,lonely,yardPlace,kinds} from '../src/yard/antics.js';
import {makeAlarm,near,unruffled} from '../src/yard/fright.js';
import {makeSill} from '../src/yard/fright-show.js';
import {floorY} from '../src/yard/layout.js';
import {post,body} from './yard-post.mjs';

const nav=yardNavigation(),gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),turn=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
let seed=11;const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
const all=['ryzhik','dymka','ugol','musya','snezhok'],calmFace=unruffled(),still={x:0,z:0};
function yard({known=[],who='dog',season='summer',fps=60,kitten=0}={}){
  const log=[],emit=(n,d)=>log.push([n,d]),w=makeWalk({nav,season,random,emit});w.nav=nav;
  const f=w.guests=makeFriends({walk:w,nav,known,random,emit});w.tom=makeWinterPlay({walk:w,nav,season,random,emit});w.hunt=makeHunt({walk:w,nav,season,random,emit});
  w.antics=makeAntics(yardPlace({random,walk:w,crew:lonely(w),nav,emit,winter:season==='winter'}));
  w.keep=makeKeep({read:()=>({kitten})});w.games=makeGames({walk:w,nav,season,random,keep:w.keep,emit});
  if(who!=='girl')w.swap(who);
  const alarm=makeAlarm(w),dt=1/fps;
  const y={w,f,log,dt,run(s,each,push=still){for(let t=0;t<s-1e-9;t+=dt){w.tick(dt,typeof push==='function'?push():push);each&&each(t)}},
    bark(gently=false){const c=f.hear(false,w.dog,gently);if(!gently)alarm(f.fright.fresh());return c},
    // Lili `d` metres from him, where there is room and a way.
    put(c,d){for(let i=0;i<64;i++){const a=i*.41+.7,p={x:c.x+Math.sin(a)*d,z:c.z+Math.cos(a)*d};if(!nav.valid(p.x,p.z,.45)||!nav.valid(p.x+.5,p.z+.7,.3)||!nav.path(p,[w.girl]).length)continue;Object.assign(w.dog,{x:p.x,z:p.z,way:[],goal:null,pace:0,speed:0});Object.assign(w.girl,{x:p.x+.5,z:p.z+.7,way:[],goal:null,pace:0,speed:0});return true}return false},
    count:n=>log.filter(q=>q[0]===n).length};
  return y
}
const sane=(y,why)=>{for(const c of y.f.cats){for(const k of ['x','y','z','heading','speed','up','crest','wide','droop','zap','dark','nod','turn'])assert(Number.isFinite(c[k]),c.id+' '+k+' '+why);
  assert(c.y+c.up<3.9&&c.y>=0&&c.up>-1e-6&&c.up<.5,c.id+' height '+c.y+'+'+c.up+' '+why);for(const k of ['crest','wide','droop','zap','dark','shut'])assert(c[k]>-1e-6&&c[k]<1.001,c.id+' '+k+' '+c[k]+' '+why);
  if(c.place==='ground'&&!(c.leap>0))assert(nav.valid(c.x,c.z,.04),c.id+' is in a wall '+why+' '+c.x.toFixed(2)+','+c.z.toFixed(2))}};
// Everything as it was: at home or about something of his own, and not a trace on his face.
const easy=(y,why)=>{for(const c of y.f.cats){assert(!c.fr,c.id+' is still afraid '+why);for(const k in calmFace)assert(!c[k],c.id+' keeps '+k+' '+c[k]+' '+why);assert(c.place!=='safe',c.id+' is still hidden '+why);assert(!c.gone,c.id+' has gone '+why)}};

// ---- Every cat, a stranger and a friend, from where he sits and from the ground
const times={};let highest=0,nearest=99;
for(const known of [false,true])for(const id of all)for(const from of ['perch','ground'])for(const fps of known?[60]:[60,12]){
  const y=yard({known:known?all:[],fps}),{w,f}=y;y.run(.5);const c=f.find(id),why=id+' '+(known?'friend':'stranger')+' '+from+' '+fps;
  if(from==='ground'){Object.assign(c,{x:c.ground.x,z:c.ground.z,y:floorY,place:'ground',leap:0});c.act=f.kit.visit(c)}
  assert(y.put(c,4),'no room for Lili near '+why);y.run(.15);const at={x:c.x,z:c.z,y:c.y};y.log.length=0;y.bark();
  assert(y.count('hiss')===1,why+': '+y.count('hiss')+' words');
  let quick=99,up=0,safe=99,seen=0,eyes=0,back=0,home=99,near1=99;
  y.run(75,t=>{sane(y,why);if(quick>90&&c.up+c.zap+c.crest>.05)quick=t;up=Math.max(up,c.up);if(c.place==='safe'&&safe>90)safe=t;
    const s=f.fright.step(c);if(s==='hide'){eyes=Math.max(eyes,c.wide);seen++}
    if(s==='sulk'&&!back&&c.speed===0){back=t;near1=gap(c,w.dog)}if(!c.fr&&home>90&&t>2)home=t});
  assert(quick<.15,why+': answers after '+quick.toFixed(2)+' s');assert(up>(id==='ugol'&&from==='perch'?.04:.35),why+': jumps '+up.toFixed(2));highest=Math.max(highest,up);
  assert(safe<3,why+': runs only after '+safe.toFixed(1));assert(eyes>.8,why+': no eyes look out');
  assert(back>0,why+': never sits down with his back to her');assert(home<(known?45:60),why+': is not himself again after '+home.toFixed(0)+' s');easy(y,why);
  assert(c.known===known,why+': the album has changed');(times[known]=times[known]||[]).push(back);if(known&&back&&id!=='ugol')nearest=Math.min(nearest,near1);
  assert(y.count('friend')===0)
}
const mean=l=>l.reduce((a,b)=>a+b)/l.length;assert(mean(times[true])<mean(times[false]),'a friend sulks away longer than a stranger');
console.log('Back again: friends after',mean(times[true]).toFixed(0),'s, strangers after',mean(times[false]).toFixed(0),'s; up',highest.toFixed(2),'m; a friend sits',nearest.toFixed(1),'m from her');

// ---- Who does not run: too far, a greeting, a meow
for(const [why,d,call] of [['far away',near+1.5,y=>y.bark()],['a greeting',4,y=>y.bark(true)],['a meow',4,y=>y.f.hear(true,y.w.dog)]]){
  const y=yard(),c=y.f.find('dymka');y.run(.5);assert(y.put(c,d));y.run(.1);y.log.length=0;call(y);let up=0;y.run(3,()=>{for(const q of y.f.cats)if(gap(q,y.w.dog)<20)up=Math.max(up,q.up)});assert(!up&&!c.fr&&!y.count('hiss'),why+': he runs')
}
// He is in his album game, called or washed by somebody: a start, and it goes on.
{
  const y=yard({known:all,who:'girl'}),c=y.f.find('snezhok');y.run(.5);assert(y.put(c,3));y.run(.2);
  const q=y.f.offers(y.w.girl).find(q=>q.id==='kis'&&(q.at===c||q.at===c.ground));assert(q,'nobody to call');assert(y.w.play('guest',q.scene));y.run(1.4);y.bark();assert(!c.fr,'he leaves the scene');let start=0;y.run(.5,()=>start=Math.max(start,c.wide));assert(start>.5,'he does not even start');y.run(25);assert(!c.jolt&&!c.wide)
}
// ---- The second bark: one from the ground goes further, one under the car only ducks
{
  const y=yard({known:[]}),{w,f}=y,c=f.find('dymka');y.run(.5);Object.assign(c,{x:c.ground.x,z:c.ground.z,y:floorY,place:'ground'});c.act=f.kit.visit(c);assert(y.put(c,3));y.run(.1);y.bark();
  let n=0;while(f.fright.step(c)!=='hide'&&n++<600)y.run(y.dt);const one={x:c.x,z:c.z};y.run(1);
  Object.assign(w.dog,{x:w.dog.x,z:w.dog.z});if(gap(c,w.dog)>near)y.put(c,5.5);y.run(.1);y.bark();assert.equal(f.fright.step(c),'fly','he does not run on');n=0;while(f.fright.step(c)!=='hide'&&n++<900)y.run(y.dt);assert(gap(c,one)>2.5,'no further: '+gap(c,one).toFixed(1));
  const two={x:c.x,z:c.z};y.run(.5);if(gap(c,w.dog)>near)y.put(c,5.5);y.bark();y.run(1.2);assert(gap(c,two)<1.8&&f.fright.step(c)==='hide','a third one drives him through the yard '+f.fright.step(c)+' '+gap(c,two).toFixed(2));
  const u=f.find('ugol');assert(y.put(u,3)||y.put(u,4)||y.put(u,4.6));y.run(.1);y.bark();n=0;while(f.fright.step(u)!=='hide'&&n++<600)y.run(y.dt);y.run(1.5);w.stop();y.put(u,5.5);y.bark();let out=1;y.run(.6,()=>out=Math.min(out,u.wide));assert(out<.2&&f.fright.step(u)==='hide','he does not duck '+out.toFixed(2)+' '+f.fright.step(u)+' '+gap(u,w.dog).toFixed(1))
}
// ---- «Помириться»: Lili herself, and the girl who leads her
let licks=0;
for(const who of ['dog','girl'])for(const id of ['dymka','musya','snezhok','ryzhik']){
  const y=yard({known:[id],who}),{w,f}=y,c=f.find(id),why=id+' '+who;y.run(.5);assert(y.put(c,4.5));y.run(.1);y.bark();let q=null,n=0;
  while(!q&&n++<2400){y.run(y.dt);const a=w.action();if(a&&a.id==='mend')q=a}
  assert(q,why+': no button');assert.equal(q.label,'Помириться');
  // His back is to her, wherever she stands.
  y.run(1.8);assert(Math.abs(turn(c.heading,Math.atan2(c.x-w.dog.x,c.z-w.dog.z)))<.6,why+': he looks at her '+Math.abs(turn(c.heading,Math.atan2(c.x-w.dog.x,c.z-w.dog.z))).toFixed(2));
  w.use();let tongue=0,least=9;y.log.length=0;y.run(9,()=>{sane(y,why);const t=f.contact();if(t&&t.to===c&&w.dog.fun){tongue=Math.max(tongue,w.dog.fun.tongue*w.dog.fun.aim);least=Math.min(least,gap(w.dog,c))}});
  assert(tongue>.8,why+': no tongue '+tongue);assert(least>.38&&least<.8,why+': too near or too far '+least.toFixed(2));assert(y.count('love')&&y.count('cat-lick')===2);
  assert(!c.fr&&c.place==='ground'&&!w.busy()&&!w.dog.fun,why+': it is not good again');for(const k in calmFace)assert(!c[k],why+' keeps '+k);licks++
}
{
  // Not for a cat who is played, nor while another game is on.
  const y=yard({known:all,who:'cat'}),c=y.f.find('dymka');y.run(.5);assert(y.put(c,4));y.bark();let q=null;y.run(30,()=>{const a=y.w.action();if(a&&a.id==='mend')q=a});assert(!q,'Winter says sorry for Lili')
}
// ---- Cut off at any moment
let cuts=0;
for(const how of ['stop','swap','photo','push','bark','release'])for(let at=.1;at<30;at+=how==='push'?2.9:1.87){
  const y=yard({known:all,who:'dog'}),{w,f}=y,c=f.find(all[cuts%5===2?0:cuts%5]);y.run(.3);y.put(c,4);y.bark();
  let used=false;y.run(at,()=>{const a=w.action();if(!used&&a&&a.id==='mend'){used=true;w.use()}});const why=how+' at '+at.toFixed(1)+' '+c.id;
  if(how==='stop')w.stop();else if(how==='swap')w.swap();else if(how==='photo'){f.portrait(true);y.run(.5);for(const q of f.cats)for(const k in calmFace)assert(!q[k],why+': '+q.id+' poses with '+k);f.portrait(false)}
  else if(how==='push')y.run(6,()=>sane(y,why),{x:.8,z:-.6});else if(how==='release'){w.stop();f.release()}else for(let i=0;i<12;i++){y.bark();y.run(.3,()=>sane(y,why))}
  y.run(70,()=>sane(y,why));if(w.busy())w.stop();y.run(1);easy(y,why);assert(!w.dog.fun,why+': Lili keeps a face');cuts++
}
// ---- Barking without end and everywhere, every button, both seasons, 12 to 60 pictures
let barks=0;
for(const [fps,season] of [[60,'summer'],[30,'winter'],[12,'summer']]){
  const y=yard({known:['dymka','ryzhik','ugol'],fps,season,kitten:3}),{w,f}=y;let push=still;
  for(let i=0;i<320;i++){
    if(random()<.12&&!w.busy()){const c=f.cats[Math.floor(random()*5)];y.put(c,2+random()*5)}
    if(random()<.6){y.bark();barks++}if(random()<.2)w.use();if(random()<.05)w.swap();if(random()<.1)f.hear(true,w.cat);push=random()<.4?{x:random()*2-1,z:random()*2-1}:still;y.run(.4,()=>sane(y,'frantic '+i),push)
  }
  w.stop();y.run(75);easy(y,'after it all '+fps)
}
// ---- The heroes: one hop and a look, once; Lili wonders
{
  const y=yard({known:[],who:'cat'}),{w}=y;y.run(.5);w.swap('dog');y.run(3);const c=w.cat;let p=null;for(let i=0;i<40&&!p;i++){const a=i*.31,q={x:-22+Math.sin(a),z:30+Math.cos(a)};if(nav.valid(q.x,q.z,.4))p=q}
  Object.assign(w.dog,{x:-22,z:30,way:[],goal:null,pace:0});Object.assign(c,{x:p.x,z:p.z,way:[],goal:null,pace:0});y.run(.05);y.bark();
  assert.equal(w.antics.acting('cat'),'yikes','Winter does not start');let nose=0;y.run(4,()=>{const g=w.antics.acting('cat');if(g==='yikes')nose=1});assert(nose&&!w.antics.acting('cat'),'he never stops');
  y.bark();assert(!w.antics.acting('cat'),'at every bark again');y.run(16);y.bark();
  assert(kinds.indexOf('yikes')>kinds.indexOf('sign')&&kinds.indexOf('yikes')===35&&kinds.indexOf('puzzled')===36,'the order on the line has changed');
  const d=y.f.find('snezhok');y.run(5);y.put(d,4);y.run(.3);y.bark();assert.equal(w.antics.acting('dog'),'puzzled','Lili does not wonder')
}
// ---- Пуговка: behind his legs, or under Lili
{
  const y=yard({who:'cat',kitten:3}),{w}=y,K=w.games.find('kitten');y.run(6);assert.equal(K.boss(),'cat');
  Object.assign(w.cat,{x:-22,z:28,way:[],goal:null,pace:0});Object.assign(w.dog,{x:-22,z:25.8,way:[],goal:null});Object.assign(w.girl,{x:-23.4,z:25,way:[],goal:null});K.set('follow',{x:-22.2,z:28.4});y.run(2);w.dog.x=w.cat.x;w.dog.z=w.cat.z-2.2;
  y.bark();let behind=0,n=0,out=0;y.run(4,t=>{if(t<1.3)return;n++;if(gap(K.k,w.dog)>gap(w.cat,w.dog)&&gap(K.k,w.cat)<.5)behind++;out=Math.max(out,Math.abs(K.k.x-w.cat.x))});
  assert(behind>n*.8,'she stands before him '+behind+' of '+n);assert(out>.12,'she never looks out');y.run(4);assert(!K.k.crest&&gap(K.k,w.cat)<2.4)
}
{
  const y=yard({who:'dog',kitten:3}),{w}=y,K=w.games.find('kitten');y.run(1);assert.equal(K.mode(),'home');const h={x:K.k.x,z:K.k.z};
  Object.assign(w.dog,{x:h.x+1.3,z:h.z-1,way:[],goal:null,pace:0});Object.assign(w.girl,{x:h.x+3,z:h.z-1.6,way:[],goal:null});y.run(.3);y.bark();let under=0;y.run(4.4,()=>{if(gap(K.k,w.dog)<.3)under+=y.dt});assert(under>2,'not under Lili '+under.toFixed(1));
  y.run(6);assert(gap(K.k,h)<.5,'she does not go back to her tree');
  // Lili walks off over her: she is not dragged along.
  y.run(3);Object.assign(w.dog,{x:h.x+1.3,z:h.z-1,way:[],goal:null,pace:0});y.run(.2);y.bark();y.run(2);y.run(3,null,{x:.9,z:-.4});y.run(4);assert(gap(K.k,h)<.6)
}
// ---- Winter behind the window: down, two ears, up again to the same place
{
  const pos={x:1,y:2,z:3,set(x,y,z){this.x=x;this.y=y;this.z=z},copy(q){this.x=q.x;this.y=q.y;this.z=q.z},clone(){return {x:this.x,y:this.y,z:this.z}}},s=makeSill({position:pos});s.update(1);assert.deepEqual([pos.x,pos.y,pos.z],[1,2,3]);
  s.scare();let low=9,peek=0;for(let t=0;t<8;t+=1/60){s.update(1/60);low=Math.min(low,pos.y);if(t>3.7&&t<4.4)peek=Math.max(peek,pos.y);assert(pos.y<2.3)}assert(low<1.05&&peek>1.45&&peek<1.6&&!s.away());assert.deepEqual([pos.x,pos.y,pos.z],[1,2,3]);
  for(let i=0;i<400;i++){if(i%5===0)s.scare();s.update(.05);assert(pos.y>.9&&pos.y<2.3)}for(let i=0;i<200;i++)s.update(.05);assert.deepEqual([pos.x,pos.y,pos.z],[1,2,3])
}
// ---- Four in one yard: the cat runs on every screen, and is good again on every screen
{
  const y=post(),a=y.join('girl','А',3),b=(y.run(1),y.join('dog','Б',-30)),c=(y.run(1),y.join('cat','К',20)),d=(y.run(1),y.join('red','Р',5)),ps=[a,b,c,d];y.run(2);
  for(const p of ps)p.walk.guests.cats.forEach(q=>q.known=true);
  const q=b.walk.guests.find('dymka'),at=(()=>{for(let i=0;i<60;i++){const k=i*.37,p={x:q.x+Math.sin(k)*4,z:q.z+Math.cos(k)*4};if(nav.valid(p.x,p.z,.5))return p}})();
  Object.assign(b.walk.dog,at,{way:[],goal:null});y.run(1);
  b.walk.guests.hear();b.crew.tell('bark',0);y.run(1);
  for(const p of ps)assert(p.walk.guests.fright.step(p.walk.guests.find('dymka')),p.hero+': he sits there as if nothing were');
  let mended=false;y.each=()=>{const e=b.walk.action();if(!mended&&e&&e.id==='mend'){mended=true;b.walk.use()}};y.run(26);y.each=null;assert(mended,'Lili never says sorry');
  for(const p of ps)for(const c1 of p.walk.guests.cats)for(const k of ['zap','up','dark'])assert(!c1[k],p.hero+' '+c1.id+' '+k);
  // In the middle of the next one Lili leaves.
  b.walk.guests.hear();b.crew.tell('bark',0);y.run(.6);y.leave(b);y.run(80);for(const p of [a,c,d])for(const c1 of p.walk.guests.cats)assert(!c1.fr&&c1.place!=='safe',p.hero+': '+c1.id+' waits for ever')
}
console.log('PASS · a bark and they run: 30 frights, '+licks+' licks, '+cuts+' cuts, '+barks+' barks without end, the heroes, Пуговка, the window and four players')
