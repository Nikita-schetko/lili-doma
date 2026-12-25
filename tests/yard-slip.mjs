// «С горки на попе» in Node: the hill and its lanes, the balance for good and bad hands, one to four players,
// friends led by the game, the snowman and the bang, somebody who vanishes in the middle, the ring beside it
// and other games at the same time. No page and no network, see yard-post.mjs.
import assert from 'node:assert/strict';
import {post,nav,gap,reseed} from './yard-post.mjs';
import {list} from '../src/yard/games.js';
import {slipMedals} from '../src/yard/play/slip.js';
import * as R from '../src/yard/play/slip-run.js';
import * as F from '../src/yard/play/slip-films.js';
import * as S from '../src/yard/sled-films.js';
import * as W from '../src/yard/play/sleigh-lap.js';

const heroes=['girl','dog','cat','red'],stay={x:0,z:0},{sin,cos,abs,hypot,sign,min,max}=Math;
const G=p=>p.walk.games.find('slip'),ring=p=>p.walk.games.find('sled'),slot=(p,h)=>p.walk[h==='red'||h==='cat'?h===(p.walk.skin||'cat')?'tom':'mate':h];
const body=(p,h)=>h==='girl'?p.walk.girl:h==='dog'?p.walk.dog:h===(p.walk.skin||'cat')?p.walk.cat:p.walk.mate;
const events=(p,what)=>p.log.filter(q=>q[0]==='game'&&q[1].game==='slip'&&(!what||q[1].what===what)).map(q=>q[1]);
const say=t=>console.log('ok',t),yard=(...who)=>{const y=post({season:'winter'});for(const h of who)y.join(h,h);y.run(1.2);return y};
function until(y,f,most,input){for(let t=0;t<most;t+=.1){if(f())return t;y.run(.1,input)}return -1}
// Everybody up there beside the place, on every screen the same.
const spots={girl:[-.8,-.1],dog:[-1.3,.4],cat:[-1.5,-.5],red:[-2.0,.1]};
function gather(y){y.players.forEach(p=>{p.walk.stop();for(const h of heroes){const b=body(p,h),q=R.at(R.sOf(R.home.x,R.home.z)+spots[h][0],2.05+spots[h][1]);if(b)Object.assign(b,{x:q.x,z:q.z,y:.018,floor:.018,heading:0,goal:null,way:[]})}});y.run(.5)}
function press(p,id){const a=p.walk.action();assert(a&&(!id||a.id===id),`${p.hero}: instead of ${id} there is ${a&&a.id}`);assert(a.tap!==undefined);a.tap();return a}
// The stick, straight across the hill: 1 to the left.
const across=k=>({x:cos(R.down)*k,z:-sin(R.down)*k});
const steady=(y,p)=>()=>{const a=G(p).run.acts[p.hero];return a&&a.stage==='slide'&&a.o.mode==='sit'&&abs(a.o.bal+a.o.w*.1)>.16?across(-sign(a.o.bal)):stay};
function grounded(p,why){
  for(const h of heroes){
    const b=body(p,h);if(!b||(h==='cat'||h==='red')&&!(slot(p,h)&&slot(p,h).out))continue;
    assert(!b.fun||!b.fun.slip,`${why}: ${h} still sits`);assert(!b.tilt&&!b.bank&&!b.tumble&&!b.sink,`${why}: ${h} is askew`);assert(!b.fx||!b.fx.slip,`${why}: ${h} keeps the snow`);
    if(p.walk.away(b)||b.perch)continue;assert(abs(b.y-.018)<.03||b.air,`${why}: ${h} hangs at ${b.y}`);assert(nav.valid(b.x,b.z,.15),`${why}: ${h} stands in something ${b.x.toFixed(1)} ${b.z.toFixed(1)}`)
  }
  assert(!Object.keys(G(p).run.acts).length&&G(p).my.on!=='go',`${why}: the slide goes on`);assert(!G(p).view()&&!G(p).gauge(),`${why}: lens or scale are left`)
}
function fine(p){const g=G(p);for(const h in g.run.acts){const a=g.run.acts[h],b=body(p,h);for(const k in a.o)assert(typeof a.o[k]!=='number'||Number.isFinite(a.o[k]),`${h} ${k}`);assert(Number.isFinite(b.x+b.z+b.y+b.heading+(b.tilt||0)+(b.bank||0)),h);if(b.fun)for(const k in b.fun)assert(typeof b.fun[k]!=='number'||Number.isFinite(b.fun[k])&&abs(b.fun[k])<8,`${h} ${k}=${b.fun[k]}`)}}

// ---- The place: free lanes, away from the ring, its heap and the way of the sledge
assert(list.some(g=>g[0]==='slip'));assert.equal(new Set(slipMedals.map(m=>m.id)).size,3);assert(slipMedals.every(m=>m.name&&m.hint&&!/-icon/.test(m.icon)));
for(const h of heroes){
  for(let s=R.starts[h][0];s<=R.LAST;s+=.1)for(const e of [-.2,.2]){const q=R.at(s,R.laneAt(h,s)+e);assert(nav.valid(q.x,q.z,.2),`the lane of ${h} is blocked at ${s.toFixed(1)} ${(R.laneAt(h,s)+e).toFixed(1)}`);assert(S.rim(q.x,q.z)>1.12,`the lane of ${h} goes through the heap`)}
  assert(R.starts[h][1]-.3>S.rest.big[1]+.95,`${h} sits on the ring`)
}
for(let s=-23.3;s<R.LAST;s+=.1)for(const u of [R.inside(-9,s),R.inside(9,s)]){const q=R.at(s,u);assert(nav.valid(q.x,q.z,.18)&&S.rim(q.x,q.z)>1.12,`whoever leans drifts into something at ${s.toFixed(1)} ${u.toFixed(2)}`)}
for(let i=W.top+1;i<=W.foot;i++){const s=R.sOf(W.way[i].x,W.way[i].z);if(s>-24.5&&s<4)assert(R.uOf(W.way[i].x,W.way[i].z)<-1.5,'the sledge comes through the lanes')}
say('four lanes, clear of the ring, the heap and the way of the sledge');

// ---- The balance. Hands off: over one goes once or twice, and gets down all the same.
{
  function ride(o){const q=R.fresh('girl',o.seed);q.v=1.7;const seen=[];let next=1,t=0;for(;t<30;t+=1/60){seen.push(q.bal);const b=seen[max(0,seen.length-1-Math.round(o.late*60))];if(o.push&&t>next&&abs(b)<.2){next=t+.5;R.paddle(q,Math.floor(t*7)%2?1:-1)}if(R.slide(q,1/60,o.none?0:abs(b)>.2?-sign(b)*.85:0)==='stop')break}return {s:q.s,f:q.flips,t}}
  const many=o=>{const l=[];for(let i=0;i<50;i++)l.push(ride({seed:i/50+.007,...o}));const m=k=>l.reduce((a,b)=>a+b[k],0)/l.length;return {s:m('s'),f:m('f'),t:m('t'),clean:l.filter(q=>!q.f).length,gold:l.filter(q=>q.s>=R.GOLD).length,least:min(...l.map(q=>q.s)),slow:max(...l.map(q=>q.t))}};
  const none=many({late:0,none:true}),child=many({late:.35}),calm=many({late:.25}),brave=many({late:.2,push:true});
  assert(none.f>.8&&none.f<2.5,'hands off: '+none.f);assert(child.f<none.f&&child.clean>8,'a child falls as often as nobody at all');assert(calm.clean>35,'a calm hand: '+calm.clean);assert(calm.s>none.s+.8,'the balance is worth nothing');
  assert(!calm.gold&&brave.gold>12,`gold is only for whoever pushes: ${calm.gold}, ${brave.gold}`);assert(brave.s>calm.s+.7);assert(none.least>R.FOOT&&none.slow<11,'somebody gets stuck on the hill');
  // Two side by side who lean towards each other push each other off.
  const q=R.fresh('girl',.3);q.t=3;assert(R.knock(q,.1,.3)&&q.w<0&&!R.knock(q,.1,.3),'no bump');assert(!R.knock(R.fresh('dog',.3),2,.3));
  say(`the balance: hands off ${none.f.toFixed(1)} tumbles and ${none.s.toFixed(1)} m, a child ${child.f.toFixed(1)} and ${child.s.toFixed(1)}, a calm hand ${calm.s.toFixed(1)}, with pushes ${brave.s.toFixed(1)}, gold ${brave.gold} of 50`)
}

// ---- One player, each of the four, the others are led by the game
for(const h of heroes){
  reseed(31+heroes.indexOf(h));const y=yard(h),[p]=y.players;gather(y);press(p,'slip-go');
  assert(until(y,()=>G(p).run.acts[h]&&G(p).run.acts[h].stage==='sit',5)>=0,h+' does not sit down');assert(G(p).view(),'no lens');
  const t=until(y,()=>G(p).run.acts[h].stage==='slide',9);assert(t>=0,h+' does not go off by himself');assert(G(p).gauge(),'no scale');
  const crew=Object.keys(G(p).run.acts);assert(crew.length>1,h+' is alone up there: nobody comes along');
  assert(until(y,()=>{fine(p);return G(p).run.acts[h].stage==='man'},14,steady(y,p))>=0,h+' never gets there');
  const d=G(p).run.race.list[h];assert(d>R.FOOT&&d<=R.LAST,'he stops at '+d);
  assert(until(y,()=>{fine(p);return !Object.keys(G(p).run.acts).length},16)>=0,'it does not end');
  assert(events(p,'man').length>=crew.length&&events(p,'bang').length>=crew.length,'not everybody was a snowman');assert(events(p,'win').length===1,'no winner');assert(G(p).run.best,'no flag');
  y.run(.3);grounded(p,h+' at the end');assert.equal(p.walk.action().id,'slip-more');
  // Once more: by himself up the hill and off again.
  press(p,'slip-more');assert(until(y,()=>G(p).run.acts[h]&&G(p).run.acts[h].stage==='slide',30)>=0,h+' does not come up again');
  p.walk.stop();y.run(5);if(!G(p).run.acts[h])y.run(12);grounded(p,h+' after stop()')
}
say('one player, each of the four: sits, slides, snowman, bang, a flag, and once more');

// ---- Two, three and four players: everybody goes at the same time, and everybody sees the same
for(const crew of [['girl','dog'],['cat','girl','red'],['girl','dog','cat','red']]){
  reseed(5+crew.length);const y=yard(...crew),ps=y.players;gather(y);press(ps[0],'slip-go');y.run(.5);
  for(const p of ps.slice(1)){assert(until(y,()=>p.walk.action()&&p.walk.action().id==='slip-go',2)>=0,p.hero+' is not asked');press(p,'slip-go')}
  assert(until(y,()=>ps.every(p=>crew.every(h=>G(p).run.acts[h]&&G(p).run.acts[h].stage==='slide')),12)>=0,'not all of them slide');
  const s=crew.map(h=>R.sOf(body(ps[0],h).x,body(ps[0],h).z));assert(max(...s)-min(...s)<3.2,'they do not start together: '+s);
  // The same pose of a friend on both screens, also head over heels.
  let same=0,seen=0;assert(until(y,()=>{for(const p of ps){fine(p);for(const q of ps)if(q!==p){const a=G(p).run.acts[q.hero],b=G(q).run.acts[q.hero];if(a&&b&&b.stage==='slide'){seen++;if(a.stage===b.stage&&a.o.mode===b.o.mode)same++;assert(gap(body(p,q.hero),body(q,q.hero))<2.4,q.hero+' is somewhere else on the screen of '+p.hero)}}}return ps.every(p=>!Object.keys(G(p).run.acts).length)},34)>=0,'it does not end for all: '+ps.map(p=>Object.keys(G(p).run.acts)));
  assert(same/seen>.85,`${same} of ${seen} the same`);
  const won=ps.map(p=>events(p,'win').map(q=>q.who).join());assert(won.every(w=>w===won[0]&&w),'another winner on every screen: '+won);
  const best=ps.map(p=>G(p).run.best);assert(best.every(b=>b.who===best[0].who&&abs(b.s-best[0].s)<.06),'another flag on every screen: '+JSON.stringify(best));
  y.run(.5);for(const p of ps)grounded(p,crew.join());
  // Whoever comes later sees the flag as well.
  if(crew.length<4){const q=y.join(heroes.find(h=>crew.indexOf(h)<0),'late');y.run(2);assert(G(q).run.best&&G(q).run.best.who===G(ps[0]).run.best.who,'no flag for whoever comes later')}
}
say('two, three and four players: together, the same picture, the same winner, the same flag');

// ---- A snowman is hopped about with the stick, and two who meet burst both
{
  reseed(9);const y=yard('girl','dog'),[a,b]=y.players;gather(y);press(a,'slip-go');y.run(.6);press(b,'slip-go');
  const man=(p,h=p.hero)=>G(p).run.acts[h]&&G(p).run.acts[h].stage==='man';let met=false;
  const go=p=>{if(!man(p))return steady(y,p)();const q=body(p,p===a?'dog':'girl'),m=body(p,p.hero),d=hypot(q.x-m.x,q.z-m.z)||1;return {x:(q.x-m.x)/d,z:(q.z-m.z)/d}};
  for(let t=0;t<40&&!met;t+=.1){y.run(.1,q=>go(q||a));met=events(a,'bump').length>0||events(b,'bump').length>0;if(!Object.keys(G(a).run.acts).length&&t>8)break}
  assert(events(a,'man').length,'nobody is a snowman');y.run(9);grounded(a,'after the bump');grounded(b,'after the bump');say('snowmen hop about'+(met?' and bump into each other':''))
}

// ---- Somebody vanishes in the middle: waiting, sliding, as a snowman. The others go on.
for(const stage of ['sit','slide','man']){
  reseed(17);const y=yard('girl','cat','dog'),[a,b,c]=y.players;gather(y);press(a,'slip-go');y.run(.5);press(b,'slip-go');press(c,'slip-go');
  assert(until(y,()=>G(b).run.acts.cat&&G(b).run.acts.cat.stage===stage,24)>=0,'never '+stage);y.leave(b);
  assert(until(y,()=>{fine(a);fine(c);return !Object.keys(G(a).run.acts).length&&!Object.keys(G(c).run.acts).length&&events(a,'bang').length>0},34)>=0,'it hangs after a cat has left: '+stage+' '+JSON.stringify(G(a).run.acts));y.run(.6);grounded(a,'left '+stage);grounded(c,'left '+stage);
}
// The one who has called goes home before it has begun.
{const y=yard('girl','dog'),[a,b]=y.players;gather(y);press(a,'slip-go');y.run(.4);press(b,'slip-go');y.run(.3);y.leave(a);assert(until(y,()=>G(b).run.acts.dog&&G(b).run.acts.dog.stage==='slide',12)>=0,'Lili waits for ever');until(y,()=>!Object.keys(G(b).run.acts).length,30);y.run(.5);grounded(b,'the caller has left')}
say('one who vanishes while they wait, slide or hop: the others go on');

// ---- The ring beside it: both are offered, each in its place, and a ride of the ring goes on undisturbed
{
  reseed(3);const y=yard('girl','dog'),[a,b]=y.players;gather(y);const put=(p,h,q)=>{for(const k of y.players)Object.assign(body(k,h),{x:q.x,z:q.z,goal:null,way:[]});y.run(.3)};
  put(a,'girl',S.at(S.top-1.1,-.4));assert.equal(a.walk.action().id,'sled-go');put(a,'girl',R.at(-23.8,2.1));assert.equal(a.walk.action().id,'slip-go');
  put(a,'girl',S.at(S.top-1.1,-.4));put(b,'dog',R.at(-23.8,2.1));
  press(a,'sled-go');press(b,'slip-go');assert(until(y,()=>ring(a).run.ride&&ring(a).run.ride.phase==='ride',8)>=0,'the ring does not go off');assert(!ring(a).run.ride.acts.dog,'Lili is on both');
  assert(until(y,()=>G(b).run.acts.dog&&G(b).run.acts.dog.stage==='slide',14)>=0,'Lili does not go off beside it');
  assert(until(y,()=>!ring(a).run.ride&&!Object.keys(G(b).run.acts).length,34)>=0,'one of the two hangs');y.run(1);grounded(b,'beside the ring');assert(events(a).every(q=>q.what!=='flip'||q.who==='dog'));
}
// Another game begins while they slide: a round calls, and whoever slides may come along.
{
  reseed(8);const y=yard('girl','dog'),[a,b]=y.players;gather(y);press(a,'slip-go');assert(until(y,()=>G(a).run.acts.girl&&G(a).run.acts.girl.stage==='slide',9)>=0);
  const card=b.walk.games.menu().find(c=>/^round:/.test(c.id)&&!c.off);assert(card,'no round could begin');card.go();y.run(1);assert(a.walk.games.rounds.now(),'the call is not heard');
  assert(a.walk.games.rounds.join(),'she cannot come along');assert(until(y,()=>a.walk.games.rounds.now()&&a.walk.games.rounds.now().at>0,20)>=0);y.run(.3);assert(!G(a).run.acts.girl&&!G(a).my.on,'she is in two games at once');until(y,()=>!Object.keys(G(b).run.acts).length,25);y.run(1);assert(!Object.keys(G(b).run.acts).length,'it hangs on the other screen')
}
say('beside the ring, and when another game calls');

// ---- Calling it off, the card, summer
{
  const y=yard('girl'),[p]=y.players;gather(y);press(p,'slip-go');until(y,()=>G(p).run.acts.girl.stage==='sit',5);until(y,()=>!G(p).run.acts.girl,3,()=>({x:1,z:0}));assert(!G(p).run.acts.girl,'she cannot get up');y.run(12,()=>({x:1,z:0}));grounded(p,'called off');
  const c=p.walk.games.menu().find(c=>c.id==='slip');assert(c&&!c.off&&nav.valid(c.at.x,c.at.z,.3));assert(p.walk.games.menu().find(c=>c.id==='slip-pro').off,'«Профи» is open at once');
  const s=post({season:'summer'});s.join('girl','a');s.run(1);assert(!s.players[0].walk.games.menu().some(c=>/^slip/.test(c.id)));
  assert(max(...p.sizes)<700);
  // «Профи»: open after a clean go, on two feet, and livelier.
  let open=false;const o=post({season:'winter',given:{pro:{open:()=>open,grant(id){assert.equal(id,'slip');open=true;return true},best:()=>null,record:()=>true,list:()=>[]}}});o.join('girl','g');o.run(1);const [g]=o.players;
  for(let i=0;i<4&&!open;i++){reseed(40+i);gather(o);if(g.walk.action().id==='slip-more')g.walk.action().tap();else press(g,'slip-go');until(o,()=>G(g).my.on==='after',60,steady(o,g));o.run(6)}
  assert(open&&events(g,'medal').some(q=>q.id==='slip-clean'),'a steady hand never gets down clean');const star=g.walk.games.menu().find(c=>c.id==='slip-pro');assert(!star.off&&star.pro&&star.ticket==='pro');gather(o);star.go();
  assert(until(o,()=>G(g).run.acts.girl&&G(g).run.acts.girl.stage==='slide',25)>=0&&G(g).run.hard&&G(g).run.acts.girl.o.hard===R.HARD,'«Профи» does not begin');assert(until(o,()=>!Object.keys(G(g).run.acts).length,40)>=0);o.run(.4);grounded(g,'«Профи»');
  say('called off with the stick, the card, «Профи», nothing in summer')
}
// ---- The flag of today is still there after a reload, that of yesterday is not
{
  const box={},d=new Date(),day=d.getFullYear()*1e4+d.getMonth()*100+d.getDate();Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:k=>k in box?box[k]:null,setItem:(k,v)=>{box[k]=String(v)}}});
  const flag=q=>{box['lili.3d.slip']=typeof q==='string'?q:JSON.stringify(q);return G(yard('girl').players[0]).run.best};
  assert.equal(flag({day,who:'red',s:2.1}).who,'red');assert.equal(flag({day:day-1,who:'red',s:2.1}),null);assert.equal(flag('nonsense'),null);assert.equal(flag({day,who:'nobody',s:1}),null);delete globalThis.localStorage;
  say('the flag of today')
}
console.log('yard-slip: everything is fine')
