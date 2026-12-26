// «Паровозик» (src/yard/play/worm.js): alone with friends of the game, four of them on a slow post, lost words,
// whoever comes late or leaves in the middle, another hero, other weather, a stop at any moment. No page, no lens.
import assert from 'node:assert/strict';
import {post,reseed,nav,gap} from './yard-post.mjs';
import {floorY} from '../src/yard/layout.js';
import {field,stop,most,first,spot,scattered,wormMedals,RUN,READY,BEST} from '../src/yard/play/worm.js';

const heroes=['girl','dog','cat','red'],G=p=>p.walk.games.find('worm'),R=p=>p.walk.games.rounds,W=(p,h=p.hero)=>G(p).worms[heroes.indexOf(h)],turn=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
const count=(p,what)=>p.log.filter(l=>l[0]==='game'&&l[1].game==='worm'&&l[1].what===what).length,log=[];
// A child who runs for whatever lies nearest and looks at nothing else.
const greedy=p=>{
  const g=G(p),w=W(p),b=w&&w.body;if(!b||!g.now.on)return null;let best=null,d=1e9;
  for(const q of g.slots.concat(g.crumbs,g.now.gold&&g.now.gold.who===w.i?[Object.assign({on:true},g.now.gold)]:[]))if(q.on){const k=gap(q,b)+1.1*Math.abs(turn(b.heading,Math.atan2(q.x-b.x,q.z-b.z)));if(k<d){d=k;best=q}}
  if(!best)return null;const l=gap(best,b)||1;return {x:(best.x-b.x)/l,z:(best.z-b.z)/l}
};
// Nobody leaves the court, nobody stands about, no tail is torn.
function watch(y){
  const still=new Map(),off=new Map(),keep={worst:0};
  y.each=()=>{for(const p of y.players){const g=G(p);if(!g||!g.now.on)continue;
    for(const w of g.worms)if(w.on){
      const b=w.body,id=p.name+w.i;assert(w.len>=0&&w.len<=most,'a tail of '+w.len);
      for(let i=0;i<w.len;i++)assert(Number.isFinite(w.px[i]+w.py[i]+w.pz[i]+w.ph[i]),'a friend is nowhere');
      if(g.now.key!=='run'||g.now.done){still.delete(id);continue}
      const mine=p.crew.mine(w.hero||'')||b.guest,out=!(b.x>field.x0-.3&&b.x<field.x1+.3&&b.z>field.z0-.3&&b.z<field.z1+.3);let hole=0;
      for(let i=1;i<w.len;i++)hole=Math.max(hole,Math.hypot(w.px[i]-w.px[i-1],w.pz[i]-w.pz[i-1]));
      // Somebody else comes over the slow post: for a moment he may still be where he was.
      const odd=out||hole>.75?(off.get(id)||0)+1/30:0;off.set(id,odd);assert(odd<(mine?.02:1.3),p.hero+' sees '+w.i+' at '+b.x.toFixed(2)+' '+b.z.toFixed(2)+', hole '+hole.toFixed(2)+' m');
      if(mine){
        const s=b.pace<.4&&w.stun<=0?(still.get(id)||0)+1/30:0;still.set(id,s);keep.worst=Math.max(keep.worst,s);assert(s<1.4,p.hero+': '+w.i+' stands still')}
    }}};
  return keep
}
// Until everybody is in this phase. The call is over sooner when all have joined.
const until=(y,key,limit,P=y.players)=>{for(let i=0;i<limit*5&&!P.every(p=>R(p).now()&&R(p).now().key===key);i++)y.run(.2,greedy);for(const p of P)assert.equal(R(p).now()&&R(p).now().key,key,p.hero)};
const clean=(p,why)=>{
  const w=p.walk,g=G(p);assert(!g.now.on,why);assert(!g.busy(),why+': still busy');assert.equal(g.view(1.3),null,why+': the lens is stuck');
  for(const b of [w.girl,w.dog,w.cat,w.mate])if(b){assert(!b.fun||!b.fun.worm,why+': a pose is left');assert(!b.fx||!b.fx.worm,why+': stars are left')}
  assert(w.girl.y<floorY+.02||w.away(w.girl),why+': the girl hangs in the air '+w.girl.y)
};
// ---- The field
{
  const o={};for(let i=0;i<15;i++)for(let g=0;g<40;g++){spot(n=>((Math.sin(n*91.7+g)*43758.5)%1+1)%1,i,g,o);assert(o.x>=field.x0&&o.x<=field.x1&&o.z>=field.z0&&o.z<=field.z1,'a treat in the fence')}
  assert(nav.valid(stop.x-.6,stop.z+1.2,.2),'one cannot get to the family at the gate');
  for(let x=field.x0;x<=field.x1;x+=.5)for(let z=field.z0;z<=field.z1;z+=.5)assert(nav.valid(x,z,.2),'something stands on the court at '+x+' '+z);
  assert(scattered(1)<=1&&scattered(0)===0&&scattered(30)<15);for(let n=0;n<=most;n++)assert(scattered(n)<=n);
  assert(wormMedals.length<=3&&wormMedals.every(m=>m.hint&&m.name.split(' ').length<=3))
}
// ---- Alone, as each of them, in summer and in winter
for(const [who,season] of [['girl','summer'],['girl','winter'],['dog','summer'],['cat','winter']]){
  reseed(3);const y=post({season}),a=y.join(who,'A'),w=a.walk;watch(y);y.run(1);
  // The yellow button beside the family at the gate.
  const lead=w.lead();lead.x=stop.x-.7;lead.z=stop.z+1.3;y.run(.4);assert(w.action()&&w.action().id==='worm-go',who+' gets no button at the gate: '+(w.action()||{}).id);assert(G(a).waits()&&G(a).awake());
  w.action().tap();y.run(3.5);assert.equal(G(a).now.key,'ready');assert(!G(a).waits(),'the family waits on while all play');
  const on=G(a).worms.filter(q=>q.on);assert(on.length>=3,'only '+on.length+' of them');assert(on.every(q=>q.len===first));assert(!G(a).view(1.3).free&&G(a).view(.5));
  y.run(READY+4,()=>greedy(a));assert.equal(R(a).now().key,'run');assert.equal(w.action().id,'worm-run');
  y.run(40,()=>greedy(a));const n=W(a).len;assert(W(a).ate>4,'nothing to eat for '+who+': '+W(a).ate);
  // A burst costs friends, they lie there for others.
  if(W(a).len<6)y.run(12,()=>greedy(a));const len=W(a).len,ate=W(a).ate,lost=W(a).lost;w.action().hold.down();y.run(1.5);w.action().hold.up(1.5);assert(W(a).len<len+W(a).ate-ate||W(a).lost>lost,'the burst costs nothing');assert(count(a,'drop')>0);
  // Over a tail instead of into it.
  y.run(1);const hops=count(a,'hop');for(let i=0;i<6&&count(a,'hop')===hops;i++){w.hop();y.run(.4)}assert(count(a,'hop')>hops,who+' does not hop');y.run(1);
  // Head against the tail of somebody else.
  const o=G(a).worms.filter(q=>q.on&&q!==W(a)).sort((p,q)=>q.len-p.len)[0],before=count(a,'bump');for(let i=0;i<12&&count(a,'bump')===before;i++){const b=W(a).body;W(a).safe=0;b.x=o.px[0];b.z=o.pz[0];y.run(.1)}
  assert(count(a,'bump')>before,'no bump');const q=W(a);if(q.stun>.5&&q.kind==='bump'){const x=q.body.x,z=q.body.z;y.run(.4,()=>({x:1,z:0}));assert(gap(q.body,{x,z})<.5,'he does not sit');assert(q.body.fun&&q.body.fun.worm)}
  y.run(2);const r=R(a).now();y.run(r.left+1,()=>greedy(a));assert.equal(R(a).now().key,'best',who);assert(G(a).view(1.3),'no picture of the longest tail');
  y.run(BEST+.5);assert.equal(R(a).now().key,'end');const list=R(a).view().list;assert(list.length>=2&&list.some(c=>/Самый длинный/.test(c.title)),JSON.stringify(list));assert(list.every(c=>c.title&&c.icon));
  y.run(16);assert(!R(a).now());clean(a,who+' '+season);assert(G(a).waits()&&!G(a).worms.some(q=>q.on),'somebody forgot to say good-bye');
  log.push(who+' '+season+' '+n)
}
// ---- Four of them on a slow post, a fifth of the words is lost
{
  reseed(21);const y=post({lag:[.05,.4]}),P=heroes.map((h,i)=>y.join(h,'ABCD'[i]));watch(y);y.run(2);const sent=P.map(()=>0);
  P.forEach((p,i)=>{const tell=p.crew.tell;p.crew.tell=(n,...v)=>{if(n==='game'){sent[i]++;assert(v.length<=10&&v.every(Number.isFinite),'too much in one word: '+v)}tell(n,...v)}});
  assert(R(P[0]).start('worm'));for(const p of P.slice(1)){for(let i=0;i<20&&!R(p).open();i++)y.run(.2);assert(R(p).join(),p.hero+' cannot join')}until(y,'ready',16);
  for(const p of P){assert(G(p).worms.filter(w=>w.on).length>=4)}
  until(y,'run',READY+1);sent.fill(0);let k=0;for(const p of P){const take=p.crew.take;p.crew.take=(h,m)=>{if(++k%5===0&&m.e)m=Object.assign({},m,{e:undefined});take(h,m)}}
  y.run(50,greedy);for(const n of sent)assert(n<50*4,'too many words: '+n+' in 50 s');log.push('words in 50 s '+sent.join('/'));
  for(const p of P)for(const h of heroes){const d=gap(W(p,h).body,W(P[heroes.indexOf(h)]).body);assert(d<1.8,p.hero+' sees '+h+' '+d.toFixed(2)+' m away')}
  until(y,'best',50);y.run(.6);
  for(const p of P){assert.equal(R(p).now().key,'best',p.hero);for(const h of heroes)assert(Math.abs(W(p,h).len-W(P[heroes.indexOf(h)]).len)<=1,p.hero+' counts '+W(p,h).len+' of '+h+', he himself '+W(P[heroes.indexOf(h)]).len)}
  y.run(BEST+1);const said=P.map(p=>JSON.stringify(R(p).view().list.map(c=>c.hero+c.title).sort()));for(const s of said)assert.equal(s,said[0],'each screen praises somebody else');
  y.run(18);for(const p of P){assert(!R(p).now());clean(p,p.hero)}
}
// ---- The boss goes home in the middle, a late one comes, one changes his hero
{
  reseed(8);const y=post({lag:[.03,.2]}),a=y.join('girl','A'),b=y.join('dog','B'),c=y.join('cat','C');watch(y);y.run(2);
  R(a).start('worm');y.run(1);for(const p of [b,c])assert(R(p).join());until(y,'run',22);y.run(9,greedy);
  y.leave(a);y.run(8,greedy);assert.equal(R(b).now().host,'dog');for(const p of [b,c])assert(G(p).worms.filter(w=>w.on).length>=3,'too empty after she has gone');
  const goes=()=>G(b).slots.some(s=>s.on);assert(goes(),'nobody sows any more');
  const d=y.join('red','D');y.run(2.5);assert(R(d).open(),'he may still come in');R(d).join();y.run(2,greedy);for(const p of [b,c,d])assert(W(p,'red').on&&W(p,'red').len>=first-2,p.hero+' does not see the late one');
  assert(Math.abs(W(d,'cat').len-W(c).len)<=1&&Math.abs(W(d,'dog').len-W(b).len)<=1,'the late one counts differently');
  y.move(c,'girl');y.run(5,greedy);for(const p of [b,c,d])assert(R(p).now(),p.hero+' has lost the round');
  assert(!b.walk.cat.fun||!b.walk.cat.fun.worm||W(b,'cat').on);
  y.run(R(b).now().left+BEST+2,greedy);for(const p of [b,d])assert.equal(R(p).now().key,'end');y.run(18);for(const p of [b,c,d])clean(p,p.hero+' after all that')
}
// ---- Out by the cross in the middle of a hop while the others play on: back on the ground at once, no walk through the air
for(const mates of [[],['dog'],['dog','cat','red']]){
  const y=post({season:'summer'}),a=y.join('girl','A');mates.forEach((h,i)=>y.join(h,'BCD'[i]));y.run(1);R(a).start('worm');y.run(1);for(const p of y.players)if(R(p).open())R(p).join();
  until(y,'run',40);y.run(1,greedy);const w=W(a),b=a.walk.girl;let up=false;for(let i=0;i<40&&!up;i++){a.walk.hop();y.run(.05,greedy);up=w.on&&w.up>=0}
  assert(up,'she has not hopped');y.run(.2,greedy);R(a).quit();y.run(.3);assert(b.y<floorY+.02&&b.floor<floorY+.02,'with '+mates.length+' friends she hangs at '+b.y.toFixed(2)+' m after the cross');y.run(2,()=>({x:.7,z:.4}));assert(b.y<floorY+.3)
}
// ---- Broken off at any moment: stop(), quit(), other weather
{
  let n=0;for(const at of [1,4,6.5,9,14,22,33,60,99,102,104,108]){
    reseed(40+n);const y=post({season:n%2?'winter':'summer'}),a=y.join(heroes[n%3],'A');watch(y);y.run(1);R(a).start('worm');y.run(at,greedy);
    if(n%5===4)a.walk.hop();y.run(.2);
    if(n%3===0)a.walk.stop();else if(n%3===1)R(a).quit();else{a.walk.stop();a.dress(n%2?'summer':'winter');a.crew.bind(a.walk)}
    y.run(22);if(R(a).now()){R(a).quit();y.run(20)}clean(a,'broken off after '+at+' s');n++}
}
console.log('PASS · «Паровозик»: field, alone, four on a slow post, lost words, late and gone, broken off ('+log.join(', ')+')');
