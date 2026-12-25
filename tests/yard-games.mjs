// The socket for new games (games.js, keep.js), and the pranks for one child alone.
import assert from 'node:assert/strict';
import {post,nav,random,gap} from './yard-post.mjs';
import {makeWalk} from '../src/yard/walk.js';
import {makeFriends} from '../src/yard/friends.js';
import {makeWinterPlay} from '../src/yard/winter-play.js';
import {makeAntics,yardPlace,lonely,kinds} from '../src/yard/antics.js';
import {length} from '../src/yard/films.js';
import {makeGames,list} from '../src/yard/games.js';
import {makeKeep,names} from '../src/yard/keep.js';

// ---- What stays in the yard
{
  let saved=null;const keep=makeKeep({read:()=>({slide:5,kitten:-3,house:'x',nobody:7}),write:v=>saved=v});
  assert.equal(keep.get('slide'),5);assert.equal(keep.get('kitten'),0);assert.equal(keep.get('house'),0);
  assert(keep.add('slide',1));assert(!keep.add('slide',1));assert.equal(saved.slide,7);assert(keep.has('slide',2)&&!keep.has('slide',3));
  keep.hear(1,12);assert.equal(keep.get('kitten'),12);keep.hear(99,1);keep.hear(1,NaN);assert.equal(keep.get('kitten'),12);
  assert(names.length<=20)
}
// ---- A made-up game goes through all hands
const seen=[];
const toy=({walk,emit,tell,keep})=>{
  let on=0;
  return {offers:lead=>walk.who==='dog'&&!on?[{id:'toy-go',label:'Го!',icon:'heart',at:lead,range:1,bias:-50,tap(){on=2;emit('go',{x:lead.x});tell(4,.25);keep.add('sun',3)}}]:[],
    busy:()=>on>0,prompt:()=>on?{id:'toy-more',label:'Ещё!',icon:'heart',at:walk.dog,tap(){on+=1}}:null,wish:()=>({id:'toy',icon:'heart',at:walk.dog,rank:on?0:2}),
    has:a=>on>0&&a===walk.dog,tick(dt){on=Math.max(0,on-dt)},jump:()=>on>0,voice:()=>false,tap:()=>on>0,release(){on=0},
    hear(hero,...v){seen.push([hero,...v])}}
};
{
  const y=post({games:[['toy',toy]]}),a=y.join('dog','A'),b=y.join('girl','B');y.run(1);
  let o=a.walk.action();assert.equal(o.id,'toy-go');assert(a.walk.use());assert(a.walk.games.busy());
  assert.equal(a.walk.action().id,'toy-more');assert.equal(a.walk.wish().id,'toy');assert(a.walk.hop(),'the arrow is its own');
  const x=a.walk.dog.x;y.run(.5,p=>p===a?{x:1,z:0}:null);assert(Math.abs(a.walk.dog.x-x)<.05,'the stick must not move a body that the game has');
  assert.deepEqual(seen[0],['dog',4,.25]);assert(b.keep.has('sun',3),'what one has made the other one sees');
  y.run(2.5);assert(!a.walk.games.busy());a.walk.use();assert(a.walk.games.busy());a.walk.stop();assert(!a.walk.games.busy(),'stop() ends it');
  // Whoever comes later hears of it as well, and brings his own.
  const c=y.join('cat','C');c.keep.add('snowman',2);y.run(2);assert(c.keep.has('sun',3)&&a.keep.has('snowman',2)&&b.keep.has('snowman',2))
}
// ---- One child alone: the same pranks as with others
for(const season of ['summer','winter'])for(const who of ['girl','dog','cat']){
  const log=[],emit=(n,d)=>log.push(n==='antic'?n+' '+d.kind+' '+d.h:n),w=makeWalk({nav,season,random,emit});w.nav=nav;
  w.guests=makeFriends({walk:w,nav,random,emit});w.tom=makeWinterPlay({walk:w,nav,season,random,emit});
  w.antics=makeAntics(yardPlace({random,walk:w,crew:lonely(w),nav,emit,winter:season==='winter'}));
  w.games=makeGames({walk:w,nav,season,random,keep:makeKeep(),emit});
  if(who!=='girl')w.swap(who);
  const run=(s,x=0,z=0)=>{for(let t=0;t<s;t+=1/30){w.tick(1/30,{x,z});for(const h of ['girl','dog','cat','red'])w.antics.look(h);for(const q of [w.girl,w.dog,w.cat])assert(Number.isFinite(q.x+q.z+q.y+q.heading))}};
  const met=new Set();run(1);
  for(let i=0;i<160;i++){const o=w.antics.offer();if(o){met.add(o.id);w.antics.use()}run(.3+random()*2.4,...(random()<.5?[0,0]:[random()*2-1,random()*2-1]));if(random()<.05)w.swap(['girl','dog','cat'][Math.floor(random()*3)])}
  assert(met.size>=5,who+' alone: '+[...met]);assert(log.some(l=>l.startsWith('antic ')),'no film')
}
// ---- Whoever walks against a round thing of a game is led round it, forward and never back, from every side
{
  const y=post({games:[['lump',()=>({lumps:()=>[{x:0,z:0,r:.5}]})]]}),g=y.join('dog','A').walk.games;
  for(let i=0;i<16;i++)for(const off of [-.3,-.04,.04,.3]){
    const h=i*Math.PI/8,fx=Math.sin(h),fz=Math.cos(h),p={x:-fx*1.2+fz*off,z:-fz*1.2-fx*off,heading:h};let t=0;
    for(;t<4&&p.x*fx+p.z*fz<.7;t+=.017){p.x+=fx*.017;p.z+=fz*.017;const from=p.x*fx+p.z*fz,x=p.x,z=p.z,l=Math.hypot(x,z);g.clear(p,.1);
      const out=l<.6?(x*fx+z*fz)/l*Math.min(.6-l,.09):0;assert(p.x*fx+p.z*fz>=from+out-1e-9,'pulled back at '+h+' '+off)}
    assert(t<4,'stuck at '+h+' '+off)
  }
}
for(const k of kinds)if(k&&!length[k])assert.fail('no length for '+k);
assert.equal(new Set(kinds).size,kinds.length);assert.equal(new Set(list.map(g=>g[0])).size,list.length);
console.log('PASS · the socket for new games, what stays in the yard, pranks for one')
