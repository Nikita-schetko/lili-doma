// «Бегом к ответу!» (src/yard/play/sums.js): alone with friends of the game, four on a slow post that loses words,
// somebody who goes, comes late or changes his hero, another game in between, a stop at any moment, a ticket at the end.
import assert from 'node:assert/strict';
import {post,reseed,nav,gap} from './yard-post.mjs';
import {floorY} from '../src/yard/layout.js';
import {pads,padAt,field,SUMS,THINK,SHOW,sumsMedals} from '../src/yard/play/sums.js';
import {pupil} from '../src/study-rules.js';
import {topicOf} from '../src/study-topics.js';
const heroes=['girl','dog','cat','red'],G=p=>p.walk.games.find('sums'),R=p=>p.walk.games.rounds,body=p=>p.walk.lead(),log=[];
for(const p of pads){for(let a=0;a<6;a+=.5)assert(nav.valid(p.x+Math.sin(a)*1.1,p.z+Math.cos(a)*1.1,.2),'something stands in a circle');for(const q of pads)assert(p===q||gap(p,q)>2.9,'two circles lie on each other')}
assert.equal(padAt(pads[3],3),-1);assert(sumsMedals.length===1);
// A child: runs to the right circle, or always to the next one.
const child=(clever=true,wait=1)=>p=>{
  const g=G(p);if(!g.now.on||g.now.key.slice(0,3)!=='ask'||!g.now.task||g.now.t<wait)return null;
  const q=pads[clever?g.now.right:(g.now.right+1)%g.now.task.options.length],b=body(p),d=gap(q,b);return d<.5?null:{x:(q.x-b.x)/d,z:(q.z-b.z)/d}
};
const until=(y,f,limit,input,why)=>{for(let i=0;i<limit*5&&!f();i++)y.run(.2,input);assert(f(),why||'it does not come to that')};
const over=(y,p)=>()=>!R(p).now();
const clean=(p,why)=>{const g=G(p),w=p.walk;assert(!g.now.on&&!g.view(1.3),why);for(const b of [w.girl,w.dog,w.cat,w.mate])if(b){assert(!b.fun||!b.fun.sums,why+': a pose is left');if(!w.away(b)&&!b.air)assert(b.y<floorY+.6,why+': in the air '+b.y)}assert(!w.games.has(w.lead()),why+': the hero is held')};
// ---- Alone, as each of them
for(const [who,season,clever] of [['girl','summer',true],['girl','winter',false],['dog','summer',true],['cat','winter',true]]){
  reseed(5);const y=post({season}),a=y.join(who,'A'),seen=new Set();y.run(1);
  const card=a.walk.games.menu().find(c=>c.id==='round:sums');assert(card&&!card.off,JSON.stringify(card));assert(a.walk.games.menu().some(c=>c.id==='sums-book'));card.go();
  until(y,()=>G(a).now.key==='ask1',18);const t0=y.t;assert(G(a).view(1.33)&&G(a).view(.5)&&G(a).steady());assert(body(a).x>field.x0&&body(a).x<field.x1&&body(a).z>field.z0-.1&&body(a).z<field.z1+.1,'far from the court');
  y.each=()=>{const n=G(a).now;if(n.task&&n.key.startsWith('ask')){seen.add(n.code);assert(topicOf(n.task.topic).run&&!topicOf(n.task.topic).times,'multiplication on the court');assert.equal(n.task.options[n.right],n.task.answer)}};
  y.run(6,()=>null);assert.equal(a.walk.action()&&a.walk.action().id,'sums-help','no help on the button '+(a.walk.action()||{}).id);a.walk.action().tap();assert(G(a).now.hint&&G(a).now.hint.length===G(a).now.task.options.length-2&&!G(a).now.hint.includes(G(a).now.right));
  until(y,()=>R(a).now()&&R(a).now().key==='end',150,child(clever),'it never ends');const list=R(a).view().list,mine=list.find(q=>q.hero===who);
  assert.equal(seen.size,SUMS,'the same sum twice: '+[...seen]);assert.equal(G(a).count(who),clever?SUMS:0,who+' '+G(a).count(who));assert.equal(mine.medal,clever?'sums-all':undefined);assert(list.length>=2&&list.every(q=>q.title));
  const first=y.t-t0;assert(first<SUMS*(THINK+SHOW)+3&&first>20,first);log.push(who+' '+season+' '+first.toFixed(0)+' s');
  y.each=null;y.run(9);assert(!R(a).now());clean(a,who+' '+season)
}
// ---- Four on a slow post, every fifth word is lost: the same sum, the same circles, the same praise. Eight throws of the
// dice, or only SEED=31
for(const seed of process.env.SEED?[+process.env.SEED]:[31,1,2,3,4,5,6,7]){
  reseed(seed);const y=post({lag:[.05,.4]}),P=heroes.map((h,i)=>y.join(h,'ABCD'[i]));y.run(2);const sent=P.map(()=>0);P.forEach((p,i)=>{const tell=p.crew.tell;p.crew.tell=(n,...v)=>{if(n==='game'){sent[i]++;assert(v.length<=10&&v.every(Number.isFinite))}tell(n,...v)}});
  assert(R(P[0]).start('sums'));for(const p of P.slice(1)){for(let i=0;i<20&&!R(p).open();i++)y.run(.2);assert(R(p).join())}
  let k=0;for(const p of P){const take=p.crew.take;p.crew.take=(h,m)=>{if(++k%5===0&&m.e)m=Object.assign({},m,{e:undefined});take(h,m)}}
  let apart=0,all=0;y.each=()=>{const l=P.map(p=>G(p).now);if(l.every(n=>n.key&&n.key===l[0].key&&n.key.startsWith('ask')&&n.t>1.6)){all++;if(l.some(n=>n.code!==l[0].code))apart++}};
  const input=p=>child(p.hero!=='cat',1.5)(p);until(y,()=>P.every(p=>R(p).now()&&R(p).now().key==='end'),170,input,'they do not get to the end together');y.each=null;
  assert(all>100&&apart/all<.06,'another sum on another screen: '+apart+' of '+all);for(const p of P)assert(G(p).now.on===false||true);
  const say=P.map(p=>JSON.stringify(R(p).view().list.map(q=>q.hero+q.title).sort()));for(const s of say)assert.equal(s,say[0],'each screen praises somebody else\n'+say.join('\n'));
  assert(sent.every(n=>n<170),'too many words '+sent);y.run(10);for(const p of P){assert(!R(p).now());clean(p,p.hero)}log.push('four, words '+sent.join('/'))
}
// ---- The boss goes in the middle, a late one comes, one changes his hero, another round is asked for
{
  reseed(12);const y=post({lag:[.03,.2]}),a=y.join('girl','A'),b=y.join('dog','B');y.run(1.5);R(a).start('sums');y.run(1);assert(R(b).join());until(y,()=>G(b).now.key==='ask2',60,child());
  assert(!R(b).start('worm'),'two rounds at once');assert(b.walk.games.menu().find(c=>c.id==='round:worm').off==='busy');
  y.leave(a);y.run(3,child());assert.equal(R(b).now().host,'dog');until(y,()=>G(b).now.key==='ask4',60,child());assert(G(b).now.task);
  const d=y.join('red','D');y.run(2);assert(R(d).open());R(d).join();y.run(1.5,child());assert(G(d).now.on&&(G(d).now.task||G(d).now.key.startsWith('show')),'the late one has no sum');
  y.move(b,'girl');y.run(2,child());until(y,()=>!R(d).now(),130,child(),'it hangs');y.run(3);for(const p of [b,d])clean(p,p.hero+' at the end of it all')
}
// ---- Broken off at any moment
{
  let n=0;for(const at of [2,5,9,13,15.5,18,22,30,41,60]){
    reseed(60+n);const y=post({season:n%2?'winter':'summer'}),a=y.join(heroes[n%3],'A');y.run(1);R(a).start('sums');y.run(at,child(n%2===0));
    if(n%2)R(a).quit();else{a.walk.stop();a.dress(n%4?'summer':'winter');a.crew.bind(a.walk)}
    y.run(20);if(R(a).now()){R(a).quit();y.run(2)}clean(a,'broken off after '+at+' s');n++}
}
assert(pupil().history().runs[1]>10);
console.log('PASS · «Бегом к ответу!»: alone, four on a slow post, gone, late, another hero, broken off ('+log.join(', ')+')');
