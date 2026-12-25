import * as T from 'three';
import {seed} from '../kit.js';
import {sculpt} from './items.js';
import {floorY,props,blocks} from './layout.js';

const {PI,sin,cos,min,max,abs,sqrt,hypot,atan2,exp,sign,round}=Math,tau=PI*2;
const clamp=x=>x<0?0:x>1?1:x;
const smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
const wrap=a=>atan2(sin(a),cos(a));

// Four flocks. Whoever comes too close sends the whole flock up: it circles over
// the yard and comes down again, at its own place or at another free one.
export const sizes=[6,5,6,5];
export const reach={dog:2.1,girl:1.1};
export const airTime=14;
// The climb is slow enough to be watched before it leaves the picture.
const spread=1.05,rise=3.2,descent=2.9;
// Paved places where a flock may also land, in addition to the four from layout.
export const spare=[{x:-6.1,z:-3.4},{x:3.1,z:2.2},{x:13.9,z:10.6},{x:8.6,z:25.4}];
// And a clever one who lives by herself: she sits on a bench and looks at everybody. A flock of one,
// but no errand of anybody: she is not in `flocks`. `ax`, `az`: along the bench.
export const seats=props.filter(p=>p.kind==='bench').map(p=>({x:p.x+(p.w<p.d?sign(sin(p.ry))*.03:0),z:p.z,y:p.h,ax:p.w>p.d?1:0,az:p.w>p.d?0:1,fx:round(sin(p.ry)),fz:round(cos(p.ry)),long:max(p.w,p.d)/2-.42}));
export const loner=22;
// The loop stays above the spruce and inside the courtyard walls.
// Whatever is taller than a frightened pigeon: she goes round it.
const walls=blocks.filter(b=>b.h>2&&b.x1-b.x0>.5&&b.z1-b.z0>.5);
const loop={x:2,z:-1.5,rx:8.2,rz:12.4,y:9.4,speed:tau/11.2};

// ---- Shapes, facing +Z with the feet at zero
const grey=0x93a1ba,slate=0x5a6681,pale=0xc3ccdb;
export function birdBody(){
  const m=sculpt(),dark=new T.Color(slate),light=new T.Color(pale);
  m.add(new T.SphereGeometry(1,9,6).scale(.084,.086,.128).rotateX(-.3).translate(0,.142,-.012),grey,
    (p,n,c)=>{c.lerp(light,clamp(-n.y*.8+.1)*.7);if(p.z>.05)c.lerp(dark,.35)});
  m.add(new T.BoxGeometry(.074,.017,.115).rotateX(-.14).translate(0,.125,-.158),slate,(p,n,c)=>{if(p.z>-.13)c.lerp(light,.55)});
  for(const s of [1,-1]){
    bare(m.add(new T.CylinderGeometry(.0085,.0085,.075,4,1,true).translate(s*.034,.04,.006),0xef6d5e));
    bare(m.add(new T.ConeGeometry(.026,.05,3,1).rotateX(PI/2).scale(1,.24,1).translate(s*.034,.007,.022),0xef6d5e))
  }
  return finish(m)
}
export function birdHead(){
  const m=sculpt(),green=new T.Color(0x2fbd90),violet=new T.Color(0xa463cf),crown=new T.Color(0x7d8dab);
  // One smooth line from the breast to the crown, leaning forward at the top.
  const g=new T.LatheGeometry([[.03,-.038],[.057,-.016],[.057,.008],[.046,.034],[.0385,.056],[.0425,.076],[.0475,.098],[.0415,.124],[.024,.141],[0,.146]]
    .map(p=>new T.Vector2(...p)),9),p=g.attributes.position;
  for(let i=0;i<p.count;i++)p.setZ(i,p.getZ(i)*1.05+.021*smooth(p.getY(i)*11));
  g.computeVertexNormals();
  // The neck shimmers from violet at the breast to green under the cheeks.
  m.add(g,grey,(p,n,c)=>{
    const k=p.y+.012*n.z;
    c.lerp(violet,smooth((k+.017)*42)).lerp(green,smooth((k-.017)*44)).lerp(crown,smooth((k-.06)*60))
  });
  const add=(g,c)=>bare(m.add(g,c));
  add(new T.ConeGeometry(.0145,.046,5).rotateX(PI/2+.2).translate(0,.088,.088),0x4a4652);
  add(new T.SphereGeometry(1,5,3).scale(.014,.0105,.013).translate(0,.098,.07),0xfff4ea);
  for(const s of [1,-1]){
    const eye=(r,c,out,n,y=.106,z=0)=>add(new T.CircleGeometry(r,n).rotateY(s*1.12).translate(s*(.0415+out*.9),y,.0425+z+out*.43),c);
    eye(.0185,0xff9a3d,.003,9);eye(.0125,0x2b2230,.0052,8);eye(.0045,0xffffff,.0074,4,.1115,.003)
  }
  return finish(m)
}
// The right wing, spread along +X. It is hollow below, so that the folded wing
// hugs the flank. The left one is its mirror image, see the shader below.
export function birdWing(){
  const m=sculpt(),edge=[[0,.03],[.07,.043],[.135,.034],[.2,.004],[.236,-.036],[.176,-.062],[.105,-.084],[.034,-.08],[-.008,-.03]];
  const top=[.085,.012,-.02],n=edge.length,droop=(x,z)=>-3*(z+.02)**2-2*max(0,x-.05)**2;
  const pos=[],idx=[];
  for(const s of [1,-1]){
    const o=pos.length/3;pos.push(top[0],s>0?top[1]:.001,top[2]);
    for(const [x,z] of edge)pos.push(x,droop(x,z),z);
    for(let i=0;i<n;i++){const a=o+1+i,b=o+1+(i+1)%n;s>0?idx.push(o,a,b):idx.push(o,b,a)}
  }
  const mesh=(pos,idx)=>{
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);
    g.setAttribute('uv',new T.Float32BufferAttribute(new Array(pos.length/3*2).fill(0),2));g.computeVertexNormals();return g
  };
  m.add(mesh(pos,idx),0xb9c4d7,(p,k,c)=>{if(p.x>.17)c.setHex(slate)});
  // Height of the upper surface, to lay the pattern exactly on its facets.
  const surface=(x,z)=>{
    for(let i=0;i<n;i++){
      const [ax,az]=edge[i],[bx,bz]=edge[(i+1)%n],ux=ax-top[0],uz=az-top[2],vx=bx-top[0],vz=bz-top[2],d=ux*vz-uz*vx,
        q=((x-top[0])*vz-(z-top[2])*vx)/d,w=(ux*(z-top[2])-uz*(x-top[0]))/d;
      if(q>=-1e-4&&w>=-1e-4)return top[1]*(1-q-w)+droop(ax,az)*q+droop(bx,bz)*w
    }
    return 0
  };
  // Two dark bars, the badge of every rock dove.
  for(const x of [.058,.108]){
    const bar=[],tri=[];
    for(let i=0;i<4;i++){
      const z=-.022-.0165*i;
      for(const e of [-.0105,.0105]){const q=x+e-.18*(z+.045);bar.push(q,surface(q,z)+.0022,z)}
      if(i){const k=i*2;tri.push(k-2,k-1,k,k-1,k+1,k)}
    }
    m.add(mesh(bar,tri),0x3d4560)
  }
  return finish(m)
}
// One loose feather, .2 m long with the quill at zero, curved along +Y. Bigger than
// life: a child has to see it on a nose.
export function makePlume(){
  const m=sculpt(),pos=[],idx=[],n=11;
  for(let i=0;i<=n;i++){
    // A bare quill, a little down, the vane, and a round tip that bends over.
    const u=i/n,v=max(0,(u-.13)/.87),w=u<.12?.0035:.0035+.029*sin(PI*min(1,v**.62*.97+.03))**.62*(i%4===2?.86:1),y=.2*(u-.10*u*u*u),z=.075*u*u*u-.012*sin(PI*u);
    pos.push(-w,y+w*.35,z+w*.30,0,y,z,w*.82,y+w*.35,z+w*.30);
    if(i){const a=i*3;idx.push(a-3,a-2,a,a-2,a+1,a,a-2,a-1,a+1,a-1,a+2,a+1)}
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.setAttribute('uv',new T.Float32BufferAttribute(new Array(pos.length/3*2).fill(0),2));g.computeVertexNormals();
  const tip=new T.Color(0x3f4a69),down=new T.Color(0xffffff);
  // Grey-blue with a dark band, so that it is seen on snow and on a cream-coloured face.
  m.add(g,0x93a6c9,(p,k,c)=>{if(p.y>.12)c.lerp(tip,smooth((p.y-.12)*28));else if(p.y<.072)c.lerp(down,smooth((.072-p.y)*30));if(abs(p.x)<.0005)c.lerp(down,.8)},.1);
  return finish(m)
}
// Feathers can be bleached for the white pigeon; beaks, eyes and feet cannot.
function bare(g){g.userData.bare=true;return g}
function finish(m){
  const plume=[];
  for(const g of m.parts)for(let i=0;i<g.attributes.position.count;i++)plume.push(g.userData.bare?0:1);
  const g=m.merge();g.setAttribute('plume',new T.Float32BufferAttribute(plume,1));return g
}

export function makePigeons(scene,spots,season='summer'){
  const winter=season==='winter',rnd=seed(1709);
  const places=[...spots,...spare].map(p=>({x:p.x,z:p.z,owner:null}));
  const total=sizes.reduce((a,b)=>a+b)+1,branches=seats.map(p=>Object.assign({owner:null},p,{y:p.y+(winter?.055:.006)}));
  const material=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  material.onBeforeCompile=s=>{
    // A mirrored instance turns its faces inside out; turn the normals along.
    s.vertexShader='attribute float plume;\n'+s.vertexShader.replace('#include <beginnormal_vertex>',
      `#include <beginnormal_vertex>
       #ifdef USE_INSTANCING
         objectNormal*=sign(dot(cross(instanceMatrix[0].xyz,instanceMatrix[1].xyz),instanceMatrix[2].xyz));
       #endif`).replace('#include <color_vertex>',
      `#include <color_vertex>
       #ifdef USE_INSTANCING_COLOR
         // A tint above one means a white bird.
         vColor=mix(color*instanceColor,mix(color,vec3(.985,.96,.92),.9),plume*step(1.5,instanceColor.r));
         vColor=mix(color,vColor,plume);
       #endif`)
  };
  const shapes=[birdBody(),birdHead(),birdWing()];
  const [body,head,wing]=shapes.map((g,i)=>{
    const m=new T.InstancedMesh(g,material,total*(i===2?2:1));
    m.name=['PigeonBodies','PigeonHeads','PigeonWings'][i];m.frustumCulled=false;m.receiveShadow=true;
    m.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(m);return m
  });
  const shade=(()=>{
    const g=new T.CircleGeometry(1,12).rotateX(-PI/2),c=new Uint8Array(14*4),k=new T.Color(winter?0x4a5f8d:0x2c3830);
    for(let i=0;i<14;i++)c.set([k.r*255,k.g*255,k.b*255,i?0:165],i*4);
    g.setAttribute('color',new T.BufferAttribute(c,4,true));
    const m=new T.InstancedMesh(g,new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false}),total);
    m.name='PigeonShades';m.frustumCulled=false;m.renderOrder=3;m.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(m);return m
  })();

  // `lens` is where the camera is, see yard-stage.js.
  const api={lens:null};
  // Feathers after a fright: they shoot up with the birds and sail down slowly. They have
  // a chance of their own, so that without a hunt the flocks fly as they always did.
  const plumes=28,loose=[],chance=seed(433),flakes=new T.InstancedMesh(makePlume(),material,plumes),turnQ=new T.Quaternion(),turnE=new T.Euler(),turnM=new T.Matrix4(),spot=new T.Vector3(),wide=new T.Vector3();
  flakes.name='PigeonFeathers';flakes.frustumCulled=false;flakes.visible=false;flakes.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(flakes);
  for(let i=0;i<plumes;i++)loose.push({life:0,age:0,x:0,y:0,z:0,vx:0,vy:0,vz:0,a:0,s:1});
  function shed(x,y,z,n=3,power=1){
    for(const q of loose){
      if(q.life>0)continue;
      if(n--<=0)break;
      const a=chance()*tau,v=(.5+chance()*1.5)*power;
      Object.assign(q,{life:2.6+chance()*1.5,age:0,x,y,z,vx:cos(a)*v,vy:(1.6+chance()*2.2)*power,vz:sin(a)*v,a:chance()*tau,s:.95+.5*chance()})
    }
  }
  function sail(dt){
    let any=false;
    loose.forEach((q,i)=>{
      if(q.life>0&&(q.age+=dt)>q.life)q.life=0;
      let s=0;
      if(q.life>0){
        any=true;
        const drag=exp(-dt*2.4);q.vx*=drag;q.vz*=drag;q.vy+=(-.62-q.vy)*(1-exp(-dt*3.4));
        const lies=q.y<=floorY+.02,swing=sin(q.age*3.1+q.a);
        q.x+=(q.vx+(lies?0:.42*cos(q.age*3.1+q.a)*cos(q.a)))*dt;q.z+=(q.vz+(lies?0:.42*cos(q.age*3.1+q.a)*sin(q.a)))*dt;q.y=max(floorY+.015,q.y+q.vy*dt);
        s=q.s*smooth(q.age*9)*smooth((q.life-q.age)*2.4);
        // Right before the lens a feather would be a dark sail.
        const l=api.lens;if(l)s*=smooth(((q.x-l.x)**2+(q.y-l.y)**2+(q.z-l.z)**2-.35)*1.1);
        turnE.set(lies?PI/2:.75+.6*swing,q.a+(lies?0:q.age*1.1),lies?0:.7*cos(q.age*2.3),'YXZ')
      }
      turnM.compose(spot.set(q.x,q.y,q.z),turnQ.setFromEuler(turnE),wide.set(s,s,s));flakes.setMatrixAt(i,turnM)
    });
    flakes.visible=any;if(any)flakes.instanceMatrix.needsUpdate=true
  }

  const birds=[],flocks=[];
  sizes.concat(1).forEach((n,f)=>{
    const alone=f===sizes.length,at=alone?branches[1]:places[f];
    // `y`: what they stand on. `host`: somebody hunts them just now, see hunt.js: he alone says when they
    // look up and when they fly. `fed`: so long there are crumbs. `tight`: how close together they are.
    const flock={id:f,x:at.x,z:at.z,y:at.y||floorY,home:at,place:at,state:'ground',grounded:true,alone,
      time:0,phase:0,dir:f%2?-1:1,air:0,birds:[],host:null,fed:0,goal:null,play:null,brave:0,tight:1,stay:airTime,guard:-1};
    at.owner=flock;
    for(let i=0;i<n;i++){
      const b={flock,i:birds.length,size:(winter?1.17:1.1)*(.93+.16*rnd()),
        // Around the spot, evenly but not in a row.
        ring:.3+(spread-.3)*sqrt((i+.35+.5*rnd())/n),angle:i*2.4+rnd()*.7+f,
        gx:0,gz:0,tx:0,tz:0,x:0,y:floorY,z:0,yaw:0,roll:0,pitch:0,up:0,delay:0,timer:0,act:'look',step:rnd()*9,
        nod:0,dip:0,look:0,lookTo:0,cock:0,away:0,fold:1,beat:rnd()*9,lane:rnd()*2-1,high:rnd()*2-1,lag:rnd()*2-1,px:0,py:0,pz:0,
        // A leap into the flock throws them apart; `k` is how much a bird is elsewhere, see lend().
        kx:0,ky:0,kz:0,tall:0,alarm:0,k:0,trip:1,twin:null,guest:null};
      flock.birds.push(b);birds.push(b)
    }
    if(alone)api.lone=flock;else flocks.push(flock)
  });
  const colour=new T.Color();
  for(const b of birds){
    const k=.9+.2*rnd(),white=b.i===8;
    white?colour.setRGB(2,2,2):colour.setRGB(k*.99,k,k*(1+.04*rnd()));
    body.setColorAt(b.i,colour);head.setColorAt(b.i,colour);wing.setColorAt(b.i*2,colour);wing.setColorAt(b.i*2+1,colour)
  }
  for(let i=0;i<plumes;i++){const k=.86+.2*chance();i%4?colour.setRGB(k,k,k*1.03):colour.setRGB(2,2,2);flakes.setColorAt(i,colour)}

  const every=flocks.concat(api.lone);
  function seat(b,place){
    // On a bench there is only to and fro.
    if(place.long){const s=sin(b.angle)*place.long;b.gx=place.x+place.ax*s;b.gz=place.z+place.az*s;return}
    const r=b.ring*b.flock.tight;b.gx=place.x+cos(b.angle)*r;b.gz=place.z+sin(b.angle)*r
  }
  function reset(){
    for(const p of places.concat(branches))p.owner=null;
    for(const q of loose)q.life=0;
    for(const b of birds){b.k=b.ky=b.tall=b.alarm=b.cock=b.away=0;b.guest=null}
    for(const f of every){
      Object.assign(f,{host:null,fed:0,goal:null,play:null,brave:0,tight:1,stay:airTime,guard:-1});
      f.place=f.home;f.home.owner=f;f.x=f.place.x;f.z=f.place.z;f.state='ground';f.grounded=true;f.time=0;
      for(const b of f.birds){
        seat(b,f.place);b.x=b.px=b.tx=b.gx;b.z=b.pz=b.tz=b.gz;b.y=b.py=f.y;b.up=0;b.fold=1;b.pitch=b.roll=b.dip=0;
        b.yaw=rnd()*tau;b.act='look';b.timer=rnd()*1.5;b.lookTo=(rnd()-.5)*2
      }
    }
  }
  reset();

  // threats[0] is Lili, everybody else counts as a careful girl. `r` overrides.
  const radius=(q,i)=>q.r||(i?reach.girl:reach.dog);
  function scared(f,threats){
    for(let i=0;i<threats.length;i++){
      // With their beaks in the crumbs they let everybody come nearer.
      const q=threats[i],r=radius(q,i)*(f.brave>0?.4:f.fed>0?.62:1);
      if(hypot(q.x-f.x,q.z-f.z)<r)return true;
      // Nobody waits to be stepped on at the edge of the flock.
      for(const b of f.birds)if((b.x-q.x)**2+(b.z-q.z)**2<(f.brave>0?.05:.2))return true
    }
    return false
  }
  function takeOff(f){
    f.state='air';f.grounded=false;f.time=0;f.place.owner=null;f.stay=airTime;f.fed=0;f.goal=f.play=f.host=null;f.tight=1;f.guard=-1;
    f.phase=atan2((f.z-loop.z)/loop.rz,(f.x-loop.x)/loop.rx)-f.dir*loop.speed*.9;
    for(const b of f.birds){b.delay=rnd()*.32;b.gx=b.x;b.gz=b.z;b.act='fly';b.kx=b.ky=b.kz=0;b.cock=b.away=0}
  }
  // A cat lands at p: the whole flock bursts up around him, at this very moment. Whoever
  // sits on his side leaves to the left or to the right, never through him.
  let sent=0;
  // `into`: they have seen him first and burst right into his face, round and round his head.
  function scatter(f,p,from,into){
    if(!f||f.state!=='ground')return false;
    takeOff(f);if(!f.alone)sent++;f.cat=from||null;f.near=into?.44:f.alone?.5:.75;
    const cx=from?from.x-p.x:0,cz=from?from.z-p.z:0,l=hypot(cx,cz)||1;
    for(const b of f.birds){
      let x=b.x-p.x,z=b.z-p.z,d=hypot(x,z);
      if(d<.04){x=sin(b.i*2.4);z=cos(b.i*2.4);d=1}
      x/=d;z/=d;
      const to=(x*cx+z*cz)/l;
      if(into&&from){
        const s=b.i%2?1:-1,r=.85+.3*chance();b.kx=from.x-b.x-x*.2-z*r*s*.7;b.kz=from.z-b.z-z*.2+x*r*s*.7;b.ky=.25+.5*chance();b.delay=chance()*.16;b.gust=1;
        if(!b.k)shed(b.x,.3,b.z,4);continue
      }
      b.gust=0;
      if(to>-.1&&from){const s=x*cz-z*cx>0?1:-1;x=(s*cz-cx*.25)/l;z=(-s*cx-cz*.25)/l}
      // From a bench there is a wall not far: that one goes up rather than to the side.
      const r=f.alone?.45:1.35+.9*chance();b.kx=x*r;b.kz=z*r;b.ky=(f.alone?1:.55)+.6*chance();b.delay=chance()*.07;
      if(!b.k)shed(b.x,.25,b.z,3)
    }
    return true
  }
  // One bird has heard something: up goes the head, and it looks at him.
  function alert(b,p,seconds=1.2){b.alarm=seconds;b.act='look';b.timer=seconds;b.lookTo=max(-1.7,min(1.7,wrap(atan2(p.x-b.x,p.z-b.z)-b.yaw)))}
  // A bark sends up who is near, a meow only makes them look up.
  function shout(x,z,soft){
    for(const f of every){
      const r=hypot(f.x-x,f.z-z);if(f.state!=='ground'||r>(soft?9:6.5))continue;
      if(f.host){if(f.host.noise)f.host.noise(x,z,!!soft);continue}
      if(!soft)f.bang=f.bang>0?f.bang:.02+r/13;else for(const b of f.birds)if(b.act!=='fly'){b.act='look';b.timer=1+rnd()}
    }
  }
  const quiet=(p,threats)=>{
    for(let i=0;i<threats.length;i++)if(hypot(threats[i].x-p.x,threats[i].z-p.z)<(i?2.6:4.2))return false;
    return true
  };
  // Among the free places take the one lying just ahead on the loop.
  function choose(f,threats){
    let best=null,score=Infinity;
    for(const p of f.alone?branches:places){
      if(p.owner||!quiet(p,threats))continue;
      const ahead=wrap(atan2((p.z-loop.z)/loop.rz,(p.x-loop.x)/loop.rx)-f.phase-f.dir*loop.speed*descent*.6);
      const s=abs(ahead)-(p===f.home?.7:0)+rnd()*.5;
      if(s<score){score=s;best=p}
    }
    return best
  }
  function think(f,dt,threats){
    f.time+=dt;
    if(f.fed>0)f.fed=max(0,f.fed-dt);if(f.brave>0)f.brave=max(0,f.brave-dt);
    if(f.goal)drift(f,dt);
    if(f.play&&(f.play.t+=dt)>f.play.time)f.play=null;
    if(f.state==='ground'){
      if(f.host||f.play){f.bang=0;return 0}
      if(f.tight<1&&!f.fed)f.tight=min(1,f.tight+dt*.2);
      // A bark needs a moment to get here.
      const heard=f.bang>0&&(f.bang-=dt)<=0;
      if(!heard&&!scared(f,threats))return 0;
      f.bang=0;takeOff(f);return f.alone?0:1
    }
    f.phase+=f.dir*loop.speed*dt;
    if(f.state==='air'){
      if(f.time<f.stay-descent)return 0;
      const p=choose(f,threats);
      if(!p)return 0;
      f.state='landing';f.place=p;p.owner=f;f.x=p.x;f.z=p.z;f.y=p.y||floorY;
      for(const b of f.birds){seat(b,p);b.delay=rnd()*.7}
      f.time=0;return 0
    }
    // Somebody stands below: turn back up without counting it as a new fright.
    if(!quiet(f,threats)){
      let low=1;for(const b of f.birds)low=min(low,b.up);
      if(low>.12&&scared(f,threats)){f.state='air';f.time=f.stay-descent-2.5;f.place.owner=null;for(const b of f.birds)b.delay=0;return 0}
    }
    let down=true;for(const b of f.birds)down=down&&b.up<=0;
    if(down){
      f.state='ground';f.grounded=true;f.time=0;
      for(const b of f.birds){b.act='look';b.timer=.3+rnd();b.tx=b.gx;b.tz=b.gz}
    }
    return 0
  }

  // ---- A flock that is hunted or fed, see hunt.js. The whole flock walks to a new spot. It is not one of
  // the places, so whatever was theirs is free again.
  function drift(f,dt){
    const g=f.goal,x=g.x-f.x,z=g.z-f.z,d=hypot(x,z);
    if(f.state!=='ground'||d<.03){if(d<.03||f.state==='air')f.goal=null;return}
    if(f.place.owner===f)f.place.owner=null;
    const v=min(d,g.v*dt);f.x+=x/d*v;f.z+=z/d*v;f.place={x:f.x,z:f.z,y:f.y,owner:f}
  }
  // In the middle of a joke nobody runs after crumbs.
  function herd(f,x,z,v=.8){if(f&&f.state==='ground'&&!f.alone&&!f.play)f.goal={x,z,v}}
  function feed(f,x,z,seconds){if(!f||f.state!=='ground')return;f.fed=seconds;f.tight=min(f.tight,.62);herd(f,x,z,1.15)}
  // `h.noise(x,z,soft)`: somebody has barked, or said «мяу». null: they are their own again.
  function host(f,h){
    if(!f)return;f.host=h;
    if(h)f.tight=.72;else{f.guard=-1;for(const b of f.birds)b.away=0}
  }
  // It is quiet again down there: they do not stay up as long as they wanted to.
  function hurry(f){if(f&&f.state==='air')f.stay=min(f.stay,f.time+1.5)}
  // On another screen they are somewhere else: over there they come down at once.
  function summon(f,x,z){
    if(f.alone){const p=branches.slice().sort((a,b)=>hypot(a.x-x,a.z-z)-hypot(b.x-x,b.z-z))[0];if(f.state==='ground'&&f.place===p)return;f.place.owner=null;f.place=p;p.owner=f;f.y=p.y;x=p.x;z=p.z}
    else{if(f.state==='ground'&&hypot(f.x-x,f.z-z)<2.6){herd(f,x,z,1.4);return}if(f.place.owner===f)f.place.owner=null;f.place={x,z,owner:f};f.y=floorY}
    f.x=x;f.z=z;f.goal=f.play=null;
    if(f.state==='ground'){f.phase=atan2((z-loop.z)/loop.rz,(x-loop.x)/loop.rx);for(const b of f.birds)b.up=.42}
    f.state='landing';f.grounded=true;f.time=9;
    for(const b of f.birds){seat(b,f.place);b.up=min(b.up,.42);b.delay=0;b.act='fly';b.ky=0}
  }
  // What they do when he has landed on his belly in front of them: 1 all stand in a row and turn their
  // heads, 2 the boldest one picks at his nose, 3 they laugh, 4 they hop aside and he slides through.
  function perform(f,kind,x,z,h,time=3){if(f&&f.state==='ground'){f.goal=null;f.brave=time+4;f.play={kind,x,z,h,time,t:0}}}
  const spotOf={x:0,z:0,face:0};
  function stagePlace(b){
    const {kind,x,z,h,t}=b.flock.play,n=b.flock.birds.length,j=b.flock.birds.indexOf(b),mid=(n-1)/2;
    let r=.98,a=h+(j-mid)*(n>4?.34:.42);
    if(kind===2&&j===(n>>1))r=t<.7?.98:.42;else if(kind===2&&abs(j-(n>>1))<1.1)a+=.16*sign(j-(n>>1));
    if(kind===4){const s=j%2?1:-1,far=.55+.3*(j>>1),c=.62;spotOf.x=x+sin(h)*far+cos(h)*c*s;spotOf.z=z+cos(h)*far-sin(h)*c*s}
    else{spotOf.x=x+sin(a)*r;spotOf.z=z+cos(a)*r}
    if(b.flock.alone){spotOf.x=b.x;spotOf.z=b.z}
    spotOf.face=atan2(x-spotOf.x,z-spotOf.z);return spotOf
  }
  function stride(b,x,z,v,dt){
    const dx=x-b.x,dz=z-b.z,d=hypot(dx,dz);if(d<.025)return true;
    b.yaw+=wrap(atan2(dx,dz)-b.yaw)*(1-exp(-dt*12));const s=min(d,v*dt);b.x+=dx/d*s;b.z+=dz/d*s;b.step+=s*30;return false
  }
  // Hunted, fed, or in the middle of a joke: beaks down, unless one is told to look up.
  function graze(b,dt){
    const f=b.flock,p=f.play;let peck=0,look=0,cock=0,walks=false;
    b.timer-=dt;b.up=0;b.y=f.y;b.roll*=exp(-dt*9);b.pitch*=exp(-dt*9);b.fold+=(1-b.fold)*(1-exp(-dt*11));b.alarm=max(0,b.alarm-dt);
    if(p){
      // The one on the bench stays up there.
      const q=stagePlace(b),there=f.alone||stride(b,q.x,q.z,p.kind===4?2.6:p.kind===2?1.5:1.25,dt);walks=!there;
      // Round him, never over him: here is his nose, and there the rest of him.
      if(!f.alone&&p.kind!==4)for(const back of [0,.34]){const cx=p.x-sin(p.h)*back,cz=p.z-cos(p.h)*back,dx=b.x-cx,dz=b.z-cz,d=hypot(dx,dz)||.01;if(d<.4){b.x=cx+dx/d*.4;b.z=cz+dz/d*.4}}
      if(p.kind===4)b.y=f.y+.17*abs(sin(min(1,p.t/.34)*PI));
      if(there){
        b.yaw+=wrap(q.face-b.yaw)*(1-exp(-dt*11));const t=p.t+(p.kind===1?0:b.i*.13);
        if(p.kind===1||p.kind===4)cock=.62*(sin(t*3.6)>0?1:-1)*smooth(p.t*2-.8);
        else if(p.kind===3){peck=.16+.16*sin(t*19);b.y=f.y+.045*abs(sin(t*9.5));b.fold=1-.10*abs(sin(t*19))}
        else if(b.flock.birds.indexOf(b)===(b.flock.birds.length>>1))peck=.30+.34*max(0,sin(p.t*11));else cock=.5
      }
    }else if(f.guard===b.i){
      // The guard turns in jerks, first the head and then the rest. Where to, says hunt.js.
      const d=wrap(b.watch-b.yaw);look=max(-1.2,min(1.2,d*1.4));if(abs(d)>.05){b.yaw+=d*(1-exp(-dt*7));walks=abs(d)>.3}b.tall+=(.9-b.tall)*(1-exp(-dt*9))
    }else{
      seat(b,f.place);
      if(b.timer<=0){b.timer=1.4+chance()*2.4;b.angle+=(chance()-.5)*(f.alone?2:.7)}
      walks=!(b.alarm>0)&&!stride(b,b.gx,b.gz,f.goal?f.goal.v*1.35:f.fed?.9:.34,dt);
      if(b.alarm>0)look=b.lookTo;else if(!walks||f.fed&&hypot(b.gx-b.x,b.gz-b.z)<.3)peck=.50+.5*abs(sin(b.timer*8.2+b.i))
    }
    b.act=walks?'walk':peck?'peck':'look';if(!(f.guard===b.i))b.tall+=((b.alarm>0?1:p&&p.kind<3?.4:0)-b.tall)*(1-exp(-dt*(b.alarm>0?7:12)));
    b.nod+=((walks?.017-.034*abs((b.step/tau%1)*2-1):0)-b.nod)*(1-exp(-dt*24));
    b.dip+=(peck-b.dip)*(1-exp(-dt*(b.alarm>0?9:19)));b.look+=(look-b.look)*(1-exp(-dt*13));b.cock+=(cock-b.cock)*(1-exp(-dt*12))
  }

  // ---- One bird
  function potter(b,dt,threats){
    const f=b.flock;
    if(f.host||f.fed>0||f.play){graze(b,dt);return}
    b.cock*=exp(-dt*9);
    b.timer-=dt;b.up=0;b.y=f.y;b.roll*=exp(-dt*9);b.pitch*=exp(-dt*9);b.fold+=(1-b.fold)*(1-exp(-dt*11));
    if(b.act==='walk'){
      const dx=b.tx-b.x,dz=b.tz-b.z,d=hypot(dx,dz);
      if(d<.03||b.timer<-2){b.act='look';b.timer=.25+rnd()*.6}
      else{
        b.yaw+=wrap(atan2(dx,dz)-b.yaw)*(1-exp(-dt*8));
        const v=min(d,.34*dt);b.x+=dx/d*v;b.z+=dz/d*v;b.step+=v*34
      }
    }else if(b.timer<=0){
      const k=rnd();
      if(k<.46){b.act='peck';b.timer=.9+rnd()*1.3}
      else if(k<.74){b.act='look';b.timer=.5+rnd()*1.1;b.lookTo=(rnd()-.5)*2.3}
      else{
        // A new place near the old one, and rather away from the visitors.
        const a=rnd()*tau,r=spread*sqrt(rnd());let x=f.place.x+cos(a)*r,z=f.place.z+sin(a)*r;
        if(f.alone){const s=(2*rnd()-1)*f.place.long;x=f.place.x+f.place.ax*s;z=f.place.z+f.place.az*s}
        for(let i=0;i<threats.length;i++)if(hypot(threats[i].x-x,threats[i].z-z)<1.3){x=b.x;z=b.z}
        b.tx=x;b.tz=z;b.act='walk';b.timer=4;b.lookTo=0
      }
    }
    // The head stays still in the air while the body walks from under it.
    const stride=b.step/tau%1;
    b.nod+=((b.act==='walk'?.017-.034*abs(stride*2-1):0)-b.nod)*(1-exp(-dt*24));
    const want=b.act==='peck'?.52+.48*abs(sin(b.timer*8.5)):0;
    b.dip+=(want-b.dip)*(1-exp(-dt*19));
    // Pigeons look round in jerks.
    b.look+=(((b.act==='look'?b.lookTo:0))-b.look)*(1-exp(-dt*17));
    b.alarm=max(0,b.alarm-dt);b.tall+=((b.alarm>0?1:0)-b.tall)*(1-exp(-dt*15))
  }
  function fly(b,dt,t){
    const f=b.flock;
    if(f.state==='air'){
      if(b.up<=0&&f.time<b.delay)return;
      // Round his head they stay for a moment, before they leave.
      b.up=min(1,b.up+dt/rise*(b.gust&&f.time<1.2?.16:1))
    }else if(f.time>=b.delay)b.up=max(0,b.up-dt/descent);
    const p=f.phase-b.lag*.17-f.dir*.02,w=1+.085*b.lane+.03*sin(t*.9+b.i);
    const ox=loop.x+cos(p)*loop.rx*w,oz=loop.z+sin(p)*loop.rz*w,oy=loop.y+b.high*.85+.45*sin(t*.7+b.i*1.3);
    const h=smooth(f.alone?max(0,b.up*1.25-.25):b.up),v=smooth(f.alone?min(1,b.up*1.5):b.up**(f.state==='air'?.85:.74));
    b.x=b.gx+(ox-b.gx)*h;b.z=b.gz+(oz-b.gz)*h;b.y=f.y+(oy-f.y)*v;b.tall*=.8;
    if(b.ky&&f.state==='air'){const q=(1-exp(-max(0,f.time-b.delay)*5.2))*(1-smooth(b.up*1.25));let kx=b.kx,kz=b.kz;
      // Round and round his head.
      if(b.gust){const a=(b.i%2?1:-1)*(f.time-b.delay)*3.4,c=cos(a),s=sin(a),ox=b.gx+kx-f.cat.x,oz=b.gz+kz-f.cat.z;kx=f.cat.x+ox*c-oz*s-b.gx;kz=f.cat.z+ox*s+oz*c-b.gz}
      b.x+=kx*q;b.y+=b.ky*q;b.z+=kz*q;
      // And round the cat, who is in the air as well: nobody is ever touched.
      const c=f.cat,e=c&&b.up<.7?f.near*smooth((f.time-b.delay)*7):0,dy=e?b.y+.1-c.y-.2:9;
      if(abs(dy)<e){
        const dx=b.x-c.x,dz=b.z-c.z,d=hypot(dx,dz)||.01,wide=sqrt(e*e-dy*dy);
        if(d<wide){b.x=c.x+dx/d*wide;b.z=c.z+dz/d*wide}
      }
    }
    // Never right through the lens: a wing would fill the whole picture.
    const l=api.lens;
    if(l&&b.ky&&b.up<.8){const x=b.x-l.x,y=b.y-l.y,z=b.z-l.z,n=sqrt(x*x+y*y+z*z)||.01;if(n<1.6){const s=1.6/n;b.x=l.x+x*s;b.y=max(b.y,l.y+abs(y)*s);b.z=l.z+z*s}}
    if(b.ky&&b.up<.8)for(const q of walls){
      const x0=q.x0-.14,x1=q.x1+.14,z0=q.z0-.14,z1=q.z1+.14;if(b.y>q.h||b.x<x0||b.x>x1||b.z<z0||b.z>z1)continue;
      const w=b.x-x0,e=x1-b.x,n=b.z-z0,s=z1-b.z,l=min(w,e,n,s);if(l===w)b.x=x0;else if(l===e)b.x=x1;else if(l===n)b.z=z0;else b.z=z1
    }
    const vx=(b.x-b.px)/dt,vy=(b.y-b.py)/dt,vz=(b.z-b.pz)/dt,s=hypot(vx,vz);
    if(s>.5){
      const turn=wrap(atan2(vx,vz)-b.yaw)*(1-exp(-dt*(b.ky&&b.up<.25?15:7)));
      b.yaw+=turn;b.roll+=(max(-.75,min(.75,-turn/dt*.4))-b.roll)*(1-exp(-dt*5))
    }
    // Climbing and braking both raise the breast.
    const brake=f.state==='landing'?clamp(1-b.up*2.6):0;
    b.pitch+=(max(-1,min(.35,-atan2(vy,s+1.5)*.8*(vy>0?1:.35)-.75*brake))-b.pitch)*(1-exp(-dt*8));
    // Hard strokes near the ground, a few lazy ones and a glide at the top.
    const effort=max(1-smooth(b.up*1.05),brake),glide=smooth(sin(t*.8+b.i*.9)*2-.2)*(1-effort);
    b.beat+=dt*tau*(5.2+3.6*effort);b.stroke=(.42+.62*effort)*(1-glide);b.rest=.22*glide+.12;
    b.fold+=((b.up>0?0:1)-b.fold)*(1-exp(-dt*(b.up>0?26:9)));
    b.dip+=(-.06-b.dip)*(1-exp(-dt*9));b.look+=-b.look*(1-exp(-dt*9));b.nod*=.8
  }

  // ---- Matrices are written directly: a frame creates nothing.
  const B=body.instanceMatrix.array,H=head.instanceMatrix.array,W=wing.instanceMatrix.array,S=shade.instanceMatrix.array;
  const m=new Float32Array(9);
  function write(out,i,ax,ay,az,bx,by,bz,cx,cy,cz,x,y,z){
    i*=16;out[i]=ax;out[i+1]=ay;out[i+2]=az;out[i+3]=0;out[i+4]=bx;out[i+5]=by;out[i+6]=bz;out[i+7]=0;
    out[i+8]=cx;out[i+9]=cy;out[i+10]=cz;out[i+11]=0;out[i+12]=x;out[i+13]=y;out[i+14]=z;out[i+15]=1
  }
  // Place a child given in the frame of the bird: columns a, b, c and origin o.
  function child(out,i,b,ax,ay,az,bx,by,bz,cx,cy,cz,x,y,z){
    write(out,i,m[0]*ax+m[3]*ay+m[6]*az,m[1]*ax+m[4]*ay+m[7]*az,m[2]*ax+m[5]*ay+m[8]*az,
      m[0]*bx+m[3]*by+m[6]*bz,m[1]*bx+m[4]*by+m[7]*bz,m[2]*bx+m[5]*by+m[8]*bz,
      m[0]*cx+m[3]*cy+m[6]*cz,m[1]*cx+m[4]*cy+m[7]*cz,m[2]*cx+m[5]*cy+m[8]*cz,
      m[0]*x+m[3]*y+m[6]*z+b.x,m[1]*x+m[4]*y+m[7]*z+b.y,m[2]*x+m[5]*y+m[8]*z+b.z)
  }
  function draw(b){
    const pitch=b.pitch+.4*max(0,b.dip),cy=cos(b.yaw),sy=sin(b.yaw),cp=cos(pitch),sp=sin(pitch),cr=cos(b.roll),sr=sin(b.roll),s=b.size;
    // Yaw, then pitch, then roll. The columns are right, up and forward.
    m[0]=(cy*cr+sy*sp*sr)*s;m[1]=cp*sr*s;m[2]=(-sy*cr+cy*sp*sr)*s;
    m[3]=(-cy*sr+sy*sp*cr)*s;m[4]=cp*cr*s;m[5]=(sy*sr+cy*sp*cr)*s;
    m[6]=sy*cp*s;m[7]=-sp*s;m[8]=cy*cp*s;
    write(B,b.i,m[0],m[1],m[2],m[3],m[4],m[5],m[6],m[7],m[8],b.x,b.y,b.z);
    // Bowing slides the neck forward, so that the beak meets the ground.
    const d=max(0,b.dip),a=1.42*d-pitch*.75*(1-d),ca=cos(a),sa=sin(a),cl=cos(b.look),sl=sin(b.look);
    // `cock`: the head to one side, «м-м?»
    const o=b.cock||0,co=cos(o),so=sin(o);
    if(o)child(H,b.i,b,cl*co,sl*sa*co+ca*so,-sl*ca*co+sa*so,-cl*so,ca*co-sl*sa*so,sa*co+sl*ca*so,sl,-cl*sa,cl*ca,0,.178-.042*d+.032*b.tall,.062+b.nod+.03*d);
    else child(H,b.i,b,cl,sl*sa,-sl*ca,0,ca,sa,sl,-cl*sa,cl*ca,0,.178-.042*d+.032*b.tall,.062+b.nod+.03*d);
    // The leading edge v and the span u, from spread to folded along the flank.
    const k=smooth(b.fold),flap=(b.stroke||0)*sin(b.beat)+(b.rest||0);
    for(let j=0;j<2;j++){
      const q=j?-1:1;
      let ux=q*cos(flap)*(1-k),uy=sin(flap)*(1-k)-.1*k,uz=-.12*(1-k)-k,vx=q*.2*k,vy=.18*sin(b.beat+1.2)*(1-k)*(b.stroke||0)-.96*k,vz=(1-k)+.1*k;
      let l=1/hypot(ux,uy,uz);ux*=l;uy*=l;uz*=l;
      l=ux*vx+uy*vy+uz*vz;vx-=l*ux;vy-=l*uy;vz-=l*uz;l=1/hypot(vx,vy,vz);vx*=l;vy*=l;vz*=l;
      const w=1+.28*(1-k);
      child(W,b.i*2+j,b,ux*w,uy*w,uz*w,q*(vy*uz-vz*uy),q*(vz*ux-vx*uz),q*(vx*uy-vy*ux),vx*w,vy*w,vz*w,q*(.062+.0225*k),.158-.013*k,.028+.018*k)
    }
    // On her bench she has her shade under her feet.
    const g=b.flock&&b.flock.alone&&b.up<=0?b.flock.y:floorY,r=.135*s*clamp(1.15-(b.y-g)*.42);
    write(S,b.i,r,0,0,0,1,0,0,0,r*1.05,b.x,g+.004,b.z)
  }

  // ---- A bird that is a guest somewhere, see hunt.js: `guest` says where. Its flock keeps
  // its place, and this twin flies over, walks about there and flies back.
  function lend(b,dt,t){
    const g=b.guest,q=b.twin||(b.twin={i:b.i,size:b.size,x:0,y:0,z:0,yaw:0,pitch:0,roll:0,dip:0,look:0,nod:0,tall:0,fold:1,beat:0,stroke:0,rest:0,step:0,ex:0,ey:0,ez:0,ea:0,far:0});
    if(g&&!b.k){
      for(const key of ['x','y','z','yaw','pitch','roll','dip','look','nod','fold','beat'])q[key]=b[key];
      q.ex=g.x;q.ey=g.y;q.ez=g.z;q.ea=g.yaw;
      // `now`: somebody has got hold of her. She stays right here, in his paws.
      if(g.now){b.k=1;q.ex=b.x;q.ey=b.y;q.ez=b.z}
      b.trip=max(.85,min(2.3,hypot(g.x-b.x,g.z-b.z)/11))
    }else if(!g&&b.k===1)b.trip=max(.85,min(2.3,hypot(q.x-b.x,q.z-b.z)/11));
    b.k=max(0,min(1,b.k+(g?dt:-dt)/b.trip));
    if(g){
      // A new place only a few steps on is walked to, not jumped to.
      const dx=g.x-q.ex,dz=g.z-q.ez,d=hypot(dx,dz),s=d>.02&&d<3?min(1,(g.now?9:4.2)*dt/d):1;
      q.ex+=dx*s;q.ez+=dz*s;q.ey+=(g.y-q.ey)*(1-exp(-dt*(g.now?30:14)));q.ea=g.yaw
    }
    const k=smooth(b.k),px=q.x,py=q.y,pz=q.z,d=hypot(q.ex-b.x,q.ez-b.z),flies=b.k<1||!!g&&g.air;
    q.x=b.x+(q.ex-b.x)*k;q.z=b.z+(q.ez-b.z)*k;q.y=b.y+(q.ey-b.y)*k+4*b.k*(1-b.k)*(b.flock.state==='ground'?min(2.4,.5+d*.22):1.5);
    // Never right through the lens: a wing would fill the whole picture.
    const l=api.lens;
    if(l&&flies){const x=q.x-l.x,y=q.y-l.y,z=q.z-l.z,n=sqrt(x*x+y*y+z*z)||.01;if(n<1.25){const s=1.25/n;q.x=l.x+x*s;q.y=max(q.y,l.y+abs(y)*s);q.z=l.z+z*s}}
    const vx=(q.x-px)/dt,vz=(q.z-pz)/dt,vy=(q.y-py)/dt,v=hypot(vx,vz),low=clamp(1-(q.y-q.ey)*1.4);
    const course=flies&&v>.6&&!(g&&b.k===1)?atan2(vx,vz):g?q.ea:b.yaw,turn=wrap(course-q.yaw)*(1-exp(-dt*(flies?8:14)));
    q.yaw+=turn;q.roll+=((flies&&b.k<1?max(-.7,min(.7,-turn/dt*.35)):0)-q.roll)*(1-exp(-dt*6));
    q.pitch+=((flies?max(-.8,min(.3,-atan2(vy,v+1.5)*.7-.5*low*(b.k<1?1:.3))):0)-q.pitch)*(1-exp(-dt*9));
    q.fold+=((flies?0:1)-q.fold)*(1-exp(-dt*(flies?24:11)));q.beat+=dt*tau*8.2;q.stroke=.92;q.rest=.14;
    const walks=!flies&&g&&g.act==='walk',peck=!flies&&g&&g.act==='peck';
    if(walks)q.step+=min(3.4,g.pace)*dt*30;
    q.nod+=((walks?.017-.034*abs((q.step/tau%1)*2-1):0)-q.nod)*(1-exp(-dt*24));
    q.dip+=((peck?.52+.48*abs(sin(t*4.6+b.i)):!flies&&g&&g.dip?.34*g.dip:flies?-.06:0)-q.dip)*(1-exp(-dt*17));
    q.look+=((!flies&&g?g.look:0)-q.look)*(1-exp(-dt*15));
    q.cock=g&&g.cock||0;q.tall+=((g&&g.tall||0)-q.tall)*(1-exp(-dt*14));draw(q)
  }

  const nobody=[];
  function update(dt,t,threats,guests){
    threats=threats||nobody;
    for(const b of birds)b.guest=null;
    if(guests)for(const g of guests)if(birds[g.i])birds[g.i].guest=g;
    let flew=0;
    const h=max(1e-3,min(dt,.1));
    if(dt>0)for(const f of every)flew+=think(f,h,threats);
    for(const b of birds){
      if(dt>0){
        b.px=b.x;b.py=b.y;b.pz=b.z;
        if(b.flock.state==='ground')potter(b,h,threats);
        else if(b.up<=0&&b.flock.state==='landing')potter(b,h,nobody);
        else{
          fly(b,h,t);
          if(b.up<=0&&b.flock.state==='landing'){b.act='look';b.timer=.4+rnd()*.7;b.lookTo=(rnd()-.5)*2}
        }
      }
      if(b.guest||b.k>0){if(dt>0)lend(b,h,t);else if(b.twin)draw(b.twin);else draw(b)}else draw(b)
    }
    if(dt>0&&(flakes.visible||loose.some(q=>q.life>0)))sail(h);
    flew+=sent;sent=0;
    body.instanceMatrix.needsUpdate=head.instanceMatrix.needsUpdate=wing.instanceMatrix.needsUpdate=shade.instanceMatrix.needsUpdate=true;
    return flew
  }
  // Where to go for a chase: the closest flock that is on the ground.
  function nearest(p){
    let best=null,d=Infinity;
    for(const f of flocks)if(f.grounded){const q=hypot(f.x-p.x,f.z-p.z);if(q<d){d=q;best=f}}
    return best
  }
  update(0,0);
  return Object.assign(api,{update,reset,shout,flocks,nearest,places,birds,scatter,alert,shed,every,host,herd,feed,summon,hurry,perform,meshes:[body,head,wing,shade,flakes]})
}
