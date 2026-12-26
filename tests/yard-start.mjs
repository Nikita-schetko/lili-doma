// The first minutes: the order of the cards in «Во что поиграем?», what a friend plays, one tap into his game,
// and that nothing else is on the yellow button while a round gathers.
import assert from 'node:assert/strict';
import {post} from './yard-post.mjs';
import {arrange} from '../src/play-ui.js';

// ---- The order
{
  const c=(id,more)=>Object.assign({id,title:id},more);
  const list=[c('round:marks',{all:true}),c('round:seek',{all:true}),c('gym'),c('swing-pro',{pro:true,off:'x'}),c('sleigh-pro',{pro:true}),c('hunt',{off:'cat'}),c('new'),c('sleigh'),c('spin')];
  const ids=q=>q.map(([part,l])=>part+':'+l.map(g=>g.id).join());
  assert.deepEqual(ids(arrange(list)),['own:sleigh,spin,gym,sleigh-pro,new,hunt','all:round:seek,round:marks','shut:swing-pro'],'alone');
  assert.deepEqual(ids(arrange(list,true)).map(q=>q.split(':')[0]),['all','own','shut'],'with friends');
  list[8].mates=[{hero:'cat',name:'Аня'}];const now=arrange(list,true);assert.equal(now[0][0],'mates');assert.equal(now[0][1][0].id,'spin');
  assert.equal(now.reduce((n,q)=>n+q[1].length,0),list.length,'every card once');assert.deepEqual(arrange([]),[]);
  assert.equal(ids(arrange([c('flat:out',{out:true})].concat(list))).pop(),'out:flat:out')
}
// ---- A friend on the carousel, and the way to him
{
  const y=post(),a=y.join('girl','A'),b=y.join('dog','B');y.run(1.2);
  const spin=w=>w.games.menu().find(c=>c.id==='spin');assert.equal(b.walk.games.plays('girl'),'');
  const ride=p=>{const c=spin(p.walk),l=p.walk.lead();l.x=c.at.x;l.z=c.at.z;c.then()};
  ride(a);y.run(3);assert.equal(a.walk.games.plays('girl'),'spin');assert.equal(b.walk.games.plays('girl'),'spin','he does not see what she plays');
  assert.equal(spin(b.walk).game,'spin');assert.equal(spin(b.walk).off,'');ride(b);y.run(3);assert(b.walk.games.busy());assert.equal(a.walk.games.plays('dog'),'spin');
  a.walk.stop();b.walk.stop();y.run(2);assert.equal(b.walk.games.plays('girl'),'')
}
// ---- A round gathers: the card of it lets in, whoever is in has no other yellow button
{
  const y=post(),a=y.join('girl','A'),b=y.join('dog','B');y.run(1.2);
  const card=w=>w.games.menu().find(c=>c.id==='round:worm');
  a.walk.games.rounds.start('worm');y.run(.6);assert(a.walk.games.waits()&&!b.walk.games.waits());
  assert.equal(card(b.walk).off,'','the card of the round does not let her in');assert.equal(b.walk.games.plays('girl'),'worm');
  assert.equal(b.walk.games.menu().filter(c=>c.all&&!c.off).length,1,'a second round');
  card(b.walk).go();y.run(.5);assert(b.walk.games.waits());assert.equal(a.walk.games.plays('dog'),'worm');
  // At the carousel, at the swings: still nothing but the round.
  for(const [x,z] of [[6,-2],[9,-7],[-7,-7]]){const l=b.walk.lead();l.x=x;l.z=z;y.run(.1);const o=b.walk.action();assert(!o||/^round-/.test(o.id),'while they wait: '+(o&&o.id))}
  for(let i=0;i<40&&b.walk.games.waits();i++)y.run(.5);assert.equal(b.walk.games.only(),'worm');assert(!b.walk.games.waits())
}
// ---- Played to its end: once more with one finger, for a while. Not after a cross.
{
  const y=post(),a=y.join('girl','A'),b=y.join('dog','B'),R=p=>p.walk.games.rounds;y.run(1);
  R(a).start('potato');y.run(.5);R(b).join();assert(!R(a).encore());for(let i=0;i<500&&R(a).now();i++)y.run(.5);y.run(1);
  assert(R(a).encore()&&R(a).encore().name==='potato'&&R(b).encore());R(b).start(R(b).encore().name);y.run(.6);assert.equal(R(a).now().name,'potato');assert(R(a).open()&&!R(a).encore()&&!R(b).encore());
  R(a).join();y.run(.5);R(a).quit();R(b).quit();y.run(3);assert(!R(a).encore()&&!R(b).encore(),'again after a cross')
}
console.log('yard start: ok');
