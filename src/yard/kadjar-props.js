import * as T from 'three';
import {seed} from '../kit.js';
import {sculpt} from './items.js';
import {floorY} from './layout.js';

// Everything funny that happens around the family car. All of it lives in two
// meshes: `solid` for things and `soft` for light, water and shadows. Models
// are stamped into them every frame, so a joke costs two draws and no joke none.
//   play.surprise {kind,t,x,y,z}  cat | balloons | fruit | bone, from the trunk floor
//   play.wash {k,u,on}            k strokes, u 0..1; `hand` {x,y,z} of the girl, `at` {x,z} of Lili
//   play.party {on,t}             play.ducks {on,x,z,heading,n,hop}
//   play.girlSeat {belt}          0..1, else the belt fastens itself when shown
//   play.car {x,y,z,heading,foam}
const {PI,sin,cos,min,max,abs,sqrt,hypot,atan2,exp,floor}=Math,tau=PI*2,G=9.8;
const clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x;
const ease=(a,b,x)=>{const k=clamp((x-a)/(b-a));return k*k*(3-2*k)};
const mix=(a,b,t)=>a+(b-a)*t;
const spring=x=>x<=0?0:1-exp(-6.5*x)*cos(11*x);
const rgb=c=>new T.Color(c);
const pair=[1,-1];
const R=(()=>{const r=seed(4711);return Float32Array.from({length:512},()=>r())})();
const rnd=i=>R[i&511];

// ---- Shapes --------------------------------------------------------------
// A smooth body through a few cross-sections [along, offset, rx, ry].
function hull(rows,sides=12,fine=2,axis='z'){
  const spline=(a,b,c,d,t)=>.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t*t*t),last=rows.length-1;
  const rings=[],pos=[],idx=[],n=()=>pos.length/3;
  for(let i=0;i<last;i++)for(let k=0;k<fine;k++){
    const q=j=>rows[max(0,min(last,i+j))];
    rings.push([0,1,2,3].map(m=>{const v=spline(q(-1)[m],q(0)[m],q(1)[m],q(2)[m],k/fine);return m>1?max(.0004,v):v}))
  }
  rings.push(rows[last]);
  const put=(x,u,w)=>axis==='z'?pos.push(x,u,w):pos.push(x,w,u);
  for(const [w,o,rx,ry] of rings)for(let k=0;k<sides;k++)put(cos(k/sides*tau)*rx,o+sin(k/sides*tau)*ry,w);
  const tri=(a,b,c)=>axis==='z'?idx.push(a,b,c):idx.push(a,c,b);
  for(let i=0;i<rings.length-1;i++)for(let k=0;k<sides;k++){
    const a=i*sides+k,b=i*sides+(k+1)%sides;tri(a,b,a+sides);tri(b,b+sides,a+sides)
  }
  const a=n(),e=(rings.length-1)*sides;put(0,rings[0][1],rings[0][0]);put(0,rows[last][1],rows[last][0]);
  for(let k=0;k<sides;k++){tri(a,(k+1)%sides,k);tri(a+1,e+k,e+(k+1)%sides)}
  return shell(pos,idx)
}
function shell(pos,idx){
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();return g
}
// A band along points [x,y,z,nx,ny,nz]: a ribbon with a little thickness.
function band(points,width,thick=.004){
  const pos=[],idx=[],t=new T.Vector3(),n=new T.Vector3(),w=new T.Vector3(),last=points.length-1;
  points.forEach((p,i)=>{
    const a=points[max(0,i-1)],b=points[min(last,i+1)],k=typeof width==='function'?width(i/last):width;
    t.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize();n.set(p[3],p[4],p[5]);n.addScaledVector(t,-n.dot(t)).normalize();w.crossVectors(n,t);
    for(const [s,h] of [[-.5,0],[-.42,thick],[.42,thick],[.5,0],[.42,-thick],[-.42,-thick]])
      pos.push(p[0]+w.x*s*k+n.x*h,p[1]+w.y*s*k+n.y*h,p[2]+w.z*s*k+n.z*h);
    if(i)for(let j=0;j<6;j++){const c=i*6+j,d=i*6+(j+1)%6;idx.push(c-6,c,d-6,d-6,c,d)}
  });
  return shell(pos,idx)
}
const lathe=(points,n=16)=>new T.LatheGeometry(points.map(p=>new T.Vector2(p[0],p[1])),n);
function pack(m){
  const g=m.merge(),a=g.attributes;
  return {n:a.position.count,p:a.position.array,q:a.normal.array,c:a.color.array,i:g.index.array}
}
const lump=(m,c,x,y,z,r,paint,k=.14)=>m.add(new T.SphereGeometry(r,8,5).scale(1,.92,1).translate(x,y,z),c,paint,k);

function kittenHead(){
  const m=sculpt(),white=rgb(0xfff6ea),dark=rgb(0xc9641f),ginger=0xf29a45,g=new T.SphereGeometry(1,22,16),p=g.attributes.position;
  // Wide cheeks, a low forehead, a small chin.
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i),c=1+.13*exp(-((y+.28)**2)/.12)*x*x;
    p.setXYZ(i,x*.066*c,y*(y>0?.05:.047),z*.054)
  }
  g.computeVertexNormals();
  m.add(g,ginger,(q,n,c)=>{
    const x=abs(q.x),bars=max(0,cos(x*330))*ease(.008,.03,q.y)*ease(-.02,.02,q.z);
    c.lerp(dark,.62*bars+.55*ease(.04,.062,x)*max(0,sin(q.y*260+1)));
    c.lerp(white,max(ease(.013,.006,x-.012*ease(.03,-.01,q.y))*ease(.045,.02,q.y),ease(-.006,-.018,q.y+.012*ease(.02,.05,x)))*ease(.012,.03,q.z))
  },.12);
  for(const s of pair){
    m.oval(white,s*.0145,-.0165,.0505,.0175,.0135,.0125,10,7);
    // Ears stand on the round head, open to the front.
    const ear=hull([[0,0,.027,.0125],[.016,-.002,.0225,.0105],[.034,-.003,.012,.0065],[.047,-.004,.002,.002]],9,1,'y');
    m.add(ear.rotateZ(-s*.36).translate(s*.0395,.031,-.004),ginger,(q,n,c)=>c.lerp(dark,ease(.05,.075,q.y)*.55));
    const pink=hull([[0,0,.0185,.004],[.014,0,.0135,.004],[.031,0,.002,.002]],7,1,'y');
    m.add(pink.rotateZ(-s*.36).translate(s*.0397,.0335,.0056),0xffb3ab);
    for(const k of [-1,0,1])m.add(new T.CylinderGeometry(.0005,.0009,.05,3,1).rotateZ(PI/2+s*k*.2).translate(s*.051,-.0165+k*.006,.049),0xffffff)
  }
  m.oval(0xff8d8d,0,-.0075,.0625,.0062,.0044,.0045,8,6);
  m.oval(white,0,-.029,.043,.013,.009,.012,9,6);
  return pack(m)
}
function kittenEyes(){
  const m=sculpt();
  for(const s of pair){
    const at=(g,k=0)=>g.rotateY(s*.42).rotateX(-.05).translate(s*(.0275+k*.4),0,.0455+k);
    m.add(at(new T.SphereGeometry(1,14,10).scale(.0158,.0168,.0075)),0x3a2320,null,.05);
    m.add(at(new T.SphereGeometry(1,14,10).scale(.0138,.0146,.0075),.0012),0x57c7b4,(p,n,c)=>c.lerp(rgb(0xb9f0a0),clamp(-p.y*60)),.05);
    m.add(at(new T.SphereGeometry(1,12,8).scale(.0092,.0112,.0065),.0032),0x15131c,null,.05);
    m.add(new T.SphereGeometry(.0037,7,5).translate(s*.029-.003,.0052,.0562),0xffffff,null,0);
    m.add(new T.SphereGeometry(.0018,6,4).translate(s*.029+.0045,-.0045,.0555),0xffffff,null,0)
  }
  return pack(m)
}
function kittenLids(){
  const m=sculpt();
  for(const s of pair)m.add(new T.TorusGeometry(.0125,.0017,5,9,PI).rotateZ(PI).rotateY(s*.42).translate(s*.0275,.004,.0508),0x5a2d1c);
  return pack(m)
}
function kittenMouth(){
  const m=sculpt();
  m.add(new T.SphereGeometry(1,12,8).scale(.0135,.0165,.007).translate(0,-.012,0),0x7c2436);
  m.add(new T.SphereGeometry(1,10,7).scale(.0085,.009,.006).translate(0,-.0185,.0035),0xff8f9c);
  for(const s of pair)m.add(new T.ConeGeometry(.0018,.005,4).rotateX(PI).translate(s*.007,-.001,.006),0xffffff);
  return pack(m)
}
function pawModel(){
  const m=sculpt();m.oval(0xfff6ea,0,.003,.006,.0165,.0125,.02,10,7);
  for(const x of [-.0062,.0062])m.oval(0xe0b9a4,x,.0055,.0243,.0012,.0062,.0022,5,4);
  return pack(m)
}
function boxModel(){
  const m=sculpt(),W=.4,H=.17,D=.33,t=.009,card=0xd9a869,deep=rgb(0xa8743f);
  const wall=(w,h,d,x,y,z,inside)=>m.add(new T.BoxGeometry(w,h,d,1,4,1).translate(x,y,z),card,(p,n,c)=>{
    // It gets darker towards the bottom, where the light does not come.
    if(inside(n))c.lerp(deep,.75-.6*p.y/H);else c.offsetHSL(0,0,.02*p.y/H)},.1);
  wall(W,H,t,0,H/2,D/2,n=>n.z<-.5);wall(W,H,t,0,H/2,-D/2,n=>n.z>.5);
  wall(t,H,D,W/2,H/2,0,n=>n.x<-.5);wall(t,H,D,-W/2,H/2,0,n=>n.x>.5);
  const flap=(w,d,x,z,ry,open)=>m.add(new T.BoxGeometry(w,t*.8,d,1,1,3).translate(0,0,d/2).rotateX(open).rotateY(ry).translate(x,H,z),0xe6bb80,null,.24);
  flap(W-.02,.13,0,-D/2,PI,.2);flap(D-.02,.14,W/2,0,PI/2,.55);flap(D-.02,.14,-W/2,0,-PI/2,.7);
  // A soft blanket with a checked edge fills the bottom.
  const b=new T.SphereGeometry(1,30,11,0,tau,0,PI/2),p=b.attributes.position;
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i),a=hypot(x,z)||1,k=max(abs(x),abs(z))/a;
    p.setXYZ(i,x/max(k,.72)*.196,.055+.03*(a**6)+.006*sin(x*9)*cos(z*7)*y,z/max(k,.72)*.158)
  }
  b.computeVertexNormals();
  m.add(b,0x4cc3cd,(q,n,c)=>c.lerp(rgb(0xd9fbf4),.75*ease(.6,.95,sin(hypot(q.x,q.z)*105))),.24);
  // A heart and a paw, drawn with a thick felt pen on the front.
  const print=(x,y,rx,ry,a=0)=>m.add(new T.CylinderGeometry(1,1,.002,12).rotateX(PI/2).scale(rx,ry,1).rotateZ(a).translate(x,y,D/2+t/2+.001),0xe2574c,null,.05);
  print(0,.062,.03,.0235);print(-.036,.088,.0105,.0145,.4);print(.036,.088,.0105,.0145,-.4);print(-.0135,.106,.0105,.015,.1);print(.0135,.106,.0105,.015,-.1);
  return pack(m)
}
// White, so that the stamp gives it a colour.
function balloonModel(heart){
  const m=sculpt(),g=heart?new T.SphereGeometry(1,18,14):lathe([[.004,-.196],[.017,-.19],[.009,-.178],[.03,-.158],[.075,-.112],[.117,-.05],[.139,.02],[.135,.08],[.107,.13],[.06,.16],[0,.17]],15);
  if(heart){
    const p=g.attributes.position;
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),y=p.getY(i),z=p.getZ(i),low=clamp(-y);
      p.setXYZ(i,x*.158*(1-.52*low*low),(y*.135+abs(x)**.8*.075-.028)*(1+.16*low),z*.088*(1-.35*low))
    }
    g.computeVertexNormals();
    m.add(new T.ConeGeometry(.016,.026,8).translate(0,-.19,0),0xffffff)
  }
  // The skin lets some light through at the rim and near the knot.
  m.add(g,0xffffff,(p,n,c)=>c.multiplyScalar(.95+.05*ease(-.1,.12,p.y)),.07);
  return pack(m)
}
function melonModel(){
  const m=sculpt(),dark=rgb(0x1d6b35),pale=rgb(0xa9db68);
  m.add(new T.SphereGeometry(1,30,14).scale(.175,.165,.175),0x57b04a,(p,n,c)=>{
    const a=atan2(p.z,p.x),y=p.y/.165,band=cos(a*9+.35*sin(y*7+a*2));
    c.lerp(pale,ease(-.35,-.95,band)*.75);c.lerp(dark,ease(-.05,.4,band)*ease(1,.86,abs(y)));
    c.lerp(rgb(0xf3e08a),ease(.72,.95,n.x*.8-n.y*.45)*.8)
  },.16);
  m.add(new T.TorusGeometry(.028,.007,5,9,PI*1.3).rotateY(.6).translate(0,.178,0),0x7b9a3e);
  return pack(m)
}
function orangeModel(){
  const m=sculpt();
  m.add(new T.SphereGeometry(.075,15,11),0xff9422,(p,n,c)=>c.offsetHSL(0,0,.025*sin(p.x*300+p.y*170)*sin(p.z*280)),.18);
  m.oval(0x5e7d2c,0,.0735,0,.011,.004,.011,7,4);
  m.add(hull([[0,0,.002,.002],[.022,.004,.016,.0025],[.05,0,.001,.001]],7,2).rotateX(-.35).translate(.004,.076,0),0x5cb644);
  return pack(m)
}
function boneModel(){
  const m=sculpt(),shade=rgb(0xeac489),cream=0xfff3da;
  // One smooth line from end to end; the knuckles sink into it.
  m.add(hull([[-.52,0,.02,.02],[-.47,0,.11,.095],[-.38,0,.105,.09],[-.27,0,.075,.07],[0,0,.066,.063],[.27,0,.075,.07],[.38,0,.105,.09],[.47,0,.11,.095],[.52,0,.02,.02]],14,2),cream,
    (p,n,c)=>c.lerp(shade,.5*ease(.36,.26,abs(p.z))*ease(0,.2,abs(p.z))));
  for(const s of pair)for(const e of pair)
    m.add(new T.SphereGeometry(1,16,12).scale(.112,.105,.118).translate(s*.098,0,e*.5),cream,(p,n,c)=>c.lerp(shade,.55*ease(.045,.005,abs(p.x))));
  // The bow: two loops, two tails and a knot, tied around the middle.
  const red=0xf23f5d,dark=rgb(0xb01d42);
  m.add(new T.TorusGeometry(.069,.022,8,20).scale(1,1,1.7),red,null,.22);
  // Its loops are pillows with a fold, spread along the bone and seen from both sides.
  for(const s of pair){
    const loop=hull([[0,0,.012,.02],[.035,.006,.026,.034],[.1,.022,.038,.066],[.165,.034,.036,.08],[.215,.036,.022,.062],[.235,.036,.004,.012]],12,3);
    if(s<0)loop.rotateY(PI);
    m.add(loop.rotateX(-.38*s).translate(0,.105,0),red,(p,n,c)=>c.lerp(dark,.75*ease(.075,.02,abs(p.z))*(.6+.4*sin(p.y*150))).lerp(dark,.55*ease(1,.55,hypot((abs(p.z)-.148)/.052,(p.y-.188)/.042))),.2);
    for(const e of pair){
      const tail=[];for(let i=0;i<=6;i++){const k=i/6;tail.push([e*(.03+.075*sin(k*1.9)),.105-.16*k*k,s*(.012+.13*k),e,.5-.4*k,s*.25])}
      m.add(band(tail,k=>.045+.035*k,.005),red,(p,n,c)=>c.lerp(dark,.55*ease(.07,.015,abs(p.z))),.2)
    }
  }
  m.oval(0xff5f78,0,.112,0,.05,.034,.034,12,8);
  return pack(m)
}
function bucketModel(){
  const m=sculpt(),teal=0x2f9fe0;
  m.lathe(teal,[[.002,.004],[.098,.004],[.104,.012],[.136,.222],[.15,.226],[.15,.242],[.13,.242],[.124,.2],[.002,.19]],24);
  m.lathe(0xffd34e,[[.1235,.128],[.128,.158],[.129,.158],[.1245,.128]],24);
  m.add(new T.TorusGeometry(.146,.0065,5,18,PI).rotateX(-.95).translate(0,.232,0),0xe9eef4);
  m.add(new T.CylinderGeometry(.013,.013,.075,8).rotateZ(PI/2).translate(0,.232+.146*cos(.95),-.146*sin(.95)),0xffd34e);
  const foam=(p,n,c)=>c.lerp(rgb(0xb7dcf8),clamp(.35-n.y*.5));
  for(let i=0;i<9;i++){const a=i*2.4,r=.032*sqrt(i);lump(m,0xffffff,cos(a)*r,.222+.03*rnd(i),sin(a)*r,.045+.018*rnd(i+9),foam)}
  lump(m,0xffffff,.125,.205,.06,.035,foam);lump(m,0xffffff,.137,.165,.066,.022,foam);
  return pack(m)
}
function spongeModel(){
  const m=sculpt(),g=new T.BoxGeometry(2,2,2,6,3,4),p=g.attributes.position;
  for(let i=0;i<p.count;i++){
    const f=v=>Math.sign(v)*(1-(1-abs(v))**1.6),x=p.getX(i),y=p.getY(i),z=p.getZ(i),l=(abs(x)**5+abs(y)**5+abs(z)**5)**.2;
    p.setXYZ(i,f(x)/l*.125,f(y)/l*.052,f(z)/l*.082)
  }
  g.computeVertexNormals();
  m.add(g,0xffd338,(q,n,c)=>{if(q.y<-.012)c.setHex(0x38b7a4)},.16);
  for(let i=0;i<13;i++){
    const x=(rnd(i+40)-.5)*.19,z=(rnd(i+60)-.5)*.12,top=i<7;
    top?m.oval(0xd99a14,x,.0505,z,.009+.007*rnd(i),.003,.008+.005*rnd(i+3),7,4):m.oval(0xd99a14,x,.02*rnd(i+5)+.006,(i%2?1:-1)*.0805,.008,.007,.003,7,4)
  }
  return pack(m)
}
function foamModel(){
  const m=sculpt(),f=(p,n,c)=>c.lerp(rgb(0x9fd0fa),clamp(.36-n.y*.5));
  lump(m,0xffffff,0,.02,0,.66,f);lump(m,0xffffff,.56,-.1,.1,.46,f);lump(m,0xffffff,-.5,.08,-.1,.5,f);
  return pack(m)
}
function brushModel(){
  // The handle points along -Z, the bristles look down.
  const m=sculpt();
  m.add(hull([[-.98,.12,.006,.006],[-.97,.12,.02,.02],[-.72,.1,.0215,.0215],[-.7,.098,.013,.013],[-.12,.05,.013,.013],[0,.04,.016,.016]],9,1),0xff7a3c,(p,n,c)=>{if(p.z>-.7)c.setHex(0xdfe6ee)});
  m.add(new T.BoxGeometry(.42,.035,.075,6,1,2).translate(0,.03,.03),0xff7a3c,null,.24);
  const g=new T.BoxGeometry(.41,.1,.07,20,2,2),p=g.attributes.position;
  for(let i=0;i<p.count;i++)if(p.getY(i)<-.02){const k=1.14;p.setX(i,p.getX(i)*1.05);p.setZ(i,p.getZ(i)*k*1.25);p.setY(i,p.getY(i)-.012*(i%3))}
  g.computeVertexNormals();
  m.add(g.translate(0,-.035,.03),0x3f8fe0,(q,n,c)=>c.offsetHSL(0,0,.09*sin(q.x*150)).lerp(rgb(0xffffff),ease(-.05,-.09,q.y)*.8),.12);
  return pack(m)
}
const snowTint=(p,n,c)=>c.lerp(rgb(0xa8c9f2),clamp(.42-n.y*.5)*.75);
function slabModel(){
  // A pillow of snow one unit wide and long, a little lumpy on top.
  const m=sculpt(),g=new T.SphereGeometry(1,18,10),p=g.attributes.position;
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i),l=(x**4+z**4+(abs(y)**2.6))**.25||1;
    p.setXYZ(i,x/l*.5,y>0?y/l*(.8+.16*sin(x*5+1)*cos(z*6)):y/l*.3,z/l*.5)
  }
  g.computeVertexNormals();m.add(g,0xffffff,snowTint,.1);return pack(m)
}
function heapModel(){
  const m=sculpt(),g=lathe([[1,-.03],[.96,.06],[.78,.26],[.5,.5],[.24,.62],[0,.65]],15),p=g.attributes.position;
  for(let i=0;i<p.count;i++){const a=atan2(p.getZ(i),p.getX(i)),k=1+.1*sin(a*3+1)+.06*sin(a*7);p.setX(i,p.getX(i)*k);p.setZ(i,p.getZ(i)*k)}
  g.computeVertexNormals();m.add(g,0xffffff,snowTint,.1);
  for(let i=0;i<5;i++){const a=i*1.4+.4;lump(m,0xffffff,cos(a)*.86,.1,sin(a)*.86,.2+.1*rnd(i),snowTint)}
  return pack(m)
}
function chunkModel(){
  const m=sculpt(),g=new T.SphereGeometry(1,7,5),p=g.attributes.position;
  for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),k=1+.16*sin(x*5+y*3)*cos(z*4+1);p.setXYZ(i,x*k,y*k*.86,z*k)}
  g.computeVertexNormals();m.add(g,0xffffff,(q,n,c)=>c.lerp(rgb(0xb9d5f6),clamp(.3-n.y*.4)*.7),.04);return pack(m)
}
function mirrorBall(){
  // Every little mirror is flat and has a shade of its own.
  const m=sculpt(),r=.2,rows=9,pos=[],idx=[],shade=[];
  for(let i=0;i<rows;i++){
    const a=-PI/2+PI*(i+.04)/rows,b=-PI/2+PI*(i+.96)/rows,n=max(5,Math.round(17*cos((a+b)/2)));
    for(let k=0;k<n;k++){
      const u=(k+.05)/n*tau,v=(k+.95)/n*tau,o=pos.length/3;
      for(const [e,w] of [[a,u],[a,v],[b,v],[b,u]])pos.push(cos(e)*cos(w)*r,sin(e)*r,cos(e)*sin(w)*r);
      idx.push(o,o+2,o+1,o,o+3,o+2);const s=rnd(i*31+k*7);shade.push(s,s,s,s)
    }
  }
  const g=shell(pos,idx),hues=[0xffffff,0xbfd9ff,0x8fb4e8,0xffc9ea,0xe9f6ff,0x7d97c9].map(rgb);let at=0;
  m.add(g,0xffffff,(p,n,c)=>c.copy(hues[floor(shade[at++]*5.99)]),.05);
  m.add(new T.SphereGeometry(r*.965,14,9),0x4d5670,null,.1);
  m.add(new T.CylinderGeometry(.045,.055,.05,12).translate(0,-.215,0),0xffd24a);
  return pack(m)
}
function standModel(){
  const m=sculpt();
  m.lathe(0x3d4660,[[.15,0],[.15,.02],[.12,.04],[.035,.055],[.02,.075],[.02,.42],[0,.42]],16);
  m.add(new T.TorusGeometry(.128,.0085,5,18).rotateX(PI/2).translate(0,.034,0),0xff5fa8);return pack(m)
}

// ---- Ducks. The neck is the joint of the head, the legs hang from the hips.
const brown=0xb98553,umber=rgb(0x6d4529),sand=rgb(0xe9c794);
function henBody(){
  const m=sculpt();
  m.add(hull([[-.35,.335,.008,.005],[-.31,.312,.045,.016],[-.25,.275,.088,.05],[-.16,.23,.132,.1],[-.03,.205,.153,.13],[.1,.215,.138,.13],[.19,.245,.1,.098],[.235,.265,.05,.05],[.245,.27,.004,.004]],18,2),brown,(p,n,c)=>{
    // Scales of feathers: a dark heart with a pale rim.
    const v=p.z*46,u=atan2(p.x,p.y-.2)*6+(floor(v)%2)*PI/2,k=v-floor(v);
    c.lerp(umber,.62*ease(.95,.35,abs(sin(u/2))+k*.3)).lerp(sand,ease(.62,1,k)*.5);
    c.lerp(sand,ease(-.2,-.75,n.y)*.8);if(p.z<-.27)c.lerp(sand,.5)
  },.16);
  return pack(m)
}
function henHead(){
  const m=sculpt(),cream=rgb(0xf4deb3);
  m.add(hull([[-.05,-.02,.07,.078],[.0,0,.058,.062],[.06,.02,.043,.046],[.115,.03,.043,.047],[.16,.04,.059,.066],[.205,.045,.063,.071],[.245,.04,.052,.06],[.272,.034,.024,.03],[.278,.032,.003,.003]],13,2,'y'),0xcf9d66,(p,n,c)=>{
    const face=ease(.11,.15,p.y);
    c.lerp(umber,.35*(1-face)*max(0,sin(p.y*170)*cos(atan2(p.x,p.z)*5)));
    c.lerp(cream,.75*face).lerp(umber,face*max(ease(.228,.25,p.y)*.95,ease(.013,.004,abs(p.y-.206+.1*max(0,.06-p.z)))*ease(.0,.02,abs(p.x))*.9))
  },.14);
  // The bill is wide and curls up at the corners: she smiles.
  m.add(hull([[.075,.186,.026,.021],[.1,.183,.03,.017],[.135,.177,.034,.01],[.165,.177,.031,.007],[.18,.18,.012,.003]],10,1),0xffa02e,(p,n,c)=>{if(n.y>.4&&abs(p.x)<.012&&abs(p.x)>.006&&p.z<.125&&p.z>.112)c.setHex(0x9a5410)});
  for(const s of pair){
    const at=(g,o)=>g.rotateY(s*1.05).translate(s*(.05+o),.209,.079+o*.5);
    m.add(at(new T.SphereGeometry(1,10,7).scale(.0195,.021,.008),0),0xfffaf0,null,.05);
    m.add(at(new T.SphereGeometry(1,9,6).scale(.0135,.0155,.008),.0035),0x1d1822,null,.05);
    m.oval(0xffffff,s*.0585,.2155,.0895,.0042,.0042,.0042,5,4)
  }
  return pack(m)
}
function henJaw(){const m=sculpt();m.add(hull([[0,0,.022,.008],[.05,-.003,.028,.006],[.085,0,.022,.004],[.095,.002,.004,.002]],8,1),0xf08a1c);return pack(m)}
function henWing(){
  const m=sculpt(),blue=rgb(0x2f6fe0),white=rgb(0xffffff);
  // Hangs from the shoulder, close to the left side.
  m.add(hull([[-.27,.03,.004,.012],[-.2,.012,.016,.045],[-.1,-.012,.026,.07],[0,-.012,.028,.068],[.055,-.004,.012,.035],[.062,0,.002,.004]],8,3),0xa9743f,(p,n,c)=>{
    const z=p.z;
    if(z<-.105&&z>-.185&&p.y<.03)c.copy(abs(z+.145)<.028?blue:white);else if(z<-.185)c.copy(umber);
    else c.lerp(umber,.6*ease(.3,.9,sin(z*120)*cos(p.y*90))).lerp(sand,.3*ease(.2,.9,-sin(z*120)))
  },.18);
  return pack(m)
}
function legModel(k,l,color=0xff9a2b){
  // `k` is the size of the foot, `l` the height of the hip.
  const m=sculpt();
  m.add(new T.CylinderGeometry(.011*k,.0125*k,l,6,1).translate(0,-l/2,0),color);
  const g=shell([0,.012*k,-.02*k,-.05*k,.004*k,.072*k,-.02*k,.009*k,.062*k,0,.007*k,.092*k,.02*k,.009*k,.062*k,.05*k,.004*k,.072*k,0,0,.03*k],
    [0,1,2,0,2,3,0,3,4,0,4,5,6,1,0,6,0,5,6,2,1,6,3,2,6,4,3,6,5,4]);
  m.add(g.translate(0,-l,0),color,null,.1);return pack(m)
}
const lemon=0xffdc45;
function chickBody(){
  const m=sculpt(),cocoa=rgb(0x9a6a2c),pale=rgb(0xfff3b0);
  m.add(hull([[-.118,.152,.004,.004],[-.1,.14,.022,.018],[-.07,.115,.055,.048],[-.01,.098,.073,.066],[.04,.103,.066,.062],[.078,.115,.036,.036],[.086,.12,.003,.003]],11,2),lemon,
    (p,n,c)=>c.lerp(cocoa,.75*ease(.55,.9,n.y)*ease(.05,-.02,p.z)).lerp(pale,ease(.1,-.7,n.y)*.7));
  return pack(m)
}
function chickHead(){
  const m=sculpt(),cocoa=rgb(0x9a6a2c);
  m.add(new T.SphereGeometry(1,13,9).scale(.06,.057,.06).translate(0,.058,.012),lemon,(p,n,c)=>{
    c.lerp(cocoa,.8*ease(.035,.02,abs(p.x))*ease(.35,.75,n.y));
    c.lerp(rgb(0xffa95c),.5*ease(.03,.012,hypot(abs(p.x)-.045,p.y-.045,(p.z-.045)*.7)))
  },.13);
  m.add(hull([[.056,.05,.02,.013],[.072,.049,.02,.009],[.092,.049,.016,.005],[.1,.051,.003,.002]],8,1),0xff9a2b);
  for(const s of pair){
    m.add(new T.SphereGeometry(1,8,6).scale(.0105,.0125,.006).rotateY(s*.72).translate(s*.0385,.069,.0555),0x1d1822,null,.05);
    m.oval(0xffffff,s*.0395,.0745,.061,.0036,.0036,.0032,5,3)
  }
  for(let i=0;i<3;i++)m.add(new T.ConeGeometry(.0035,.03,4).rotateX(-.5-i*.3).translate(0,.122-i*.003,.004-i*.009),0xe0a92c);
  return pack(m)
}
function chickWing(){const m=sculpt();m.add(hull([[-.075,.01,.003,.005],[-.045,0,.011,.022],[-.005,-.004,.013,.026],[.022,0,.002,.004]],7,1),0xf5c52e);return pack(m)}
function scarfModel(r,tail){
  // White and grey knit; the stamp turns it into two shades of one colour.
  const m=sculpt(),knit=(p,k)=>sin(k)>0?1:.6;
  m.add(new T.TorusGeometry(r,r*.27,5,16).scale(1,1,1.3).rotateX(PI/2),0xffffff,(p,n,c)=>c.multiplyScalar(knit(p,atan2(p.x,p.z)*8)),.12);
  const path=[];for(let i=0;i<=5;i++){const k=i/5;path.push([r*(.72+.3*k),-tail*k,r*(.86+.35*sin(k*2.4)),.5,.2,.9])}
  m.add(band(path,r*.62,r*.09),0xffffff,(p,n,c)=>c.multiplyScalar(knit(p,-p.y/tail*15)),.1);
  for(let i=0;i<4;i++)m.oval(0xffffff,r*(1.02+(i-1.5)*.13),-tail-r*.13,r*1.1,r*.055,r*.17,r*.055,5,4);
  return pack(m)
}

// ---- For Lili: mirrored glasses in a bright frame, made to sit on her nose.
function glassesModel(){
  const m=sculpt(),N=26,frame=0xff3f86,hot=rgb(0xff8a3c),deep=rgb(0x2a1450),rose=rgb(0xe0327e),n=new T.Vector3();
  const depth=x=>.1195-4*x*x;
  const rim=(a,k,s)=>{
    const c=cos(a),d=sin(a),e=(q,p)=>Math.sign(q)*abs(q)**p,X=e(c,.72),Y=e(d,.8);
    // Wider at the top, lifted at the temple, cut back for the nose.
    const x=.0495+X*(.0385+.004*Y)*k,y=.0165+(Y*(.0275-.004*(X<0&&Y<0?X*Y:0))+.0055*max(0,X)*max(0,Y+.3))*k;
    return [s*x,y,depth(x)]
  };
  for(const s of pair){
    const pts=[],pos=[],idx=[];
    for(let i=0;i<=N;i++){const a=i/N*tau*s,p=rim(a,1,s);pts.push(new T.Vector3(p[0],p[1],p[2]))}
    pts.pop();
    m.add(new T.TubeGeometry(new T.CatmullRomCurve3(pts,true),30,.0056,6,true),frame,null,.22);
    // The lens is a shallow dish with a sunset on it.
    const rings=[0,.45,.8,1];pos.push(...rim(0,0,s));pos[2]+=.005;
    for(const k of rings.slice(1))for(let i=0;i<N;i++){const p=rim(i/N*tau*s,k,s);pos.push(p[0],p[1],p[2]+.005*(1-k*k))}
    for(let i=0;i<N;i++){const j=(i+1)%N;idx.push(0,1+i,1+j);for(let r=0;r<2;r++){const a=1+r*N;idx.push(a+i,a+N+i,a+j,a+j,a+N+i,a+N+j)}}
    m.add(shell(pos,idx),0x2a1450,(p,q,c)=>{const y=(p.y+.01)/.05;c.copy(deep).lerp(rose,ease(.62,.3,y)).lerp(hot,ease(.34,.02,y))},0);
    // Two slanted gleams.
    for(const [o,w] of [[-.009,.006],[.003,.0026]]){
      const q=[];for(const [dx,dy] of [[o+.008,.017],[o+.008+w,.017],[o-.006,-.006],[o-.006+w,-.006]]){const x=.0475+s*dx;q.push(s*x,.0175+dy,depth(x)+.0068)}
      m.add(shell(q,[0,2,1,1,2,3]),0xffffff,(p,k,c)=>c.setHex(0xffffff),0)
    }
    const arm=[[s*.087,.03,.088],[s*.097,.029,.07],[s*.106,.026,.04],[s*.109,.021,-.005]].map(p=>[...p,s,0,.25]);
    m.add(band(arm,.0125,.003),frame,null,.2);
    m.add(new T.SphereGeometry(1,8,6).scale(.005,.005,.0065).translate(s*.0905,.033,.0865),0xffe066)
  }
  m.add(new T.TubeGeometry(new T.CatmullRomCurve3([[-.0145,.026,.1185],[-.005,.0315,.1245],[.005,.0315,.1245],[.0145,.026,.1185]].map(p=>new T.Vector3(...p))),8,.005,6),frame,null,.2);
  return m.merge()
}

export function makeCarProps(season='summer'){
  const winter=season==='winter',root=new T.Group();root.name='CarProps';
  const matte=new T.MeshLambertMaterial({vertexColors:true});

  // ---- Two growing batches
  const store=(V,I,rgba)=>{
    const g=new T.BufferGeometry(),b={P:new Float32Array(V*3),C:new Uint8Array(V*rgba),I:new Uint16Array(I),v:0,i:0,V,Imax:I,g};
    b.N=rgba===4?null:new Float32Array(V*3);
    const put=(name,a,n,norm)=>{const q=new T.BufferAttribute(a,n,norm);q.setUsage(T.DynamicDrawUsage);q.span={start:0,count:0};name?g.setAttribute(name,q):g.setIndex(q);return q};
    b.parts=[put('position',b.P,3),put('color',b.C,rgba,true),put('',b.I,1)];if(b.N)b.parts.push(put('normal',b.N,3));
    g.setDrawRange(0,0);return b
  };
  const hard=store(7000,8600*3,3),film=store(5200,7000*3,4);
  const solid=new T.Mesh(hard.g,matte);solid.name='CarThings';solid.receiveShadow=true;
  const veil=new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide});veil.forceSinglePass=true;
  const soft=new T.Mesh(film.g,veil);soft.name='CarLights';soft.renderOrder=5;
  for(const m of [solid,soft]){m.frustumCulled=false;m.castShadow=false;m.visible=false;root.add(m)}
  const right=new T.Vector3(1,0,0),up=new T.Vector3(0,1,0),back=new T.Vector3(0,0,1);
  soft.onBeforeRender=(r,s,camera)=>{const e=camera.matrixWorld.elements;right.set(e[0],e[1],e[2]);up.set(e[4],e[5],e[6]);back.set(e[8],e[9],e[10])};
  function send(b,mesh){
    mesh.visible=b.i>0;b.g.setDrawRange(0,b.i);
    if(b.i)for(const p of b.parts){const n=p===b.parts[2]?b.i:b.v*p.itemSize;p.span.count=n;p.clearUpdateRanges();p.updateRanges.push(p.span);p.needsUpdate=true}
  }

  // A copy of a model under the matrix M, tinted by `tone`.
  const plain=rgb(0xffffff);
  function stamp(m,M,tone=plain){
    const b=hard,n=m.n,I=m.i;
    if(b.v+n>b.V||b.i+I.length>b.Imax)return;
    const W=M.elements,a=W[0],d=W[1],g=W[2],h=W[4],e=W[5],j=W[6],c=W[8],f=W[9],k=W[10],x=W[12],y=W[13],z=W[14],P=b.P,N=b.N,C=b.C,p=m.p,q=m.q,s=m.c;
    // Cofactors keep the normals right on things that are being squashed.
    const A=e*k-j*f,B=j*c-h*k,D=h*f-e*c,E=f*g-d*k,F=a*k-g*c,H=d*c-a*f,J=d*j-g*e,K=g*h-a*j,L=a*e-d*h,flip=a*A+d*B+g*D<0;
    for(let i=0,o=b.v*3;i<n*3;i+=3,o+=3){
      const u=p[i],v=p[i+1],w=p[i+2],r=q[i],t=q[i+1],l=q[i+2];
      P[o]=a*u+h*v+c*w+x;P[o+1]=d*u+e*v+f*w+y;P[o+2]=g*u+j*v+k*w+z;
      N[o]=A*r+E*t+J*l;N[o+1]=B*r+F*t+K*l;N[o+2]=D*r+H*t+L*l;
      C[o]=s[i]*tone.r;C[o+1]=s[i+1]*tone.g;C[o+2]=s[i+2]*tone.b
    }
    if(flip)for(let i=b.v*3;i<(b.v+n)*3;i++)N[i]=-N[i];
    for(let i=0,o=b.i,v=b.v;i<I.length;i+=3,o+=3){b.I[o]=I[i]+v;b.I[o+1]=I[i+(flip?2:1)]+v;b.I[o+2]=I[i+(flip?1:2)]+v}
    b.v+=n;b.i+=I.length
  }
  // A living tube through SX,SY,SZ with the radii SR, in the space of M. Its
  // skin is a table of colours, one for every point of every ring.
  const S=24,SX=new Float32Array(S),SY=new Float32Array(S),SZ=new Float32Array(S),SR=new Float32Array(S);
  const dir=new T.Vector3(),top=new T.Vector3(),side=new T.Vector3(),v3=new T.Vector3(),w3=new T.Vector3();
  function tube(M,rings,sides,skin,wide=1){
    const b=hard;if(b.v+rings*sides>b.V||b.i+rings*sides*6>b.Imax)return;
    const e=M.elements;top.set(0,1,0);
    for(let i=0;i<rings;i++){
      const p=max(0,i-1),q=min(rings-1,i+1);dir.set(SX[q]-SX[p],SY[q]-SY[p],SZ[q]-SZ[p]);
      const l=dir.length()||1,slope=(SR[q]-SR[p])/l;dir.divideScalar(l);
      top.addScaledVector(dir,-top.dot(dir));if(top.lengthSq()<1e-6)top.set(0,0,-1);top.normalize();side.crossVectors(top,dir);
      for(let k=0;k<sides;k++){
        const u=cos(k/sides*tau),v=sin(k/sides*tau),o=(b.v+i*sides+k)*3,s=(i*sides+k)*3;
        const nx=side.x*u+top.x*v,ny=side.y*u+top.y*v,nz=side.z*u+top.z*v;
        const x=SX[i]+(side.x*u*wide+top.x*v)*SR[i],y=SY[i]+(side.y*u*wide+top.y*v)*SR[i],z=SZ[i]+(side.z*u*wide+top.z*v)*SR[i];
        b.P[o]=e[0]*x+e[4]*y+e[8]*z+e[12];b.P[o+1]=e[1]*x+e[5]*y+e[9]*z+e[13];b.P[o+2]=e[2]*x+e[6]*y+e[10]*z+e[14];
        const X=nx-dir.x*slope,Y=ny-dir.y*slope,Z=nz-dir.z*slope;
        b.N[o]=e[0]*X+e[4]*Y+e[8]*Z;b.N[o+1]=e[1]*X+e[5]*Y+e[9]*Z;b.N[o+2]=e[2]*X+e[6]*Y+e[10]*Z;
        b.C[o]=skin[s];b.C[o+1]=skin[s+1];b.C[o+2]=skin[s+2];
        if(i){const c=b.v+i*sides+k,d=b.v+i*sides+(k+1)%sides;b.I[b.i++]=c-sides;b.I[b.i++]=d-sides;b.I[b.i++]=c;b.I[b.i++]=d-sides;b.I[b.i++]=d;b.I[b.i++]=c}
      }
    }
    b.v+=rings*sides
  }
  const skin=(rings,sides,paint)=>{
    const out=new Uint8Array(rings*sides*3),c=new T.Color();
    for(let i=0;i<rings;i++)for(let k=0;k<sides;k++){
      const v=sin(k/sides*tau);paint(c,i/(rings-1),v,k/sides*tau);const l=255*(.88+.12*v),o=(i*sides+k)*3;
      out[o]=clamp(c.r)*l;out[o+1]=clamp(c.g)*l;out[o+2]=clamp(c.b)*l
    }
    return out
  };
  // Matrices without garbage
  const M=new T.Matrix4(),base=new T.Matrix4(),M2=new T.Matrix4(),M3=new T.Matrix4(),E=new T.Euler(0,0,0,'YXZ'),Q=new T.Quaternion(),Z3=new T.Vector3(),O3=new T.Vector3();
  const place=(out,x,y,z,ry=0,rx=0,rz=0,sx=1,sy=sx,sz=sx)=>out.compose(O3.set(x,y,z),Q.setFromEuler(E.set(rx,ry,rz)),Z3.set(sx,sy,sz));
  const within=(out,parent,x,y,z,ry,rx,rz,sx,sy,sz)=>place(out,x,y,z,ry,rx,rz,sx,sy,sz).premultiply(parent);

  // ---- Soft things
  const c0=new T.Color(),white=rgb(0xffffff),ink=rgb(winter?0x4a5f8d:0x2c3830);
  function dot(x,y,z,c,a){
    const b=film,i=b.v*3,j=b.v*4;
    b.P[i]=x;b.P[i+1]=y;b.P[i+2]=z;b.C[j]=clamp(c.r)*255;b.C[j+1]=clamp(c.g)*255;b.C[j+2]=clamp(c.b)*255;b.C[j+3]=clamp(a)*255;return b.v++
  }
  const face=(a,b,c)=>{const f=film;f.I[f.i++]=a;f.I[f.i++]=b;f.I[f.i++]=c};
  const room=(v,t)=>film.v+v<=film.V&&film.i+t*3<=film.Imax;
  // A fan with two rims in the plane of the vectors u and w.
  const u3=new T.Vector3(),t3=new T.Vector3();
  function patch(x,y,z,u,w,c,a,a1,a2,k=.62,n=16){
    if(!room(2*n+1,3*n))return;
    const o=dot(x,y,z,c,a);
    for(let r=0;r<2;r++)for(let i=0;i<n;i++){const p=cos(i/n*tau)*(r?1:k),q=sin(i/n*tau)*(r?1:k);dot(x+u.x*p+w.x*q,y+u.y*p+w.y*q,z+u.z*p+w.z*q,c,r?a2:a1)}
    for(let i=0;i<n;i++){const j=(i+1)%n,p=o+1+n;face(o,o+1+i,o+1+j);face(o+1+i,p+i,p+j);face(p+j,o+1+j,o+1+i)}
  }
  const ground=(x,z,rx,rz,h,c,a,y=.008,edge=0,n=16)=>patch(x,floorY+y,z,u3.set(cos(h)*rx,0,-sin(h)*rx),t3.set(sin(h)*rz,0,cos(h)*rz),c,a,a*.8,edge,.6,n);
  const shade=(x,z,rx,rz,h,a)=>a>.01&&ground(x,z,rx,rz,h,ink,.5*a,.006);
  const puff=(x,y,z,r,c,a)=>r>.002&&a>.01&&patch(x,y,z,u3.copy(right).multiplyScalar(r),t3.copy(up).multiplyScalar(r),c,a,a*.85,0,.66,12);
  function burst(x,y,z,age,life,n,size,speed,c,s=0,a=.9){
    if(age<0||age>life)return;
    const u=age/life,f=(1-exp(-3*age))/3;
    for(let i=0;i<n;i++){const q=i/n*tau+rnd(s+i)*1.5,v=speed*(.6+.8*rnd(s+i+50));puff(x+cos(q)*v*f,y+(.25+.7*rnd(s+i+90))*speed*f,z+sin(q)*v*f,size*(.6+1.1*sqrt(u))*(.7+.6*rnd(s+i+7)),c,a*(1-u)*ease(0,.12,u))}
  }
  // Cut-outs looking at the camera: [x,y] pairs around the middle.
  const star=Array.from({length:16},(_,i)=>{const a=i/16*tau,r=i%4===0?1:i%2?.4:.36;return [cos(a)*r,sin(a)*r]});
  const drop=Array.from({length:12},(_,i)=>{const a=i/12*tau;return [.62*sin(a)*sin(a/2)**1.4,cos(a)]});
  const heart=Array.from({length:20},(_,i)=>{const a=i/20*tau;return [.98*sin(a)**3,(13*cos(a)-5*cos(2*a)-2*cos(3*a)-cos(4*a))/16.5+.12]});
  // Two quavers under one beam, made of convex pieces: middle, then outline.
  const oval=x=>[x,-.62,Array.from({length:10},(_,i)=>{const a=i/10*tau,c=cos(a)*.31,d=sin(a)*.22;return [c*.94-d*.34,c*.34+d*.94]})];
  const quavers=[oval(-.56),oval(.42),[-.3,.05,[[-.055,-.68],[.055,-.66],[.055,.62],[-.055,.62]]],[.68,.2,[[-.055,-.8],[.055,-.78],[.055,.62],[-.055,.62]]],[.19,.72,[[-.545,-.24],[.545,-.06],[.545,.22],[-.545,.04]]]];
  function song(x,y,z,size,angle,c){
    if(size<.004||!room(90,70))return;
    const ca=cos(angle)*size,sa=sin(angle)*size,at=(p,q,k)=>{const u=p*ca-q*sa,v=p*sa+q*ca;return dot(x+right.x*u+up.x*v,y+right.y*u+up.y*v,z+right.z*u+up.z*v,k,1)};
    for(const k of [white,c])for(const [p,q,line] of quavers){
      const n=line.length,o=at(p,q,k);
      for(const l of line){const g=k===white?.075:0;at(p+l[0]+Math.sign(l[0])*g,q+l[1]+Math.sign(l[1])*g,k)}
      for(let i=0;i<n;i++)face(o,o+1+i,o+1+(i+1)%n)
    }
  }
  function sticker(shape,x,y,z,size,angle,c,a,lift=0){
    const n=shape.length;if(size<.002||!room(n*2+1,n*3))return;
    x+=back.x*lift;y+=back.y*lift;z+=back.z*lift;
    const ca=cos(angle)*size,sa=sin(angle)*size,o=dot(x,y,z,c,a);
    for(let r=0;r<2;r++)for(let i=0;i<n;i++){
      const s=shape[i],k=r?1.22:1,p=(s[0]*ca-s[1]*sa)*k,q=(s[0]*sa+s[1]*ca)*k;
      dot(x+right.x*p+up.x*q,y+right.y*p+up.y*q,z+right.z*p+up.z*q,r?white:c,r?a*.85:a)
    }
    for(let i=0;i<n;i++){const j=(i+1)%n,p=o+1+n;face(o,o+1+i,o+1+j);face(o+1+i,p+i,p+j);face(p+j,o+1+j,o+1+i)}
  }
  const film5=[0xff8fd0,0x8fe9ff,0xfff29a,0xb49bff,0x8dffd0].map(rgb);
  function bubble(x,y,z,r,t,a=1){
    const n=18,rows=[[.62,.07],[.86,.38],[.96,.95],[1.04,0]];if(r<.004||!room(n*4+1,n*7))return;
    const o=dot(x,y,z,white,.05*a);
    for(const [k,w] of rows)for(let i=0;i<n;i++){
      const q=i/n*tau,h=((q/tau*5+t*.35)%5+5)%5,f=floor(h);c0.copy(film5[f]).lerp(film5[(f+1)%5],h-f);
      const p=cos(q)*r*k,s=sin(q)*r*k;dot(x+right.x*p+up.x*s,y+right.y*p+up.y*s,z+right.z*p+up.z*s,c0,w*a)
    }
    for(let i=0;i<n;i++){const j=(i+1)%n;face(o,o+1+i,o+1+j);for(let k=0;k<3;k++){const p=o+1+k*n;face(p+i,p+n+i,p+n+j);face(p+n+j,p+j,p+i)}}
    const g=(p,q,s,k)=>patch(x+(right.x*p+up.x*q)*r,y+(right.y*p+up.y*q)*r,z+(right.z*p+up.z*q)*r,u3.copy(right).multiplyScalar(r*s),t3.copy(up).multiplyScalar(r*s*k),white,.95*a,.8*a,0,.6,8);
    g(-.42,.46,.2,1.25);g(.42,-.46,.09,1)
  }

  // ---- Surprises from the trunk. `out` looks from the car to the path.
  const models={},make={kittenHead,kittenEyes,kittenLids,kittenMouth,paw:pawModel,box:boxModel,balloon:()=>balloonModel(false),heart:()=>balloonModel(true),
    melon:melonModel,orange:orangeModel,bone:boneModel,bucket:bucketModel,sponge:spongeModel,foam:foamModel,brush:brushModel,slab:slabModel,heap:heapModel,chunk:chunkModel,
    ball:mirrorBall,stand:standModel,henBody,henHead,henJaw,henWing,henLeg:()=>legModel(1,.105),chickBody,chickHead,chickWing,chickLeg:()=>legModel(.62,.048),
    henScarf:()=>scarfModel(.062,.2),chickScarf:()=>scarfModel(.05,.075),longScarf:()=>scarfModel(.053,.1)};
  const skipped=winter?['bucket','sponge','foam']:['brush','slab','heap','chunk','henScarf','chickScarf','longScarf'];
  for(const k in make)if(skipped.indexOf(k)<0)models[k]=make[k]();

  const coat=rgb(0xf29a45),stripe=rgb(0xc9641f),milk=rgb(0xfff6ea);
  const furSkin=skin(17,14,(c,k,v,a)=>{
    c.copy(coat).lerp(stripe,.7*ease(.15,.75,sin(k*44+.6*cos(a*2)))*ease(-.35,.1,v));
    c.lerp(milk,max(ease(-.35,-.62,v),ease(.86,.97,k)*ease(.4,-.2,v))).offsetHSL(0,0,.018*sin(k*91+a*13))
  });
  const tailSkin=skin(9,8,(c,k)=>c.copy(coat).lerp(stripe,.65*ease(.1,.7,sin(k*27))).lerp(milk,ease(.8,.9,k)));
  const legSkin=skin(5,8,(c,k)=>c.copy(coat).lerp(stripe,.4*ease(.2,.8,sin(k*17))).lerp(milk,ease(.62,.78,k)));
  // hips, loin, chest, neck, head {turn, nod, tilt}, fore paw
  const curl=[-.078,.092,.004,-.05,.1,-.066,.042,.1,-.068,.082,.094,-.004,.05,.112,.048,-.62,.3,.34,.03,.066,.075];
  const sit=[0,.05,-.056,0,.1,-.05,0,.155,-.008,0,.196,.026,0,.243,.062,0,.02,0,.042,.182,.165];
  const yoga=[0,.185,-.1,0,.182,-.045,0,.142,.025,0,.158,.078,0,.205,.112,0,-.42,.06,.05,.183,.232];
  const K=new Float32Array(21);
  function kitten(t,s,dt,x,y,z,h){
    const life=1.35*spring(min(1.2,t*1.6+.25));
    place(base,x,y,z,h,0,0,life*s);shade(x,z,.01,.01,0,0);
    stamp(models.box,base);
    // He sleeps, lifts his head, stretches with a yawn and then looks who came.
    const awake=ease(.55,1.2,t),stretch=ease(1.25,1.9,t)*ease(3.3,2.75,t),yawn=ease(1.35,1.8,t)*ease(2.95,2.5,t),breath=sin(t*2.2);
    for(let i=0;i<21;i++)K[i]=mix(mix(curl[i],sit[i],awake),yoga[i],stretch);
    const seen=awake*(1-stretch),look=(.2*sin(t*.9)-.42*ease(3.5,4.1,t))*ease(2.9,3.4,t);
    K[1]+=.004*breath;K[4]+=.004*breath;K[7]+=.003*breath;K[14]+=.012*seen*ease(3.2,3.7,t);
    for(let i=0;i<17;i++){
      const k=i/16*3,j=min(2,floor(k)),f=k-j,q=n=>max(0,min(3,j+n))*3;
      const sp=(o)=>{const a=K[q(-1)+o],b=K[q(0)+o],c=K[q(1)+o],d=K[q(2)+o];return .5*(2*b+(c-a)*f+(2*a-5*b+4*c-d)*f*f+(3*b-a-3*c+d)*f*f*f)};
      SX[i]=sp(0);SY[i]=sp(1);SZ[i]=sp(2);
      const u=i/16;SR[i]=(.05+.008*sin(u*PI)-.014*ease(.6,1,u))*sqrt(clamp(u*9+.01))*(1+.03*breath*(1-u))*(1+.035*sin(i*2.7))
    }
    tube(base,17,14,furSkin,.96);
    // Tail: round the nose in sleep, a trembling question mark in a stretch.
    const tx=K[0],ty=K[1],tz=K[2];
    for(let i=0;i<9;i++){
      const u=i/8,w=1-awake,sw=sin(t*3-u*2.4);
      const ax=tx+mix(-.012+.1*u+.02*u*u,0,0)*1.25,ay=ty-.012-.012*u,az=tz+.035+.085*sin(u*2.6);
      const bx=tx+.05*sin(u*2)*seen+.02*sw*u+.004*stretch*sin(t*38)*u,by=ty+.02+mix(.07,.15,stretch)*u,bz=tz-.04-.035*sin(u*PI*.9)+.03*u*u;
      SX[i]=mix(bx,ax,w);SY[i]=mix(by,ay,w);SZ[i]=mix(bz,az,w);SR[i]=.0155*(1-.25*u)*(i===8?.25:1)*(1+.08*sin(i*3))
    }
    tube(base,9,8,tailSkin);
    const wave=ease(3.6,3.95,t)*ease(5.8,5.4,t);
    for(const d of pair){
      const w=d>0?wave:0,px=d*K[18]+w*.045,py=K[19]+w*(.085+.012*sin(t*11)),pz=K[20]+w*.005,sx=mix(K[9],d*.034,awake),sy=K[10]-.034,sz=K[11]+.004;
      for(let i=0;i<5;i++){const u=i/4;SX[i]=mix(sx,px,u);SY[i]=mix(sy,py,u)+sin(u*PI)*(.012*seen-.01*stretch-.012*w);SZ[i]=mix(sz,pz,u);SR[i]=.0185-.005*u}
      tube(base,5,8,legSkin);
      stamp(models.paw,within(M,base,px,py,pz+.004,d*.1+w*.5*sin(t*11),-1.1*w,0,1.12));
      if(stretch>.02){
        SX[0]=d*.022;SY[0]=K[1]+.004;SZ[0]=K[2]+.008;SX[1]=d*.036;SY[1]=K[1]-.03;SZ[1]=K[2]+.012;SX[2]=d*.037;SY[2]=K[1]-.07;SZ[2]=K[2]-.002;SX[3]=d*.036;SY[3]=.07;SZ[3]=K[2]-.012;SX[4]=d*.036;SY[4]=.045;SZ[4]=K[2];
        SR[0]=.032;SR[1]=.032;SR[2]=.021;SR[3]=.014;SR[4]=.014;tube(base,5,8,legSkin);stamp(models.paw,within(M,base,d*.036,.042,K[2]+.01,0,0,0,1.1))
      }
    }
    const twitch=t<.5&&sin(t*12)>.8?.05:0;
    within(M2,base,K[12],K[13],K[14],K[15]+look,K[16]+.1*seen*sin(t*1.7)-.06*breath*(1-awake)*.4,K[17]+twitch+.16*seen*sin(t*1.15),1.12);
    stamp(models.kittenHead,M2);
    // Slow blinks, one after another.
    const blink=clamp(1-abs(t%2.7-1.3)/.09),open=clamp(ease(.7,1.2,t)*(1-ease(1.35,1.6,t)*ease(3,2.7,t))*(1-blink));
    if(open>.2)stamp(models.kittenEyes,within(M,M2,0,.006,0,0,0,0,1,open,1));else stamp(models.kittenLids,within(M,M2,0,.0045,0,0,0,0,1));
    if(yawn>.04)stamp(models.kittenMouth,within(M,M2,0,-.0165,.0545,0,.12,0,.6+.5*yawn,yawn,1));
    if(t>2.6)for(let i=0;i<4;i++){const q=(t-2.6-i*.5)/1.5;if(q>0&&q<1){v3.set((rnd(i)-.5)*.3,.34+.34*q,.05).applyMatrix4(base);sticker(heart,v3.x,v3.y,v3.z,.05*ease(0,.2,q)*ease(1,.75,q),.25*sin(q*7+i),c0.set(i%2?0xff5d88:0xff9ab4),1)}}
  }

  const hues=[0xff5a68,0xffd640,0x3fdccd,0xff82c4,0xa07cff,0xffa03e,0x55b2ff].map(rgb);
  const rope=skin(8,3,c=>c.set(0xfff6e6));
  const cluster=[[0,.16,0],[.2,.02,.1],[-.2,.03,.08],[.12,.26,-.17],[-.13,.27,-.15],[.03,-.06,.24],[-.01,.42,.06]];
  function balloons(t,s,dt,x,y,z,h){
    // They squeeze out, wait to be admired and leave for the sky.
    const go=ease(.1,1.2,t),free=max(0,t-2.3),rise=.62*free*free/(1+.32*free)*1.5+.03*sin(t*1.8),fx=sin(h),fz=cos(h);
    const ox=x+fx*(.95*go+.1*free),oz=z+fz*(.95*go+.1*free),oy=y+.12+.62*go+rise,far=ease(15,11,rise)*s;
    if(far<=0)return;
    const sx=.12*sin(t*1.25)+.35*sin(free*.9),sz=.1*cos(t*1.05)+.3*(1-cos(free*.7));
    v3.set(ox+.3*sx,oy-.62*go+.06,oz+.3*sz);const kx=v3.x,ky=v3.y,kz=v3.z;
    for(let i=0;i<7;i++){
      const c=cluster[i],puffed=spring((t-.12*i)*1.25)*far,wide=(.35+.75*go)*(1+.35*ease(0,5,free)),a=h+.25*sin(t*.5+i)+free*.22;
      const bx=ox+(c[0]*cos(a)+c[2]*sin(a))*wide+sx+.02*sin(t*2.3+i*2),bz=oz+(c[2]*cos(a)-c[0]*sin(a))*wide+sz+.02*cos(t*2+i),by=oy+c[1]*wide+.02*sin(t*2.6+i*1.4);
      if(puffed<.03)continue;
      const lx=(bx-kx)*.35,lz=(bz-kz)*.35,r=1.12*puffed;
      place(M,bx,by,bz,h+(i?.6*i:.2*sin(t)),lz,-lx,r*(1+.02*sin(t*5+i)),r,r);stamp(i===6?models.heart:models.balloon,M,hues[i===6?0:i===0?6:i]);
      // The gleam sits where the sun would be seen.
      w3.set(-.48,.72,-.45).add(back).normalize();
      const q=.146*r,gx=bx+w3.x*q,gy=by+.032*r+w3.y*q,gz=bz+w3.z*q;
      u3.crossVectors(up,w3).normalize().multiplyScalar(.036*r);t3.crossVectors(w3,u3).normalize().multiplyScalar(.022*r);
      if(i<6)patch(gx,gy,gz,u3,t3,white,.92,.75,0,.55,10);
      v3.set(0,-.19,0).applyMatrix4(M);
      for(let j=0;j<8;j++){const u=j/7;SX[j]=mix(v3.x,kx,u)+.03*sin(u*PI)*sin(t*1.7+i);SY[j]=mix(v3.y,ky,u)-.02*sin(u*PI);SZ[j]=mix(v3.z,kz,u)+.03*sin(u*PI)*cos(t*1.5+i);SR[j]=.0034}
      tube(M3.identity(),8,3,rope)
    }
    shade(ox,oz,.42,.42,0,.55*go*far*ease(5,0,rise));
    if(t<1)burst(x+fx*.3,y+.2,z+fz*.3,t,1,6,.12,1.2,c0.set(0xffffff),11,.6)
  }

  // Where something round is after t seconds: along the trunk, down the edge,
  // a few hops and a roll that comes to rest. Everything follows from t.
  const at={s:0,y:0,hit:9,power:0};
  function hop(t,speed,r,e,h,edge=.45,drag=.9){
    at.s=0;at.y=h+r;at.hit=9;at.power=0;if(t<=0)return at;
    const t0=edge/speed;if(t<t0){at.s=speed*t*(.4+.6*t/t0);return at}
    t-=t0;at.s=edge;let vy=0,y=h,v=speed*1.25,fall=sqrt(2*h/G);
    if(t<fall){at.s+=v*t;at.y=h+r-G/2*t*t;return at}
    t-=fall;at.s+=v*fall;vy=G*fall*e;
    for(let i=0;i<7&&vy>.35;i++){
      v*=.82;const d=2*vy/G;at.power=vy;
      if(t<d){at.s+=v*t;at.y=r+vy*t-G/2*t*t;at.hit=t;return at}
      t-=d;at.s+=v*d;vy*=e
    }
    const stop=v/drag,q=min(t,stop);at.s+=v*q-drag*q*q/2;at.y=r;at.hit=9;return at
  }
  function fruit(t,s,dt,x,y,z,h){
    const drop=y-floorY,roll=(m,r,o,ang,off,k,spin)=>{
      const a=h+ang,bx=x+cos(h)*off+sin(a)*o.s,bz=z-sin(h)*off+cos(a)*o.s,sq=.26*min(1,o.power/3)*exp(-o.hit*10)*cos(o.hit*27);
      place(M2,bx,floorY+o.y-r*sq,bz,a,0,0,k*(1+sq*.5),k*(1-sq),k*(1+sq*.5));
      stamp(m,within(M,M2,0,0,0,0,o.s/r+spin,0,1));shade(bx,bz,r*1.35,r*1.35,0,s*.95/(1+3*(o.y-r)));
      if(o.power>1.4)burst(bx,floorY+.03,bz,o.hit,.45,5,.05,.9*r/.1,c0.set(winter?0xe6f1fc:0xe3cda4),i0+=5,.7)
    };
    let i0=20;
    roll(models.melon,.172,hop(t-.1,1.15,.172,.42,drop,.45,.75),.2,.02,s*spring((t+.2)*2),.6);
    for(let i=0;i<6;i++){
      const late=i===5,o=hop(t-(late?2.5:.4+.15*i),late?.6:1.1+.35*rnd(i+3),.075,.62,drop,.45,late?1.1:.8);
      // The last one looks over the edge first.
      if(late&&t<2.5)o.s=.34*ease(1.3,1.7,t)*ease(2.6,2.4,t)+.03*sin(t*8)*ease(1.6,1.9,t)*ease(2.5,2.2,t);
      roll(models.orange,.075,o,late?.02:[.06,.42,.62,.85,.3][i],late?.12:.02+.09*i,s*spring((t+.1-.05*i)*2),i*1.3)
    }
  }
  function bone(t,s,dt,x,y,z,h){
    // It is stuck: three tugs, then it jumps out like a cork.
    const tug=.16*(ease(.1,.25,t)+ease(.4,.55,t)+ease(.7,.85,t)),pop=1.05,fx=sin(h),fz=cos(h);let q=max(0,t-pop),o=.05+tug,yy=y+.13,roll=0,pitch=-.12-.5*tug,turn=h,sq=0,aside=0;
    const drop=y+.13-floorY-.16,v0=3.6,fly=(v0+sqrt(v0*v0+2*G*drop))/G,land=pop+fly;
    if(q>0){
      const u=min(1,q/fly);o+=1.3*u;aside=.35*u;turn=h+(PI/2-.16)*ease(0,1,u);roll=0;pitch=mix(pitch,0,u)-tau*u;yy=u<1?y+.13+v0*q-G/2*q*q:floorY+.115;
      let a=t-land,vy=2.1;
      if(a>0){pitch=0;for(let i=0;i<3;i++){const d=2*vy/G;if(a<d){yy+=vy*a-G/2*a*a;pitch=.16*sin(a/d*PI)*(i%2?-1:1);break}a-=d;vy*=.45}sq=.2*exp(-(t-land)*7)*cos((t-land)*24)}
    }else roll=.09*sin(t*31)*ease(0,.1,t)*ease(1.05,.95,t)*abs(sin(t*PI/.3));
    const k=s*(.9+.1*spring(t*2)),bx=x+fx*o+fz*aside,bz=z+fz*o-fx*aside;
    stamp(models.bone,place(M,bx,yy-.1*sq,bz,turn,pitch,roll,k*(1+.4*sq),k*(1-sq),k*(1+.2*sq)));
    if(q>0)shade(bx,bz,.26,.7,turn,s*.9/(1+1.6*max(0,yy-floorY-.12)));
    const w=t-land;if(w>0){
      burst(bx,floorY+.05,bz,w,.8,9,.13,2,c0.set(winter?0xeaf3fc:0xe3cda4),61,.8);
      for(let i=0;i<6;i++){const g=(w-.05*i)/1.1,a=i/6*tau;if(g>0&&g<1)sticker(star,bx+cos(a)*(.5+.5*g),floorY+.35+.5*g+.1*(i%2),bz+sin(a)*(.5+.5*g),.075*ease(0,.2,g)*ease(1,.6,g),g*2+i,c0.set(i%2?0xffd23f:0xff8fb8),1)}
    }
  }
  const kinds={kitten,cat:kitten,kitty:kitten,balloons,balloon:balloons,fruit,fruits:fruit,melon:fruit,watermelon:fruit,oranges:fruit,bone};

  // ---- The car as a landscape: x to its left side, z to the nose.
  const car={x:0,y:0,z:0,heading:0};
  const local=(x,y,z,o=v3)=>{const s=sin(car.heading),c=cos(car.heading);return o.set(car.x+c*x+s*z,car.y+y,car.z-s*x+c*z)};
  const flank=(y,z=0)=>(y<.95?.9:.9-(y-.95)*.42)-.3*ease(1.25,2.1,abs(z));
  const over=z=>z>1.06?mix(1.035,.88,min(1,(z-1.06)/.95)):z>.28?mix(1.5,1.035,(z-.28)/.78):z>-1.46?1.54:mix(1.5,1.1,clamp((-1.46-z)/.5));

  const suds=Array.from({length:18},(_,i)=>{const lid=i%3===2,z=lid?(rnd(i+200)-.45)*3:(rnd(i+200)-.5)*3.4;return {z,lid,x:lid?(rnd(i+230)-.2)*.95:0,y:lid?0:.5+.62*rnd(i+260),r:.085+.085*rnd(i+290),from:.05+.7*((i*7)%18)/18}});
  const tool={x:0,y:0,z:0,ready:false};
  function carry(dt,k){const f=tool.ready?1-exp(-dt*k):1;tool.x=mix(tool.x,v3.x,f);tool.y=mix(tool.y,v3.y,f);tool.z=mix(tool.z,v3.z,f);tool.ready=true}
  // With every stroke the girl stands a little further back along the car.
  const along=()=>1.3-.52*max(0,last.k-1);
  function washing(u,s,on,dt,t,hand){
    const rinse=on?0:car.foam===undefined?ease(.5,1.6,clock.off):1-car.foam,foam=ease(.0,.12,u)*(1-rinse)*s,rub=t*9;
    // The bucket stands by, full to the brim.
    const b=local(1.25,0,1.95,w3),bs=spring(clock.wash*1.6)*s*1.15;
    stamp(models.bucket,place(M,b.x,floorY,b.z,car.heading+.7,0,.03*sin(t*9)*foam,bs,bs*(1+.03*sin(t*9)*foam),bs));shade(b.x,b.z,.24*s,.24*s,0,.9*s);
    const wet=.42*s*ease(.05,.5,u),q0=puddle(1,.1);ground(q0[0],q0[1],.44*ease(.05,.5,u),2*ease(0,.7,u),car.heading,c0.set(0x7cc4e8),wet,.007,0,22);
    // The sponge rubs in circles, and between two strokes it waits there.
    if(on){
      // Level with her hand when somebody tells where it is, but always on the paint.
      const y=hand?clamp(hand.y-car.y,.6,1.3):1,z=hand?(hand.x-car.x)*sin(car.heading)+(hand.z-car.z)*cos(car.heading):along();
      local(flank(y,z)+.05,y+.1*sin(rub),z+.12*cos(rub))
    }else v3.set(b.x,floorY+.36*bs,b.z);
    carry(dt,on?14:5);const flat=on?1:ease(.5,.1,clock.off);
    stamp(models.sponge,place(M,tool.x,tool.y,tool.z,car.heading+PI/2,flat*PI/2,.35*sin(rub)*flat,1.18*s*(1+.05*sin(rub*2)*flat),1.18*s,1.18*s));
    for(let i=0;i<suds.length;i++){
      const q=suds[i],g=spring((u-q.from)*7)*s*(1-ease(.045*(i%9),.045*(i%9)+.5,rinse));if(g<.04)continue;
      const slip=.22*max(0,u-q.from)+.5*rinse,y=q.lid?over(q.z)+.01:max(.14,q.y+.12-slip),r=q.r*g;
      local(q.lid?q.x:flank(y,q.z)+.01,y,q.z);stamp(models.foam,place(M,v3.x,v3.y,v3.z,i*2.1,.1*sin(t*3+i),.3*sin(i),r*1.12,r*(q.lid?.8:1),r))
    }
    if(on&&foam>.1)for(let i=0;i<5;i++){const q=(t*.9+rnd(i+20)*3)%1,y=tool.y-.08-2.2*q*q;if(y>floorY)sticker(drop,tool.x+(rnd(i)-.5)*.3,y,tool.z+(rnd(i+8)-.5)*.3,.026*foam,0,c0.set(0x6fcbf5),.95)}
    // Clean water runs down at the end.
    if(rinse>.03&&rinse<1)for(let i=0;i<16;i++){const q=(t*1.7+rnd(i+70))%1,z=(rnd(i+33)-.5)*3.7,y=1.5-1.4*q;local(flank(y,z)+.05+.1*q,y,z);sticker(drop,v3.x,v3.y,v3.z,.035*s,0,c0.set(i%3?0x7ed3f8:0xd8f7ff),.9)}
    for(let i=0;i<12;i++){
      const life=3.2+1.6*rnd(i+110),q=((t+rnd(i+120)*life)/life)%1,z=(rnd(i+130)-.5)*3.2,a=t*.7+i;
      local(flank(1)+.12+.45*q+.12*sin(a),.55+.9*rnd(i+140)+1.55*q,z+.15*cos(a*.8));
      const r=(.035+.085*rnd(i+150)**2)*ease(0,.12,q)*(q>.96?1+(q-.96)*9:1);bubble(v3.x,v3.y,v3.z,r*max(foam,.6*s*ease(.02,.1,u)),t+i,ease(1,.96,q))
    }
  }
  function puddle(x,z){local(x,0,z,Z3);return [Z3.x,Z3.z]}
  // A drift lies on the car, slides along (dx,dz), tips over the edge and bursts.
  // The last one, the cap of the roof, comes down on whoever waits below.
  const drifts=[{from:.2,z:1.42,dx:0,dz:1,edge:.62,w:1.3,l:.82,h:.15},{from:.62,z:-1.4,dx:0,dz:-1,edge:.62,w:1.05,l:.62,h:.15},{from:9,z:-.55,dx:1,dz:0,edge:.62,w:1.12,l:1.5,h:.22,big:true}];
  for(const d of drifts)d.age=-1;
  const under={x:1.6,z:-1.35},aim=new T.Vector3(),held=new T.Vector3();
  function brushing(u,s,on,dt,t,hand,at){
    // The handle reaches from the hands of the girl to the bristles on the car.
    const zz=along(),sweep=sin(t*7),xx=.36+.2*sweep,yy=over(zz)+.075,gone=on?1:max(.001,ease(.3,0,clock.off)),keen=spring(clock.wash*2)*s*gone;
    local(xx,yy,zz+.06*cos(t*7));if(on)carry(dt,14);
    if(hand)aim.copy(hand);else local(1.2,1.12,zz,aim);
    // The work is done: the brush lets go of the car and vanishes into her hand.
    if(on)held.set(tool.x,tool.y,tool.z).sub(aim);else{tool.x=aim.x+held.x*gone;tool.y=aim.y+held.y*gone;tool.z=aim.z+held.z*gone}
    if(keen>.02){
      const x=tool.x-aim.x,y=tool.y-aim.y,z=tool.z-aim.z;
      // The handle rises away from the bristles, so it has to be tilted that much more to run through
      // her hand. It can be pulled out, or it would end in the air in front of her.
      const far=hypot(x,y,z)/gone,long=max(1,(far+.07)/1.02);
      stamp(models.brush,place(M,tool.x,tool.y,tool.z,atan2(x,z),-atan2(y,hypot(x,z))-atan2(.042+.082*far/long,far),0,1.05*keen,1.05*keen,1.05*keen*long));
      for(let i=0;i<9;i++){const q=(t*1.5+i/9)%1,a=rnd(i+300)*tau;puff(tool.x+cos(a)*.35*q,tool.y-.05+.22*q-.5*q*q,tool.z+sin(a)*.35*q,.05+.09*q,white,.75*(1-q)*keen)}
    }
    if(at){under.x=(at.x-car.x)*cos(car.heading)-(at.z-car.z)*sin(car.heading);under.z=(at.x-car.x)*sin(car.heading)+(at.z-car.z)*cos(car.heading)}
    for(let n=0;n<drifts.length;n++){
      const d=drifts[n];
      if(d.age<0){if(d.big?!on&&u>.9&&clock.off>.3:on&&u>d.from)d.age=0;else continue}
      d.age+=dt;const a=d.age,acc=d.big?6:2.6,reach=sqrt(2*d.edge/acc),fall=max(0,a-reach),y0=over(d.z)+.03,low=d.big?.5:.1,tf=(sqrt(.36+2*G*(y0-low))-.6)/G,hit=reach+tf;
      const far=d.big?under.x-d.edge:.5,drift=d.big?under.z-d.z:0,q=min(1,fall/tf),e=min(d.edge,acc/2*a*a)+far*q;
      if(a<hit){
        const tilt=.25*ease(reach*.6,reach,a)+(d.big?.5:1.5)*q,g=ease(0,.18,a),small=1-(d.big?.38:.2)*q;
        local(d.dx*e,y0-.6*fall-G/2*fall*fall,d.z+d.dz*e+drift*q);
        stamp(models.slab,place(M,v3.x,v3.y,v3.z,car.heading,tilt*d.dz,-tilt*d.dx,d.w*small,d.h*g*(1+.6*q),d.l*small));
        if(a>reach*.5)for(let i=0;i<4;i++){const q=(a*2.3+i/4)%1;puff(v3.x+(rnd(i+n)-.5)*.6,v3.y+.1-.4*q,v3.z+(rnd(i+n+5)-.5)*d.l,.06+.1*q,white,.7*(1-q))}
        shade(v3.x,v3.z,d.w*.4,d.l*.4,car.heading,.7*ease(0,.2,fall))
      }else{
        // Lili sits in the big one for a moment and then shakes it off.
        const w=a-hit,shake=d.big?ease(1.15,1.6,w):0,melt=ease(7,5.6,w)*s,g=.55+.45*spring(w*2.4),boom=d.big?1.2:0;if(melt<.02)continue;
        local(d.dx*e,0,d.z+d.dz*e+drift);const px=v3.x,pz=v3.z,r=d.big?.5:.3+.14*(d.dz?d.w:d.l),tall=(d.big?.78:.4)*(1-.72*shake),wide=r*(1.25-.25*g)*(1+.35*shake);
        shade(px,pz,wide*1.35,wide*1.35,car.heading,.8*melt);
        stamp(models.heap,place(M,px,floorY-.01,pz,car.heading+n,0,0,wide*(d.dz?1.35:1)*melt,tall*g*melt,wide*melt));
        for(let j=0;j<(d.big?2:1);j++){
          const w1=w-j*boom;if(w1<0)continue;
          for(let i=0;i<8;i++){
            const c=i/8*tau+rnd(i+n*9+j),v=1.1+1.5*rnd(i+40+n),vy=1.6+1.7*rnd(i+80+n)+.7*j,air=2*vy/G,q=min(w1,air),r1=(.05+.055*rnd(i+66))*melt,roll=min(.25,max(0,w1-air)*.7);
            const cx=px+cos(c)*(.2+v*q+roll),cz=pz+sin(c)*(.2+v*q+roll),cy=floorY+r1*.7+max(0,vy*q-G/2*q*q)+(w1<air?.3*j:0);
            stamp(models.chunk,place(M,cx,cy,cz,i,w1<air?w1*8:air*8,i,r1));shade(cx,cz,r1*1.2,r1*1.2,0,.6*melt)
          }
          burst(px,floorY+(d.big?.3:.12),pz,w1,1.15,12,.2,2.6,white,n*17+130+j*7,.9)
        }
      }
    }
  }
  function sparkle(age){
    // Clean at last: stars run over the paint.
    for(let i=0;i<9;i++){const q=(age-.13*i)/.75;if(q>0&&q<1){const z=1.8-i*.44,l=i%2;local(l?flank(.85,z)+.04:.25,l?.62+.3*rnd(i):over(z)+.05,z);sticker(star,v3.x,v3.y,v3.z,.17*sin(q*PI),q*1.2,c0.set(0xfff3a0),1,.1)}}
  }

  // ---- The disco
  const spots=[0xff3d8b,0x24c8ff,0xffd21f,0x7cf04a,0xa45bff,0xff7a29].map(rgb);
  const paper=Array.from({length:104},(_,i)=>({a:rnd(i)*tau,v:1.1+2.6*rnd(i+100),up:2.4+2.8*rnd(i+200),w:.03+.022*rnd(i+300),spin:5+7*rnd(i+37),p:rnd(i+77)*tau,c:spots[i%6],late:rnd(i+55)*.35}));
  const round=5.6;
  function disco(t,s,dt){
    const rise=spring(t*1.3)*s,beat=abs(sin(t*PI*2)),jump=.04*beat;
    const lift=(car.top||1.54)+(car.lift||0);local(0,lift-.42+.42*rise,-.35,w3);const hx=w3.x,hy=w3.y+.42+.2+jump*.6,hz=w3.z;
    stamp(models.stand,place(M,w3.x,w3.y,w3.z,0,0,0,min(1,rise)));
    const b=max(0,rise)*(1+.05*(1-beat));stamp(models.ball,place(M,hx,hy,hz,t*1.5,0,.06*sin(t*3),b));
    for(let i=0;i<10;i++){
      const a=t*(i%2?.62:-.5)+i*tau/10+.4*sin(t*.8+i),r=2.15+1.25*(.5+.5*sin(t*.9+i*1.9)),x=car.x+sin(a)*r*1.12,z=car.z+cos(a)*r*1.12,c=spots[(i+floor(t*2))%6],k=s*ease(.15,.6,t);
      const w=.44+.1*sin(t*3+i);ground(x,z,w,w*(1+.12*r),a,c,.62*k,.009,0,16);ground(x,z,w*.42,w*.5,a,white,.35*k,.0105,0,10);
      // A thin veil of light from the ball to the spot.
      if(room(3,1)&&i%2===0){const lx=right.x*w*.7,lz=right.z*w*.7,o=dot(hx,hy,hz,c,.42*k);dot(x-lx,floorY+.02,z-lz,c,.05*k);dot(x+lx,floorY+.02,z+lz,c,.05*k);face(o,o+1,o+2)}
    }
    for(let i=0;i<5;i++){const q=(sin(t*7+i*2.4)-.55)/.45;if(q>0){const a=i*1.9+t*.7;sticker(star,hx+(right.x*cos(a)+up.x*sin(a))*.16,hy+(right.y*cos(a)+up.y*sin(a))*.16,hz+(right.z*cos(a)+up.z*sin(a))*.16,.1*q*s,a,white,1,.21)}}
    for(let i=0;i<6;i++){const q=((t+i*.62)/3.7)%1,a=i*2.2;if(t>i*.4)song(car.x+cos(a)*(1.1+.5*q)+.18*sin(t*2+i),1.35+1.7*q,car.z+sin(a)*(1.1+.5*q),.17*ease(0,.12,q)*ease(1,.8,q)*s,.25*sin(t*3+i),c0.copy(spots[(i+1)%6]).multiplyScalar(.85))}
    // Confetti: a shot, then a slow dance to the ground. Every few seconds again.
    for(const p of paper){
      const q=(t-.35-p.late)%round;if(q<0||t<.35+p.late)continue;
      const f=(1-exp(-1.9*q))/1.9,y0=hy+.1,y=max(floorY+.013,y0+p.up*f*1.25-.62*q),lying=y<floorY+.02,x=hx+cos(p.a)*p.v*f+(lying?0:.07*sin(q*3+p.p)),z=hz+sin(p.a)*p.v*f,g=ease(round,round-.5,q)*s;
      if(!room(4,2))break;
      const r1=lying?0:q*p.spin+p.p,cr=cos(r1),sr=sin(r1),ca=cos(p.p+q*(lying?0:1)),sa=sin(p.p),w=p.w*g*1.25,l=w*1.5;
      const ux=ca*w,uz=sa*w,vx=-sa*l*cr,vy=sr*l,vz=ca*l*cr;c0.copy(p.c).multiplyScalar(lying?1:.72+.4*abs(cr));
      const o=dot(x-ux-vx,y-vy,z-uz-vz,c0,1);dot(x+ux-vx,y-vy,z+uz-vz,c0,1);dot(x+ux+vx,y+vy,z+uz+vz,c0,1);dot(x-ux+vx,y+vy,z-uz+vz,c0,1);face(o,o+1,o+2);face(o+2,o+3,o)
    }
  }

  // ---- The duck family walks along its mother's footsteps.
  const TR=160,STEP=.045,tx=new Float32Array(TR),tz=new Float32Array(TR);let head=0,gone=0,fresh=true;
  const hen={x:0,z:0,h:0,phase:0,speed:0,quack:0,next:1};
  const brood=Array.from({length:5},(_,i)=>({x:0,z:0,h:0,s:0,phase:i,speed:0,back:.56+.34*i,size:[1.02,.97,1,.94,.86][i],mood:0,flap:0}));
  const knit=[0xe8443f,0xffb52b,0x31b98f,0x4a8ff0,0xef6fb0,0x9a6be0].map(rgb);
  // Point on the trail `d` behind the mother.
  function behind(d,o){
    const lead=hypot(hen.x-tx[head],hen.z-tz[head]);
    if(d<=lead){const k=lead?d/lead:0;o.set(mix(hen.x,tx[head],k),0,mix(hen.z,tz[head],k));return o}
    const q=(d-lead)/STEP,i=min(TR-2,floor(q)),f=min(1,q-i),a=(head-i+TR*2)%TR,b=(a-1+TR)%TR;
    return o.set(mix(tx[a],tx[b],f),0,mix(tz[a],tz[b],f))
  }
  function family(d,s,dt,t,watch){
    if(fresh||hypot(d.x-hen.x,d.z-hen.z)>1.2){
      const h=d.heading||0;fresh=false;gone=0;head=TR-1;hen.x=d.x;hen.z=d.z;hen.h=h;hen.speed=0;
      for(let i=0;i<TR;i++){const k=(TR-1-i)*STEP;tx[i]=d.x-sin(h)*k;tz[i]=d.z-cos(h)*k}
      for(const c of brood){c.s=-c.back;c.mood=0;behind(c.back,v3);c.x=v3.x;c.z=v3.z;c.h=h}
    }
    const step=hypot(d.x-hen.x,d.z-hen.z);hen.x=d.x;hen.z=d.z;gone+=step;
    while(hypot(hen.x-tx[head],hen.z-tz[head])>=STEP){
      const l=hypot(hen.x-tx[head],hen.z-tz[head]),n=(head+1)%TR;tx[n]=tx[head]+(hen.x-tx[head])/l*STEP;tz[n]=tz[head]+(hen.z-tz[head])/l*STEP;head=n
    }
    if(dt>0)hen.speed+=(step/dt-hen.speed)*(1-exp(-dt*9));
    hen.h=d.heading===undefined?hen.h:hen.h+atan2(sin(d.heading-hen.h),cos(d.heading-hen.h))*(1-exp(-dt*10));
    hen.phase+=step/.23*PI;
    hen.next-=dt;if(hen.next<0){hen.next=2.1+1.5*rnd(floor(t*7));hen.quack=.62}
    hen.quack=max(0,hen.quack-dt);
    const go=ease(.02,.16,hen.speed),w=sin(hen.phase),call=sin(hen.quack/.62*PI*2)**2*(hen.quack>0?1:0),proud=1-go,z=1.12*s;
    // Mother: a heavy waddle, the head stays level and calls the children.
    place(base,hen.x,floorY+.012*go*abs(cos(hen.phase)),hen.z,hen.h+.07*w*go,0,.13*w*go,z);
    shade(hen.x,hen.z,.21*z,.34*z,hen.h,1);stamp(models.henBody,base);
    for(const e of pair){
      stamp(models.henLeg,within(M,base,e*.055,.112+.018*go*max(0,e*cos(hen.phase)),.01,-.07*w*go,.62*e*w*go,-.13*w*go,1.05));
      stamp(models.henWing,within(M,base,e*.142,.255,.06,-e*.04,.1,e*(.1+.04*sin(t*2)),e,1,1))
    }
    const turnBack=proud*.75*sin(t*.8)+.28*go*ease(.75,1,sin(t*.7));
    within(M2,base,0,.29,.155,turnBack,-.1*call+.05*sin(hen.phase*2)*go,-.13*w*go);M2.multiply(place(M,0,.012*call,0));
    stamp(models.henHead,M2);stamp(models.henJaw,within(M,M2,0,.172,.078,0,.06+.5*call,0,1));
    if(winter)stamp(models.henScarf,within(M,base,0,.335,.17,.35*turnBack,.22,.1*w*go,1.05),knit[0]);
    const n=d.n===undefined||d.n<=0?5:min(5,d.n);
    for(let i=0;i<n;i++){
      const c=brood[i],last=i===4,goal=gone-c.back;let gap=goal-c.s,v=gap<=0?0:min(hen.speed+gap*4,hen.speed*1.2+.6);
      if(last){
        // He forgets about everything, then notices and races after them.
        if(c.mood<=0){v=min(v,hen.speed*1.02+.05);c.mood-=dt*(hen.speed>.05?1:.15);if(c.mood<-1.3)c.mood=1}
        else if(c.mood===1){v=0;if(gap>.62)c.mood=2}
        else{v=hen.speed*1.2+1.05;if(gap<.03)c.mood=0}
      }
      const dash=last&&c.mood===2?1:0,move=min(max(0,gap),v*dt);c.s+=move;c.phase+=move/(dash?.16:.13)*PI;
      if(dt>0)c.speed+=(move/dt-c.speed)*(1-exp(-dt*10));c.flap+=(dash-c.flap)*(1-exp(-dt*8));
      behind(max(0,gone-c.s),v3);const drift=.035*sin(c.s*2.1+i*2),dx=v3.x-c.x,dz=v3.z-c.z;
      if(hypot(dx,dz)>.0004){const a=atan2(dx,dz);c.h+=atan2(sin(a-c.h),cos(a-c.h))*(1-exp(-dt*9))}
      c.x=v3.x;c.z=v3.z;
      const g=ease(.02,.14,c.speed),q=sin(c.phase),idle=1-g,hopping=max(idle*max(0,sin(t*6.5-i*1.05))**3*ease(.2,.6,sin(t*.9)),d.hop?abs(sin(d.hop*PI*2+i*.5))*min(1,d.hop*3):0),k=1.22*c.size*s;
      const X=c.x+cos(c.h)*drift,Z=c.z-sin(c.h)*drift;
      place(base,X,floorY+.012*g*abs(cos(c.phase))+.07*hopping,Z,c.h+.1*q*g,.16*c.flap,.2*q*g,k,k*(1+.12*hopping),k);
      shade(X,Z,.1*k,.135*k,c.h,1-.4*hopping);stamp(models.chickBody,base);
      for(const e of pair){
        stamp(models.chickLeg,within(M,base,e*.03,.05+.012*g*max(0,e*cos(c.phase)),.004,0,.75*e*q*g,-.2*q*g,1));
        stamp(models.chickWing,within(M,base,e*.066,.115,.02,-e*.1,0,e*(.12+max(c.flap*(.75+.6*sin(t*34)),.9*hopping)),e,1,1))
      }
      const lost=last&&c.mood===1?1:0;
      within(M2,base,0,.142,.045,lost*1.0*sin(t*2.6)+idle*(1-lost)*.5*sin(t*1.3+i*1.7),-.08*g+lost*.18-.22*idle*(1-lost)*ease(.2,.8,sin(t*.8+i)),-.12*q*g+.14*idle*sin(t*1.9+i));
      stamp(models.chickHead,M2);
      if(winter)stamp(last?models.longScarf:models.chickScarf,within(M,base,0,.148,.045,last?.5:-.2+.3*i,.1-.7*c.flap,.12*q*g,1),knit[i+1]);
      if(dash&&g>.5)puff(X-sin(c.h)*.12,floorY+.04+.02*sin(t*20),Z-cos(c.h)*.12,.045+.02*sin(t*17),white,.5)
    }
  }

  // ---- What Lili and the girl wear
  const glasses=new T.Group(),specs=new T.Mesh(glassesModel(),matte);specs.name='Glasses';glasses.name='LiliGlasses';glasses.visible=false;glasses.add(specs);
  const belt=makeBelt(winter,matte);
  const worn={glasses:0,belt:0};

  // ---- All together
  const clock={surprise:0,wash:0,off:9,party:0,clean:9,kind:'',wet:false},shown={surprise:0,wash:0,party:0,ducks:0};
  const last={x:0,y:0,z:0,h:0,t:0,k:0,u:0},old={x:0,z:0,heading:0,n:5,hop:0};
  const fade=(key,on,dt,rate=4)=>shown[key]=clamp(shown[key]+(on?dt*rate:-dt*rate));
  function update(dt,t,play){
    hard.v=hard.i=film.v=film.i=0;
    if(play){
      const c=play.car;if(c){car.x=c.x;car.y=c.y||0;car.z=c.z;car.heading=c.heading||0;car.foam=c.foam;car.top=c.top;car.lift=(c.bounce||0)*.05}
      const s=play.surprise,has=!!(s&&kinds[s.kind]);
      if(has){
        if(s.kind!==clock.kind||s.t!==undefined&&s.t<last.t-.5){clock.kind=s.kind;clock.surprise=0;shown.surprise=0}
        clock.surprise=s.t===undefined?clock.surprise+dt:s.t;last.t=clock.surprise;last.x=s.x;last.y=s.y;last.z=s.z;last.h=s.heading===undefined?car.heading+PI:s.heading;
      }else clock.surprise+=dt;
      if(has||shown.surprise>0){
        const k=fade('surprise',has,dt,has?9:3.2);
        if(k>0)kinds[clock.kind](clock.surprise,has?1:ease(0,1,k),dt,last.x,last.y,last.z,last.h);
        else{clock.kind='';last.t=0}
      }
      const w=play.wash,wet=!!(w&&w.on);
      if(wet&&!clock.wet){clock.wash=clock.off=0;tool.ready=false;last.u=0;for(const d of drifts)d.age=-1}
      if(!wet&&clock.wet&&last.u>.9)clock.clean=winter?-3.4:-1.7;
      clock.wet=wet;
      // Foam slides off and heaps of snow melt after the work is done.
      const later=!wet&&(winter?drifts.some(d=>d.age>=0&&d.age<8)||clock.off<1:car.foam>.02||clock.off<.6);
      if(wet||shown.wash>0){
        clock.wash+=dt;clock.off=wet?0:clock.off+dt;if(wet){last.k=w.k||0;last.u=w.u===undefined?last.k:w.u}
        const k=fade('wash',wet||later,dt,wet?9:2.6);
        if(k>0)(winter?brushing:washing)(last.u,ease(0,.5,k),wet,dt,t,w&&w.hand,w&&w.at)
      }
      if(clock.clean<2){if(clock.clean>0)sparkle(clock.clean);clock.clean+=dt}
      const p=play.party,dance=!!(p&&p.on);
      if(dance&&shown.party===0)clock.party=0;
      if(dance||shown.party>0){clock.party=dance&&p.t!==undefined?p.t:clock.party+dt;const k=fade('party',dance,dt,2.6);if(k>0)disco(clock.party,ease(0,1,k),dt)}
      const d=play.ducks,walk=!!(d&&d.on);
      if(walk){old.x=d.x;old.z=d.z;old.heading=d.heading;old.n=d.n===undefined?5:d.n;old.hop=d.hop||0}else old.hop=0
      if(walk&&shown.ducks===0)fresh=true;
      if(walk||shown.ducks>0){const k=fade('ducks',walk,dt,2.5);if(k>0)family(old,ease(0,1,k),dt,t)}
    }
    send(hard,solid);send(film,soft);
    // The glasses drop from the sky and settle on the nose.
    if(glasses.visible){
      const a=worn.glasses+=dt,f=clamp(1-a/.42),b=a>.42?exp(-(a-.42)*8)*abs(sin((a-.42)*15)):0;
      specs.position.y=.12*f*f+.022*b;specs.rotation.x=-.5*f+.22*b;specs.rotation.z=.35*f
    }else worn.glasses=0;
    const child=play&&play.girlSeat,told=child&&child.belt!==undefined;
    if(belt.visible){
      const k=told?clamp(child.belt):clamp((worn.belt+dt)/.75);worn.belt=k<1&&told?.74:worn.belt+dt;belt.userData.fasten(k,worn.belt)
    }else worn.belt=0
  }
  function dispose(){hard.g.dispose();film.g.dispose();veil.dispose();matte.dispose();specs.geometry.dispose();belt.traverse(o=>o.isMesh&&o.geometry.dispose())}
  return {root,update,glasses,belt,dispose,cost:()=>({triangles:(hard.i+film.i)/3,vertices:hard.v+film.v})}
}

// The belt lies on the girl's jacket. Zero is between the hips of a seated
// child who looks along +Z: over the left shoulder, across, and over the lap.
function makeBelt(winter,matte){
  const g=new T.Group();g.name='SeatBelt';g.visible=false;g.position.y=.02;
  const more=winter?.0145:0,chest=y=>(y<.1?mix(.114,.103,clamp((y+.02)/.12)):y<.22?mix(.103,.087,(y-.1)/.12):mix(.087,.05,clamp((y-.22)/.09)))+more;
  const lay=(x,y)=>{const w=.121+more*.6,k=clamp(1-(x/w)**2,.03,1),d=chest(y)+.007;return [x,y,d*sqrt(k),x/(w*w),y>.24?(y-.24)*110:0,sqrt(k)/d]};
  const path=[[.088,.2,-.15,.3,.9,-.4],[.082,.29,-.09,.2,1,-.4],[.077,.322,-.03,.1,1,.1]];
  for(let i=0;i<=11;i++){const u=i/11;path.push(lay(mix(.071,-.092,u),mix(.297,.004,u**.94)))}
  path.push([-.119-more,-.012,.02,-1,0,.3]);
  const lap=[[-.122-more,-.014,.02,-1,.1,.3]];for(let i=0;i<=10;i++){const u=i/10,x=mix(-.103,.103,u);lap.push(lay(x,-.012+.006*sin(u*PI)))}lap.push([.122+more,-.014,.02,1,.1,.3],[.13+more,-.03,-.06,1,0,0]);
  const m=sculpt(),strap=0x3b6fd4,edge=rgb(0xffffff),sew=(p,n,c)=>c;
  m.add(band(path,.036,.0028),strap,sew,.12);const first=m.parts[0].index.count;m.add(band(lap,.034,.0028),strap,sew,.12);
  const mesh=new T.Mesh(m.merge(),matte);g.add(mesh);const all=mesh.geometry.index.count;
  // A soft sleeve with ears on the shoulder, and the lock with a red paw button.
  const d=sculpt(),at=(p,k=.006)=>{const l=hypot(p[3],p[4],p[5])||1;return [p[0]+p[3]/l*k,p[1]+p[4]/l*k,p[2]+p[5]/l*k]};
  d.add(band(path.slice(3,8).map(p=>{const q=at(p,.002);return [...q,p[3],p[4],p[5]]}),k=>.05+.008*sin(k*PI),.0085),0xffcf4a,null,.2);
  const bear=at(path[5],.013);for(const [x,y,r,c] of [[0,0,.0085,0xe2574c],[-.0095,.0085,.0036,0xe2574c],[0,.0125,.0038,0xe2574c],[.0095,.0085,.0036,0xe2574c]])d.oval(c,bear[0]+x,bear[1]+y,bear[2],r,r*.85,.0025,9,5);
  const pad=new T.Mesh(d.merge(),matte);g.add(pad);
  const l=sculpt(),box=new T.BoxGeometry(.05,.062,.022,4,4,2);l.add(box,0x3a4152,null,.24);
  l.add(new T.BoxGeometry(.036,.03,.006,2,2,1).translate(0,.01,.0125),0xe8434a,null,.1);
  l.oval(0xffffff,0,.0045,.016,.0068,.0055,.0016,9,5);for(const [x,y] of [[-.0085,.012],[-.003,.0155],[.003,.0155],[.0085,.012]])l.oval(0xffffff,x,y,.016,.0024,.003,.0016,6,4);
  const lock=new T.Mesh(l.merge(),matte);g.add(lock);
  const end=[-.113-more,.006,.046],row=path.length-1;
  // k 0..1: the strap runs down to the lock, then the lap part follows. Click!
  g.userData.fasten=(k,age=9)=>{
    const u=clamp(k/.7),n=floor(u*row)*36,q=clamp((k-.7)/.3);
    mesh.geometry.setDrawRange(0,k>=1?all:min(first,n)+floor(q*(lap.length-1))*36);pad.visible=u>.5;
    const i=min(row,u*row),a=path[floor(i)],b=path[min(row,floor(i)+1)],f=i-floor(i),j=u>=1?1:0,click=k>=1?.35*exp(-(age-.75)*9)*abs(cos((age-.75)*17)):0;
    lock.position.set(j?end[0]:mix(a[0],b[0],f),j?end[1]:mix(a[1],b[1],f),j?end[2]:mix(a[2],b[2],f)+.012);
    lock.rotation.set(-.12,j?-.72:0,.12);lock.scale.setScalar(1+click)
  };
  g.userData.fasten(1);return g
}
