import * as F from '../sled-films.js';
import {lasts,FULL,GREEN} from './slip-run.js';

// How each of them looks on the way down without a sledge: the girl on her bottom with her arms out like
// a tightrope walker, Lili on hers with her paws up, the cats on their bellies, going round and round.
// Then the three ways to lose it, the snowman, and the bang. No page and no three. Rules are in slip.js.
// `o` is a pose as in sled-films.js: where he is on the hill, and in `o.f` what face and limbs do.
const {PI,sin,cos,abs,min,max}=Math,tau=2*PI,{go,line,bump,hold,mix}=F;
export {go,line,bump,hold,mix};
export const HOP=.38,READY=1.25,MAN=7,BOOM=1.9,HOPS=.46,STEP=.46;
export const isCat=h=>h==='cat'||h==='red';
// The snowman round each of them: the balls below and in the middle (radius, height), and how deep the
// hero stands in it: less than nothing lifts his head over the top one.
export const men={
  girl:{r:.38,y:.31,r2:.265,y2:.735,sink:-.03},dog:{r:.36,y:.30,r2:.25,y2:.68,sink:0},
  cat:{r:.27,y:.21,r2:.175,y2:.42,sink:-.17},red:{r:.27,y:.21,r2:.175,y2:.42,sink:-.17}
};
const arms=(f,k,out,up,ahead)=>{f.right=f.left=k;f.rx=-out;f.lx=out;f.ry=f.ly=up;f.rz=f.lz=ahead};

// `a` is what he does, see slip.js: {stage,t,o} and `o` in there the numbers of slip-run.js. `c` a clock.
// `stands`: «Профи», on two feet.
export function shape(a,h,p,c,stands=false){
  const q=a.o,f=F.fresh(p).f,girl=h==='girl',dog=h==='dog',cat=isCat(h),i=girl?0:dog?1.3:h==='cat'?2.6:3.9;
  p.s=q.s;p.u=q.u;f.k=1;
  if(a.stage==='run')return null;
  if(a.stage==='sit'||a.stage==='ready'){
    const s=a.stage==='sit'?a.t:9,k=go(s,.16,HOP),w=line(s,0,HOP);
    p.y=.9*w*(1-w);p.h=(a.h0||0)*(1-go(s,0,HOP*.8));sitting(h,p,f,k);
    f.squash=.5*bump(s,HOP-.04,HOP+.25);
    if(a.stage==='sit'){
      // They look down, at each other, and down again.
      f.hy=.55*sin(c*1.4+i)*k;f.hx=.10;f.laugh=girl?.3+.3*sin(c*2.6):0;f.wag=1;if(dog){f.tongue=.5;f.mouth=.4}
    }else{
      // A wiggle with the bottom, a big breath, and off.
      const e=hold(a.t,.05,READY-.12,.15,.1),b=sin(a.t*13+i);p.bank=.13*b*e;f.hz=-.11*b*e;p.y+=.02*abs(b)*e;f.wide=go(a.t,.5,.8);f.hx=.16*e;p.tilt+=-.16*bump(a.t,READY-.42,READY)*(cat?0:1);
      if(girl){f.laugh=.5*e;const s1=bump(a.t,READY-.40,READY+.1);f.rz=mix(f.rz,.24,s1);f.lz=f.rz}f.puff=cat?.5*e:0
    }
    return p
  }
  if(a.stage==='slide'){
    const fast=min(1,q.v/FULL),near=go(abs(q.bal),GREEN,.85),b=q.bal,shake=sin(c*23+i)*.012*fast;
    if(q.mode==='sit'){
      sitting(h,p,f,1);p.y=max(0,shake);p.bank=-.62*b;f.hz=.42*b;f.hy=.14*sin(c*1.7+i)*(1-near);
      const push=q.pad<.40?bump(q.pad,0,.40):0,joy=.5+.5*sin(c*3.1+i);
      f.wind=fast;f.whee=fast*(1-near)*(.65+.35*joy);f.wide=max(near,.2*fast);f.mouth=max(.85*near,.4*fast);
      if(girl){
        // The arms balance: the one she tips towards goes down, the other one up.
        const up=.70,d=.24*b+.05*sin(c*17)*near;arms(f,1,.40,up,.06);f.ry+=d;f.ly-=d;f.flat=1;p.tilt=-.10-.12*fast;f.laugh=(1-near)*(.35+.4*joy)*(1-f.whee*.4);
        // Both hands in the snow, from the front to the back.
        if(push){f.ry=f.ly=mix(up,.10,push);f.rz=f.lz=mix(.06,.26-.5*line(q.pad,.05,.36),push);f.rx=mix(-.40,-.30,push);f.lx=-f.rx;p.tilt+=.22*push}
      }else if(dog){
        f.hh=.50+.10*sin(c*9)*near+.16*push;f.hd=.32;p.tilt=-.24-.06*fast;f.tongue=1;f.mouth=max(.55,f.mouth);f.lap=.5*sin(c*15);f.wag=1;if(push){f.squash=.25*push;p.tilt+=.22*push}
      }else{
        // Like a curling stone. What hangs on him flies outwards.
        p.h=stands?0:q.spin;p.bank=(stands?-.62:-.34)*b;f.droop=.6*fast;f.puff=max(near,.3*fast);f.hy=.3;f.shut=near>.6?0:.7*max(0,sin(c*.9+i));if(push)f.squash=.35*push
      }
      if(stands)upright(h,p,f,b,near,push,c);
      return p
    }
    const T=lasts[q.mode],t=q.mt,back=1-go(t,T-.28,T),k=go(t,0,.24)*back,sd=q.side||1;
    f.wide=1;f.mouth=.8;f.wind=.7*fast;
    if(q.mode==='back'){
      // Round she goes and looks over her shoulder where to: oh dear.
      sitting(h,p,f,1);p.h=(cat?q.spin:0)+sd*(PI*go(t,0,.34)+PI*go(t,T-.34,T));p.bank=.14*sin(c*8+i)*k;
      f.hy=(cat?0:-sd*.95*hold(t,.40,T-.42,.16));f.hz=.10*sin(c*9);
      if(girl){arms(f,1,.42,.70+.16*sin(c*15),.10);f.ly=.70-.16*sin(c*15);f.flat=1;p.tilt=.12*k}
      else if(dog){f.hh=.52+.10*sin(c*14);f.hd=.34;p.tilt=-.16}else{f.puff=1;p.bank=PI*k;p.sink=-.30*k}
    }else if(q.mode==='lie'){
      // Flat on the back, all legs up, and once round like a beetle.
      sitting(h,p,f,1);p.h=(cat?q.spin:0)+sd*tau*go(t,.12,T-.12);
      if(girl){p.tilt=-1.18*k;p.sink=-.12*k;arms(f,1,mix(.40,.44,k),mix(.70,.62,k),.05+.10*sin(c*12)*k);f.flat=1;f.laugh=.8*k;f.mouth=.5}
      else{p.bank=PI*k*sd;p.sink=-(dog?.74:.38)*k;f.sit*=1-k;f.hands*=1-k;f.kick=k;p.tilt*=1-k;f.tongue=dog?1:0;if(cat){p.flop=1-k;f.puff=.6}f.squash=.10*sin(c*18)}
    }else{
      // Head over heels, twice, white all over.
      const w=line(t,0,T-.10);sitting(h,p,f,1-hold(t,0,T-.05,.12)*.5);p.tumble=2*w;p.h=cat?q.spin*(1-k):0;p.y=.16*abs(sin(w*tau*1.5))*k;f.shut=k;f.wide=1-k;f.mouth=.5;
      if(girl)arms(f,1,.30,.55,.24)
    }
    p.white=(q.mode==='roll'?.95:.5)*go(t,0,.35)*(1-go(t,T-.2,T)*.4);p.snow=.6*p.white;return p
  }
  if(a.stage==='man'){
    // The head on top of it. He does not know yet what has happened to him.
    const t=a.t,m=men[h],j=a.hop||0,air=j>0?sin(PI*line(j,.14,1)):0,low=bump(j,0,.2)+.8*(a.jolt||0);
    p.h=a.h;p.y=.30*air*(cat?.75:1);p.sink=m.sink-(girl?.11*air:0);f.squash=.22*low-.2*air;
    if(dog){f.rear=1;f.neck=.4;f.hands=1;f.hh=.40;f.hd=.12}else if(cat){f.sit=1;f.neck=.8}
    const look=hold(t,.25,.95,.1);f.hy=.75*sin((t-.25)*7)*look+.18*sin(c*2.1+i)*(1-look);f.hx=-.06-.1*air;f.wide=max(1-go(t,.9,1.2),air);f.mouth=max(.7*hold(t,.1,.8,.1),.45*air);
    // Shortly before the bang the cheeks are full.
    const full=go(a.left===undefined?9:.7-a.left,0,.6);if(full>0){f.puff=full;f.shut=.9*full;f.hz=.10*sin(c*38)*full;f.wide=0}
    if(girl){f.laugh=(1-full)*go(t,1,1.3)*(.5+.4*sin(c*3));f.cheek=full}else{f.wag=1;if(dog)f.tongue=.6*go(t,1,1.2)*(1-full)}
    p.white=.35;p.snow=.4;return p
  }
  // boom: up in the air with everything off him, then a good shake.
  const t=a.t,w=line(t,0,.46);p.h=a.h;p.y=(girl?1.5:1.7)*w*(1-w);p.air=w>0&&w<1;p.v=(1-2*w)*2;f.wide=1-go(t,.5,.7);f.mouth=.9*(1-go(t,.4,.6));f.squash=.6*bump(t,.44,.68)-.3*bump(t,0,.4);
  const u=t-.62,off=1-go(u,.15,.75);p.white=.95*off;p.snow=.8*off;
  if(girl){const up=1-go(t,.42,.60);arms(f,max(up,.001),.26,.98,.06);f.flat=up;if(up<.01)f.right=f.left=0;f.brush=u>0?line(u,.05,.95):0;f.laugh=go(t,.45,.6)}
  else{if(u>0){f.twist=line(u,0,.82);p.spray=line(u,0,.82)}f.puff=go(u,.7,.8);f.wag=go(t,1.3,1.4);if(dog&&t>1.4){f.tongue=.6;f.mouth=.5}}
  return p
}
// «Профи»: knees bent, arms out, and Lili and the cats on their hind legs like people.
function upright(h,p,f,b,near,push,c){
  f.squash=.32+.10*sin(c*5)+.3*push;p.tilt=.02;
  if(h==='girl'){f.seat=0;p.h=.42;f.hy=-.40;arms(f,1,.46,.92+.26*b,.04);f.ly=.92-.26*b+.06*sin(c*15)*near;f.flat=1;f.lean=.16+.2*push}
  else{f.sit=0;p.flop=0;f.rear=1;f.hands=1;f.hh=(h==='dog'?.62:.40)+.08*sin(c*12)*near;f.hd=.20+.12*push;f.neck=.3;f.shut=0}
}
// On the bottom or on the belly, `k` 0…1 how far down already.
function sitting(h,p,f,k){
  if(h==='girl'){f.seat=k;arms(f,k,.34,.10,-.04)}
  else if(h==='dog'){f.sit=k;f.hands=k;f.hh=.46;f.hd=.32;p.tilt=-.22*k}
  else{p.flop=k;f.neck=.25*k}
}
