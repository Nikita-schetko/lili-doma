import * as T from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {floorY} from './layout.js';
import {heightAt,raise} from './terrain.js';

const {PI,sin,cos,min,max,abs,sqrt,hypot}=Math,tau=PI*2;
const clamp=x=>x<0?0:x>1?1:x;
const smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
const rgb=c=>new T.Color(c);

// Small models carry their colours in the vertices, with a little self-shading,
// so that each of them is one draw. `paint(p,n,c)` may tint single points.
export function sculpt(){
  const parts=[];
  function add(g,color,paint,shade=.17){
    const c=rgb(color),q=new T.Color(),p=new T.Vector3(),n=new T.Vector3();
    const count=g.attributes.position.count,col=new Uint8Array(count*3);
    for(let i=0;i<count;i++){
      p.fromBufferAttribute(g.attributes.position,i);n.fromBufferAttribute(g.attributes.normal,i);
      q.copy(c);if(paint)paint(p,n,q);
      const k=255*(1-shade+shade*n.y);
      col[i*3]=clamp(q.r)*k;col[i*3+1]=clamp(q.g)*k;col[i*3+2]=clamp(q.b)*k;
    }
    g.deleteAttribute('uv');
    g.setAttribute('color',new T.BufferAttribute(col,3,true));
    parts.push(g);return g
  }
  const oval=(c,x,y,z,rx,ry=rx,rz=rx,u=10,v=7,paint)=>add(new T.SphereGeometry(1,u,v).scale(rx,ry,rz).translate(x,y,z),c,paint);
  const lathe=(c,points,n=20,paint)=>add(new T.LatheGeometry(points.map(p=>new T.Vector2(p[0],p[1])),n),c,paint);
  function merge(){const g=mergeGeometries(parts);parts.forEach(p=>p.dispose());return g}
  return {add,oval,lathe,merge,parts}
}

// ---- Models
const R=.075;
function tennis(){
  const m=sculpt();
  // Brighter and yellower than the lawn, or nobody finds it in the clover.
  m.add(new T.SphereGeometry(R,17,10),0xe9f531,(p,n,c)=>c.offsetHSL(0,0,.02*sin(p.x*190)*sin(p.y*170+p.z*150)),.13);
  // The classic seam lies on the sphere: one closed curve, never crossing itself.
  class Seam extends T.Curve{
    getPoint(t,v=new T.Vector3()){
      const a=t*tau;
      return v.set(.75*cos(a)+.25*cos(3*a),.75*sin(a)-.25*sin(3*a),.866*sin(2*a)).multiplyScalar(R*.988)
    }
  }
  m.add(new T.TubeGeometry(new Seam(),42,.0068,4,true),0xfffdf2);
  return m.merge()
}
function snowball(){
  const m=sculpt(),g=new T.SphereGeometry(R*1.06,16,11),p=g.attributes.position,v=new T.Vector3();
  for(let i=0;i<p.count;i++){
    v.fromBufferAttribute(p,i);
    const k=1+.055*sin(v.x*71+1)*sin(v.y*83)+.045*sin(v.z*97+v.x*40);
    p.setXYZ(i,v.x*k,v.y*k,v.z*k)
  }
  g.computeVertexNormals();
  // Blue dimples keep it readable on white ground.
  m.add(g,0xf4faff,(q,n,c)=>c.lerp(BLUE,clamp(.9-(q.length()/R-.94)*7)*.62),.15);
  return m.merge()
}
const BLUE=rgb(0x8cc0f6);
function dish(){
  const m=sculpt(),aqua=0x27bfb4,deep=0x0f9a97;
  // Accordion folds of a silicone travel bowl, with a firm cream rim.
  m.lathe(aqua,[[.002,.004],[.104,.004],[.112,.012],[.109,.022],[.128,.031],[.125,.041],[.147,.05],[.145,.06],[.163,.069]],26,
    (p,n,c)=>{if(abs(n.y)>.35&&p.y>.014)c.lerp(rgb(deep),.55)});
  m.lathe(0x8ee6db,[[.157,.071],[.139,.056],[.137,.047],[.118,.037],[.116,.028],[.098,.013],[.002,.012]],26);
  m.add(new T.TorusGeometry(.161,.0095,6,26).rotateX(PI/2).translate(0,.073,0),0xfff1d0);
  return m.merge()
}
// A tube along a shrinking spiral, sealed below and curled at the tip.
function swirl(){
  const m=sculpt(),turns=2.75,N=48,S=8;
  const at=(t,v)=>{
    const r=.041*(1-t)**.7,a=t*turns*tau,k=max(0,t-.9)/.1;
    return v.set(cos(a)*r+.013*k*k,.026+.081*t**.95+.007*k,sin(a)*r)
  };
  const thick=t=>.0272*(1-.6*t)*sqrt(clamp((1-t)*7))*sqrt(clamp(t*11+.02));
  const pos=[],norm=[],idx=[],a=new T.Vector3(),b=new T.Vector3(),d=new T.Vector3(),u=new T.Vector3(),v=new T.Vector3(),up=new T.Vector3(0,1,0);
  for(let i=0;i<=N;i++){
    const t=i/N;at(t,a);at(min(1,t+.01),b);if(t>.989)at(t-.01,b),d.subVectors(a,b);else d.subVectors(b,a);
    d.normalize();u.crossVectors(up,d).normalize();v.crossVectors(d,u);
    for(let j=0;j<S;j++){
      const q=j/S*tau,r=thick(t),x=u.x*cos(q)+v.x*sin(q),y=u.y*cos(q)+v.y*sin(q),z=u.z*cos(q)+v.z*sin(q);
      pos.push(a.x+x*r,max(.001,a.y+y*r),a.z+z*r);norm.push(x,y,z);
      if(i<N){const k=i*S+j,l=i*S+(j+1)%S;idx.push(k,l,k+S,l,l+S,k+S)}
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('normal',new T.Float32BufferAttribute(norm,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(new Array(pos.length/3*2).fill(0),2));g.setIndex(idx);
  const cream=rgb(0xe09a58),cocoa=rgb(0x74402a);
  m.add(g,0xa9653a,(p,n,c)=>c.lerp(cream,clamp(p.y*7-.1)*.6).lerp(cocoa,clamp(-n.y*.9)),.2);
  // A flat foot and a core close the hole in the middle.
  m.oval(0x7c4526,.002,.012,0,.058,.0125,.058,16,6);
  m.add(new T.ConeGeometry(.045,.085,9).translate(0,.045,0),0x7c4526);
  return m.merge()
}
// A sky-blue bag, tied by its two ears, with a paw on either side.
function pouch(){
  const m=sculpt(),sky=0x7fdcff,deep=rgb(0x35aee6);
  const g=new T.LatheGeometry([[0,-.166],[.034,-.164],[.06,-.148],[.071,-.118],[.066,-.086],[.047,-.06],[.021,-.043],[.013,-.034],[.011,-.022],[0,-.018]]
    .map(p=>new T.Vector2(...p)),21);
  // Folds gather under the knot and fade out over the round belly.
  const p=g.attributes.position;
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),z=p.getZ(i),k=1+.13*cos(Math.atan2(z,x)*7)*clamp((p.getY(i)+.115)*13);
    p.setX(i,x*k);p.setZ(i,z*k*.86)
  }
  g.computeVertexNormals();
  m.add(g,sky,(p,n,c)=>c.lerp(deep,clamp((p.y+.1)*11)*(.3-.3*cos(Math.atan2(p.z,p.x)*7))),.13);
  m.oval(0x35aee6,0,-.029,0,.0175,.0125,.016,9,6);
  for(const s of [1,-1])
    m.add(new T.SphereGeometry(1,9,7).scale(.0165,.036,.0085).translate(0,.034,0).rotateZ(-s*.86).translate(s*.006,-.03,0),sky,
      (p,n,c)=>c.lerp(deep,clamp(1-hypot(p.x,p.y+.03)*26)));
  for(const s of [1,-1]){
    const pad=(x,y,rx,ry)=>{
      const z=.0605*sqrt(max(.1,1-(x/.073)**2-((y+.115)/.075)**2));
      m.oval(0xfffaf0,x,y,s*z,rx,ry,.0055,9,4)
    };
    pad(0,-.129,.021,.016);pad(-.0265,-.111,.0085,.0105);pad(.0265,-.111,.0085,.0105);pad(-.0098,-.098,.0088,.0115);pad(.0098,-.098,.0088,.0115);
  }
  return m.merge()
}

// ---- One transparent mesh for everything soft: scents, puffs, hearts, drops,
// the water and contact shadows. A single draw call.
const circle=Array.from({length:48},(_,i)=>({x:cos(tau*i/48),z:sin(tau*i/48)}));
const outline=(n,f)=>Array.from({length:n},(_,i)=>f(i/n*tau,i));
const shapes={
  heart:outline(20,a=>({x:.98*sin(a)**3,y:(13*cos(a)-5*cos(2*a)-2*cos(3*a)-cos(4*a))/16.5+.12})),
  drop:outline(12,a=>({x:.62*sin(a)*sin(a/2)**1.4,y:cos(a)}))
};
// A note is no star, so it is cut out in three pieces: a leaning head, a stem
// and a flag. Each knows its middle and its pale rim.
const note=[
  outline(12,a=>({x:.4*cos(a)*.94-.29*sin(a)*.34-.24,y:.4*cos(a)*.34+.29*sin(a)*.94-.66})),
  [[.02,-.62],[.17,-.62],[.17,1.02],[.02,1.02]],
  [[.1,1.02],[.1,.5],[.32,.36],[.52,.2],[.74,-.06],[.8,.2],[.64,.52],[.32,.8]]
].map(line=>{
  const p=line.map(q=>Array.isArray(q)?{x:q[0],y:q[1]}:q),n=p.length;
  const rim=p.map((q,i)=>{
    const a=p[(i+n-1)%n],b=p[(i+1)%n],l=hypot(q.x-a.x,q.y-a.y),m=hypot(b.x-q.x,b.y-q.y);
    const x=(q.y-a.y)/l+(b.y-q.y)/m,y=(a.x-q.x)/l+(q.x-b.x)/m,k=.16/max(.55,hypot(x,y)/2)/hypot(x,y);
    return {x:q.x+x*k,y:q.y+y*k}
  });
  return {x:p.reduce((s,q)=>s+q.x,0)/n,y:p.reduce((s,q)=>s+q.y,0)/n,p,rim}
}),noteSize=note.reduce((s,q)=>s+q.p.length,0);

export function makeItems(scene,season='summer'){
  const winter=season==='winter';
  const matte=new T.MeshLambertMaterial({vertexColors:true});
  const put=(geometry,name)=>{
    const m=new T.Mesh(geometry,matte);m.name=name;m.visible=false;m.receiveShadow=true;scene.add(m);return m
  };

  const MAXV=3400,MAXI=4800*3;
  const geometry=new T.BufferGeometry();
  const xyz=new T.BufferAttribute(new Float32Array(MAXV*3),3),tint=new T.BufferAttribute(new Uint8Array(MAXV*4),4,true),
    index=new T.BufferAttribute(new Uint16Array(MAXI),1);
  for(const b of [xyz,tint,index])b.setUsage(T.DynamicDrawUsage);
  geometry.setAttribute('position',xyz);geometry.setAttribute('color',tint);geometry.setIndex(index);
  const film=new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true});
  film.forceSinglePass=true;
  const veil=new T.Mesh(geometry,film);
  veil.name='YardFX';veil.frustumCulled=false;veil.renderOrder=5;scene.add(veil);geometry.setDrawRange(0,0);
  // Billboards turn to the last camera that has drawn them. The mesh is never
  // hidden, even when empty, or a new burst would face a camera of long ago.
  const right=new T.Vector3(1,0,0),up=new T.Vector3(0,1,0),back=new T.Vector3(0,0,1);
  veil.onBeforeRender=(r,s,camera)=>{const e=camera.matrixWorld.elements;right.set(e[0],e[1],e[2]);up.set(e[4],e[5],e[6]);back.set(e[8],e[9],e[10])};

  let count=0,used=0;
  // A cut-out that does not fit any more is left out as a whole.
  const room=(points,triangles)=>count+points<=MAXV&&used+triangles*3<=MAXI;
  const P=xyz.array,C=tint.array,I=index.array;
  function vertex(x,y,z,c,a){
    const i=count*3,j=count*4;
    // All heights in here are over the ground. This is the one place where the hill comes in.
    P[i]=x;P[i+1]=y+heightAt(x,z);P[i+2]=z;C[j]=c.r*255;C[j+1]=c.g*255;C[j+2]=c.b*255;C[j+3]=clamp(a)*255;
    return count++
  }
  function triangle(a,b,c){I[used++]=a;I[used++]=b;I[used++]=c}
  function quad(a,b,c,d){triangle(a,b,c);triangle(c,d,a)}
  const white=rgb(0xffffff),cream=rgb(0xfffbea),ink=rgb(winter?0x4a5f8d:0x33453a),mix=new T.Color();
  const water=rgb(0x4cc3f0),shine=rgb(0xd8f7ff),deepWater=rgb(0x1f93cf);

  // Flat discs on the ground. The rim colour and its alpha make the soft edge.
  function disc(x,y,z,rx,rz,inner,outer,a,b,n=16){
    if(!room(n+1,n))return;
    const o=vertex(x,y,z,inner,a),step=48/n;
    for(let i=0;i<n;i++){const q=circle[i*step|0];vertex(x+q.x*rx,y,z+q.z*rz,outer,b)}
    for(let i=0;i<n;i++)triangle(o,o+1+(i+1)%n,o+1+i)
  }
  function ring(x,y,z,r,w,c,a,n=48){
    if(!room(n*5,n*8))return;
    const o=count,step=48/n;
    for(let i=0;i<n;i++){
      const q=circle[i*step|0];
      vertex(x+q.x*(r-w),y,z+q.z*(r-w),cream,0);vertex(x+q.x*(r-w*.42),y,z+q.z*(r-w*.42),cream,a);
      vertex(x+q.x*r,y,z+q.z*r,c,a);vertex(x+q.x*(r+w*.42),y,z+q.z*(r+w*.42),cream,a*.9);vertex(x+q.x*(r+w),y,z+q.z*(r+w),cream,0);
    }
    for(let i=0;i<n;i++){const p=o+i*5,q=o+((i+1)%n)*5;for(let k=0;k<4;k++)quad(p+k,p+k+1,q+k+1,q+k)}
  }
  // A cut-out facing the camera, with a pale rim like a sticker.
  function sticker(shape,x,y,z,size,angle,c,a){
    const s=shapes[shape],n=s.length;
    if(!room(n*3+1,n*3))return;
    const ca=cos(angle)*size,sa=sin(angle)*size,o=vertex(x,y,z,c,a);
    // The middle outline is doubled, so that the pale rim starts sharply.
    for(let row=0;row<3;row++)for(let i=0;i<n;i++){
      const k=row===2?1.27:1,p=(s[i].x*ca-s[i].y*sa)*k,q=(s[i].x*sa+s[i].y*ca)*k;
      vertex(x+right.x*p+up.x*q,y+right.y*p+up.y*q,z+right.z*p+up.z*q,row?cream:c,a)
    }
    for(let i=0;i<n;i++){
      const j=(i+1)%n,p=o+1+n;triangle(o,o+1+i,o+1+j);quad(p+i,p+n+i,p+n+j,p+j)
    }
  }
  // The rims come first, or they would cut the note into pieces.
  function tune(x,y,z,size,angle,c,a){
    if(!room((noteSize+note.length)*2,noteSize*2))return;
    const ca=cos(angle)*size,sa=sin(angle)*size;
    const put=(q,k)=>{const p=q.x*ca-q.y*sa,u=q.x*sa+q.y*ca;return vertex(x+right.x*p+up.x*u,y+right.y*p+up.y*u,z+right.z*p+up.z*u,k,a)};
    for(const row of ['rim','p'])for(const part of note){
      const line=part[row],n=line.length,o=put(part,row==='p'?c:cream);
      for(let i=0;i<n;i++)put(line[i],row==='p'?c:cream);
      for(let i=0;i<n;i++)triangle(o,o+1+i,o+1+(i+1)%n)
    }
  }
  function cloud(x,y,z,r,c,a){
    if(!room(25,36))return;
    const n=12,o=vertex(x+up.x*r*.25,y+up.y*r*.25,z+up.z*r*.25,white,a);
    for(let k=0;k<2;k++)for(let i=0;i<n;i++){
      const q=circle[i*4],d=r*(k?1:.72);
      vertex(x+(right.x*q.x+up.x*q.z)*d,y+(right.y*q.x+up.y*q.z)*d,z+(right.z*q.x+up.z*q.z)*d,c,k?0:a*.92)
    }
    for(let i=0;i<n;i++){const j=(i+1)%n;triangle(o,o+1+i,o+1+j);quad(o+1+i,o+1+n+i,o+1+n+j,o+1+j)}
  }

  // ---- Pools. The oldest one is reused, so a burst can never allocate.
  const pool=(n,make)=>{
    const list=Array.from({length:n},()=>Object.assign({age:0,life:0,wait:0,x:0,y:0,z:0,vx:0,vy:0,vz:0,size:0,a:0,spin:0,c:new T.Color()},make));
    let next=0;
    return {list,take(x,y,z,life,wait=0){const p=list[next];next=(next+1)%n;p.x=x;p.y=y;p.z=z;p.age=0;p.life=life;p.wait=wait;return p}}
  };
  const scents=pool(12,{turn:0,rise:0}),clouds=pool(30,{grow:1,fade:1}),bits=pool(34,{shape:'heart',gravity:0,sway:0}),rings=pool(8,{size:0,wide:.014,hue:null,far:0});
  let rnd=1977;
  const random=()=>{rnd=(Math.imul(rnd,48271)>>>0)%2147483647;return rnd/2147483647};
  const scentHues=[0xff5d95,0x16bfa3,0xffab1c,0x8f63f0].map(rgb);
  const dustHue=rgb(winter?0xdcebfb:0xe3cda4),steam=rgb(winter?0xd9e6f4:0xd9d6b0),tail=rgb(winter?0xa9cdf0:0xf4ff9c);
  const tunes=[0x3f7fe0,0xff9d2e,0x8f63f0].map(rgb);
  const hearts=[0xff3f6c,0xff7d9c,0xffa3b5].map(rgb);

  function sniff(x,y,z){
    // Some things to sniff are walls: rise in front of them, on the viewer's side.
    const l=.42/(hypot(back.x,back.z)||1);x+=back.x*l;z+=back.z*l;
    for(let i=0;i<4;i++){
      const p=scents.take(x,y,z,1.7+.25*random(),i*.13);
      p.turn=i*tau/4+.5*random();p.rise=.66+.13*(i%3)+.08*random();p.size=.0175+.004*random();p.c.copy(scentHues[i])
    }
  }
  // A voice runs over the ground like rings on water, as fast as the neighbours hear it.
  const woofs=rgb(0xffc23d),mews=rgb(0xb58cff);
  function shout(x,z,soft){
    for(let i=0;i<2;i++){const r=rings.take(x,floorY+.03,z,.62,i*.13);r.far=1;r.wide=.05;r.hue=soft?mews:woofs;r.size=8}
  }
  function dust(x,y,z,power=1){
    for(let i=0;i<7;i++){
      const a=i/7*tau+random(),p=clouds.take(x,y+.03,z,.42+.3*random());
      p.vx=cos(a)*.75*power;p.vz=sin(a)*.75*power;p.vy=.35+.4*random()*power;p.size=(.055+.04*random())*sqrt(power);p.grow=1.3;p.fade=.88;p.c.copy(dustHue)
    }
  }
  function wisp(x,y,z,size=.06){
    const p=clouds.take(x+(random()-.5)*.05,y,z+(random()-.5)*.05,1.35);
    p.vx=(random()-.5)*.09;p.vz=(random()-.5)*.09;p.vy=.24;p.size=size;p.grow=1;p.fade=.62;p.c.copy(steam)
  }
  function burst(shape,colors,x,y,z,n,o){
    for(let i=0;i<n;i++){
      const a=i*2.4+random(),p=bits.take(x+cos(a)*.08,y,z+sin(a)*.08,o.life*(.8+.4*random()),i*o.lag);
      const s=o.speed*(.65+.7*random());
      p.shape=shape;p.vx=cos(a)*s;p.vz=sin(a)*s;p.vy=o.rise*(.75+.5*random());p.gravity=o.gravity;p.size=o.size*(.75+.5*random());
      p.a=(random()-.5)*.5;p.spin=o.spin*(random()-.5);p.sway=o.sway;p.c.copy(colors[i%colors.length])
    }
  }
  const love={life:1.35,lag:.09,speed:.28,rise:.62,gravity:.12,size:.078,spin:.8,sway:1};
  const singing={...love,life:1.7,lag:.24,rise:.8,size:.105,spin:.4};
  const wet={life:.55,lag:0,speed:.7,rise:1.55,gravity:6.4,size:.03,spin:0,sway:0};
  const lap={life:.34,lag:.01,speed:.42,rise:.8,gravity:5,size:.017,spin:0,sway:0};
  const wetHues=[water,shine,deepWater];
  function splash(x,y,z,power=0){
    // Next to the bowl it is Lili drinking, so keep it small.
    const drinking=cup.visible&&hypot(x-cup.position.x,z-cup.position.z)<.3;
    if(drinking)bowl.slosh=1;
    power=power||(drinking?.45:1);
    burst('drop',wetHues,x,y,z,power<.7?5:10,power<.7?lap:wet);
    const r=rings.take(x,y+.006,z,.6);r.wide=.014;r.hue=null;r.far=0;r.size=.3*power
  }

  // ---- The ball. The outer group is squashed on landing, the inner mesh spins.
  const ball=new T.Group(),skin=put(winter?snowball():tennis(),'BallSkin'),position=ball.position,axis=new T.Vector3(1,0,0),trail=new T.Vector3();
  ball.name='Ball';ball.visible=false;ball.add(skin);skin.visible=true;scene.add(ball);position.y=R+floorY;
  const shot={state:'rest',time:0,flight:1,x0:0,y0:0,z0:0,x1:0,y1:R+floorY,z1:0,up:0,spin:0,fall:0,flat:9,mouth:null};
  function arc(u,v){
    return v.set(shot.x0+(shot.x1-shot.x0)*u,shot.y0+(shot.y1-shot.y0)*u+4*shot.up*u*(1-u),shot.z0+(shot.z1-shot.z0)*u)
  }
  // One arc of exactly `seconds`; `height` is its top above the ground.
  function launch(from,to,height=1.6,seconds=0){
    const y0=from.y===undefined?.9:from.y,y1=to.y===undefined?R+floorY:to.y,dx=to.x-from.x,dz=to.z-from.z,far=hypot(dx,dz)||1;
    Object.assign(shot,{state:'fly',time:0,x0:from.x,y0,z0:from.z,x1:to.x,y1,z1:to.z,up:max(.12,height-(y0+y1)/2),spin:9+random()*4,flat:9,mouth:null});
    shot.flight=seconds>0?seconds:sqrt(8*shot.up/9.8);
    axis.set(dz/far,0,-dx/far);arc(0,position);ball.quaternion.identity();ball.scale.setScalar(1);ball.visible=true
  }
  function land(){shot.state='rest';shot.flat=0;dust(position.x,floorY,position.z,winter?.9:.5)}
  function moveBall(dt){
    const s=shot;
    if(s.state==='held'){const q=s.mouth.userData.ball;s.mouth.getWorldPosition(position);if(q)position.copy(q).applyMatrix4(s.mouth.matrixWorld);position.y-=heightAt(position.x,position.z);s.mouth.getWorldQuaternion(ball.quaternion);return}
    if(s.state==='fly'){
      s.time+=dt;skin.rotateOnWorldAxis(axis,s.spin*dt);arc(min(1,s.time/s.flight),position);
      if(s.time>=s.flight){position.set(s.x1,s.y1,s.z1);land()}
    }else if(s.state==='drop'){
      s.fall+=9.8*dt;position.y-=s.fall*dt;
      if(position.y<=floorY+R){position.y=floorY+R;land()}
    }else if(s.flat<1){
      // It stays where it fell, only the rubber quivers. The foot keeps to the ground.
      s.flat=min(1,s.flat+dt);
      const k=(winter?.12:.3)*Math.exp(-s.flat*8)*cos(s.flat*27)*(1-s.flat);
      ball.scale.set(1+k*.5,1-k,1+k*.5);skin.position.y=-R*k/(1-k)
    }
  }
  function drawBall(){
    const gap=max(0,position.y-floorY-R),k=1/(1+gap*1.6),r=.085*(1+gap*.5);
    if(shot.state!=='held')disc(position.x,floorY+.006,position.z,r,r,ink,ink,.5*k,0,16);
    if(shot.state==='fly')for(let i=6;i>0;i--){
      // A soft tail helps small eyes to follow the throw.
      const u=(shot.time-i*.024)/shot.flight;
      if(u>.02){arc(u,trail);cloud(trail.x,trail.y,trail.z,R*(1.05-i*.11),tail,.44*(1-i/7))}
    }
  }
  // Lili's mouth leads the ball, but the ball never leaves the scene of the yard.
  function hold(mouth){Object.assign(shot,{state:'held',mouth,flat:9});skin.position.y=0;ball.scale.setScalar(.84);ball.visible=true;moveBall(0)}
  function release(){
    if(shot.state!=='held')return;
    moveBall(0);Object.assign(shot,{state:'drop',mouth:null,fall:0});ball.scale.setScalar(1);ball.quaternion.identity()
  }
  function showBall(on){if(!on){release();shot.state='rest';shot.flat=9}ball.visible=!!on}

  // ---- The travel bowl
  const cup=put(dish(),'Bowl'),bowl={open:0,wanted:0,level:0,goal:0,slosh:0};
  Object.assign(bowl,{
    mesh:cup,position:cup.position,
    show(x,z){
      if(!bowl.wanted||hypot(x-cup.position.x,z-cup.position.z)>.02){bowl.open=0;bowl.level=bowl.goal=0}
      bowl.wanted=1;cup.position.set(x,floorY,z);cup.visible=true
    },
    fill(k){bowl.goal=clamp(k)},
    // Water runs into it from here: {x,y,z}.
    tap:null,
    // In somebody's hands. Without a place it stands on the ground again, see `walk.bowlAt`.
    carry(p){if(p){cup.position.copy(p);bowl.held=true;bowl.open=max(bowl.open,.9)}else bowl.held=false},held:false,
    hide(){bowl.wanted=0}
  });

  // ---- The little accident
  const heap=put(swirl(),'Swirl'),poop={
    mesh:heap,position:heap.position,age:0,smell:0,
    show(x,z){heap.position.set(x,floorY,z);heap.rotation.y=x*3+z;heap.visible=true;poop.age=0;poop.smell=.5;dust(x,floorY,z,.55)},
    hide(){
      if(!heap.visible)return;
      heap.visible=false;for(let i=0;i<4;i++)wisp(heap.position.x,.06+.03*i,heap.position.z,.09)
    }
  };

  // ---- The bag hangs from the hand and stays upright while the arm swings.
  const bag=new T.Group(),sack=new T.Mesh(pouch(),matte);
  // The left hand: +X is away from the hip.
  bag.name='Bag';bag.visible=false;bag.add(sack);sack.position.x=.04;sack.receiveShadow=true;
  const hang={x:0,z:0,vx:0,vz:0,ux:0,uz:0,yaw:0,fresh:true,full:1},here=new T.Vector3(),last=new T.Vector3(),
    quat=new T.Quaternion(),bend=new T.Quaternion(),fore=new T.Vector3(),tilt=new T.Euler(0,0,0,'YXZ');
  function sway(dt){
    if(!bag.visible||!bag.parent){hang.fresh=true;return}
    bag.getWorldPosition(here);bag.getWorldQuaternion(quat);
    if(hang.fresh||here.distanceToSquared(last)>1){hang.fresh=false;last.copy(here);hang.ux=hang.uz=hang.full=0}
    // The hand pulls the knot, the weight lags behind.
    const h=min(dt,.05)||1e-3,ux=(here.x-last.x)/h,uz=(here.z-last.z)/h;
    last.copy(here);
    const ax=clamp(abs(ux-hang.ux)/h/22)*Math.sign(ux-hang.ux),az=clamp(abs(uz-hang.uz)/h/22)*Math.sign(uz-hang.uz);
    hang.ux=ux;hang.uz=uz;
    hang.vx+=(-62*hang.x-az*-22-3.2*hang.vx)*h;hang.vz+=(-62*hang.z-ax*22-3.2*hang.vz)*h;
    hang.x=max(-.8,min(.8,hang.x+hang.vx*h));hang.z=max(-.8,min(.8,hang.z+hang.vz*h));
    fore.set(0,0,1).applyQuaternion(quat);
    if(hypot(fore.x,fore.z)>.3)hang.yaw=Math.atan2(fore.x,fore.z);
    bend.setFromEuler(tilt.set(hang.x*cos(hang.yaw)-hang.z*sin(hang.yaw),hang.yaw,hang.z*cos(hang.yaw)+hang.x*sin(hang.yaw)));
    sack.quaternion.copy(quat).invert().multiply(bend);
    // It fills up at once when it appears.
    hang.full+=(1-hang.full)*(1-Math.exp(-dt*9));
    const k=.52+.78*hang.full;sack.scale.set(k,.9+.4*hang.full,k)
  }

  // ---- Everything that moves by itself
  const view=new T.Vector3(),tangent=new T.Vector3(),wide=new T.Vector3();
  function drawScent(p){
    if(!room(110,168))return;
    const u=p.age/p.life,head=1.5*(1-(1-u)**1.6),n=21,fade=smooth(u*6)*smooth((1-u)*2.6);
    let px=0,py=0,pz=0;
    for(let i=0;i<=n;i++){
      const s=i/n,q=max(0,head-.92*(1-s)),a=p.turn+q*6.4,r=.035+.125*min(1.25,q)*(1-.25*q);
      const x=p.x+cos(a)*r+cos(p.turn)*q*.1,y=p.y+q*p.rise,z=p.z+sin(a)*r+sin(p.turn)*q*.1;
      if(!i){px=x-.01;py=y-.02;pz=z}
      tangent.set(x-px,y-py,z-pz);px=x;py=y;pz=z;
      wide.crossVectors(tangent,back);const l=wide.length()||1,w=p.size*sin(PI*min(1,s*.94+.05))**.7*(1+.5*u)/l;
      const edge=vertex(x-wide.x*w*1.45,y-wide.y*w*1.45,z-wide.z*w*1.45,cream,0);
      vertex(x-wide.x*w,y-wide.y*w,z-wide.z*w,p.c,fade*.95);
      mix.copy(p.c).lerp(white,.45);vertex(x,y,z,mix,fade);
      vertex(x+wide.x*w,y+wide.y*w,z+wide.z*w,p.c,fade*.95);
      vertex(x+wide.x*w*1.45,y+wide.y*w*1.45,z+wide.z*w*1.45,cream,0);
      if(i)for(let k=0;k<4;k++)quad(edge-5+k,edge-4+k,edge+1+k,edge+k)
    }
  }
  // A clear thread of water with a bright edge, thinner and thinner on its way down, and drops around it.
  function stream(from,x,y,z,t){
    if(!room(36,60))return;
    const n=7;let was=-1;
    for(let i=0;i<=n;i++){
      const u=i/n,q=from.y+(y-from.y)*u,w=.016-.006*u+.0025*sin(t*34-i*2.1),px=from.x+(x-from.x)*u*u+.003*sin(t*27+i*1.7),pz=from.z+(z-from.z)*u*u;
      const a=vertex(px-right.x*w,q,pz-right.z*w,water,.55);vertex(px-right.x*w*.25,q,pz-right.z*w*.25,shine,.95);vertex(px+right.x*w,q,pz+right.z*w,deepWater,.6);
      if(was>=0)for(let k=0;k<2;k++)quad(was+k,was+k+1,a+k+1,a+k);
      was=a
    }
  }
  function age(p,dt){
    if(p.life<=0)return false;
    if(p.wait>0){p.wait-=dt;return false}
    p.age+=dt;
    if(p.age>=p.life){p.life=0;return false}
    return true
  }
  function update(dt,t){
    count=used=0;
    if(ball.visible)moveBall(dt);
    // Contact shadows first: everything else is painted over them.
    if(ball.visible)drawBall();
    if(cup.visible){
      bowl.open+=(bowl.wanted-bowl.open)*(1-Math.exp(-dt*(bowl.wanted?8:15)));
      if(!bowl.wanted&&bowl.open<.03){cup.visible=false;bowl.level=bowl.goal=0}
      const k=bowl.open,wobble=sin(k*PI*3)*(1-k)*.35;
      cup.scale.set(.72+.28*k,max(.12,k+wobble),.72+.28*k);
      bowl.level+=((bowl.wanted?bowl.goal:0)-bowl.level)*(1-Math.exp(-dt*7));
      bowl.slosh*=Math.exp(-dt*4);
      const {x,z}=cup.position;
      if(!bowl.held)disc(x,floorY+.005,z,.225*k,.225*k,ink,ink,.62*k,0,20);
      if(bowl.tap)stream(bowl.tap,x,cup.position.y+.05,z,t);
      if(bowl.level>.02&&k>.6){
        const y=cup.position.y+(.014+.049*bowl.level)*cup.scale.y,r=(.1+.045*bowl.level)*cup.scale.x;
        disc(x,y,z,r,r,water,deepWater,.93,.96,24);
        // Moving glints and circles keep the surface alive.
        const w=(t*.8)%1;ring(x,y+.001,z,.02+(r-.035)*w,.007+.008*bowl.slosh,shine,(1-w)*(.35+.6*bowl.slosh),24);
        disc(x-.045+.008*sin(t*2.1),y+.002,z-.035+.006*cos(t*1.7),.032,.012,white,white,.85,.3,12)
      }
    }
    if(heap.visible){
      poop.age+=dt;poop.smell-=dt;
      const a=poop.age,k=a<.5?1-Math.exp(-a*11)*cos(a*24):1;
      heap.scale.set(.6+.4*k+.25*(1-k),max(.05,k),.6+.4*k+.25*(1-k));
      const {x,z}=heap.position;
      disc(x,floorY+.004,z,.125,.125,ink,ink,.6,0,18);
      if(poop.smell<=0){poop.smell=.75;wisp(x,.13,z,.045)}
    }
    for(const p of rings.list)if(age(p,dt)){const u=p.age/p.life;ring(p.x,p.y,p.z,.03+p.size*u,p.wide*(1+3*u*p.far),p.hue||water,(1-u)*(p.far?.55:.9),p.far?48:24)}
    for(const p of clouds.list)if(age(p,dt)){
      const u=p.age/p.life,drag=Math.exp(-dt*2.6);
      p.vx*=drag;p.vz*=drag;p.vy*=drag;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;
      cloud(p.x,p.y,p.z,p.size*(.55+p.grow*sqrt(u)),p.c,p.fade*smooth(u*9)*(1-u)**1.1)
    }
    for(const p of scents.list)if(age(p,dt))drawScent(p);
    for(const p of bits.list)if(age(p,dt)){
      const u=p.age/p.life;
      p.vy-=p.gravity*dt;
      const drag=Math.exp(-dt*(p.sway?1.5:.4));p.vx*=drag;p.vz*=drag;
      p.x+=p.vx*dt;p.y=max(floorY+.02,p.y+p.vy*dt);p.z+=p.vz*dt;p.a+=p.spin*dt;
      const side=p.sway*.035*sin(p.age*5+p.spin*9),angle=p.shape==='drop'?0:p.a+p.sway*.3*sin(p.age*4+p.spin*9);
      const size=p.size*smooth(u*7)*smooth((1-u)*3.2);
      if(size>.001){
        const x=p.x+right.x*side,z=p.z+right.z*side;
        if(p.shape==='note')tune(x,p.y,z,size,angle,p.c,1);else sticker(p.shape,x,p.y,z,size,angle,p.c,1)
      }
    }
    sway(dt);
    // What stands or flies by itself.
    for(const o of [ball,cup,heap])if(o.visible)raise(o,o===ball?0:1);
    geometry.setDrawRange(0,used);
    if(used)xyz.needsUpdate=tint.needsUpdate=index.needsUpdate=true
  }
  function reset(){
    bowl.tap=null;showBall(false);cup.visible=heap.visible=bag.visible=false;bowl.wanted=bowl.open=bowl.level=bowl.goal=0;
    for(const p of [scents,clouds,bits,rings])for(const q of p.list)q.life=0;
    geometry.setDrawRange(0,0)
  }
  return {
    ball:{mesh:ball,position,radius:R,launch,hold,release,get state(){return shot.state},get mouth(){return shot.mouth}},
    showBall,bowl,poop,bag,splash,shout,
    puffs:{sniff,dust},
    notes:{burst:(x,y,z)=>burst('note',tunes,x,y,z,5,singing)},
    hearts:{burst:(x,y,z)=>burst('heart',hearts,x,y,z,8,love)},
    update,reset
  }
}
