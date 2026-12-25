import * as T from 'three';
import {firm} from '../../kit.js';
import {floorY} from '../layout.js';
import {snowAt} from '../ground.js';
import {field,most,between} from './worm.js';

// What one sees and hears of «Паровозик», see worm.js: small friends who waddle behind each head, treats, a crown,
// rings and numbers. A few instanced meshes for all of it, whoever plays: friends close by and friends far off, one
// for each sort of treat, and everything flat (shades, rings, rays, numbers) on one sheet of pictures. A hundred
// small friends run about at once, each as big as a thumbnail: only `fine` of them, the nearest to the eye, are
// round, or an old tablet draws 95 000 triangles. While nobody plays, only the family at the gate is drawn, and
// that not from far away. No frame allocates anything.
const {PI,sin,cos,abs,min,max,hypot,exp,floor,round,random}=Math,tau=PI*2;
const clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x,ease=(a,b,x)=>{const k=clamp((x-a)/(b-a));return k*k*(3-2*k)};
// Comes a little too big and then sits.
const pop=u=>u<=0?0:u>=1?1:1-exp(-6*u)*cos(9*u);
// The girl, Lili, Winter, Ryzhik, and the two small neighbours.
export const dyes=[0xff7fb2,0x4fb4f2,0xb28af2,0xff9838,0xa6d83c,0xffdc3e];
const tall=[1.40,.98,.68,.68,.78,.78];

// ---- Shapes out of soft lumps. `dye` 1: this lump has the colour of its owner. `part`: a wing, for the shader.
function clay(){
  const pos=[],nor=[],col=[],dye=[],part=[],idx=[],c=new T.Color();
  return {add(g,color,{at=[0,0,0],r=[1,1,1],turn=null,dyed=0,wing=0,low=.70}={}){
      const first=pos.length/3,m=new T.Matrix4().compose(new T.Vector3(...at),new T.Quaternion().setFromEuler(new T.Euler(...(turn||[0,0,0]))),new T.Vector3(...r)),n3=new T.Matrix3().getNormalMatrix(m),p=new T.Vector3(),n=new T.Vector3(),P=g.attributes.position,Q=g.attributes.normal;c.set(color);
      for(let i=0;i<P.count;i++){p.fromBufferAttribute(P,i).applyMatrix4(m);n.fromBufferAttribute(Q,i).applyMatrix3(n3).normalize();
        // A little darker below, as if the light came from above only.
        const k=low+(1-low)*ease(-.9,.35,n.y);pos.push(p.x,p.y,p.z);nor.push(n.x,n.y,n.z);col.push(c.r*k,c.g*k,c.b*k);dye.push(dyed);part.push(wing)}
      const I=g.index;for(let i=0;i<(I?I.count:P.count);i++)idx.push(first+(I?I.getX(i):i));return this
    },
    done(worn=true){const g=new T.BufferGeometry(),f=(name,a,n)=>g.setAttribute(name,new T.Float32BufferAttribute(a,n));f('position',pos,3);f('normal',nor,3);f('color',col,3);if(worn){f('dye',dye,1);f('part',part,1)}g.setIndex(idx);return g}}
}
const lump=(w,h)=>new T.SphereGeometry(1,w,h),cone=(n=6)=>new T.ConeGeometry(1,1,n,1),tube=(n=8,top=1)=>new T.CylinderGeometry(top,1,1,n,1);
// A duckling, looking along +z. In winter a snowman who has just learned to hop. `far`: a third of the triangles.
function small(winter,light,far=false){
  const m=clay(),w=light?7:9,h=light?5:6,B=far?lump(7,4):lump(w,h),S=far?lump(4,3):lump(6,4),D=far?lump(4,2):S,ink=0x2b2430;
  if(!winter){
    m.add(B,0xffffff,{at:[0,.108,-.012],r:[.094,.082,.122],dyed:1}).add(S,0xffffff,{at:[0,.158,-.128],r:[.034,.032,.052],turn:[.7,0,0],dyed:1}).add(B,0xffffff,{at:[0,.222,.058],r:[.080,.076,.078],dyed:1,low:.78});
    m.add(S,0xff8a1f,{at:[0,.206,.142],r:[.040,.017,.044]});if(!far)m.add(S,0xf07414,{at:[0,.190,.132],r:[.030,.010,.032]});
    for(const s of [-1,1]){m.add(D,ink,{at:[s*.040,.240,.120],r:[.0165,.021,.0145],low:1});if(!far)m.add(S,0xffffff,{at:[s*.035,.248,.132],r:[.0055,.0055,.005],low:1});
      m.add(S,0xe9e9ee,{at:[s*.090,.118,-.018],r:[.022,.046,.078],turn:[.25,0,s*.22],dyed:1,wing:s,low:.8}).add(D,0xff8a1f,{at:[s*.042,.010,.030],r:[.030,.011,.046]})}
    m.add(cone(5),0xffffff,{at:[0,.312,.038],r:[.018,.05,.018],turn:[-.6,0,0],dyed:1});return m.done()
  }
  const snow=0xf7fbff;m.add(B,snow,{at:[0,.092,0],r:[.112,.094,.112],low:.62}).add(B,snow,{at:[0,.224,.008],r:[.082,.076,.080],low:.72});
  m.add(cone(5),0xff7f1c,{at:[0,.220,.122],r:[.019,.095,.019],turn:[PI/2,0,0]});
  // The scarf with one loose end, and a bucket or a cap in the colour of the owner: from above one sees mostly that.
  m.add(far?lump(6,3):B,0xffffff,{at:[0,.160,.004],r:[.088,.026,.088],dyed:1,low:.6}).add(S,0xffffff,{at:[.052,.120,.078],r:[.022,.055,.016],turn:[.2,0,-.25],dyed:1,wing:.6});
  m.add(tube(far?6:9,.80),0xffffff,{at:[0,.306,-.006],r:[.062,.085,.062],turn:[-.12,0,.08],dyed:1}).add(tube(far?7:9),0xffffff,{at:[0,.270,-.002],r:[.092,.016,.092],turn:[-.12,0,.08],dyed:1});
  for(const s of [-1,1]){m.add(D,ink,{at:[s*.031,.243,.080],r:[.0145,.0165,.012],low:1}).add(tube(far?3:4,.6),0x7a5236,{at:[s*.135,.135,.01],r:[.010,.12,.010],turn:[0,0,-s*1.05],wing:s*1.4})}
  if(!far)m.add(D,ink,{at:[0,.112,.108],r:[.012,.012,.010],low:1}).add(D,ink,{at:[0,.070,.110],r:[.012,.012,.010],low:1});return m.done()
}
export const BONE=0,FISH=1,CANDY=2,BERRY=3,GOLD=4,CROWN=5;
// About a hand wide: seen from high above they have to be plain at once. A shape for each sort, and a golden bone
// is a bone in another light.
function sweets(){
  const S=lump(6,5),s=lump(5,3),out=[];let m=out[BONE]=clay();
  m.add(tube(6),0xfff4dc,{at:[0,0,0],r:[.036,.20,.036],turn:[0,0,PI/2],low:.75});for(const x of [-1,1])for(const z of [-1,1])m.add(lump(6,4),0xfff4dc,{at:[x*.112,0,z*.040],r:[.052,.046,.050],low:.75});
  m=out[FISH]=clay();m.add(lump(7,5),0x35a7f0,{at:[-.02,0,0],r:[.132,.050,.076]}).add(cone(4),0x1f86d6,{at:[.140,0,0],r:[.072,.09,.030],turn:[0,0,PI/2]}).add(s,0xfff0b8,{at:[-.03,.030,0],r:[.075,.030,.040]}).add(cone(4),0x1f86d6,{at:[0,.05,0],r:[.05,.06,.012]});
  for(const z of [-1,1])m.add(s,0x23202c,{at:[-.100,.030,z*.036],r:[.014,.014,.013],low:1});
  m=out[CANDY]=clay();m.add(S,0xff5fa0,{at:[0,0,0],r:[.082,.070,.078]});for(const [x,y,w,z] of [[0,.080,.030,.076],[.045,.068,.014,.064],[-.045,.068,.014,.064]])m.add(tube(7),0xffffff,{at:[x,0,0],r:[y,w,z],turn:[0,0,PI/2],low:.85});
  for(const x of [-1,1])m.add(cone(6),0xffd05c,{at:[x*.120,0,0],r:[.066,.085,.050],turn:[0,0,x*PI/2]});
  m=out[BERRY]=clay();m.add(lump(7,5),0xf5303f,{at:[0,.020,0],r:[.094,.070,.088],low:.85}).add(new T.SphereGeometry(1,7,3,0,tau,PI/2,PI/2),0xf02a3a,{at:[0,.022,0],r:[.092,.165,.086],low:.85});
  for(let i=0;i<5;i++){const a=i/5*tau;m.add(cone(3),0x55b83a,{at:[sin(a)*.045,.088,cos(a)*.045],r:[.024,.085,.014],turn:[cos(a)*1.25,0,-sin(a)*1.25],low:.9});for(const [y,q,e] of [[.010,.090,.6],[-.055,.078,0]])m.add(new T.TetrahedronGeometry(1.35),0xffe894,{at:[sin(a+e)*q,y,cos(a+e)*q*.95],r:[.010,.015,.010],low:1})}
  m.add(tube(5),0x4f9f35,{at:[0,.115,0],r:[.010,.05,.010]});
  // The crown: a band, five points with a ball on each.
  m=out[CROWN]=clay();m.add(new T.CylinderGeometry(1,.88,1,10,1,true),0xffc52a,{at:[0,0,0],r:[.125,.075,.125],low:.85}).add(new T.CylinderGeometry(1,.88,1,10,1,true).scale(-1,1,1),0xd98f14,{at:[0,0,0],r:[.118,.075,.118],low:.85});
  for(let i=0;i<5;i++){const a=i/5*tau;m.add(cone(4),0xffc52a,{at:[sin(a)*.115,.075,cos(a)*.115],r:[.046,.095,.022],turn:[0,a,0],low:.9}).add(lump(6,4),i%2?0xff5a7d:0x5ac8ff,{at:[sin(a)*.117,.130,cos(a)*.117],r:[.019,.019,.019],low:.9})}
  return out.map(q=>q&&q.done(false))
}

// ---- One sheet for everything flat, all of it white: the colour comes with each one.
const SHADE=0,GLOW=1,RING=2,ARROW=3,RAYS=4,BADGE=5,SPARK=6,HALO=7,DIGIT=8,across=8,down=4;
function sheet(light){
  const C=light?64:128,c=document.createElement('canvas');c.width=C*across;c.height=C*down;const g=c.getContext('2d');
  const on=(n,f)=>{g.save();g.translate((n%across+.5)*C,(floor(n/across)+.5)*C);g.scale(C/100,C/100);g.beginPath();g.rect(-50,-50,100,100);g.clip();g.fillStyle=g.strokeStyle='#fff';g.lineJoin=g.lineCap='round';f();g.restore()};
  const soft=(r,stops)=>{const q=g.createRadialGradient(0,0,0,0,0,r);for(const [k,a] of stops)q.addColorStop(k,'rgba(255,255,255,'+a+')');g.fillStyle=q;g.fillRect(-50,-50,100,100)};
  on(SHADE,()=>soft(46,[[0,1],[.35,.85],[.75,.28],[1,0]]));
  on(GLOW,()=>soft(47,[[0,.95],[.45,.65],[.72,.5],[.82,.12],[1,0]]));
  on(RING,()=>{g.lineWidth=9;g.beginPath();g.arc(0,0,38,0,tau);g.stroke();g.globalAlpha=.22;g.beginPath();g.arc(0,0,36,0,tau);g.fill()});
  on(ARROW,()=>{g.beginPath();g.moveTo(0,-36);g.lineTo(34,14);g.quadraticCurveTo(0,-4,-34,14);g.closePath();g.fill();g.lineWidth=8;g.stroke()});
  on(RAYS,()=>{for(let i=0;i<12;i++){g.rotate(tau/12);g.globalAlpha=i%2?.9:.5;g.beginPath();g.moveTo(-3,-12);g.lineTo(-8,-46);g.lineTo(8,-46);g.lineTo(3,-12);g.closePath();g.fill()}g.globalCompositeOperation='destination-in';soft(47,[[0,1],[.6,.8],[1,0]])});
  on(BADGE,()=>{g.beginPath();g.arc(0,0,41,0,tau);g.fill()});
  on(SPARK,()=>{g.beginPath();for(let i=0;i<8;i++){const a=i/8*tau,r=i%2?11:44;g.lineTo(sin(a)*r,-cos(a)*r)}g.closePath();g.fill()});
  on(HALO,()=>{g.lineWidth=5;g.beginPath();g.arc(0,0,44,0,tau);g.stroke()});
  for(let i=0;i<10;i++)on(DIGIT+i,()=>{g.font='900 92px "Arial Rounded MT Bold","Arial Black",Arial,sans-serif';g.textAlign='center';g.textBaseline='alphabetic';g.fillText(String(i),0,33)});
  const map=new T.CanvasTexture(firm(c));map.colorSpace=T.NoColorSpace;map.generateMipmaps=true;map.anisotropy=4;return map
}
// `fine`: so many friends at most are drawn round, those within `close` metres of the eye (a big one from further away).
const FRIENDS=6*most+8,BITS=78,FLAT=FRIENDS+BITS+60,fine=6,close=5.2;

export function wormParts({season='summer',lightDevice=false,models={}}={}){
  const winter=season==='winter',root=new T.Group();root.name='Worm';
  const colours=dyes.map(c=>new T.Color(c)),pale=colours.map(c=>c.clone().lerp(new T.Color(0xffffff),.35)),white=new T.Color(0xffffff),dark=new T.Color(winter?0x46608f:0x2a1420),sunny=new T.Color(0xffe27a),cream=new T.Color(0xfff6dd),inky=new T.Color(0x4a2a24),gold=new T.Color(0xffc21c);
  // ---- The friends
  const cloth=new T.MeshLambertMaterial({vertexColors:true});
  cloth.onBeforeCompile=s=>{s.vertexShader='attribute float dye;attribute float part;attribute float flap;\n'+s.vertexShader
    .replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed.y+=abs(part)*flap*max(0.,abs(transformed.x)-.05)*1.5;transformed.x+=part*flap*.045;')
    .replace('#include <color_vertex>','#include <color_vertex>\n#ifdef USE_INSTANCING_COLOR\nvColor=color*mix(vec3(1.),instanceColor,dye);\n#endif')};
  const flaps=n=>new T.InstancedBufferAttribute(new Float32Array(n),1).setUsage(T.DynamicDrawUsage),plump=small(winter,lightDevice),rough=small(winter,lightDevice,true);plump.setAttribute('flap',flaps(fine));rough.setAttribute('flap',flaps(FRIENDS));
  // ---- The treats
  const sugar=new T.MeshLambertMaterial({vertexColors:true}),food=sweets();
  // ---- Everything flat
  const film=new T.MeshBasicMaterial({map:sheet(lightDevice),transparent:true,depthWrite:false,fog:false,side:T.DoubleSide,forceSinglePass:true});
  film.onBeforeCompile=s=>{s.vertexShader='attribute vec3 cell;varying float vSoft;\n'+s.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\nvMapUv=(cell.xy+vec2(uv.x,1.-uv.y))*vec2(1./'+across+'.,1./'+down+'.);vMapUv.y=1.-vMapUv.y;vSoft=cell.z;');
    s.fragmentShader='varying float vSoft;\n'+s.fragmentShader.replace('#include <map_fragment>','diffuseColor.a*=texture2D(map,vMapUv).a*vSoft;')};
  const pane=new T.PlaneGeometry(1,1),cell=new T.InstancedBufferAttribute(new Float32Array(FLAT*3),3).setUsage(T.DynamicDrawUsage);pane.setAttribute('cell',cell);
  const make=(g,m,n,name)=>{const q=new T.InstancedMesh(g,m,n);q.name=name;q.frustumCulled=false;q.instanceMatrix.setUsage(T.DynamicDrawUsage);q.instanceColor=new T.InstancedBufferAttribute(new Float32Array(n*3).fill(1),3).setUsage(T.DynamicDrawUsage);q.count=0;q.visible=false;root.add(q);return q};
  const crowd=make(rough,cloth,FRIENDS,'WormFriends'),guests=make(plump,cloth,fine,'WormNear'),bits=food.map((g,k)=>g&&make(g,sugar,k===CROWN?1:BITS,'WormTreat'+k)),solid=[crowd,guests].concat(bits.filter(Boolean)),flat=make(pane,film,FLAT,'WormFlat'),all=solid.concat(flat);flat.renderOrder=4;for(const m of solid)m.receiveShadow=true;
  // Only the bone is ever gilded: cream times this is gold.
  const gilt=new T.Color(0xffc91f),cream0=new T.Color(0xfff4dc);gilt.r/=cream0.r;gilt.g/=cream0.g;gilt.b/=cream0.b;for(const k of [FISH,CANDY,BERRY,CROWN])bits[k].instanceColor=null;
  let nb=0,nl=0,run=false;const eye=new T.Vector3();
  const M=new T.Matrix4(),Q=new T.Quaternion(),E=new T.Euler(0,0,0,'YXZ'),V=new T.Vector3(),S=new T.Vector3(),face=new T.Quaternion(),right=new T.Vector3(),up=new T.Vector3(),toEye=new T.Vector3();
  const put=(mesh,i)=>{M.toArray(mesh.instanceMatrix.array,i*16)};
  function friend(x,y,z,h,pitch,roll,sx,sy,color,f){const q=guests.count<fine&&(!run||hypot(x-eye.x,y-eye.y,z-eye.z)<close*max(1,sx))?guests:crowd,n=q.count;if(n>=FRIENDS)return;M.compose(V.set(x,y,z),Q.setFromEuler(E.set(pitch,h,roll)),S.set(sx,sy,sx));put(q,n);color.toArray(q.instanceColor.array,n*3);q.geometry.attributes.flap.array[n]=f;q.count++}
  function bit(kind,x,y,z,h,tilt,k,roll=0){if(nb>=BITS||k<=.01)return;const gold=kind===GOLD,q=bits[gold?BONE:kind],n=q.count;if(gold)k*=1.5;if(n>=(kind===CROWN?1:BITS))return;M.compose(V.set(x,y,z),Q.setFromEuler(E.set(tilt,h,roll)),S.set(k,k,k));put(q,n);if(q.instanceColor)(gold?gilt:white).toArray(q.instanceColor.array,n*3);q.count++;nb++}
  function paint(n,color,alpha){color.toArray(flat.instanceColor.array,nl*3);cell.array[nl*3]=n%across;cell.array[nl*3+1]=floor(n/across);cell.array[nl*3+2]=alpha;nl++}
  // On the ground: `h` turns it, its upper edge looks along the heading.
  function lie(n,x,z,w,l,h,color,alpha,y=.012){if(nl>=FLAT||alpha<=.01)return;M.compose(V.set(x,floorY+y,z),Q.setFromEuler(E.set(-PI/2,h+PI,0,'YXZ')),S.set(w,l,1));put(flat,nl);paint(n,color,alpha)}
  // Upright towards the lens, `dx`, `dy` metres beside the point, `d` nearer to the eye.
  function stand(n,x,y,z,dx,dy,w,color,alpha,d=0,turn=0){if(nl>=FLAT||alpha<=.01)return;V.set(x,y,z).addScaledVector(right,dx).addScaledVector(up,dy).addScaledVector(toEye,d);Q.copy(face);if(turn)Q.multiply(qz.setFromAxisAngle(zAxis,turn));M.compose(V,Q,S.set(w,w,1));put(flat,nl);paint(n,color,alpha)}
  const qz=new T.Quaternion(),zAxis=new T.Vector3(0,0,1);

  // ---- What belongs to one tail and only to the eye: how big each of them is just now, and his step.
  const looks=Array.from({length:6},()=>({k:new Float32Array(most),n:0,num:0,bump:0,crown:0,shown:0,was:false}));
  const snacks=[],home=[0,1,2,3,4,5].map(i=>({k:1,hop:0,h:-PI/2}));
  let clock=0,chug=0,hello=0,near=0,met=false,taught=0,dashes=0;
  function train(w,o,game,dt,t,own){
    const c=colours[w.i],b=w.body;if(!b)return;
    const moving=b.pace>.35;let any=0;
    for(let i=0;i<most;i++){
      const on=i<w.len;let k=o.k[i];if(!on&&!k)break;
      // A new one comes with a jump, one who is gone is gone: he flies already as something sweet.
      k=on?min(1,k+dt/.42):max(0,k-dt/.12);o.k[i]=k;if(!k)continue;any=i+1;
      let hop=0,jolt=0;for(const at of w.waves){const u=(game.clock()-at-.05*i)/.32;if(u>0&&u<1){hop=max(hop,4*u*(1-u));jolt=u}}
      const step=w.track.gone*21-i*2.2,idle=moving?0:max(0,sin(t*6.4-i*.9))**4*.6,h=w.ph[i],giggle=w.tease>0?sin(t*30+i)*.22*w.tease:0;
      const size=pop(k)*(1.03-.10*(i/most))*(winter?1:1.04),y=w.py[i]*.62,lift=(winter&&moving?.055*abs(sin(step*.5)):moving?.012*abs(sin(step)):0)+.15*hop+.05*idle+(k<1?.35*sin(PI*k)*(on?1:0):0);
      const sq=1+.16*hop*(1-2*jolt)-(winter&&moving?.09*cos(step):0)-.10*idle;
      friend(w.px[i],floorY+y+lift,w.pz[i],h+(moving?.10*sin(step):.35*sin(t*1.3+i*1.7)),w.py[i]>.05?-.25:0,(moving?.17*sin(step):0)+giggle,size/Math.sqrt(sq),size*sq,c,.25*hop+(w.py[i]>.04||k<1?.8+.5*sin(t*40+i):0)+.12*max(0,sin(t*2+i*2.3)-.8)*5*(moving?0:1));
      lie(SHADE,w.px[i],w.pz[i],.27*size,.33*size,h,dark,.42*clamp(1-(y+lift)*1.4,.25,1))
    }
    o.n=any
  }
  function head(w,o,game,dt,t,own,best){
    const b=w.body;if(!b)return;const c=colours[w.i],m=w.i===0?models.girl:w.i===1?models.dog:null,h=b.heading,safe=w.safe>0&&!w.stun?.55+.45*sin(t*16):1;
    if(w.i>3){
      // The neighbour himself: like his small ones, only big.
      const step=w.track.gone*11,go=b.pace>.35,dizzy=w.stun>0&&w.kind==='bump',s=2.15;
      friend(b.x,floorY+(go?.03*abs(sin(step)):0),b.z,h+(dizzy?.5*sin(t*9):go?.06*sin(step):0),dizzy?.18:0,go?.12*sin(step):dizzy?.14*cos(t*9):0,s,s*(dizzy?.86:1+.04*sin(t*3)),pale[w.i],go?.05:dizzy?.9:.1);
      lie(SHADE,b.x,b.z,.60,.72,h,dark,.5);
      if(dizzy)for(let i=0;i<4;i++){const a=t*5+i*tau/4;stand(SPARK,b.x+sin(a)*.27,floorY+.80+.04*sin(t*8+i),b.z+cos(a)*.27,0,0,.13,sunny,1)}
    }
    if(game.now.on&&!game.now.after){
      lie(RING,b.x,b.z,own?.96:.80,own?.96:.80,0,c,(own?.95:.6)*safe,.016);
      // Which way I am going: two arrows that run ahead of me.
      if(own&&b.pace>.2&&!w.stun)for(let i=0;i<2;i++){const u=(t*1.5+i*.5)%1,d=.62+.55*u;lie(ARROW,b.x+sin(h)*d,b.z+cos(h)*d,.30,.28,h,c,sin(PI*u),.018)}
    }
    // How many there are: a round tag over the head in his colour. It jumps with every new one.
    if(o.num!==w.len){o.bump=w.len>o.num?1:.6;o.num=w.len}o.bump=max(0,o.bump-dt*3.2);
    const y=floorY+max(0,b.y-floorY)+tall[w.i]+(w.i===0&&b.fun&&b.fun.kneel?-.32*b.fun.kneel:0),a=game.now.after,shown=a?a.film&&a.top===w?1:0:1;o.shown+=(shown-o.shown)*(1-exp(-dt*8));
    if(o.shown>.03){
      const k=(a?.30:own?.40:.34)*(1+.45*o.bump*sin(PI*o.bump))*o.shown,named=w.hero&&game.named(w.hero)?.42:0,at=.14+k*.5+named;
      stand(BADGE,b.x,y,b.z,0,at,k*1.2,white,1);stand(BADGE,b.x,y,b.z,0,at,k*1.02,c,1,.01);
      const s=String(w.len),l=s.length;for(let i=0;i<l;i++)stand(DIGIT+ +s[i],b.x,y,b.z,(i-(l-1)/2)*k*.40,at,k*(l>1?.68:.8),inky,1,.02);
      // The longest one has a crown, on the tag so that no ear goes through it.
      o.crown+=((best===w?1:0)-o.crown)*(1-exp(-dt*7));if(o.crown>.05){V.set(b.x,y,b.z).addScaledVector(up,at+k*.62+.05*abs(sin(t*3)));bit(CROWN,V.x,V.y,V.z,t*1.1,.12,(own?1.5:1.3)*pop(o.crown))}
    }
  }
  // A treat: it stands a little askew, turned to the eye, and bobs. Below it is a light spot, so that one sees it on every ground.
  const askew=[.75,.62,.62,-.95,.75];let gaze=0;
  function treat(kind,x,y,z,t,i,k,golden){bit(kind,x,floorY+.19+y+.03*sin(t*3+i),z,gaze+(kind===BERRY?.25:.55)*sin(t*1.7+i*1.3)+(i%2?.35:-.35),askew[kind],k,kind===BERRY?.12*sin(t*2.3+i):0);if(y<.6)lie(GLOW,x,z,.78*min(1,k),.78*min(1,k),0,golden?sunny:cream,winter?0:.55);if(winter)lie(SHADE,x,z,.60*min(1,k),.60*min(1,k),0,dark,.34)}
  // ---- The family at the gate: a big one and her small ones, a colour for each of us. Whoever comes is greeted.
  function family(game,walk,dt,t){
    const q=game.stop,l=walk.lead(),d=hypot(l.x-q.x+.6,l.z-q.z-.4);near+=((d<3.4?1:0)-near)*(1-exp(-dt*5));hello=max(0,hello-dt);
    if(d<3.4&&!met){met=true;hello=1}else if(d>5)met=false;
    for(let i=0;i<q.n;i++){
      const big=i===0,x=big?q.x-.95:q.x-.95+.28+i*q.gap,z=q.z+(big?0:.05*sin(i*2.6)),o=home[i],to=near>.4?Math.atan2(l.x-x,l.z-z):-PI/2+.5*sin(t*.6+i*1.9)*(sin(t*.23+i)>.2?1:0);
      o.h+=Math.atan2(sin(to-o.h),cos(to-o.h))*(1-exp(-dt*5));
      const wave=max(0,sin(t*(near>.4?7:2.2)-i*.8))**(near>.4?2:8),jump=hello>0?abs(sin(hello*PI*2.5+i*.5))*min(1,hello*2):0,s=big?2.05:1.06,y=.05*wave*near+.13*jump,sq=1+.05*sin(t*2.4+i)*(1-near)+.10*(wave-.5)*near,ground=winter?max(0,snowAt(x,z)):0;
      friend(x,floorY+ground+y*(big?1.3:1),z,o.h,0,.05*sin(t*3+i),s/Math.sqrt(sq),s*sq,(big?pale:colours)[big?5:i-1],.8*jump+.5*wave*near);lie(SHADE,x,z,.27*s,.33*s,o.h,dark,.42*clamp(1-y,.3,1),ground+.012)
    }
  }
  function flying(dt,game){
    for(let i=snacks.length;i--;){const q=snacks[i],w=game.worms[q.i],b=w&&w.body;q.t+=dt;const u=q.t/.17;if(u>=1||!b){snacks.splice(i,1);continue}bit(q.kind,q.x+(b.x+sin(b.heading)*.25-q.x)*u,floorY+.18+.28*u,q.z+(b.z+cos(b.heading)*.25-q.z)*u,q.t*9,.5,1.15*(1-.7*u))}
  }
  const hiss={x:0,y:0,z:0};
  // The family is not drawn behind one's back.
  const ahead=(c,q)=>{const m=c.matrixWorld.elements;return (q.x-m[12])*m[8]+(q.z-m[14])*m[10]<1.5};
  function update(dt,t,game,walk,camera){
    if(!game||!camera)return;
    const now=game.now,playing=now.on||!!now.after;
    if(!playing&&!(game.awake()&&game.waits()&&ahead(camera,game.stop))){if(root.visible){root.visible=false;hideAll();for(const o of looks){o.k.fill(0);o.n=0;o.shown=0}snacks.length=0}return}
    root.visible=true;run=playing;nb=nl=0;for(const m of solid)m.count=0;eye.setFromMatrixPosition(camera.matrixWorld);clock+=dt;
    face.copy(camera.quaternion);right.set(1,0,0).applyQuaternion(face);up.set(0,1,0).applyQuaternion(face);toEye.set(0,0,1).applyQuaternion(face);gaze=Math.atan2(toEye.x,toEye.z);
    if(playing){
      let best=null,second=0;for(const w of game.worms)if(w.on){if(!best||w.len>best.len){second=best?best.len:0;best=w}else second=max(second,w.len)}if(best&&(best.len<5||best.len===second))best=null;
      const mine=walk.me?walk.me():'';
      // What lies on the ground comes first, whatever stands over a head last: they are painted in this order.
      if(now.on){
        const live=now.key==='run';
        for(const s of game.slots)if(s.on&&s.t>0)treat(s.kind,s.x,0,s.z,t,s.i,1.72*pop(s.t/.5));
        for(const c of game.crumbs){const u=min(1,c.t/.5),y=.9*u*(1-u)*1.6;if(c.t>10&&sin(c.t*14)<-.2)continue;treat(c.kind,c.fx+(c.x-c.fx)*u,y,c.fz+(c.z-c.fz)*u,t+(1-u)*6,c.id%7,1.5)}
        const g=now.gold;if(g&&live){const c=colours[g.who],k=pop(g.t/.6);lie(RAYS,g.x,g.z,1.9*k,1.9*k,t*.7,sunny,.8,.014);lie(RING,g.x,g.z,1.15*k,1.15*k,0,c,.95,.02);treat(GOLD,g.x,.10+.06*abs(sin(t*4)),g.z,t*1.4,0,1.15*k,true);
          const w=game.worms[g.who],b=w.body;for(let i=0;i<3;i++){const a=t*2.2+i*tau/3;stand(SPARK,g.x+sin(a)*.42,floorY+.42+.12*sin(t*3+i),g.z+cos(a)*.42,0,0,.12+.08*abs(sin(t*5+i*2)),sunny,1)}
          // The way from him to it, in his colour.
          if(b&&w.on){const dx=g.x-b.x,dz=g.z-b.z,l=hypot(dx,dz),a=Math.atan2(dx,dz);for(let i=0;i<6;i++){const d=.9+((t*1.6+i*.5)%3);if(d<l-.6)lie(ARROW,b.x+dx/l*d,b.z+dz/l*d,.26,.24,a,c,.75,.019)}}}
      }
      for(const w of game.worms){const o=looks[w.i];if(w.on)train(w,o,game,dt,t,w.hero===mine);else if(o.n){o.k.fill(0);o.n=0;o.shown=0}}
      for(const w of game.worms)if(w.on)head(w,looks[w.i],game,dt,t,w.hero===mine&&!!now.r&&now.r.in(mine),best);
      flying(dt,game)
    }
    if(game.waits())family(game,walk,dt,t);
    flat.count=nl;for(const m of all){m.visible=m.count>0;if(!m.count)continue;m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true;const a=m.geometry.attributes;if(a.flap)a.flap.needsUpdate=true;if(a.cell)a.cell.needsUpdate=true}
    // The little engine: «чух-чух» in time with the steps, louder and with smoke in a dash.
    if(now.on&&now.key==='run'&&dt>0&&now.r.in(mineOf(walk))){const w=game.worms.find(q=>q.hero===mineOf(walk));if(w&&w.on&&w.body&&w.body.pace>.8){chug+=w.body.pace*dt;if(chug>.82){chug=0;beat=1-beat;hiss.x=w.body.x;hiss.z=w.body.z;pending=w.hurry?2:1}}}
  }
  const mineOf=walk=>walk.me?walk.me():'';let beat=0,pending=0,tools=null;
  const near2=(d,k)=>d.own?1:.42*(k||1);
  function event(what,d,k){
    const y=(d.y||0)+.35;
    switch(what){
      case 'begin':if(d.mine)k.play('worm-toot',d,.8);break;
      case 'go':if(d.mine){k.play('worm-toot',d,1);k.say('Поехали! Чух-чух!',1.6)}break;
      case 'yum':if(snacks.length<8&&d.kind<5)snacks.push({i:d.i,kind:d.kind,x:d.tx,z:d.tz,t:0});k.play('worm-yum',d,.95*near2(d,.6),{n:d.note});k.play('worm-peep',d,.5*near2(d,.5),{n:d.i});break;
      case 'gold':snacks.push({i:d.i,kind:GOLD,x:d.tx,z:d.tz,t:0});k.play('worm-gold',d,d.own?1:.5);k.burst('stars',d.x,y+.5,d.z,1.3);k.hearts(d.x,y+.4,d.z);if(d.own)k.say('Плюс четыре!',1.4);break;
      case 'gild':if(d.own){k.play('worm-gold',d,.6);k.say('Золотая косточка — тебе!',2)}break;
      case 'shy':k.play('worm-shy',d,.6);break;
      case 'bump':{k.play('worm-bonk',d,d.own?1:.55);k.play('oof',d,d.own?.7:.3);k.burst('stars',d.x,(d.y||0)+(d.who==='girl'?1.05:.55),d.z,1.35);k.burst('puffs',d.x,.08,d.z,1);if(d.n)k.play('worm-spill',d,.8*near2(d,.8));if(d.own&&taught<2){taught++;k.say(d.n?'Бум! Лови их обратно!':'Бум!',1.8)}break}
      case 'kiss':k.play('smooch',d,.7*near2(d));k.hearts(d.x,(d.y||0)+(d.who==='girl'?1.25:.65),d.z);break;
      case 'hop':k.play('worm-hop',d,.7*near2(d));break;
      case 'over':if(d.own){k.play('worm-over',d,.9,{n:d.n});k.burst('stars',d.x,.3,d.z,.8);if(d.n===1)k.say('Перепрыгнул хвост!'.replace('л ',{girl:'ла ',dog:'ла '}[d.who]||'л '),1.5)}break;
      case 'drop':k.play('worm-pop',d,.6*near2(d));k.burst('puffs',d.tx,.06,d.tz,.5);break;
      case 'tired':k.play('worm-pf',d,.8);k.say('Сначала накорми хвост!',1.5);break;
      case 'toot':k.play('worm-toot',d,1);k.burst('puffs',d.x,y+.6,d.z,.8);break;
      case 'answer':{const n=min(6,d.n);for(let i=0;i<n;i++)if(i<4)k.play('worm-peep',d,.6*near2(d,.8),{n:i+d.i});break}
      case 'hallo':hello=1.1;k.play('worm-peep',d,.6,{n:0});k.play('worm-peep',d,.6,{n:3});break;
      case 'best':k.hearts(d.x,y+.8,d.z);k.burst('stars',d.x,y+.9,d.z,1.5);k.play('worm-toot',d,.8);break;
      case 'join':k.burst('puffs',d.x,.1,d.z,1.2);break;
      case 'bye':k.play('worm-peep',d,.35,{n:d.i});k.burst('puffs',d.x,.1,d.z,.45);break
    }
    tools=k
  }
  function clear(){for(const o of looks){o.k.fill(0);o.n=0;o.shown=0}snacks.length=0;hideAll()}
  function hideAll(){for(const m of all){m.visible=false;m.count=0}}
  return {root,event,clear,
    update(...v){update(...v);if(pending&&tools){tools.play('worm-chug',hiss,pending>1?.34:.17,{n:beat+(pending>1?2:0)});if(pending>1&&++dashes%2)tools.burst('puffs',hiss.x,.12,hiss.z,.55)}pending=0},
    dispose(){clear();for(const m of all){m.geometry.dispose();m.material.dispose();m.dispose()}film.map.dispose()},
    // For the measuring tape of the tests.
    cost:()=>({draws:all.filter(m=>m.visible).length,triangles:all.reduce((n,m)=>n+(m.visible?m.count*m.geometry.index.count/3:0),0),near:plump.index.count/3,friend:rough.index.count/3,treats:food.map(g=>g?g.index.count/3:0)})}
}

// ---- Pictures, drawn like those in antic-icons.js
const ink='#5f3a30',icon=(id,b)=>`<symbol id="${id}-icon" viewBox="0 0 64 64"><g stroke="${ink}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">${b}</g></symbol>`;
const shape=(d,fill,more='')=>`<path fill="${fill}" d="${d}" ${more}/>`,line=(d,w,c=ink)=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}"/>`;
// A duckling who runs to the right, its feet at 0,0.
const duck=(x,y,s,c,more='')=>`<g transform="translate(${x} ${y}) scale(${s})">`+line('M-4-3-6 3H-1M5-3 4 3H9',3.4,'#f08a1c')+shape('M-17-19C-21-20-22-15-19-9-15 0-4 2 5 0 14-2 16-10 12-16 8-20-10-13-17-19Z',c)+`<circle cx="9" cy="-23" r="10" fill="${c}"/>`+shape('M17-26 28-23Q28-19 18-18Z','#ff9a2b','stroke-width="2.600"')+`<circle cx="12.500" cy="-25.500" r="2.300" fill="${ink}" stroke="none"/>`+shape('M-9-11Q-1-15 5-10-1-4-9-11Z','#ffffff88','stroke-width="2.200"')+more+'</g>';
const puff=(x,y,r)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" stroke-width="2.600"/>`;
const crown=shape('M14 30 11 11 22 20 32 6 42 20 53 11 50 30Z','#ffcf3f')+'<circle cx="11" cy="10" r="3.500" fill="#ff6b8b" stroke-width="2"/><circle cx="32" cy="6" r="3.500" fill="#5ac8ff" stroke-width="2"/><circle cx="53" cy="10" r="3.500" fill="#ff6b8b" stroke-width="2"/>';
export const wormIcons=
  // Three of them one behind the other, and the first one puffs like an engine.
  icon('worm',puff(29,10,4.500)+puff(20,6,3.200)+duck(11,51,.62,'#ffa94a')+duck(25,54,.76,'#7fc9ff')+duck(43,57,1.02,'#ff9cc6'))+
  icon('worm-run',line('M3 22H17M2 33H13M4 44H16',4,'#35b8cc')+`<g transform="rotate(9 36 40)">`+duck(37,56,1.22,'#ff9cc6')+'</g>'+puff(12,56,5)+puff(21,60,3.500))+
  icon('worm-hop',line('M8 46Q28-8 54 32',3.400,'#35b8cc')+duck(30,29,.86,'#ff9cc6')+duck(14,60,.58,'#8fd14f')+duck(32,60,.58,'#8fd14f')+duck(50,60,.58,'#8fd14f'))+
  // A whistle with a cloud of steam.
  icon('worm-toot',puff(45,14,8)+puff(55,22,5)+puff(35,10,5)+shape('M8 34H40V26H50V34H56V44H42Q40 58 25 58 8 57 8 42Z','#ffc62e')+`<circle cx="25" cy="44" r="6.500" fill="#fff5dc"/>`+line('M12 26 6 18M20 24 18 15M29 24 31 17',3.400,'#35b8cc'))+
  icon('worm-crown',crown+duck(28,60,1.02,'#ff9cc6'))+
  icon('worm-candy',shape('M17 26 4 16 6 34 4 50 17 40ZM47 26 60 16 58 34 60 50 47 40Z','#ffd05c')+`<circle cx="32" cy="33" r="17" fill="#ff7fb2"/>`+line('M22 22Q32 30 26 48M34 17Q44 28 38 48',4.500,'#fff')+`<circle cx="32" cy="33" r="17" fill="none"/>`)+
  icon('worm-gift',shape('M10 30H54V56Q54 59 51 59H13Q10 59 10 56Z','#7fc9ff')+shape('M6 20H58V31H6Z','#58b0ee')+shape('M27 20H37V59H27Z','#ff7fb2')+shape('M32 20C18 20 14 6 23 6 30 6 32 14 32 20 32 14 34 6 41 6 50 6 46 20 32 20Z','#ff7fb2'));

// ---- Sounds, cooked in the kitchen of yard-sounds.js. {n} of the yum climbs a ladder that always sounds sweet.
export const wormGaps={'worm-toot':.6,'worm-chug':.12,'worm-yum':.05,'worm-peep':.09,'worm-gold':.8,'worm-shy':.9,'worm-bonk':.25,'worm-spill':.3,'worm-hop':.15,'worm-over':.3,'worm-pop':.12,'worm-pf':.5};
const ladder=[523,587,659,784,880,1047,1175,1319,1568,1760];
export const wormRecipes=({tone,puff,throat,spring,chime})=>({
  // «Ту-ту-у!» Two pipes of a toy engine and the steam in them.
  'worm-toot'(t,g){for(const [d,l,v] of [[0,.16,.8],[.24,.46,1]]){for(const [hz,k] of [[466,1],[587,.8],[698,.45]])tone(t+d,hz*.985,l,.085*k*v*g,{to:hz,type:'triangle',attack:.03});puff(t+d,2300,l*.9,.05*v*g,{to:1700,q:.7,attack:.03})}},
  // {n} 0 and 1 are the two strokes, from 2 on in a hurry.
  'worm-chug'(t,g,{n}){const f=n>1,hz=n%2?520:690;puff(t,hz*(f?1.35:1),f?.09:.12,(n%2?.42:.60)*g,{to:hz*.55,q:.8,attack:.008});tone(t,n%2?98:118,.07,.20*g,{to:70,attack:.006})},
  'worm-yum'(t,g,{n=0}){const k=ladder[min(9,n)];puff(t,1500,.05,.16*g,{to:700,q:1.2,attack:.004});tone(t+.02,k*.5,.10,.10*g,{to:k,type:'triangle',attack:.008});chime(t+.05,k,.30,.13*g)},
  // «Пи!» Every tail has a pitch of its own.
  'worm-peep'(t,g,{n=0}){const a=1750+(n*53%7)*130;tone(t+.12,a,.07,.10*g,{to:a*1.28,attack:.014});tone(t+.21,a*1.12,.05,.06*g,{to:a*1.32,attack:.012})},
  'worm-gold'(t,g){[659,784,988,1319,1568].forEach((k,i)=>chime(t+i*.07,k,.6,.085*g));tone(t+.28,1319,.5,.04*g,{type:'triangle',attack:.03,trill:7})},
  // «Не-а», very politely.
  'worm-shy'(t,g){tone(t,620,.10,.10*g,{to:520,attack:.02,type:'triangle'});tone(t+.14,470,.15,.10*g,{to:410,attack:.02,type:'triangle'})},
  'worm-bonk'(t,g){tone(t,210,.16,.34*g,{to:92,attack:.005});puff(t,820,.07,.26*g,{to:300,attack:.004});spring(t+.03,250,520,.55,.13*g)},
  // They all tumble apart.
  'worm-spill'(t,g){for(let i=0;i<6;i++){const k=1568*Math.pow(.86,i);tone(t+.06+i*.055,k,.08,.075*g,{to:k*.8,attack:.008});puff(t+.08+i*.055,1200-90*i,.04,.06*g,{attack:.004})}},
  'worm-hop'(t,g){tone(t,300,.17,.16*g,{to:660,attack:.015,type:'triangle'});puff(t,700,.12,.08*g,{to:1500,attack:.03})},
  'worm-over'(t,g,{n=1}){const k=[0,1,1.122,1.26,1.335][min(4,n)]||1.335;[784,988,1175].forEach((a,i)=>chime(t+i*.06,a*k,.34,.09*g))},
  'worm-pop'(t,g){tone(t,520,.06,.14*g,{to:240,attack:.004});puff(t,900,.05,.09*g,{to:500,attack:.004})},
  // Out of breath.
  'worm-pf'(t,g){puff(t,1100,.24,.22*g,{to:420,q:.6,attack:.03});tone(t+.03,240,.2,.07*g,{to:150,attack:.03,type:'triangle'})}
});
