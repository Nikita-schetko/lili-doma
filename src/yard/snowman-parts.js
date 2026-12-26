import * as T from 'three';
import {seed} from '../kit.js';
import {sculpt} from './items.js';
import {floorY,paving} from './layout.js';
import {man,full,park,face,family,held,toss,flight} from './snowman.js';

// What one sees and hears of snowman.js: two balls and their tracks, the snowman with his
// face, whatever goes from hand to hand and from mouth to mouth, his family and the bird.
// Everything is written into one mesh, soft things first: one draw, also at rest. A frame
// never allocates.
const {PI,sin,cos,min,max,abs,sqrt,hypot,exp,atan2,floor}=Math,tau=PI*2;
const clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x;
const mix=(a,b,k)=>a+(b-a)*k;
const smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
const go=(t,a,b)=>smooth((t-a)/(b-a));
const spring=x=>x<=0?0:1-exp(-6.5*x)*cos(11*x);
const rgb=c=>new T.Color(c);
const R=(()=>{const r=seed(911);return Float32Array.from({length:256},()=>r())})(),rnd=i=>R[i&255];

// ---- Shapes. `snow` ones get their blue shade from the light side of the yard, not from
// their own, so that a rolling ball does not carry its shadow round with it.
function pack(m,snow=false){const g=m.merge(),a=g.attributes;return {n:a.position.count,p:a.position.array,q:a.normal.array,c:a.color.array,i:g.index.array,snow}}
function rough(g,f){
  const p=g.attributes.position,v=new T.Vector3();
  for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);f(v);p.setXYZ(i,v.x,v.y,v.z)}
  g.computeVertexNormals();return g
}
// The seam of a sphere or a lathe: both rims share their normals. The poles as well.
function seamless(g,row,step=row+1){
  const n=g.attributes.normal,p=g.attributes.position;
  for(let i=0;i+row<n.count;i+=step){const x=n.getX(i)+n.getX(i+row),y=n.getY(i)+n.getY(i+row),z=n.getZ(i)+n.getZ(i+row),l=hypot(x,y,z)||1;n.setXYZ(i,x/l,y/l,z/l);n.setXYZ(i+row,x/l,y/l,z/l)}
  for(let i=0;i<n.count;i++)if(hypot(p.getX(i),p.getZ(i))<1e-3&&step===row+1)n.setXYZ(i,0,p.getY(i)>0?1:-1,0);
  return g
}
const lathe=(line,n)=>seamless(new T.LatheGeometry(line.map(p=>new T.Vector2(p[0],p[1])),n),n*line.length,1);
function globe(w,h,much,k=1,litter=0){
  const m=sculpt();
  m.add(seamless(rough(new T.SphereGeometry(1,w,h),v=>{
    const q=1+much*(sin(v.x*3.1*k+1)*cos(v.z*3.7*k)+.7*sin(v.y*4.3*k+v.x*2)+.5*sin(v.z*6.1*k+2)*sin(v.x*5.3*k+v.y*3));v.multiplyScalar(q)
  }),w),0xffffff,(p,n,c)=>{
    // Hollows are blue, and here and there a bit of last year's leaf has come along.
    const l=p.length();c.lerp(rgb(0xbcd6f6),clamp((1-l)/much*.42))
  },0);
  // A leaf of last autumn or two have come along: one sees by them that it rolls.
  for(let i=0;i<litter;i++){
    const a=2.75+i*.88,y=.72*sin(i*2.3+.4),q=Math.sqrt(1-y*y),d=new T.Vector3(cos(a)*q,y,sin(a)*q),s=.075+.02*rnd(i),leaf=new T.CircleGeometry(s,4,.6).scale(.62,1.25,1).rotateZ(i*1.7);
    leaf.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,0,1),d)).translate(d.x*1.012,d.y*1.012,d.z*1.012);m.add(leaf,i%3?0xb98a5a:0x9d7046,(p,n,c)=>c.offsetHSL(0,0,.05*sin(p.x*60)),0)
  }
  return pack(m,true)
}
// A twig along Y, one unit long, with two or three fingers.
function twig(){
  const m=sculpt(),stick=(a,b,r0,r1)=>{
    const d=new T.Vector3().subVectors(b,a),l=d.length(),g=new T.CylinderGeometry(r1,r0,l,5,1,true).translate(0,l/2,0);
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d.normalize())).translate(a.x,a.y,a.z);
    m.add(g,0x7a5236,(p,n,c)=>c.lerp(rgb(0xb98a5e),clamp(n.y*.5+.2)),.25)
  },V=(x,y,z)=>new T.Vector3(x,y,z);
  stick(V(0,-.1,0),V(.02,.5,0),.036,.028);stick(V(.02,.48,0),V(-.02,.8,.02),.028,.02);
  stick(V(-.02,.78,.02),V(-.13,1.03,.05),.02,.012);stick(V(-.01,.74,.01),V(.13,.98,0),.019,.011);stick(V(-.02,.78,.02),V(.015,1.06,.03),.018,.011);stick(V(.015,.45,0),V(.16,.62,.03),.017,.01);
  return pack(m)
}
function mitten(){
  const m=sculpt(),red=0xe8453c;
  m.add(new T.SphereGeometry(1,8,5).scale(.105,.15,.075).translate(0,.15,0),red,(p,n,c)=>c.offsetHSL(0,0,.05*sin(p.y*90)),.2);
  m.add(new T.SphereGeometry(1,5,4).scale(.042,.082,.045).rotateZ(-.7).translate(.1,.13,0),red,null,.2);
  m.add(new T.CylinderGeometry(.075,.082,.075,8,1,true).translate(0,0,0),0xfff4e2,(p,n,c)=>c.offsetHSL(0,0,-.04*(sin(atan2(p.x,p.z)*8)>0?1:0)),.15);
  return pack(m)
}
function pail(){
  const m=sculpt(),red=0xe8483b;
  // Upside down: the wide rim below.
  m.add(lathe([[.158,0],[.166,.013],[.149,.03],[.1385,.092],[.138,.094],[.1345,.118],[.134,.12],[.116,.21]],16),red,(p,n,c)=>{if(p.y<.02)c.set(0xc93329);else if(p.y>.093&&p.y<.119)c.set(0xffd467)},.16);
  // The handle leans against its front.
  m.add(new T.TorusGeometry(.171,.008,4,10,PI).rotateX(PI*.32).translate(0,.022,0),0xfff2d4,null,.15);
  for(const s of [-1,1])m.add(new T.SphereGeometry(.016,5,3).translate(s*.168,.024,0),0xfff2d4,null,.15);
  // And there is snow on its top.
  m.add(new T.SphereGeometry(1,10,2,0,tau,0,PI/2).scale(.125,.045,.125).translate(0,.206,0),0xffffff,(p,n,c)=>c.lerp(rgb(0xb4d2f7),clamp(.42-n.y*.5)*.75),.05);
  return pack(m)
}
function cap(){
  const m=sculpt(),teal=0x24a69a,cream=0xfff1d8;
  m.add(lathe([[.176,-.012],[.192,.005],[.19,.05],[.172,.06],[.1665,.098],[.166,.1],[.147,.148],[.146,.15],[.11,.19],[.055,.215],[.001,.22]],13),teal,(p,n,c)=>{
    if(p.y<.056)c.set(cream).offsetHSL(0,0,-.045*(sin(atan2(p.x,p.z)*20)>0?1:0));else{if(p.y>.099&&p.y<.149)c.set(0xffc94d);c.offsetHSL(0,0,-.05*(sin(atan2(p.x,p.z)*10+.4)>0?1:0))}},.16);
  return pack(m)
}
function pompom(){
  const m=sculpt();m.add(rough(new T.SphereGeometry(.068,8,6),v=>v.multiplyScalar(1+.1*sin(v.x*90)*sin(v.y*80+1)*sin(v.z*85))),0xff7a59,(p,n,c)=>c.lerp(rgb(0xffb08f),clamp(n.y*.6)),.18);
  return pack(m)
}
// A carrot along Z, its thick end at zero. `from`…`to` is the piece that is wanted, 0…1.
const root=(u,crook)=>.036*(1-.82*u)*(1+.1*sin(u*19))+.004*crook*sin(u*9);
function carrot(from,to,crook=0,leaves=true){
  const m=sculpt(),N=4,S=8,L=.235,line=[[.0008,from*L]];
  for(let i=0;i<=N;i++){const u=mix(from,to,i/N);line.push([to>=1&&i===N?.0045:max(.004,root(u,crook)),u*L])}
  if(to>=1)line.push([.0008,L*1.012]);else line.push([.0008,to*L]);
  const orange=0xff8420;
  // Lathe turns round Y: laid down along Z, thick end first.
  const g=lathe(line,S).rotateX(PI/2);
  m.add(g,orange,(p,n,c)=>{const u=p.z/L;c.offsetHSL(.012*sin(u*31),0,-.045*(sin(u*31)>.35?1:0));if(to<1&&p.z>to*L-.002&&abs(n.z)>.4||from>0&&p.z<from*L+.002&&abs(n.z)>.4)c.set(0xffc27a)},.16);
  if(crook)m.add(lathe([[.0008,0],[.021,.004],[.018,.05],[.011,.1],[.004,.142]],6).rotateX(PI/2).rotateY(.42).translate(.012,-.004,L*.32),orange,(p,n,c)=>c.offsetHSL(.01*sin(p.z*190),0,-.03*(sin(p.z*190)>.3?1:0)),.16);
  if(leaves&&from===0)for(let i=0;i<4;i++){
    const a=i*2.4,w=i?.55:0;m.add(new T.ConeGeometry(.012,.085,4,1,true).translate(0,.05,0).rotateX(-PI/2+.0).rotateY(w*sin(a)*.8).rotateX(w*cos(a)*.8),i%2?0x57b23c:0x2f8f3c,(p,n,c)=>c.lerp(rgb(0xa6dc5b),clamp(-p.z*8-.2)),.12)
  }
  return pack(m)
}
// A cone of the spruce along Z. Its tip is in the snow: from in front one looks at a rosette.
function spruceCone(){
  const m=sculpt(),pos=[],col=[],idx=[],rows=6,n=6,L=.16,wide=u=>.05*Math.pow(max(0,1-Math.pow(abs(u*2-.85)/1.18,2.6)),.55)+.004;
  m.add(new T.SphereGeometry(1,6,4).scale(.036,.036,.078).translate(0,0,.076),0x7d4f2f,null,.1);
  for(let j=0;j<rows;j++)for(let i=0;i<n;i++){
    const u=j/rows*.93+.02,a=(i+j*.5)/n*tau,h=tau/n,o=pos.length/3;
    for(const [b,k,d,c] of [[-.5,.75,0,0],[.5,.75,0,0],[-.36,1.13,.15,1],[.36,1.13,.15,1],[0,1.2,.2,2]]){const v=min(1,u+d),w=max(.005,wide(max(.02,v-.03))*k);pos.push(cos(a+b*h)*w,sin(a+b*h)*w,v*L);col.push(c)}
    idx.push(o,o+1,o+2,o+1,o+3,o+2,o+2,o+3,o+4)
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();
  let i=0;const lip=rgb(0xe0b07a),deep=rgb(0x5d3a25);
  m.add(g,0xa9713f,(p,q,c)=>{const k=col[i++];c.lerp(k?lip:deep,k===2?.95:k?.55:.7)},.14);
  const p=pack(m);for(let i=0;i<p.p.length;i+=3){p.p[i]*=-1;p.p[i+2]=L-p.p[i+2];p.q[i]*=-1;p.q[i+2]*=-1}
  return p
}
// `n` round, `h` high. A big one is an eye: half of it is in the snow anyway.
function pebble(n,h,half){
  const m=sculpt();m.add(half?new T.SphereGeometry(1,n,h,0,tau,0,PI/2).rotateX(PI/2):rough(new T.SphereGeometry(1,n,h),v=>v.multiplyScalar(1+.04*sin(v.x*4+1)*cos(v.y*5))),0x35323c,(p,n,c)=>c.lerp(rgb(0x6d6a7c),clamp(n.y*.7)),.12);return pack(m)
}
function glint(){const m=sculpt();m.add(new T.SphereGeometry(1,7,2,0,tau,0,PI/2).rotateX(PI/2),0xffffff,null,0);return pack(m)}
// Two buttons from two different coats.
function button(color,rim){
  const m=sculpt();
  m.add(new T.CylinderGeometry(.9,1,.42,12,1,true).rotateX(PI/2),color,(p,n,c)=>{if(hypot(p.x,p.y)>.85)c.lerp(rgb(rim),n.z>.5?.0:.6)},.12);
  m.add(new T.CircleGeometry(.92,8).translate(0,0,.2),color,null,0);m.add(new T.TorusGeometry(.8,.13,3,12).translate(0,0,.21),rim,null,.12);
  for(const [x,y] of [[-.24,.24],[.24,.24],[-.24,-.24],[.24,-.24]])m.add(new T.CircleGeometry(.13,5).translate(x,y,.225),0x2d2430,null,0);
  return pack(m)
}
function brow(){const m=sculpt();m.add(new T.CylinderGeometry(.16,.1,2,4,1,true).rotateZ(PI/2),0x5a3d2a,null,.15);return pack(m)}
// Snow pressed into the joint between the two balls, thumb by thumb.
function weld(){
  const m=sculpt(),g=rough(new T.TorusGeometry(.205,.055,5,16),v=>{const a=atan2(v.y,v.x),k=1+.035*sin(a*5+1)+.03*sin(a*8);v.x*=k;v.y*=k;v.z*=.78+.22*sin(a*3)}).rotateX(PI/2),q=g.attributes.normal,p=g.attributes.position;
  // Round normals of its own: the seam is not to be seen.
  for(let i=0;i<q.count;i++){const a=atan2(p.getZ(i),p.getX(i)),d=hypot(p.getX(i),p.getZ(i))-.205,y=p.getY(i),l=hypot(d,y)||1;q.setXYZ(i,cos(a)*d/l,y/l,sin(a)*d/l)}
  m.add(g,0xffffff,(p,n,c)=>c.lerp(rgb(0xc6dcf8),clamp(.1-n.y*.4)),0);return pack(m)
}
// What the wind has blown round his feet. It ends in nothing: the rim is clear.
function drift(){
  const n=16,rows=[[.62,.18,1],[.78,.12,1],[.95,.07,.85],[1.2,.035,.4],[1.6,.024,0]],pos=[],nor=[],col=[],idx=[];
  rows.forEach(([r,h,a],j)=>{for(let i=0;i<n;i++){
    const b=i/n*tau,w=1+.09*sin(b*3+1)+.06*sin(b*5+.4),k=j?w:1;pos.push(cos(b)*r*k,h*(.8+.35*sin(b*2+2)),sin(b)*r*k);nor.push(cos(b)*.35*(j<3?1:.2),1,sin(b)*.35*(j<3?1:.2));
    // Blue where the ball stands in it.
    const s=j===0?.8:j===1?.5:j===2?.3:.18;col.push(mix(255,168,s),mix(255,200,s),mix(255,243,s),a*255);
    if(j){const p=(j-1)*n+i,q=(j-1)*n+(i+1)%n,u=j*n+i,v=j*n+(i+1)%n;idx.push(p,q,u,q,v,u)}
  }});
  return {n:pos.length/3,p:pos,q:nor,c:col,i:idx,alpha:true}
}
// A bullfinch: every Russian winter picture has one.
function finch(){
  const m=sculpt(),red=0xf0564a,black=rgb(0x2a2a33);
  m.add(rough(new T.SphereGeometry(1,8,5),v=>{v.x*=.05;v.y*=.052;v.z*=.068;if(v.z<0)v.y+=v.z*.12;v.y+=.052}),red,(p,n,c)=>{if(p.y>.058-.35*p.z&&n.z<.75)c.set(0x8c94a8);if(p.z<-.045)c.set(0xfafafa)},.16);
  m.add(new T.SphereGeometry(.034,7,5).translate(0,.105,.042),red,(p,n,c)=>{if(n.y>-.1||n.z>.72)c.copy(black)},.12);
  m.add(new T.ConeGeometry(.012,.024,4,1,true).rotateX(PI/2).translate(0,.1,.082),0x3a3a44,null,.1);
  for(const s of [-1,1]){m.add(new T.SphereGeometry(.0065,4,2).translate(s*.0265,.114,.062),0xffffff,null,0);m.add(new T.SphereGeometry(1,5,3).scale(.012,.026,.05).rotateX(-.35).translate(s*.046,.058,-.018),0x5f6679,(p,n,c)=>{if(p.z<-.03)c.copy(black);else if(p.z<-.012)c.set(0xf4f4f8)},.12)}
  m.add(new T.BoxGeometry(.03,.007,.07).rotateX(.25).translate(0,.032,-.085),0x23232c,null,.1);
  return pack(m)
}

// ---- The family, each of a few balls: place, size. The first ones grow first.
const pup=[[0,.13,-.02,.165,.135,.185],[0,.29,.045,.115,.15,.12],[0,.475,.085,.112,.108,.112],[0,.6,.06,.092,.075,.088],[0,.445,.19,.052,.044,.075],[-.125,.42,.06,.046,.1,.058],[.125,.42,.06,.046,.1,.058],[0,.33,-.2,.062,.07,.062]];
const puss=[[0,.115,-.02,.16,.12,.205],[0,.22,.13,.118,.105,.105],[.13,.075,-.1,.055,.05,.15]];
const ears=[[-.066,.325,.125],[.066,.325,.125]];
// Eyes on both sides and a nose in the middle: x, y, z, size.
const faces={lili:[[-.045,.5,.183,.0155],[.045,.5,.183,.0155],[0,.462,.262,.019]],puss:[[-.047,.245,.217,.0155],[.047,.245,.217,.0155],[0,.212,.234,.013]]};

export function makeSnowmanParts({season,lightDevice,models}){
  if(season!=='winter')return {root:null};
  const top=new T.Group();top.name='Snowman';
  const V=4600,I=3700*3,P=new Float32Array(V*3),N=new Float32Array(V*3),C=new Uint8Array(V*4),X=new Uint16Array(I),g=new T.BufferGeometry(),spans=[];
  const put=(name,a,n,norm)=>{const q=new T.BufferAttribute(a,n,norm);q.setUsage(T.DynamicDrawUsage);q.span={start:0,count:0};name?g.setAttribute(name,q):g.setIndex(q);spans.push(q);return q};
  put('position',P,3);put('normal',N,3);put('color',C,4,true);put('',X,1);g.setDrawRange(0,0);
  // Alpha comes with the colours, so shade, glow and snow are one draw. After the soft shadows
  // of the heroes (3): the clear rim of a drift would cut a piece out of them.
  const matter=new T.MeshLambertMaterial({vertexColors:true,transparent:true}),mesh=new T.Mesh(g,matter);
  mesh.name='SnowmanThings';mesh.frustumCulled=false;mesh.castShadow=mesh.receiveShadow=false;mesh.renderOrder=3.5;mesh.visible=false;top.add(mesh);
  let v=0,ii=0;
  const plain=rgb(0xffffff);
  let ghost=1;
  function stamp(m,M,tone=plain,alpha=1){
    const n=m.n,J=m.i;alpha*=ghost;if(alpha<.03||v+n>V||ii+J.length>I)return;
    const W=M.elements,a=W[0],d=W[1],h=W[2],b=W[4],e=W[5],j=W[6],c=W[8],f=W[9],k=W[10],x=W[12],y=W[13],z=W[14],p=m.p,q=m.q,s=m.c,four=m.alpha?4:3,snow=m.snow;
    // Cofactors keep the normals right on things that are squashed.
    const A=e*k-j*f,B=j*c-b*k,D=b*f-e*c,E=f*h-d*k,F=a*k-h*c,H=d*c-a*f,K=d*j-h*e,L=h*b-a*j,Q=a*e-d*b;
    for(let i=0,o=v*3,r=v*4,u=0;i<n;i++,o+=3,r+=4,u+=four){
      const p0=p[i*3],p1=p[i*3+1],p2=p[i*3+2],q0=q[i*3],q1=q[i*3+1],q2=q[i*3+2],Y=d*p0+e*p1+f*p2+y;
      P[o]=a*p0+b*p1+c*p2+x;P[o+1]=Y;P[o+2]=h*p0+j*p1+k*p2+z;
      let nx=A*q0+E*q1+K*q2,ny=B*q0+F*q1+L*q2,nz=D*q0+H*q1+Q*q2;const l=1/(hypot(nx,ny,nz)||1);nx*=l;ny*=l;nz*=l;N[o]=nx;N[o+1]=ny;N[o+2]=nz;
      let t0=s[u]*tone.r,t1=s[u+1]*tone.g,t2=s[u+2]*tone.b;
      if(snow){
        // The sun stands behind the house on the left, below and behind it is blue.
        const w=clamp(.40-.42*ny+.17*nx+.12*nz)*.86+clamp(.13-Y+floorY)*2.2;const w1=min(.95,w);t0*=1-.34*w1;t1*=1-.19*w1;t2*=1-.035*w1
      }
      C[r]=t0;C[r+1]=t1;C[r+2]=t2;C[r+3]=(four===4?s[u+3]:255)*alpha
    }
    for(let i=0;i<J.length;i++)X[ii++]=J[i]+v;
    v+=n
  }
  const M=new T.Matrix4(),body=new T.Matrix4(),head=new T.Matrix4(),home=new T.Matrix4(),W=new T.Matrix4(),E=new T.Euler(0,0,0,'YXZ'),Q=new T.Quaternion(),S3=new T.Vector3(),O3=new T.Vector3(),v3=new T.Vector3(),w3=new T.Vector3(),q3=new T.Quaternion(),q4=new T.Quaternion(),up=new T.Vector3(0,1,0),ahead=new T.Vector3(0,0,1);
  const place=(out,x,y,z,ry=0,rx=0,rz=0,sx=1,sy=sx,sz=sx)=>out.compose(O3.set(x,y,z),Q.setFromEuler(E.set(rx,ry,rz)),S3.set(sx,sy,sz));
  const within=(out,parent,x,y,z,ry,rx,rz,sx,sy,sz)=>place(out,x,y,z,ry,rx,rz,sx,sy,sz).premultiply(parent);

  // ---- Soft things on the ground
  function dot(x,y,z,c,a){const o=v*3,r=v*4;P[o]=x;P[o+1]=y;P[o+2]=z;N[o]=0;N[o+1]=1;N[o+2]=0;C[r]=c.r*255;C[r+1]=c.g*255;C[r+2]=c.b*255;C[r+3]=clamp(a)*255;return v++}
  const ink=rgb(0x4a5f8d),gold=rgb(0xffb52e),light=rgb(0xffe07a),blue=rgb(0x93b3dc),pale=rgb(0xf4f9ff),hot=rgb(0xff9d3c);
  function shade(x,z,rx,rz,h,a,n=14){
    if(a<.01||v+2*n+1>V)return;
    const o=dot(x,floorY+.005,z,ink,a),c=cos(h),s=sin(h);
    for(let r=0;r<2;r++)for(let i=0;i<n;i++){const p=cos(i/n*tau)*(r?1:.55)*rx,q=sin(i/n*tau)*(r?1:.55)*rz;dot(x+p*c+q*s,floorY+.005,z-p*s+q*c,ink,r?0:a*.8)}
    for(let i=0;i<n;i++){const j=(i+1)%n,p=o+1,s2=p+n;X[ii++]=o;X[ii++]=p+j;X[ii++]=p+i;X[ii++]=p+i;X[ii++]=p+j;X[ii++]=s2+i;X[ii++]=s2+j;X[ii++]=s2+i;X[ii++]=p+j}
  }
  // The golden ring. It breathes, and it runs outwards when the ball may come home.
  function ring(x,z,r,k,t,call){
    if(k<.01)return;
    const n=30,run=call?(t*1.1)%1:-1;
    for(let pass=0;pass<(call?2:1);pass++){
      const b=pass?r*(.35+.75*run):r*(1+.035*sin(t*2.6)),a=k*(pass?.8*sin(PI*run):.82+.18*sin(t*2.6)),o=v,w=pass?.05:.075;if(v+n*4>V)return;
      for(let i=0;i<n;i++){const c=cos(i/n*tau),s=sin(i/n*tau),y=floorY+.007+pass*.004;dot(x+c*(b-w*2.6),y,z+s*(b-w*2.6),light,0);dot(x+c*(b-w*.45),y,z+s*(b-w*.45),light,a);dot(x+c*(b+w*.45),y,z+s*(b+w*.45),gold,a);dot(x+c*(b+w*2),y,z+s*(b+w*2),gold,0)}
      for(let i=0;i<n;i++)for(let q=0;q<3;q++){const e=o+i*4+q,f=o+(i+1)%n*4+q;X[ii++]=e;X[ii++]=f;X[ii++]=e+1;X[ii++]=f;X[ii++]=f+1;X[ii++]=e+1}
    }
    // Little lights go up from it, like sparks from a fire that does not burn.
    for(let i=0;i<7;i++){const u=(t*.42+rnd(i))%1,b=i*2.4+t*.25,s=.026*sin(PI*u);if(s>.002)stamp(shapes.glint,place(M,x+cos(b)*r,floorY+.05+.62*u,z+sin(b)*r,0,0,0,s*k),i%2?light:gold,.95)}
  }
  // Where a ball has been: a flat groove in the snow, and a white line across the path.
  const SPAN=40,tracks=[0,1].map(()=>({n:0,at:0,x:new Float32Array(SPAN),z:new Float32Array(SPAN),w:new Float32Array(SPAN),lawn:new Uint8Array(SPAN),lx:0,lz:0,on:false}));
  const lawn=(x,z)=>{for(const r of paving)if(x>r.x0&&x<r.x1&&z>r.z0&&z<r.z1)return 0;return 1};
  function leave(tr,q){
    if(q.r>.09&&(!tr.on||hypot(q.x-tr.lx,q.z-tr.lz)>.24)){
      if(!tr.on||hypot(q.x-tr.lx,q.z-tr.lz)>1)tr.n=0;
      tr.on=true;tr.lx=q.x;tr.lz=q.z;tr.x[tr.at]=q.x;tr.z[tr.at]=q.z;tr.w[tr.at]=q.r*.62;tr.lawn[tr.at]=lawn(q.x,q.z);tr.at=(tr.at+1)%SPAN;tr.n=min(SPAN,tr.n+1)
    }
  }
  function groove(tr,q){
    const live=q.r>.09,n=tr.n+(live?1:0);if(n<2||v+n*4>V)return;
    const o=v,y=floorY+.003;let px=0,pz=0,pw=0,pl=1;
    const at=i=>{if(i>=tr.n){px=q.x;pz=q.z;pw=q.r*.62;return}const k=(tr.at-tr.n+i+SPAN*2)%SPAN;px=tr.x[k];pz=tr.z[k];pw=tr.w[k];pl=tr.lawn[k]};
    for(let i=0;i<n;i++){
      at(max(0,i-1));const x0=px,z0=pz;at(min(n-1,i+1));let dx=px-x0,dz=pz-z0;const l=hypot(dx,dz)||1;dx/=l;dz/=l;at(i);
      const w=pw,a=clamp(i/6)*(pl?.62:.5),c=pl?blue:pale;
      dot(px+dz*w*1.5,y,pz-dx*w*1.5,c,0);dot(px+dz*w*.86,y,pz-dx*w*.86,c,a);dot(px-dz*w*.86,y,pz+dx*w*.86,c,a*(pl?.72:1));dot(px-dz*w*1.5,y,pz+dx*w*1.5,c,0)
    }
    for(let i=0;i+1<n;i++)for(let k=0;k<3;k++){const e=o+i*4+k,f=e+4;X[ii++]=e;X[ii++]=e+1;X[ii++]=f;X[ii++]=f;X[ii++]=e+1;X[ii++]=f+1}
  }
  // The way home for a ball that is big enough, in the golden crumbs everybody knows.
  function crumbs(q,to,t){
    const dx=to.x-q.x,dz=to.z-q.z,l=hypot(dx,dz);
    for(let i=0,d=q.r+.35;d<l-.75&&i<16;i++,d+=.42){const s=.05+.02*cos(t*5-i);stamp(shapes.crumb,place(M,q.x+dx*d/l,.11,q.z+dz*d/l,0,0,0,s),hot)}
  }

  const shapes={ball:globe(23,9,.03,1,4),lump:globe(8,4,.06),clod:globe(6,4,.07),twig:twig(),mitten:mitten(),pail:pail(),cap:cap(),pom:pompom(),
    carrot:[carrot(0,1),carrot(0,1,1)],tip:[carrot(.47,1),carrot(.47,1,0)],stub:[carrot(0,.47),carrot(0,.47,0)],cone:spruceCone(),pebble:pebble(7,2,true),knob:pebble(11,2,true),eye:pebble(14,3,true),glint:glint(),
    buttons:[button(0x3aa7d8,0x1f6f9c),button(0xffa63d,0xc8691f)],brow:brow(),drift:drift(),weld:weld(),finch:finch(),
    crumb:(()=>{const m=sculpt();m.add(new T.SphereGeometry(1,6,4),0xffffff,null,.1);return pack(m)})(),
    ear:(()=>{const m=sculpt();m.add(new T.ConeGeometry(.05,.1,6,1,true).scale(1,1,.6),0xffffff,null,0);return pack(m,true)})()};
  // The head has rosy cheeks as soon as he can see.
  shapes.head=(()=>{const b=shapes.ball,c=Uint8Array.from(b.c),pink=[255,170,176];for(let i=0;i<b.n;i++){const x=b.p[i*3],y=b.p[i*3+1],z=b.p[i*3+2];if(z<=0)continue;const k=.75*exp(-(((abs(x)-.62)/.2)**2+((y+.2)/.17)**2));for(let j=0;j<3;j++)c[i*3+j]=mix(c[i*3+j],pink[j],k)}return Object.assign({},b,{c})})();

  // ---- Bits of carrot that fly
  const bits=Array.from({length:14},()=>({on:0,x:0,y:0,z:0,vx:0,vy:0,vz:0,s:0,a:0}));let nb=0,dice=0;
  const roll=()=>rnd(dice=dice+1&255);
  function crumble(x,y,z,n){for(let i=0;i<n;i++){const b=bits[nb=(nb+1)%bits.length],a=roll()*tau,w=.25+.5*roll();Object.assign(b,{on:1,x,y,z,vx:cos(a)*w,vy:.7+.8*roll(),vz:sin(a)*w,s:.008+.009*roll(),a:roll()*6})}}
  const crumbTone=rgb(0xff9238);
  function fall(dt){for(const b of bits){if(!b.on)continue;b.on+=dt;if(b.on>2.6){b.on=0;continue}b.vy-=6.5*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.z+=b.vz*dt;if(b.y<floorY+b.s){b.y=floorY+b.s;b.vy*=-.3;b.vx*=.5;b.vz*=.5}stamp(shapes.crumb,place(M,b.x,b.y,b.z,b.a,b.a*2,0,b.s*(b.on>2.1?(2.6-b.on)*2:1)),crumbTone)}}

  // ---- Rolling: each screen turns the balls by the way they have come
  const spins=[new T.Quaternion(),new T.Quaternion()],last=[{x:0,z:0},{x:0,z:0}];
  function turn(k,x,z,r){
    const l=last[k],dx=x-l.x,dz=z-l.z,d=hypot(dx,dz);l.x=x;l.z=z;
    if(d>1e-5&&d<.6)spins[k].premultiply(q3.setFromAxisAngle(v3.set(dz/d,0,-dx/d),d/max(.08,r)))
  }
  const loose=(k,x,y,z,r,sy=1)=>stamp(shapes.ball,M.compose(O3.set(x,y,z),spins[k],S3.set(r,r*sy,r)));

  // ---- The snowman
  const eyeTone=rgb(0xffffff);
  function him(dt,t,game,show){
    const m=game.mood,q=m.squash,wide=1/sqrt(1+q),shiver=.012*m.shiver*sin(t*47);
    place(home,man.x,floorY,man.z,man.h);
    const base=game.made('base')?1:0;if(!base)return;
    shade(man.x+.12,man.z+.1,.66,.6,0,.42);
    within(body,home,shiver,0,0,0,0,0,wide,1+q,wide);
    stamp(shapes.ball,within(M,body,0,man.low,0,0,0,0,man.base,man.base*.94,man.base));
    stamp(shapes.drift,within(M,home,0,.002,0,.3,0,0,.56));
    // Three pebbles down his front, with the first look he takes.
    const awake=clamp(show.buttons);
    for(let i=0;i<3;i++){const s=spring(awake*3-i*.8);if(s>.02){const y=.62-i*.155,z=sqrt(max(.01,1-((y-man.low)/(man.base*.94))**2))*man.base;stamp(shapes.knob,within(M,body,0,y,z-.006,0,-(y-man.low)*2.1,0,.031*s,.029*s,.02*s))}}
    if(!game.made('up')&&!show.up)return;
    // The head sits in a dent and turns on his neck.
    const neck=man.top-man.head*.8;
    within(head,body,.015*sin(t*1.3)*.3,neck+m.leap,0,m.yaw+m.spin,m.pitch,m.roll);
    stamp(m.one?shapes.head:shapes.ball,within(M,head,0,man.head*.8,0,0,0,0,man.head,man.head*.96,man.head));
    // Snow pressed into the joint.
    stamp(shapes.weld,within(M,body,0,neck+.012,0,.6,0,0,1));
    const H=man.head*.8,on=(x,y,out)=>{const w=man.head,z=sqrt(max(.02,1-(x/w)**2-(y/(w*.96))**2))*w;return z+out};
    const hidden=m.slip>.6,open=1-clamp(m.blink),big=1+.28*m.wide,two=game.made('eyes2')&&!show.eyes||show.eyes===2;
    for(let i=0;i<2;i++){
      if(!(i?m.two:m.one)||hidden)continue;
      const s=i?1:-1,cross=-s*.022*m.cross,x=s*face.eye[0]+cross,y=face.eye[1]-man.top,z=on(x,y,.0),r=(two?.047:.041)*big*(1+.35*(i===show.last?m.pop:0));
      const lid=max(.14,open),turnY=x/man.head*1.1,turnX=-y/man.head;
      if(two)stamp(shapes.buttons[i],within(M,head,x,H+y,z+.004,turnY,turnX,.3*(i?1:-1),r,r*lid,.045));
      else stamp(shapes.eye,within(M,head,x,H+y,z-.004,turnY,turnX,0,r,r*1.08*lid,.024));
      // The light in his eye is what looks at you.
      if(open>.4){const gx=x-.012+.013*m.gx-s*.012*m.cross,gy=y+.014+.014*m.gy;stamp(shapes.glint,within(M,head,gx,H+gy,on(gx,gy,two?.027:.018),0,0,0,.0105*big,.0125*big,.004),eyeTone)}
      const by=y+.074+.03*m.wide-.012*m.blink+.012*m.oh,bz=on(x*1.05,by,.004);
      stamp(shapes.brow,within(M,head,x*1.05,H+by,bz,turnY,turnX,-s*(.12+.35*m.oh-.1*m.wide),.031,.045,.045))
    }
    // His mouth: five small ones, a smile or an «oh».
    if(m.two)for(let i=0;i<5;i++){
      const u=i/2-1,a=i/5*tau,w=m.oh,k=clamp(m.smile,0,1.6),x=mix(u*(.075+.012*k),cos(a)*.034,w),y=mix(-.115-.012*k+u*u*.036*k,-.128+sin(a)*.04,w);
      stamp(shapes.pebble,within(M,head,x,H+y,on(x,y,-.001),x*2.6,-y*2.4,0,.0135,.0135,.01))
    }
    // Arms
    const mitts=game.made('arms2')&&!show.arms||show.arms===2;
    for(let i=0;i<2;i++){
      const k=i?m.right:m.left;if(!k)continue;
      const s=i?1:-1,wave=i?m.wave:.25*m.wave,a=.98-.42*wave+.24*wave*sin(t*9)+.025*sin(t*1.7+i);
      within(M,body,s*face.arm[0],face.arm[1],face.arm[2],0,.22,-s*a,.44*spring(k*3));stamp(shapes.twig,M);
      if(mitts){W.copy(M).multiply(place(home2,.0,.96,.03,s>0?0:PI,0,0,1.5));stamp(shapes.mitten,W)}
    }
    if(m.nose)stamp(shapes.carrot[game.root],within(M,head,0,H+face.nose[1]-man.top,face.nose[2]-.035,.06*sin(t*31)*m.sniff,.05*sin(t*27)*m.sniff+.05,game.root?.5:0,1+.18*m.pop));
    if(m.cone)stamp(shapes.cone,within(M,head,0,H+face.nose[1]-man.top,face.nose[2]-.02,0,.05,0,.8+.16*m.pop));
    if(m.hat)hat(game,show,within(M,head,0,H+man.hat-man.top-.055-.135*m.slip,.02*m.slip+.004,.35*m.slip,-.04+.2*m.slip,.07-.05*m.slip,(two1(game,show)?1.28:1.5)*(1+(two1(game,show)?.3:.36)*m.slip)))
  }
  // The lens of the walk goes behind a hero and does not know him: between the two he is glass.
  let clear=1;
  function between(dt,game,walk,c){
    let to=1;
    const shot=game.view();if(!shot||shot.own){
      const a=walk.lead(),x=c.x-man.x,z=c.z-man.z,dx=a.x-c.x,dz=a.z-c.z,u=clamp(-(x*dx+z*dz)/(dx*dx+dz*dz||1)),near=hypot(x+dx*u,z+dz*u),y=mix(c.y,a.y+.5,u);
      if(u<.93&&near<.62&&y<1.75)to=hypot(x,z)<.85?0:.26
    }
    clear+=(to-clear)*(1-exp(-dt*9));if(abs(to-clear)<.01)clear=to;return clear
  }
  const home2=new T.Matrix4();
  const sits=c=>!!c&&c.on===2&&c.up&&!c.down;
  // A real bucket, big enough to slide over his eyes.
  const two1=(game,show)=>show.hat?show.hat===2:game.made('hat2');
  const hat=(game,show,at)=>{
    if(!two1(game,show))return stamp(shapes.pail,at);
    // Under a cat the pompom has to make room.
    const c=sits(game.cats.cat)||sits(game.cats.red)?1:0;stamp(shapes.cap,at);sat+=(c-sat)*.25;
    stamp(shapes.pom,W.copy(at).multiply(place(home2,mix(.008,-.1,sat),mix(.265,.222,sat),.1*sat)))
  };let sat=0;

  // ---- From hand to hand
  const inHand=new T.Vector3(),inMouth=new T.Vector3(),mq=new T.Quaternion(),hq=new T.Quaternion(),manQ=new T.Quaternion().setFromAxisAngle(up,man.h),scale1=new T.Vector3(1,1,1);
  function palm(k){const a=models.girl&&models.girl.points&&models.girl.points.palm;if(!a)return false;a[k].matrixWorld.decompose(inHand,hq,S3);return true}
  function mouth(){const o=models.dog&&models.dog.grip;if(!o)return false;o.updateWorldMatrix(true,false);o.matrixWorld.decompose(inMouth,mq,S3);return true}
  const world=(f,s,y,out)=>out.set(man.x+cos(man.h)*s+sin(man.h)*f,y,man.z-sin(man.h)*s+cos(man.h)*f);
  // From his face or her hand to where it is going: `out` of a thing lies along `way`.
  const along=(out,x,y,z)=>out.setFromUnitVectors(ahead,w3.set(x,y,z).normalize());
  const thrown={x:0,y:0,z:0,ok:false},flying={x:0,y:0,z:0,spin:0};
  const show={buttons:0,up:false,eyes:0,arms:0,hat:0,last:0};
  function props(dt,t,game){
    const f=game.film,id=f&&f.t>=0?f.id:'',T0=f?f.t:0,two=f&&f.x&2?2:1;
    show.up=id==='lift'&&T0>4.42;show.eyes=id==='eyes'?two:0;show.arms=id==='arms'?two:0;show.hat=id==='hat'?two:0;show.last=id==='eyes'&&T0>1.6?1:0;
    show.buttons=game.made('eyes')&&!(id==='eyes'&&T0<2.7)?show.buttons+dt:0;if(!f&&show.buttons===0&&game.made('eyes'))show.buttons=3;
    if(id==='lift'&&T0<=4.42){const q=held(T0);world(q.f,q.s,q.y,v3);const x=v3.x,y=v3.y,z=v3.z;turn(1,x,z,full[1]);shade(x,z,.34,.34,0,.4*clamp(1.2-y));loose(1,x,y,z,full[1],1-.02*sin(T0*30)*(T0<1.3?1:0))}
    else if(game.made('second')&&!game.made('up')&&!show.up){shade(park.x+.06,park.z+.05,.36,.34,0,.4);loose(1,park.x,full[1]*.93,park.z,full[1],.97)}
    const a=models.girl&&models.girl.points;if(!a)return;
    if(id==='eyes'){
      // Out of her pocket, one after the other.
      const k=T0<1.05?go(T0,.3,.5):T0>1.2&&T0<1.85?go(T0,1.2,1.35):0;
      if(k>0&&palm(0)){const s=two===2?.047:.041,i=T0>1.2?1:0;world(face.eye[2]+1,0,0,v3);M.compose(inHand,manQ,S3.set(s*k,s*k,two===2?.045:.022));stamp(two===2?shapes.buttons[i]:shapes.eye,M)}
    }else if(id==='arms'){
      for(let i=0;i<2;i++){
        const s=i?1:-1,k=i?T0<3.25?go(T0,2.2,2.5):0:T0<.95?go(T0,.05,.3):0;if(!(k>0)||!palm(0))continue;
        // The same slant it will have in his side, held in the middle.
        const dx=s*sin(.98),dy=cos(.98);within(M,W.compose(inHand,manQ,scale1),-dx*.2,-dy*.2,-.03,0,.22,-s*.98,.44*k);stamp(shapes.twig,M);
        if(two===2)stamp(shapes.mitten,M.multiply(place(home2,0,.96,.03,s>0?0:PI,0,0,1.5)))
      }
    }else if(id==='hat'&&T0<flight[1]){
      // Between her hands, the rim below, and then through the air.
      const k=go(T0,.02,.3);
      if(T0<flight[0]||!thrown.ok){if(palm(0)){v3.copy(inHand);palm(1);v3.add(inHand).multiplyScalar(.5);v3.y-=.02;thrown.x=v3.x;thrown.y=v3.y;thrown.z=v3.z;thrown.ok=true}const b=k*(two1(game,show)?1.28:1.5);M.compose(v3,manQ,S3.set(b,b,b))}
      if(T0>=flight[0]){const b=two1(game,show)?1.28:1.5;const q=toss(T0,thrown,flying);place(M,q.x,q.y,q.z,man.h,0,0).multiply(place(home2,0,.1,0,0,tau*q.spin,0)).multiply(place(home2,0,-.1,0,0,0,0,b))}
      hat(game,show,M)
    }else if(id==='nose'&&T0<2.1&&T0>.3&&palm(0)){
      // First she shows it to everybody, then thick end first.
      const k=go(T0,.3,.5),u=go(T0,1.0,1.4);along(q3,.12,1,.25);q4.copy(manQ);q3.slerp(q4,u);
      O3.set(0,0,-mix(.07,.13,u)).applyQuaternion(q3).add(inHand);M.compose(O3,q3,S3.set(k,k,k));stamp(shapes.carrot[game.root],M)
    }else if(id==='cone'&&T0<1.6&&T0>.3&&palm(0)){
      const k=go(T0,.3,.5);O3.set(0,0,-.09).applyQuaternion(manQ).add(inHand);M.compose(O3,manQ,S3.set(k*.8,k*.8,k*.8));stamp(shapes.cone,M)
    }
    carrots(id,T0,game);kin(id,T0,t,game)
  }
  // In her mouth, across it like a bone; for sharing it points to the girl.
  const from=new T.Vector3(),fromQ=new T.Quaternion(),bite=new T.Vector3();
  function carrots(id,T0,game){
    if(!game.stolen&&id!=='share'||!mouth())return;
    const c=id==='crime'?T0-3.92:id==='steal'?T0-1.62:9,share=id==='share'?go(T0,.55,1.1):0,snap=id==='share'&&T0>2.05,r=game.root;
    // Across: its middle between her teeth. Lengthwise: the thick end is in there.
    q3.setFromAxisAngle(up,PI/2).premultiply(mq);q4.copy(mq);q3.slerp(q4,share);
    O3.set(0,0,-mix(.105,.03,share)).applyQuaternion(q3);v3.copy(inMouth).add(O3);v3.add(O3.set(0,.012,mix(.0,.0,share)).applyQuaternion(mq));
    if(c<.4){const k=go(c,.05,.38);world(face.nose[2]-.035,0,face.nose[1],from);fromQ.copy(manQ);v3.lerp(from,1-k);q3.slerp(fromQ,1-k)}
    if(!snap){M.compose(v3,q3,scale1);stamp(shapes.carrot[r],M);bite.set(0,0,.19).applyMatrix4(M);game.points.end.copy(bite);return}
    // Two halves, and both get shorter with every bite.
    const left=1-min(1,floor(max(0,T0-3.05)/.5+.001)*.2),k=T0>5.3?1-go(T0,5.3,5.45):1;
    if(left>.01){M.compose(v3,q3,S3.set(1,1,left).multiplyScalar(k));stamp(shapes.stub[r],M);
      if(palm(0)){const p=models.girl.points.mouth;p.getWorldPosition(from);w3.subVectors(from,inHand);const d=w3.length()||1;q3.setFromUnitVectors(ahead,w3.multiplyScalar(-1/d));O3.set(0,0,-.17).applyQuaternion(q3).add(inHand);M.compose(O3,q3,S3.set(k,k,k));if(left<1){O3.addScaledVector(w3,.05*(1-left))}M.compose(O3,q3,S3.set(k,k,k*mix(.7,1,left)));stamp(shapes.tip[r],M)}}
  }

  // ---- His family. Out of a heap comes a dog, out of another one a cat.
  const kinM=new T.Matrix4();
  function kin(id,T0,t,game){
    const seen=game.mood;
    for(const who in family){
      const mine=id===who,made=game.made(who),k=mine?T0:made?99:0;if(!k)continue;
      const q=family[who].at,lili=who==='lili',grow=mine?clamp((T0-.6)/(lili?3.2:2.3)):1,pop=mine?spring((T0-(lili?3.8:2.7))*1.6):1,all=mine?spring((T0-(lili?4.4:3.4))*1.6):1;
      shade(q.x+.06,q.z+.05,.3*go(grow,0,.4),.32*go(grow,0,.4),man.h,.36);
      place(kinM,q.x,floorY,q.z,man.h+(lili?-.12:.14),0,mine?.05*sin(T0*12)*(1-pop):0);
      if(pop<1||grow<1){const s=(1-min(1,all*.9));if(s>.02){stamp(shapes.lump,within(M,kinM,0,.02+.1*grow,0,.4,0,0,.31*sqrt(grow)*sqrt(s),.4*grow*sqrt(s),.31*sqrt(grow)*sqrt(s)));stamp(shapes.lump,within(M,kinM,.12,.03,.1,.9,0,0,.17*sqrt(grow*s)))}}
      if(pop<.02)continue;
      const list=lili?pup:puss,look=seen.gx*.25;
      for(let i=0;i<list.length;i++){const b=list[i],s=i<2?pop:all;if(s>.02){const top=i>1,turn=top&&lili&&i<7?look*.12*(b[1]-.3):0;stamp(i<(lili?3:2)?shapes.lump:shapes.clod,within(M,kinM,b[0]*s+turn,b[1]*s,b[2]*s,i*1.3,0,lili&&(i===5||i===6)?(b[0]<0?-.22:.22):0,b[3]*s,b[4]*s,b[5]*s))}}
      if(all<.02)continue;
      for(const [x,y,z,r] of faces[who]){stamp(shapes.pebble,within(M,kinM,x,y,z,0,0,0,r*all,r*1.1*all,r*.7*all));if(x)stamp(shapes.glint,within(M,kinM,x-.004,y+.006,z+r*.55,0,0,0,.005*all))}
      if(!lili)for(const [x,y,z] of ears)stamp(shapes.ear,within(M,kinM,x,y,z,0,.05,-x*4,all))
    }
  }

  // ---- A bird on his hat, from the next walk on. A cat up there, or a crowd, and it is off for a while.
  const bird={k:0,t:9,off:0,x:0,y:0,z:0,h:0,hop:0,look:0,at:0};
  function finches(dt,t,game,walk){
    const awake=game.old&&game.made('hat')&&!game.film&&!(game.cats.cat&&game.cats.cat.on===2)&&!(game.cats.red&&game.cats.red.on===2);
    let near=9;for(let i=0;i<3;i++){const a=i===0?walk.girl:i===1?walk.dog:walk.cat;if(!a||i===2&&!(walk.tom&&walk.tom.out))continue;const d=hypot(a.x-man.x,a.z-man.z)-(a.pace>1?.7:0);if(d<near)near=d}
    if(!awake||near<.95)bird.off=max(bird.off,awake?5:3);else bird.off=max(0,bird.off-dt);
    const want=bird.off>0?0:1;bird.k=clamp(bird.k+(want?dt/1.3:-dt/.9));if(!game.old||bird.k<=0)return;
    const u=smooth(bird.k),y0=(game.made('hat2')?.41:.355)+man.hat-.055,far=1-u;
    if((bird.at-=dt)<0){bird.at=.7+1.8*roll();bird.look=(roll()-.5)*2.4;bird.hop=1}
    bird.hop=max(0,bird.hop-dt*4);bird.h+=(bird.look-bird.h)*(1-exp(-dt*14));
    const x=man.x+far*2.6,z=man.z+far*1.6*(want?1:-1),y=floorY+y0+1.9*sin(far*PI/2)+.035*sin(PI*bird.hop)*u,flap=far>.02?1+.5*sin(t*52):1;
    stamp(shapes.finch,place(M,x,y,z,man.h+bird.h*u+far*2.2,far>.02?-.3:.12*max(0,sin(t*.9)),far*.2*sin(t*30),1.25*flap,1.25,1.25))
  }

  // Snow on her nose while she pushes, until the sneeze.
  const cold=new T.Vector3();
  function nose(game){
    const q=game.balls[0].by==='dog'?game.balls[0]:game.balls[1].by==='dog'?game.balls[1]:null,o=models.dog&&models.dog.points&&models.dog.points.nose;
    if(!q||!o||q.r<.14||q.rest>0&&q.rest<.6)return;
    const from=q.sneezed>1?.235:q.sneezed?.18:.13,k=clamp((q.r-from)/.045);if(k<=0)return;
    cold.setFromMatrixPosition(o.matrixWorld);stamp(shapes.lump,place(M,cold.x,cold.y+.012,cold.z,1,0,0,.034*k,.026*k,.034*k));stamp(shapes.lump,place(M,cold.x+.02*k,cold.y-.004,cold.z+.012,2,0,0,.02*k))
  }

  // ---- The second picture. The yellow button is the first one.
  let other=null,now=null,shownFor='';
  const css=`#snow-other{position:absolute;pointer-events:auto;animation:yardPop .28s ease-out}
#hud.snow-choice #yard-act,#snow-other{display:block;bottom:calc(6% + 2.28 * var(--b));width:calc(var(--b)*2.05);min-width:92px;height:auto;padding:.32em .2em .4em;text-align:center;border-radius:26px;white-space:nowrap}
#hud.snow-choice #yard-act{right:4.4%}#snow-other{right:calc(4.4% + var(--b)*2.05 + 14px)}
#hud #snow-other{background:linear-gradient(#ffe07a,#ffcb45);border-color:#fff4cf}
#hud.snow-choice #yard-act svg,#snow-other svg{display:block;margin:0 auto .1em;width:calc(var(--b)*1.32);height:calc(var(--b)*1.32);min-width:60px;min-height:60px}
#hud.snow-choice #yard-act span,#snow-other span{font-size:15px;line-height:18px}
#hud.snow-choice #yard-act,#snow-other{animation:yardPop .28s ease-out,snowNod 1.5s ease-in-out .5s infinite}#snow-other{animation-delay:0s,1.25s}
@keyframes snowNod{0%,60%,to{transform:none}20%{transform:translateY(-7px) rotate(-2deg)}40%{transform:translateY(0) rotate(2deg)}}
@media(max-aspect-ratio:1/1){#hud.snow-choice #yard-act{right:4%}#snow-other{right:calc(4% + var(--b)*2.05 + 16px)}#hud.snow-choice #yard-act,#snow-other{bottom:calc(6% + 2.6 * var(--b))}}
#hud:not(.yard) #snow-other,#hud.done #snow-other,#hud.car-ride #snow-other{display:none}
@media(prefers-reduced-motion:reduce){#hud.snow-choice #yard-act,#snow-other{animation:none}}`;
  function choose(game){
    if(typeof document==='undefined')return;
    const hud=document.getElementById('hud');if(!hud)return;
    now=game;const c=hud.classList.contains('yard')?game.choice():null,key=c?c[1][1]:'';
    if(key===shownFor)return;shownFor=key;
    if(!other){
      if(!key)return;
      document.head.appendChild(Object.assign(document.createElement('style'),{textContent:css,id:'snow-style'}));
      other=document.createElement('button');other.id='snow-other';other.className='pill';other.innerHTML='<svg viewBox="0 0 64 64" aria-hidden="true"><use/></svg><span></span>';
      other.onclick=()=>{if(now)now.pick(1)};hud.appendChild(other)
    }
    other.hidden=!key;hud.classList.toggle('snow-choice',!!key);
    if(!key)return;
    const u=other.querySelector('use'),id='#'+c[1][1]+'-icon';u.setAttribute('href',id);u.setAttributeNS('http://www.w3.org/1999/xlink','xlink:href',id);
    other.querySelector('span').textContent=c[1][0];other.setAttribute('aria-label',c[1][0]);other.style.animation='none';void other.offsetWidth;other.style.animation=''
  }

  // ---- Every frame
  const points={dogNose:new T.Vector3(),girlNose:new T.Vector3(),end:new T.Vector3()};
  let glow=0,glow1=0,calls=0,late=0,idle=0;
  function update(dt,t,game,walk,camera){
    game=game&&game.core;if(!game){mesh.visible=false;return}
    game.tall=camera.aspect<=1;game.points=points;choose(game);
    const g1=models.girl&&models.girl.points,d1=models.dog&&models.dog.points;
    if(g1&&d1){points.girlNose.setFromMatrixPosition(g1.nose.matrixWorld);points.dogNose.setFromMatrixPosition(d1.nose.matrixWorld)}
    // From afar and with nobody about he need not be drawn anew every time.
    late+=dt;if(!game.awake&&!game.film&&mesh.visible&&hypot(camera.position.x-man.x,camera.position.z-man.z)>8&&clear===1&&++idle%3)return;
    dt=late;late=0;v=ii=0;
    // Far away in front of the house there is nothing to see of him.
    const c=camera.position,b=game.balls;
    if(hypot(c.x-man.x,c.z-man.z)<46&&c.x>-21){
      for(let k=0;k<2;k++){leave(tracks[k],b[k]);groove(tracks[k],b[k])}
      const call=k=>b[k].by&&game.ready(b[k]),film=game.film&&game.film.t>=0?game.film.id:'';
      glow+=((game.missing(0)&&film!=='settle'?1:0)-glow)*(1-exp(-dt*5));glow1+=((game.missing(1)&&film!=='park'&&(b[1].by||b[1].r>0||game.made('base'))?1:0)-glow1)*(1-exp(-dt*5));
      ring(man.x,man.z,.62,glow,t,call(0));ring(park.x,park.z,.4,glow1,t,call(1));
      for(let k=0;k<2;k++){
        const q=b[k];if(!(q.r>0)||!game.missing(k)&&!(film==='settle'||film==='park'))continue;
        const low=.95,y=q.r*low+(q.age<1&&q.by?.13*sin(PI*clamp(q.age/.95)):0);
        turn(k,q.x,q.z,q.r);shade(q.x+.1*q.r,q.z+.1*q.r,q.r*1.25,q.r*1.2,0,.45);loose(k,q.x,y,q.z,q.r);
        if(!q.by&&q.r>.1&&!film)ring(q.x,q.z,q.r+.3,.8,t,false);
        if(call(k)&&!film)crumbs(q,game.target(k),t)
      }
      ghost=between(dt,game,walk,c);him(dt,t,game,show);ghost=1;props(dt,t,game);nose(game);finches(dt,t,game,walk);fall(dt)
    }else choose(game);
    mesh.visible=ii>0;g.setDrawRange(0,ii);
    if(ii)for(const p of spans){p.span.count=p===spans[3]?ii:v*p.itemSize;p.clearUpdateRanges();p.updateRanges.push(p.span);p.needsUpdate=true}
    calls=ii/3
  }

  // ---- What happens, once
  function event(what,d,o){
    const {x,y,z}=d,play=(n,k=1,more)=>o.play(n,d,k,more),snow=(k=1,a=y)=>o.burst('snow',x,a,z,k),voice={voice:{girl:0,dog:1,cat:2,red:3}[d.h]||0};
    switch(what){
      case 'press':play('snow-tap',.8);o.burst('stars',x,y+.15,z,.35);break;
      case 'spark':play('snow-tap',.7,{n:1});o.burst('hearts',x,y+.2,z,.6);break;
      case 'start':play('snow-pack');snow(d.lying?.35:.6,.12);break;
      case 'roll':play('snow-roll',.5+.5*clamp(d.r/.44),{n:floor(d.r*14)});if(d.r>.16)o.burst('puffs',x,.05,z,.35);break;
      case 'shove':play('snow-pat');play('giggle',.5,voice);snow(.55,d.r*1.2);break;
      case 'calls':play('snow-tap',1);o.burst('hearts',x,y,z,.5);break;
      // Somebody waits for me there.
      case 'called':play('nose',.9);o.burst('stars',x,y,z,.8);o.show(10);break;
      case 'letgo':play('snow-pat',.7);play('giggle',.5,voice);break;
      case 'tickle':play('snuffle',.7);break;
      case 'sneeze':play('sneeze');snow(.6,d.h==='dog'&&!d.id?.38:d.id==='lift'?1:.5);break;
      case 'plop':play('snow-plop');snow(1.3,y);o.burst('puffs',x,.06,z,1.2);if(d.id!=='park')o.burst('stars',x,y+.3,z,.9);break;
      case 'thud':play('plop',.8);snow(.5);break;
      case 'jolt':play('snow-plop');play('boing',.6);snow(1.3,y);o.burst('snow',x,y,z,1.1);o.burst('stars',x,y+.3,z,.8);if(d.own)o.say('Бум! Чуть не свалил!',2);break;
      case 'joy':play('giggle',.9,voice);o.hearts(x,y+.2,z);break;
      case 'woof':play('snow-woof',.8);break;
      case 'heave':play('snow-heave');break;
      case 'toss':play('swoop',.5);play('snow-heave',.4);break;
      case 'pocket':play('rustle',.35);break;
      case 'poke':play('snow-poke');snow(.3);break;
      case 'wake':play('nose',.9);o.burst('stars',x-.1,y+.05,z,.7);break;
      case 'creak':play('creak',.4);break;
      case 'boing':play('boing',.8);break;
      case 'squeak':play('squeak',.55);play('snow-poke',.7);break;
      case 'achoo':play('sneeze',.9);snow(.9);o.burst('snow',x-.25,y,z-.15,.6);break;
      case 'proud':play('friend',.6);break;
      case 'love':o.hearts(x,y+.25,z);break;
      case 'crunch':play('snow-crunch',1.1);snow(.35);crumble(x-.12,y,z,6);break;
      case 'stolen':break;
      case 'gasp':play('gasp',.9);break;
      case 'gasp2':play('snow-heave',.6);break;
      case 'blink':play('nose',.5);break;
      case 'snap':play('snow-snap');crumble(points.end.x,points.end.y,points.end.z,8);o.burst('stars',points.end.x,points.end.y,points.end.z,.5);break;
      case 'munch':play('snow-crunch',.55,{n:1});crumble(points.dogNose.x,points.dogNose.y-.05,points.dogNose.z,2);crumble(points.girlNose.x,points.girlNose.y-.08,points.girlNose.z,2);break;
      case 'kiss':play('smooch');o.burst('smack',(points.dogNose.x+points.girlNose.x)/2,(points.dogNose.y+points.girlNose.y)/2,(points.dogNose.z+points.girlNose.z)/2);break;
      case 'photo':play('shutter');o.flash();o.say('Снеговик готов!',2.6);break;
      case 'scoop':play('snow-pack');snow(.7,.15);break;
      case 'pat':play('snow-pat');o.burst('puffs',x,.2,z,.5);break;
      case 'pop':play('boing',.5);o.burst('snow',x,.4,z,.8);break;
      case 'purr':play('purr',.6);break;
      case 'hop':play('swoop',.35);break;
      case 'land':play('snow-pat',.8);o.burst('snow',x,y,z,d.on===2?.7:.35);if(d.on===2)play('boing',.4);break;
      case 'flip':play('swoop',.5);o.burst('stars',x,y+.3,z,.5);break;
      case 'off':play('snow-pat',.4);break
    }
  }
  function dispose(){
    g.dispose();matter.dispose();
    if(other){other.remove();const s=document.getElementById('snow-style');if(s)s.remove();other=null}
    if(typeof document!=='undefined'){const hud=document.getElementById('hud');if(hud)hud.classList.remove('snow-choice')}
  }
  top.userData.cost=()=>({triangles:calls,vertices:v,shapes});
  return {root:top,update,event,clear(){if(other){other.hidden=true;document.getElementById('hud').classList.remove('snow-choice')}shownFor=''},dispose}
}

