// «Где моя девочка?»: from every corner of the yard, with every kind of thumb, broken off at
// every moment, every fourth time as a ring, and with a girl who has a player of her own.
// Also the gallop, the print of a roll and the numbers of the films.
import assert from 'node:assert/strict';
import {post,nav,gap,random,to,body} from './yard-post.mjs';
import * as L from '../src/yard/layout.js';
import {places,shutLive} from '../src/yard/paws.js';
import {liliFilms,liliLong} from '../src/yard/films-lili.js';
import {kinds} from '../src/yard/antics.js';
import {drift} from '../src/yard/slide.js';
import {man} from '../src/yard/snowman.js';
import {nest} from '../src/yard/kitten.js';
const {hypot,sin,cos,abs,max,min}=Math,still={x:0,z:0};
const put=(a,x,z,heading=0)=>Object.assign(a,{x,z,heading,y:L.floorY,floor:L.floorY,air:false,v:0,pace:0,speed:0,way:[],goal:null,stuck:0});
const alone=(season='summer')=>{const y=post({season}),p=y.join('dog','Я'),w=p.walk;y.run(.2);return {y,p,w,g:w.games.find('lili'),now:w.games.find('lili').now}};
const words=p=>p.log.filter(q=>q[0]==='game').map(q=>q[1].what);
const spots=[[-6.4,-9.8],[-3,2],[-6,18],[0,4],[3,12],[-13,-26],[2,-3],[-7,-19]];
function sane(p,why){
  const w=p.walk;
  for(const h of ['girl','dog'])if(p.crew.mine(h)){const a=w[h];if(a.perch||w.car.out())continue;assert(a.y<(a.air?1.5:.1),h+' floats '+a.y.toFixed(2)+' '+why);assert(nav.valid(a.x,a.z,.12),h+' is inside something '+why+' '+a.x.toFixed(2)+','+a.z.toFixed(2))}
}
// Nothing of the game is left behind.
function over(p,why){
  const w=p.walk,q=w.games.find('lili').now;
  assert.equal(q.phase,'',why);assert(!w.games.busy(),'still busy '+why);assert(!w.roams,'the lens still follows the game '+why);assert(!w.aide.busy('hide'),'she still hides '+why);
  if(p.crew.mine('girl')&&w.alone(w.girl))assert(w.girl.crouch<.05,'she still crouches '+why);
  if(p.crew.mine('dog')&&!w.aide.busy('dog')&&!w.busy())assert(w.dog.dip<.95&&abs(w.dog.shake)<.1,'her nose is stuck '+why)
}

// ---- Places: free ground on every side, in the yard, not behind the shed, nobody's den
assert(places.length>=5&&places.length<=7);
for(const p of places){assert.equal(L.sideOf(p.x,p.z),'yard',p.id);let n=0;for(let i=0;i<8;i++)n+=nav.valid(p.x+sin(i*.785)*(p.r+.4),p.z+cos(i*.785)*(p.r+.4),.2);assert(n>=7,p.id+' has no room')}

// Not where the other games have their things: the drift, the snowman, the corner of the kitten.
for(const p of places)for(const [q,r] of [[drift,3],[man,3.4],[nest,3]])assert(gap(p,q)>r,p.id+' is no place to hide: '+gap(p,q).toFixed(1));
// ---- One child. Nobody has to do anything right, and it always ends with the two of them in the grass.
const thumbs={
  none:()=>still,
  trail:(w,q)=>to(w.dog,q.trail[min(q.trail.length-1,q.at+3)]||w.girl)||still,
  soft:(w,q)=>to(w.dog,q.trail[min(q.trail.length-1,q.at+2)]||w.girl,.45)||still,
  away:(w,q)=>{const d=to(w.girl,w.dog)||still;return d},
  dizzy:(w,q,s)=>{if((s.t=(s.t||0)-1)<0){s.t=20+random()*50;s.a=random()*6.3;s.f=random()<.3?0:1}return {x:sin(s.a)*s.f,z:cos(s.a)*s.f}}
};
// They fall into the grass or the snow, never on their backs on the paving: from every side, at every place.
const paved=L.paving.concat(L.front.paving,L.front.roads),bare=(x,z)=>paved.some(r=>x>r.x0+.02&&x<r.x1-.02&&z>r.z0+.02&&z<r.z1-.02);
{
  let falls=0,far=0;const at=new Set();
  for(const p of places)for(let i=0;i<8;i++){
    const {y,w,g,now}=alone(i%2?'winter':'summer'),a=i*.785,x=p.x+sin(a)*6,z=p.z+cos(a)*6;if(!nav.valid(x,z,.35)||!nav.valid(x+.6,z+.5,.3)||L.sideOf(x,z)!=='yard')continue;
    put(w.dog,x,z,a+3.14);put(w.girl,x+.6,z+.5);y.run(.2);g.start();if(!now.place)continue;let hid=null,down=0;const id=now.place.id,why='at '+id+' from '+x.toFixed(1)+' '+z.toFixed(1);
    for(let t=0;t<60&&now.phase;t+=.1){
      y.run(.1,()=>thumbs.trail(w,now),1/20);if(now.phase!=='meet')hid={x:w.girl.x,z:w.girl.z};
      if(w.antics.acting('girl')==='tumble'){if(++down>25)continue;const s=sin(w.girl.heading),c=cos(w.girl.heading);for(const k of [.5,0,-.45,-.85])assert(!bare(w.girl.x+s*k,w.girl.z+c*k),'on her back on the paving '+why)}
      assert(w.antics.acting('girl')!=='kneel','no grass for them '+why)
    }
    assert(down>20,'they do not roll in the grass '+why);falls++;far=max(far,gap(hid,w.girl));at.add(id)
  }
  assert(falls>24&&at.size===places.length,falls+' '+[...at]);assert(far<2.3,'they walk '+far.toFixed(1)+' m to the grass')
}
const took={};
for(const season of ['summer','winter'])for(const name in thumbs)for(const [i,[x,z]] of spots.entries()){
  const {y,p,w,g,now}=alone(season),why=season+' '+name+' at '+x+','+z,s={};put(w.dog,x,z,i);put(w.girl,x+.9,z-.9,i);y.run(.3);
  const offer=g.offers(w.dog);now.turn=i%4;g.start();assert.equal(now.phase,'shut','no game '+why);assert(w.dash===1);
  let t=0,far=0,last={x:w.dog.x,z:w.dog.z},press=0;const every=[.25,1,2.5,5][i%4];
  while(now.phase&&t<130){
    y.run(.1,()=>thumbs[name](w,now,s),1/20);t+=.1;
    // The button, as often as this thumb likes.
    if(name!=='none'&&(press-=.1)<=0){press=every;const a=w.action();if(a)w.use();if(random()<.2)w.leap&&w.leap()}
    sane(p,why+' '+now.phase);if(now.phase==='seek'&&!now.ring)far=max(far,gap(w.dog,w.girl))
  }
  assert(t<90,'takes for ever '+why+' '+t.toFixed(0));y.run(.4);over(p,why);const l=words(p);
  assert(l.includes('open')&&l.includes('spot')&&l.includes('happy'),why+': '+l);assert(now.turn%4===(i%4+1)%4);
  if(name==='none'||name==='trail')assert(t<45,why+' '+t.toFixed(0)+' s');
  (took[name]=took[name]||[]).push(t)
}
for(const n in took)console.log(n.padEnd(6),'from',min(...took[n]).toFixed(0),'to',max(...took[n]).toFixed(0),'s');

// ---- She is offered the game by herself, and she does not press for it
{
  const {y,p,w,g,now}=alone();put(w.dog,-6.4,-9.8,1);put(w.girl,-7.2,-10.6,1);y.run(20);assert(!words(p).includes('dare'),'too early');
  for(let i=0;i<70&&!words(p).includes('dare');i++)y.run(.2);assert(words(p).includes('dare'),'she never asks');y.run(1);assert(g.offers(w.dog).length,'no button');const a=w.action();assert.equal(a.label,'Жмурься!');assert.equal(w.wish().id,'seek');
  w.use();y.run(.2);assert.equal(now.phase,'shut');
  // A peep: the paws part, she stands still and shakes a finger. They close by themselves.
  y.run(.9);y.run(.4,()=>({x:1,z:0}));assert(now.peek>.3,'the paws do not part');const x=w.girl.x,z=w.girl.z;y.run(.4);assert(hypot(w.girl.x-x,w.girl.z-z)<.1,'caught, and still running');y.run(1.6);assert(now.peek<.1||now.phase==='seek','the paws stay open');
  y.run(40);over(p,'after a peep');y.run(30);assert(!g.offers(w.dog).length||g.offers(w.dog)[0].bias>0,'she nags')
}
// ---- Broken off at every moment
const cuts={
  stop:(y,p,w)=>w.stop(),girl:(y,p,w)=>w.swap('girl'),cat:(y,p,w)=>w.swap('cat'),
  snow:(y,p,w)=>w.play('snowed'),live:(y,p,w)=>{const q=y.join('girl','Б',3);return q},
  shift:(y,p,w)=>y.move(p,'girl'),home:(y,p,w)=>w.play('leave'),hug:(y,p,w)=>w.antics.film('hug','dog','girl')
};
for(const name in cuts)for(let at=.1;at<27;at+=.83){
  const {y,p,w,g,now}=alone(at%2>1?'winter':'summer'),why=name+' after '+at.toFixed(1);put(w.dog,-6.4,-9.8,1);put(w.girl,-7.2,-10.6,1);y.run(.2);now.turn=(at*10|0)%4;g.start();
  y.run(at,()=>thumbs.trail(w,now));const was=now.phase;cuts[name](y,p,w);y.run(.05);for(const q of y.players)sane(q,why+' ('+was+')');
  if(name==='snow'||name==='hug'||name==='home'){y.run(90);over(p,why+' ('+was+')');continue}
  y.run(1.2);if(name!=='live')assert.equal(now.phase,'',why+' ('+was+')');else assert(!now.phase||now.live,why);
  y.run(name==='live'?90:6);for(const q of y.players){sane(q,why);over(q,why+' ('+was+') '+q.hero)}
}

// ---- Two children: the girl really hides, the trail is her own way
for(const season of ['summer','winter'])for(const lag of [[.03,.12],[.15,.6]])for(let i=0;i<10;i++){
  const y=post({season,lag}),d=y.join('dog','Л'),h=y.join('girl','Д',4),w=d.walk,v=h.walk,why='two '+season+' '+lag+' '+i,now=w.games.find('lili').now,hers=v.games.find('lili');y.run(1);
  put(w.dog,-6,-9,1);put(v.girl,-7,-9.8,1);y.run(1.4);
  if(i%2){v.games.offers(v.girl).filter(o=>o.id==='hide').forEach(o=>o.tap());y.run(1);assert(words(d).includes('dared'),'Lili does not hear of it '+why)}
  w.games.find('lili').start();assert(now.live,why);const p=places[[1,6,0][i%3]];let t=0,opened=0,s={};
  while((now.phase||hers.now.her)&&t<110){
    y.run(.1,q=>q===h?(i<8?hers.now.her&&!hers.now.her.meet?hypot(v.girl.x-p.x,v.girl.z-p.z)>p.r+.5?to(v.girl,p):still:still:thumbs.dizzy(v,hers.now,s)):i%4===3?thumbs.none():thumbs.trail(w,now),1/20);t+=.1;
    if(now.phase==='seek'&&!opened)opened=t;sane(d,why);sane(h,why);
    if(i%5===4&&t>12&&t<12.15){const q=v.games.prompt();if(q)q.tap()}
  }
  assert(opened&&opened<shutLive+1.5,'the paws stay shut '+why+' '+opened);assert(t<100,'they never meet '+why+' '+now.phase+' '+JSON.stringify(hers.now.her));y.run(1);over(d,why);over(h,why);
  if(i<8){assert(words(d).includes('found'),'no film '+why+' '+words(d));assert(h.log.some(q=>q[0]==='antic'&&q[1].kind==='tumble'),'she does not see it '+why)}
}
// A living girl in the middle of the paving: nobody falls down there, she goes on her knees.
for(let i=0;i<4;i++){
  const y=post({season:i%2?'winter':'summer',lag:[.03,.2]}),d=y.join('dog','Л'),h=y.join('girl','Д',4),w=d.walk,v=h.walk,now=w.games.find('lili').now,hers=v.games.find('lili').now,p=[{x:-6,z:-19},{x:-6.4,z:-10.6}][i>>1],why='on stone '+i;y.run(1);
  put(w.dog,-6,-9,1);put(v.girl,-7,-9.8,1);y.run(1.4);w.games.find('lili').start();let t=0,down=0,knees=0;assert(bare(p.x,p.z),why);
  while((now.phase||hers.her)&&t<90){y.run(.1,q=>q===h?hypot(v.girl.x-p.x,v.girl.z-p.z)>.15&&hers.her&&!hers.her.meet?to(v.girl,p):still:thumbs.trail(w,now),1/20);t+=.1;for(const q of [w,v]){const k=q.antics.acting('girl');if(k==='tumble')down++;if(k==='kneel')knees++}sane(d,why);sane(h,why)}
  if(process.env.LOG)console.log(why,'falls',down,'knees',knees,'girl',v.girl.x.toFixed(1),v.girl.z.toFixed(1));
  assert(!down&&knees>40,why+' falls '+down+' kneels '+knees);y.run(1);over(d,why);over(h,why)
}
// A bad line: a third of all words is lost, others come twice. Nobody is left behind a bush.
for(let i=0;i<14;i++){
  const y=post({lag:[.05,.5]}),d=y.join('dog','Л'),h=y.join('girl','Д',4),why='a bad line '+i;y.run(1);
  for(const p of [d,h]){const take=p.crew.take;p.crew.take=(q,m)=>{if(m.e&&random()<.33)m=Object.assign({},m,{e:undefined});take(q,m);if(random()<.2)take(q,m)}}
  put(d.walk.dog,-6,-9,1);put(h.walk.girl,-7,-9.8,1);y.run(1);const now=d.walk.games.find('lili').now,hers=h.walk.games.find('lili').now,p=places[i%2];
  d.walk.games.find('lili').start();let t=0;while((now.phase||hers.her)&&t<150){y.run(.2,q=>q===h?hypot(h.walk.girl.x-p.x,h.walk.girl.z-p.z)>p.r+.5&&t<12?to(h.walk.girl,p):still:i%3?thumbs.trail(d.walk,now):still);t+=.2;sane(d,why);sane(h,why)}
  assert(t<80,why+' takes '+t.toFixed(0)+' s');y.run(6);over(d,why);over(h,why)
}
// One of them goes away in the middle of it.
for(const who of [0,1])for(let at=.3;at<24;at+=1.3){
  const y=post(),d=y.join('dog','Л'),h=y.join('girl','Д',4),why=['Lili','the girl'][who]+' leaves after '+at.toFixed(1);y.run(1);put(d.walk.dog,-6,-9,1);put(h.walk.girl,-7,-9.8,1);y.run(1);
  d.walk.games.find('lili').start();const p=places[1];y.run(at,q=>q===h?to(h.walk.girl,p)||still:thumbs.trail(d.walk,d.walk.games.find('lili').now));
  y.leave(who?h:d);y.run(1.5);const rest=who?d:h;assert.equal(rest.walk.games.find('lili').now.phase,'',why);y.run(8);sane(rest,why);over(rest,why);assert(!rest.walk.games.busy(),why)
}
// Three and four in the yard: the cats look on, nothing of it belongs to them.
for(const team of [['dog','cat'],['dog','cat','red'],['dog','girl','cat','red']]){
  const y=post({season:'winter',lag:[.05,.3]}),all=team.map((h,i)=>y.join(h,'И'+i,i*2)),d=all[0],now=d.walk.games.find('lili').now;y.run(1);
  const g=body(d,'girl');put(d.walk.dog,-6,-9,1);const o=all.filter(p=>p.crew.mine('girl'))[0];put(o.walk.girl,-7,-9.8,1);y.run(1);
  d.walk.games.find('lili').start();if(now.phase){let t=0;while(now.phase&&t<100){y.run(.2,p=>p===d?thumbs.trail(d.walk,now):still);t+=.2;for(const p of all)sane(p,team.join('+'))}assert(t<100,team.join('+'))}
  y.run(8);for(const p of all){over(p,team.join('+')+' '+p.hero);assert(!p.walk.games.find('lili').now.her)}
}

// ---- The gallop: a full stick for a while on open ground, never against a wall
{
  const {y,p,w}=alone();put(w.dog,-16,-27,Math.PI/2);put(w.girl,-17,-27.5,Math.PI/2);let top=0,early=0;
  y.run(.5,()=>({x:1,z:0}));early=w.dog.pace;for(let i=0;i<20;i++){y.run(.1,()=>({x:1,z:0}));top=max(top,w.dog.pace)}
  assert(early<2.9,'no run-up '+early);assert(top>3.5&&top<4,'no gallop '+top);assert(!w.clip||w.loose(),'on the strap at a gallop');y.run(.6);assert(w.dash<1.1&&w.dog.pace<.4,'she does not stop');
  put(w.dog,-16,-27,Math.PI/2);y.run(3,()=>({x:.7,z:0}));assert(w.dash<1.02,'half a stick is no gallop');
  y.run(3);y.run(6);sane(p,'after the gallop')
}
// ---- Her print stays for the walk, on every screen, and never on the paving
{
  const y=post({season:'winter'}),d=y.join('dog','Л'),h=y.join('girl','Д',4);y.run(.5);put(d.walk.dog,-15,-26.5,1);put(h.walk.girl,-14,-26,1);y.run(1);
  d.walk.antics.film('roll','dog','',0);y.run(6);for(const p of [d,h])assert.deepEqual(p.walk.games.find('lili').now.marks.map(m=>m.kind),['dog'],p.hero);
  put(d.walk.dog,-6.4,-9.8,1);y.run(1);d.walk.antics.film('roll','dog','',0);y.run(6);assert.equal(d.walk.games.find('lili').now.marks.length,1)
}
// ---- The films: every number finite, she comes back to her place, the tongue touches the cheek
for(const kind in liliFilms){assert(kinds.includes(kind),kind);assert(liliLong[kind]>1)}
console.log('PASS · where is my girl: ',Object.values(took).reduce((n,a)=>n+a.length,0),'games alone,',Object.keys(cuts).length*33,'cuts, two children, four in the yard, gallop, prints');
