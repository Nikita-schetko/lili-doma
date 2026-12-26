// A game for everybody (src/rounds.js): the call, the phases, whoever comes late or leaves in the middle,
// the boss who goes away, two calls at once, one child alone with friends of the game. Four yards in Node.
import assert from 'node:assert/strict';
import {post,reseed} from './yard-post.mjs';
import {makeMedals} from '../src/medals.js';

const log=[];
const toy=({walk,emit,tell,rounds})=>{
  const me={begun:0,ended:0,phases:[],heard:0};
  return {me,round:{title:'Проба',icon:'heart',words:'Бегаем',min:2,max:4,bots:true,phases:[['run',12],['rest',5]],pranks:false,
      begin(r){me.begun++;me.order=r.order.slice()},phase(r,name,late){me.phases.push(name+(late?'*':''))},tick(r,dt){me.ticks=(me.ticks||0)+1;if(r.boss()&&r.key==='run'&&r.t>6&&!r.extra)r.share(42)},
      join(r,h){me.joined=h},part(r,h){me.left=h},extra(r){me.extra=r.extra},end(){me.ended++},
      awards:r=>r.players().map(h=>({hero:h,title:'Самый '+h,icon:'heart',medal:'toy'}))},
    offers:lead=>rounds.now()&&rounds.now().key==='run'?[{id:'toy-hop',label:'Прыг',icon:'heart',at:lead,range:2,bias:0,tap(){tell(5)}}]:[],
    wish:()=>null,hear(h,n){if(n===5)me.heard++}}
};
const games=[['rounds',()=>({})],['toy',toy]],T=p=>p.walk.games.find('toy').me,R=p=>p.walk.games.rounds;
// ---- Three play, one comes in the middle, the boss leaves
{
  reseed();const y=post({games,lag:[.03,.3]}),a=y.join('girl','A'),b=y.join('dog','B'),c=y.join('cat','C');y.run(2);
  assert.equal(R(a).why('toy'),'');assert(R(a).start('toy'));assert(!R(a).start('toy'));y.run(1);
  for(const p of [b,c]){assert(R(p).now(),p.hero+' hears the call');const o=p.walk.action();assert.equal(o.id,'round-join');o.tap()}
  y.run(1.2);for(const p of [a,b,c])assert.deepEqual(R(p).now().players().slice().sort(),['cat','dog','girl'],p.hero);
  y.run(5.5);for(const p of [a,b,c]){assert.equal(R(p).now().key,'run',p.hero);assert.equal(T(p).begun,1);assert.equal(R(p).only(),'toy')}
  assert.deepEqual(T(a).order,T(b).order);assert.deepEqual(T(a).order,T(c).order);
  // Nothing else is offered, nobody plays pranks.
  for(const p of [a,b,c]){assert(['toy-hop'].includes(p.walk.action().id),p.walk.action().id);assert(!p.walk.antics.offer());assert.equal(p.walk.wish(),null)}
  b.walk.action().tap();y.run(1);assert(T(a).heard===1&&T(c).heard===1);
  const d=y.join('red','D');y.run(2.2);assert(R(d).now()&&R(d).open(),'late, but he may still play');d.walk.action().tap();y.run(1.5);
  for(const p of [a,b,c,d])assert(R(p).now().in('red'),p.hero+' knows of him');assert.equal(T(a).joined,'red');
  y.run(2);for(const p of [a,b,c,d])assert.equal(R(p).now().extra,42);
  y.leave(a);y.run(7.4);for(const p of [b,c,d]){const r=R(p).now();assert(r,'it goes on without the first boss');assert.equal(r.host,'dog');assert.equal(r.key,'rest')}
  // The girl has no player any more, but the game may lead her on.
  y.run(5.5);for(const p of [b,c,d]){assert.equal(R(p).now().key,'end',p.hero);assert(R(p).view().list.length>=3);assert.equal(T(p).ended,1)}
  y.run(8);for(const p of [b,c,d]){assert(!R(p).now());assert.equal(T(p).ended,1);assert.equal(R(p).only(),'')}
  const most=Math.max(...[a,b,c,d].map(p=>Math.max(...p.sizes)));assert(most<1024);log.push('longest message '+most)
}
// ---- Two calls at the same moment, and a no
{
  reseed(5);const y=post({games,lag:[.1,.35]}),a=y.join('girl','A'),b=y.join('dog','B');y.run(2);
  assert(R(a).start('toy'));assert(R(b).start('toy'));y.run(1.5);
  assert.equal(R(a).now().id,R(b).now().id,'one game, not two');assert.equal(R(a).now().host,'girl');assert(R(b).now().in('dog'),'he wanted to play anyway');
  y.run(6);assert.equal(R(b).now().key,'run');assert(R(b).quit());assert.equal(R(b).only(),'');y.run(1);assert(!R(a).now().in('dog')||!R(a).now().live('dog'));
  assert(R(a).quit());y.run(2);assert(!R(a).now()&&!R(b).now());assert(T(a).ended===1&&T(b).ended===1,'everything is put back')
}
// ---- One child alone: the friends whom the game leads come along
{
  reseed(9);const y=post({games}),a=y.join('girl','A');y.run(2);assert(R(a).start('toy'));y.run(4.5);
  assert.equal(R(a).now().key,'run');assert(R(a).now().in('dog'));assert(a.walk.games.drafted(a.walk.dog));y.run(19);assert(R(a).now().key==='end');y.run(8);assert(!R(a).now())
}
// ---- Messages get lost now and then: all of them still end together
{
  reseed(12);const y=post({games,lag:[.05,.4]}),list=[y.join('girl','A'),y.join('dog','B'),y.join('cat','C')];y.run(2);
  for(const p of list){const take=p.crew.take;let n=0;p.crew.take=(h,m)=>{if(++n%4===0&&m.e)m=Object.assign({},m,{e:undefined});take(h,m)}}
  R(list[1]).start('toy');for(let i=0;i<8;i++){y.run(.4);for(const p of list)if(R(p).open())R(p).join()}
  y.run(8);for(const p of list)assert.equal(R(p).now()&&R(p).now().key,'run',p.hero);y.run(30);for(const p of list){assert(!R(p).now(),p.hero);assert.equal(T(p).ended,1)}
}
// ---- Medals
{
  let kept=null,shown=[],t=0;const m=makeMedals({all:[{id:'a',name:'А',hint:'',icon:'heart'}],read:()=>({a:2,b:9}),write:v=>kept=v,show:q=>shown.push(q),now:()=>t});
  assert.equal(m.count('a'),2);assert(m.give('a'));assert(!m.give('a'),'the same deed');t=9;assert(m.give('a'));assert.equal(kept.a,4);assert(!m.give('b'));assert(!shown[0].first)
}
// ---- Two bosses for a moment, a page was too slow. For one of them it is over: then it is over for both, and once only
{
  reseed(21);const y=post({games,lag:[.05,.2]}),a=y.join('girl','A'),b=y.join('dog','B');y.run(2);assert(R(a).start('toy'));y.run(1);b.walk.action().tap();y.run(8);
  for(const p of [a,b])assert.equal(R(p).now().key,'run');R(b).now().host='dog';assert(R(b).now().next()&&R(b).now().next());assert.equal(R(b).now().key,'end');
  y.run(1);for(const p of [a,b]){assert.equal(R(p).now().key,'end',p.hero+' plays on');assert.equal(T(p).begun,1);assert.equal(T(p).ended,1,p.hero)}
  y.run(12);for(const p of [a,b]){assert(!R(p).now());assert.equal(T(p).ended,1,p.hero+': it ends twice')}
}
console.log('PASS · rounds: the call, the phases, late, away, alone, two at once, lost words, medals ('+log.join(', ')+')');
