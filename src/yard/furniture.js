import * as T from 'three';
import {group,box,texture,bake,seed} from '../kit.js';
import {props,court,hoops,courtyard as site,opening,barrier,hillside} from './layout.js';

// Playground, benches, lamps and fences. Shapes are soft and chunky, but every
// vertex counts: one batch holds the whole yard, so bevels are made of normals.
const {PI,sin,cos,abs,sign,hypot,min,max}=Math,tau=PI*2;
const red=0xea4a43,yellow=0xffc52c,blue=0x2c72d0,sky=0x5cb1e6,aqua=0x2cbab6,orange=0xf78a31,cream=0xfff0d2;
const steel=0xb7bccd,iron=0x5a6070,tyre=0x3f414d,sandy=0xecca90,white=0xf7faff,ice=0xc5e6fb;
const logs=[0x6e4c3f,0x624237,0x7a5646],lime=0xb5dc4e;

// ---- Shapes -------------------------------------------------------------
const paints=new Map();
function add(g,c,geometry,x=0,y=0,z=0){
  if(!paints.has(c))paints.set(c,new T.MeshLambertMaterial({color:c}));
  const m=new T.Mesh(geometry,paints.get(c));g.add(m);m.position.set(x,y,z);return m
}
function shell(pos,idx,nor){
  const geo=new T.BufferGeometry();geo.setIndex(idx);
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  if(nor)geo.setAttribute('normal',new T.Float32BufferAttribute(nor,3));else geo.computeVertexNormals();
  return geo
}
// A block with round-looking edges: 24 corners, the bevel is shaded by its ends.
const brickIndex=(()=>{
  const at=(x,y,z,f)=>(x*4+y*2+z)*3+f,out=[],s=[0,1],p=i=>{
    const c=Math.floor(i/3),v=[c>>2,c>>1&1,c&1].map(b=>b*2-1);v[i%3]*=1.4;return v};
  const tri=(a,b,c)=>{
    const [A,B,C]=[a,b,c].map(p),u=B.map((v,i)=>v-A[i]),w=C.map((v,i)=>v-A[i]);
    const n=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]];
    n.reduce((q,v,i)=>q+v*(A[i]+B[i]+C[i]),0)>0?out.push(a,b,c):out.push(a,c,b)};
  const quad=(a,b,c,d)=>{tri(a,b,c);tri(b,d,c)};
  for(const a of s){
    quad(at(a,0,0,0),at(a,0,1,0),at(a,1,0,0),at(a,1,1,0));
    quad(at(0,a,0,1),at(0,a,1,1),at(1,a,0,1),at(1,a,1,1));
    quad(at(0,0,a,2),at(0,1,a,2),at(1,0,a,2),at(1,1,a,2));
    for(const b of s){
      quad(at(a,b,0,0),at(a,b,1,0),at(a,b,0,1),at(a,b,1,1));
      quad(at(a,0,b,0),at(a,1,b,0),at(a,0,b,2),at(a,1,b,2));
      quad(at(0,a,b,1),at(1,a,b,1),at(0,a,b,2),at(1,a,b,2));
      for(const c of s)tri(at(a,b,c,0),at(a,b,c,1),at(a,b,c,2))
    }
  }
  return out
})();
function brick(g,c,x,y,z,w,h,d,r=min(w,h,d)*.24){
  const pos=[],nor=[],half=[w/2,h/2,d/2];
  for(let i=0;i<8;i++){
    const s=[i>>2,i>>1&1,i&1].map(b=>b*2-1);
    for(let f=0;f<3;f++)for(let k=0;k<3;k++){pos.push(s[k]*(half[k]-(k===f?0:r)));nor.push(k===f?s[k]:0)}
  }
  return add(g,c,shell(pos,brickIndex,nor),x,y,z)
}
// Round the corners of a path, then sweep a circle along it.
function rounded(pts,bend,steps){
  const out=[];
  pts.forEach((p,i)=>{
    if(!i||i===pts.length-1)return out.push(p);
    const to=q=>{const v=q.clone().sub(p),l=v.length();return v.multiplyScalar(min(bend,l*.49)/l).add(p)};
    const a=to(pts[i-1]),b=to(pts[i+1]);
    for(const t of steps)out.push(a.clone().multiplyScalar((1-t)*(1-t)).addScaledVector(p,2*t*(1-t)).addScaledVector(b,t*t))
  });
  return out
}
// Most ends are buried in something, so round caps are only made on request.
const CAP=1,LOOP=2;
function pipe(g,c,path,r,sides=6,bend=0,end=0){
  const capped=end===CAP,loop=end===LOOP;
  let pts=path.map(p=>p.isVector3?p:new T.Vector3(p[0],p[1],p[2]));
  if(bend)pts=rounded(pts,bend,r<.03?[0,.5,1]:[0,.3,.7,1]);
  const n=pts.length,pos=[],nor=[],idx=[],dir=new T.Vector3(),u=new T.Vector3(),v=new T.Vector3();
  const tip=(p,s,R)=>{pos.push(p.x+dir.x*s*R,p.y+dir.y*s*R,p.z+dir.z*s*R);nor.push(dir.x*s,dir.y*s,dir.z*s)};
  let R=0,first=0;
  for(let i=0;i<n;i++){
    dir.subVectors(pts[loop?(i+1)%n:min(n-1,i+1)],pts[loop?(i+n-1)%n:max(0,i-1)]).normalize();
    if(!i)u.set(abs(dir.y)>.9?1:0,abs(dir.y)>.9?0:1,0);
    u.addScaledVector(dir,-u.dot(dir)).normalize();v.crossVectors(dir,u);
    R=typeof r==='number'?r:r(i/(n-1));
    if(!i&&capped){tip(pts[0],-.55,R);first=1;for(let j=3;j--;)nor[j]/=.55}
    for(let k=0;k<sides;k++){
      const a=cos(tau*(k+.5)/sides),b=sin(tau*(k+.5)/sides),x=u.x*a+v.x*b,y=u.y*a+v.y*b,z=u.z*a+v.z*b;
      pos.push(pts[i].x+x*R,pts[i].y+y*R,pts[i].z+z*R);nor.push(x,y,z)
    }
  }
  for(let i=0;i<(loop?n:n-1);i++)for(let k=0;k<sides;k++){
    const a=first+i*sides+k,b=first+i*sides+(k+1)%sides,e=first+(i+1)%n*sides,q=e+k,w=e+(k+1)%sides;
    idx.push(a,b,q,b,w,q)
  }
  if(capped){
    const last=first+(n-1)*sides,pole=last+sides;tip(pts[n-1],.55,R);
    for(let j=3;j--;)nor[nor.length-1-j]/=.55;
    for(let k=0;k<sides;k++)idx.push(first+(k+1)%sides,first+k,0,last+k,last+(k+1)%sides,pole)
  }
  return add(g,c,shell(pos,idx,nor))
}
const ring=(n,f)=>Array.from({length:n},(_,i)=>f(i*tau/n));
const arc=(n,a,b,f)=>Array.from({length:n+1},(_,i)=>f(a+(b-a)*i/n));
function hoop(g,c,x,y,z,r,t,n=12,sides=4,axis='y'){
  return pipe(g,c,ring(n,a=>axis==='y'?[x+r*cos(a),y,z+r*sin(a)]:axis==='z'?[x+r*cos(a),y+r*sin(a),z]:[x,y+r*sin(a),z+r*cos(a)]),t,sides,0,LOOP)
}
// A flat cut-out with pillowy edges and holes. The outline lies in x, y.
function slab(g,c,outline,depth,x=0,y=0,z=0,bevel=0,holes=[]){
  const V=l=>l.map(p=>new T.Vector2(p[0],p[1])),out=V(outline),cut=holes.map(V),pos=[],nor=[],idx=[];
  if(T.ShapeUtils.isClockWise(out))out.reverse();
  for(const h of cut)if(!T.ShapeUtils.isClockWise(h))h.reverse();
  const faces=T.ShapeUtils.triangulateShape(out,cut),all=[out,...cut],count=all.reduce((s,l)=>s+l.length,0),rows=bevel?4:2;
  const sides=all.map(l=>l.map((p,i)=>{
    const a=l[(i+l.length-1)%l.length],b=l[(i+1)%l.length];
    const e=new T.Vector2(p.y-a.y,a.x-p.x).normalize(),f=new T.Vector2(b.y-p.y,p.x-b.x).normalize();
    const n=e.add(f).normalize();return {p,n,k:1/max(.5,n.dot(f))}
  }));
  for(let row=0;row<rows;row++)for(const l of sides)for(const {p,n,k} of l){
    const front=row<rows/2?1:-1,edge=bevel&&row!==0&&row!==3,inset=bevel&&!edge?bevel*k:0;
    pos.push(p.x-n.x*inset,p.y-n.y*inset,front*(depth/2-(edge?bevel:0)));
    // Without a bevel the normals lean out a little and fake it.
    const s=bevel?edge?1:0:.55,t=bevel?edge?0:1:.84;nor.push(n.x*s,n.y*s,front*t)
  }
  for(const [a,b,q] of faces){idx.push(a,b,q);const d=(rows-1)*count;idx.push(d+b,d+a,d+q)}
  for(let row=0;row<rows-1;row++){let s=row*count;for(const l of sides){l.forEach((_,i)=>{
    const a=s+i,b=s+(i+1)%l.length;idx.push(a,a+count,b,a+count,b+count,b)});s+=l.length}}
  return add(g,c,shell(pos,idx,nor),x,y,z)
}
// The same cut-out given as [z,y] and standing across x, or lying flat as [x,z].
function wing(g,c,outline,depth,x=0,y=0,z=0,bevel=0,holes=[]){
  const turn=l=>l.map(p=>[-p[0],p[1]]);
  const m=slab(g,c,turn(outline),depth,x,y,z,bevel,holes.map(turn));m.rotation.y=PI/2;return m
}
function tile(g,c,outline,depth,x=0,y=0,z=0,bevel=0,holes=[]){
  const turn=l=>l.map(p=>[p[0],-p[1]]);
  const m=slab(g,c,turn(outline),depth,x,y,z,bevel,holes.map(turn));m.rotation.x=-PI/2;return m
}
// Stack of rings [scale, height] closed on top: pots, cakes, snow, caps.
const circle=(a,s)=>[cos(a)*s,sin(a)*s];
function stack(g,c,x,y,z,levels,n=10,f=circle,tip){
  const pos=[],idx=[];
  for(const [s,h] of levels)for(let k=0;k<n;k++){const p=f(k*tau/n,s,h);pos.push(p[0],h,p[1])}
  const m=levels.length;pos.push(0,tip===undefined?levels[m-1][1]+levels[m-1][0]*.06:tip,0);
  for(let i=0;i<m-1;i++)for(let k=0;k<n;k++){
    const a=i*n+k,b=i*n+(k+1)%n;idx.push(a,a+n,b,b,a+n,b+n)}
  for(let k=0;k<n;k++)idx.push((m-1)*n+k,m*n,(m-1)*n+(k+1)%n);
  return add(g,c,shell(pos,idx),x,y,z)
}
const blob=(g,c,x,y,z,rx,ry=rx,rz=rx,n=10,rows=6)=>{
  const levels=[];for(let i=0;i<rows;i++){const a=-PI/2+.2+(PI-.45)*i/(rows-1);levels.push([cos(a),sin(a)])}
  const m=stack(g,c,x,y,z,levels,n);m.scale.set(rx,ry,rz);return m
};
const up=new T.Vector3(0,1,0),aim=new T.Vector3();
function bolt(g,x,y,z,nx,ny,nz,r=.017,c=steel){
  const m=stack(g,c,x,y,z,[[r,0]],6,circle,r*.75);m.quaternion.setFromUnitVectors(up,aim.set(nx,ny,nz));return m
}
const foot=(g,x,z,r=.075,c=iron)=>{
  stack(g,c,x,0,z,[[r,0],[r*.94,.022]],8,circle,.03);
  for(let i=0;i<3;i++){const a=i*tau/3+.5;bolt(g,x+cos(a)*r*.74,.022,z+sin(a)*r*.74,0,1,0,.012)}
};
// ---- Snow ---------------------------------------------------------------
// Everything below is called only in winter.
const drop=(a,s)=>{const c=cos(a),d=sin(a);return [sign(c)*Math.pow(abs(c),.55)*s,sign(d)*Math.pow(abs(d),.55)*s]};
function cap(g,x,y,z,w,d,h,n=12){
  const wave=(a,s)=>{const p=drop(a,s),k=1+.035*sin(a*3+x*7+z*5);return [p[0]*w/2*k,p[1]*d/2*k]};
  return stack(g,white,x,y,z,[[.95,-.012],[1.03,h*.42],[.8,h*.93]],n,wave,h)
}
// The batch darkens everything near the ground, so low snow starts brighter.
const low=new T.Color(1.09,1.105,1.13);
function mound(g,x,z,r,h,n=9,y=0){
  const m=stack(g,y?white:low,x,y,z,[[r,0],[r*.68,h*.62]],n,(a,s)=>{const k=1+.12*sin(a*2+x*9+z);return [cos(a)*s*k,sin(a)*s*k]},h);
  // Lift the normals: the rim melts into the snow around it.
  const q=m.geometry.attributes.normal;
  for(let i=0;i<q.count;i++){aim.fromBufferAttribute(q,i);aim.y+=i<n?3:.7;aim.normalize();q.setXYZ(i,aim.x,aim.y,aim.z)}
  return m
}
const tuft=(g,x,y,z,r,h,d=r)=>stack(g,white,x,y,z,[[1,-.01],[.92,h*.6]],6,(a,s)=>[cos(a)*s*r,sin(a)*s*d],h);
function crest(g,path,r,step=.4){
  const pts=path.map(p=>new T.Vector3(p[0],p[1]+r*.55,p[2])),line=[pts[0]];
  for(let i=1;i<pts.length;i++){
    const n=max(1,Math.round(pts[i].distanceTo(pts[i-1])/step));
    for(let k=1;k<=n;k++)line.push(pts[i-1].clone().lerp(pts[i],k/n))
  }
  const seedling=pts[0].x*3+pts[0].z,n=line.length;
  return pipe(g,white,line,u=>r*(1+.24*sin(u*n*2.1+seedling))*(u===0||u===1?.7:1),r<.035?4:5,0,CAP)
}
// One thick blanket over a gable roof, ridge along x. It is thin at the rim and
// rounds the ridge, so the roof looks buried instead of padded.
function blanket(g,L,reach,eave,ridge,t){
  const U=[-1,-.98,-.84,-.5,-.15,.2,.55,.85,.98,1],V=[-1,-.965,-.82,-.5,-.2,0,.2,.5,.82,.965,1],pos=[],idx=[],m=V.length;
  const rim=s=>Math.sqrt(max(0,1-Math.pow(abs(s),5)));
  U.forEach((u,i)=>V.forEach((v,k)=>{
    const edge=!i||i===U.length-1||!k||k===m-1,wave=sin(i*2.3+k*1.7+ridge*9);
    const x=u*L/2*(abs(u)<.9?1:.985+.012*wave),z=v*reach*(abs(v)<.9?1:.965+.03*wave);
    const y=ridge-(ridge-eave)*Math.sqrt(v*v+(edge?0:.02));
    pos.push(x,y+(edge?-.012:t*(.3+.7*rim(u)*rim(v))*(1+.1*wave)),z)
  }));
  for(let i=0;i<U.length-1;i++)for(let k=0;k<m-1;k++){const a=i*m+k;idx.push(a,a+1,a+m,a+1,a+m+1,a+m)}
  return add(g,white,shell(pos,idx))
}
function icicle(g,x,y,z,l,r=.016){return stack(g,ice,x,y,z,[[r*.12,-l],[r,.01]],4)}

// ---- Playground ---------------------------------------------------------
const cake=(n,rib)=>(a,s)=>{const k=s*(1+rib*cos(a*n));return [cos(a)*k,sin(a)*k]};
function bucket(g,c,x,y,z,s=1,over=false){
  const b=group(g,x,y,z);b.scale.setScalar(s);
  if(over)b.rotation.x=PI;
  stack(b,c,0,0,0,[[.06,0],[.088,.13],[.098,.135],[.098,.155],[.084,.155],[.07,.12]],12);
  pipe(b,cream,arc(6,0,PI,a=>[.092*cos(a),.15-.07*sin(a)*.4,.098*sin(a)]),.007,4);
  return b
}
// The box is blue and yellow, and so is the roof on four posts above it. The
// roof hangs high enough for the camera to pass below.
function sandbox(g,p,winter){
  const s=p.w/2,rnd=seed(17),sides=[0,PI/2,PI,-PI/2],eave=2.24,ridge=2.76;
  for(const a of sides){
    const q=group(g,0,0,0,a);
    brick(q,blue,0,.065,s-.06,p.w-.2,.13,.1,.022);brick(q,yellow,0,.187,s-.06,p.w-.2,.108,.09,.022);
    for(const i of [-1,1])bolt(q,i*.72,.187,s-.014,0,0,1,.02);
    brick(q,blue,s-.065,eave/2,s-.065,.11,eave,.11,.022);
    tile(q,a%PI?yellow:sky,[[0,0],[-.5,0],[-.5,-.05],[-.05,-.5],[0,-.5]],.034,s-.03,.25,s-.03,.01)
  }
  const reach=s+.1,tilt=Math.atan2(ridge-eave,reach),slope=hypot(ridge-eave,reach);
  for(const z of [-1,1]){
    slab(g,blue,[[-reach,eave-.1],...arc(6,PI,0,a=>[.98*cos(a),eave-.1+.16*sin(a)]),[reach,eave-.1],[reach,eave+.02],[0,ridge-.02],[-reach,eave+.02]],.05,0,0,z*(s-.02),.012);
    // Half a sun looks out from under the ridge.
    slab(g,yellow,[...arc(8,PI,tau,a=>[.27*cos(a),ridge-.14+.27*sin(a)]),[0,ridge-.02]],.03,0,0,z*(s+.02),.008);
    for(const x of [-1,1])brick(g,orange,x*reach/2,(eave+ridge)/2+.005,z*(s+.05),slope+.05,.1,.045,.014).rotation.z=-x*tilt
  }
  for(const x of [-1,1])for(let i=0;i<4;i++){
    const u=(i+.5)/4;brick(g,i%2?cream:yellow,x*reach*(1-u),eave+(ridge-eave)*u+.035,0,slope/4+.03,.035,p.w+.02,.012).rotation.z=-x*(tilt-.04)
  }
  pipe(g,yellow,[[0,ridge+.05,-s-.06],[0,ridge+.05,s+.06]],.035,6,0,CAP);
  // Raked sand, or snow that has drifted in.
  const n=9,pos=[],idx=[],top=(x,z)=>.165+.028*sin(x*4.1+1)*cos(z*3.7)+.012*sin(x*9+z*7)+(winter?.035:0)-.09*Math.pow(max(abs(x),abs(z)),6);
  for(let i=0;i<=n;i++)for(let k=0;k<=n;k++){const x=(i/n-.5)*2.08,z=(k/n-.5)*2.08;pos.push(x,top(x/1.03,z/1.03)+rnd()*.008,z)}
  for(let i=0;i<n;i++)for(let k=0;k<n;k++){const a=i*(n+1)+k;idx.push(a,a+1,a+n+1,a+1,a+n+2,a+n+1)}
  add(g,winter?new T.Color(1.05,1.065,1.09):sandy,shell(pos,idx));
  if(winter){
    // A snowman turned out of buckets, like sand cakes.
    const q=group(g,.02,.17,.04,-.62);
    stack(q,white,0,0,0,[[.29,0],[.27,.03],[.235,.2],[.215,.225],[.13,.235]],24,cake(12,.035));
    stack(q,white,0,.22,0,[[.2,0],[.195,.03],[.165,.155],[.15,.175],[.08,.18]],20,cake(10,.035));
    blob(q,white,0,.485,0,.125,.115,.12,12,7);
    for(const i of [-1,1]){
      blob(q,tyre,i*.046,.515,.108,.014,.016,.01,6,4);blob(q,0xffb3ad,i*.078,.48,.09,.02,.014,.012,6,4);
      pipe(q,0x8a5f3f,[[i*.15,.33,.02],[i*.29,.42,.05],[i*.36,.5,.06]],.011,5,0,CAP);
      pipe(q,0x8a5f3f,[[i*.3,.43,.05],[i*.37,.42,.07]],.008,4,0,CAP);
      bolt(q,0,.3+i*.04,.178-i*.006,0,0,1,.015,tyre)
    }
    pipe(q,orange,[[0,.488,.11],[0,.48,.235]],u=>.021*(1-u*.8),6,0,CAP);
    pipe(q,tyre,arc(5,-2.4,-.74,a=>[.05*cos(a),.485+.04*sin(a),.112]),.006,4);
    hoop(q,red,0,.4,0,.125,.031,14,6);pipe(q,red,[[.07,.4,.115],[.09,.3,.155],[.085,.22,.19]],.026,5,0,CAP);
    bucket(q,blue,.012,.735,-.012,1.05,true).rotation.z=.1;
    for(const [x,z,r] of [[.66,.62,.1],[-.64,.55,.085],[-.6,-.66,.11]])stack(g,white,x,.18,z,[[r,0],[r*.82,r*1.1],[r*.7,r*1.25]],16,cake(8,.06));
    for(const x of [-1,1])for(let i=0;i<6;i++)icicle(g,x*(reach+.02),eave,-.95+i*.38+.05*sin(i*4),.08+.07*abs(sin(i*2.3+x)));
    blanket(group(g,0,0,0,PI/2),p.w-.02,reach-.01,eave+.055,ridge+.055,.14)
  }else{
    const castle=group(g,-.08,.17,-.12,.3);
    stack(castle,sandy,0,-.02,0,[[.23,0],[.2,.03],[.17,.16],[.15,.18],[.1,.185]],24,cake(12,.045));
    stack(castle,sandy,0,.155,0,[[.115,0],[.095,.11],[.08,.125],[.05,.13]],16,cake(8,.05));
    pipe(castle,0xb57a48,[[0,.25,0],[0,.45,0]],.007,4);slab(castle,red,[[0,0],[.12,-.035],[0,-.08]],.008,0,.44,0);
    for(let i=0;i<5;i++){const a=i*tau/5;bolt(castle,cos(a)*.2,.03,sin(a)*.2,cos(a),.35,sin(a),.024,cream)}
    for(const [x,z,r] of [[.5,-.62,.11],[.72,-.38,.09],[-.7,.42,.1]])stack(g,sandy,x,.155,z,[[r,0],[r*.85,r],[r*.7,r*1.2]],16,cake(8,.09));
    bucket(g,red,.5,.17,.42,1.15);
    const tool=group(g,.12,.2,.66,.5);tool.rotation.z=.09;
    pipe(tool,yellow,[[-.02,0,0],[.2,.01,0]],.014,5,0,CAP);hoop(tool,yellow,.23,.01,0,.032,.012,8,4);
    slab(tool,yellow,[[-.02,.05],[-.02,-.05],[-.13,-.045],[-.17,0],[-.13,.045]],.014).rotation.x=-PI/2;
    // Sand moulds: a star and a fish.
    tile(g,aqua,ring(10,a=>{const r=round5(a)?.1:.052;return [r*cos(a),r*sin(a)]}),.04,-.42,.195,.6,.01);
    blob(g,orange,-.75,.2,-.1,.09,.03,.055,10,4);slab(g,orange,[[0,0],[.07,.05],[.07,-.05]],.03,-.68,.2,-.1).rotation.x=-PI/2
  }
}
const round5=a=>Math.round(a/tau*10)%2===0;

// The toddlers' castle: a turret under a tiered blue cone and a yellow arch.
function playhouse(g,p,winter){
  const tx=-.36,tz=-.36,s=.46,deck=.42,azure=0x5fb0ee,deep=0x3c8fe0;
  for(const x of [-1,1])for(const z of [-1,1]){
    pipe(g,blue,[[tx+x*s,0,tz+z*s],[tx+x*s,1.62,tz+z*s]],.05,8);foot(g,tx+x*s,tz+z*s,.08);
    blob(g,yellow,tx+x*s,.98,tz+z*s,.07,.05,.07,8,4)
  }
  brick(g,orange,tx,deck,tz,1.02,.07,1.02,.02);
  // Battlements with a porthole on the closed sides.
  const teeth=[.41,.23,.23,.09,.09,-.09,-.09,-.23,-.23,-.41].map((x,i)=>[x,i%4===0||i%4===1?1.08:.96]);
  const wave=[[-.41,deck+.05],[.41,deck+.05],...teeth],port=c=>ring(14,a=>[.13*cos(a),c+.13*sin(a)]);
  slab(g,azure,wave,.045,tx,0,tz-s,.012,[port(.74)]);hoop(g,yellow,tx,.74,tz-s,.14,.03,14,6,'z');
  wing(g,azure,wave,.045,tx-s,0,tz,.012,[port(.74)]);hoop(g,yellow,tx-s,.74,tz,.14,.03,14,6,'x');
  // Three flared tiers, scalloped like a fir tree.
  const frill=(a,q,h)=>{const k=q*(1+(h===0?.055:0)*cos(a*8));return [cos(a)*k,sin(a)*k]};
  for(const [r,y,h,c] of [[.74,1.5,.44,azure],[.55,1.84,.4,deep],[.37,2.14,.52,azure]])
    stack(g,c,tx,y,tz,[[r*.4,.05],[r,0],[r*.93,.05],[r*.62,h*.45],[h>.5?.05:r*.42,h]],24,frill);
  blob(g,yellow,tx,2.7,tz,.075,.075,.075,10,6);
  // A blue ring to crawl through and three steps up to it.
  hoop(g,sky,tx,.88,tz+s+.02,.37,.065,20,8,'z');hoop(g,cream,tx,.88,tz+s+.075,.37,.022,20,4,'z');
  for(let i=0;i<3;i++){brick(g,[aqua,yellow,red][i],tx,.07+i*.12,.86-i*.24,.6,.14,.24,.02);if(i)brick(g,iron,tx,.05+i*.05,.86-i*.24,.46,.1+i*.1,.18)}
  // The yellow arch with its red front, joined by a teal bridge.
  const ax=.5,z0=.2,z1=.78,r=.41,spring=1.36,gate=[[r,0],...arc(12,0,PI,a=>[r*cos(a),spring+r*sin(a)]),[-r,0],[-r+.13,0],...arc(10,PI,0,a=>[(r-.13)*cos(a),spring+(r-.13)*sin(a)]),[r-.13,0]];
  for(const z of [z0,z1])slab(g,yellow,gate,.09,ax,0,z,.02);
  for(let i=0;i<5;i++){const a=PI*(i+.5)/5;brick(g,i%2?yellow:orange,ax+cos(a)*(r-.05),spring+sin(a)*(r-.05),(z0+z1)/2,.24,.045,z1-z0,.012).rotation.z=a-PI/2}
  brick(g,orange,ax,deck,(z0+z1)/2,.7,.07,z1-z0,.02);brick(g,aqua,.19,deck-.01,-.02,.24,.05,.5,.014);
  slab(g,red,[[-.33,deck],[.33,deck],[.33,.92],...arc(6,0,PI,a=>[.33*cos(a),.92+.07*sin(a)]).slice(1)],.05,ax,0,z1+.03,.014,[ring(12,a=>[.1*cos(a),.7+.1*sin(a)])]);
  hoop(g,yellow,ax,.7,z1+.045,.11,.026,12,6,'z');
  wing(g,orange,[[-.76,.05],[.1,.05],[.1,.86],...arc(8,0,PI,a=>[-.33+.43*cos(a),.86+.36*sin(a)]).slice(1)],.055,.88,0,0,.016,[ring(14,a=>[-.33+.23*cos(a),.82+.23*sin(a)])]);
  hoop(g,aqua,.88,.82,-.33,.24,.026,16,5,'x');
  slab(g,aqua,[[.14,.05],[.84,.05],[.84,.78],[.68,.88],[.5,.78],[.32,.88],[.14,.78]],.05,0,0,-.82,.014);
  for(const x of [.14,.86])pipe(g,blue,[[x,0,-.82],[x,.98,-.82]],.04,6,0,CAP);
  // A little seat behind the round window
  brick(g,yellow,.5,.3,-.56,.6,.05,.28,.016);for(const x of [.3,.7])brick(g,blue,x,.15,-.56,.06,.28,.22);
  if(winter){
    for(const [r,y,h] of [[.74,1.5,.44],[.55,1.84,.4],[.37,2.14,.52]])
      stack(g,white,tx,y+.045,tz,[[r*.97,0],[r*.94,.055],[r*.66,h*.45+.03],[h>.5?.05:r*.42,h+.02]],16,(a,q,k)=>{const w=q*(1+(k===0?.07*cos(a*5+r*9):0));return [cos(a)*w,sin(a)*w]});
    for(let i=0;i<8;i++){const a=i*tau/8+.2;icicle(g,tx+.72*cos(a),1.5,tz+.72*sin(a),.07+.06*abs(sin(i*2.1)))}
    crest(g,arc(8,.45,PI-.45,a=>[ax+(r+.01)*cos(a),spring+(r+.01)*sin(a),z1]),.055,.2);
    cap(g,ax,spring+r-.02,.47,.42,.5,.1,12);
    crest(g,arc(6,.4,PI-.4,a=>[.88,.86+.37*sin(a),-.33+.43*cos(a)]),.04,.2);
    for(const k of [-.32,0,.32]){tuft(g,tx+k,1.075,tz-s,.08,.055,.04);tuft(g,tx-s,1.075,tz+k,.04,.055,.08)}
    crest(g,arc(5,.6,PI-.6,a=>[tx+.4*cos(a),.88+.4*sin(a),tz+s+.02]),.045,.2);
    for(let i=0;i<3;i++)cap(g,tx,.14+i*.12,.87-i*.24,.56,.2,.05,10);
    cap(g,.5,.325,-.56,.56,.26,.06,10);for(const [x,z] of [[-.8,-.8],[.1,-.82],[.78,.72],[.2,.72]])mound(g,x,z,.15,.11)
  }
}

// Squared timber between two points: w lies in the plane of the slope, d across.
function beam(g,c,a,b,w,d=w,r){
  const s=new T.Vector3(a[0],a[1],a[2]),v=new T.Vector3(b[0],b[1],b[2]).sub(s),l=v.length();
  s.addScaledVector(v,.5);const m=brick(g,c,s.x,s.y,s.z,w,l,d,r);
  m.quaternion.setFromUnitVectors(up,v.normalize());return m
}
// One bent trough with round lips, running towards -x.
function chute(g,c,lipColour,points,winter){
  const line=new T.CatmullRomCurve3(points.map(([x,y])=>new T.Vector3(x,y,0))).getPoints(13);
  const section=[[-.235,-.035],[-.27,.17],[-.25,.19],[-.225,.17],[-.18,.02],[-.09,0],[.09,0],[.18,.02],[.225,.17],[.25,.19],[.27,.17],[.235,-.035]];
  const pos=[],idx=[],n=section.length,normal=i=>{const a=line[max(0,i-1)],b=line[min(line.length-1,i+1)],l=a.distanceTo(b);return [(a.y-b.y)/l,(a.x-b.x)/l]};
  const lip=i=>[1,.92,.7,.4][max(0,i-10)],edge=(i,h)=>{const [nx,ny]=normal(i);return [line[i].x+nx*h,line[i].y+ny*h]};
  line.forEach((q,i)=>{for(const [z,v] of section){const [x,y]=edge(i,v>0?v*lip(i):v);pos.push(x,y,z)}});
  for(let i=0;i<line.length-1;i++)for(let k=0;k<n;k++){const a=i*n+k,b=i*n+(k+1)%n;idx.push(a,b,a+n,b,b+n,a+n)}
  const cut=pos.length/3-n;for(let k=1;k<n-1;k++)idx.push(cut,cut+k,cut+k+1);
  add(g,c,shell(pos,idx));
  for(const s of [-1,1]){
    pipe(g,lipColour,line.map((q,i)=>[...edge(i,.185*lip(i)),s*.25]),.024,6,0,CAP);
    if(winter)crest(g,line.slice(4).map((q,i)=>[...edge(i+4,.2*lip(i+4)),s*.25]),.03,.3)
  }
}
// The big tower of stained timber: ramp with holds to the south, stairs on the
// left, a lime slide behind yellow boards on the right.
function tower(g,p,winter){
  const cx=-.05,zc=-.42,deck=1.3,hx=.66,hz=.56,front=zc+hz,rnd=seed(9),wood=()=>logs[Math.floor(rnd()*3)],amber=0xffb51c;
  for(const x of [-1,1])for(const z of [-1,1]){
    brick(g,wood(),cx+x*hx,1.26,zc+z*hz,.12,2.52,.12,.02);
    beam(g,wood(),[cx+x*hx,.76,zc+z*hz],[cx+x*.28,1.15,zc+z*hz],.075,.06)
  }
  for(const z of [-1,1]){
    brick(g,wood(),cx,.07,zc+z*hz,1.22,.13,.08);brick(g,wood(),cx,deck-.1,zc+z*(hz+.08),1.56,.18,.07);
    brick(g,wood(),cx,2.47,zc+z*hz,1.54,.11,.085)
  }
  brick(g,wood(),cx+hx,.07,zc,.08,.13,1.02);
  for(const x of [-1,1]){brick(g,wood(),cx+x*(hx+.08),deck-.1,zc,.07,.18,1.1);brick(g,wood(),cx+x*hx,2.47,zc,.085,.11,1.2)}
  for(let i=0;i<6;i++)box(g,wood(),cx,deck-.02,zc+(i-2.5)*.19,1.28,.045,.18);
  // Front: a wide beam with bolts, slats, orange handles.
  brick(g,logs[0],cx,2.1,front+.11,1.62,.17,.075,.018);
  for(const s of [-1,1]){
    bolt(g,cx+s*.7,2.1,front+.15,0,0,1,.026);
    for(let i=0;i<2;i++)brick(g,wood(),cx+s*(.35+i*.14),1.7,front+.05,.12,.72,.035,.01);
    brick(g,wood(),cx+s*.53,1.38,front+.11,.46,.13,.06);
    const x=cx+s*.35,z=front+.07;
    pipe(g,orange,[[x,1.47,z],[x,1.5,z+.085],[x,1.92,z+.085],[x,1.95,z]],.021,6,.05);
    for(const y of [1.47,1.95])brick(g,orange,x,y,z+.005,.065,.12,.02,.008);
    // Narrow slats beside the doors
    for(const x of [-1,1])brick(g,wood(),cx+x*hx,1.7,zc+s*.43,.035,.78,.12,.01)
  }
  for(let i=0;i<7;i++)box(g,wood(),cx+(i-3)*.17,1.7,zc-hz-.02,.12,.76,.035);
  brick(g,wood(),cx,2.08,zc-hz-.055,1.4,.1,.04);
  // Ramp. Inside the group y runs up the boards and z points away from them.
  const top=1.25,run=.82,lean=Math.atan2(run,top),length=hypot(run,top),q=group(g,cx,0,front+.1+run);q.rotation.x=-lean;
  for(let i=0;i<10;i++)brick(q,logs[(i*7+(i>>1))%3],0,length*(i+.5)/10,-.024,1.16,length/10-.012,.045,.012);
  for(const x of [-1,1])brick(q,logs[1],x*.42,length*.53,-.08,.08,length*.86,.07);
  const star=ring(12,a=>{const r=Math.round(a/tau*12)%2?.05:.078;return [r*cos(a),r*sin(a)]});
  const bean=[...arc(6,PI+.1,tau-.1,a=>[.095*cos(a),.085*sin(a)+.03]),...arc(4,-.5,-PI+.5,a=>[.07*cos(a),.035*sin(a)+.05])];
  const egg=ring(12,a=>[.075*cos(a),.085*sin(a)]),eye=ring(8,a=>[.035*cos(a),.035*sin(a)+.018]);
  for(const [x,y,kind,c] of [[-.36,.13,1,0x3f8fd6],[.3,.24,0,0xf0b445],[-.2,.42,1,0xe58a80],[-.4,.56,0,0x3f8fd6],[.34,.68,1,0xf0b445],[-.02,.84,2,0xdf7268],[-.36,1.0,2,0x3f8fd6],[.4,1.1,0,0x2fa084],[.06,1.24,2,0xdf7268],[.42,1.4,1,0xe58a80]]){
    slab(q,c,[star,bean,egg][kind],.05,x,y,.022,.014,kind===2?[eye]:[]);if(kind!==2)bolt(q,x,y-(kind?.02:0),.047,0,0,1,.016,iron)
  }
  // Rope with a knot and a tassel
  const rope=0xe6d5b2,hang=[[cx,2.03,front+.17],[cx+.01,1.5,front+.17],[cx+.03,1.1,front+.31],[cx+.0,.72,front+.55],[cx-.05,.46,front+.72]];
  hoop(g,iron,cx,2.02,front+.16,.032,.008,8,4,'x');
  pipe(g,rope,new T.CatmullRomCurve3(hang.map(v=>new T.Vector3(v[0],v[1],v[2]))).getPoints(16),u=>.021+.004*(Math.round(u*16)%2),6);
  blob(g,rope,cx-.055,.44,front+.735,.045,.05,.045,8,5);stack(g,rope,cx-.065,.2,front+.8,[[.055,0],[.045,.08],[.022,.2]],8,cake(4,.14));
  // Stairs with orange rails
  for(const s of [-1,1]){
    const z=zc+s*.36;beam(g,logs[s>0?0:2],[-2.13,.07,zc+s*.3],[-.8,1.2,zc+s*.3],.17,.055);
    pipe(g,orange,[[-2.12,.02,z],[-2.12,.68,z],[-.84,1.88,z],[-.72,1.88,z]],.023,6,.09);
    pipe(g,orange,[[-2.12,.38,z],[-.76,1.6,z]],.018,5);pipe(g,orange,[[-1.45,.62,z],[-1.45,1.3,z]],.018,5)
  }
  for(let i=0;i<6;i++)brick(g,logs[(i+1)%3],-2.02+i*.225,.2+i*.19,zc,.22,.045,.58,.012);
  // Slide
  const run2=group(g,0,0,zc,PI);
  chute(run2,lime,0xd3ec86,[[-.6,1.3],[-.8,1.285],[-1.04,1.09],[-1.42,.7],[-1.72,.4],[-1.96,.26],[-2.2,.23]],winter);
  pipe(run2,iron,[[-1.46,0,-.16],[-1.46,.56,-.16],[-1.46,.56,.16],[-1.46,0,.16]],.026,6,.06);pipe(run2,iron,[[-2.02,0,0],[-2.02,.2,0]],.03,6);
  for(const s of [-1,1]){
    slab(g,0xffd21f,[[.58,1.2],[.98,1.2],[1.12,1.36],[1.12,1.9],[1.0,2.04],[.58,2.04]],.04,0,0,zc+s*.31,.012);
    for(const y of [1.36,1.9])bolt(g,.72,y,zc+s*.335,0,0,s,.018)
  }
  // Tent roof: a sheet that sags a little between the ridge and the hem.
  const eave=2.52,ridge=3.2,out=.77,skin=k=>{
    const half=arc(5,0,1,u=>[(out-k)*(1-u),eave+(ridge-k-eave)*u-.045*sin(PI*u)]);
    return [[out-k,eave-.13],...half,...half.slice(0,-1).reverse().map(([z,y])=>[-z,y]),[k-out,eave-.13]]
  };
  wing(g,amber,[...skin(0),...skin(.03).reverse()],1.6,cx,0,zc);
  for(const z of [-1,1]){
    pipe(g,cream,[[cx-.79,eave-.125,zc+z*(out-.01)],[cx+.79,eave-.125,zc+z*(out-.01)]],.017,4);
    for(const x of [-1,1])beam(g,wood(),[cx+x*.72,2.47,zc+z*.6],[cx+x*.72,ridge-.15,zc],.06,.07)
  }
  // Somebody left a ball below.
  blob(g,red,.12,.14,zc+.05,.14,.14,.14,12,8);
  if(winter){
    for(const z of [-1,1])for(let i=0;i<6;i++)icicle(g,cx-.7+i*.28,eave-.13,zc+z*out,.07+.07*abs(sin(i*2.3+z)));
    blanket(group(g,cx,0,zc),1.58,out,eave-.01,ridge+.005,.14);
    crest(g,[[cx-.76,2.18,front+.11],[cx+.76,2.18,front+.11]],.045,.25);
    for(let i=0;i<6;i++)cap(g,-2.03+i*.225,.222+i*.19,zc,.18,.52,.055,8);
    for(const [x,y] of [[-.36,.18],[.3,.3],[-.2,.47],[-.4,.62],[.34,.73],[-.36,1.08],[.4,1.16]])tuft(q,x,y-.02,.03,.06,.045,.035);
    cap(g,1.98,.27,zc,.4,.36,.07,10);mound(g,cx+.3,1.0,.1,.07);mound(g,cx-.4,1.0,.1,.06);
    for(const x of [-1,1])for(const z of [-1,1])mound(g,cx+x*hx,zc+z*(hz-.03),.15,.13);
    mound(g,.12,zc+.05,.2,.06);cap(g,.12,.26,zc+.05,.17,.17,.05,8)
  }
}

// Coloured pencils on green rails, a yellow post every eighth step.
function picket(g,p,winter){
  const L=max(p.w,p.d),q=group(g,0,0,0,p.w>p.d?0:-PI/2),n=Math.round((L-.12)/.19),w=.047,moss=0x2a9a55;
  for(const y of [.17,.43])brick(q,moss,0,y,-.018,L-.06,.05,.026,.008);
  for(let i=0;i<=n;i++){
    const x=-L/2+.06+(L-.12)*i/n,post=i%8===0||i===n,h=post?.5:.49+.02*sin(i*2.4);
    if(post){brick(q,yellow,x,.28,0,.1,.56,.085,.016);if(winter)tuft(q,x,.56,0,.07,.055,.055);continue}
    slab(q,[red,blue,yellow][i%3],[[-w,.05],[w,.05],[w,h],[-w,h]],.032,x,0,.014);
    slab(q,0xf0c792,[[-w,h],[w,h],[.017,h+.075],[-.017,h+.075]],.032,x,0,.014);
    slab(q,tyre,[[-.017,h+.075],[.017,h+.075],[.006,h+.098],[-.006,h+.098]],.03,x,0,.014);
    if(winter&&i%3===1)tuft(q,x,h+.055,.014,.05,.06,.036)
  }
  if(winter)for(let i=0;i<L/1.3;i++)mound(q,-L/2+.4+i*1.3,0,.24,.09,7)
}

function rocker(g,p,winter){
  const amber=0xffa726;
  stack(g,iron,0,0,0,[[.17,0],[.17,.03],[.1,.05]],12);
  pipe(g,red,Array.from({length:29},(_,i)=>{const a=i*tau/8;return [.085*cos(a),.05+i*.0082,.085*sin(a)]}),.019,5);
  brick(g,iron,0,.295,0,.2,.03,.24,.01);
  // Body, tail, head
  stack(g,yellow,0,.43,0,[[.34,-.148],[.7,-.128],[.93,-.07],[1,.01],[.93,.085],[.68,.14]],16,(a,s)=>[cos(a)*.178*s,sin(a)*(sin(a)<0?.4:.34)*s]);
  const tail=stack(g,yellow,0,.5,-.3,[[.1,0],[.075,.09],[.03,.17]],8);tail.rotation.x=-.75;
  blob(g,yellow,0,.655,.24,.135,.13,.135,14,8);
  // Beak: two lips and nostrils
  blob(g,orange,0,.643,.385,.062,.02,.075,10,5);blob(g,red,0,.619,.37,.048,.016,.058,8,4);
  for(const s of [-1,1]){
    blob(g,tyre,s*.093,.69,.325,.02,.027,.02,8,5);blob(g,white,s*.103,.7,.342,.007,.008,.006,5,3);
    blob(g,0xff9a86,s*.108,.635,.31,.02,.017,.02,6,4);
    const wingy=stack(g,amber,s*.168,.45,-.06,[[1,0],[.9,.03],[.5,.05]],12,(a,q)=>[cos(a)*.085*q,sin(a)*.17*q*(sin(a)<0?1.15:.9)]);
    wingy.rotation.z=-s*(PI/2-.12);
    pipe(g,red,[[s*.15,.63,.13],[s*.235,.63,.13]],.024,6,0,CAP);
    pipe(g,tyre,[[s*.12,.31,.08],[s*.235,.31,.08]],.024,6,0,CAP)
  }
  pipe(g,steel,[[-.2,.63,.13],[.2,.63,.13]],.015,6);
  // Tuft and saddle
  for(const s of [-1,0,1])pipe(g,amber,[[s*.012,.77,.22],[s*.03,.8,.19-abs(s)*.015]],u=>.014*(1-u*.6),5,0,CAP);
  brick(g,red,0,.575,-.1,.23,.05,.26,.02);brick(g,red,0,.62,-.23,.21,.1,.04,.016);
  if(winter){cap(g,0,.6,-.1,.2,.22,.06,10);mound(g,0,.23,.1,.06,9,.755);cap(g,0,.67,-.23,.18,.06,.04,8);mound(g,0,0,.235,.13,10)}
}

// Chains read as chains thanks to a pulsing radius.
const chain=(g,a,b)=>{
  const n=Math.round(hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2])/.05),pts=[];
  for(let i=0;i<=n;i++)pts.push(a.map((v,k)=>v+(b[k]-v)*i/n));
  return pipe(g,steel,pts,u=>Math.round(u*n)%2?.015:.007,4)
};
function hangingSeat(g,x,drop,c,cradle,winter){
  const s=.23,y=-drop;
  for(const i of [-1,1]){
    chain(g,[x+i*s,-.05,0],[x+i*s,y+.2,0]);
    for(const z of [-1,1])pipe(g,steel,[[x+i*s,y+.2,0],[x+i*s,y+.03,z*.075]],.007,4);
    brick(g,iron,x+i*s,-.01,0,.05,.1,.07,.012);hoop(g,iron,x+i*s,-.065,0,.024,.009,8,4,'x')
  }
  brick(g,c,x,y,0,.5,.045,.21,.018);brick(g,tyre,x,y-.022,0,.52,.025,.225,.01);
  for(let i=-2;i<=2;i++)box(g,tyre,x+i*.075,y+.021,0,.03,.012,.15);
  if(cradle){
    brick(g,c,x,y+.17,-.115,.5,.26,.035,.015);for(const i of [-1,1])brick(g,c,x+i*.235,y+.1,-.01,.035,.16,.2,.014);
    pipe(g,yellow,[[x-.25,y+.21,-.1],[x-.25,y+.22,.13],[x+.25,y+.22,.13],[x+.25,y+.21,-.1]],.018,6,.07);
    pipe(g,yellow,[[x,y+.22,.13],[x,y+.02,.09]],.013,5)
  }
  if(winter)cap(g,x+(cradle?0:.03),y+.026,.005,cradle?.4:.42,.17,cradle?.09:.045,10)
}
function swing(g,p,winter){
  const y=2.02,wood=[0x8a5b43,0x7c4f39];
  for(const x of [-1,1]){
    for(const z of [-1,1]){
      beam(g,wood[z>0?0:1],[x*1.78,.01,z*.68],[x*1.7,y+.02,z*.05],.1,.1,.022);
      brick(g,iron,x*1.777,.06,z*.665,.115,.12,.12,.02)
    }
    beam(g,wood[0],[x*1.752,.72,-.44],[x*1.752,.72,.44],.05,.1,.014);
    // The black steel shoe that holds the beam
    brick(g,tyre,x*1.68,y+.01,0,.13,.2,.22,.03);for(const z of [-1,1])bolt(g,x*1.68,y+.02,z*.112,0,0,z,.02)
  }
  brick(g,wood[0],0,y+.03,0,3.42,.12,.11,.024);
  if(winter){
    crest(g,[[-1.6,y+.1,0],[1.6,y+.1,0]],.06,.28);
    for(const x of [-1,1]){for(const z of [-1,1])mound(g,x*1.76,z*.62,.15,.12);crest(g,[[x*1.752,.765,-.36],[x*1.752,.765,.36]],.036,.2)}
    for(let i=0;i<7;i++)icicle(g,-1.3+i*.43,y-.03,0,.06+.05*abs(sin(i*2.7)),.013)
  }
  const still=group(g,.82,y,0);hangingSeat(still,0,1.5,sky,true,winter)
}

function carousel(g,p,winter){
  const R=.82,colours=[red,yellow,aqua,cream];
  stack(g,iron,0,0,0,[[.3,.0],[.3,.05],[.62,.1]],16);
  for(let i=0;i<8;i++){
    const a=i*tau/8;
    tile(g,colours[i%4],[[0,0],...arc(3,a,a+tau/8,t=>[cos(t)*(R-.03),sin(t)*(R-.03)])],.05,0,.145,0,.006)
  }
  hoop(g,blue,0,.145,0,R-.02,.032,28,6);
  pipe(g,iron,[[0,.15,0],[0,.6,0]],.045,8);
  hoop(g,yellow,0,.62,0,.2,.026,16,6);
  for(let i=0;i<3;i++)pipe(g,yellow,[[cos(i*tau/3)*.2,.62,sin(i*tau/3)*.2],[0,.59,0]],.016,5);
  stack(g,red,0,.58,0,[[.065,0],[.07,.04],[.045,.075]],10);
  for(let i=0;i<4;i++){
    const q=group(g,0,0,0,i*PI/2+PI/4);
    pipe(q,steel,[[.75,.16,-.2],[.72,.66,-.2],[.72,.66,.2],[.75,.16,.2]],.021,6,.11);
    pipe(q,red,[[.72,.66,-.085],[.72,.66,.085]],.028,6,0,CAP);
    pipe(q,steel,[[.72,.62,0],[.45,.5,0],[.045,.44,0]],.017,5,.12);
    const b=group(g,0,0,0,i*PI/2);
    brick(b,i%2?blue:orange,.5,.4,0,.2,.045,.4,.018);pipe(b,iron,[[.5,.16,0],[.5,.38,0]],.03,6);
    brick(b,i%2?blue:orange,.6,.5,0,.035,.18,.38,.015);
    if(winter)cap(b,.48,.42,0,.17,.34,.06,10)
  }
  if(winter){
    for(let i=0;i<4;i++){const a=i*PI/2+PI/4;const m=cap(g,cos(a)*.46,.17,sin(a)*.46,.5,.42,.06,10);m.rotation.y=-a}
    cap(g,0,.65,0,.12,.12,.05,8);
    for(let i=0;i<4;i++){const q=group(g,0,0,0,i*PI/2+PI/4);crest(q,[[.72,.675,-.13],[.72,.675,.13]],.026,.1)}
  }
}

function seesaw(g,p,winter){
  // Low stand and half-buried tyres
  const deep=0x1f7fc4;
  brick(g,iron,0,.02,0,.5,.04,.34,.012);
  for(const s of [-1,1]){
    slab(g,deep,[[-.17,.03],[.17,.03],[.06,.34],[-.06,.34]],.035,0,0,s*.1,.01);bolt(g,0,.29,s*.12,0,0,s,.032);
    pipe(g,tyre,arc(8,0,PI,a=>[s*1.02+.14*cos(a),.11*sin(a)-.05,0]),.042,6)
  }
  if(winter)for(const s of [-1,1])mound(g,s*1.02,0,.24,.05,10)
}
// The plank is a part of its own: it tilts under whoever sits on it, see seesaw.js.
function plank(b,winter){
  const deep=0x1f7fc4;
  brick(b,deep,0,0,0,2.3,.11,.12,.022);
  for(const s of [-1,1]){
    const q=group(b,s*1.03,.06,0,s<0?PI:0);
    tile(q,yellow,[[-.2,-.09],[.08,-.14],...arc(4,-PI/2,PI/2,a=>[.12+.1*cos(a),.14*sin(a)]),[.08,.14],[-.2,.09]],.055,0,.02,0,.014);
    slab(q,yellow,[[.13,.03],[.2,.03],[.25,.2],[.2,.22]],.2,0,0,0,.012);
    // Handle: a blue stem and a black grip with knobs
    pipe(q,deep,[[-.27,-.04,0],[-.33,.21,0]],.018,6);
    pipe(q,tyre,[[-.33,.21,-.15],[-.33,.21,.15]],.02,6);for(const z of [-1,1])blob(q,tyre,-.33,.21,z*.155,.031,.031,.03,8,5);
    pipe(q,deep,[[-.3,-.07,-.19],[-.3,-.07,.19]],.017,6,0,CAP);
    if(winter)cap(q,.0,.045,0,.28,.21,.06,10)
  }
  if(winter)crest(b,[[-.6,.055,0],[.6,.055,0]],.04,.25)
}

// An outdoor trainer: a pair of swinging steps under a thick grey post, and a
// lower post with loops to hold on to.
function bars(g,p,winter){
  const grey=0xaeb0bb,sun=0xffc81f,ax=-.5,ay=1.66;
  pipe(g,grey,[[-.8,0,0],[-.8,1.74,0]],.065,10);stack(g,grey,-.8,1.73,0,[[.068,0],[.066,.03],[.035,.055]],10);foot(g,-.8,0,.12);
  slab(g,grey,[[-.8,1.42],[-.74,1.42],[-.6,1.56],[-.43,1.6],[-.43,1.72],[-.8,1.72]],.075,0,0,0,.018);
  pipe(g,iron,[[ax,ay,-.36],[ax,ay,.36]],.024,6);for(const z of [-1,1])blob(g,0xe7eaf2,ax,ay,z*.37,.04,.04,.03,8,5);
  for(const s of [-1,1]){
    // One of the steps has just swung forward.
    const q=group(g,ax,ay,s*.28);q.rotation.z=s*.05;
    pipe(q,sun,[[0,-.0,0],[.03,-1.33,0],[.62,-1.44,0],[.86,-1.26,0],[.99,-.76,0]],.027,6,.2,CAP);
    blob(q,sun,0,0,0,.05,.05,.04,8,5);
    brick(q,sun,.42,-1.365,0,.5,.03,.2,.012);for(let i=-2;i<=2;i++)box(q,tyre,.42+i*.085,-1.347,0,.035,.012,.15);
    const pad=brick(q,sun,.955,-.86,0,.045,.32,.24,.018);pad.rotation.z=-.25;
    pipe(q,tyre,[[.012,-.42,0],[.018,-.72,0]],.034,6,0,CAP);
    if(winter){cap(q,.42,-1.345,0,.44,.19,.06,10);tuft(q,.99,-.7,0,.05,.05,.12)}
    // Black pedals on the back of the post
    const pedal=brick(g,tyre,-.92,.34,s*.11,.035,.3,.09,.012);pedal.rotation.z=.24;box(g,steel,-.94,.34,s*.11,.03,.2,.03).rotation.z=.24;
    // Loops of the second post
    pipe(g,0xe7eaf2,[[.84,1.12,s*.05],[.74,1.3,s*.12],[.74,1.28,s*.36],[.84,1.0,s*.32],[.84,.94,s*.05]],.021,6,.09)
  }
  pipe(g,iron,[[-.93,.4,-.17],[-.93,.4,.17]],.018,5);
  pipe(g,grey,[[.84,0,0],[.84,1.18,0]],.06,10);stack(g,grey,.84,1.17,0,[[.063,0],[.061,.03],[.03,.05]],10);foot(g,.84,0,.11);
  stack(g,sun,.84,0,0,[[.15,.0],[.15,.05],[.08,.07]],14);
  if(winter){mound(g,-.8,0,.19,.13);mound(g,.82,0,.17,.12);cap(g,-.78,1.775,0,.14,.14,.07,8);cap(g,.84,1.215,0,.13,.13,.07,8);crest(g,[[-.7,1.735,0],[-.46,1.735,0]],.035,.12)}
}

// Monkey bars: square grey posts, everything one can hold is red.
function ladder(g,p,winter){
  const x=1.12,z=.55,h=2.24,grey=0xaeb0bb,scarlet=0xe5282e,y=h-.12;
  for(const a of [-1,1])for(const b of [-1,1]){
    brick(g,grey,a*x,h/2+.02,b*z,.095,h+.04,.095,.014);brick(g,scarlet,a*(x-.05),h-.28,b*z,.018,.46,.1,.006);
    for(const k of [.1,.28,.46])bolt(g,a*(x-.062),h-k-.02,b*z,-a,0,0,.017);
    // Bowed braces hold the rails.
    pipe(g,scarlet,arc(5,0,1,u=>[a*(x-.07-.4*u*u),h-.5+(.36)*(1-(1-u)*(1-u)),b*z]),.019,6);
    if(winter){mound(g,a*(x-.04),b*(z-.04),.14,.13);cap(g,a*x,h+.035,b*z,.12,.12,.07,8)}
  }
  for(const b of [-1,1]){
    pipe(g,scarlet,[[-x+.05,y,b*z],[x-.05,y,b*z]],.03,8);
    if(winter)crest(g,[[-x+.12,y+.02,b*z],[x-.12,y+.02,b*z]],.034,.28)
  }
  for(let i=0;i<8;i++)pipe(g,scarlet,[[-.91+i*.26,y,-z],[-.91+i*.26,y,z]],.021,6);
  // Wall bars on the far end lead up to them.
  for(let i=0;i<5;i++){
    pipe(g,scarlet,[[x,.32+i*.32,-z],[x,.32+i*.32,z]],.022,6);
    if(winter&&i%2)crest(g,[[x,.335+i*.32,-z+.1],[x,.335+i*.32,z-.1]],.022,.22)
  }
}

// ---- Roofed things ------------------------------------------------------
// A gable roof of wavy metal, ridge along x. Under snow the waves are not drawn.
function roof(g,c,below,L,reach,eave,ridge,winter){
  const tilt=Math.atan2(ridge-eave,reach),slope=hypot(ridge-eave,reach),cols=Math.round(L/.26)*2,courses=Math.round(slope/.3);
  for(const a of [0,PI]){
    const q=group(g,0,ridge,0,a);q.rotation.order='YXZ';q.rotation.x=tilt;
    brick(q,below,0,-.035,slope/2,L,.045,slope,.012);
    if(winter)brick(q,c,0,-.003,slope/2+.01,L+.02,.03,slope+.02,.01);
    // Verge boards hide the steps of the sheet at the gables.
    else for(const x of [-1,1])brick(q,c,x*L/2,-.005,slope/2+.01,.045,.115,slope+.03,.012);
    if(winter){
      for(let i=0;i<L/.36-1;i++)icicle(q,-L/2+.25+i*.36+.05*sin(i*4),-.03,slope-.01,.08+.09*abs(sin(i*2.3+a)),.018).rotation.x=-tilt;
      continue
    }
    const pos=[],idx=[],rows=courses*2;
    for(let j=0;j<rows;j++)for(let i=0;i<=cols;i++){
      const s=((j>>1)+(j&1))/courses*slope+(j&1?.012:-.004);
      pos.push((i/cols-.5)*(L+.02),(j&1?.034:.006)+(i&1?.0:.026),s)
    }
    for(let j=0;j<rows-1;j++)for(let i=0;i<cols;i++){const k=j*(cols+1)+i;idx.push(k,k+cols+1,k+1,k+1,k+cols+1,k+cols+2)}
    // The front edge folds down, or the sheet would look like paper.
    const last=(rows-1)*(cols+1),base=pos.length/3;
    for(let i=0;i<=cols;i++)pos.push((i/cols-.5)*(L+.02),-.05,slope+.008);
    for(let i=0;i<cols;i++)idx.push(last+i,base+i,last+i+1,last+i+1,base+i,base+i+1);
    add(q,c,shell(pos,idx))
  }
  if(winter)blanket(g,L-.03,reach*.985,eave+.02,ridge+.015,.15);
  else pipe(g,c,[[-L/2+.02,ridge+.005,0],[L/2-.02,ridge+.005,0]],.062,8,0,CAP)
}
const slate=0x4a505e,planks=[0x7a5340,0x6d4936,0x87604b];
// The bicycle shed: slats with dark gaps, painted boards towards the yard,
// a glass door in the northern gable.
function shed(g,p,winter){
  const X=.98,Z=1.46,H=1.94,rnd=seed(33),dark=0x33292a,boards=[[.5,.54],[-.6,.58]];
  box(g,dark,0,H/2,0,X*2-.05,H,Z*2-.05);
  const row=(q,a,b)=>{
    const n=Math.round((b-a)/.128),w=(b-a)/n;
    for(let i=0;i<n;i++)box(q,planks[Math.floor(rnd()*3)],a+w*(i+.5),H/2+.01,0,w*.7,H-.03,.024)
  };
  for(const s of [-1,1]){
    // Local x of the yard side runs towards -z.
    const q=group(g,s*X,0,0,s*PI/2),cuts=s>0?boards.map(([z,w])=>[-z-w/2,-z+w/2]).sort((a,b)=>a[0]-b[0]):[];
    let from=-Z+.05;for(const [a,b] of cuts){row(q,from,a);from=b}row(q,from,Z-.05);
    for(const y of [.35,1.6])box(q,planks[1],0,y,-.022,Z*2-.04,.09,.03);
    const e=group(g,0,0,s*Z,s>0?0:PI);
    if(s>0)row(e,-X+.05,X-.05);else{row(e,-X+.05,-.32);row(e,.56,X-.05)}
    for(const x of [-1,1])brick(g,planks[1],x*X,H/2,s*Z,.1,H,.1,.014);
    // Open truss of the gable
    slab(g,dark,[[-1.02,H],[1.02,H],[0,2.48]],.03,0,0,s*(Z-.03));
    beam(g,slate,[-1.06,H+.02,s*(Z+.02)],[1.06,H+.02,s*(Z+.02)],.07,.05);
    for(const x of [-1,1]){beam(g,slate,[x*1.08,H+.02,s*(Z+.03)],[0,2.5,s*(Z+.03)],.07,.05);pipe(g,slate,[[x*.5,H,s*(Z+.02)],[0,2.36,s*(Z+.02)]],.018,4)}
    if(winter)for(let i=0;i<3;i++)mound(g,s*(X+.04),-1+i*1.0,.3,.16,8)
  }
  // Door
  const d=group(g,-.12,0,-Z-.005,PI),steelGrey=0x9ca3ae;
  box(d,0x51606d,0,.95,.005,.84,1.8,.02);
  for(const x of [-.42,0,.42])brick(d,steelGrey,x,.95,.02,.045,1.84,.04,.01);
  for(const y of [.05,1.0,1.85])brick(d,steelGrey,0,y,.02,.86,.045,.036,.01);
  pipe(d,tyre,[[.05,.92,.045],[.05,1.12,.045]],.012,5,0,CAP);
  // Wheels wait behind the glass.
  for(const [x,c] of [[-.2,0xd77a92],[.21,0x7fb6d8]]){hoop(d,tyre,x,.3,.016,.15,.016,14,4,'z');pipe(d,c,[[x-.06,.3,.02],[x-.02,.62,.02],[x+.1,.68,.02]],.013,4);pipe(d,tyre,[[x-.09,.7,.02],[x+.04,.75,.02]],.013,4)}
  // White boards. The fan of rays is what everybody remembers.
  for(const [z,w] of boards)brick(g,0xf4f5f1,X+.012,H/2+.005,z,.035,H-.05,w,.01);
  const paint=(z,c,pts)=>wing(g,c,pts,.008,X+.032,0,z);
  const rays=[[0x2b8f62,-1,-.5],[0x2f78c4,-.46,.02],[0xe4633c,.06,.52],[0xb63a4a,.56,1]];
  for(const [c,a,b] of rays){
    const f=v=>-v*.27;
    paint(-.6,c,[[f(a),1.89],[f(b),1.89],[f(b)*.36,1.28],[f(b)*.3-.02,.86],[f(a)*.3-.02,.86],[f(a)*.36,1.28]]);
    // The same ribbons run up from the corner of the other board.
    const u=(a+1)*.12,v=(b+1)*.12;
    paint(.5,c,[[-.25,.1+u],[-.25,.1+v],[-.02-v*.3,.36+v],[.25,.86+v],[.25,.86+u],[-.02-u*.3,.36+u]])
  }
  for(const s of [-1,1])hoop(g,tyre,X+.034,1.35,.5+s*.13,.085,.01,14,3,'x');
  pipe(g,tyre,[[X+.034,1.35,.37],[X+.034,1.36,.49],[X+.034,1.52,.57],[X+.034,1.5,.43],[X+.034,1.36,.49]],.01,3);
  pipe(g,tyre,[[X+.034,1.35,.63],[X+.034,1.58,.56],[X+.034,1.59,.61]],.01,3);pipe(g,tyre,[[X+.034,1.53,.4],[X+.034,1.53,.46]],.013,3);
  roof(group(g,0,0,0,PI/2),slate,iron,3.4,1.2,1.93,2.58,winter)
}

// A table under a green gable. Two posts carry the roof on their braces, so
// nothing stands where the pets walk.
function gazebo(g,p,winter){
  const c=[0x65493b,0x594034,0x725445],eave=2.42,ridge=3.12,t=.68;
  for(const x of [-1,1]){
    brick(g,c[0],x*t,1.52,0,.13,3.04,.13,.022);
    brick(g,c[1],x*t,eave+.02,0,.1,.13,2.7,.02);
    for(const z of [-1,1]){
      beam(g,c[2],[x*t,1.72,z*.05],[x*t,eave,z*.82],.08,.08,.016);
      beam(g,c[1],[x*t,eave+.08,z*1.3],[x*t,ridge-.06,0],.07,.08,.014);
      // Kid-size benches on the same posts
      brick(g,c[2],x*t*.86,.2,z*.33,.09,.4,.09,.014)
    }
    beam(g,c[2],[x*(t+.03),2.42,0],[x*1.24,2.96,0],.07,.07,.014);
    brick(g,c[1],x*t*.86,.34,0,.08,.08,.8,.014)
  }
  for(const z of [-1,1]){brick(g,c[0],0,eave+.08,z*1.18,3.0,.1,.09,.018);brick(g,c[z>0?0:2],0,.425,z*.355,1.48,.05,.17,.014)}
  brick(g,c[0],0,ridge-.1,0,3.0,.11,.09,.018);
  for(let i=0;i<3;i++)brick(g,c[(i+1)%3],0,.725,(i-1)*.155,1.48,.05,.146,.014);
  brick(g,c[1],0,.64,0,1.36,.09,.06,.014);
  roof(g,0x426a56,c[2],3.2,1.5,eave,ridge,winter);
  if(winter){cap(g,.02,.748,0,1.3,.4,.1,16);for(const z of [-1,1]){cap(g,0,.448,z*.36,1.36,.15,.07,14)}for(const x of [-1,1])mound(g,x*.6,0,.18,.12)}
  else{
    // Draughts painted on the table
    tile(g,cream,[[-.17,-.17],[.17,-.17],[.17,.17],[-.17,.17]],.008,-.2,.752,0);
    for(let i=0;i<4;i++)for(let k=0;k<4;k++)if((i+k)%2)add(g,0x5a3a32,new T.PlaneGeometry(.075,.075),-.2+(i-1.5)*.075,.757,(k-1.5)*.075).rotation.x=-PI/2;
    for(const [x,z,q] of [[-.31,-.11,cream],[-.16,.04,cream],[-.24,.11,red],[-.09,-.04,red]])stack(g,q,x,.757,z,[[.026,0],[.026,.014]],8,circle,.018)
  }
}

// ---- Street furniture ---------------------------------------------------
// Flat steel, brown boards: the same bench stands along every path.
function bench(g,p,winter,i){
  const L=max(p.w,p.d),rnd=seed(40+i),frame=0xa89d91,wood=[0x8f5a43,0x82503b,0x9b664d];
  for(const s of [-1,1]){
    const x=s*(L/2-.03);
    // Front leg, seat, back leg and the leaning back of one bent strip
    wing(g,frame,[[.2,0],[.25,0],[.25,.455],[-.13,.44],[-.235,.905],[-.265,.89],[-.18,.42],[-.265,0],[-.215,0],[-.13,.4],[.2,.415]],.055,x,0,0);
    for(let k=0;k<4;k++)bolt(g,x-s*.05,.55+k*.095,-.143-k*.024,0,.2,1,.01)
  }
  brick(g,frame,0,.895,-.246,L-.02,.03,.04,.008);
  for(let k=0;k<3;k++)brick(g,wood[Math.floor(rnd()*3)],0,.458,.19-k*.115,L-.1,.045,.103,.012);
  for(let k=0;k<4;k++)brick(g,wood[Math.floor(rnd()*3)],0,.55+k*.095,-.165-k*.0215,L-.1,.084,.032,.01).rotation.x=-.22;
  if(winter){
    // Somebody has already brushed a place to sit.
    if(i===1){cap(g,-L*.3,.476,.06,L*.38,.36,.09,14);cap(g,L*.38,.476,.06,L*.2,.36,.06,10)}
    else cap(g,.01,.476,.065,L*.96,.38,.1,14);
    crest(g,[[-L/2+.05,.905,-.24],[L/2-.05,.905,-.24]],.036,.24);
    mound(g,L/2-.17,0,.2,.08,8)
  }
}
function bin(g,p,winter){
  const c=0xa89d91,wood=[0x8f5a43,0x82503b,0x9b664d];
  stack(g,iron,0,0,0,[[.13,0],[.12,.04]],8);
  stack(g,tyre,0,.05,0,[[.12,0],[.158,.59],[.15,.61],[.12,.42]],9);
  for(let k=0;k<9;k++){const q=group(g,0,0,0,k*tau/9);box(q,wood[k%3],0,.36,.168,.1,.5,.024)}
  for(const y of [.16,.58])hoop(g,c,0,y,0,.184,.015,9,3);
  for(const s of [-1,1])pipe(g,c,[[s*.165,.5,0],[s*.165,.76,0]],.013,5);
  stack(g,c,0,.745,0,[[.2,0],[.2,.025],[.13,.075],[.05,.095]],14);
  if(winter){mound(g,0,0,.205,.1,9);stack(g,white,0,.77,0,[[.19,0],[.205,.03],[.15,.1],[.07,.13]],10)}
}
// A grey pole with a big white ball, as on every photograph of the yard.
const bulb=3.5;
function lamp(g,p,winter){
  const c=0x9aa2ad;
  stack(g,c,0,0,0,[[.09,0],[.09,.02],[.074,.03],[.074,.86],[.05,.93]],10);
  pipe(g,c,[[0,.9,0],[0,bulb-.24,0]],u=>.046-.01*u,8);
  box(g,iron,0,.5,.068,.06,.26,.02);bolt(g,0,.58,.079,0,0,1,.009);
  stack(g,tyre,0,bulb-.27,0,[[.05,0],[.06,.02],[.1,.07],[.11,.1]],10);
  blob(g,winter?0xffefc8:0xfdfdfb,0,bulb,0,.2,.2,.2,14,8);
  if(winter){stack(g,white,0,bulb+.1,0,[[.165,0],[.175,.03],[.13,.105],[.06,.14]],9);mound(g,0,0,.2,.14,8)}
}

// ---- Signs --------------------------------------------------------------
// One small atlas: the round sign, its caption and a paw.
function signs(){
  return texture(512,512,(k,W,H)=>{
    k.fillStyle='#fffaf0';k.fillRect(0,0,W,H);
    const dot=(x,y,r,q=r,a=0)=>{k.beginPath();k.ellipse(x,y,r,q,a,0,7);k.fill()};
    k.lineCap=k.lineJoin='round';
    // Red ring; the bar passes behind the dog, who does not look upset.
    k.strokeStyle='#e5443f';k.lineWidth=34;k.beginPath();k.arc(176,176,153,0,7);k.stroke();
    k.lineWidth=26;k.globalAlpha=.9;k.beginPath();k.moveTo(72,72);k.lineTo(280,280);k.stroke();k.globalAlpha=1;
    k.strokeStyle=k.fillStyle='#fffaf0';
    const dog=grow=>{
      const s=(w,...p)=>{k.lineWidth=w+grow;k.beginPath();k.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)k.lineTo(p[i],p[i+1]);k.stroke()};
      const o=(x,y,r,q=r,a=0)=>dot(x,y,r+grow/2,q+grow/2,a);
      s(44,128,186,214,184);s(17,118,196,112,252);s(17,140,200,146,252);s(17,204,200,200,252);s(17,226,192,232,252);
      o(112,250,14,11);o(146,250,14,11);o(200,250,14,11);o(233,250,14,11);
      s(10,112,176,92,140);o(88,132,17);s(28,218,178,228,138);
      o(230,122,27,25);o(230,96,27,20);s(17,244,128,270,133);o(212,134,13,24,.15)
    };
    dog(16);k.strokeStyle=k.fillStyle='#4b4d5c';dog(0);
    k.fillStyle='#fffaf0';dot(240,118,5);k.fillStyle='#262836';dot(277,130,6);
    k.strokeStyle='#fffaf0';k.lineWidth=3;k.beginPath();k.arc(256,133,10,.2,1.5);k.stroke();
    k.fillStyle='#6b6e80';dot(212,136,10,20,.15);
    // Caption
    k.fillStyle='#e5443f';k.fillRect(0,360,352,72);k.fillStyle='#fffaf0';k.fillRect(6,366,340,60);
    k.fillStyle='#4a3a3c';k.font='900 36px Nunito,"Arial Rounded MT Bold",Arial,sans-serif';k.textAlign='center';k.textBaseline='middle';
    k.fillText('С собаками нельзя',176,398,326);
    // Paw
    k.fillStyle='#3f9d4c';k.fillRect(360,0,152,232);k.fillStyle='#fffaf0';
    dot(436,142,35,29);dot(415,152,16);dot(457,152,16);
    for(const [x,y,a] of [[393,106,-.5],[421,84,-.15],[452,84,.15],[480,106,.5]])dot(x,y,14,19,a);
  })
}
const patch=(geo,x0,y0,x1,y1)=>{
  const uv=geo.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,(x0+(x1-x0)*uv.getX(i))/512,1-(y1+(y0-y1)*uv.getY(i))/512);return geo
};
function nodogs(g,p,winter,labels){
  const a=group(g,0,0,0,-PI/4),y=1.09,r=.2;
  pipe(a,steel,[[0,0,0],[0,1.2,0]],.024,8);foot(a,0,0,.06);
  const d=stack(a,red,0,y,-.03,[[r*.95,0],[r,.012],[r,.048],[r*.95,.06]],24,circle,.06);d.rotation.x=PI/2;
  brick(a,red,0,.79,0,.4,.1,.058,.01);
  for(const s of [0,PI]){
    const q=group(a,0,0,0,s);
    labels.push([patch(new T.CircleGeometry(r*.965,28),6,6,346,346),q,0,y,.0325],[patch(new T.PlaneGeometry(.392,.092),0,360,352,432),q,0,.79,.0305])
  }
  if(winter){crest(a,arc(6,2.35,.8,t=>[r*cos(t),y+r*sin(t),0]),.03,.2);cap(a,0,.836,0,.38,.05,.03,10);mound(a,0,0,.15,.09)}
}
function bags(g,p,winter,labels){
  const a=group(g,0,0,0,PI/2),c=0x43a653;
  pipe(a,0x2f7d42,[[0,0,0],[0,1.16,0]],.03,8);foot(a,0,0,.07,0x2f7d42);
  brick(a,c,0,.88,0,.25,.34,.14,.03);brick(a,0x37914a,0,1.06,0,.27,.045,.16,.016);
  // A fresh bag peeks out of the slot.
  for(const s of [-1,1]){
    box(a,0x2a6b3a,0,.745,s*.071,.13,.028,.012);
    slab(a,0xe9f7e4,[[-.045,.07],[.045,.07],[.05,-.02],[.02,-.05],[0,-.03],[-.02,-.052],[-.05,-.02]],.01,.0,.675,s*.079);
    const q=group(a,0,0,0,s<0?PI:0);labels.push([patch(new T.PlaneGeometry(.17,.21),366,40,506,213),q,0,.895,.0725])
  }
  // Bone finial
  for(const s of [-1,1])for(const k of [-1,1])blob(a,cream,s*.055,1.2+k*.018,0,.028,.026,.022,8,5);
  brick(a,cream,0,1.2,0,.11,.036,.03,.01);
  if(winter){cap(a,0,1.08,0,.27,.17,.06,10);cap(a,0,1.225,0,.15,.05,.03,8);mound(a,0,0,.16,.1)}
}

// ---- Fences and hoops ---------------------------------------------------
// The court is a green cage, 3.2 m tall. Its mesh is one textured sheet.
const cage=0x1f8f55;
function fences(g,winter,sheets){
  const {x0,x1,z1,gate,fence:h}=court,z0=site.z0+.05,lintel=2.3;
  const rail=(c,a,b,y,r)=>pipe(g,c,[[a[0],y,a[1]],[b[0],y,b[1]]],r,4);
  // The back rail stands on the border of the yard, where the pets stop.
  for(const [a,b] of [[[x0,z0],[x0,z1]],[[x1,z0],[x1,z1]],[[x0,z0],[x1,z0]],[[x0,z1],[gate.x0,z1]],[[gate.x1,z1],[x1,z1]]]){
    const l=hypot(b[0]-a[0],b[1]-a[1]),n=max(1,Math.round(l/2.3));
    for(let i=0;i<=n;i++){
      const x=a[0]+(b[0]-a[0])*i/n,z=a[1]+(b[1]-a[1])*i/n;
      brick(g,cage,x,h/2+.02,z,.075,h+.04,.075,.014);
      if(winter){tuft(g,x,h+.035,z,.07,.06);if(i%3===1)mound(g,x,z,.2,.1,7)}
    }
    rail(cage,a,b,h-.04,.028);rail(cage,a,b,.12,.024);sheets.push([a,b,.12,h-.04]);
    if(winter)crest(g,[[a[0],h-.025,a[1]],[b[0],h-.025,b[1]]],.034,1.1)
  }
  // The way in is a plain opening with mesh above it.
  const a=[gate.x0,z1],b=[gate.x1,z1];
  for(const x of [gate.x0,gate.x1]){brick(g,cage,x,h/2+.03,z1,.1,h+.06,.1,.018);foot(g,x,z1,.11,cage);if(winter)mound(g,x,z1,.2,.13)}
  rail(cage,a,b,lintel,.034);rail(cage,a,b,h-.04,.028);sheets.push([a,b,lintel,h-.04]);
  if(winter){crest(g,[[gate.x0,lintel+.015,z1],[gate.x1,lintel+.015,z1]],.036,.35);crest(g,[[gate.x0,h-.025,z1],[gate.x1,h-.025,z1]],.034,.75)}

  // Low hoops along the eastern path only mark the edge; the hill is the view.
  const c=0x4f9a6e,x=barrier.x,H=.46,ends=[site.z0+.05,barrier.z0,barrier.z1,site.z1-.04];
  // One hoop is missing: there one runs up the hill.
  for(const [a,b] of [[ends[0],opening.z0],[opening.z1,ends[1]],[ends[2],ends[3]]]){
    const n=Math.round((b-a)/2),d=(b-a)/n;
    for(let i=0;i<n;i++){
      const z=a+d*i+.03,w=d-.06;
      pipe(g,c,[[x,0,z],[x,H,z],[x,H,z+w],[x,0,z+w]],.022,4,.13);
      if(winter&&i%2)crest(g,[[x,H+.015,z+.16],[x,H+.015,z+w-.16]],.03,.4)
    }
    rail(c,[x,a+.05],[x,b-.05],.2,.013)
  }
  // The drive leaves the yard here. The striped arm stands up: come through!
  for(const z of [ends[1],ends[2]]){
    pipe(g,iron,[[x,0,z],[x,.86,z]],.05,8);stack(g,cream,x,.86,z,[[.06,-.02],[.06,.02],[.03,.05]],8);if(winter)cap(g,x,.9,z,.13,.13,.06,8)
  }
  const m=9,s=(ends[2]-ends[1]-.1)/m,lean=.13,arm=k=>[x,.74+k*Math.cos(lean),ends[1]+.02-k*sin(lean)];
  for(let i=0;i<m;i++)pipe(g,i%2?0xfaf6ee:red,[arm(s*i),arm(s*(i+1))],.036,6);
  brick(g,iron,...arm(-.16),.13,.26,.16,.02);blob(g,0xffc93c,...arm(s*m+.03),.055,.055,.055,8,6);
  if(winter)cap(g,x,arm(s*m)[1]+.07,arm(s*m)[2],.1,.1,.05,8)
}
function basket(g,h,winter){
  const a=group(g,h.x,0,h.z,h.dir*PI/2),y=2.35;
  // The neck leans over the court, so the post itself stays out of the game.
  pipe(a,cage,[[0,0,0],[0,2.2,0],[0,2.62,.5]],.075,8,.35);foot(a,0,0,.12);
  stack(a,orange,0,.12,0,[[.105,0],[.11,.04],[.11,1.1],[.105,1.14],[.08,1.15]],10);
  pipe(a,cage,[[0,1.95,.03],[0,y+.02,.52]],.032,6);
  slab(a,0xfffaf0,[[-.62,0],[.62,0],[.66,.05],[.66,.78],[.62,.83],[-.62,.83],[-.66,.78],[-.66,.05]],.04,0,y-.12,.55,.012);
  const frame=(w,h0,h1,r,c)=>pipe(a,c,[[0,h0,.576],[w,h0,.576],[w,h1,.576],[-w,h1,.576],[-w,h0,.576],[0,h0,.576]],r,4);
  frame(.63,y-.09,y+.68,.017,red);frame(.23,y+.06,y+.4,.013,red);
  brick(a,red,0,y,.6,.14,.09,.07,.016);hoop(a,orange,0,y,.84,.215,.017,18,6);
  // Net
  const rows=[[.205,0],[.175,-.11],[.145,-.22],[.13,-.33]],n=10,at=(i,k)=>{const t=(k+(i%2)/2)*tau/n;return [cos(t)*rows[i][0],y-.012+rows[i][1],.84+sin(t)*rows[i][0]]};
  for(let i=0;i<3;i++)for(let k=0;k<n;k++){pipe(a,cream,[at(i,k),at(i+1,k)],.0055,3);pipe(a,cream,[at(i,k),at(i+1,(k+(i%2?1:n-1))%n)],.0055,3)}
  if(winter){cap(a,0,y+.7,.55,1.3,.07,.07,14);mound(a,0,0,.26,.17,10);crest(a,arc(8,-.4,PI+.4,t=>[cos(t)*.215,y+.008,.84+sin(t)*.215]),.02,.2);
    for(let i=0;i<5;i++)icicle(a,-.5+i*.24,y-.12,.55,.07+.05*abs(sin(i*2)))}
}

// Diamonds are drawn into an alpha map: far away they melt into a soft haze.
function meshSheet(list){
  const pos=[],nor=[],uv=[],idx=[];
  for(const [a,b,y0,y1] of list){
    const l=hypot(b[0]-a[0],b[1]-a[1]),nx=(b[1]-a[1])/l,nz=(a[0]-b[0])/l,i=pos.length/3;
    pos.push(a[0],y0,a[1],b[0],y0,b[1],a[0],y1,a[1],b[0],y1,b[1]);
    for(let k=4;k--;)nor.push(nx,0,nz);
    uv.push(0,y0/.36,l/.36,y0/.36,0,y1/.36,l/.36,y1/.36);idx.push(i,i+1,i+2,i+1,i+3,i+2)
  }
  const map=texture(128,128,(k,W)=>{
    k.fillStyle='#000';k.fillRect(0,0,W,W);k.strokeStyle='#fff';k.lineWidth=4;
    for(let i=-4;i<=8;i++)for(const s of [-1,1]){k.beginPath();k.moveTo(i*32-s*8,-8);k.lineTo(i*32+s*(W+8),W+8);k.stroke()}
  });
  map.wrapS=map.wrapT=T.RepeatWrapping;map.colorSpace=T.NoColorSpace;map.anisotropy=8;
  const geo=shell(pos,idx,nor);geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  const m=new T.Mesh(geo,new T.MeshLambertMaterial({color:0x3fa56c,alphaMap:map,transparent:true,depthWrite:false,side:T.DoubleSide}));
  m.material.forceSinglePass=true;m.name='chain-link';return m
}
function labelMesh(root,list){
  const pos=[],nor=[],uv=[],idx=[],v=new T.Vector3(),q=new T.Matrix4(),n3=new T.Matrix3();
  root.updateWorldMatrix(true,true);
  for(const [geo,parent,x,y,z] of list){
    const base=pos.length/3,a=geo.attributes;q.makeTranslation(x,y,z).premultiply(parent.matrixWorld);n3.getNormalMatrix(q);
    for(let i=0;i<a.position.count;i++){
      v.fromBufferAttribute(a.position,i).applyMatrix4(q);pos.push(v.x,v.y,v.z);
      v.fromBufferAttribute(a.normal,i).applyMatrix3(n3).normalize();nor.push(v.x,v.y,v.z);uv.push(a.uv.getX(i),a.uv.getY(i))
    }
    for(let i=0;i<geo.index.count;i++)idx.push(base+geo.index.array[i])
  }
  const geo=shell(pos,idx,nor);geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  const m=new T.Mesh(geo,new T.MeshLambertMaterial({map:signs()}));m.receiveShadow=true;m.name='signs';return m
}

// Warm winter light: a halo that faces the camera and a pool on the snow.
// Both live in one mesh, `corner.z` tells them apart.
function glowMesh(points){
  const pos=[],corner=[],idx=[];
  for(const [x,y,z] of points)for(const flat of [0,1]){
    const i=pos.length/3;
    for(const [a,b] of [[-1,-1],[1,-1],[-1,1],[1,1]]){pos.push(x,flat?.034:y,z);corner.push(a,b,flat)}
    flat?idx.push(i,i+2,i+1,i+1,i+2,i+3):idx.push(i,i+1,i+2,i+1,i+3,i+2)
  }
  const geo=shell(pos,idx,pos.map(()=>0));geo.setAttribute('corner',new T.Float32BufferAttribute(corner,3));
  const mat=new T.ShaderMaterial({
    uniforms:T.UniformsUtils.merge([T.UniformsLib.fog,{glow:{value:new T.Color(0xffc263)},core:{value:new T.Color(0xfff6d8)},power:{value:1}}]),
    vertexShader:`attribute vec3 corner;varying vec3 vCorner;
#include <fog_pars_vertex>
void main(){
  vCorner=corner;
  vec4 mvPosition=modelViewMatrix*vec4(position+vec3(corner.x,0.,corner.y)*2.3*corner.z,1.);
  // Step in front of the ball along the line of sight, or the halo slips off it.
  mvPosition.xyz*=1.-(1.-corner.z)*.3/length(mvPosition.xyz);
  mvPosition.xy+=corner.xy*.95*(1.-corner.z);
  gl_Position=projectionMatrix*mvPosition;
  #include <fog_vertex>
}`,
    fragmentShader:`uniform vec3 glow;uniform vec3 core;uniform float power;varying vec3 vCorner;
#include <common>
#include <fog_pars_fragment>
void main(){
  float d=max(0.,1.-length(vCorner.xy));
  float halo=d*d*(.35+.65*d),heart=smoothstep(.78,.95,d);
  float a=mix(halo*.85+heart*.6,d*d*(3.-2.*d)*.42,vCorner.z)*power;
  gl_FragColor=vec4(mix(glow,core,mix(heart,.45,vCorner.z)),min(1.,a));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
}`,transparent:true,depthWrite:false,fog:true});
  const m=new T.Mesh(geo,mat);m.frustumCulled=false;m.renderOrder=4;m.name='lamp-glow';return m
}

const models={sandbox,playhouse,tower,picket,gazebo,rocker,swing,carousel,seesaw,bars,ladder,bench,bin,shed,lamp,nodogs,bags};

export function makeFurniture(season){
  const winter=season==='winter',root=new T.Group(),still=new T.Group();
  root.name='furniture';root.add(still);
  const labels=[],sheets=[],lights=[],count={};
  let swingAt=null,carouselAt=null,seesawAt=null;
  for(const p of props){
    const i=count[p.kind]=(count[p.kind]||0)+1;
    if(p.kind==='carousel'){carouselAt=p;continue}
    if(p.kind==='swing')swingAt=p;if(p.kind==='seesaw')seesawAt=p;
    const g=group(still,p.x,0,p.z,p.ry||0);
    models[p.kind](g,p,winter,p.kind==='nodogs'||p.kind==='bags'?labels:i);
    if(p.kind==='lamp')lights.push([p.x,bulb,p.z])
  }
  // The lamps of the hill stand in hill.js, but they glow together with these.
  for(const p of hillside)if(p.kind==='lamp')lights.push([p.x,bulb,p.z]);
  fences(still,winter,sheets);
  for(const h of hoops)basket(still,h,winter);
  const signsMesh=labelMesh(root,labels);
  const batch=bake(still);
  root.add(signsMesh,meshSheet(sheets));
  // The two moving toys. The seat hangs below its pivot, where the batch
  // material would paint it dark, so it gets a copy without that shading.
  const seat=group(root,swingAt.x-.82,2.02,swingAt.z),ride=group(root,carouselAt.x,0,carouselAt.z);
  hangingSeat(seat,0,1.5,lime,false,winter);bake(seat,batch.material.clone());
  carousel(ride,carouselAt,winter);bake(ride);
  const beam=group(root,seesawAt.x,.32,seesawAt.z);plank(beam,winter);bake(beam,batch.material.clone());beam.rotation.z=.165;
  let glow=null;
  if(winter)root.add(glow=glowMesh(lights));
  paints.clear();
  return {root,update(dt,t,see){
    if(see)beam.rotation.z=see.tilt;
    // Gusts: the seat never quite stops, the carousel turns back and forth.
    seat.rotation.x=.13*sin(t*1.9)*(.62+.38*sin(t*.33));seat.rotation.z=.012*sin(t*1.3);
    ride.rotation.y=.42*sin(t*.17)+.12*sin(t*.41+1);
    if(glow)glow.material.uniforms.power.value=1+.035*sin(t*2.3)+.02*sin(t*7.1)
  }}
}
// The street side (street.js) is made of the same shapes and has the same benches.
export {add,shell,brick,pipe,slab,stack,blob,foot,cap,mound,tuft,crest,icicle,ring,arc,CAP,bench,bin,lamp,bags,glowMesh};
