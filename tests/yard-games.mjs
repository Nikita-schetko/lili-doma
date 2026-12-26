// The socket for new games (games.js, keep.js), and the pranks for one child alone.
import assert from 'node:assert/strict';
import {post,nav,random,reseed,gap} from './yard-post.mjs';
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
// ---- A round and whoever is in the middle of a game: he is asked with the pink button, his yellow one stays his
// own, and he gets off cleanly. So does whoever calls. And a thumb that goes on pressing is not up again at once.
{
  const rides=[['summer','swing',g=>g.sit()],['summer','spin',g=>g.sit()],['summer','gym',g=>g.come(0)],['summer','climb',g=>g.come()],['summer','bike',g=>g.mount()],['winter','sleigh',g=>g.call()]];
  const stands=(p,why)=>{const w=p.walk,b=w.girl,left=w.games.all.filter(g=>g.busy&&g.busy()&&!g.round).map(g=>g.name);assert(!left.length,why+': still busy with '+left);assert(b.y<.1&&!b.perch&&!b.tilt&&!b.tumble,why+': she hangs at '+b.y);assert(nav.valid(b.x,b.z,.15),why+': she stands in something '+b.x.toFixed(2)+' '+b.z.toFixed(2))};
  for(const [season,name,begin] of rides)for(const calls of [false,true]){
    reseed(3);const y=post({season}),a=y.join('girl','A'),b=y.join('cat','B'),w=a.walk,g=w.games.find(name),R=p=>p.walk.games.rounds,why=season+' '+name+(calls?' calls':' is called');y.run(1);
    const at=g.menu().find(c=>c.id===name).at||g.b;Object.assign(w.girl,{x:at.x,z:at.z,way:[],goal:null});Object.assign(w.dog,{x:at.x+1.2,z:at.z,way:[],goal:null});y.run(.3);
    const first=w.action();begin(g);y.run(4);assert(w.games.busy(),why+': she does not get on');assert(!w.games.pink()||w.games.pink().id!=='round-come',why);
    const round=season==='winter'?'worm':'kids';
    if(calls)assert(R(a).start(round),why+': '+R(a).why(round));
    else{
      assert(R(b).start(round),why+': '+R(b).why(round));y.run(1);
      const q=w.games.pink(),o=w.action();assert(q&&q.id==='round-come'&&q.label==='Играю!'&&q.icon,why+': nobody asks her');assert(!o||o.id!=='round-join',why+': her own button is gone');
      assert.equal(w.antics.button().id,'round-come',why);assert(w.antics.press(),why)
    }
    assert(R(a).now().in('girl'),why);stands(a,why);y.run(.4);stands(a,why);assert(R(b).now()&&R(b).now().id===R(a).now().id,why);y.run(1.2);assert(R(b).now().in('girl'),why+': the others do not know it');
    for(let t=0;t<14&&R(a).now().at===0;t+=.5)y.run(.5);assert.equal(R(a).only(),round,why+': it does not begin for her');stands(a,why)
  }
  for(const [season,name,begin] of rides){
    reseed(4);const y=post({season}),a=y.join('girl','A'),w=a.walk,g=w.games.find(name);y.run(1);const at=g.menu().find(c=>c.id===name).at||g.b;
    Object.assign(w.girl,{x:at.x,z:at.z,way:[],goal:null});Object.assign(w.dog,{x:at.x+1.2,z:at.z,way:[],goal:null});y.run(.3);const mine=()=>w.games.offers(w.girl).filter(o=>o.ride&&new RegExp('^'+name).test(o.id));
    begin(g);y.run(4);w.stop();y.run(.2);assert.equal(mine().length,0,name+' is offered again at once');y.run(3.4);Object.assign(w.girl,{x:at.x,z:at.z,way:[],goal:null});y.run(.2);assert(mine().length,name+' is never offered again')
  }
}
// ---- Another portrait in the middle of her jump below the hoop: she comes down all the same
for(const to of ['dog','cat'])for(const at of [.05,.2,.35,.5]){
  reseed(6);const y=post({season:'summer'}),p=y.join('girl','A'),w=p.walk,h=w.games.find('hoop');y.run(1);Object.assign(w.girl,{x:h.home.x,z:h.home.z-1,way:[],goal:null});y.run(.2);w.games.offers(w.girl).find(o=>o.id==='hoop-go').tap();y.run(4);
  assert(w.hop());y.run(at);assert(w.girl.y>.1||at<.1,'she does not jump');w.swap(to);assert.equal(w.who,to==='dog'?'dog':'cat');y.run(.8);assert(w.girl.y<.05&&!w.girl.air,'she hangs in the air at '+w.girl.y.toFixed(2)+' after '+at+' → '+to);assert(!w.games.has(w.girl)||w.games.find('hoop').has(w.girl))
}
// ---- «Замри!» pressed in the very first step of the statues: everybody is still somewhere, see check() in yard-post.mjs
{
  reseed(7);const y=post({season:'summer'}),p=y.join('dog','A'),w=p.walk;y.run(1);assert(w.games.rounds.start('statue'));for(let i=0;i<30*22;i++){y.run(1/30);w.use();w.hop()}assert(w.games.rounds.only()==='statue')
}
// ---- A cat in the middle of a scene of his own, as when he creeps up on the pigeons: somebody calls, and he can say yes
{
  reseed(9);const y=post({season:'summer'}),a=y.join('girl','A'),b=y.join('cat','B');y.run(1.5);assert(b.walk.play('guest',function*(k){yield* k.wait(9)}));y.run(.3);assert(b.walk.busy());
  assert(a.walk.games.rounds.start('marks'));y.run(1);const q=b.walk.games.pink();assert(q&&q.id==='round-come','nobody asks him');assert(b.walk.antics.press());y.run(.3);assert(!b.walk.busy()&&b.walk.games.rounds.now().in('cat'));
}
for(const k of kinds)if(k&&!length[k])assert.fail('no length for '+k);
assert.equal(new Set(kinds).size,kinds.length);assert.equal(new Set(list.map(g=>g[0])).size,list.length);
console.log('PASS · the socket for new games, what stays in the yard, pranks for one')
