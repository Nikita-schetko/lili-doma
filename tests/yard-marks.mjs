// «Чей двор?» (src/yard/play/marks.js): flags on a walk and in the round, alone with friends of the game, four of them on
// a slow post, somebody vanishes in the middle, somebody begins another game. No page, no lens.
import assert from 'node:assert/strict';
import {post,reseed,nav,gap} from './yard-post.mjs';
import {floorY} from '../src/yard/layout.js';
import {posts,wells,count,row,stance} from '../src/yard/play/marks-posts.js';
import {marksMedals,shine,most,READY,RUN,BEST,HIT,lasts} from '../src/yard/play/marks.js';

const heroes=['girl','dog','cat','red'],R=p=>p.walk.games.rounds,G=p=>p.walk.games.find('marks'),K=(p,h=p.hero)=>G(p).kids[heroes.indexOf(h)],log=[],idle=()=>null;
const events=(p,what)=>p.log.filter(l=>l[0]==='game'&&l[1].game==='marks'&&l[1].what===what);
const clean=(p,why)=>{
  const w=p.walk,g=G(p);assert(!g.now.on&&!g.busy(),why+': it goes on');assert.equal(g.view(1.3),null,why+': the lens is stuck');assert.equal(g.gauge(),null,why);
  for(const b of [w.girl,w.dog,w.cat,w.mate])if(b){assert(!b.fun||!b.fun.marks,why+': a pose is left');assert(!g.has(b),why+': still held')}
  assert(w.lead().y<floorY+.02,why+': he hangs in the air')
};
const until=(y,key,limit,brain=idle,P=y.players)=>{for(let i=0;i<limit*5&&!P.every(p=>R(p).now()&&R(p).now().key===key);i++)y.run(.2,brain);for(const p of P)assert.equal(R(p).now()&&R(p).now().key,key,p.hero)};
// ---- The places
{
  assert.equal(count,14);assert(posts.length<=49,'they do not fit into one word: '+posts.length);for(const [i,p] of posts.entries())assert(!posts.some((q,k)=>k!==i&&gap(p,q)<.6),'two posts in one place '+i);
  for(const p of posts)for(const h of ['girl','dog','cat'])for(let a=0;a<6;a++){const s=stance(nav,p,{x:p.x+Math.sin(a)*1.5,z:p.z+Math.cos(a)*1.5,heading:a},h);assert(s&&nav.valid(s.x,s.z,.19),'no room at '+p.x+' '+p.z);assert(gap(s,p)<p.r+.7&&gap(s,p)>p.r+.2)}
  for(const w of wells)for(let a=0;a<6.2;a+=.7)assert(nav.valid(w.x+Math.sin(a)*.5,w.z+Math.cos(a)*.5,.22),'the bowl stands badly '+w.x+' '+w.z);
  for(let x=-2;x<=2;x+=.5)assert(nav.valid(row.x+x*.75,row.z,.24),'no room for the row '+x);for(const m of marksMedals)assert(m.hint&&m.name.split(' ').length<=3);
  const dice=n=>((Math.sin(n*91.7)*43758.5)%1+1)%1;let gold=0;for(let t=0;t<RUN;t++){const s=shine(dice,t);if(s){gold++;assert(s.p>=0&&s.p<count)}}assert(gold>40&&gold<70)
}
// A child: to the nearest post that is not hers, presses, drinks when it is empty. `slow`: how hard she pushes the stick.
const child=(p,speed=.9)=>{
  const g=G(p),c=K(p),n=g.now,w=p.walk,b=w.lead();if(!n.on||n.key!=='run'||c.act)return null;const a=w.action(),m=p.mind||(p.mind={});
  let to=null;if(c.water<=0||m.fill&&c.water<4){m.fill=c.water<4;to=wells.slice().sort((q,r)=>gap(q,b)-gap(r,b))[0];if(a&&a.id==='marks-drink'){if(!m.on){m.on=true;w.grab(true)}return null}}
  if(m.on){m.on=false;w.grab(false)}
  if(!to){m.fill=false;if(a&&/^marks-(go|bow)$/.test(a.id)){a.tap();return null}const q=g.wish();to=q&&q.at}
  if(!to)return null;if(!(m.t>w.time)||!m.way||!m.way.length){m.way=nav.path(b,[to]);m.t=w.time+.6}while(m.way.length>1&&gap(m.way[0],b)<.2)m.way.shift();
  const q=m.way[0];if(!q)return null;const l=gap(q,b)||1;return {x:(q.x-b.x)/l*speed,z:(q.z-b.z)/l*speed}
};
// ---- On a walk: a mark, the friend answers, then the button asks for more
for(const [who,season] of [['dog','summer'],['cat','winter'],['girl','summer']]){
  reseed(4);const y=post({season}),a=y.join(who,'A'),w=a.walk,g=G(a);y.run(1);const b=w.lead(),p=posts.findIndex(q=>q.x===.5&&q.z===-2.4);b.x=posts[p].x+.6;b.z=posts[p].z+.3;for(const o of [w.girl,w.dog])if(o!==b){o.x=b.x+(who==='cat'?3.4:1.2);o.z=b.z+1.6}y.run(who==='cat'?.1:.6);
  const o=w.action();assert(o&&/^marks-(go|bow)$/.test(o.id),who+' gets no button: '+(o||{}).id);o.tap();y.run(.3);assert(g.busy());if(who!=='cat')assert(g.view(1.3));y.run(1.4);assert.equal(g.now.flags[p].i,heroes.indexOf(who));assert(!g.busy());
  assert(['marks-start'].includes((w.action()||{}).id),who+': no «Кто больше?» but '+(w.action()||{}).id);
  let back=0;for(let i=0;i<40&&!back;i++){y.run(.3);if(g.now.flags[p].i!==heroes.indexOf(who))back=i*.3}assert(back||who==='cat','nobody answers '+who);y.run(12);clean(a,'walk '+who)
}
// ---- The round alone, as each of them
for(const [who,season] of [['girl','summer'],['dog','winter'],['cat','summer'],['cat','winter']]){
  reseed(5);const y=post({season}),a=y.join(who,'A'),w=a.walk;y.run(1);assert(R(a).start('marks'),R(a).why('marks'));y.run(3.6);const g=G(a);assert.equal(g.now.key,'ready');assert(g.view(1.3)&&g.view(.5));assert(g.kids.filter(c=>c.on).length>=2);
  y.run(READY+.2);assert.equal(g.now.key,'run');assert(!g.busy());assert.equal(g.gauge().value,1);
  y.each=()=>{for(const c of g.kids)if(c.on&&g.now.on)assert(Number.isFinite(c.body.x+c.body.z+c.body.heading+c.body.y))};
  let held=0,far=0;y.run(RUN+1,p=>child(p));assert.equal(g.now.key,'best');const s=g.kids.map(c=>c.on?g.score(c.i):'-');assert(K(a).marks>=8,who+' got only '+K(a).marks);assert(K(a).gulps>=3,'never drank');assert(g.kids.filter(c=>c.on&&c.marks>4).length>1,'the friends only look on');
  assert(g.view(1.3));assert(g.now.winner>=0);y.run(BEST+.4);assert.equal(R(a).now().key,'end');const list=R(a).view().list;assert(list.length>=2&&list.every(c=>c.title&&c.icon),JSON.stringify(list));y.run(15);clean(a,who+' '+season);
  log.push(who+' '+s.join('/')+' меток '+g.kids.filter(c=>c.marks).map(c=>c.marks).join('/')+' золотых '+events(a,'gold').length+' гав '+events(a,'fright').length)
}
// ---- A bark in the middle of it, an empty bottle, a fresh mark, one gulp too many
{
  reseed(6);const y=post(),a=y.join('dog','A'),b=y.join('girl','B');y.run(1);R(a).start('marks');y.run(1);R(b).join();until(y,'run',25);const ga=G(a),gb=G(b),p=6,q=posts[p];
  const at=(P,x,z)=>{const l=P.walk.lead();l.x=x;l.z=z;l.way=[];l.goal=null};at(b,q.x+.7,q.z);at(a,q.x+1.6,q.z+.6);y.run(.5);assert.equal(b.walk.action().id,'marks-bow');b.walk.action().tap();y.run(.25);assert(ga.boo(),'she does not hear it');y.run(.5);
  assert.equal(events(b,'fright').length,1);y.run(1.2);assert.equal(gb.now.flags[p].i,-1,'the mark is there all the same');assert.equal(K(a).boos,1);
  b.walk.action().tap();y.run(1.6);assert.equal(ga.now.flags[p].i,0);assert(ga.locked(p,1)&&!ga.locked(p,0));assert(!ga.press(),'a fresh one is painted over');y.run(3);at(a,q.x+.7,q.z+.2);y.run(.2);assert(ga.press());y.run(1.8);assert.equal(gb.now.flags[p].i,1);
  K(a).water=0;at(a,posts[9].x+.8,posts[9].z);y.run(.3);assert(ga.press());y.run(1.6);assert.equal(events(a,'empty').length,1);assert.notEqual(ga.now.flags[9].i,1);assert.equal(a.walk.action().id,'marks-thirst');
  at(a,wells[2].x+.6,wells[2].z);y.run(.3);assert.equal(a.walk.action().id,'marks-drink');a.walk.button();a.walk.grab(true);y.run(3);a.walk.grab(false);y.run(1);assert.equal(K(a).water,most);assert(events(a,'hic').length>=1,'no hiccup');R(a).quit();R(b).quit();y.run(2);clean(a,'quit');clean(b,'quit')
}
// ---- Four of them on a slow post, a fifth of the words is lost, one goes home in the middle, one does something else
{
  reseed(11);const y=post({lag:[.05,.35]}),P=heroes.map((h,i)=>y.join(h,'ABCD'[i]));y.run(2);assert(R(P[1]).start('marks'));for(const p of P)if(p!==P[1]){for(let i=0;i<20&&!R(p).open();i++)y.run(.2);assert(R(p).join())}
  until(y,'run',22);let k=4711;for(const p of P){const take=p.crew.take;p.crew.take=(h,m)=>{if(m.e&&(k=k*48271%2147483647)%5===0)m=Object.assign({},m,{e:undefined});take(h,m)}}
  let worst=0,apart=0;y.each=()=>{const l=y.players.map(G).filter(g=>g.now.on&&g.now.key==='run');if(l.length<2){apart=0;return}let d=0;for(let p=0;p<count;p++)if(l.some(g=>g.now.flags[p].i!==l[0].now.flags[p].i))d++;apart=d>1?apart+1/30:0;worst=Math.max(worst,apart)};
  y.run(30,p=>child(p,.8));y.leave(P[1]);y.run(20,p=>child(p,.8));const Q=y.players;assert(Q.every(p=>G(p).now.on),'it stops with the boss');assert(G(Q[0]).kids.filter(c=>c.on).length>=3);
  assert(R(Q[2]).quit());y.run(1.2,p=>child(p,.8));{const g=G(Q[2]);assert(!g.busy()&&!g.gauge()&&!g.has(Q[2].walk.lead()),'he has quit and is still held')}
  const two=[Q[0],Q[1]];until(y,'best',60,p=>child(p,.8),two);y.run(1);const s=two.map(p=>G(p).kids.map(c=>c.on?G(p).score(c.i):-1).join());assert.equal(s[0],s[1],'they count differently');until(y,'end',12,idle,two);assert.deepEqual(R(two[0]).view().list,R(two[1]).view().list);
  y.run(15);for(const p of Q)clean(p,'four '+p.hero);assert(worst<5,'they see other flags for '+worst.toFixed(1)+' s');log.push('порознь до '+worst.toFixed(1)+' s')
}
// ---- Broken off, another round; a guest who comes later sees the flags
{
  reseed(9);const y=post(),a=y.join('girl','A');y.run(1);R(a).start('marks');until(y,'run',20);y.run(8,p=>child(p));const n=G(a).now.flags.filter(f=>f.i>=0).length;assert(n>0);R(a).quit();y.run(1.2);clean(a,'broken off');assert(R(a).start('potato'));y.run(9);assert(a.walk.games.find('potato').now.on);R(a).quit();y.run(9);
  const b=y.join('cat','B');y.run(6);assert(G(b).now.flags.filter(f=>f.i>=0).length>=n-1,'the guest sees no flags')
}
// ---- Before the house a neighbour's dog reads the flag and answers, and walks on afterwards
{
  reseed(3);const y=post(),a=y.join('dog','A'),w=a.walk,g=G(a),p=posts.findIndex(q=>q.x===-24.9&&q.z===6.4);assert(p>=count);y.run(1);for(const b of [w.dog,w.girl]){b.x=-24;b.z=14}w.girl.z=15;const puf=w.guests.find('puf');puf.x=puf.master.x=-26.5;puf.z=2;puf.master.z=1;
  g.now.flags[p].i=1;let seen=0;for(let i=0;i<400&&!seen;i++){y.run(.2);seen=events(a,'answers').length}assert(seen,'he passes by');y.run(3);assert(!puf.act&&!puf.play,'he stands there for good');assert(puf.master.speed>=0&&gap(puf,puf.master)<2.2);const z=puf.master.z;y.run(6);assert(Math.abs(puf.master.z-z)>.5,'they do not walk on')
}
console.log('PASS · «Чей двор?»: '+log.join('; '));
