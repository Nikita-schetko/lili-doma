import {go,bump,hold,mix,way} from '../nook-acts.js';
import {plain} from '../yard/antics.js';
import * as P from '../yard/poses.js';

// The upper bunk, see bunk.js: where everything is, in metres of the flat, and what a body does up there at
// every moment of every act. `film(q,o,f)`: q is the act {h,act,t,p,arg,c,from,look,…}, `o` gets the place of
// the body {x,y,z,heading,tilt,bank,tumble}, `f` its pose, see `fun` in yard/antics.js and yard/poses.js.
// Every screen plays the same film from the same few numbers. No three, no page.
const {PI,sin,cos,abs,min,max,atan2,hypot}=Math;
const turn=(a,b)=>atan2(sin(b-a),cos(b-a)),clamp=(x,a,b)=>x<a?a:x>b?b:x;
export const top=1.79,rail=2.06,ground=.018,edge=9.735;
// The gap above the ladder, twice at the guard, the pillows. Seen from the room they go from left to right.
export const spots=[edge,9.20,8.70,8.32];
export const foot={x:9.73,z:-1.44};
// The numbers go over the network: new acts to the end.
export const acts=['','climb','leap','up','crawl','aim','throw','hit','catch','read','nod','slide','hop','ride','over','pull','show','beg','bonk','pick','loot','dig','flop'];
// How long each of them is. What has no end here waits for somebody.
export function length(q){
  const kid=q.h==='girl';
  switch(q.act){
    case 'climb':return q.arg?2.95:2.4;
    case 'leap':return q.arg?2.15:1.05;
    case 'crawl':return .34;
    case 'throw':return .55;
    case 'hit':return 1.35;
    case 'catch':return .95;
    case 'slide':return q.arg+rideLong+.75;
    case 'hop':return kid?.16*q.p+1.12:1.05;
    case 'over':return .55;
    case 'bonk':return 1.25;
    case 'pick':return 1.3;
    case 'loot':return lootAt(q)+2.5;
    case 'dig':return 1.5;
    case 'flop':return 2.7
  }
  return Infinity
}
// When something leaves the hands or the teeth.
export const release={throw:.20,pick:.86,dig:.72};
// Off the bed and back on the floor when it is over.
export const downs=['slide','hop','loot'];
// He holds a toy in these.
export const holds=['aim','throw','pick','hit','catch','bonk','loot'];

// ---- The slide: a blanket from the gap above the ladder in one bend into the middle of the room.
const A=[edge,1.80,-1.02],B=[9.72,1.86,-1.62],C=[9.02,.06,-1.70],D=[8.30,.05,-2.36];
export const rideLong=1.05;
export function slideAt(u,o={}){
  const v=1-u,a=v*v*v,b=3*v*v*u,c=3*v*u*u,d=u*u*u,at=i=>A[i]*a+B[i]*b+C[i]*c+D[i]*d,by=i=>3*(v*v*(B[i]-A[i])+2*v*u*(C[i]-B[i])+u*u*(D[i]-C[i]));
  o.x=at(0);o.y=at(1);o.z=at(2);const x=by(0),y=by(1),z=by(2);o.heading=atan2(x,z);o.slope=atan2(-y,hypot(x,z));return o
}
const lip=slideAt(1);
export const landing={x:lip.x+.50*sin(lip.heading),z:lip.z+.50*cos(lip.heading)};

// ---- The basket on its rope: `k` 0 on the floor, 1 as high as the guard.
export const lift={x:9.22,z:-1.60,hook:2.60};
export const liftY=k=>.02+1.74*k;
export const lootAt=q=>.18*max(0,q.p)+.15;

// ---- Where one is up there, on one's own legs or bottom.
export function seat(h,p,o={}){
  const kid=h==='girl';p=clamp(p,0,3);const i=min(2,Math.floor(p)),u=p-i,x=mix(spots[i],spots[i+1],u);
  // The blanket lies in the middle, the pillows at the end.
  const soft=.06*go(p,.6,1.4)+(kid?.02:.10)*go(p,2.4,3);
  o.x=x;o.y=top+soft;o.z=kid?mix(-.97,-.74,go(p,0,.6)):mix(-.70,-.66,go(p,0,.6));o.heading=PI;o.tilt=o.bank=o.tumble=0;return o
}
const S={};
// With both hands round something, seen from her seat: her shoulders are so much lower than when she stands.
function toss(f,t){
  P.toss(f,{t,high:1});const low=-.46;f.ry+=low;f.ly+=low;f.ball.y+=low;f.rz+=.02;f.lz+=.02
}
const sitting=(f,lean=.10)=>{f.hip=1;f.hipy=.20;f.bend=lean;f.feet=1;f.ux=-.05;f.uy=.03;f.uz=.21;f.vx=.06;f.vy=.03;f.vz=.15;f.toe=.2};
// She sits in the gap, and the legs dangle.
const perched=(f,c)=>{P.sit(f,{seat:0,loose:1,lean:.05*sin(c*1.3)});f.right=f.left=1;f.rx=-.21;f.lx=.21;f.ry=f.ly=.05;f.rz=f.lz=.03;f.grip=.4};
const looks=(q,o,f,k=1)=>{
  const l=q.look;if(!l)return;const a=turn(o.heading,atan2(l.x-o.x,l.z-o.z)),d=hypot(l.x-o.x,l.z-o.z);
  f.hy+=k*clamp(a,-.9,.9)*.8;f.hx+=k*clamp(atan2(o.y+.4-(l.y||0),d),-.2,.8)*(q.h==='girl'?.62:.5)
};
function idle(q,o,f){
  const {h,c,p}=q,kid=h==='girl',dog=h==='dog';seat(h,p,o);
  if(kid){
    if(p<.5)perched(f,c);
    else{
      sitting(f,.12+.04*sin(c*1.1));f.right=f.left=1;f.grip=1;
      if(p<2.6){f.rx=-.15;f.lx=.15;f.ry=f.ly=rail-o.y+.03;f.rz=f.lz=.31}else{f.rx=-.13;f.lx=.13;f.ry=f.ly=.15;f.rz=f.lz=.20;f.grip=0}
    }
    f.hz=.07*sin(c*.9);f.laugh=.35*max(0,sin(c*.6)-.6)/.4;looks(q,o,f);
    // In the tent she looks out between the two halves of the curtain and holds them apart.
    const k=(q.tent||0)*go(p,1.4,2);if(k){o.z+=.15*k;f.rx=mix(f.rx,-.24,k);f.lx=-f.rx;f.ry=f.ly=mix(f.ry,.50+.02*sin(c*2),k);f.rz=f.lz=mix(f.rz,.27,k);f.bend+=.10*k}
  }else{
    const wave=sin(c*1.1);if(q.tent)o.z+=.10*q.tent*go(p,1.4,2);
    if(p<.5){f.sit=1;f.hx=.15}
    else if(p<2.6){f.sit=dog?.55:1;f.hands=1;f.hh=rail-o.y+.01;f.hd=.37;f.hx=.1}
    else if(dog){f.low=1;f.hx=.1;f.neck=-.2}
    // On the pillow a cat cannot help it: he kneads it, left and right, and his eyes fall shut.
    else{const a=sin(c*5.2);f.sit=1;f.paw=max(0,a);f.px=-.05;f.py=.07+.05*max(0,a);f.pz=.19;f.shut=.75;f.hx=.15;f.squash=-.06*abs(a);f.hz=.10*sin(c*2.6);f.wag=.2}
    if(dog){f.wag=.8;f.mouth=.35;f.tongue=.55*max(0,min(1,1+sin(c*.7)*2))}else if(p<2.6)f.wag=.25;
    f.hz+=.10*wave;looks(q,o,f,p<2.6?1:.3)
  }
}

// ---- The films
const films={
  up:idle,
  // Rung by rung. With `arg` a foot slips off, and she looks down with big eyes.
  climb(q,o,f){
    const s=q.arg?.55:0,t=q.t,up=t<.95?t*.86:q.arg?t<1.10?.817-.17*go(t,.95,1.05):t<1.5?.647:.647+(t-1.5)*.86:t*.86,high=1.47,end=q.arg?1.5+(high-.647)/.86:high/.86,y=min(high,up),c=q.c;
    P.climb(f,{way:y,gap:.301,z:.27});o.x=edge;o.y=ground+y;o.z=-1.40;o.heading=0;
    if(s){const oh=hold(t,.95,1.5,.06,.15);f.wide=oh;f.mouth=.7*oh;f.hx+=.75*oh;f.vz+=-.22*oh;f.vy+=.05*oh*sin(c*22);f.squash=-.15*oh}
    // Over the edge, round, and down on the bottom.
    const u=go(t,end,end+.62);
    if(u>0){
      const w=min(1,(t-end)/.62);seat('girl',0,S);o.x=mix(o.x,S.x,u);o.y=mix(o.y,S.y,go(w,0,.62))+.05*sin(PI*w);o.z=mix(o.z,S.z,go(w,.12,.9));o.heading=PI*go(w,.25,1);
      if(w>.45){for(const n in plain)f[n]=0;f.k=1;perched(f,c);f.laugh=.8*hold(t,end+.4,end+1.1,.12,.2)}
    }
  },
  // Cats need no ladder. With `arg` the leap is a hand too short: he hangs on the guard and pedals.
  leap(q,o,f){
    const {t,p,arg}=q,F=q.from,x=spots[p],to=seat(q.h,p,S),at=.30,fly=.52;
    const a=min(1,max(0,(t-at)/fly)),crouch=hold(t,0,at,.14,.05);
    f.squash=-.55*crouch+.45*bump(a,0,.8);f.hx=-.45*crouch;f.wag=crouch;f.wide=1-go(t,.9,1.05);o.heading=0;o.tilt=o.bank=0;
    if(!arg){
      o.x=mix(F.x,x,a);o.z=mix(F.z,to.z,a);o.y=mix(ground,to.y,a)+4*.62*a*(1-a);o.tilt=-.95*bump(a,-.25,.62)+.35*bump(a,.55,1);o.heading=PI*go(t,at+fly-.06,at+fly+.2);
      f.sit=go(t,at+fly,1.05);f.squash-=.4*bump(t,at+fly-.02,at+fly+.2);return
    }
    // The rail under the forepaws, the rest in the air.
    const hang={x,y:rail-.60,z:-1.30},u=go(t,1.55,1.86);
    o.x=mix(F.x,x,a);o.z=mix(mix(F.z,hang.z,a),to.z,go(t,1.62,1.92));o.y=mix(mix(ground,hang.y,a)+4*.42*a*(1-a),to.y,u)+.26*bump(t,1.55,2.0);
    const on=hold(t,at+fly-.06,1.62,.08,.1);o.tilt=-.9*bump(a,-.25,.75)*(1-on);f.rear=on;f.hands=on;f.hh=rail-o.y+.01;f.hd=.24;f.squash+=.3*on;
    q.pace=on;f.droop=.6*on;f.hx=.5*hold(t,1.0,1.4,.1)*1;f.hz=.2*sin(q.c*16)*on;o.bank=.10*sin(q.c*13)*on;o.heading=PI*go(t,1.86,2.1);f.sit=go(t,1.9,2.1);f.mouth=.5*on
  },
  crawl(q,o,f){
    const u=go(q.t,0,.32),was=q.p;q.p=mix(q.arg,was,u);idle(q,o,f);q.p=was;
    o.y+=.06*bump(q.t,0,.32);o.bank=.16*(q.arg<was?1:-1)*bump(q.t,0,.34);f.squash-=.2*bump(q.t,.22,.34)
  },
  aim(q,o,f){
    const c=q.c;idle(q,o,f);
    if(q.h==='girl'){const hx=f.hx,hy=f.hy;toss(f,.36);f.hx=hx;f.hy=hy;f.bend=.02;f.laugh=.45;f.hz=.05*sin(c*9)}
    else{f.hx=-.45+.05*sin(c*9);f.wide=.7;f.wag=1;f.neck=.3;f.mouth=.25;f.tongue=0;f.shut=0}
  },
  throw(q,o,f){
    const t=q.t;idle(q,o,f);
    if(q.h==='girl'){const hy=f.hy;toss(f,min(1,.36+t*1.28));f.hy=hy;f.hx=.15*go(t,.1,.3);f.bend=.02+.34*hold(t,.08,.45,.1,.12);f.mouth=.6*hold(t,.05,.5,.06,.12)}
    else{f.hx=-.45*(1-go(t,.02,.16))+.55*hold(t,.08,.42,.08,.14);f.neck=.6*hold(t,.02,.4,.08,.12);f.mouth=.25+.45*go(t,.16,.22);f.tongue=0;f.squash=.35*bump(t,.02,.35);f.wag=1}
  },
  // A pillow right in the face: over backwards, legs in the air, and then one has to laugh.
  hit(q,o,f){
    const t=q.t,back=hold(t,0,.98,.10,.30);idle(q,o,f);o.tilt=-(q.h==='girl'?.62:.42)*back;f.hx=-.25*back;
    if(q.h==='girl'){
      f.feet=1;f.ux=-.10-.05*back;f.vx=.10+.05*back;f.uy=.03+.42*back+.06*sin(t*19)*back;f.vy=.03+.42*back-.06*sin(t*19)*back;f.uz=f.vz=mix(.2,.42,back);
      f.right=f.left=1;f.grip=0;f.rx=mix(-.15,-.34,back);f.lx=-f.rx;f.ry=f.ly=.48;f.rz=f.lz=mix(.3,.12,back);f.bend=0;f.laugh=go(t,.55,.8)*(1-go(t,1.2,1.35))
    }else{f.hands=1-back;f.sit=1;f.wide=go(t,.4,.55)*(1-go(t,.8,.9));f.kick=back;f.twist=go(t,.80,1.34)<1?clamp((t-.80)/.54,0,1):0;f.droop=.5*back}
    f.shut=max(f.shut,1-go(t,.4,.5))
  },
  // Got it! Hugged, held up, shown round.
  catch(q,o,f){
    const t=q.t;idle(q,o,f);o.y+=.05*abs(sin(t*11))*hold(t,.2,.9,.1);
    if(q.h==='girl'){toss(f,mix(.0,.13,go(t,.12,.34)));f.laugh=1;f.hx=-.1;f.hz=.16*sin(t*12)}else{f.hx=-.35;f.wag=1;f.shut=.5*go(t,.3,.5);f.neck=.5;f.tongue=0;f.mouth=.25;f.hz=.35*sin(t*17)*hold(t,.25,.85,.1)}
  },
  // On her tummy along the wall, the book on the pillow, the feet swing in the air.
  read(q,o,f){
    const {c,t}=q,k=go(t,0,.6);seat('girl',3,o);o.x=mix(o.x,9.46,k);o.z=mix(o.z,-.36,k);o.y=top+.11;o.heading=PI+PI/2*k;o.tilt=1.33*k;
    f.hip=1;f.hipy=.66;f.hipz=0;f.feet=1;f.ux=-.07;f.vx=.07;const a=sin(c*2.1),b=sin(c*2.1+2.2);
    f.uy=.30+.12*a;f.uz=-.28+.05*a;f.vy=.30+.12*b;f.vz=-.28+.05*b;f.toe=.5;
    f.right=f.left=1;f.rx=-.12;f.lx=.12;f.ry=f.ly=1.02;f.rz=f.lz=.17;f.grip=.3;f.neck=.6;
    f.hx=-1.18+.05*sin(c*.8);f.hy=.10*sin(c*1.1);const gasp=hold(q.page||9,.1,.8,.1,.2);f.wide=gasp;f.mouth=.5*gasp;f.laugh=.6*hold(q.page||9,.9,1.9,.2,.3)
  },
  // Page after page the head grows heavy.
  nod(q,o,f){
    const {c,t}=q;films.read(q,o,f);o.x=9.46;o.z=-.36;o.heading=PI*1.5;o.tilt=1.33;
    const y=hold(t,.1,1.4,.35,.35),d=go(t,1.5,2.1);f.yawn=y;f.laugh=0;
    f.shut=max(.5*y,d);f.hx=mix(-1.18-.10*y,-.46+.04*sin(c*1.6),d);f.hy=-.85*d;f.neck=.5-.6*d;f.mouth=.22*d*max(0,sin(c*1.6));f.wide=0;
    f.uy=mix(f.uy,.10,d);f.uz=mix(f.uz,-.10,d);f.vy=mix(f.vy,.12,d);f.vz=mix(f.vz,-.06,d)
  },
  // `arg`: so long it takes until the blanket is spread.
  slide(q,o,f){
    const t=q.t-q.arg,kid=q.h==='girl',dog=q.h==='dog',u=t<=0?0:min(1,Math.pow(t/rideLong,1.7)),off=max(0,t-rideLong);
    if(t<0){
      // Ready? A look down, a wiggle.
      seat(q.h,mix(q.p,0,go(q.t,0,.3)),o);const w=hold(q.t,.12,q.arg,.12,.08);o.bank=.10*sin(q.c*17)*w;
      if(kid){perched(f,q.c);f.hx=.4*w;f.mouth=.4*w}else{f.sit=1;f.hx=.4*w;f.wag=1}
      return
    }
    slideAt(u,o);o.bank=0;const go0=go(t,0,.22),glide=min(1,off/.34),e=.50*glide*(2-glide),up=go(off,.34,.72);
    if(off>0){o.x+=e*sin(o.heading);o.z+=e*cos(o.heading);o.y=mix(o.y,ground,go(off,0,.2))}
    seat(q.h,0,S);o.x=mix(S.x,o.x,go0);o.z=mix(S.z,o.z,go0);o.y=mix(S.y,o.y-.035,go0);o.heading=S.heading+turn(S.heading,o.heading)*go0;
    const fast=go0*(1-go(off,0,.4)),slope=off>0?0:o.slope*go0;o.tilt=slope*.92;o.y+=.05*sin(PI*min(1,off/.3))*(off>0?1:0);
    if(kid){
      P.sledge(f,{deck:.0,reins:0,lean:-.16});const h=fast;f.right=f.left=h;f.rx=-.20-.04*sin(t*23);f.lx=.20+.04*sin(t*21);f.ry=f.ly=.74;f.rz=f.lz=.10;f.whee=fast;
      f.hip*=1-up;f.feet*=1-up;f.laugh=go(off,.05,.2)*(1-up)
    }else if(dog){f.splat=1-up;f.whee=fast;f.hx=-.25*fast;f.wide=fast;f.wag=up}
    else{f.sit=1-up;f.whee=fast;f.wide=fast;f.paw=.8*fast;f.px=-.10;f.py=.34;f.pz=.20;f.squash=-.12*fast}
    if(off>0)f.squash-=.35*bump(off,0,.28)
  },
  // Hop! Through the gap she has to go, the others jump over the guard.
  hop(q,o,f){
    const kid=q.h==='girl',run=kid?.16*q.p:0,t=q.t-run;
    if(t<0){seat(q.h,mix(q.p,0,q.t/run),o);sitting(f,.1);o.y+=.03*abs(sin(q.t*24));return}
    const p=kid?0:q.p,at=.14,fly=kid?.52:.60,a=clamp((t-at)/fly,0,1),land=hopTo(q.h,p),up=kid?.10:.52,off=t-at-fly;
    seat(q.h,p,o);const y0=o.y;o.x=mix(o.x,land.x,a);o.z=mix(o.z,land.z,kid?go(a,-.25,1):a);
    // Thrown up a little, then it falls: the height over the straight line.
    o.y=mix(y0,ground,a*a)+4*up*a*(1-a)*(kid?.6:1);
    if(kid){
      if(a<1)perched(f,q.c);const h=hold(t,.05,at+fly+.1,.1,.2);f.right=f.left=h;f.rx=-.36;f.lx=.36;f.ry=f.ly=mix(.55,1.0,go(a,.5,1));f.rz=f.lz=.05;f.grip=0;f.whee=hold(t,at,at+fly,.08,.1);
      f.hip=1-go(a,.62,1);f.dangle=1-go(a,.7,1);f.laugh=go(off,.05,.2)*(1-go(off,.3,.45))
    }else{o.tilt=-.45*bump(a,-.3,.5)+.75*bump(a,.38,1.04);f.sit=1-go(t,0,at);f.whee=.7*hold(t,at,at+fly,.1);f.wide=1-go(off,.1,.3)}
    f.squash-=.6*bump(off,-.02,.30);if(q.h==='dog'&&off>.1)f.twist=0
  },
  // In the basket on the rope.
  ride(q,o,f){
    const {c}=q,k=q.k||0;o.x=lift.x;o.z=lift.z;o.y=liftY(k)+.045;o.heading=PI;o.tilt=0;o.bank=q.sway||0;o.x+=.5*(q.sway||0);o.y+=.26*bump(q.t,0,.40);
    const jolt=hold(q.heave===undefined?9:q.heave,0,.4,.05,.25),high=go(k,.25,.8);
    f.sit=1;f.hx=mix(-.30,.30,high)+.25*jolt;f.hy=.35*sin(c*1.0);f.wide=max(.7*high*max(0,sin(c*1.3)),jolt);f.droop=.4*high;f.wag=.8*(1-high)+.3;f.mouth=.3+.3*jolt;f.tongue=.5*(1-high);f.squash=-.25*jolt;f.hz=.06*sin(c*2.3)
  },
  over(q,o,f){
    const a=go(q.t,0,.40);seat(q.h,q.p,S);o.x=mix(lift.x,S.x,a);o.z=mix(lift.z,S.z,a);o.y=mix(liftY(q.arg||1)+.045,S.y,a)+4*.30*a*(1-a);
    o.heading=PI*(1-hold(q.t,.02,.50,.12,.14));o.tilt=-.5*bump(a,0,.55)+.4*bump(a,.5,1);o.bank=0;f.whee=hold(q.t,.02,.4,.08);f.squash=-.4*bump(q.t,.36,.54);f.wag=1
  },
  // Up she comes: hand over hand on the rope. Without hands the teeth do it.
  pull(q,o,f){
    const {c}=q,g=q.heave===undefined?9:q.heave,k=hold(g,0,.42,.08,.26),slip=q.weak?hold(g,.05,.5,.08,.2):0;seat(q.h,mix(q.arg||0,0,go(q.t,0,.02+.16*(q.arg||0))),o);
    if(q.h==='girl'){
      P.sit(f,{seat:0,loose:1,lean:.12-.44*k});f.right=f.left=1;f.grip=-1;
      f.rx=.02;f.lx=.12;f.ry=mix(.56,.34,k);f.ly=mix(.42,.22,k);f.rz=mix(.32,.16,k);f.lz=mix(.34,.20,k);
      f.shut=.8*k*(1-slip);f.wide=slip;f.mouth=.5*slip;f.puff=.6*k*(1-slip);f.hx=.35-.3*k;f.hy=.35;f.squash=-.12*k
    }else{f.sit=1;f.hx=.25-.55*k;f.hy=.3;f.neck=.3*(1-k);f.mouth=.25;f.shut=.7*k;f.bow=.25*k;f.wag=.6;f.wide=slip;o.z+=.08*k}
    o.tilt=-.06*k
  },
  // Inside the tent, with her hands before the torch.
  show(q,o,f){
    const c=q.c;idle(q,o,f);o.z+=.12;o.y=top+.02;
    if(q.h==='girl'){f.hx=0;f.right=f.left=1;f.grip=0;f.rx=-.06+.03*sin(c*3);f.lx=.06;f.ry=f.ly=.52;f.rz=f.lz=.28;f.laugh=.7}else{f.hands=0;f.sit=1;f.paw=1;f.px=-.05;f.py=.34;f.pz=.22;f.wag=1}
  },
  // Paws on the second rung, eyes up: please, please, please.
  beg(q,o,f){
    const {c}=q,hop=abs(sin(c*5.2))*max(0,sin(c*1.3)),dog=q.h==='dog';o.x=foot.x;o.y=ground+.05*hop;o.z=dog?-1.49:-1.43;o.heading=.0;o.tilt=o.bank=0;
    f.rear=1;f.hands=1;f.hh=.600-.05*hop;f.hd=dog?.36:.30;f.hx=-.42+.10*sin(c*2.6);f.hy=.25*sin(c*.9);f.hz=.16*sin(c*1.7);f.wag=1;f.mouth=.25+.35*max(0,sin(c*3.1));f.tongue=dog?.5:0;f.wide=.5;f.droop=.35;
    if(dog)f.paw=.0
  },
  // A soft thing on the head: down one goes a little, and shakes it off.
  bonk(q,o,f){
    const t=q.t,F=q.from,d=hold(t,0,.62,.06,.2);o.x=F.x;o.y=ground;o.z=F.z;o.heading=F.heading;o.tilt=0;o.bank=.10*sin(t*15)*d;
    f.squash=-.75*bump(t,0,.24)-.35*d;f.shut=1-go(t,.24,.34);f.wide=hold(t,.28,.72,.08,.12);f.hz=.22*sin(t*13)*d;
    if(q.h==='girl'){f.right=f.left=hold(t,.16,.75,.14,.2);f.rx=-.16;f.lx=.16;f.ry=f.ly=1.16;f.rz=f.lz=.10;f.laugh=go(t,.66,.86)*(1-go(t,1.1,1.25))}
    else{f.sit=d;if(t>.62)f.twist=clamp((t-.62)/.6,0,1);f.mouth=.5*go(t,1,1.1);f.wag=go(t,.9,1.1)}
  },
  // Up from the floor with it, and back to where it came from. Lili gives it a good shake first.
  pick(q,o,f){
    const t=q.t,F=q.from,kid=q.h==='girl',dog=q.h==='dog';o.x=F.x;o.y=ground;o.z=F.z;o.heading=F.heading+turn(F.heading,atan2(9.0-F.x,-.7-F.z))*go(t,.3,.62);o.tilt=o.bank=0;
    if(kid){
      const d=hold(t,0,.44,.20,.16);
      if(t<.44){f.lean=.75*d;f.squash=-.45*d;f.right=f.left=go(t,.02,.2);f.rx=-.11;f.lx=.11;f.ry=f.ly=mix(.45,.26,d);f.rz=f.lz=.34;f.hx=.2*d}
      else P.toss(f,{t:clamp((t-.44)/.70,0,1),high:1});
      f.mouth=.6*hold(t,.7,1.1,.08,.12);f.hx=mix(f.hx,-.45,go(t,.5,.7)*(1-go(t,1.1,1.3)))
    }else{
      const low=hold(t,0,.32,.14,.12),shake=hold(t,.30,.68,.06,.06),wind=hold(t,.62,.80,.10,.05),fling=hold(t,.78,1.12,.07,.16);
      f.bow=.55*low;f.aim=low;f.ax=0;f.ay=.09;f.az=dog?.48:.36;f.mouth=.3+.45*fling;f.hz=(dog?.62:.42)*sin(t*42)*shake;f.hy=.35*sin(t*42+1)*shake;f.hx=.42*wind-.95*fling;f.neck=.6*fling-.2*wind;
      f.rear=.55*fling;f.squash=-.25*wind+.35*fling;f.wag=1
    }
  },
  // Off with the pillow: to it, the teeth into its corner, down with it, and he sits on it like a king.
  loot(q,o,f){
    const go0=lootAt(q),t=q.t-go0,land={x:9.10,z:-1.95};
    if(t<0){seat(q.h,mix(q.p,.25,go(q.t,0,go0)),o);f.low=.5;f.wide=.5;q.pace=.6;o.heading=PI/2;return}
    const a=clamp((t-.42)/.60,0,1);seat(q.h,.25,o);const y=o.y;o.heading=PI/2+turn(PI/2,PI)*go(t,.26,.42);
    const grab=hold(t,.02,.40,.10,.08);f.aim=grab;f.ax=0;f.ay=.10;f.az=.32;f.mouth=.3*(1-go(t,1.5,1.6));f.wide=.6;f.hz=.3*sin(t*34)*hold(t,.16,.38,.05);
    if(a>0){o.x=mix(o.x,land.x,a);o.z=mix(o.z,land.z,a);o.y=mix(y,ground,a*a)+1.4*a*(1-a);o.heading=PI+.5*a;o.tilt=-.4*bump(a,-.3,.5)+.7*bump(a,.38,1.04);f.hx=-.25*(1-go(t,1.2,1.4))}
    // Round once, down, eyes shut: mine.
    const r=go(t,1.10,1.62);o.heading+=PI*2*r;q.pace=.5*hold(t,1.10,1.62,.08);o.y+=.10*go(t,1.45,1.62)*(1-go(t,2.3,2.5));
    f.squash-=.5*bump(t,1.0,1.26);f.sit=go(t,1.55,1.75)*(1-go(t,2.32,2.5));f.shut=.9*hold(t,1.8,2.35,.14);f.wide*=1-go(t,1.6,1.7);f.hx-=.18*go(t,1.7,1.9);f.wag=.3
  },
  // Lili digs. Whatever lies in the bed flies out of it.
  dig(q,o,f){
    const {t}=q,k=hold(t,0,1.4,.16,.2),a=sin(t*30);seat('dog',q.p,o);o.heading=PI*(1-go(t,0,.2)+go(t,1.2,1.45));o.y+=.02*abs(a)*k;
    f.bow=.8*k;f.paw=k;f.px=-.07;f.py=.10+.07*a;f.pz=.34+.09*cos(t*30);f.hx=.35*k;f.hz=.10*a*k;f.wag=1;f.mouth=.3
  },
  // A cat on an open book. Everybody who reads knows him.
  flop(q,o,f){
    const {t,c}=q,a=go(t,0,.42),z=go(t,2.3,2.7);seat(q.h,2,o);const x=o.x,y=o.y,w=o.z;
    o.x=mix(mix(x,8.13,a),x,z);o.z=mix(mix(w,-.44,a),w,z);o.y=mix(mix(y,top+.30,a),y,z)+.28*bump(t,0,.42)+.2*bump(t,2.3,2.7);o.heading=PI-.35*a*(1-z);
    const d=hold(t,.42,2.35,.2,.15);f.sit=1;f.squash=-.45*bump(t,.38,.6)-.18*d;f.shut=.85*hold(t,.8,2.2,.2);f.hx=-.10*d;f.hz=.12*sin(c*1.4);f.wag=.5
  }
};
// Where one comes down without the slide.
export function hopTo(h,p){return h==='girl'?{x:9.38,z:-1.78}:{x:clamp(spots[clamp(Math.round(p),0,3)],8.35,9.35),z:-1.98}}
export function film(q,o,f){
  for(const n in plain)f[n]=0;f.k=1;q.pace=0;o.tilt=o.bank=o.tumble=0;
  films[q.act](q,o,f);o.y=max(.012,o.y);
  // From wherever he was when it began, and never with a jerk.
  const F=q.from,u=q.act==='leap'||q.act==='pick'||q.act==='bonk'||q.act==='climb'?go(q.t,0,.18):go(q.t,0,q.act==='throw'?.08:.26);
  if(F&&u<1){for(const n of ['x','y','z','tilt','bank'])o[n]=mix(F[n]||0,o[n],u);o.heading=F.heading+turn(F.heading,o.heading)*u}
  return o
}
// What one hears of a film: [act, when, what], and only with or without its number.
export const cues=[['climb',.12,'rung'],['climb',.47,'rung'],['climb',.82,'rung'],['climb',.96,'oops',true],['climb',1.17,'rung',false],['climb',1.52,'rung'],['climb',1.95,'rung',true],['climb',2.2,'creak'],
  ['leap',.02,'wiggle'],['leap',.30,'leap'],['leap',.80,'land',false],['leap',.80,'claws',true],['leap',1.15,'claws',true],['leap',1.95,'land',true],['crawl',.16,'creak'],['throw',.10,'throw'],
  ['hit',.02,'face'],['hit',.62,'giggle'],['catch',.02,'catch'],['catch',.25,'giggle'],['read',.35,'creak'],['nod',.1,'yawn'],['nod',2.2,'snore'],['slide',.05,'wiggle'],['hop',.10,'whee'],['hop',.70,'land'],['ride',.3,'land'],
  ['over',.40,'land'],['bonk',.02,'bonk'],['bonk',.70,'shake'],['pick',.32,'growl'],['pick',.80,'throw'],['loot',.45,'grab'],['loot',1.5,'land'],['loot',2.1,'purr'],['dig',.15,'dig'],['dig',.6,'dig'],['dig',1.0,'dig'],['flop',.40,'land'],['flop',.9,'purr']];
// The numbers of a pose follow softly, so that one act melts into the next. A hand that nobody has led until
// now begins where it is wanted, not at zero.
const by={ax:'aim',ay:'aim',az:'aim',px:'paw',py:'paw',pz:'paw',rx:'right',ry:'right',rz:'right',lx:'left',ly:'left',lz:'left',hh:'hands',hd:'hands',gx:'hug',gy:'hug',gz:'hug',
  hipy:'hip',hipz:'hip',ux:'feet',uy:'feet',uz:'feet',vx:'feet',vy:'feet',vz:'feet',toe:'feet',groomSide:'groom',groomAt:'groom'};
export function melt(now,want,dt,t){
  const e=1-Math.exp(-dt*mix(15,46,go(t,.12,.4)));
  // First where a limb goes, for that one has to know whether it was led before.
  for(const n in by){const w=by[n],a=now[n]||0,b=want[n]||0;if(want[w])now[n]=(now[w]||0)<.06?b:a+(b-a)*e}
  for(const n in plain)if(!by[n])now[n]=n==='k'||n==='twist'?want[n]:(now[n]||0)+((want[n]||0)-(now[n]||0))*e;
  return now
}
