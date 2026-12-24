import * as T from 'three';
import {seed} from '../kit.js';
import {sculpt} from './items.js';
import {floorY} from './layout.js';
import {heightAt,gradeAt} from './terrain.js';

// What Winter the cat does up in the spruce: the bough he lies on, the load that
// gathers at its tip, the lump that comes down, and Lili underneath it. In summer
// there is no snow, so needles and cones make a hedgehog of her.
//   tom.den {x,y,z,a,land}   his root on the bough; `a` looks away from the trunk
//   tom.load, tom.rustle     0..1
//   tom.fall {age,time,x,y,z,tx,ty,tz,hit}
//   tom.heap {age,x,z,shake,hit,heading,sit?}
//   mark {x,y,z,heading}     a soft disc under the cat who is being played
// Three draws at most: the bough, `solid` things and `soft` ones. Nothing to
// show means nothing drawn, and a frame never allocates.
const {PI,sin,cos,min,max,abs,sqrt,hypot,exp,pow}=Math,tau=PI*2,gold=2.39996;
const clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x;
const ease=(a,b,x)=>{const k=clamp((x-a)/(b-a));return k*k*(3-2*k)};
const mix=(a,b,t)=>a+(b-a)*t;
const spring=x=>x<=0?0:1-exp(-6.5*x)*cos(11*x);
const rgb=c=>new T.Color(c);
const R=(()=>{const r=seed(6121);return Float32Array.from({length:512},()=>r())})();
const rnd=i=>R[i&511];

// The tip of the bough hangs this far in front of the cat and this much lower.
const sag={out:.63,drop:.27};

const O=new T.Vector3();

// ---- Shapes --------------------------------------------------------------
function pack(m){
  const g=m.merge(),a=g.attributes;
  return {n:a.position.count,p:a.position.array,q:a.normal.array,c:a.color.array,i:g.index.array}
}
const snowTint=(p,n,c)=>c.lerp(rgb(0xb4d2f7),clamp(.42-n.y*.5)*.75);
function rough(g,f){
  const p=g.attributes.position,v=new T.Vector3();
  for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);f(v);p.setXYZ(i,v.x,v.y,v.z)}
  g.computeVertexNormals();return g
}
// Two rims of a sphere or a lathe meet in a seam: share their normals. The rim
// repeats after `row` points; the next pair is `step` points further.
function seamless(g,row,step=row+1){
  const n=g.attributes.normal;
  for(let i=0;i+row<n.count;i+=step){
    const x=n.getX(i)+n.getX(i+row),y=n.getY(i)+n.getY(i+row),z=n.getZ(i)+n.getZ(i+row),l=hypot(x,y,z)||1;
    n.setXYZ(i,x/l,y/l,z/l);n.setXYZ(i+row,x/l,y/l,z/l)
  }
  return g
}
// The cap on the bough: a fat cushion, one unit wide, that hangs over the edge.
function capModel(){
  const m=sculpt();
  m.add(seamless(rough(new T.SphereGeometry(1,22,14),v=>{
    const k=1+.07*sin(v.x*4+1)*cos(v.z*5)+.04*sin(v.y*7+v.x*3)+.05*sin(v.x*7+2)*sin(v.z*6+1);
    v.set(v.x*.5*k,(v.y>0?v.y*.52:v.y*.3)*k,v.z*.45*k)
  }),22),0xffffff,snowTint,.08);
  for(const [x,y,z,r] of [[-.24,.14,.1,.25],[.23,.12,.14,.24],[.03,.27,-.02,.28]])m.add(new T.SphereGeometry(r,13,9).scale(1.1,.9,1).translate(x,y,z),0xffffff,snowTint,.08);
  return pack(m)
}
function chunkModel(){
  const m=sculpt();
  m.add(seamless(rough(new T.SphereGeometry(1,9,7),v=>{const k=1+.11*sin(v.x*4+v.y*3)*cos(v.z*4+1);v.set(v.x*k,v.y*k*.88,v.z*k)}),9),0xffffff,snowTint,.05);
  return pack(m)
}
// A drift over a sitting poodle, nose towards +Z: high at the neck, long behind.
// Its foot runs out softly, or it would look like a plate.
function moundModel(){
  const n=36,rows=11,pos=[],idx=[];
  for(let j=0;j<=rows;j++)for(let i=0;i<n;i++){
    const r=pow(j/rows,.85)*1.2,a=i/n*tau,c=cos(a),s=sin(a),e=1+(.05*sin(a*2+1)+.035*sin(a*3+.4)+.02*sin(a*5))*min(1,r);
    const x=c*r*.46*e,z=s*r*(s<0?.68:.49)*e-.04,h=j===rows?-.03:.515/(1+pow(r/.75,6));
    pos.push(x,h+.02*sin(x*13+1)*cos(z*11)*max(0,1-r*.7),z);
    if(j)idx.push((j-1)*n+i,(j-1)*n+(i+1)%n,j*n+i,(j-1)*n+(i+1)%n,j*n+(i+1)%n,j*n+i)
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();
  // The edge is lit like the ground it lies on.
  const q=g.attributes.normal,v=new T.Vector3();
  for(let i=0;i<q.count;i++){v.fromBufferAttribute(q,i).lerp(O.set(0,1,0),i<n?1:ease(.1,.03,pos[i*3+1])).normalize();q.setXYZ(i,v.x,v.y,v.z)}
  const m=sculpt();
  m.add(g,0xffffff,(p,q,c)=>c.lerp(rgb(0xa6c9f5),clamp(.66-q.y*.7)*.85).lerp(rgb(0xd6e3f7),ease(.1,.03,p.y)*.8),.08);
  for(const [x,y,z,r] of [[-.3,.07,.24,.1],[.35,.05,.17,.085],[.38,.05,-.36,.11],[-.36,.07,-.34,.12],[.1,.04,.42,.075],[-.1,.05,-.72,.1],[-.17,.38,-.3,.11],[.15,.42,-.13,.1]])
    m.add(seamless(rough(new T.SphereGeometry(r,12,8),v=>v.set(v.x*(1+.12*sin(v.z*40)),v.y*.8,v.z)),12).translate(x,y,z),0xffffff,snowTint,.08);
  return pack(m)
}
// A tall soft cap for the topknot, a little askew, and a dollop on the nose.
function hatModel(){
  const m=sculpt(),line=[[.001,-.06],[.11,-.062],[.152,-.045],[.172,-.005],[.174,.04],[.16,.09],[.13,.135],[.085,.168],[.04,.183],[.001,.186]];
  const g=new T.LatheGeometry(line.map(p=>new T.Vector2(p[0],p[1])),22);
  m.add(seamless(rough(g,v=>{
    const a=Math.atan2(v.z,v.x),k=1+.045*sin(a*3+v.y*9)+.012*sin(a*5),t=ease(-.02,.2,v.y);
    v.set(v.x*k+.03*t,v.y+.018*sin(a*4)*ease(.02,-.05,v.y)+.02*t*sin(a+.6),v.z*k-.015*t)
  }),22*line.length,1),0xffffff,snowTint,.08);
  m.add(new T.SphereGeometry(.085,12,8).scale(1.1,.85,1).translate(-.085,.105,-.02),0xffffff,snowTint,.08);
  m.add(new T.SphereGeometry(.034,10,7).scale(.85,.62,1.15).translate(0,-.15,.147),0xffffff,snowTint,.08);
  return pack(m)
}
function splatModel(){
  const m=sculpt();
  m.add(seamless(rough(new T.SphereGeometry(1,20,8,0,tau,0,PI/2),v=>{
    const a=Math.atan2(v.z,v.x),k=1+.12*sin(a*3+1)+.08*sin(a*7);v.set(v.x*k,v.y*(.5+.08*sin(v.x*6)*cos(v.z*5)),v.z*k)
  }),20),0xffffff,snowTint,.08);
  for(let i=0;i<4;i++){const a=i*1.7+.4;m.add(new T.SphereGeometry(.24+.08*rnd(i),10,7).translate(cos(a)*.62,.14,sin(a)*.62),0xffffff,snowTint,.08)}
  return pack(m)
}
// A spruce cone along Y, one unit long: rows of scales, laid like roof tiles.
function coneModel(){
  const m=sculpt(),pos=[],col=[],idx=[],rows=7,n=5,wide=y=>.2*pow(max(0,1-pow(abs(y*2+.1)/1.13,2.8)),.55)+.012;
  m.add(new T.SphereGeometry(1,6,5).scale(.165,.47,.165),0x8f5f38,(p,n,c)=>c.offsetHSL(0,0,.05*sin(p.y*60)),.1);
  for(let j=0;j<rows;j++)for(let i=0;i<n;i++){
    const y=.5-j*.135,a=(i+j*.5)/n*tau,o=pos.length/3,h=tau/n;
    for(const [b,k,d,c] of [[-.5,.72,0,0],[.5,.72,0,0],[-.36,1.12,.17,1],[.36,1.12,.17,1],[0,1.17,.225,2]]){const u=max(-.5,y-d),w=max(.02,wide(max(-.46,u+.05))*k);pos.push(cos(a+b*h)*w,u,sin(a+b*h)*w);col.push(c)}
    idx.push(o,o+1,o+2,o+1,o+3,o+2,o+2,o+3,o+4)
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();
  let i=0;const lip=rgb(0xd9a76f),deep=rgb(0x5d3a25);
  m.add(g,0xa9713f,(p,q,c)=>{const k=col[i++];c.lerp(k?lip:deep,k===2?.95:k?.6:.7)},.14);
  return pack(m)
}
// Triangles seen from both sides, with one normal for the two.
function blades(list,normal){
  const pos=[],nor=[],col=[],idx=[],c=new T.Color();
  for(const [x0,y0,x1,y1,w,a,b] of list){
    const l=hypot(x1-x0,y1-y0),dx=(y1-y0)/l*w,dy=-(x1-x0)/l*w,o=pos.length/3;
    pos.push(x0-dx,y0-dy,0,x0+dx,y0+dy,0,x1,y1,0);
    for(const k of [a,a,b]){nor.push(...normal);c.set(k);col.push(c.r,c.g,c.b)}
    idx.push(o,o+1,o+2,o,o+2,o+1)
  }
  return {n:pos.length/3,p:pos,q:nor,c:col.map(v=>v*255),i:idx}
}
// A sprig of spruce, one unit long. Lying down it looks at the sky.
function sprigModel(){
  const list=[[0,0,0,1,.035,0x6b5238,0x5f9a4a]];
  for(let i=0;i<6;i++)for(const s of [-1,1]){const y=.08+i*.14+(s>0?.05:0),l=.36-.03*i;list.push([0,y,s*l*.72,y+l*.72,.034,0x2c7343,i%2?0x8fca55:0x5fae52])}
  return blades(list,[0,.3,-.95])
}
// One thick quill of the hedgehog, dark at the root and light at the point.
function quillModel(){
  const m=sculpt(),pos=[],idx=[0,3,1,1,3,4,1,4,2,2,4,5,2,5,0,0,5,3,3,6,4,4,6,5,5,6,3];
  for(const [y,r] of [[0,.05],[.55,.085]])for(let i=0;i<3;i++)pos.push(cos(i/3*tau)*r,y,sin(i/3*tau)*r);
  pos.push(0,1,0);
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();
  m.add(g,0x3a9a4a,(p,n,c)=>{if(p.y<.1)c.set(0x1c4f33);else if(p.y>.9)c.set(0xfff3a8);else c.lerp(rgb(0xa9d054),.3)},.16);
  return pack(m)
}
function matModel(){
  // Needles are packed into a coat over her back.
  const m=sculpt();
  m.add(seamless(rough(new T.SphereGeometry(1,18,10),v=>{const k=1+.09*sin(v.x*9+v.y*4)*cos(v.z*11);v.multiplyScalar(k)}),18),0x2a6a42,
    (p,n,c)=>c.offsetHSL(0,0,.035*sin(p.x*21)*sin(p.z*23)),.3);
  return pack(m)
}

// ---- The bough -----------------------------------------------------------
// The crown is painted on cards; up close the cat needs something to lie on. Its
// feathers are cut from single triangles, seen from both sides with one normal.
function boughGeometry(winter){
  const pos=[],nor=[],col=[],idx=[],r=seed(2207);
  const greens=(winter?[0x1d4637,0x2a6049,0x3c7b57,0x5c9a70]:[0x1d4a32,0x2f6b41,0x4c884c,0x86b85c]).map(rgb),bark=rgb(0x7d5e4b);
  const v=new T.Vector3(),d=new T.Vector3(),side=new T.Vector3(),up=new T.Vector3(0,1,0),n=new T.Vector3(),q=new T.Vector3(),foot=new T.Vector3(),c=new T.Color();
  const put=(p,m,k)=>{pos.push(p.x,p.y,p.z);nor.push(m.x,m.y,m.z);col.push(k.r,k.g,k.b);return pos.length/3-1};
  function feather(a,b,bend,w){
    // From a to b, sagging in the middle, thinner at the tip.
    d.subVectors(b,a);const l=d.length();d.divideScalar(l);side.crossVectors(up,d).normalize();
    const steps=max(4,Math.round(l/.036));
    for(let i=0;i<=steps;i++)for(const s of [-1,1])for(const top of [0,1]){
      const t=(i+.5*top)/steps;if(t>1.02)continue;
      const turn=(top?.5:.95)*(1-.55*t)+(r()-.5)*.25,len=w*(top?.8:1.05)*(1-.42*t*t)*(.8+.4*r());
      v.copy(a).lerp(b,min(1,t));v.y+=bend*4*t*(1-t)+(top?.006:0);
      q.copy(d).multiplyScalar(cos(turn)).addScaledVector(side,s*sin(turn)).addScaledVector(up,top?.2+.2*r():-.12);
      n.set(d.x*.25+side.x*s*.45,.85,d.z*.25+side.z*s*.45).normalize();
      const k=.82+.3*r(),j=top?(r()<.35?2:1):(r()<.5?0:1),half=.0105;
      c.copy(greens[j]).multiplyScalar(k*.86);
      const o=put(foot.copy(v).addScaledVector(d,-half),n,c);put(foot.copy(v).addScaledVector(d,half),n,c);
      c.copy(greens[min(3,j+1)]).multiplyScalar(k);v.addScaledVector(q,len);put(v,n,c);
      idx.push(o,o+1,o+2,o,o+2,o+1)
    }
  }
  const curve=new T.CatmullRomCurve3([[0,-.17,-1.2],[0,-.04,-.55],[0,-.012,0],[0,-.04,.36],[0,-sag.drop,sag.out],[0,-.45,.86]].map(p=>new T.Vector3(...p)));
  const wood=new T.TubeGeometry(curve,14,.02,5),w=wood.attributes;
  for(let i=0;i<w.position.count;i++){
    const u=Math.floor(i/6)/14,m=curve.getPointAt(u);v.fromBufferAttribute(w.position,i).sub(m).multiplyScalar(mix(1.5,.3,u)).add(m);n.fromBufferAttribute(w.normal,i);
    c.copy(bark).multiplyScalar(.75+.25*n.y);put(v,n,c)
  }
  for(let i=0;i<wood.index.count;i++)idx.push(wood.index.getX(i));
  // The leader, then pairs of shoots that shorten towards the tip.
  const a=new T.Vector3(),b=new T.Vector3(),e=new T.Vector3();
  for(let i=0;i<7;i++)feather(curve.getPoint(.36+i*.09,a).clone(),curve.getPoint(min(1,.36+(i+1)*.09+.012),b).clone(),0,.085);
  for(let i=0;i<11;i++)for(const s of [-1,1]){
    const u=.36+i*.056+(s>0?.022:0),out=mix(1.12,.42,i/10)+(r()-.5)*.16,l=mix(.46,.17,pow(i/10,1.2))*(.9+.2*r());
    curve.getPoint(u,a);const from=a.clone(),to=b.set(from.x+s*sin(out)*l,from.y-l*(.16+.14*r()),from.z+cos(out)*l).clone();
    feather(from,to,.025,.085);
    if(l>.24)for(const [k,o] of [[.34,.62],[.62,-.55]]){
      e.copy(from).lerp(to,k);e.y+=.02;const y=out+o,m=l*.42;
      feather(e.clone(),b.set(e.x+s*sin(y)*m,e.y-m*.25,e.z+cos(y)*m).clone(),.01,.07)
    }
  }
  // Shoots close over his back: only the head, the paws and the tail look out.
  for(const s of [-1,1])for(const [x0,y0,z0,x1,y1,z1] of [[.24,-.05,-.4,.09,.17,-.1],[.27,-.05,-.22,.17,.1,.1],[.1,-.02,-.6,.05,.25,-.24],[.2,-.03,-.55,.14,.2,-.3]])
    feather(new T.Vector3(s*x0,y0,z0),new T.Vector3(s*x1,y1,z1),.03,.095);
  if(winter)for(const [x,z,rx,rz] of [[-.3,.1,.1,.06],[.31,-.06,.11,.07],[-.24,-.3,.09,.07],[.22,.34,.08,.055],[-.2,.42,.075,.05],[.34,.16,.06,.045],[-.36,-.12,.07,.05]]){
    // Old snow on both sides of the cat, never where he lies.
    const g=new T.SphereGeometry(1,9,6).scale(rx,.035,rz).translate(x,-.055-abs(x)*.17,z),p=g.attributes,o=pos.length/3;
    for(let i=0;i<p.position.count;i++){v.fromBufferAttribute(p.position,i);n.fromBufferAttribute(p.normal,i);c.set(0xffffff);snowTint(v,n,c);put(v,n,c)}
    for(let i=0;i<g.index.count;i++)idx.push(o+g.index.getX(i))
  }
  const g=new T.BufferGeometry(),f=(l,k)=>new T.Float32BufferAttribute(l,k);
  g.setAttribute('position',f(pos,3));g.setAttribute('normal',f(nor,3));g.setAttribute('color',f(col,3));g.setIndex(idx);
  return g
}

// Quills in the space of a sitting poodle: place, lean, length. They cover her
// from the withers to the tail and most of the ribs.
const quills=(()=>{
  const list=[],n=220;
  for(let i=0;i<n;i++){
    const z=mix(-.32,.13,(i*.6180)%1),a=mix(-1.95,1.95,(i*.7549)%1)+(rnd(i)-.5)*.15,k=sqrt(max(.1,1-pow(abs(z+.11)/.23,4)));
    list.push({x:sin(a)*.1*k,y:.335+cos(a)*.085*k+(z+.1)*.22,z,rx:mix(-1,-.16,(z+.32)/.45)+(rnd(i+90)-.5)*.34,a,
      l:(.2+.08*rnd(i+40))*mix(.7,1,.5+.5*cos(a)),late:(i*.6180)%1})
  }
  return list
})();

export function makeWinterProps(season='summer'){
  const winter=season==='winter',root=new T.Group();root.name='WinterProps';
  const matte=new T.MeshLambertMaterial({vertexColors:true});
  const bough=new T.Mesh(boughGeometry(winter),matte);bough.name='CatBough';bough.receiveShadow=true;
  bough.rotation.order='YXZ';

  // ---- Two growing batches, as around the family car
  const store=(V,I,rgba)=>{
    const g=new T.BufferGeometry(),b={P:new Float32Array(V*3),C:new Uint8Array(V*rgba),I:new Uint16Array(I),N:rgba===4?null:new Float32Array(V*3),v:0,i:0,V,Imax:I,g};
    const put=(name,a,n,norm)=>{const q=new T.BufferAttribute(a,n,norm);q.setUsage(T.DynamicDrawUsage);q.span={start:0,count:0};name?g.setAttribute(name,q):g.setIndex(q);return q};
    b.parts=[put('position',b.P,3),put('color',b.C,rgba,true),put('',b.I,1)];if(b.N)b.parts.push(put('normal',b.N,3));
    g.setDrawRange(0,0);return b
  };
  const hard=store(14000,10500*3,3),film=store(3600,3800*3,4);
  const solid=new T.Mesh(hard.g,matte);solid.name='CatThings';solid.receiveShadow=true;
  const veil=new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false});
  const soft=new T.Mesh(film.g,veil);soft.name='CatSoft';soft.renderOrder=5;
  for(const m of [bough,solid,soft]){m.frustumCulled=false;m.castShadow=false;m.visible=false;root.add(m)}
  const right=new T.Vector3(1,0,0),up=new T.Vector3(0,1,0);
  soft.onBeforeRender=(r,s,camera)=>{const e=camera.matrixWorld.elements;right.set(e[0],e[1],e[2]);up.set(e[4],e[5],e[6])};
  function send(b,mesh){
    mesh.visible=b.i>0;b.g.setDrawRange(0,b.i);
    if(b.i)for(const p of b.parts){p.span.count=p===b.parts[2]?b.i:b.v*p.itemSize;p.clearUpdateRanges();p.updateRanges.push(p.span);p.needsUpdate=true}
  }

  // A copy of a model under the matrix M, tinted by `tone`: never above one, a byte would overflow.
  const plain=rgb(0xffffff);
  function stamp(m,M,tone=plain){
    const b=hard,n=m.n,I=m.i;
    if(b.v+n>b.V||b.i+I.length>b.Imax)return;
    const W=M.elements,a=W[0],d=W[1],g=W[2],h=W[4],e=W[5],j=W[6],c=W[8],f=W[9],k=W[10],x=W[12],y=W[13],z=W[14],P=b.P,N=b.N,C=b.C,p=m.p,q=m.q,s=m.c;
    // Cofactors keep the normals right on things that are being squashed.
    const A=e*k-j*f,B=j*c-h*k,D=h*f-e*c,E=f*g-d*k,F=a*k-g*c,H=d*c-a*f,J=d*j-g*e,K=g*h-a*j,L=a*e-d*h;
    for(let i=0,o=b.v*3;i<n*3;i+=3,o+=3){
      const u=p[i],v=p[i+1],w=p[i+2],r=q[i],t=q[i+1],l=q[i+2];
      P[o]=a*u+h*v+c*w+x;P[o+1]=d*u+e*v+f*w+y;P[o+2]=g*u+j*v+k*w+z;
      N[o]=A*r+E*t+J*l;N[o+1]=B*r+F*t+K*l;N[o+2]=D*r+H*t+L*l;
      C[o]=s[i]*tone.r;C[o+1]=s[i+1]*tone.g;C[o+2]=s[i+2]*tone.b
    }
    for(let i=0,o=b.i,v=b.v;i<I.length;i++,o++)b.I[o]=I[i]+v;
    b.v+=n;b.i+=I.length
  }
  const M=new T.Matrix4(),base=new T.Matrix4(),E=new T.Euler(0,0,0,'YXZ'),Q=new T.Quaternion(),S3=new T.Vector3(),O3=new T.Vector3(),v3=new T.Vector3();
  const place=(out,x,y,z,ry=0,rx=0,rz=0,sx=1,sy=sx,sz=sx)=>out.compose(O3.set(x,y,z),Q.setFromEuler(E.set(rx,ry,rz)),S3.set(sx,sy,sz));
  const within=(out,parent,x,y,z,ry,rx,rz,sx,sy,sz)=>place(out,x,y,z,ry,rx,rz,sx,sy,sz).premultiply(parent);

  // ---- Soft things: a fan with two rims in the plane of the vectors u and w
  const u3=new T.Vector3(),t3=new T.Vector3(),white=rgb(0xffffff),ink=rgb(winter?0x4a5f8d:0x2c3830),mist=rgb(winter?0xe9f3ff:0xe6dfb4),teal=rgb(winter?0x12b5cf:0x2fc4b8);
  function dot(x,y,z,c,a){
    const b=film,i=b.v*3,j=b.v*4;
    b.P[i]=x;b.P[i+1]=y;b.P[i+2]=z;b.C[j]=c.r*255;b.C[j+1]=c.g*255;b.C[j+2]=c.b*255;b.C[j+3]=clamp(a)*255;return b.v++
  }
  function patch(x,y,z,u,w,c,a,a1,a2,k,n){
    const b=film;if(b.v+2*n+1>b.V||b.i+9*n>b.Imax)return;
    const o=dot(x,y,z,c,a),I=b.I;let i3=b.i;
    for(let r=0;r<2;r++)for(let i=0;i<n;i++){const p=cos(i/n*tau)*(r?1:k),q=sin(i/n*tau)*(r?1:k);dot(x+u.x*p+w.x*q,y+u.y*p+w.y*q,z+u.z*p+w.z*q,c,r?a2:a1)}
    for(let i=0;i<n;i++){const j=(i+1)%n,p=o+1,s=p+n;I[i3++]=o;I[i3++]=p+i;I[i3++]=p+j;I[i3++]=p+i;I[i3++]=s+i;I[i3++]=s+j;I[i3++]=s+j;I[i3++]=p+j;I[i3++]=p+i}
    b.i=i3
  }
  // On the ground the second vector points back, so that the fan faces the sky.
  const ground=(x,y,z,rx,rz,h,c,a,a1,k=.6,n=18)=>{
    u3.set(cos(h)*rx,0,-sin(h)*rx);t3.set(-sin(h)*rz,0,-cos(h)*rz);
    // The cat walks up the hill, and the disc under his paws lies on the slope.
    const up=heightAt(x,z);if(up){const g=gradeAt(x,z);u3.y=g.x*u3.x+g.z*u3.z;t3.y=g.x*t3.x+g.z*t3.z;y+=up+.02}
    patch(x,y,z,u3,t3,c,a,a1,0,k,n)
  };
  const shade=(x,z,rx,rz,h,a,n=18)=>{if(a>.01)ground(x,floorY+.006,z,rx,rz,h,ink,.5*a,.4*a,.6,n)};
  const puff=(x,y,z,r,c,a)=>{if(r>.002&&a>.01)patch(x,y,z,u3.copy(right).multiplyScalar(r),t3.copy(up).multiplyScalar(r),c,a,a*.85,0,.62,10)};

  const models=winter?{cap:capModel(),chunk:chunkModel(),mound:moundModel(),hat:hatModel(),splat:splatModel()}
    :{cone:coneModel(),tuft:sprigModel(),quill:quillModel(),mat:matModel()};

  // ---- Loose bits. The oldest one is reused, so a burst can never allocate.
  const MIST=1,FLAKE=2,CHUNK=3,TUFT=4,CONE=5,LIMIT=112;
  const bits=[];for(let i=0;i<LIMIT;i++)bits.push({kind:0,x:0,y:0,z:0,vx:0,vy:0,vz:0,size:0,age:0,life:0,spin:0,turn:0,a:1,rest:false});
  let next=0,dice=0;
  const roll=()=>rnd(dice=dice+1&511);
  function toss(kind,x,y,z,vx,vy,vz,size,life,a=1){
    const b=bits[next];next=(next+1)%LIMIT;
    b.kind=kind;b.x=x;b.y=y;b.z=z;b.vx=vx;b.vy=vy;b.vz=vz;b.size=size;b.age=0;b.life=life;b.a=a;b.rest=false;b.spin=(roll()-.5)*22;b.turn=roll()*tau
  }
  // Out of a point in every direction; `lift` is how high it goes.
  function burst(kind,n,x,y,z,speed,lift,size,life,a){
    for(let i=0;i<n;i++){const q=i/n*tau+roll()*1.2,v=speed*(.55+.8*roll());toss(kind,x+cos(q)*.12,y,z+sin(q)*.12,cos(q)*v,lift*(.4+roll()),sin(q)*v,size*(.65+.8*roll()),life*(.75+.5*roll()),a)}
  }
  const lump=winter?CHUNK:TUFT;
  function scatter(dt,t){
    for(let i=0;i<LIMIT;i++){
      const b=bits[i];if(!b.kind)continue;
      b.age+=dt;if(b.age>=b.life){b.kind=0;continue}
      const u=b.age/b.life;
      if(b.kind===MIST){
        const k=exp(-3.2*dt);b.vx*=k;b.vy=b.vy*k-.25*dt;b.vz*=k;b.x+=b.vx*dt;b.y=max(floorY+.04,b.y+b.vy*dt);b.z+=b.vz*dt;
        puff(b.x,b.y,b.z,b.size*(.6+1.2*sqrt(u)),mist,b.a*(1-u)*ease(0,.1,u));continue
      }
      if(b.kind===FLAKE){
        b.vy+=(-.75-b.vy)*(1-exp(-4*dt));b.x+=(b.vx+.16*sin(t*2.3+b.turn))*dt;b.y+=b.vy*dt;b.z+=(b.vz+.16*cos(t*1.9+b.turn))*dt;
        if(b.y<floorY+.02){b.kind=0;continue}
        puff(b.x,b.y,b.z,b.size,white,.95*b.a*ease(1,.8,u));continue
      }
      // Heavy ones fly, hop once or twice and lie still.
      const low=floorY+(b.kind===CHUNK?b.size*.7:b.kind===CONE?.075:.04);
      if(!b.rest){
        const air=b.kind===TUFT?1.7:.25,k=exp(-air*dt);
        b.vx*=k;b.vz*=k;b.vy=b.vy*k-(b.kind===TUFT?5.4:9.8)*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.z+=b.vz*dt;b.turn+=b.spin*dt;
        if(b.y<low){b.y=low;if(b.vy<-1&&b.kind!==TUFT){b.vy*=b.kind===CONE?-.38:-.24;b.vx*=.6;b.vz*=.6;b.spin*=.5}else b.rest=true}
      }
      const s=b.size*ease(1,.78,u);if(s<.003)continue;
      const flat=b.rest&&b.kind!==CHUNK?PI/2:b.turn,side=b.kind===TUFT&&!b.rest?i:0;
      stamp(b.kind===CHUNK?models.chunk:b.kind===CONE?models.cone:models.tuft,place(M,b.x,b.y,b.z,i*1.7+(b.rest?0:b.turn*.3),flat,side,s));
      if(b.kind!==TUFT&&b.y<1.2)shade(b.x,b.z,s*1.15,s*1.15,0,.6*(1-b.y/1.2),10)
    }
  }

  // ---- The bough and its load
  const den={x:0,y:0,z:0,a:0,out:sag.out},tip=new T.Vector3(),from=new T.Vector3();
  let grown=0,load=0,swing=9,dust=0,falling=false,fallAge=0;
  // From the space of the bough into the yard, with its droop.
  const onBough=(x,y,z,out)=>out.set(x,y,z).applyMatrix4(bough.matrix);
  function branch(dt,t,tom){
    const d=tom&&tom.den,f=tom&&tom.fall,want=tom&&d?clamp(tom.load||0):0,rustle=tom&&d?clamp(tom.rustle||0):0;
    if(d){den.x=d.x;den.y=d.y;den.z=d.z;den.a=d.a||0;den.out=d.land?clamp((d.land.x-d.x)*sin(den.a)+(d.land.z-d.z)*cos(den.a),.5,.78):sag.out}
    grown=clamp(grown+(d?dt*4.5:-dt*4));swing+=dt;
    if(f&&(!falling||f.age<fallAge)){
      // Off it goes: the bough springs up and sheds what was left.
      // The lump leaves from where the cap was seen, wherever the logic starts it.
      from.set(f.x,f.y,f.z);if(bough.visible&&load>.2)onBough(0,.05-sag.drop,den.out,from);
      if(from.distanceTo(tip.set(f.x,f.y,f.z))>1)from.copy(tip);
      swing=0;load=0;
      if(winter)burst(MIST,9,from.x,from.y,from.z,1.1,.5,.13,.7,.9);
      burst(winter?FLAKE:TUFT,winter?14:5,from.x,from.y,from.z,.55,.3,winter?.02:.09,winter?3:2)
    }
    falling=!!f;fallAge=f?f.age:0;
    load=want<load?max(want,load-dt*3.5):min(want,load+dt*3);
    bough.visible=grown>.01;if(!bough.visible)return;
    const g=ease(0,1,grown),free=exp(-3.6*swing)*cos(13*swing),shiver=rustle*(.55*sin(t*43)+.45*sin(t*31+1));
    bough.position.set(den.x,den.y,den.z);
    bough.rotation.set(.1*load-.17*free*(swing<2?1:0)+.022*shiver+.008*sin(t*1.3),den.a+.014*shiver,.03*rustle*sin(t*37));
    bough.scale.set(mix(.5,1,g),mix(.6,1,g),mix(.35,1,g));bough.updateMatrix();base.copy(bough.matrix);
    if(load>.015){
      const k=pow(load,.6),full=ease(.93,1,load),w=1+.028*sin(t*4.4)*full,z=den.out,y=-sag.drop*pow(z/sag.out,1.6);
      if(winter)stamp(models.cap,within(M,base,0,y+.035+.03*k,z,.3,.2,.05*shiver,.58*k*w,.38*pow(load,.8)/w,.52*k*w));
      else pile(k,w,y,z,shiver)
    }
    // Loose snow or needles trickle through the boughs below.
    dust+=dt*rustle*(winter?30:15);
    while(dust>1){
      dust--;const x=(roll()-.5)*.8,z=mix(-.3,.85,roll());onBough(x,-.1-abs(x)*.2,z,tip);
      toss(winter?FLAKE:TUFT,tip.x,tip.y,tip.z,(roll()-.5)*.5,-.2,(roll()-.5)*.5,winter?.012+.016*roll():.06+.035*roll(),winter?3.2:1.7)
    }
  }
  // Summer: cones roll together at the tip, one after another, in a nest of needles.
  const nest=[[0,.05,0,.27,.3],[-.16,.03,.05,.24,1.9],[.16,.035,.03,.25,-1.2],[.02,.045,.17,.24,.9],[-.05,.14,.04,.24,2.6],[.09,.13,.1,.23,-.4],[-.18,.02,-.11,.23,.2],[.17,.02,-.12,.23,2.2],[.01,.2,.07,.23,1.4]];
  function pile(k,w,y,z,shiver){
    for(let i=0;i<nest.length;i++){
      const q=nest[i],p=spring((load*1.12-i/nest.length)*2.6);
      if(p>.02)stamp(models.cone,within(M,base,q[0]*w,y+q[1]*w,z+q[2]*w,q[4]+.1*shiver,1.35+.25*sin(i*2),i,q[3]*p))
    }
    for(let i=0;i<14;i++){const a=i*gold,r=.08+.15*rnd(i+20);if(load>i/15)stamp(models.tuft,within(M,base,cos(a)*r,y+.02,z+sin(a)*r,a,.8+.5*rnd(i),a,(.13+.06*rnd(i+60))*ease(i/15,i/15+.12,load)))}
  }

  // ---- The lump on its way down
  let trail=0;
  function drop(dt,t,f){
    const T0=f.time||.6,u=clamp(f.age/T0),x=mix(from.x,f.tx,u),z=mix(from.z,f.tz,u),y=mix(from.y,f.ty,u*u),h=u*(from.y-f.ty);
    shade(x,z,.2+.22*u,.2+.22*u,0,.9*u);
    if(winter){
      // The same cushion, rounder with every metre.
      const s=mix(.58,.66,u);
      stamp(models.cap,place(M,x,y,z,.3+f.age,.2+.7*u,.15*u,s,mix(.42,.72,ease(0,.5,u)),s*.92));
      for(let i=0;i<5;i++){const a=i*gold+1,r=.17+.16*u;stamp(models.chunk,place(M,x+cos(a)*r,y+.1*sin(i*2)+.14*h*(rnd(i+5)-.1),z+sin(a)*r,a,t*5+i,a,.045+.035*rnd(i+11)))}
    }else{
      for(let i=0;i<nest.length;i++){const a=i*gold,r=.05+.05*sqrt(i)+.12*u*rnd(i),e=rnd(i+140)*tau;stamp(models.cone,place(M,x+cos(a)*r,y+(rnd(i+9)-.4)*(.24+.4*u),z+sin(a)*r,e+f.age*4,e*2+f.age*(5+i),e*3,.25))}
      for(let i=0;i<16;i++){const a=i*gold+2,r=.08+.3*u*rnd(i+70);stamp(models.tuft,place(M,x+cos(a)*r,y+(rnd(i+80)-.2)*(.25+.55*u),z+sin(a)*r,a+t*4,i+t*6,a,.21))}
    }
    trail+=dt*(winter?60:16);
    while(trail>1){trail--;const a=roll()*tau,r=.24*roll();toss(winter?MIST:TUFT,x+cos(a)*r,y+.12,z+sin(a)*r,cos(a)*.3,-.5*u,sin(a)*.3,winter?.07+.06*roll():.09,winter?.55:1.2,.8)}
  }

  // ---- Lili under it, and the heap beside her
  const heap={on:false,hit:false,age:0,x:0,z:0,h:0,shake:0,sit:1,gone:0,thrown:0};
  const tint=new T.Color();
  function below(dt,t,h){
    if(h){
      if(!heap.on||h.age<heap.age-.05||h.hit!==heap.hit){
        heap.on=true;heap.hit=!!h.hit;heap.gone=heap.thrown=0;heap.shake=0;
        const y=floorY+(h.hit?.42:.12),n=h.hit?1:.6;
        if(winter){burst(MIST,h.hit?15:8,h.x,y,h.z,2.4*n,1.1*n,.2*n+.04,.95,.95);burst(CHUNK,h.hit?11:6,h.x,y,h.z,1.7*n,2.3*n,.055,h.hit?3.6:2.8)}
        else{burst(MIST,h.hit?12:7,h.x,y,h.z,1.9*n,.9*n,.15*n+.03,.6,.32);burst(TUFT,h.hit?14:8,h.x,y,h.z,1.6*n,2*n,.14,h.hit?4:3);burst(CONE,h.hit?4:3,h.x,y,h.z,1.5*n,2.4*n,.18,h.hit?4.4:3.4)}
      }
      heap.age=h.age;heap.x=h.x;heap.z=h.z;heap.h=h.heading||0;heap.sit=h.sit===undefined?1:h.sit;
      const s=clamp(h.shake||0);
      if(heap.hit&&s>heap.shake)fling(s-heap.shake,s);
      heap.shake=max(heap.shake,s);
      if(heap.shake>=1)heap.gone+=dt*2;else if(!heap.hit)heap.gone=ease(3.2,5.4,h.age)
    }else if(heap.on)heap.gone+=dt*2;
    if(!heap.on)return;
    if(heap.gone>=1){if(!h||heap.shake>=1||!heap.hit)heap.on=!!h;return}
    if(heap.hit)(winter?drift:hedgehog)(t);else missed();
  }
  // She turns and turns: bits leave to both sides, the peak goes first.
  function fling(ds,s){
    const c=cos(heap.h),q=sin(heap.h);
    if(winter&&s>.1&&heap.shake<=.1){const x=heap.x+q*.14,z=heap.z+c*.14;toss(CHUNK,x,.82,z,c*1.1,2.7,-q*1.1,.1,2.4);toss(CHUNK,x,.94,z,-c*.5+q*.6,3,q*.5+c*.6,.06,2.2);burst(MIST,6,x,.8,z,1.3,.8,.12,.8,.9)}
    heap.thrown+=ds*(winter?34:40);
    while(heap.thrown>1){
      heap.thrown--;const a=(dice*gold)%tau,v=1.3+1.5*roll(),along=mix(-.34,.2,roll()),x=heap.x+q*along+cos(a)*.16,z=heap.z+c*along+sin(a)*.16,y=.28+.3*roll();
      if(!winter&&roll()<.2)toss(CONE,x,y,z,cos(a)*v*.8,1.8+roll(),sin(a)*v*.8,.18,2.1);
      else toss(lump,x,y,z,cos(a)*v,1.3+1.7*roll(),sin(a)*v,winter?.035+.05*roll():.12+.05*roll(),winter?1.7:2);
      if(winter&&roll()<.75)toss(MIST,x,y,z,cos(a)*v*.9,.5+.5*roll(),sin(a)*v*.9,.12+.09*roll(),.7,.6)
    }
  }
  function drift(t){
    const s=heap.shake,k=1-ease(0,1,heap.gone),g=spring(heap.age*1.9+.12),left=1-.86*ease(.05,1,s),tremble=s>0&&s<1?1:0,w=1.12-.12*g;
    place(base,heap.x,floorY-.034,heap.z,heap.h+.09*tremble*sin(t*34),0,.05*tremble*sin(t*34+1));
    shade(heap.x-.05*sin(heap.h),heap.z-.05*cos(heap.h),.66*w*(1-.2*s),.86*w*(1-.2*s),heap.h,.75*k*(1-.4*s));
    stamp(models.mound,within(M,base,0,0,0,0,0,0,w*(1-.24*s)*k,max(.02,1.04*g*left)*k,w*(1-.24*s)*k));
    if(s<=.1){
      // Lili sits lower than she stands, and the peak follows her topknot.
      const up=1-heap.sit,q=spring(heap.age*2.4-.12),e=exp(-2.2*heap.age)*sin(heap.age*17)*.16;
      if(q>.02)stamp(models.hat,within(M,base,0,.72+.08*up,.128+.1075*up,0,-.13,e,1.12-.12*q,q,1.12-.12*q))
    }
  }
  function hedgehog(t){
    const s=heap.shake,k=1-ease(0,1,heap.gone),up=1-heap.sit,shut=s>0&&s<1?.12*sin(t*36):0;
    place(base,heap.x,floorY,heap.z,heap.h+.5*shut,0,shut);
    shade(heap.x,heap.z,.5,.62,heap.h,.45*k);
    const coat=ease(0,.16,heap.age)*(1-ease(.35,.8,s));
    if(coat>.02)stamp(models.mat,within(M,base,0,.335+.05*up,-.11,0,-.2,0,.118*coat,.105*coat,.235*coat));
    // The quills stand up with a snap and leave from tail to neck.
    for(let i=0;i<quills.length;i++){
      const q=quills[i],on=spring((heap.age-.1*q.late)*2.6)*(1-ease(q.late*.75,q.late*.75+.12,s))*k;if(on<.03)continue;
      const w=.055*sin(t*3+i)*.6;
      stamp(models.quill,within(M,base,q.x,q.y+.05*up,q.z,0,q.rx+w,-q.a,.23,q.l*on,.23),tint.setScalar(.7+.3*rnd(i+200)))
    }
    for(let i=0;i<stuck.length;i++){
      const q=stuck[i],top=q[6],on=spring((heap.age-.05*i)*2.4)*(1-ease(.1+i*.11,.16+i*.11,s))*k;if(on<.03)continue;
      stamp(models.cone,within(M,base,q[0],q[1]+up*(top?.08:.05),q[2]+(top?.1075*up:0),i,q[3],q[4],q[5]*on))
    }
    // What slid off lies around her paws.
    for(let i=0;i<22;i++){const a=i*gold,r=.12+.46*rnd(i+31),l=(.13+.07*rnd(i+77))*k*spring(heap.age*3);if(l>.01)stamp(models.tuft,within(M,base,cos(a)*r*.85,.035+.002*i,sin(a)*r*1.15-.05,rnd(i+131)*tau,PI/2-.08,0,l))}
    // And a few needles in her curls, around the cone.
    if(s<.2)for(let i=0;i<7;i++){const a=i*gold,l=.12*spring(heap.age*2.4-.04*i)*(1-ease(.05,.2,s));if(l>.01)stamp(models.tuft,within(M,base,cos(a)*.075,.725+.08*up-.012*(i%3),.135+.1075*up+sin(a)*.075,PI/2-a,.95,0,l))}
  }
  // [x,y,z,rx,rz,length] of the cones that stay on her; the first sits on the topknot.
  const stuck=[[.01,.8,.13,.25,.18,.2,1],[-.1,.47,-.02,-.5,.7,.17],[.11,.46,-.16,-.6,-.8,.17],[-.02,.5,-.24,-.95,.1,.17],[.13,.36,.02,-.2,-1.35,.16],[-.14,.35,-.22,-.5,1.3,.16]];
  function missed(){
    const k=1-heap.gone,g=spring(heap.age*2.2+.1),x=heap.x,z=heap.z;
    shade(x,z,.46*sqrt(k),.46*sqrt(k),0,.6*k);
    if(winter)stamp(models.splat,place(M,x,floorY-.03,z,heap.h,0,0,.34*(1.25-.25*g)*(.5+.5*k),.42*g*k,.34*(1.25-.25*g)*(.5+.5*k)));
    else{
      const q=ease(0,.5,k);
      for(let i=0;i<5;i++){const a=i*gold,r=i?.13+.03*i:0;stamp(models.cone,place(M,x+cos(a)*r,floorY+(i?.08:.15),z+sin(a)*r,a+1,PI/2+.15,.3*i,.2*q))}
      for(let i=0;i<18;i++){const a=i*gold,r=.05+.3*rnd(i+51);stamp(models.tuft,place(M,x+cos(a)*r,floorY+.045+.002*i,z+sin(a)*r,a*2,PI/2-.1,0,.19*q*min(1,g)))}
    }
  }

  // ---- The disc under the paws of the cat who is being played
  const spot={x:0,y:0,z:0,h:0,k:0,s:1};
  function disc(dt,m){
    if(m){
      if(spot.k<=0){spot.x=m.x;spot.z=m.z}
      spot.x=m.x;spot.y=m.y;spot.z=m.z;spot.h=m.heading||0
    }
    spot.k=clamp(spot.k+(m?dt*5:-dt*6));if(spot.k<=0)return;
    // On a bench it stays within the seat.
    spot.s+=((spot.y>.2?.62:1)-spot.s)*(1-exp(-10*dt));
    const k=ease(0,1,spot.k),s=mix(.8,1,k)*spot.s,a=winter?.52:.3;
    ground(spot.x,spot.y+.013,spot.z,.3*s,.4*s,spot.h,teal,.55*a*k,a*k,.68,28)
  }

  function update(dt,t,tom,mark){
    hard.v=hard.i=film.v=film.i=0;
    // In a close film it is only a bright puddle in the picture.
    disc(dt,tom&&tom.staged?null:mark);
    branch(dt,t,tom);
    if(tom&&tom.fall)drop(dt,t,tom.fall);else trail=0;
    below(dt,t,tom&&tom.heap);
    scatter(dt,t);
    send(hard,solid);send(film,soft)
  }
  function reset(){
    for(const b of bits)b.kind=0;
    grown=load=dust=trail=0;swing=9;falling=false;heap.on=false;spot.k=0;
    bough.visible=solid.visible=soft.visible=false
  }
  function dispose(){bough.geometry.dispose();hard.g.dispose();film.g.dispose();veil.dispose();matte.dispose()}
  return {root,update,reset,dispose,cost:()=>({draws:bough.visible+solid.visible+soft.visible,triangles:(hard.i+film.i+(bough.visible?bough.geometry.index.count:0))/3,vertices:hard.v+film.v})}
}
