import {clamp,turn} from '../../navigation.js';
import {props} from '../layout.js';
import {go,line,bump,hold,mix,smooth} from '../sled-films.js';
import {hands,climb as rungs} from '../poses.js';
import * as S from './swing-films.js';
import {flight as fly,flying} from './spin-films.js';
import {isCat} from './spin-kit.js';

// The red monkey bars: where the rungs are and how each of the four looks on them. The girl climbs the
// ladder at the east end from inside, turns round and goes west hand over hand. A cat runs up a post and
// walks on top. Lili stays below and leaps for a shoe. Rules are in climb.js. No page and no three in here.
const {PI,sin,cos,max,min,abs,atan2}=Math;
const base=props.find(p=>p.kind==='ladder');
// `y` the bars overhead, eight of them from `x0` on (seen from the middle), `gap` apart. `step`: from rung
// to rung of the ladder. `half` across.
export const rig={x:base.x,z:base.z,y:2.12,top:2.15,x0:.91,gap:.26,bars:8,step:.32,half:.55,end:1.12,w:base.w,d:base.d};
// She hangs between two bars: seven such places, 0 at the ladder, `last` at the far end.
// She hangs by both hands from one bar: seven such places, 0 the second bar from the ladder, `last` at the far end. The
// first bar is too near the ladder to swing there.
export const last=rig.bars-2;
export const barX=n=>rig.x+rig.x0-n*rig.gap,hangX=n=>barX(n+1);
// So high are her feet when her hands reach the bars.
export const WAY=.64,ladderX=rig.x+rig.end-.27;
export const HOP=.45,TURN=.62,SLIP=2.0,FLIP=.72,POST=.85,SCRAMBLE=1.5,LEAP=.62,ROUND=.66,HELD=1.7,POUT=2.3;
export const doorsOf=h=>h==='girl'?[{x:ladderX,z:rig.z+1.0},{x:ladderX,z:rig.z-1.0}]:[1,-1].reduce((l,a)=>l.concat([1,-1].map(b=>({x:rig.x+a*(rig.end+.42),z:rig.z+b*.5,a,b}))),[]);

// ---- The swing. `q.u` 0…1 is the place in it: 0 at the very back, .5 in front. `q.a`: 1 towards the far end, -1 home
// again. `flow`: how well it goes, that makes it wide and quick. `n`: how many bars in this go.
const {exp,pow,asin}=Math,tau=2*PI;
export const reach=1.25;
export const rhythm=f=>.62+.98*exp(-f/16),breadth=f=>clamp(.50+.30*(1-exp(-f/6)),.42,.80);
// So many seconds her free hand is at the next bar: a little less with every bar, without an end.
export const span=n=>.82*pow(.964,n);
// Over the ladder she cannot swing.
const room=pos=>asin(clamp((rig.x+1.0-hangX(pos))/reach,.1,1));
export const lean=q=>{const c=-cos(tau*q.u);return c*((c>0)===(q.a>0)?q.A:min(q.A,room(q.pos)))};
const W={from:0,to:0};
export function open(q){const w=span(q.n)/q.T;W.from=.5-.54*w;W.to=.5+.46*w;return W}
// Can she catch it now? The rule and the eye ask the same. One bar for every swing (`had`): what is left of the swing after a
// catch would be a light that goes out before a child can answer it. `CALM`: so long she only holds on.
export const CALM=.10,free=q=>q.stage==='hang'&&q.mv>=q.step&&!q.skip;
export const near=q=>{const w=open(q);return free(q)&&!q.had&&!(q.since<CALM)&&q.u>=w.from&&q.u<=w.to};
// At the very end of a big swing even the bar after it.
export const far=q=>near(q)&&q.flow>=4&&abs(q.u-.5)*q.T<.075&&q.pos+2*q.a>=0&&q.pos+2*q.a<=last;
// How far her free hand is on its way to the next bar: 0 on her own, 1 there. There exactly as long as it counts.
export function stretch(q){
  if(!free(q)||q.had||q.since<CALM)return 0;const w=open(q),d=q.u<w.from?(w.from-q.u)*q.T/.34:q.u>w.to?(q.u-w.to)*q.T/.24:0;return max(0,1-d)
}
// Where the shoe on her foot is, along the bars.
export const shoeX=q=>hangX(q.pos)-q.a*reach*sin(lean(q));

// Puts a body so that its own point (x,y,z) lies at (X,Y,Z), turned as `o` says: heading, tilt and bank
// in the order of the stage.
export function pin(o,x,y,z,X,Y,Z){
  const cb=cos(o.bank),sb=sin(o.bank),ct=cos(o.tilt),st=sin(o.tilt),x1=x*cb-y*sb,y1=x*sb+y*cb,y2=y1*ct-z*st,z2=y1*st+z*ct,s=sin(o.h),c=cos(o.h);
  o.x=X-(x1*c+z2*s);o.y=Y-y2;o.z=Z-(-x1*s+z2*c);return o
}
// The other way round: where a place of the yard is for this body.
const P=[0,0,0];
export function inside(o,X,Y,Z){
  const cb=cos(o.bank),sb=sin(o.bank),ct=cos(o.tilt),st=sin(o.tilt),s=sin(o.h),c=cos(o.h),dx=X-o.x,dy=Y-o.y,dz=Z-o.z,x1=dx*c-dz*s,z2=dx*s+dz*c,y1=dy*ct+z2*st;
  P[0]=x1*cb+y1*sb;P[1]=-x1*sb+y1*cb;P[2]=-dy*st+z2*ct;return P
}
const up=1.45,knee=[.33,.05];
// `q` is who is up there: {h,stage,t,way,pos,from,hand,slip,glad,joy,swing,...}, see climb.js.
export function shaped(q,o,time){
  const h=q.h,f=o.f,t=q.t;f.k=1;
  if(h==='girl')girl(q,o,f,t,time);else if(h==='dog')dog(q,o,f,t,time);else cat(q,o,f,t,time);
  return o
}
function ladder(q,o,f,time){
  rungs(f,{way:q.way,gap:rig.step,z:.27});o.x=ladderX;o.z=rig.z;o.y=q.way;o.h=PI/2;
  f.hx=-.30;f.laugh=.35+.2*sin(time*2.4);f.hy=.25*sin(time*1.3);f.squash=.10*q.kick
}
function hand(f,side,p,w){if(side<0){f.right=w;f.rx=p[0];f.ry=p[1];f.rz=p[2]}else{f.left=w;f.lx=p[0];f.ly=p[1];f.lz=p[2]}}
function hanging(q,o,f,time){
  const t0=q.t,a=lean(q),d=q.a,Y=rig.y-.035,e=q.turn<ROUND?smooth(line(q.turn,0,ROUND)):1,h1=-d*PI/2,slip=q.stage==='slip'?hold(q.t,0,SLIP,.10,.22):0,off=q.hand,on=-off;
  f.dangle=1;f.grip=1;
  // Round at the end of the bars, her face to whoever looks on.
  // On the last bars the lens cannot go ahead of her, the post is there: she turns to it a little instead.
  const show=e*clamp(((d>0?q.pos:last-q.pos)-2.4)/2.2,0,1)*(q.stage==='bat'?1-smooth(line(q.back?FLIP-t0:t0,0,FLIP)):1);
  o.h=e<1?-h1*cos(PI*e):h1;o.h+=d*(.75*slip+.50*show*(1-slip));const th=d*a*(1-.6*slip);o.tilt=th*sin(o.h);o.bank=-th*cos(o.h);
  const go1=q.mv<q.step,m=go1?q.mv/q.step:1,big=abs(q.go-q.at)>1,k=go1?smooth(big?line(m,.12,.86):m):1,X=go1?mix(hangX(q.at),hangX(q.go),k):hangX(q.pos),arc=go1?(big?.17:.035)*sin(PI*k):0;
  if(slip){
    // One hand is off: she turns about the other one, legs everywhere, and it tickles.
    const s=on,r=time*13;o.bank+=s*.16*slip*(1+.35*sin(time*4.6));o.tilt+=.22*sin(time*3.7)*slip;const x=.40,y=1.02+.12*sin(time*17);
    // The hand that has missed closes on nothing first.
    const air=1-go(q.t,.18,.42),grab=hold(q.t,0,.42,.03,.2);f.right=f.left=1;f.rx=-.13;f.lx=.13;f.ry=f.ly=up;f.rz=f.lz=0;
    if(off>0){f.left=1-.45*slip;f.lx=mix(f.lx,x,slip);f.ly=mix(mix(f.ly,y,slip),up-.16+.05*sin(time*31),grab*air);f.lz=mix(mix(f.lz,.12,slip),.27,grab*air)}else{f.right=1-.45*slip;f.rx=mix(f.rx,-x,slip);f.ry=mix(mix(f.ry,y,slip),up-.16+.05*sin(time*31),grab*air);f.rz=mix(mix(f.rz,.12,slip),.27,grab*air)}
    f.wide=1-go(q.t,.45,.7);f.mouth=.8*(1-go(q.t,.5,.8));f.laugh=go(q.t,.5,.8);f.hz=-s*.22*slip;f.grip=1-.5*slip;
    f.feet=.75*slip;f.ux=-.10;f.vx=.10;f.uy=.19+.08*sin(r);f.vy=.19-.08*sin(r);f.uz=.19*cos(r);f.vz=-.19*cos(r);f.toe=.4;
    const g=s*.13*slip;pin(o,g,up,0,hangX(q.pos),Y,rig.z-g*sin(o.h));return slip
  }
  pin(o,0,up,0,X,Y+arc,rig.z);const s=sin(o.h),z=side=>rig.z-side*.13*s,t=go1?0:stretch(q),nx=hangX(clamp(q.pos+d,-1,last+1));
  if(go1){
    // The hand that has caught it holds on, the other one comes after.
    const lead=big?go(m,0,.5):1,tail=go(m,big?.2:.15,big?.9:1);
    hand(f,off,inside(o,mix(hangX(q.at),hangX(q.go),lead),Y+(big?.10*sin(PI*lead):0),z(off)),1);hand(f,on,inside(o,mix(hangX(q.at),hangX(q.go),tail),Y-.13*sin(PI*tail),z(on)),1-.4*sin(PI*tail))
  }else{
    hand(f,on,inside(o,X,Y,z(on)),1);const w=e<1?1-.8*sin(PI*e):1;
    hand(f,off,inside(o,mix(X,nx,t),Y-.17*sin(PI*min(1,t*1.04))-.02*t+(t>=1?.012*sin(time*24):0),z(off)),w*(1-.30*t))
  }
  // Her legs swing with her, a little later and a little further: so one sees from afar where she is.
  const big_=min(1,q.A/.6),kick=-cos(tau*(q.u-.055))*big_,apart=.05*sin(time*2.3);f.feet=1-(e<1?.5*sin(PI*e):0);f.ux=-.08;f.vx=.08;f.uz=f.vz=.07+(kick>0?.34:.26)*kick;f.uy=f.vy=.205+(kick>0?.15:.10)*kick*kick;f.uz+=apart;f.vz-=apart;f.toe=.55-.35*kick;
  const rush=sin(tau*q.u)*q.A;
  f.whee=clamp(max(big&&go1?1:0,q.flow>5?.6*abs(rush):0),0,1);f.laugh=max(.30,q.glad>0?1:0,.8*q.kick,big&&go1?1:0)*(1-.5*f.whee);f.wide=.55*t*(1-q.kick)*(q.n<3?1:.5);
  f.hx=-.22-.5*a*.5+.12*t;f.hy=d*(.52-.22*t+.34*show)*(e<1?abs(2*e-1):1);f.puff=.35*line(q.idle,4,7);f.mouth=.25*t;f.squash=-.10*q.kick;return 0
}
const A={x:0,z:0,y:0,h:0,tilt:0,bank:0};
function girl(q,o,f,t,time){
  if(q.stage==='up'){ladder(q,o,f,time);return}
  if(q.stage==='reach'){
    // Hands up to the first bars and round to the yard: hello!
    const w=smooth(line(t,.04,TURN)),e=smooth(line(t,0,.25)),k=sin(PI*w);hands(f,.13,up+.02,.0);f.right=f.left=e;f.right*=1-.75*k;f.dangle=w;f.hip=1-go(w,0,.3);f.hipy=.62;f.feet=1-go(w,0,.25);f.ux=-.09;f.vx=.09;f.uy=f.vy=.01;f.uz=f.vz=.26;
    o.h=PI/2-PI*w;o.x=mix(ladderX,hangX(0),w);o.z=rig.z;o.y=mix(WAY,rig.y-up-.035,w);f.laugh=.8;f.hx=-.25;return
  }
  if(q.stage==='hang'||q.stage==='slip'){hanging(q,o,f,time);return}
  // Upside down. `w` 0…1: from the hands to the knees, backwards when she gets up again.
  const w=q.back?1-line(t,0,FLIP):line(t,0,FLIP),X=barX(Math.round(q.pos)+1);
  hanging(q,o,f,time);A.x=o.x;A.y=o.y;A.z=o.z;const lift=go(w,0,.55),over=go(w,.42,1),down=go(w,.55,1),wave=q.hello<1.5?hold(q.hello,0,1.5,.15,.25):0;
  // She breathes. And never hangs at exactly half a turn: there the model takes her trunk for the wrong way up.
  const dreamy=q.swing+.045+.03*sin(time*1.7);o.tilt=mix(o.tilt,-PI+dreamy,smooth(line(w,.05,.95)));o.bank=0;
  f.dangle=1-lift;f.hip=lift;f.hipy=.62;f.feet=lift;f.ux=-.075;f.vx=.075;f.uy=f.vy=mix(.42,.30,over);f.uz=f.vz=mix(.24,-.22,over);f.toe=.35;
  f.grip=1-over;f.right=f.left=max(1-over,down);const s=.10*sin(time*3)*(1-abs(q.swing));
  f.rx=mix(f.rx,-.20-.05*wave,down);f.lx=mix(f.lx,.20,down);f.ry=mix(f.ry,1.24,down);f.ly=mix(f.ly,1.24,down);f.rz=mix(f.rz,.06+s,down);f.lz=mix(f.lz,.06-s,down);
  if(wave){f.rx=mix(f.rx,-.34-.09*sin(time*12),wave);f.ry=mix(f.ry,1.08,wave);f.rz=mix(f.rz,.16,wave);f.flat=wave}
  f.laugh=max(.55*down,wave,q.glad>0?1:0);f.wide=.7*bump(w,.2,.9)*(q.back?0:1);f.mouth=.5*bump(w,.2,.9);f.hx=-.30*down;f.hy=q.a*(.45+.15*sin(time*1.6))*down*(1-wave*.6);f.puff=.35*down*(1-f.laugh);f.whee=min(1,abs(q.spin||0)*.35)*down;
  const B=Object.assign({},A,{h:o.h,tilt:o.tilt,bank:0});pin(B,0,knee[0],knee[1],X,rig.y+.02,rig.z);const C=Object.assign({},A,{h:o.h,tilt:o.tilt,bank:0});pin(C,0,mix(up,up-.35,lift),.10*lift,hangX(q.pos),rig.y-.035,rig.z);
  const k=go(w,.38,.72);o.x=mix(C.x,B.x,k);o.y=mix(C.y,B.y,k);o.z=rig.z
}
function cat(q,o,f,t,time){
  if(q.stage==='post'){
    // Straight up the post, he does not even think about it.
    const w=line(t,0,POST),s=q.a;o.h=-s*PI/2;o.tilt=-PI/2*(1-go(w,.86,1));o.pace=3.2*(1-go(w,.85,1));o.x=rig.x+s*mix(rig.end+.01,rig.end-.18,go(w,.84,1));o.z=rig.z+q.b*mix(rig.half,.30,go(w,.84,1));o.y=rig.top*smooth(w)+.10*bump(w,.75,1);o.air=true;f.wide=.6;f.droop=.7;f.wag=.4;f.hx=-.2;return
  }
  if(q.stage==='dangle'){
    // Too far over: two paws, ten claws, and two very big eyes, right below the rail and turned to the lens.
    if(q.rail){
      const e=q.t,k=1-(q.saved<9?go(q.saved,0,.42):0),w=.10*sin(time*(4+3*e));o.h=q.rail>0?0:PI;o.bank=w*k;o.tilt=.16*sin(time*3.1)*k;o.x=q.x+.05*sin(time*4)*k;o.z=q.z-q.rail*.09*k;o.y=rig.top-.03-.72*k;f.held=k;f.hands=1;f.hh=.72*k+.1*(1-k);f.hd=.10;f.hw=.075;f.kick=sin(time*(11+9*e))*k;f.wide=1;f.mouth=.55*(1-go(e,.3,.6))+.35*go(e,.8,1.5);f.puff=.95;f.hy=(.28*sin(time*5)-(q.x>rig.x-.3?.30:0))*k;f.hx=.05*k;o.air=true;return
    }
    // His paws went between the bars. Nobody has seen that.
    const e=q.t,k=1-go(e,SCRAMBLE-.35,SCRAMBLE);o.h=q.head;o.bank=.14*sin(time*5)*k;o.x=q.x;o.z=q.z;o.y=rig.y-.56*k;f.held=k;f.hands=1;f.hh=.56*k+.1*(1-k);f.hd=.135;f.hw=.05;f.kick=sin(time*(e<.7?21:15));f.wide=1-go(e,.5,.8);f.mouth=.6*(1-go(e,.3,.6));f.puff=.8*(1-go(e,.6,1));f.shut=.9*bump(e,.7,1.2);o.air=true;return
  }
  // On top, tail up. `wob`: how much he sways.
  if(q.rail){
    // Along the rail. What leans is he himself, all of him, and the tail holds against it.
    const L=q.lean,m=abs(L),s=sin(q.head),b=L*s,shiver=m*m*.05*sin(time*31);o.x=q.x;o.z=q.z;o.y=rig.top;o.h=q.head;o.pace=q.pace;o.bank=(.86*L+shiver)*s;
    f.hz=-.55*b;f.hx=-.10*(1-m);f.hy=-.35*b;f.wide=clamp(m*1.5-.3,0,1);f.puff=clamp(m*1.3-.25,0,.95);f.droop=.6*m;f.mouth=.5*clamp(m*2-1,0,1);f.wag=.35+.5*m;f.squash=.10*m;f.neck=.25*(1-m);f.lash=m;f.shut=q.glad>0&&m<.2?.9:0;
    if(q.bat<.75){const k=hold(q.bat,0,.7,.10,.2);f.bow=.75*k;f.paw=k;f.px=.02;f.py=mix(.16,-.02,go(q.bat,.10,.24))+.08*sin(q.bat*26)*k;f.pz=.31;f.hx=.38*k;f.wag=1;o.pace=0}
    return
  }
  const sway=q.wob*q.wob;o.x=q.x;o.z=q.z;o.y=rig.top;o.h=q.head;o.pace=q.pace;o.bank=.30*sin(time*7.5)*sway;f.wag=.4+.5*(1-sway);f.puff=.8*sway;f.wide=.9*sway;f.hz=.25*sin(time*7.5+.7)*sway;f.squash=.15*sway;f.shut=q.glad>0?.95:0;f.neck=.25*(1-sway);
  if(q.bat<.75){const k=hold(q.bat,0,.7,.10,.2);f.bow=.75*k;f.paw=k;f.px=.02;f.py=mix(.16,-.02,go(q.bat,.10,.24))+.08*sin(q.bat*26)*k;f.pz=.31;f.hx=.38*k;f.wag=1;f.wide=max(f.wide,.6*k);o.pace=0}
  else if(q.look>0){const k=min(1,q.look*3);f.bow=.45*k;f.hx=.45*k;f.wag=.9}
}
function dog(q,o,f,t,time){
  f.wag=1;
  if(q.stage==='leap'){
    // Below her from one side to the other, and snap in the middle.
    const w=line(t,.12,.12+LEAP),s=q.side,wind=bump(t,-.05,.16),a=sin(PI*w);o.h=s>0?PI:0;o.x=q.x+q.dx*sin(PI*min(w,.5));o.z=rig.z+s*1.02*(1-2*w);o.y=.47*a;o.air=w>0&&w<1;o.v=o.air?2.4*cos(PI*w):0;o.tilt=-.42*cos(PI*w)*(w>0&&w<1?1:0);o.pace=w<1?2.2*(1-a):0;
    f.squash=.6*wind+.55*bump(t,LEAP+.08,LEAP+.32);f.neck=.8*a;f.hx=-.55*a;f.mouth=w<.5?.95*go(w,.1,.4):q.got?.28:.2*(1-go(w,.55,.7));f.tongue=.4*a*(1-go(w,.4,.5));f.splat=.35*a;f.wide=q.got?0:go(w,.6,.8)*(1-go(t,1.0,1.3));f.droop=q.got?0:.6*go(t,.75,1)*(1-go(t,1.2,1.4));return
  }
  if(q.stage==='pout'){
    // Three times nothing but air. Down she lies and does not talk to anybody.
    const k=hold(t,0,POUT,.3,.35);o.x=q.x;o.z=q.z;o.h=(q.side>0?PI:0)+.9*k;f.splat=.85*k;f.droop=k;f.wag=0;f.hx=.20*k;f.puff=.8*bump(t,.5,1.0)+.8*bump(t,1.3,1.8);f.shut=.9*(bump(t,.55,.95)+bump(t,1.35,1.75));f.neck=-.2*k;return
  }
  // He waits beside her, up on the hind legs now and then.
  const k=hold(time%2.6,.5,1.7,.25);o.x=q.x;o.z=q.z;o.h=q.side>0?PI:0;f.rear=.9*k;f.hands=.6*k;f.hh=.52+.05*sin(time*11)*k;f.hd=.20;f.hw=.08;f.neck=.5;f.hx=-.42;f.mouth=.35;f.tongue=.6;f.lap=.4*sin(time*13);f.squash=.12*sin(time*7)*(1-k);
  // Her nose and her ears go to and fro with the shoe.
  if(q.eye!==undefined&&q.stage==='snap'){const e=clamp((q.eye-q.x)*(q.side>0?-1:1)*1.6,-.8,.8);f.hy=e;f.hz=-.35*e;f.wide=.35;f.droop=0}
  if(q.stage==='nose'){
    // Nose to nose with somebody who is upside down.
    const r=go(t,.1,.5),l=q.lick<1.2?hold(q.lick,0,1.2,.1):0,j=l>0?bump((q.lick%.6),.04,.52):.35*bump(t%1.9,1.1,1.6);f.rear=r;f.hands=.75*r;f.hh=.50;f.hx=-.30;f.neck=.8*r;const to=q.to<0?-1:1;o.h=-to*PI/2;o.y=.36*j;o.x-=.10*j*to;o.air=j>.05;f.squash=-.15*j;f.tongue=.3+.7*l;f.lap=l*sin(time*15);f.aim=0;f.mouth=.25+.3*l;f.shut=.7*l
  }
}
// From the ground onto the thing: a little leap.
export function hop(q,o){
  const w=line(q.t,.04,HOP),r=q.from,f=o.f,k=go(w,.3,1);o.x=mix(r.x,o.x,w);o.z=mix(r.z,o.z,w);o.y=mix(r.y,o.y,w)+4*(q.h==='girl'?.10:.22)*w*(1-w);o.h=r.h+turn(r.h,o.h)*smooth(line(w,0,.8));o.tilt*=k;o.bank*=k;o.air=w>0&&w<1;
  for(const n of ['right','left','feet','hip','dangle','cling','hands','rear'])f[n]*=k;f.squash=.45*bump(q.t,-.02,.14);return o
}

// ---- Down again. JUMP: on his feet, arms up. THROWN: over the ground and a laugh. The way through the air
// is its own, between the rails and out; from the landing on it is that of the swings. `from`: the shape he
// had up there, `flips`: how often she turns over on the way.
// DOWN: plump on the bottom, what was that, and a laugh.
export const JUMP=S.JUMP,THROWN=S.THROWN,DOWN=S.SLIP;
const mid=h=>h==='girl'?.68:.24;
export function drop(h,kind,n,from,x1,z1,flips=0){
  const F=fly(h,kind,n,{x:from.x,z:from.z},x1,z1,0),rest=kind===DOWN?2.05:F.end-F.T,m=mid(h),ct=cos(from.tilt),st=sin(from.tilt);
  F.cx=from.x+m*st*sin(from.h);F.cz=from.z+m*st*cos(from.h);F.cy=from.y+m*ct;F.h0=from.h;F.tilt0=from.tilt;F.flips=flips;
  F.T=clamp(.30+.26*max(0,F.cy-m),.38,.74);F.end=F.T+rest;F.score=S.score(F).filter(s=>s[1]!=='aaa');F.score.push([.02,kind===JUMP?'whee':'aaa']);return F
}
export function falling(F,o,winter){
  if(F.t>=F.T){flying(F,o,winter);return o}
  const {h,t,T}=F,w=line(t,0,T),f=o.f,girl=h==='girl',m=mid(h),e=smooth(line(w,0,.75)),y=F.cy+(m-F.cy)*w*w+.10*sin(PI*w);
  const full=F.tilt0<-2?-2*PI:0;o.h=F.h0+turn(F.h0,F.dir)*e;o.tilt=mix(F.tilt0,full-2*PI*F.flips,smooth(line(w,0,.96)));
  const x=mix(F.cx,F.gx,smooth(w)),z=mix(F.cz,F.gz,smooth(line(w,.0,1)));o.x=x-m*sin(o.tilt)*sin(o.h);o.z=z-m*sin(o.tilt)*cos(o.h);o.y=max(0,y-m*cos(o.tilt));o.air=true;o.v=-2*w;f.k=1;f.whee=.9;f.wind=.7;f.mouth=.8;f.wide=F.kind===JUMP?.2:1;
  if(girl){f.seat=F.kind===DOWN?smooth(w):.4*sin(PI*w);f.right=f.left=1;f.rx=-.28;f.lx=.28;f.ry=f.ly=.95+.06*sin(t*19);f.rz=f.lz=.06;f.flat=1;f.laugh=F.kind===JUMP?.8:.3}else{f.splat=hold(w,.1,.9,.2);f.puff=isCat(h)?.6:0}
  return o
}
// They look on from the ground.
export function watching(h,o,q,time,by){
  const f=o.f;f.k=1;f.hx=-.38;f.hy=by;f.wide=q&&q.stage==='slip'?.8:0;
  if(h==='girl'){f.laugh=.6*hold(time%5,1,2.6,.3)}else{f.sit=1;f.wag=.8;f.mouth=.3}
  return o
}
export {go,line,bump,hold,mix,smooth,clamp,turn,isCat,atan2};
