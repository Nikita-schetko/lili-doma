// All scenes of grandma and grandpa together (grand.js): one after the other from the one button, one broken off and
// the next one begun at once, and the house of the blanket standing beside everything else. What a single scene does
// is tested in yard-grand.mjs, yard-grand-sweets.mjs and yard-grand-fort.mjs.
import assert from 'node:assert/strict';
import {post,nav,random,gap} from './yard-post.mjs';
import {acts} from '../src/yard/grand.js';
import {within} from '../src/yard/grand-fort.js';
import {mat} from '../src/yard/door.js';
import {nest} from '../src/yard/kitten.js';
import {post as place,seats,heroes,floor,spot} from '../src/yard/grand-kit.js';

const only=process.argv[2]||'',part=(name,f)=>{if(!only||name.startsWith(only)){const t=Date.now();f();if(only||process.env.LOUD)console.log(name,((Date.now()-t)/1000).toFixed(1)+' s')}};
const put=(a,x,z,h=-1.6)=>Object.assign(a,{x,z,heading:h,y:floor,floor,way:[],goal:null,pace:0,speed:0,vx:0,vz:0});
const of=p=>p.walk.games.find('grand'),film=p=>of(p).find('fort').film,at={girl:[-25.2,28.4],dog:[-25.3,26.2],cat:[-25.7,28.9],red:[-25.4,27.4]};
function gather(p,near=true){
  const w=p.walk,k=near?0:14;
  if(p.hero==='girl'||p.hero==='dog'){put(w.girl,at.girl[0],at.girl[1]+k);put(w.dog,at.dog[0],at.dog[1]+k)}else put(w.lead(),at[p.hero][0],at[p.hero][1]+k)
}
// Numbers of the two that only the acts themselves put to rest.
const loose=['wonder','shh','search','slap','talk','hug','swift','flip','slip','fit','twist','soles','toes'];
let why='';
function watch(y){
  const was=new Map();
  y.each=()=>{
    for(const p of y.players){
      const g=of(p),r=g.run(),id=r?r.a.id:'',note=' | '+why+' '+p.hero+' '+(r?id+r.stage+' '+r.t.toFixed(2):'-')+' '+g.where(),e=g.find('glasses'),f=film(p);
      for(const b of [g.gran,g.gramps]){
        for(const k in b.p)if(typeof b.p[k]==='number')assert(Number.isFinite(b.p[k])&&Math.abs(b.p[k])<=4,b.id+'.'+k+' '+b.p[k]+note);
        if(b.u===1)assert(nav.valid(b.x,b.z,.1),b.id+' stands in something'+note);
        const o=was.get(b);if(o)assert(Math.hypot(b.x-o[0],b.z-o[1])*30<3||o[2]!==b.u||o[3]!==r,b.id+' leaps'+note);was.set(b,[b.x,b.z,b.u,r])
      }
      // Of another scene nothing is to be seen: no blur, no sweets, no wipers, no blanket in somebody's arms.
      if(id!=='glasses')assert(!e.film.inside&&!e.film.blur&&e.film.frame<0,'the blur is left'+note);
      if(id!=='candy')assert(g.find('candy').items.every(i=>!i.k),'a sweet is left'+note);
      if(id!=='bonnet')assert(!g.car.wipers,'the wipers go'+note);
      if(id&&id!=='fort')assert(!f.held&&!f.roll&&!f.carry&&!f.flat,'the blanket is in their hands'+note);
      // One pair of glasses, on his head or somewhere else.
      const own=g.gramps.p.glasses,free=e.items[0].k>.05||e.bird.k>.05&&e.bird.wears>0;if(free)assert(own===0||own===4&&e.items[0].k<.05,'two pairs '+own+note);
      if(e.lost()>1&&id&&id!=='glasses')assert(own===0,'he has lost them and wears them '+own+note);
      // What stands, stands, whatever they play beside it.
      if(p.house&&id!=='fort')assert(f.on&&f.up===1&&f.chairs.every(c=>c===1),'the house is gone'+note);
      for(const h of heroes){const b=p.crew.body(h);if(b&&id!=='fort'&&!within(b))assert(!(f.under[h]>.02),'the blanket lies on '+h+note)}
    }
  };return y
}
const alone=(hero='girl',season='summer')=>{const y=watch(post({season})),p=y.join(hero,'Я');y.run(.2);return {y,p,w:p.walk,g:of(p)}};
function tidy(p){
  const w=p.walk,g=of(p);assert(!g.run()&&!g.busy(),'it goes on '+why);
  for(const a of [w.girl,w.dog].concat(w.tom.out?[w.cat]:[])){
    if(a.perch||w.car.out()&&a!==w.cat||a===w.cat&&(w.tom.on||w.tom.den))continue;
    assert(!a.fun||w.busy()||w.games.busy()||w.games.has(a)||w.antics.kept(a),'a pose is left '+(a===w.girl?'girl ':a===w.dog?'dog ':'cat ')+JSON.stringify(a.fun)+why);assert(a.y<.12,'in the air '+a.y+' '+why);assert(nav.valid(a.x,a.z,.08),'in a wall '+why);assert(!a.tilt&&!a.bank,'he lies askew '+why)
  }
  if(g.where()==='car')for(const b of [g.gran,g.gramps])for(const k of loose)assert(!b.p[k],b.id+'.'+k+' is left '+why)
}
const offer=(p,id)=>{const g=of(p),i=g.acts.indexOf(g.find(id));return g.offers(p.walk.lead()).filter(o=>o.i===i)[0]};
const start=(p,id)=>{const o=offer(p,id);assert(o,'no button for '+id+' '+why);assert(p.walk.play('guest',o.scene),'it does not begin '+id+' '+why)};
const through=(y,p,most=60)=>{let t=0;while(of(p).run()&&t<most){y.run(.1);t+=.1}assert(t<most,'it never ends '+why)};
const lose=(y,n)=>{for(const p of y.players)of(p).find('glasses').placed([n,0,5])};
// The two are out of the car, the glasses lost if somebody wants to look for them.
const ready=(q,id,n=1)=>{gather(q.p);q.w.stop();q.y.run(.1);if(id==='glasses'&&!q.g.find('glasses').lost())lose(q.y,n)};
const build=q=>{ready(q,'fort');start(q.p,'fort');through(q.y,q.p);q.y.run(.5);assert(film(q.p).on&&film(q.p).up===1);q.p.house=true};
// They have said hello.
const met=(hero,season)=>{const q=alone(hero,season);gather(q.p);q.y.run(6);return q};
const names=h=>acts.map(a=>a[0]).filter(id=>id!=='bonnet'||h==='cat'||h==='red');

part('row',()=>{
  assert.deepEqual(acts.map(a=>a[0]),['hug','candy','glasses','fort','bonnet']);
  // A child that looks on for a moment and presses the one button there is: everything comes once, in this order.
  // A cat says hello in two ways, his chin and round her dress. And after the house come the socks.
  for(const season of ['summer','winter'])for(const hero of heroes){
    why=hero+' '+season;const q=alone(hero,season),{y,p,w,g}=q,seen=[],cat=hero==='cat'||hero==='red',all=(cat?['hug','hug']:['hug']).concat(['candy','glasses','fort','fort'],cat?['bonnet']:[]);gather(p);y.run(7);
    for(let n=0;n<all.length;n++){
      // A cat of the yard comes by and has the button: then a finger on the car does the same.
      gather(p);w.stop();y.run(.8);const a=w.action();if(a&&/^grand/.test(a.id))w.use();else g.things()[0].tap();y.run(.6);
      let t=0;while(!g.run()&&t<12){y.run(.1);t+=.1}assert(g.run(),'nothing begins '+why+' after '+seen);seen.push(g.run().a.id);through(y,p);if(seen[n]==='fort')p.house=true;y.run(5.5);gather(p);for(let t=0;seen[n]==='fort'&&seen[n-1]!=='fort'&&offer(p,'fort').id!=='grand-tickle';t+=.2){y.run(.2);assert(t<20,'he does not hide '+why)}tidy(p)
    }
    assert.deepEqual(seen,all,why+' '+seen);
    // And when nobody is there any more they go back into the warm car, the house stays.
    gather(p,false);y.run(44);assert.equal(g.where(),'car',why);for(const b of [g.gran,g.gramps])assert(b.u===0&&gap(b,seats[b.seat].at)<.01,b.id+' is not back '+why);assert(!g.car.doorL&&!g.car.doorR);tidy(p)
  }
  why=''
});

part('house',()=>{
  // The house stands, he may even sit in it: everything else goes on beside it, and the house is still there.
  for(const season of ['summer','winter'])for(const hero of ['girl','dog','cat']){
    const q=met(hero,season),{y,p,w,g}=q;why=hero+' '+season+' builds';build(q);
    for(const id of names(hero).filter(id=>id!=='fort'))for(const n of id==='glasses'?[1,2,3,4,5]:[1])for(const inside of [false,true]){
      why=hero+' '+season+' '+id+n+(inside?' he hides':'')+' beside the house';
      if(g.where()!=='fort'){ready(q,'fort');start(p,'fort');through(y,p);y.run(.4)}
      gather(p);w.stop();if(inside){let t=0;while(!offer(p,'fort')||offer(p,'fort').id!=='grand-tickle'){y.run(.2);assert((t+=.2)<40,'he does not hide '+why)}y.run(3);gather(p)}
      if(id==='glasses')lose(y,n);y.run(.1);start(p,id);through(y,p);y.run(1);tidy(p);assert(gap(g.gramps,spot(-1.86,-.13))>.5||g.gramps.u<1||g.where()==='fort','he still sits in there '+why)
    }
    p.house=false
  }
  why=''
});

part('beside',()=>{
  // While the house stands she builds a snowman or goes home and comes out again, a cat plays with the kitten and slides.
  const other={kitten:[nest.stand.x,nest.stand.z,/^kitten/],snowman:[-4.4,-10.4,/^snow/],slide:[-6.4,7.4,/^slide/],door:[mat.x,mat.z,/^leave$/]};
  for(const hero of ['girl','dog','cat'])for(const name of hero==='cat'?['kitten','snowman','slide','door']:['snowman','door']){
    const [x,z,mine]=other[name],season=name==='kitten'?'summer':'winter';why=hero+' leaves the house for '+name;const q=met(hero,season),{y,p,w,g}=q;build(q);
    if(name==='door')w.games.find('door').hooks({leave(){},home(){},say(){},trail(){}});
    put(w.lead(),x,z);for(const b of [w.girl,w.dog])if(b!==w.lead())put(b,x+.8,z+.7);const played={};
    y.run(26,()=>{const a=w.action();if(random()<.04&&a&&mine.test(a.id)){played[a.id]=1;w.use()}return null});
    w.stop();y.run(3);if(process.env.LOUD)console.log(why,Object.keys(played).join());assert(Object.keys(played).length,'nothing was played '+why);
    gather(p);y.run(4);tidy(p);assert(film(p).on&&film(p).up===1,'the house is gone '+why);assert(g.offers(w.lead()).length,'the two have nothing to offer any more '+why);p.house=false
  }
  why=''
});

part('pairs',()=>{
  // One is broken off at any moment by the stick, and the next one begins at once.
  for(const hero of ['girl','dog','cat'])for(const a of names(hero))for(const b of names(hero))for(const s of [.7,3.5,8,13]){
    const n=1+(random()*5|0);why=hero+' '+a+' for '+s+' s, then '+b+', glasses '+n;const q=met(hero,random()<.5?'summer':'winter'),{y,p,w,g}=q;
    ready(q,a,n);start(p,a);y.run(s);w.stop();y.run(.15);assert(!g.busy(),'the stick does not end it '+why);
    let t=0;while(g.run()&&t<9){y.run(.1);t+=.1}ready(q,b,n);t=0;while(!offer(p,b)&&t<9){y.run(.2);t+=.2;gather(p)}
    start(p,b);through(y,p);y.run(2);tidy(p)
  }
  why=''
});
if(!only)console.log('PASS yard-grand-all: five scenes in a row for four heroes, the house beside all the others, every scene after every broken one');
