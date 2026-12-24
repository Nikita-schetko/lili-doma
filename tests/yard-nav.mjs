// The yard must be walkable: every spot in the game has to be reachable.
import assert from 'node:assert/strict';
import {yardNavigation} from '../src/yard/nav.js';
import * as L from '../src/yard/layout.js';
const nav=yardNavigation(),from=L.spawn.girl;
const places={spawnDog:L.spawn.dog,water:{x:L.water.standX,z:L.water.standZ},gate:{x:4.9,z:-24},
  swings:{x:8.4,z:-4.2},spruce:{x:L.spruce.x,z:L.spruce.z-2.2}};
L.sniffs.forEach(s=>places['sniff:'+s.id]=s);L.toilets.forEach((s,i)=>places['toilet:'+i]=s);
L.pigeons.forEach((s,i)=>places['pigeons:'+i]=s);
L.entrances.forEach(e=>places['door:'+e.id]=e.side==='x'?{x:e.x+.6,z:e.z}:{x:e.x,z:e.z-.6});
L.props.filter(p=>p.kind==='bench'||p.kind==='bin').forEach((p,i)=>places[p.kind+i]={x:p.x,z:p.z,near:1.25});
assert(nav.valid(from.x,from.z),'spawn is free');
for(const [name,p] of Object.entries(places)){
  if(!p.near)assert(nav.valid(p.x,p.z),name+' is blocked');
  const way=nav.path(from,[p]);
  assert(way.length,name+' has no path');
  const end=way[way.length-1];
  assert(Math.hypot(end.x-p.x,end.z-p.z)<(p.near||.45),name+' ends '+Math.hypot(end.x-p.x,end.z-p.z).toFixed(2)+' away');
  let a=from;
  for(const b of way){
    const n=Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/.05);
    for(let i=0;i<=n;i++)assert(nav.valid(a.x+(b.x-a.x)*i/(n||1),a.z+(b.z-a.z)*i/(n||1),.24),name+' cuts a corner');
    a=b
  }
}
// Walking straight into anything never ends up inside it.
let seed=7;const rnd=()=>(seed=Math.imul(seed,48271)%2147483647,Math.abs(seed)/2147483647);
const p={...L.spawn.girl,y:L.floorY};
for(let i=0,a=0;i<60000;i++){
  if(i%40===0)a=rnd()*7;
  nav.move(p,Math.cos(a)*.06,Math.sin(a)*.06);
  assert(nav.valid(p.x,p.z,.2),'stuck inside something at '+p.x.toFixed(2)+','+p.z.toFixed(2))
}
// Two solids never overlap by accident.
const solids=[...L.props.map(q=>({n:q.kind,x0:q.x-q.w/2,x1:q.x+q.w/2,z0:q.z-q.d/2,z1:q.z+q.d/2})),
  ...[...L.trees,...L.bushes,...L.thujas,L.spruce].map(q=>({n:'plant',x0:q.x-q.r,x1:q.x+q.r,z0:q.z-q.r,z1:q.z+q.r}))];
solids.forEach((a,i)=>solids.slice(i+1).forEach(b=>assert(a.x0>=b.x1||a.x1<=b.x0||a.z0>=b.z1||a.z1<=b.z0,a.n+' overlaps '+b.n+' near '+a.x0+','+a.z0)));
const t=performance.now();for(let i=0;i<20;i++)nav.path(from,[{x:13,z:-30}]);
console.log('PASS · '+Object.keys(places).length+' places reachable, 60000 steps, path '+((performance.now()-t)/20).toFixed(1)+' ms');
