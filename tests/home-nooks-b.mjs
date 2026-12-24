// The nooks of kitchen, bath, nursery and corridor with all their things, without a page: a cloth
// that flies, a drawer, socks, feathers, wool, two pictures. Four heroes go in and out, find each
// other and are torn away in the middle, everywhere at random. No number goes wild, nothing leaves
// the flat, and when all are out everything lies where it lay and nothing more is drawn.
import assert from 'node:assert/strict';
import * as T from 'three';
import {navigation} from '../src/navigation.js';
import {rooms} from '../src/world.js';
import {makeNooks} from '../src/nooks.js';
import {makeNookStage} from '../src/nook-parts.js';
import {nooks} from '../src/nooks-list.js';
import {more} from '../src/nooks-b.js';
import {nookIconsB} from '../src/icons-nook-b.js';
import {nookGaps,nookRecipes} from '../src/nook-sounds-b.js';
import {gaps} from '../src/yard/sounds-more.js';
import {blocks} from './home-floor.mjs';

const {hypot,abs}=Math,heroes=['girl','dog','cat','red'],val=(v,h)=>typeof v==='function'?v(h):v;
let seed=+process.env.SEED||9;const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);

// ---- The list
assert.deepEqual(more.map(n=>n.id),['table','drawer','laundry','chair','high','picture'],'the number of a nook must never change');
for(const n of more)assert(nookIconsB.includes('id="antic-'+n.icon+'"'),n.icon);
assert(!nookIconsB.includes('undefined')&&!nookIconsB.includes('NaN'));
for(const room of ['kitchen','bath','playroom','passage'])for(const h of heroes)assert(nooks.some(n=>n.room===room&&(!n.who||n.who.includes(h))),h+' has nothing in '+room);
// Every sound has a gap and a recipe, and what the nooks ask for is there.
const made=nookRecipes({tone(){},puff(){},chime(){},spring(){}});
for(const id in nookGaps){assert(made[id],id);made[id](0,1,{});assert(gaps[id]!==undefined,id+' is not in sounds-more.js')}

// ---- A stage: rooms with one batch each, heroes made of joints
for(const r of rooms){r.decor=new T.Group();const g=new T.BoxGeometry(1,1,1);r.decor.add(new T.Mesh(g,new T.MeshLambertMaterial({vertexColors:true})))}
const y={girl:[1.16,.02,1.33],dog:[.65,.25,.80],cat:[.44,.21,.62],red:[.44,.21,.62]};
function model(h){
  const root=new T.Group(),node=(name,x,Y,z,to=root)=>{const o=new T.Object3D();o.name=name;o.position.set(x,Y,z);to.add(o);return o},[a,b,c]=y[h];
  const head=node('Head',0,a,b),tail=new T.Mesh(new T.CylinderGeometry(.03,.03,.4,6,6).translate(0,.2,0));tail.name='Tail';tail.position.set(0,a*.8,-.2);root.add(tail);
  node('Ear',-.08,.05,0,head);node('Ear',.08,.05,0,head);node('Foot',-.06,.02,0);node('Foot',.06,.02,0);
  if(h!=='girl')for(const s of [-1,1])node('Paw',0,-.1,0,node('Forearm',0,-.15,0,node('Shoulder',s*.06,a*.6,.15)));
  const points={crown:node('',0,c-a,0,head),nose:node('',0,0,.15,head),back:node('',0,a*.8,0),chest:node('',0,a*.7,.1),neck:node('',0,a*.9,b),belly:node('',0,a*.4,0),mouth:node('',0,-.05,.14,head),tail:node('',0,.4,0,tail)};
  for(const n of ['cheek','shoulder','palm','knee'])points[n]=[-1,1].map(s=>node('',s*.1,a*.6,.05));
  // A real model puts its head back on the neck in every frame, before anybody bends it.
  const home=head.position.clone();return {root,points,update:()=>(head.position.copy(home),0)}
}
const floor=blocks(),nav=navigation(floor),at={},models={};let busy=false,films=0,noises=0;
for(const h of heroes){at[h]={x:0,y:0,z:2.5,heading:0,speed:0,floor:0,bark:0,nook:0};models[h]=model(h)}
// The pram paints its blanket on a canvas: there is no page here, any brush will do.
const brush=new Proxy({},{get:(o,k)=>k in o?o[k]:()=>brush,set:(o,k,v)=>{o[k]=v;return true}});
globalThis.document={getElementById:()=>null,createElement:()=>({getContext:()=>brush,width:0,height:0})};
// The places of this part, wherever they stand in the list.
const first=nooks.findIndex(n=>n.id==='table');
let me='dog';const near=[];
const w={nav,random,me:()=>me,body:h=>at[h],here:()=>true,live:()=>true,mine:()=>true,taken:()=>false,room:()=>nooks[first+1].room,busy:()=>busy,go(){},stop(){},tell(){},film(){films++},emit(){}};
const rules=makeNooks(w),scene=new T.Scene(),camera=new T.PerspectiveCamera(50,4/3,.03,30);rules.soon(1e6);
const loose=[],stage=makeNookStage({world:{scene,camera,lightDevice:false,project:()=>({x:0,y:0,front:false})},rules,body:w.body,noise:(name,x,Y,z,gain)=>{noises++;assert(!name||typeof name==='string');assert([x,Y,z,gain===undefined?1:gain].every(Number.isFinite),name)}});
let t=0;
const inFlat=(x,Y,z,why)=>assert([x,Y,z].every(Number.isFinite)&&x>-3.2&&x<10.6&&z>-7&&z<5.6&&Y>-.6&&Y<3,why+' '+[x,Y,z]);
const M=new T.Matrix4();
function look(){
  for(const o of scene.children){
    if(!o.visible)continue;const n=o.name;assert(!o.castShadow,n+' would leave a shadow behind');
    if(o.isInstancedMesh){for(let i=0;i<o.count;i++){o.getMatrixAt(i,M);const e=M.elements;assert(e.every(Number.isFinite),n);if(e[0]||e[1]||e[2])inFlat(e[12],e[13],e[14],n+' '+i)}}
    else{const p=o.geometry.attributes.position;assert(Number.isFinite(p.array[0])&&Number.isFinite(p.array[p.array.length-1]),n)}
  }
  for(const r of rooms){const mat=r.decor.children[0].material;for(const k of mat.at||[])assert(k.elements.every(Number.isFinite),r.id)}
}
function run(secs,dt=1/30,each){
  for(let i=Math.round(secs/dt);i--;){
    t+=dt;rules.tick(dt);if(each)each();
    for(const h of heroes){models[h].update();stage.draw(h,models[h],dt,null)}
    stage.frame(dt,t);stage.lens(dt);
    const p=camera.position;assert([p.x,p.y,p.z,camera.fov].every(Number.isFinite),'the lens');look()
  }
}
// One mesh for a thing, two for the basket; the picture only turns a piece of the wall.
const own=['Nook tablecloth','Nook drawer','Nook washing','Nook basket','Nook feathers','Nook stash'];
const rest=why=>{
  for(const o of scene.children)assert(!o.visible,why+': '+o.name+' is still drawn');
  // The skin of the basket paints him after itself; when he is out he is painted like everybody else.
  for(const h of heroes)models[h].root.traverse(n=>assert.equal(n.renderOrder,0,why+': '+h+' is still behind the skin'))
};
const put=(h,n,slot)=>{const p=nooks[n].spots[slot];Object.assign(at[h],{x:p.x,z:p.z,heading:p.h})};
const may=(n,h)=>!nooks[n].who||nooks[n].who.includes(h);

// Whoever is found, one of the places beside him is free and near enough to reach.
for(let n=first;n<nooks.length;n++)for(const h of heroes)if(may(n,h))nooks[n].spots.forEach((p,slot)=>{
  const all=val(nooks[n].finders,h);assert(all.some(([f,s])=>nav.valid(p.x+Math.sin(p.h)*f+Math.cos(p.h)*s,p.z+Math.cos(p.h)*f-Math.sin(p.h)*s,.252)),nooks[n].id+' '+slot+': nowhere to stand for the finder of '+h)
});

// ---- One by one, and two together, with a look out and a wriggle
for(let n=first;n<nooks.length;n++)for(const h of heroes)if(may(n,h)){
  put(h,n,0);rules.enter(h,n,0);run(val(nooks[n].time.in,h)+4);assert(rules.inside(h),h+' '+nooks[n].id);
  const mate=heroes.find(q=>q!==h&&may(n,q));put(mate,n,1);rules.enter(mate,n,1);rules.act(mate).left=99;run(5);assert(rules.act(h).two&&rules.act(h).peek>.9);
  rules.leave(mate);run(4);rules.act(h).peep=3;run(3);
  const by=heroes.find(q=>q!==h);put(by,n,1);assert(rules.find(by,h,n%4),by+' finds '+h);run(8);assert(!rules.act(h)&&!rules.act(by));run(9);rest(nooks[n].id+' '+h)
}
// What is drawn while a thing is on: one mesh for each, and not many triangles.
const count=o=>(o.geometry.index?o.geometry.index.count:o.geometry.attributes.position.count)/3*(o.isInstancedMesh?o.count:1);
for(const o of scene.children){assert(count(o)<=3000,o.name+' has '+count(o)+' triangles')}
assert.deepEqual(scene.children.map(o=>o.name),own,'a new mesh costs a draw call');
if(process.env.LOUD)console.log(scene.children.map(o=>o.name+' '+count(o)).join(', '));

// Called away in the middle of a jump, and then to the picture: the soft shadow comes down to the floor.
{const id=n=>nooks.findIndex(q=>q.id===n),blob={position:new T.Vector3(),rotation:new T.Euler(),material:{opacity:1}};
  for(const h of heroes)for(const n of ['chair','picture','table']){put(h,id(n),0);rules.enter(h,id(n),0);run(val(nooks[id(n)].time.in,h)+1);stage.draw(h,models[h],1/30,blob);assert(n==='chair'?blob.position.y>.2:blob.position.y<.05,h+' '+n+': the shadow hangs in the air, '+blob.position.y);rules.reset();stage.reset();run(.5)}}

// ---- Everybody everywhere, at any moment, torn out in the middle
let ins=0,finds=0;
for(let round=0;round<3;round++){
  run(100,round===1?1/12:1/30,()=>{
    for(const h of heroes){
      // act() also names whoever pulls somebody out; only those inside can be poked.
      const any=rules.act(h),e=any&&any.phase?any:null,r=random();
      if(!any&&r<.02){const n=Math.floor(random()*nooks.length),s=random()<.5||!nooks[n].spots[1]?0:1;if(may(n,h)&&!heroes.some(q=>rules.act(q)&&rules.act(q).n===n&&rules.act(q).slot===s)){put(h,n,s);rules.enter(h,n,s);ins++}}
      else if(e&&r<.004)rules.leave(h);
      else if(e&&r<.012){e.stir=1;e.to=random()<.5?1:-1}
      else if(e&&r<.018)e.peep=2;
      else if(e&&r<.024)at[h].bark=1;
      else if(e&&r<.030){const by=heroes.find(q=>q!==h&&!rules.act(q));if(by){const p=nooks[e.n].spots[1-e.slot]||nooks[e.n].spots[0];Object.assign(at[by],{x:p.x,z:p.z});if(rules.find(by,h,Math.floor(random()*4)))finds++}}
      else if(e&&r<.0312)Object.assign(at[h],{x:0,z:2.5});
      at[h].bark=Math.max(0,at[h].bark-.1)
    }
    if(random()<.0006){rules.reset();stage.reset();rest('a reset in the middle')}
  });
  for(const h of heroes)rules.leave(h);run(16);for(const h of heroes)if(rules.act(h))rules.leave(h);run(12);rest('round '+round);
  for(const h of heroes)assert(!rules.act(h)&&nav.valid(at[h].x,at[h].z,.2),h+' does not stand free')
}
assert(ins>60&&finds>10,'too quiet '+[ins,finds]);assert(noises>40);
// ---- Only cats climb, and nobody comes near the window: it is more than a metre away
{const q=nooks.find(n=>n.id==='high');assert.deepEqual(q.who,['cat','red']);for(const p of q.spots)assert(hypot(p.x+.6-8.15,p.z+5.4)>1);me='dog';put('dog',nooks.indexOf(q),0);w.room=()=>'playroom';for(let i=0;i<40;i++)rules.tick(1/30);const o=rules.offer();assert(!o||o.n!==nooks.indexOf(q),'Lili climbs the bookcase')}
console.log('PASS · nooks of kitchen, bath, nursery and corridor: '+more.length+' things, '+ins+' times in, '+finds+' finds, everything back in its place');
