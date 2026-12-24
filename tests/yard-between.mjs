// What happens BETWEEN the games of the yard: the ring, the roof, the snowman, the mud and the
// entrance, while somebody comes, goes or plays another one. Every part once went wrong.
// No page and no network, see yard-post.mjs. Ends by itself.
import assert from 'node:assert/strict';
import {post,nav,gap,reseed} from './yard-post.mjs';
import * as F from '../src/yard/sled-films.js';
import * as D from '../src/yard/door.js';
import {makeMud,makeShare} from '../src/yard/mud.js';
import {floorY} from '../src/yard/layout.js';

const heroes=['girl','dog','cat','red'],top=F.at(...F.rest.big),G=p=>p.walk.games.find('sled'),say=t=>console.log('ok',t);
const put=(a,x,z)=>Object.assign(a,{x,z,y:floorY,floor:floorY,goal:null,way:[]});
const yard=(season,...who)=>{reseed();const y=post({season}),l=who.map((h,i)=>y.join(h,'ABCD'[i]));y.run(3);return [y,...l]};
// My own heroes to the top of the hill, beside the ring.
const up=p=>heroes.forEach((h,i)=>{const b=G(p).body(h),w=p.walk;if(b&&!w.away(b)&&(i<2||(h===(w.skin||'cat')?w.tom:w.mate).out))put(b,top.x-1.5+i*.95,top.z-1.35-(i%2)*.35)});
// One ride to its end, until the yellow button says «Ещё!».
const ride=(y,p)=>{up(p);y.run(.5);G(p).call(0);for(let k=0;k<260&&G(p).my.on!=='after';k++)y.run(.1);assert.equal(G(p).my.on,'after')};

// ---- One goes down the roof, the other pulls the ring up: each game asks the other whether it has him
for(const season of ['winter','summer'])for(const [a,b] of [['dog','cat'],['girl','cat'],['red','cat']]){
  const [y,p,q]=yard(season,a,b);ride(y,p);G(p).again();y.run(1);put(q.walk.cat,-7.6,7.9);y.run(.4);assert(q.walk.action(),'nothing to press at the shed');q.walk.use();
  let both=0;for(let k=0;k<60;k++){y.run(.1);if(G(p).run.tow&&q.walk.games.find('slide').acts.cat)both++}assert(both>10,`${a}, ${b}: not at the same time`)
}
say('the roof and the rope at the same time');

// ---- Whoever comes in while a friend pulls the ring up sees it on its rope
for(const season of ['winter','summer']){
  const [y,p]=yard(season,'dog');ride(y,p);G(p).again();y.run(1);const q=y.join('cat','B');y.run(3);
  assert(G(p).run.tow&&G(q).run.tow,'he pulls at nothing');assert(Math.abs(G(p).rings[0].s-G(q).rings[0].s)<3,'the ring lies somewhere else')
}
say('a newcomer sees the rope');

// ---- Beside the hill the ring is not taken up and dropped in every step
{
  const [y,p]=yard('winter','dog'),t=G(p).rings[0];let o=null;for(let q=-9;q<0;q+=.25)for(let u=-9;u<9;u+=.25){const a=F.at(q-2,u);if(!o&&a.x<18.4&&a.x>17.8&&a.z>24&&a.z<40&&nav.valid(a.x,a.z,.5))o={s:q,u,a}}
  assert(o);p.log.length=0;for(let k=0;k<40;k++){Object.assign(t,{where:t.where==='tow'?'tow':'low',idle:0});if(t.where==='low')Object.assign(t,{s:o.s,u:o.u});if(k%4===0)put(p.walk.dog,o.a.x,o.a.z);y.run(.1,()=>({x:0,z:k%4<2?1:-1}))}
  const said=p.log.filter(([n,d])=>n==='game'&&d.game==='sled'&&d.what==='up').length;assert(said<3,'taken up '+said+' times')
}
// Nor when Lili runs up past it and the girl still stands below.
{
  const [y,p]=yard('summer','dog'),t=G(p).rings[0],a=F.at(-11.6,.2),b=F.at(-8.4,.6);p.log.length=0;
  for(let k=0;k<40;k++){if(!G(p).run.tow)Object.assign(t,{where:'low',s:-9.6,u:.2,idle:0});put(p.walk.girl,b.x,b.z);if(k%4===0)put(p.walk.dog,a.x,a.z);y.run(.1,()=>({x:-Math.sin(F.down)*(k%4<2?1:-1),z:-Math.cos(F.down)*(k%4<2?1:-1)}))}
  const said=p.log.filter(([n,d])=>n==='game'&&d.game==='sled'&&d.what==='up').length;assert(said>0&&said<5,'taken up '+said+' times')
}
// And a button that would let go of it again at once is not there at all: it stood before the smells.
{
  const [y,p]=yard('summer','dog'),t=G(p).rings[0],o=F.at(-2.6,0);let seen=0;for(let u=-9;u<9;u+=.2)for(let q=-9;q<-1;q+=.4){
    const r=F.at(q,u),a={x:18.3,z:r.z};if(r.x<19||r.x>21||!nav.valid(a.x,a.z,.3))continue;Object.assign(t,{where:'low',s:q,u,idle:0});put(p.walk.dog,a.x,a.z);put(p.walk.girl,a.x-1,a.z);seen++;
    assert(!(G(p).offers(p.walk.dog)||[]).some(o=>o.id==='sled-up'),'a button that does nothing')}
  assert(seen>5);Object.assign(t,{where:'low',s:-2.6,u:0,idle:0});put(p.walk.dog,o.x+1.2,o.z);assert(G(p).offers(p.walk.dog).some(o=>o.id==='sled-up'),'no button at the ring')
}
say('beside the hill');

// ---- A friend hops on just as the others set off: the pilot sees him on it
{
  let late=0;for(let w=3;w<6;w+=.2)for(const away of [2,4,6]){
    const [y,p,q]=yard('summer','dog','cat');put(p.walk.dog,top.x-.4,top.z-1.6);put(p.walk.girl,top.x-4.4,top.z+7.4);put(q.walk.cat,top.x-away*.7,top.z+away*.7);y.run(.5);G(p).call(0);y.run(w-1.4);
    const r=G(p).run.ride;if(!r||r.phase!=='call'||r.acts.cat||!G(q).run.ride)continue;G(q).call(0);
    for(let k=0;k<90;k++){y.run(.1);const r=G(p).run.ride;if(r&&r.phase==='ride'&&r.t>2.6&&r.acts.cat){late++;assert(gap(p.crew.body('cat'),p.walk.dog)<4,'he hangs in the air '+gap(p.crew.body('cat'),p.walk.dog).toFixed(1)+' m behind')}}
  }
  assert(late>200,'nobody came late')
}
say('a late hop');

// ---- Whoever has called gets off again before it goes
{
  const [y,p]=yard('winter','girl');up(p);y.run(.2);G(p).call(0);y.run(1.5);y.run(.8,()=>({x:-.6,z:-.8}));y.run(1);assert(!G(p).run.ride,'the others sit on without her');
  const [v,a,b]=yard('winter','girl','dog');up(a);up(b);v.run(.6);G(a).call(0);v.run(.5);G(b).call(0);v.run(1);v.run(.7,p=>p===a?{x:-.6,z:-.8}:null);let rode=false;for(let k=0;k<60&&!rode;k++){v.run(.1);if(k%5===4&&G(b).my.on==='ride')G(b).press();rode=!!G(b).run.ride&&G(b).run.ride.phase==='ride'}assert(rode,'his friend never goes')
}
say('off before it goes');

// ---- Down on the belly while a friend has the rope of the ring: nobody keeps his pose
{
  const [y,p,q]=yard('winter','dog','cat');put(p.walk.dog,0,20);put(p.walk.girl,1,20);ride(y,q);for(let k=0;k<60&&G(p).run.ride;k++)y.run(.1);G(q).again();y.run(1.5);const o=F.at(-17,.3);put(p.walk.dog,o.x,o.z);p.walk.dog.heading=F.down;y.run(.1);assert(G(p).run.tow&&G(p).plop(),'no belly');y.run(18);
  put(p.walk.dog,0,20);put(p.walk.girl,1,20);y.run(12);assert(!G(p).run.tow,'the rope is still in his hand');assert(!p.crew.body('cat').fun,'he keeps his pose')
}
say('the belly and the rope');

// ---- Winter is in the middle of a ride when I change to Рыжик: nothing of it stays on my own hero
for(const what of ['slide','ring'])for(let at=1;at<12;at+=2.5){
  const [y,p,q]=yard('winter','cat','girl');if(what==='slide'){put(p.walk.cat,-7.6,7.9);y.run(.4);p.walk.use()}else{up(p);y.run(.4);G(p).call(0)}
  y.run(at);y.move(q,'red');y.run(2.4);const a=q.walk.cat;if(q.walk.games.has(a))continue;
  assert(!a.fun,`${what} ${at}: a face that is not his`);for(const k of ['tilt','bank','tumble','sink','rein'])assert(!(Math.abs(a[k]||0)>.02),`${what} ${at}: ${k} stays`)
}
say('another cat in the middle of a ride');

// ---- Lili rolls a snowball for the girl, and a child comes in as Lili: the ball stays where it was
{
  const [y,p]=yard('winter','girl'),g=p.walk.games.find('snowman');for(let i=0;i<60;i++){const o=(g.offers(p.walk.girl)||[]).find(o=>/^snow/.test(o.id));if(o){o.tap();break}put(p.walk.girl,-4.6+Math.sin(i)*(1+i*.06),-10.2+Math.cos(i)*(1+i*.06));y.run(.2)}
  let t=0;while(!(p.walk.dog.fun&&p.walk.games.has(p.walk.dog))&&t++<200)y.run(.2);assert(p.walk.dog.fun,'she has no ball');y.run(1);
  const q=y.join('dog','B');y.run(9,p=>p===q?{x:.25,z:.97}:null);const d=p.crew.body('dog');assert(!d.fun||!(d.fun.k>.5),'she goes on rolling for ever')
}
say('the snowball of a Lili who is somebody else now');

// ---- Out of the entrance and gone, on every step of the way: nobody walks above the ground
for(let u=-3;u<.3;u+=.15){
  const [y,p,q]=yard('summer','girl','dog');put(q.walk.dog,4,12);const o=D.spot(u,0);put(p.walk.girl,o.x,o.z);y.run(.12);y.leave(p);y.run(5);
  const a=q.walk.girl;assert(!q.walk.away(a));assert(a.y<.03,`from ${u.toFixed(2)}: she walks ${a.y.toFixed(3)} m above the ground`);assert(nav.valid(a.x,a.z,.1),'she stands in the wall')
}
say('the doorstep');

// ---- Somebody comes, and the list of the places knows him a moment later: he hears how dirty she is
{
  const words=[],mud=makeMud();let own=true,known=false;const s=makeShare({mud,mine:()=>own,company:()=>known,tell:(...v)=>{if(known)words.push(v[0])}});
  mud.soil(.8);mud.known=mud.told=true;for(let i=0;i<30;i++)s.tick(1/30);s.greet();own=false;for(let i=0;i<4;i++)s.tick(1/30);known=true;for(let i=0;i<90;i++)s.tick(1/30);assert(words.includes(2),'nobody tells him')
}
// And if the word comes only when he has begun with clean paws, he still takes it. What he has told himself stands.
{
  const mud=makeMud(),s=makeShare({mud,mine:()=>true,company:()=>true,tell(){}});for(let i=0;i<150;i++)s.tick(1/30);assert(mud.known);s.hear(false,2,80,80,80,80,70);assert(mud.level>.7,'two different Lilis');
  mud.clean();s.hear(false,2,80,80,80,80,70);assert(!mud.level,'washed, and dirty again by an old word')
}
say('the mud and a newcomer');
console.log('yard-between: all fine');
