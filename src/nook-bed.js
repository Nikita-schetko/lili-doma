import {go,bump,hold,mix,way,sin,cos,max,min,abs,hypot,PI,achoo,toes} from './nook-acts.js';

// Under the blanket on the lower bunk of the nursery. Head first under the hem, the bottom in the
// air, and gone: only a lump, and a tail that hangs out into the room. The lump creeps to the
// pillow, and there a head pops out. Ryzhik lies the other way round: his eyes look out from
// under the hem. The girl dives in, and her feet stay outside.
// The baked blanket stays where it is and is what they lie on. A cloth of the same cut and colour
// is laid over it and over whoever creeps between the two; it is drawn only as long as needed.
const top=.60,edge=-1.017,yard=-1.42;
const time={in:h=>h==='girl'?2.6:h==='dog'?2.3:2.0,out:h=>h==='girl'?2.1:1.9};
// To a place in the room, from the spot of whoever moves.
const to=(q,o,x,z)=>{o.side+=x-q.x;o.f+=z-q.z};

// Two heads on the pillow: the taller one at the wall.
const tall=h=>h==='girl'?2:h==='dog'?1:0,place=q=>{const d=q.mate?tall(q.h)-tall(q.mate):0;return d?d>0?1:-1:q.slot===0?-1:1};

function pet(q,o,f){
  const {t,phase,time:c,cats:p,dog}=q,red=q.red,len=dog?1:.8;
  let x=q.x,z=yard,y=0,low=0,pitch=0,yaw=0,down=0;q.under=1;
  const lie=top-(dog?.095:.06),rest=dog?-.79:red?-.62:-.77;
  if(phase==='in'){
    // He measures it, the paws on the edge, the nose under the hem, a push and a wriggle.
    const aim=hold(t,.05,.5,.18,.1);if(dog){f.bow=.5*aim;f.wag=1}else{p.crouch=aim;p.wiggle=aim}
    const kick=hold(t,.95,1.65,.1,.12);
    z=way(t,[0,yard],[.34,yard-.05],[.66,yard+.20*len],[1.0,-1.13],[1.35,-1.05],[1.85,rest+.05],[2.1,rest]);
    y=way(t,[0,0],[.42,0],[.72,.20],[1.05,.50],[1.45,lie+.03],[1.85,lie]);
    pitch=-.55*bump(t,.40,1.02)+.42*hold(t,1.0,1.62,.18,.25);low=go(t,1.3,1.75);
    o.yaw+=.14*sin(t*21)*kick;o.roll+=.07*sin(t*21+1)*kick;o.pace=.9*hold(t,.5,1.75,.1);f.wag=1-go(t,1.5,1.9)*(dog?0:1);f.hx=-.3*hold(t,.35,.8,.15);down=go(t,.72,1.0);q.under=go(t,.86,1.15);f.wide=.5*hold(t,.1,.6,.1);
    if(red)yaw=PI*go(t,1.62,1.95)
  }else if(phase==='stay'){z=rest;y=lie;low=down=1;if(red)yaw=PI}
  else{
    // Out with the tail first, plop on the floor, a shake: the hair stands up.
    if(red){z=way(t,[0,rest],[.22,-1.0],[.5,yard+.14],[.9,yard]);yaw=PI}
    else{z=way(t,[0,rest],[.3,-1.12],[.55,yard-.02],[.9,yard]);yaw=PI*go(t,.55,.95)}
    y=way(t,[0,lie],[.24,lie],[.5,0]);y+=.07*bump(t,.16,.5);low=1-go(t,.2,.45);down=1-go(t,.25,.5);q.under=1-go(t,.2,.5);pitch=(red?.5:-.45)*bump(t,.2,.56);o.pace=.6*hold(t,.02,.4,.06);
    f.squash=-.35*bump(t,.46,.72);o.roll+=.12*sin(t*38)*hold(t,1.0,1.55,.12);f.hz=.25*sin(t*38+1)*hold(t,1.0,1.55,.12);f.shut=.8*hold(t,1.0,1.5,.12);f.puff=.5*hold(t,.5,1.4,.2)
  }
  const inside=phase==='stay',out=inside?q.peek:0;
  // The nose goes first, right over the sheet.
  if(!red||phase==='in'){f.aim=down;f.ax=0;f.ay=dog?.10:.07;f.az=dog?.50:.36;f.neck=-.4*down}
  // Along the bed to the pillow, and the head comes out where a head belongs.
  if(out>0){
    const u=go(out,0,.7),k=go(out,.55,1),s=place(q);
    const px=mix(8.80,dog?8.55:8.52,k),pz=q.mate==='girl'?-.80:q.mate?-.52+.22*s:-.56;
    x=mix(x,px,u);z=mix(z,pz,u);y=mix(y,top-(dog?.05:.03),u);yaw=red?mix(PI,PI*1.5-.42,u):mix(0,-PI/2-.42,u);
    o.pace+=.5*bump(out,0,1);
    f.aim=max(1-u,.8*k);f.ax=.10*sin(c*1.1)*k;f.ay=mix(f.ay,q.mate==='girl'?dog?.27:.20:dog?.42:.30,k);f.az=.44;f.neck*=1-k;f.hy=(-.45+.35*sin(c*1.2+s))*k;f.hz=.14*sin(c*.9)*k;f.wide=(.5+.3*sin(c*1.6))*k;f.mouth=.3*k;f.wag=dog?1:0
  }
  y+=.07*sin(PI*q.knock);
  if(dog)f.low=low;else p.creep=low*(red&&out<.5?.8:1);
  to(q,o,x,z);o.y+=y;o.yaw+=yaw;o.pitch+=pitch;q.ground=y>.3?top:0;q.shade=y>.05?0:1;
  if(inside){
    o.side+=.10*q.wig*(1-out);o.yaw+=.16*sin(c*15)*q.stir;o.y+=.05*q.stir*abs(sin(c*15));o.pace+=.4*q.stir;
    if(out<.4&&!red){
      // It hangs over the edge and swings.
      const w=.55+.45*sin(c*1.2)+q.stir+.6*q.near,a=c*(dog?8.5+4*q.near:4.6+3*q.near);
      q.tail=[(dog?-1.45:-1.95)+.08*sin(a*2)*w-.2*q.found,0,(dog?.50:.38)*sin(a)*w]
    }
    if(out>=.4)q.tail=[dog?-1.6:-2.6,0,.2*sin(c*7)];
    else if(red)q.tail=[-2.5,0,0];
    if(red&&out<.4){
      p.flop=.4;f.wide=.6+.3*q.near;f.hy=.4*sin(c*1.1);f.hz=.12*sin(c*.7);p.perk=.4+.3*sin(c*.8);
      const u=(c*.55)%1,r=hold(u,.08,.86,.1,.1)*(1-q.stir*.5);f.paw=r;f.px=.02+.12*sin((u-.1)*PI*4);f.py=-.04+.05*abs(cos((u-.1)*PI*4));f.pz=.36+.08*r
    }
  }
}

const HIP=.668;
function girl(q,o,f){
  const {t,phase,time:c}=q;let x=q.x+.02,z=yard,y=0,pitch=0,yaw=0,kicks=0;q.under=1;const flat=1.50,feetZ=-1.20,over=-.62;
  if(phase==='in'){
    // Up with the hem, and in she goes like into the sea; the feet swim after her.
    const lift=hold(t,.1,.95,.25,.2);f.right=f.left=lift;f.rx=-.13;f.lx=.13;f.ry=f.ly=mix(.52,.70,go(t,.3,.6));f.rz=f.lz=.36;f.lean=.55*hold(t,.1,.7,.25,.2);f.mouth=.5*bump(t,.3,.9);f.laugh=.3*hold(t,.05,.6,.15);
    z=way(t,[0,yard],[.45,yard+.04],[.95,-1.40],[1.4,-1.34],[2.4,feetZ]);y=way(t,[0,0],[.55,0],[.95,.24],[1.35,.60],[1.6,.665]);pitch=way(t,[0,0],[.5,0],[.95,.80],[1.35,1.42],[1.6,flat]);yaw=over*go(t,1.1,2.2);kicks=hold(t,.8,2.2,.15,.25);q.under=go(t,.45,.9)
  }else if(phase==='stay'){z=feetZ;y=.665;pitch=flat;yaw=over}
  else{
    // Out with the feet first, down on her knees, up: the hair all over her face.
    z=way(t,[0,feetZ],[.45,-1.52],[.8,-1.5],[1.2,yard]);y=way(t,[0,.665],[.2,.64],[.62,.02],[.8,0]);pitch=way(t,[0,flat],[.2,flat-.06],[.75,.25],[1.0,0]);yaw=way(t,[0,over],[.6,0],[.8,0],[1.35,PI]);kicks=hold(t,0,.5,.08);q.under=1-go(t,.45,.8);
    f.squash=-.25*bump(t,.6,.95);if(t>1.3)achoo('girl',t-1.3,o,f);f.laugh=.8*hold(t,1.9,2.1,.1,.05)
  }
  const inside=phase==='stay',out=inside?q.peek:0;q.toes=inside?1-out:phase==='in'?go(t,2,2.5):0;
  if(out>0){
    // She turns to the pillow: chin on her hands.
    const u=go(out,0,.75),k=go(out,.55,1),s=place(q);
    x=mix(x,mix(9.36,9.08,k),u);z=mix(z,q.mate?-.20:-.32,u);y=mix(y,.66,u);yaw=mix(yaw,-PI/2-.50,u);pitch=mix(pitch,q.mate?1.25:1.42,k);
    f.neck=.5*k;f.hx=-1.2*k;f.hy=(-.38+.30*sin(c*1.1+s))*k;f.hz=(.30+.10*sin(c*.8))*k;f.right=f.left=k;f.rx=-.11;f.lx=.11;f.ry=f.ly=.97;f.rz=f.lz=.08;f.laugh=(.75*hold((c*.31)%1,.55,.95,.1)+.1)*k
  }
  o.pace+=.8*kicks+.6*q.stir+.4*q.found;
  if(inside){yaw+=.10*sin(c*14)*q.stir;x+=.06*q.wig*(1-out);y+=.03*q.stir*abs(sin(c*14))+.07*sin(PI*q.knock);o.crouch=.3*q.stir*(.5+.5*sin(c*11))}
  to(q,o,x,z);o.y+=y;o.pitch+=pitch;o.yaw+=yaw;q.ground=y>.3?top:0;q.shade=y>.05?0:1
}

// Where a body lifts the cloth, in its own space: [side, up, ahead, radius, only when he looks out]. The head is wherever it looks.
const lumps={
  dog:[[0,.20,-.16,.15],[0,.21,.02,.16],[0,.21,.18,.16],[0,.20,-.36,.10,1]],
  cat:[[-.06,.18,-.13,.14],[.06,.18,-.13,.14],[0,.19,.03,.15],[0,.17,.15,.12],[0,.12,-.34,.08,1]],
  girl:[[0,.20,0,.08],[0,.40,0,.09],[0,.02,.03,.15,1],[-.09,.62,-.05,.13],[.09,.62,-.05,.13],[-.13,.86,-.02,.12],[.13,.86,-.02,.12]]
};
function cloth(kit){
  const {T,quilt}=kit,across=[-1.3,-1,-.985,-.93,-.82,-.68,-.54,-.40,-.27,-.14,0,.14,.27,.40,.54,.68,.82,.93,.985,1,1.3],along=[];
  for(let i=0;i<=40;i++){const s=-1+i/20;along.push(s)}
  along.unshift(-1.3);along.push(1.3);along[1]=-1;along[2]=-.975;along[along.length-3]=.975;
  const nx=along.length,nz=across.length,n=nx*nz,rest=new Float32Array(n*3),pos=new Float32Array(n*3),nor=new Float32Array(n*3),up=new Float32Array(n),index=[],p=[0,0,0];
  for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){
    let u=max(-1,min(1,along[i])),v=max(-1,min(1,across[j]));const m=max(abs(u),abs(v)),e=Math.pow(Math.pow(abs(u),6.25)+Math.pow(abs(v),6.45),1/6.35)||1;
    if(m>0){u*=m/e;v*=m/e}
    // The outermost row hangs down over the side.
    const below=abs(along[i])>1||abs(across[j])>1,h=Math.sqrt(max(0,1-Math.pow(m,12.7)));
    quilt.at(p,u,v,below?-.95:Math.pow(h,.44),quilt.y,false);
    const o=(j*nx+i)*3,s=below?1.006:1;rest[o]=quilt.x-p[0]*s;rest[o+1]=p[1]+(below?0:.005);rest[o+2]=quilt.z-p[2]*s
  }
  // x and z both run backwards, so the winding is that of an ordinary field seen from above.
  for(let j=0;j<nz-1;j++)for(let i=0;i<nx-1;i++){const a=j*nx+i,b=a+1,c=a+nx,d=c+1;index.push(a,c,b,b,c,d)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('normal',new T.BufferAttribute(nor,3));g.setIndex(index);
  const mesh=new T.Mesh(g,new T.MeshLambertMaterial({color:quilt.tint,side:T.DoubleSide}));mesh.frustumCulled=false;mesh.receiveShadow=true;mesh.visible=false;mesh.name='Nook blanket';kit.scene.add(mesh);
  const balls=Array.from({length:28},()=>({x:0,y:0,z:0,r:0,k:1})),P=new T.Vector3(),heads={};
  let calm=true;
  function drape(list,dt,time){
    let count=0,knock=0,stir=0;
    for(const q of list){
      const m=q.model;if(!m)continue;m.root.updateMatrix();knock=max(knock,q.knock);stir=max(stir,q.stir);
      for(const [a,b,c,r,far] of lumps[q.girl?'girl':q.dog?'dog':'cat']){if(far&&!(q.peek>.3))continue;P.set(a,b,c).applyMatrix4(m.root.matrix);const s=balls[count++];s.x=P.x;s.y=P.y;s.z=P.z;s.r=r;s.k=q.under}
      let h=heads[q.h];if(!h||h.of!==m){h=heads[q.h]={of:m,at:m.root.getObjectByName('Head')}}
      if(h.at){m.root.updateMatrixWorld(true);P.setFromMatrixPosition(h.at.matrixWorld);const s=balls[count++];s.x=P.x;s.y=P.y+(q.girl?.06:q.dog?.07:.05);s.z=P.z;s.r=q.girl?.15:q.dog?.16:.13;
        // Out at the pillow, the hem lies on the neck.
        s.k=q.under*max(0,min(1,(P.x-8.32)/.14))}
    }
    if(!count&&calm){mesh.visible=false;return}
    const quick=1-Math.exp(-dt*17),slow=1-Math.exp(-dt*7),hop=sin(PI*knock);let most=0;
    for(let i=0;i<n;i++){
      const o=i*3,x=rest[o],y=rest[o+1],z=rest[o+2],edgeRow=y<.50;let want=0;
      const base=edgeRow?.545:y;
      for(let k=0;k<count;k++){
        const s=balls[k];if(s.y<.5)continue;const d=hypot(x-s.x,z-s.z),w=1.25*s.r;
        // Round over the body, a slope beside it, soft where it meets the bed.
        const v=s.y+s.r+.02-1.2*(hypot(d,w)-w)-base,soft=(v>.06?v:v<-.06?0:(v+.06)*(v+.06)/.24)*s.k;if(soft>want)want=soft
      }
      // Creases run down the slopes, and a wriggle runs through all of it.
      if(want>.01){const k=min(1,want*7);want+=k*(.010*sin(x*41+z*17)+.008*sin(z*47-x*13)+.012*stir*sin(x*23-time*21))+.11*hop*k}
      const was=up[i];up[i]=was+(want-was)*(want>was?quick:slow);if(up[i]>most)most=up[i];
      pos[o]=x;pos[o+1]=y+up[i];pos[o+2]=z
    }
    for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){
      const a=(j*nx+max(0,i-1))*3,b=(j*nx+min(nx-1,i+1))*3,c=(max(0,j-1)*nx+i)*3,d=(min(nz-1,j+1)*nx+i)*3,o=(j*nx+i)*3;
      const ux=pos[b]-pos[a],uy=pos[b+1]-pos[a+1],uz=pos[b+2]-pos[a+2],vx=pos[d]-pos[c],vy=pos[d+1]-pos[c+1],vz=pos[d+2]-pos[c+2];
      let X=vy*uz-vz*uy,Y=vz*ux-vx*uz,Z=vx*uy-vy*ux;const l=hypot(X,Y,Z)||1,s=Y<0?-1/l:1/l;nor[o]=X*s;nor[o+1]=Y*s;nor[o+2]=Z*s
    }
    g.attributes.position.needsUpdate=true;g.attributes.normal.needsUpdate=true;calm=most<.004;mesh.visible=!calm||count>0
  }
  return {update:drape,reset(){up.fill(0);calm=true;mesh.visible=false}}
}

export const bed={
  id:'bed',room:'playroom',label:'Под одеяло!',icon:'nook-bed',time,
  spots:[{x:9.14,z:yard,h:0},{x:8.72,z:yard,h:0}],
  finger:[[8.62,.62,-.75,.26],[9.0,.62,-.75,.26],[9.35,.62,-.75,.24]],
  finders:[[-.12,.44],[-.08,-.46],[-.34,0]],
  look:[[8.42,-1.60],[9.50,-1.98],[8.98,-2.02]],
  grab:q=>q.girl?[.20,.02,.64]:q.red?[.34,0,.62]:[.30,0,.60],
  pose(q,o,f){(q.girl?girl:pet)(q,o,f)},after:toes,
  shot(q,wide){
    // On the floor before and after, on the bed in between, at the pillow when a head comes out there.
    const k=q.crowd,p=q.peek,n=q.mate?p:0,m=(a,b)=>a+(b-a)*k,d=q.phase==='in'?1-go(q.t,.4,1.0):q.phase==='out'?go(q.t,.05,.5):0;
    return wide?[m(8.24,8.12)+.04*p,m(1.14,1.30)+m(.36,.24)*n,m(-2.36,-2.75)-.25*d,m(8.94,9.02)-.46*p,m(.66,.60)-.24*d+.06*p,m(-.92,-1.10)-.20*d+.12*p,m(42,49)+3*d]:[m(8.28,8.18)-.08*p,m(1.30,1.45)+m(.25,.15)*n,m(-2.62,-2.95)-.15*d,m(9.02,9.13)-.68*p,m(.64,.60)-.22*d,m(-.95,-1.05)-.2*d,m(54,62)]
  },
  prop:cloth,
  cues:[['in',.42,'boing',.4],['in',1.0,'fluff',.8,'fluff'],['in',1.7,'rub',.5],['out',.05,'fluff',.6],['out',.5,'thump',.5,'puffs'],['out',1.05,'brr',.4,'fluff']]
};
