import {go,bump,hold,mix,sin,cos,min,max,abs,PI,toes} from './nook-acts.js';
import {carried,sheet,laid,point} from './nook-a-kit.js';
import {texture} from './kit.js';

// The doll's pram in the living room. A cat fits in as if it were made for him: the hood round him
// like a bonnet, a blanket over his paws and a dummy in his mouth. Lili thinks that she fits in
// too, only her tail hangs out. The girl drives it like a racing car. It rocks by itself; when
// somebody comes near, the baby is fast asleep.
// The pram has a space of its own: x along it, from the hood to the handle, z to the room.
const home={x:2.088,z:-1.348,turn:-.135},base={x:-home.z,y:0,z:-2.7+home.x,turn:-PI/2+home.turn,yaw:0,pitch:0,roll:0};
const spot={x:.79,z:-.60,h:PI/2},bed=.545;
const time={in:h=>h==='girl'?2.7:h==='dog'?2.7:2.5,out:h=>h==='girl'?2.0:1.7};

// How it leans just now: it rocks sideways, tips on its back wheels and sinks on its springs.
function lean(q){
  const {t,phase,time:c}=q,live=phase==='stay'?1:phase==='in'?go(t,q.T-.5,q.T):1-go(t,0,.4),big=q.girl?.6:q.dog?1.25:1;
  let roll=.055*sin(c*2.1)*live*(1+.5*q.near),pitch=0,sink=0,x=.03*sin(c*1.05)*live;
  if(phase==='in'){const l=q.girl?1.25:.98,d=t-l;if(d>0){roll+=.16*Math.exp(-d*3.2)*sin(d*11)*big;sink=.035*Math.exp(-d*4)*cos(d*15)*big;x+=-.10*go(d,0,.35)*Math.exp(-max(0,d-.35)*1.6)}}
  if(phase==='out'){const d=t-(q.girl?.7:.42);if(d>0){roll+=-.12*Math.exp(-d*3.2)*sin(d*11)*big;sink=-.02*Math.exp(-d*4)*cos(d*15)}}
  if(phase==='stay'){roll+=.10*sin(c*13)*q.stir+.14*q.wig;x+=.12*q.wig+.02*sin(c*24)*q.found;pitch=.05*sin(c*17)*q.stir;sink=.03*sin(c*15)*q.stir;roll+=.05*sin(c*27)*q.found}
  // The push has turned it, and one looks right under the hood.
  const face=q.girl?-.42:-.62,l=q.girl?1.3:1.02,turn=base.turn+face*(phase==='in'?go(t,l,l+.75):phase==='out'?1-go(t,.75,1.35):1);
  const hop=sin(PI*q.knock)*(phase==='stay'?1:0),ax=cos(turn),az=-sin(turn);
  q.lean={x:base.x+x*ax-.05*(turn-base.turn)/face,y:.05*hop-max(-.01,sink)*.6,z:base.z+x*az,turn,yaw:0,pitch:roll,roll:-pitch-.05*hop};return q.lean
}
const P={x:0,y:0,z:0,yaw:0,pitch:0,roll:0};
function pet(q,o,f){
  const {t,phase,time:c,cats:p,dog}=q,F=lean(q),live=phase==='stay',lie=dog?.25:.255,back=-.80,small=dog?.86:.90;let k=1,down=1,turned=1,up=0,x=lie,sit=1;
  if(phase==='in'){
    // A measuring look, a jump, oops, it swings, round once, and he sinks into the pillow.
    const aim=hold(t,.05,.52,.15,.1);p.crouch=hold(t,.18,.62,.2,.08);p.wiggle=aim;f.wag=1-go(t,1.2,1.6);
    p.launch=bump(t,.54,.74);p.rise=bump(t,.6,.86);p.tuck=bump(t,.72,.98);p.reach=bump(t,.86,1.06);p.land=bump(t,1.0,1.28);
    k=go(t,.58,1.0);up=.20*bump(t,.58,1.06);turned=go(t,1.12,1.6);down=go(t,1.6,2.0);x=mix(.02,lie,go(t,1.1,1.9));sit=go(t,1.25,1.6);o.pace=.5*hold(t,1.12,1.6,.08);
    f.wide=.8*hold(t,1.0,1.7,.08,.2);f.puff=.5*hold(t,1.0,1.6,.08,.3)
  }else if(phase==='out'){
    down=1-go(t,0,.24);k=1-go(t,.42,.86);up=.18*bump(t,.36,.9);x=mix(lie,.02,go(t,.05,.4));sit=1-go(t,.1,.36);
    p.crouch=hold(t,.22,.44,.1,.06);p.launch=bump(t,.38,.56);p.tuck=bump(t,.5,.78);p.reach=bump(t,.66,.9);p.land=bump(t,.86,1.12);f.squash=-.3*bump(t,.86,1.1)
  }
  // He looks to the handle, the hood is behind him like a bonnet.
  P.x=x;P.y=bed-.018*down;P.z=0;P.pitch=back*down;P.roll=0;P.yaw=phase==='in'?mix(PI,PI/2,turned):phase==='out'?mix(PI/2,0,go(t,.08,.42)):PI/2;
  laid(q,o,F,P,k);o.y+=up;
  if(phase==='out')o.yaw=mix(o.yaw,PI,go(t,.5,.95));
  f.sit=sit;o.size=mix(1,small,k);q.ground=k>.5?bed:0;q.shade=k>.05?0:1;
  if(down>.4){
    const asleep=live?q.near*(1-q.found):0,out=live?q.peek:0,a=c*(dog?8:4.4),d=(down-.4)/.6;
    // Big eyes, a yawn, and with the next one they fall shut. A paw says hello.
    f.hy=((dog?.10:.05)+.30*sin(c*.7)+.35*q.wig)*d*(1-asleep);f.hz=(.12*sin(c*.9)+.32*asleep)*d;f.hx=(dog?.50:.42)*d+.12*asleep;
    f.shut=max(asleep*.97,live?.9*hold((c*.13)%1,.62,.95,.06):0)*d;f.wide=max(.6*out,.45*(1-asleep)*(1-f.shut))*d;f.mouth=(live?.6*bump((c*.13)%1,.52,.68):0)*(1-asleep)+.10*asleep*(.5+.5*sin(c*2.2));
    f.squash=-.10*asleep*(.5+.5*sin(c*2.2));f.droop=.4*asleep;
    if(out>0){f.paw=out;f.px=-.06+.05*sin(c*9);f.py=dog?.46:.34;f.pz=dog?.26:.20}
    // Her tail had to stay outside: over the edge of the pram, to the room, and there it wags. A cat has
    // his round his paws, under the blanket.
    if(dog)q.over=go(d,.35,1);q.rise=.80+.24*sin(a)*min(1,.45+.35*sin(c*1.1)+q.stir+.4*q.near)-.12*q.found;q.cover=live?1:phase==='in'?go(t,1.95,2.4):1-go(t,0,.16);
    q.dummy=live?1:phase==='in'?go(t,2.1,2.45):1-go(t,0,.1)
  }
}
function girl(q,o,f){
  const {t,phase,time:c}=q,F=lean(q),live=phase==='stay';let k=1,seat=1,up=0,turned=1,hands=1,x=.03;
  if(phase==='in'){
    // One hand on the rim, round, up on her toes, and plop!, down into it.
    f.right=f.left=hold(t,.1,.62,.2,.15);f.rx=-.12;f.lx=.12;f.ry=f.ly=.56;f.rz=f.lz=.30;f.lean=.25*hold(t,.1,.6,.2,.2);turned=go(t,.5,1.0);k=go(t,.62,1.22);up=.16*bump(t,.6,1.28);seat=go(t,.75,1.2);hands=go(t,1.6,2.0);
    o.pace=.4*hold(t,.45,.8,.08);f.wide=.8*hold(t,1.2,1.75,.06,.2);f.mouth=.6*hold(t,1.2,1.7,.06,.2);f.laugh=.9*hold(t,1.75,2.7,.15,.05);o.cheer=.7*hold(t,1.3,1.75,.1,.15);o.crouch=.4*bump(t,.45,.72)
  }else if(phase==='out'){k=1-go(t,.55,1.1);up=.18*bump(t,.5,1.15);seat=1-go(t,.6,1.0);hands=1-go(t,.1,.4);f.squash=-.3*bump(t,1.1,1.4);f.laugh=.8*hold(t,.2,2,.15,.15);o.crouch=.3*bump(t,1.05,1.4)}
  P.x=x;P.y=mix(bed-.02,bed-.075,seat);P.z=-.01;P.pitch=P.roll=0;P.yaw=phase==='out'?mix(PI/2,0,go(t,.6,1.15)):mix(PI,PI/2,turned);
  laid(q,o,F,P,k);o.y+=up;if(phase==='out')o.yaw=mix(o.yaw,PI,go(t,.75,1.25));
  f.seat=seat;q.ground=k>.5?bed:0;q.shade=k>.05?0:1;q.toes=live?1:phase==='in'?go(t,2.2,2.7):1-go(t,0,.2);
  if(hands>0){
    // The handle is her steering wheel.
    const w=.5*q.wig+.25*sin(c*1.05);f.right=max(f.right,hands);f.left=max(f.left,hands);const j=go(hands,0,1);f.rx=mix(f.rx,-.105,j);f.lx=mix(f.lx,.105,j);f.ry=mix(f.ry,.262-.03*w,j);f.ly=mix(f.ly,.262+.03*w,j);f.rz=mix(f.rz,.385,j);f.lz=mix(f.lz,.385,j)
  }
  if(live){
    const out=q.peek;f.hy=(-.10+.30*sin(c*.9)+.25*q.wig)*(1-out)-.62*out;f.hz=.10*sin(c*1.05)-.3*q.wig;f.laugh=max(.7*q.stir,.8*q.found,.6*hold((c*.21)%1,.55,.9,.08),.7*out);f.wide=.4*q.knock;f.mouth=.6*q.knock;
    if(out>0)o.wave=out
  }
}

export const pram={
  id:'pram',room:'lounge',label:'В коляску!',icon:'nook-pram',time,
  spots:[spot],near:.85,finger:[[1.33,.42,-.62,.24],[1.36,.68,-.76,.2],[1.33,.42,-.42,.2]],
  finders:[[-.10,.46],[-.02,-.10],[-.28,-.02]],
  look:[[.45,-1.15],[1.05,-2.30],[.72,-1.78],[.25,-1.75]],
  grab:q=>q.girl?[.54,-.52,.60]:q.dog?[.45,.30,.62]:[.39,.14,.52],
  pose(q,o,f){q.cover=q.dummy=q.over=0;(q.girl?girl:pet)(q,o,f)},
  after(q,m){
    toes(q,m);if(!q.over||!q.lean)return;
    const s=sin(q.lean.turn),c=cos(q.lean.turn),x=-.62,y=sin(q.rise),z=cos(q.rise);point(m,x*c+z*s,y,z*c-x*s,q.over*q.k)
  },
  shot(q,wide){
    const k=q.crowd,m=(a,b)=>a+(b-a)*k,g=q.girl?1:q.dog?.8:0;
    // First from farther off, there is a jump to be seen; and he comes out towards the lens: back, and down.
    const r=q.phase==='stay'?1:q.phase==='in'?go(q.t,1.15,1.9):1-go(q.t,0,.4),e=q.phase==='out'?go(q.t,q.girl?.62:.40,q.girl?1.3:1.0):q.phase==='in'?.55*(1-go(q.t,.45,1.1)):0,b=(a,c)=>a+(c-a)*r,away=(v,w)=>mix(v,w,e);
    return wide?[m(away(b(-.30,.36),-1.02),-.45-.5*e),m(away(b(1.25,1.16+.08*g),1.22),1.40),m(away(b(-.30,-.14),-.36),-.30),m(away(b(1.15,1.30),.98),.92-.05*e),m(away(b(.70+.12*g,.62+.19*g),.44+.14*g),.66-.12*e),m(-.62,-1.08),m(b(50+4*g,42+7*g),56)]:[m(away(b(-.42,.12),-1.0),-.08-.6*e),m(b(1.40,1.32),1.45),m(-.24,-.28),m(away(b(1.12,1.28),.96),1.12-.1*e),m(away(b(.70+.1*g,.62+.14*g),.46+.12*g),.64-.1*e),m(-.62+(q.girl?.13*r:0),-.70),m(b(64,56+3*g),65)]
  },
  prop(kit){
    const T=kit.T,cart=carried(kit,'lounge',{x:home.x,y:0,z:home.z,turn:home.turn},[[[1.68,-.02,-1.715],[2.62,1.12,-.98]]]);
    const W=new T.Matrix4(),R=new T.Matrix4(),I=new T.Matrix4(),e=new T.Euler(0,0,0,'YXZ'),V=new T.Vector3(),size=new T.Vector3(),turned=new T.Quaternion(),heads={};
    // The blanket: blue with a white hem and white dots.
    const nx=16,nz=15,map=texture(128,128,(c,W,H)=>{
      c.fillStyle='#8fcfe6';c.fillRect(0,0,W,H);c.fillStyle='#ffffff';c.fillRect(0,0,11,H);c.fillStyle='#ff9fb4';c.fillRect(14,0,3,H);c.fillStyle='#ffffff';
      for(let i=0;i<4;i++)for(let j=-1;j<7;j++){c.beginPath();c.arc(32+i*27,(j+(i&1?.5:0)+.5)*21.3,5.4,0,2*PI);c.fill()}
    });map.wrapT=T.RepeatWrapping;
    const S=sheet(T,nx,nz,new T.MeshLambertMaterial({map,side:T.DoubleSide})),{pos,uv}=S,up=new Float32Array(nx*nz),x0=.02,x1=.335;
    for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const o=(j*nx+i)*2;uv[o]=i/(nx-1);uv[o+1]=j/(nz-1)}
    S.mesh.name='Nook quilt';S.mesh.matrixAutoUpdate=false;kit.scene.add(S.mesh);
    const dummy=pacifier(T);dummy.visible=false;dummy.matrixAutoUpdate=false;kit.scene.add(dummy);
    const lumps={dog:[[0,.13,-.08,.13],[0,.22,-.01,.13],[-.08,.10,.09,.08],[.08,.10,.09,.08]],cat:[[0,.10,-.08,.095],[0,.17,-.02,.095],[-.06,.07,.06,.06],[.06,.07,.06,.06]]},balls=Array.from({length:4},()=>({x:0,y:0,z:0,r:0}));
    let moved=false,shown=0;
    return {
      update(list,dt,t){
        const q=list[0];
        if(!q||!q.lean||!q.model){if(moved){moved=false;cart.rest();point()}S.mesh.visible=dummy.visible=false;shown=0;up.fill(0);return}
        const l=q.lean,k=q.k;moved=true;
        // The same sums as for whoever lies in it, see laid() in nook-a-kit.js.
        W.makeRotationY(l.turn);R.makeRotationFromEuler(e.set(l.pitch*k,0,l.roll*k,'YXZ'));W.multiply(R);W.setPosition(mix(base.x,l.x,k),l.y*k,mix(base.z,l.z,k));cart.set(W);
        const cover=(q.cover||0)*k;shown+=(cover-shown)*(1-Math.exp(-dt*12));S.mesh.visible=!q.girl&&shown>.03;
        if(S.mesh.visible){
          const root=q.model.root;root.updateMatrixWorld(true);I.copy(W).invert();S.mesh.matrix.copy(W);S.mesh.matrixWorldNeedsUpdate=true;
          const lump=q.dog?lumps.dog:lumps.cat;for(let i=0;i<lump.length;i++){const l=lump[i],s=balls[i];V.set(l[0],l[1],l[2]).applyMatrix4(root.matrixWorld).applyMatrix4(I);s.x=V.x;s.y=V.y;s.z=V.z;s.r=l[3]}
          // A friend pulls at its corner.
          const start=mix(x1,x0,shown),tug=q.dog?0:q.found*(.6+.4*sin(t*15));
          for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){
            const o=j*nx+i,b=2*j/(nz-1)-1,x=mix(start,x1,i/(nx-1)),z=b*.205,edge=abs(b)>.93?1:0;let want=0;
            for(let n=0;n<lump.length;n++){const s=balls[n],d=Math.sqrt((x-s.x)*(x-s.x)+(z-s.z)*(z-s.z)),w=1.1*s.r,u=s.y+s.r+.016-1.1*(Math.sqrt(d*d+w*w)-w)-.548;if(u>want)want=u}
            want*=1-edge;up[o]+=(want-up[o])*(1-Math.exp(-dt*16));
            pos[3*o]=x;pos[3*o+1]=(edge?.520:.548)+up[o]+.006*sin(x*50+z*31)*(1-edge)+.008*q.stir*sin(x*40-t*24)+(i<1?.006:0);pos[3*o+2]=z*(edge?1.04:1)+(b>0?.075*b*b*tug:0)
          }
          // The dots stay round where it hangs down: measured along the cloth, from the middle.
          const mid=nz>>1;for(let i=0;i<nx;i++)for(const s of [-1,1]){let l=0;for(let j=mid+s;j>=0&&j<nz;j+=s){const o=j*nx+i,b=(j-s)*nx+i,dy=pos[3*o+1]-pos[3*b+1],dz=pos[3*o+2]-pos[3*b+2];l+=Math.sqrt(dy*dy+dz*dz);uv[2*o+1]=.5+s*l/.41}}
          S.geometry.attributes.uv.needsUpdate=true;S.light()
        }
        dummy.visible=!q.girl&&q.dummy*k>.1;
        if(dummy.visible){
          let h=heads[q.h];if(!h||h.of!==q.model)h=heads[q.h]={of:q.model,at:q.model.root.getObjectByName('Head')};
          // It moves while he sucks, and his voice makes it pop out.
          const suck=.004*sin(t*7)*(sin(t*.9)>-.2?1:0),pop=sin(PI*q.knock),s=(q.dog?1.25:1)*q.dummy;
          dummy.matrix.copy(h.at.matrixWorld);R.compose(V.set(0,(q.dog?-.075:-.046)-.05*pop,(q.dog?.20:.128)+suck+.10*pop),turned.setFromEuler(e.set((q.dog?.35:.15)+.8*pop,0,0,'YXZ')),size.setScalar(s));dummy.matrix.multiply(R);dummy.matrixWorldNeedsUpdate=true
        }
      },
      reset(){moved=false;cart.rest();point();S.mesh.visible=dummy.visible=false;shown=0;up.fill(0)}
    }
  },
  cues:h=>h==='girl'?[['in',.62,'boing',.5],['in',1.22,'thump',.7,'puffs'],['in',1.32,'squeak',.6],['in',1.85,'giggle',.6],['out',.5,'boing',.4],['out',1.08,'thump',.5],['out',.8,'squeak',.5]]:
    [['in',.58,'boing',.5],['in',1.02,'thump',.6,'puffs'],['in',1.1,'squeak',.6],['in',1.95,'fluff',.6],['stay',.4,'plop',.5],['out',.05,'fluff',.5],['out',.38,'boing',.5],['out',.5,'squeak',.5],['out',.88,'thump',.5,'puffs']]
};
// Pink shield, white teat, a ring that hangs down.
function pacifier(T){
  const parts=[[new T.SphereGeometry(1,14,8).scale(.034,.024,.010),0xff7fa4],[new T.SphereGeometry(1,10,7).scale(.013,.013,.012).translate(0,0,.010),0xffffff],[new T.TorusGeometry(.021,.0052,7,16).rotateX(.5).translate(0,-.016,.022),0x5fc7d6]];
  const pos=[],nor=[],col=[],index=[];for(const [g,c] of parts){const k=new T.Color(c),n=pos.length/3,p=g.attributes.position,q=g.attributes.normal;for(let i=0;i<p.count;i++){pos.push(p.getX(i),p.getY(i),p.getZ(i));nor.push(q.getX(i),q.getY(i),q.getZ(i));col.push(k.r,k.g,k.b)}for(const i of g.index.array)index.push(n+i);g.dispose()}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setIndex(index);
  const m=new T.Mesh(g,new T.MeshLambertMaterial({vertexColors:true}));m.name='Nook dummy';m.frustumCulled=false;return m
}
