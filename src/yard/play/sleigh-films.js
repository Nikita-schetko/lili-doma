import {clamp,turn} from '../../navigation.js';
import {plain} from '../antics.js';
import * as P from '../poses.js';
import {DECK,HALF,TOP,bankOf,inside} from './sleigh-run.js';

// How each of them looks on the sledge, before it and in the snow beside it. No page and no three, a
// test plays it in Node. Rules are in sleigh.js. `o` is where he is in the yard, `o.f` what his face
// and his limbs do, see `plain` in antics.js and docs/poses.md.
const {PI,sin,cos,abs,min,max,hypot,atan2,exp,floor,sign}=Math,tau=2*PI;
export const smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};
export const go=(t,a,b)=>smooth((t-a)/(b-a));
export const line=(t,a,b)=>clamp((t-a)/(b-a),0,1);
export const bump=(t,a,b)=>t<=a||t>=b?0:sin(PI*(t-a)/(b-a));
export const hold=(t,a,b,e=.18,l=e)=>smooth((t-a)/e)*smooth((b-t)/l);
export const mix=(a,b,k)=>a+(b-a)*k;
export const isCat=h=>h==='cat'||h==='red';

const blank={x:0,z:0,y:0,h:0,pace:0,air:false,v:0,tilt:0,bank:0,tumble:0,flop:0,sink:0,white:0,snow:0,dizzy:0,spray:0,impact:0};
export const pose=()=>Object.assign({f:Object.assign({},plain)},blank);
export const fresh=o=>{for(const k in blank)o[k]=blank[k];for(const k in plain)o.f[k]=0;o.f.k=1;return o};

// ---- Who sits where: x to the left, z ahead, y over the ground. Winter hangs on behind, his paws on the
// back rest, Ryzhik is the figurehead between her boots.
export const seats={girl:[0,-.12,0],cat:[0,-.67,.09],red:[0,.42,DECK+.03]};
// A place on the sledge as it lies just now, leaning over one of its runners.
export function place(T,x,z,y,o){
  const b=bankOf(T),a=abs(b),s=b>0?-1:1,c=cos(T.h),n=sin(T.h),p=pitch(T),u=x-0+s*HALF*(1-cos(a))+-y*sin(b);
  o.x=T.x+c*u+n*z;o.z=T.z-n*u+c*z;o.y=T.y+y*cos(a)+HALF*sin(a)-z*sin(p);o.h=T.h;o.bank=b;o.tilt=p;return o
}
export const pitch=T=>T.y>0?clamp(-T.vy*.09,-.22,.24):0;

// ---- On the way
export function ride(run,h,o,t){
  const T=run.team,f=o.f,q=seats[h],v=clamp(hypot(T.ux,T.uz)/TOP,0,1),fast=smooth((v-.45)/.5),b=T.bal,near=smooth((abs(b)-.42)/.4),lean=run.lean||0,i=h==='girl'?0:h==='cat'?1.7:3.1;
  place(T,q[0],q[1],q[2],o);
  const up=T.y>.03?1:0,down=T.jolt||0,joy=.55+.45*sin(t*3.3+i);
  // Off the seat they go when it falls away under them.
  o.y+=.22*T.y+.012*abs(sin(T.run*5.2+i))*fast;f.squash=-.3*up+.5*down;f.whee=fast*(1-near)*(.72+.28*joy);f.wide=max(near,up);
  if(h==='girl'){
    const reins=run.acts.dog&&run.acts.dog.stage==='on'?1:0,pal=run.acts.red&&run.acts.red.stage==='on';
    P.sledge(f,{deck:DECK,reins:reins?.36:.10,lean:-.10-.10*fast+.12*near});
    if(!reins){f.rx=-.24;f.lx=.24;f.ry=f.ly=DECK+.05;f.grip=0}
    if(pal){f.ux=-.17;f.vx=.17}
    // She leans against it with all of her back, the head stays upright and the eyes are big.
    o.bank+=-.34*lean;f.hz=.30*lean+.10*sin(t*2.1);f.hy=.14*sin(t*1.3)*(1-fast)+.10*b;
    f.laugh=max(.35*(1-fast)*max(0,sin(t*.9)),fast*.5*joy*(1-near));f.mouth=max(.8*near,.7*up);f.ry+=.02*sin(T.run*6)*fast;f.ly+=.02*sin(T.run*6+1)*fast;
    // Hands up in the air for a jump.
    if(up){f.rx=-.26;f.lx=.26;f.ry=f.ly=DECK+.62;f.rz=f.lz=.06;f.grip=0;f.flat=1}
  }else if(h==='cat'){
    f.rear=.95;f.hands=1;f.hh=.46;f.hd=.25;f.cling=0;f.droop=.7*fast;f.puff=max(near,.8*up);f.wag=.3;f.neck=.35-.3*near;
    // His hind paws lose their hold in a bend and he flies like a flag.
    o.bank+=-.20*lean+.24*b*near;o.y+=.05*near*abs(sin(t*9));f.hy=.25*sin(t*.8)*(1-fast);f.mouth=max(.7*near,.6*up);f.shut=.8*down
  }else if(h==='red'){
    f.sit=1;f.neck=.55+.2*fast;f.wag=.4;f.puff=.7*max(near,up);o.bank+=-.24*lean;f.hz=.15*lean;f.hy=.35*sin(t*.7)*(1-fast);f.mouth=max(.6*near,.7*up);f.shut=max(.75*fast*(1-near)*(sin(t*1.1)>.2?1:0),.8*down)
  }
  // The throwing arm: back, and forward over the shoulder. A cat bats the ball off with his paw.
  const w=run.balls&&run.balls.arm[h];if(w!==undefined&&w<.5){const k=bump(w,0,.5),q=go(w,.05,.26);if(h==='girl'){f.right=max(f.right,k);f.rx=-.30;f.ry=mix(1.05,.78,q)*k+f.ry*(1-k);f.rz=mix(-.22,.44,q)*k;f.flat=max(f.flat,k);f.grip*=1-k;f.laugh=max(f.laugh,.6*k)}else f.mouth=max(f.mouth,.6*k)}
  // Nobody plays her and she dreams: she waves to somebody over there.
  if(h==='girl'&&run.dreamy&&!(w<.5)){f.right=1;f.rx=-.42;f.ry=1.02;f.rz=.05+.06*sin(t*9);f.flat=1;f.grip=0;f.hy=-.8;f.laugh=.4}
  // The more they lean out, the more one sees it; clinging they duck down.
  if(run.hold&&h==='girl'){f.squash=max(f.squash,.22);f.shut=max(f.shut,.5*near)}
  o.white=run.powder||0;o.snow=.8*(run.powder||0);return o
}
// Lili before it. The more it pulls, the lower her breast.
export function yoke(run,o,t){
  const T=run.team,f=o.f,v=clamp(T.v/TOP,0,1),fast=smooth((v-.45)/.5),near=smooth((abs(T.bal)-.5)/.4),heavy=clamp((T.v<.2?0:1)*(1-.65*fast)+(T.push||0)*.3,0,1);
  f.pull=.92*heavy;f.whee=.85*fast;f.wind=.7*fast;f.tongue=.35+.5*fast;f.lap=.5*sin(t*14)*fast;f.mouth=.3+.4*fast;f.wag=T.v<.2?.9:.5;
  // A look back over the shoulder: is everybody still there?
  const back=T.v<.2?hold(t%7,3.2,5,.3):0;f.hy=.95*back+-.55*near*sign(T.bal||1);f.wide=near;f.hx=-.05*back;
  // The road: no, no. And all four paws against it for «Тпру!».
  if(T.kerb>0){f.hy=.75*sin(t*13);f.wide=1;f.mouth=0}if(T.brake>0&&T.v>.3){f.skid=1;f.pull=0;f.wide=1}
  o.white=run.powder||0;o.snow=.8*(run.powder||0);return o
}

// ---- On and off
export const HOP=.5,OFF=.46,YOKE=.72;
const arms=(f,k,y=.80)=>{f.right=f.left=max(f.right,k);f.rx=-.26;f.lx=.26;f.ry=f.ly=y;f.rz=f.lz=.06;f.flat=k;f.grip*=1-k};
export function hop(run,h,a,o,t){
  ride(run,h,o,t);const f=o.f,w=line(a.t,.10,HOP),k=go(w,.45,1),A=a.from,B={x:o.x,z:o.z,y:o.y,h:o.h};
  for(const n in f)if(n!=='k'&&!/^(hipy|hipz|[uvrl][xyz])$/.test(n))f[n]*=k;
  const to=atan2(B.x-A.x,B.z-A.z);o.x=mix(A.x,B.x,w);o.z=mix(A.z,B.z,w);o.y=mix(A.y,B.y,w)+4*.36*w*(1-w);o.air=w>0&&w<1;o.v=(4*.36*(1-2*w))/(HOP-.1);o.tilt*=k;o.bank*=k;
  const h0=A.h+turn(A.h,to)*go(a.t,0,.16);o.h=h0+turn(h0,B.h)*k;f.squash=.5*bump(a.t,0,.16)-.25*sin(PI*w);f.wide=max(f.wide,1-w);if(h==='girl'&&w>0)arms(f,sin(PI*min(1,w*1.15)),.86);
  return o
}
// Down again beside it, each on his side.
export function down(h,a,o){
  fresh(o);const f=o.f,A=a.from,B=a.to,w=line(a.t,.06,OFF);f.k=1-go(a.t,OFF-.1,OFF+.08);o.x=mix(A.x,B.x,w);o.z=mix(A.z,B.z,w);o.y=mix(A.y,0,w)+4*.34*w*(1-w);o.air=w>0&&w<1;o.v=4*.34*(1-2*w)/OFF;
  o.h=A.h+turn(A.h,atan2(B.x-A.x,B.z-A.z))*go(w,0,.7);if(h==='girl'){f.hip=1-go(w,0,.5);f.hipy=DECK+P.over;arms(f,sin(PI*w),.95);f.laugh=.6*w}else f.wag=1;f.squash=-.2*sin(PI*w);o.impact=w>=1?.2:0;return o
}

// ---- Over it goes. `tip` is where the sledge was (x, z, h), to which side, and which of the jokes. Every
// screen plays all of it from that one word, for everybody.
export const kinds=['roll','spin','dive','angel'],LAST=3.0,ANGEL=3;
// The angel: flat on her back she stays for a while, arms and legs to and fro, and Lili stands and looks.
// For so long the film waits at that place, `tip.wings` runs instead, see tumbled() in sleigh.js.
export const REST=.5,WINGS=1.9,FLAPS=3;
export const flap=w=>.5-.5*cos(w/WINGS*FLAPS*tau);
export const LAND=.46,LICK=[1.42,2.22],BACK=2.28;
// Everything beside the sledge is told from it: `s` metres out into the snow, `f` ahead.
export function beside(tip,s,f,o={x:0,z:0}){const n=sin(tip.h),c=cos(tip.h);o.x=tip.x+c*s*tip.side+n*f;o.z=tip.z-n*s*tip.side+c*f;return o}
// Is there room for it? The snow where she lands, the place for Lili, and a free look at both.
export function plan(tip,nav){
  const free=(p,r)=>inside(p.x,p.z)&&nav.valid(p.x,p.z,r),v=clamp(tip.v/TOP,.5,1),p={x:0,z:0};
  tip.girl=null;
  // She slides on over the snow for the last part of it: there no bush may stand either, unless there is no other way.
  const way0=(p,strict)=>!strict||[.55,.7,.85].every(k=>nav.valid(mix(tip.x,p.x,k),mix(tip.z,p.z,k),.2));
  for(const strict of [true,false]){
    if(!tip.girl)for(const [s,f] of [[2.05,1.15*v],[1.75,.8*v],[1.5,.2],[1.3,1.2*v],[1.15,0],[1.1,-.6],[.95,.9],[.85,-1.2]]){beside(tip,s,f,p);if(free(p,.30)&&way0(p,strict)){tip.girl={x:p.x,z:p.z};break}}
    // Between a wall and a bench: the nearest free place, on either side.
    for(let d=.7;!tip.girl&&d<3;d+=.35)for(let i=0;i<12&&!tip.girl;i++){beside(tip,cos(i*PI/6)*d,sin(i*PI/6)*d,p);if(free(p,.22)&&way0(p,strict))tip.girl={x:p.x,z:p.z}}
  }
  if(!tip.girl)tip.girl={x:tip.x,z:tip.z};
  // Who looks on stands out in the open, she turns her face there, and Lili comes from the other side.
  const out=tip.h+tip.side*PI/2;let best=out,most=-1;
  for(const k of [.0,.45,-.45,.9,-.9,1.35,-1.35,1.8,-1.8,2.4,-2.4,PI]){
    const a=out-k*tip.side;let d=.4;for(;d<3.6;d+=.3){const x=tip.girl.x+sin(a)*d,z=tip.girl.z+cos(a)*d;if(!nav.valid(x,z,.2))break}
    const n=min(d,3.4)-abs(k)*.28;if(n>most+1e-6){most=n;best=a}
  }
  tip.face=best;const g=tip.girl;tip.hand=1;
  // Beside her, as near as her tongue wants it.
  const front=beside(tip,0,1.9,{x:0,z:0}),way=s=>{const q=stand(tip,s);return hypot(q.x-front.x,q.z-front.z)},first=way(1)<=way(-1)?1:-1;tip.hand=first;
  for(const s of [first,-first]){const q=stand(tip,s);if(free(q,.2)){tip.hand=s;break}}
  tip.lili=stand(tip,tip.hand);
  // The cats fly further, each to a side of his own.
  tip.cat=spot(tip,nav,[[1.35,-.95],[1.1,-1.3],[.9,-1.5],[1.0,-.4]]);tip.red=spot(tip,nav,[[1.5,2.1],[1.2,1.9],[1.0,1.5],[.9,.6]]);
  // Where the sledge comes to rest.
  let far=.9*v;while(far>0){beside(tip,.18,far,p);if(free(p,.27))break;far-=.15}tip.slip=max(0,far);return tip
}
const stand=(tip,s)=>{const g=tip.girl,a=tip.face;return {x:g.x+cos(a)*.50*s+sin(a)*.34,z:g.z-sin(a)*.50*s+cos(a)*.34}};
function spot(tip,nav,list){const p={x:0,z:0};for(const [s,f] of list){beside(tip,s,f,p);if(inside(p.x,p.z)&&nav.valid(p.x,p.z,.22)&&hypot(p.x-tip.girl.x,p.z-tip.girl.z)>.6)return {x:p.x,z:p.z}}beside(tip,.75,-1,p);return {x:p.x,z:p.z}}

// The sledge itself: over on its side, on for a bit, and Lili pulls it up again.
export function wreck(tip,T){
  const e=tip.t,w=1-(1-line(e,0,.7))*(1-line(e,0,.7)),p=beside(tip,.18*go(e,0,.4),tip.slip*w);T.x=p.x;T.z=p.z;T.h=tip.h+.35*tip.side*go(e,0,.6);
  // `over` 0…1.45: how far it has gone round, in radians. A moment before it stands it stops to think.
  const up=e-1.98;tip.over=-tip.side*(up<0?mix(tip.lean,1.42,go(e,0,.26))+.10*exp(-7*max(0,e-.26))*sin(22*max(0,e-.26)):1.42*(1-go(up,0,.24))+.12*exp(-7*max(0,up-.24))*sin(20*max(0,up-.24)));return tip.over
}
const seated=(f,k=1)=>{f.seat=k};
export function tipped(run,h,o,t){
  fresh(o);const tip=run.tip,e=tip.t,f=o.f,A=tip.from[h]||tip.girl,kind=kinds[tip.kind],back=e-BACK;
  if(h==='dog'){lili(run,o,e,A);return o}
  const C=h==='girl'?tip.girl:tip[h],i=h==='girl'?0:h==='cat'?.05:.11,fly=line(e,i,LAND+i),out=tip.h+tip.side*PI/2;
  if(back>0&&back<BACKHOP){
    // On again, all of them, as if nothing had been.
    const w=line(back,.06+i,.06+i+.5),T=run.team;ride(run,h,o,t);const B={x:o.x,z:o.z,y:o.y},k=go(w,.4,1),h0=h==='girl'?tip.face:out;for(const n in f)if(n!=='k'&&!/^(hipy|hipz|[uvrl][xyz])$/.test(n))f[n]*=k;
    o.x=mix(C.x,B.x,w);o.z=mix(C.z,B.z,w);o.y=mix(0,B.y,w)+4*.42*w*(1-w);o.air=w>0&&w<1;o.tilt*=k;o.bank*=k;o.h=h0+turn(h0,atan2(B.x-C.x,B.z-C.z))*go(back,0,.2);o.h+=turn(o.h,T.h)*k;f.squash=.4*bump(back,i,.2+i)-.2*sin(PI*w);
    if(h==='girl'){f.seat=1-go(back,0,.18);f.laugh=.8;arms(f,sin(PI*w),.9)}else f.wag=1;o.white=o.snow=0;return o
  }
  if(h==='girl'){
    // Through the air with everything spread out, a turn on the snow, and there she sits.
    const slide1=kind==='spin'?1-(1-line(e,LAND,1.25))*(1-line(e,LAND,1.25)):kind==='roll'?1-(1-line(e,LAND,1.02))*(1-line(e,LAND,1.02)):1,far=kind==='dive'||kind==='angel'?1:.62,k=mix(far*fly,1,slide1*(fly>=1?1:0));
    const rise=kind==='dive'?.62:.46;o.x=mix(A.x,C.x,k);o.z=mix(A.z,C.z,k);o.air=fly>0&&fly<1;o.y=max(0,DECK*(1-fly))+4*rise*fly*(1-fly);o.v=4*rise*(1-2*fly)/LAND;
    f.hip=1-go(e,0,.12);f.hipy=mix(DECK+P.over,.12,go(e,0,.12));seated(f,go(e,.02,.14));f.wide=1-go(e,1.6,1.75);f.mouth=.95*(1-go(e,.9,1.2));arms(f,hold(e,.02,kind==='spin'?1.3:.95,.1,.2),kind==='spin'?.62:.84);
    const white=go(e,LAND+.02,LAND+.25);o.white=.95*white;o.snow=.8*white;
    if(kind==='roll'){
      // Over and over like a ball, one can count it.
      o.h=tip.h+turn(tip.h,out)*go(e,0,.2);o.tumble=2*smooth(line(e,.08,1.0));o.h+=turn(o.h,tip.face)*go(e,.96,1.2);f.squash=.45*bump(e,.98,1.2);f.shut=hold(e,.5,1.24,.08);f.brush=0
    }else if(kind==='spin'){
      const q=line(e,.1,1.35),n=1-pow2(1-q);o.h=tip.h+(turn(tip.h,tip.face)+tip.side*tau*2)*n;f.hz=.25*(1-n)*tip.side;o.dizzy=hold(e,1.05,2.05,.15);f.hx=.10*sin(e*7)*o.dizzy;f.hz+=.16*sin(e*6)*o.dizzy;f.laugh=.5*hold(e,.6,1.3,.2);f.squash=.4*bump(e,LAND,LAND+.25);o.white*=.6
    }else if(kind==='angel'){
      // Flop, on her back, her boots to whoever looks on.
      const lies=go(e,.14,LAND),up=go(e,.60,.92),u=lies*(1-up),s=flap(tip.wings||0),b=.30+1.75*s;
      o.h=tip.h+turn(tip.h,tip.face)*go(e,0,.3);o.tilt=-1.5*u;o.sink=-.12*u;o.x+=sin(tip.face)*.56*u*(fly>=1?1:fly);o.z+=cos(tip.face)*.56*u*(fly>=1?1:fly);
      f.seat=up;if(u>.02){f.hip=u;f.hipy=.66;f.feet=u;f.ux=-.06-.17*s;f.vx=.06+.17*s;f.uy=f.vy=.03;f.uz=f.vz=.045;f.right=f.left=u;f.flat=u;f.rx=-.10-.33*sin(b);f.lx=.10+.33*sin(b);f.ry=f.ly=.92-.33*cos(b);f.rz=f.lz=-.02}
      f.mouth=.9*(1-go(e,.2,.46));f.wide=1-lies;f.laugh=.95*lies;f.shut=.55*u*s;f.squash=.35*bump(e,LAND-.04,LAND+.16)
    }else{
      // Head first. Two boots look out of the snow and kick.
      const in1=go(e,.10,LAND),out1=go(e,1.12,1.34),u=in1*(1-out1);o.h=tip.h+turn(tip.h,out)*go(e,0,.2);o.h+=turn(o.h,tip.face)*go(e,1.16,1.36);o.tumble=.5*in1+.5*out1;o.sink=mix(0,.24,go(e,LAND-.1,LAND+.04))*(1-out1);
      if(u>.5){f.seat=0;f.hip=1;f.hipy=.62;f.feet=1;f.ux=-.07;f.vx=.07;f.uy=f.vy=.09;f.uz=.02+.21*sin(e*17);f.vz=.02+.21*sin(e*17+PI);f.toe=.4}f.squash=-.4*bump(e,1.12,1.36)+.4*bump(e,1.34,1.55);f.shut=1-go(e,1.36,1.5)
    }
    // Snow up to the eyes. Then she laughs so that it falls off her, and Lili helps with the rest.
    const lick=hold(e,LICK[0],LICK[1],.12);f.laugh=max(f.laugh,go(e,1.42,1.62));f.hx+=-.08-.05*lick;f.hz+=-.20*lick*tip.hand;f.hy=.35*hold(e,1.2,1.45,.1)*tip.hand;f.shut=max(f.shut,.8*lick);f.cheek=0;
    const off=1-go(e,1.55,2.15);o.white*=off;o.snow*=off;return o
  }
  // A cat: once round and down on four paws, of course. Only nobody is to see how much snow he has got.
  o.x=mix(A.x,C.x,fly);o.z=mix(A.z,C.z,fly);o.y=mix(A.y||0,0,fly)+4*.62*fly*(1-fly);o.air=fly>0&&fly<1;o.v=4*.62*(1-2*fly)/LAND;o.tumble=smooth(fly);o.h=tip.h+turn(tip.h,out)*go(e,0,.3);o.impact=bump(e,LAND+i,LAND+i+.25)*.235;
  const g=tip.girl,look=run.acts.girl?atan2(g.x-C.x,g.z-C.z):tip.face;o.h+=turn(o.h,look)*go(e,1.55,1.8);f.puff=1-go(e,.9,1.2);f.wide=1-go(e,.8,1);f.mouth=.8*(1-fly);f.squash=.5*bump(e,LAND+i,LAND+i+.25);
  o.white=.9*go(e,LAND+i,LAND+i+.15);o.snow=.7*o.white;const s=e-.95-i;
  if(s>0){f.twist=line(s,0,.62);o.spray=line(s,0,.62);const left=1-go(s,.15,.5);o.white*=left;o.snow*=left;if(s>=.62){f.twist=0;o.spray=0}}
  // Then he looks the other way. Me? I meant to do that.
  f.sit=go(e,1.7,1.85);f.hy=-.8*hold(e,1.85,2.25,.1)*(h==='cat'?1:-1);f.hx=-.15*f.sit;f.shut=.9*hold(e,1.9,2.2,.08);return o
}
const pow2=x=>x*x,BACKHOP=LAST-BACK+.01;
// She stops with all four paws, looks round, oh dear! and comes running. A lick over the whole face.
function lili(run,o,e,A){
  const tip=run.tip,f=o.f,g=run.acts.girl&&tip.girl,S=g?tip.lili:A,to=atan2(S.x-A.x,S.z-A.z),d=hypot(S.x-A.x,S.z-A.z),n=sin(tip.h),c=cos(tip.h),slip1=.35*(1-pow2(1-line(e,0,.35)));
  const a={x:A.x+n*slip1*(A.slip||0),z:A.z+c*slip1*(A.slip||0)},T=run.team,front={x:T.x+sin(T.h)*1.92,z:T.z+cos(T.h)*1.92};
  const w=smooth(line(e,.52,LICK[0]-.04)),back=line(e,BACK+.04,LAST-.03),k=smooth(back);
  f.skid=hold(e,.0,.34,.08);f.wide=hold(e,.05,1.3,.1);f.mouth=.5;f.hy=g?.9*tip.side*hold(e,.2,.56,.1):.9*tip.side*hold(e,.3,1.9,.2);
  o.h=A.h;if(g&&d>.05){o.h=A.h+turn(A.h,to)*go(e,.36,.56);const face=atan2(tip.girl.x-S.x,tip.girl.z-S.z);o.h+=turn(o.h,face)*go(e,LICK[0]-.2,LICK[0])}
  const bx=mix(a.x,S.x,w),bz=mix(a.z,S.z,w);o.x=mix(bx,front.x,k);o.z=mix(bz,front.z,k);if(!g){o.x=mix(a.x,front.x,k);o.z=mix(a.z,front.z,k)}
  const way=atan2(front.x-bx,front.z-bz);if(back>0){o.h+=turn(o.h,way)*go(back,0,.25)*(hypot(front.x-bx,front.z-bz)>.3?1:0);o.h+=turn(o.h,T.h)*go(back,.6,1)}
  o.pace=(g?d*bump(e,.52,LICK[0]-.04)*1.9:0)+3.2*bump(back,.05,.95);
  if(g){
    const l=hold(e,LICK[0],LICK[1],.10,.08),x=tip.girl.x-o.x,z=tip.girl.z-o.z,cs=cos(o.h),sn=sin(o.h),s=tip.hand,ca=cos(tip.face),sa=sin(tip.face),hx=x+ca*.055*s+sa*.10,hz=z-sa*.055*s+ca*.10;
    if(l>0){f.aim=l;f.ax=cs*hx-sn*hz;f.az=sn*hx+cs*hz;f.ay=CHEEK+.05*sin((e-LICK[0])*11)}f.tongue=l;f.lap=.8*sin((e-LICK[0])*22);f.shut=.7*l;f.wag=go(e,1.2,1.4);f.mouth=max(.5*(1-l),.35*l)
  }else f.wag=go(e,1.6,1.8);
}
// How high her cheek is when she sits in the snow.
export const CHEEK=.60;
// What one hears of it: [when, what, who].
export function score(run){
  const tip=run.tip,out=[[0,'over'],[.04,'yell','girl'],[LAND,'flump','girl']],kind=kinds[tip.kind];
  if(kind==='roll')out.push([.74,'soft','girl'],[1.0,'soft','girl']);else if(kind==='spin')out.push([.6,'glide','girl'],[1.1,'dizzy','girl']);else if(kind==='angel')out.push([.7,'pop','girl']);else out.push([.62,'kick','girl'],[.86,'kick','girl'],[1.14,'pop','girl']);
  out.push([.3,'yip','dog'],[LICK[0]+.06,'lick','dog'],[LICK[0]+.36,'lick','dog'],[1.46,'laugh','girl'],[LICK[0]+.62,'love','girl'],[1.99,'up'],[BACK+.55,'sit','girl']);
  for(const h of ['cat','red'])out.push([LAND+.06,'plop',h],[1.0,'shake',h],[1.62,'laugh',h],[BACK+.6,'sit',h]);
  return out.filter(q=>!q[2]||run.acts[q[2]]).sort((a,b)=>a[0]-b[0])
}
