import * as T from 'three';
import {sculpt} from '../items.js';
import {heightAt} from '../terrain.js';

// The shapes of the snowball games and the one mesh they are written into: whatever is to be seen
// in a frame is stamped into it anew, soft things first, so all of it is one draw call and none at
// all while there is nothing. No frame allocates anything. Used by snow-parts.js and battle-parts.js.
const {PI,sin,cos,abs,min,max,hypot,pow}=Math,tau=PI*2;
export const clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x,mix=(a,b,k)=>a+(b-a)*k,smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
export const spring=x=>x<=0?0:1-Math.exp(-6.5*x)*cos(11*x);
export const rgb=c=>new T.Color(c);
export const colors=[rgb(0xf04a3e),rgb(0x2f7ff0)],pales=[rgb(0xff9a86),rgb(0x8fc0ff)];

// `snow`: its shade comes from the light side of the yard and not from its own colours.
export function pack(m,snow=0){const g=m.merge(),a=g.attributes;return {n:a.position.count,p:a.position.array,q:a.normal.array,c:a.color.array,i:g.index.array,snow}}
export function rough(g,f){const p=g.attributes.position,v=new T.Vector3();for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);f(v,i);p.setXYZ(i,v.x,v.y,v.z)}g.computeVertexNormals();return g}
// The seam of a sphere: both rims share their normals.
export function seamless(g,row){
  const n=g.attributes.normal,p=g.attributes.position,step=row+1;
  for(let i=0;i+row<n.count;i+=step){const x=n.getX(i)+n.getX(i+row),y=n.getY(i)+n.getY(i+row),z=n.getZ(i)+n.getZ(i+row),l=hypot(x,y,z)||1;n.setXYZ(i,x/l,y/l,z/l);n.setXYZ(i+row,x/l,y/l,z/l)}
  for(let i=0;i<n.count;i++)if(hypot(p.getX(i),p.getZ(i))<1e-3)n.setXYZ(i,0,p.getY(i)>0?1:-1,0);return g
}

// ---- Shapes
export function globe(w,h,much=.03,snow=1){
  const m=sculpt();m.add(seamless(rough(new T.SphereGeometry(1,w,h),v=>v.multiplyScalar(1+much*(sin(v.x*3.1+1)*cos(v.z*3.7)+.7*sin(v.y*4.3+v.x*2)+.5*sin(v.z*6.1+2)*sin(v.x*5.3+v.y*3)))),w),0xffffff,(p,n,c)=>{if(much)c.lerp(rgb(0xbcd6f6),clamp((1-p.length())/much*.42))},snow?0:.12);return pack(m,snow)
}
export function carrot(){
  const m=sculpt(),line=[[0,-.01],[.034,0],[.031,.05],[.022,.11],[.013,.17],[.005,.215],[0,.222]].map(p=>new T.Vector2(p[0],p[1]));
  m.add(new T.LatheGeometry(line,7).rotateX(PI/2),0xff8420,(p,n,c)=>c.offsetHSL(.012*sin(p.z*150),0,-.05*(sin(p.z*150)>.35?1:0)),.16);return pack(m)
}
export function stick(){
  const m=sculpt(),arm=(a,b,r0,r1)=>{const A=new T.Vector3(...a),d=new T.Vector3(...b).sub(A),l=d.length();m.add(new T.CylinderGeometry(r1,r0,l,5,1,true).translate(0,l/2,0).applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d.normalize())).translate(A.x,A.y,A.z),0x7a5236,(p,n,c)=>c.lerp(rgb(0xb98a5e),clamp(n.y*.5+.2)),.25)};
  arm([0,-.06,0],[.01,.38,0],.024,.018);arm([.01,.37,0],[-.07,.52,.02],.016,.008);arm([.01,.37,0],[.02,.55,.01],.016,.008);arm([.01,.36,0],[.10,.48,0],.015,.008);return pack(m)
}
export function coal(){const m=sculpt();m.add(new T.SphereGeometry(1,5,3),0x35323c,(p,n,c)=>c.lerp(rgb(0x6d6a7c),clamp(n.y*.7)),.12);return pack(m)}
// A bucket upside down, white where the colour of the team comes.
export function bucket(n=14){
  const m=sculpt(),line=[[.158,0],[.168,.013],[.150,.03],[.137,.12],[.116,.21],[0,.212]].map(p=>new T.Vector2(p[0],p[1]));
  m.add(new T.LatheGeometry(line,n),0xffffff,(p,q,c)=>{if(p.y>.08&&p.y<.13)c.set(0xffe9a8);else if(p.y<.02)c.multiplyScalar(.82)},.16);
  if(n>8)m.add(new T.TorusGeometry(.172,.008,4,10,PI).rotateX(PI*.32).translate(0,.022,0),0xfff2d4,null,.15);return pack(m)
}
// In summer it is water that flies, so what grows is a flower: a sunflower in a pot, with sunglasses of course.
// The pot is white where the colour of the team comes.
export function plantPot(n=14){
  const m=sculpt(),line=[[0,0],[.19,.004],[.205,.03],[.265,.27],[.30,.275],[.305,.345],[.262,.35],[.25,.315]].map(p=>new T.Vector2(p[0],p[1]));
  m.add(new T.LatheGeometry(line,n),0xffffff,(p,q,c)=>{if(p.y>.27)c.multiplyScalar(.90);else if(p.y>.12&&p.y<.17)c.set(0xffe9a8)},.16);
  return pack(m)
}
// The earth in it has a colour of its own.
export function soil(n=12){const m=sculpt();m.add(new T.CircleGeometry(.258,n).rotateX(-PI/2),0x80583c,null,0);return pack(m)}
// One metre high, it is stretched as it grows. A little bent, so that it does not look like a pole.
export function stalk(){const m=sculpt();m.add(rough(new T.CylinderGeometry(.027,.040,1,7,6,true).translate(0,.5,0),v=>{v.x+=.030*sin(v.y*PI)}),0x55a83e,(p,n,c)=>c.lerp(rgb(0x9ad65c),clamp(n.x*.5+.25)),.1);return pack(m)}
// From its own stem outwards along x, the middle of it hangs through.
export function leaf(){
  const m=sculpt(),g=new T.SphereGeometry(1,10,5).scale(.23,.020,.105).translate(.23,0,0);
  m.add(rough(g,v=>{const u=v.x/.46;v.z*=1.25-.75*u;v.y+=.10*sin(u*PI*.9)-.05*u}),0x5fb845,(p,n,c)=>{c.lerp(rgb(0xa6e067),clamp(n.y*.45));if(abs(p.z)<.012)c.set(0xc6ec8e)},.05);return pack(m)
}
// The petals round the face, and behind them the green the bud was made of.
export function petals(n=15,row=6){
  const m=sculpt();
  for(let k=0;k<2;k++)for(let i=0;i<n;i++){const a=(i+k*.5)/n*tau;m.add(rough(new T.SphereGeometry(1,row,4).scale(.150,.056,.018).translate(.315-.02*k,0,0),v=>{v.y*=1.15-.9*abs(v.x-.29)/.2*.5;v.z+=.9*(v.x-.2)*(v.x-.2)-.016*k}).rotateZ(a),k?0xffb01f:0xffcf33,(p,q,c)=>{const l=hypot(p.x,p.y);c.lerp(rgb(0xff8f1a),clamp((.30-l)*5))},.05)}
  m.add(new T.ConeGeometry(.22,.13,n).rotateX(-PI/2).translate(0,0,-.07),0x57aa40,null,.1);return pack(m)
}
// A round face, warm brown with a darker rim of seeds.
export function flowerFace(n=20){
  const m=sculpt(),line=[[.222,-.01],[.205,.022],[.182,.040],[.176,.043],[.10,.066],[0,.075]].map(p=>new T.Vector2(p[0],p[1]));
  m.add(new T.LatheGeometry(line,n).rotateX(PI/2),0xe9ab58,(p,q,c)=>{const l=hypot(p.x,p.y);if(l>.18)c.set(0x7d4a24);else c.lerp(rgb(0xffd08a),clamp(.35+p.y*4))},.06);return pack(m)
}
export function bud(){const m=sculpt();m.add(rough(new T.SphereGeometry(1,10,7).scale(.125,.155,.125),v=>{v.multiplyScalar(1+.06*cos(Math.atan2(v.z,v.x)*5))}),0x62b346,(p,n,c)=>{if(p.y>.075)c.set(0xffcf33);else c.lerp(rgb(0xa6e067),clamp(n.y*.4+.1))},.12);return pack(m)}
export function shades(){
  const m=sculpt();for(const s of [-1,1]){m.add(new T.SphereGeometry(1,9,6).scale(.074,.060,.022).translate(s*.082,0,.0),0x28304a,(p,n,c)=>c.lerp(rgb(0x7fc4e8),clamp(p.y*9+p.x*s*2-.1)*.75),.1);m.add(new T.BoxGeometry(.012,.018,.16).translate(s*.155,.012,-.075),0xff5d8f,null,.1)}
  m.add(new T.BoxGeometry(.05,.018,.02).translate(0,.012,.012),0xff5d8f,null,.1);return pack(m)
}
// A scarf round a neck, its two ends blow behind. White: the team gives the colour.
export function scarf(){
  const m=sculpt(),stripe=(p,n,c)=>{if(sin((p.x-p.z)*46)>.72)c.multiplyScalar(.80)};
  m.add(rough(new T.TorusGeometry(1,.30,6,14).rotateX(PI/2).scale(1,.92,1),v=>{v.y+=.10*sin(Math.atan2(v.z,v.x)*3)}),0xffffff,stripe,.2);return pack(m)
}
export function tail(){
  const m=sculpt();m.add(new T.BoxGeometry(.075,.26,.020,1,3,1).translate(0,-.13,0),0xffffff,(p,n,c)=>{if(p.y<-.2)c.multiplyScalar(.82);else if(sin(p.y*70)>.6)c.multiplyScalar(.88)},.12);return pack(m)
}
// A little flag on a stick, the cloth white for the colour of the team.
export function flag(){
  const m=sculpt();m.add(new T.CylinderGeometry(.009,.011,.50,5,1,true).translate(0,.25,0),0xf2e2c4,null,.2);m.add(new T.SphereGeometry(.018,6,4).translate(0,.505,0),0xffd34d,null,.15);
  const g=new T.BufferGeometry(),pos=[],idx=[],N=5;for(let i=0;i<=N;i++){const u=i/N,w=.105*(1-.9*u);for(const s of [-1,1])pos.push(.012+.26*u,.385+s*w,.018*sin(u*5.2))}for(let i=0;i<N;i++){const a=i*2;idx.push(a,a+2,a+1,a+1,a+2,a+3,a,a+1,a+2,a+1,a+3,a+2)}
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();for(let i=0;i<g.attributes.normal.count;i++)g.attributes.normal.setXYZ(i,0,.25,1);m.add(g,0xffffff,(p,n,c)=>c.multiplyScalar(.93+.07*sin(p.x*24)),0);return pack(m)
}
export function drop(){const m=sculpt();m.add(new T.SphereGeometry(1,5,3),0xffffff,(p,n,c)=>c.lerp(rgb(0x4fb4f2),clamp(.55-n.y*.6)),0);return pack(m)}
// A knotted balloon.
export function balloon(w=10,h=7){
  const m=sculpt(),g=new T.SphereGeometry(1,w,h),p=g.attributes.position;for(let i=0;i<p.count;i++){const y=p.getY(i),k=1-.2*smooth((y-.1)/.9);p.setXYZ(i,p.getX(i)*k,y*(y>0?1.12:.95),p.getZ(i)*k)}g.computeVertexNormals();
  m.add(g,0xffffff,(q,n,c)=>{c.multiplyScalar(mix(.82,1,clamp(n.y*.5+.6)));if(n.y>.55&&n.x<-.1&&n.x>-.6&&n.z>.05)c.set(0xffffff)},.05);m.add(new T.ConeGeometry(.2,.26,6,1,true).translate(0,1.2,0),0xffffff,(q,n,c)=>c.multiplyScalar(.75),.1);return pack(m)
}

// ---- The mesh
export function makeBatch(name,points,triangles,order=3.6){
  const V=points,I=triangles*3,P=new Float32Array(V*3),N=new Float32Array(V*3),C=new Uint8Array(V*4),X=new Uint16Array(I),g=new T.BufferGeometry(),spans=[];
  const attribute=(key,a,n,norm)=>{const q=new T.BufferAttribute(a,n,norm);q.setUsage(T.DynamicDrawUsage);q.span={start:0,count:0};key?g.setAttribute(key,q):g.setIndex(q);spans.push(q)};
  attribute('position',P,3);attribute('normal',N,3);attribute('color',C,4,true);attribute('',X,1);g.setDrawRange(0,0);
  // The alpha comes with the colours, so shade, rings and snow are one draw.
  const mat=new T.MeshLambertMaterial({vertexColors:true,transparent:true}),mesh=new T.Mesh(g,mat);
  mesh.name=name;mesh.frustumCulled=false;mesh.castShadow=mesh.receiveShadow=false;mesh.renderOrder=order;mesh.visible=false;
  let v=0,ii=0,lost=0;const white=rgb(0xffffff);
  function stamp(m,M,tone=white,alpha=1,glow=0){
    const n=m.n,J=m.i;if(alpha<.03)return;if(v+n>V||ii+J.length>I){lost++;return}
    const W=M.elements,a=W[0],d=W[1],h=W[2],b=W[4],e=W[5],j=W[6],c=W[8],f=W[9],k=W[10],x=W[12],y=W[13],z=W[14],p=m.p,q=m.q,s=m.c,snow=m.snow;
    // Cofactors keep the normals right on things that are squashed.
    const A=e*k-j*f,B=j*c-b*k,D=b*f-e*c,E=f*h-d*k,F=a*k-h*c,H=d*c-a*f,K=d*j-h*e,L=h*b-a*j,Q=a*e-d*b;
    for(let i=0,o=v*3,r=v*4,u=0;i<n;i++,o+=3,r+=4,u+=3){
      const p0=p[u],p1=p[u+1],p2=p[u+2],q0=q[u],q1=q[u+1],q2=q[u+2];
      P[o]=a*p0+b*p1+c*p2+x;P[o+1]=d*p0+e*p1+f*p2+y;P[o+2]=h*p0+j*p1+k*p2+z;
      let nx=A*q0+E*q1+K*q2,ny=B*q0+F*q1+L*q2,nz=D*q0+H*q1+Q*q2;const l=1/(hypot(nx,ny,nz)||1);nx*=l;ny*=l;nz*=l;N[o]=nx;N[o+1]=ny;N[o+2]=nz;
      let t0=s[u]*tone.r,t1=s[u+1]*tone.g,t2=s[u+2]*tone.b;
      // The sun stands behind the house on the left: below and behind it is blue.
      if(snow){const w=min(.95,clamp(.40-.42*ny+.17*nx+.12*nz)*.86*snow);t0*=1-.34*w;t1*=1-.19*w;t2*=1-.035*w}
      if(glow){const w=pow(max(0,ny*.82-nx*.42+nz*.38),14)*255*glow;t0=min(255,t0+w);t1=min(255,t1+w);t2=min(255,t2+w)}
      C[r]=t0;C[r+1]=t1;C[r+2]=t2;C[r+3]=255*alpha
    }
    for(let i=0;i<J.length;i++)X[ii++]=J[i]+v;v+=n
  }
  function dot(x,y,z,c,a){const o=v*3,r=v*4;P[o]=x;P[o+1]=y;P[o+2]=z;N[o]=0;N[o+1]=1;N[o+2]=0;C[r]=c.r*255;C[r+1]=c.g*255;C[r+2]=c.b*255;C[r+3]=clamp(a)*255;return v++}
  // Flat on the ground, wherever that is.
  const low=(x,z,up)=>heightAt(x,z)+.018+up;
  function disc(x,z,r,c,a,rim=0,up=.012,n=16){
    if(a<.02||v+n+1>V||ii+n*3>I)return;const o=dot(x,low(x,z,up),z,c,a);for(let i=0;i<n;i++){const X1=x+cos(i/n*tau)*r,Z=z+sin(i/n*tau)*r;dot(X1,low(X1,Z,up),Z,c,a*rim)}
    for(let i=0;i<n;i++){X[ii++]=o;X[ii++]=o+1+(i+1)%n;X[ii++]=o+1+i}
  }
  // A band from r0 to r1, with soft edges. `from`, `to`: only a piece of it, in turns.
  function ring(x,z,r0,r1,c,a,up=.016,n=26,from=0,to=1){
    if(a<.02||v+4*n+4>V||ii+n*18>I)return;const e=min(.028,(r1-r0)*.3),o=v,rows=[[r0-e,0],[r0+e,a],[r1-e,a],[r1+e,0]];
    for(let i=0;i<=n;i++){const q=(from+(to-from)*i/n)*tau,s=sin(q),k=cos(q);for(const [r,l] of rows){const X1=x+s*r,Z=z+k*r;dot(X1,low(X1,Z,up),Z,c,l)}}
    for(let i=0;i<n;i++)for(let j=0;j<3;j++){const p=o+i*4+j;X[ii++]=p;X[ii++]=p+1;X[ii++]=p+4;X[ii++]=p+4;X[ii++]=p+1;X[ii++]=p+5}
  }
  // A strip on the ground from a to b.
  function strip(x0,z0,x1,z1,w,c,a,up=.014){
    if(a<.02||v+6>V||ii+24>I)return;const l=hypot(x1-x0,z1-z0)||1,nx=(z1-z0)/l*w/2,nz=-(x1-x0)/l*w/2,o=v;
    for(const [x,z] of [[x0,z0],[x1,z1]])for(const [s,k] of [[-1,0],[0,1],[1,0]]){const X1=x+nx*s,Z=z+nz*s;dot(X1,low(X1,Z,up),Z,c,a*k)}
    for(const [a1,b1,c1] of [[0,1,3],[3,1,4],[1,2,4],[4,2,5]]){X[ii++]=o+a1;X[ii++]=o+b1;X[ii++]=o+c1;X[ii++]=o+a1;X[ii++]=o+c1;X[ii++]=o+b1}
  }
  // Turned to the eye: a round spot in the air.
  let rx=1,ry=0,rz=0,ux=0,uy=1,uz=0;
  function eye(camera){const e=camera.matrixWorld.elements;rx=e[0];ry=e[1];rz=e[2];ux=e[4];uy=e[5];uz=e[6]}
  function spot(x,y,z,r,c,a,rim=1,n=9){
    if(a<.02||v+n+1>V||ii+n*3>I)return;const o=dot(x,y,z,c,a);for(let i=0;i<n;i++){const p=cos(i/n*tau)*r,q=sin(i/n*tau)*r;dot(x+rx*p+ux*q,y+ry*p+uy*q,z+rz*p+uz*q,c,a*rim)}
    for(let i=0;i<n;i++){X[ii++]=o;X[ii++]=o+1+i;X[ii++]=o+1+(i+1)%n}
  }
  const M=new T.Matrix4(),E=new T.Euler(0,0,0,'YXZ'),Q=new T.Quaternion(),S3=new T.Vector3(),O3=new T.Vector3();
  const place=(x,y,z,ry1=0,rx1=0,rz1=0,sx=1,sy=sx,sz=sx,out=M)=>out.compose(O3.set(x,y,z),Q.setFromEuler(E.set(rx1,ry1,rz1)),S3.set(sx,sy,sz));
  const cost=()=>({draws:+(ii>0),triangles:ii/3,points:v,lost});mesh.userData.cost=cost;
  return {mesh,stamp,disc,ring,strip,spot,eye,place,M,get empty(){return !ii},
    begin(){v=ii=0},
    end(){mesh.visible=ii>0;g.setDrawRange(0,ii);if(ii)for(let k=0;k<4;k++){const q=spans[k];q.span.count=k===3?ii:v*q.itemSize;q.clearUpdateRanges();q.updateRanges.push(q.span);q.needsUpdate=true}},
    // `lost`: shapes there was no room for, ever.
    cost,dispose(){g.dispose();mat.dispose()}}
}
