import * as T from 'three';
import {texture} from './kit.js';
import {someOf} from './some-of.js';

// The tools of the nooks in nooks-b.js. `pieces`: many stiff things that move by themselves in one
// draw call. `sheet`: a square of cloth that flies, falls over somebody and hangs in folds.
const {PI,sin,cos,max,min,abs,hypot,exp,sqrt}=Math;

// `list`: builders, each fills a group of its own with box, ball, cyl … from kit.js. at(i) is the
// matrix of thing i in the world; nothing is seen of it before it has been set, hide(i) puts it away.
// Only the things that are out and in the picture go to the video card. `seen(x,z)`: whether one can look at
// that place at all, or a wall stands before it. out(): is there anything to draw.
const view=new T.Matrix4(),pane=new T.Frustum(),globe=new T.Sphere();
export function pieces(scene,list,name='Nook things',seen=null){
  const pos=[],nor=[],col=[],part=[],index=[],P=new T.Vector3(),M=new T.Matrix3(),n=list.length,first=[],hull=[];
  list.forEach((build,k)=>{
    const g=new T.Group(),low=pos.length;build(g);g.updateMatrixWorld(true);first.push(index.length);
    g.traverse(m=>{
      if(!m.isMesh)return;
      const a=m.geometry.attributes,c=m.material.color,own=a.color,from=pos.length/3,ix=m.geometry.index;M.getNormalMatrix(m.matrixWorld);
      for(let i=0;i<a.position.count;i++){
        P.fromBufferAttribute(a.position,i).applyMatrix4(m.matrixWorld);pos.push(P.x,P.y,P.z);
        P.fromBufferAttribute(a.normal,i).applyMatrix3(M).normalize();nor.push(P.x,P.y,P.z);
        if(own)col.push(own.getX(i),own.getY(i),own.getZ(i));else col.push(c.r*.96,c.g*.96,c.b*.96);
        part.push(k)
      }
      for(let i=0,l=ix?ix.count:a.position.count;i<l;i++)index.push(from+(ix?ix.getX(i):i))
    });
    const box=new T.Box3().setFromArray(pos.slice(low));hull.push(box.isEmpty()?new T.Sphere():box.getBoundingSphere(new T.Sphere()))
  });
  first.push(index.length);
  const g=new T.BufferGeometry(),put=(id,v,s)=>g.setAttribute(id,new T.Float32BufferAttribute(v,s));
  put('position',pos,3);put('normal',nor,3);put('color',col,3);put('part',part,1);g.setIndex(index);
  const only=someOf(g,first),drawn=new Uint8Array(n);
  const at=Array.from({length:n},()=>new T.Matrix4().makeScale(0,0,0)),mat=new T.MeshLambertMaterial({vertexColors:true});
  mat.onBeforeCompile=q=>{
    q.uniforms.parts={value:at};
    q.vertexShader='attribute float part;uniform mat4 parts['+n+'];\n'+q.vertexShader
      .replace('#include <beginnormal_vertex>','mat4 own=parts[int(part+.5)];vec3 objectNormal=(own*vec4(normal,0.)).xyz;')
      .replace('#include <begin_vertex>','vec3 transformed=(own*vec4(position,1.)).xyz;')
  };
  mat.customProgramCacheKey=()=>'pieces'+n;
  const mesh=new T.Mesh(g,mat);mesh.name=name;mesh.frustumCulled=false;mesh.receiveShadow=true;mesh.visible=false;scene.add(mesh);
  const shut=k=>{const e=at[k].elements;return !(e[0]||e[1]||e[2]||e[4]||e[5]||e[6])||!!seen&&!seen(e[12],e[14])};
  mesh.onBeforeRender=(r,s,camera)=>{
    pane.setFromProjectionMatrix(view.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    for(let k=0;k<n;k++)drawn[k]=+(!shut(k)&&pane.intersectsSphere(globe.copy(hull[k]).applyMatrix4(at[k])));
    only(drawn)
  };
  return {mesh,at:i=>at[i],out(){for(let k=0;k<n;k++)if(!shut(k))return true;return false},hide(i){at[i].makeScale(0,0,0)},clear(){for(const m of at)m.makeScale(0,0,0);mesh.visible=false},triangles:index.length/3}
}
// A place, turned Y X Z, and a size.
const O=new T.Vector3(),Q=new T.Quaternion(),E=new T.Euler(),S=new T.Vector3();
export const place=(m,x,y,z,ry=0,rx=0,rz=0,s=1,sy=s,sz=s)=>m.compose(O.set(x,y,z),Q.setFromEuler(E.set(rx,ry,rz,'YXZ')),S.set(s,sy,sz));
// A joint of somebody's model, looked up once.
const joints={};
export function joint(m,name){const k=m.root.uuid+name;return joints[k]||(joints[k]=m.root.getObjectByName(name))}
export function every(m,name){const k=m.root.uuid+name+'2';let l=joints[k];if(!l){l=joints[k]=[];m.root.traverse(n=>{if(n.name===name)l.push(n)})}return l}
export const fresh=m=>m.root.updateMatrixWorld(true);

// A small thing that flies: from here to there in an arc, turning; it lies for a while and goes home
// again. go(x,y,z, to…, seconds, how high, then) starts it; `then`: 'lie' or '' for gone.
export function flyer(set,i){
  const a={x:0,y:0,z:0},b={x:0,y:0,z:0};let t=-1,T=1,high=.3,then='',spin=0,turn=0,size=1,back=false;
  const me={state:'',x:0,y:0,z:0,
    go(x,y,z,X,Y,Z,secs=.6,up=.3,after='lie',s=1){a.x=x;a.y=y;a.z=z;b.x=X;b.y=Y;b.z=Z;T=secs;high=up;then=after;t=0;size=s;spin=5+3*Math.abs(sin(X*31+Z*17));turn=X*9+Z*7;me.state='fly';back=!after},
    home(x,y,z,up=.35){if(me.state&&!back)me.go(me.x,me.y,me.z,x,y,z,.5,up,'',size)},
    away(){me.state='';t=-1;set.hide(i)},
    update(dt){
      if(me.state==='fly'){
        t+=dt;const u=min(1,t/T);me.x=a.x+(b.x-a.x)*u;me.z=a.z+(b.z-a.z)*u;me.y=a.y+(b.y-a.y)*u+high*4*u*(1-u);const w=(1-u)*T*spin;
        place(set.at(i),me.x,me.y,me.z,turn,w,w*.7,size*(then?1:1-.5*u*u));if(u>=1){me.state=then;if(!then)set.hide(i)}
      }else if(me.state==='lie')place(set.at(i),me.x,me.y,me.z,turn,0,0,size)
    }};
  return me
}
// The end of a cat's tail in the tail's own measures: where it stops and which way it points there.
// The tail bends in its vertices, so it is asked anew every time, a dozen of them know.
export function tailEnd(tail){
  const g=tail.geometry.attributes.position;let e=tail.userData.end;
  if(!e){
    e=tail.userData.end={tip:new T.Vector3(),way:new T.Vector3(),v:new T.Vector3(),i:0,near:[]};let far=0;
    for(let i=0;i<g.count;i++){const d=e.v.fromBufferAttribute(g,i).lengthSq();if(d>far){far=d;e.i=i;e.tip.copy(e.v)}}
    const all=[];for(let i=0;i<g.count;i++){const d=e.v.fromBufferAttribute(g,i).distanceTo(e.tip);if(d>.09&&d<.13)all.push(i)}
    for(let i=0;i<14&&all.length;i++)e.near.push(all[Math.floor(i*all.length/14)])
  }
  e.way.set(0,0,0);for(const i of e.near)e.way.add(e.v.fromBufferAttribute(g,i));e.way.multiplyScalar(-1/(e.near.length||1));
  e.tip.fromBufferAttribute(g,e.i);e.way.add(e.tip).normalize();return e
}

// Whoever sits in a basket must not come through its side. An unseen skin round it is painted after the
// room and before him: what of him lies behind it is not painted at all. wear(models) says who.
export function skin(scene,g,name='Nook skin'){
  const mesh=new T.Mesh(g,new T.MeshBasicMaterial({colorWrite:false})),late={};
  mesh.name=name;mesh.frustumCulled=false;mesh.matrixAutoUpdate=false;mesh.renderOrder=8;mesh.visible=false;scene.add(mesh);
  const shift=(e,d)=>{for(const n of e)n.renderOrder+=d};
  return {mesh,wear(models){
    for(const id in late)if(!models.some(m=>m.root.uuid===id)){shift(late[id],-10);delete late[id]}
    for(const m of models)if(!late[m.root.uuid]){const e=late[m.root.uuid]=[];m.root.traverse(n=>e.push(n));shift(e,10)}
    mesh.visible=models.length>0
  }}
}

// How far two in one nook have moved together, 0…1 for each: softly, whenever the other one comes.
export const pair={girl:0,dog:0,cat:0,red:0};
export function pairs(list,dt,ready=q=>q.phase==='stay'){
  for(const q of list){const on=list.length>1&&ready(q)&&list.some(p=>p!==q&&ready(p))?1:0;if(q.phase==='in'&&q.t<.1)pair[q.h]=0;if(q.phase!=='out')pair[q.h]+=max(-dt/.7,min(dt/.7,on-pair[q.h]))}
}

// ---- The cloth: from its middle outwards, `around` threads of `rings` knots each. Where it lies is
// told by balls {x,y,z,r,k}: it falls from the highest one over all the others and hangs down from
// where it is widest. The middle follows at once, the hem later: that is all its weight.
const none=[],around=52,rings=20,steps=16;
export function sheet(scene,{half=.7,paint,name='Nook sheet'}){
  const n=around*rings+1,pos=new Float32Array(n*3),nor=new Float32Array(n*3),uv=new Float32Array(n*2),index=[],want=new Float32Array(n*3),far=[],ca=[],sa=[],la=[],lb=[];
  const at=(i,j)=>1+(j-1)*around+(i+around)%around;
  uv[0]=uv[1]=.5;
  for(let i=0;i<around;i++){
    const a=i/around*2*PI,x=la[i]=ca[i]=cos(a),y=lb[i]=sa[i]=sin(a);
    // A square with round corners.
    far[i]=half/Math.pow(Math.pow(abs(x),7)+Math.pow(abs(y),7),1/7);
    for(let j=1;j<=rings;j++){const l=far[i]*j/rings,k=at(i,j)*2;uv[k]=.5+.5*l*ca[i]/half;uv[k+1]=.5+.5*l*sa[i]/half}
    index.push(0,at(i+1,1),at(i,1));
    for(let j=1;j<rings;j++){const p=at(i,j),q=at(i+1,j),r=at(i,j+1),s=at(i+1,j+1);index.push(p,q,r,q,s,r)}
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3).setUsage(T.DynamicDrawUsage));g.setAttribute('normal',new T.BufferAttribute(nor,3).setUsage(T.DynamicDrawUsage));g.setAttribute('uv',new T.BufferAttribute(uv,2));g.setIndex(index);
  const mat=new T.MeshLambertMaterial(typeof document==='undefined'?{color:0xfff7da,side:T.DoubleSide}:{map:texture(256,256,paint),side:T.DoubleSide});
  // The side turned to the lens is painted a few centimetres nearer: ears, elbows and whiskers stay under it.
  mat.onBeforeCompile=q=>{q.vertexShader=q.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
    float facing=smoothstep(0.,.35,dot(normalize(transformedNormal),normalize(-mvPosition.xyz)));
    vec4 nearer=projectionMatrix*vec4(mvPosition.xyz*(1.-.055*facing/length(mvPosition.xyz)),1.);
    gl_Position.z=nearer.z/nearer.w*gl_Position.w;`)};
  mat.customProgramCacheKey=()=>'sheet';
  const mesh=new T.Mesh(g,mat);mesh.name=name;mesh.frustumCulled=false;mesh.receiveShadow=true;mesh.visible=false;scene.add(mesh);
  const reach=new Float32Array(around*steps),soft=new Float32Array(around*steps),hem=new Float32Array(around);
  let wet=true,spin=0;
  // It goes with whoever wears it: a step and a turn of his about (x,z), all at once. Without this
  // a quick turn would tear him out of it.
  function carry(x,z,dx,dy,dz,turned){
    spin+=turned;for(let i=0;i<around;i++){const a=i/around*2*PI-spin;ca[i]=cos(a);sa[i]=sin(a)}
    if(wet)return;const c=cos(turned),s=sin(turned);
    for(let k=0;k<n*3;k+=3){const u=pos[k]-x,v=pos[k+2]-z;pos[k]=x+u*c+v*s+dx;pos[k+1]+=dy;pos[k+2]=z+v*c-u*s+dz}
  }
  // Flat in the air: its middle, its size from 0 to 1, how it is tilted, how much it sags or bellies.
  function fly(x,y,z,size,tilt=0,belly=0,time=0){
    want[0]=x;want[1]=y+belly*.5;want[2]=z;
    for(let i=0;i<around;i++)for(let j=1;j<=rings;j++){
      const l=far[i]*j/rings*size,k=at(i,j)*3,u=j/rings;
      want[k]=x+ca[i]*l;want[k+1]=y+belly*(.5-u*u)+tilt*l*ca[i]+.05*size*u*sin(3*la[i]+4*lb[i]+time*11);want[k+2]=z+sa[i]*l
    }
  }
  // Over somebody. `balls`: the highest first. `faces` {a,brow,open,wide,far}: in the direction a the hem
  // is drawn up over a brow of this height, open 0…1, so that he looks out; `far` from the top. `pull`: [direction, metres] somebody tugs at the hem.
  function drape(balls,count,time,{faces=none,looks=0,pull=0,to=0,floor=.03,stir=0,size=1}={}){
    const top=balls[0],x=top.x,z=top.z,y0=top.y+top.r+.012,dy=(y0-floor)/(steps-1);
    want[0]=x;want[1]=y0;want[2]=z;
    for(let i=0;i<around;i++){
      let r=0;
      for(let s=0;s<steps;s++){
        const y=y0-dy*(s+.35);let w=0;
        for(let b=0;b<count;b++){
          const q=balls[b],v=y-q.y,R=(q.r+.014)*(q.r+.014)-v*v;if(R<=0)continue;
          const dx=q.x-x,dz=q.z-z,along=dx*ca[i]+dz*sa[i],off=dx*sa[i]-dz*ca[i],h=R-off*off;
          if(h>0)w=max(w,(along+sqrt(h))*(q.k===undefined?1:q.k))
        }
        r=max(r,w);reach[i*steps+s]=r
      }
    }
    // Cloth does not go into a gap: from thread to thread it is stretched.
    for(let pass=0;pass<5;pass++){
      for(let i=0;i<around;i++)for(let s=0;s<steps;s++){const a=reach[((i+around-1)%around)*steps+s],b=reach[((i+1)%around)*steps+s],c=reach[i*steps+s];soft[i*steps+s]=max(c,(a+b)*.5*.995)}
      reach.set(soft)
    }
    for(let i=0;i<around;i++){
      const a=i/around*2*PI-spin;
      const tug=pull*Math.pow(max(0,cos(a-to)),6);
      // The way of this thread: out from the top, down, and along the floor if any is left.
      let px=0,py=y0,s=0,done=0,j=1,hang=0;const total=far[i]*size;let end=total;
      for(let m=0;m<looks;m++){const o=faces[m],front=o.open*(1-smooth((abs(Math.atan2(sin(a-o.a),cos(a-o.a)))-o.wide)/.7));if(!(front>0))continue;let l=0,qx=0,qy=y0;for(let t=0;t<steps;t++){const nx=reach[i*steps+t],ny=y0-dy*(t+.35);if(ny<o.brow)break;l+=hypot(nx-qx,ny-qy);qx=nx;qy=ny}
        // Only the threads that run over this head, not those that hang down before it.
        const over=o.far>0?smooth((qx/o.far-.45)/.35):1;end=min(end,total+(max(.05,l)-total)*front*over)}
      hem[i]=end;
      while(j<=rings){
        const l=end*j/rings;let nx,ny,d;
        for(;;){
          if(s<steps){nx=reach[i*steps+s];ny=y0-dy*(s+.35)}else{nx=px+4;ny=floor}
          d=hypot(nx-px,ny-py);
          if(done+d>=l||s>=steps)break;
          if(nx<px+.004)hang+=py-ny;else hang*=.6;
          done+=d;px=nx;py=ny;s++
        }
        const u=d>0?(l-done)/d:0,R=px+(nx-px)*u,Y=max(floor,py+(ny-py)*u),free=min(1,hang/.28),w=j/rings;
        // Folds: a few deep ones, that run down from the shoulders and swing.
        const fold=free*(.034*cos(9*(a+spin)+1.3*sin(2*(a+spin))+time*.7)+.016*cos(17*(a+spin)+2+time*1.1))+.014*stir*w*sin(a*5+time*17)+tug*w*w,k=at(i,j)*3;
        const b=R+max(-.02,fold)+.012*w*free;
        want[k]=x+ca[i]*b;want[k+1]=Y+tug*.35*w*w+.004*sin(a*13+j);want[k+2]=z+sa[i]*b;j++
      }
    }
  }
  // Every knot goes to its place, the outer ones take their time. `now`: at once.
  function settle(dt,now,quick=26,slow=7){
    for(let j=0;j<=rings;j++){
      const e=now||wet?1:1-exp(-dt*(quick+(slow-quick)*sqrt(j/rings)));
      for(let i=0;i<(j?around:1);i++){const k=(j?at(i,j):0)*3;pos[k]+=(want[k]-pos[k])*e;pos[k+1]+=(want[k+1]-pos[k+1])*e;pos[k+2]+=(want[k+2]-pos[k+2])*e}
    }
    wet=false;
    nor.fill(0);
    for(let j=0;j<=rings;j++)for(let i=0;i<(j?around:1);i++){
      const k=(j?at(i,j):0)*3;let ux,uy,uz,vx,vy,vz;
      if(!j){const a=at(0,1)*3,b=at(around/2,1)*3,c=at(around/4,1)*3,d=at(around*3/4,1)*3;ux=pos[a]-pos[b];uy=pos[a+1]-pos[b+1];uz=pos[a+2]-pos[b+2];vx=pos[c]-pos[d];vy=pos[c+1]-pos[d+1];vz=pos[c+2]-pos[d+2]}
      else{const a=(j>1?at(i,j-1):0)*3,b=at(i,min(rings,j+1))*3,c=at(i-1,j)*3,d=at(i+1,j)*3;ux=pos[b]-pos[a];uy=pos[b+1]-pos[a+1];uz=pos[b+2]-pos[a+2];vx=pos[d]-pos[c];vy=pos[d+1]-pos[c+1];vz=pos[d+2]-pos[c+2]}
      const X=vy*uz-vz*uy,Y=vz*ux-vx*uz,Z=vx*uy-vy*ux,l=hypot(X,Y,Z)||1;nor[k]=X/l;nor[k+1]=Y/l;nor[k+2]=Z/l
    }
    g.attributes.position.needsUpdate=g.attributes.normal.needsUpdate=true
  }
  return {mesh,fly,drape,settle,carry,show(on){if(on!==mesh.visible){mesh.visible=on;if(on)wet=true}},reset(){mesh.visible=false;wet=true;carry(0,0,0,0,0,-spin)},triangles:index.length/3}
}
const smooth=x=>{x=max(0,min(1,x));return x*x*(3-2*x)};
