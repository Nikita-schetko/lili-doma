import {clamp,turn} from '../../navigation.js';
import {props} from '../layout.js';
import {go,line,bump,hold,mix,smooth} from '../sled-films.js';
import {sit,hands,feet} from '../poses.js';
import * as S from './swing-films.js';
import {along,isCat} from './spin-kit.js';

// The little carousel: where its places are, how each of the four looks on it, slow and fast, and how he
// flies off. Rules and players are in spin.js, polygons in spin-parts.js. No page and no three in here.
//
// It turns about its pole by `a` (as in three: the place at (r,0) goes to (r cos a, −r sin a)). Four
// little chairs look to the middle where the yellow wheel is, places 0…3. Between them are four handrails,
// places 4…7: there one runs along and pushes.
const {PI,sin,cos,atan2,min,max,hypot,abs,floor}=Math;
const base=props.find(p=>p.kind==='carousel');
export const hub={x:base.x,z:base.z,wheel:.2,top:.62,seat:.425,deck:.175,chair:.46,rail:.73,run:1.02};
// How fast is fast, in radians a second: from `joy` it is fun, from `wild` everything blurs and one has to
// hold on, from `mad` nobody can.
export const pace={joy:1.5,wild:3.5,mad:5.3,most:6.6};
export const angle=(a,i)=>a+(i<4?i:i-4+.5)*PI/2;
export const spot=(w,r)=>({x:hub.x+r*cos(w),z:hub.z-r*sin(w)});
// Which way he looks when he looks at the pole.
export const inward=w=>atan2(-cos(w),sin(w));
export const HOP=.5,WOOZY=3.4;

// How much each of them is a flag already: 0 he sits, 1 he only holds on with his hands. Feet that brake come down again.
export const flag=(q,v=9)=>q.legs*smooth((v-1.3)/1.5)*(1-.8*q.stop);
// The same for somebody at a rail: there his legs cannot follow any more, long before he slips.
export const aloft=(q,d)=>max(smooth((d.w-3.1)/.9),flag(q,d.w))*(1-.8*q.stop);
// `q` is the place with all that goes on there, see hang() in spin.js: h, i, t, grip, kick, and what one sees of the grip:
// legs, peel (finger after finger), off (one hand is off), stop (he brakes). `d` is the carousel: a, w (how fast), dir.
export function seated(q,d,o){
  const h=q.h,f=o.f,girl=h==='girl',dog=h==='dog',cat=isCat(h),rail=q.i>3,w=angle(d.a,q.i),t=q.t,u=flag(q,d.w),out=1-u;
  const v=abs(d.w),joy=smooth((v-.7)/1.4),wild=smooth((v-pace.wild+.9)/1.6),shake=wild*sin(t*31);
  f.k=1;o.h=inward(w);
  let R,Y,tau;
  if(rail){
    // On the ground beside the rail, running along, as long as his legs can follow.
    const fly=aloft(q,d);R=mix(hub.run,hub.rail+(girl?1.18:.62),fly);{const p=spot(w,R);o.x=p.x;o.z=p.z}Y=mix(0,girl?.42:.44,fly);tau=mix(0,PI*.44,fly)+.05*shake*fly;o.y=Y;
    if(fly<.5){
      // He looks where he runs to, not at the pole.
      const side=d.dir<0?1:-1;o.h=inward(w)+side*PI/2*.62*(1-fly)*smooth((v-.15)/.5);o.pace=min(3.3,v*hub.run);
      f.lean=girl?.35*q.kick:0;f.bow=girl?0:.2*q.kick
    }
    o.tilt=tau;const [y,z]=handle(R,Y,tau,hub.rail,.66);
    if(girl){const turned=fly<.5?o.h-inward(w):0,x=-z*sin(turned)*.6;f.right=f.left=1;f.rx=x-.08;f.lx=x+.08;f.ry=f.ly=y;f.rz=f.lz=max(.12,z*cos(turned));f.grip=1;f.dangle=smooth(fly*2-1);f.hx=-.85*fly}
    else if(fly>.35){f.hands=1;f.hw=.07;f.hh=clamp(y,.12,.60);f.hd=clamp(z,.06,.34);f.splat=.75*fly;f.hx=-.75*fly;f.neck=.4*fly}
    else{const up=.9*(1-smooth((v-1.3)/.7));f.rear=f.hands=up;f.hh=.50;f.hd=.22+.06*q.kick;f.hw=.07;f.mouth=.5*joy}
    slips(q,w,o,fly,t);sweet(q,d,o,joy,max(wild,fly),t);return o
  }
  R=mix(hub.chair,hub.wheel+(girl?1.20:.62),u);Y=mix(girl?0:hub.seat,girl?.56:.60,u);tau=mix(0,PI*.43,u)+.06*shake*u;
  const p=spot(w,R);o.x=p.x;o.z=p.z;o.y=Y+.03*u*sin(t*23);o.tilt=tau-(.10*joy+.24*wild)*out;
  const [y,z]=handle(R,Y,o.tilt,hub.wheel-.01,hub.top+.01);
  if(girl){
    // Knees up on the small chair, both hands on the wheel. One foot goes out to push.
    sit(f,{seat:hub.seat-.005,lean:-.10*joy-.12*wild});f.hip=out;hands(f,.085,y,z);f.dangle=max(u,.0);
    const k=q.kick*out;feet(f,.08,hub.deck+.02,.20,.05);f.feet=out;f.ux=mix(-.08,-.30,k);f.uy=mix(hub.deck+.02,.05,k);f.uz=mix(.20,-.02+.22*(1-q.foot),k);
    f.hx=-.10-.95*u+.12*wild*out;f.bend+=.16*k
  }else{
    f.sit=out;f.hands=1;f.hw=mix(.075,.055,u);f.hh=clamp(y,.10,.60);f.hd=clamp(z,.06,.34);f.neck=.3*out+.4*u;f.splat=.8*u;f.hx=-.10-.80*u
  }
  // Both feet on the ground behind the chair: that is how it is stopped.
  if(q.stop>.01){
    const k=q.stop*out,j=.025*sin(t*47)*min(1,v)*k;o.tilt-=.20*k;
    if(girl){f.feet=max(f.feet,k);f.ux=mix(f.ux,-.27,k);f.vx=mix(f.vx,.27,k);f.uy=f.vy=mix(f.uy,.05+j,k);f.uz=f.vz=mix(f.uz,-.16,k);f.toe=mix(f.toe,-.5,k)}else{f.squash+=.25*k;f.hz+=j*4}
  }
  slips(q,w,o,u,t);sweet(q,d,o,joy,max(wild,u),t);return o
}
// Finger after finger, and at last one hand is off and waves in the wind. `u`: how much of a flag he is.
function slips(q,w,o,u,t){
  const f=o.f,a=smooth(q.off),p=q.peel*(1-a),jerk=p*(.5+.5*sin(floor(q.peel*4.2)*2.1+t*3));
  // Round the hand that still holds on the rest of him flaps to and fro: `g` is that place, on the wheel or on the rail.
  const g=q.i>3?hub.rail:hub.wheel,from=spot(w,g),far=hypot(o.x-from.x,o.z-from.z);
  // On somebody small one paw in the air is hardly seen: Lili and the cats are thrown about like a fish on a line instead.
  const pet=q.h==='girl'?0:1;o.bank+=.06*p*sin(t*19)+pet*(.10*p*sin(t*15)+.6*a*sin(t*8.1));o.y+=pet*.12*a*(.5+.5*sin(t*11.3));
  o.h+=a*(.30+(.34+.26*pet)*sin(t*6.3))+.06*p*sin(t*9);if(u>.5){const k=clamp(u*2-1,0,1);o.x=mix(o.x,from.x-far*sin(o.h),k);o.z=mix(o.z,from.z-far*cos(o.h),k)}
  if(q.h==='girl'){
    f.ry+=.03*jerk;f.ly-=.02*p;f.flat=max(f.flat,.5*p);
    f.lx=mix(f.lx,.47+.05*sin(t*17),a);f.ly=mix(f.ly,.98+.20*sin(t*13+1),a);f.lz=mix(f.lz,.02+.16*sin(t*11),a);f.grip=mix(f.grip,.35,p);if(a>.5)f.grip=0;f.hy+=.35*a
  }else if(a>.02){f.paw=a;f.lefty=1;f.px=.27+.05*sin(t*15);f.py=.50+.15*sin(t*13);f.pz=.16+.10*sin(t*11);f.hy+=.3*a}
}
// Where a thing at radius r and height y is for a body whose root is at radius R, height Y and which is
// bent forward by tau: up and ahead of its root.
function handle(R,Y,tau,r,y){const d=R-r,e=y-Y;return [d*sin(tau)+e*cos(tau),d*cos(tau)-e*sin(tau)]}
// Faces: a smile, then the wind pulls everything outwards.
function sweet(q,d,o,joy,wild,t){
  const f=o.f,h=q.h,girl=h==='girl',cat=isCat(h),miss=bump(q.miss,0,.8),laugh=joy*(1-wild);
  f.whee=wild*(cat?.75:.95);f.wind=max(f.wind,.85*wild);f.wide=max(.8*wild*(q.peel>.2?1:.3),miss,q.off,.5*q.stop);f.puff=max(f.puff,(cat?.8:.45)*wild,.5*miss);f.hz+=.16*sin(t*2.1)*joy*(1-wild)+.10*sin(t*27)*wild;
  f.squash=.35*bump(q.t,0,.3)-.2*q.kick;f.mouth=max(f.mouth,.55*miss,.75*wild,.95*q.off);
  if(girl)f.laugh=max(f.laugh,laugh*(.55+.35*sin(t*3)));
  else{f.tongue=h==='dog'?max(.6*laugh,wild):0;f.lap=h==='dog'?sin(t*19)*max(.3*joy,wild):0;f.wag=1-wild;f.shut=max(f.shut,cat?.85*laugh*hold(t%5,1,3.6,.3):0,.8*wild*(q.peel<.2?1:0));f.droop=.5*wild}
}
// On the way: at the edge he takes a little run, jumps and turns to the pole.
export function hop(q,o){S.hopOn({t:q.t,from:q.from},q.h,o);o.f.k=1;return o}

// ---- Off it goes, away from the pole and a little further the way it turns.
export const JUMP=S.JUMP,THROWN=S.THROWN,STEP=S.STEP;
export function flight(h,kind,n,p,x1,z1,y0){
  const d=hypot(x1-p.x,z1-p.z)||.1,F=S.flight(h,0,kind,n,0,y0,0,0,0,d);
  if(kind===THROWN){F.T=.55+.13*d;F.H=.42+.10*d;F.end=F.T+[0,2.75,2.55][n]+(n?0:2.75)}
  F.ox=p.x;F.oz=p.z;F.dir=atan2(x1-p.x,z1-p.z);F.gx=x1;F.gz=z1;F.score=S.score(F).filter(s=>s[1]!=='aaa');F.score.push([.02,kind===THROWN?'aaa':'whee']);return F
}
export function flying(F,o,winter){
  S.flying(F,o,winter);along(o,F.ox,F.oz,F.dir);
  // Still turning in the air, as he did on the disc.
  if(F.kind===THROWN&&F.t<F.T)o.h+=F.round*PI*2*(1-line(F.t,0,F.T))*(F.n===2?0:1);
  return o
}
// How far the slide or the roll goes on after he has come down.
export const slide=[0,.95,1.55];

// ---- Three steps to the left, three to the right: the yard goes on turning. `z`: {t,k (how strong),T}.
export const sway=z=>z.k*hold(z.t,0,z.T,.15,.8);
export function woozy(z,o,h){
  const f=o.f,k=sway(z),t=z.t;f.k=min(1,k*2);f.hz=.36*sin(t*5.2)*k;f.hx=.16*cos(t*5.2)*k;f.wide=.55*k*(h==='girl'?1:.7);f.mouth=.35*k;o.bank=.13*sin(t*5.2+.7)*k;o.dizzy=k;
  if(h==='girl'){f.right=f.left=.8*k;f.rx=-.34;f.lx=.34;f.ry=.62+.10*sin(t*5.2);f.ly=.62-.10*sin(t*5.2);f.rz=f.lz=.08;f.laugh=.5*smooth((t-z.T*.5)/.6)*k}
  else{f.tongue=h==='dog'?.8*k:0;f.lap=.4*sin(t*7)*k;f.droop=.5*k;f.puff=0}
  return o
}
// Two heads meet. `K`: {h,t,dir,x0,z0,far}: he goes back a step, sits down and laughs.
export const KNOCK=S.KNOCK;
export function bonked(K,o){S.bumped({h:K.h,t:K.t,x:0,z:0,dz:K.far,h0:K.h0-K.dir},o);return along(o,K.x0,K.z0,K.dir)}
// They stand round it and their heads go round with it.
export function watching(b,h,d,o,t){
  const f=o.f,w=d.a*1.0;f.k=1;f.hy=.35*sin(w);f.hx=-.05+.08*cos(w);f.wide=.5*smooth((abs(d.w)-3)/1.5);
  if(h==='girl')f.laugh=.6*hold(t%5,1,2.6,.3);else{f.sit=1;f.wag=.8}
  return o
}
export {go,line,bump,hold,mix,smooth,clamp,turn,along};
