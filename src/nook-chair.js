import {go,bump,hold,mix,way,sin,cos,max,min,abs,PI,clamp,achoo} from './nook-acts.js';
import {fresh,pair,pairs} from './nook-things.js';

// The soft armchair in the nursery is a trampoline. Boing, boing, boing, and pop: the cushion has
// burst, the feathers sail down slowly as snow, and every landing throws them up again. Two take
// turns: the one lands, the other flies. Whoever rests in it gets a feather on his nose. A-a-achoo!
// The middle of the seat is `F` before the spot, its cover `seat` high.
const seat=.395,place={x:9.461,z:-2.85},beat=.80,down=.32;
const spots=[{x:8.80,z:-2.85,h:PI/2},{x:8.80,z:-2.37,h:2.196}];
const F=[.661,.816],face=[PI,2.516];
const time={in:h=>h==='girl'?3.1:3.0,out:1.7};
// What everybody is doing on this springy seat right now: `press` how deep he stands in it, `u` how
// far he has flown, `kind` 1 for something special. It changes only while his feet are down.
const own={};for(const h of ['girl','dog','cat','red'])own[h]={n:-1,kind:0,sat:0,was:0};
function hop(q){
  const w=own[q.h],c=q.time/beat+(q.slot?.5:0),n=Math.floor(c),k=c-n;
  if(w.n!==n){w.n=n;w.kind=q.stir>.12||n%3===2?1:0}
  if(k<down)return {press:sin(PI*k/down),u:0,y:0,kind:w.kind};
  const u=(k-down)/(1-down);return {press:0,u,y:4*u*(1-u),kind:w.kind}
}

function pose(q,o,f){
  const {t,phase}=q,p=q.cats||{},s=q.slot,inside=phase==='stay',w=own[q.h];let at=F[s],y=seat,yaw=face[s],amp=1,land=0;
  if(phase==='in'){
    const l=q.girl?.10:0,j=clamp((t-.42-l)/.5,0,1),air=j>0&&j<1,aim=hold(t,.04,.44+l,.2,.06);
    at=way(t,[0,0],[.36+l,-.07],[.42+l,-.05],[.92+l,F[s]]);y=mix(0,seat,go(j,.1,.8))+.34*4*j*(1-j);yaw=face[s]*go(t,.55+l,1.25+l);amp=go(t,1.0+l,1.6+l);
    if(q.girl){o.crouch=.8*aim;f.squash=-.2*aim;f.right=f.left=air?bump(j,0,1):0;f.rx=-.32;f.lx=.32;f.ry=f.ly=1.15;f.rz=f.lz=.15;f.laugh=.6*go(t,.5,.9)}
    else{p.crouch=aim;p.wiggle=.7*aim;p.rise=air?1-j:0;p.reach=air?go(j,.5,1):0;f.wag=1}
    land=bump(t,.88+l,1.16+l)
  }else if(phase==='out'){
    // One last flight, down to the floor. He shakes himself, and still a feather sits on his head.
    const j=clamp((t-.30)/.5,0,1),air=j>0&&j<1;amp=1-go(t,0,.28);at=mix(F[s],0,go(j,0,1));y=mix(seat,0,go(j,.35,1))+.30*4*j*(1-j);yaw=mix(face[s],PI,go(j,.1,.9));land=bump(t,.78,1.06);
    if(q.girl){f.right=f.left=air?bump(j,0,1):0;f.rx=-.35;f.lx=.35;f.ry=f.ly=1.1;f.rz=f.lz=.2;o.crouch=.6*land;f.laugh=.8*hold(t,.2,1.6,.2,.12)}
    else{p.rise=air?1-j:0;p.reach=air?go(j,.5,1):0;p.land=land;f.twist=t>1.02?clamp((t-1.02)/.6,0,.999):0;f.wag=1}
  }
  // Somebody rests in it.
  const rest=inside&&!q.two?go(q.peek,0,1):0;amp*=1-rest;
  const b=hop(q),press=max(b.press*amp,land*.8),u=b.u,high=amp*b.y*(b.kind?.40:.26)*(q.girl?.72:1),fly=amp*bump(u,0,1);
  y+=high-.066*press*(phase==='out'?1-go(t,.3,.5):1);q.press=phase==='out'&&t>.4?0:press;q.air=u>0?1:0;
  if(amp>0){
    if(q.girl){
      const kind=b.kind*amp;o.crouch=max(o.crouch,.55*press);f.squash-=.16*press-.10*fly;f.right=f.left=max(f.right,amp);
      // Arms like wings; every third time she lands on her bottom, the legs ahead.
      const a=.62+.55*fly+.10*sin(q.time*9);f.rx=mix(f.rx,-.44+.16*fly,amp);f.lx=mix(f.lx,.44-.16*fly,amp);f.ry=mix(f.ry||a,a,amp);f.ly=f.ry;f.rz=mix(f.rz,.12,amp);f.lz=f.rz;
      f.seat=max(f.seat,kind*(u>0?go(u,.08,.4):1));f.laugh=max(f.laugh,(.55+.45*fly)*amp);f.mouth=.4*fly*b.kind;f.hz+=.10*sin(q.time*3.9)*amp;f.hx-=.12*fly
    }else{
      const over=b.kind*amp*(phase==='stay'||phase==='in'?1:0);p.crouch=max(p.crouch||0,.9*press);p.tuck=max(p.tuck||0,amp*bump(u,.15,.85));p.rise=max(p.rise||0,amp*(u>0?1-go(u,0,.4):0));p.reach=max(p.reach||0,amp*go(u,.62,1)*(u>0?1:0));f.wag=1;f.squash-=.12*press;f.mouth=max(f.mouth,.45*fly);f.wide=max(f.wide,.6*fly);
      if(u>0&&over){
        if(q.dog)yaw+=2*PI*go(u,.04,.96)*(q.slot?-1:1)*go(amp,.8,1);
        // A somersault about his own middle.
        else{const a=2*PI*go(u,.02,.98)*go(amp,.8,1),r=.24;o.pitch-=a;at+=r*sin(a)*cos(yaw);o.side+=r*sin(a)*sin(yaw);y+=r*(1-cos(a))}
      }
      if(q.dog)f.droop=.5*press
    }
  }
  if(rest>0){
    // He looks at his nose. It tickles, it tickles…
    const dt=clamp(q.time-w.was,0,.1);w.sat=rest>.9?w.sat+dt:0;const k=w.sat%2.1,n=rest*(1-go(k,1.35,1.5)*(k>1.3?1:0));
    y-=.045*rest;if(q.girl){f.seat=max(f.seat,rest);f.right=f.left=max(f.right,rest);f.rx=mix(f.rx,-.30,rest);f.lx=mix(f.lx,.30,rest);f.ry=f.ly=mix(f.ry,.52,rest);f.rz=f.lz=mix(f.rz,.16,rest)}else f.sit=max(f.sit,rest);
    f.hx+=.10*n;f.hz+=.10*sin(q.time*2.2)*rest;f.wide=max(f.wide,.5*n);if(w.sat>.45)achoo(q.h,k-.62,o,f);q.blow=k>.98&&k<1.25&&w.sat>.45?1:0;f.laugh=q.girl?max(f.laugh*(1-rest),.7*hold(k,1.45,2.05,.12)):f.laugh
  }else{w.sat=0;q.blow=0}
  w.was=q.time;q.nose=rest*(q.blow?0:1);
  // Two of them, one beside the other.
  const n=.175*(pair[q.h]||0)*(phase==='out'?1-go(t,.3,.8):phase==='in'?go(t,.5,1):1)*(s?1:-1),h=q.heading;at+=n*cos(h);o.side-=n*sin(h);
  q.pop=phase==='in'?t>1.6?1:0:phase==='stay'?1:0;q.end=phase==='out'&&t>.9?1:0;
  o.f+=at;o.y+=y;o.yaw+=yaw+.10*q.wig;q.ground=abs(at)>.34?seat-.06*press:0;q.shade=.9
}

// ---- The feathers and the cover they come out of
const N=46,worn=4;
function feather(T){
  // A bent leaf with a keel: seven ribs from the quill to the tip, the edges are swept back.
  const ribs=[[-.50,.012,0],[-.36,.10,.06],[-.20,.17,.09],[0,.20,.10],[.20,.185,.10],[.36,.12,.08],[.50,.0,0]],pos=[],col=[],idx=[];
  ribs.forEach(([y,w,b],i)=>{const z=.16*(y*y*4-.4),d=.90+.10*(i/6);for(const s of [-1,0,1]){pos.push(s*w,y-(s?b*(1+(i%2)*.55):0),z+(s?.045:0));col.push(s?1*d:.93*d,s?1*d:.93*d,s?1*d:.98*d)}});
  for(let i=0;i<6;i++)for(let k=0;k<2;k++){const a=i*3+k;idx.push(a,a+1,a+3,a+1,a+4,a+3)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setIndex(idx);g.computeVertexNormals();return g
}
function snow(kit){
  const T=kit.T,mesh=new T.InstancedMesh(feather(T),new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,color:0xfffdf6,emissive:0x3a3a44}),N+worn);
  mesh.name='Nook feathers';mesh.frustumCulled=false;mesh.castShadow=mesh.receiveShadow=false;mesh.visible=false;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);kit.scene.add(mesh);
  const cover=kit.loose('playroom',[1.40,.405,-.37],[1.66,.71,.03]),chair=kit.loose('playroom',[.91,.02,-.63],[1.83,.95,.31]);
  const a=[];for(let i=0;i<N;i++)a.push({on:false,x:0,y:0,z:0,vx:0,vy:0,vz:0,p:0,s:1,lie:0});
  const M=new T.Matrix4(),A=new T.Matrix4(),B=new T.Matrix4(),P=new T.Vector3(),Q=new T.Quaternion(),S=new T.Vector3(),E=new T.Euler(0,0,0,'YXZ'),none=new T.Matrix4().makeScale(0,0,0);
  let next=0,on=false,open=0,flat=0,sq=0,v=0,air={},blow={},n=0,seed=1,clock=0;
  const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
  function out(count,x,y,z,up,wide){for(let i=0;i<count;i++){const f=a[next];next=(next+1)%N;const r=rnd()*6.28,k=.3+.7*rnd();f.on=true;f.x=x+.08*cos(r);f.y=y+.1*rnd();f.z=z+.08*sin(r);f.vx=wide*k*cos(r)-.35*wide;f.vy=up*(.45+.75*rnd());f.vz=wide*k*sin(r);f.p=rnd()*6.28;f.s=.135+.06*rnd();f.lie=0}}
  function update(list,dt,time){
    if(!list.length&&!on)return;on=true;clock+=dt;pairs(list,dt,q=>q.phase!=='out'&&(q.phase==='stay'||q.t>.5));let to=0,press=0,end=0,gust=0;
    for(const q of list){
      if(q.phase!=='out')to=max(to,q.pop||0);press=max(press,q.press||0);if(q.end)end=1;
      // Down he comes: boing, and whatever lies there flies up again.
      if(air[q.h]&&!q.air&&q.phase!=='out'){kit.noise('chair-boing',place.x,.5,place.z,.5,'',{n:n++});gust=max(gust,.9);if(open)out(2,place.x-.1,.5,place.z,1.6,.9)}air[q.h]=q.air;
      if(q.blow&&!blow[q.h]){kit.noise('sneeze',place.x,.7,place.z,.7,'',{hero:q.h});gust=2.2;if(open)out(7,place.x-.25,.62,place.z,1.5,1.7)}blow[q.h]=q.blow
    }
    // It bursts when somebody lands on it, and is plump again when the last one has gone.
    if(to&&!open&&(press>.25||list.some(q=>q.phase==='stay'))){open=1;out(32,place.x+.10,.62,place.z,3.0,1.55);kit.noise('pillow-pop',place.x,.6,place.z,.9)}
    if(!to&&open&&(end||!list.length)){open=0;kit.noise('plush-boop',place.x,.5,place.z,.5)}
    flat+=(open-flat)*(1-Math.exp(-dt*(open?22:7)));const puff=open?0:.18*sin(PI*clamp(flat*1.6,0,1));
    cover.makeTranslation(1.645,.42,0).multiply(A.makeScale(1-.60*flat+puff,1-.52*flat+.6*puff,1+.10*flat)).multiply(B.makeTranslation(-1.645,-.42,0));
    // The chair is a spring too.
    v+=(press-sq)*420*dt-v*16*dt;sq+=v*dt;const k=clamp(sq,-.5,1.2);
    chair.makeTranslation(1.37,.02,-.14).multiply(A.makeScale(1+.07*k,1-.175*k,1+.07*k)).multiply(B.makeTranslation(-1.37,-.02,.14));
    let any=false;
    for(let i=0;i<N;i++){
      const f=a[i];if(!f.on){mesh.setMatrixAt(i,none);continue}any=true;
      const over=Math.hypot(f.x-place.x,f.z-place.z)<.30,floor=over?seat+.025-.06*press:.04;
      if(f.lie&&gust&&over){f.lie=0;f.vy=gust*(.8+.6*rnd());f.vx=(rnd()-.75)*.9;f.vz=(rnd()-.5)*.9}
      else if(gust>2&&!f.lie){f.vx-=.8*rnd();f.vy+=.8*rnd()}
      if(!f.lie){
        const d=Math.exp(-dt*3.1);f.vy=f.vy*d-.92*dt;f.vx*=d;f.vz*=d;const w=clock*2.7+f.p,c=f.vy<.1?1:.2;
        f.x+=(f.vx+.24*c*sin(w)*cos(f.p))*dt;f.z+=(f.vz+.24*c*sin(w)*sin(f.p))*dt;f.y+=(f.vy+.10*c*abs(cos(w)))*dt;if(f.x>9.93)f.x=9.93;
        if(f.y<floor){f.y=floor;f.lie=.001}
        E.set(1.25+.35*cos(w),f.p+clock*.5,.62*sin(w+.6)*c)
      }else{f.lie+=dt;f.y=floor;E.set(1.5,f.p,0);if(f.lie>4.2){f.on=false}}
      const s=f.s*(f.lie>3.4?max(0,1-(f.lie-3.4)/.8):1);M.compose(P.set(f.x,f.y,f.z),Q.setFromEuler(E),S.set(s*1.25,s,s));mesh.setMatrixAt(i,M)
    }
    // One on the head, one on the nose.
    for(let i=0;i<worn;i++)mesh.setMatrixAt(N+i,none);
    list.forEach((q,i)=>{
      if(i>1||!q.model||!open&&q.phase!=='out')return;const m=q.model;fresh(m);const e=m.points.crown.matrixWorld.elements,h=Math.atan2(e[8],e[10]);any=true;
      const gone=q.phase==='out'?1-go(q.t,1.25,1.6):1;if(gone>0){P.setFromMatrixPosition(m.points.crown.matrixWorld);P.y+=q.girl?.035:.02;M.compose(P,Q.setFromEuler(E.set(-.25+.15*sin(q.time*5),h+.2,.5+.14*sin(q.time*4))),S.setScalar(.15*gone));mesh.setMatrixAt(N+i*2,M)}
      if(q.nose>.02){P.setFromMatrixPosition(m.points.nose.matrixWorld);P.y+=.030+.012*sin(q.time*7)+.35*(1-q.nose);P.x+=.03*sin(h);P.z+=.03*cos(h);M.compose(P,Q.setFromEuler(E.set(.5+.3*sin(q.time*7),h,1.25+.3*sin(q.time*5))),S.setScalar(.115));mesh.setMatrixAt(N+i*2+1,M)}
    });
    mesh.visible=any;mesh.instanceMatrix.needsUpdate=true;
    if(!list.length&&!any&&!open&&flat<.01&&abs(sq)<.002&&abs(v)<.02)rest()
  }
  function rest(){on=false;open=flat=sq=v=0;air={};blow={};for(const f of a)f.on=false;cover.identity();chair.identity();mesh.visible=false}
  return {update,reset:rest}
}

export const chair={
  id:'chair',room:'playroom',label:'Прыг-скок!',icon:'nook-chair',time,spots,
  finger:[[9.46,.5,-2.85,.34],[9.62,.7,-2.85,.3]],
  finders:[[.02,.72],[.02,-.72],[-.30,.55]],
  look:[[8.30,-4.10],[8.35,-1.95],[7.75,-4.35],[7.85,-2.0]],
  grab:q=>[F[q.slot]-.22,0,seat+(q.girl?.12:.10)],pose,
  shot(q,wide){
    const k=q.crowd,m=(a,b)=>a+(b-a)*k,g=q.girl||q.mate==='girl'?1:0,r=q.phase==='stay'&&!q.two?q.peek:0,d=q.phase==='in'?1-go(q.t,.4,1.3):q.phase==='out'?go(q.t,.2,.9):0,j=g*(q.phase==='in'?hold(q.t,.45,1.3,.3):0);
    return wide?[m(7.62,7.45)+.10*r,m(1.06,1.16)+.08*g-.08*r,m(-3.22,-3.25),m(9.36,9.22)-.22*d,m(.92,.86)+.12*g-.24*r-.12*d+.20*j,m(-2.84,-2.84),m(50,55)+8*g-9*r+4*d+5*j]
      :[m(7.55,7.42),m(1.12,1.2)+.05*g,m(-3.15,-3.18),m(9.34,9.2)-.2*d,m(.88,.82)+.08*g-.16*r-.12*d+.12*j,m(-2.85,-2.85),m(60,65)+5*g-4*r+2*d]
  },
  prop:snow,
  cues:h=>[['in',h==='girl'?1.0:.9,'thump',.35],['in',h==='girl'?1.5:1.4,h==='girl'?'giggle':'boing',.5],['out',.3,'chair-boing',.7],['out',.8,'thump',.5]]
};
