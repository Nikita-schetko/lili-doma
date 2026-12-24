// What the nooks of nooks-a.js share: things of the flat that somebody carries about, and a
// spring. A piece of the furniture is baked into its room; kit.loose() gives a matrix for it,
// and here that matrix is made from where the thing stands in the flat just now.

// `at`: {x,y,z,turn} where it stands at rest, in the coordinates of its room; `boxes`: [[lo,hi]] what
// belongs to it. set(matrix) puts its foot there, in the world; rest() puts it back.
export function carried(kit,id,at,boxes){
  const T=kit.T,all=boxes.map(([lo,hi])=>kit.loose(id,lo,hi)),decor=kit.decor(id);decor.updateWorldMatrix(true,false);
  const world=decor.matrixWorld.clone(),inside=world.clone().invert(),home=new T.Matrix4().makeRotationY(at.turn||0).setPosition(at.x,at.y||0,at.z);
  const stand=world.clone().multiply(home),back=home.clone().invert(),m=new T.Matrix4();
  return {
    // Its place at rest, as a matrix of the world.
    stand,
    set(w){m.copy(inside).multiply(w).multiply(back);for(const q of all)q.copy(m)},
    rest(){for(const q of all)q.identity()}
  }
}
// A place between two places: the way is a line, the turn the short way round.
export function between(T){
  const p=new T.Vector3(),q=new T.Quaternion(),s=new T.Vector3(),p1=new T.Vector3(),q1=new T.Quaternion(),s1=new T.Vector3();
  return (out,a,b,k,up=0)=>{a.decompose(p,q,s);b.decompose(p1,q1,s1);p.lerp(p1,k);p.y+=up;q.slerp(q1,k);s.lerp(s1,k);return out.compose(p,q,s)}
}
// Follows `to`, a little too far, and comes to rest.
export function spring(stiff=220,damp=14){
  const s={x:0,v:0,step(to,dt){for(let n=dt>.02?2:1,h=dt/n;n--;){s.v+=((to-s.x)*stiff-s.v*damp)*h;s.x+=s.v*h}return s.x},still:()=>Math.abs(s.x)<4e-4&&Math.abs(s.v)<.01,zero(){s.x=s.v=0}};return s
}
// From a place in the flat to what `lay` in yard/antics.js wants, seen from the spot of whoever moves.
export const to=(q,o,x,z)=>{const s=Math.sin(q.heading),c=Math.cos(q.heading),dx=x-q.x,dz=z-q.z;o.f+=dx*s+dz*c;o.side+=dx*c-dz*s};
// Turned by `a` about the line that runs through the flat along z, on top of a pose with this yaw (in
// the flat), pitch and roll: written back as the three angles `lay` knows.
export function rolled(q,o,a,yaw,pitch,roll){
  const {sin,cos,asin,atan2}=Math,sy=sin(yaw),cy=cos(yaw),sx=sin(pitch),cx=cos(pitch),sz=sin(roll),cz=cos(roll),c=cos(a),s=sin(a);
  const m11=cy*cz+sy*sx*sz,m12=-cy*sz+sy*sx*cz,m13=sy*cx,m21=cx*sz,m22=cx*cz,m23=-sx,m31=-sy*cz+cy*sx*sz,m33=cy*cx;
  const n11=c*m11-s*m21,n13=c*m13-s*m23,n21=s*m11+c*m21,n22=s*m12+c*m22,n23=s*m13+c*m23;
  o.pitch=asin(Math.max(-1,Math.min(1,-n23)));
  if(Math.abs(n23)<.99999){o.yaw=atan2(n13,m33)-q.heading;o.roll=atan2(n21,n22)}else{o.yaw=atan2(-m31,n11)-q.heading;o.roll=0}
}
// Turns the tail, which grows along its own y, to (x,y,z) of the flat, whatever the body under it
// does; it bends down from there, like one that hangs over an edge.
// Nobody else ever turns a tail about y: without a model all of them forget it again.
const tails={};
export function point(m,x,y,z,k){
  if(!m){for(const n in tails)tails[n].at.rotation.y=0;return}
  let t=tails[m.root.uuid];
  if(!t){const at=m.root.getObjectByName('Tail');if(!at)return;const v=()=>m.root.position.clone();t=tails[m.root.uuid]={at,to:at.quaternion.clone(),q:at.quaternion.clone(),X:v(),Y:v(),Z:v(),basis:m.root.matrixWorld.clone()}}
  t.at.rotation.y=0;t.at.parent.updateWorldMatrix(true,false);t.Y.set(x,y,z).normalize();t.Z.set(0,1,0).addScaledVector(t.Y,-t.Y.y).normalize();t.X.crossVectors(t.Y,t.Z);
  t.to.setFromRotationMatrix(t.basis.makeBasis(t.X,t.Y,t.Z)).premultiply(t.at.parent.getWorldQuaternion(t.q).invert());t.at.quaternion.slerp(t.to,k)
}
// A soft thing of nx by nz points that is bent anew in every frame. fill(put) writes the places, put(i,x,y,z);
// the light on it follows by itself.
export function sheet(T,nx,nz,material){
  const n=nx*nz,pos=new Float32Array(n*3),nor=new Float32Array(n*3),uv=new Float32Array(n*2),index=[];
  for(let j=0;j<nz-1;j++)for(let i=0;i<nx-1;i++){const a=j*nx+i,b=a+1,c=a+nx,d=c+1;index.push(a,c,b,b,c,d)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('normal',new T.BufferAttribute(nor,3));g.setAttribute('uv',new T.BufferAttribute(uv,2));g.setIndex(index);
  const mesh=new T.Mesh(g,material);mesh.frustumCulled=false;mesh.visible=false;mesh.receiveShadow=true;
  const max=Math.max,min=Math.min;
  function light(){
    for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){
      const a=(j*nx+max(0,i-1))*3,b=(j*nx+min(nx-1,i+1))*3,c=(max(0,j-1)*nx+i)*3,d=(min(nz-1,j+1)*nx+i)*3,o=(j*nx+i)*3;
      const ux=pos[b]-pos[a],uy=pos[b+1]-pos[a+1],uz=pos[b+2]-pos[a+2],vx=pos[d]-pos[c],vy=pos[d+1]-pos[c+1],vz=pos[d+2]-pos[c+2];
      const X=vy*uz-vz*uy,Y=vz*ux-vx*uz,Z=vx*uy-vy*ux,l=Math.sqrt(X*X+Y*Y+Z*Z)||1;nor[o]=X/l;nor[o+1]=Y/l;nor[o+2]=Z/l
    }
    g.attributes.position.needsUpdate=true;g.attributes.normal.needsUpdate=true
  }
  return {mesh,pos,uv,nx,nz,light,geometry:g}
}
// A turn (yaw, pitch, roll, in the order `lay` has them) as nine plain numbers, row by row.
export function turns(yaw,pitch,roll,m=[]){
  const {sin,cos}=Math,sy=sin(yaw),cy=cos(yaw),sx=sin(pitch),cx=cos(pitch),sz=sin(roll),cz=cos(roll);
  m[0]=cy*cz+sy*sx*sz;m[1]=sy*sx*cz-cy*sz;m[2]=sy*cx;m[3]=cx*sz;m[4]=cx*cz;m[5]=-sx;m[6]=cy*sx*sz-sy*cz;m[7]=sy*sz+cy*sx*cz;m[8]=cy*cx;return m
}
const F=[],G=[],near=(a,b,k)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*k;
// `frame`: {x,y,z,turn} the thing in the flat and how it leans, {yaw,pitch,roll}; `p`: where he is in it, {x,y,z}
// and his own yaw, pitch and roll there. Blended by k with what the film has made of him so far.
export function laid(q,o,frame,p,k){
  if(!(k>0))return;
  const c=o.f,s=o.side,y=o.y,m=(i,j)=>F[i]*G[j]+F[i+1]*G[j+3]+F[i+2]*G[j+6];turns(frame.turn,frame.pitch||0,frame.roll||0,F);turns(p.yaw,p.pitch||0,p.roll||0,G);
  o.f=o.side=0;to(q,o,frame.x+F[0]*p.x+F[1]*p.y+F[2]*p.z,frame.z+F[6]*p.x+F[7]*p.y+F[8]*p.z);
  o.f=c+(o.f-c)*k;o.side=s+(o.side-s)*k;o.y=y+((frame.y||0)+F[3]*p.x+F[4]*p.y+F[5]*p.z-y)*k;
  o.yaw=near(o.yaw,Math.atan2(m(0,2),m(6,2))-q.heading,k);o.pitch=near(o.pitch,Math.asin(Math.max(-1,Math.min(1,-m(3,2)))),k);o.roll=near(o.roll,Math.atan2(m(3,0),m(3,1)),k)
}
