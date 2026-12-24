import * as T from 'three';
import {group,ball,torus,rod,bake} from '../kit.js';

const {min,max,sqrt,exp,abs,ceil,hypot}=Math;
const ok=p=>!!p&&isFinite(p.x+p.y+p.z);

// The walk of a leash. Plain numbers only, so the tests run without a browser.
// Both ends are held: `from` is the palm, `to` is the ring on the collar.
const TICK=1/120, PASSES=9, GRAVITY=9.4, JUMP=3;
export function makeRope(n=14){
  const points=[],old=[],speed=[];
  for(let i=0;i<n;i++){
    points.push({x:0,y:0,z:0});old.push({x:0,y:0,z:0});speed.push({x:0,y:0,z:0})
  }
  const last=n-1,a={x:0,y:0,z:0},b={x:0,y:0,z:0};
  let ready=false;
  const span=(p,q)=>hypot(q.x-p.x,q.y-p.y,q.z-p.z);
  const copy=(p,q)=>{p.x=q.x;p.y=q.y;p.z=q.z};
  // `ground`: its height, or on a slope a function (x,z) that knows it.
  const under=(ground,x,z)=>typeof ground==='number'?ground:ground(x,z);

  // Start with a parabola of about the right length instead of a stiff line.
  // What does not fit above the ground bulges to the side.
  function reset(from,to,length=2.4,ground=.03){
    const d=span(from,to),fit=min(1,d/length);
    const sag=sqrt(length*length*(1-fit*fit)*(.25-.0625*fit));
    const down=min(sag,max(0,(from.y+to.y)/2-under(ground,(from.x+to.x)/2,(from.z+to.z)/2))),side=sqrt(sag*sag-down*down);
    const flat=hypot(to.x-from.x,to.z-from.z),nx=flat>.01?(to.z-from.z)/flat:1,nz=flat>.01?(from.x-to.x)/flat:0;
    for(let i=0;i<n;i++){
      const t=i/last,p=points[i],v=speed[i],arch=4*t*(1-t);
      p.x=from.x+(to.x-from.x)*t+nx*side*arch;p.z=from.z+(to.z-from.z)*t+nz*side*arch;
      p.y=from.y+(to.y-from.y)*t-down*arch;
      if(i&&i<last)p.y=max(under(ground,p.x,p.z),p.y);
      v.x=v.y=v.z=0
    }
    solve(80,max(length,d)/last,ground);
    copy(a,from);copy(b,to);ready=true
  }

  function link(p,q,wp,wq,rest){
    const dx=q.x-p.x,dy=q.y-p.y,dz=q.z-p.z,d=sqrt(dx*dx+dy*dy+dz*dz);
    if(d<1e-7)return;
    const k=(d-rest)/(d*(wp+wq));
    p.x+=dx*k*wp;p.y+=dy*k*wp;p.z+=dz*k*wp;
    q.x-=dx*k*wq;q.y-=dy*k*wq;q.z-=dz*k*wq
  }

  function solve(passes,rest,ground){
    for(let k=0;k<passes;k++){
      // Sweep from alternate ends, otherwise the slack gathers at one of them.
      if(k%2)for(let i=last-1;i>=0;i--)link(points[i],points[i+1],i?1:0,i+1<last?1:0,rest);
      else for(let i=0;i<last;i++)link(points[i],points[i+1],i?1:0,i+1<last?1:0,rest);
      for(let i=1;i<last;i++){const p=points[i],g=under(ground,p.x,p.z);if(p.y<g)p.y=g}
    }
  }

  // Returns how taut the leash is, 0..1.
  function step(dt,from,to,length=2.4,ground=.03){
    if(!ok(from)||!ok(to))return 0;
    length=length>.1?length:.1;
    if(!ready||span(a,from)>JUMP||span(b,to)>JUMP)reset(from,to,length,ground);
    dt=dt>0?min(dt,.1):0;
    // Equal ticks at every frame rate, never fewer than two.
    const count=max(2,ceil(dt/TICK-.01)),h=dt/count;
    const drag=exp(-1.5*h),rub=exp(-9*h);
    const ax=a.x,ay=a.y,az=a.z,bx=b.x,by=b.y,bz=b.z;
    let taut=0;
    for(let s=1;s<=count;s++){
      const f=s/count,head=points[0],tail=points[last];
      head.x=ax+(from.x-ax)*f;head.y=ay+(from.y-ay)*f;head.z=az+(from.z-az)*f;
      tail.x=bx+(to.x-bx)*f;tail.y=by+(to.y-by)*f;tail.z=bz+(to.z-bz)*f;
      const d=span(head,tail),rest=max(length,d)/last;
      if(h>0)for(let i=1;i<last;i++){
        const p=points[i],v=speed[i];copy(old[i],p);
        v.y-=GRAVITY*h;
        p.x+=v.x*h;p.y+=v.y*h;p.z+=v.z*h
      }
      solve(PASSES,rest,ground);
      // The solver alone would leave a tired sag in a stretched leash. Ease it
      // out and move `old` along, so that the correction adds no speed.
      taut=max(0,min(1,(d/length-.965)/.035));taut*=taut*(3-2*taut);
      const ease=taut<1?1-exp(-38*taut*h):1;
      if(ease>0)for(let i=1;i<last;i++){
        const p=points[i],q=old[i],t=i/last;
        const x=(head.x+(tail.x-head.x)*t-p.x)*ease,y=(head.y+(tail.y-head.y)*t-p.y)*ease,z=(head.z+(tail.z-head.z)*t-p.z)*ease;
        p.x+=x;p.y+=y;p.z+=z;q.x+=x;q.y+=y;q.z+=z
      }
      if(h>0)for(let i=1;i<last;i++){
        const p=points[i],q=old[i],v=speed[i];
        let vx=(p.x-q.x)/h*drag,vy=(p.y-q.y)/h*drag,vz=(p.z-q.z)/h*drag;
        if(p.y<under(ground,p.x,p.z)+.002){vx*=rub;vz*=rub;vy=max(0,vy)}
        // A corner snapping straight must not whip across the screen.
        const m=hypot(vx,vy,vz),cap=m>9?9/m:1;
        v.x=vx*cap;v.y=vy*cap;v.z=vz*cap
      }
    }
    copy(a,from);copy(b,to);
    if(!ok(points[last>>1]))reset(from,to,length,ground);
    return taut
  }
  return {points,step,reset}
}

// The soft bond between two bodies on one leash. The excess distance decays
// exponentially, with a speed limit, so any split of dt gives the same answer.
const PULL=9, LIMIT=5.5, DOG=.8;
export function hold(girl,dog,length,dt,out){
  const o=out||{pull:0,girl:{dx:0,dz:0},dog:{dx:0,dz:0}};
  o.pull=o.girl.dx=o.girl.dz=o.dog.dx=o.dog.dz=0;
  const x=dog.x-girl.x,z=dog.z-girl.z,d=hypot(x,z);
  if(!(d>1e-6)||!(length>0)||!isFinite(d))return o;
  const k=max(0,min(1,(d/length-.85)/.15));o.pull=k*k*(3-2*k);
  let excess=d-length;
  if(excess<=0||!(dt>0))return o;
  const knee=LIMIT/PULL,cruise=max(0,(excess-knee)/LIMIT);
  let move;
  if(dt<=cruise)move=LIMIT*dt;
  else{
    const soft=min(excess,knee);
    move=excess-soft*exp(-PULL*(dt-cruise));
  }
  const ux=x/d*move,uz=z/d*move;
  o.dog.dx=-ux*DOG;o.dog.dz=-uz*DOG;
  o.girl.dx=ux*(1-DOG);o.girl.dz=uz*(1-DOG);
  return o
}

// One flat orange strap in world coordinates: put `root` straight into the scene.
// The same mesh carries the bag case near the hand and the snap hook at the collar.
const ORANGE=0xff5a1f,SKY=0x5cc4ea,STEEL=0xc9d2da;
export const HOOK=.046;
// In her hand the strap runs through the closed fingers. Below the little finger it goes on as
// the leash, and beside it hangs the sewn end, a small slim loop, whatever the hand does.
// Steps of that way: towards the thumb, towards the fingertips, away from the palm, and down.
const grip=[[.012,0,-.0025,0],[-.030,0,-.0030,.004],[-.034,0,-.0120,.022],[-.036,0,-.0160,.044],[-.036,0,-.0070,.060],[-.036,0,.0010,.043],[-.034,0,-.0030,.021],[-.030,0,-.0010,.004],[-.012,0,0,0],[-.012,0,.0016,0],[-.034,0,.0018,0]],run=7,LEAVE=.1;
function solid(build){
  // A small shape around its own origin, copied into the strap every frame.
  const g=new T.Group();build(g);
  const m=bake(g,new T.MeshLambertMaterial({vertexColors:true})),{position,normal,color}=m.geometry.attributes;
  m.material.dispose();
  return {p:position.array,n:normal.array,c:color.array,index:m.geometry.index.array,count:position.count}
}
export function makeLeashMesh(n=14){
  const cut=3,sides=8,rings=(n-1)*cut+1,band=rings*sides,turns=grip.length-1,loops=turns*2+1+run,sewn=loops*sides;
  // Along X lies the bone, along Z the hook. Kit shapes keep both light.
  const bone=solid(g=>{
    rod(g,SKY,[-.019,0,0],[.019,0,0],.0115);
    for(const s of [-1,1])for(const t of [-1,1])ball(g,SKY,s*.0225,t*.0072,0,.0115,.0112,.0115);
    ball(g,0xf4fbff,0,0,.0105,.0045,.0045,.0025);
    rod(g,0x2b7fa3,[0,.008,0],[0,.026,0],.0028)
  });
  const hook=solid(g=>{
    const ring=torus(g,STEEL,0,0,-.0105,.0085,.0022);ring.rotation.x=Math.PI/2;ring.scale.set(1,1.45,1.15);
    rod(g,STEEL,[0,0,-.024],[0,0,-.035],.0044);ball(g,0x9aa6b0,0,0,-.024,.0052,.0052,.0032);
    const eye=torus(g,STEEL,0,0,-.041,.008,.002);eye.rotation.x=Math.PI/2;eye.scale.x=1.35;
    ball(g,0xf2f6f8,.0078,.001,-.013,.0024,.0024,.0048)
  });
  const extras=[bone,hook],count=band+bone.count+hook.count+sewn;
  const pos=new Float32Array(count*3),norm=new Float32Array(count*3),col=new Uint8Array(count*3);
  const index=new Uint16Array((rings+loops-2)*4*6+bone.index.length+hook.index.length);
  const c=new T.Color(),orange=new T.Color(ORANGE),thread=new T.Color(0xffa06a),edge=new T.Color(0xd9430f);
  // Four flat faces with their own corners: top, side, bottom, side.
  const cx=[-1,1,1,1,1,-1,-1,-1],cy=[1,1,1,-1,-1,-1,-1,1],nx0=[0,0,1,1,0,0,-1,-1],ny0=[1,1,0,0,-1,-1,0,0];
  let k=0;
  for(let i=0;i<rings;i++)for(let j=0;j<sides;j++){
    // Stitches where the strap is sewn into a loop and around the hook.
    c.copy(nx0[j]?edge:i===2||i===rings-3?thread:orange);
    const o=(i*sides+j)*3;col[o]=c.r*255;col[o+1]=c.g*255;col[o+2]=c.b*255;
    if(i<rings-1&&!(j%2)){
      const p=i*sides+j,q=p+1;
      index[k++]=p;index[k++]=p+sides;index[k++]=q;index[k++]=q;index[k++]=p+sides;index[k++]=q+sides
    }
  }
  let base=band;
  for(const e of extras){
    e.base=base;col.set(e.c,base*3);
    for(let i=0;i<e.index.length;i++)index[k++]=e.index[i]+base;
    base+=e.count
  }
  const handle=base;
  for(let i=0;i<loops;i++)for(let j=0;j<sides;j++){
    const p=handle+i*sides+j,q=p+1;c.copy(nx0[j]?edge:i===3||i===13?thread:orange);
    col[p*3]=c.r*255;col[p*3+1]=c.g*255;col[p*3+2]=c.b*255;
    if(i<loops-1&&!(j%2)){index[k++]=p;index[k++]=p+sides;index[k++]=q;index[k++]=q;index[k++]=p+sides;index[k++]=q+sides}
  }
  const geometry=new T.BufferGeometry();
  const P=new T.BufferAttribute(pos,3),N=new T.BufferAttribute(norm,3);
  P.usage=N.usage=T.DynamicDrawUsage;
  geometry.setAttribute('position',P);geometry.setAttribute('normal',N);
  geometry.setAttribute('color',new T.BufferAttribute(col,3,true));
  geometry.setIndex(new T.BufferAttribute(index,1));
  geometry.boundingSphere=new T.Sphere(new T.Vector3(),1);
  const root=new T.Mesh(geometry,new T.MeshLambertMaterial({vertexColors:true}));
  // The yard draws its shadow map once, so a moving strap must not cast.
  root.name='Leash';root.castShadow=false;root.receiveShadow=true;root.userData.keep=true;
  const curve=(a,b,c,d,t)=>.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t*t*t);
  // Columns of the frame: X across, Y up, Z along.
  function place(e,x,y,z,ax,ay,az,bx,by,bz,cx,cy,cz){
    for(let i=0,o=e.base*3;i<e.count*3;i+=3,o+=3){
      const u=e.p[i],v=e.p[i+1],w=e.p[i+2],l=e.n[i],m=e.n[i+1],q=e.n[i+2];
      pos[o]=x+ax*u+bx*v+cx*w;pos[o+1]=y+ay*u+by*v+cy*w;pos[o+2]=z+az*u+bz*v+cz*w;
      norm[o]=ax*l+bx*m+cx*q;norm[o+1]=ay*l+by*m+cy*q;norm[o+2]=az*l+bz*m+cz*q
    }
  }
  // Beyond its ends the line goes on straight, so that arc length stays even there.
  const before={x:0,y:0,z:0},after={x:0,y:0,z:0};
  const beyond=(o,p,q)=>{o.x=2*p.x-q.x;o.y=2*p.y-q.y;o.z=2*p.z-q.z};
  // One ring of the strap: its middle, the way it runs and the side it is wide to.
  function ring(o,x,y,z,tx,ty,tz,sx,sy,sz,wide,thin){
    const nx=ty*sz-tz*sy,ny=tz*sx-tx*sz,nz=tx*sy-ty*sx;
    for(let j=0;j<sides;j++,o+=3){
      const p=cx[j]*wide,q=cy[j]*thin,f=nx0[j],g=ny0[j];
      pos[o]=x+sx*p+nx*q;pos[o+1]=y+sy*p+ny*q;pos[o+2]=z+sz*p+nz*q;
      norm[o]=sx*f+nx*g;norm[o+1]=sy*f+ny*g;norm[o+2]=sz*f+nz*g
    }
  }
  // `e` are the numbers of the matrix of her hand, `s` says which hand; J is where the leash
  // takes over, with its direction and its side.
  const way=grip.map(()=>[0,0,0]);
  function hold(e,s,J,wide,thin){
    grip.forEach(([t,f,a,d],i)=>{for(let q=0;q<3;q++)way[i][q]=e[12+q]-e[8+q]*t-e[4+q]*f+s*e[q]*a-(q===1?d:0)});
    const at=(i,t,q)=>{const b=way[i],c=way[Math.min(turns,i+1)],a=i?way[i-1]:b,d=way[Math.min(turns,i+2)];return curve(a[q],b[q],c[q],d[q],t)};
    let o=handle*3;const w=[-e[4],-e[5],-e[6]],flip=w[0]*J.sx+w[1]*J.sy+w[2]*J.sz<0?-1:1,put=(x,y,z,a,b,c,u,v,m,k=0)=>{
      let l=hypot(a,b,c)||1;a/=l;b/=l;c/=l;const d=u*a+v*b+m*c;u-=a*d;v-=b*d;m-=c*d;l=hypot(u,v,m)||1;ring(o,x,y,z,a,b,c,u/l,v/l,m/l,wide*(.78+.22*k),thin);o+=sides*3
    };
    for(let i=0;i<=turns*2;i++){
      const m=Math.min(turns-1,i>>1),t=i/2-m,h=t<.9?.1:-.1,x=at(m,t,0),y=at(m,t,1),z=at(m,t,2);
      put(x,y,z,(at(m,t+h,0)-x)/h,(at(m,t+h,1)-y)/h,(at(m,t+h,2)-z)/h,w[0],w[1],w[2])
    }
    // From the little finger over to the leash, turning flat on the way.
    const b=way[turns],k=.075;
    for(let i=1;i<=run;i++){
      const t=i/run,u=t*t,v=u*t,h0=2*v-3*u+1,h1=v-2*u+t,h2=3*u-2*v,h3=v-u,d0=6*u-6*t,d1=3*u-4*t+1,d3=3*u-2*t;
      const f=(p,a,q,d)=>h0*p+h1*k*a+h2*q+h3*k*d,g=(p,a,q,d)=>d0*(p-q)+d1*k*a+d3*k*d;
      put(f(b[0],e[8],J.x,J.tx),f(b[1],e[9],J.y,J.ty),f(b[2],e[10],J.z,J.tz),g(b[0],e[8],J.x,J.tx),g(b[1],e[9],J.y,J.ty),g(b[2],e[10],J.z,J.tz),
        w[0]*(1-t)+J.sx*t*flip,w[1]*(1-t)+J.sy*t*flip,w[2]*(1-t)+J.sz*t*flip,t)
    }
  }
  const joint={x:0,y:0,z:0,tx:0,ty:0,tz:0,sx:0,sy:0,sz:0};
  // `hand` is the object of the palm that holds the strap, without it the leash begins at the first point.
  function update(points,tension=0,hand=null){
    const last=points.length-1;
    if(last<1)return;
    // Where the leash takes over from the piece in her hand.
    let start=0;
    if(hand){
      const a=points[0];let m=0,d=0,q=0;
      while(m<last-1){const b=points[m+1];d=hypot(b.x-a.x,b.y-a.y,b.z-a.z);if(d>=LEAVE)break;q=d;m++}
      if(m<last-1)start=m+(LEAVE-q)/Math.max(1e-6,d-q)
    }
    const wide=.0105-.001*tension,thin=.0017;
    beyond(before,points[0],points[1]);beyond(after,points[last],points[last-1]);
    const e=points[last],f=points[last-1],gap=hypot(e.x-f.x,e.y-f.y,e.z-f.z);
    // The strap stops where the hook begins.
    const tail=last-min(.8,gap>1e-4?HOOK/gap:0);
    let sx=1,sy=0,sz=0,x0=1e9,x1=-1e9,y0=1e9,y1=-1e9,z0=1e9,z1=-1e9;
    for(let i=0;i<rings;i++){
      const u=start+i/(rings-1)*(tail-start),m=min(last-1,u|0),t=u-m;
      const a=m?points[m-1]:before,b=points[m],c=points[m+1],d=m+2>last?after:points[m+2];
      const x=curve(a.x,b.x,c.x,d.x,t),y=curve(a.y,b.y,c.y,d.y,t),z=curve(a.z,b.z,c.z,d.z,t);
      const h0=t<.9?.1:-.1;
      let tx=(curve(a.x,b.x,c.x,d.x,t+h0)-x)/h0,ty=(curve(a.y,b.y,c.y,d.y,t+h0)-y)/h0,tz=(curve(a.z,b.z,c.z,d.z,t+h0)-z)/h0;
      const l=hypot(tx,ty,tz);if(l>1e-6){tx/=l;ty/=l;tz/=l}else{tx=0;ty=0;tz=1}
      // Keep the strap flat to the sky, carrying its side through steep parts.
      let hx=-tz,hz=tx,h=hypot(hx,hz);
      if(h>.12){
        hx/=h;hz/=h;
        if(i&&hx*sx+hz*sz<0){hx=-hx;hz=-hz}
        sx=hx;sy=0;sz=hz
      }else{
        const dot=sx*tx+sy*ty+sz*tz;sx-=tx*dot;sy-=ty*dot;sz-=tz*dot;
        h=hypot(sx,sy,sz);
        if(h>1e-4){sx/=h;sy/=h;sz/=h}else{sx=1;sy=sz=0}
      }
      ring(i*sides*3,x,y,z,tx,ty,tz,sx,sy,sz,wide,thin);
      if(!i){const J=joint;J.x=x;J.y=y;J.z=z;J.tx=tx;J.ty=ty;J.tz=tz;J.sx=sx;J.sy=sy;J.sz=sz}
      // The case hangs a hand below the grip and always stays upright.
      if(i===2){const w=hypot(sx,sz)||1,ax=sx/w,az=sz/w;place(bone,x,y-.027,z,ax,0,az,0,1,0,-az,0,ax)}
      x0=min(x0,x);x1=max(x1,x);y0=min(y0,y);y1=max(y1,y);z0=min(z0,z);z1=max(z1,z)
    }
    let tx=e.x-f.x,ty=e.y-f.y,tz=e.z-f.z;const l=hypot(tx,ty,tz);
    if(l>1e-6){tx/=l;ty/=l;tz/=l}else{tx=0;ty=0;tz=1}
    const dot=sx*tx+sy*ty+sz*tz;let ax=sx-tx*dot,ay=sy-ty*dot,az=sz-tz*dot,w=hypot(ax,ay,az);
    if(w>1e-4){ax/=w;ay/=w;az/=w}else{w=hypot(tz,tx)||1;ax=tz/w;ay=0;az=-tx/w;if(abs(tx)+abs(tz)<1e-4)ax=1}
    place(hook,e.x,e.y,e.z,ax,ay,az,ty*az-tz*ay,tz*ax-tx*az,tx*ay-ty*ax,tx,ty,tz);
    if(hand)hold(hand.matrixWorld.elements,-1,joint,wide,thin);
    else for(let o=handle*3;o<(handle+sewn)*3;o+=3){pos[o]=points[0].x;pos[o+1]=points[0].y;pos[o+2]=points[0].z;norm[o]=0;norm[o+1]=1;norm[o+2]=0}
    P.needsUpdate=N.needsUpdate=true;
    const s=geometry.boundingSphere;
    s.center.set((x0+x1)/2,(y0+y1)/2,(z0+z1)/2);
    s.radius=.5*hypot(x1-x0,y1-y0,z1-z0)+.1
  }
  return {root,update}
}

// The collar is hung on the spine without any extra transform, so it knows the
// place of Lili's neck. Its origin is the steel ring at the nape: the stage
// takes the world position of this very object as the end of the leash.
const CLIP=[0,.238,.12];
export function makeCollar(){
  const g=group(new T.Group());g.name='Collar';g.position.set(...CLIP);
  // The ring of the neck: its middle seen from the clip, leaning forward.
  const neck=group(g,0,-.053,.0825);neck.rotation.x=.56;
  const rx=.0775,rz=.0825,black=0x17171b;
  for(const y of [-.0062,0,.0062]){const band=torus(neck,black,0,y,0,1,.075);band.rotation.x=Math.PI/2;band.scale.set(rx,rz,.105)}
  // Two rows of bright round studs.
  const n=20,stud=new T.SphereGeometry(1,6,4),chrome=new T.MeshLambertMaterial({color:0xf3f7fb});
  for(let i=0;i<n;i++)for(const y of [-.0072,.0072]){
    const a=(i+(y>0?.5:0))/n*6.2832,x=Math.sin(a),z=Math.cos(a);
    const m=new T.Mesh(stud,chrome);m.scale.setScalar(.0038);m.position.set(x*(rx+.0052),y,z*(rz+.0052));neck.add(m)
  }
  // Steel ring where the leash snaps on.
  const ring=torus(g,STEEL,0,-.004,.002,.0115,.0026);ring.rotation.y=Math.PI/2;
  ball(g,0xaab4bd,0,-.013,.009,.006,.004,.006);
  bake(g,new T.MeshLambertMaterial({vertexColors:true}));
  const clip=new T.Object3D();clip.name='Clip';g.add(clip);
  // The collar turns on the neck, so the strap never runs through it.
  const axis=new T.Vector3(0,Math.cos(.56),Math.sin(.56)),hub=neck.position.clone(),v=new T.Vector3();
  g.userData.turn=a=>{g.quaternion.setFromAxisAngle(axis,a);v.copy(hub).applyQuaternion(g.quaternion);g.position.set(...CLIP).add(hub).sub(v)};
  return g
}
