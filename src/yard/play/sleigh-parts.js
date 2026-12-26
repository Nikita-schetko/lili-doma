import * as T from 'three';
import {sculpt} from '../items.js';
import {floorY} from '../layout.js';
import {DECK,HALF,bankOf,humps,heaps} from './sleigh-run.js';
import {pitch} from './sleigh-films.js';
import {icons,gaps,recipes} from './sleigh-art.js';
import {wayParts} from './sleigh-way-parts.js';
import {heightAt,gradeAt,raise} from '../terrain.js';

// What one sees and hears of «Санки», see sleigh.js: the wooden sledge, the ropes and the harness with
// the bells, the tracks of the runners, the humps and heaps on the way and the snow that flies. At rest
// it is the sledge and what lies round it; far away nothing of it is drawn.
export const sleighIcons=icons,sleighGaps=gaps,sleighRecipes=recipes;
const {PI,sin,cos,abs,min,max,hypot,exp,pow,atan2,random}=Math,tau=PI*2;
const clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x,mix=(a,b,k)=>a+(b-a)*k,smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
const V=(x,y,z)=>new T.Vector3(x,y,z),rgb=c=>new T.Color(c);

// ---- The sledge. +Z is its nose, the runners stand on 0.
const paints=[0xe8503f,0xffc63d,0xfdf3df,0xffc63d,0xe8503f],honey=0xdc9f58,iron=0x8fa1b8;
function sledge(){
  const m=sculpt(),grain=k=>(p,n,c)=>c.offsetHSL(0,0,.028*sin(p.z*k+p.x*31)-.02*(n.y<-.4?1:0));
  const box=(c,x,y,z,w,h,d,rx=0,paint)=>m.add(new T.BoxGeometry(w,h,d).rotateX(rx).translate(x,y,z),c,paint||grain(46),.20);
  const rod=(c,a,b,r,n=6)=>{const d=V(0,0,0).subVectors(b,a),g=new T.CylinderGeometry(r,r,d.length(),n,1).translate(0,d.length()/2,0);g.applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0,1,0),d.normalize())).translate(a.x,a.y,a.z);m.add(g,c,null,.22)};
  // Two runners, bent up before the nose like the toes of a slipper.
  for(const s of [-1,1]){
    const x=s*HALF,way=[[-.70,.060],[-.60,.022],[.40,.020],[.58,.035],[.71,.095],[.785,.185],[.775,.275],[.715,.305],[.665,.275]].map(([z,y])=>V(x,y,z)),curve=new T.CatmullRomCurve3(way,false,'centripetal');
    m.add(new T.TubeGeometry(curve,22,.019,5,false),honey,(p,n,c)=>{if(n.y<-.35&&p.y<.09)c.set(iron);else c.offsetHSL(0,0,.03*sin(p.z*37))},.2);
    for(const z of [-.42,.06,.44]){rod(0xc98645,V(x,.02,z),V(x*.93,DECK-.03,z),.016);if(z>-.4)rod(0xc98645,V(x,.05,z-.15),V(x*.93,DECK-.05,z-.02),.009,5)}
  }
  for(const z of [-.42,.06,.44])box(0xc98645,0,DECK-.030,z,.42,.028,.046);
  rod(honey,V(-HALF-.01,.292,.735),V(HALF+.01,.292,.735),.017);
  // Five boards, each in its own colour, their ends a little worn.
  paints.forEach((c,i)=>box(c,(i-2)*.092,DECK-.008,.075-.012*abs(i-2),.083,.020,1.12-.035*abs(i-2),0,(p,n,q)=>{q.offsetHSL(0,-.02,.03*sin(p.z*23+i*2));if(abs(p.z-.075)>.5)q.lerp(rgb(honey),.5)}));
  // The back rest with a heart on it, and a rail for whoever hangs on behind.
  for(const s of [-1,1])rod(honey,V(s*.185,DECK-.03,-.455),V(s*.195,DECK+.36,-.53),.016);
  box(0xe8503f,0,DECK+.27,-.512,.36,.115,.020,-.19);box(0xffc63d,0,DECK+.135,-.485,.36,.055,.018,-.19);
  rod(honey,V(-.215,DECK+.36,-.53),V(.215,DECK+.36,-.53),.018);
  const heart=new T.Shape();heart.moveTo(0,-.036);heart.bezierCurveTo(-.052,-.004,-.036,.040,0,.018);heart.bezierCurveTo(.036,.040,.052,-.004,0,-.036);
  for(const s of [0,PI]){const g=new T.ShapeGeometry(heart,5).rotateY(s).translate(0,0,s?-.0125:.0125).rotateX(-.19).translate(0,DECK+.27,-.512);m.add(g,0xfff3dc,null,0)}
  // A quilted cushion, teal with cream stripes, and a tassel at each corner.
  m.add(new T.SphereGeometry(1,14,8).scale(.195,.034,.175).translate(0,DECK+.020,-.19),0x2fa9a4,(p,n,c)=>{if(sin(p.x*48)>.62)c.set(0xfff0d8);c.offsetHSL(0,0,-.05*(1-n.y))},.2);
  for(const x of [-1,1])for(const z of [-1,1])m.add(new T.SphereGeometry(.018,5,4).translate(x*.150,DECK+.016,-.19+z*.135),0xffc63d,null,.2);
  return m.merge()
}
// ---- The harness: a red breast strap and a girth, both sewn with little round bells. In the space of
// her spine, like the collar.
function harness(){
  const m=sculpt(),strap=(list,closed,r=.0125)=>m.add(new T.TubeGeometry(new T.CatmullRomCurve3(list.map(p=>V(...p)),closed),closed?26:20,r,4,closed).scale(1,1,1),0xe23b3b,(p,n,c)=>c.offsetHSL(0,0,.05*sin(p.x*70+p.y*50)),.25);
  const jingle=(x,y,z,r=.017)=>{m.add(new T.SphereGeometry(r,7,5).translate(x,y,z),0xffcb3d,(p,n,c)=>{if(p.y<y-r*.25&&p.y>y-r*.55)c.set(0x8d5a1c)},.32)};
  const ring=[];for(let i=0;i<12;i++){const a=i/12*tau;ring.push([.124*sin(a),-.012+.134*cos(a),.085+.012*cos(a)])}strap(ring,true);
  strap([[-.124,-.02,.085],[-.118,-.030,.16],[-.085,-.040,.235],[0,-.046,.276],[.085,-.040,.235],[.118,-.030,.16],[.124,-.02,.085]],false,.0135);
  strap([[-.085,.075,.09],[0,.128,.16],[.085,.075,.09]],false,.009);
  for(const a of [-1.15,-.62,0,.62,1.15])jingle(.133*sin(a),-.016+.143*cos(a),.087+.012*cos(a),.018);
  for(const [x,z] of [[-.072,.258],[0,.292],[.072,.258]])jingle(x,-.064,z,.017);
  // A plume of red wool on her back: one sees her from afar.
  m.add(new T.SphereGeometry(.030,8,6).translate(0,.150,.095),0xffc63d,null,.3);
  return m.merge()
}
// ---- A heap of soft snow; the humps are the same one, long and flat.
function mound(){
  const g=new T.SphereGeometry(1,16,5,0,tau,0,PI/2),p=g.attributes.position,v=V(0,0,0);
  for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);const k=1+.05*sin(v.x*5+v.z*3)+.04*sin(v.z*7-v.x*2),y=v.y;p.setXYZ(i,v.x*k,y*y*(1.6-.6*y)*(1+.05*sin(v.x*9)),v.z*k)}
  g.computeVertexNormals();const n=g.attributes.normal,c=new Float32Array(p.count*3),q=rgb(0xffffff);
  for(let i=0;i<p.count;i++){const y=p.getY(i);q.set(0xffffff).lerp(rgb(0xbfd6f2),clamp((1-n.getY(i))*.75+(y<.1?.25:0)));c[i*3]=q.r;c[i*3+1]=q.g;c[i*3+2]=q.b}
  g.setAttribute('color',new T.BufferAttribute(c,3));g.deleteAttribute('uv');return g
}
// The humps to jump over: a smooth ramp and two little flags beside it, so that one sees them from afar.
function ramps(){
  const m=sculpt();
  for(const q of humps){
    const c=cos(q.h),n=sin(q.h),at=(x,z)=>[q.x+c*x+n*z,q.z-n*x+c*z],g=new T.PlaneGeometry(1.8,2.3,18,9).rotateX(-PI/2),p=g.attributes.position,run=[];
    for(let i=0;i<p.count;i++){
      // A round heap that somebody has patted flat, with the ruts of all who have jumped here before.
      let x=p.getX(i),z=p.getZ(i);const a=atan2(z,x),edge=1+.05*sin(a*5+q.x)+.04*sin(a*3+q.z),r=pow(pow(abs(x)/.9,2.6)+pow(abs(z)/1.15,2.6),1/2.6);if(r>1){x/=r;z/=r}x*=edge;z*=edge;
      const l=min(1,r),rut=abs(abs(x)-.2)<.045?1:0,y=(q.big?.40:.22)*pow(1-l*l,1.25)-.018*rut*(1-l),[X,Z]=at(x,z);run.push(rut*(l<.97?1:0));p.setXYZ(i,X,y-.010+heightAt(X,Z),Z)
    }
    g.computeVertexNormals();let i=0;m.add(g,0xffffff,(v,k,o)=>{o.lerp(rgb(0x9fc0ea),clamp((1-k.y)*3+(v.y-heightAt(v.x,v.z)<.02?.30:0)+.40*run[i]));i++},.10);
    for(const s of [-1,1]){
      const [X,Z]=at(s*1.02,0),H=heightAt(X,Z),u=new T.CylinderGeometry(.013,.016,.80,5).translate(X,.40+H,Z);m.add(u,0xfff3dc,null,.2);
      const f=new T.BufferGeometry(),a=at(s*1.02,.30);f.setAttribute('position',new T.Float32BufferAttribute([X,.79+H,Z,X,.55+H,Z,a[0],.67+H,a[1],X,.79+H,Z,a[0],.67+H,a[1],X,.55+H,Z],3));f.setAttribute('normal',new T.Float32BufferAttribute([].concat(...new Array(6).fill([0,.6,0])),3));f.setIndex([0,1,2,3,4,5]);m.add(f,s>0?0xe8503f:0xffc63d,null,0)
    }
  }
  return m.merge()
}
const flake=()=>{const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),q=g.createRadialGradient(32,32,0,32,32,32);q.addColorStop(0,'rgba(255,255,255,1)');q.addColorStop(.35,'rgba(255,255,255,.92)');q.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=q;g.fillRect(0,0,64,64);const map=new T.CanvasTexture(c);map.generateMipmaps=false;map.minFilter=T.LinearFilter;return map};

// The print of a snow angel, flat on the ground: her boots at 0, her head behind them.
function angel(){
  const p=[],fan=(x,z,rx,rz,a,b,n)=>{for(let i=0;i<n;i++){const u=a+(b-a)*i/n,v=a+(b-a)*(i+1)/n;p.push(x,0,z,x+Math.sin(u)*rx,0,z+Math.cos(u)*rz,x+Math.sin(v)*rx,0,z+Math.cos(v)*rz)}};
  fan(0,-.76,.15,.24,0,2*Math.PI,16);fan(0,-1.26,.13,.15,0,2*Math.PI,14);
  fan(.10,-.94,.42,.42,.35,2.1,8);fan(-.10,-.94,.42,.42,-2.1,-.35,8);fan(.05,-.62,.62,.62,.02,.33,4);fan(-.05,-.62,.62,.62,-.33,-.02,4);
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(p),3));g.computeVertexNormals();return g
}
export function sleighParts({season,lightDevice,models}){
  if(season!=='winter')return {};
  const root=new T.Group();root.name='Sleigh';
  const matt=new T.MeshLambertMaterial({vertexColors:true}),body=new T.Mesh(sledge(),matt);body.name='SleighBody';body.receiveShadow=true;body.rotation.order='YXZ';root.add(body);
  const belt=new T.Mesh(harness(),matt);belt.name='SleighHarness';belt.visible=false;
  const lane=wayParts();root.add(lane.root);
  // ---- Ropes: two traces from her breast to the runners, two reins to the hands.
  const N=10,ROPES=4,SIDES=3,rp=new Float32Array(ROPES*(N+1)*SIDES*3),rn=new Float32Array(rp.length),rc=new Float32Array(rp.length),ri=[];
  for(let k=0;k<ROPES;k++){const c=rgb(k<2?0xb5743c:0xe23b3b);for(let i=0;i<=N;i++)for(let j=0;j<SIDES;j++){const o=(k*(N+1)+i)*SIDES+j;rc[o*3]=c.r;rc[o*3+1]=c.g;rc[o*3+2]=c.b;if(i<N){const a=o,b=(k*(N+1)+i)*SIDES+(j+1)%SIDES;ri.push(a,b,a+SIDES,b,b+SIDES,a+SIDES)}}}
  const rg=new T.BufferGeometry(),rP=new T.BufferAttribute(rp,3).setUsage(T.DynamicDrawUsage),rN=new T.BufferAttribute(rn,3).setUsage(T.DynamicDrawUsage);rg.setAttribute('position',rP);rg.setAttribute('normal',rN);rg.setAttribute('color',new T.BufferAttribute(rc,3));rg.setIndex(ri);
  const ropes=new T.Mesh(rg,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));ropes.name='SleighRopes';ropes.frustumCulled=false;root.add(ropes);
  const pts=[];for(let i=0;i<=N;i++)pts.push([0,0,0]);
  function thread(k,R){
    for(let i=0;i<=N;i++){
      const q=pts[i],a=pts[max(0,i-1)],b=pts[min(N,i+1)],tx=b[0]-a[0],tz=b[2]-a[2],l=hypot(tx,tz)||1,nx=tz/l,nz=-tx/l;
      for(let j=0;j<SIDES;j++){const A=j/SIDES*tau,c=cos(A),u=sin(A),m=((k*(N+1)+i)*SIDES+j)*3;rp[m]=q[0]+nx*c*R;rp[m+1]=q[1]+u*R;rp[m+2]=q[2]+nz*c*R;rn[m]=nx*c;rn[m+1]=u;rn[m+2]=nz*c}
    }
  }
  // ---- On the ground: its shade and the tracks of the two runners. One transparent sheet.
  const LEN=lightDevice?70:120,RIM=18,tv=RIM*2+1,tracks=2*LEN*3,gp=new Float32Array((tv+tracks)*3),gc=new Float32Array((tv+tracks)*4),gi=[];
  for(let i=0;i<RIM;i++){const a=1+i,b=1+(i+1)%RIM;gi.push(0,b,a,a,b,a+RIM,b,b+RIM,a+RIM)}
  for(let i=0;i<tv;i++){gc[i*4]=.20;gc[i*4+1]=.27;gc[i*4+2]=.42;gc[i*4+3]=i===0?.34:i<=RIM?.27:0}
  const fixed=gi.length;for(let s=0;s<2;s++)for(let i=0;i<LEN;i++){const j=(i+1)%LEN,a=tv+(s*LEN+i)*3,b=tv+(s*LEN+j)*3;for(const o of [0,1])gi.push(a+o,a+o+1,b+o,a+o+1,b+o+1,b+o)}
  const gg=new T.BufferGeometry(),gP=new T.BufferAttribute(gp,3).setUsage(T.DynamicDrawUsage),gC=new T.BufferAttribute(gc,4).setUsage(T.DynamicDrawUsage);gg.setAttribute('position',gP);gg.setAttribute('color',gC);gg.setIndex(gi);
  const sheet=new T.Mesh(gg,new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));sheet.name='SleighGround';sheet.frustumCulled=false;sheet.renderOrder=1;root.add(sheet);
  // Every 16 cm a new pair of marks. `age` lets them go after a while, the oldest place is used again.
  const marks=[];for(let i=0;i<LEN;i++)marks.push({x:0,y:0,z:0,h:0,k:0,cut:true,age:99});let head=0,tail=0,lx=1e9,lz=1e9,fading=0;
  function mark(x,z,h,k,cut){const q=marks[head];q.x=x;q.z=z;q.y=heightAt(x,z);q.y+=q.y?.02:0;q.h=h;q.k=k;q.cut=cut;q.age=0;head=(head+1)%LEN;tail=min(LEN-1,tail+1);marks[head].cut=true;marks[head].k=0}
  function lay(i){
    const q=marks[i],c=cos(q.h),n=sin(q.h),a=q.k*clamp((44-q.age)/16)*(q.cut?0:1);
    for(let s=0;s<2;s++){const X=q.x+c*(s?1:-1)*HALF,Z=q.z-n*(s?1:-1)*HALF;for(let j=0;j<3;j++){const o=tv+(s*LEN+i)*3+j,w=(j-1)*.030;gp[o*3]=X+c*w;gp[o*3+1]=q.y+floorY+.010;gp[o*3+2]=Z-n*w;gc[o*4]=.60;gc[o*4+1]=.70;gc[o*4+2]=.86;gc[o*4+3]=j===1?.80*a:0}}
  }
  // ---- The snow heaps and the humps, one mesh for all, drawn only while somebody drives.
  const jumps=new T.Mesh(ramps(),matt);jumps.name='SleighHumps';jumps.visible=false;jumps.receiveShadow=true;root.add(jumps);
  const all=heaps.length+1,hills=new T.InstancedMesh(mound(),new T.MeshLambertMaterial({vertexColors:true}),all);hills.name='SleighHills';hills.visible=false;hills.frustumCulled=false;hills.receiveShadow=true;root.add(hills);
  const m4=new T.Matrix4(),q4=new T.Quaternion(),up=V(0,1,0),v3=V(0,0,0),s3=V(1,1,1),grown=new Float32Array(all);
  const hill=(i,x,z,h,a,b,y)=>{const k=y<.012?1e-4:min(1,.45+y*3);m4.compose(v3.set(x,floorY-.012+heightAt(x,z),z),q4.setFromAxisAngle(up,h),s3.set(a*k,max(1e-4,y),b*k));hills.setMatrixAt(i,m4)};
  // ---- Flying snow: soft points, the bigger ones like steam.
  const M=lightDevice?90:170,fp=new Float32Array(M*3),fc=new Float32Array(M*4),bits=[];for(let i=0;i<M;i++){bits.push({on:false,x:0,y:0,z:0,vx:0,vy:0,vz:0,age:0,life:1,a:1});fp[i*3+1]=-9}
  const fg=new T.BufferGeometry(),fP=new T.BufferAttribute(fp,3).setUsage(T.DynamicDrawUsage),fC=new T.BufferAttribute(fc,4).setUsage(T.DynamicDrawUsage);fg.setAttribute('position',fP);fg.setAttribute('color',fC);
  const map=flake(),spray=new T.Points(fg,new T.PointsMaterial({map,vertexColors:true,transparent:true,depthWrite:false,size:.115,sizeAttenuation:true}));spray.name='SleighSpray';spray.frustumCulled=false;spray.visible=false;spray.renderOrder=3;root.add(spray);
  let next=0,flying=0;
  function toss(x,y,z,vx,vy,vz,life=.7,a=.95){const b=bits[next];next=(next+1)%M;b.on=true;b.x=x;b.y=y+heightAt(x,z);b.z=z;b.vx=vx;b.vy=vy;b.vz=vz;b.age=0;b.life=life*(.7+.6*random());b.a=a;flying=max(flying,b.life+.05)}
  function crown(n,x,y,z,out,high,vx=0,vz=0){for(let i=0;i<n;i++){const a=(i+random())/n*tau,v=out*(.4+.8*random());toss(x+cos(a)*.12,y+.05*random(),z+sin(a)*.12,cos(a)*v+vx,high*(.4+.8*random()),sin(a)*v+vz,.75)}}
  function drift(dt){
    if(!(flying>0)){if(spray.visible)spray.visible=false;return}
    flying-=dt;spray.visible=true;const d=exp(-dt*1.3);
    for(let i=0;i<M;i++){const b=bits[i];if(b.on){b.age+=dt;b.vx*=d;b.vz*=d;b.vy-=5.2*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.z+=b.vz*dt;const low=.03+heightAt(b.x,b.z);if(b.y<low){b.y=low;b.vx*=.4;b.vz*=.4;b.vy=0}if(b.age>=b.life){b.on=false;b.y=-9}}fp[i*3]=b.x;fp[i*3+1]=b.y;fp[i*3+2]=b.z;fc[i*4]=fc[i*4+1]=1;fc[i*4+2]=1;fc[i*4+3]=b.on?b.a*(1-(b.age/b.life)*(b.age/b.life)):0}
    fP.needsUpdate=fC.needsUpdate=true
  }

  // ---- What the angel leaves: her body, two wings, a skirt. It stays till the ride is over.
  let print=null,printed=null;
  function imprint(run,walk){
    const tip=run.tip;if(tip&&tip.wings>0&&printed!==tip){
      printed=tip;if(!print){print=new T.Mesh(angel(),new T.MeshBasicMaterial({color:'#8fa6d2',transparent:true,opacity:.42,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}));print.name='SleighAngel';root.add(print)}
      const g=walk.girl;print.position.set(g.x,floorY+.008+heightAt(g.x,g.z),g.z);print.rotation.y=g.heading
    }
    if(print)print.visible=run.on&&!!printed
  }

  // ---- Every frame
  const at=V(0,0,0),nose=[V(0,0,0),V(0,0,0)],hand=V(0,0,0);let eye={x:0,z:0},ran=false,worn=null,due=0,still='';
  const roll=(x,y,o)=>{const b=o.b,s=b>0?-1:1,a=abs(b),c=cos(o.h),n=sin(o.h),X=x*cos(b)-y*sin(b)+s*HALF*(1-cos(a));o.out.set(o.x+c*X+n*o.z,o.y+y*cos(b)+x*sin(b)+HALF*sin(a),o.zz-n*X+c*o.z);return o.out};
  function strand(k,A,B,sag,ground,R=.011){for(let i=0;i<=N;i++){const u=i/N,q=pts[i];q[0]=mix(A.x,B.x,u);q[2]=mix(A.z,B.z,u);q[1]=max(ground+(hang.h?heightAt(q[0],q[2]):0),mix(A.y,B.y,u)-4*sag*u*(1-u))}thread(k,R)}
  // The hill under the sledge: whatever hangs on it goes up with it, see raise() in terrain.js.
  const hang={h:0,x:0,z:0,X:0,Z:0},high=v=>{v.y+=hang.h+hang.x*(v.x-hang.X)+hang.z*(v.z-hang.Z);return v};
  const from={x:0,y:0,zz:0,z:0,h:0,b:0,out:at},A=V(0,0,0),B=V(0,0,0);
  const rests=[0,0,0,0,0,0];
  function update(dt,t,game,walk,camera){
    if(!game||!walk)return;const run=game.run,S=run.team;lane.update(dt,t,game,walk,camera?camera.position:S);
    const far=camera?hypot(camera.position.x-S.x,camera.position.z-S.z):0,near=far<38;root.visible=near||run.on||flying>0||!!run.sign;if(!root.visible)return;
    body.visible=near;ropes.visible=far<20;sheet.visible=far<26||run.on;eye=camera?camera.position:S;
    // At rest all of it lies in one place, and there it is looked for. Under way the tracks are everywhere.
    const calm=!run.on;if(calm){const g=heightAt(S.x,S.z);rests.splice(0,6,S.x-1.7,S.x+1.7,g-.5,g+1,S.z-1.7,S.z+1.7)}ropes.userData.spots=calm?rests:null;sheet.userData.spots=calm&&!tail?rests:null;
    // The sledge itself: over on one runner it turns about that one.
    const tip=run.tip,b=tip?tip.over||0:bankOf(S),s=b>0?-1:1,a=abs(b),c=cos(S.h),n=sin(S.h),x=s*HALF*(1-cos(a)),jolt=S.jolt||0;
    body.position.set(S.x+c*x,S.y+floorY-.006+HALF*sin(a)-.012*jolt*sin(t*46),S.z-n*x);body.rotation.set(pitch(S)+.012*jolt*sin(t*39),S.h,b);raise(body,1);
    {const g=gradeAt(S.x,S.z);hang.h=heightAt(S.x,S.z);hang.x=g.x;hang.z=g.z;hang.X=S.x;hang.Z=S.z}
    // The shade stays on the ground, it gets smaller and paler as the sledge goes up.
    {const k=1/(1+S.y*1.5),w=.36+.12*min(1,a),l=.86;gp[0]=S.x+c*x*2;gp[1]=floorY+.013+heightAt(gp[0],S.z-n*x*2);gp[2]=S.z-n*x*2;for(let i=0;i<RIM;i++){const q=i/RIM*tau,X=sin(q)*w+x*2,Z=cos(q)*l+.03;for(const [o,f] of [[0,.55],[RIM,1.06]]){const m=1+i+o;gp[m*3]=S.x+c*X*f+n*Z*f;gp[m*3+2]=S.z-n*X*f+c*Z*f;gp[m*3+1]=floorY+.013+(hang.h?heightAt(gp[m*3],gp[m*3+2])+.02:0);}}for(let i=0;i<=RIM;i++)gc[i*4+3]=(i?.27:.34)*k}
    if(dt>0){
      // Tracks, only where the runners touch the snow.
      const v=hypot(S.ux,S.uz),d=hypot(S.x-lx,S.z-lz),air=S.y>.02||!!tip;
      if(run.on&&v>.12&&d>.16){const jump=d>1.2;if(!air){mark(S.x-n*.25,S.z-c*.25,S.h,jump?0:1,false);const i=(head+LEN-1)%LEN;if(jump||ran)marks[i].cut=true;ran=false}else ran=true;lx=S.x;lz=S.z}
      fading-=dt;for(const q of marks)q.age+=dt;if(tail)for(let i=0;i<LEN;i++)lay(i);
      // Snow from under the runners. In a bend the outer one throws up a whole fan of it.
      if(run.on&&!air&&v>1.4){const side=S.side,wild=clamp(abs(side)/1.6),fast=clamp((v-1.2)/4);due+=dt*(lightDevice?.5:1)*(16*fast+110*wild*fast);while(due>1){due--;const q=random()<.5+.5*wild?(side>0?1:-1):(side>0?-1:1),z=-.45+random()*1.0,ox=c*q*HALF+n*z,oz=-n*q*HALF+c*z,p=.5+2.2*wild*random();toss(S.x+ox,.05,S.z+oz,S.ux*.35+c*q*p,.6+1.9*wild*random()+.5*random(),S.uz*.35-n*q*p,.5+.35*wild,.9)}}else due=0
    }
    gP.needsUpdate=gC.needsUpdate=true;gg.setDrawRange(0,tail?gi.length:fixed);
    harnessed(run,walk,t);land2(run,dt);imprint(run,walk);drift(dt)
  }
  // The harness hangs on her spine and goes with every bound. The ropes lie in the snow without her.
  function harnessed(run,walk,t){
    const S=run.team,dog=models.dog,a=run.acts.dog,on=!!a&&(a.stage==='on'||a.stage==='hop'&&a.t>.2)&&!!dog;
    if(on&&!worn){worn=dog.root.getObjectByName('Spine');if(worn)worn.add(belt)}else if(!on&&worn){worn.remove(belt);worn=null}
    belt.visible=on;const key=on||run.on?'':[S.x,S.z,S.h].map(v=>v.toFixed(2)).join();if(key&&key===still)return;still=key;
    const c=cos(S.h),n=sin(S.h),b=run.tip?run.tip.over||0:bankOf(S);from.x=S.x;from.y=S.y+floorY;from.zz=S.z;from.h=S.h;from.b=b;
    for(let k=0;k<2;k++){const s=k?1:-1;from.z=.745;high(nose[k].copy(roll(s*.15,.285,from)))}
    const e=on&&worn?worn.matrixWorld.elements:null;
    const side=(x,y,z,o)=>o.set(e[0]*x+e[4]*y+e[8]*z+e[12],e[1]*x+e[5]*y+e[9]*z+e[13],e[2]*x+e[6]*y+e[10]*z+e[14]);
    const palms=models.girl&&models.girl.points&&models.girl.points.palm,holds=run.acts.girl&&run.acts.girl.stage==='on'&&!run.tip&&on&&palms;
    for(let k=0;k<2;k++){
      const s=k?1:-1;
      if(e){
        side(s*.128,-.03,.06,A);const slack=clamp(1.98-hypot(S.x-walk.dog.x,S.z-walk.dog.z),0,.6);strand(k,A,nose[k],.03+slack*.5+.012*sin(t*13+k)*clamp(S.v),floorY+.015,.0115);
        // The reins: to her hands, or loose over the front of the sledge.
        side(s*.075,.075,.10,A);
        if(holds){hand.setFromMatrixPosition(palms[k].matrixWorld);strand(2+k,A,hand,.05+slack*.25+.01*sin(t*11+k*2),floorY+.02,.0085)}else{B.copy(nose[k]);B.y+=.02;strand(2+k,A,B,.10+slack*.4,floorY+.02,.0085)}
      }else{
        // As somebody has dropped them: two loops before the nose, the reins over the boards.
        for(let i=0;i<=N;i++){const u=i/N,w=max(0,(u-.35)/.65)*4.6,l=.34*min(1,u/.35)+.15*sin(w)*(k?1:.8),v=s*(.15-.02*u)+s*.13*(1-cos(w))*(k?.6:1),q=pts[i];q[0]=nose[k].x+n*l+c*(v-s*.15);q[2]=nose[k].z+c*l-n*(v-s*.15);{const e=heightAt(q[0],q[2]);q[1]=max(floorY+.014+e,e+(nose[k].y-hang.h)*(1-min(1,u*3.4))+.014)}}thread(k,.0115);
        for(let i=0;i<=N;i++){const u=i/N,q=pts[i],z=.735-.55*u,X=s*(.15-.10*u)+.04*sin(u*9+k);from.z=z;const p=high(roll(X,DECK+(u<.12?.05:.012),from));q[0]=p.x;q[1]=p.y;q[2]=p.z}thread(2+k,.0085)
      }
    }
    rP.needsUpdate=rN.needsUpdate=true
  }
  const land=smooth;
  function land2(run,dt){
    const g=run.grow;if(g<=0&&!hills.visible)return;hills.visible=jumps.visible=g>.002;if(!hills.visible)return;let i=0;
    // Out of the ground they come one after the other.
    jumps.scale.y=max(.001,land(g));jumps.position.y=-.03*(1-land(g));
    heaps.forEach((q,j)=>{const k=land(clamp(run.heaps[j]*1.2))*land(clamp(g*1.6-j*.05));grown[j]+=(k-grown[j])*(1-exp(-dt*(k<grown[j]?30:5)));if(grown[j]>.02&&hypot(q.x-eye.x,q.z-eye.z)<30)hill(i++,q.x,q.z,j*1.3,.46+.05*sin(j),.42,.36*grown[j])});
    // Where she has gone in head first the snow stands up round her.
    const t=run.tip,k=t&&t.kind===2&&run.acts.girl?land((t.t-.42)/.08)*(1-.75*land((t.t-1.12)/.3))*(1-land((t.t-2.2)/.5)):0;if(k>.01)hill(i++,t.girl.x,t.girl.z,.4,.50,.46,.27*k);hills.count=i;
    hills.instanceMatrix.needsUpdate=true
  }

  const voiceOf={girl:0,dog:1,cat:2,red:3};
  function event(what,d,k){
    const {x=0,y=.3,z=0}=d,who=d.who,v=voiceOf[who]||0,own=who&&who===k.own();
    switch(what){
      case 'call':k.play('hup',d,.7);break;
      case 'hop':k.play('hup',d,.35);break;
      case 'yoke':k.play('sleigh-yoke',d,1);break;
      case 'sit':if(who==='dog'){k.play('sleigh-bells',d,1,{n:0,k:1});k.woof&&k.woof();if(k.loud(d)>.3)k.say('Поехали!',1.6)}else{k.play('sleigh-knock',d,.8,{n:v&1});crown(5,x,.05,z,.6,.7)}break;
      case 'free':k.play('sleigh-yoke',d,.6);break;
      case 'off':k.play('sleigh-knock',d,.5);crown(5,x,.05,z,.7,.9);break;
      case 'go':k.play('sleigh-hup',d,.8);k.play('sleigh-creak',d,.7);break;
      case 'hup':k.play('sleigh-hup',d,1,{fast:d.fast});break;
      case 'bells':k.play('sleigh-bells',d,1,{n:d.n,k:d.k});break;
      case 'hiss':k.play('sleigh-hiss',d,1,{k:d.k,side:d.side});break;
      case 'eek':k.play('sleigh-creak',d,1);k.play('sled-gulp',d,.7);break;
      case 'hold':if(own)k.play('sleigh-creak',d,.6);break;
      case 'lift':k.play('sled-lift',d,d.big?1:.6);k.play('sled-whee',d,d.big?.8:.4,{voice:0,n:d.big?0:1});crown(12,x,.05,z,1.2,1.6);break;
      case 'jump':k.play('sleigh-bells',d,1,{n:1,k:1});break;
      case 'land':k.play('sled-land',d,d.big?.9:.4);k.play('sleigh-knock',d,.5);crown(d.big?22:9,x,.05,z,1.9,1.9);break;
      case 'puff':k.play('sleigh-puff',d,1);k.burst('snow',x,.35,z,1.2);crown(26,x,.12,z,1.9,2.9);if(k.glass&&k.loud(d)>.55)k.glass(.35);k.play('giggle',d,.5,{voice:0});break;
      case 'thud':k.play('sleigh-thud',d,clamp(d.k/4));crown(8,x,.1,z,.9,1.1);break;
      case 'drift':k.play('sleigh-drift',d,.9);break;
      case 'gate':k.play('sleigh-gate',d,1,{n:d.n});crown(14,x,.9,z,1.1,1.6);if(d.n<d.all&&k.loud(d)>.3&&d.n!==5)k.hearts(x,1.5,z);break;
      case 'gold':k.play('sleigh-gate',d,1,{n:d.n+2});k.hearts(x,.9,z);if(k.loud(d)>.3)k.say('Медаль! '+d.n+' из 8',1.2);break;
      case 'lap':k.play('sleigh-lap',d,1,{good:d.clean});crown(30,x,.3,z,2,3);
        if(k.loud(d)>.25)k.say(d.gold?'Золотые санки! Все медали, и вовремя!':d.pro?(!d.clean?'Ещё разок! Теперь без кувырков!':d.got<8?'Чистый круг! Медалей '+d.got+' из 8. Ещё разок!':'Все медали! Чуть-чуть быстрее, и золото твоё!'):d.clean?'Круг без падений! Вот это упряжка!':'Круг готов! А без кувырков сможем?',3.6);break;
      case 'dive':k.play('sled-whee',d,.9,{voice:0,n:0});k.play('sleigh-hup',d,1,{fast:1});if(k.loud(d)>.25)k.say('Держись крепче! Поехали с горы!',1.9);break;
      case 'squirrel':if(k.woof)k.woof();if(k.loud(d)>.25)k.say('Ой, белка! Держись!',1.4);break;
      case 'kerb':k.play('sleigh-whoa',d,.7);k.play('gasp',d,.5);crown(16,x,.1,z,1.3,1.4);if(k.loud(d)>.25)k.say('На дорогу нельзя! Там машины.',2.4);break;
      case 'whoa':k.play('sleigh-whoa',d,clamp(.3+d.k/5));crown(6+Math.round(d.k*4),x,.06,z,1.3,1.3);break;
      case 'squeal':k.play('sleigh-squeal',d,.4+.6*d.k,{k:d.k});break;
      case 'tired':k.play('sled-gulp',d,.8);if(own)k.say('Ой! Руки устали!',1.3);break;
      case 'toss':k.play('sleigh-toss',d,.8);break;
      case 'flop':k.play('sleigh-soft',d,.7);crown(9,x,.05,z,.8,1.1);break;
      case 'man':k.play('sleigh-puff',d,d.big?1:.8);crown(d.big?34:20,x,.35,z,2,2.8);k.burst('snow',x,.4,z,d.big?1.4:.9);k.play('giggle',d,.6,{voice:0});break;
      case 'who':k.play('sleigh-soft',d,1);k.burst('snow',x,y,z,.9);crown(12,x,y,z,1,1.2);if(d.man){k.play('gasp',d,.6);if(k.loud(d)>.2)k.say('Ой! Кто это?',1.9)}else k.play('brr',d,.6);break;
      case 'hit':k.play('sleigh-soft',d,1);k.burst('snow',x,y,z,.8);k.play('giggle',d,.6,{voice:voiceOf[d.by]||0});break;
      case 'back':k.play('slide-flump',d,.7);k.burst('snow',x,y,z,1.1);crown(16,x,y,z,1.2,1.4);if(k.glass&&k.loud(d)>.5)k.glass(.4);if(k.loud(d)>.25)k.say('Ой! Нам тоже прилетело!',1.6);break;
      case 'film':film(d,k,x,y,z,who,v)
    }
  }
  function film(d,k,x,y,z,who,v){
    switch(d.cue){
      case 'over':k.play('sleigh-over',d,1);k.burst('snow',x,.3,z,1.1);crown(24,x,.1,z,1.8,2.2);break;
      case 'yell':k.play('sled-whee',d,.8,{voice:v,n:1});break;
      case 'yip':k.play('gasp',d,.4);break;
      case 'flump':k.play('slide-flump',d,.8);k.burst('snow',x,.25,z,1);crown(22,x,.08,z,1.4,2.2);if(k.glass&&k.loud(d)>.6)k.glass(.3);break;
      case 'soft':k.play('sleigh-soft',d,.8);crown(10,x,.05,z,1,1.2);break;
      case 'glide':k.play('sled-glide',d,.7);crown(9,x,.05,z,1.1,1);break;
      case 'dizzy':k.play('sled-dizzy',d,.8);break;
      case 'kick':k.play('sleigh-kick',d,.9);crown(5,x,.3,z,.6,1.3);break;
      case 'pop':k.play('sled-pop',d,.9,{n:2});crown(16,x,.2,z,.9,2.1);break;
      case 'lick':k.play('lap',d,1);k.burst('slobber',x,y+.1,z,.8);break;
      case 'laugh':k.play('giggle',d,.9,{voice:v});break;
      case 'love':k.hearts(x,y+.3,z);break;
      case 'plop':k.play('plop',d,.5);crown(8,x,.05,z,.9,1.2);break;
      case 'shake':k.play('brr',d,.7);crown(10,x,.25,z,1.1,1);break;
      case 'up':k.play('sleigh-ready',d,.8);crown(7,x,.05,z,.9,.9);break;
      case 'sit':k.play('sleigh-knock',d,.6,{n:v&1})
    }
  }
  function clear(){lane.clear();if(worn){worn.remove(belt);worn=null}belt.visible=false;still='';tail=0;flying=0;for(const b of bits)b.on=false;for(const q of marks){q.k=0;q.cut=true}spray.visible=hills.visible=jumps.visible=false}
  return {root,update,event,clear,dispose(){clear();lane.dispose();body.geometry.dispose();belt.geometry.dispose();jumps.geometry.dispose();for(const o of [ropes,sheet,hills,spray]){o.geometry.dispose();o.material.dispose()}matt.dispose();map.dispose()}}
}
