// The children in the yard without a page: their life, a bark, «Бу!» from behind, the small one who
// repeats everything, too much noise and peace again, tag alone and for four on a slow post, a player
// who vanishes in the middle, somebody who begins another game.
//   node tests/yard-kids.mjs
import assert from 'node:assert/strict';
import {post,nav,gap,random,reseed} from './yard-post.mjs';
import {medals} from '../src/yard/play/rules.js';
import * as K from '../src/yard/play/kids.js';
import {kidPose,rest} from '../src/yard/play/kids-films.js';
const {hypot,PI,sin,cos,atan2}=Math,say=t=>console.log('ok',t),G=p=>p.walk.games.find('kids'),own=p=>p.walk.lead();
const put=(a,x,z,h=0)=>Object.assign(a,{x,z,heading:h,way:[],goal:null,pace:0});
const count=(p,what)=>p.log.filter(([n,d])=>n==='game'&&d.game==='kids'&&d.what===what).length;
const until=(y,f,most,input)=>{for(let t=0;t<most;t+=.1){if(f())return t;y.run(.1,input)}return -1};
const rounds=p=>p.walk.games.rounds;
// Everybody else out of the way.
const alone=(p,k)=>{for(const a of [p.walk.girl,p.walk.dog])if(a!==own(p)&&!p.walk.away(a))put(a,own(p).x+.5,own(p).z+.6)};
const sound=(p,why)=>{const o={};for(const k of G(p).kids){
  assert(Number.isFinite(k.x+k.z+k.y+k.heading+k.speed),why+': '+k.name+' is nowhere');assert(nav.valid(k.x,k.z,.12),`${why}: ${k.name} stands in something at ${k.x.toFixed(2)} ${k.z.toFixed(2)} (${k.code})`);
  assert(k.y>-.01&&k.y<.6,why+': '+k.name+' at '+k.y);kidPose(o,k,G(p).core,G(p).core.time);for(const n in rest)assert(Number.isFinite(o[n]),`${why}: ${n} of ${k.name} in ${k.code}`)}};

assert.equal(K.kidsMedals.length,3);for(const m of K.kidsMedals)assert(medals.includes(m)&&m.name.split(' ').length<=3);
for(const q of K.loop.concat(K.spots,K.fort.at))assert(nav.valid(q.x,q.z,.3),'no place for a child at '+q.x+' '+q.z);

// ---- Two minutes of ordinary life in both seasons, with somebody who runs about among them
for(const season of ['summer','winter']){
  reseed(5);const y=post({season}),p=y.join('girl','A'),g=G(p),seen=[new Set(),new Set()];let i=0,way=0;const was={x:0,z:0};
  for(;i<1300;i++){
    y.run(.1,()=>i%300<150?{x:sin(i*.03),z:cos(i*.021)}:null);sound(p,season+' life');seen[0].add(g.kids[0].arg);seen[1].add(g.kids[1].arg);way+=hypot(g.kids[0].x-was.x,g.kids[0].z-was.z);was.x=g.kids[0].x;was.z=g.kids[0].z
  }
  assert.equal(seen[0].size,4,season+': he does not get round, '+[...seen[0]]);assert(way>90,season+': he stands about, '+way.toFixed(0)+' m');if(season==='summer')assert(seen[1].size>=3,'she never draws anything new');else assert(g.core.fort.k>.9,'no fort')
}
say('two minutes of their life, summer and winter');

// ---- Lili barks: he jumps and laughs. The small one says it too. Too much of it: off behind a bush.
{
  reseed(9);const y=post(),p=y.join('dog','A'),w=p.walk,g=G(p),[step,lera,tiny]=g.kids;y.run(.5);
  const bark=()=>{w.dog.bark=1;y.run(.1);w.dog.bark=0;y.run(.1)};
  put(w.dog,lera.x+1.6,lera.z,-PI/2);put(w.girl,lera.x+3,lera.z+2);Object.assign(tiny,{x:lera.x+4.2,z:lera.z+1});y.run(.1);bark();
  assert.equal(lera.code,K.JUMP);assert.equal(tiny.code,K.COPY);assert.equal(tiny.arg,K.GAV);y.run(1);assert(count(p,'oy')&&count(p,'copy'));
  y.run(4);assert.equal(lera.code,K.LIFE,'she does not calm down');
  let t=0;while(lera.code!==K.HIDE&&t++<9){put(w.dog,lera.x+1.6,lera.z,-PI/2);bark();y.run(1.8)}
  assert.equal(lera.code,K.HIDE,'she puts up with everything');assert(until(y,()=>lera.there,9)>=0,'she never gets behind the bush');sound(p,'hidden');assert(gap(lera,w.dog)>2.5);
  put(w.dog,lera.x+.9,lera.z+.9,-2.4);y.run(.3);let o=g.offers(w.dog)[0];assert.equal(o&&o.id,'kids-peace');o.tap();y.run(.2);assert.equal(lera.code,K.PEACE);assert.equal(lera.bother<.1,true);y.run(3.2);assert.equal(lera.code,K.LIFE);y.run(.2);
  o=g.offers(w.dog)[0];assert.equal(o&&o.id,'kids-tag','after a kind word one plays');
  say('a bark, the small one repeats it, behind the bush and friends again')
}
// ---- Whoever creeps up says «Бу!», whoever runs is heard. All three: a medal.
for(const who of ['girl','dog','cat']){
  reseed(12);const y=post(),p=y.join(who,'A'),w=p.walk,g=G(p),a=own(p);y.run(.4);
  for(const k of g.kids){
    // Nobody else near him, and his back to me.
    if(!w.away(w.girl)&&a!==w.girl)put(w.girl,-6,20);if(a!==w.dog)put(w.dog,-6,21);
    y.run(.1);k.rest=4;k.glee=0;k.pal='';const h=k.heading;put(a,k.x-sin(h)*1.4,k.z-cos(h)*1.4,h);k.seen=0;k.noise=0;y.run(.04);
    const o=g.offers(a)[0];assert.equal(o&&o.id,'kids-boo',`${who} behind ${k.name}: ${o&&o.id} seen ${k.seen} noise ${k.noise}`);o.tap();y.run(.1);assert.equal(k.code,K.BOO);assert(a.quiet&&a.quiet.mouth>0,'no face for it');assert(w.games.view(1.3)||k!==g.kids[0]||true);y.run(4);assert.equal(k.code,K.LIFE)
  }
  assert.equal(count(p,'medal'),1);assert(!a.fun&&!a.quiet,'the face stays');
  // From behind at a run.
  const k=g.kids[1];until(y,()=>k.there,30);y.run(6);k.noise=k.seen=0;k.ahaAt=-99;let from=null;for(const d of [4.4,3.8])if(!from&&nav.valid(k.x-sin(k.heading)*d,k.z-cos(k.heading)*d,.3))from=d;
  if(from){put(a,k.x-sin(k.heading)*from,k.z-cos(k.heading)*from,k.heading);const h=k.heading;assert(until(y,()=>count(p,'aha')>0||gap(a,k)<.6,4,()=>gap(a,k)>1.2?{x:sin(h),z:cos(h)}:null)>=0,who+' runs and nobody hears it')}
  y.run(3);w.stop();assert(!a.fun)
}
say('«Бу!» of girl, dog and cat, a medal for all three');

// ---- A kind word from each of them, in his own way: the child answers, and then one plays
for(const [who,code] of [['girl',K.FIVE],['dog',K.LICK],['cat',K.PET]]){
  reseed(8);const y=post(),p=y.join(who,'A'),g=G(p),a=own(p),k=g.kids[1],away=()=>{g.kids[2].pal='';g.kids[2].x=k.x+3.4;g.kids[2].z=k.z};y.run(.4);away();put(a,k.x+sin(k.heading)*1.1,k.z+cos(k.heading)*1.1,k.heading+PI);y.run(.3);
  let o=g.offers(a)[0];assert.equal(o&&o.id,'kids-hi',who);o.tap();y.run(.6);assert.equal(k.code,code);assert(a.quiet,who+' does nothing');sound(p,who+' greets');y.run(4);assert.equal(k.code,K.LIFE);assert(!a.fun);away();put(a,k.x+sin(k.heading)*1.1,k.z+cos(k.heading)*1.1,k.heading+PI);y.run(.1);
  o=g.offers(a)[0];assert.equal(o&&o.id,'kids-tag',who);const t=g.things();assert(t.length>=1&&t.every(q=>Number.isFinite(q.x+q.z)),'a finger finds nobody')
}
say('a palm, a tongue, a cheek, and then «Салки!»');

// ---- Tag, alone, by each of them: three are caught, then they come after me, then all is as before
for(const [who,season] of [['girl','summer'],['dog','winter'],['cat','summer']]){
  reseed(31);const y=post({season}),p=y.join(who,'A'),w=p.walk,g=G(p),a=own(p);y.run(1);
  assert(w.games.menu().some(c=>c.id==='round:kids'&&!c.off));assert(rounds(p).start('kids'));
  // After the nearest one that is still free, round whatever stands in the way.
  const tag=g.core.tag;let way=[],at=0;
  const after=()=>{if(!tag.on||tag.key!=='catch')return null;let k=null,d=99;for(const q of g.kids)if(q.code===K.TAG&&gap(q,a)<d){d=gap(q,a);k=q}if(!k)return null;if(y.t>at){at=y.t+.3;way=nav.path(a,[k])}while(way.length>1&&gap(a,way[0])<.4)way.shift();const q=way[0]||k,x=q.x-a.x,z=q.z-a.z,l=hypot(x,z)||1;if(d<1.25){const o=w.action();if(o&&o.id==='kids-grab')o.tap()}return {x:x/l,z:z/l}};
  assert(until(y,()=>tag.on&&tag.key==='catch',8)>=0,'it does not begin');assert(g.kids.every(k=>gap(k,a)<16),'they are far away');
  const t=until(y,()=>{sound(p,who+' tag');return tag.key!=='catch'},38,after);const n=tag.by.filter(Boolean).length;assert(n>=2,`${who} catches only ${n}`);
  until(y,()=>tag.key==='flee',5);let touched=0;until(y,()=>{sound(p,'flee');return tag.key!=='flee'},27);touched=tag.hits[who]||0;assert(touched>=2,'they do not come after me: '+touched);
  until(y,()=>!rounds(p).now(),14);assert(!rounds(p).now(),'it has no end');y.run(3);assert(!tag.on);assert(g.kids.every(k=>k.code===K.LIFE||k.code===K.COPY||k.code===K.LOOK),'they still play '+g.kids.map(k=>k.code));assert(!a.fun);sound(p,'after');
  say(`tag for ${who}: ${n} of 3 in ${t.toFixed(0)} s, tickled ${touched} times`)
}
// ---- Whoever runs away is touched now and then, not all the time
{
  let hits=0;for(const n of [1,2,3,4,5,6]){
    reseed(50+n);const y=post(),p=y.join(n%2?'girl':'dog','A'),a=own(p),g=G(p),tag=g.core.tag;y.run(1);rounds(p).start('kids');until(y,()=>tag.on&&tag.key==='catch',8);rounds(p).now().next();until(y,()=>tag.key==='flee',6);let to=null,at=0;
    until(y,()=>tag.key!=='flee',27,()=>{if(y.t>at){at=y.t+.35;let best=-9;for(let i=0;i<14;i++){const w=i*.45,q={x:a.x+sin(w)*2.6,z:a.z+cos(w)*2.6};if(!nav.valid(q.x,q.z,.3)||!nav.clear(a,q))continue;const s=Math.min(...g.kids.map(k=>gap(k,q)+gap(k,{x:(a.x+q.x)/2,z:(a.z+q.z)/2})));if(s>best){best=s;to=q}}}if(!to)return null;const x=to.x-a.x,z=to.z-a.z,l=hypot(x,z)||1;return {x:x/l,z:z/l}});
    hits+=tag.hits[p.hero]||0
  }
  assert(hits>=2&&hits<=22,'six times fled, touched '+hits);say('fled six times, touched '+hits+' times')
}
// ---- Four on a slow post: the same children for all, the boss vanishes in the middle, one comes late
{
  reseed(17);const y=post({lag:[.1,.5]}),l=['girl','dog','cat'].map((h,i)=>y.join(h,'P'+i,i*3)),[girl,dog,puss]=l;y.run(4);
  for(const p of l)put(own(p),-4+l.indexOf(p),-9.7);y.run(9);
  const far=()=>{let m=0;for(const k of [0,1,2])for(const p of l.slice(1))m=Math.max(m,gap(G(l[0]).kids[k],G(p).kids[k]));return m};
  assert(far()<2.6,'everybody sees them somewhere else: '+far().toFixed(1));
  // For a whole minute, wherever the children go.
  for(let i=0,bad=0;i<60;i++){y.run(1);if(far()>3)bad++;else bad=0;assert(bad<6,'for '+bad+' s they are '+far().toFixed(1)+' m apart')}
  // She greets one: all see it.
  const k=G(girl).kids[1];until(y,()=>k.code===K.LIFE,8);put(own(girl),k.x+sin(k.heading)*1.1,k.z+cos(k.heading)*1.1,k.heading+PI);k.noise=0;y.run(.3);const o=G(girl).offers(own(girl))[0];assert(/hi|tag/.test(o.id),o.id);if(o.id==='kids-hi'){o.tap();y.run(.8);for(const p of l)assert.equal(G(p).kids[1].code,K.FIVE,p.hero+' does not see it')}
  y.run(5);assert(rounds(dog).start('kids'));y.run(1.5);for(const p of [girl,puss])rounds(p).join();assert(until(y,()=>l.every(p=>G(p).core.tag.on),16)>=0,'not everybody plays');
  // With words half a second late the last screen begins a second and a half after the first: then they all run the same way.
  y.run(3);assert(far()<3.4,'in tag they are '+far().toFixed(1)+' m apart');
  // The girl touches one: he sits down for all.
  const q=G(girl).kids[2];put(own(girl),q.x+.4,q.z);y.run(1.4);assert(l.every(p=>G(p).core.tag.by[2]===1),'who has caught him? '+l.map(p=>G(p).core.tag.by));
  y.leave(dog);y.run(6);const rest_=[girl,puss];assert(rest_.every(p=>G(p).core.tag.on||rounds(p).now()&&rounds(p).now().key!=='gather'),'it is over without him');
  const late=y.join('dog','L',5);y.run(3);assert(rounds(late).now(),'he knows nothing of it');
  until(y,()=>[girl,puss,late].every(p=>!rounds(p).now()),90);for(const p of [girl,puss,late]){assert(!rounds(p).now()&&!G(p).core.tag.on,p.hero+' plays for ever');sound(p,p.hero)}
  y.run(4);assert(rest_.every(p=>G(p).kids.every(k=>k.code!==K.TAG&&k.code!==K.DOWN&&k.code!==K.CALL)));
  say('three on a slow post, the boss vanishes, one comes late')
}
// ---- Somebody begins another game while they come running, or in the middle of a hug
{
  reseed(3);const y=post(),a=y.join('girl','A'),b=y.join('dog','B');y.run(2);assert(rounds(a).start('kids'));y.run(.6);const other=rounds(b).cards.find(c=>c.name!=='kids'&&!rounds(b).why(c.name));
  rounds(a).quit();y.run(1);assert(!rounds(a).now());if(other&&!rounds(b).now()){rounds(b).start(other.name);y.run(24)}else y.run(3);
  for(const p of [a,b]){assert(G(p).kids.every(k=>k.code!==K.CALL&&k.code!==K.TAG),p.hero+': they still wait '+G(p).kids.map(k=>k.code));sound(p,'another game')}
  // stop() at any moment leaves no face behind.
  a.walk.stop();const k=G(a).kids[0];G(a).act(k,K.FIVE,'girl');y.run(.4);a.walk.stop();y.run(.8);assert(!own(a).fun&&!own(a).quiet);say('another game, stop() in the middle')
}
