// Art at home: a reachable spot by each picture, as many prints as there
// are surfaces, copies that may come and go without losing the original.
import assert from 'node:assert/strict';
import * as T from 'three';
import {blocks} from './home-floor.mjs';
import {navigation} from '../src/navigation.js';
import {rooms,roomAt} from '../src/world.js';
import {artPlaces} from '../src/home/art-places.js';
import {makeArtHouse} from '../src/home/art-house.js';

const nav=navigation(blocks()),slots=Object.keys(artPlaces);
for(const slot of slots){
  const p=artPlaces[slot],v=p.view;
  assert(nav.valid(p.x,p.z,.252),slot);
  for(const start of [{x:0,z:4.1},{x:7.78,z:-4.05}])assert(nav.path(start,[p]).length,slot);
  if(v)assert.equal(roomAt(v.x,v.z).id,roomAt(p.x,p.z).id,slot)
}
// Canvas drawing is done in the browser. Here count the copies made for Three
// and check the actual geometry and disposal events without a GPU.
const scene=new T.Scene(),decor=id=>scene.getObjectByName(id);
for(const room of rooms){
  const g=new T.Group();g.name=room.id;g.position.set(room.x,0,room.z);scene.add(g)
}
function hero(){
  const root=new T.Group(),chest=new T.Group(),nose=new T.Group(),back=new T.Group(),hand=new T.Group();
  root.add(chest,nose,back,hand);scene.add(root);
  return {root,points:{chest,nose,back,palm:[null,hand]}}
}
const models={dog:hero(),girl:hero(),cat:hero(),red:hero()},Q=new T.Vector4(0,0,0,1);
const uniforms={
  limber:{value:0},bend:{value:Q},waist:{value:new T.Vector4(.1,0,0,.995)},
  hub:{value:new T.Vector3(0,.03,.155)},span:{value:new T.Vector4(-.01,5.6,-.02,9)},reach:{value:new T.Vector3()}
};
models.dog.root.material={uniforms};
let copies=0;
globalThis.document={createElement(tag){
  assert.equal(tag,'canvas');
  return {getContext(){return {scale(){},fillRect(){},strokeRect(){},clearRect(){},setLineDash(){},drawImage(){copies++}}}}
}};
const source={width:960,height:720},pins={},art=makeArtHouse({scene,models,decor},slot=>pins[slot]);
const get=slot=>scene.getObjectByName('Art '+slot),tick=h=>art.update(.016,h);
tick();assert.equal(copies,0);
for(const k of slots)pins[k]=source;
tick();assert.equal(copies,3,'one texture per print, fabric or throw');
const maps=new Set();
for(const slot of slots){
  const g=get(slot);assert(g,slot);
  let panels=0;
  g.traverse(o=>{
    if(!o.isMesh)return;
    assert(o.geometry.attributes.position.array.every(Number.isFinite),slot);
    if(o.material.map){maps.add(o.material.map);panels++}
  });
  assert(panels,slot)
}
const toy=get('toy'),home=toy.position.clone();
for(const h of ['cat','dog','girl','red']){
  models[h].root.position.set(4,1,-2);tick(h);assert.equal(toy.parent,scene);
  assert.equal(toy.position.x,4);tick();
  assert.equal(toy.parent,decor('playroom'));assert(toy.position.distanceTo(home)<.0001)
}
const cape=get('scarf').children[0].geometry.attributes.position,initial=cape.array.slice();
uniforms.limber.value=1;tick();assert(cape.array.every(Number.isFinite));assert(cape.array.some((v,i)=>v!==initial[i]));
uniforms.limber.value=0;tick();assert.deepEqual(cape.array,initial);
uniforms.wet={value:1};tick();assert(!get('scarf').visible);delete uniforms.wet;tick();assert(get('scarf').visible);
const overlay=new T.Group();overlay.name='Nook blanket';scene.add(overlay);
tick();assert(!get('bed').visible);overlay.visible=false;tick();assert(get('bed').visible);
let freed=0;
for(const m of maps)m.addEventListener('dispose',()=>freed++);
assert.equal(maps.size,3);assert.equal(copies,3);
pins.fridge=null;pins.frame={};tick();assert(!get('fridge'));assert.equal(freed,0,'the postcard still uses this picture');
pins.postcard=null;tick();assert.equal(freed,1);
assert.equal(copies,4);
tick('red');art.clear();art.clear();assert.equal(freed,3);
for(const k of slots)assert(!get(k),k);
for(const m of maps)assert.equal(m.image.width,1);
assert.equal(source.width,960);
const yard=makeArtHouse({scene,models,winter:true,wardrobe:true},slot=>{
  assert(['shirt','scarf'].includes(slot));return source
});
yard.update(.02);assert(get('shirt')&&get('scarf')&&!get('toy'));yard.dispose();
assert(!get('shirt')&&!get('scarf'));
console.log('PASS · every art display reachable, clothes follow their owners, original and other prints survive');
