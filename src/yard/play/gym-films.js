import {clamp,turn} from '../../navigation.js';
import {props} from '../layout.js';
import {go,line,bump,hold,mix,smooth} from '../sled-films.js';
import {hands,feet} from '../poses.js';
import * as S from './spin-films.js';

// The training machine with two yellow arms: where hands and feet belong, and how each of the four does it.
// The girl walks on it as one should. Lili gets on one arm and it takes her along: the left foot ahead, the right
// one back. A cat hangs on it and falls asleep. The second one stands behind the grey post and pulls the other way. Rules are in gym.js.
//
// The machine is not turned: its arms swing about an axle that runs along z, below the head of the grey post.
// Whoever trains (place 0) looks to −x, to the post; who pulls against him (place 1) looks to +x.
const {PI,sin,cos,max,min,abs}=Math;
const base=props.find(p=>p.kind==='bars');
export const rig={x:base.x,z:base.z,ax:-.5,ay:1.66,side:.28,amp:.30,rest:.05};
// A place on an arm (ahead of the axle, below it) in the yard. `p`: how far it has swung.
export const onArm=(p,x,y)=>[rig.x+rig.ax+x*cos(p)-y*sin(p),rig.ay+x*sin(p)+y*cos(p)];
export const isCat=h=>h==='cat'||h==='red';
export const doors=[[{x:rig.x-.1,z:rig.z+.98},{x:rig.x-.1,z:rig.z-.98}],[{x:rig.x-1.45,z:rig.z+.12},{x:rig.x-1.45,z:rig.z-.3}]];
export const HOP=.5;
// Which way both arms stand: `swing` −1…1 the stride, `tug` −1…1 the pull. Side 1 is the one at +z.
export const arm=(m,s)=>rig.rest*s*(1-abs(m.tug))+m.swing*s*rig.amp*(m.big||1)*(1-min(1,abs(m.tug)*1.2))+m.tug*.30+(m.wob||0)*s*.10;

// `q` is who trains: {h,i,t,kick,good,miss,skip,sleep,glad}, `m` the machine.
export function trained(q,m,o){
  const h=q.h,f=o.f,girl=h==='girl',dog=h==='dog',t=q.t,p=arm(m,1),n=arm(m,-1),slip=q.miss<1.1?hold(q.miss,0,.80,.08,.25):0,heat=m.heat,fast=q.duel?0:smooth(m.pace*1.15),glad=q.glad>0?smooth(min(q.glad,1)*2):0,T=m.time,duel=q.duel;
  // Each stride is a little hop on the spot, a bigger one when the same foot comes twice, and the quicker the merrier.
  const up=duel?0:bump(q.good,0,.30)*(.55+.45*fast)+1.1*bump(q.skip,0,.34),joy=duel?0:max(fast,.75*hold(q.good,.06,.9,.10,.35))*(1-slip);
  f.k=1;
  if(q.i===0){
    o.h=-PI/2;
    if(girl){
      const x=-.22+.06*m.tug;o.x=rig.x+x;o.z=rig.z;o.y=0;
      const [fx,fy]=onArm(n,.30,-1.345),[gx,gy]=onArm(p,.30,-1.345),[hx,hy]=onArm(n,.02,-.66),[kx,ky]=onArm(p,.02,-.66),X=o.x;
      feet(f,.20,0,0,.05);f.ux=-.20;f.vx=.20;f.uy=fy+.01;f.uz=X-fx;f.vy=gy+.01;f.vz=X-gx;
      hands(f,.265,0,0);f.ry=hy;f.rz=X-hx;f.ly=ky;f.lz=X-kx;f.lean=.10+.10*q.kick-.35*max(0,m.tug)+.25*max(0,-m.tug);
      if(slip){
        // Which foot is which? The legs are crossed, and the arms row in the air.
        const r=q.miss*19;f.ux=mix(f.ux,.13,slip);f.vx=mix(f.vx,-.13,slip);f.uy+=(.10+.05*sin(r))*slip;f.vy+=(.10-.05*sin(r))*slip;f.uz=mix(f.uz,.12,slip);f.vz=mix(f.vz,-.06,slip);f.toe=.4*slip;
        f.grip=1-slip;f.rx=mix(f.rx,-.40,slip);f.lx=mix(f.lx,.40,slip);f.ry=mix(f.ry,.98+.26*sin(r),slip);f.ly=mix(f.ly,.98-.26*sin(r),slip);f.rz=mix(f.rz,.10,slip);f.lz=mix(f.lz,.10,slip);o.bank=.16*sin(q.miss*13)*slip
      }
      if(glad&&!duel){f.right=f.left=1-glad;f.grip=1-glad;const u=glad;f.right=f.left=1;f.rx=mix(f.rx,-.30,u);f.lx=mix(f.lx,.30,u);f.ry=mix(f.ry,1.52+.05*sin(t*12),u);f.ly=mix(f.ly,1.52-.05*sin(t*12),u);f.rz=mix(f.rz,.02,u);f.lz=mix(f.lz,.02,u);f.fist=u}
      f.lean+=.10*fast;f.wind=max(f.wind,.9*fast);f.hx=-.06+.12*q.kick*(1-joy)-.10*joy;f.hz=.09*m.swing;
      // Hands and feet stay where they are, she herself bobs with each stride.
      const bob=.09*up-.035*abs(m.swing)*(1-glad);o.y+=bob;f.uy-=bob;f.vy-=bob;f.ry-=bob*(1-glad);f.ly-=bob*(1-glad)
    }else{
      // On one arm, and it takes him along wherever it goes.
      const lx=dog?.27:.16,ly=dog?-1.335:mix(-1.17,-1.335,q.sleep*.9),[x,y]=onArm(p,lx,ly);o.x=x;o.z=rig.z+rig.side;o.y=y+.10*up;o.tilt=p;f.hands=1;f.hw=.045;
      if(dog){f.rear=1;f.hh=.47;f.hd=.245;f.hx=.10-.35*m.swing;f.neck=.3;f.tongue=.5+.5*heat;f.lap=.5*sin(T*11);f.wag=.6;f.wind=max(.35*heat,.9*fast);if(slip){f.rear=1-slip;f.held=slip;f.kick=sin(T*19)*slip;f.hh=mix(.47,.56,slip);f.hd=mix(.245,.12,slip)}}
      else{
        const z=q.sleep;f.held=1-z;f.hands=1-.6*z;f.hh=mix(.56,.34,z);f.hd=mix(.135,.14,z);f.sit=z;f.kick=.8*sin(T*3+m.swing)*(.25+q.kick)*(1-z)+slip*sin(T*21);f.wag=.3+.5*q.kick;f.wind=.9*fast*(1-z);if(slip)o.bank=.2*sin(q.miss*15)*slip
      }
      if(glad){f.shut=.9*glad;f.mouth=.5*glad}
    }
  }else{
    // Behind the post, on the ground, and he pulls the arms to his side.
    o.h=PI/2;o.z=rig.z+(girl?0:rig.side+.02);const [x,y]=onArm(p,.02,girl?-.74:dog?-1.20:-1.18);
    if(girl){
      o.x=rig.x-1.0+.05*m.tug;const [a,b]=onArm(n,.02,-.74);hands(f,.27,y,x-o.x);f.rz=a-o.x;f.ry=b;f.rz=a-o.x;f.lean=.16+.22*max(0,m.tug)-.42*max(0,-m.tug)-.1*q.kick;feet(f,.10,0,0);f.uz=.16;f.vz=-.10
    }else if(dog){
      // It is a toy, and one holds a toy with the teeth.
      o.x=x-.37;f.pull=0;f.bow=.35+.35*max(0,-m.tug)+.2*q.kick;f.wag=1;f.mouth=.28;f.hx=.1+.10*sin(T*17)*(.4+q.kick);f.hz=.20*sin(T*13)*(.3+q.kick);f.back=0
    }else{o.x=x-.20;f.rear=.95;f.hands=1;f.hw=.045;f.hh=.40;f.hd=.19;f.lean=0;f.wag=.8;f.hx=-.05;o.tilt=-.16*max(0,-m.tug)}
    if(glad){if(girl){f.right=f.left=1;f.rx=-.3;f.lx=.3;f.ry=f.ly=1.3+.05*sin(t*13);f.rz=f.lz=.05;f.grip=0;f.fist=1}else{f.rear=.9;f.neck=.4;f.mouth=.6}}
    if(slip){f.wide=slip}
  }
  // A look to the side now and then, to whoever is looking on: that is where the lens is.
  f.hy+=(q.i?-1:1)*(duel?.42+.16*sin(T*1.3):.16+.10*sin(T*.9))*(1-glad);
  // Faces: brave, then hot, then very red.
  const work=q.kick*(1-joy),hot=smooth((heat-.35)/.6)*(1-glad);
  f.puff=max(f.puff,.75*work*(1-slip),.35*hot);f.shut=max(f.shut,.75*work*(duel?1:.5)*(1-slip));f.wide=max(f.wide,slip);f.mouth=max(f.mouth,.7*slip,.35*hot*(1-work));f.squash=max(f.squash,.12*work,.5*bump(q.t,0,.3));
  if(girl){f.laugh=max(glad,.95*joy,.35*(1-hot)*(1-work),.8*bump(q.miss,.5,1.3))}
  else{if(q.sleep>0){f.shut=max(f.shut,go(q.sleep,.3,.8));f.hx+=.35*q.sleep;f.hz+=.15*sin(T*1.2)*q.sleep;f.droop=.6*q.sleep;f.puff*=1-q.sleep;f.mouth*=1-q.sleep}f.yawn=q.yawn||0;f.wag=max(f.wag,glad,joy);f.mouth=max(f.mouth,.55*joy)}
  return o
}

// ---- Down again. A step, a jump and the roll of whoever has lost the tug are those of the carousel. Two more of its own.
export const JUMP=S.JUMP,THROWN=S.THROWN,STEP=S.STEP,KNOT=4,SHRUG=5,hop=S.hop;
// This way he looks when he sits there: at the lens, see shoot() in gym.js.
const out=-.80;
export function flight(h,kind,n,p,x1,z1,y0){
  if(kind<KNOT)return S.flight(h,kind,n,p,x1,z1,y0);
  const f={h,kind,n,t:0,x0:p.x,z0:p.z,y0,gx:x1,gz:z1,round:0};
  if(kind===SHRUG)return Object.assign(f,{T:.36,end:1.75,score:[[.36,'step'],[.55,'sigh']]});
  return Object.assign(f,{T:.92,end:2.95,score:[[.03,'knot'],[.92,'plop'],[1.05,'dizzy'],[1.78,'laugh']]})
}
export function flying(F,o,winter){
  if(F.kind>=KNOT)return F.kind===KNOT?knot(F,o,winter):shrug(F,o);
  S.flying(F,o,winter);
  // Whoever has lost the tug has rolled away from the lens: still sitting, he turns round to it.
  if(F.kind===THROWN)o.h+=turn(o.h,out)*smooth(line(F.t-F.T,.72,1.15));
  return o
}
const WHIRL=.46;
// The legs are in a knot: twice round on one toe with rowing arms, off it goes, plump, and there he sits. Stars. Then he laughs.
function knot(F,o,winter){
  const {h,t,T}=F,f=o.f,girl=h==='girl',dog=h==='dog',cat=isCat(h),e=t-T,w=line(t,WHIRL,T),turned=smooth(line(t,.02,T-.06));f.k=1;
  o.h=-PI/2+(4*PI+out+PI/2)*turned;o.x=mix(F.x0,F.gx,w);o.z=mix(F.z0,F.gz,w);
  if(e<0){
    const y=mix(F.y0,F.y0*.5+.10,smooth(t/.3))+.05*abs(sin(t*20));o.y=max(0,y*(1-w)+4*.26*w*(1-w));o.air=w>0;o.v=w>0?1-2*w:0;o.bank=.20*sin(t*17)*(1-w);o.tilt=-.22*w;f.wide=1;f.mouth=.85;f.wind=.9;
    if(girl){
      const r=t*21,k=1-w;f.feet=k;f.ux=.12;f.vx=-.12;f.uy=.05+.06*sin(r);f.vy=.05-.06*sin(r);f.uz=.10;f.vz=-.08;f.toe=.5;f.seat=go(w,.25,1);
      f.right=f.left=1;f.rx=-.42;f.lx=.42;f.ry=1.02+.24*sin(r);f.ly=1.02-.24*sin(r);f.rz=f.lz=.06;f.flat=1
    }else{f.rear=1-w;f.hands=1-w;f.hh=.50+.05*sin(t*23);f.hd=.16;f.hw=.13;f.splat=.7*w;f.wag=1;f.puff=cat?.8*w:0;f.tongue=dog?.9:0;f.lap=dog?sin(t*19):0}
    return o
  }
  const rest=F.end-T,up=go(e,rest-.42,rest-.08),d=hold(e,.06,.98,.12,.35),glad=go(e,.80,1)*(1-up);f.k=1-go(e,rest-.22,rest);
  f.squash=.75*bump(e,-.02,.30)-.2*bump(e,.28,.5);o.dizzy=d;o.impact=.2*(1-go(e,0,.2));o.snow=winter?.55*(1-go(e,1.0,1.6)):0;o.spray=winter?line(e,.0,.5):0;
  f.hz=.30*sin(e*6.4)*d+.07*sin(e*13)*glad;f.hx=.14*cos(e*6.4)*d-.10*glad;f.wide=.6*d*(1-glad);f.mouth=max(.35*d,.45*glad);
  if(girl){
    f.seat=1-up;const s=1-up;f.right=f.left=s;f.rx=-.30;f.ry=.16;f.rz=-.10;f.lx=mix(.30,.24+.10*sin(e*12),glad);f.ly=mix(.16,.90,glad);f.lz=mix(-.10,.09,glad);f.flat=1;f.laugh=glad
  }else{f.sit=1-up;f.tongue=dog?max(.85*d,.5*glad):.4*d;f.lap=.4*sin(e*8)*d;f.droop=.5*d;f.shut=.95*glad;f.wag=glad;f.puff=cat?.6*(1-go(e,.3,.8)):0}
  return o
}
// Nobody has pressed: well then, not. One step down, shoulders up, palms out.
function shrug(F,o){
  const {h,t,T}=F,f=o.f,girl=h==='girl',w=line(t,0,T),e=t-T,k=hold(e,.10,1.22,.18,.25);o.x=mix(F.x0,F.gx,w);o.z=mix(F.z0,F.gz,w);o.y=max(0,F.y0*(1-w)+.4*w*(1-w));o.air=w>0&&w<1;o.h=mix(-PI/2,out,smooth(t/.6));f.k=1-go(e,F.end-T-.2,F.end-T);
  f.hz=.24*k;f.puff=.55*k;f.squash=-.12*k;
  if(girl){f.right=f.left=max(k,.01);f.rx=-.42;f.lx=.42;f.ry=f.ly=.86;f.rz=f.lz=.16;f.flat=1}else{f.sit=smooth(e/.2)*(1-go(e,1.1,1.35));f.yawn=bump(e,.15,1.2);f.hx=-.1*k}
  return o
}
export {go,line,bump,hold,mix,smooth,clamp,turn};
