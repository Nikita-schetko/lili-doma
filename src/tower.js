import * as T from 'three';
import {group,box,ball,cyl,bake} from './kit.js';

const {sin,cos,PI}=Math,half=PI/2;
const clamp=t=>Math.max(0,Math.min(1,t)),mix=(a,b,t)=>a+(b-a)*t;
const birch=0xffcf86,cream=0xfff1c7,gold=0xffae21,caramel=0xc67537;
const blue=0x245480,lagoon=0x149ca5,mint=0x5cdcca,red=0xde3556,rose=0xff7961;

function cut(g,color,outline,depth,z,edge=0){
  const shape=new T.Shape();
  outline.forEach(([x,y],i)=>i?shape.lineTo(x,y):shape.moveTo(x,y));
  shape.closePath();
  const geo=depth?new T.ExtrudeGeometry(shape,{depth,bevelEnabled:!!edge,
    bevelSegments:1,bevelSize:edge,bevelThickness:edge}):new T.ShapeGeometry(shape);
  const mesh=new T.Mesh(geo,new T.MeshLambertMaterial({color}));
  mesh.position.z=z;g.add(mesh);
  return mesh
}
function disk(g,c,x,y,z,r,h=r){
  const a=new T.Mesh(new T.CircleGeometry(1,r>.046?24:10),new T.MeshLambertMaterial({color:c}));
  a.scale.set(r,h,1);a.position.set(x,y,z);g.add(a)
}
function arch(r,y){
  return Array.from({length:15},(_,i)=>[-r*cos(PI*i/14),y+r*sin(PI*i/14)])
}
function base(g){
  box(g,lagoon,0,.12,0,.304,.23,.302,.016);
  box(g,birch,0,.022,0,.31,.044,.31,.008);
  box(g,mint,0,.219,0,.309,.042,.309,.007);
  disk(g,blue,0,.121,.152,.082);
  disk(g,cream,0,.124,.156,.076);
  disk(g,red,0,.107,.16,.037,.027);
  for(const d of [-1,1]){
    disk(g,red,.041*d,.139,.16,.012,.016);
    disk(g,red,.016*d,.16,.16,.012,.016)
  }
}
function gate(g){
  // The entrance passes right through the wooden block.
  cut(g,birch,[[-.29,.006],[-.153,.006],...arch(.153,.116),
    [.153,.006],[.29,.006],[.29,.38],[-.29,.38]],.208,-.104,.006);
  for(const d of [-1,1]){
    box(g,caramel,d*.222,.021,0,.147,.042,.227,.006);
    box(g,cream,d*.222,.117,0,.147,.029,.229,.005)
  }
  for(let i=0;i<9;i++){
    const at=(r,j)=>[r*cos(j*PI/9),.116+r*sin(j*PI/9)];
    const a=i+.034,b=i+.966,r=i===4?.251:.218;
    cut(g,i===4?red:i%2?gold:cream,[at(.155,a),at(r,a),at(r,b),at(.155,b)],.008,.11)
  }
  for(const d of [-1,1])disk(g,caramel,.247*d,.326,.112,.014)
}
function turret(g){
  cyl(g,birch,0,.17,0,.136,.136,.34,20);
  cyl(g,caramel,0,.018,0,.138,.147,.036,20);
  cyl(g,cream,0,.047,0,.14,.14,.022,20);
  cyl(g,gold,0,.305,0,.148,.136,.04,20);
  cyl(g,cream,0,.33,0,.148,.148,.02,20);
  for(const a of [0,-half,half]){
    const f=group(g,0,0,0,a);
    for(const [r,y,z,c] of [[.059,.089,.119,cream],[.044,.10,.133,blue]]){
      cut(f,c,[[-r,y],...arch(r,.194),[r,y]],.018,z)
    }
    box(f,cream,0,.161,.152,.011,.132,.009);
    box(f,cream,0,.191,.152,.09,.011,.009);
    box(f,caramel,0,.095,.147,.122,.021,.026)
  }
}
function cone(g){
  cyl(g,red,0,.016,0,.17,.171,.032,20);
  cyl(g,rose,0,.041,0,.159,.17,.018,20);
  cyl(g,red,0,.148,0,.015,.159,.196,20);
  cyl(g,gold,0,.208,0,.036,.054,.024,20);
  ball(g,gold,0,.255,0,.03)
}
function keep(g){
  box(g,lagoon,0,.059,0,.58,.118,.221,.012);
  box(g,mint,0,.021,0,.592,.042,.237,.008);
  box(g,birch,0,.17,0,.272,.169,.213,.009);
  for(const d of [-1,1]){
    for(const x of [.166,.257])box(g,mint,d*x,.142,0,.062,.06,.21,.007);
    disk(g,cream,.214*d,.08,.113,.016)
  }
  disk(g,blue,0,.135,.116,.113);
  disk(g,gold,0,.135,.121,.101);
  disk(g,cream,0,.135,.126,.087);
  for(let i=0;i<12;i++)disk(g,caramel,.074*sin(i*PI/6),.135+.074*cos(i*PI/6),.13,i%3?.004:.007);
  box(g,blue,-.017,.147,.134,.015,.05,.005).rotation.z=.95;
  box(g,blue,.022,.157,.134,.012,.07,.005).rotation.z=-.785;
  disk(g,red,0,.135,.14,.013)
}
function crown(g){
  cut(g,blue,[[-.175,.006],[.175,.006],[0,.175]],.237,-.1185,.006);
  box(g,gold,0,.018,0,.361,.036,.254,.007);
  for(const d of [-1,1])box(g,lagoon,.087*d,.106,0,.264,.035,.261,.007).rotation.z=-d*.747;
  disk(g,gold,0,.086,.126,.031);
  cyl(g,caramel,0,.265,0,.011,.011,.208,9);
  cut(g,red,[[0,.352],[.209,.352],[.162,.296],[.209,.237],[0,.237]],.016,-.008,.003);
  cut(g,cream,[[.078,.256],[.036,.301],[.044,.321],[.061,.323],[.078,.309],
    [.095,.323],[.112,.321],[.12,.301]],0,.013);
  ball(g,gold,0,.38,0,.022)
}

// Each row is a rigid toy: stage, model, assembled XYZ, starting XZ/yaw,
// landing XZ/yaw/turn about X and the two contact shadow radii.
const plan=[
  [1,base,[-.455,0,.029],[-.246,.397,.27],[-.405,.337,-.47,0],.28,.27],
  [1,base,[.455,0,.029],[.21,.381,-.28],[.364,.298,.27,-half],.28,.27],
  [2,gate,[0,0,0],[0,-.062,.01,-half],[-.028,-.153,.24,-half],.442,.216],
  [3,turret,[-.455,.24,.029],[-.536,-.346,.44],[-.55,-.385,.14,-half],.24,.24],
  [3,turret,[.455,.24,.029],[.51,-.343,-.48],[.621,-.298,-.28,half],.24,.24],
  [4,cone,[-.455,.58,.029],[-.533,-.757,.24],[-.524,-.856,.61,0],.267,.267],
  [4,cone,[.455,.58,.029],[.485,-.763,-.25],[.696,-.774,-.69,0],.267,.267],
  [4,keep,[0,.386,0],[-.022,-.464,-.18],[.028,-.647,-.34,0],.432,.211],
  [5,crown,[0,.641,0],[.018,-.903,-.1],[-.038,.554,.12,-half],.292,.237]
];

// One small radial fan per piece, all on a single draw. The room shadow
// map is frozen, so contact must move with the toys instead.
function shadows(root){
  const geom=new T.BufferGeometry(),positions=[],colors=[],indices=[];
  const n=12,per=n*2+1;
  for(let i=0;i<plan.length;i++){
    const o=i*per;
    for(let j=0;j<per;j++){
      positions.push(0,0,0);colors.push(1,1,1,j===0?.37:j<=n?.20:0)
    }
    for(let j=0;j<n;j++){
      const a=o+1+j,b=o+1+(j+1)%n;
      indices.push(o,b,a,a,b,b+n,a,b+n,a+n)
    }
  }
  const pos=new T.Float32BufferAttribute(positions,3).setUsage(T.DynamicDrawUsage);
  geom.setAttribute('position',pos);geom.setAttribute('color',new T.Float32BufferAttribute(colors,4));
  geom.setIndex(indices);
  const mesh=new T.Mesh(geom,new T.MeshBasicMaterial({
    color:0x562537,vertexColors:true,transparent:true,depthWrite:false
  }));
  geom.boundingSphere=new T.Sphere(new T.Vector3(),2);
  root.add(mesh);
  return (i,x,z,h,yaw)=>{
    const r=clamp(1-h*3.9),a=cos(yaw),b=sin(yaw),k=i*per;
    pos.setXYZ(k,x,.018,z);
    for(let j=0;j<n;j++){
      const dx=r*plan[i][5]*cos(j*PI*2/n),dz=r*plan[i][6]*sin(j*PI*2/n);
      const u=a*dx+b*dz,v=a*dz-b*dx;
      pos.setXYZ(k+1+j,x+u*.53,.018,z+v*.53);
      pos.setXYZ(k+1+j+n,x+u,.018,z+v)
    }
    pos.needsUpdate=true
  }
}

// Bake once, preserving the contiguous vertex range of each rigid piece.
// Only rewrite positions and normals during a move. No WebGL 2 instancing,
// bone textures, per-piece materials or per-frame geometry allocations.
function toyBatch(root){
  const parts=group(root),ranges=[];
  let end=0;
  function add(make){
    const g=group(parts),start=end;
    make(g);
    g.traverse(o=>{if(o.isMesh)end+=o.geometry.attributes.position.count});
    ranges.push([start,end])
  }
  for(const row of plan)add(row[1]);
  const star=Array.from({length:8},(_,i)=>{
    const r=i%2?.29:1;
    return [r*cos(i*PI/4),r*sin(i*PI/4)]
  });
  for(let i=0;i<18;i++)add(g=>cut(g,[0xfff8d0,0xffbd26,0xfff0a8][i%3],star,0,0));
  const mesh=bake(parts,new T.MeshLambertMaterial({vertexColors:true}));
  mesh.castShadow=false;
  const geo=mesh.geometry,{position,normal}=geo.attributes;
  geo.boundingSphere=new T.Sphere(new T.Vector3(0,.52,0),2.2);
  position.setUsage(T.DynamicDrawUsage);normal.setUsage(T.DynamicDrawUsage);
  const src=position.clone(),norm=normal.clone();
  for(const [start,stop] of ranges){
    let lo=Infinity,hi=-Infinity;
    for(let j=start;j<stop;j++){
      lo=Math.min(lo,src.getY(j));hi=Math.max(hi,src.getY(j))
    }
    for(let j=start;j<stop;j++)src.setY(j,src.getY(j)-(lo+hi)*.5)
  }
  const p=new T.Vector3(),rot=new T.Euler(),mat=new T.Matrix4();
  return function pose(i,x,y,z,yaw,pitch,roll,size=1){
    const [start,stop]=ranges[i];
    mat.makeRotationFromEuler(rot.set(pitch,yaw,roll,'YXZ'));
    // Rotate about the centre and find the actual support point, including
    // the flag and roof tips, so even tumbling pieces land flush.
    let minY=Infinity;
    for(let j=start;j<stop;j++){
      p.fromBufferAttribute(src,j).applyMatrix4(mat);
      minY=Math.min(minY,p.y);
      position.setXYZ(j,x+p.x*size,y+p.y*size,z+p.z*size);
      p.fromBufferAttribute(norm,j).applyMatrix4(mat);
      normal.setXYZ(j,p.x,p.y,p.z)
    }
    if(i<plan.length&&minY)for(let j=start;j<stop;j++)position.setY(j,position.getY(j)-minY);
    position.needsUpdate=normal.needsUpdate=true
  }
}

const floor=x=>x>.35?.016:.001;
const heights=[.156,.185,.306,.407,.46,.528];
export function makeTower(scene){
  const root=group(scene,8.19,.001,-3.53);root.name='Toy castle';
  const point=new T.Vector3(8.19,heights[0],-3.53);
  root.visible=false;
  let pose,shade,lastStep=-1,lastAge=-1;
  function reset(){
    root.visible=false;lastStep=-1;
    point.set(root.position.x,heights[0],root.position.z)
  }
  function place(i,t,step){
    const [stage,,at,from]=plan[i],dir=i%2?1:-1;
    const [x,y,z]=at;
    let progress=0,bow=0,lift=0;
    if(step>stage)progress=1;
    else if(step===stage){
      const elapsed=t-(i%2)*.032;
      const u=clamp(elapsed/.398),bounce=clamp((elapsed-.398)/.117);
      progress=u*u*(3-2*u);
      bow=sin(PI*u);
      lift=4*u*(1-u)*(.21+y*.215)+.082*bounce*(1-bounce)
    }
    const px=mix(from[0],x,progress),pz=mix(from[1],z,progress);
    const h=mix(floor(from[0]),y,progress)+lift,yaw=from[2]*(1-progress)+dir*bow*.61;
    pose(i,px,h,pz,yaw,(from[3]||0)*(1-progress)-.17*bow,dir*.22*bow);
    shade(i,px,pz,h,yaw)
  }
  function topple(i,age){
    // Ballistic arcs with a smaller rebound and less sliding at each
    // contact. Derive everything from the event age, including late joins.
    const [,,[x,y,z],,[tx,tz,turn,tip]]=plan[i];
    const t=Math.max(0,age-.022*(i%3)),g=9.81,launch=1.64+(i*7%5)*.14;
    const impact=Math.sqrt(launch*launch+2*g*y);
    const first=(launch+impact)/g;
    let h=y+t*(launch-g*t*.5);
    let dt=t-first;
    for(let v=.39*impact;dt>=0;v*=.39){
      if(v<.16){h=0;break}
      h=dt*(v-g*dt*.5);dt-=2*v/g
    }
    const u=clamp(t/(first*1.68)),travel=1-(1-u)**2;
    const px=mix(x,tx,travel),pz=mix(z,tz,travel);
    const yaw=travel*(turn+(i%2?1:-1)*PI*2);
    const tilt=tip*travel+sin(PI*travel)*(i%2?.69:-.74);
    const roll=(i%2?-1:1)*sin(PI*travel)*1.09;
    pose(i,px,h+floor(tx)*travel,pz,yaw,tilt,roll);
    shade(i,px,pz,h,yaw)
  }
  function sparks(t,step){
    const crash=step===6,finale=step===5;
    const count=crash||finale?18:10;
    for(let i=0;i<18;i++){
      const f=(t-(crash?.025:.339)-i%4*.029)/(crash?.86:finale?.58:.37);
      if(!step||i>=count||f<=0||f>=1){pose(plan.length+i,0,0,0,0,0,0,0);continue}
      const a=2*PI*i/count,reach=(.158+.344*f)*(crash?1.6:1);
      const cx=step===1||step===3||step===4?(i%2?-.455:.455):0;
      const baseY=[0,.21,.34,.57,.755,.93,.64][step];
      const x=cx+cos(a)*reach,y=baseY+sin(a)*reach*.67+f*(crash?1.63:.58)-f*f*(crash?1.64:.38);
      const r=(i%3===0?.063:.041)*sin(PI*f);
      pose(plan.length+i,x,y,.184+.087*sin(a*3),0,-.32,.25*sin(a)+1.7*f,r)
    }
  }
  function update(age,score,finished){
    const step=finished||score>=6?6:Math.max(0,score);
    const t=step?Math.max(0,Math.min(age,step===6?2:step===5?1.02:.82)):0;
    if(step===lastStep&&lastAge===t)return;
    if(!pose){pose=toyBatch(root);shade=shadows(root)}
    root.visible=true;
    for(let i=0;i<plan.length;i++){
      if(step===6)topple(i,t);
      else if(step!==lastStep||step===plan[i][0])place(i,t,step)
    }
    sparks(t,step);
    point.y=step===6?mix(heights[5],heights[0],clamp(t/.94)):
      mix(heights[Math.max(0,step-1)],heights[step],clamp(t/.4));
    lastStep=step;lastAge=t
  }
  return {update,reset,point}
}
