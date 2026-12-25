import * as T from 'three';
import {group,box,bake} from '../../kit.js';
import {brick,pipe,cap,stack,CAP} from '../furniture.js';
import {rig,zone,heroes,seatX} from './swing-films.js';

// The two swings on their ropes: what one sees and hears of it. Both seats, their ropes, the soft
// place before them and four little flags are one mesh and one draw call: a seat hangs from its beam
// in the shader, so a rope can be pulled in by a hand, wound up or go slack. The stars that show how high
// it is, the notes and the «Z» are drawn only while somebody swings. The rules are in swing.js.
const {PI,sin,cos,abs,min,max,hypot,random,round,sqrt}=Math,tau=PI*2;
const steel=0xb7bccd,iron=0x5a6070,tyre=0x3f414d,sky=0x5cb1e6,deep=0x3a8fd0,lime=0xb5dc4e,yellow=0xffc52c,cream=0xfff0d2;
const colours={girl:0xff6f9f,dog:0x7f93c9,cat:0x4cc4e0,red:0xff9a3d};
const clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x,ease=(a,b,x)=>{const k=clamp((x-a)/(b-a));return k*k*(3-2*k)};

// ---- The shapes. Each piece is baked on its own and gets the number of its part.
const SEAT=0,FLAG=2,STILL=6;
function collect(){
  const pos=[],nor=[],col=[],part=[],rope=[],idx=[];
  return {pos,nor,col,part,rope,idx,
    // A group of the furniture workshop. `side`: −1 and 1 are ropes, 0 is firm.
    add(g,number,side=0){
      const m=bake(g,plainMat);if(!m)return;const a=m.geometry.attributes,from=pos.length/3,n=a.position.count,i=m.geometry.index.array;
      for(let k=0;k<n;k++){pos.push(a.position.getX(k),a.position.getY(k),a.position.getZ(k));nor.push(a.normal.getX(k),a.normal.getY(k),a.normal.getZ(k));const c=a.color.array;col.push(c[k*3]/255,c[k*3+1]/255,c[k*3+2]/255);part.push(number);rope.push(side)}
      for(let k=0;k<i.length;k++)idx.push(from+i[k]);m.geometry.dispose()
    },
    v(x,y,z,nx,ny,nz,c,shade,number){const l=hypot(nx,ny,nz)||1;pos.push(x,y,z);nor.push(nx/l,ny/l,nz/l);col.push(c.r*shade,c.g*shade,c.b*shade);part.push(number);rope.push(0);return pos.length/3-1},
    build(material){const g=new T.BufferGeometry();for(const [name,list,k] of [['position',pos,3],['normal',nor,3],['color',col,3],['part',part,1],['rope',rope,1]])g.setAttribute(name,new T.Float32BufferAttribute(list,k));g.setIndex(idx);return new T.Mesh(g,material)}}
}
const plainMat=new T.MeshLambertMaterial({vertexColors:true});
// A chain reads as one because its thickness beats.
function chain(g,x,from,to){
  const n=round(abs(from-to)/.052),pts=[];for(let i=0;i<=n;i++)pts.push([x,from+(to-from)*i/n,0]);
  pipe(g,steel,pts,u=>round(u*n)%2?.0165:.0075,4)
}
function seat(s,i,winter){
  const r=rig.rope,y=-rig.L,chair=i===1;
  for(const side of [-1,1]){
    const g=group(new T.Group());chain(g,side*r,-.05,y+.21);
    // The coloured sleeve where the hands go.
    pipe(g,chair?yellow:0xff8a4c,[[side*r,-.86,0],[side*r,-1.08,0]],.021,6,0,CAP);s.add(g,SEAT+i,side);
    const h=group(new T.Group());for(const z of [-1,1])pipe(h,steel,[[side*r,y+.215,0],[side*r,y+.03,z*.08]],.008,4);
    brick(h,iron,side*r,-.01,0,.05,.1,.07,.012);s.add(h,SEAT+i)
  }
  const g=group(new T.Group()),c=chair?sky:lime;
  brick(g,c,0,y,0,.52,.046,.22,.018);brick(g,tyre,0,y-.024,0,.53,.026,.23,.01);
  if(chair){
    // A back with a round top and two low arms: nobody slides out of it backwards.
    brick(g,c,0,y+.155,-.118,.50,.24,.032,.015);brick(g,deep,0,y+.285,-.122,.40,.05,.036,.016);
    for(const x of [-1,1]){brick(g,c,x*.243,y+.085,-.015,.03,.13,.19,.013);pipe(g,yellow,[[x*.243,y+.155,-.10],[x*.243,y+.16,.085]],.017,6,0,CAP)}
  }else for(let k=-2;k<=2;k++)box(g,tyre,k*.082,y+.0225,0,.03,.010,.15);
  if(winter)cap(g,.03,y+.024,-.02,.40,.15,chair?.05:.035,10);
  s.add(g,SEAT+i)
}
// A stick, a ball on it, and a cloth in the colour of him who has jumped so far, with a paw on it.
function flag(s,k,h){
  const g=group(new T.Group()),c=colours[h];
  pipe(g,0xf7ead0,[[0,0,0],[0,.60,0]],.013,6);stack(g,yellow,0,.60,0,[[.024,0],[.028,.018],[.014,.042]],8);
  s.add(g,FLAG+k);
  const C=new T.Color(c),D=new T.Color(0xfffdf2),n=7,pts=[];
  for(const side of [1,-1])for(let i=0;i<=n;i++){const u=i/n,x=.012+.30*u,half=.095*(1-u*.86);pts.push([s.v(x,.49+half,.002*side,0,0,side,C,side>0?1:.86,FLAG+k),s.v(x,.49-half,.002*side,0,0,side,C,side>0?.92:.8,FLAG+k)])}
  for(let side=0;side<2;side++)for(let i=0;i<n;i++){const [a,b]=pts[side*(n+1)+i],[p,q]=pts[side*(n+1)+i+1];if(side)s.idx.push(a,p,b,b,p,q);else s.idx.push(a,b,p,p,b,q)}
  const dot=(x,y,r)=>{for(const side of [1,-1]){const m=s.v(x,y,.007*side,0,0,side,D,1,FLAG+k),f=[];for(let i=0;i<8;i++){const a=i/8*tau;f.push(s.v(x+cos(a)*r,y+sin(a)*r*1.12,.007*side,0,0,side,D,1,FLAG+k))}for(let i=0;i<8;i++)side>0?s.idx.push(m,f[i],f[(i+1)%8]):s.idx.push(m,f[(i+1)%8],f[i])}};
  dot(.10,.478,.026);for(const [x,y] of [[-.036,.030],[0,.044],[.036,.030]])dot(.10+x,.478+y,.0115)
}
// The soft place in the lane: sand from many shoes, in winter a drift that everybody has jumped into.
export const soft={x:rig.x-.02,z:rig.z+3.86,a:1.0,b:1.62,h:.05};
// Where others have come down before: a round one from a behind, two feet, a slide. x, z, size, how long.
const dents=[[-.18,-.62,.21,1],[.36,.02,.19,1.1],[-.42,.42,.085,1.7],[-.24,.46,.085,1.7],[.12,.80,.24,1],[.52,-.70,.08,1.6],[.36,-.74,.08,1.6],[-.05,1.18,.07,1.6],[-.60,-.18,.07,1.3],[.62,.62,.07,1.3]];
function patch(s,winter){
  const m=40,n=11,light=new T.Color(winter?0xffffff:0xf0dcae),dark=new T.Color(winter?0xcbdcf3:0xd3b17a),rim=new T.Color(winter?0xf4f8ff:0xb08d58),c=new T.Color(),ring=[];
  const wob=a=>1+.07*sin(3*a+.7)+.05*sin(5*a+2.1)+.04*sin(9*a)+.025*sin(17*a+1);
  // Lumpy, not smooth: three sizes of waves, and hollows with a small wall around.
  const rough=(x,z)=>.5*sin(x*5.3+z*2.1)*sin(z*4.1-x*1.7)+.3*sin(x*11.7-z*3.3)*sin(z*9.7+x*4.9)+.2*sin(x*23+1)*sin(z*21+2);
  const hollow=(x,z)=>{let h=0;for(const [u,v,r,l] of dents){const d=hypot((x-u)/r,(z-v)/r/l);if(d<1.7)h+=d<1?-(1-d*d):.35*sin((d-1)/.7*PI)}return h};
  const high=(x,z,k)=>soft.h*(1-k*k*k)*(1+.30*rough(x,z))+.026*hollow(x,z)*(1-k*k)+(winter?.012:.006);
  for(let j=0;j<=n;j++){const k=Math.pow(j/n,.85),row=[];for(let i=0;i<(j?m:1);i++){
    const a=i/m*tau+(j%2)*PI/m,R=k*wob(a),x=cos(a)*soft.a*R,z=sin(a)*soft.b*R,y=j===n?-.012:high(x,z,k),e=.035,nx=(high(x-e,z,k)-high(x+e,z,k))/e*1.1+cos(a)*k*k*k*.3,nz=(high(x,z-e,k)-high(x,z+e,k))/e*1.1+sin(a)*k*k*k*.2;
    c.copy(light).lerp(dark,clamp(.34+.55*rough(x,z)-.5*min(0,hollow(x,z)),0,.95)).lerp(rim,(winter?.3:.75)*ease(.86,1,k));row.push(s.v(soft.x+x,y,soft.z+z,nx,1,nz,c,1,STILL))}ring.push(row)}
  for(let i=0;i<m;i++)s.idx.push(ring[0][0],ring[1][(i+1)%m],ring[1][i]);
  for(let j=1;j<n;j++)for(let i=0;i<m;i++){
    const p=ring[j],q=ring[j+1],i1=(i+1)%m;
    // Every second ring is turned by half a step.
    if(j%2)s.idx.push(p[i],p[i1],q[i1],p[i],q[i1],q[i]);else s.idx.push(p[i],p[i1],q[i],p[i1],q[i1],q[i])
  }
}

// ---- How it hangs. `rigs`: angle, twist, lean, slack of each seat. `hands`: where a hand holds the
// rope, right and left, w: how firmly. `poles`: x, z, size and how strongly the cloth waves.
function material(){
  const m=new T.MeshLambertMaterial({vertexColors:true}),u={rigs:{value:[new T.Vector4(),new T.Vector4()]},hands:{value:[0,1,2,3].map(()=>new T.Vector4(0,-.95,0,0))},poles:{value:heroes.map(()=>new T.Vector4())},clock:{value:0}};
  m.userData.u=u;
  m.onBeforeCompile=s=>{
    Object.assign(s.uniforms,u);
    const near=n=>n.toFixed(4);
    s.vertexShader=s.vertexShader.replace('#include <common>',`#include <common>
attribute float part;attribute float rope;uniform vec4 rigs[2];uniform vec4 hands[4];uniform vec4 poles[4];uniform float clock;
void hung(inout vec3 p,inout vec3 n){
  int i=int(part+.5);
  if(i<2){
    vec4 s=rigs[i],h=vec4(0.);
    float deep=clamp(-p.y/${near(rig.L)},0.,1.);
    if(rope<-.5)h=i==0?hands[0]:hands[2];else if(rope>.5)h=i==0?hands[1]:hands[3];
    if(rope!=0.){
      float k=p.y>h.y?p.y/min(-.2,h.y):(p.y+${near(rig.L-.21)})/max(.05,h.y+${near(rig.L-.21)});
      p.xz+=(h.xz-vec2(rope*${near(rig.rope)},0.))*clamp(k,0.,1.)*h.w;
      p.z-=s.w*.16*sin(3.14159*deep);p.x+=s.w*.05*sin(9.*deep+clock*20.)*deep;
    }
    p.y+=s.w*.10*deep;
    float t=clamp(-p.y/.85,0.,1.),a=s.y*t,thin=1.-.88*min(1.,abs(s.y)*.30)*sin(3.14159*min(t,1.))*step(.01,abs(rope));
    p.x*=thin;
    float c=cos(a),e=sin(a);p.xz=vec2(c*p.x+e*p.z,c*p.z-e*p.x);n.xz=vec2(c*n.x+e*n.z,c*n.z-e*n.x);
    c=cos(s.x);e=-sin(s.x);p.yz=vec2(c*p.y-e*p.z,e*p.y+c*p.z);n.yz=vec2(c*n.y-e*n.z,e*n.y+c*n.z);
    c=cos(s.z);e=sin(s.z);p.xy=vec2(c*p.x-e*p.y,e*p.x+c*p.y);n.xy=vec2(c*n.x-e*n.y,e*n.x+c*n.y);
    p+=vec3(i==0?${near(seatX(0))}:${near(seatX(1))},${near(rig.top)},${near(rig.z)});
  }else if(i<6){
    vec4 f=i==2?poles[0]:i==3?poles[1]:i==4?poles[2]:poles[3];
    p.z+=p.x*.22*sin(clock*6.-p.x*17.)*step(.03,p.x);p.y-=p.x*p.x*.35;
    p*=f.z;p.x*=f.w;n.x*=f.w;p.xz+=f.xy;
  }
}`)
      .replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\nvec3 hangs=position;hung(hangs,objectNormal);')
      .replace('#include <begin_vertex>','vec3 transformed=hangs;')
  };
  m.customProgramCacheKey=()=>'swing';return m
}

// ---- What is only there while somebody swings: stars, notes and letters, flat and cheap.
function shapeOf(outline,depth,holes){
  const V=l=>l.map(p=>new T.Vector2(p[0],p[1])),s=new T.Shape(V(outline));if(holes)for(const h of holes)s.holes.push(new T.Path(V(h)));
  const g=new T.ShapeGeometry(s);if(depth)g.translate(0,0,depth);return g
}
const starGeo=()=>shapeOf(Array.from({length:10},(_,i)=>{const a=i/10*tau+PI/2,r=i%2?.046:.092;return [cos(a)*r,sin(a)*r]}));
const noteGeo=()=>{const pts=[];for(let i=0;i<=10;i++){const a=i/10*tau*.86+.35;pts.push([-.025+cos(a)*.040,-.05+sin(a)*.030])}pts.push([.004,-.03],[.004,.085],[.052,.052],[.056,.075],[.020,.105],[.018,-.03]);return shapeOf(pts)};
const zedGeo=()=>shapeOf([[-.05,.06],[.055,.06],[.055,.035],[-.012,-.038],[.055,-.038],[.055,-.064],[-.055,-.064],[-.055,-.038],[.012,.035],[-.05,.035]]);
function swarm(geo,n,name){
  const m=new T.InstancedMesh(geo,new T.MeshBasicMaterial({side:T.DoubleSide,fog:false,transparent:true}),n);m.material.forceSinglePass=true;
  for(let i=0;i<n;i++)m.setColorAt(i,new T.Color(1,1,1));m.instanceMatrix.setUsage(T.DynamicDrawUsage);m.name=name;m.frustumCulled=false;m.visible=false;m.renderOrder=5;return m
}
// The steps of the ladder of stars, the last one says: that is too much.
const steps=[.24,zone.good,.66,.87,zone.fine,zone.high+.06],tints=[0xffffff,0xffe27a,0xffd23f,0xffc02e,0xff9f2e,0xff5a4d].map(c=>new T.Color(c)),dull=new T.Color(0xb9c4d4),gold=new T.Color(0xffc62e),notes=[0xff6f9f,0x4cc4e0,0xffb52e,0x7cc84e,0xb98bf0].map(c=>new T.Color(c));

export function swingParts({season='summer'}){
  const winter=season==='winter',root=new T.Group();root.name='Swings';
  const s=collect();seat(s,0,winter);seat(s,1,winter);heroes.forEach((h,k)=>flag(s,k,h));patch(s,winter);
  const mat=material(),mesh=s.build(mat),u=mat.userData.u;mesh.name='Swing';mesh.castShadow=false;mesh.receiveShadow=true;mesh.frustumCulled=true;
  // As far as it can ever swing, and as far as a flag can stand.
  mesh.geometry.boundingSphere=new T.Sphere(new T.Vector3(rig.x,1,rig.z+2),5.6);
  const stars=swarm(starGeo(),steps.length+10,'SwingStars'),tunes=swarm(noteGeo(),10,'SwingNotes'),zeds=swarm(zedGeo(),4,'SwingZeds');
  root.add(mesh,stars,tunes,zeds);
  const lit=steps.map(()=>0),pop=steps.map(()=>9),fliers=Array.from({length:10},()=>({age:9,life:1,x:0,y:0,z:0,vx:0,c:0,size:1})),letters=Array.from({length:4},()=>({age:9,x:0,y:0,z:0}));
  const M=new T.Matrix4(),Q=new T.Quaternion(),P=new T.Vector3(),S=new T.Vector3(),turn=new T.Quaternion(),Z=new T.Vector3(0,0,1);let shown=0,near=9,next=0,told=0,hint=0;
  const put=(m,i,x,y,z,size,roll,camera)=>{Q.copy(camera.quaternion);if(roll)Q.multiply(turn.setFromAxisAngle(Z,roll));m.setMatrixAt(i,M.compose(P.set(x,y,z),Q,S.set(size,size,size)))};
  function update(dt,t,game,walk,camera){
    if(!game||!game.seats)return;
    u.clock.value=t%1000;
    for(const q of game.seats){
      u.rigs.value[q.i].set(q.a,q.twist,q.side,q.slack);
      for(let k=0;k<2;k++)u.hands.value[q.i*2+k].set(q.rope[k*4],q.rope[k*4+3]>.01?q.rope[k*4+1]:-.95,q.rope[k*4+2],q.rope[k*4+3])
    }
    heroes.forEach((h,k)=>{const f=game.flags[h],v=u.poles.value[k];if(!f){v.z=0;return}const a=f.t,g=a<.5?1-Math.exp(-a*9)*cos(a*15):1;v.set(f.x,f.z,max(.001,g),f.x>rig.x?1:-1)});
    // The ladder of stars beside my own seat, on the far side of the lens.
    const my=game.my,q=(my.on==='ride'||my.on==='push')&&game.seats[my.seat],on=!!q&&q.stage==='on'&&!q.asleep;
    shown+=((on?1:0)-shown)*(1-Math.exp(-dt*5));stars.visible=shown>.02&&!!q;
    if(stars.visible){
      const side=q.i?1:-1;
      for(let i=0;i<steps.length;i++){
        const yes=q.A>=steps[i]-.02;pop[i]+=dt;if(yes&&!lit[i])pop[i]=0;lit[i]=yes?1:0;
        const a=steps[i],r=rig.L-.02,w=ease(0,1,shown),size=w*(yes?1.05+.55*Math.exp(-pop[i]*6)*cos(pop[i]*14):.62)*(i===steps.length-1?1.25:1);
        put(stars,i,seatX(q.i)+side*(.56+.05*i),rig.top-r*cos(a)+.16,rig.z+r*sin(a),max(.001,size),yes?.16*sin(t*3+i):0,camera);stars.setColorAt(i,yes?tints[i]:dull)
      }
      // «Профи»: ten more over the beam, one for each time at the very top.
      const c=my.pro?game.now.count:0,age=game.now.countT;
      for(let i=0;i<10;i++){
        const yes=i<c,fresh=i===c-1?Math.exp(-age*5)*cos(age*13):0,all=c>=10?.14*sin(t*7+i):0;
        put(stars,steps.length+i,rig.x+(i-4.5)*.185,rig.top+.30+.12*sin(PI*i/9),rig.z+.02,my.pro?ease(0,1,shown)*(yes?1.05+.9*fresh+all:.6):.0001,yes?.2*sin(t*3+i):0,camera);stars.setColorAt(steps.length+i,yes?gold:dull)
      }
      stars.instanceMatrix.needsUpdate=stars.instanceColor.needsUpdate=true
    }
    let n=0;fliers.forEach((f,i)=>{f.age+=dt;const k=f.age/f.life,ok=k<1;if(ok)n++;put(tunes,i,f.x+f.vx*f.age+.06*sin(f.age*4+i),f.y+.62*f.age,f.z,ok?f.size*ease(0,.18,k)*(1-ease(.7,1,k)):.0001,.22*sin(f.age*5+i),camera)});
    tunes.visible=n>0;if(n)tunes.instanceMatrix.needsUpdate=true;
    n=0;letters.forEach((f,i)=>{f.age+=dt;const k=f.age/2.6,ok=k<1&&k>=0;if(ok)n++;put(zeds,i,f.x+.10*sin(f.age*2.2)+.10*f.age,f.y+.30*f.age,f.z,ok?(.6+1.1*k)*ease(0,.2,k)*(1-ease(.75,1,k)):.0001,.2*sin(f.age*2),camera)});
    zeds.visible=n>0;if(n)zeds.instanceMatrix.needsUpdate=true
  }
  function sing(x,y,z,c){
    const i=next=(next+1)%fliers.length,f=fliers[i],k=(random()<.5?-1:1);Object.assign(f,{age:0,life:1.5+.4*random(),x:x+k*(.22+.1*random()),y:y+.55,z:z+.1,vx:k*.16,size:1.25+.4*random()});tunes.setColorAt(i,notes[c%notes.length]);tunes.instanceColor.needsUpdate=true
  }
  const voiceOf={girl:0,dog:1,cat:2,red:3},over={girl:1.08,dog:.82,cat:.66,red:.66};
  function event(what,d,k){
    const {x=rig.x,y=.6,z=rig.z,who}=d,own=!!who&&who===k.own(),v=voiceOf[who]||0;
    switch(what){
      case 'come':if(own&&!told)told=1;break;
      case 'hop':k.play('hup',d,.45);break;
      case 'sit':k.play('swing-sit',d,.8);if(own&&told===1){told=2;k.say('Жми на зелёном!',3)}break;
      case 'behind':if(own&&hint<1){hint=1;k.say('Толкай на зелёном!',3)}break;
      case 'creak':k.play('swing-creak',d,.35+.4*min(1,d.A),{n:d.front?1:0});break;
      case 'rush':k.play('sled-rush',d,.35+.4*(d.A-.7),{n:round(9*min(1,d.A/1.3))});break;
      case 'note':if(d.second)k.play('swing-along',d,.7,{n:d.n%3,voice:d.chord});else k.play('swing-note',d,.85,{n:d.step+1,voice:d.chord,note:d.rich});sing(x,y,z,d.n);if(d.rich>1&&!d.second)sing(x,y+.1,z,d.n+2);if(d.n%8===7)k.hearts(x,y+(over[who]||.9),z);break;
      case 'sung':k.play('swing-sung',d,1);k.hearts(x,y+(over[who]||.9),z);k.burst('stars',x,y+.7,z,1);if(own)k.say('Песенка до конца! Браво!',2.6);for(let i=0;i<5;i++)sing(x,y,z,i);break;
      case 'up':k.play('swing-up',d,.5+.35*min(1,d.q),{n:min(9,round(d.A*7))});if(d.q>1.5)k.burst('puffs',x,y+.2,z-.3,.8);break;
      case 'shove':k.play('hup',{x,y,z:z-.4},.3);break;
      case 'miss':k.play('swing-miss',d,.8);k.play('swing-sour',d,.8);break;
      // Just right: a bell in the key of the bar, and sparks that grow with the row.
      case 'exact':k.play('swing-exact',d,.7,{n:min(8,d.row),voice:d.chord});k.burst('stars',x,y+.12,z-.1,.3+.09*min(6,d.row));break;
      case 'near':k.play('swing-bent',d,.8);break;
      case 'over':k.play('swing-over',d,1);if(who)k.play('gasp',d,.6);if(own)k.say('Ой-ой-ой!',1.4);break;
      case 'rattle':k.play('swing-slack',d,.9);if(own)k.say('Не так часто!',1.4);break;
      case 'both':k.play('swing-both',d,1,{voice:d.chord});k.hearts(x,y,z);k.burst('stars',x,y+.1,z,.6+.12*min(4,d.n));if(d.n===2)k.say('Вместе! В такт!',1.6);break;
      case 'count':k.play('swing-count',d,1,{n:min(12,d.n)});k.burst('stars',x,rig.top+.35,rig.z,.5);if(own)k.say(d.n+'!',1.1);break;
      case 'ten':k.play('swing-ten',d,1);k.play('swing-hooray',d,.8);for(const a of [-.8,0,.8]){k.burst('stars',rig.x+a,rig.top+.4,rig.z,1.2);k.hearts(rig.x+a,rig.top,rig.z)}if(own)k.say('Десять! Ты звезда!',3);break;
      case 'lost':k.play('swing-bent',d,.5);if(own)k.say('Ещё разок!',1.6);break;
      case 'best':if(d.n>=10)k.say('Рекорд: '+d.n+'!',2.6);break;
      case 'air':k.play('whoosh',d,.5);k.play('oof',d,.35);k.burst('puffs',x,.1,z+.4,.6);break;
      case 'slack':k.play('swing-slack',d,1);if(who)k.play('gasp',d,.5);if(own&&told<4){told=4;k.say('Ой-ой! Слишком высоко!',2)}break;
      case 'yawn':k.play('swing-yawn',d,.8,{voice:v});break;
      case 'snore':k.play('snore',d,.6);letters.forEach((f,i)=>Object.assign(f,{age:-.45*i,x:x+.12,y:y+.75,z:z+.2}));break;
      case 'asleep':if(own)k.say('Хр-р-р…',2);break;
      case 'huh':k.play('slide-huh',d,.8);k.burst('stars',x,y+.8,z,.5);letters.forEach(f=>{f.age=9});break;
      case 'boo':k.play('gasp',d,.4);if(who==='dog')k.woof();else if(who!=='girl')k.meow(who);else k.play('call',d,.5);break;
      case 'tight':k.play('swing-tight',d,.8);break;
      case 'giddy':k.play('sled-dizzy',d,.8);break;
      case 'fool':if(who==='dog'&&d.n===1)k.play('howl',d,.35,{lili:true});else k.play('giggle',d,.8,{voice:v});break;
      case 'brake':k.play('sled-skid',d,.35);k.burst('puffs',x,.06,z+.3,.7);break;
      case 'clap':k.play('swing-clap',d,1,{n:d.n});k.burst('stars',x,d.y,z,.7+.15*min(3,d.n));if(d.n>1)k.hearts(x,d.y+.2,z);if(d.n===3)k.say('Лапка в лапку!',2);break;
      case 'cheer':k.play('giggle',d,.6,{voice:0});break;
      case 'bump':k.play('swing-bonk',d,.7);k.play('oof',d,.45);k.burst('stars',x,y+.3,z,.7);break;
      case 'duck':k.play('whoosh',d,.35);break;
      case 'off':if(d.kind!==2)k.play('swing-off',d,.9);break;
      case 'far':if(d.best){k.play('swing-flag',d,.9);k.burst('stars',d.x,.8,d.z,.7)}if(own)k.say((d.best?'Ого! ':'')+d.paws+' '+paw(d.paws)+'!',2.6);break;
      case 'film':film(d,k,x,y,z,v)
    }
  }
  const dusty=(k,x,z,g)=>{k.burst(winter?'snow':'puffs',x,.12,z,g);if(!winter&&g>.8)k.burst('leaves',x,.15,z,.5)};
  function film(d,k,x,y,z,v){
    switch(d.cue){
      case 'whee':k.play('sled-whee',d,.9,{voice:v,n:1});break;
      case 'aaa':k.play('sled-whee',d,1,{voice:v});k.play('sled-lift',d,.5);break;
      case 'step':k.play('thump',d,.4);break;
      case 'land':k.play('slide-flump',d,.6);dusty(k,x,z,.9);break;
      case 'hooray':k.play('swing-hooray',d,.8);k.hearts(x,(over[d.who]||.9)+.42,z);break;
      case 'dive':k.play('sled-crash',d,.8);dusty(k,x,z,1.3);dusty(k,x+.1,z+.2,1);if(winter&&k.loud(d)>.5)k.glass(.35);break;
      case 'kick':k.play('slide-mmf',d,.8);dusty(k,x,z,.4);break;
      case 'uncork':k.play('slide-uncork',d,1);dusty(k,x,z,.9);break;
      case 'shake':if(v)k.play('brr',d,.7);else k.play('slide-shuh',d,.6);dusty(k,x,z,.5);break;
      case 'laugh':k.play('giggle',d,.9,{voice:v});break;
      case 'roll':k.play('slide-roll',d,.9);dusty(k,x,z,.9);break;
      case 'dizzy':k.play('sled-dizzy',d,.9);break;
      case 'skid':k.play('sled-skid',d,.8);dusty(k,x,z,1);break;
      case 'glide':k.play('sled-glide',d,.7);dusty(k,x,z,.7);break;
      case 'blink':k.play('slide-blink',d,.8);break;
      case 'plop':k.play('plop',d,.8);dusty(k,x,z,.6);break;
      case 'huh':k.play('slide-huh',d,.6);break;
      case 'bonk':k.play('swing-bonk',d,1);k.play('oof',d,.5);k.burst('stars',x,.7,z,.9);break;
      case 'whizz':k.play('whoosh',d,.7);break
    }
  }
  const paw=n=>{const a=n%10,b=n%100;return b>10&&b<15||a===0||a>4?'лапок':a===1?'лапка':'лапки'};
  return {root,update,event,
    clear(){for(const f of fliers)f.age=9;for(const f of letters)f.age=9;stars.visible=tunes.visible=zeds.visible=false;shown=0},
    dispose(){for(const m of [mesh,stars,tunes,zeds]){m.geometry.dispose();m.material.dispose()}}}
}

// ---- Sounds, cooked in the kitchen of yard-sounds.js, soft and short
export const swingGaps={'swing-sit':.3,'swing-exact':.3,'swing-bent':.4,'swing-sour':.6,'swing-both':1,'swing-over':1,'swing-count':.5,'swing-ten':2,'swing-creak':.25,'swing-note':.12,'swing-along':.12,'swing-sung':2,'swing-up':.25,'swing-miss':.4,'swing-slack':.5,'swing-yawn':1.4,'swing-tight':.8,'swing-clap':.4,'swing-bonk':.4,'swing-off':.4,'swing-flag':.8,'swing-hooray':.6};
export const swingRecipes=({tone,puff,throat,chime,string,spring})=>{
  const C=261.63,up=n=>C*Math.pow(2,n/12),chords=[[-12,4,7],[-7,5,9],[-5,2,7],[-3,0,4]];
  return {
    'swing-sit'(t,g){tone(t,190,.12,.2*g,{to:110,attack:.008});puff(t+.02,2300,.07,.1*g,{to:1500,attack:.004});for(let i=0;i<3;i++)tone(t+.04+i*.05,1900-i*160,.05,.02*g,{type:'triangle',attack:.004})},
    // Iron on iron, high up on the beam: «и-и», and on the way back «у-у».
    'swing-creak'(t,g,{n}){const k=n?1:.8;tone(t,620*k,.26,.028*g,{to:760*k,type:'triangle',attack:.09,trill:19});puff(t,1500*k,.22,.026*g,{to:2100*k,q:3,attack:.08})},
    // A bar of the waltz: oom with the note, pah, pah.
    // `note` says how many are playing already: at first the tune with a low note, then the whole waltz,
    // and in the end a second voice on top.
    'swing-note'(t,g,{n,voice:c,note:rich}){const [low,a,b]=chords[c%4],k=up(n-1+12);chime(t,k,.7,.10*g);tone(t,k,.34,.035*g,{type:'triangle',attack:.012});tone(t,up(low),.34,.10*g,{type:'triangle',attack:.012});if(rich>1){chime(t+.012,k*1.5,.5,.045*g);chime(t+.205,k*2,.35,.03*g)}if(rich)for(const d of [.205,.41]){tone(t+d,up(a),.14,.034*g,{type:'triangle',attack:.01});tone(t+d,up(b),.14,.034*g,{type:'triangle',attack:.01})}},
    'swing-exact'(t,g,{n,voice:c}){const q=chords[c%4];[q[1],q[2],q[1]+12].forEach((m,i)=>chime(t+i*.045,up(m+12),.38,(.05+.006*n)*g));puff(t,2600,.05,.09*g,{to:4200,attack:.003})},
    // Not quite: the note slips off.
    'swing-bent'(t,g){tone(t,523,.42,.12*g,{to:455,type:'triangle',attack:.02,trill:9});chime(t,494,.3,.035*g)},
    // Two notes that cannot stand each other slide down the stairs.
    'swing-sour'(t,g){for(const [k,v] of [[392,.09],[415,.08],[277,.06]])tone(t+.05,k,.6,v*g,{to:k*.62,type:'triangle',attack:.02,trill:7});puff(t+.05,900,.3,.05*g,{to:300,q:1.2,attack:.02})},
    'swing-both'(t,g,{voice:c}){const q=chords[c%4];[q[0],q[0]+12,q[1]+12,q[2]+12,q[1]+24,q[2]+24].forEach((m,i)=>{chime(t+i*.028,up(m),1.1,.07*g);tone(t+i*.028,up(m),.7,.028*g,{type:'triangle',attack:.02})})},
    // Up and up it goes, as on a slide whistle.
    'swing-over'(t,g){tone(t,300,1.05,.15*g,{to:1250,attack:.06,trill:6});tone(t,302,1.05,.05*g,{to:1262,type:'triangle',attack:.06});puff(t,500,1,.12*g,{to:2400,q:.7,attack:.3})},
    'swing-count'(t,g,{n}){const m=[0,2,4,5,7,9,11,12,14,16,17,19,21][Math.min(12,n)];chime(t,up(m+12),.7,.12*g);chime(t+.07,up(m+19),.5,.06*g);tone(t,up(m),.25,.05*g,{type:'triangle',attack:.01})},
    'swing-ten'(t,g){[0,4,7,12,7,12,16,19,24].forEach((m,i)=>{chime(t+i*.10,up(m+12),.7,.09*g);tone(t+i*.10,up(m),.22,.05*g,{type:'triangle',attack:.012})});for(const m of [0,7,12,16,24])tone(t+.95,up(m),1.1,.04*g,{type:'triangle',attack:.04})},
    'swing-along'(t,g,{n,voice:c}){const q=chords[c%4];chime(t+.02,up(q[n%3?n%3:1]+12),.5,.05*g)},
    'swing-sung'(t,g){[12,16,19,24,28].forEach((n,i)=>{chime(t+i*.09,up(n),.8,.08*g);tone(t+i*.09,up(n-12),.3,.04*g,{type:'triangle',attack:.012})});for(const n of [0,7,16])tone(t+.5,up(n),.9,.045*g,{type:'triangle',attack:.05})},
    // Air under the seat, a little higher each time.
    'swing-up'(t,g,{n}){const k=1+.07*n;puff(t,420*k,.42,.24*g,{to:1500*k,q:.7,attack:.12});tone(t+.02,260*k,.28,.09*g,{to:520*k,attack:.05})},
    'swing-miss'(t,g){spring(t,330,240,.42,.13*g,{fast:17,slow:8,deep:.2})},
    // The seat falls away for a moment, and the chains catch it: clack.
    'swing-slack'(t,g){tone(t,420,.2,.14*g,{to:900,attack:.03});tone(t+.24,190,.12,.24*g,{to:90,attack:.005});for(let i=0;i<5;i++){puff(t+.22+i*.045,3300-i*240,.045,(.14-.02*i)*g,{q:2.4,attack:.003});tone(t+.22+i*.045,1700-i*130,.05,.028*g,{type:'triangle',attack:.003})}},
    'swing-yawn'(t,g,{voice}){const h=[430,300,540,450][voice%4];throat(t,1.35,.2*g,{type:'triangle',pitch:[[0,h*.9],[.3,h*1.25],[.65,h*.95],[1,h*.5]],mouth:[[0,h*1.1],[.35,h*2.3],[.7,h*1.8],[1,h*.9]],rough:.25,hold:.6,attack:.22,q:1.2,sway:5,top:2200});puff(t+.1,700,1.1,.05*g,{to:360,q:.6,attack:.3})},
    'swing-tight'(t,g){for(let i=0;i<7;i++){puff(t+i*.05,1200+i*170,.04,.09*g,{q:2.6,attack:.003});tone(t+i*.05,300+i*28,.05,.04*g,{type:'triangle',attack:.004})}},
    'swing-clap'(t,g,{n}){const k=[0,4,7,12][Math.min(3,Math.max(0,n-1))];puff(t,1700,.06,.34*g,{to:900,q:.8,attack:.003});puff(t+.012,3200,.04,.14*g,{attack:.003});[0,4,7].forEach((m,i)=>chime(t+.04+i*.06,up(12+k+m),.5,.06*g))},
    // A wooden seat meets a round behind, or a head.
    'swing-bonk'(t,g){tone(t,430,.09,.32*g,{to:250,type:'triangle',attack:.003});tone(t,215,.13,.24*g,{to:120,attack:.004});puff(t,900,.05,.2*g,{q:1.4,attack:.003});spring(t+.06,520,760,.5,.06*g,{fast:21,slow:9,deep:.16})},
    'swing-off'(t,g){puff(t,500,.7,.2*g,{to:2100,q:.7,attack:.2});tone(t,330,.5,.10*g,{to:990,attack:.06});tone(t+.5,990,.4,.05*g,{to:520,attack:.03})},
    'swing-flag'(t,g){tone(t,210,.09,.2*g,{to:130,attack:.004});puff(t+.07,1300,.2,.14*g,{to:2300,attack:.03});[19,24].forEach((n,i)=>chime(t+.14+i*.1,up(n),.5,.08*g))},
    'swing-hooray'(t,g){[12,16,19].forEach((n,i)=>{chime(t+i*.08,up(n),.45,.07*g);tone(t+i*.08,up(n-12),.2,.04*g,{type:'triangle',attack:.01})})}
  }
};

// ---- Pictures, drawn like those in antic-icons.js
const ink='#5f3a30',teal='#19b5c4',sun='#ffc62e',green='#9ccc4a',skin='#ffdcc3',hair='#94724d',milk='#f3e4cf',red='#ef5148',slate='#7d88a3',wood='#a9693f',grey='#8b8f98';
const icon=(id,b)=>`<symbol id="${id}-icon" viewBox="0 0 64 64"><g stroke="${ink}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">${b}</g></symbol>`;
const shape=(d,fill,more='')=>`<path fill="${fill}" d="${d}" ${more}/>`,line=(d,w,c=ink)=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}"/>`;
const at=(x,y,k,b,turn=0)=>`<g transform="translate(${x} ${y})${turn?` rotate(${turn})`:''} scale(${k})">${b}</g>`;
const face=(shut)=>shape('M-11-1C-12-13-6-17 0-17S12-13 11-1C11 5-11 5-11-1Z',hair)+shape('M-8-3C-8-11-4-12 0-12S8-11 8-3C8 3 4 6 0 6S-8 3-8-3Z',skin)+(shut?line('M-6-3Q-4-1-2-3M2-3Q4-1 6-3',2.2):line('M-4-4V-3M4-4V-3',2.8)+shape('M-3.500 0Q0 5 3.500 0Z','#e8717a','stroke-width="1.6"'));
// She sits and leans back, her feet ahead. The seat is at zero.
const rider=shape('M-6-2C-9-14-5-17-1-17 5-17 7-13 7-3Z','#ff8fb4')+line('M3-3 15-6 21 1',5,'#6fc3b4')+shape('M20-1 26 3 22 6 18 4Z',red)+at(-3,-25,.92,face());
const ropes=(h)=>line(`M-7-${h}V-1M9-${h}V-1`,2.4,grey),board=shape('M-12-1H14V4H-12Z',green);
const beam=line('M10 60 20 7 26 60M54 60 44 7 38 60',4,wood)+line('M14 7H50',5,wood);
const star=(x,y,k)=>at(x,y,k,shape('M0-14 4-5 14-4 6 3 9 13 0 8-9 13-6 3-14-4-4-5Z','#ffd23f'));
const note=(x,y,k,c)=>at(x,y,k,line('M4 8V-12L15-8',3.5,c)+`<ellipse cx="-1" cy="9" rx="6" ry="4.500" fill="${c}" stroke="none"/>`);
const pad=(x,y,turn,fill,dark)=>at(x,y,1,shape('M-7 26V12Q-14 9-13 0-14-9-7-11-5-17 1-16 7-16 8-10 14-8 13 0 14 9 7 12V26Z',fill)+`<g fill="${dark}" stroke="none"><ellipse cx="0" cy="4" rx="5.600" ry="4.600"/><ellipse cx="-7.500" cy="-4" rx="2.300" ry="2.800"/><ellipse cx="0" cy="-9" rx="2.300" ry="2.800"/><ellipse cx="7.500" cy="-4" rx="2.300" ry="2.800"/></g>`,turn);
export const swingIcons=
  // The frame, and she comes flying out of it.
  icon('swing-ride',line('M8 61 17 5M56 61 47 5',4.5,wood)+line('M12 6H52',5.500,wood)+`<g transform="translate(27 45) rotate(-16)">${line('M-7-39V-1M9-39V-1',2.400,grey)}${board}${rider}</g>`)+
  // Feet ahead, and up it goes.
  icon('swing-pump',`<g transform="translate(24 50) rotate(-20)">${ropes(46)}${board}${rider}</g>`+shape('M50 3 62 17H55V32H45V17H38Z',sun)+line('M6 60Q28 64 50 50',3,teal))+
  // «Профи»: up there, and a row of stars.
  icon('swing-top',line('M22 2 12 34M40 2 30 34',2.6,grey)+`<g transform="translate(21 36) rotate(17)">${board}${rider}</g>`+star(46,14,.62)+star(55,30,.52)+star(54,47,.44)+line('M4 58Q24 62 42 54',3,teal))+
  // Two hands against the seat.
  icon('swing-push',`<g transform="translate(42 48) rotate(-10)">${ropes(46)}${board}${at(1,-15,1.08,face())}${shape('M-6-2C-8-9-4-10 1-10 6-10 8-8 7-2Z','#ff8fb4')}</g>`+shape('M3 30Q3 25 9 26L20 30 17 23Q17 18 22 20L31 32 31 42 24 47 10 45Q2 42 3 30Z',skin)+line('M11 34H20M11 39H20',2.200)+line('M4 53H15M8 59H20',3,teal))+
  // For the scale: only the seat.
  icon('swing-seat',line('M19 6V40M45 6V40',4,grey)+shape('M8 38H56V51H8Z',green)+line('M20 45H22M31 45H33M42 45H44',3))+
  icon('swing-wake',`<g transform="translate(24 52)">${ropes(48)}${board}${shape('M-7-2C-10-14-6-17-1-17 5-17 8-13 8-3Z','#ff8fb4')}${at(1,-24,1.05,face(true),14)}</g>`+line('M44 6H55L45 17H56',4,teal)+line('M50 24H58L51 32H59',3.200,teal))+
  // Out of the seat and through the air, and there stands the flag.
  icon('swing-fly',shape('M2 60Q32 50 62 60V63H2Z',green)+line('M4 44Q16 6 40 24',3,teal)+at(33,27,.95,shape('M-9 8C-10-1-5-4 0-4S10-1 9 8Z','#ff8fb4')+line('M-8 3-17-5M8 3 17-6',4.5,'#ff8fb4')+line('M-4 9-10 17M4 9 9 17',5,'#6fc3b4')+at(0,-10,.95,face()),16)+line('M54 58V34',3.500)+shape('M54 33 41 38 54 44Z',red))+
  icon('swing-tune',`<g transform="translate(24 53) rotate(-9)">${ropes(50)}${board}${rider}</g>`+note(47,18,.85,red)+note(52,43,.65,teal))+
  icon('swing-paws',line('M8 3V20M56 3V20',2.600,grey)+pad(19,34,18,'#d3c9cd','#6a5c69')+pad(45,34,-18,milk,'#8b7b77')+star(32,11,.66)+line('M18 9 21 13M46 9 43 13',3,teal));
