// Distances are metres in the walkable apartment. Keep these points fixed on
// both clients: only the index of a hiding place has to travel over the wire.
export const hideouts=[
  [-1.88,-.67,2.37,0x44c8b2,'Гостиная'],
  [1.06,-4.69,-.23,0xfc9c8a,'Гостиная'],
  [.19,4.58,Math.PI,0xffbc44,'Прихожая'],
  [3.46,-.59,1.94,0x75bfeb,'Кухня'],
  [3.28,-6.05,1.13,0xed9089,'Балкон'],
  [9.43,1.17,-1.65,0x75cdad,'Коридор'],
  [9.09,-4.58,-.24,0xbe98ed,'Детская']
].map(([x,z,angle,color,room])=>({x,z,angle,color,room}));

// Append furniture to preserve the seven original network IDs. Checks for
// line of sight use the front edge. Only the model goes inside the furniture.
hideouts.push(
  {kind:'sofa',name:'Под диваном',room:'Гостиная',x:1.407,z:-2.64,angle:-Math.PI/2,hitY:.23,
    pose:[1.51,.018,-2.64,.82],camera:[.23,.25,-2.26,.17,37]},
  {kind:'bed',name:'Под одеялом',room:'Детская',x:8.99,z:-1.097,angle:Math.PI,hitY:.71,
    pose:[8.99,.577,-.749,.916],camera:[8.77,.953,-2.31,.745,43]},
  {kind:'table',name:'Под столом',room:'Кухня',x:4.166,z:-3.125,angle:Math.PI/2,hitY:.34,
    pose:[3.97,.02,-3.125,.77],camera:[5.28,.48,-2.85,.33,43]}
);

// Approach from the open side. Furniture has its own colliders.
export const entrances=hideouts.map(p=>({x:p.x+Math.sin(p.angle)*.74,z:p.z+Math.cos(p.angle)*.74,kind:p.kind}));
export const boxBlocks=hideouts.filter(p=>!p.kind).map(({x,z})=>({x0:x-.31,x1:x+.31,z0:z-.29,z1:z+.29,h:.535}));

export const clock=60000,hideTime=12000,prep=3000,dashTime=1300,dashWait=9000,
  sniffTime=1600,sniffWait=7000;
export const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
export function closest(p){
  let best=0;
  for(let i=1;i<hideouts.length;i++)if(gap(hideouts[i],p)<gap(hideouts[best],p))best=i;
  return best
}
export function nearestByPath(nav,p){
  const path=nav.path(p,entrances);
  return closest(path[path.length-1]||p)
}
export function nextBox(dog,i,checked){
  const candidates=hideouts.map((p,j)=>({j,p,distance:gap(p,dog)}))
    .filter(t=>t.p.room!==hideouts[i].room&&t.distance>3.25);
  // A well-timed escape can send Winter back to a box Lili already inspected.
  const previous=checked?candidates.filter(t=>checked.has(t.j)):[];
  const choices=previous.length?previous:candidates;
  return choices[Math.floor(Math.random()*choices.length)].j
}
export const fraction=(left,wait,duration)=>Math.max(0,Math.min(1,1-(wait-left)/duration));
export function visibleBetween(a,b,blocks){
  const y=Math.min(a.y||.018,b.y||.018)+.22;
  const n=Math.ceil(gap(a,b)/.055);
  for(const box of blocks){
    if(box.h<y||Math.max(a.x,b.x)<box.x0||Math.min(a.x,b.x)>box.x1||
      Math.max(a.z,b.z)<box.z0||Math.min(a.z,b.z)>box.z1)continue;
    for(let i=1;i<n;i++){
      const x=a.x+(b.x-a.x)*i/n,z=a.z+(b.z-a.z)*i/n;
      if(x>box.x0&&x<box.x1&&z>box.z0&&z<box.z1)return false
    }
  }
  return true
}
export function canTag(cat,dog,blocks,hiding){
  return gap(cat,dog)<=(hiding?.96:.65)&&Math.abs(cat.y-dog.y)<=(hiding?.9:.64)&&visibleBetween(cat,dog,blocks)
}
// A sniff hints at the first turn. Only the last 15 seconds reveal the entire path.
export function shortTrail(path,start,distance){
  const trail=[];
  for(const next of path){
    const n=gap(start,next);
    if(n>distance){
      trail.push({x:start.x+(next.x-start.x)*distance/n,z:start.z+(next.z-start.z)*distance/n});
      break
    }
    trail.push(next);distance-=n;start=next;
  }
  return trail
}
