import * as T from 'three';
import {mergeVertices} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {sculpt} from './items.js';
import {floorY} from './layout.js';
import {heightAt} from './terrain.js';

// Everything that pranks leave on a hero: the bow, a wet quiff, the trace of a kiss,
// snow or drops, a pigeon feather, stars round a dizzy head. Also what flies between
// friends, what flies off a wet dog, and the bursts.
// Lili and the cats also live in the flat, so nothing is ever hung on a model: the
// place of the head is only read, and the things are copied there in the yard.
// Two draws at most, `solid` things and `soft` ones. Nothing to show means
// nothing drawn, and a frame never allocates.
const {PI,sin,cos,min,max,abs,sqrt,hypot,exp,pow,atan2,round}=Math,tau=PI*2;
const clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x;
const mix=(a,b,t)=>a+(b-a)*t;
const ease=(a,b,x)=>{const k=clamp((x-a)/(b-a));return k*k*(3-2*k)};
// From 0 to 1 with a hop over the top, like something made of rubber.
const spring=x=>x<=0?0:1-exp(-7*x)*cos(14*x);
const rgb=c=>new T.Color(c);
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);

// ---- Shapes --------------------------------------------------------------
function pack(m){
  const g=m.merge(),a=g.attributes;
  return {n:a.position.count,p:a.position.array,q:a.normal.array,c:a.color.array,i:g.index.array}
}
// Points that share a place share a normal, or a seam would show on every ball.
function weld(g){
  g.computeVertexNormals();
  const p=g.attributes.position,n=g.attributes.normal,sums=new Map(),key=i=>[p.getX(i),p.getY(i),p.getZ(i)].map(v=>round(v*2e4)).join();
  for(let i=0;i<p.count;i++){const k=key(i),s=sums.get(k)||sums.set(k,V()).get(k);s.x+=n.getX(i);s.y+=n.getY(i);s.z+=n.getZ(i)}
  sums.forEach(s=>s.normalize());
  for(let i=0;i<p.count;i++){const s=sums.get(key(i));n.setXYZ(i,s.x,s.y,s.z)}
  return g
}
function build(pos,idx){
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);return weld(g)
}
// Rings around a middle point, seen from +Y. at(angle,ring,out) puts a point.
function patch(n,rows,at){
  const pos=[],idx=[],v=V();
  at(0,0,v);pos.push(v.x,v.y,v.z);
  for(let j=1;j<=rows;j++)for(let i=0;i<n;i++){at(i/n*tau,j,v);pos.push(v.x,v.y,v.z)}
  for(let i=0;i<n;i++){
    const k=(i+1)%n;idx.push(0,1+k,1+i);
    for(let j=0;j<rows-1;j++){const p=1+j*n,q=p+n;idx.push(p+i,p+k,q+i,p+k,q+k,q+i)}
  }
  return build(pos,idx)
}
// Thin things are seen from both sides, each with its own light.
function twoSided(pos,idx){
  const n=pos.length/3,all=idx.slice();
  for(let i=0;i<idx.length;i+=3)all.push(idx[i]+n,idx[i+2]+n,idx[i+1]+n);
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos.concat(pos),3));g.setIndex(all);g.computeVertexNormals();return g
}
const snowTint=(p,n,c)=>c.lerp(rgb(0xa9cdf8),clamp(.46-n.y*.6)*.8);

// The bow. One loop is a plump pillow along +X, the other is the same, turned.
const LOOP=.178;
function loopAt(u,a,out){
  const end=u<.66?1:sqrt(max(0,1-pow((u-.66)/.34,2))),w=ease(0,.7,u);
  const h=mix(.021,.092,w)*end,d=mix(.021,.05,ease(0,.5,u))*pow(end,.8);
  // Three folds gather at the knot.
  const c=cos(a),s=sin(a),fold=1-.2*(1-ease(.1,.75,u))*(.5+.5*cos(a*6));
  return out.set(.012+LOOP*u-.02*u*u*c*c,.018*u*u+h*s*pow(abs(s),-.12),d*c*pow(abs(c),-.1)*fold)
}
const PINK=0xff2f7d,DOTS=0xfffbea,SUNNY=0xffd23c;
function loopModel(){
  const m=sculpt(),n=14,rows=8,pos=[],idx=[],v=V(),q=V(),w=V(),t=V(),deep=rgb(0xb00d4f),pale=rgb(0xff5b95);
  for(let j=0;j<=rows;j++)for(let i=0;i<n;i++){loopAt(1-pow(1-j/rows,1.35),i/n*tau+.001,v);pos.push(v.x,v.y,v.z)}
  for(let j=0;j<rows;j++)for(let i=0;i<n;i++){const a=j*n+i,b=j*n+(i+1)%n;idx.push(a,a+n,b,b,a+n,b+n)}
  m.add(build(pos,idx),PINK,(p,k,c)=>{c.lerp(deep,(1-ease(.01,.085,p.x))*.8).lerp(pale,ease(.2,.9,k.y)*.55)},.2);
  // Dots are laid on the skin: painting them would need a much finer one.
  const spots=[[.33,.62,.0125],[.36,-.5,.0135],[.6,.02,.0185],[.66,.98,.0155],[.68,-.92,.016],[.88,.42,.0155],[.88,-.46,.0145]];
  for(const side of [0,PI])for(const [u,y,r] of spots){
    const p=[],a0=side?PI-y*.95:y*.95,e=.01;
    loopAt(u,a0,v);loopAt(u+e,a0,q).sub(v).normalize();loopAt(u,a0+e*8,w).sub(v);w.addScaledVector(q,-w.dot(q));
    const du=e/loopAt(u+e,a0,t).sub(v).length(),da=e*8/w.length();w.normalize();t.crossVectors(q,w);if(t.z*(side?-1:1)<0)t.negate();
    const lift=(x,k)=>x.addScaledVector(t,k);
    lift(v,.0026);p.push(v.x,v.y,v.z);
    for(let i=0;i<8;i++){const k=i/8*tau;lift(loopAt(min(.985,u+cos(k)*r*du),a0+sin(k)*r*da,q),.0021);p.push(q.x,q.y,q.z)}
    const f=[];for(let i=0;i<8;i++)f.push(0,1+i,1+(i+1)%8);
    const g=build(p,f);if(g.attributes.normal.getX(0)*t.x+g.attributes.normal.getY(0)*t.y+g.attributes.normal.getZ(0)*t.z<0){for(let i=0;i<f.length;i+=3){const k=f[i+1];f[i+1]=f[i+2];f[i+2]=k}g.setIndex(f);weld(g)}
    m.add(g,DOTS,null,.06)
  }
  return pack(m)
}
function knotModel(){
  const m=sculpt(),g=new T.SphereGeometry(1,10,7),p=g.attributes.position,v=V();
  for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);const k=1-.09*cos(v.y*9)*(1-abs(v.x));p.setXYZ(i,v.x*.035,v.y*.038*k,v.z*.05*k)}
  m.add(weld(g),SUNNY,(q,n,c)=>c.lerp(rgb(0xff9a1c),clamp(.25-n.y*.6)),.12);
  return pack(m)
}
// A ribbon end with a notch, along +Y.
function tailModel(){
  const pos=[],rows=[[0,.013,0],[.05,.026,.012],[.1,.036,.004],[.15,.044,-.014]];
  for(const [y,w,z] of rows)pos.push(-w,y,z,0,y-(y>.14?.032:0),z+.006,w,y,z);
  const idx=[];for(let j=0;j<3;j++)for(let i=0;i<2;i++){const a=j*3+i;idx.push(a,a+1,a+3,a+1,a+4,a+3)}
  const m=sculpt();m.add(twoSided(pos,idx),PINK,(p,n,c)=>c.lerp(rgb(0xa80a4b),(1-ease(0,.08,p.y))*.7),.14);
  return pack(m)
}

// One wet lock, one unit high: it goes up, rolls over towards −Z and ends in a hook.
const BEND=1.9,hook=(t,out)=>{let y=0,z=0;for(let i=0;i<12;i++){const u=(i+.5)/12*t,a=BEND*u*u;y+=cos(a)*t/12;z-=sin(a)*t/12}return out.set(0,y*1.22,z*1.22)};
function lockModel(base,body,tip){
  const m=sculpt(),pos=[],idx=[],n=5,rows=[[0,.9],[.22,1],[.46,.8],[.7,.5],[.88,.22]],a=rgb(base),b=rgb(body),c=rgb(tip),v=V(),at=[];
  for(const [t,r] of rows)for(let i=0;i<n;i++){
    const k=i/n*tau+.3,q=BEND*t*t,d=cos(k)*r*.15;hook(t,v);pos.push(sin(k)*r*.2,v.y+sin(q)*d,v.z+cos(q)*d);at.push(t)
  }
  hook(1,v);pos.push(0,v.y,v.z);at.push(1);
  const last=(rows.length-1)*n;
  for(let j=0;j<rows.length-1;j++)for(let i=0;i<n;i++){const p=j*n+i,q=j*n+(i+1)%n;idx.push(p,q,p+n,q,q+n,p+n)}
  for(let i=0;i<n;i++)idx.push(last+i,last+(i+1)%n,last+n);
  // Every second edge is darker: wet hair hangs together in strands.
  let k=0;const strand=[1.1,.74,1.04,.8,.94];
  m.add(build(pos,idx),0xffffff,(p,q,o)=>{const t=at[k];o.copy(a).lerp(b,ease(0,.4,t)).lerp(c,ease(.6,1,t)*.8).multiplyScalar(mix(strand[k++%n],1,ease(.7,1,t)))},.12);
  return pack(m)
}

// A heap of snow, one unit wide and high: it hangs over the edge in soft tongues
// and carries two lumps. Anything tidier looks like a knitted hat.
function pileModel(){
  const m=sculpt(),r=[0,.55,.93,1.06,.9],y=[.8,.7,.34,-.02,-.2];
  m.add(patch(16,4,(a,j,v)=>{
    const b=ease(0,3,j),tongue=cos(a*4+.4),k=r[j]*(1+b*(.08*tongue+.07*sin(a*3+1)));
    v.set(cos(a)*k,y[j]+(j?.05*sin(a*3+.6)+.05*sin(a*2):0)-(j>1?.13*(tongue+.3):0),sin(a)*k)
  }),0xffffff,snowTint,.06);
  for(const [x,h,z,w,t] of [[.27,.72,.16,.56,.42],[-.36,.62,-.14,.5,.36]]){
    const g=new T.SphereGeometry(1,9,5,0,tau,0,PI*.62),p=g.attributes.position,v=V();
    for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);const k=1+.1*sin(v.x*4+x*9)*cos(v.z*4);p.setXYZ(i,v.x*w*k+x,v.y*t*k+h,v.z*w*k+z)}
    m.add(weld(g),0xffffff,snowTint,.06)
  }
  return pack(m)
}
// Dimples instead of a blue belly: this one turns over and over.
function snowballModel(){
  const m=sculpt(),g=new T.SphereGeometry(1,12,8),p=g.attributes.position,v=V();
  for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);v.multiplyScalar(1+.05*sin(v.x*5+1)*sin(v.y*6)+.045*sin(v.z*7+v.x*3));p.setXYZ(i,v.x,v.y,v.z)}
  m.add(weld(g),0xffffff,(q,n,c)=>c.lerp(rgb(0x9cc8f8),clamp((1.015-q.length())*9)*.7),.05);
  return pack(m)
}
function clodModel(u,w,rough){
  const m=sculpt(),g=new T.SphereGeometry(1,u,w),p=g.attributes.position,v=V();
  for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);v.multiplyScalar(1+rough*(sin(v.x*4+v.y*3)*cos(v.z*4+1)+.4*sin(v.z*7)));p.setXYZ(i,v.x*1.05,v.y*.9,v.z)}
  // It tumbles, so only a breath of blue below.
  m.add(weld(g),0xffffff,(q,n,c)=>c.lerp(rgb(0xa9cdf8),clamp(.1-n.y*.12)),.0);return pack(m)
}
// The same for a crowd: twelve points are enough for a crumb in the air.
function crumbModel(){
  const m=sculpt(),g=mergeVertices(new T.IcosahedronGeometry(1,0).deleteAttribute('normal').deleteAttribute('uv')),p=g.attributes.position;
  for(let i=0;i<p.count;i++){const k=1+.16*sin(i*2.3)+.08*cos(i*5.1);p.setXYZ(i,p.getX(i)*k,p.getY(i)*k*.92,p.getZ(i)*k)}
  g.computeVertexNormals();m.add(g,0xffffff,(q,n,c)=>c.lerp(rgb(0xa3c8f5),clamp(.2-n.y*.3)),.02);return pack(m)
}
// A dusting: a thin patch with a ragged edge, one unit wide, bent a little over what it lies on.
function dustModel(){
  const m=sculpt();m.add(patch(13,2,(a,j,v)=>{const k=j<2?j*.6:1+.24*sin(a*3+1)+.16*sin(a*5);v.set(cos(a)*k*1.15,j?j<2?.2+.05*sin(a*4):-.2*k*k:.26,sin(a)*k*.85)}),0xffffff,(p,n,c)=>c.lerp(rgb(0xb9d6fa),clamp((hypot(p.x,p.z)-.75)*.9)),.05);return pack(m)
}
// A blanket of snow over a back. `rows` are [z, middle, half width, half height].
function blanketModel(rows,z0,lz,la){
  const m=sculpt(),at=(z,k)=>{let i=0;while(i<rows.length-2&&z>rows[i+1][0])i++;const a=rows[i],b=rows[i+1];return mix(a[k],b[k],clamp((z-a[0])/(b[0]-a[0])))};
  const r=[0,.52,.84,1.02],up=[.034,.032,.022,-.014];
  m.add(patch(18,3,(a,j,v)=>{
    const wob=1+(j?.15*sin(a*3+.6)+.09*sin(a*5+1.4):0),z=z0+cos(a)*r[j]*lz*wob,k=sin(a)*r[j]*la*wob;
    const rx=at(z,2)+up[j]+.006*sin(a*4)*j,ry=at(z,3)+up[j];v.set(-sin(k)*rx,at(z,1)+cos(k)*ry,z)
  }),0xffffff,snowTint,.06);
  return pack(m)
}
function daisyModel(){
  const m=sculpt(),pos=[],idx=[],leaf=[],li=[],n=10,ray=(list,ids,a,l,w,y0,y1,y2)=>{
    const c=cos(a),s=sin(a),o=list.length/3,put=(r,q,y)=>list.push(c*r-s*q,y,s*r+c*q);
    put(l*.12,0,y0);put(l*.66,-w,y1);put(l*.66,w,y1);put(l*.97,-w*.52,y2);put(l*.97,w*.52,y2);ids.push(o,o+2,o+1,o+1,o+2,o+3,o+2,o+4,o+3)
  };
  for(let i=0;i<n;i++)ray(pos,idx,i/n*tau+.05*sin(i*3),1+.05*sin(i*5),.23,.1,.2+.05*(i%2),.12+.08*(i%3));
  for(let i=0;i<3;i++)ray(leaf,li,i/3*tau+.4,1.28,.26,.0,.02,-.12);
  m.add(twoSided(pos,idx),0xffffff,(p,q,c)=>c.lerp(rgb(0xffd3e4),1-ease(.25,.7,hypot(p.x,p.z))),.1);
  m.add(twoSided(leaf,li),0x57b23c,null,.2);
  m.add(new T.SphereGeometry(1,8,4,0,tau,0,PI/2).scale(.34,.3,.34).translate(0,.1,0),0xffc21a,(p,q,c)=>c.lerp(rgb(0xf08a10),clamp(.6-q.y)),.1);
  return pack(m)
}
// A pigeon feather along X that hangs down on both sides of a nose. +Y looks up
// from it. The edges are torn in two places, or it would be a leaf.
function featherModel(){
  const m=sculpt(),pos=[],idx=[],n=11,len=[0,.1,.2,.32,.44,.47,.6,.72,.75,.88,.96,1];
  const one=[.003,.013,.022,.027,.031,.019,.03,.033,.02,.026,.017,.001],two=[.003,.01,.02,.026,.028,.029,.031,.02,.031,.026,.015,.001];
  const bow=x=>-1.6*x*x*(x>0?.62:1);
  for(let j=0;j<=n;j++){
    const x=mix(-.115,.15,len[j]),lean=.02*(1-pow(len[j],6));
    pos.push(x+lean,bow(x)-.007,-one[j],x,bow(x)+.002,0,x+lean,bow(x)-.007,two[j])
  }
  for(let j=0;j<n;j++)for(let i=0;i<2;i++){const a=j*3+i;idx.push(a,a+1,a+3,a+1,a+4,a+3)}
  const light=rgb(0xffffff),mid=rgb(0xd3dbe8),dark=rgb(0x56617a);
  // The light of one smooth blade, or the torn edges would shine like tin.
  const vane=twoSided(pos,idx),vn=vane.attributes.normal;
  for(let i=0;i<vn.count;i++){const u=i<vn.count/2?1:-1,q=1.3*vane.attributes.position.getX(i)*u,l=hypot(q,1);vn.setXYZ(i,q/l,u/l,0)}
  m.add(vane,0xffffff,(p,k,c)=>{
    const s=(p.x-(abs(p.z)>.0015?.02:0)+.115)/.265;
    c.copy(light).lerp(mid,ease(.12,.4,s)).lerp(dark,max(ease(.62,.7,s)*ease(.93,.84,s),.75*ease(.4,.45,s)*ease(.56,.48,s))*.92)
  },.06);
  // The quill sticks out of the down.
  const q=[],qi=[];for(let j=0;j<=5;j++){const x=mix(-.165,.14,j/5),w=mix(.0034,.0012,j/5);q.push(x,bow(x)+.0045,-w,x,bow(x)+.0045,w)}
  for(let j=0;j<5;j++){const a=j*2;qi.push(a,a+1,a+2,a+1,a+3,a+2)}
  m.add(twoSided(q,qi),0xfff6e2,null,.05);
  return pack(m)
}
// A water balloon with its knot towards +Y. The colour comes with the copy.
function balloonModel(){
  const m=sculpt(),g=new T.SphereGeometry(1,11,8),p=g.attributes.position,v=V();
  for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);const k=1-.2*ease(.1,1,v.y);p.setXYZ(i,v.x*k,v.y*(v.y>0?1.12:.95),v.z*k)}
  m.add(weld(g),0xffffff,(q,n,c)=>c.multiplyScalar(mix(.85,1.0,ease(-.9,.4,n.y))),.04);
  m.add(new T.ConeGeometry(.2,.26,6,1,true).translate(0,1.2,0).rotateY(.3),0xffffff,(q,n,c)=>c.multiplyScalar(.75),.1);
  return pack(m)
}

// ---- Where things sit on a head ------------------------------------------
// All in the space of the node `Head`, measured on the models, fur included.
//   bow, pile, flower [x,y,z, tilt forward, tilt to the side, size…]
//   comb {z,far,top,round,long,wide} the wet quiff; the girl has none, a hat lies there
//   skull [x,y,z, rx,ry,rz] and `paths` [around, from, to] for running drops:
//   they leave above the eyes, or it would look like crying
const dogBack=[[-.24,.008,.045,.05],[-.21,.008,.07,.08],[-.112,.015,.079,.094],[-.014,.009,.077,.097],[.049,-.005,.09,.117],[.103,-.014,.096,.134],[.151,-.013,.094,.144]];
const catBack=[[-.235,-.002,.05,.06],[-.203,-.001,.096,.107],[-.16,.005,.112,.124],[-.092,.001,.111,.127],[-.031,-.002,.111,.126],[.042,-.005,.115,.133],[.105,-.003,.116,.141]];
const furry={bow:[0,.128,.012,.02,0,.94],comb:{z:.008,far:.05,top:.106,round:3.4,long:.105,wide:1.05},pile:[0,.092,-.004,.04,.05,.094,.108,.094,.012],
  flower:[.03,.11,.056,.82,-.3,.072],skull:[0,.012,-.006,.126,.112,.108],paths:[[.62,.45,1.12],[-.75,.4,1.1],[2.2,.5,1.9],[-2.35,.45,1.95],[.05,.35,1.0],[3.1,.5,1.7]],
  nose:[0,-.006,.121,.6,-.17,1],dollop:[0,-.01,.118,.021],flank:.118};
const mounts={
  dog:Object.assign({},furry,{bow:[0,.148,-.062,-.12,0,1.02],comb:{z:-.002,far:.062,top:.146,round:3.2,long:.125,wide:1.2},pile:[0,.096,-.012,0,.06,.126,.12,.128,.062],
    flower:[.045,.14,.064,.86,-.34,.08],skull:[0,.036,-.01,.122,.122,.122],nose:[0,.004,.196,.45,-.14,.95],dollop:[0,-.006,.168,.026],flank:.09}),
  cat:furry,red:furry,
  girl:Object.assign({},furry,{bow:[0,.148,-.012,-.06,0,.96],comb:null,pile:[0,.112,-.012,0,.05,.094,.09,.098,.02],
    flower:[.06,.112,.078,.98,-.4,.074],skull:[0,0,.004,.113,.147,.118],paths:[[.75,.35,.95],[-.8,.4,.95],[2.3,.4,1.9],[-2.2,.45,1.9],[.02,.3,.72],[3.1,.4,1.7]],
    nose:[0,-.048,.135,.7,-.14,.72],dollop:null,flank:0})
};
// The frog hat is thicker than hair.
const hatted=Object.assign({},mounts.girl,{bow:[0,.17,-.028,-.1,0,.98],pile:[0,.137,-.026,0,.05,.098,.085,.092,.012]});
// Root, middle and point of a lock, and the hair that flies off in a fright.
const coats={dog:[0x74737a,0xdedde2,0xffffff,0xf1f0f5,0x9a9ba8],cat:[0xb3977f,0xf3dfc9,0xffffff,0xfff4e6,0xb9a795],red:[0x9c4715,0xf09437,0xffedc4,0xffd9a6,0xd9762a],girl:[0x5d4026,0xa87c4c,0xffe6b8,0xe9cba0,0x9c7447]};
// Where a wet body lets go of the drops: [head 0 or back 1, up, ahead, half width, half
// height, seconds behind the head, how much forward, share]. For the girl it all lies flat.
const wheels={
  dog:[[0,.03,-.005,.125,.12,0,.95,1.15],[1,.002,.03,.09,.12,.04,.1,1],[1,.008,-.2,.07,.08,.08,-.85,.95]],
  cat:[[0,.012,0,.122,.108,0,.85,1],[1,-.001,.02,.114,.13,.04,.05,.9],[1,.002,-.18,.105,.116,.08,-.8,.8]],
  girl:[[0,.05,0,.125,.125,0,.25,1],[1,.22,0,.15,.12,.05,0,.8]]
};wheels.red=wheels.cat;
// Five locks on every wheel, and each draws a line of drops into the air.
const JETS=5,jets=[-1.7,-.85,0,.85,1.7];
// The cheek of the girl, measured from the middle of her head: by height, then by angle.
const cheekY=[-.09,-.07,-.05,-.03,-.01],cheekR=[[.0915,.0928,.0922,.09],[.0987,.1017,.1006,.099],[.0976,.1013,.1019,.1022],[.0964,.0988,.1026,.1006],[.0963,.0981,.1012,.1023]];
function cheekAt(y,a,side,out){
  const v=clamp((y-cheekY[0])/.02,0,3.999),u=clamp((a-.436)/.1745,0,2.999),j=v|0,i=u|0,p=cheekR[j],q=cheekR[j+1],k=u-i;
  const r=mix(mix(p[i],p[i+1],k),mix(q[i],q[i+1],k),v-j)+.0032+plump;return out.set(side*sin(a)*r,y,cos(a)*r)
}
let plump=0;
const rubber=[0xff4c8b,0xffd816,0x2cc4ff,0x9d63ff,0xff8f2a,0x4fdc3d].map(rgb);

// ---- Flat things ----------------------------------------------------------
const outline=(n,f)=>Array.from({length:n},(_,i)=>f(i/n*tau,i));
const shapes={
  star:outline(10,(a,i)=>({x:sin(a)*(i%2?.5:1),y:cos(a)*(i%2?.5:1)})),
  heart:outline(18,a=>({x:.98*pow(sin(a),3),y:(13*cos(a)-5*cos(2*a)-2*cos(3*a)-cos(4*a))/16.5+.12})),
  ray:outline(8,(a,i)=>({x:.13*sin(a)*(cos(a)<0?.55:1),y:cos(a)})),
  glint:outline(8,(a,i)=>({x:sin(a)*(i%2?.2:1),y:cos(a)*(i%2?.2:1)})),
  feather:[[0,-1.25],[.1,-.8],[.3,-.5],[.33,-.05],[.24,.05],[.34,.3],[.27,.75],[.04,1.1],[-.2,.85],[-.31,.35],[-.2,.2],[-.3,-.2],[-.24,-.6],[-.07,-.82]].map(([x,y])=>({x,y})),
  blade:[[0,-1.1],[.16,-.4],[.17,.25],[.05,1.1],[-.13,.3],[-.13,-.4]].map(([x,y])=>({x,y})),
  petal:[[0,-.75],[.36,-.25],[.5,.3],[.27,.68],[0,.5],[-.27,.68],[-.5,.3],[-.36,-.25]].map(([x,y])=>({x,y}))
};
const CLOUD=1,STAR=2,RING=3,RAY=4,FLAKE=5,LEAF=6,HAIR=7,FLASH=8,HEART=9;
// And what flies by the hundred.
const WATER=1,CRUMB=2,MIST=3,DAB=4,LAIN=5;

export function makeAnticProps({scene,season='summer',lightDevice=false}){
  const winter=season==='winter',names=['girl','dog','cat','red'];
  const matte=new T.MeshLambertMaterial({vertexColors:true});
  const veil=new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide});veil.forceSinglePass=true;

  // ---- Two growing batches. A full shower of snow comes close to their limit
  // of 7600 triangles, everything else stays far below.
  const store=(points,triangles,rgba)=>{
    const g=new T.BufferGeometry(),I=triangles*3,b={P:new Float32Array(points*3),C:new Uint8ClampedArray(points*rgba),I:new Uint16Array(I),N:rgba===4?null:new Float32Array(points*3),v:0,i:0,V:points,Imax:I,g};
    const put=(name,a,n,norm)=>{const q=new T.BufferAttribute(a,n,norm);q.setUsage(T.DynamicDrawUsage);q.span={start:0,count:0};name?g.setAttribute(name,q):g.setIndex(q);return q};
    b.parts=[put('position',b.P,3),put('color',b.C,rgba,true),put('',b.I,1)];if(b.N)b.parts.push(put('normal',b.N,3));
    g.setDrawRange(0,0);return b
  };
  const hard=store(3900,4720,3),film=store(3300,2900,4);
  const solid=new T.Mesh(hard.g,matte),soft=new T.Mesh(film.g,veil);
  solid.name='AnticThings';soft.name='AnticSoft';solid.receiveShadow=true;soft.renderOrder=6;
  for(const m of [solid,soft]){m.frustumCulled=false;m.castShadow=false;m.visible=false;scene.add(m)}
  function send(b,mesh){
    mesh.visible=b.i>0;b.g.setDrawRange(0,b.i);
    if(b.i)for(let k=0;k<b.parts.length;k++){const p=b.parts[k];p.span.count=k===2?b.i:b.v*p.itemSize;p.clearUpdateRanges();p.updateRanges.push(p.span);p.needsUpdate=true}
  }

  // A copy of a model under the matrix M. `shine` adds a wet highlight, which
  // follows the eye although the material is plain.
  const eye=V(0,1,5),half=V(),sun=V(-6.1,9,-5.7).normalize(),lamp=V(3,5,5).normalize(),plain=rgb(0xffffff);
  function stamp(m,M,tone=plain,shine=0){
    const b=hard,n=m.n,I=m.i;
    if(b.v+n>b.V||b.i+I.length>b.Imax)return;
    const W=M.elements,a=W[0],d=W[1],g=W[2],h=W[4],e=W[5],j=W[6],c=W[8],f=W[9],k=W[10],x=W[12],y=W[13],z=W[14],P=b.P,N=b.N,C=b.C,p=m.p,q=m.q,s=m.c;
    // Cofactors keep the normals right on things that are being squashed.
    const A=e*k-j*f,B=j*c-h*k,D=h*f-e*c,E=f*g-d*k,F=a*k-g*c,H=d*c-a*f,J=d*j-g*e,K=g*h-a*j,L=a*e-d*h;
    // Half way between the eye and a light above her shoulder, so it always shows.
    if(shine)half.set(eye.x-x,eye.y-y,eye.z-z).normalize().multiplyScalar(1.25).add(lamp).add(sun).normalize();
    for(let i=0,o=b.v*3;i<n*3;i+=3,o+=3){
      const u=p[i],v=p[i+1],w=p[i+2],r=q[i],t=q[i+1],l=q[i+2];
      P[o]=a*u+h*v+c*w+x;P[o+1]=d*u+e*v+f*w+y;P[o+2]=g*u+j*v+k*w+z;
      const nx=A*r+E*t+J*l,ny=B*r+F*t+K*l,nz=D*r+H*t+L*l;N[o]=nx;N[o+1]=ny;N[o+2]=nz;
      let add=0;if(shine){const f0=max(0,(nx*half.x+ny*half.y+nz*half.z)/(hypot(nx,ny,nz)||1));add=255*shine*pow(f0,18)}
      C[o]=s[i]*tone.r+add;C[o+1]=s[i+1]*tone.g+add;C[o+2]=s[i+2]*tone.b+add
    }
    for(let i=0,o=b.i,v=b.v;i<I.length;i++,o++)b.I[o]=I[i]+v;
    b.v+=n;b.i+=I.length
  }
  const M=new T.Matrix4(),seat=new T.Matrix4(),E=new T.Euler(0,0,0,'YXZ'),Q=new T.Quaternion(),Q2=new T.Quaternion(),S3=V(),O3=V(),v3=V(),X3=V(),Y3=V(),Z3=V();
  const place=(out,x,y,z,ry=0,rx=0,rz=0,sx=1,sy=sx,sz=sx)=>out.compose(O3.set(x,y,z),Q.setFromEuler(E.set(rx,ry,rz)),S3.set(sx,sy,sz));
  const within=(out,parent,x,y,z,ry,rx,rz,sx,sy,sz)=>place(out,x,y,z,ry,rx,rz,sx,sy,sz).premultiply(parent);

  // ---- Soft things, all turned to the eye
  const right=V(1,0,0),up=V(0,1,0),back=V(0,0,1),gleam=V(-.5,.86,0),white=rgb(0xffffff),cream=rgb(0xfffbea),ink=rgb(winter?0x4a5f8d:0x2c3830),frost=rgb(0x9cc6f7);
  function dot(x,y,z,c,a){
    const b=film,i=b.v*3,j=b.v*4;
    b.P[i]=x;b.P[i+1]=y;b.P[i+2]=z;b.C[j]=c.r*255;b.C[j+1]=c.g*255;b.C[j+2]=c.b*255;b.C[j+3]=clamp(a)*255;return b.v++
  }
  const face=(x,y,z,p,q,c,a)=>dot(x+right.x*p+up.x*q,y+right.y*p+up.y*q,z+right.z*p+up.z*q,c,a);
  const soften=rgb(0xffffff),tri=(a,b,c)=>{const I=film.I;I[film.i++]=a;I[film.i++]=b;I[film.i++]=c};
  const room=(points,triangles)=>film.v+points<=film.V&&film.i+triangles*3<=film.Imax;
  function cloud(x,y,z,r,c,rim,a,n=8){
    if(r<.002||a<.01||!room(1+2*n,3*n))return;
    // Its light middle sits high, like on a real little cloud.
    soften.copy(c).lerp(rim,.32);const o=face(x,y,z,0,r*.22,c,a);
    for(let k=0;k<2;k++)for(let i=0;i<n;i++){const q=i/n*tau,d=r*(k?1:.66);face(x,y,z,cos(q)*d,sin(q)*d,k?rim:soften,k?0:a*.9)}
    for(let i=0;i<n;i++){const j=(i+1)%n,p=o+1;tri(o,p+i,p+j);tri(p+i,p+n+i,p+n+j);tri(p+n+j,p+j,p+i)}
  }
  function ground(x,z,r,a,n=10){
    if(a<.01||!room(n+1,n))return;
    const o=dot(x,floorY+.007+heightAt(x,z),z,ink,a);for(let i=0;i<n;i++){const p=x+cos(i/n*tau)*r,q=z+sin(i/n*tau)*r;dot(p,floorY+.007+heightAt(p,q),q,ink,0)}
    for(let i=0;i<n;i++)tri(o,o+1+i,o+1+(i+1)%n)
  }
  // A cut-out with a light middle and, if asked for, a pale rim like a sticker.
  // `thin` below 1 shows it from the side while it tumbles.
  function cut(shape,x,y,z,size,angle,c,middle,rim,a,thin=1){
    const s=shapes[shape],n=s.length;
    if(size<.001||a<.01||!room(rim?3*n+1:n+1,rim?3*n:n))return;
    const ca=cos(angle)*size,sa=sin(angle)*size,o=face(x,y,z,0,0,middle,a);
    for(let row=0;row<(rim?3:1);row++){const k=row===2?1.3:1;for(let i=0;i<n;i++){const u=s[i].x*thin*k,w=s[i].y*k;face(x,y,z,u*ca-w*sa,u*sa+w*ca,row?rim:c,a)}}
    for(let i=0;i<n;i++){const j=(i+1)%n,p=o+1+n;tri(o,o+1+i,o+1+j);if(rim){tri(p+i,p+n+i,p+n+j);tri(p+n+j,p+j,p+i)}}
  }
  function hoop(x,y,z,r,w,c,a,n=20){
    if(a<.01||!room(3*n,4*n))return;
    const o=film.v;
    for(let i=0;i<n;i++){const p=cos(i/n*tau),q=sin(i/n*tau);face(x,y,z,p*(r-w),q*(r-w),cream,0);face(x,y,z,p*r,q*r,c,a);face(x,y,z,p*(r+w*.5),q*(r+w*.5),cream,0)}
    for(let i=0;i<n;i++){const p=o+i*3,q=o+(i+1)%n*3;for(let k=0;k<2;k++){tri(p+k,p+k+1,q+k+1);tri(q+k+1,q+k,p+k)}}
  }
  // A curved hair, thin at both ends.
  const strokes=[[-.5,-.17,0]].concat(...[-.27,0,.27].map(x=>[-1,1].map(k=>[x,.11-1.1*x*x,k])),[[.5,-.17,0]]);
  function hair(x,y,z,l,angle,c,a){
    if(!room(8,6))return;
    const ca=cos(angle),sa=sin(angle),o=film.v,w=l*.05;
    for(let i=0;i<8;i++){const q=strokes[i],u=q[0]*l,s=q[1]*l+q[2]*w;face(x,y,z,u*ca-s*sa,u*sa+s*ca,c,a)}
    for(let i=0;i<6;i++)tri(o+i,o+i+1,o+i+2)
  }

  // A drop of clear water shows the world upside down: dark above, bright below, and one
  // hard spark where the sun is. (c,s) is the way it goes on the screen, `long` its tail.
  const deep=rgb(winter?0x5f93c4:0x2b86b8),pale=rgb(0xf3fdff),clear=rgb(0xa9dff6),wet=rgb(0),ringC=[],ringS=[],hexC=[],hexS=[],along8=[1,.74,.02,-.52,-1,-.52,.02,.74],wide8=[0,.7,1,.56,0,-.56,-1,-.7];for(let i=0;i<8;i++){ringC.push(cos(i/8*tau));ringS.push(sin(i/8*tau));if(i<6){hexC.push(cos(i/6*tau));hexS.push(sin(i/6*tau))}}
  function glob(x,y,z,r,c,s,long,a){
    if(r<.001||a<.02||!room(13,10))return;
    // Round when it rests, a tear when it flies.
    const w=r/sqrt(max(1,long*.75)),f=min(1,(long-1)*1.4),o=face(x,y,z,-c*r*(long-1)*.2,-s*r*(long-1)*.2,clear,a*.55);
    for(let i=0;i<8;i++){
      const u=mix(ringC[i],along8[i],f),l=u*(u<0?r*long:r),d=mix(ringS[i],wide8[i],f)*w,p=l*c-d*s,q=l*s+d*c;
      wet.copy(deep).lerp(pale,ease(.75,-.85,q/(abs(p)+abs(q)+1e-6)*1.25));face(x,y,z,p,q,wet,a*(i===4&&long>1.4?.3:.92))
    }
    for(let i=0;i<8;i++)tri(o,o+1+i,o+1+(i+1)%8);
    const p=gleam.x*w*.42,q=gleam.y*w*.42,g=w*.27,h=g*min(2.2,long),b=film.v;
    face(x,y,z,p+c*h,q+s*h,white,a);face(x,y,z,p-s*g,q+c*g,white,a);face(x,y,z,p-c*h,q-s*h,white,a);face(x,y,z,p+s*g,q-c*g,white,a);tri(b,b+1,b+2);tri(b,b+2,b+3)
  }
  // Too small for all that: a bright stroke with a dark side.
  function dash(x,y,z,r,c,s,long,a,edge,core){
    if(!room(5,4))return;
    const l=r*long,o=face(x,y,z,c*r,s*r,core,a);face(x,y,z,-s*r,c*r,edge,a*.85);face(x,y,z,s*r,-c*r,edge,a*.85);face(x,y,z,-c*l*2,-s*l*2,core,0);face(x,y,z,0,0,core,a);
    tri(o,o+1,o+4);tri(o,o+4,o+2);tri(o+1,o+3,o+4);tri(o+4,o+3,o+2)
  }
  function mist(x,y,z,r,c,a){
    if(r<.002||a<.01||!room(13,18))return;
    const o=face(x,y,z,0,r*.1,c,a);
    for(let k=0;k<2;k++)for(let i=0;i<6;i++){const d=r*(k?1.06:.56);face(x,y,z,hexC[i]*d,hexS[i]*d,c,k?0:a*.62)}
    for(let i=0;i<6;i++){const j=(i+1)%6,p=o+1;tri(o,p+i,p+j);tri(p+i,p+6+i,p+6+j);tri(p+6+j,p+j,p+i)}
  }
  // On the ground: a drop bursts into a little crown and is gone.
  function ripple(x,z,r,c,a){
    if(!room(18,24))return;
    const o=film.v,y=floorY+.012+heightAt(x,z);
    for(let k=0;k<3;k++)for(let i=0;i<6;i++){const d=r*(.45+k*.275);dot(x+hexC[i]*d,y,z+hexS[i]*d,c,k===1?a:0)}
    for(let k=0;k<2;k++)for(let i=0;i<6;i++){const j=(i+1)%6,p=o+k*6;tri(p+i,p+6+i,p+6+j);tri(p+6+j,p+j,p+i)}
  }
  // A star cut from gold: every facet has its own light, therefore it needs no pale rim.
  const amber=rgb(0xe07a00),honey=rgb(0xffbe1c),lemon=rgb(0xfff3a0),bark=rgb(0x9a4a00);
  function star(x,y,z,size,angle,a,thin=1){
    if(size<.002||a<.02||!room(41,20))return;
    const s=shapes.star,ca=cos(angle)*size,sa=sin(angle)*size,o=face(x,y,z,0,0,bark,a);
    for(let i=0;i<10;i++){const u=s[i].x*thin*1.2,w=s[i].y*1.2;face(x,y,z,u*ca-w*sa,u*sa+w*ca,bark,a)}
    for(let i=0;i<10;i++)tri(o,o+1+i,o+1+(i+1)%10);
    for(let i=0;i<10;i++){
      const A=s[i],B=s[(i+1)%10],px=A.x*thin*ca-A.y*sa,py=A.x*thin*sa+A.y*ca,qx=B.x*thin*ca-B.y*sa,qy=B.x*thin*sa+B.y*ca;
      const l=((px+qx)*gleam.x+(py+qy)*gleam.y)/(hypot(px+qx,py+qy)||1);wet.copy(amber).lerp(honey,ease(-.9,.0,l)).lerp(lemon,ease(.1,1,l));
      const v=face(x,y,z,0,0,wet,a);face(x,y,z,px,py,wet,a);face(x,y,z,qx,qy,wet,a);tri(v,v+1,v+2)
    }
  }
  // A plump heart: dark rim, light from above, one highlight.
  const spot=[[-.62,.36],[-.42,.66],[-.24,.62],[-.5,.3]],wine=rgb(0xb3123f),rosy=rgb(0xff9fae);
  function heart(x,y,z,size,angle,c,m,a){
    const s=shapes.heart,n=s.length;if(size<.002||a<.02||!room(2*n+6,2*n+2))return;
    const ca=cos(angle)*size,sa=sin(angle)*size;
    for(let row=0;row<2;row++){
      const o=row?face(x,y,z,-.26*ca-.34*sa,-.26*sa+.34*ca,m,a):face(x,y,z,0,0,wine,a),k=row?1:1.16;
      for(let i=0;i<n;i++){const u=s[i].x*k,w=s[i].y*k;face(x,y,z,u*ca-w*sa,u*sa+w*ca,row?c:wine,a)}
      for(let i=0;i<n;i++)tri(o,o+1+i,o+1+(i+1)%n)
    }
    const o=film.v;for(let i=0;i<4;i++){const q=spot[i];face(x,y,z,q[0]*ca-q[1]*sa,q[0]*sa+q[1]*ca,white,a*.92)}tri(o,o+1,o+2);tri(o,o+2,o+3)
  }

  const models={loop:loopModel(),knot:knotModel(),tail:tailModel(),feather:featherModel(),clod:clodModel(10,7,.1),lump:clodModel(6,4,.2),crumb:crumbModel()},locks={};
  if(winter)models.dust=dustModel();
  for(const h of names)if(h!=='girl')locks[h]=lockModel(coats[h][0],coats[h][1],coats[h][2]);
  if(winter){models.pile=pileModel();models.ball=snowballModel();models.dog=blanketModel(dogBack,-.07,.17,1.2);models.cat=models.red=blanketModel(catBack,-.065,.165,1.12)}
  else{models.daisy=daisyModel();models.balloon=balloonModel()}
  // Snow on the shoulders of the girl, and some that stuck to her long hair.
  const shoulders=[[-.112,.292,-.006,.05,.026,.06],[.112,.292,-.006,.052,.028,.058],[.03,.16,-.152,.06,.05,.026]];

  // ---- The heroes. `lag` is a point above the head that comes late: from it the
  // bow and the tuft know how to sway.
  const PAST=18,COAT=lightDevice?26:40;
  const fresh=()=>({root:null,points:null,rest:null,fore:new T.Matrix4(),head:null,back:null,here:false,at:V(),tip:V(),lag:V(),vx:0,vy:0,vz:0,moved:false,sway:0,nod:0,lift:0,
    tuft:0,hair:0,hv:0,kiss:0,side:1,kissAge:9,dizzy:0,whirl:0,wring:0,asked:false,ran:false,coat:0,on:0,shed:new Uint8Array(COAT),beat:0,when:new Float32Array(PAST),how:new Float32Array(3*PAST),haste:new Float32Array(3*PAST),wind:0,past:new Float32Array(5),was:new Float32Array(3),loud:new Float32Array(3),owe:new Float32Array(3),cap:0,capAge:9,feather:0,noseAge:9,loose:false,from:new T.Matrix4(),runs:new Float32Array(8)});
  const heroes={};for(const h of names)heroes[h]=fresh();
  // `points` are the places a model offers to be touched, see lili.js; without them the joints
  // will do. A back may bend and twist in the middle, and the joint knows only the rump: from
  // three of the points one can tell how the shoulders lie. `rest` is how they lay at first.
  const seenAt=(q,out)=>out.setFromMatrixPosition(q.matrixWorld),A3=V(),B3=V(),C3=V(),turned=new T.Matrix4();
  function plane(out,a,b,c,s=1){
    Z3.subVectors(c,a).normalize();X3.subVectors(b,a).cross(Z3).normalize();Y3.crossVectors(Z3,X3);
    return out.makeBasis(X3.multiplyScalar(s),Y3.multiplyScalar(s),Z3.multiplyScalar(s)).setPosition(a)
  }
  function adopt(hero,root,points){
    const o=heroes[hero];if(!o)return;
    const same=root&&o.root===root;
    o.root=root||null;o.points=root&&points||null;o.head=o.back=null;o.here=o.moved=false;if(!root)return;
    // The girl has a group and a mesh of the same name; both stand in one place.
    o.head=root.getObjectByName('Head')||null;o.back=root.getObjectByName('Spine')||root.getObjectByName('Trunk')||null;
    if(same&&o.rest)return;
    o.rest=null;const p=o.points;
    if(o.back&&p&&p.back&&p.nape&&p.chest&&hero!=='girl'){
      root.updateWorldMatrix(true,true);turned.copy(o.back.matrixWorld).invert();
      o.rest=plane(new T.Matrix4(),seenAt(p.back,A3).applyMatrix4(turned),seenAt(p.nape,B3).applyMatrix4(turned),seenAt(p.chest,C3).applyMatrix4(turned)).invert()
    }
  }
  // A model may be hidden, or at home in the flat, which is another scene.
  function present(o){
    let q=o.head;if(!q)return false;
    for(;q;q=q.parent){if(!q.visible)return false;if(q===scene)return true}
    return false
  }
  // The place `z` of the back, between the rump and the shoulders.
  const slab=new T.Matrix4();
  function spine(o,z){
    const a=o.back.matrixWorld;if(!o.rest)return a;
    const k=ease(-.13,.08,z);if(k<=0)return a;if(k>=1)return o.fore;
    const p=a.elements,q=o.fore.elements,r=slab.elements;for(let i=0;i<16;i++)r[i]=mix(p[i],q[i],k);return slab
  }
  // How far v3 goes along an axis of the matrix.
  const along=(H,i)=>{const e=H.elements;return (v3.x*e[i]+v3.y*e[i+1]+v3.z*e[i+2])/(hypot(e[i],e[i+1],e[i+2])||1)};
  function follow(o,dt,m){
    o.here=present(o);if(!o.here){o.moved=false;return}
    o.head.updateWorldMatrix(true,false);if(o.back)o.back.updateWorldMatrix(true,false);
    if(o.rest){
      const p=o.points,e=o.back.matrixWorld.elements;p.back.updateWorldMatrix(true,false);p.nape.updateWorldMatrix(true,false);p.chest.updateWorldMatrix(true,false);
      plane(o.fore,seenAt(p.back,A3),seenAt(p.nape,B3),seenAt(p.chest,C3),hypot(e[0],e[1],e[2])).multiply(o.rest)
    }
    const H=o.head.matrixWorld;o.at.set(0,m.bow[1],0).applyMatrix4(H);v3.set(0,m.bow[1]+.16,.03).applyMatrix4(H);
    if(!o.moved||v3.distanceToSquared(o.tip)>.5){o.lag.copy(v3);o.vx=o.vy=o.vz=0;o.moved=true}
    else if(dt>0){
      const n=max(1,Math.ceil(dt*70)),h=dt/n,sx=(v3.x-o.tip.x)/dt,sy=(v3.y-o.tip.y)/dt,sz=(v3.z-o.tip.z)/dt;
      for(let i=0;i<n;i++){
        const k=(i+1)/n,x=mix(o.tip.x,v3.x,k),y=mix(o.tip.y,v3.y,k),z=mix(o.tip.z,v3.z,k);
        o.vx+=((x-o.lag.x)*210-(o.vx-sx)*7)*h;o.vy+=((y-o.lag.y)*260-(o.vy-sy)*9)*h;o.vz+=((z-o.lag.z)*210-(o.vz-sz)*7)*h;
        o.lag.x+=o.vx*h;o.lag.y+=o.vy*h;o.lag.z+=o.vz*h
      }
    }
    o.tip.copy(v3);
    v3.subVectors(o.lag,o.tip);o.sway=clamp(along(H,0)*5,-.7,.7);o.lift=clamp(along(H,4)*4,-.5,.5);o.nod=clamp(along(H,8)*5,-.7,.7)
  }
  const mount=h=>winter&&h==='girl'?hatted:mounts[h];

  // ---- The one bow
  const bow={hero:'',mode:'',age:0,x:0,y:0,z:0,s:1,turn:new T.Quaternion()};
  function wear(hero){
    hero=heroes[hero]?hero:'';if(hero===bow.hero)return;
    const near=bow.mode==='on'&&hero&&heroes[hero].here&&hypot(heroes[hero].at.x-bow.x,heroes[hero].at.y-bow.y,heroes[hero].at.z-bow.z)<2.6;
    // By touch it hops over; from far away it just pops up again.
    if(bow.mode==='on'&&!hero){poof(bow.x,bow.y,bow.z,pinks,6);bow.mode='away'}
    else if(hero)bow.mode=near?'hop':'on';
    bow.hero=hero;bow.age=0
  }
  const pinks=[rgb(0xffe3ee),rgb(0xff8fb8)];
  function tie(x,y,z,q,s,sx,sy,wag,droop,nod){
    seat.compose(O3.set(x,y,z),q,S3.set(s*sx,s*sy,s*sx));
    for(let i=0;i<2;i++){
      const k=i?-1:1,flap=.24+k*wag*.8+droop;
      // Turned half way round Y the same loop looks to the other side.
      stamp(models.loop,within(M,seat,0,0,0,i?PI:0,0,flap,1),plain,.32);
      stamp(models.tail,within(M,seat,k*.012,-.012,-.022,i?PI:0,(i?1:-1)*(.34+nod*.5),-1.98+k*wag*1.3-droop,.98),plain,.2)
    }
    stamp(models.knot,within(M,seat,0,.002,0,0,0,wag*.4,1),plain,.45)
  }
  // Snow on the same head lifts it.
  const poseAt=(o,m,out)=>{
    const high=winter&&o.cap>0?.085*pow(o.cap,.7)*ease(0,.3,o.capAge):0;
    within(out,o.head.matrixWorld,m[0],m[1]+high,m[2],0,m[3]+o.nod*.55,m[4]-o.sway*.55,1).decompose(X3,Q2,Y3);return (Y3.x+Y3.y+Y3.z)/3
  };
  function ribbon(dt,t){
    if(!bow.mode)return;
    bow.age+=dt;const a=bow.age;
    if(bow.mode==='away'){
      const u=a/.95;if(u>=1){bow.mode='';return}
      // Up like a butterfly, flapping with both loops.
      const s=bow.s*(1-ease(.55,1,u));Q2.copy(bow.turn).multiply(Q.setFromAxisAngle(Y3.set(0,1,0),u*7));
      tie(bow.x+.28*sin(u*5)*u,bow.y+1.15*u*(1.15-.4*u),bow.z+.2*u*cos(u*4),Q2,s,1,1,0,.55*sin(a*34),0);return
    }
    const o=heroes[bow.hero];if(!o||!o.here)return;
    const m=mount(bow.hero).bow,size=poseAt(o,m,M)*m[5];
    if(bow.mode==='hop'){
      const u=a/.42;
      if(u<1){
        const k=ease(0,1,u),q=4*u*(1-u);
        Y3.set(mix(bow.x,X3.x,k),mix(bow.y,X3.y,k)+.42*q,mix(bow.z,X3.z,k));Z3.copy(Y3);
        bow.turn.slerp(Q2,min(1,dt*6));Q2.copy(bow.turn).multiply(Q.setFromAxisAngle(Y3.set(0,1,0),k*tau));
        tie(Z3.x,Z3.y,Z3.z,Q2,mix(bow.s,size,k),1,1,0,.5*sin(a*30),0);return
      }
      bow.mode='on';bow.age=.3;poof(X3.x,X3.y,X3.z,pinks,4)
    }
    // Pops out of nothing, then breathes with every step of the head.
    const s=spring(a),wob=exp(-5*a)*sin(a*22)*.22;
    if(a<dt*1.5)poof(X3.x,X3.y,X3.z,pinks,5);
    bow.x=X3.x;bow.y=X3.y;bow.z=X3.z;bow.s=size;bow.turn.copy(Q2);
    tie(X3.x,X3.y,X3.z,Q2,size*max(.01,s),1+wob*.6-o.lift*.2,1-wob+o.lift*.5,-o.sway*.55+.02*sin(t*2.3),-o.lift*.9+.025*sin(t*3.1),o.nod)
  }

  // ---- A wet quiff where the tongue has been: all locks break to the side it went, like
  // one wave. Each is [ahead, aside, height, turn, lean].
  const crest=[[.35,.0,1.2,0,.05],[.85,.2,.8,.3,.5],[.75,-.3,.74,-.35,.34],[.2,.36,1.0,.25,-.05],[.1,-.34,.92,-.25,-.02],[-.15,.1,1.06,.1,-.24],[-.4,-.25,.8,-.3,-.42],[-.4,.45,.76,.4,-.3],[-.75,.1,.62,.1,-.7],[.45,.62,.66,.5,.2]];
  function comb(h,o,dt,t){
    const want=max(o.tuft,o.kiss),n=max(1,Math.ceil(dt*70)),d=dt/n;
    for(let i=0;i<n;i++){o.hv+=((want-o.hair)*230-o.hv*13)*d;o.hair+=o.hv*d}
    if(want<=0&&o.hair<.03){o.hair=o.hv=0;return}
    if(!o.here||o.hair<.02)return;
    // Under a heap of snow it has to lie down for a while.
    const c=mount(h).comb,k=clamp(o.hair,0,1.3)*(winter?1-ease(.05,.4,o.cap):1),stand=min(1,k),H=o.head.matrixWorld,s=o.side;
    if(k<.02)return;
    for(let i=0;i<crest.length;i++){
      const q=crest[i],x=q[1]*s*.05,z=q[0]*c.far,late=1+.14*i,shiver=.03*sin(t*21+i*1.7)+.015*sin(t*35+i*2.9);
      const rx=mix(-1.2,-q[4],ease(0,1,stand))-(shiver+o.nod*.8)*late,rz=(shiver*.7-o.sway*.8)*late;
      const l=c.long*q[2]*mix(.45,1,stand)*(k>1?k:1),w=.082*c.wide*mix(.8,1,stand)*mix(.7,1,q[2]);
      // Its own −Z is where it breaks: forward, and over to the side of the lick.
      within(M,H,x,c.top-c.round*(x*x+z*z)-.022-.03*(1-stand),c.z+z,PI+s*(.8+q[3]),rx,rz-s*.16*stand,w,l,w);stamp(locks[h],M,plain,.55);
      const g=ease(.5,.9,stand);if(g<.05||i>1)continue;
      hook(1,v3).applyMatrix4(M);
      // A drop hangs from the tip in front, the big wave twinkles now and then.
      if(i)glob(v3.x,v3.y-.012*g,v3.z,.0115*g,0,-1,1.5,1);
      else{const p=(t*.62+names.indexOf(h)*.3)%1,u=sin(PI*clamp(p*3.2));if(u>.02){v3.set(0,.95,.1).applyMatrix4(M);cut('glint',v3.x+back.x*.05,v3.y+back.y*.05,v3.z+back.z*.05,.045*u*g,.3+p*2,wetLight,white,null,1)}}
    }
  }
  // The cheek of the girl after a kiss of that kind: rosy and glossy, a broad stroke from
  // the corner of the mouth back to the ear. Never under the eye: that would be a tear.
  const stroke=[[-1.7,0,0],[-1,.16,0],[-.35,.42,.15],[.3,.5,.4],[.95,.22,.3],[1.5,0,0]],beads=[[.16,-1.15,.0058],[.98,1.0,.0044],[.72,-1.35,.0046]];
  const onCheek=(u,v,s,H)=>cheekAt(mix(-.084,-.05,u)+.013*sin(PI*u)*-.5+v*.0165*sqrt(max(0,1-pow(abs(2*u-1),4))),mix(.46,.98,u)-v*.03,s,v3).applyMatrix4(H);
  function smear(o,dt,t){
    o.kissAge+=dt;const k=max(o.kiss,o.tuft);if(k<=0||!o.here||!room(130,140))return;
    // A cheek that laughs is fuller: ask the model how far it stands out.
    plump=0;const c=o.points&&o.points.cheek&&o.points.cheek[o.side<0?0:1];
    if(c){c.updateWorldMatrix(true,false);seenAt(c,A3).applyMatrix4(turned.copy(o.head.matrixWorld).invert());cheekAt(A3.y,atan2(A3.x*o.side,A3.z),o.side,B3);plump=clamp(hypot(A3.x,A3.z)-hypot(B3.x,B3.z)+.0015,-.002,.02)}
    const H=o.head.matrixWorld,s=o.side,a=ease(0,.3,k),grow=ease(0,.22,o.kissAge),n=8,m=stroke.length,b=film.v;
    for(let i=0;i<=n;i++){
      const u=i/n*grow,e=ease(0,.14,i/n)*ease(1,.8,i/n);
      for(let j=0;j<m;j++){const q=stroke[j];onCheek(u,q[0],s,H);wet.copy(rosy).lerp(white,q[2]);dot(v3.x,v3.y,v3.z,wet,q[1]*a*(j&&j<m-1?e:0))}
      if(i)for(let j=0;j<m-1;j++){const p=b+i*m+j;tri(p-m,p-m+1,p+1);tri(p+1,p,p-m)}
    }
    // The light lies on it in one long and one short stroke, soft at the ends.
    for(let j=0;j<2;j++){
      const g=film.v,from=j?.73:.14,to=j?.9:.66,N=6;
      for(let i=0;i<=N;i++){const x=i/N,u=mix(from,to,x)*grow,w=(j?.26:.34)*sin(PI*x),e=sin(PI*x)*a;for(let l=-1;l<2;l++){onCheek(u,.62-.35*x*(j?0:1)+l*w,s,H);dot(v3.x+back.x*.002,v3.y+back.y*.002,v3.z+back.z*.002,white,l?0:e)}if(i)for(let l=0;l<2;l++){const q=g+i*3+l;tri(q-3,q-2,q+1);tri(q+1,q,q-3)}}
    }
    for(let i=0;i<beads.length;i++){const q=beads[i];if(q[0]>grow)continue;onCheek(q[0],q[1],s,H);glob(v3.x+back.x*.003,v3.y,v3.z+back.z*.003,q[2]*a,0,-1,1.1,1)}
    // One flash when it is fresh, later a twinkle.
    const f=o.kissAge<.5?sin(PI*clamp(o.kissAge*2)):.6*sin(PI*clamp(((o.kissAge-.5)*.7%1)*3.4));
    if(f>.03){onCheek(.8*grow,.9,s,H);cut('glint',v3.x+back.x*.02,v3.y+back.y*.02,v3.z+back.z*.02,.036*f*a,o.kissAge*1.3,wetLight,white,null,1)}
  }

  // ---- Snow, or drops and a daisy
  function wetOrWhite(h,o,dt,t){
    o.capAge+=dt;const k=o.cap;if(k<=0||!o.here)return;
    const m=mount(h),H=o.head.matrixWorld,g=spring(o.capAge*1.5+.03),fat=1.16-.16*g;
    if(winter){
      // It gets lower and smaller, but its top stays above the fur.
      const s=pow(k,.42),tall=pow(k,.7),p=m.pile;
      stamp(models.pile,within(M,H,p[0],p[1]+(1-tall)*p[8],p[2],.4,p[3],p[4]-o.sway*.1,p[5]*s*fat,max(.004,p[6]*tall*g),p[7]*s*fat));
      if(m.dollop&&k>.3){const q=ease(.3,.5,k)*g,d=m.dollop;stamp(models.clod,within(M,H,d[0],d[1],d[2],.3,.35,0,d[3]*q,d[3]*.62*q,d[3]*1.05*q))}
      if(!o.back)return;
      const B=spine(o,-.03),l=ease(.08,.7,k)*g;if(l<.03)return;
      if(models[h])stamp(models[h],within(M,B,0,(1-l)*-.03,-.075*(1-mix(.55,1,l)),0,0,0,mix(.8,1,l),mix(.82,1,l),mix(.55,1,l)));
      else for(let i=0;i<shoulders.length;i++){const p=shoulders[i];stamp(models.clod,within(M,B,p[0],p[1],p[2],i,0,0,p[3]*l,p[4]*l,p[5]*l))}
      return
    }
    const w=m.flower;
    stamp(models.daisy,within(M,H,w[0],w[1],w[2],.5,w[3]+o.nod*.4,w[4]-o.sway*.4,w[5]*g*ease(0,.16,k)*fat));
    // Drops stop and go on their way down, fewer and fewer of them.
    const S=m.skull,count=m.paths.length;
    for(let i=0;i<count+2;i++){
      const u=(t*(.42+.07*((i*5)%4))+i*.37)%1,was=o.runs[i];o.runs[i]=u;
      if(k<(i+.5)/(count+2.5))continue;
      const run=.72*ease(.05,.4,u)+.28*ease(.62,.95,u),size=ease(0,.14,u)*ease(1,.94,u)*g;
      if(i<count){
        const p=m.paths[i],a=p[0],q=mix(p[1],p[2],run),sq=sin(q),cq=cos(q),sa=sin(a),ca=cos(a);
        O3.set(S[0]+sa*sq*S[3],S[1]+cq*S[4],S[2]+ca*sq*S[5]);
        Z3.set(sa*sq/S[3],cq/S[4],ca*sq/S[5]).normalize();Y3.set(-sa*cq*S[3],sq*S[4],-ca*cq*S[5])
      }else{
        // Two more on the flanks of an animal.
        if(!m.flank||!o.back)continue;
        const s=i%2?1:-1,q=mix(.35,1.75,run),w=m.flank;O3.set(s*sin(q)*w,.004+cos(q)*(w+.012),s*.07-.05);Z3.set(s*sin(q),cos(q),0);Y3.set(-s*cos(q),sin(q),0)
      }
      const w=(.0105+.0035*(i%3))*size,W=i<count?H:spine(o,0);
      Z3.transformDirection(W);O3.applyMatrix4(W);Y3.transformDirection(W);
      const c=-(Y3.x*right.x+Y3.y*right.y+Y3.z*right.z),q=-(Y3.x*up.x+Y3.y*up.y+Y3.z*up.z),l=hypot(c,q)||1;
      if(u<was&&dt>0&&was>.5)launch(WATER,O3.x,O3.y,O3.z,0,-.2,0,.009,.6);
      // Behind his head it would shine through the ears: only what looks at us.
      if(Z3.dot(v3.set(eye.x-O3.x,eye.y-O3.y,eye.z-O3.z).normalize())>-.1)glob(O3.x+Z3.x*.004,O3.y+Z3.y*.004,O3.z+Z3.z*.004,w,c/l,q/l,1.25+.5*ease(.05,.3,u)*ease(.6,.4,u),1)
    }
  }

  // ---- What lies on somebody before he shakes himself: a sprinkling of snow, or beads.
  // [head 0 or back 1, place, the way up, size, when it goes, how it lies]
  function scatter(h){
    const m=mounts[h],list=[],S=m.skull,rows=h==='dog'?dogBack:catBack;let q=71;const any=()=>{q=(q*16807)%2147483647;return q/2147483647};
    for(let i=0;i<COAT;i++){
      // First the patches, then the grains round them.
      const big=i<14,r=big?.036+.018*any():.006+.007*any();
      if(i%5<2||h==='girl'){
        const a=i*2.4+any(),p=sqrt((i%13+.5)/13)*(h==='girl'?1.15:big?.62:1.05),sp=sin(p),cp=cos(p);
        list.push([0,S[0]+sin(a)*sp*S[3],S[1]+cp*S[4],S[2]+cos(a)*sp*S[5],sin(a)*sp,cp,cos(a)*sp,r,.2+.12*any(),any()*tau])
      }else{
        const z=mix(.145,-.225,((i*.618)%1)),k=big?(i%2?1:-1)*(.12+.62*any()):(any()*2-1)*1.25;let j=0;while(j<rows.length-2&&z>rows[j+1][0])j++;
        const A=rows[j],B=rows[j+1],f=clamp((z-A[0])/(B[0]-A[0])),x=-sin(k)*mix(A[2],B[2],f),y=mix(A[1],B[1],f)+cos(k)*mix(A[3],B[3],f);
        list.push([1,x,y,z,-sin(k),cos(k),0,r,.3+.32*(.145-z)/.37+.07*any(),PI/2+any()-.5])
      }
    }
    // One on the tip of the nose.
    if(m.dollop)list[2]=[0,m.dollop[0],m.dollop[1]+.004,m.dollop[2]+.006,0,.9,.43,.017,.24,1];
    return list
  }
  const coat={};for(const h of names)coat[h]=scatter(h);
  function dust(h,o,dt){
    const k=o.wring,want=o.asked?+(k<.95):o.coat;o.on+=(want-o.on)*min(1,dt*(want>o.on?11:7));
    if(want===0&&o.on<.03){o.on=0;o.shed.fill(0);return}
    if(!o.here||!o.back)return;
    // Wet through: it drips from her belly, her chin and her ears. In winter a crumb falls.
    if(!o.asked&&o.on>.5&&roll()<dt*(winter?2.5:9)){
      const i=roll()*4|0,z=mix(.13,-.2,roll()),W=i<2?o.head.matrixWorld:spine(o,z);O3.set(i<2?(i?.09:-.09):(roll()-.5)*.1,i<2?-.14:h==='girl'?.1:-.13,i<2?0:z).applyMatrix4(W);
      launch(winter?CRUMB:WATER,O3.x,O3.y,O3.z,0,-.1,0,winter?.007:.009,1,names.indexOf(h))
    }
    const list=coat[h];
    for(let i=0;i<COAT;i++){
      if(o.shed[i])continue;
      const q=list[i],W=q[0]?spine(o,q[3]):o.head.matrixWorld,g=ease(i/COAT*.6,i/COAT*.6+.4,o.on);if(g<.03)continue;
      O3.set(q[1],q[2],q[3]).applyMatrix4(W);Y3.set(q[4],q[5],q[6]).transformDirection(W);
      const r=q[7]*g*(h==='girl'?.85:1);
      if(o.asked&&k>=q[8]){
        // The first swing takes it along.
        o.shed[i]=1;const s=i%2?1:-1,e=o.back.matrixWorld.elements,l=hypot(e[0],e[2])||1;
        launch(winter?CRUMB:WATER,O3.x,O3.y,O3.z,e[0]/l*s*1.7+Y3.x*.6,1.3+roll()*.8,e[2]/l*s*1.7+Y3.z*.6,min(.015,r*(winter?.8:.62)),1.4,names.indexOf(h));
        if(winter&&r>.02){for(let j=0;j<4;j++)launch(CRUMB,O3.x,O3.y,O3.z,e[0]/l*s*(.8+roll()),.8+roll(),e[2]/l*s*(.8+roll()),.006+.006*roll(),1.4,names.indexOf(h));launch(MIST,O3.x,O3.y,O3.z,e[0]/l*s*.8,.6,e[2]/l*s*.8,r*1.8,.5)}
        continue
      }
      if(winter){
        // Pressed into the fur, wider than high.
        X3.set(cos(q[9]),0,sin(q[9]));X3.addScaledVector(Y3,-X3.dot(Y3)).normalize();Z3.crossVectors(X3,Y3);
        M.makeBasis(X3.multiplyScalar(r*1.15),Y3.multiplyScalar(r*.7),Z3.multiplyScalar(r)).setPosition(O3);stamp(r>.02?models.dust:models.crumb,M)
      }else if(Y3.dot(v3.set(eye.x-O3.x,eye.y-O3.y,eye.z-O3.z).normalize())>-.05)glob(O3.x+Y3.x*.005,O3.y+Y3.y*.005,O3.z+Y3.z*.005,i<14?.0125-.0003*i:r*.85,0,-1,1.15,1)
    }
  }
  // ---- She shakes: every part of her throws a wheel of water, along the way it is turning
  // just now. The turn is read from the bones; as long as they stand still, a clock does it.
  const F3=V(),R3=V(),U3=V(),UP=V(0,1,0);
  // One law for the drops and for the threads between them: where is now what left the lock
  // at the angle `a` with the haste `go`, `late` seconds ago? Leaves place and way behind.
  const law={x:0,y:0,z:0,p:0,q:0,w:0};
  function thrown(q,flat,C,a,go,late,k,pace,out){
    const sn=sin(a),cs=cos(a),vt=-go*2.35*pace,vr=.85*pace,p=vt*cs+vr*sn,u=vr*cs-vt*sn,f=q[6]*pace,lift=flat?.8:.4,g=k===MIST?.2:3.7;
    law.p=R3.x*p+U3.x*u+F3.x*f;law.q=R3.y*p+U3.y*u+F3.y*f+lift;law.w=R3.z*p+U3.z*u+F3.z*f;
    law.x=C.x+(R3.x*sn*q[3]+U3.x*cs*q[4])*out+law.p*late;law.y=C.y+(R3.y*sn*q[3]+U3.y*cs*q[4])*out+law.q*late-g*late*late;law.z=C.z+(R3.z*sn*q[3]+U3.z*cs*q[4])*out+law.w*late
  }
  function wring(h,o,dt){
    if(!o.asked||!(o.wring>0)||!o.here||!o.back)return;
    const k=o.wring,flow=ease(.15,.27,k)*ease(.9,.62,k),flat=h==='girl',list=wheels[h],B=o.back.matrixWorld.elements,by=names.indexOf(h);
    if(flat){F3.set(0,1,0);R3.set(B[0],0,B[2]).normalize()}else{F3.set(B[8],B[9],B[10]).normalize();R3.crossVectors(UP,F3).normalize()}
    U3.crossVectors(F3,R3);
    if(dt>0){
      o.beat+=dt*27;o.wind+=dt;
      // The rump follows a moment later: remember how the back lay before.
      for(let i=4;i>0;i--)o.past[i]=o.past[i-1];
      o.past[0]=atan2(B[0]*U3.x+B[1]*U3.y+B[2]*U3.z,B[0]*R3.x+B[1]*R3.y+B[2]*R3.z);
      for(let j=PAST-1;j>0;j--){o.when[j]=o.when[j-1];for(let i=0;i<3;i++){o.how[i*PAST+j]=o.how[i*PAST+j-1];o.haste[i*PAST+j]=o.haste[i*PAST+j-1]}}
      o.when[0]=o.wind
    }
    for(let i=0;i<list.length;i++){
      const q=list[i],W=q[0]?spine(o,q[2]):o.head.matrixWorld,first=i*PAST;X3.set(0,q[1],q[2]).applyMatrix4(W);
      if(dt>0){
        const lag=q[5]*27,w0=W.elements,lies=q[0]&&!o.rest?o.past[min(4,round((q[5]-list[1][5])/dt))]:atan2(w0[0]*U3.x+w0[1]*U3.y+w0[2]*U3.z,w0[0]*R3.x+w0[1]*R3.y+w0[2]*R3.z);
        let w=lies-o.was[i];w=abs(w)>1.5?0:w/dt;o.was[i]=lies;o.loud[i]=max(abs(w),o.loud[i]*exp(-dt*5));
        const real=ease(3,6,o.loud[i]),go=mix(cos(o.beat-lag),clamp(w/max(1,o.loud[i]),-1,1),real);
        o.how[first]=i*.4-1.2*mix(.55*sin(o.beat-lag),lies,real);o.haste[first]=go*flow;
        // It comes off when she is fastest: every half turn is a wave of its own.
        o.owe[i]+=dt*(lightDevice?150:280)*q[7]*max(0,abs(go*flow)-.22)/.78;
        const n=o.owe[i]|0,fresh=1.2-.5*k;o.owe[i]-=n;
        for(let j=0;j<n;j++){
          const f=(j+roll())/n,late=(1-f)*dt,r=roll(),big=r<.26,kind=winter&&r>.72?MIST:winter?CRUMB:WATER;
          const d=(winter?big?.010+.006*roll():kind===MIST?.03+.03*roll():.0045+.004*roll():big?r<.04?.018:.0095+.0065*roll():.004+.004*roll())*fresh;
          thrown(q,flat,X3,mix(o.how[first+1],o.how[first],f)+jets[(roll()*JETS)|0]*(flat?1.5:1)+(roll()-.5)*.16,mix(o.haste[first+1],o.haste[first],f),late,kind,.86+.28*roll(),1);
          const p=(roll()-.5)*.5;launch(kind,law.x+(roll()-.5)*.03,law.y,law.z,law.p+F3.x*p+(roll()-.5)*.2,law.q-(kind===MIST?0:7.4*late)+(roll()-.5)*.3,law.w+F3.z*p+(roll()-.5)*.2,d,kind===MIST?.4+.3*roll():1.5,by)
        }
      }
      // The threads: every lock draws a line, which the turn bends into a spiral.
      const span=winter?.22:.17,m=lightDevice?8:14,far=clamp(hypot(X3.x-eye.x,X3.y-eye.y,X3.z-eye.z)/2.2,1,1.75);
      for(let J=0;J<JETS;J++){
        let on=false;
        for(let j=0;j<=m;j++){
          const late=j/m*span,t=o.wind-late;let c=0;while(c<PAST-2&&o.when[c+1]>t)c++;
          const t1=o.when[c],t0=o.when[c+1];if(t0<0||t<t0){on=false;continue}
          // Through four of the old places in a smooth line, or it would have corners.
          const f=(t1-t)/(t1-t0||1),A=o.how,b=first+c,p1=A[b],p2=A[b+1],p0=c?A[b-1]:2*p1-p2,p3=c<PAST-2&&o.when[c+2]>0?A[b+2]:2*p2-p1;
          const a=.5*(2*p1+(p2-p0)*f+(2*p0-5*p1+4*p2-p3)*f*f+(3*p1-p0-3*p2+p3)*f*f*f),go=mix(o.haste[b],o.haste[b+1],f),live=ease(.2,.75,abs(go));
          const x=law.x,y=law.y,z=law.z;thrown(q,flat,X3,a+jets[J]*(flat?1.5:1),go,late,winter?MIST:WATER,1,.93);
          if(!room(3,4)){on=false;continue}
          const s=j/m,wide=(winter?.012+.045*s:.0085*(1-.6*s))*far,alpha=live*ease(.1,.42,s)*pow(1-s,1.1)*(winter?.6:.72);
          // As wide as a hair to the eye, square to the way it runs.
          const dx=law.x-x,dy=law.y-y,dz=law.z-z,p=dx*right.x+dy*right.y+dz*right.z,u=dx*up.x+dy*up.y+dz*up.z,l=hypot(p,u)||1,e=on?-u/l*wide:0,g=on?p/l*wide:wide;
          const v=face(law.x,law.y,law.z,e,g,winter?misty:clear,0);face(law.x,law.y,law.z,0,0,winter?misty:pale,alpha);face(law.x,law.y,law.z,-e,-g,winter?misty:clear,0);
          if(on){tri(v-3,v-2,v+1);tri(v+1,v,v-3);tri(v-2,v-1,v+2);tri(v+2,v+1,v-2)}
          on=true
        }
      }
    }
    // A leaf or two that nobody knew about.
    if(!winter&&dt>0&&flow>.6&&roll()<dt*2.6){
      const i=roll()*3|0,b=toss(LEAF,X3.x,X3.y+.1,X3.z,R3.x*(roll()*2.4-1.2),1.6+roll()*.6,R3.z*(roll()*2.4-1.2),.042+.012*roll(),1.5),c=roll()<.4?blossom[i]:greens[i];
      b.shape=c===blossom[i]?'petal':'blade';b.g=2.6;b.drag=1.3;b.sway=.7;b.c.copy(c[0]);b.m.copy(c[1])
    }
  }

  // ---- Everything that flies by the hundred. Rows of numbers, the oldest is used again.
  const LOT=lightDevice?190:360,row=()=>new Float32Array(LOT),air={k:new Uint8Array(LOT),by:new Uint8Array(LOT),x:row(),y:row(),z:row(),p:row(),q:row(),w:row(),r:row(),t:row(),life:row(),a:row()};
  let newest=0;
  function launch(kind,x,y,z,p,q,w,r,life,by=9,late=0){
    const A=air,i=newest;newest=(newest+1)%LOT;
    A.k[i]=kind;A.by[i]=by;A.x[i]=x+p*late;A.y[i]=y+q*late;A.z[i]=z+w*late;A.p[i]=p;A.q[i]=q;A.w[i]=w;A.r[i]=r;A.t[i]=late;A.life[i]=life;A.a[i]=roll()*tau;busy=max(busy,life+.6)
  }
  function falling(dt){
    if(dt<=0)return;
    const A=air,far=exp(-.35*dt),soft=exp(-3*dt);
    for(let i=0;i<LOT;i++){
      const k=A.k[i];if(!k)continue;
      if((A.t[i]+=dt)>=A.life[i]){A.k[i]=0;continue}
      if(k===DAB||k===LAIN)continue;
      const f=k===MIST?soft:far;A.p[i]*=f;A.w[i]*=f;A.q[i]=A.q[i]*f-(k===MIST?.35:7.4)*dt;
      const x=A.x[i]+=A.p[i]*dt,y=A.y[i]+=A.q[i]*dt,z=A.z[i]+=A.w[i]*dt,low=floorY+.012+heightAt(x,z);A.a[i]+=dt*9;
      if(k===MIST){if(y<low+.02)A.y[i]=low+.02;continue}
      const r=A.r[i];
      if(y<low){
        if(k===WATER){
          A.k[i]=0;if(r<.0095)continue;
          launch(DAB,x,low,z,0,0,0,r*3.2,.24);
          if(!lightDevice)for(let j=0;j<2;j++){const a=roll()*tau;launch(WATER,x,low+.01,z,cos(a)*.45,.75+.35*roll(),sin(a)*.45,r*.36,.4)}
        }else{
          // A crumb stays where it fell and melts into the rest.
          if(r<.0075){A.k[i]=0;continue}
          A.k[i]=LAIN;A.y[i]=low;A.t[i]=0;A.life[i]=.35+.35*roll();if(r>.012)launch(MIST,x,low+.02,z,A.p[i]*.3,.25,A.w[i]*.3,r*2.2,.4)
        }
        continue
      }
      // Whoever stands near really gets it: it bursts on him, not behind him.
      if(r<.006||A.t[i]<.05)continue;
      for(let j=0;j<4;j++){
        const o=heroes[names[j]];if(j===A.by[i]||!o.here)continue;
        const dx=x-o.at.x,dz=z-o.at.z,R=j?.15:.14;if(y>o.at.y-.02||dx*dx+dz*dz>R*R)continue;
        A.k[i]=0;const l=hypot(dx,dz)||1;
        if(k===WATER)launch(MIST,x,y,z,0,.1,0,r*2.6,.2);else launch(MIST,x,y,z,dx/l*.3,.1,dz/l*.3,r*2.6,.35);
        for(let n=0;n<2;n++)launch(k,x,y,z,dx/l*.5+(roll()-.5)*.7,.5+.5*roll(),dz/l*.5+(roll()-.5)*.7,r*.4,.8,j);
        break
      }
    }
  }
  function aloft(over){
    const A=air;
    for(let i=0;i<LOT;i++){
      const k=A.k[i];if(!k||(k===MIST||k===DAB)===over)continue;
      const x=A.x[i],y=A.y[i],z=A.z[i],u=A.t[i]/A.life[i];let r=A.r[i];
      if(k===MIST){mist(x,y,z,r*(.7+.8*sqrt(u)),misty,.62*pow(1-u,1.2)*ease(0,.06,u));continue}
      if(k===DAB){ripple(x,z,r*(.35+.65*sqrt(u)),pale,.45*(1-u));continue}
      if(k===LAIN){place(M,x,y,z,A.a[i],0,0,r*ease(1,.4,u),r*.7*ease(1,.3,u));stamp(models.crumb,M);continue}
      // Right before the lens it would be a stain on the picture.
      // From far away it is drawn larger, or nobody would see it at all.
      const dx=x-eye.x,dy=y-eye.y,dz=z-eye.z,d=sqrt(dx*dx+dy*dy+dz*dz),full=r*ease(-.02,.05,A.t[i])*ease(1,.86,u)*ease(.35,.9,d);r=full*clamp(d/2.2,1,1.75);if(r<.0008)continue;
      const p=A.p[i]*right.x+A.q[i]*right.y+A.w[i]*right.z,q=A.p[i]*up.x+A.q[i]*up.y+A.w[i]*up.z,v=hypot(p,q),c=v>.05?p/v:0,s=v>.05?q/v:-1,long=1.1+min(2.1,v*.62);
      if(k===WATER){if(full<.0062)dash(x,y,z,r,c,s,long*1.15,1,deep,pale);else glob(x,y,z,r,c,s,long,1);continue}
      if(full<.0062){dash(x,y,z,r*1.1,c,s,1+min(1.6,v*.45),1,frost,white);continue}
      stamp(full>.0125?models.lump:models.crumb,place(M,x,y,z,A.a[i],A.a[i]*.8,0,r));
      if(v>1.1&&room(4,2)){const l=v*.04,o=face(x,y,z,-s*r*.7,c*r*.7,white,.32);face(x,y,z,s*r*.7,-c*r*.7,white,.32);face(x,y,z,-c*l+s*r*.3,-s*l-c*r*.3,frost,0);face(x,y,z,-c*l-s*r*.3,-s*l+c*r*.3,frost,0);tri(o,o+1,o+2);tri(o,o+2,o+3)}
    }
  }

  // ---- Stars round a head that has been whirled about.
  function giddy(h,o,dt){
    o.whirl+=dt*(3.4+2.4*o.dizzy);const k=o.dizzy;if(k<=0||!o.here)return;
    const g=ease(0,.25,k),r=(h==='girl'?.17:h==='dog'?.175:.15)*g,n=5,H=o.head.matrixWorld.elements;
    // Level like a plate that wobbles, over the crown wherever it leans.
    const x=H[12]+(o.at.x-H[12])*.8,y=o.at.y+(h==='girl'?.075:.055)+.012*sin(o.whirl*1.7),z=H[14]+(o.at.z-H[14])*.8,tx=.22*sin(o.whirl*.45),tz=.22*cos(o.whirl*.45);
    for(let i=0;i<n;i++){
      const a=o.whirl+i/n*tau,f=i%2?.8:1.05,c=cos(a)*r,s=sin(a)*r;
      for(let j=3;j>0;j--){const b=a-j*.17,p=cos(b)*r,q=sin(b)*r;mist(x+p,y+p*tx+q*tz,z+q,.012*f*(1-j*.16)*g,honey,.75*(1-j*.24))}
      const near=clamp((c*back.x+s*back.z)/(r||1),-1,1);
      star(x+c,y+c*tx+s*tz+.008*sin(o.whirl*3+i*2),z+s,(.036+.007*near)*f*g,.35*sin(o.whirl*2.2+i),1,.75+.25*cos(o.whirl*2+i*1.3))
    }
  }

  // ---- A feather for the hunter
  function plume(h,o,dt,t){
    o.noseAge+=dt;const k=o.feather;if(k<=0||!o.head)return;
    const m=mount(h).nose,a=o.noseAge;
    if(k>=.3||!o.loose){
      if(!o.here)return;
      // It sails down first, then shivers with every breath.
      const u=min(1,a/.7),high=(1-u)*(1-u),swing=sin(u*9)*(1-u);
      within(M,o.head.matrixWorld,m[0]+.1*swing,m[1]+.3*high,m[2]+.05*high,.12*swing,m[3]-.4*high+.05*sin(t*3.1)+o.nod*.3,m[4]+.9*swing+.05*sin(t*2.3)-o.sway*.3,m[5]*ease(0,.25,u));
      o.from.copy(M);o.loose=k<.3
    }
    if(o.loose&&k<.3){
      // One puff and it is off, rocking on the air.
      const u=1-k/.3,e=o.from.elements;o.from.decompose(X3,Q2,Y3);
      Q2.multiply(Q.setFromEuler(E.set(1.3*sin(u*7),u*2.5,1.1*sin(u*9))));
      M.compose(X3.set(e[12]+.45*u*sin(u*4+1),e[13]+.75*u-.25*u*u+.05*sin(u*13),e[14]+.45*u*cos(u*3)),Q2,Y3.multiplyScalar(ease(1,.72,u)))
    }
    stamp(models.feather,M)
  }

  // ---- What is in the air between two friends
  const SLOTS=10,none=[],slots=[];for(let i=0;i<SLOTS;i++)slots.push({ref:null,on:false,seen:false,x:0,y:0,z:0,vx:0,vy:0,vz:0,age:0,tone:0,drip:0});
  let flying=none,tossed=0;
  const balls=list=>{flying=list||none};
  function throwing(dt,t){
    for(let i=0;i<SLOTS;i++)slots[i].seen=false;
    for(let i=0;i<min(SLOTS,flying.length);i++){
      const b=flying[i];if(!b||b.age<0)continue;
      // The same ball keeps its colour, even if the list is made anew.
      let s=null;for(let j=0;j<SLOTS;j++)if(slots[j].on&&!slots[j].seen&&slots[j].ref===b){s=slots[j];break}
      if(!s){let best=.7;for(let j=0;j<SLOTS;j++){const q=slots[j];if(q.on&&!q.seen&&!has(q.ref)){const d=hypot(q.x+q.vx*dt-b.x,q.y+q.vy*dt-b.y,q.z+q.vz*dt-b.z);if(d<best){best=d;s=q}}}}
      if(!s)for(let j=0;j<SLOTS;j++)if(!slots[j].on&&!slots[j].seen){s=slots[j];s.on=true;s.x=b.x;s.y=b.y;s.z=b.z;s.vx=s.vz=0;s.vy=.01;s.age=0;s.tone=tossed++;break}
      if(!s)continue;
      if(dt>0&&hypot(b.x-s.x,b.y-s.y,b.z-s.z)<2){const k=min(1,dt*30);s.vx+=((b.x-s.x)/dt-s.vx)*k;s.vy+=((b.y-s.y)/dt-s.vy)*k;s.vz+=((b.z-s.z)/dt-s.vz)*k}
      s.ref=b;s.seen=true;s.x=b.x;s.y=b.y;s.z=b.z;s.age=b.age===undefined?s.age+dt:b.age;
      if(b.tone!==undefined)s.tone=b.tone;
      missile(s,dt,t)
    }
    for(let i=0;i<SLOTS;i++)if(!slots[i].seen){slots[i].on=false;slots[i].ref=null}
  }
  const has=ref=>{for(let i=0;i<flying.length;i++)if(flying[i]===ref)return true;return false};
  function missile(s,dt,t){
    // The game gives heights over the ground.
    const {x,z,age}=s,y=s.y+heightAt(x,z),speed=hypot(s.vx,s.vy,s.vz),grow=ease(-.02,.12,age),low=clamp(1-(s.y-floorY)/2.2);
    ground(x,z,.13+.08*(1-low),.2+.3*low);
    if(winter){
      // A comet tail: where it was a moment ago, on the same curve.
      const n=lightDevice?3:5;
      if(speed>.5)for(let i=n;i>0;i--){const q=i*.02;if(q<age)cloud(x-s.vx*q,y-s.vy*q-4.9*q*q,z-s.vz*q,.092*(1.02-i*.1),white,frost,.85*(1-i/(n+1.5)),6)}
      stamp(models.ball,place(M,x,y,z,s.tone,age*11,age*3,.085*grow));
      return
    }
    // The knot trails behind, the water inside slops to and fro.
    if(speed>.4)Y3.set(-s.vx,-s.vy,-s.vz).multiplyScalar(1/speed);else Y3.set(0,1,0);
    Y3.y+=.35;Y3.normalize();Q2.setFromUnitVectors(v3.set(0,1,0),Y3);
    const w=.17*sin(age*21+s.tone),e=.09*sin(age*29+1),l=1+.1*min(1,speed/6)+w;
    M.compose(O3.set(x,y,z),Q2,S3.set(.1*grow*(1-w*.55+e),.1*grow*l,.1*grow*(1-w*.55-e)));
    stamp(models.balloon,M,rubber[((s.tone%6)+6)%6],.95);
    s.drip+=dt;if(s.drip>.11){s.drip=0;launch(WATER,x,y-.05,z,s.vx*.25,-.1,s.vz*.25,.01,.6)}
  }

  // ---- Loose bits. The oldest one is reused, so a burst can never allocate.
  const bits=Array.from({length:66},()=>({kind:0,x:0,y:0,z:0,vx:0,vy:0,vz:0,size:0,age:0,life:1,wait:0,a:0,spin:0,g:0,drag:0,sway:0,grow:1,fade:1,shape:'star',c:rgb(0),m:rgb(0),r:rgb(0)}));
  let next=0,dice=1977,busy=0;
  const roll=()=>{dice=(Math.imul(dice,48271)>>>0)%2147483647;return dice/2147483647};
  function toss(kind,x,y,z,vx,vy,vz,size,life,wait=0){
    const b=bits[next];next=(next+1)%bits.length;
    b.kind=kind;b.x=x;b.y=y;b.z=z;b.vx=vx;b.vy=vy;b.vz=vz;b.size=size;b.life=life;b.wait=wait;b.age=0;
    b.a=roll()*tau;b.spin=(roll()-.5)*9;b.g=b.drag=b.sway=0;b.grow=b.fade=1;b.c.copy(wetHue);b.m.copy(wetLight);busy=max(busy,life+wait+.1);return b
  }
  const wetHue=rgb(0x22a5ee),wetLight=rgb(0xb5ecff),misty=rgb(winter?0xfbfdff:0xe4f6ff),gold=rgb(0xffb400),sunny=rgb(0xfff08a),orange=rgb(0xff8a1f),dusty=rgb(winter?0xc3dcfa:0xe6dcb8);
  const greys=[[0x7d8aa0,0xc9d3e0],[0xf2f5fa,0xffffff],[0x55607a,0x9aa7ba]].map(p=>p.map(rgb));
  const greens=[[0x3f9e35,0x9ada55],[0x67b83a,0xc9ee76],[0x2c8444,0x74c25c]].map(p=>p.map(rgb)),blossom=[[0xff7fae,0xffe1ec],[0xffffff,0xfff3b8],[0xffc52e,0xfff2a8]].map(p=>p.map(rgb));
  const love=[[0xff3f6c,0xff8fa8],[0xff6f96,0xffb3c6],[0xf0245a,0xff7d9c]].map(p=>p.map(rgb));
  const furs={};for(const h of names)furs[h]=[rgb(coats[h][3]),rgb(coats[h][4])];
  function poof(x,y,z,hue,n){
    for(let i=0;i<n;i++){
      const a=i/n*tau+roll(),b=toss(CLOUD,x+cos(a)*.05,y,z+sin(a)*.05,cos(a)*.55,.2+.3*roll(),sin(a)*.55,.055+.025*roll(),.5+.2*roll());
      b.drag=3.2;b.grow=1.1;b.fade=.85;b.m.copy(hue[0]);b.c.copy(hue[1])
    }
  }
  // Whose hair flies depends on who stands there.
  function nearest(x,y,z){
    let best=1.3,who='dog';
    for(let i=0;i<4;i++){const o=heroes[names[i]];if(!o.head||!present(o))continue;v3.setFromMatrixPosition(o.head.matrixWorld);const d=hypot(v3.x-x,(v3.y-y)*.6,v3.z-z);if(d<best){best=d;who=names[i]}}
    return furs[who]
  }
  const kinds={
    // A clap: a flash between the paws, a thin ring, and small stars that leave at once.
    // Everything starts at the point of touch and goes outwards: a face stays free.
    stars(x,y,z,g,s){
      const f=toss(FLASH,x,y,z,0,0,0,.052*s,.22);f.a=.3;
      const r=toss(RING,x,y,z,0,0,0,.15*s,.26);r.c.copy(sunny);
      for(let i=0;i<7;i++){
        const a=i/7*tau+.2+roll()*.3,far=(1.5+.7*roll())*s,p=cos(a)*far,q=sin(a)*far+.35;
        const b=toss(STAR,x,y,z,right.x*p+up.x*q,right.y*p+up.y*q,right.z*p+up.z*q,(.026+.014*(i%3)*.5)*s,.55+.25*roll());
        b.drag=4.4;b.g=1.6;b.spin=(i%2?-1:1)*(3+roll()*3)
      }
    },
    // Two pads, or a tongue and a nose: one small star and five strokes round it.
    smack(x,y,z,g,s){
      const f=toss(FLASH,x,y,z,0,.05,0,.05*s,.3);f.a=roll();
      for(let i=0;i<5;i++){const a=(i+.5)/5*tau+f.a,b=toss(RAY,x,y,z,cos(a),sin(a),0,.034*s,.28);b.a=a}
      for(let i=0;i<2;i++){const p=(i?-1:1)*(.5+.3*roll()),b=toss(STAR,x,y,z,right.x*p,.75+.3*roll(),right.z*p,.017*s,.55);b.g=2.2;b.drag=1.6}
    },
    // Off a tongue: small, few and round.
    slobber(x,y,z,g,s,n){
      for(let i=0;i<n(5);i++){const a=i*2.4+roll(),v=.25+.45*roll();launch(WATER,x,y,z,cos(a)*v,.35+.8*roll(),sin(a)*v,(.0078+.005*roll())*s,.9)}
    },
    // Under paws that stamp, land or drum.
    puffs(x,y,z,g,s,n){
      for(let i=0;i<n(6);i++){
        const a=i/6*tau+roll(),v=(.45+.35*roll())*s,b=toss(CLOUD,x+cos(a)*.03,max(y,floorY+.03+heightAt(x,z)),z+sin(a)*.03,cos(a)*v,.12+.16*roll(),sin(a)*v,(.032+.02*roll())*s,.42+.2*roll());
        b.drag=4;b.grow=1.15;b.fade=winter?.9:.6;b.m.copy(winter?white:dusty);b.c.copy(dusty)
      }
      if(winter)for(let i=0;i<n(5);i++){const a=i*2.4+roll(),v=.35+.5*roll();launch(CRUMB,x,y+.02,z,cos(a)*v,.7+.7*roll(),sin(a)*v,(.005+.006*roll())*s,.9)}
      else for(let i=0;i<3;i++){const a=roll()*tau,b=toss(LEAF,x,y+.02,z,cos(a)*.4,.6+.4*roll(),sin(a)*.4,.02*s,.6);b.shape='blade';b.g=3.4;b.drag=1.2;b.c.copy(greens[i][0]);b.m.copy(greens[i][1])}
    },
    snow(x,y,z,g,s,n){
      for(let i=0;i<n(6);i++){
        const a=i*2.4,v=(.5+.9*roll())*s,b=toss(CLOUD,x+cos(a)*.04,y,z+sin(a)*.04,cos(a)*v,(.1+.7*roll())*s,sin(a)*v,(.045+.03*roll())*s,.32+.2*roll());
        b.drag=3.4;b.grow=1.25;b.fade=.65;b.m.copy(white);b.c.copy(dusty)
      }
      for(let i=0;i<n(26);i++){const a=i*2.4+1,v=(.4+1.5*roll())*s;launch(CRUMB,x,y,z,cos(a)*v,(.5+2*roll())*s,sin(a)*v,(i%3?.005+.005*roll():.011+.010*roll())*s,1.4)}
      for(let i=0;i<n(6);i++){const a=i*2.4+2,v=.35+.5*roll(),b=toss(FLAKE,x,y+.05,z,cos(a)*v,.6+.7*roll(),sin(a)*v,.010+.006*roll(),1.1+.6*roll());b.g=1.6;b.drag=1.6;b.sway=1;b.c.copy(frost);b.m.copy(white)}
    },
    drops(x,y,z,g,s,n){
      const f=toss(CLOUD,x,y,z,0,.1,0,.075*s,.22);f.grow=1.4;f.fade=.5;f.m.copy(white);f.c.copy(wetLight);
      for(let i=0;i<n(30);i++){const a=i*2.4+roll()*.4,v=(.35+1.35*roll())*s;launch(WATER,x+cos(a)*.03,y,z+sin(a)*.03,cos(a)*v,(.7+1.8*roll())*s,sin(a)*v,(i%3?.0045+.0035*roll():.0095+.008*roll())*s,1.4)}
    },
    feathers(x,y,z,g,s,n){
      poof(x,y,z,[white,dusty],n(4));
      for(let i=0;i<n(8);i++){
        const a=i*2.4+roll(),v=(.5+.7*roll())*s,b=toss(LEAF,x,y,z,cos(a)*v,(.75+.9*roll())*s,sin(a)*v,(.06+.028*roll())*s,1.7+.8*roll(),i*.015),h=greys[i%3];
        b.shape='feather';b.g=1.35;b.drag=1.9;b.sway=1;b.c.copy(h[0]);b.m.copy(h[1])
      }
    },
    fluff(x,y,z,g,s,n){
      const h=nearest(x,y,z);
      for(let i=0;i<n(8);i++){
        const a=i/8*tau+roll()*.5,p=cos(a)*(.7+.6*roll())*s,q=sin(a)*(.65+.6*roll())*s+.25,b=toss(CLOUD,x,y,z,right.x*p+up.x*q,right.y*p+up.y*q,right.z*p+up.z*q,(.036+.02*roll())*s,.5+.3*roll());
        b.drag=3.6;b.g=.1;b.grow=1.1;b.fade=.85;b.m.copy(h[0]);b.c.copy(h[0]).lerp(h[1],.45)
      }
      for(let i=0;i<n(16);i++){
        const a=i*2.4,p=cos(a)*(1+1.2*roll())*s,q=sin(a)*(1+1.2*roll())*s+.35,b=toss(HAIR,x,y,z,right.x*p+up.x*q,right.y*p+up.y*q,right.z*p+up.z*q,(.036+.022*roll())*s,.8+.5*roll());
        b.drag=3;b.g=.75;b.spin*=.5;b.c.copy(h[1])
      }
    },
    // One after another out of the very point, up and to both sides: never a bunch of them.
    hearts(x,y,z,g,s,n){
      for(let i=0;i<n(5);i++){
        const p=(i%2?-1:1)*(.16+.16*roll()),q=.5+.2*roll(),b=toss(HEART,x,y,z,right.x*p,q,right.z*p,(.027+.011*roll())*s,1.05+.3*roll(),i*.13),h=love[i%3];
        b.g=-.05;b.drag=1.1;b.sway=.7;b.c.copy(h[0]);b.m.copy(h[1])
      }
    },
    leaves(x,y,z,g,s,n){
      for(let i=0;i<n(15);i++){
        const a=i*2.4+roll(),v=(.4+.8*roll())*s,flower=i%5<2,h=flower?blossom[i%3]:greens[i%3];
        const b=toss(LEAF,x+cos(a)*.08,y,z+sin(a)*.08,cos(a)*v,(1+1.1*roll())*s,sin(a)*v,(flower?.052:.078)*(.8+.4*roll())*s,1.1+.7*roll(),i*.008);
        b.shape=flower?'petal':'blade';b.g=2.3;b.drag=1.5;b.sway=.7;b.c.copy(h[0]);b.m.copy(h[1])
      }
    }
  };
  const touch={smack:.09,slobber:.04,hearts:.07,stars:.1,puffs:.03};
  let share=1;const many=n=>max(3,round(n*share*(lightDevice?.75:1)));
  // `y`: over the ground. In here everything is where it is drawn.
  function burst(kind,x,y,z,gain=1){
    y+=heightAt(x,z);
    const f=kinds[kind];if(!f||!(gain>0))return;
    // In the middle of two friends it would be hidden by them: nearer to the eye. What
    // belongs to a point of touch stays there.
    const near=touch[kind]||.14;share=clamp(.45+.55*gain,.4,1.35);f(x+back.x*near,y+back.y*near,z+back.z*near,gain,sqrt(clamp(gain,.2,2.5)),many)
  }
  function fly(b,dt){
    if(b.wait>0){b.wait-=dt;return false}
    b.age+=dt;if(b.age>=b.life){b.kind=0;return false}
    if(b.kind===RAY)return true;
    const k=exp(-b.drag*dt);b.vx*=k;b.vz*=k;b.vy=b.vy*k-b.g*dt;
    b.x+=b.vx*dt;b.y+=b.vy*dt;b.z+=b.vz*dt;b.a+=b.spin*dt;
    const low=floorY+(b.kind===CLOUD?.05:.02)+heightAt(b.x,b.z);if(b.y<low){b.y=low;b.vx*=.8;b.vz*=.8}
    return true
  }
  function loose(dt){
    if(busy<=0)return;busy-=dt;falling(dt);
    // Clouds first, everything with a clear edge is painted over them.
    for(let pass=0;pass<2;pass++){aloft(!!pass);for(let i=0;i<bits.length;i++){
      const b=bits[i];if(!b.kind||(b.kind===CLOUD||b.kind===RING)===!!pass)continue;
      if(!fly(b,dt))continue;
      const u=b.age/b.life,size=b.size*spring(u*1.6+.02)*ease(1,.72,u),way=.05*b.sway*sin(b.age*5+b.spin);
      const x=b.x+right.x*way,y=b.y,z=b.z+right.z*way;
      switch(b.kind){
        case CLOUD:cloud(x,y,z,b.size*(.55+b.grow*sqrt(u)),b.m,b.c,b.fade*ease(0,.08,u)*pow(1-u,.8));break;
        case RING:hoop(x,y,z,b.size*(1-pow(1-u,2.4)),.075*(1-u*.6),b.c,1-u*u);break;
        case HEART:heart(x,y,z,size,.3*sin(b.age*4+b.spin),b.c,b.m,1);break;
        case STAR:star(x,y,z,size,b.a,1);break;
        case FLASH:{const q=b.size*(.45+.75*sqrt(min(1,u*2.4)))*ease(1,.55,u);star(x,y,z,q,b.a,1);cut('star',x+back.x*.01,y+back.y*.01,z+back.z*.01,q*.62,b.a,sunny,white,null,1);break}
        case RAY:{const d=.075+.06*(1-pow(1-u,2.2)),k=b.size/.034;cut('ray',b.x+(right.x*b.vx+up.x*b.vy)*d*k,b.y+(right.y*b.vx+up.y*b.vy)*d*k,b.z+(right.z*b.vx+up.z*b.vy)*d*k,b.size*ease(1,.45,u)*ease(0,.12,u),b.a-PI/2,orange,gold,null,1);break}
        case FLAKE:cloud(x,y,z,b.size*ease(1,.8,u)*1.5,b.m,b.c,1,6);break;
        case LEAF:cut(b.shape,x,y,z,size,b.a*.5+.6*sin(b.age*3.4+b.spin),b.c,b.m,null,1,.35+.65*abs(cos(b.age*2.6+b.spin)));break;
        case HAIR:hair(x,y,z,b.size*ease(0,.06,u)*ease(1,.75,u)*2,b.a,b.c,1)
      }
    }}
  }

  // ---- The words the game uses
  const known=k=>clamp(k===undefined||k!==k?0:+k);
  function tuft(hero,k){const o=heroes[hero];if(!o)return;k=known(k);if(k>o.tuft+.2&&!o.kiss)o.kissAge=0;o.tuft=k}
  // After a lick: a glossy cheek on the girl, a wet quiff on the others. −1 is his own right.
  function kiss(hero,k,side=0){const o=heroes[hero];if(!o)return;k=known(k);if(k>o.kiss+.2)o.kissAge=0;o.kiss=k;if(side)o.side=side<0?-1:1}
  // Snow or beads on his back that wait for the shake.
  function sprinkle(hero,k){const o=heroes[hero];if(o)o.coat=known(k)}
  // The shake itself, on every frame of it from 0 to 1, as `twist` in lili.js: she draws breath,
  // from .15 on it flies, after .9 nothing more comes. Not called any more: it is over at once.
  function spray(hero,k){const o=heroes[hero];if(!o)return;k=known(k);if(k<o.wring||!o.asked&&!o.ran){o.shed.fill(0);o.beat=0;o.when.fill(-9);o.owe.fill(0);o.loud.fill(0)}o.wring=k;o.asked=k>0&&k<1}
  function dizzy(hero,k){const o=heroes[hero];if(o)o.dizzy=known(k)}
  function cap(hero,k){const o=heroes[hero];if(!o)return;k=known(k);if(k>o.cap+.2)o.capAge=0;o.cap=k}
  function feather(hero,k){const o=heroes[hero];if(!o)return;k=known(k);if(o.feather<=0&&k>0||k>.3&&o.loose){o.noseAge=0;o.loose=false}o.feather=k}
  let idle=true;
  function update(dt,t,camera){
    // Also when there is nothing to show: a burst has to know where the picture lies.
    if(camera){
      camera.updateMatrixWorld();const e=camera.matrixWorld.elements;
      right.set(e[0],e[1],e[2]);up.set(e[4],e[5],e[6]);back.set(e[8],e[9],e[10]);eye.set(e[12],e[13],e[14]);
      // The light on the picture: from the side of the sun, and always from above.
      gleam.set(clamp(sun.dot(right),-.75,.75)-.12,.8,0).normalize()
    }
    let work=!!bow.mode||flying.length>0||busy>0;
    if(!work)for(let i=0;i<4;i++){const o=heroes[names[i]];if(o.tuft||o.hair||o.kiss||o.cap||o.feather||o.dizzy||o.coat||o.on||o.asked)work=true}
    if(!work&&idle){for(let i=0;i<4;i++)heroes[names[i]].moved=false;return}
    hard.v=hard.i=film.v=film.i=0;
    for(let i=0;i<4;i++)follow(heroes[names[i]],dt,mount(names[i]));
    throwing(dt,t);ribbon(dt,t);
    for(let i=0;i<4;i++){const h=names[i],o=heroes[h];if(h==='girl')smear(o,dt,t);else comb(h,o,dt,t);wetOrWhite(h,o,dt,t);plume(h,o,dt,t);dust(h,o,dt);wring(h,o,dt);giddy(h,o,dt);o.ran=o.asked;o.asked=false}
    loose(dt);
    send(hard,solid);send(film,soft);idle=!work
  }
  function reset(){
    bow.hero=bow.mode='';flying=none;busy=0;idle=true;
    for(const b of bits)b.kind=0;air.k.fill(0);
    for(const s of slots){s.on=false;s.ref=null}
    for(const h of names){const o=heroes[h];o.tuft=o.hair=o.hv=o.kiss=o.cap=o.feather=o.dizzy=o.wring=o.coat=o.on=0;o.shed.fill(0);o.capAge=o.noseAge=o.kissAge=9;o.loose=o.moved=o.asked=o.ran=false}
    hard.g.setDrawRange(0,0);film.g.setDrawRange(0,0);solid.visible=soft.visible=false
  }
  function dispose(){
    reset();for(const h of names)adopt(h,null);
    for(const m of [solid,soft]){m.removeFromParent();m.geometry.dispose()}
    matte.dispose();veil.dispose()
  }
  return {adopt,bow:wear,tuft,kiss,cap,sprinkle,spray,dizzy,feather,balls,burst,update,reset,dispose,
    cost:()=>({draws:+solid.visible+ +soft.visible,triangles:((solid.visible?hard.i:0)+(soft.visible?film.i:0))/3,solid:hard.i/3,soft:film.i/3,vertices:hard.v+film.v})}
}
