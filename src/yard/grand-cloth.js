// The red blanket of grand-fort.js as numbers: a net of points with threads between them that falls,
// billows, hangs over things and comes to rest by itself. No model in here, Node plays it.
//
// Places are those of the car: x to its left, y up, z ahead of its middle, metres. Row 0 of the net lies
// at the side of the car, the last one over the chairs; column 0 is the back hem, the last one the
// front hem, the one that is seen from the path.
//   pin(i,j,x,y,z,k)  somebody holds this point there, k 0…1 how firmly. Say it before every update()
//   ball(x,y,z,r,lift) a head or a back under it. The same: before every update(). `lift`: so far below its middle
//                     a thread is still taken up over it, never pushed down: a head never comes through the roof
//   wind {x,y,z}      air, metres a second: it takes hold only of what lies across it
//   roof(x,z)         how high the car is there. chairs: 0 they lie flat, 1 they stand
//   guide(f,k)        the whole net a little nearer to the shape f(u,v), k of the way in every step
//   update(dt)        true when something has moved. It falls asleep by itself, stir() wakes it
const {min,max,abs,sqrt}=Math;
export const size={n:23,m:23,w:3.24,d:3.2};
// The backs of the two chairs: x0 to x1 thick, from z0 to z1, y high.
export const backs=[{x:-2.5,z0:-.90,z1:-.44},{x:-2.5,z0:-1.52,z1:-1.06}],backHigh=1.0,seatHigh=.50;
const STEP=1/60,GRAVITY=8.2,GROUND=.028;

export function makeCloth({roof=()=>1.42,n=size.n,m=size.m,w=size.w,d=size.d}={}){
  const N=n*m,p=new Float32Array(N*3),q=new Float32Array(N*3),nor=new Float32Array(N*3),hold=new Float32Array(N),at=new Float32Array(N*3),dx=w/(n-1),dz=d/(m-1);
  const goal=new Float32Array(N*3),share=new Float32Array(N);let pull=0;
  const wind={x:0,y:0,z:0},balls=[];let used=0,asleep=false,still=0,quiet=0,late=0,limp=0;
  const c={n,m,p,wind,chairs:1,car:1,drag:4.6,most:4,get asleep(){return asleep},get limp(){return limp},set limp(v){limp=v}};
  // ---- Threads: along both ways, across, and over every second point against sharp creases.
  const links=[];const id=(i,j)=>i*m+j;
  const link=(a,b,rest,pull,push)=>links.push([a,b,rest,pull,push]);
  // Red and black by turns, so that no side of the net is pulled first.
  for(let odd=0;odd<2;odd++)for(let i=0;i<n;i++)for(let j=0;j<m;j++){
    if((i+j)%2!==odd)continue;
    if(i+1<n)link(id(i,j),id(i+1,j),dx,1,.35);if(j+1<m)link(id(i,j),id(i,j+1),dz,1,.35)
  }
  const cross=sqrt(dx*dx+dz*dz);
  for(let i=0;i+1<n;i++)for(let j=0;j+1<m;j++){link(id(i,j),id(i+1,j+1),cross,.28,.10);link(id(i+1,j),id(i,j+1),cross,.28,.10)}
  for(let i=0;i<n;i++)for(let j=0;j<m;j++){if(i+2<n)link(id(i,j),id(i+2,j),2*dx,.4,.055);if(j+2<m)link(id(i,j),id(i,j+2),2*dz,.4,.055)}
  const L=links.length,A=new Uint16Array(L),B=new Uint16Array(L),R=new Float32Array(L),P=new Float32Array(L),Q=new Float32Array(L);
  links.forEach((l,k)=>{A[k]=l[0]*3;B[k]=l[1]*3;R[k]=l[2];P[k]=l[3];Q[k]=l[4]});
  // The roof as a table: it is asked for every point in every step.
  const RX=15,RZ=17,table=new Float32Array(RX*RZ),x0=-.62,z0=-2,sx=1.24/(RX-1),sz=2.15/(RZ-1);
  c.measure=f=>{for(let i=0;i<RX;i++)for(let j=0;j<RZ;j++)table[i*RZ+j]=f(x0+i*sx,z0+j*sz)+.035};c.measure(roof);
  // Behind the roof the rear glass goes down, before it the windscreen and the bonnet.
  const high=(x,z)=>{if(z<-1.62)return z<-2.1?0:1.3-(-1.62-z)*.72;if(z>.18)return z<.95?1.39-(z-.18)*.53:.98-(z-.95)*.21;const u=min(RX-1.001,max(0,(x-x0)/sx)),v=min(RZ-1.001,max(0,(z-z0)/sz)),i=u|0,j=v|0,a=u-i,b=v-j,o=i*RZ+j;return (table[o]*(1-b)+table[o+1]*b)*(1-a)+(table[o+RZ]*(1-b)+table[o+RZ+1]*b)*a};
  // How wide the car is at that height, half of it: the belt is the widest, then the windows lean in.
  const wide=y=>y<.95?.92:.92-(y-.95)*.62;

  c.pin=(i,j,x,y,z,k=1)=>{const o=id(i,j);if(!(k>.004))return;hold[o]=k;at[o*3]=x;at[o*3+1]=y;at[o*3+2]=z};
  c.ball=(x,y,z,r,lift=0)=>{let b=balls[used];if(!b)b=balls[used]={x:0,y:0,z:0,r:0,lift:0,ox:x,oy:y,oz:z};used++;b.lift=lift;b.x=x;b.y=y;b.z=z;b.r=r};
  c.top=high;
  c.stir=()=>{asleep=false;still=quiet=0};
  c.get=(i,j,out)=>{const o=id(i,j)*3;out.x=p[o];out.y=p[o+1];out.z=p[o+2];return out};
  // All points at once: f(i,j,out) with i and j from 0 to 1.
  c.lay=f=>{const o={x:0,y:0,z:0};for(let i=0;i<n;i++)for(let j=0;j<m;j++){f(i/(n-1),j/(m-1),o);const k=id(i,j)*3;p[k]=q[k]=o.x;p[k+1]=q[k+1]=o.y;p[k+2]=q[k+2]=o.z}c.stir()};
  // The same as a wish: k of the way in every step, the rest is left to the air and to the threads.
  c.guide=(f,k)=>{pull=k;if(!(k>0))return;const o={x:0,y:0,z:0};for(let i=0;i<n;i++)for(let j=0;j<m;j++){o.k=1;f(i/(n-1),j/(m-1),o);const e=id(i,j)*3;goal[e]=o.x;goal[e+1]=o.y;goal[e+2]=o.z;share[id(i,j)]=o.k}};
  c.push=(f)=>{const v={x:0,y:0,z:0};for(let i=0;i<n;i++)for(let j=0;j<m;j++){v.x=v.y=v.z=0;f(i/(n-1),j/(m-1),v);const k=id(i,j)*3;q[k]-=v.x*STEP;q[k+1]-=v.y*STEP;q[k+2]-=v.z*STEP}c.stir()};
  function normals(){
    for(let i=0;i<n;i++)for(let j=0;j<m;j++){
      const a=id(max(0,i-1),j)*3,b=id(min(n-1,i+1),j)*3,e=id(i,max(0,j-1))*3,f=id(i,min(m-1,j+1))*3,o=id(i,j)*3;
      const ux=p[b]-p[a],uy=p[b+1]-p[a+1],uz=p[b+2]-p[a+2],vx=p[f]-p[e],vy=p[f+1]-p[e+1],vz=p[f+2]-p[e+2];
      const x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx,l=sqrt(x*x+y*y+z*z)||1;nor[o]=x/l;nor[o+1]=y/l;nor[o+2]=z/l
    }
  }
  function threads(){
    for(let k=0;k<L;k++){
      const a=A[k],b=B[k],x=p[b]-p[a],y=p[b+1]-p[a+1],z=p[b+2]-p[a+2],d2=x*x+y*y+z*z,r=R[k];
      const d=sqrt(d2)||1e-6,s=d>r?P[k]:Q[k]*(1-limp);if(!s)continue;
      const g=(d-r)/d*.5*s;p[a]+=x*g;p[a+1]+=y*g;p[a+2]+=z*g;p[b]-=x*g;p[b+1]-=y*g;p[b+2]-=z*g
    }
  }
  function grip(){for(let o=0,k=0;o<N;o++,k+=3){const h=hold[o];if(h){p[k]+=(at[k]-p[k])*h;p[k+1]+=(at[k+1]-p[k+1])*h;p[k+2]+=(at[k+2]-p[k+2])*h}}}
  // Out of everything solid, and what lies on something stays there.
  function things(last){
    const up=c.chairs>.5,fr=last?.55:0;
    for(let k=0;k<N*3;k+=3){
      let x=p[k],y=p[k+1],z=p[k+2],on=0;
      if(c.car&&x>-1&&z<2.1&&y<1.6){
        const W=wide(y),ax=abs(x);if(ax<W){const top=high(x,z);if(y<top){const a=W-ax,b=top-y;if(a<b&&x<0)x=-W;else y=top;on=1}}
      }
      if(up&&x<-2.3&&x>-2.7&&y<backHigh)for(let b=0;b<2;b++){
        const t=backs[b];if(z<t.z0-.09||z>t.z1+.09)continue;
        const e=x-t.x;if(abs(e)>.055)continue;const v=backHigh-y,h=.055-abs(e);if(v<h+.03)y=backHigh;else x=t.x+(e<0?-.055:.055);on=1
      }
      // Over the back the hem falls onto the seat.
      if(up&&x<-2.5&&x>-3.0&&y<seatHigh)for(let b=0;b<2;b++){const t=backs[b];if(z>t.z0-.09&&z<t.z1+.09){if(x+3.0<seatHigh-y)x=-3.0;else y=seatHigh;on=1}}
      for(let b=0;b<used;b++){
        const t=balls[b],ex=x-t.x,ey=y-t.y,ez=z-t.z,l=ex*ex+ey*ey+ez*ez;
        if(t.lift>0&&ey<t.r&&ey>-t.lift){const w=t.r*t.r-ex*ex-ez*ez;if(w>0){const top=t.y+sqrt(w);if(y<top){y=top;q[k+1]=y;on=max(on,.35)}continue}}
        if(l>=t.r*t.r)continue;
        const s=sqrt(l)||1e-4,g=t.r/s;x=t.x+ex*g;y=t.y+ey*g;z=t.z+ez*g;on=max(on,.35)
      }
      if(y<GROUND){y=GROUND;on=1}
      p[k]=x;p[k+1]=y;p[k+2]=z;
      if(on&&fr){const f=fr*on;q[k]+=(x-q[k])*f;q[k+2]+=(z-q[k+2])*f;q[k+1]+=(y-q[k+1])*f*.6}
    }
  }
  function step(){
    const h=STEP,g=GRAVITY*h*h,air=min(1,c.drag*h),wx=wind.x*h,wy=wind.y*h,wz=wind.z*h;let fast=0;
    // Nobody touches it: it grows heavy and comes to rest, and does not tremble for ever between two pegs.
    const go=.992-min(.55,max(0,quiet-1.5)*.16);normals();
    for(let k=0;k<N*3;k+=3){
      let vx=(p[k]-q[k])*go,vy=(p[k+1]-q[k+1])*go,vz=(p[k+2]-q[k+2])*go;
      // The air holds back what lies across the way, and lets through what goes edge on.
      const x=nor[k],y=nor[k+1],z=nor[k+2],a=((vx-wx)*x+(vy-wy)*y+(vz-wz)*z)*air;vx-=x*a;vy-=y*a;vz-=z*a;
      const v=vx*vx+vy*vy+vz*vz;if(v>.0144){const s=.12/sqrt(v);vx*=s;vy*=s;vz*=s}
      q[k]=p[k];q[k+1]=p[k+1];q[k+2]=p[k+2];p[k]+=vx;p[k+1]+=vy-g;p[k+2]+=vz;
      if(pull){const s=pull*share[k/3];p[k]+=(goal[k]-p[k])*s;p[k+1]+=(goal[k+1]-p[k+1])*s;p[k+2]+=(goal[k+2]-p[k+2])*s}
    }
    for(let i=0;i<7;i++){threads();grip();if(i%3===2)things(false)}
    things(true);
    for(let k=0;k<N*3;k+=3){const a=abs(p[k]-q[k])+abs(p[k+1]-q[k+1])+abs(p[k+2]-q[k+2]);if(a>fast)fast=a}
    return fast/h
  }
  // `calm`: nothing else pulls at it just now, so it may go to sleep.
  c.update=(dt,calm=false)=>{
    if(asleep&&calm){used=0;hold.fill(0);return false}
    asleep=false;quiet=calm?quiet+dt:0;late=min(late+dt,.1);let fast=0,moved=false;
    // A slow machine sees fewer steps, not a slower film.
    for(let i=0;late>=STEP&&i<c.most;i++){late-=STEP;fast=max(fast,step());moved=true}
    if(late>STEP)late=0;
    if(moved){still=fast<.10&&calm?still+dt:0;if(still>.7||quiet>7)asleep=true;used=pull=0;hold.fill(0)}
    return moved
  };
  // For whoever comes later: it hangs there already.
  c.settle=(seconds,before)=>{for(let t=0;t<seconds;t+=STEP){if(before)before(c,t);step();used=pull=0;hold.fill(0)}for(let k=0;k<N*3;k++)q[k]=p[k];asleep=true;still=1};
  c.finite=()=>{for(let k=0;k<N*3;k++)if(!(abs(p[k])<20))return false;return true};
  c.stretch=()=>{let s=0;for(let k=0;k<L;k++)if(P[k]===1){const a=A[k],b=B[k],x=p[b]-p[a],y=p[b+1]-p[a+1],z=p[b+2]-p[a+2];s=max(s,sqrt(x*x+y*y+z*z)/R[k])}return s};
  return c
}
// ---- What holds it up. Row 0 lies on the roof of the car, a peg holds it on each chair, and the front
// hem is tied up beside the car like the curtain of a theatre: that is the door. `up` 1 it hangs, 0 let go,
// `tied` 1 the door is open, 0 the curtain is down. `high` 1 somebody big is at the door and lifts it over his head.
const front=-.28,deep=size.d/(size.m-1),col=z=>Math.round(15+(z-front)/deep),along=j=>front+(j-15)*deep,row=16,edge=-.33;
const pleat=[-.18,-.32,-.20,-.32,-.22];
// The door: which points of the front hem are tied up, and where.
const ties=[[3,-.93,.98,-.27,.8],[4,-.95,.95,-.24,1],[5,-.98,.92,-.21,1],[6,-1.03,.89,-.19,.8]];
export function rig(c,up,tied,shut=0,high=0){
  if(!(up>.01))return;
  const k=up>=1?1:up*up*.3;
  for(let j=6;j<=15;j++){const z=along(j);c.pin(0,j,edge,c.top(edge,z),z,k)}
  for(const b of backs)for(const z of [b.z0+.07,b.z1-.07]){const j=col(z);c.pin(row,j,b.x,backHigh+.004,along(j),k*.9)}
  // It falls down before the post of the first chair, not behind it.
  for(const x of [-.06,0,.06]){const z=backs[0].z1,i=row+(x<0?1:x>0?-1:0);c.pin(i,14,backs[0].x+2*x,backHigh-(x?.05:.01),z+.09,k*.7);c.pin(i,15,backs[0].x+2*x,backHigh-(x?.18:.13),z+.15,k*.7);c.pin(i,16,backs[0].x+2*x,backHigh-(x?.32:.27),z+.16,k*.5)}
  // Beside the car the curtain falls in pleats down the door: first over the edge of the roof, then straight
  // down, and where that is all the cloth there is, its hem stays a little higher.
  const w=k*(1-.75*tied)*.22;
  for(let i=0;i<5;i++){
    const x0=edge-(i/row)*(-backs[0].x+edge),y0=c.top(edge,front)-.029*i,l=(.94+.012*i+x0)*1.12,z=pleat[i];
    for(let j=16;j<=22;j++){const s=(j-15)*deep*1.03,t=Math.min(1,s/l),y=y0-t*l*.42-Math.max(0,s-l);if(y<.04)break;c.pin(i,j,x0+(-.94-.012*i-x0)*t,y,front+(z-front)*t,w)}
  }
  // They are hiding: quick, down with the curtain.
  if(shut>.05)for(let i=5;i<=15;i++){const x=edge-(i/row)*(-backs[0].x+edge);c.pin(i,22,x,.06,-.17,.30*shut);c.pin(i,20,x,.33,-.20,.16*shut)}
  if(tied>.01){const t=tied*k;for(const [i,x,y,z,f] of ties)c.pin(i,22,x,y+.34*high,z+.10*high,t*f)}
  if(high>.01)for(let i=7;i<=11;i++)c.pin(i,22,-1.06-(i-6)*.125,1.24-.035*(i-6)*(i-6)*.4,-.10,k*high*.55)
}
// How it lies in the air just before it sinks: a little hill over the chairs and the edge of the roof.
export const above=(u,v,o)=>{o.x=-.30-u*2.75;o.z=-2.35+v*2.6;o.y=1.60-u*.42+.34*Math.sin(Math.PI*u)*Math.sin(Math.PI*v)+.05*Math.sin(v*9+u*5);return o};
// Torn off: over the heads of all who sit before the house. And on the ground, in a hundred folds.
export const over=(u,v,o)=>{o.x=-.66-u*2.1;o.z=-.16+v*2.3;o.y=1.42+.30*Math.sin(Math.PI*u)*Math.sin(Math.PI*v)+.07*Math.sin(v*8+u*6);return o};
export const heap=(u,v,o)=>{o.x=-.86-u*1.78;o.z=-.06+v*1.72+.06*Math.sin(u*17);o.y=.05;return o};
