import {clamp,turn} from '../../navigation.js';
import {plain} from '../antics.js';
import {props} from '../layout.js';
import {go,line,bump,hold,mix,smooth} from '../sled-films.js';
import {swing as onRopes} from '../poses.js';

// The two swings on their ropes: where a seat is, how each of the four looks on it, how he flies off
// and what happens to him where he comes down. Rules, buttons and players are in swing.js, polygons
// in swing-parts.js. No page and no three in here, a test plays it in Node.
//
// A swing hangs from its beam and moves along z; everybody up there looks along +z, down the free
// lane between the carousel and the seesaw. `a` is the angle in radians, ahead is more than zero.
const {PI,sin,cos,abs,min,max,hypot,atan2,acos,asin,sqrt,round,pow}=Math,tau=2*PI;
const base=props.find(p=>p.kind==='swing');
// `top` the beam, `half` from the middle to each seat, `L` the rope, `board` down to where one sits,
// `rope` from the middle of a seat to its ropes.
export const rig={x:base.x,z:base.z,top:2.02,half:.82,L:1.5,board:1.475,rope:.23,w:base.w,d:base.d};
export const seatX=i=>rig.x+(i?rig.half:-rig.half);
// The plain board, and the one with a back.
export const kinds=['board','chair'];
// A real pendulum: a bit under two and a half seconds to and fro.
export const W2=9.8/rig.L,W=sqrt(W2);
export const ampOf=(a,v)=>acos(clamp(1-(v*v/2/W2+1-cos(a)),-1,1));
// The speed that takes it from `a` up to `A`.
export const speedFor=(a,A)=>sqrt(max(0,2*W2*(cos(a)-cos(A))));
// How high is high, in radians. Below `low` one falls asleep, from `good` to `fine` it sings, over
// `high` the ropes go slack at the top, and at `off` he goes on alone. `top`: as high as good pushes
// ever take it, `proud`: from here on it counts as the very top.
export const zone={low:.25,good:.45,proud:.96,fine:1.13,top:1.12,high:1.17,off:1.27,most:1.36};
// ---- The rhythm. The mark on the scale goes to and fro as the seat does, at an even pace: 0 is in
// front, 1 at the very back. Green is just before the back, with orange on both sides of it. The higher
// it goes the narrower the green part, and at the end a red one grows.
export const beatOf=s=>abs(atan2(-s.v/W,s.a))/PI;
// `help` from skill.js, `hard`: «Профи». {from,to: green, near: where the orange begins, hot: the red}.
export function marks(A,help=1,hard=false,o={}){
  if(A<.15){o.from=.30;o.near=.18;o.to=o.hot=1;return o}
  const up=clamp((A-.4)/.7,0,1),red=clamp((A-.52)/.45,0,1);
  o.hot=1-(hard?.13:.105)*red;o.to=o.hot-.035*up;o.from=o.to-min(.46,(.36-.20*up)*help*(hard?.86:1));o.near=o.from-.10;return o
}
// 3 red, 2 green, 1 orange, 0 nothing at all.
export const gradeOf=(u,m)=>u>m.hot+.004?3:u>=m.from-.012&&u<=m.to+.012?2:u>=m.near?1:0;
// The yawns before he falls asleep, and how far his eyes are shut. `low`: seconds without a real swing.
export const yawnAt=low=>max(bump(low,4.3,6.1),bump(low,7.6,9.4));
export const sleepAt=low=>max(.22*go(low,5.5,7),go(low,9,10.6));
// The flags stand at the edge of the lane, each in its own row: never between the lens and a face.
export const edge={girl:rig.x-1.0,dog:rig.x-1.13,cat:rig.x+.80,red:rig.x+.93};
export const heroes=['girl','dog','cat','red'],isCat=h=>h==='cat'||h==='red';

// ---- Where things are
// From the place on a swing (x, y below the beam, z ahead) into the yard, and how a body is turned
// there. `s` is the seat: {i,a,twist,side}. Heading, tilt and bank are in the order of the stage.
export function hang(s,x,y,z,o){
  const ct=cos(s.twist),st=sin(s.twist),S=-sin(s.a),C=cos(s.a),cb=cos(s.side),sb=sin(s.side);
  // First round the ropes, then the swing itself, then the lean towards the friend.
  const x1=ct*x+st*z,z1=-st*x+ct*z,y2=C*y-S*z1,z2=S*y+C*z1;
  o.x=seatX(s.i)+cb*x1-sb*y2;o.y=rig.top+sb*x1+cb*y2;o.z=rig.z+z2;
  const n00=ct,n01=0,n02=st,n10=S*st,n11=C,n12=-S*ct;
  const m12=sb*n02+cb*n12,m02=cb*n02-sb*n12,m22=C*ct,m10=sb*n00+cb*n10,m11=sb*n01+cb*n11;
  o.tilt=-asin(clamp(m12,-1,1));o.h=atan2(m02,m22);o.bank=atan2(m10,m11);return o
}
// How far the root of a body is below the beam and ahead of the ropes when he sits.
const seatOf={girl:[-rig.board-.40,-.01],dog:[-rig.board,.085],cat:[-rig.board,.045],red:[-rig.board,.045]};
export const rootOf=h=>seatOf[h];
// Where one gets on and off: before the swing, or behind it.
export const door=(i,back)=>({x:seatX(i),z:rig.z+(back?-1.12:1.16)});
// Whoever pushes stands so far behind that the seat comes to his hands.
const arm={girl:.44,dog:.40,cat:.33,red:.33};
export const behind=(s,h)=>rig.z-max(.52,rig.L*sin(min(s.A||0,.60)))-arm[h];
export const watch=[{x:rig.x-2.35,z:rig.z+1.55},{x:rig.x+2.35,z:rig.z+1.5},{x:rig.x-2.6,z:rig.z+.7}];

// ---- Poses. `o` is where he is, `o.f` what his face and limbs do, see `plain` in antics.js. `o.rope`:
// where his right (−x) and his left hand hold the rope, on the swing: [x,y,z,how much] twice.
const blank={x:0,z:0,y:0,h:0,pace:0,air:false,v:0,tilt:0,bank:0,tumble:0,sink:0,flop:0,creep:0,wiggle:0,perk:0,white:0,dizzy:0,snow:0,spray:0,impact:0};
export const pose=()=>Object.assign({f:Object.assign({},plain),rope:[0,0,0,0,0,0,0,0]},blank);
export const fresh=o=>{for(const k in blank)o[k]=blank[k];for(const k in plain)o.f[k]=0;o.f.k=1;for(let i=0;i<8;i++)o.rope[i]=0;return o};

// What each of them does with the stick to the side. Three jokes for each, one after the other.
export const tricks={girl:['star','lean','wave'],dog:['salute','howl','noodle'],cat:['king','sock','salute'],red:['sock','king','salute']};
// How far he can reach out to the friend beside him.
const reach={girl:.50,dog:.40,cat:.38,red:.38};
export const meetX=(a,b)=>rig.x+(reach[a]-reach[b])*.5;

// `s` is the seat with all that goes on there, see swing.js: a, v, A, twist, side, slack, sleep, yawn,
// joy, fear, tk and trick (the joke), out (the hand to the friend) and at[] (where to), t, kick.
const G=[0,0];
export function seated(s,h,o){
  const f=o.f,[yl,zl]=seatOf[h],girl=h==='girl',dog=h==='dog',cat=isCat(h),t=s.t,awake=1-s.sleep;
  const A=max(s.A,.02),swing=clamp(s.v/(W*A),-1,1),far=smooth(A/.55),p=swing*(.12+.88*far)*awake;
  hang(s,0,yl+.10*s.slack,zl,o);
  // The face stays with whoever looks on, though the ropes lean back and forth.
  const level=clamp(s.a*.55,-.5,.5),rush=go(p,.15,.75),trick=s.tk>0?tricks[h][s.trick%3]:'',k=smooth(s.tk),inner=s.i?-1:1;
  f.hx=level-.06+.5*s.sleep+.05*sin(t*1.7)*s.sleep;f.hz=.24*s.sleep*(s.i?-1:1)+.05*sin(t*1.1)*awake;f.hy=.10*sin(t*.9)*awake;
  f.yawn=s.yawn;f.shut=max(.98*s.sleep,.9*bump(t%4.3,2.1,2.24)*awake*(1-s.fear));f.wide=max(s.fear,s.slack,bump(s.huh,0,.9));
  f.whee=.95*s.joy*rush*(1-s.fear);f.mouth=max(.85*s.fear*(.6+.4*rush),.9*bump(s.huh,.02,.8));f.squash=.55*bump(s.hit,0,.3)-.30*s.slack+.12*s.kick*rush;
  const laugh=s.joy*(1-rush)*(.45+.25*sin(t*3))+.9*bump(s.wob,.1,1.1);
  // Which hand is free for a joke or for the friend beside him, and how much.
  let offR=0,offL=0;
  if(girl){
    onRopes(f,{seat:.40,half:.212,high:.40-.05*far,pump:clamp(p*(1+.35*s.kick),-1,1)});
    f.laugh=max(0,laugh);f.bend+=.18*s.sleep;f.hx-=.05*s.joy;
    if(s.brake>0){const b=s.brake;f.feet=max(f.feet,b);f.ux=mix(f.ux,-.09,b);f.vx=mix(f.vx,.09,b);f.uy=f.vy=mix(f.uy,.13,b);f.uz=f.vz=mix(f.uz,.42,b);f.toe=mix(f.toe,-.5,b);f.bend=mix(f.bend,-.35,b)}
    if(trick==='star'){
      const w=.05*sin(t*9);f.feet=mix(f.feet,1,k);f.ux=mix(f.ux,-.31-w,k);f.vx=mix(f.vx,.31+w,k);f.uy=f.vy=mix(f.uy,.36,k);f.uz=f.vz=mix(f.uz,.34,k);f.toe=mix(f.toe,-.3,k);f.hz+=.32*sin(t*4)*k;f.puff=.8*k;f.laugh=max(f.laugh,.7*k)
    }else if(trick==='lean'){
      // Flat out, hair down, the world upside down.
      f.bend=mix(f.bend,-.98,k);f.hx=mix(f.hx,-.62,k);f.feet=mix(f.feet,1,k);f.ux=mix(f.ux,-.06,k);f.vx=mix(f.vx,.06,k);f.uy=f.vy=mix(f.uy,.60,k);f.uz=f.vz=mix(f.uz,.55,k);f.ry=f.ly=mix(f.ry,.80,k);f.rz=f.lz=mix(f.rz,-.02,k);f.laugh=max(f.laugh,.9*k)
    }else if(trick==='wave'){
      // Look, one hand!
      const x=-inner*.40,y=.98+.06*sin(t*11);if(inner>0){f.rx=mix(f.rx,x,k);f.ry=mix(f.ry,y,k);f.rz=mix(f.rz,.10,k);offR=k}else{f.lx=mix(f.lx,x,k);f.ly=mix(f.ly,y,k);f.lz=mix(f.lz,.10,k);offL=k}
      f.grip*=1-k;f.flat=k;f.hy+=-inner*.35*k;f.laugh=max(f.laugh,.6*k)
    }
    if(s.out>0){
      const w=smooth(s.out);handTo(s,h,G);f.hy+=inner*.62*w;f.laugh=max(f.laugh,.6*w);f.grip*=1-w;f.flat=max(f.flat,w);
      if(inner>0){f.lx=mix(f.lx,G[0],w);f.ly=mix(f.ly,G[1],w);f.lz=mix(f.lz,.12,w);offL=max(offL,w)}else{f.rx=mix(f.rx,G[0],w);f.ry=mix(f.ry,G[1],w);f.rz=mix(f.rz,.12,w);offR=max(offR,w)}
    }
    rope(o,0,f.rx,f.ry+yl,f.rz+zl,(1-offR)*f.right);rope(o,4,f.lx,f.ly+yl,f.lz+zl,(1-offL)*f.left);
    return o
  }
  // The pets sit upright and hold on with their forepaws. A cat who is hardly moving has no need to.
  const hold1=cat?max(go(A,.20,.42),s.fear):1-.55*s.sleep;
  f.sit=1;f.hands=hold1;f.hw=dog?.155:.142;f.hh=(dog?.40:.35)+.02*sin(t*2)*awake;f.hd=(dog?.17:.15)+.05*p;f.neck=.25*awake-.4*s.sleep;f.wag=awake*(.35+.65*s.joy)*(1-s.fear);
  if(dog){
    f.tongue=.85*s.joy*(1-s.yawn)*(1-s.slack);f.lap=.45*sin(t*13)*rush;f.droop=.55*s.sleep+.35*s.fear;f.puff=.4*s.fear;
    if(trick==='salute'){lift(f,s,k,.56+.05*sin(t*11),-inner,offs);f.hy+=-inner*.30*k;f.mouth=max(f.mouth,.4*k)}
    else if(trick==='howl'){f.hx=mix(f.hx,-.85,k);f.neck=mix(f.neck,.9,k);f.mouth=mix(f.mouth,.75,k);f.shut=max(f.shut,.95*k);f.tongue*=1-k}
    else if(trick==='noodle'){f.hz+=.62*sin(t*8.5)*k;f.hy+=.35*sin(t*8.5+1.2)*k;f.wind=.9*k;f.tongue=max(f.tongue,k);f.lap=sin(t*17)*k;f.shut=max(f.shut,.9*k)}
  }else{
    f.droop=.7*s.sleep+.55*rush*s.joy;f.puff=max(.9*s.fear,.6*s.slack);f.shut=max(f.shut,.85*s.joy*(1-rush)*(1-s.fear)*hold(t%6,1,4,.4));
    // Too high for him: he holds on and the rest of him flies behind like a flag.
    const flag=smooth(max((s.fear-.35)/.5,0))*(1-s.slack);
    if(flag>0){f.cling=flag;f.hands=1;f.hh=mix(f.hh,.50,flag);f.hd=mix(f.hd,.10,flag);f.hw=mix(f.hw,.05,flag);f.sit=1-flag}
    if(trick==='salute'){lift(f,s,k,.52+.05*sin(t*11),-inner,offs);f.hy+=-inner*.30*k}
    else if(trick==='king'){
      // No hands. He is not impressed.
      f.hands*=1-k;f.neck=mix(f.neck,.55,k);f.shut=max(f.shut,.95*k);f.hx=mix(f.hx,-.22,k);f.wag=max(f.wag,k)}
    else if(trick==='sock'){f.held=k*(1-flag);f.sit*=1-k;f.hands=max(f.hands,k);f.hh=mix(f.hh,.60,k);f.hd=mix(f.hd,.10,k);f.hw=mix(f.hw,.10,k);f.kick=sin(t*7)*k;f.wide=max(f.wide,.8*k);o.y+=.10*k}
  }
  if(laugh>0){f.shut=max(f.shut,.9*laugh*go(laugh,.3,.6));f.mouth=max(f.mouth,.45*laugh)}
  if(s.brake>0){f.sit*=1-.3*s.brake;f.squash=max(f.squash,.3*s.brake);f.wide=max(f.wide,.6*s.brake)}
  if(s.out>0){const w=smooth(s.out);handTo(s,h,G);f.paw=max(f.paw,w);f.lefty=inner>0?1:0;f.px=G[0];f.py=G[1];f.pz=.17;f.hy+=inner*.50*w;f.mouth=max(f.mouth,.4*w);offs[inner>0?1:0]=max(offs[inner>0?1:0],w)}
  const hy=f.hh+.026+yl,hz=f.hd+zl,w=f.hands;
  rope(o,0,-f.hw,hy,hz,w*(1-offs[0]));rope(o,4,f.hw,hy,hz,w*(1-offs[1]));offs[0]=offs[1]=0;
  return o
}
const offs=[0,0];
function lift(f,s,k,y,side,off){f.paw=k;f.lefty=side>0?1:0;f.px=side*.20;f.py=y;f.pz=.20;off[side>0?1:0]=k}
function rope(o,n,x,y,z,w){o.rope[n]=x;o.rope[n+1]=y;o.rope[n+2]=z;o.rope[n+3]=clamp(w,0,1)}
// The place where the two meet, seen from the seat of the one: how far to the side and how high.
function handTo(s,h,out){
  const dx=(s.meet===undefined?rig.x:s.meet)-seatX(s.i),y=-.98,c=cos(s.side),n=sin(s.side),lim=reach[h]+.02,x=dx*c+y*n;
  out[0]=clamp(x,-lim,lim);out[1]=-dx*n+y*c-seatOf[h][0];return out
}

// ---- Onto the seat: down in the knees, up, half round in the air, and plump.
export const HOP=.50;
export function hopOn(s,h,o,q){
  const w=line(s.t,.10,HOP),to=[o.x,o.y,o.z,o.h],f=o.f,k=go(w,.35,1),r=s.from;
  for(const n in f)if(n!=='k'&&!/^(hip|r|l|u|v|h|p)[xyzwhd]$/.test(n))f[n]*=k;f.k=1;
  o.x=mix(r.x,to[0],w);o.z=mix(r.z,to[2],w);o.y=mix(r.y,to[1],w)+4*(h==='girl'?.30:.38)*w*(1-w);o.h=r.h+turn(r.h,to[3])*smooth(w);o.tilt*=k;o.bank*=k;
  f.squash=.5*bump(s.t,-.02,.12)-.25*sin(PI*w);f.wide=max(f.wide,1-w);for(const n of [3,7])o.rope[n]*=go(w,.8,1);o.air=w>0&&w<1;return o
}

// ---- Behind the swing. `p` is who pushes: {h,t (since he stands there),k (since the last push, 9: long
// ago),miss (since he pushed nothing but air),z}.
export function pushing(p,s,o){
  const h=p.h,f=o.f,girl=h==='girl',u=p.k,shove=u<.55?bump(u,-.08,.55):0,miss=p.miss<1.1?p.miss:9,fall=miss<9?hold(miss,.10,.95,.12,.2):0,ready=min(1,p.t/.3)*(1-shove)*(1-fall);
  o.x=seatX(s.i);o.z=p.z+.34*shove+.42*go(miss,.0,.25)*(1-go(miss,.75,1.05))*(miss<9?1:0);o.y=0;o.h=0;o.pace=.9*bump(u,.02,.5);
  // He looks after the seat, up and down again.
  f.hx=-.10-.30*clamp(s.a,0,1)+.35*fall;f.wide=.35*ready+fall;f.squash=.22*ready*go(-s.a/max(.1,s.A),.2,.9)-.15*shove+.4*bump(miss,.1,.4);
  if(girl){
    f.right=f.left=1;const far=mix(.24,.47,shove),y=mix(.74,.84,shove);f.rx=-.15;f.lx=.15;f.ry=f.ly=mix(y,.50,fall);f.rz=f.lz=mix(far,.40,fall);f.flat=1;f.lean=mix(.12*ready,.42,shove);f.lean=mix(f.lean,.75,fall);f.laugh=max(.7*go(u,.45,.7)*(1-go(u,1.3,1.7)),miss<9?go(miss,.55,.8):0)
  }else{
    // Up on the hind legs, both paws against the seat.
    const up=max(ready*.92,shove);f.rear=up*(1-fall);f.hands=up*(1-fall);f.hh=mix(.46,.52,shove);f.hd=mix(.20,.36,shove);f.hw=.075;f.wag=1-fall;f.mouth=.35+.3*shove;f.bow=fall;f.neck=.2*ready;
    if(isCat(h)){f.puff=.5*fall;f.mouth*=.5}else f.tongue=.5
  }
  return o
}
// Friends who only look on: their heads go to and fro with the seat.
export function watching(b,s,o,t){
  const f=o.f,dx=seatX(s.i)-b.x,dz=rig.z+rig.L*sin(s.a)-b.z,y=rig.L*(1-cos(s.a)),off=turn(b.heading,atan2(dx,dz));
  f.k=1;f.hy=clamp(off,-1,1);f.hx=-.16-.5*y;f.wide=.3+.7*s.fear;f.mouth=.5*s.fear;
  if(b.kindOf==='girl')f.laugh=.6*s.joy*hold(t%5,1,2.6,.3);else{f.wag=.4+.6*s.joy;f.sit=1}
  return o
}

// ---- Off it goes. `F`: {h,i,kind,n (which landing),t,T,H,x0,y0,z0,a0,x1,z1,end}.
// What brings him down: his own jump, a swing that was too high, the feet on the ground, a slip.
export const JUMP=0,THROWN=1,STEP=2,SLIP=3;
export const landings=['nose','roll','belly'];
const ends=[1.35,2.75,2.55,2.35];
// After a slip: when the empty seat comes back over the place where he sits. 0: too weak to matter.
export function returns(a,v){
  if(ampOf(a,v)<.40)return 0;const a0=min(a,.25);
  for(let t=0,d=1/120;t<3.4;t+=d){v+=(-W2*sin(a)-.34*v)*d;a+=v*d;if(t>.62&&v>0&&a>a0-.12)return t}
  return 0
}
// How far it carries him: best on the way up, about half way to the top, and the faster the better.
export function carry(a,v){
  const u=clamp(a,.05,.85);return v>0?1.0+1.02*v*v*sin(2*u):.8+.5*max(0,a)
}
export const paws=z=>max(1,round((z-rig.z)/.3));
// Everything that follows from where it begins and ends: every screen works it out by itself.
export function flight(h,i,kind,n,x0,y0,z0,a0,x1,z1,bonk=0){
  const R=hypot(x1-x0,z1-z0),T=kind===STEP?.36:kind===SLIP?.34:min(1.25,.60+.095*R+(kind===THROWN?.14:0)),H=kind===STEP?.10:kind===SLIP?.02:kind===THROWN?1.25+.12*R:.22+.17*R;
  return {h,i,kind,n,t:0,T,H,x0,y0,z0,a0,x1,z1,bonk,end:kind===SLIP?(bonk?bonk+1.45:1.75):T+(kind===STEP?.22:kind===JUMP?ends[0]:ends[1+n])}
}
const armsUp=(f,k,y=.86)=>{f.right=f.left=max(f.right,k);f.rx=-.27;f.lx=.27;f.ry=f.ly=y;f.rz=f.lz=.05;f.flat=k};
const gladly=(h,f,k,e)=>{if(h==='girl')f.laugh=max(f.laugh,k);else{f.shut=max(f.shut,.95*k);f.mouth=max(f.mouth,.45*k);f.wag=max(f.wag,k);f.hz+=.10*sin(e*13)*k}};
export function flying(F,o,winter){
  const {h,kind,t,T}=F,f=o.f,girl=h==='girl',dog=h==='dog',cat=isCat(h),w=line(t,0,T),e=t-T,air=e<0,name=kind===THROWN?landings[F.n]:'';
  o.x=mix(F.x0,F.x1,w);o.z=mix(F.z0,F.z1,w);o.y=max(0,F.y0*(1-w)+4*F.H*w*(1-w));o.air=air;o.v=air?(-F.y0+4*F.H*(1-2*w))/T:0;o.h=0;f.k=1;
  o.impact=!air&&kind!==THROWN?.235*(1-go(e,0,.2)):0;
  if(kind===STEP){if(girl){f.seat=.35*sin(PI*w);f.k=1-go(e,0,.2)}else f.k=1-go(e,.05,.2);f.wide=.3;return o}
  if(kind===SLIP){slip(F,o,w,e);return o}
  if(air){
    const tuck=sin(PI*w);o.tilt=-F.a0*(1-go(w,0,.45));f.whee=.95;f.wide=kind===THROWN?1:.3;f.mouth=.9;f.wind=1;
    if(girl){
      f.hip=1-go(w,.05,.3);f.hipy=.52;f.seat=.42*tuck*(1-f.hip);armsUp(f,go(w,.02,.2),.92+.06*sin(t*19));f.laugh=kind===JUMP?.8:.3;
      if(name==='nose'){o.tumble=.5*go(w,.35,1);f.seat*=1-go(w,.4,.9)}else if(name==='roll')o.tumble=go(w,.15,1);
      else if(name==='belly'){o.tilt=mix(o.tilt,-.30,go(w,.2,.8));f.seat=go(w,.3,1)}
    }else{
      // Like a flying squirrel, and the cat turns over because he can.
      f.splat=hold(w,.05,kind===JUMP?.86:1.2,.2);f.sit=1-go(w,0,.12);f.tongue=dog?.9:0;f.lap=dog?sin(t*19):0;f.puff=cat?.9:.3;
      if(cat&&kind===JUMP){o.tumble=smooth(w)*1;f.splat=0;f.squash=.35*tuck}
      if(name==='nose')o.tumble=.27*go(w,.45,1)+(cat?1:0)*smooth(w);else if(name==='roll')o.tumble=smooth(w)*2
    }
    return o
  }
  const out=F.end-T,rest=1-go(e,out-.25,out);
  if(kind===JUMP){
    // Down on his feet, and what do you say now?
    f.k=rest;f.squash=.6*bump(e,-.02,.30)-.25*bump(e,.30,.62);const k=hold(e,.28,out-.1,.14,.2);
    if(girl){armsUp(f,k,.98+.05*sin(e*13));f.laugh=k;f.hx=-.12*k}
    else{f.sit=0;f.rear=.85*k;f.tongue=dog?.7*k:0;f.neck=.4*k;f.hx=-.15*k;gladly(h,f,.8*k,e);if(cat)f.shut=.9*k}
    return o
  }
  if(name==='nose'){
    // Head first into the soft: nothing to be seen of him but two legs and a tail that ask for help.
    const pull=1.20,pop=1.62,up=go(e,pull,pop),k=1-up;
    if(e<pop){
      o.tumble=girl?mix(.5,1,up):mix(.27,0,up);o.sink=(girl?.04:.20)*k+.05*bump(e,0,.2);o.y=.42*bump(e,pull+.05,pop);
      if(girl){f.feet=.9*k;const s=e*15;f.ux=-.12;f.vx=.12;f.uy=.03+.08*sin(s);f.vy=.03-.08*sin(s);f.uz=.16*sin(s);f.vz=-.16*sin(s);f.toe=.3;armsUp(f,1,.95);f.rx=-.34;f.lx=.34}
      else{f.wag=1;f.kick=sin(e*15);f.shut=1;f.squash=.3*sin(e*15)*k;f.splat=.4*k}
      f.shut=1;o.x+=.02*sin(e*24)*k;return o
    }
    const s=e-pop;f.k=rest;
    if(girl){f.seat=1-go(e,out-.4,out-.1);f.wide=1-go(s,.4,.6);f.puff=.8*(1-go(s,.35,.55));gladly(h,f,go(s,.45,.65),e)}
    else{f.sit=1-go(e,out-.35,out-.1);f.wide=1-go(s,.12,.2);f.puff=1-go(s,.1,.3);if(s<.95){f.twist=line(s,.12,.85);o.spray=line(s,.12,.85)}else gladly(h,f,go(s,.95,1.05),e);if(dog)f.tongue=.5*go(s,.9,1)}
    const left=1-go(s,girl?.45:.25,girl?.95:.6);o.white=.95*left;o.snow=.8*left;return o
  }
  if(name==='roll'){
    // Over and over, and then the yard goes on turning without him.
    const T1=.70,k=line(e,0,T1),q=e-T1;o.z+=.95*(1-(1-k)*(1-k));f.k=rest;
    if(k<1){o.tumble=girl?1+2*(k*(2-k)):2+2*(k*(2-k));f.squash=.7;f.shut=.8;if(girl){f.seat=.8;f.hx=.6;f.right=f.left=1;f.rx=-.13;f.lx=.13;f.ry=f.ly=.42;f.rz=f.lz=.26}o.snow=.5*k;return o}
    const d=hold(q,0,1.45,.1,.3);o.dizzy=d;f.hz=.34*sin(q*6)*d;f.hx=.18*cos(q*6)*d;o.bank=.12*sin(q*6+.6)*d;f.wide=.5*d;f.mouth=.4*d;
    if(girl){f.seat=1-go(e,out-.4,out-.1);f.right=f.left=d;f.rx=-.30;f.lx=.30;f.ry=f.ly=.30;f.rz=f.lz=.05}else{f.sit=1-go(e,out-.35,out-.1);f.tongue=dog?.8*d:0;f.squash=.25*d}
    o.snow=.5*(1-go(q,.8,1.3));gladly(h,f,go(q,1.1,1.35),e);return o
  }
  // On his belly over the ground like a bar of soap, once round, and to a stop with his chin on it.
  const k=1-pow(1-line(e,0,1.05),2.2),r=e-1.05,stop=go(e,1.0,1.2);o.z+=1.55*k;o.h=0;f.k=rest;
  if(girl){f.seat=1-go(e,out-.4,out-.1);o.tilt=-.30*(1-go(e,0,.3))-.12*(1-stop);armsUp(f,1-stop,.92);f.laugh=.95;f.wide=1-stop}
  else{const lie=1-go(e,1.75,1.98);f.splat=dog?lie:.6*lie;o.flop=cat?lie:0;f.tongue=dog?.9:0;f.lap=.5*sin(e*11)*(1-stop);f.wide=max(1-stop,hold(r,.1,.5,.06));f.hx=-.22*stop+.1;f.wag=stop;f.shut=.9*(hold(r,.55,.62,.03)+hold(r,.72,.8,.03));gladly(h,f,go(e,1.95,2.1),e)}
  o.snow=.6*go(e,0,.3)*(1-go(e,1.7,2.1));o.spray=0;return o
}
// Out of the seat in the wrong moment: plop, below it. And the seat comes back.
function slip(F,o,w,e){
  const f=o.f,h=F.h,girl=h==='girl',cat=isCat(h),hit=F.bonk?F.t-F.bonk:-1,out=F.end-F.T;
  if(e<0){f.wide=1;f.mouth=.9;if(girl){f.hip=1-w;f.hipy=.52;f.seat=w;armsUp(f,1,.95)}else{f.sit=1;f.puff=.7;f.rear=.4*(1-w)}return}
  const up=go(e,out-.4,out-.1);f.k=1-go(e,out-.25,out);f.squash=.7*bump(e,-.02,.28);
  if(cat&&hit>-.35){
    // A cat has eyes in the back of his head. Down, and it goes over him.
    const duck=hold(hit,-.3,.75,.12,.25);o.flop=duck;f.sit=(1-duck)*(1-up);f.wide=duck;f.puff=duck;f.hx=.25*duck;gladly(h,f,go(hit,.8,.95),e);return
  }
  if(hit<0){
    // Sits there and wonders where the swing has gone.
    if(girl)f.seat=1;else f.sit=1;f.hx=-.30*hold(e,.15,1.1,.1);f.hy=.5*sin(e*5)*hold(e,.15,1.3,.1);f.wide=1-go(e,.8,1);f.mouth=.25;if(!F.bonk){gladly(h,f,go(e,.85,1.05),e);if(girl)f.seat=1-up;else f.sit=1-up}return
  }
  const flat=hold(hit,.0,.72,.12,.22);o.z+=.34*go(hit,0,.2);f.wide=1-go(hit,.5,.7);f.mouth=.7*(1-go(hit,.3,.5));o.dizzy=hold(hit,.1,1.2,.1,.2);
  if(girl){f.seat=1-up;f.lean=.95*flat;f.right=f.left=max(flat,.0);f.rx=-.2;f.lx=.2;f.ry=f.ly=.12;f.rz=f.lz=.42;f.flat=1;f.laugh=go(hit,.65,.85)}
  else{f.splat=flat;f.sit=(1-flat)*(1-up);f.tongue=.7*(1-flat)}
  gladly(h,f,go(hit,.75,.95),e)
}

// A soft bump from a seat that comes back: down on the bottom, big eyes, and a laugh. `K`: {h,t,x,z,dz}.
export const KNOCK=1.5;
export function bumped(K,o){
  const f=o.f,h=K.h,t=K.t,w=1-pow(1-line(t,0,.38),2),up=go(t,KNOCK-.35,KNOCK-.05);o.x=K.x;o.z=K.z+K.dz*w;o.y=.14*bump(t,0,.36);o.h=K.h0;f.k=1-go(t,KNOCK-.2,KNOCK);
  f.wide=1-go(t,.7,.9);f.mouth=.8*(1-go(t,.3,.5));f.squash=.5*bump(t,.34,.6);o.dizzy=.8*hold(t,.35,1.05,.1,.2);o.impact=0;
  if(h==='girl'){f.seat=go(t,.05,.3)*(1-up);armsUp(f,1-go(t,.35,.5),.8)}else f.sit=go(t,.05,.3)*(1-up);
  gladly(h,f,go(t,.85,1.05)*(1-up),t);return o
}

// ---- The noises on the way, each at its moment: [when, what]. `when` from the start of the flight.
export function score(F){
  const T=F.T,out=[];if(F.kind===STEP)return [[T,'step']];
  if(F.kind===SLIP)return F.bonk?[[T,'plop'],[T+.2,'huh'],[F.bonk,isCat(F.h)?'whizz':'bonk'],[F.bonk+.8,'laugh']]:[[T,'plop'],[T+.2,'huh'],[T+.85,'laugh']];
  out.push([.02,F.kind===JUMP?'whee':'aaa']);
  if(F.kind===JUMP)out.push([T,'land'],[T+.32,'hooray']);
  else if(landings[F.n]==='nose')out.push([T,'dive'],[T+.45,'kick'],[T+.85,'kick'],[T+1.25,'uncork'],[T+1.72,'shake'],[T+2.3,'laugh']);
  else if(landings[F.n]==='roll')out.push([T,'roll'],[T+.72,'dizzy'],[T+1.85,'laugh']);
  else out.push([T,'skid'],[T+.5,'glide'],[T+1.6,'blink'],[T+2.0,'laugh']);
  return out
}
// Sixteen bars of a slow waltz, made up for this swing. A note each time it turns or goes through the
// middle, in half tones from C, and the chord under it: C, F, G or A minor.
export const tune=[[0,0],[4,0],[7,0],[4,0],[9,1],[7,1],[5,1],[9,1],[7,0],[4,0],[2,2],[4,2],[5,2],[2,2],[-1,2],[2,2],[0,0],[4,0],[7,0],[12,0],[11,3],[9,3],[7,3],[4,3],[5,1],[9,1],[7,2],[5,2],[4,0],[2,2],[0,0],[0,0]];
