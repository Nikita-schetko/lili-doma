// «Тише едешь» (src/yard/play/statue.js) and «Горячая картошка» (potato.js): alone with friends of the game, four of
// them on a slow post, somebody vanishes in the middle, somebody begins another game. No page, no lens.
import assert from 'node:assert/strict';
import {post,reseed,nav,gap} from './yard-post.mjs';
import {floorY} from '../src/yard/layout.js';
import {path,lines,song,poses,touch,breath,statueMedals,RUN,READY,BEST,stop} from '../src/yard/play/statue.js';

const heroes=['girl','dog','cat','red'],R=p=>p.walk.games.rounds,find=(p,n)=>p.walk.games.find(n),log=[];
const count=(p,game,what)=>p.log.filter(l=>l[0]==='game'&&l[1].game===game&&l[1].what===what).length;
const clean=(p,why)=>{
  const w=p.walk;for(const n of ['statue','potato']){const g=find(p,n);if(!g.now)continue;assert(!g.now.on,why+': '+n+' goes on');assert(!g.busy(),why+': still busy');assert.equal(g.view(1.3),null,why+': the lens is stuck')}
  for(const b of [w.girl,w.dog,w.cat,w.mate])if(b){assert(!b.fun||!b.fun.statue&&!b.fun.potato,why+': a pose is left');assert(!b.fx||!b.fx.statue&&!b.fx.potato,why+': something is left on him')}
  assert(w.girl.y<floorY+.02||w.away(w.girl),why+': the girl hangs in the air')
};
const until=(y,key,limit,brain,P=y.players)=>{for(let i=0;i<limit*5&&!P.every(p=>R(p).now()&&R(p).now().key===key);i++)y.run(.2,brain);for(const p of P)assert.equal(R(p).now()&&R(p).now().key,key,p.hero)};
// ---- The place and the songs
{
  for(let x=path.x0-1;x<=path.x1;x+=.4)for(let z=path.z0;z<=path.z1;z+=.3)assert(nav.valid(x,z,.2),'something stands on the way at '+x+' '+z);
  assert(nav.valid(stop.x,stop.z,.2));assert(lines.every((x,i)=>!i||x>lines[i-1])&&lines[4]<touch);
  const dice=n=>((Math.sin(n*91.7)*43758.5)%1+1)%1;for(let n=0;n<60;n++)for(let race=0;race<5;race++){const s=song(dice,n,race);assert(s.sing>1.4&&s.sing<5.3&&s.look>1.5&&s.look<3&&s.grace>.5&&s.grace<s.look-.8&&breath<s.sing)}
  for(const h in poses)assert(poses[h].length>=4);for(const m of statueMedals)assert(m.hint&&m.name.split(' ').length<=3)
}
// A child who goes while he sings and stops some time after it has heard him breathe in. `press`: the button too.
const careful=(p,late=.35,press=false)=>{const g=find(p,'statue');if(!g.now.on||g.now.key!=='run'||g.now.stage)return null;const s=g.song();if(g.now.t>s.sing-breath+late){if(press&&!p.did){p.did=true;g.pose()}return null}p.did=false;return {x:1,z:0}};
const wild=()=>({x:1,z:0});
// ---- Alone, as each of them
for(const [who,season] of [['girl','summer'],['girl','winter'],['dog','summer'],['cat','winter']]){
  reseed(5);const y=post({season}),a=y.join(who,'A'),w=a.walk;y.run(1);
  const lead=w.lead();lead.x=stop.x;lead.z=stop.z+.2;y.run(.4);assert(w.action()&&w.action().id==='statue-go',who+' gets no button: '+(w.action()||{}).id);
  w.action().tap();y.run(3.6);const g=find(a,'statue'),me=g.kids[heroes.indexOf(who)];assert.equal(g.now.key,'ready');assert(g.kids.filter(c=>c.on).length>=2,'nobody comes along');
  y.run(READY+.3);assert.equal(R(a).now().key,'run');assert.equal(w.action().id,'statue-pose');assert(g.view(1.3)&&g.view(.5));
  y.each=()=>{for(const c of g.kids)if(c.on&&g.now.key==='run'){assert(Number.isFinite(c.body.x+c.body.z));assert(c.body.x<path.x1+.01&&c.body.x>path.x0-.6,'he has left the way '+c.body.x)}};
  // Whoever runs on is caught, whoever stops is not.
  y.run(7,wild);assert(me.caught>0,who+' runs on and nobody minds');const n=me.caught;let guard=0;while(!g.kids.some(c=>c.touched)&&guard++<220)y.run(.25,()=>careful(a,.3,guard%2));
  assert(me.caught<=n+1,'a careful child was caught '+(me.caught-n)+' times');assert(g.kids.some(c=>c.touched),'nobody gets there');log.push(who+' '+Math.round(R(a).now().t)+' s');
  assert.equal(g.now.stage,1);y.run(5.2);assert.equal(g.now.race,1);assert(g.kids.every(c=>!c.on||c.body.x<lines[2]),'somebody has not run home');
  y.run(R(a).now().left+1,()=>careful(a,.2));assert.equal(R(a).now().key,'best');assert(g.view(1.3));y.run(BEST+.5);assert.equal(R(a).now().key,'end');
  const list=R(a).view().list;assert(list.length>=2&&list.every(c=>c.title&&c.icon),JSON.stringify(list));assert(count(a,'statue','photo')===1);y.run(15);clean(a,who+' '+season)
}
// ---- Four of them on a slow post, a fifth of the words is lost, one goes home in the middle
{
  reseed(11);const y=post({lag:[.05,.4]}),P=heroes.map((h,i)=>y.join(h,'ABCD'[i]));y.run(2);assert(R(P[1]).start('statue'));for(const p of P)if(p!==P[1]){for(let i=0;i<20&&!R(p).open();i++)y.run(.2);assert(R(p).join())}
  until(y,'run',22);let k=0;for(const p of P){const take=p.crew.take;p.crew.take=(h,m)=>{if(++k%5===0&&m.e)m=Object.assign({},m,{e:undefined});take(h,m)}}
  const S=P.map(p=>find(p,'statue')),brain=p=>careful(p,.25,true);let apart=0,worst=0;y.each=()=>{const n=S.filter(g=>g.now.on).map(g=>g.now.n+'.'+g.now.stage);apart=n.every(q=>q===n[0])?0:apart+1/30;worst=Math.max(worst,apart)};
  y.run(30,brain);assert(worst<3.2,'they hear different songs for '+worst.toFixed(1)+' s');
  // The boss vanishes, the song goes on.
  const n=S[0].now.n;y.leave(P[1]);y.run(12,brain);const Q=y.players;assert(Q.every(p=>find(p,'statue').now.on&&find(p,'statue').now.n>n),'he has stopped singing');
  // One presses the cross and plays something else.
  assert(R(Q[2]).quit());y.run(1,brain);{const p=Q[2],g=find(p,'statue');assert(!g.busy()&&!g.view(1.3)&&!g.has(p.walk.lead())&&!g.prompt(),'he has quit and is still held')}
  y.run(R(Q[0]).now().left+1,brain);y.run(1);for(const p of [Q[0],Q[1]])assert.equal(R(p).now().key,'best');y.run(BEST+1);
  assert.deepEqual(R(Q[0]).view().list,R(Q[1]).view().list,'they see different words');y.run(15);for(const p of Q)clean(p,'four '+p.hero)
}
// ---- Broken off in the middle, and then another round
{
  reseed(8);const y=post(),a=y.join('girl','A'),b=y.join('dog','B');y.run(1);R(a).start('statue');y.run(1);R(b).join();until(y,'run',20);y.run(6,wild);R(a).quit();R(b).quit();y.run(1.5);clean(a,'broken off');clean(b,'broken off');
  assert.equal(R(a).why('worm'),'');assert(R(a).start('worm'));y.run(1);R(b).join();y.run(12);assert(find(a,'worm').now.on);clean(a,'another round');for(const p of [a,b])R(p).quit();y.run(9)
}
console.log('PASS · «Тише едешь»: '+log.join(', '));
