import {clamp,turn} from '../../navigation.js';
import {props} from '../layout.js';
import {go,line,bump,hold,mix,smooth} from '../sled-films.js';
import {hands,feet} from '../poses.js';
import {hop,flight,flying,JUMP,THROWN,STEP} from './spin-films.js';

// The training machine with two yellow arms: where hands and feet belong, and how each of the four does it.
// The girl walks on it as one should. Lili gets on one arm and it takes her along. A cat hangs on it and
// falls asleep. The second one stands behind the grey post and pulls the other way. Rules are in gym.js.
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

// `q` is who trains: {h,i,t,kick,miss,sleep,glad,heat}, `m` the machine.
export function trained(q,m,o){
  const h=q.h,f=o.f,girl=h==='girl',dog=h==='dog',t=q.t,p=arm(m,1),n=arm(m,-1),slip=q.miss<1.1?hold(q.miss,0,.95,.10,.25):0,heat=m.heat,glad=q.glad>0?smooth(min(q.glad,1)*2):0,T=m.time,duel=q.duel;
  // Right in the green: a little jump on the spot, and a big smile.
  const up=duel?0:bump(q.good,0,.36),joy=duel?0:hold(q.good,.10,.95,.10,.35);
  f.k=1;
  if(q.i===0){
    o.h=-PI/2;
    if(girl){
      const x=-.22+.06*m.tug;o.x=rig.x+x;o.z=rig.z;o.y=0;
      const [fx,fy]=onArm(n,.30,-1.345),[gx,gy]=onArm(p,.30,-1.345),[hx,hy]=onArm(n,.02,-.66),[kx,ky]=onArm(p,.02,-.66),X=o.x;
      feet(f,.20,0,0,.05);f.ux=-.20;f.vx=.20;f.uy=fy+.01;f.uz=X-fx;f.vy=gy+.01;f.vz=X-gx;
      hands(f,.265,0,0);f.ry=hy;f.rz=X-hx;f.ly=ky;f.lz=X-kx;f.lean=.10+.10*q.kick-.35*max(0,m.tug)+.25*max(0,-m.tug);
      if(slip){
        // Both feet off, and they run in the air for a while.
        const r=q.miss*21;f.uy+=(.10+.10*sin(r))*slip;f.vy+=(.10-.10*sin(r))*slip;f.uz+=.26*cos(r)*slip;f.vz-=.26*cos(r)*slip;f.toe=.5*slip
      }
      if(glad&&!duel){f.right=f.left=1-glad;f.grip=1-glad;const u=glad;f.right=f.left=1;f.rx=mix(f.rx,-.30,u);f.lx=mix(f.lx,.30,u);f.ry=mix(f.ry,1.52+.05*sin(t*12),u);f.ly=mix(f.ly,1.52-.05*sin(t*12),u);f.rz=mix(f.rz,.02,u);f.lz=mix(f.lz,.02,u);f.fist=u}
      f.hx=-.06+.12*q.kick*(1-joy)-.10*joy;f.hz=.09*m.swing;
      // Hands and feet stay where they are, she herself bobs with each stride.
      const bob=.09*up-.035*abs(m.swing)*(1-glad);o.y+=bob;f.uy-=bob;f.vy-=bob;f.ry-=bob*(1-glad);f.ly-=bob*(1-glad)
    }else{
      // On one arm, and it takes him along wherever it goes.
      const lx=dog?.27:.16,ly=dog?-1.335:mix(-1.17,-1.335,q.sleep*.9),[x,y]=onArm(p,lx,ly);o.x=x;o.z=rig.z+rig.side;o.y=y+.10*up;o.tilt=p;f.hands=1;f.hw=.045;
      if(dog){f.rear=1;f.hh=.47;f.hd=.245;f.hx=.10-.35*m.swing;f.neck=.3;f.tongue=.5+.5*heat;f.lap=.5*sin(T*11);f.wag=.6;f.wind=.35*heat;if(slip){f.rear=1-slip;f.held=slip;f.kick=sin(T*19)*slip;f.hh=mix(.47,.56,slip);f.hd=mix(.245,.12,slip)}}
      else{
        const z=q.sleep;f.held=1-z;f.hands=1-.6*z;f.hh=mix(.56,.34,z);f.hd=mix(.135,.14,z);f.sit=z;f.kick=.8*sin(T*3+m.swing)*(.25+q.kick)*(1-z)+slip*sin(T*21);f.wag=.3+.5*q.kick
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
  // Faces: brave, then hot, then very red.
  const work=q.kick*(1-joy),hot=smooth((heat-.35)/.6)*(1-glad);
  f.puff=max(f.puff,.75*work*(1-slip),.35*hot);f.shut=max(f.shut,.75*work*(duel?1:.5)*(1-slip));f.wide=max(f.wide,slip);f.mouth=max(f.mouth,.7*slip,.35*hot*(1-work));f.squash=max(f.squash,.12*work,.5*bump(q.t,0,.3));
  if(girl){f.laugh=max(glad,.95*joy,.35*(1-hot)*(1-work),.8*bump(q.miss,.5,1.3))}
  else{if(q.sleep>0){f.shut=max(f.shut,go(q.sleep,.3,.8));f.hx+=.35*q.sleep;f.hz+=.15*sin(T*1.2)*q.sleep;f.droop=.6*q.sleep;f.puff*=1-q.sleep;f.mouth*=1-q.sleep}f.yawn=q.yawn||0;f.wag=max(f.wag,glad,joy);f.mouth=max(f.mouth,.55*joy)}
  return o
}
export {go,line,bump,hold,mix,smooth,clamp,turn,hop,flight,flying,JUMP,THROWN,STEP};
