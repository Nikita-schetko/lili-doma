// What is not drawn cannot be seen: sight.js. Random lenses all over the world, random things, and
// for every square that is left out many points in it, each asked by the plain rules.
import assert from 'node:assert/strict';
import {Matrix4,PerspectiveCamera,Vector3} from 'three';
import {chart,makeSight,roof} from '../src/yard/sight.js';
import {house,front} from '../src/yard/layout.js';

let seed=Number(process.env.SEED)||5;const random=()=>(seed=seed*48271%2147483647)/2147483647,mix=(a,b)=>a+(b-a)*random();
const {long,short}=house,{arch}=front,blocks=[[long.x0,long.x1,long.z0,long.z1],[long.x0,arch.x0,short.z0,short.z1],[arch.x1,short.x1,short.z0,short.z1]];
const inside=(b,x,z)=>x>b[0]&&x<b[1]&&z>b[2]&&z<b[3];

// ---- The chart holds every part of every triangle, also of one as wide as the yard
{
  const p=[],n=60;for(let i=0;i<n;i++){const x=mix(-90,90),z=mix(-90,90),w=i%3?1.4:40;for(let k=0;k<3;k++)p.push(x+mix(-w,w),mix(0,3),z+mix(-w,w))}
  const idx=Array.from({length:n*3},(_,i)=>i),squares=chart(new Float32Array(p),idx),at=v=>new Vector3(p[v*3],p[v*3+1],p[v*3+2]);
  assert.deepEqual(chart(new Float32Array(p),null),squares,'with and without a list of corners');
  for(let i=0;i<n;i++)for(let k=0;k<40;k++){
    let a=random(),b=random();if(a+b>1){a=1-a;b=1-b}
    const q=at(i*3).multiplyScalar(1-a-b).addScaledVector(at(i*3+1),a).addScaledVector(at(i*3+2),b);let found=false;
    for(let o=0;o<squares.length&&!found;o+=6)found=q.x>=squares[o]&&q.x<=squares[o+1]&&q.y>=squares[o+2]&&q.y<=squares[o+3]&&q.z>=squares[o+4]&&q.z<=squares[o+5];
    assert(found,'a place on a triangle is on the chart')
  }
}

// ---- Nothing that one could see is left out
const camera=new PerspectiveCamera(),view=new Matrix4(),sight=makeSight(),v=new Vector3(),count={shown:0,wall:0,out:0};
for(let i=0;i<6000;i++){
  const e=camera.position;do e.set(mix(-34,40),mix(.3,7),mix(-34,68));while(blocks.some(b=>inside(b,e.x,e.z))&&i%7);
  camera.fov=i%2?58:68;camera.aspect=[4/3,390/844,844/390][i%3];camera.updateProjectionMatrix();
  v.set(e.x+mix(-1,1),e.y+mix(-.7,.5),e.z+mix(-1,1));camera.lookAt(v);camera.updateMatrixWorld();
  sight.look(view.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).elements,e);
  for(let k=0;k<12;k++){
    const x=mix(-60,60),z=mix(-60,90),y=mix(0,2),c=new Float32Array([x,x+mix(.2,3),y,y+(k%4?mix(.2,4):mix(4,30)),z,z+mix(.2,3)]);
    if(sight.shown(c,0)){count.shown++;continue}
    let hid=true;
    for(let j=0;j<24;j++){
      const q=j<8?[c[j&1],c[2+(j>>1&1)],c[4+(j>>2&1)]]:[mix(c[0],c[1]),mix(c[2],c[3]),mix(c[4],c[5])];v.set(...q);
      const depth=-v.clone().applyMatrix4(camera.matrixWorldInverse).z;v.project(camera);if(depth<.06||Math.abs(v.x)>1||Math.abs(v.y)>1)continue;
      // In the picture: then a wall must stand between, at a height where there is a wall.
      hid=false;let wall=false;
      for(let s=1;s<200&&!wall;s++){const u=s/200,X=e.x+(q[0]-e.x)*u,Z=e.z+(q[2]-e.z)*u,Y=e.y+(q[1]-e.y)*u;wall=Y<roof+4&&blocks.some(b=>inside(b,X,Z)&&!inside(b,e.x,e.z))}
      // So thin a corner that no step of the two hundred falls into it.
      if(!wall)wall=blocks.some(([x0,x1,z0,z1])=>{let a=0,b=1;for(const [p,d,l,h] of [[e.x,q[0]-e.x,x0,x1],[e.z,q[2]-e.z,z0,z1]]){const s=(l-p)/(d||1e-9),t=(h-p)/(d||1e-9);a=Math.max(a,Math.min(s,t));b=Math.min(b,Math.max(s,t))}return a<b});
      assert(wall,`a thing at ${q.map(n=>n.toFixed(2))} is seen from ${e.toArray().map(n=>n.toFixed(2))} but was left out`)
    }
    hid?count.out++:count.wall++
  }
}
assert(count.wall>2000&&count.out>9000&&count.shown>4000,'every case came up: '+JSON.stringify(count));

// ---- It is worth it: from the hill the lane behind the house is gone, through the passage one still sees
{
  const one=(x,z)=>new Float32Array([x,x+.5,0,1.5,z,z+.5]),from=(x,z,X,Z)=>{camera.fov=58;camera.aspect=4/3;camera.updateProjectionMatrix();camera.position.set(x,2,z);camera.lookAt(X,1,Z);camera.updateMatrixWorld();sight.look(view.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).elements,camera.position)};
  from(31,12,-29,10);assert(!sight.shown(one(-29,10),0));assert(sight.shown(one(-4,10),0));
  from(-10.6,24,-10.6,50);assert(sight.shown(one(-10.8,50),0));assert(!sight.shown(one(4,47),0));
  // In the doorway the lens is inside the wall: the yard is there.
  from(-13,-10.4,0,-10.4);assert(sight.shown(one(0,-10.4),0))
}
console.log('PASS · nothing visible is left out',JSON.stringify(count));
