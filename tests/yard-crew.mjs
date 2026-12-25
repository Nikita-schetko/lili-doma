// Up to four players in one yard, without a page and without a network: every
// player has his own walk, yard-post.mjs carries their messages with delays.
import assert from 'node:assert/strict';
import {post,nav,to,body,gap,random} from './yard-post.mjs';
import {heroes} from '../src/yard/crew.js';
import {spruce} from '../src/yard/layout.js';

// ---- Two who walk: what one does is what the other sees
{
  const y=post(),a=y.join('girl','А',3),b=(y.run(2),y.join('dog','Б',-40));y.run(3);
  assert.deepEqual(heroes.map(a.crew.owner),['girl','dog','girl','girl']);assert.deepEqual(heroes.map(b.crew.owner),['girl','dog','girl','girl']);
  assert(a.crew.loose()&&b.crew.loose(),'two players on one strap');
  // Lili runs away as far as she likes. No strap pulls, nobody drags the girl along.
  const from={x:a.walk.girl.x,z:a.walk.girl.z};let worst=0;
  y.each=()=>{worst=Math.max(worst,gap(b.walk.dog,body(a,'dog')))};
  y.run(9,p=>p===b?{x:.2,z:-1}:null);y.each=null;y.run(1);
  assert(gap(b.walk.dog,a.walk.girl)>6,'Lili is tied: '+gap(b.walk.dog,a.walk.girl).toFixed(1));assert(gap(from,a.walk.girl)<.6);
  assert(worst<1.2,'she is seen far from where she is: '+worst.toFixed(2));assert(gap(b.walk.dog,body(a,'dog'))<.06,'the last step is missing');
  console.log('Two players: she is seen at most',worst.toFixed(2),'m behind, message',Math.max(...a.sizes,...b.sizes),'bytes');

  // Mess, bag and bin need both of them.
  const w=b.walk;w.dog.x=-6;w.dog.z=9;w.play('toilet',{x:-6.2,z:9.2});y.run(7);
  assert(w.mess&&a.walk.mess&&gap(w.mess,a.walk.mess)<.02,'the mess is not shared');
  a.walk.girl.x=a.walk.mess.x+1;a.walk.girl.z=a.walk.mess.z;y.run(.3);
  assert.equal(a.walk.action().id,'clean');assert.notEqual((b.walk.action()||{}).id,'clean');
  a.walk.use();y.run(3);assert(a.walk.bag&&b.walk.bag&&!b.walk.mess);
  a.walk.bag=false;b.walk.bag=false;

  // Throw and fetch.
  Object.assign(a.walk.girl,{x:-12.5,z:-26.5,heading:0});Object.assign(b.walk.dog,{x:-11,z:-25});y.run(.5);
  assert.equal(a.walk.action().id,'toss');a.walk.use();y.run(2);
  assert(b.walk.toy,'Lili sees no ball');
  y.run(12,p=>p!==b?null:b.walk.toy?to(b.walk.dog,b.walk.toy):b.walk.dog.carry?to(b.walk.dog,b.walk.girl):null);
  assert(!b.walk.toy&&!b.walk.dog.carry&&!a.walk.toy);
  assert(a.walk.tasks.find(q=>q.id==='ball').have===1&&b.walk.tasks.find(q=>q.id==='ball').have===1,'the throw does not count for both');
  assert(a.log.some(q=>q[0]==='throw')&&b.log.some(q=>q[0]==='grab')&&b.log.some(q=>q[0]==='give'));

  // Somebody goes: the first player takes Lili on the leash again, where she stands.
  const at={x:b.walk.dog.x,z:b.walk.dog.z};y.leave(b);y.run(.2);
  assert(!a.crew.company()&&gap(a.walk.dog,at)<1);y.run(5,()=>({x:.7,z:.7}));assert(gap(a.walk.dog,a.walk.girl)<3.2,'she does not come along');
}
// ---- A cat joins two friends and rides a Lili nobody plays
{
  const y=post({season:'winter'}),a=y.join('girl','А');y.run(3,()=>({x:-1,z:.2}));
  const c=y.join('cat','К',12);y.run(2.5);
  assert(a.walk.tom.out&&gap(body(a,'cat'),c.walk.cat)<.1,'the girl does not see him');
  assert.equal(c.crew.owner('dog'),'girl');
  Object.assign(c.walk.cat,{x:body(c,'dog').x+1,z:body(c,'dog').z});assert(c.walk.play('guest',c.walk.tom.mount));y.run(4);
  assert(c.walk.tom.on&&a.walk.tom.on,'he does not sit on her');
  assert.equal(a.crew.owner('dog'),'cat');assert.equal(c.crew.owner('dog'),'cat');assert.equal(c.walk.lead(),c.walk.dog);
  const s={x:c.walk.dog.x,z:c.walk.dog.z};y.run(4,p=>p===c?{x:.3,z:-1}:null);
  assert(gap(c.walk.dog,s)>4,'she does not run under him');assert(gap(a.walk.dog,c.walk.dog)<.8&&gap(a.walk.cat,a.walk.dog)<.01);
  c.walk.play('guest',c.walk.tom.offers()[0].scene);y.run(2);
  assert(!c.walk.tom.on&&!a.walk.tom.on);assert.equal(a.crew.owner('dog'),'girl');
  y.run(9,p=>p===a?{x:.4,z:.6}:null);assert(gap(a.walk.dog,a.walk.girl)<3.5,'she stays behind after the ride');
  // From the spruce: a live Lili gets the snow.
  const d=y.join('dog','Л',-7);y.run(1);
  Object.assign(c.walk.cat,{x:spruce.x-spruce.r-.6,z:spruce.z});assert(c.walk.play('guest',c.walk.tom.hide));y.run(6);
  assert(c.walk.tom.den&&a.walk.tom.den&&d.walk.tom.den&&Math.abs(a.walk.tom.den.a-c.walk.tom.den.a)<.02,'the others do not see him in the tree');
  Object.assign(d.walk.dog,{x:c.walk.tom.den.land.x,z:c.walk.tom.den.land.z});y.run(2);
  c.walk.use();y.run(1);assert(d.walk.act==='snowed'&&d.walk.tom.heap&&a.walk.tom.heap&&a.walk.tom.heap.hit,'no snow on her');
  y.run(4);assert(!d.walk.busy()&&!a.walk.tom.heap);assert(c.log.some(q=>q[0]==='prank'&&q[1].id==='den'));
  // On a Lili with a player of her own he is a passenger, and a meow makes her jump.
  c.walk.hop();y.run(3);assert(!c.walk.tom.den&&!a.walk.tom.den);
  Object.assign(c.walk.cat,{x:d.walk.dog.x+.9,z:d.walk.dog.z});y.run(.3);c.walk.play('guest',c.walk.tom.mount);y.run(4);
  assert(c.walk.tom.on&&d.walk.tom.on);assert.equal(c.crew.owner('dog'),'dog');
  const p={x:d.walk.dog.x,z:d.walk.dog.z};y.run(2,q=>q===c?{x:1,z:0}:null);assert(gap(p,d.walk.dog)<.3,'he steers somebody else');
  let up=0;c.walk.hop();y.each=()=>{up=Math.max(up,d.walk.dog.y)};y.run(1.5);y.each=null;assert(up>.3,'she does not jump');
  y.run(3,q=>q===d?{x:0,z:1}:null);assert(gap(c.walk.cat,d.walk.dog)<1.2);
  // He goes home in the middle of the ride. Winter stays with the others.
  y.leave(c);y.run(3);assert(a.walk.tom.out&&d.walk.tom.out);assert(!d.crew.company()===false)
}
// ---- Four, all heroes, Ryzhik and Winter change roles
{
  const y=post(),r=y.join('red','Р',5);y.run(1);
  assert.equal(r.walk.skin,'red');assert(!r.crew.company()&&r.walk.lead()===r.walk.cat&&!r.walk.mate.out);
  y.run(4,()=>({x:-1,z:.3}));assert(gap(r.walk.girl,r.walk.cat)<4,'alone the friends come along with Ryzhik too');
  const c=y.join('cat','В',1);y.run(2);
  assert(r.walk.mate.out&&c.walk.mate.out);assert(gap(r.walk.mate,c.walk.cat)<.1&&gap(c.walk.mate,r.walk.cat)<.1,'the two cats are mixed up');
  assert.equal(r.crew.owner('girl'),'cat');
  const a=y.join('girl','Д'),b=y.join('dog','Л');y.run(2);
  for(const p of y.players)assert.deepEqual(heroes.map(p.crew.owner),heroes);
  for(const p of y.players)for(const q of y.players)assert(gap(body(p,q.hero),body(q,q.hero))<.12,p.hero+' sees '+q.hero+' somewhere else');
  // Two riders at once are one too many.
  Object.assign(c.walk.cat,{x:b.walk.dog.x+.9,z:b.walk.dog.z});y.run(.3);c.walk.play('guest',c.walk.tom.mount);y.run(4);assert(c.walk.tom.on&&r.walk.mate.on);
  Object.assign(r.walk.cat,{x:b.walk.dog.x-.9,z:b.walk.dog.z});y.run(.3);assert(!r.walk.tom.offers().some(o=>o.id==='tom-ride'));
  // Winter's player becomes nobody else but leaves; Ryzhik's player takes Winter.
  y.leave(c);y.run(1);y.move(r,'cat');y.run(2);
  assert.equal(r.walk.skin,'cat');assert(!r.walk.mate.out,'Ryzhik stays without a player');assert(a.walk.tom.out&&!a.walk.mate.out);
  assert(gap(body(a,'cat'),r.walk.cat)<.1);y.move(r,'red');y.run(2);assert(a.walk.mate.out&&gap(a.walk.mate,r.walk.cat)<.1)
}
// ---- A silent player, late news, a new one in the middle of everything
{
  const y=post({lag:[.05,.45]}),a=y.join('girl','А'),b=y.join('dog','Б');y.run(3);
  a.walk.lights=2;a.walk.mess={x:-5,z:9};
  const c=y.join('cat','В');y.run(5);
  const world=c.log.filter(q=>q[0]==='world').pop();assert(world&&world[1][0]===2&&world[1][1]===1&&world[1][2]===-500,'a newcomer does not learn what lies about');
  // The connection of Lili's player is gone, his seat is still there: after a few seconds she trots along again.
  const flush=b.crew.flush;b.crew.flush=()=>{};y.run(6);assert.equal(a.crew.owner('dog'),'girl');
  b.crew.flush=flush;y.run(3,p=>p===b?{x:1,z:0}:null);assert.equal(a.crew.owner('dog'),'dog');assert(gap(body(a,'dog'),b.walk.dog)<1.6)
}
// ---- Whoever comes is greeted once, by his name. Who changes his hero has not come, and nobody says goodbye to him.
for(const lag of [[.03,.12],[.3,1.4]]){
  const y=post({lag}),a=y.join('girl','Соня');y.run(1);const b=y.join('dog','Папа');y.run(5);
  const said=()=>a.log.filter(q=>q[0]==='hello').map(q=>q[1]);let q=said();assert.equal(q.length,1,'greeted '+q.length+' times');assert(q[0].name==='Папа'&&q[0].hero==='dog'&&!q[0].was&&!q[0].inside);
  a.log.length=0;y.move(b,'cat');y.run(6);q=said();assert.equal(q.length,1);assert(q[0].name==='Папа'&&q[0].hero==='cat'&&q[0].was==='dog','he has not come, he is a cat now: '+JSON.stringify(q[0]));
  assert(!a.log.some(e=>e[0]==='gone'&&!e[1].name),'goodbye to nobody');for(const e of a.log.filter(e=>e[0]==='gone'))assert(a.crew.view().some(v=>v.busy&&v.name===e[1].name),'he is said to have gone');
  a.log.length=0;y.leave(b);y.run(6);assert.equal(a.log.filter(e=>e[0]==='gone'&&e[1].name==='Папа').length,1)
}
// ---- The line of a cat in the air is cut: he comes down on everybody's screen, he does not hang there. When it is back he glides to where he is.
for(const season of ['summer','winter'])for(const high of [.6,1.3]){
  const y=post({season}),a=y.join('girl','А'),c=y.join('cat','К');y.run(1.5);Object.assign(a.walk.girl,{x:-4.6,z:8.6,way:[]});Object.assign(c.walk.cat,{x:-7.6,z:7.9,way:[],goal:null});y.run(1);
  const o=c.walk.action();assert(o&&/крышу/.test(o.label),'no way up: '+(o&&o.label));c.walk.use();const s=body(a,'cat');
  for(let t=0;t<6&&s.y<high;t+=1/30)y.run(1/30);assert(s.y>=high,'he does not climb');
  const flush=c.crew.flush,rows=[];c.crew.flush=()=>{};y.each=()=>rows.push([s.x,s.y,s.z]);y.run(2.6);
  // On the ground or on the bin beside the shed, but on something.
  const under=nav.move({x:s.x,y:s.y+.02,z:s.z},0,0,.05);assert(!s.air&&s.y-under<.1&&(s.y>.1||nav.valid(s.x,s.z,.15)),'he hangs beside the shed at '+s.y.toFixed(2)+' m');assert.equal(a.crew.owner('cat'),'cat');
  for(let i=1;i<rows.length;i++)assert(Math.hypot(rows[i][0]-rows[i-1][0],rows[i][1]-rows[i-1][1],rows[i][2]-rows[i-1][2])<.45,'he is down there in one picture');
  c.crew.flush=flush;y.run(1.6);y.each=null;assert(Math.hypot(s.x-c.walk.cat.x,s.z-c.walk.cat.z,s.y-c.walk.cat.y)<.5,'he does not find back')
}
// ---- The neighbours are in the same places for everybody
{
  const y=post(),a=y.join('girl','А'),b=y.join('dog','Б');
  Object.assign(a.walk.girl,{x:-24,z:52});Object.assign(b.walk.dog,{x:-23,z:52});y.run(40);
  let worst=0;for(const d of a.walk.guests.dogs)if(d.master&&d.owner!=='reader'){const e=b.walk.guests.find(d.id);if(gap(d.master,a.walk.girl)<40)worst=Math.max(worst,gap(d.master,e.master))}
  assert(worst<3.5,'neighbours are '+worst.toFixed(1)+' m apart');console.log('Neighbours at most',worst.toFixed(1),'m apart on two screens')
}
// ---- The ride: the others see the car, Lili at the wheel
{
  const y=post(),a=y.join('girl','А'),c=y.join('cat','В');y.run(1);const k=a.walk.car.car;
  Object.assign(a.walk.girl,{x:k.x+2,z:k.z});Object.assign(a.walk.dog,{x:k.x+2,z:k.z+1});y.run(1);
  assert(a.walk.car.choose('car-ride'));y.run(16);assert(a.walk.car.riding());
  assert(c.walk.car.out()&&c.walk.car.dogSeat.at==='wheel'&&!c.walk.car.riding());assert(gap(c.walk.car.car,k)<2.5&&gap(k,{x:-32,z:58})>4,'the car stands still for the others');
  a.walk.stop();y.run(2);assert(!c.walk.car.out()&&!c.walk.car.girlSeat.on)
}
// ---- Four children press everything
{
  let total=0;
  for(const season of ['summer','winter'])for(let round=0;round<3;round++){
    const y=post({season,lag:[.02,.3]});let free=heroes.slice(),wild=new Map();
    const steer=p=>{let w=wild.get(p);if(!w||(w.t-=1/30)<0)wild.set(p,w={t:.3+random()*2,x:random()<.35?0:random()*2-1,z:random()<.35?0:random()*2-1});return w};
    for(let i=0;i<1400;i++){
      y.run(1/10,steer);total++;
      const p=y.players[Math.floor(random()*y.players.length)];
      if(!p||free.length&&random()<.02){const h=free.splice(Math.floor(random()*free.length),1)[0];if(h)y.join(h,'И'+i,random()*9);continue}
      const k=random();
      if(k<.12)p.walk.use();else if(k<.2)p.walk.hop();else if(k<.22&&y.players.length>1){y.leave(p);free.push(p.hero)}
      else if(k<.25&&free.length){const h=free.splice(0,1)[0];free.push(p.hero);y.move(p,h)}
      else if(k<.3)p.walk.send({x:random()*30-20,z:random()*70-10});
      else if(k<.32)p.walk.stop();else if(k<.36&&p.walk.who==='cat'&&!p.walk.busy())p.walk.play('guest',random()<.5?p.walk.tom.hide:p.walk.tom.mount)
    }
    // When it gets quiet all of them see the same.
    for(const p of y.players)p.walk.stop();y.run(3);
    for(const p of y.players){
      assert.equal(p.crew.live(p.hero),true);
      for(const q of y.players){const e=gap(body(p,q.hero),body(q,q.hero));assert(e<.35||p.walk.car.riding()||q.walk.car.riding(),season+' '+p.hero+' sees '+q.hero+' '+e.toFixed(2)+' m off')}
      assert(p.walk.tom.on?gap(p.walk.cat,p.walk.dog)<.05:true)
    }
  }
  console.log('Random play of four:',total,'steps')
}
// ---- What the reviewers found in 1.11: who comes later knows what lies about and what is done
{
  const y=post(),a=y.join('girl','А');y.run(1);
  a.walk.bowl={x:3,z:4};a.walk.mess={x:-2.5,z:6};a.walk.tasks[1].have=2;y.run(1);
  const b=y.join('dog','Б',5);y.run(4);const w=b.log.filter(q=>q[0]==='world').pop();
  assert(w,'nobody tells the newcomer');assert.equal(w[1][1],3,'mess and bowl');assert(Math.abs(w[1][2]+250)<1&&Math.abs(w[1][3]-600)<1);assert(w[1].slice(5).includes(2),'the count of the errands');
  assert(!a.log.some(q=>q[0]==='world'),'the first player is told what he knows himself');
  // Lili's player leaves with the ball in her mouth: whoever has her now puts it down.
  b.walk.dog.carry=true;y.run(.5);a.log.length=0;y.leave(b);y.run(1.5);assert(a.log.some(q=>q[0]==='drop')&&!a.walk.dog.carry,'the ball stays in her mouth');
  // Two cats on one spot part, even from exactly the same place.
  const c=y.join('cat','В'),d=y.join('red','Г');y.run(1.5);
  for(const p of [c,d])Object.assign(body(p,p.hero),{x:-9,z:14,way:[],goal:null});y.run(2);assert(gap(body(c,'cat'),body(d,'red'))>.25,'one cat inside the other '+gap(body(c,'cat'),body(d,'red')))
}
// ---- What an outside reader has found: messages that come late, or without a clock
{
  const y=post({lag:[.03,.03]}),a=y.join('girl','А'),b=y.join('dog','Б');y.run(3);const k=()=>Math.round(y.t*1000),from=(at,more={})=>a.crew.take(1,Object.assign({k:at,b:[[1,...['x','z','heading','pace'].map(q=>Math.round(b.walk.dog[q]*100))]],c:[0]},more));
  // She goes over to my server and home. A packet from the server before comes a moment later.
  b.crew.flush=()=>{};a.log.length=0;a.heard.length=0;const t=k();from(t,{c:[1]});assert.equal(a.crew.where('dog'),'home');
  from(t-50,{b:[[1,900,900,0,0]],e:[[1]],w:[3,0,0,0,0]});assert.equal(a.crew.where('dog'),'home','she is in the yard again');assert(!a.log.some(q=>q[0]==='come'||q[0]==='world'),'she is greeted once more');
  y.run(.4);assert.deepEqual(a.heard.map(q=>q[1]),['bark'],'what she did on her way is lost');
  // What she did in the flat is not for the yard. And a page that was loaded anew has a clock of its own.
  from(t+300);from(t+250,{c:[1],e:[[1]]});assert.equal(a.crew.where('dog'),'yard');y.run(.4);assert.equal(a.heard.length,1,'she barks out here');
  y.run(1);from(500,{c:[1]});assert.equal(a.crew.where('dog'),'home');from(700);assert.equal(a.crew.where('dog'),'yard')
}
{
  // A message without a clock, or with half a place: the next good one is as good as ever.
  const y=post(),a=y.join('girl','А'),b=y.join('dog','Б');y.run(2);
  for(const m of [{b:[[1,900,900,0,0]]},{k:null,b:[[1,900,900,0,0]]},{k:NaN,b:[]},{k:Math.round(y.t*1000),b:[[1,900],[1],[]]}])a.crew.take(1,m);
  y.run(2,p=>p===b?{x:1,z:.3}:null);y.run(1);const d=body(a,'dog');assert(Number.isFinite(d.x+d.z+d.heading+d.y)&&gap(d,b.walk.dog)<.1,'she is gone for good: '+d.x)
}
// ---- Ten minutes before the photograph, and three go on playing: the noise is not kept, what they have done is not lost
{
  const y=post(),a=y.join('girl','А'),b=y.join('dog','Б'),c=y.join('cat','В');y.run(3);const {walk,crew}=c,tick=walk.tick;
  walk.tick=()=>{};crew.freeze(true);let most=0;
  for(let i=0;i<600;i++){for(const w of ['bark','love','climb','toot','seesaw','call'])b.crew.tell(w,1,1,1);if(i===3)a.crew.tell('mess',2,3);if(i===5)a.crew.tell('bagged');if(i%200===7)a.crew.tell('lights',(i-7)/200+1);y.run(1);most=Math.max(most,crew.pending())}
  assert(most<40,'the noise of ten minutes piles up: '+most);assert.equal(crew.live('dog'),true);c.heard.length=0;walk.tick=tick;crew.freeze(false);y.run(.5);
  assert.deepEqual(c.heard.filter(q=>q[0]==='girl').map(q=>q[1]),['mess','bagged','lights','lights','lights'],'what they have done is lost');assert(c.heard.filter(q=>q[0]==='dog').length<20,'all of it at once: '+c.heard.length);
  assert(walk.bag&&!walk.mess&&walk.lights===3)
}
console.log('PASS · four yards, one world: owners, puppets, rides, snow, ball and four children')
