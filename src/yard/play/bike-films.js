import {plain} from '../antics.js';
import {cycle,sit,sledge,feet,hands} from '../poses.js';
import {turn} from '../../navigation.js';
import {bike as B} from './bike-places.js';

// How the bicycle, the girl on it and the cat in its basket look at any moment, as numbers: a hop
// into the saddle, tricks in the air, head first into a bush, off behind from a wheelie that was too
// high. No three and no page. Every screen plays the same films from a few numbers of the rider.
const {PI,sin,cos,abs,min,max,exp,atan2}=Math,tau=2*PI;
export const clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x,mix=(a,b,t)=>a+(b-a)*t,smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
export const go=(t,a,b)=>smooth((t-a)/(b-a)),bump=(t,a,b)=>t<=a||t>=b?0:sin(PI*(t-a)/(b-a)),hold=(t,a,b,e=.2)=>smooth((t-a)/e)*smooth((b-t)/e);

// A body: where its root is, how it leans, `sink` only the picture, `f` face and limbs.
export const pose=()=>({x:0,y:0,z:0,h:0,tilt:0,bank:0,tumble:0,sink:0,air:false,f:Object.assign({},plain)});
export function fresh(o){o.tilt=o.bank=o.tumble=o.sink=0;o.air=false;Object.assign(o.f,plain);o.f.k=1;return o}

// A place that rides on the bicycle `b`: metres to its left, up and ahead. It leans, stands on its
// hind wheel and turns over together with it, in the words of slung() in yard-stage.js.
const spin=.42;
export function on(b,x,y,z,o={}){
  const a=(b.tilt||0)+(b.tumble||0)*tau,k=b.bank||0,r=(b.tumble||0)*tau,X=x*cos(k)-y*sin(k),Y=x*sin(k)+y*cos(k),Y2=Y*cos(a)-z*sin(a),Z=Y*sin(a)+z*cos(a);
  const s=spin*sin(r),h=b.h;
  o.x=b.x-sin(h)*s+X*cos(h)+Z*sin(h);o.z=b.z-cos(h)*s-X*sin(h)+Z*cos(h);o.y=(b.y||0)+(b.rise||0)+spin*(1-cos(r))+Y2;return o
}

// ---- In the saddle
export const tricks=['','star','spin','flip','super'];
export function riding(b,r,o,time){
  fresh(o);const f=o.f,v=r.v,fast=go(v,2.9,4.7),s=clamp(b.steer,-.7,.7),T=r.jump,kind=T&&T.trick?tricks[T.trick]:'',u=kind?clamp(T.tt/T.long):0,k=kind?smooth(u/.22)*smooth((1-u)/.2):0;
  o.x=b.x;o.z=b.z;o.y=b.y;o.h=b.h;o.tilt=b.tilt;o.bank=b.bank;o.tumble=b.tumble;o.sink=-(b.rise||0);o.air=!!r.air;
  // Whoever starts off stands on the pedals and leans into it.
  const heave=r.push?(1-go(v,1.2,3.4))*go(v,.05,.5):0,soft=r.soft?go(v,.6,2):0;
  cycle(f,{saddle:B.saddle,bar:B.bar,cy:B.crank.y,cz:B.crank.z,r:B.crank.r,half:B.crank.half,turn:b.pedal,lean:.20+.10*fast+.12*heave});
  f.hipy+=.045*heave*(1+sin(b.pedal*2))+.012*soft*sin(time*21);f.hy=clamp(-s*.2+r.w*.26,-.5,.5);
  // The bar turns about the head of the frame, her hands go along.
  const px=f.rx,pz=f.rz-B.axle,c=cos(s),n=sin(s);f.rx=px*c+pz*n;f.rz=B.axle-px*n+pz*c;f.lx=-px*c+pz*n;f.lz=B.axle+px*n+pz*c;
  f.whee=max(.85*fast*(1-.35*r.calm),r.air?.9:0,r.mirth>.25?.55:0);f.laugh=.6*clamp(r.mirth)*(1-fast);f.wide=r.air?.7:0;
  // Leaning back on the hind wheel she is all concentration, and very proud.
  const w=go(r.o,.12,.5);if(w){f.bend-=.16*w;f.hx+=.10*w;f.whee=max(f.whee*(1-w),.7*w);f.wide=.5*w}
  // It stands still: one foot on the ground, a look round.
  const rest=(1-go(v,.10,.55))*(r.air||r.push?0:1);
  if(rest>0){f.vx=mix(f.vx,.20,rest);f.vy=mix(f.vy,0,rest);f.vz=mix(f.vz,.10,rest);f.bend=mix(f.bend,.10,rest);f.hy=mix(f.hy,.55*sin(time*.8),rest);f.hx=mix(f.hx,-.04,rest)}
  if(r.land>0){const q=r.land/.34;f.squash=.8*q*cos((1-q)*11);f.hx+=.18*q}
  else if(r.air&&!kind)f.squash=-.25;
  if(r.bump>0){const q=r.bump/.7;f.squash=.7*q*cos((1-q)*14);f.shut=.7*q;f.whee*=1-q;f.mouth=.5*q}
  if(k>0){
    f.whee=1;f.wide=.6;
    if(kind==='star'){
      // Look, no hands! And no feet either.
      f.right=f.left=1;f.grip=1-k;f.rx=mix(f.rx,-.30,k);f.ry=mix(f.ry,1.30+.05*sin(time*19),k);f.rz=mix(f.rz,.06,k);f.lx=mix(f.lx,.30,k);f.ly=mix(f.ly,1.30-.05*sin(time*19),k);f.lz=mix(f.lz,.06,k);
      f.ux=mix(f.ux,-.40,k);f.uy=mix(f.uy,.42,k);f.uz=mix(f.uz,.16,k);f.vx=mix(f.vx,.40,k);f.vy=mix(f.vy,.42,k);f.vz=mix(f.vz,.16,k);f.bend=mix(f.bend,-.05,k)
    }else if(kind==='super'){
      // Flat in the air over the bicycle, only the hands hold on: she flies.
      f.hipy=mix(f.hipy,.90,k);f.hipz=mix(f.hipz,-.16,k);f.bend=mix(f.bend,1.12,k);f.ux=mix(f.ux,-.09,k);f.vx=mix(f.vx,.09,k);f.uy=f.vy=mix(f.vy,.98,k);f.uy+=.05*sin(time*23)*k;f.vy-=.05*sin(time*23)*k;f.uz=f.vz=mix(f.vz,-.72,k);f.toe=mix(f.toe,1.2,k);f.hx=-.55*k
    }else if(kind==='flip'){f.bend=mix(f.bend,.42,k);f.hx=.12*k}
    else f.laugh=.5*k
  }
  return o
}

// ---- Into the saddle and out of it again: a hop in an arc
export const MOUNT=.46,OFF=.42;
// Between two bodies: from `a` to `z` {x,y,z,h}, `t` 0…1.
function arc(o,a,z,t,high){o.x=mix(a.x,z.x,t);o.z=mix(a.z,z.z,t);o.y=mix(a.y,z.y,t)+4*high*t*(1-t);o.h=a.h+turn(a.h,z.h)*smooth(t);o.air=t>0&&t<1}
const saved=pose();
export function mounting(b,r,o,time){
  const t=clamp(r.t/MOUNT);riding(b,r,o,time);const f=o.f,z={x:o.x,y:b.y,z:o.z,h:o.h},k=go(t,.30,.95);
  // On her own feet at the start: the hips come down to the saddle, the feet find the pedals.
  f.hip=f.feet=k;f.right*=k;f.left*=k;f.grip*=k;f.whee=.5*k;f.squash=.55*bump(t,-.05,.25)-.35*bump(t,.25,.9);f.wide=.4;
  arc(o,r.from,z,go(t,.12,1),.34);o.bank=b.bank*k;return o
}
export function hopping(b,r,o,time){
  const t=clamp(r.t/OFF);riding(b,r,o,time);const f=o.f,a={x:o.x,y:b.y,z:o.z,h:o.h},k=1-go(t,.05,.6);
  f.hip=f.feet=k;f.right*=k;f.left*=k;f.grip*=k;f.whee=0;f.laugh=.4;f.squash=-.3*bump(t,.1,.8)+.5*bump(t,.8,1.2);
  arc(o,a,r.to,t,.26);o.bank=b.bank*k;return o
}

// ---- Head first into a bush. `r.at` is where the bicycle stops, `r.into` the middle of the bush.
export const CRASH=2.62;
export const crashCues=[[.05,'hit'],[.60,'plunge'],[1.22,'rummage'],[1.42,'peek'],[2.2,'back']];
export function crashing(b,r,o,time){
  const t=r.t,q=r.at,h=q.h,nod=.62*bump(t,.02,.50)+.10*bump(t,.50,.72),back=.42*go(t,.75,1.35);
  // The front wheel is stuck, the hind one comes up and down again, then it rolls back a little.
  b.x=q.x-sin(h)*back;b.z=q.z-cos(h)*back;b.y=0;b.h=h;b.tilt=nod;b.rise=B.front*sin(nod);b.bank=-.07*go(t,.6,.9)*(1-go(t,2.2,2.5));b.tumble=0;b.steer=.35*sin(t*9)*exp(-t*2);
  fresh(o);const f=o.f,p=r.into,s={x:q.x,y:0,z:q.z,h};
  if(t<.10){r.v=0;riding(b,r,o,time);o.f.wide=1;o.f.whee=0;o.f.mouth=.8;return o}
  if(t<1.24){
    // Over the bar in a somersault, half of it: two legs look out of the green and kick.
    const u=go(t,.10,.58);arc(o,Object.assign({},s,{y:.12}),{x:p.x,y:.40,z:p.z,h},u,.40);o.tumble=.5*go(t,.12,.62);
    const kick=go(t,.55,.75);feet(f,.075,.10,.02,.7);f.feet=.9;f.uz=.02+.22*kick*sin(t*21);f.vz=.02-.22*kick*sin(t*21);f.uy=.08+.10*kick*(1+sin(t*21+1));f.vy=.08+.10*kick*(1-sin(t*21+1));
    hands(f,.16,1.05,.30,0);f.right=f.left=1-u;f.wide=1;f.whee=.6*(1-u);
    // And down go the legs as well.
    const down=go(t,1.04,1.22);o.sink=.10*go(t,.6,.75)+.52*down;o.y-=.40*down;return o
  }
  if(t<2.18){
    // A rustle, and there she is: the right way up, leaves on her head.
    const up=go(t,1.26,1.46),j=t-1.46;o.x=p.x;o.z=p.z;o.h=h+PI+(r.face||r.side*.25);o.y=0;o.sink=.62*(1-up)-.05*exp(-7*max(0,j))*cos(16*j)*(j>0?1:0);
    f.squash=j>0?-.45*exp(-6*j)*cos(15*j):-.3;f.wide=1-go(t,1.62,1.75);f.shut=.9*bump(t,1.50,1.66);f.laugh=go(t,1.66,1.8);f.whee=.75*go(t,1.7,1.85);f.hy=.25*sin((t-1.3)*6)*(1-go(t,1.6,1.8));
    const w=go(t,1.62,1.8);f.right=f.left=w;f.rx=-.24;f.lx=.24;f.ry=1.24+.04*sin(t*17);f.ly=1.24-.04*sin(t*17);f.rz=f.lz=.10;return o
  }
  // Hop, back into the saddle.
  const u=clamp((t-2.18)/(CRASH-2.18));r.v=0;riding(b,r,o,time);const z={x:b.x,y:0,z:b.z,h},g=o.f,k=go(u,.35,1);g.hip=g.feet=k;g.right*=k;g.left*=k;g.grip*=k;g.laugh=.7;arc(o,{x:p.x,y:.05,z:p.z,h:h+PI+(r.face||r.side*.25)},z,go(u,.05,1),.62);o.bank=b.bank*k;return o
}

// ---- Too high: the bicycle goes on alone on its hind wheel, she sits on the path and looks after it.
export const TOPPLE=2.75;
export const toppleCues=[[.05,'slip'],[.42,'bottom'],[.74,'drop'],[1.05,'laugh'],[1.86,'ring'],[2.30,'back']];
export function toppling(b,r,o,time){
  const t=r.t,q=r.at,h=q.h,far=r.reach,ahead=far*go(t,.05,.95)-(far+.12)*go(t,1.28,1.95),up=1.14*(1-go(t,.42,.78))+.12*bump(t,.78,1.0);
  b.x=q.x+sin(h)*ahead;b.z=q.z+cos(h)*ahead;b.y=0;b.h=h;b.tilt=-up;b.rise=-B.rear*sin(up);b.bank=0;b.tumble=0;
  // It stands there and looks for her: left, right, ah, there!
  b.steer=.75*sin((t-.95)*9.5)*hold(t,.95,1.75,.12);b.spin=(far*(go(t,.05,.95)-go(t-.02,.05,.95))/.02-(far+.12)*(go(t,1.28,1.95)-go(t-.02,1.28,1.95))/.02);
  const g={x:q.x-sin(h)*.72,y:0,z:q.z-cos(h)*.72,h};fresh(o);
  if(t<2.28){
    const u=go(t,.02,.42),f=o.f;arc(o,{x:q.x,y:.30,z:q.z,h},g,u,.16);if(t>.42){o.air=false;o.y=.05*bump(t,.42,.60)}
    sledge(f,{deck:.42*(1-u)-.022*u,reins:0,lean:-.16});if(u>.5){f.uy=f.vy=.0;f.uz=.44;f.vz=.38;f.ux=-.085;f.vx=.085;f.toe=-.15}const j=t-.42;f.squash=j>0?.75*exp(-6*j)*cos(15*j):0;
    f.wide=1-go(t,.95,1.1);f.mouth=.6*(1-go(t,.95,1.1));f.laugh=go(t,1.0,1.15);f.whee=.6*go(t,1.05,1.2);f.hx=-.10;
    // Both hands on the ground behind her, then one points: look at that!
    const p=go(t,1.0,1.2);f.right=f.left=u;f.rx=mix(-.24,-.10,p);f.ry=mix(.10,.62,p);f.rz=mix(-.16,.36,p);f.lx=.24;f.ly=.10;f.lz=-.16;f.flat=.5*(1-p);return o
  }
  const u=clamp((t-2.28)/(TOPPLE-2.28));r.v=0;riding(b,r,o,time);const f=o.f,k=go(u,.2,.9),z={x:b.x,y:0,z:b.z,h};
  f.hip=1;f.hipy=mix(.14,f.hipy,k);f.feet=1;f.right*=k;f.left*=k;f.grip*=k;f.laugh=.6;arc(o,g,z,go(u,.05,1),.30);return o
}

// ---- The cat in the basket: on his haunches, both paws on the rim, his ears in the wind.
export const LEAP=.46;
export function basket(b,r,seat,o,time){
  const v=r?r.v:0,pop=seat.y||0;fresh(o);on(b,0,B.basket.y+pop,B.basket.z-.01,o);o.h=b.h;o.tilt=b.tilt+(b.tumble||0)*tau*(pop>.12?0:1);o.bank=b.bank;
  const f=o.f,fast=go(v,2.4,4.6),s=time+seat.n*1.7,up=clamp(pop/.25);
  f.sit=1;f.hands=1-up;f.hh=.155;f.hd=.155;f.wind=fast;f.whee=max(.8*fast,up);f.hx=-.06;f.hy=(1-fast)*.6*sin(s*.7)+clamp(r?r.w*.3:0,-.4,.4);f.wag=.4;
  f.shut=.6*fast*hold(s%7,3,5.4,.3);f.wide=max(up,go(r?r.o:0,.2,.6));f.squash=clamp(seat.v*-.12,-.5,.5);if(up){f.sit=1-up;f.splat=.8*up}
  // On the hind wheel he holds on as well as he can.
  const w=go(r?r.o:0,.25,.7);if(w)f.hx+=.2*w;
  if(seat.paw>0){f.hands*=1-smooth(seat.paw*3);f.rear=.45*smooth(seat.paw*3)}
  if(seat.t<LEAP&&seat.from){
    const t=clamp(seat.t/LEAP),z={x:o.x,y:o.y,z:o.z,h:o.h};f.sit=go(t,.6,1);f.hands=go(t,.7,1);f.squash=.5*bump(t,-.02,.22)-.3*bump(t,.2,.9);arc(o,seat.from,z,go(t,.12,1),.30);const k=go(t,.5,1);o.tilt*=k;o.bank*=k
  }
  return o
}
