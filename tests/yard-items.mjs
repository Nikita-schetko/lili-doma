// Things of the walk without a screen: the ball lands where it was thrown, the
// pigeons fly up once and come down on free ground, and nothing turns into NaN.
import assert from 'node:assert/strict';
import * as T from 'three';
import {makeItems} from '../src/yard/items.js';
import {makePigeons} from '../src/yard/pigeons.js';
import {yardNavigation} from '../src/yard/nav.js';
import {pigeons as spots,floorY,house,blocks} from '../src/yard/layout.js';
const nav=yardNavigation(),steps=[1/60,1/30,.085];
const finite=(list,why)=>{for(let i=0;i<list.length;i++)assert(Number.isFinite(list[i]),why+' is NaN at '+i)};
const far=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);

for(const season of ['summer','winter'])for(const dt of steps){
  const why=season+' dt '+dt.toFixed(3),scene=new T.Scene(),items=makeItems(scene,season),{ball}=items;
  const veil=scene.getObjectByName('YardFX').geometry;
  const drawn=()=>{
    scene.updateMatrixWorld();
    scene.traverse(o=>finite(o.matrixWorld.elements,o.name+' '+why));
    const n=veil.drawRange.count,index=veil.index.array,xyz=veil.attributes.position.array;
    for(let i=0;i<n;i++)for(let k=0;k<3;k++)assert(Number.isFinite(xyz[index[i]*3+k]),'effects are NaN '+why);
    return n/3
  };
  let t=0,most=0;
  const run=(seconds,each)=>{for(let e=t+seconds;t<e-1e-9;){t+=dt;items.update(dt,t);most=Math.max(most,drawn());each&&each()}};
  // ---- The ball: exactly `flight` seconds, one arc, then it lies in `to`.
  assert.equal(ball.mesh.visible,false);assert.equal(items.bag.visible,false);
  for(const [to,height,flight] of [[{x:-12,y:floorY+.075,z:-29},1.98,1.1],[{x:-18,z:-24},1.6,.62]]){
    ball.launch({x:-13,y:.8,z:-24},to,height,flight);
    assert.equal(ball.mesh.visible,true);
    let clock=0,top=0;
    while(clock<flight-dt-1e-9){
      clock+=dt;t+=dt;items.update(dt,t);drawn();top=Math.max(top,ball.position.y);
      assert(ball.state==='fly'&&ball.position.y>floorY+.07,'the ball came down early '+why)
    }
    assert(Math.abs(top-height)<.12,'the arc is '+top.toFixed(2)+' m high instead of '+height+' '+why);
    run(dt*2);
    for(let i=0;i<40;i++){
      run(dt);
      assert(far(ball.position,to)<1e-6&&Math.abs(ball.position.y-floorY-.075)<1e-6,'the ball does not rest in `to` '+why)
    }
  }
  // A throw onto the same spot must not divide by zero.
  ball.launch({x:1,y:1,z:1},{x:1,z:1},1.2,.5);run(1);assert(far(ball.position,{x:1,z:1})<1e-6);
  // In the mouth it follows, but stays in the scene of the yard.
  const dog=new T.Group(),grip=new T.Group();dog.position.set(3,.4,2);grip.position.z=.2;dog.add(grip);
  ball.hold(grip);dog.position.x=5;dog.rotation.y=1;dog.updateMatrixWorld();run(dt);
  assert(ball.position.distanceTo(grip.getWorldPosition(new T.Vector3()))<1e-6,'the ball left the mouth');
  assert.equal(ball.mesh.parent,scene);
  ball.release();run(1);assert(Math.abs(ball.position.y-floorY-.075)<1e-6,'a dropped ball hangs in the air');
  ball.hold(grip);ball.release();items.showBall(false);assert.equal(ball.mesh.visible,false);
  // ---- Everything else at once, more often than any game would ask for it.
  const hand=new T.Group();scene.add(hand);hand.add(items.bag);items.bag.visible=true;
  items.poop.show(2,3);items.bowl.show(1,1);
  let frame=0;
  run(4,()=>{
    frame++;hand.position.set(Math.sin(t*3),1,Math.cos(t*2));hand.rotation.set(Math.sin(t),t,0);
    items.bowl.fill(Math.min(1,t%2));
    if(frame%4===0){items.splash(1,.1,1);items.puffs.sniff(1,.25,2);items.puffs.dust(1,0,2);items.hearts.burst(0,.9,0);items.notes.burst(0,1,0);items.splash(4,.1,4)}
  });
  assert(most<4800,'the effects need '+most+' triangles');
  items.update(0,t);drawn();
  items.bowl.hide();items.poop.hide();items.bag.visible=false;run(3);
  assert.equal(items.bowl.mesh.visible,false);assert.equal(items.poop.mesh.visible,false);
  assert.equal(veil.drawRange.count,0,'something keeps glowing '+why);
  items.bowl.show(1,1);items.poop.show(1,2);items.bag.visible=true;items.showBall(true);items.puffs.dust(0,0,0);items.reset();
  scene.traverse(o=>{if(['Ball','Bowl','Swirl','Bag'].includes(o.name))assert.equal(o.visible,false,o.name+' after reset')});
  run(dt);assert.equal(veil.drawRange.count,0)
}

// ---- Pigeons
const free=(x,z)=>nav.valid(x,z,.1);
for(const season of ['summer','winter'])for(const dt of steps){
  const why=season+' dt '+dt.toFixed(3),scene=new T.Scene(),birds=makePigeons(scene,spots,season);
  const nobody=[{x:100,z:100},{x:100,z:100}];
  let t=0;
  const run=(seconds,threats)=>{
    let flew=0;
    for(let e=t+seconds;t<e-1e-9;){
      t+=dt;flew+=birds.update(dt,t,threats);
      birds.meshes.forEach(m=>finite(m.instanceMatrix.array,m.name+' '+why));
      for(const f of birds.flocks)for(const b of f.birds){
        if(b.y<.5)assert(free(b.x,b.z),'a pigeon walks through things at '+b.x.toFixed(2)+','+b.z.toFixed(2)+' '+why);
        for(const w of blocks)if(b.y<w.h&&w.h>2)assert(!(b.x>w.x0&&b.x<w.x1&&b.z>w.z0&&b.z<w.z1),'a pigeon flies through '+w.id+' '+why);
        assert(b.x>house.long.x1&&b.z<house.short.z0,'a pigeon flies into the house '+why)
      }
    }
    return flew
  };
  assert.equal(run(9,nobody),0,'they fly up without a reason '+why);
  for(const [i,s] of spots.entries()){
    const flock=birds.flocks[i];
    assert.equal(far(birds.nearest(s),s),0,'nearest is another flock');
    // Lili runs in and stands there; the girl walks behind on the leash.
    const lili={x:s.x-3.2,z:s.z},girl={x:s.x-5.4,z:s.z};let flew=0,near=9;
    for(let k=0;k<60&&!flew;k++){near=far(lili,s);flew+=run(dt,[lili,girl]);lili.x+=3.4*dt;girl.x+=3.4*dt}
    assert.equal(flew,1,'the flock ignores Lili '+why);assert(near>1.2&&near<2.4,'she was '+near.toFixed(1)+' m away');
    assert.equal(run(9,[lili,girl]),0,'one flock counts twice '+why);
    assert.equal(flock.state==='ground',false);
    const other=birds.nearest(lili);
    assert(other&&far(other,s)>3,'nearest leads to an empty place');
    run(13,[lili,girl]);
    assert.equal(flock.state,'ground','the flock never lands '+why);
    assert(nav.valid(flock.x,flock.z)&&nav.path({x:-10.6,z:-10},[flock]).length,'nobody can walk to the flock');
    assert(far(flock,lili)>2.1,'it lands on Lili\'s head');
    for(const b of flock.birds)assert(Math.abs(b.y-floorY)<1e-6&&far(b,flock)<1.3,'a pigeon got lost '+why)
  }
  // Taken places are never shared, and everybody in the air means nobody to chase.
  for(const a of birds.flocks)for(const b of birds.flocks)if(a!==b)assert(far(a,b)>3,'two flocks share a place');
  let all=0;for(const f of birds.flocks)all+=run(dt,[f,nobody[1]]);
  assert.equal(all,4);assert.equal(birds.nearest(spots[0]),null);
  birds.reset();
  birds.flocks.forEach((f,i)=>assert.equal(far(f,spots[i]),0));
  // The girl alone may come closer than Lili.
  assert.equal(run(.5,[nobody[0],{x:spots[0].x-2.3,z:spots[0].z}]),0);
  assert.equal(birds.update(0,t,[spots[0],spots[0]]),0,'a paused game scares them')
}
console.log('PASS · ball, bag, bowl, effects and four flocks at 60, 30 and 12 fps, both seasons')
