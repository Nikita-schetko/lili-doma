// The hill behind the end of the house, and the way round it. The earth is one even skin without a
// step, everybody stands on it, everybody gets up and down again, alone, on the lead and as four
// players. For the logic all heights are over the ground, see terrain.js.
import assert from 'node:assert/strict';
import * as T from 'three';
import * as L from '../src/yard/layout.js';
import * as E from '../src/yard/terrain.js';
import {yardNavigation} from '../src/yard/nav.js';
import {makeWalk} from '../src/yard/walk.js';
import {makeFriends} from '../src/yard/friends.js';
import {makeWinterPlay} from '../src/yard/winter-play.js';
import {makeGames} from '../src/yard/games.js';
import {makeKeep} from '../src/yard/keep.js';
import {makeRope} from '../src/yard/leash.js';
import {makeEyeline} from '../src/yard/eyeline.js';
import {post} from './yard-post.mjs';
const {hypot,abs,max,min,sin,cos,atan2,PI}=Math,{heightAt,gradeAt,crest,run,tracks,fan}=E;
const nav=yardNavigation(),gap=(a,b)=>hypot(a.x-b.x,a.z-b.z),top={x:30.4,z:11.4};
let seed=5;const random=()=>(seed=(Math.imul(seed,48271)>>>0)%2147483647)/2147483647;

// ---- The earth
{
  let jump=0,lean=0,at='';
  for(let x=14;x<48;x+=.11)for(let z=-38;z<44;z+=.13){
    const h=heightAt(x,z);assert(h>=0&&h<4.4&&Number.isFinite(h),'no earth at '+x+','+z);
    // A hair's breadth further it is as high as here: no step, no gap, at any seam of the mesh.
    jump=max(jump,abs(heightAt(x+.004,z)-h),abs(heightAt(x,z+.004)-h));
    if(x>17&&x<34.3&&z>1.6&&z<45){const k=E.steep(x,z);if(k>lean){lean=k;at=x.toFixed(1)+','+z.toFixed(1)}}
  }
  assert(jump<.006,'a step in the earth: '+jump.toFixed(3));assert(lean<.75,'too steep at '+at+': '+lean.toFixed(2));
  // Everywhere else the world stays as flat as it was, not nearly but exactly.
  for(let x=L.site.x0;x<18;x+=.37)for(let z=L.site.z0;z<L.site.z1;z+=.41)assert.equal(heightAt(x,z),0,'the yard is not flat at '+x+','+z);
  for(const r of L.front.paving.concat(L.paving))for(const x of [r.x0,(r.x0+r.x1)/2,r.x1])for(const z of [r.z0,(r.z0+r.z1)/2,r.z1])if(x<20)assert.equal(heightAt(x,z),0,'a path climbs at '+x+','+z);
  for(const x of [NaN,Infinity,-1e9])assert(!heightAt(x,3)&&!heightAt(30,x),'odd numbers');
  // The top is flat enough for a bench and high enough to be one.
  for(let i=0;i<24;i++){const h=heightAt(crest.x+crest.r*.8*sin(i),crest.z+crest.r*.8*cos(i));assert(h>3.6&&h<4.2,'the top is '+h.toFixed(2))}
  // The run: long, even, level from side to side, and it ends on flat ground without a tree in it.
  const l=gap(run.from,run.to),ux=(run.to.x-run.from.x)/l,uz=(run.to.z-run.from.z)/l;let last=9,most=0;assert(l>20&&l<25);
  for(let s=0;s<=l;s+=.25){
    const x=run.from.x+ux*s,z=run.from.z+uz*s,h=heightAt(x,z);assert(h<=last+.004,'it goes uphill again after '+s);last=h;most=max(most,E.steep(x,z));
    for(const t of [-1,1])assert(abs(heightAt(x+uz*t*run.half*.8,z-ux*t*run.half*.8)-h)<.09,'it leans to the side after '+s);
    for(const t of [-1,0,1])assert(nav.valid(x+uz*t*run.half,z-ux*t*run.half,.35),'something stands in the run after '+s)
  }
  assert(most<.445,'the run is steeper than 24 degrees');assert(heightAt(run.to.x,run.to.z)<.08&&E.steep(run.to.x,run.to.z)<.09,'the landing is not flat');
  assert.equal(gradeAt(25,20),gradeAt(28,11),'gradeAt makes new objects');
  // How fast one goes: slower up, faster down, never much.
  assert.equal(E.stride(0),1);for(let k=-2;k<=2;k+=.05){const s=E.stride(k);assert(s>=.7&&s<=1.13&&(k>.01?s<1:k<-.01?s>1:true),'stride '+k)}
  // A lens behind the hump has to rise until it sees the hero, and then it does.
  let hid=0;for(let i=0;i<4000;i++){
    const a={x:18+random()*16,z:2+random()*40},w=random()*2*PI,b={x:a.x+3.4*sin(w),z:a.z+3.4*cos(w)},y=heightAt(a.x,a.z)+.5,e=heightAt(b.x,b.z)+(i%2?.42:.15),k=E.hidden(b.x,e,b.z,a.x,y,a.z);
    assert(k>=0&&k<2,'it rises '+k);if(k>0)hid++;for(let u=0;u<=.9;u+=.1)assert(e+k+(y-e-k)*u>=heightAt(b.x+(a.x-b.x)*u,b.z+(a.z-b.z)*u)+.119,'earth before the glass')
  }
  assert(hid>50,'no hump was ever in the way');assert(E.hidden(-5,1,0,-8,1,0)===0);console.log('the run is '+l.toFixed(1)+' m, at most '+(Math.atan(most)*180/PI).toFixed(0)+' degrees; a hump in the way '+hid+' times of 4000')
}
// ---- Things that belong to the scene go up with it and come back
{
  const o=new T.Object3D(),p=new T.Vector3();
  for(const tilt of [0,1])for(const [x,z] of [[25,20],[30,12],[3,3],[23,25]]){
    o.position.set(x,.3,z);o.rotation.y=.7;o.scale.setScalar(.8);E.raise(o,tilt);o.updateMatrixWorld();p.setFromMatrixPosition(o.matrixWorld);
    assert(abs(p.y-.3-heightAt(x,z))<1e-6&&o.position.y===.3,'raised wrong');assert.equal(o.matrixAutoUpdate,!heightAt(x,z));
    if(tilt&&heightAt(x,z)){p.set(.2,0,.3).applyMatrix4(o.matrixWorld);assert(abs(p.y-.3-heightAt(p.x,p.z))<.05,'it does not lie on the slope')}
  }
}
// ---- The leash lies on the slope and not in it
for(const fps of [12,60]){
  const rope=makeRope(),ground=(x,z)=>heightAt(x,z)+.03;
  for(let s=0;s<30;s+=1/fps){
    const u=s/30,x=20.4+u*9,z=26-u*12,h={x,y:heightAt(x,z)+.6,z},d={x:x+1.6*sin(s*.6),y:0,z:z+1.6*cos(s*.6)};d.y=heightAt(d.x,d.z)+.5;
    rope.step(1/fps,h,d,2.6+sin(s),ground);for(const p of rope.points)assert(Number.isFinite(p.x+p.y+p.z)&&p.y>=ground(p.x,p.z)-.03,'the strap is in the earth')
  }
}
// ---- Round the house on both sides, and up the hill from every side
const box=(x0,x1,z0,z1)=>({x0,x1,z0,z1,h:9,id:'edge'}),{arch}=L.front;
const shut={arch:box(arch.x0-.5,arch.x1+.5,arch.z0+2,arch.z0+3),end:box(17,20.4,34,35),hill:box(20.4,36,34,35),west:box(L.site.x0,L.house.long.x0+1,0,1),gate:box(15.4,15.8,23.6,27.2),gap:box(15.4,15.8,8,10.1)};
const ends=(n,a,b)=>{const way=n.path(a,[b]);if(!way.length)return false;let p=a;for(const q of way){const k=Math.ceil(gap(p,q)/.05)||1;for(let i=0;i<=k;i++)assert(n.valid(p.x+(q.x-p.x)*i/k,p.z+(q.z-p.z)*i/k,.24),'the way cuts a corner at '+q.x+','+q.z);p=q}return gap(p,b)<.45};
{
  const door=L.spawn.girl,glade={x:-15,z:55},n=(...list)=>yardNavigation(L.blocks.concat(list.map(k=>shut[k])));
  assert(ends(n('arch','west','hill'),door,glade)&&ends(n('arch','west','hill'),glade,door),'one cannot walk round the end of the house');
  assert(ends(n('end','west','hill'),door,glade),'the passage is shut');assert(!ends(n('end','arch','west','hill'),door,glade),'there is a hole somewhere');
  for(const list of [['gate','arch','west'],['gap','arch','west'],['gap','gate']])assert(ends(n(...list),door,top)&&ends(n(...list),top,door),'the hill is shut, with '+list);
  // Every metre of the new ground leads up to the bench and home again. Nobody can get lost up there.
  let spots=0;for(let x=15.9;x<L.site.x1;x+=.83)for(let z=1;z<47.2;z+=.91)if(nav.valid(x,z,.3)){
    spots++;const w=nav.path({x,z},[door]);assert(w.length&&gap(w[w.length-1],door)<.45,'no way home from '+x.toFixed(1)+','+z.toFixed(1))
  }
  assert(spots>500,'only '+spots);
  // Beyond the edges there is nothing to walk on.
  for(const [x,z] of [[30,0],[35,20],[20,-10],[25,49]])assert(!nav.valid(x,z,.2),'one leaves the world at '+x+','+z);
  for(const p of L.hillside.concat(L.wildwood.trees)){let free=0;for(let i=0;i<12;i++)free+=nav.valid(p.x+1.3*sin(i*PI/6),p.z+1.3*cos(i*PI/6),.25);assert(free>=4,p.kind+' stands in a corner')}
  assert.equal(L.zoneAt(top.x,top.z).id,'hill');assert.equal(L.zoneAt(18.9,33).id,'end');assert.equal(L.zoneAt(18.9,44).id,'end');assert.equal(L.sideOf(top.x,top.z),'hill');assert.equal(L.sideOf(18.9,43),'front');
  for(const id of ['crest','endwall'])assert(L.sniffs.some(q=>q.id===id));
  // Between a plant and the border one either gets through or nothing at all fits in: no trap.
  for(const q of L.eastern.rounds)for(const b of L.eastern.blocks)if(b.id==='edge'||b.id==='fence'){
    const d=hypot(max(b.x0-q.x,q.x-b.x1,0),max(b.z0-q.z,q.z-b.z1,0))-q.r;assert(d<.09||d>.42,'a trap of '+d.toFixed(2)+' m at '+q.x+','+q.z)
  }
  console.log(spots+' places on the new ground, all lead up and home')
}
// ---- Everybody walks up and down, with whoever belongs to him
function alone(who,season){
  const emit=(n,d)=>w.log.push([n,d]),w=makeWalk({nav,season,random,emit:(...v)=>emit(...v)});w.log=[];w.nav=nav;
  w.guests=makeFriends({walk:w,nav,random,emit});w.tom=makeWinterPlay({walk:w,nav,season,random,emit});w.games=makeGames({walk:w,nav,season,random,keep:makeKeep(),emit});
  if(who!=='girl')w.swap(who);return w
}
const firm=(w,why)=>{
  for(const [n,a] of [['girl',w.girl],['dog',w.dog],...(w.tom&&w.tom.out&&!w.tom.on?[['cat',w.cat]]:[])]){
    assert([a.x,a.y,a.z,a.heading,a.pace].every(Number.isFinite),n+' is NaN '+why);
    // On the old slide one hangs on the bar and plumps into the heap: yard-slide.mjs looks after that.
    if(w.games&&w.games.has(a)){assert(a.y>-.45&&a.y<2.9,n+' is at '+a.y+' on the old slide '+why);continue}
    // `y` is over the ground. Whoever is not in the air and not on a thing stands on it, hill or not.
    if(!a.air&&!a.v&&a.y<.1)assert(abs(a.y-L.floorY)<.012||a.floor>.05,n+' floats '+a.y.toFixed(3)+' '+why);
    assert(a.y>=L.floorY-1e-6&&a.y<2.4,n+' is at '+a.y+' '+why);if(a.y<.1)assert(nav.valid(a.x,a.z,.15),n+' is inside something '+why+' '+a.x.toFixed(2)+','+a.z.toFixed(2))
  }
};
for(const season of ['summer','winter'])for(const who of ['girl','dog','cat'])for(const fps of [12,60]){
  const w=alone(who,season),dt=1/fps,why=season+' '+who+' '+fps;
  Object.assign(w.girl,{x:14,z:25.4});Object.assign(w.dog,{x:13,z:25.2});if(who==='cat')Object.assign(w.cat,{x:14.2,z:24.6});
  const lead=w.lead(),mates=[w.girl,w.dog].filter(a=>a!==lead);
  const go=(p,s)=>{w.send(p);let t=0;for(;t<s&&gap(lead,p)>.6;t+=dt){if(!w.ordered()&&!w.busy())w.send(p);w.tick(dt,{x:0,z:0});firm(w,why)}return t};
  const up=go(top,40);assert(gap(lead,top)<.7,why+' does not get up: '+lead.x.toFixed(1)+','+lead.z.toFixed(1));
  for(let t=0;t<6;t+=dt){w.tick(dt,{x:0,z:0});firm(w,why)}
  for(const a of mates)assert(gap(a,lead)<4.6&&heightAt(a.x,a.z)>2.2,why+': somebody stays below, '+gap(a,lead).toFixed(1)+' m');
  // A jump up there is a jump like any other. The button of the girl is for Lili.
  const {x,z}=lead;w.hop();let high=0;for(let t=0;t<2.2;t+=dt){w.tick(dt,{x:0,z:0});high=max(high,lead.y,w.dog.y);firm(w,why)}let more=0;for(;more<2&&(lead.air||w.dog.air);more+=dt){w.tick(dt,{x:0,z:0});firm(w,why)}assert(high>.12&&high<1.6,why+' jumps '+high.toFixed(2));assert(!lead.air&&!w.dog.air&&gap(lead,{x,z})<1.2,why+' has not landed');
  const down=go({x:run.to.x,z:run.to.z},40);assert(gap(lead,run.to)<.7,why+' does not get down');
  const round=go({x:18.9,z:43.4},40);assert(gap(lead,{x:18.9,z:43.4})<.7);if(fps===60)console.log(why+' fps: up '+up.toFixed(1)+' s, down '+down.toFixed(1)+' s, round the corner '+round.toFixed(1)+' s')
}
// The same way is slower up than down.
{
  const time=(a,b)=>{const w=alone('girl','summer'),g=w.girl;Object.assign(g,{x:a.x,z:a.z,heading:atan2(b.x-a.x,b.z-a.z)});Object.assign(w.dog,{x:a.x+.7,z:a.z});let t=0;for(;t<30&&gap(g,b)>.5;t+=1/60){const l=gap(g,b);w.tick(1/60,{x:(b.x-g.x)/l,z:(b.z-g.z)/l})}return t};
  const a={x:25.6,z:33.6},b={x:30.4,z:17.4},up=time(a,b),down=time(b,a);assert(up<20&&down<up*.93,'up '+up.toFixed(1)+', down '+down.toFixed(1))
}
// ---- A child who presses everything
{
  let leaps=0;for(let round=0;round<6;round++){
    const who=['girl','dog','cat'][round%3],w=alone(who,round%2?'winter':'summer');Object.assign(w.girl,{x:27,z:20});Object.assign(w.dog,{x:27.8,z:20.4});if(who==='cat')Object.assign(w.cat,{x:26.4,z:20.6});
    let x=0,z=0;for(let i=0;i<7000;i++){
      if(random()<.03){const a=random()*7,k=random();x=k*sin(a);z=k*cos(a)}if(random()<.012&&w.hop())leaps++;
      if(random()<.01)w.send({x:16+random()*18,z:2+random()*44});if(random()<.006)w.use();if(random()<.004&&who!=='cat')w.swap();
      w.tick([1/60,1/30,1/12][round%3],{x,z});firm(w,'pressed '+round+' '+i+' '+w.act)
    }
  }
  assert(leaps>20,'only '+leaps+' leaps')
}
// ---- Nothing hides whoever stands up there
{
  const eyes=makeEyeline(),mine=eyes.still.filter(q=>q.x>19.5&&q.x<35&&q.z>1&&q.z<45);assert(mine.length>25);
  for(const q of mine)assert(q.y1>q.y0&&q.y0>=heightAt(q.x,q.z)-1e-6,'a thing in the earth');
  // The bench on the top is as high as the top.
  assert(mine.some(q=>gap(q,crest)<2.4&&q.y0>3.6))
}
// ---- Four players, each on his own way, and then the line breaks
for(const season of ['summer','winter']){
  const y=post({season}),p=['girl','dog','cat','red'].map((h,i)=>{const q=y.join(h,'АБВГ'[i],i*3-4);y.run(.6);return q});y.run(2);
  const own=q=>q.walk.lead(),goals=[top,{x:25,z:30},{x:18.9,z:36},{x:22.4,z:16}];
  p.forEach((q,i)=>Object.assign(own(q),{x:13.2+i*.4,z:24.4+i*.6}));y.run(.5);
  const aim=q=>{const i=p.indexOf(q),a=own(q),w=nav.path(a,[goals[i]])[0]||goals[i],l=gap(a,w);return gap(a,goals[i])<.5||l<.05?null:{x:(w.x-a.x)/l,z:(w.z-a.z)/l}};
  y.each=()=>{for(const q of p)firm(q.walk,season+' four')};y.run(24,aim);
  p.forEach((q,i)=>assert(gap(own(q),goals[i])<1,q.crew.me()+' does not arrive: '+own(q).x.toFixed(1)+','+own(q).z.toFixed(1)));y.run(1.5);
  // Each sees each of the others there, on the ground.
  const seen=(q,h)=>h==='girl'?q.walk.girl:h==='dog'?q.walk.dog:h===q.walk.skin?q.walk.cat:q.walk.mate,names=['girl','dog','cat','red'];
  for(const q of p)names.forEach((h,i)=>{const a=seen(q,h);assert(gap(a,own(p[i]))<.12,q.crew.me()+' sees '+h+' elsewhere: '+gap(a,own(p[i])).toFixed(2));assert(abs(a.y-own(p[i]).y)<.03&&a.y<.2,'not on the ground')});
  // One goes in the middle of it: whoever is left stands in a free place and comes along.
  y.leave(p[1]);y.leave(p[2]);p.splice(1,2);y.run(4,q=>q===p[0]?{x:-.6,z:.7}:null);
  for(const q of p)firm(q.walk,season+' after the line broke');y.each=null
}
console.log('PASS · the hill: one skin of earth, two ways round the house, up and down for everybody, 42000 random presses, four players')
