import assert from 'node:assert/strict';
import {makeRope,hold,makeLeashMesh,makeCollar,HOOK} from '../src/yard/leash.js';

const L=2.4,hand={x:0,y:.68,z:0};
const total=p=>p.slice(1).reduce((s,q,i)=>s+Math.hypot(q.x-p[i].x,q.y-p[i].y,q.z-p[i].z),0);
const finite=r=>r.points.every(p=>Number.isFinite(p.x+p.y+p.z));
const near=(a,b,e,m)=>assert(Math.abs(a-b)<=e,`${m}: ${a} vs ${b}`);
const run=(rope,hz,time,from,to,length=L)=>{
  let taut=0;for(let i=1;i<=Math.round(time*hz);i++)taut=rope.step(1/hz,from(i/hz),to(i/hz),length);
  return taut
};
const still=p=>()=>p;

// Slack: keeps its length, lies on the ground, comes to rest.
for(const hz of [15,30,60]){
  const rope=makeRope(),dog={x:.2,y:.62,z:.8};
  assert.equal(rope.points.length,14);
  assert.equal(run(rope,hz,4,still(hand),still(dog)),0);
  near(total(rope.points),L,.07,`slack length at ${hz} Hz`);
  const low=Math.min(...rope.points.map(p=>p.y));
  near(low,.03,1e-6,'rests on the ground');
  assert(rope.points.filter(p=>p.y<.05).length>=3,'a loop lies on the ground');
  const before=rope.points.map(p=>({...p}));
  run(rope,hz,.5,still(hand),still(dog));
  for(let i=0;i<14;i++)near(Math.hypot(rope.points[i].x-before[i].x,rope.points[i].y-before[i].y,rope.points[i].z-before[i].z),0,.012,'quiet at rest');
  assert.deepEqual({...rope.points[0]},hand);assert.deepEqual({...rope.points[13]},dog);
}

// Half slack: hangs without touching the ground when the hands are high.
{
  const rope=makeRope(),far={x:0,y:3,z:2.2},high={x:0,y:3,z:0};
  run(rope,60,3,still(high),still(far));
  const mid=rope.points[7].y;
  assert(mid<2.7&&mid>1.9,'sags in the middle: '+mid);
  near(rope.points[4].y,rope.points[9].y,.03,'symmetric sag');
}

// Taut: a straight line, also slightly past the full length.
for(const z of [L*1.001,L*1.12]){
  const rope=makeRope(),dog={x:0,y:.62,z};
  assert.equal(run(rope,30,1,still(hand),still(dog)),1);
  rope.points.forEach((p,i)=>{
    const t=i/13;near(p.z,z*t,.004,'even');near(p.y,.68-.06*t,.004,'straight')
  });
}

// Tightening is gradual, there is no pop between the two states.
{
  const rope=makeRope();let last=null,worst=0;
  for(let i=0;i<240;i++){
    rope.step(1/60,hand,{x:0,y:.62,z:1+i/240*1.6},L);
    if(last)worst=Math.max(worst,...rope.points.map((p,j)=>Math.hypot(p.x-last[j].x,p.y-last[j].y,p.z-last[j].z)));
    last=rope.points.map(p=>({...p}))
  }
  assert(worst<.09,'no snapping, worst frame step '+worst);
}

// The same walk looks the same at 15, 30 and 60 frames per second.
{
  const from=t=>({x:.3*Math.sin(t*2),y:.68,z:t*1.4}),to=t=>({x:.8*Math.sin(t*1.3),y:.6,z:t*1.4+1.1+.6*Math.sin(t)});
  const shapes=[15,30,60].map(hz=>{
    const rope=makeRope();rope.reset(from(0),to(0),L);run(rope,hz,6,from,to);return rope.points
  });
  for(const s of shapes.slice(0,2))s.forEach((p,i)=>
    near(Math.hypot(p.x-shapes[2][i].x,p.y-shapes[2][i].y,p.z-shapes[2][i].z),0,.07,'frame rate, point '+i));
}

// Rough treatment: long frames, wild ends, teleports, broken numbers.
{
  const rope=makeRope();let r=7;const rnd=()=>(r=(r*16807)%2147483647)/2147483647-.5;
  for(let i=0;i<4000;i++){
    const f={x:rnd()*5,y:.4+rnd()*.7,z:rnd()*5},t={x:rnd()*5,y:.4+rnd()*.7,z:rnd()*5};
    rope.step([.085,.016,.05,0,.2][i%5],f,t,L);
    assert(finite(rope),'finite at '+i);
    for(const p of rope.points)assert(Math.hypot(p.x,p.y,p.z)<9,'bounded')
  }
  run(rope,30,2,still(hand),still({x:0,y:.6,z:1}));
  near(total(rope.points),L,.09,'recovers');
  // Teleport: no streak across the yard, the whole leash moves at once.
  const f={x:12,y:.7,z:-20},t={x:12,y:.6,z:-19};
  rope.step(1/60,f,t,L);
  for(const p of rope.points)assert(Math.hypot(p.x-12,p.z+19.5)<1.6,'follows the teleport');
  // Both ends in one point, no length, bad numbers.
  rope.step(1/60,f,f,L);rope.step(1/60,f,t,0);assert(finite(rope));
  const kept=rope.points.map(p=>p.x);
  rope.step(1/60,{x:NaN,y:0,z:0},t,L);rope.step(NaN,f,t,L);rope.step(-1,f,t,L);rope.step(1/60,f,undefined,L);
  assert(finite(rope));near(rope.points[0].x,kept[0],1e-9,'ignores broken input');
}

// The bond: nothing while slack, pull grows over the last 15 %.
{
  const at=d=>hold({x:1,z:2},{x:1,z:2+d},L,1/60);
  assert.deepEqual(at(.5),{pull:0,girl:{dx:0,dz:0},dog:{dx:0,dz:0}});
  near(at(L*.85).pull,0,1e-9,'loose');near(at(L).pull,1,1e-9,'full');
  let last=0;for(let d=L*.85;d<L*1.1;d+=.01){const p=at(d).pull;assert(p>=last&&p-last<.06&&p<=1);last=p}
  assert.equal(at(L*.99).dog.dz,0,'the bond does not act before the leash is full');
  const o=at(L+.3);
  assert(o.dog.dz<0&&o.girl.dz>0&&-o.dog.dz>o.girl.dz*3,'the dog gives way, the girl leans in');
  const zero=hold({x:0,z:0},{x:0,z:0},L,.016);assert.equal(zero.pull,0);
  for(const bad of [hold({x:NaN,z:0},{x:0,z:0},L,.016),hold({x:0,z:0},{x:9,z:0},0,.016)])
    assert.deepEqual(bad,{pull:0,girl:{dx:0,dz:0},dog:{dx:0,dz:0}});
  // A reused result object is cleared.
  const reuse=at(L+1);assert.equal(hold({x:0,z:0},{x:1,z:0},L,.016,reuse),reuse);assert.equal(reuse.dog.dz,0);
}
// Frame-rate independent, no overshoot, no oscillation.
{
  const end=[15,30,60,120].map(hz=>{
    const g={x:0,z:0},d={x:3,z:2.6};let prev=Math.hypot(3,2.6);
    for(let i=0;i<hz;i++){
      const o=hold(g,d,L,1/hz);g.x+=o.girl.dx;g.z+=o.girl.dz;d.x+=o.dog.dx;d.z+=o.dog.dz;
      const now=Math.hypot(d.x-g.x,d.z-g.z);assert(now<=prev+1e-9&&now>=L-1e-9,'monotonic');prev=now
    }
    return [g.x,g.z,d.x,d.z]
  });
  for(const e of end)e.forEach((v,i)=>near(v,end[3][i],1e-6,'frame rate'));
  near(Math.hypot(end[0][2]-end[0][0],end[0][3]-end[0][1]),L,.01,'back on the leash in a second');
}
// A dog that keeps running away settles at a constant small stretch.
for(const hz of [15,30,60]){
  const g={x:0,z:0},d={x:0,z:1};let last=0,peak=0;
  for(let i=0;i<4*hz;i++){
    d.z+=2.2/hz;const o=hold(g,d,L,1/hz);g.z+=o.girl.dz;d.z+=o.dog.dz;
    const e=d.z-g.z-L;if(e>0){assert(e>=last-1e-9,'steady');last=e}peak=Math.max(peak,e)
  }
  assert(peak<.36&&peak>.08,'stretch '+peak);
}

// Meshes build without a browser and keep their buffers.
{
  const rope=makeRope(),mesh=makeLeashMesh();
  run(rope,30,1,still(hand),still({x:0,y:.6,z:1.2}));
  const array=mesh.root.geometry.attributes.position.array;
  mesh.update(rope.points,.5);
  assert.equal(mesh.root.geometry.attributes.position.array,array);
  assert(array.every(Number.isFinite)&&mesh.root.geometry.attributes.normal.array.every(Number.isFinite));
  // Straight down is the awkward direction for a flat strap.
  mesh.update(Array.from({length:14},(_,i)=>({x:0,y:2-i*.1,z:0})),1);assert(array.every(Number.isFinite));
  mesh.update(Array.from({length:14},()=>({x:1,y:1,z:1})),1);assert(array.every(Number.isFinite));
  const collar=makeCollar(),clip=collar.getObjectByName('Clip');assert(clip);
  assert.equal(collar.children.filter(o=>o.isMesh).length,1,'one draw call');
  // The stage hangs the collar on the spine as it is and reads its own origin
  // as the end of the leash: that point has to be the ring at the nape.
  assert.equal(clip.position.length(),0,'the origin is the clip');
  const at=collar.position;near(at.x,0,1e-9,'middle');
  assert(at.y>.15&&at.y<.3&&at.z>.08&&at.z<.2,'on the neck of Lili');
  // The strap ends before the hook, the hook itself reaches the clip.
  const p=mesh.root.geometry.attributes.position.array,n=mesh.root.geometry.attributes.normal.array;
  const line=Array.from({length:14},(_,i)=>({x:0,y:1,z:i*.18}));mesh.update(line,1);
  let strap=0,hook=0;const rings=40*8*3;
  for(let i=2;i<rings;i+=3)strap=Math.max(strap,p[i]);
  for(let i=rings+2;i<p.length;i+=3)hook=Math.max(hook,p[i]);
  near(strap,13*.18-HOOK,.002,'strap stops at the hook');near(hook,13*.18,.012,'hook reaches the collar');
  for(let i=0;i<n.length;i+=3)near(Math.hypot(n[i],n[i+1],n[i+2]),1,1e-3,'unit normals');
}
console.log('PASS · leash: slack, taut, 15/30/60 Hz, teleport, NaN, soft bond, meshes');
