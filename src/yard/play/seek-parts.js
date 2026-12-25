// «Прятки»: what one sees and hears of it, its pictures and sounds, see seek.js and shows.js beside it.
// At rest nothing of it is drawn. In the game: one mesh for each of the three disguises of the season
// (the false ones stand in the same), the heap, the bucket, one mesh of little balls (eyes, ears, tails
// and feet of whoever is dressed up, the pigeon that flies out) and one flat one (scent, golden places).
import * as T from 'three';
import {bake,seed,firm} from '../../kit.js';
import {heightAt} from '../terrain.js';
import {snowAt} from '../ground.js';
import {floorY} from '../layout.js';
import {makeVeil} from '../paws-veil.js';
import {looks} from './seek-hands.js';
import {places,kinds,sizes,cat} from './seek-places.js';
import {numbers,smell} from './seek.js';
import {hidePage,softly,footOf,hushIcons,hushGaps,hushRecipes} from '../../hide-page.js';
import {makeThings} from '../../hide-things.js';
import {fresh} from '../../hide-senses.js';
import {seekIcons as pictures} from './seek-icons.js';
export const seekIcons=pictures+hushIcons;
const {PI,sin,cos,abs,min,max,hypot,exp,floor,round}=Math,tau=PI*2;
const clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x,smooth=x=>{x=clamp(x);return x*x*(3-2*x)},spring=x=>x<=0?0:x>=1?1:1-exp(-5*x)*cos(9*x)*(1-x);
export const seekGaps=Object.assign({'seek-heart':.3,'seek-mask':.25,'seek-step':.16,'seek-open':1,'seek-hop':.3},hushGaps);
export const seekRecipes=kitchen=>Object.assign(own(kitchen),hushRecipes(kitchen));
const own=({tone,puff,chime})=>({
  // Two soft beats: the nearer, the quicker they come.
  'seek-heart'(t,g){tone(t,74,.16,.5*g,{to:52,attack:.012});tone(t+.17,62,.2,.36*g,{to:44,attack:.015})},
  // Pff-plop: somebody is something else now.
  'seek-mask'(t,g){puff(t,700,.16,.16*g,{to:2600,q:.8,attack:.03});tone(t+.13,240,.16,.3*g,{to:560,type:'triangle'});tone(t+.27,620,.1,.12*g,{to:880})},
  // Little feet under a box.
  'seek-step'(t,g){tone(t,420,.05,.13*g,{to:300,type:'triangle'});tone(t+.075,360,.05,.1*g,{to:260,type:'triangle'})},
  'seek-hop'(t,g){tone(t,300,.18,.2*g,{to:640,type:'triangle',attack:.02});puff(t+.2,900,.1,.1*g,{to:500})},
  // «Я иду искать!»
  'seek-open'(t,g){[523,659,784,1047].forEach((f,i)=>chime(t+i*.13,f,.5,.14*g))}
});
const smells={girl:'Пахнет Девочкой! По следу!',dog:'Пахнет Лили! По следу!',cat:'Пахнет Винтером! По следу!',red:'Пахнет Рыжиком! По следу!'};
const names={girl:'Девочка',dog:'Лили',cat:'Винтер',red:'Рыжик'},whom={girl:'Девочку',dog:'Лили',cat:'Винтера',red:'Рыжика'},got=h=>cat(h)?'Нашёл!':'Нашла!';
// Coat, inside of the ear, iris: only what looks out of a disguise.
const coats={girl:[0x8f6d49,0x8f6d49,0x6b4a2b],dog:[0xbfb9ba,0x6a5c69,0x4a3424],cat:[0xa89f98,0xf0b9b4,0x6f9fd0],red:[0xe68a3a,0xf2a797,0x7f9c2c]};
const tint={girl:0xff5fa6,dog:0x23b39d,cat:0x5b86ff,red:0xff8420};

// ---- Models. The front is +Z, they stand on y = 0. About five hundred triangles each.
const shapes={};
const shape=(id,make)=>shapes[id]||(shapes[id]=make());
const lump=(g,c,x,y,z,rx,ry=rx,rz=rx)=>{const m=new T.Mesh(new T.IcosahedronGeometry(1,1),new T.MeshLambertMaterial({color:c}));m.position.set(x,y,z);m.scale.set(rx,ry,rz);g.add(m);return m};
const orb=(g,c,x,y,z,rx,ry=rx,rz=rx,n=14)=>{const m=new T.Mesh(new T.SphereGeometry(1,n,round(n*.7)),new T.MeshLambertMaterial({color:c}));m.position.set(x,y,z);m.scale.set(rx,ry,rz);g.add(m);return m};
const tube=(g,c,x,y,z,a,b,h,n=12)=>{const m=new T.Mesh(new T.CylinderGeometry(a,b,h,n),new T.MeshLambertMaterial({color:c}));m.position.set(x,y,z);g.add(m);return m};
const slab=(g,c,x,y,z,w,h,d)=>{const m=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshLambertMaterial({color:c}));m.position.set(x,y,z);g.add(m);return m};
const turned=(g,c,x,y,z,list,n=16)=>{const m=new T.Mesh(new T.LatheGeometry(list.map(([r,h])=>new T.Vector2(r,h)),n),new T.MeshLambertMaterial({color:c}));m.position.set(x,y,z);g.add(m);return m};
const white=0xf7fbff,blue=0xd4e4f6;
const build={
  snowman(g){
    orb(g,white,0,.31,0,.37,.33,.37,16);orb(g,white,0,.72,0,.265,.25,.265,14);orb(g,white,0,1.03,0,.195,.19,.195,14);
    // Coal for the eyes: whoever is inside opens his own over them.
    for(const s of [-1,1])orb(g,0x2c2730,s*.068,1.065,.168,.024,.028,.016,7);
    const n=tube(g,0xff8a2b,0,1.01,.27,.004,.036,.2,8);n.rotation.x=PI/2;
    for(let i=0;i<5;i++){const a=-.5+i*.25;orb(g,0x2c2730,.095*sin(a*1.6),.935-.02*cos(a*2.4),.170-.02*abs(a),.012,.012,.01,6)}
    for(const y of [.62,.74,.85])orb(g,0x2c2730,0,y,.262-.18*abs(y-.72),.022,.022,.014,6);
    tube(g,0x7a55c8,0,1.20,0,.235,.235,.03,14);tube(g,0x7a55c8,0,1.31,0,.15,.165,.22,14);tube(g,0xffc94a,0,1.235,0,.170,.170,.05,14);
    const r=new T.Mesh(new T.TorusGeometry(.19,.045,6,14),new T.MeshLambertMaterial({color:0xe85a5a}));r.position.set(0,.875,0);r.rotation.x=PI/2;g.add(r);const f=slab(g,0xe85a5a,.13,.74,.215,.08,.24,.035);f.rotation.set(-.2,.4,.1);
    for(const s of [-1,1]){const a=tube(g,0x7a5136,s*.40,.83,0,.012,.02,.42,6);a.rotation.z=-s*1.05;for(const k of [-.5,.4]){const b=tube(g,0x7a5136,s*(.56+.02*k),.95+.03*k,0,.008,.012,.13,5);b.rotation.z=-s*(1.05+k)}}
  },
  drift(g){
    const m=orb(g,white,0,0,0,.60,.62,.56,22),p=m.geometry.attributes.position;
    // Waves in it as the wind leaves them, a flat foot.
    for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),k=1+.07*sin(x*5+1)*sin(z*4.4)+.05*sin(x*9-z*7);p.setXYZ(i,x*k*(y<.25?1.10-.4*y:1),max(0,y)*k,z*k*(y<.25?1.10-.4*y:1))}
    m.geometry.computeVertexNormals();
    lump(g,white,-.42,.05,.20,.24,.17,.22);lump(g,white,.44,.04,-.12,.26,.19,.24);lump(g,blue,.15,.06,.46,.19,.10,.12);
    orb(g,0x54698c,0,.355,.455,.155,.085,.10,12);
    const s=tube(g,0x7a5136,.22,.60,-.05,.008,.014,.30,5);s.rotation.z=-.45;lump(g,0xd8433d,.30,.74,-.05,.026);lump(g,0xd8433d,.27,.71,-.02,.022)
  },
  fir(g){
    tube(g,0x8a5c3c,0,.07,0,.07,.08,.16,8);
    const frill=(y,r,h,c,n)=>{const m=turned(g,c,0,y,0,[[r*.55,.03],[r,0],[r*.98,.04],[r*.6,h*.5],[r*.16,h]],16),p=m.geometry.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),q=hypot(x,z);if(q>r*.7){const a=Math.atan2(z,x),k=1+.10*cos(a*8+n);p.setX(i,x*k);p.setZ(i,z*k)}}m.geometry.computeVertexNormals()};
    frill(.14,.44,.42,0x3f8a4c,0);frill(.40,.355,.40,0x479653,1);frill(.66,.27,.36,0x4f9f5b,2);frill(.90,.17,.32,0x5aab66,3);
    // Snow on the tips, balls, a star.
    for(const [y,r,n] of [[.19,.41,8],[.45,.33,8],[.71,.25,6],[.94,.16,5]])for(let i=0;i<n;i++){const a=i*tau/n;orb(g,white,r*cos(a),y,r*sin(a),.070,.032,.070,6)}
    const c=[0xffd04a,0xe8524f,0x6fb4f0,0xff8fc0];for(let i=0;i<9;i++){const a=i*2.4+.9,y=.25+.075*i,r=.40-.032*i;if(abs(Math.atan2(cos(a),sin(a)))<.55&&y<.6)continue;orb(g,c[i%4],r*sin(a),y,r*cos(a),.036,.036,.036,7)}
    orb(g,0x1f4a30,0,.515,.275,.165,.090,.10,12);
    for(let i=0;i<5;i++){const a=i*tau/5+PI/2,m=slab(g,0xffd04a,.045*cos(a),1.26+.045*sin(a),0,.10,.036,.03);m.rotation.z=a}
  },
  bush(g){
    // Leaves one by one, dark inside and light on top: from afar it is one of the bushes of the yard.
    const rnd=seed(9),green=[0x3c8434,0x4c9a3e,0x5fae4b,0x78c25a,0x93d06c],P=green.map(()=>[]),N=green.map(()=>[]),n=new T.Vector3(),u=new T.Vector3(),v=new T.Vector3(),c=new T.Vector3(),q=new T.Vector3(),count=430;
    orb(g,0x2a6029,0,.42,0,.385,.43,.385,12);
    for(let i=0;i<count;i++){
      const y=1-1.86*(i+.5)/count,a=i*2.39996,r=Math.sqrt(1-y*y),bump=1+.09*sin(a*3+y*4)+.07*rnd();n.set(r*sin(a),y,r*cos(a));c.set(n.x*.43*bump,.43+n.y*.50*bump,n.z*.43*bump);
      // The hollow with the eyes stays open.
      if(c.z>.10&&abs(c.x)<.20&&c.y>.385&&c.y<.60)continue;
      u.set(rnd()-.5,rnd()*.9-.75,rnd()-.5).cross(n).normalize();v.copy(n).cross(u).normalize();const long=.095+.05*rnd(),wide=.050+.018*rnd(),lift=.03+.05*rnd(),k=min(4,max(0,floor((n.y*.5+.5)*3.6+rnd()*1.9-.25)));
      // Two sides, folded along the middle; the light falls on them as on the whole bush.
      const at=(x,y,z)=>q.copy(c).addScaledVector(u,x).addScaledVector(v,y).addScaledVector(n,z),put=(...l)=>{for(const [x,y,z] of l){at(x,y,z);P[k].push(q.x,q.y,q.z);N[k].push(n.x,n.y+.25,n.z)}};
      put([0,-long,-.02],[wide,0,lift*.4],[0,long,lift+.02],[0,-long,-.02],[0,long,lift+.02],[-wide,0,lift*.4])
    }
    P.forEach((l,k)=>{if(!l.length)return;const m=new T.BufferGeometry();m.setAttribute('position',new T.Float32BufferAttribute(l,3));m.setAttribute('normal',new T.Float32BufferAttribute(N[k],3));g.add(new T.Mesh(m,new T.MeshLambertMaterial({color:green[k]})))});
    orb(g,0x18391d,0,.49,.265,.190,.110,.13,12);
    for(let i=0;i<9;i++){const a=i*2.4+.5,y=.24+.075*i,r=.47-.020*i-(y>.66?.12:0);if(cos(a)>.72&&y>.3&&y<.66)continue;orb(g,i%3?0xffffff:0xffb3d4,r*sin(a),y,r*cos(a),.034,.034,.034,6);orb(g,0xffcf3e,r*1.06*sin(a),y+.004,r*1.06*cos(a),.016,.016,.016,5)}
  },
  box(g){
    const card=0xd3a062,dark=0xa87642;
    slab(g,card,0,.30,0,.64,.54,.60);slab(g,0x6b4a2c,0,.571,0,.58,.012,.54);
    for(const [x,z,w,d,rx,rz] of [[0,.36,.60,.20,.95,0],[0,-.36,.60,.20,-.95,0],[.40,0,.22,.54,0,-.75],[-.40,0,.22,.54,0,.75]]){const m=slab(g,card,x,.62,z,w,.016,d);m.rotation.set(rx,0,rz)}
    slab(g,0xead2a0,0,.30,.302,.09,.54,.004).position.x=-.20;
    // The hole for the eyes, a paw and an arrow drawn on it.
    slab(g,0x33231a,0,.375,.300,.40,.125,.012);for(const s of [-1,1]){const m=slab(g,dark,.324*s,.33,0,.006,.05,.20);m.rotation.x=.0}
    for(const [x,y,r] of [[.17,.155,.040],[.125,.205,.017],[.158,.222,.017],[.193,.220,.017],[.222,.200,.017]])orb(g,0x7a4a2c,x,y,.302,r,r,.006,8);
    for(const [x,z] of [[-.323,.10],[.323,-.10]]){slab(g,0x7a4a2c,x,.26,z,.006,.20,.035);for(const s of [-1,1]){const m=slab(g,0x7a4a2c,x,.335,z+.03*s,.006,.10,.030);m.rotation.x=s*.75}}
  },
  gnome(g){
    turned(g,0x4a86c8,0,.06,0,[[0,0],[.29,0],[.31,.10],[.27,.34],[.19,.58],[.10,.66],[0,.68]],14);
    tube(g,0x6a4630,0,.27,0,.302,.312,.055,14);slab(g,0xffd04a,0,.27,.305,.09,.075,.03);
    for(const s of [-1,1]){orb(g,0x6a4630,s*.12,.045,.10,.105,.06,.16,10);const a=orb(g,0x4a86c8,s*.285,.42,.05,.075,.17,.085,10);a.rotation.z=s*.35;orb(g,0xffe3cf,s*.33,.27,.09,.055,.055,.055,8)}
    orb(g,0xffd9c0,0,.735,.03,.175,.155,.165,14);
    // The beard, the cheeks, a nose like a potato.
    const b=turned(g,0xfffaf0,0,.36,.10,[[0,0],[.06,.02],[.15,.16],[.185,.30],[.12,.37],[0,.36]],12);b.scale.z=.62;b.rotation.x=.12;
    for(const s of [-1,1]){orb(g,0xffb3a0,s*.105,.70,.150,.034,.026,.020,7);orb(g,0xfffaf0,s*.075,.665,.185,.085,.036,.045,9);orb(g,0x35506e,s*.062,.765,.180,.018,.022,.012,7)}
    orb(g,0xf59a86,0,.70,.205,.050,.045,.048,9);
    const h=turned(g,0xd9433d,0,.80,-.01,[[.225,0],[.215,.05],[.150,.22],[.085,.40],[.03,.54],[0,.58]],14),p=h.geometry.attributes.position;
    for(let i=0;i<p.count;i++){const y=p.getY(i);p.setX(i,p.getX(i)+.16*y*y);p.setZ(i,p.getZ(i)-.20*y*y)}h.geometry.computeVertexNormals();tube(g,0xf3e6d0,0,.81,-.01,.232,.232,.045,14)
  }
};
// Where ears and a tail come out: ears [x,y,z,lean], tail [y,z].
const tells={snowman:[.165,1.10,-.02,.9,.40,-.33],drift:[.15,.62,-.02,.35,.20,-.55],fir:[.20,.88,-.03,.8,.32,-.36],bush:[.15,.88,-.03,.35,.36,-.44],box:[.15,.62,.0,.2,.26,-.33],gnome:[.20,.80,-.03,1.0,.30,-.30]};
function solid(name){const g=new T.Group();build[name](g);const m=bake(g);const geo=m.geometry;return geo}
function heapOf(winter){
  const g=new T.Group(),c=winter?white:0xe6c25c,m=new T.Mesh(new T.SphereGeometry(1,24,13),new T.MeshLambertMaterial({color:c})),p=m.geometry.attributes.position;m.scale.set(.80,.66,.80);g.add(m);
  for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),k=1+.08*sin(x*5+1)*sin(z*5)+.05*sin(x*11+z*8);p.setXYZ(i,x*k*(y<.3?1.14-.45*y:1),max(0,y>.80?1.60-y:y)*k,z*k*(y<.3?1.14-.45*y:1))}m.geometry.computeVertexNormals();
  const rnd=seed(31);if(winter)for(let i=0;i<9;i++){const a=i*.7;lump(g,i%3?white:blue,.82*sin(a),.03,.82*cos(a),.12+.10*rnd(),.07+.07*rnd(),.12+.08*rnd())}
  else for(let i=0;i<120;i++){const a=rnd()*tau,u=rnd(),r=.86*Math.sqrt(1-u*u*.9),s=slab(g,[0xf2d67c,0xd2a83f,0xe9c65a,0xb9c45a][i%4],r*sin(a),.03+.52*u,r*cos(a),.022,.012,.26);s.rotation.set((rnd()-.5)*1.4,rnd()*tau,(rnd()-.5)*.6)}
  if(!winter)for(let i=0;i<14;i++){const a=i*2.4,y=.10+.028*i,r=.74-.026*i;lump(g,[0xf0cf70,0xd9ac45,0xe2ba50][i%3],r*sin(a),y,r*cos(a),.20,.11,.20)}
  if(!winter)for(let i=0;i<6;i++){const a=i*1.1+.3,y=.14+.05*i,r=.80-.05*i;orb(g,0xffffff,r*sin(a),y,r*cos(a),.045,.02,.045,7);orb(g,0xffcf3e,r*sin(a),y+.018,r*cos(a),.018,.014,.018,6)}
  return bake(g)
}
function bucketOf(){
  const g=new T.Group(),red=0xe85d50;turned(g,red,0,0,0,[[.265,0],[.275,.02],[.215,.40],[.20,.415],[0,.42]],20);turned(g,0xb8423a,0,0,0,[[.250,.005],[.205,.395],[0,.40]],16);
  const r=new T.Mesh(new T.TorusGeometry(.268,.020,6,22),new T.MeshLambertMaterial({color:0xffc94a}));r.rotation.x=PI/2;r.position.y=.02;g.add(r);
  const h=new T.Mesh(new T.TorusGeometry(.25,.014,5,16,PI),new T.MeshLambertMaterial({color:0xf3f0ea}));h.position.y=.05;h.rotation.set(-1.25,0,0);h.rotation.x=1.9;g.add(h);
  for(const s of [-1,1])orb(g,0xffc94a,s*.262,.06,0,.024,.024,.024,7);
  // A star on the front.
  for(let i=0;i<5;i++){const a=i*tau/5+PI/2,m=slab(g,0xffe08a,.034*cos(a),.21+.034*sin(a),.244,.085,.028,.012);m.rotation.order='YXZ';m.rotation.set(-.13,0,a)}
  const m=bake(g,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));return m
}

// ---- The flat pictures: a paw, a shoe, a soft spot, and two eyes in the leaves over a place to hide.
const S=128,COLS=5,cells={paw:0,shoe:1,soft:2,eyes:3,pool:4};
function sheet(){
  const c=document.createElement('canvas');c.width=S*COLS;c.height=S;const g=c.getContext('2d');
  const at=(i,f)=>{g.save();g.translate(i*S+S/2,S/2);f();g.restore()},egg=(x,y,a,b,r=0)=>{g.beginPath();g.ellipse(x,y,a,b,r,0,tau);g.fill()};
  g.fillStyle='#fff';
  at(0,()=>{egg(0,20,27,22);egg(-36,-8,11,15,-.5);egg(-14,-30,11,16,-.15);egg(14,-30,11,16,.15);egg(36,-8,11,15,.5)});
  at(1,()=>{egg(0,-16,19,29);egg(0,36,14,15);g.clearRect(-22,14,44,6)});
  at(2,()=>{const q=g.createRadialGradient(0,0,4,0,0,60);q.addColorStop(0,'rgba(255,255,255,.9)');q.addColorStop(.45,'rgba(255,255,255,.55)');q.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=q;g.fillRect(-62,-62,124,124)});
  at(3,()=>{
    g.shadowColor='rgba(60,35,30,.45)';g.shadowBlur=9;g.fillStyle='#fff5dc';g.beginPath();g.arc(0,-3,50,0,tau);g.fill();g.shadowBlur=0;g.lineWidth=6;g.strokeStyle='#a4603d';g.stroke();
    g.fillStyle='#7cc35a';for(const [x,y,r] of [[-24,14,17],[0,20,20],[24,14,17],[-14,26,15],[15,27,15]]){g.beginPath();g.arc(x,y,r,0,tau);g.fill()}
    for(const s of [-1,1]){g.fillStyle='#fff';g.strokeStyle='#5f3a30';g.lineWidth=4;g.beginPath();g.ellipse(s*15,-8,13,16,0,0,tau);g.fill();g.stroke();g.fillStyle='#34232a';g.beginPath();g.arc(s*15+3,-5,7,0,tau);g.fill();g.fillStyle='#fff';g.beginPath();g.arc(s*15,-9,2.6,0,tau);g.fill()}
  });
  at(4,()=>{
    // White here, the colour comes from the season: a wavy edge, a darker middle, two shines.
    const blob=(k,c)=>{g.fillStyle=c;g.beginPath();for(let i=0;i<=40;i++){const a=i*tau/40,r=(50+5*sin(a*3+1)+4*sin(a*5))*k;g.lineTo(r*cos(a),r*.92*sin(a))}g.fill()};
    blob(1.08,'rgba(255,255,255,.35)');blob(1,'rgba(225,238,250,.95)');blob(.86,'rgba(200,222,244,.95)');
    g.strokeStyle='#fff';g.lineWidth=5;g.lineCap='round';g.beginPath();g.arc(0,0,33,-2.5,-1.7);g.stroke();g.beginPath();g.arc(4,2,24,.4,1.0);g.stroke()
  });
  return c
}
const MAX=460;

export function seekParts({season,lightDevice,reduced,models,shake=()=>{}}){
  const winter=season==='winter',list=kinds[winter?'winter':'summer'],root=new T.Group();root.name='Seek';
  const paint=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),dress=list.map(k=>{const m=new T.InstancedMesh(solid(k),paint,10);m.name='Seek '+k;return m});
  const heap=heapOf(winter),bucket=bucketOf(),bits=new T.InstancedMesh(new T.SphereGeometry(1,9,7),new T.MeshLambertMaterial({color:0xffffff}),120);bits.name='Seek bits';
  bits.instanceColor=new T.InstancedBufferAttribute(new Float32Array(360),3);
  heap.name='Seek heap';bucket.name='Seek bucket';
  for(const m of dress.concat(bits)){m.frustumCulled=false;m.count=0;m.instanceMatrix.setUsage(T.DynamicDrawUsage)}
  const map=new T.CanvasTexture(firm(sheet()));map.colorSpace=T.SRGBColorSpace;map.generateMipmaps=false;map.minFilter=T.LinearFilter;
  const g=new T.BufferGeometry(),P=new Float32Array(MAX*12),U=new Float32Array(MAX*8),C=new Uint8Array(MAX*16),I=new Uint16Array(MAX*6);
  for(let i=0;i<MAX;i++){const v=i*4;I.set([v,v+1,v+2,v+2,v+3,v],i*6)}
  const buffer=(a,n,b)=>{const q=new T.BufferAttribute(a,n,b);q.setUsage(T.DynamicDrawUsage);return q},xyz=buffer(P,3),uvs=buffer(U,2),tone=buffer(C,4,true);
  g.setAttribute('position',xyz);g.setAttribute('uv',uvs);g.setAttribute('color',tone);g.setIndex(new T.BufferAttribute(I,1));g.setDrawRange(0,0);
  const ink=new T.MeshBasicMaterial({map,vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide,fog:false});ink.forceSinglePass=true;
  const flat=new T.Mesh(g,ink);flat.name='Seek scent';flat.frustumCulled=false;flat.renderOrder=4;
  const all=dress.concat(heap,bucket,bits,flat);for(const m of all){m.castShadow=m.receiveShadow=false;m.visible=false;root.add(m)}

  // ---- Little balls, each at a place of the thing they belong to
  const M=new T.Matrix4(),L=new T.Matrix4(),Q=new T.Quaternion(),E=new T.Euler(),V=new T.Vector3(),W=new T.Vector3(),K=new T.Color();let n=0,used=0;
  const bit=(x,y,z,rx,ry,rz,c,ax=0,ay=0,az=0)=>{if(n>=120)return;L.compose(V.set(x,y,z),Q.setFromEuler(E.set(ax,ay,az)),W.set(rx,ry,rz)).premultiply(M);bits.setMatrixAt(n,L);bits.setColorAt(n,K.set(c));n++};
  const place=(x,y,z,h,roll,pitch,sx,sy=sx)=>M.compose(V.set(x,y+heightAt(x,z),z),Q.setFromEuler(E.set(pitch,h,roll,'YXZ')),W.set(sx,sy,sx));
  const quad=(cell,x,y,z,w,l,a,c,k,flip)=>{
    if(used>=MAX||k<.01)return;const i=used++*4,s=sin(a),q=cos(a),u0=(cells[cell]+(flip?.98:.02))/COLS,u1=(cells[cell]+(flip?.02:.98))/COLS;K.set(c);
    [[-1,-1],[1,-1],[1,1],[-1,1]].forEach(([u,v],j)=>{const p=(i+j)*3,X=x-q*u*w/2+s*v*l/2,Z=z+s*u*w/2+q*v*l/2;P[p]=X;P[p+1]=y+heightAt(X,Z);P[p+2]=Z;U[(i+j)*2]=u<0?u0:u1;U[(i+j)*2+1]=v<0?.02:.98;const t=(i+j)*4;C[t]=K.r*255;C[t+1]=K.g*255;C[t+2]=K.b*255;C[t+3]=clamp(k)*255})
  };
  const right=new T.Vector3(),up=new T.Vector3(),eye=new T.Vector3();
  const card=(cell,x,y,z,w,c,k)=>{
    if(used>=MAX||k<.01)return;const i=used++*4,h=heightAt(x,z);K.set(c);
    [[-1,-1],[1,-1],[1,1],[-1,1]].forEach(([u,v],j)=>{const p=(i+j)*3;P[p]=x+(right.x*u+up.x*v)*w/2;P[p+1]=y+h+(right.y*u+up.y*v)*w/2;P[p+2]=z+(right.z*u+up.z*v)*w/2;U[(i+j)*2]=(cells[cell]+(u<0?.02:.98))/COLS;U[(i+j)*2+1]=v<0?.02:.98;const t=(i+j)*4;C[t]=K.r*255;C[t+1]=K.g*255;C[t+2]=K.b*255;C[t+3]=clamp(k)*255})
  };
  // Whoever is in it: his eyes, his ears, his tail, and feet as soon as he walks.
  function inside(h,kind,s,q,t,open){
    const [ex,ey,ez,lean,ty,tz]=tells[kind],z=sizes[kind],[coat,inner,iris]=coats[h],wag=sin(t*(6+8*(s.shiver>0?1:0)))*(.25+.4*q.w);
    const gap=kind==='gnome'?.062:kind==='snowman'?.070:.078,r=kind==='gnome'?.040:.052;
    const blink=((t+q.o)%3.7)<.13?0:1,o=open*blink;
    for(const k of [-1,1]){
      if(o>.05){
        const X=k*gap,Y=kind==='snowman'?1.065:kind==='gnome'?.768:z[2]-(kind==='box'?.045:kind==='drift'?0:.03),Z=kind==='snowman'?.180:kind==='gnome'?.190:kind==='box'?.306:kind==='drift'?.530:kind==='bush'?.390:.355,l=.018*sin(t*.9+q.o);
        bit(X,Y,Z,r,r*1.22*o,r*.42,0xffffff);bit(X+l,Y-.004,Z+r*.30,r*.56,r*.70*o,r*.24,iris);bit(X+l*1.25,Y-.004,Z+r*.42,r*.36,r*.46*o,r*.20,0x15101a);bit(X+l-.014,Y+.018*o,Z+r*.60,r*.15,r*.17*o,r*.10,0xffffff)
      }
      // Ears stand up, Lili's hang; the girl has two tufts of hair.
      const f=.10*sin(t*9+k)*min(1,s.shiver*2);
      if(cat(h)){bit(k*ex,ey+.05,ez,.045,.105,.030,coat,0,0,-k*(.28+f));bit(k*ex*1.02,ey+.045,ez+.020,.026,.070,.018,inner,0,0,-k*(.28+f))}
      else if(h==='dog'){bit(k*(ex+.05),ey+.01,ez,.060,.130,.050,coat,0,0,k*(2.0+lean*.4+f));bit(k*(ex+.12),ey-.05,ez+.012,.050,.090,.045,inner,0,0,k*(2.6+f))}
      // The girl: two pigtails under a hat; the eyes of her winter cap, or a tuft with a bow on top.
      else if(kind==='snowman'||kind==='gnome'||kind==='fir'){bit(k*(ex+.035),ey-.01,ez+.02,.040,.040,.040,0xff7fae);bit(k*(ex+.075),ey-.09,ez+.02,.044,.095,.044,coat,0,0,k*(.34+f));bit(k*(ex+.10),ey-.19,ez+.02,.030,.055,.030,coat,0,0,k*(.15+f))}
      else if(winter){if(k<0)bit(0,ey-.02,ez,.170,.105,.150,0x5f8f3a);bit(k*.085,ey+.085,ez+.03,.052,.056,.050,0xf7f7f0);bit(k*.085,ey+.092,ez+.070,.024,.028,.020,0x1c1a1a)}
      else{bit(k*.052,ey+.105,ez,.036,.090,.036,coat,0,0,-k*(.62+f));bit(k*.050,ey+.028,ez+.030,.050,.030,.022,0xff7fae,0,0,k*.35);if(k<0){bit(0,ey+.115,ez,.036,.100,.036,coat,.12,0,f);bit(0,ey+.028,ez+.034,.022,.022,.022,0xff5f9a)}}
    }
    if(cat(h))for(let i=0;i<7;i++){const u=i/6;bit(.05*sin(u*3+t*3)*2*u+wag*.14*u,ty+.32*u*u+.05*u,tz-.05-.19*sin(u*PI*.60),.050-.010*u,.062,.050-.010*u,i===6?(h==='red'?0xfff0da:0xe8dccc):coat)}
    else if(h==='dog'){for(let i=0;i<3;i++)bit(wag*.10*i,ty+.07*i,tz-.05-.05*i,.055,.060,.055,i===2?0xd8d3d3:coat)}
    if(q.w>.02){
      const hue=h==='girl'?(winter?0x6d5a8c:0xff7fae):h==='dog'?0xa39b9d:h==='red'?0xfff0da:0xf2e4d4,row=h==='girl'?[[0,0]]:[[.11,0],[-.12,PI]];
      for(const [Z,ph] of row)for(const k of [-1,1]){const a=q.step+ph+(k>0?PI:0),lift=max(0,sin(a));bit(k*.11,-.052*q.w+.055*lift,Z+.075*cos(a),.052,.038,h==='girl'?.095:.068,hue)}
    }
  }
  const pose={};const state=h=>pose[h]||(pose[h]={w:0,step:0,o:({girl:0,dog:.9,cat:1.7,red:2.6})[h],kind:'',roll:0,at:0,dust:0});
  // ---- The pigeon, the hare, the frog that were in there
  const critters=[];
  function creature(q,dt,t){
    // Across the picture, else the seeker herself stands before it.
    if(!q.t)q.a=Math.atan2(right.x,right.z)+(q.side>0?.45:PI-.45);
    q.t+=dt;const u=q.t,s=sin(q.a),c=cos(q.a);
    if(q.what==='bird'){
      const k=smooth(u/.5),x=q.x+s*(.5*u+1.1*u*u),z=q.z+c*(.5*u+1.1*u*u),y=.45+.85*u+.55*u*u,f=sin(u*34);place(x,y,z,q.a,0,-.45*(1-k)-.15,1);
      bit(0,0,0,.085,.080,.150,0x9aa3b4);bit(0,.075,.125,.052,.056,.056,0x7d8799);bit(0,.066,.19,.014,.013,.030,0xe9b45a);bit(0,.045,.115,.056,.030,.052,0x6fae9a);bit(0,.010,-.19,.050,.014,.100,0x6d7688);
      for(const e of [-1,1]){bit(e*.15,.04+.07*f,-.01,.120,.012,.080,0xb8c0cd,0,0,e*.9*f);bit(e*.030,.092,.165,.009,.010,.008,0xff8c2b)}
      return u<2.8
    }
    // Hop, hop, hop, and away.
    const hop=(u*2.6)%1,d=.35*floor(u*2.6)*1.25+.44*smooth(hop),x=q.x+s*d,z=q.z+c*d,y=floorY+.34*sin(PI*hop)*min(1,u*3),sq=hop<.12||hop>.9?.82:1.05;place(x,y,z,q.a,0,-.35*cos(PI*hop),1,sq);
    if(q.what==='hare'){
      bit(0,.105,0,.095,.100,.130,0xfdfdff);bit(0,.205,.115,.070,.066,.070,0xffffff);bit(0,.10,-.135,.040,.040,.036,0xffffff);bit(0,.198,.186,.012,.009,.008,0xff9db0);
      for(const e of [-1,1]){bit(e*.032,.325,.095,.022,.085,.016,0xffffff,-.25,0,-e*.16);bit(e*.033,.325,.104,.012,.062,.012,0xffb9c6,-.25,0,-e*.16);bit(e*.040,.218,.170,.013,.016,.009,0x2a1d22);bit(e*.062,.035,-.03,.036,.030,.070,0xf0f2f8)}
    }else{
      bit(0,.075,0,.105,.072,.115,0x6cbf4b);bit(0,.062,.03,.090,.050,.095,0xcbeb9a);bit(0,.095,.098,.055,.010,.020,0x3c7a2c);
      for(const e of [-1,1]){bit(e*.050,.140,.055,.036,.036,.036,0x6cbf4b);bit(e*.052,.146,.080,.024,.026,.016,0xffffff);bit(e*.053,.146,.093,.012,.015,.008,0x1d1a1a);bit(e*.105,.040,-.045,.040,.036,.080,0x5bab3d,0,e*.5,0);bit(e*.085,.016,.090,.028,.013,.045,0x5bab3d)}
    }
    return u<3
  }

  // ---- The paws before the eyes
  let veil=null,veilOf='',covered=false,since=0,rows=null;const page=hidePage(),lying=makeThings();root.add(lying.root);
  function cover(h,left){
    if(typeof document==='undefined')return;
    if(veilOf!==h){if(veil)veil.dispose();veil=makeVeil({lightDevice,reduced,look:h==='dog'?undefined:looks(winter)[h]});veilOf=h}
    veil.start(max(2,left));covered=true;since=0
  }
  function bare(soft){if(!covered)return;covered=false;if(veil){if(soft)veil.open();else veil.stop()}}

  const when=()=>seen?seen.now.time:0,order=['girl','dog','cat','red'];let seen=null;
  let grown=0,clock=0,lens=null,lastWave={},toldLoud=0;
  function update(dt,t,game,walk,camera){
    const now=game&&game.now;if(!now)return;seen=game;
    const on=now.on&&(now.phase==='hide'||now.phase==='seek'),me=walk.me?walk.me():walk.who,blinded=on&&now.phase==='hide'&&now.seeker===me;
    if(blinded&&(!covered||veilOf!==me)){const r=walk.games.rounds.now();cover(me,r?r.left:20)}else if(!blinded&&covered)bare(on&&now.phase==='seek');
    if(veil&&veil.on)veil.update(dt,now.peek||0,(now.peek||0)>.3);
    // First the paws, then it is wholly black: only the number, and what one hears. Whoever peeps sees a little.
    if(page){if(covered)since+=dt;page.dark(covered&&since>1.15?1-smooth((now.peek||0)*1.7):0,covered?now.count:0,dt,now.peek>.05?6:2.6)}
    lens=camera;
    grown=clamp(grown+(on?dt/.7:-dt/.5));
    lying.draw(on&&now.phase==='seek'&&(now.seeker==='dog'||me==='dog'&&game.seeks('dog'))?now.things.filter(o=>game.hidden(o.h)):null,dt,t,(x,z)=>deep(x,z),1.45,me==='dog'&&now.near<99&&!now.nose?(now.things[0]||{}).h:'');
    if(!on&&grown<=0&&!critters.length&&!lying.root.visible){if(root.visible){for(const m of all)m.visible=false;root.visible=false}return}
    root.visible=true;clock+=dt;n=used=0;const e=camera.matrixWorld.elements;right.set(e[0],e[1],e[2]);up.set(e[4],e[5],e[6]);eye.set(e[12],e[13],e[14]);
    const count=[0,0,0],hunting=on&&!game.hidden(me)&&now.phase==='seek';
    // The false ones. Whoever has been looked into sinks into the ground.
    now.fakes.forEach((f,i)=>{
      const age=f.gone?now.time-f.gone:0,k=spring(clamp(grown*1.5-i*.08))*(f.gone?1-smooth((age-.35)/.7):1);if(k<.02)return;
      const wob=f.gone?.16*sin(age*26)*exp(-age*4):0;place(f.x,floorY-(f.gone?.25*smooth((age-.35)/.7):0),f.z,f.a,wob,0,k*f.size);const j=f.k;dress[j].setMatrixAt(count[j]++,M)
    });
    // Whoever is dressed up.
    for(const h in now.st){
      const s=now.st[h],b=game.bodyOf(h),q=state(h);if(!b||s.mode!=='mask'||!on){q.w=0;q.kind='';continue}
      const kind=now.masks[s.i];if(q.kind!==kind){q.kind=kind;q.at=0}q.at+=dt;
      const go=(b.pace||0)>.12?1:0;q.w+=(go-q.w)*(1-exp(-dt*12));if(q.w<.01)q.w=0;const was=q.step;q.step+=(b.pace||0)*dt*8.5;
      if(go&&floor(was/PI)!==floor(q.step/PI)){q.dust++;if(rows)rows.play('seek-step',{x:b.x,z:b.z},hunting?.5:.35)}
      const hop=s.hop>0?.24*sin(PI*min(1,s.hop/.62)):0,k=spring(q.at/.6),squash=1+.05*sin(t*2.1+q.o)*(1-q.w)-(hop?0:.12*exp(-q.at*3)*sin(q.at*22)),tremble=.045*sin(t*44)*max(min(1,s.shiver),.5*(s.near||0));
      const fit=h==='girl'?1.12:h==='dog'?1:.86;
      place(b.x,floorY+.075*q.w+.018*abs(sin(q.step))*q.w+hop,b.z,b.heading,.13*sin(q.step)*q.w+tremble,0,k*fit,k*fit*squash);dress[s.i].setMatrixAt(count[s.i]++,M);
      // Whoever seeks sees his eyes only now and then, and never from very near.
      const mine=h===me||game.hidden(me);inside(h,kind,s,q,t,mine?1:hunting||now.phase!=='seek'?s.peep*(1-(s.near||0)):1)
    }
    dress.forEach((m,i)=>{m.count=count[i];m.visible=count[i]>0;if(m.visible)m.instanceMatrix.needsUpdate=true});
    // The heap and the bucket.
    const hp=places.find(p=>p.kind==='heap'),sp=places.find(p=>p.kind==='sand'),hh=Object.keys(now.st).find(h=>now.st[h].mode==='place'&&places[now.st[h].i]===hp),sh=Object.keys(now.st).find(h=>now.st[h].mode==='place'&&places[now.st[h].i]===sp),gk=spring(grown);
    heap.visible=gk>.02;if(heap.visible){const s=hh?now.st[hh]:null,q=s?.03*sin(t*40)*max(min(1,s.shiver),.4*(s.near||0)):0;heap.position.set(hp.x,floorY-.01,hp.z);heap.scale.set(gk*(1+q),gk*(1-q),gk*(1+q))}
    bucket.visible=gk>.02;if(bucket.visible){
      const m=sh&&(sh==='red'?models.red&&models.red():models[sh]),c=m&&m.points&&m.points.crown,s=sh&&now.st[sh];bucket.scale.setScalar(gk);
      if(c&&s.t>.25){V.setFromMatrixPosition((Array.isArray(c)?c[0]:c).matrixWorld);const k=sh==='girl'?1.05:sh==='dog'?1.12:1,lift=.10*s.peep*(1-(s.near||0))+(s.hop>0?.16*sin(PI*min(1,s.hop/.62)):0),b=game.bodyOf(sh);bucket.position.set(V.x,V.y-.33*k+lift,V.z);bucket.scale.setScalar(k*gk);bucket.rotation.set(.10*sin(t*1.6)-lift*1.4,b.heading,.06*sin(t*31)*max(min(1,s.shiver),.5*(s.near||0)),'YXZ')}
      else{bucket.position.set(sp.x+.42,floorY+.12,sp.z+.40);bucket.rotation.set(0,.5,.12,'YXZ')}
    }
    // A real bush trembles as well.
    if(on)for(const h in now.st){const s=now.st[h],p=s.mode==='place'?places[s.i]:null;if(p&&(p.kind==='bush'||p.kind==='boughs')){const k=max(min(1,s.shiver),s.near>.5?.45:0,s.hop>0?1:0);if(k>.2&&(t*3|0)%2===0)shake(p.x,p.z,p.r||.6,k)}}
    for(let i=critters.length;i--;)if(!creature(critters[i],dt,t))critters.splice(i,1);
    if(on)grounds(now,game,me,t,hunting,walk);
    bits.count=n;bits.visible=n>0;if(n){bits.instanceMatrix.needsUpdate=true;bits.instanceColor.needsUpdate=true}
    flat.visible=used>0;g.setDrawRange(0,used*6);if(used){xyz.needsUpdate=uvs.needsUpdate=tone.needsUpdate=true}
  }
  const deep=(x,z)=>floorY+.02+(winter?snowAt(x,z):0);
  function grounds(now,game,me,t,hunting,walk){
    const b=game.bodyOf(me),s=now.st[me];
    // Golden spots for whoever still looks for a place: here you fit in.
    if(now.phase==='hide'&&s&&s.mode==='run'&&me!==now.seeker&&b){
      const k=smooth(now.time/.6);
      places.forEach((p,i)=>{
        if(Object.keys(now.st).some(h=>now.st[h].mode==='place'&&now.st[h].i===i))return;const far=hypot(p.x-eye.x,p.z-eye.z);if(far>38)return;
        const beat=.5+.5*sin(t*3+p.x),d=(p.r||.5)*2+1.3;quad('soft',p.x,deep(p.x,p.z),p.z,d,d,0,0xffcf3e,k*(.45+.3*beat));
        const w=.36+.046*far,y=({bush:1.3,trunk:1.7,castle:2.95,wall:1.7,boughs:1.0,heap:1.0,sand:.9,bench:.85,table:1.1})[p.kind]+w*.5;if(far>1.7)card('eyes',p.x,y+.07*sin(t*3+p.z),p.z,w,0xffffff,k*smooth((far-1.7)/1))
      })
    }
    // Puddles, in winter ice: no scent goes through them.
    for(const p of now.pools){const far=hypot(p.x-eye.x,p.z-eye.z);if(far<40)quad('pool',p.x,deep(p.x,p.z)-.006,p.z,p.r*2.35*grown,p.r*2.35*grown,p.x,winter?0xe4f4ff:0x7fb4e0,winter?.85:.9)}
    // The scent of whose thing she has sniffed at: from where she stands on, to where it breaks off. What is fresh
    // is bright, what is old is pale. Nobody but her sees it.
    if(hunting&&now.sniff>0&&now.nose&&me==='dog'){
      const u=smell-now.sniff,fade=smooth(now.sniff/.7),h=now.nose,o=game.bodyOf(h),l=now.scent,m=min(l.length,100);
      if(o&&game.hidden(h)){
        for(let i=0;i<m;i++){
          const p=l[i],d=hypot(p.x-o.x,p.z-o.z);if(d<2.2)continue;const q=fresh(now.time-p.t),k=smooth((u-i*.014)/.25)*fade*(.4+.6*q)*(.55+.45*smooth((d-2.2)/1.4));if(k<.02)continue;
          const y=deep(p.x,p.z),beat=.5+.5*sin(t*7-i*.55),w=(h==='girl'?.36:h==='dog'?.30:.26)*(.75+.35*q);
          quad('soft',p.x,y,p.z,1.0,1.0,p.a,tint[h],k*(.5+.45*beat));
          // From so low down prints lie flat: a little cloud over every fourth of them shows the way as well.
          if(i%4===1){const v=(t*.7+i*.13)%1;card('soft',p.x,.10+.42*v,p.z,(.20+.20*v)*(.7+.5*q),tint[h],k*.95*smooth(v/.2)*smooth((1-v)/.4))}quad(h==='girl'?'shoe':'paw',p.x,y+.006,p.z,w+.08,w+.08,p.a,0xffffff,k*.95,p.s<0);quad(h==='girl'?'shoe':'paw',p.x,y+.012,p.z,w,w,p.a,tint[h],k,p.s<0)
        }
        // Here it breaks off: a little cloud turns round and round.
        const e=l[m-1];if(e&&hypot(e.x-o.x,e.z-o.z)>3.2)for(let i=0;i<4;i++){const a=t*2.4+i*tau/4;card('soft',e.x+.34*sin(a),.28+.05*sin(t*5+i),e.z+.34*cos(a),.34,tint[h],fade*.8*smooth((u-m*.014)/.3))}
        // No print anywhere near: a breath of it comes flying from where he is.
        if(!m&&b){const X=o.x-b.x,Z=o.z-b.z,D=hypot(X,Z)||1,L=min(D-.6,4);if(L>1)for(let i=0;i<6;i++){const f=1-((t*.55+i/6)%1),r=.45+L*f,side=.22*sin(f*7+t*2+i),y=.16+.30*(1-f);card('soft',b.x+X/D*r+Z/D*side,y,b.z+Z/D*r-X/D*side,.30+.34*f,tint[h],fade*smooth(u/.3)*.95*smooth((1-f)/.2)*smooth(f/.12))}}
      }
    }
    // What the finger means: a pulsing ring of light round it.
    if(hunting&&now.aim&&now.time-now.aim.t<.12){const a=now.aim,w=(1.5+.16*sin(t*8))*(a.w||1);quad('soft',a.x,deep(a.x,a.z)+.01,a.z,w,w,0,0xff8420,.75)}
  }
  const stuff=k=>k==='box'?'puffs':winter?'snow':'leaves';
  const leafy=k=>({bush:'rustle',boughs:'rustle',heap:winter?'crunch':'rustle',drift:'crunch',snowman:'crunch',fir:'rustle',gnome:'thump',box:'thump',sand:'thump',castle:'creak',table:'creak',bench:'creak',trunk:'rub',wall:'rub'})[k]||'fluff';
  return {root,update,
    event(what,d,k){
      const now=seen&&seen.now,mine=seen&&seen.bodyOf(k.own()),black=page&&page.black>.4;
      if(page&&lens&&mine)k=page.ears(k,lens,mine);
      rows=k;const say=(text,s)=>k.say(text,s),wave=(kind,p,v)=>{if(page&&mine&&now&&!seen.hidden(k.own()))page.wave(lens,mine,p,v,kind)};
      switch(what){
        case 'hide':if(d.mine)say('Закрой глаза и слушай!',1.6);else if(d.h)say('Прячься скорее! Ищет '+names[d.h]+'!',3);break;
        case 'seeker':if(d.phase==='seek'&&d.mine)say('Теперь ищешь ты!',2.6);break;
        case 'count':if(d.mine){k.play('pads',d,.5,{note:(d.n-1)%10})}break;
        case 'peep':k.play('giggle',d,.7);if(d.mine)say('Не подглядывай!',1.6);else say(names[d.h]+' подглядывает! Замри!',1.8);break;
        case 'open':k.play('seek-open',d,1);if(d.late)break;say(d.mine?'Я иду искать!':'Тс-с! '+names[d.h]+' идёт искать!',2.6);break;
        // ---- What one hears. In the black picture it is all there is.
        case 'noise':{
          k.play(footOf(d.h),d,(d.dark?1.1:.8)*d.k);const n=when();if(!d.foe&&n-(lastWave[d.h]||0)>.42){lastWave[d.h]=n;wave('steps',d,d.k)}
          break}
        case 'feet':k.play(footOf(d.h),d,.35*d.k);if(page)page.foot(lens,d.x,.03+heightAt(d.x,d.z),d.z,d.k);
          if(d.seek&&when()-toldLoud>14){toldLoud=when();say(softly(),2.2)}break;
        // Whom nobody plays cannot keep quiet in his hiding place while somebody counts.
        case 'tease':wave('haha',d,d.k);if(d.h==='dog')k.play('yip',d,.8);else if(d.h==='girl')k.play('giggle',d,.9,{voice:0});else k.play('cat',d,.8,{voice:d.h==='red'?0:4});break;
        case 'wet':k.play('splash',d,.5+.4*d.k);k.burst(winter?'snow':'drops',d.x,.2,d.z,.8);break;
        case 'lost':k.play('hush-lost',d,.8);say(d.why==='wet'?'Хи-хи! След пропал!':'Прыг! След пропал!',1.8);break;
        case 'breath':wave('haha',d,d.k);k.play('hush-breath',d,1.2*d.k);if(d.k>.5)k.play('giggle',d,.35*d.k,{voice:order.indexOf(d.h)});break;
        case 'tremble':k.play(leafy(d.kind),d,.5*d.k);k.burst(stuff(d.kind),d.px,.7,d.pz,.7);break;
        case 'calm':say('Тут никто не дрожит. Беги дальше!',2);break;
        case 'plus':if(page)page.plus('+'+d.n);k.play('hush-plus',mine||d,.8);break;
        case 'in':if(black){wave('leaf',d,.9);k.play('giggle',d,.6,{voice:order.indexOf(d.h)})}k.play(leafy(d.kind),d,.9);k.burst(stuff(d.kind),d.x,.8,d.z,.9);if(d.mine)k.play('giggle',d,.5,{voice:['girl','dog','cat','red'].indexOf(d.h)});break;
        case 'mask':if(black)wave('leaf',d,.7);k.play('seek-mask',d,1);k.burst(stuff(d.kind),d.x,.5,d.z,1);k.burst('stars',d.x,.9,d.z,.4);break;
        case 'out':k.play(leafy(d.kind),d,.8);k.play('boing',d,.4);k.burst(stuff(d.kind),d.x,.7,d.z,1.1);break;
        case 'full':k.play('boing',d,.9);k.play('oof',d,.6);k.burst('stars',d.x,.9,d.z,.7);if(d.mine)say('Ой! Тут занято!',1.8);break;
        case 'hop':k.play('seek-hop',d,.9);k.play(leafy(d.kind),d,.4);break;
        case 'cuckoo':k.play('giggle',d,1,{voice:['girl','dog','cat','red'].indexOf(d.h)});wave('haha',d,1);k.play('seek-hop',d,.7);k.play(leafy(d.kind),d,.5);k.burst(stuff(d.kind),d.px,.8,d.pz,.7);break;
        case 'giggle':if(d.mine)k.play('hush-pff',d,1);wave('haha',d,1);if(d.mine&&d.own)say('Пфф-ха-ха! Тебя услышали!',1.8);k.play('giggle',d,1,{voice:['girl','dog','cat','red'].indexOf(d.h)});k.play(leafy(d.kind),d,.6);k.burst(stuff(d.kind),d.px,.8,d.pz,.9);break;
        case 'sniff':
          if(d.kind==='nose'){k.play('sniffs',d,d.mine?1:.8);if(d.mine&&now)say(!d.of?'Никем не пахнет…':!now.scent.length?'След пропал! Поищи рядом.':smells[d.of],1.7)}
          else if(d.kind==='ear'){if(d.mine)say('Тс-с… Слушаем!',1.6)}
          else if(d.kind==='eye'){k.play('sparkle',d,.5);if(d.mine)say('Где дрожит?',1.4)}
          else{if(d.h==='red'&&k.meow)k.meow('red',1);k.play('whoosh',d,.7);if(k.ring)k.ring(d.x,d.z,false);if(d.mine)say('МЯ-А-АУ!',1.3)}
          break;
        case 'call':k.play('call',d,1);say('Ау-у!',1.2);break;
        case 'heart':k.play('seek-heart',d,.35+.65*clamp((7.5-d.near)/6));break;
        case 'poke':{
          k.play(leafy(d.kind),d,.9);k.burst(stuff(d.kind),d.x,.7,d.z,1);
          const side=floor(abs(d.x*3+d.z))%2?1:-1;
          if(d.joke===2){k.play('sneeze',d,1);k.burst('puffs',d.x,.6,d.z,1);if(d.mine)say('Апчхи! Никого!',1.7)}
          else if(d.joke===3){critters.push({what:winter?'hare':'frog',x:d.x,z:d.z,a:0,side,t:0});k.play('boing',d,.8);if(d.mine)say(winter?'Ой! Тут зайчик!':'Ква! Тут лягушка!',1.8)}
          else{critters.push({what:'bird',x:d.x,z:d.z,a:0,side,t:0});k.play('flap',d,1);k.play('coo',d,.7);if(d.mine)say('Фр-р-р! Тут голубь!',1.7)}
          break}
        case 'found':{
          k.play(leafy(d.kind),d,.9);k.play('gasp',d,.8);k.play('seek-open',d,.7);if(d.kind)k.burst(stuff(d.kind),d.x,.7,d.z,1.7);k.burst('stars',d.x,1,d.z,.8);
          if(!d.by)break;say(d.mine?'Ой! Меня нашли! Ищем вместе!':d.did?got(d.by)+' Это '+names[d.h]+'!':names[d.by]+(cat(d.by)?' нашёл ':' нашла ')+whom[d.h]+'!',2.6);break}
        case 'brave':say('Тебя не заметили!',2.4);break;
        case 'off':bare(false);if(page)page.clear();lastWave={};toldLoud=0;break
      }
    },
    clear(){bare(false);if(veil)veil.stop();if(page)page.clear();lying.clear();critters.length=0;grown=0;for(const m of all)m.visible=false},
    dispose(){if(veil)veil.dispose();veil=null;veilOf='';for(const m of all)m.geometry.dispose();map.dispose()}}
}
