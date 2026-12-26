import * as T from 'three';
import {texture} from '../../kit.js';
import {someOf} from '../../some-of.js';
import {floorY} from '../layout.js';
import {heightAt} from '../terrain.js';
import {paint,cloth,reach,blank,OPEN,GAPE} from '../people.js';
import {makeKid,makeThings,faces,THINGS} from './kids-wear.js';
import {kidPose,rest} from './kids-films.js';
import {fort} from './kids.js';

// All three children and their things in one skinned mesh: one draw call. Each child has seventeen
// bones, each thing one. `update` bends them after the numbers of kids-films.js.
const {PI,sin,cos,abs,min,max,sqrt,pow,exp,hypot,atan2}=Math,tau=PI*2,pair=[1,-1];
const clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x,mix=(a,b,t)=>a+(b-a)*t,ease=(a,b,x)=>{const k=clamp((x-a)/(b-a));return k*k*(3-2*k)},turn=(a,b)=>atan2(sin(b-a),cos(b-a));
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const PELVIS=0,CHEST=1,HEAD=2,LIDS=3,JAW=4,TAIL=5,TIP=6,ARM=7,FORE=8,THIGH=11,SHIN=12,FOOT=13,BONES=17,SIDE=16;
const A=V(),C=V(),E=V(),D=V(),qp=new T.Quaternion(),qc=new T.Quaternion(),qh=new T.Quaternion(),Q=new T.Quaternion(),R=new T.Quaternion(),euler=new T.Euler(0,0,0,'YXZ');
const spin=(q,x,y,z)=>q.setFromEuler(euler.set(x,y,z,'YXZ'));

export function makeKidsModel({season,lightDevice}){
  const winter=season==='winter',root=new T.Group();root.name='Kids';
  const parts=[0,1,2].map(i=>makeKid(i,winter)),things=makeThings(winter),bones=[],roots=[],kid=[];
  // ---- the bones of a child, laid out like those of a neighbour
  parts.forEach(({B,J},n)=>{
    const g=new T.Group();root.add(g);roots.push(g);
    const place=[[0,J.hip,0],[0,J.waist,0],[0,J.neck,0],[0,J.head,.006],[0,J.head,.006],[0,J.head-.045*B.big,-.03],[0,J.head-.13*B.big,-.01],
      ...pair.reduce((l,s)=>l.concat([[s*B.span,J.shoulder,-.004],[s*B.span,J.elbow,-.004]]),[]),...pair.reduce((l,s)=>l.concat([[s*B.width,J.hip,0],[s*B.width,J.knee,0],[s*B.width,J.ankle,0]]),[])];
    const parent={3:2,4:2,5:2,6:5,8:7,10:9,12:11,13:12,15:14,16:15},own=place.map(p=>{const b=new T.Bone();b.position.set(...p);return b});
    place.forEach((p,i)=>{const o=parent[i];if(o===undefined)g.add(own[i]);else{own[o].add(own[i]);own[i].position.sub(A.set(...place[o]))}});
    for(const b of own)bones.push(b);
    const palm=s=>{const o=new T.Object3D();o.position.set(0,-B.fore-.045,.012);own[FORE+(s>0?0:2)].add(o);return o};
    kid.push({B,J,F:faces[n],own,g,left:palm(1),right:palm(-1),lid0:own[LIDS].position.y,jaw0:own[JAW].position.y,s:Object.assign({},rest),o:Object.assign({},rest),stride:0,look:0,blink:1+n,targets:[V(.05,-J.L*.9,.05),V(-.05,-J.L*.9,.05)],roll:0,push:0})
  });
  const thing=Array.from({length:winter?8:5},()=>{const b=new T.Bone();root.add(b);bones.push(b);return b});
  root.updateMatrixWorld(true);
  // ---- one geometry out of four, one picture out of three
  const all=parts.map(p=>p.geometry).concat(things),count=all.reduce((n,g)=>n+g.attributes.position.count,0),geo=new T.BufferGeometry(),take=(name,size,Kind)=>{const a=new Kind(count*size);let k=0;for(const g of all){a.set(g.attributes[name].array,k);k+=g.attributes[name].array.length}return a};
  const uv=take('uv',2,Float32Array),index=take('skinIndex',4,Uint8Array),ids=[],first=[];
  let from=0;all.forEach((g,n)=>{
    const m=g.attributes.position.count,q=min(n,2),white=n===3;
    for(let i=from;i<from+m;i++){const u=white?blank[0]:uv[i*2],v=white?blank[1]:uv[i*2+1];uv[i*2]=(u+q%2)/2;uv[i*2+1]=(v+1-(q>>1))/2;for(let k=0;k<4;k++)index[i*4+k]+=n*BONES}
    if(n<4)first.push(ids.length);const ix=g.index.array;for(let i=0;i<ix.length;i++)ids.push(ix[i]+from);from+=m
  });
  geo.setAttribute('position',new T.BufferAttribute(take('position',3,Float32Array),3));geo.setAttribute('normal',new T.BufferAttribute(take('normal',3,Float32Array),3));geo.setAttribute('color',new T.BufferAttribute(take('color',3,Float32Array),3));
  geo.setAttribute('uv',new T.BufferAttribute(uv,2));geo.setAttribute('skinWeight',new T.BufferAttribute(take('skinWeight',4,Float32Array),4));geo.setAttribute('skinIndex',new T.BufferAttribute(index,4));geo.setIndex(ids);
  const px=lightDevice?512:1024,map=texture(px,px,g=>{g.fillStyle='#fff';g.fillRect(0,0,px,px);faces.forEach((F,i)=>{const t=paint('boy',F,winter);g.drawImage(t.image,(i%2)*px/2,(i>>1)*px/2,px/2,px/2);t.dispose()})});
  const mesh=new T.SkinnedMesh(geo,cloth(map,SIDE));mesh.name='Kids of the yard';mesh.castShadow=false;mesh.receiveShadow=true;mesh.frustumCulled=false;
  // Three children in one skin, and their things: whoever is not in the picture is not drawn.
  first.push(ids.length);const spots=mesh.userData.spots=new Float32Array(24);mesh.userData.only=someOf(geo,first);
  function where(core){
    core.kids.forEach((k,i)=>{const g=heightAt(k.x,k.z);spots.set([k.x-.9,k.x+.9,g-.2,g+k.y+2,k.z-.9,k.z+.9],i*6)});
    let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9,y0=1e9,y1=-1e9;for(const b of thing){if(b.scale.x<.01)continue;const p=b.position;x0=min(x0,p.x);x1=max(x1,p.x);z0=min(z0,p.z);z1=max(z1,p.z);y0=min(y0,p.y);y1=max(y1,p.y)}
    spots.set([x0-.9,x1+.9,y0-.6,y1+1.3,z0-.9,z1+.9],18)
  }
  root.add(mesh);mesh.updateMatrixWorld(true);mesh.bind(new T.Skeleton(bones));
  // Seventy bones are no picture: the yard need not walk through them in every frame. bend() and carry() move them, update() reckons them.
  const limbs=roots.concat(thing);for(const b of limbs)b.visible=false;

  // ---- One child
  function bend(q,k,core,dt,t){
    const {B,J,own,g,s}=q,o=kidPose(q.o,k,core,t),L=J.L+.05,leg=B.thigh+B.shin,quick=1-exp(-dt*13);
    for(const n in rest){const place=/^[rl][xyz]$/.test(n),w=place?q.o[n[0]]:1;if(!place||w>0)s[n]+=(o[n]-s[n])*(place&&s[n[0]]<.08?1:n==='shake'?1:quick)}
    if(q.first===undefined){q.first=1;Object.assign(s,o)}
    const speed=k.speed,riding=s.ride>.5&&core.ride.on,sit=clamp(s.sit),squat=clamp(s.squat),low=max(sit,squat);
    const m=riding?0:ease(.03,.3,speed)*(1-low),run=ease(1.1,2,speed),still=1-m,breath=sin(t*1.9+k.i);
    const hz=B.step*sqrt(.85/B.hip)*(.62+.5*min(speed,2.7)),duty=mix(.62,.4,run),travel=min(leg*1.05,speed*duty/hz)*m,amp=travel/2,before=q.stride;
    q.stride=(q.stride+dt*hz*min(1,speed*8))%1;const swing=q.stride*tau,bounce=cos(2*swing-duty*tau);
    const deck=riding?.088:0;q.push=(q.push+dt*(speed>.7?1.15:0))%1;
    const hipY=mix(mix(J.hip-.005-(leg-sqrt(max(0,leg*leg-amp*amp)))*.3-.03*run+(.014*(1-run)-.026*run)*bounce*m+.0018*breath*still-.05*riding,J.hip*.42,squat),B.hip*.17+.03,sit)+deck,hipZ=-.10*squat*(1-sit)-.05*s.lean;
    const yaw=-.1*cos(swing)*m;
    spin(qp,.03*m+.1*run+.35*s.lean+.10*squat-.22*sit,yaw,.035*cos(swing-duty*PI)*m);
    const pelvis=own[PELVIS];pelvis.position.set(.012*cos(swing-duty*PI)*m*(1-.6*run)+s.shake,hipY,hipZ);pelvis.quaternion.copy(qp);
    spin(R,.05*run+.012*breath*still+.75*s.lean+.18*squat+.14*sit,-yaw*2.1+.6*s.twist,-.05*cos(swing-duty*PI)*m);qc.copy(qp).multiply(R);
    const chest=own[CHEST];chest.position.set(0,B.waist,0).applyQuaternion(qp).add(pelvis.position);chest.position.y+=.0022*breath+abs(s.shake)*.6;chest.quaternion.copy(qc);
    // ---- legs
    const strike=.28*m,push=(.42+.3*run)*m,lift=(.045+.1*run)*m*(B.hip/.7);
    for(let i=0;i<2;i++){
      const d=pair[i],u=(q.stride+(i?.5:0))%1;let z,p,y=0,x=B.width+.006;
      if(u<duty){const w=u/duty;z=amp*(1-2*w);p=-strike*pow(1-min(1,w/.22),2)+push*pow(ease(.42,1,w),1.4)}
      else{const w=(u-duty)/(1-duty),n=-amp*(1-duty)/duty,w2=w*w,w3=w2*w;z=amp*(6*w2-4*w3-1)+n*(2*w3-3*w2+w);p=push*(1-w)*(1-w)*(1+2.6*w)-strike*w2;y=lift*pow(sin(PI*pow(w,.8)),1.3)}
      // Squatting on the balls of his feet, sitting with both legs before him.
      if(squat>0){z=mix(z,.05,squat);x=mix(x,B.width+.045,squat);p=mix(p,.35,squat)}
      if(sit>0){z=mix(z,leg*.93-.04,sit);x=mix(x,B.width+.05,sit);p=mix(p,-1.15+.12*sin(t*5+i*2),sit);y=mix(y,.012,sit)}
      if(riding){
        // One foot on the deck, the other one pushes and then rests behind it.
        if(d>0){x=.012;y=deck;z=.07;p=0}else{const w=q.push,down=speed>.7?ease(0,.12,w)*(1-ease(.44,.6,w)):k.rest>0?1:0;x=mix(.02,.115,down);y=mix(deck,0,down)+.05*sin(PI*clamp((w-.44)/.3))*(speed>.7?1:0);z=mix(-.16,mix(.20,-.34,ease(.05,.44,w)),down*(speed>.7?1:.4));p=down*ease(.25,.44,w)*.7}
      }
      if(k.y-floorY>.03&&!sit){const f=min(1,(k.y-floorY)/.2);y+=.05*f;p+=.4*f;z-=.05*f*(i?1:-.6)}
      const a=p>0?.085*B.foot:-.058*B.foot,splay=d*(.13*still+.35*squat+.02);
      A.set(d*B.width,-.004,0).applyQuaternion(qp).add(pelvis.position);E.set(d*x*(riding&&d>0?1:1),y+B.ankle*cos(p)+a*sin(p),z+B.ankle*sin(p)-a*cos(p)+a);
      C.set(splay+d*(.05+.55*squat),sit*1.2,1);
      const thigh=own[THIGH+i*3],shin=own[SHIN+i*3];reach(thigh,shin,A,E,C,B.thigh,B.shin);Q.copy(thigh.quaternion).multiply(shin.quaternion).invert();own[FOOT+i*3].quaternion.copy(Q).multiply(spin(R,p,splay,0))
    }
    // ---- arms
    const grip=k.i===0&&core.ride.on&&k.code===0;
    for(let i=0;i<2;i++){
      const d=pair[i],n=d>0?'l':'r',w=clamp(s[n]),arm=cos(swing)*-d*B.swing,wide=k.i===2&&winter?.5:.16;
      A.set(d*B.span,J.shoulder-J.waist,-.004).applyQuaternion(qc).add(chest.position);
      D.set(d*(wide*L+.02*still-.03*run),-L*mix(k.i===2&&winter?.84:.925,.62,run)+.05*abs(arm)*run,.03+m*(.05+.13*run+arm*mix(.2,.24,run)*L/.45));
      if(w>0){E.set(d*s[n+'x']*L,s[n+'y']*L,s[n+'z']*L);
        // The bar is where it is.
        if(grip&&(d>0||q.o.r>.9)&&!(d<0&&q.o.ry>0))E.set(d*(winter?.105:.150),winter?.665:.805,winter?.285:.250).sub(A);
        D.lerp(E,w)}
      const v=q.targets[i];v.lerp(D,1-exp(-dt*(grip?30:20)));E.copy(A).add(v);
      const f=atan2(v.z,-v.y),h=ease(.02,.45*L,v.y);C.set(d*mix(.35+.5*w,1,h),mix(-sin(f),-.75,h),mix(-cos(f),-.1,h));
      reach(own[ARM+i*2],own[FORE+i*2],A,E,C,B.upper,B.fore+.045)
    }
    // ---- head, eyes and mouth
    const a=k.look,want=a?clamp(turn(k.heading,atan2(a.x-k.x,a.z-k.z)),-1.15,1.15)*(q.o.look||a?1:0):.35*sin(t*.5+k.i*2)*sin(t*.27);q.look+=(want*(s.shut>.5&&s.sit<.3?.5:1)-q.look)*(1-exp(-dt*6));
    // Somebody small stands at his feet: he looks down to him.
    const down=a&&a.y<.5&&k.look&&a.pace!==undefined?clamp(.42-.10*hypot(a.x-k.x,a.z-k.z),0,.34)*(k.i===2?.3:1)*(q.lowly?1:.35):0;
    spin(qh,.02+s.hx+down+.5*s.lean+.02*bounce*m,q.look+.25*yaw,s.hz+.03*sin(t*.4+k.i));
    const head=own[HEAD];head.position.set(0,J.neck-J.waist,0).applyQuaternion(qc).add(chest.position);head.quaternion.copy(qh);
    if(t>q.blink+.17)q.blink=t+2.1+1.4*sin(t*2.7+k.i);
    const lid=max(s.shut,pow(max(0,1-abs(t-q.blink-.085)/.085),.7)),gap=(q.F.up+q.F.lo)*B.big;own[LIDS].position.y=q.lid0-gap*.97*lid;own[LIDS].position.z=.0062*ease(.1,.5,lid);
    own[JAW].position.y=q.jaw0+(OPEN-clamp(s.mouth,.04,1)*1.12)*GAPE*B.big;
    spin(own[TAIL].quaternion,.10*bounce*m+.4*run*m-.6*(k.y-floorY)*2,0,.10*sin(swing)*m+s.shake*8);spin(own[TIP].quaternion,.12*bounce*m-.9*(k.y-floorY),0,.12*sin(swing-.8)*m);
    // ---- where he stands
    const p=s.squash;g.position.set(k.x,k.y+heightAt(k.x,k.z),k.z);g.rotation.set(0,k.heading,s.roll+(riding?q.roll:0),'YXZ');g.scale.set(1+.4*p,1-.8*p,1+.4*p);
    return m>.3&&(before<.5)!==(q.stride<.5)
  }

  // ---- Their things
  const [step,,tiny]=kid,w0=V(),w1=V(),up=V(0,1,0);let last=0,wheel=0;
  const at=(b,x,y,z,h=0,rx=0,rz=0,s=1)=>{b.position.set(x,y,z);b.rotation.set(rx,h,rz,'YXZ');b.scale.setScalar(max(1e-4,s))};
  function carry(core,dt,t){
    const [k,,small]=core.kids,o=core.ride,b=thing[THINGS.RIDE];
    if(o.on){
      const w=clamp(turn(last,k.heading)/max(dt,.01),-3,3);last=k.heading;step.roll+=(-w*.05*k.speed-step.roll)*(1-exp(-dt*5));
      at(b,k.x,k.y+heightAt(k.x,k.z),k.z,k.heading,winter&&k.speed>.3?.02*sin(t*21):0,winter?0:step.roll)
    }else{last=k.heading;at(b,o.x,floorY+heightAt(o.x,o.z)+(winter?.02:.06),o.z,o.h,winter?.0:0,winter?1.35:1.42)}
    if(!winter){wheel+=k.speed*dt*(o.on?1:0)/.056;for(const [n,z] of [[THINGS.WHEEL,.275],[THINGS.WHEEL2,-.31]]){const c=thing[n];c.position.set(0,.056,z).applyQuaternion(b.quaternion).add(b.position);c.quaternion.copy(b.quaternion).multiply(R.setFromAxisAngle(D.set(1,0,0),wheel));w0.set(0,-.056,-z).applyQuaternion(c.quaternion);c.position.add(w0)}}
    // What Тишка holds. For fright it flies up, turns over and comes down on his head.
    const {right,own,g}=tiny,cone=thing[THINGS.CONE],scoop=thing[THINGS.SCOOP],c=small.code,T0=small.t;
    right.getWorldPosition(w0);own[HEAD].getWorldPosition(w1);w1.y+=(tiny.J.head-tiny.J.neck)+(winter?.150:.140)*tiny.B.big;
    const fly=c===1||c===2,f=clamp((T0-.10)/.85),over=fly&&T0>.1;
    if(winter){
      if(over&&T0<2.5){const y=mix(w0.y,w1.y,f)+1.0*4*f*(1-f)*.62;at(cone,mix(w0.x,w1.x,f),y+(f>=1?.035+.02*abs(sin(t*16))*(T0<1.4):0),mix(w0.z,w1.z,f),small.heading,PI*3*f+(f>=1?.10*sin(t*5):0),f>=1?.12*sin(t*9):0,1+1.05*f)}
      else at(cone,w0.x,w0.y-.215,w0.z,small.heading+.3,.10*sin(t*3)*min(1,small.speed));
      for(let i=0;i<3;i++){const h=clamp(core.fort.k*3.3-i),j=core.fort.shake;at(thing[THINGS.FORT+i],fort.x+.03*sin(t*31+i)*j,-.05+(h-1)*.12-.0,fort.z,0,0,.03*sin(t*27+i*2)*j,h<=0?0:.35+.65*ease(0,1,h))}
    }else{
      const has=core.time>small.had||over&&T0<3;
      if(!has){at(cone,0,-9,0,0,0,0,0);at(scoop,0,-9,0,0,0,0,0);return}
      const q=.14*sin(t*2);at(cone,w0.x,w0.y-.045,w0.z,small.heading,.22+q*.3,.0);
      w0.y+=.062;w0.x+=sin(small.heading)*.022;w0.z+=cos(small.heading)*.022;
      if(over){const e=clamp((T0-2.1)/.8);at(scoop,mix(w0.x,w1.x,f)+cos(small.heading)*.06*e,mix(w0.y,w1.y,f)+2.2*f*(1-f)-.05*e-.012*(f>=1),mix(w0.z,w1.z,f),small.heading,PI*2*f,(f>=1?.12*sin(t*6):0)+e*.6,f>=1?1.12*(1-.75*e):1)}
      else at(scoop,w0.x,w0.y,w0.z,small.heading,.2)
    }
  }
  return {root,mesh,kid,where,update(dt,t,core){
    const steps=[];core.kids.forEach((k,i)=>{if(bend(kid[i],k,core,dt,t))steps.push(k)});carry(core,dt,t);for(const b of limbs)b.updateMatrixWorld();where(core);return steps},
    // The middle of his head, for whatever flies round it.
    head(i,out){return kid[i].own[HEAD].getWorldPosition(out)},triangles:ids.length/3,
    dispose(){geo.dispose();map.dispose();mesh.material.dispose();mesh.skeleton.dispose()}}
}
