import * as T from 'three';

const {PI,sin,cos,min,max,abs,sqrt,hypot,acos,atan2,exp,floor}=Math;
const clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x, mix=(a,b,k)=>a+(b-a)*k;
const smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
const color=c=>new T.Color(c);

// The tongue for the films: a soft flat strip with a groove. It hangs on the skull
// and is bent anew in every frame, see lick() below.
const lickRows=13,lickCols=12;
export function makeLick({smooth:add,joint},head){
  const g=new T.BufferGeometry(),n=lickRows*(lickCols+1),p=new Float32Array(3*n),u=new Float32Array(3*n),ids=[];
  for(let i=0,j=0;i<lickRows;i++)for(let m=0;m<=lickCols;m++,j+=3){
    // The place along and round it is read by the painter only.
    p[j]=i/(lickRows-1);p[j+1]=m/lickCols;u[j+1]=1;
    if(i&&m){const a=i*(lickCols+1)+m;ids.push(a-lickCols-2,a-1,a-lickCols-1,a-1,a,a-lickCols-1)}
  }
  g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('normal',new T.BufferAttribute(u,3));g.setIndex(ids);
  add(g,q=>{
    const a=2*PI*q.y,groove=max(0,sin(a))*exp(-((cos(a)/.24)**2));
    return color(0xf56f8c).lerp(color(0xff9fb0),.55*q.x*q.x).lerp(color(0xc8405f),.55*groove*(1-.6*q.x)).multiplyScalar(1.06)
  },.16,0);
  const lick=joint(head,'Lick');lick.visible=false;lick.frustumCulled=false;return lick
}
// Eyes shut with pleasure: two soft lids with a thick arc below them, in place of the eyes.
export function makeSquint({oval,cord,joint},head){
  for(const s of [-1,1]){
    oval((q,n)=>color(0x8d8481).lerp(color(0xb9b0a8),clamp(.5+.6*n.y)),s*.052,.002,.0855,.031,.026,.015,0,16,10,0,.419*s,.123*s);
    cord(0x1d171f,.0043,[[.0215*s,-.0125,.1015],[.032*s,.0025,.1045],[.049*s,.0092,.1035],[.068*s,.0035,.0945],[.0825*s,-.0125,.081]],14,0,6)
  }
  const squint=joint(head,'Squint',0,.009,-.003);squint.visible=false;return squint
}

// Everything the cats do in the pranks, see `fun` in yard/antics.js. The ordinary
// update() has already posed the cat; act() bends that pose towards the film by the
// weights it is given and undo() takes it all back. The trunk is one rigid mesh, so
// here it is bent on the CPU along its spine, and the neck follows the skull.
export function makeActor({root,body,head,eyes,squint,jaw,tongue,lick,ears,tail,legs}){
  // ---- A pose in numbers: the trunk and the head, then nine for every paw.
  const X=0,Y=1,Z=2,RX=3,RY=4,RZ=5,PF=6,PR=7,YF=8,YR=9,NP=10,HP=11,HY=12,HR=13,n=14,each=9;
  const S=new Float64Array(n+4*each),P=new Float64Array(n+4*each);
  const v=new T.Vector3(),w=new T.Vector3(),h0=new T.Vector3(),nb=new T.Vector3(),mouth=new T.Vector3(),was=new T.Vector3(),left=new T.Vector3(),anchor=new T.Vector3();
  const ax=new T.Vector3(),ay=new T.Vector3(),az=new T.Vector3(),hint=new T.Vector3(),dir=new T.Vector3(),wrist=new T.Vector3(),knee=new T.Vector3(),hip=new T.Vector3();
  const qb=new T.Quaternion(),qn=new T.Quaternion(),qh=new T.Quaternion(),qf=new T.Quaternion(),qt=new T.Quaternion(),q0=new T.Quaternion(),q1=new T.Quaternion(),q2=new T.Quaternion(),q3=new T.Quaternion();
  const e=new T.Euler(),m4=new T.Matrix4(),xAxis=new T.Vector3(1,0,0),zAxis=new T.Vector3(0,0,1);
  const turn=(q,x,y,z)=>q.setFromEuler(e.set(x,y,z,'YXZ'));
  const foot=(i,x,y,z,toe=0,yaw=0,roll=0,ny=0,nt=0,ankle=-.295)=>{
    const a=n+i*each;P[a]=x;P[a+1]=y;P[a+2]=z;P[a+3]=toe;P[a+4]=yaw;P[a+5]=roll;P[a+6]=ny;P[a+7]=nt;P[a+8]=ankle
  };
  const go=k=>{for(let i=0;i<S.length;i++)S[i]+=(P[i]-S[i])*k};
  const trunk=(x,y,z,rx,ry,rz,pf,pr,yf,yr,np,hp,hy,hr)=>{
    P[X]=x;P[Y]=y;P[Z]=z;P[RX]=rx;P[RY]=ry;P[RZ]=rz;P[PF]=pf;P[PR]=pr;P[YF]=yf;P[YR]=yr;P[NP]=np;P[HP]=hp;P[HY]=hy;P[HR]=hr
  };

  // ---- The spine: thirteen stations 4 cm apart, each with its three axes and its middle.
  const N=13,M=new Float64Array(N*12),roll=new Float64Array(N),fat=new Float64Array(N).fill(1),tall=new Float64Array(N).fill(1);
  const both=[0,1],ways=[1,-1];
  let hump=0,longer=1;
  function station(i,x,y,z,pitch,yaw){
    const ca=cos(yaw),sa=sin(yaw),cb=cos(pitch),sb=sin(pitch),cc=cos(roll[i]),sc=sin(roll[i]),j=i*12,f=fat[i],t=tall[i];
    M[j]=(cc*ca+sc*sa*sb)*f;M[j+1]=sc*cb*f;M[j+2]=(-cc*sa+sc*ca*sb)*f;
    M[j+3]=(-sc*ca+cc*sa*sb)*t;M[j+4]=cc*cb*t;M[j+5]=(sc*sa+cc*ca*sb)*t;
    M[j+6]=sa*cb;M[j+7]=-sb;M[j+8]=ca*cb;M[j+9]=x;M[j+10]=y;M[j+11]=z
  }
  function curve(){
    station(6,0,hump,0,0,0);
    for(const d of ways){
      const bend=d>0?S[PF]:S[PR],side=d>0?S[YF]:S[YR];let x=0,y=hump,z=0,last=0;
      for(let i=1;i<7;i++){
        const k=min(1,i*.04/.17),mid=(k+last)/2,step=.04*longer*d;last=k;
        x+=step*sin(side*mid)*cos(bend*mid);y-=step*sin(bend*mid);z+=step*cos(side*mid)*cos(bend*mid);
        station(6+d*i,x,y,z,bend*k,side*k)
      }
    }
  }
  // Where a point of the resting trunk is now, in the trunk's own space.
  function at(out,x,y,z){
    const t=(z+.24)/.04,i=clamp(floor(t),0,N-2),b=t-i,a=1-b,j=i*12,k=j+12;
    return out.set(
      (M[j+9]*a+M[k+9]*b)+x*(M[j]*a+M[k]*b)+y*(M[j+3]*a+M[k+3]*b),
      (M[j+10]*a+M[k+10]*b)+x*(M[j+1]*a+M[k+1]*b)+y*(M[j+4]*a+M[k+4]*b),
      (M[j+11]*a+M[k+11]*b)+x*(M[j+2]*a+M[k+2]*b)+y*(M[j+5]*a+M[k+5]*b))
  }
  const place=(out,x,y,z)=>{at(out,x,y,z).applyQuaternion(qb);out.x+=S[X];out.y+=S[Y];out.z+=S[Z];return out};
  function frame(){qb.setFromEuler(e.set(S[RX],S[RY],S[RZ],'XYZ'));curve()}

  // ---- What the painted model looks like at rest. Taken at the first film, after Ryzhik got his stripes.
  let kept=null,played=false,puffed=0,hold=0;
  // Locks are quads after the skin: two corners at the root, two at the tip. Bristling, the tip stands up.
  function stand(g,much){
    const {position:p,normal:q,uv}=g.attributes,list=[],to=[],a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3();
    for(let i=0;i<p.count;i++)if(uv.getX(i)>=0&&uv.getY(i)>.9){
      a.fromBufferAttribute(p,i).add(b.fromBufferAttribute(p,i+1)).multiplyScalar(.5);
      b.fromBufferAttribute(p,i+2).add(c.fromBufferAttribute(p,i+3)).multiplyScalar(.5);
      const l=a.distanceTo(b)*much;a.addScaledVector(c.fromBufferAttribute(q,i),l).sub(b);
      list.push(i+2,i+3);to.push(a.x,a.y,a.z,a.x,a.y,a.z);i+=3
    }
    return {list:Uint16Array.from(list),to:Float32Array.from(to)}
  }
  function keep(){
    const p=body.geometry.attributes.position,q=body.geometry.attributes.normal,count=p.count;
    kept={skull:head.scale.clone(),brush:tail.scale.clone(),pos:p.array.slice(),nor:q.array.slice(),row:new Uint8Array(count),part:new Float32Array(count),neck:new Float32Array(count),near:new Uint8Array(count),share:new Float32Array(count),high:new Float32Array(count),deep:new Float32Array(count),
      coat:stand(body.geometry,1.5),face:stand(head.geometry,1.1),tuft:stand(tail.geometry,1.7),skin:head.geometry.attributes.position.array.slice(),fur:new Float32Array(3*count),
      hang:tail.geometry.attributes.position.array.slice(),hangN:tail.geometry.attributes.normal.array.slice()};
    tail.geometry.boundingSphere.radius=.62;body.geometry.computeBoundingSphere();body.geometry.boundingSphere.radius+=.12;
    for(let i=0;i<count;i++){
      const y=kept.pos[3*i+1],z=kept.pos[3*i+2],t=(z+.24)/.04,r=clamp(floor(t),0,N-2);
      kept.row[i]=r;kept.part[i]=t-r;kept.neck[i]=collar(y,z);
      const c=link(y),o=min(J-2,floor(c));kept.near[i]=o;kept.share[i]=c-o;kept.high[i]=foot0+tone*c/(J-1);kept.deep[i]=.140+.050*c/(J-1)
    }
    const g=eyes.geometry.attributes,lid=[];
    for(let i=0;i<g.position.count;i++)if(g.uv.getY(i)===0&&g.color.getX(i)<.12)lid.push(3*i);
    kept.lid={list:lid,at:g.position.array.slice()};
    for(const g of [body.geometry,tail.geometry])g.attributes.position.setUsage(T.DynamicDrawUsage)
  }
  function bristle(k){
    if(abs(k-puffed)<.01&&(k||!puffed))return;
    puffed=k;
    const {list,to}=kept.face,p=head.geometry.attributes.position,a=p.array,s=kept.skin;
    for(let i=0,j=0;i<list.length;i++,j+=3){const l=3*list[i];a[l]=s[l]+k*to[j];a[l+1]=s[l+1]+k*to[j+1];a[l+2]=s[l+2]+k*to[j+2]}
    p.needsUpdate=true
  }
  // The line of the lid is stern. Surprised, it rises at the nose and gives way at the temple.
  let raised=0;
  function brows(k){
    if(k===raised)return;
    raised=k;
    const p=eyes.geometry.attributes.position,a=p.array,{list,at:s}=kept.lid;
    for(let i=0;i<list.length;i++){const j=list[i],x=abs(s[j]);a[j+1]=s[j+1]+k*(.0035+.017*smooth((.050-x)/.026)-.013*smooth((x-.058)/.03))}
    p.needsUpdate=true
  }
  // The neck is a second soft rod, from the chest into the skull: seven stations along a bent line.
  const J=7,NT=new Float64Array(12*J),NK=new Float64Array(12),tone=.25,foot0=-.08,p1=new T.Vector3(),p2=new T.Vector3(),p3=new T.Vector3();
  function neckFrame(){
    // Everything here is in the space of the trunk.
    turn(q1,S[PF]*.91,S[YF]*.91,roll[10]);at(nb,0,foot0,.140);
    p3.set(0,0,-.017).applyQuaternion(head.quaternion).add(head.position);
    const l=nb.distanceTo(p3)*.36,fur=min(1,abs(S[NP])+4*max(0,l/.36-.26));
    p1.set(0,.98,.20).applyQuaternion(q1).multiplyScalar(l).add(nb);p2.set(0,.98,.20).applyQuaternion(head.quaternion).multiplyScalar(-l).add(p3);
    for(let i=0;i<J;i++){
      const u=i/(J-1),t=1-u,j=12*i,a=t*t*t,b=3*t*t*u,c=3*t*u*u,d=u*u*u;
      m4.makeRotationFromQuaternion(q2.copy(q1).slerp(head.quaternion,.85*u));const m=m4.elements,g=fur*sin(PI*min(1,u*1.05)),wide=1+.10*g,deep=1+.16*g;
      for(let k=0;k<3;k++){NT[j+k]=m[k]*wide;NT[j+3+k]=m[4+k];NT[j+6+k]=m[8+k]*deep}
      NT[j+9]=nb.x*a+p1.x*b+p2.x*c+p3.x*d;NT[j+10]=nb.y*a+p1.y*b+p2.y*c+p3.y*d;NT[j+11]=nb.z*a+p1.z*b+p2.z*c+p3.z*d
    }
  }
  // Which link of the neck a height belongs to, and how much of the neck a point has at all.
  const link=y=>clamp((y-foot0)/tone)*(J-1),collar=(y,z)=>smooth((y-foot0)/.11)*smooth((z-mix(.07,0,clamp(y/.13)))/.11);
  function skin(out,x,y,z){
    at(out,x,y,z);const k=collar(y,z)*hold;
    if(k>0){
      const t=link(y),i=min(J-2,floor(t)),b=t-i,a=1-b,j=12*i,c=j+12,u=t/(J-1),v=y-foot0-tone*u,w=z-.140-.050*u;for(let g=0;g<12;g++)NK[g]=NT[j+g]*a+NT[c+g]*b;
      out.set(mix(out.x,NK[9]+NK[0]*x+NK[3]*v+NK[6]*w,k),mix(out.y,NK[10]+NK[1]*x+NK[4]*v+NK[7]*w,k),mix(out.z,NK[11]+NK[2]*x+NK[5]*v+NK[8]*w,k))
    }
    return out
  }
  function flesh(puff){
    const {pos,nor,row,part,neck,near,share,high,deep,coat}=kept,g=body.geometry.attributes,p=g.position.array,q=g.normal.array;
    let from=pos;
    if(puff>.01){from=kept.fur;from.set(pos);for(let i=0,j=0;i<coat.list.length;i++,j+=3){const l=3*coat.list[i];from[l]+=puff*coat.to[j];from[l+1]+=puff*coat.to[j+1];from[l+2]+=puff*coat.to[j+2]}}
    for(let i=0,j=0;i<row.length;i++,j+=3){
      const a=row[i]*12,c=a+12,b=part[i],d=1-b,x=from[j],y=from[j+1],nx=nor[j],ny=nor[j+1],nz=nor[j+2];
      const x0=M[a]*d+M[c]*b,x1=M[a+1]*d+M[c+1]*b,x2=M[a+2]*d+M[c+2]*b,y0=M[a+3]*d+M[c+3]*b,y1=M[a+4]*d+M[c+4]*b,y2=M[a+5]*d+M[c+5]*b;
      let ox=M[a+9]*d+M[c+9]*b+x*x0+y*y0,oy=M[a+10]*d+M[c+10]*b+x*x1+y*y1,oz=M[a+11]*d+M[c+11]*b+x*x2+y*y2;
      let mx=nx*x0+ny*y0+nz*(M[a+6]*d+M[c+6]*b),my=nx*x1+ny*y1+nz*(M[a+7]*d+M[c+7]*b),mz=nx*x2+ny*y2+nz*(M[a+8]*d+M[c+8]*b);
      const k=neck[i]*hold;
      if(k>0){
        const l=1-k,o=near[i]*12,h=o+12,f=share[i],e=1-f,v=y-high[i],w=from[j+2]-deep[i];
        const a0=NT[o]*e+NT[h]*f,a1=NT[o+1]*e+NT[h+1]*f,a2=NT[o+2]*e+NT[h+2]*f,b0=NT[o+3]*e+NT[h+3]*f,b1=NT[o+4]*e+NT[h+4]*f,b2=NT[o+5]*e+NT[h+5]*f,c0=NT[o+6]*e+NT[h+6]*f,c1=NT[o+7]*e+NT[h+7]*f,c2=NT[o+8]*e+NT[h+8]*f;
        ox=ox*l+k*(NT[o+9]*e+NT[h+9]*f+a0*x+b0*v+c0*w);oy=oy*l+k*(NT[o+10]*e+NT[h+10]*f+a1*x+b1*v+c1*w);oz=oz*l+k*(NT[o+11]*e+NT[h+11]*f+a2*x+b2*v+c2*w);
        mx=mx*l+k*(a0*nx+b0*ny+c0*nz);my=my*l+k*(a1*nx+b1*ny+c1*nz);mz=mz*l+k*(a2*nx+b2*ny+c2*nz)
      }
      p[j]=ox;p[j+1]=oy;p[j+2]=oz;q[j]=mx;q[j+1]=my;q[j+2]=mz
    }
    g.position.needsUpdate=g.normal.needsUpdate=true
  }

  // ---- The tail, a rope of eleven links laid out in the space of the root.
  const K=12,gap=.0387,low=-.022,T0=new Float64Array(3*K),TC=new Float64Array(3*K),TM=new Float64Array(12*K),D=new Float64Array(3*K);
  const line=[[-22,0,0],[0,0,0],[38,-32,0],[78,-55,0],[132,-69,0],[188,-73,0],[238,-72,0],[293,-62,0],[336,-42,0],[361,-8,7],[378,11,12],[396,13,16],[404,14,18]];
  for(let i=0;i<K;i++){
    const y=(low+i*gap)*1000;let j=0;while(j<line.length-2&&line[j+1][0]<y)j++;
    const [a,b,c]=line[j],[d,f,g]=line[j+1],t=(y-a)/(d-a);
    T0[3*i]=mix(c,g,t)*.001;T0[3*i+1]=y*.001;T0[3*i+2]=mix(b,f,t)*.001
  }
  // Blend link i towards a direction.
  const lean=(i,x,y,z,k)=>{const j=3*i,l=hypot(x,y,z)||1;D[j]+=(x/l-D[j])*k;D[j+1]+=(y/l-D[j+1])*k;D[j+2]+=(z/l-D[j+2])*k};
  function tailRope(ground,brush,puff){
    const s=tail.scale,p=tail.geometry.attributes.position,q=tail.geometry.attributes.normal,a=p.array,b=q.array;
    // The links in the tail's own turned space, from the first to the tip.
    q0.copy(qt).conjugate();q3.set(0,0,0,1);
    let x=T0[0]*s.x,y=T0[1]*s.y,z=T0[2]*s.z;
    for(let i=0;i<K;i++){
      const j=3*i,c=min(i,K-2)*3;
      ax.set((T0[c+3]-T0[c])*s.x,(T0[c+4]-T0[c+1])*s.y,(T0[c+5]-T0[c+2])*s.z);const l=ax.length();ax.divideScalar(l);
      TC[j]=x;TC[j+1]=y;TC[j+2]=z;
      dir.set(D[c],D[c+1],D[c+2]).normalize();
      if(ground>0){
        // Nothing under the floor: a link that would dip runs along it.
        const now=anchor.y+(wrist.set(x,y,z).applyQuaternion(qt)).y,r=(i>8?.030:.037)*(1+.5*brush),to=now+dir.y*l;
        if(to<r){const up=clamp((r-now)/l,-.95,.95),flat=hypot(dir.x,dir.z)||1,f=sqrt(1-up*up)/flat;dir.set(mix(dir.x,dir.x*f,ground),mix(dir.y,up,ground),mix(dir.z,dir.z*f,ground))}
      }
      dir.applyQuaternion(q0).normalize();
      ay.copy(ax).applyQuaternion(q3);q1.setFromUnitVectors(ay,dir);q3.premultiply(q1);
      m4.makeRotationFromQuaternion(q3);const m=m4.elements,g=12*i,big=1+brush*(.25+.75*sin(PI*min(1,(i+1.5)/K)));
      // In between lies the scale Ryzhik's tail has: S⁻¹·R·S.
      TM[g]=m[0]*big;TM[g+1]=m[1]*s.x/s.y*big;TM[g+2]=m[2]*s.x/s.z*big;TM[g+3]=m[4]*s.y/s.x;TM[g+4]=m[5];TM[g+5]=m[6]*s.y/s.z;TM[g+6]=m[8]*s.z/s.x*big;TM[g+7]=m[9]*s.z/s.y*big;TM[g+8]=m[10]*big;
      if(i<K-1){x+=dir.x*l;y+=dir.y*l;z+=dir.z*l}
    }
    // The ordinary sway never touches the depth.
    for(let i=2;i<a.length;i+=3){a[i]=kept.hang[i];b[i]=kept.hangN[i]}
    if(puff>.01){const {list,to}=kept.tuft;for(let i=0,j=0;i<list.length;i++,j+=3){const l=3*list[i];a[l]+=puff*to[j];a[l+1]+=puff*to[j+1];a[l+2]+=puff*to[j+2]}}
    for(let i=0;i<a.length;i+=3){
      const X=a[i],Y=a[i+1],Z=a[i+2],t=(Y-low)/gap,r=t<0?0:t>K-2?K-2:floor(t),f=t-r;
      let ox=0,oy=0,oz=0,nx=0,ny=0,nz=0;
      for(let c=0;c<2;c++){
        const k=c?f:1-f,j=3*(r+c),g=12*(r+c),u=X-T0[j],o=Y-T0[j+1],m=Z-T0[j+2];
        ox+=k*(TC[j]/s.x+TM[g]*u+TM[g+3]*o+TM[g+6]*m);oy+=k*(TC[j+1]/s.y+TM[g+1]*u+TM[g+4]*o+TM[g+7]*m);oz+=k*(TC[j+2]/s.z+TM[g+2]*u+TM[g+5]*o+TM[g+8]*m);
        nx+=k*(TM[g]*b[i]+TM[g+3]*b[i+1]+TM[g+6]*b[i+2]);ny+=k*(TM[g+1]*b[i]+TM[g+4]*b[i+1]+TM[g+7]*b[i+2]);nz+=k*(TM[g+2]*b[i]+TM[g+5]*b[i+1]+TM[g+8]*b[i+2])
      }
      a[i]=ox;a[i+1]=oy;a[i+2]=oz;b[i]=nx;b[i+1]=ny;b[i+2]=nz
    }
    points.tail.position.set(TC[21]/s.x,TC[22]/s.y,TC[23]/s.z)
  }

  // ---- The tongue: a strip along a bent line, left in LC. What touches is as far ahead as the
  // tongue goes, and it climbs only a third of the way with the tip: the tip sweeps over the
  // point it has to reach, instead of pushing the whole head the other way.
  const LC=new Float64Array(3*lickRows),inside=.024;
  let reachZ=0,reachY=0;
  function bow(out,lap){
    const l=inside+(.052+.008*max(0,lap))*out,step=l/(lickRows-1),start=-.30+.26*max(0,lap),end=lap>0?mix(-.75,2.05,sqrt(lap)*(1.35-.35*lap)):mix(-.75,-2.35,-lap);
    let y=-.050,z=.098;reachZ=z;
    for(let i=0;i<lickRows;i++){
      const u=i/(lickRows-1),a=mix(start,end,smooth((u-.22)/.78)),j=3*i;
      LC[j]=y;LC[j+1]=z;LC[j+2]=a;reachZ=max(reachZ,z);reachY=y;
      y+=step*sin(a);z+=step*cos(a)
    }
  }
  function strip(out){
    const g=lick.geometry.attributes,p=g.position.array,q=g.normal.array,thick=.0042;
    for(let i=0,j=0;i<lickRows;i++){
      const u=i/(lickRows-1),y=LC[3*i],z=LC[3*i+1],a=LC[3*i+2],c=cos(a),s=sin(a);
      // Broad and round at the tip.
      const round=u>.72?sqrt(max(0,1-((u-.72)/.285)**2)):1,wide=(.0125+.0078*smooth(u*1.5))*round*(.75+.25*out)+.0002,h=thick*(1.15-.45*u)*max(.25,round);
      for(let m=0;m<=lickCols;m++,j+=3){
        const b=2*PI*m/lickCols,x=cos(b),o=sin(b),lift=h*o+.0042*x*x*round-(o>0?.0016*(1-abs(x)):0),nx=x*h,no=o*wide,k=1/(hypot(nx,no)||1);
        p[j]=x*wide;p[j+1]=y+lift*c;p[j+2]=z-lift*s;
        q[j]=nx*k-(o>0?.35*x:0);q[j+1]=no*k*c;q[j+2]=-no*k*s
      }
    }
    g.position.needsUpdate=g.normal.needsUpdate=true
  }

  // ---- The legs. Hip or shoulder, the wrist where S wants it, and the bend in the plane of the hint.
  function basis(q,x,y){az.crossVectors(x,y);m4.makeBasis(x,y,az);return q.setFromRotationMatrix(m4)}
  function limb(i){
    const leg=legs[i],{end,x,z,l,m,h,upper,lower,heel,paw}=leg,a=n+i*each;
    // The ordinary pose has its own way to hang the shoulders: add only what the film moves.
    place(hip,x,0,z).sub(v.copy(leg.from)).add(leg.home);
    const yaw=S[a+4],ny=S[a+6],nt=S[a+7],k=S[a+8];
    wrist.set(S[a],S[a+1],S[a+2]);knee.copy(wrist);
    if(h){knee.y+=h*cos(k)*cos(nt);knee.x+=h*(sin(k)*sin(yaw)-cos(k)*sin(nt));knee.z+=h*sin(k)*cos(yaw)}
    dir.subVectors(knee,hip);
    const d=dir.length()||1e-4,r=clamp(d,abs(l-m)+.02,l+m-.0012);dir.divideScalar(d);
    if(r!==d){knee.copy(hip).addScaledVector(dir,r);if(!h)wrist.copy(knee)}
    hint.set(cos(nt)*cos(ny),sin(nt),-cos(nt)*sin(ny)).addScaledVector(dir,-hint.dot(dir));
    if(hint.lengthSq()<1e-6)hint.set(1,0,0).addScaledVector(dir,-dir.x);
    hint.normalize();
    const bend=end*acos(clamp((r*r-l*l-m*m)/(2*l*m),-1,1));
    basis(q0,hint,ay.copy(dir).negate());
    q0.multiply(q1.setFromAxisAngle(xAxis,atan2(m*sin(bend),l+m*cos(bend))));
    upper.position.copy(hip);upper.quaternion.copy(q0);
    lower.quaternion.setFromAxisAngle(xAxis,-bend);q0.multiply(lower.quaternion);
    if(h){
      // From the heel straight to the paw.
      dir.subVectors(knee,wrist).normalize();
      ax.copy(hint).addScaledVector(dir,-hint.dot(dir));if(ax.lengthSq()<1e-6)ax.copy(hint);ax.normalize();
      basis(q1,ax,ay.copy(dir));q2.copy(q0).conjugate().multiply(q1);heel.quaternion.copy(q2);q0.copy(q1)
    }
    // Lying on the back the whole leg has rolled over by nt, the paw with it.
    turn(q1,S[a+3],yaw,S[a+5]);if(nt)q1.premultiply(q2.setFromAxisAngle(zAxis,nt));
    paw.quaternion.copy(q0).conjugate().multiply(q1)
  }

  // ---- The skull on its neck: q0 the turn of the chest, nb the root of the neck, h0 the middle of the head.
  const back={k:0,side:0},f0={hx:0,hy:0,hz:0,neck:0};
  function skull(){
    place(nb,0,.05,.155);
    const y=S[YF]*.91,p=S[PF]*.91;
    // The same order as in station(): turn, tilt, twist.
    qf.copy(qb).multiply(turn(q0,p,y,roll[10]));
    turn(qh,S[HP],S[HY],S[HR]);
    if(back.k>0){
      // On the back of the head, the crown away from the body, the face to the sky or to a side.
      const a=clamp(back.side,-1.5,1.5);ax.set(-cos(a),sin(a)*.985,sin(a)*.17).normalize();
      ay.set(0,-.17,.985);ay.addScaledVector(ax,-ay.dot(ax)).normalize();basis(q1,ax,ay);qh.slerp(q1,back.k)
    }
    qh.multiply(turn(q1,f0.hx,f0.hy*(1-back.k),f0.hz));
    // It swings on the neck as well, not only about its own middle.
    v.set(0,.12,.052).applyQuaternion(turn(q1,S[NP]+.38*f0.hx,.25*f0.hy,.42*f0.hz)).applyQuaternion(qf);
    w.set(0,-.10,1).applyQuaternion(qh);const s=f0.neck;
    v.multiplyScalar(1+(s>0?.22:.34)*s);
    h0.copy(nb).add(v).addScaledVector(w,(s>0?.052:.030)*s)
  }
  // Move the trunk so that a point that is at p goes by d: turn about the hips, slide the rest.
  function pull(p,x,y,z,round,slide){
    place(hip,0,0,-.148);
    const vy=p.y-hip.y,vz=p.z-hip.z,a=clamp(round*(vy*z-vz*y)/(vy*vy+vz*vz+.01),-.4,.4),c=cos(a),s=sin(a),by=S[Y]-hip.y,bz=S[Z]-hip.z;
    S[X]+=x*slide;S[Y]=hip.y+by*c-bz*s+slide*(y-(vy*c-vz*s-vy));S[Z]=hip.z+by*s+bz*c+slide*(z-(vy*s+vz*c-vz));S[RX]+=a
  }

  // ---- What can be touched. They hang on the joints; those on the soft trunk are moved with it.
  const point=(on,name,x,y,z)=>{const o=new T.Object3D();o.name=name;o.position.set(x,y,z);on.add(o);return o};
  const spots=[['neck',0,.065,.250],['nape',0,.155,.098],['chest',0,-.02,.243],['back',0,.138,.085],['belly',0,-.124,-.03]];
  const pads=s=>point(legs[s>0?3:2].paw,'pad',0,-.0215,.012);
  const points={tongue:point(head,'tip',0,-.05,.125),nose:point(head,'tip',0,-.024,.137),crown:point(head,'crown',0,.106,-.012),brow:point(head,'brow',0,.062,.080),
    cheek:[point(head,'cheek',-.096,-.030,.060),point(head,'cheek',.096,-.030,.060)],tail:point(tail,'tip',0,.249,-.072),hands:[pads(-1),pads(1)]};
  points.paw=points.hands[0];
  for(const [name,x,y,z] of spots)points[name]=point(body,name,x,y,z);

  // Everything back as the ordinary update() knows it.
  function undo(last){
    if(!played)return;
    played=false;
    body.position.x=0;body.rotation.set(0,0,0);body.scale.set(1,1,1);
    head.position.set(0,.18,.207);head.rotation.set(0,0,0);head.scale.set(kept.skull.x,1,kept.skull.z);
    tail.position.set(0,.025,-.202);tail.rotation.set(0,0,0);
    eyes.scale.set(1,1,1);eyes.visible=true;squint.visible=lick.visible=false;
    for(const {x,upper,lower,heel,paw} of legs){upper.position.x=x;upper.rotation.set(0,0,0);lower.rotation.set(0,0,0);heel.rotation.set(0,0,0);paw.rotation.set(0,0,0)}
    if(!last)return;
    bristle(0);brows(0);
    const g=body.geometry.attributes;g.position.array.set(kept.pos);g.normal.array.set(kept.nor);g.position.needsUpdate=g.normal.needsUpdate=true;
    const t=tail.geometry.attributes;for(let i=2;i<kept.hang.length;i+=3){t.position.array[i]=kept.hang[i];t.normal.array[i]=kept.hangN[i]}
    for(const [name,x,y,z] of spots)points[name].position.set(x,y,z);
    points.tongue.position.set(0,-.05,.125);points.tail.position.set(0,.249,-.072)
  }

  // How hard the shake is, and how far it has turned him, at `u` between the nose and the tip of the tail.
  let shakeAt=0,shakeK=0,flap=0;
  const gust=u=>{const t=shakeAt-.10*u;return shakeK*smooth((t-.10)/.10)*smooth((.80-t)/.16)},whirl=u=>gust(u)*sin(2*PI*8.6*shakeAt-2.7*u),wave=i=>sin(flap-i);
  // A paw folded over the belly, given as if he stood: it rolls over together with him.
  const limp=(i,x,y,z,toe,yaw,ankle)=>{const o=S[RZ],c=cos(o),s=sin(o);foot(i,S[X]+x*c-y*s,S[Y]+x*s+y*c,z,toe,yaw,0,yaw,o,ankle)};
  // The big wash, see `groom` in antics.js: when it began, and the numbers of this moment.
  const bath={from:-1,last:0,lick:0,wipe:0,rub:0,beat:0};
  function act(f,time){
    if(!kept)keep();
    played=true;
    const k=clamp(f.k),yawn=clamp((f.yawn||0)*k),whee=clamp((f.whee||0)*k),groom=clamp((f.groom||0)*k),lash=clamp((f.lash||0)*k),hike=abs(clamp((f.hike||0)*k,-1,1)),pawed=f.groomSide>0?1:-1;
    if(groom){
      if(bath.from<0||time-bath.last>.3)bath.from=time;bath.last=time;
      // Three licks on the paw, then twice with the wet paw from behind the ear over the eye, and again.
      const t=(f.groomAt||time-bath.from)%3.6,wipe=smooth((t-1.42)/.32)*smooth((3.5-t)/.3);
      bath.wipe=wipe;bath.lick=groom*smooth(t/.12)*smooth((1.5-t)/.14);bath.beat=sin(2*PI*2.1*t-1.3);bath.rub=.5-.5*cos(2*PI*clamp((t-1.66)/1.62)*2)
    }else{bath.from=-1;bath.lick=bath.wipe=0}
    const sit=max(clamp(f.sit*k),groom),hands=clamp(f.hands*k),down=clamp(f.bow*k),arch=clamp(f.arch*k),held=clamp(f.held*k),cling=clamp(f.cling*k),
      rub=clamp(f.rub*k,-1,1),paw=clamp(f.paw*k),squash=clamp(f.squash*k,-1,1),aim=clamp(f.aim*k),out=max(clamp(f.tongue*k),.78*bath.lick,.22*yawn),lap=mix(clamp(f.lap*k,-1,1),max(bath.beat,yawn),max(bath.lick,yawn)),wag=max(clamp(f.wag*k),abs(rub)),kick=f.kick*k;
    // Paws up on a knee: he cannot hang in the air, so he stands up for it by himself.
    const rear=max(clamp(f.rear*k),.8*hands*smooth((f.hh-.10)/.28)*(1-sit)*(1-cling)*(1-held)*(1-clamp(f.back*k)));
    back.k=back.side=f0.hx=f0.hy=f0.hz=f0.neck=0;
    const air=max(held,cling),slow=sin(time*3.05);
    // The shake: a wind-up, the twist that runs from the nose to the tip of the tail, and the fur that stays fluffy.
    const p=shakeAt=k*clamp(f.twist)?clamp(f.twist):0;shakeK=k;
    const wind=k*(p<.18?sin(PI*p/.18):0),shaking=p?gust(.35):0,fluff=p?k*smooth((p-.45)/.3)*smooth((1-p)/.12):0;

    // ---- 1. The ordinary pose as numbers.
    const sy=body.scale.y;
    S[X]=body.position.x;S[Y]=body.position.y;S[Z]=body.position.z;S[RX]=body.rotation.x;S[RY]=body.rotation.y;S[RZ]=body.rotation.z;S[PF]=S[PR]=S[YF]=S[YR]=S[NP]=0;
    qb.setFromEuler(body.rotation);qn.copy(qb).multiply(head.quaternion);e.setFromQuaternion(qn,'YXZ');S[HP]=e.x;S[HY]=e.y;S[HR]=e.z;
    was.copy(head.position);was.y*=sy;was.applyQuaternion(qb).add(body.position);
    roll.fill(0);fat.fill(1);tall.fill(sy);hump=0;longer=1;curve();
    for(let i=0;i<4;i++){
      const leg=legs[i],a=n+i*each,{upper,x,z}=leg,b=leg.at-upper.position.z,r=upper.rotation.y;
      place(leg.from,x,0,z);leg.home.copy(upper.position);
      S[a]=upper.position.x+sin(r)*b;S[a+1]=leg.wy;S[a+2]=upper.position.z+cos(r)*b;S[a+3]=leg.toe;S[a+4]=r;S[a+5]=0;S[a+6]=r;S[a+7]=0;S[a+8]=leg.ankle
    }
    // The head stands still for the film.
    S[HP]=mix(S[HP],-.07,k);S[HY]*=1-k;S[HR]*=1-k;
    skull();left.copy(was).sub(h0).multiplyScalar(1-k);
    back.k=clamp(f.back*k);back.side=f.hy;f0.hx=f.hx*k-.42*yawn-.10*whee+groom*mix(.34+.09*bath.beat*bath.lick,.40-.16*bath.rub,bath.wipe);f0.hy=f.hy*k+pawed*groom*mix(.10,.16,bath.wipe);f0.hz=f.hz*k-pawed*groom*mix(.10,.34+.10*bath.rub,bath.wipe);f0.neck=clamp(clamp(f.neck*k,-1,1)+.25*yawn,-1,1);

    // ---- 2. The poses, one over the other.
    const breathe=.003*slow;
    if(arch>0){
      const tip=.052,t=.004*sin(time*31)*arch;
      P.set(S);trunk(0,.360,0,0,0,0,1.22,-1.16,0,0,-1.42,.02,0,0);
      for(const s of both){const d=s?1:-1;foot(s,d*.054+t,tip,-.066,.52,0,0,0,0,-.10);foot(2+s,d*.056+t,tip,.078,.52)}
      go(arch);hump=.072*arch;
      // The belly is drawn in.
      for(let i=2;i<11;i++)tall[i]*=1-.20*arch*(1-abs(i-6)/5)
    }
    if(down>0){
      const t=.03*sin(time*2.1);
      P.set(S);trunk(0,.232,-.02,.60+.03*t,0,0,-.50,-.10,0,0,-.10,-.16,0,0);
      for(const s of both){const d=s?1:-1;foot(s,d*.072,.026,-.150,0,.05*d,0,.05*d,0,-.22);foot(2+s,d*.074,.028,.355,.04,-.04*d,0,.10*d,0)}
      go(down)
    }
    if(sit>0){
      P.set(S);trunk(0,.200+breathe,.012,-.88,0,0,-.20,.32,0,0,1.02,-.03,0,0);
      for(const s of both){const d=s?1:-1;foot(s,d*.100,.027,.030,0,.20*d,0,.42*d,0,-1.44);foot(2+s,d*.047,.025,.098,0,.06*d)}
      go(sit)
    }
    if(rear>0){
      P.set(S);trunk(0,.392+breathe,-.005,-1.20,0,0,-.10,.14,0,0,1.02,-.04,0,0);
      const t=.012*sin(time*2.4);
      for(const s of both){const d=s?1:-1;foot(s,d*.082,.026,-.045,0,.16*d,0,.20*d,0,-.62);foot(2+s,d*.058,.44+t*d,.215,1.15,0,0,.05*d)}
      go(rear)
    }
    if(back.k>0){
      // The legs come off the ground first and then roll over with him, folded over the belly.
      const t=sin(time*2.6),b=back.k;
      P.set(S);trunk(0,.121,-.03,.02,0,PI-.22*clamp(back.side,-1,1),-.10,-.34,0,0,1.36,-.4,0,0);
      const y=S[Y];go(b);S[Y]=mix(y,P[Y],smooth(b*1.35));
      limp(0,-.112,-.168-.055*kick,-.200-.075*kick,1.35-.4*kick,-.40,.62-.45*kick);limp(1,.112,-.166-.008*t,-.215,1.45,.40,.52);
      limp(2,-.070,-.168-.010*t,.075,2.35+.12*t,.30,0);limp(3,.070,-.150+.010*t,.090,2.5-.12*t,-.30,0);
      const l=smooth(b*2.4);for(let i=n;i<S.length;i++)if((i-n)%each!==7)S[i]+=(P[i]-S[i])*l;else S[i]=P[i]
    }
    if(held>0){
      // Soft and long, like a warm sock: the pelvis hangs, and all four legs dangle and swing a little late.
      const t=sin(time*1.7);
      P.set(S);trunk(0,.236+breathe,.004,-1.33,0,.03*t,-.12,.62,0,.10*t,1.02,-.16,0,.17+.03*t);
      for(const s of both){const d=s?1:-1,g=.026*t+.012*d*sin(time*1.7-1)+.07*kick*d;foot(s,d*.070,-.196+.008*d,.070+g,1.15+2*g,.12*d,0,.16*d,0,.16+1.5*g);foot(2+s,d*(.064+.006*s),.168-.014*s,.176+.6*g,1.30+1.5*g,.14*d,0,.05*d)}
      go(held);longer*=1+.06*held
    }
    if(cling>0){
      // He is a flag: the wave starts in the hands and grows towards the tail.
      const hy=f.hh||.42,hz=f.hd||.28;flap=time*13;
      P.set(S);trunk(.012*wave(.6),hy+.012*wave(.4),hz-.402,.02+.10*wave(.9),.05*wave(1.6),.10*wave(1.2),-.16+.14*wave(0),.10+.24*wave(1.9),0,.12*wave(2.6),.10,-.22,0,.07*wave(.5));
      for(const s of both){const d=s?1:-1;foot(s,d*.062+.02*wave(3),hy-.012+.045*wave(2.9+.7*s),hz-.860+.01*s,-1.25+.3*wave(3.2),.10*d,0,.10*d,0,1.38);foot(2+s,d*.034,hy,hz-.004,-.35,-.1*d,1.25*d,.0,0)}
      go(cling);longer*=1+.08*cling
    }
    if(rub){
      // S through him: the cheek pushes, the shoulder follows, the hips come after.
      const a=abs(rub),t=.05*sin(time*4.4);
      S[X]+=.042*rub;S[RY]-=.42*rub;S[RZ]-=.20*rub;S[YF]+=(1.05+t)*rub;S[YR]+=(.80-t)*rub;S[HY]+=.26*rub;S[HR]-=(.50+t)*rub;S[HP]+=.10*a;S[Y]+=.006*a
    }
    if(p){
      const b=whirl(.45),d=whirl(.7);
      S[Y]-=.030*wind+.030*shaking;S[Z]-=.018*wind;S[RX]+=.10*wind+.05*shaking;S[HP]+=.30*wind+.16*shaking;S[X]+=.012*b;S[YF]+=.16*whirl(.25);S[YR]+=.18*d;
      S[HY]+=.20*whirl(.12);S[HR]+=.80*whirl(0);
      for(let i=0;i<N;i++){const u=.25+.5*(1-i/(N-1));roll[i]+=(.34+.16*u)*whirl(u);const g=1+.05*gust(u)*abs(sin(2*PI*8.6*p-2.7*u));fat[i]*=g}
      for(let i=0;i<4;i++){const s=i%2?1:-1,a=n+i*each,g=max(wind,shaking);S[a]+=s*.030*g;S[a+2]+=(i<2?-1:1)*.022*g}
    }
    if(hike){
      // The tail tells it all: up like a mast, trembling, and the hind paws tread. The rump goes up a little.
      S[RX]+=.075*hike;S[Y]+=.010*hike;S[HP]-=.10*hike;S[X]+=.007*sin(time*11.5)*hike;S[RZ]+=.035*sin(time*11.5)*hike;
      for(let i=0;i<2;i++)S[n+i*each+1]+=.024*hike*max(0,sin(time*11.5+(i?PI:0)))
    }
    // Squash and stretch: lower and broader, or higher and thinner. The paws stay.
    if(squash){
      const g=1-.16*squash,t=1-.05*squash;
      for(let i=0;i<N;i++){fat[i]*=g;tall[i]*=t}
      S[Y]+=(squash>0?.026:.085)*squash*(1-.6*sit)*(1-back.k);longer*=1+.05*squash;
      if(sit)S[RX]-=.10*squash*sit
    }
    // The head follows the tongue: chin down before the stroke, up at the end of it.
    S[HP]-=.17*lap*smooth(out*2);
    // Asked to put his paws up on something he gets up by himself.
    const grip=hands*(1-cling);
    if(grip>0){
      const y=f.hh+.024,z=f.hd;P.set(S);
      for(const s of both){const d=s?1:-1;foot(2+s,d*(f.hw||.052),y,z,.16+.35*held,-.05*d,0,.10*d)}
      const t=S[n+2*each+1],r=S[n+3*each+1];
      for(let a=n+2*each;a<S.length;a++)S[a]+=(P[a]-S[a])*grip;
      // On the way up they go over the edge, not through it.
      const over=.05*sin(PI*grip)*(1-held);S[n+2*each+1]+=max(0,y-t)*over*3;S[n+3*each+1]+=max(0,y-r)*over*3
    }
    // Which paw is up: the right one, or with `lefty` the other.
    const high5=f.lefty?3:2;
    if(paw>0){
      // Pad ahead, the toes up. The pad has to be at the point, not the wrist.
      const a=n+high5*each,tilt=-1.36,c=cos(tilt),s=sin(tilt);
      const wy=f.py-(-.0215*c-.012*s),wz=f.pz-(-.0215*s+.012*c);
      S[a]=mix(S[a],f.px,paw);S[a+1]=mix(S[a+1],wy,paw);S[a+2]=mix(S[a+2],wz,paw);S[a+3]=mix(S[a+3],tilt,paw);S[a+4]*=1-paw;S[a+5]*=1-paw;S[a+6]=mix(S[a+6],-.10,paw);
      // The head and the chest make room for it.
      const o=f.lefty?-1:1;S[RZ]-=.09*paw*o;S[HY]-=.10*paw*o;S[HR]-=.10*paw*o;S[X]+=.012*paw*o
    }

    let stepped=0;
    // A point right under his chin: he takes a step back, to be seen licking and not nodding.
    if(aim>0&&!back.k){
      const close=.24+.05*rear-f.az,step=aim*(close<=0?0:min(.16,close*close/(close+.05)));
      stepped=step;S[Z]-=step;S[n+2]-=step;S[n+each+2]-=step;S[n+high5*each+2]-=step*(1-max(grip,paw));S[n+(5-high5)*each+2]-=step*(1-grip)
    }

    // ---- 3. Bring the hands and the mouth to their points: neck first, then the trunk leans in.
    bow(out,0);const level=reachY;bow(out,lap);reachY=mix(level,reachY,.35);
    const wet=smooth((out-.08)/.14);mouth.set(0,mix(-.024,reachY,wet),mix(.137,reachZ,wet));
    const hp=S[HP],hy=S[HY],hr=S[HR];
    let nx=0,ny=0,nz=0;
    const need=aim>0||grip>0||paw>0,loose=max(rear,held)*(1-grip);
    frame();place(was,0,0,.137);
    for(let turnNo=0;turnNo<(need?5:1);turnNo++){
      frame();
      if(need){
        for(let i=2;i<4;i++){
          const g=i===high5?max(paw,grip):grip;if(!g)continue;
          const a=n+i*each,leg=legs[i];place(hip,leg.x,0,leg.z).sub(leg.from).add(leg.home);
          v.set(S[a]-hip.x,S[a+1]-hip.y,S[a+2]-hip.z);const d=v.length(),far=.272,close=.12;
          if(d<close){S[Z]-=(close-d)*g*.9;frame()}
          else if(d>far){const t=(d-far)/d*g*(grip===g?.62-.5*aim:.9);v.multiplyScalar(t);w.copy(hip);pull(w,v.x*.5,v.y,v.z,sit>.3||rear>.3?.7:.75,sit>.5?.25:.55);frame()}
        }
        // The hind paws stay on the ground, and a cat who sits stays sitting.
        if(held<.5&&cling<.5){place(hip,0,0,-.148);const over=hip.y-mix(mix(.325,.128,sit),.335,rear);if(over>0){S[Y]-=over*(1-max(held,cling));frame()}}
      }
      S[HP]=hp;S[HY]=hy;S[HR]=hr;skull();
      if(aim>0){
        v.set(f.ax-h0.x,f.ay-h0.y,f.az-h0.z);
        // He would rather bend his knees than hang his head: the face has to be seen.
        const flatly=hypot(v.x,v.z),yaw=clamp(atan2(v.x,max(.02,v.z)),-1.1,1.1),down=-atan2(v.y,flatly)-.30,up=clamp(down*(down>0?.55:.8),-.95,.9);
        S[HP]=mix(hp,up,.8*aim);S[HY]=mix(hy,yaw,.85*aim);skull();
        // Where the middle of the head has to be.
        v.copy(mouth).applyQuaternion(qh);v.set(f.ax-v.x-h0.x,f.ay-v.y-h0.y,f.az-v.z-h0.z).multiplyScalar(aim);
        const l=v.length(),give=l>1e-5?min(1,.062/l):1;nx=v.x*give;ny=v.y*give;nz=v.z*give;
        if(turnNo<4&&l>.062){
          const t=1-give;w.copy(h0);
          pull(w,clamp(v.x*t,-.05,.05),v.y*t,v.z*t,sit>.4?.9:rear>.4?.75:.6,sit>.4?.22:.6);
          // As far as the hind legs and, if they stand, the forelegs go.
          frame();place(hip,0,0,-.148);
          if(hip.y>.325)S[Y]-=hip.y-.325;
          const base=mix(mix(-.06,.012,sit),-.03,rear)+.12-stepped;if(S[Z]>base)S[Z]=base;
          if(!grip){place(hip,0,0,.137);const over=hip.y-.322-.22*rear;if(over>0&&!paw){S[RX]+=over/.27;S[Y]-=over*.45}}
        }
      }
    }
    frame();skull();
    // Paws that hold on to nothing go where the chest goes.
    if(need&&loose>0){place(v,0,0,.137).sub(was).multiplyScalar(loose);for(let a=n+2*each;a<S.length;a+=each){const f=a===n+high5*each?1-paw:1;S[a]+=v.x*f;S[a+1]+=v.y*f;S[a+2]+=v.z*f}}
    // A forepaw that no longer reaches the ground is not left hanging: he tucks it up.
    if(need)for(let i=2;i<4;i++){
      const a=n+i*each,leg=legs[i];place(hip,leg.x,0,leg.z);
      const over=smooth((hip.y-S[a+1]-.292)/.05)*(1-loose)*(1-grip)*(1-max(cling,back.k))*(i===high5?1-paw:1);
      if(over>0){S[a+1]=mix(S[a+1],hip.y-.125,over);S[a+2]=mix(S[a+2],hip.z+.120,over);S[a+3]=mix(S[a+3],1.15,over)}
    }
    if(aim>0){h0.x+=nx;h0.y+=ny;h0.z+=nz}
    h0.add(left);
    if(groom){
      // The paw follows the face: before the mouth, or from the ear down over the eye.
      const i=pawed>0?3:2,a=n+i*each,u=smooth(groom),o=bath.wipe,r=bath.rub;
      v.set(pawed*mix(.012,mix(.088,.050,r),o),mix(-.066+.012*bath.beat*bath.lick,mix(.092,-.012,r),o),mix(.150,mix(.050,.128,r),o)).applyQuaternion(qh).add(h0);
      const up=.05*sin(PI*u);S[a]=mix(S[a],v.x,u)+pawed*up*.6;S[a+1]=mix(S[a+1],v.y,u);S[a+2]=mix(S[a+2],v.z,u)+up;
      S[a+3]=mix(S[a+3],mix(.95+.15*bath.beat*bath.lick,-.35,o),u);S[a+4]=mix(S[a+4],pawed*mix(-.45,-1.9,o),u);S[a+5]=mix(S[a+5],pawed*.5*o,u);S[a+6]=mix(S[a+6],pawed*mix(.10,.55,o),u)
    }

    // ---- 4. Onto the joints.
    body.position.set(S[X],S[Y],S[Z]);body.quaternion.copy(qb);body.scale.y=1;
    q0.copy(qb).conjugate();
    head.position.copy(h0).sub(body.position).applyQuaternion(q0);head.quaternion.copy(q0).multiply(qh);
    const puff=max(clamp(f.puff*k),arch,.9*fluff);
    const nod=squash<0?squash*1.5:squash*.6;
    head.scale.set(kept.skull.x*(1-.10*nod+.10*puff),1+.10*nod+.02*puff,kept.skull.z*(1-.07*nod+.04*puff));
    hold=smooth(k*1.6);neckFrame();flesh(puff);bristle(puff);
    for(let i=0;i<4;i++)limb(i);

    // ---- 5. The tail.
    at(tail.position,0,.025,-.202);
    qt.copy(tail.quaternion);turn(q1,S[PR],S[YR],roll[1]);tail.quaternion.copy(q1).multiply(qt);
    anchor.copy(tail.position).applyQuaternion(qb).add(body.position);qt.copy(qb).multiply(tail.quaternion);
    for(let i=0;i<K;i++){const j=3*i,c=min(i,K-2)*3;dir.set((T0[c+3]-T0[c])*tail.scale.x,(T0[c+4]-T0[c+1])*tail.scale.y,(T0[c+5]-T0[c+2])*tail.scale.z).normalize().applyQuaternion(qt);D[j]=dir.x;D[j+1]=dir.y;D[j+2]=dir.z}
    const quiver=.20*sin(time*34);
    for(let i=0;i<K;i++){
      const u=i/(K-1),tip=u*u*u;
      if(wag)lean(i,.10*sin(time*3.1)*u+(.25+.75*u)*quiver*u+.9*tip*rub,1,-.34*(1-u)+.9*tip*(1-abs(rub)),wag);
      if(rear)lean(i,.15*sin(time*2.6-2*u)+wag*quiver*u,mix(-.75,.55,smooth((u-.35)/.65)),-.9,rear);
      if(sit){
        // Off the rump, round the haunch and over the paws. The tip lives, a glad one stands up and quivers.
        const a=(u<.35?mix(2.5,1.25,u/.35):u<.62?mix(1.25,.05,(u-.35)/.27):mix(.05,-1.25,(u-.62)/.38))+.18*tip*sin(time*2.3),up=smooth((u-.55)/.4);
        lean(i,sin(a)+wag*quiver*up,u<.3?-.9:-.25+.5*tip*max(0,sin(time*2.3))+1.9*wag*up,cos(a),smooth(sit*1.5)*(1-rear))
      }
      if(back.k)lean(i,.25+.5*u*sin(time*2.2-2*u),-.35+(.5+.6*wag)*tip*max(0,sin(time*4)),-1,back.k);
      if(down)lean(i,.25*sin(time*3-2.5*u)+wag*quiver*u,mix(.95,1,u),mix(-.55,.75*smooth((u-.55)/.45),u),down);
      if(held)lean(i,.16*sin(time*1.7-2*u),mix(-1,.35+.4*wag,smooth((u-.45)/.55)),mix(.28,.75,u),held);
      if(cling)lean(i,.45*u*sin(time*13-3.2-3*u),.12+.62*u*sin(time*13-3.6-3.4*u),-1,cling);
      if(arch)lean(i,.05*quiver*u,1,-.42*(1-u)*(1-u)+.02,arch);
      if(hike)lean(i,.30*quiver*u,1,-.30*(1-u)*(1-u)+.05*sin(time*34+1)*u,hike);
      if(f.wind>0||whee)lean(i,.42*u*sin(time*15-3.2*u),.42+.5*u*sin(time*15-.6-3.4*u),-1,.85*clamp(max((f.wind||0)*k,.8*whee)));
      if(p)lean(i,1.5*u*whirl(.75+.25*u),mix(.55,.25,u),-.75,clamp(1.3*gust(.75+.2*u)+.5*fluff))
      // Cross: low behind him, and it whips from side to side, the tip a little later.
      if(lash){const q=sin(time*8.5-2.1*u);lean(i,1.7*u*q*(1.35-.35*q*q),.12+.42*u*(1-abs(q)),-.8,lash)}
    }
    tailRope((1-air)*k,.95*max(arch,.6*puff)+.25*fluff,max(arch,clamp(f.puff*k),.5*fluff));

    // ---- 6. The face.
    const shut=clamp(max(f.shut*k,smooth(yawn/.6),.62*bath.lick,.95*groom*bath.wipe,.30*hike,p?max(wind*.8,gust(.05)*1.1):0,.45*abs(rub))),wide=clamp(max(f.wide*k,.6*whee,.9*arch*(1-shut)))*(1-yawn);
    const calm=mix(eyes.scale.y,.87,k*(1-shut)),happy=shut>.5;
    eyes.scale.y=mix(mix(calm,1.17,wide),.10,smooth(shut/.48));eyes.scale.x=1+.05*wide;eyes.scale.z=1+.035*wide;
    brows(floor(wide*24)/24);eyes.visible=!happy;squint.visible=happy;
    if(happy){const t=smooth((shut-.46)/.24);squint.scale.set(1+.06*t,.55+.45*t+.10*max(0,shut-.9)*slow,1)}
    const open=max(f.mouth*k,1.25*yawn,.62*whee,.50*smooth(out*3),p?.35*gust(0):0);
    jaw.rotation.x=max(jaw.rotation.x*(1-k),.012+.60*open);
    if(out>.02){tongue.visible=false;lick.visible=true;strip(out);points.tongue.position.set(0,reachY,reachZ)}
    else points.tongue.position.set(0,-.05,.125);
    if(open>.12&&!lick.visible){tongue.visible=true;tongue.scale.y=clamp(2*open)}
    // Ears: folded when he is licked, aside when he is frightened, blown back in the wind.
    const breeze=max(clamp((f.wind||0)*k),.8*whee),fold=clamp(max(f.droop*k,.6*yawn,.72*breeze,.45*shut*(1-f.droop*k)*(out>.05?.7:.4),.8*cling,.85*arch,.5*held*shut));
    for(let i=0;i<2;i++){
      const s=i?1:-1,r=ears[i].rotation,q=1-.75*k;
      let ex=mix(r.x,-.10,k*.75),ey=mix(r.y,s*.34,k*.75),ez=mix(r.z,-s*.26,k*.75);
      ex=mix(ex,-.62,fold);ey=mix(ey,s*(.75-.35*arch),fold);ez=mix(ez,-s*(1.02+.10*arch),fold);
      ex+=.16*wide*(1-fold);ez+=s*.10*wide*(1-fold);
      // They lag behind the skull and slap round it.
      if(p){const g=whirl(-.18)*1.05;ez+=g-.35*s*shaking;ex-=.25*shaking}
      if(cling||breeze){ex+=.10*sin(time*21+i)*max(cling,1.4*breeze);ez+=.12*sin(time*26+i*2)*breeze}
      r.set(ex,ey,ez)
    }
    for(const [name,x,y,z] of spots)skin(points[name].position,x,y,z)
  }
  for(const leg of legs){leg.from=new T.Vector3();leg.home=new T.Vector3()}
  return {act,undo,points,get played(){return played}}
}
