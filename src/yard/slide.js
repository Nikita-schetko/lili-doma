import {floorY} from './layout.js';
import {clamp,turn} from '../navigation.js';
import {resetJump} from '../leap.js';
import {plain} from './antics.js';

// «Вжух!»: a cat climbs onto the bicycle shed, wiggles on the ridge and slides down into a
// drift, in summer into a heap of hay. Only a hole in the shape of a cat is left, and then
// one of six surprises comes out of it. No polygons and no sounds in here, a test plays it
// in Node; what one sees and hears is in slide-parts.js.
//
// Every way is a little film: at() says where he is and how he looks after t seconds. The
// player of the cat moves the body along it, every other screen starts the same film from
// one message and only bends the pose over the body that comes by itself, see crew.js.
const {PI,sin,cos,abs,min,max,hypot,atan2,sqrt,pow,round,floor}=Math;
const gap=(a,b)=>hypot(a.x-b.x,a.z-b.z);
const smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};
const go=(t,a,b)=>smooth((t-a)/(b-a));
const line=(t,a,b)=>clamp((t-a)/(b-a),0,1);
const bump=(t,a,b)=>t<=a||t>=b?0:sin(PI*(t-a)/(b-a));
const hold=(t,a,b,e=.18,l=e)=>smooth((t-a)/e)*smooth((b-t)/l);
const mix=(a,b,k)=>a+(b-a)*k;

// ---- The place. Numbers of the shed as in furniture.js, its roof wears a coat of snow of its
// own in winter (slide-parts.js), and the paws stand on that.
export const shed={x:-9.4,eave:-8.2,z0:9.2,z1:12.6,reach:1.18};
export const drift={x:-6.95,z:10.12,rx:1.28,rz:1.02,h:.76};
export function roofY(x,winter){
  const v=clamp(abs(x-shed.x)/shed.reach,0,1);
  // A rounded blanket of snow, or tin with a pipe along the ridge.
  return winter?2.69-.64*(sqrt(v*v+.035)-.187)-.05*pow(v,6):2.655-.553*v*shed.reach+.02*(1-smooth(v*7))
}
export const slope=(x,winter)=>Math.atan2(roofY(x-.06,winter)-roofY(x+.06,winter),.12);
// How far out of the middle of the drift a point is: 0 in the middle, 1 on its edge.
export function rim(x,z){
  const u=(x-drift.x)/drift.rx,v=(z-drift.z)/drift.rz,a=atan2(v,u);
  return hypot(u,v)/(1+.05*sin(3*a+1)+.035*sin(5*a+2.3))
}
export function heap(x,z){
  const r=rim(x,z);
  // Not an egg: the wind has left a shoulder on one side and a dip on the other.
  return r>=1?0:drift.h*pow(1-pow(r,2.3),1.3)*(1+.07*sin(x*3.4+2.1+z*1.3)+.06*sin(z*4.1-x*2.2))
}

// ---- The moments of the climb, in seconds, and of the way down.
const stand={x:-7.95,z:8.3},seat={x:-8.64,z:8.5};
// `hands` is how far the edge of the roof is over his feet while he hangs.
const hands=.5,grip=-8.06;
export const moves={seat:.46,off:.62,edge:1.04,up:.42,run:.42,turn:.34};
export const cards=['tail','back','ball','snow','lili','catch'];
// Slide and flight together, and how long each surprise takes after he has gone in.
const glide=.6;
export const lasts={tail:3.5,back:3.55,ball:4.1,snow:4.15,lili:5.5,catch:4.6};
const out={x:-6.95,z:8.72};
// Where he comes out: the first of these where nobody stands. The place in the list goes over the network.
export const exits=[out,{x:-7.72,z:8.72},{x:-6.25,z:8.42},{x:-6.95,z:7.98},{x:-6.05,z:9.08}];
const none=[];

// ---- The films. `a` is one of them: {hero,kind,t,...}, `o` gets the pose, `o.f` what face and
// limbs act (the words of `plain` in antics.js).
const blank={x:0,y:0,z:0,heading:0,pace:0,air:false,v:0,windup:0,impact:0,floor:floorY,flop:0,creep:0,wiggle:0,perk:0,tilt:0,bank:0,tumble:0,cradle:0};
const fresh=o=>{for(const k in blank)o[k]=blank[k];for(const k in plain)o.f[k]=0;o.f.k=1;return o};
// From p to q in a curve that rises `h` over the straight line.
function hop(o,t,time,x0,y0,z0,x1,y1,z1,h){
  const u=clamp(t/time,0,1);
  o.x=mix(x0,x1,u);o.z=mix(z0,z1,u);o.y=mix(y0,y1,u)+4*h*u*(1-u);o.v=(y1-y0+4*h*(1-2*u))/time;o.air=u>0&&u<1
}
function climb(a,t,o,winter){
  const f=o.f,m=moves,z=a.z,seatY=.5+(winter?.07:0),edge=roofY(shed.eave,winter),hang=edge+.02-hands;
  const t3=m.edge+a.hang,t4=t3+m.up,t5=t4+m.run,t6=t5+m.turn;
  if(t<m.seat){
    // Onto the bench. Who already stands there begins later, see begin().
    const h=atan2(seat.x-a.x0,seat.z-a.z0);o.heading=a.h0+turn(a.h0,h)*go(t,0,.12);
    if(t<.12){o.x=a.x0;o.y=floorY;o.z=a.z0;o.windup=.196*(1-t/.12)+.001}
    else hop(o,t-.12,m.seat-.12,a.x0,floorY,a.z0,seat.x,seatY,seat.z,.26);
    f.k=0;return
  }
  if(t<m.off){
    const u=line(t,m.seat,m.off);o.x=seat.x;o.y=seatY;o.z=seat.z;
    o.heading=mix(atan2(seat.x-a.x0,seat.z-a.z0),.62,go(u,0,1));o.windup=.196*(1-u)+.001;
    // Up there he wants to go.
    f.k=go(u,0,.5);f.hx=-.45;f.wide=.6;return
  }
  if(t<m.edge){
    // Up, stretched out, and only the forepaws arrive.
    const u=line(t,m.off,m.edge),s=smooth(u);
    hop(o,t-m.off,m.edge-m.off,seat.x,seatY,seat.z,grip,hang,z,.2);
    // First out from under the eave, then along it.
    o.x=mix(seat.x,grip,1-pow(1-u,2.1))+.13*sin(PI*u);o.z=mix(seat.z,z,pow(u,1.35));
    o.heading=.62+turn(.62,-PI/2)*go(u,.15,.95);f.k=go(u,.1,.6);
    f.held=go(u,.35,1);f.hands=go(u,.3,.9);f.hh=hands*mix(.8,1,s);f.hd=mix(.3,.13,s);f.wide=1;f.hx=-.3*(1-s);return
  }
  if(t<t3){
    // Hanging. The hind legs look for something to stand on, and he looks down over his shoulder.
    const u=t-m.edge,w=t3-t,swing=Math.exp(-u*2.2)*sin(u*9);
    o.x=grip;o.y=hang-.035*Math.exp(-u*7)*cos(u*17);o.z=z;o.heading=-PI/2;o.bank=.16*swing;
    f.held=f.hands=1;f.hh=hands;f.hd=.13;f.kick=max(-1,min(1,1.25*sin(u*17)))*go(u,.12,.3);f.wide=1;f.droop=.35*go(u,.2,.4);
    f.hy=-1.05*hold(u,.16,a.hang-.02,.14,.16);f.hx=.2*hold(u,.16,a.hang-.02,.14,.16);f.squash=.25*go(.14-w,0,.14)*-1;return
  }
  if(t<t4){
    // Over the edge: chest first, then one hind leg, then the rest of him.
    const u=line(t,t3,t4),s=smooth(u),x=mix(grip,-8.52,go(u,.25,1));
    o.x=x;o.z=z;o.heading=-PI/2;o.y=mix(hang,roofY(-8.52,winter),go(u,0,.85));o.tilt=-mix(0,slope(-8.5,winter),go(u,.3,1));o.bank=.12*sin(u*PI*2);
    f.held=1-go(u,.25,.75);f.hands=1-go(u,.55,.95);f.hh=hands*mix(1,.02,go(u,0,.9));f.hd=mix(.13,.26,go(u,.1,.7));f.kick=max(-1,min(1,1.3*sin(t*24)*(1-u)));f.shut=.5*bump(u,0,.8);f.squash=.3*bump(u,.1,.7);f.wide=.5*u;
    o.pace=1.5*go(u,.5,1);o.floor=o.y;return
  }
  if(t<t5){
    const u=line(t,t4,t5),e=mix(u,smooth(u),.4);
    o.x=mix(-8.52,a.top,e);o.z=z+.03*sin(u*9)*(1-u);o.y=o.floor=roofY(o.x,winter);o.heading=-PI/2;o.tilt=-slope(o.x,winter)*(1-go(u,.72,1));o.pace=2.1*(1-go(u,.75,1));
    f.k=1-.7*go(u,0,.2);f.wide=.6;return
  }
  // Round, and down on his haunches: he has a yard at his feet.
  const u=line(t,t5,t6);
  o.x=a.top;o.z=z;o.y=o.floor=roofY(a.top,winter);o.heading=-PI/2+PI*1.11*smooth(u);o.pace=.9*bump(u,0,.9);
  f.sit=go(u,.55,1);f.hx=.3*go(u,.3,1);f.wide=1;f.k=go(u,0,.4)
}
export const climbing=a=>moves.edge+a.hang+moves.up+moves.run+moves.turn;

// On the ridge. `a.crouch` 0…1 is how far he has gone down to jump, `a.walk` how fast he goes along.
function top(a,t,o,winter){
  const f=o.f,c=a.crouch,w=a.walk,look=a.look;
  o.x=a.top;o.z=a.z;o.y=o.floor=roofY(a.top,winter)-.012*c;o.heading=a.h;o.pace=w;
  o.creep=c;o.wiggle=c*(.8+.35*a.charge)*a.shake;o.perk=.4*c;o.tilt=.10*c;
  // On a ridge one puts the paws one before the other, and the tail holds the balance.
  o.bank=.05*sin(t*3.1)*min(1,w);
  const s=go(c+min(1,w*2),1,0);f.k=s;f.sit=s;
  f.hy=look.y*s;f.hx=look.x*s;f.wide=look.wide*s;f.mouth=look.open*s;f.shut=look.shut*s;f.hz=look.z*s;f.wag=.25*s;f.neck=.25*s
}

// Down the roof and through the air, up to the moment he goes in.
const land=a=>heap(a.x1,a.z1);
export const flightOf=a=>a.card===5?.6:.52+.05*a.charge;
export const entry=a=>a.leap?.92+.04*a.charge:glide+flightOf(a);
function whoosh(a,t,o,winter){
  const f=o.f,card=cards[a.card],T=entry(a),deep=card==='tail'?land(a)+.04:card==='catch'?hugY:land(a)-.12;
  o.heading=PI/2;o.air=true;
  if(a.leap){
    // From the ridge right over the eave: one somersault on the way.
    const u=t/T;hop(o,t,T,a.top,roofY(a.top,winter),a.z,a.x1-(card==='tail'?.24:0),deep,a.z1,.72+.05*a.charge);
    o.tumble=smooth(line(u,.08,.86));f.k=.6;f.wide=1;f.mouth=.6;f.squash=.35*bump(u,.0,.5);o.flop=go(u,.7,1);o.floor=o.y;
    // He comes down the way the surprise begins.
    const end=smooth(line(u,.72,1));if(card==='tail'){o.tilt=dive*end;o.flop=0}else if(card==='back')f.back=end;else if(card==='ball')curl(f,end);return
  }
  const Tf=T-glide,far=shed.eave-a.top;
  if(t<glide){
    // A push with the hind legs, then only the slope.
    const v0=.75,x=v0*t+(far-v0*glide)*(t/glide)*(t/glide);
    o.x=a.top+x;o.y=roofY(o.x,winter)+.07*bump(t,0,.17);o.z=a.z+(a.z1-a.z)*.15*(t/glide);o.floor=o.y;o.air=false;
    o.tilt=slope(o.x,winter)*go(t,0,.16);o.v=0;o.bank=.07*sin(t*23)
  }else{
    const s=t-glide,y0=roofY(shed.eave,winter),g=10,vy=(deep-y0+.5*g*Tf*Tf)/Tf;
    // A breath of slow motion right over the edge.
    const u=s/Tf;o.x=mix(shed.eave,a.x1,u);o.z=mix(a.z+(a.z1-a.z)*.15,a.z1,u);o.y=y0+vy*s-.5*g*s*s;o.v=vy-g*s;
    o.tilt=mix(slope(shed.eave,winter),.12,go(u,0,.6));o.floor=o.y;o.bank=.07*sin(t*23)*(1-u)
  }
  const w=t/T,gone=line(t,glide,T);
  if(card==='tail'){o.flop=go(t,.04,.2)*(1-gone);f.k=go(t,.02,.2);f.wide=1;f.mouth=.5*gone;o.tilt=mix(o.tilt,dive,smooth(gone));o.x-=.24*smooth(gone)}
  else if(card==='back'){
    // The push was too strong: he rolls over and goes down on his back.
    const b=go(t,.05,.3);f.back=b;f.k=1;f.kick=sin(t*26);f.wide=1;f.mouth=.55;f.hy=.35*sin(t*9)-.3;o.y+=.05*bump(t,.04,.32);o.tilt*=1-.15*b;o.bank=.12*sin(t*15)
  }else if(card==='ball'){
    // Head over heels, and at every turn more of the roof stays with him.
    o.tumble=2*pow(w,1.15);curl(f,1);f.k=go(t,0,.12);o.y+=.05*sin(PI*w);o.bank=0
  }else if(card==='catch'){
    o.flop=go(t,.04,.2)*(1-.8*gone);f.k=go(gone,0,.4);f.wide=1;f.mouth=.6*gone;f.wag=gone;o.tilt=mix(o.tilt,-.5,smooth(gone));f.rear=.5*go(gone,.3,1);f.hands=go(gone,.4,1);f.hh=.55;f.hd=.34
  }else{o.flop=go(t,.04,.2);f.k=0;o.perk=1}
}
// Nose down, nearly upright.
const dive=1.42;
const curl=(f,k)=>{f.sit=.85*k;f.hx=.75*k;f.neck=-.8*k;f.droop=.7*k;f.squash=-.25*k;f.shut=k};
const hugY=.472,hugFar=.262;

// Out of the hole at (x,z): the ears, a look to both sides, then the face. e from 0 to about .8.
function peep(o,e,x,z){
  const f=o.f,h=heap(x,z);
  o.x=x;o.z=z;o.heading=PI;o.floor=o.y;
  o.y=h-.66+.13*go(e,0,.16)+.02*bump(e,.12,.26)+.25*go(e,.52,.68);
  f.k=1;f.sit=1;f.hz=.14*hold(e,.18,.48,.05,.05)*(e<.33?1:-1);f.hy=.5*hold(e,.2,.36,.06,.06)-.5*hold(e,.36,.52,.06,.06);
  f.wide=e>.5?1:0;f.neck=.7*go(e,.5,.7)
}
// Over the edge of the drift and down in front of it, facing whoever looks on.
function leave(o,e,time,x,z,a,winter){
  const u=clamp(e/time,0,1),h=heap(x,z),y0=h-.28;
  if(e<0){o.x=x;o.z=z;o.y=y0;return}
  hop(o,e,time,x,y0,z,a.ox,floorY,a.oz,.32);o.heading=a.oh+turn(a.oh,PI)*(1-go(u,.2,1));o.f.k=1-go(u,0,.3);if(u>=1){o.air=false;o.impact=.235*(1-go(e,time,time+.23));o.f.k=0}
}
// All that hangs on him flies off, and he looks as if he had meant it like that.
function shake(o,e,time){
  const f=o.f;if(e<=0||e>=time)return;
  f.k=max(f.k,hold(e,0,time,.12,.16));f.twist=e<.8*time?e/(.8*time):0;f.puff=go(e,.75*time,.8*time);f.mouth=.4*go(e,.8*time,.86*time);f.wag=go(e,.78*time,.85*time)
}

// The surprise. e is the time since he went in.
function surprise(a,e,o,winter){
  const f=o.f,card=cards[a.card],h=land(a),x=a.x1,z=a.z1,L=lasts[card];
  o.x=x;o.z=z;o.heading=PI/2;o.floor=floorY;
  if(card==='tail'){
    // Head first: what is left outside does not know yet where up is.
    const pop=2.05,k=go(e,.34,.5)*(1-go(e,pop-.32,pop-.12)),strain=hold(e,pop-.34,pop,.1,.06);
    if(e<pop){
      const tx=x-.24;
      o.tilt=dive+.07*sin(e*23)*k+.12*strain;o.bank=.10*sin(e*11.5)*k;o.x=tx;o.y=h+.04+.05*bump(e,0,.2)-.05*go(e,0,.12)+.03*sin(e*23)*k-.05*strain;
      f.k=1;f.hx=.55;f.neck=-.3;o.pace=2.3*k;f.wag=.5+.5*k;f.squash=-.3*strain;o.floor=o.y;return
    }
    // Pop! Backwards out of it, with half of the drift on his head.
    const s=e-pop,u=line(s,0,.44);
    if(u<1){hop(o,s,.44,x-.24,h+.04,z,a.ox,floorY,a.oz,.55);o.tilt=mix(dive,0,go(u,0,.75));o.heading=PI/2+turn(PI/2,a.oh)*go(u,.3,1);f.k=1;f.wide=1;f.sit=go(u,.6,1);o.flop=.5*bump(u,.1,.8);return}
    o.x=a.ox;o.z=a.oz;o.y=floorY;o.heading=a.oh;f.k=1;const q=s-.44;
    f.sit=1-go(q,.72,.86);f.squash=-.45*bump(q,0,.2);f.wide=1-go(q,.42,.5);f.shut=bump(q,.3,.42);f.hz=.22*go(q,.1,.25)*(1-go(q,.6,.72));f.hy=.25*sin(q*5);f.tongue=.5*bump(q,.45,.75);f.lap=sin((q-.45)*10);
    shake(o,q-.66,L-pop-1.1);return
  }
  if(card==='back'){
    const up=.5,over=1.75;
    if(e<over){
      // Four paws and nothing else, and they are walking.
      const s=go(e,up,up+.24),k=hold(e,up,over-.1,.12);
      o.y=mix(mix(h-.12,-.3,go(e,0,.2)),h-.19+.05*sin(e*13)*k,s)-.36*go(e,over-.14,over);f.k=1;f.back=1;f.kick=sin(e*19);f.wide=1;o.bank=.2*sin(e*9.5)*k;o.tilt=.1*sin(e*7)*k;o.pace=2.2*k;return
    }
    const s=e-over;peep(o,s*1.35,x,z);
    if(s>.42){f.mouth=.7*go(s,.45,.6);f.shut=.9*hold(s,.6,1.0,.1);f.wag=1;f.hz=.16*sin(s*17)*hold(s,.6,1,.1)}
    leave2(a,o,s-1.0,winter);if(s-1.0>.36)shake(o,s-1.36,L-over-1.36);return
  }
  if(card==='ball'){
    const roll=.72,stop=1.5;
    if(e<roll){const n=go(e,.42,roll);o.y=mix(h-.12,-.34,go(e,0,.21))+.64*n;o.heading=PI;curl(f,1);o.tumble=0;return}
    if(e<stop){
      // A snowball with a cat inside rolls out over the edge.
      const u=line(e,roll,stop),s=u*u*(2-u);o.x=mix(x,a.ox,s);o.z=mix(z,a.oz,s);o.y=mix(.3,max(floorY,heap(o.x,o.z)),go(u,0,.5))+.07*bump(u,.55,.85);o.heading=PI;o.tumble=1*mix(u,smooth(u),.5);curl(f,1);return
    }
    const s=e-stop;
    o.x=a.ox;o.z=a.oz;o.y=floorY;o.heading=PI+turn(PI,a.oh)*go(s,0,.4);
    // First nothing at all. Then it blinks.
    const b=go(s,.34,.44),w=go(s,.95,1.1),r=.09*bump(s,0,.2)-.06*bump(s,.2,.36);o.bank=r;
    curl(f,1-b);f.sit=.85+.15*b;f.k=1;f.neck=mix(-.8,-.25,b)+.4*w;f.hx=mix(.75,0,b);f.droop=.7*(1-w);f.wide=b*(1-bump(s,.58,.68))*(1-bump(s,.74,.84));f.shut=(1-b)+.95*max(bump(s,.56,.7),bump(s,.72,.86));f.squash=-.2+.45*bump(s,.95,1.25);
    f.hz=.2*hold(s,1.15,1.6,.1);
    shake(o,s-1.62,L-stop-1.62);if(s>1.62){f.sit=1-go(s,1.62,1.75);f.shut=0;f.droop=0}return
  }
  if(card==='snow'){
    const boom=1.62;
    if(e<boom){
      // Out already, and so pleased with himself. Then he hears something.
      peep(o,(e-.42)*1.15,x,z);if(e<.42)o.y=mix(mix(h-.12,-.34,go(e,0,.21)),h-.66,go(e,.3,.42));
      const glad=hold(e,1.0,1.26,.07,.06),up=go(e,1.24,1.36);
      f.mouth=max(.5*glad,.35*up);f.shut=.85*glad;f.wide=max(f.wide*(1-glad),up);f.hx=-.55*up;f.hy=-.75*up;f.droop=.8*up;f.neck=mix(f.neck,-.3,up);return
    }
    const s=e-boom;
    // Whomp. White, and very quiet.
    if(s<.98){peep(o,-1,x,z);o.y=h-.28-.47*go(s,0,.15)+.17*go(s,.62,.76)+.02*sin(s*40)*hold(s,.55,.76,.05);f.wide=0;f.shut=1;return}
    const q=s-.98;peep(o,1,x,z);o.y=h-.58+.3*go(q,0,.14);f.sit=1;f.wide=go(q,.1,.16)*(1-bump(q,.24,.34))*(1-bump(q,.4,.5));f.shut=max(1-go(q,.08,.14),.95*bump(q,.22,.36),.95*bump(q,.38,.52));f.hz=.12*go(q,.55,.7);f.tongue=.55*bump(q,.55,.9);f.lap=sin((q-.55)*9);f.neck=.5;
    leave2(a,o,q-.86,winter);if(q-.86>.36)shake(o,q-1.2,L-boom-.98-1.2);return
  }
  if(card==='lili'){
    // She looks for him in the hole, and he sits on her.
    const jump=1.72,t0=jump+.42,off=4.55,by=a.back;
    if(e<jump){o.y=mix(h-.12,-.34,go(e,0,.21));o.heading=PI;o.x=mix(x,by.x,go(e,.5,jump));o.z=mix(z,by.z+.62,go(e,.5,jump));f.k=1;f.sit=.6;return}
    if(e<t0){hop(o,e-jump,.42,by.x,-.34,by.z+.62,by.x,by.y,by.z,.42);o.heading=PI;f.k=1;f.wide=1;f.sit=go(e,t0-.14,t0);return}
    if(e<off){
      const s=e-t0,lick=hold(s,1.55,2.15,.14);
      o.x=by.x;o.y=by.y;o.z=by.z;o.heading=PI+.12*sin(s*2);f.k=1;f.sit=1;f.squash=-.35*bump(s,0,.18);
      // To the left, to the right, into the lens: has anybody seen that? Then down into the hole as well.
      f.hy=.8*hold(s,.12,.4,.08)-.8*hold(s,.4,.66,.08);f.wide=.4+.6*hold(s,.66,1.5,.08);f.hz=.24*hold(s,.7,1.0,.1);f.hx=.62*hold(s,1.02,1.5,.14);f.neck=.6*hold(s,1.02,2.2,.14);f.wag=1;f.shut=.9*lick;
      f.tongue=lick;f.lap=sin(s*17);if(lick>0&&a.brow){const q=a.brow;aim(o,q.x,q.y,q.z,lick)}return
    }
    const s=e-off;hop(o,s,.4,by.x,by.y,by.z,a.ox,floorY,a.oz,.3);o.heading=PI+turn(PI,a.oh)*go(s,.2,.4);f.k=1-go(s,0,.2);if(s>=.4){o.air=false;o.impact=.235*(1-go(s,.4,.6));f.k=0}
    shake(o,s-.42,L-off-.42);return
  }
  // ---- Into her arms. She faces the roof, he faces her; then they turn round to us together.
  const g=a.girl,spin=go(e,.42,1.15),gh=g.h+turn(g.h,g.to)*spin+dance(e),back=.1*bump(e,0,.42),down=lasts.catch-1.0;
  const gx=g.x-sin(g.h)*back,gz=g.z-cos(g.h)*back,face=go(e,.3,.85),step=go(e,down,down+.42);
  // From the first touch on she holds him as in «На ручки!», see touch.js.
  o.cradle=face*(1-step);
  o.x=gx+sin(gh)*hugFar;o.z=gz+cos(gh)*hugFar;o.y=hugY+.05*bump(e,0,.3)-.07*bump(e,.1,.5);o.heading=gh-PI+PI*face;o.tilt=-.35*(1-face);o.floor=floorY;
  f.k=1;f.held=1;f.wag=.7;f.wide=1-go(e,.7,.95);f.mouth=.5*(1-go(e,.3,.6));f.hands=1-go(e,.3,.6);f.hh=.36;f.hd=.2;
  const lick=hold(e,1.6,2.5,.16),purr=hold(e,1.05,1.65,.14)+hold(e,2.5,down,.14);
  f.shut=.95*min(1,purr+.8*lick);f.hz=.16*purr*sin(e*2.4)+.2*lick;f.hy=-.55*lick;f.hx=-.2*lick;f.tongue=lick;f.lap=sin(e*15);f.kick=.25*sin(e*5);f.droop=.2*purr;
  if(step>0){const s=e-down;hop(o,s,.42,gx+sin(gh)*hugFar,hugY,gz+cos(gh)*hugFar,a.ox,floorY,a.oz,.16);o.heading=gh+turn(gh,a.oh)*go(s,0,.4);f.held=1-go(s,0,.2);f.hands=0;f.shut=0;f.tongue=0;f.k=1-go(s,.1,.4);if(s>=.42){o.air=false;o.impact=.235*(1-go(s,.42,.6))}}
}
// To and fro with him, half a dance.
const dance=e=>.3*sin((e-1.1)*2.6)*hold(e,1.1,lasts.catch-1.05,.3);
function leave2(a,o,s,winter){if(s>0)leave(o,s,.36,a.x1,a.z1,a,winter)}
// A point of the yard, seen from his own feet.
function aim(o,x,y,z,k){
  const dx=x-o.x,dz=z-o.z,c=cos(o.heading),s=sin(o.heading),f=o.f;
  f.aim=k;f.ax=dx*c-dz*s;f.ay=y-o.y;f.az=dx*s+dz*c
}

// What a film looks like at the moment it has reached.
export function at(a,o,winter){
  fresh(o);
  if(a.kind==='climb')climb(a,a.t,o,winter);
  else if(a.kind==='top')top(a,a.t,o,winter);
  else if(a.kind==='dive'){const T=entry(a);if(a.t<T)whoosh(a,a.t,o,winter);else surprise(a,a.t-T,o,winter)}
  return o
}

// ---- The two others in it. What Lili does with her nose, and the girl with her arms.
function liliPart(a,e,o){
  const f=o.f,by=a.back,x=by.x,far=11.45;
  // From behind the drift, up onto it, and the whole head goes in.
  const come=go(e,.45,1.15),home=go(e,4.4,4.95),k=come*(1-home),dig=hold(e,1.2,3.35,.2,.16),lost=hold(e,3.3,4.5,.16);
  o.x=x;o.z=mix(far,by.z,k);o.heading=PI;o.y=o.floor=floorY+.8*heap(x,o.z);o.pace=1.6*(bump(e,.45,1.15)+bump(e,4.4,4.95));o.tilt=0;
  f.k=hold(e,.5,lasts.lili-.05,.25);f.wag=1;f.bow=.62*dig;f.hx=.75*dig-.55*hold(e,3.62,4.4,.14);f.neck=.8*dig+.1*sin(e*21)*dig;f.shut=.5*dig;
  f.hy=.75*hold(e,3.32,3.52,.07)-.75*hold(e,3.5,3.7,.07);f.wide=lost;f.mouth=.5*lost;f.tongue=.5*lost;f.droop=.3*dig
}
function girlPart(a,e,o){
  // Arms wide open, he flies into them, one step back, round and round with him.
  const f=o.f,g=a.girl,spin=go(e,.42,1.15),back=.1*bump(e,0,.42),down=lasts.catch-1.0;
  o.heading=g.h+turn(g.h,g.to)*spin+dance(e);o.x=g.x-sin(g.h)*back;o.z=g.z-cos(g.h)*back;o.y=floorY;o.floor=floorY;o.pace=.5*(bump(e,.05,.42)+.8*bump(e,.42,1.15));
  f.k=hold(e,-9,lasts.catch-.05,.2,.3);f.cuddle=go(e,-.04,.16)*(1-go(e,down,down+.25));wide(f,1-go(e,-.06,.1));f.lean=-.35*bump(e,0,.5)+.35*bump(e,down,down+.6);
  f.wide=1-go(e,.2,.4);f.laugh=.75*hold(e,.3,1.7,.2);f.shut=.95*hold(e,1.5,down-.1,.2);f.hz=.12*sin(e*3)*hold(e,1.2,down,.3);f.hx=.1*hold(e,1.2,down,.3);f.laugh=max(f.laugh,.8*go(e,down+.2,down+.5))
}
// Both arms open towards the roof.
function wide(f,k){f.right=f.left=k;f.flat=1;f.rx=-.33;f.ry=.92;f.rz=.24;f.lx=.33;f.ly=.92;f.lz=.24}

const heroes=['girl','dog','cat','red'];
const posts={girl:{x:-5.42,z:10.2},dog:{x:-7.05,z:11.5}};

export function makeSlide({walk,nav,season='winter',random=Math.random,keep,emit=()=>{},tell=()=>{},taken=()=>false}){
  const winter=season==='winter',{girl,dog,cat}=walk,kit=walk.kit;
  // games.js makes a copy of what comes out of here, so everything that changes lives one step deeper.
  const now={swept:false,version:0,groove:null,aspect:1.33,feel:null,done:false,near:9},game={acts:{cat:null,red:null},prints:[],now};
  const pose={f:{}},look={f:{}};
  const run={on:false,phase:'',want:false,eager:0,t:0,idle:0,stick:0,quiet:0,hung:0,then:null};
  let deck=[],last=-1,lens=null,film=0,tug=0,loose=true,arms=null,time=0,hears=0,hush=5,pull=0;

  const mine=a=>!!a&&!walk.away(a);
  const me=()=>walk.who==='cat'?walk.skin||'cat':walk.who;
  const body=h=>h==='girl'?girl:h==='dog'?dog:h===(walk.skin||'cat')?cat:walk.mate;
  // Led by the game on this very screen: nobody plays him, and nobody else needs him just now.
  const led=a=>mine(a)&&a!==(walk.who==='cat'?cat:walk.who==='dog'?dog:girl)&&!taken(a)&&!walk.due(a);
  const live=h=>h===me()||!!walk.crew&&walk.crew.here(h);
  const own=()=>game.acts[me()]||null;
  const wet=(q,r=.21)=>nav.valid(q.x,q.z,r);

  // ---- Is he free to go up?
  const ready=()=>walk.who==='cat'&&!run.on&&!!walk.tom&&walk.tom.out&&mine(cat)&&!walk.tom.arc&&!walk.tom.den&&!cat.perch&&!cat.air&&!walk.over&&!walk.treasure&&!(walk.hunt&&walk.hunt.on)&&!cat.fun;
  function start(){
    if(!ready())return false;
    if(walk.busy())walk.stop();
    if(walk.tom.on)walk.tom.alight();
    Object.assign(run,{on:true,phase:'run',want:false,eager:0,t:0,idle:0,quiet:0,then:null});tug=0;loose=run.stick<.2;cat.goal=null;
    emit('call',{x:cat.x,z:cat.z});return true
  }
  // A place on the ridge where the other cat does not sit.
  const h2=()=>me()==='red'?'cat':'red',other=()=>game.acts[h2()];
  function seatOn(z){
    const o=other();z=clamp(z,9.72,11.7);
    if(o&&abs(o.z-z)<.55)z=o.z>10.3?o.z-.62:o.z+.62;
    return z
  }
  // Up. Somebody who already stands on the bench begins with the second leap.
  function begin(){
    const hang=run.hung%3===0?.86:.42+.12*(run.hung%3);run.hung++;
    // Two cats have a place each, also when they come at the same moment.
    const pair=!!walk.crew&&walk.crew.here(h2())&&me()==='red',z=seatOn(9.78+.1*floor(random()*3)+(pair?.64:0)),a={hero:me(),kind:'climb',t:cat.y>.3?moves.seat-.02:0,z,hang,top:shed.x+.06,x0:cat.x,z0:cat.z,h0:cat.heading,rate:1,cue:0};
    game.acts[me()]=a;run.phase='climb';film++;hears=0;
    tell(1,a.t>0?1:0,z,hang,a.x0,a.z0,a.h0);emit('climb',{x:cat.x,z:cat.z,hero:a.hero})
  }
  function arrive(a){
    Object.assign(a,{kind:'top',t:0,h:PI*.61,crouch:0,charge:0,walk:0,shake:0,look:{x:.3,y:0,z:0,wide:1,open:0,shut:0}});
    if(a.hero===me()&&run.on){run.phase='top';run.t=0;run.idle=0}
  }
  // ---- Which surprise. All of them before one comes back, and never the same twice running.
  function possible(c){
    if(c>3&&scene(c))return false;
    if(c===4)return mine(dog)&&led(dog)?gap(dog,drift)<4:live('dog')&&gap(dog,drift)<2.1&&dog.pace<.5&&dog.y<.2;
    if(c===5)return armed()||mine(girl)&&led(girl)&&gap(girl,posts.girl)<.35;
    return true
  }
  const armed=()=>arms&&arms.on&&gap(girl,posts.girl)<.5;
  let forced=-1;
  function draw(){
    if(forced>=0){const c=forced;forced=-1;if(possible(c))return c}
    // Somebody holds her arms open: nobody jumps past them.
    if(armed()&&live('girl')&&!scene(5))return 5;
    for(let n=0;n<2;n++){
      if(!deck.length){
        deck=[0,1,2,3,4,5];for(let i=deck.length-1;i>0;i--){const j=floor(random()*(i+1)),q=deck[i];deck[i]=deck[j];deck[j]=q}
        // What this child has never seen comes first.
        if(keep)deck.sort((p,q)=>keep.has('slide',p+1)-keep.has('slide',q+1))
      }
      const i=deck.findIndex(c=>c!==last&&possible(c));
      if(i>=0)return deck.splice(i,1)[0];
      deck=[]
    }
    return [0,1,2,3].filter(c=>c!==last)[floor(random()*3)]
  }
  // Where the last ones have not gone in yet.
  function spot(a){
    let best=null,room=-1;
    for(const z of [a.z,a.z+.25,a.z-.25])for(const x of [-7.28,-6.98,-6.72]){
      // On the side of the drift that we look at.
      const q={x:x+.05*a.charge,z:clamp(z-.18,9.6,10.3)};let d=9;
      game.prints.slice(-3).forEach((p,i,l)=>{d=min(d,gap(p,q)+.12*(l.length-1-i))});
      const o=other();if(o&&o.x1!==undefined)d=min(d,2*hypot(o.x1-q.x,o.z1-q.z));
      d-=.35*abs(q.z+.18-a.z);if(d>room){room=d;best=q}
    }
    return best
  }
  function whee(leap){
    const a=own();if(!a||a.kind!=='top')return;
    const card=draw(),q=card===5?{x:posts.girl.x-hugFar,z:posts.girl.z}:spot(a);last=card;
    const way=exit(card);
    launch(a.hero,card,round(q.x*100)/100,round(q.z*100)/100,a.charge,leap,a.z,way);
    run.phase='dive';run.want=false;run.t=0;now.done=true;if(keep){keep.add('slide',0);keep.add('slide',card+1)}
    tell(2,card,q.x,q.z,a.charge,(leap?1:0)+2*way,a.z)
  }
  // Not onto the other cat, who has come out a moment ago or is on his way, nor onto the little one.
  function exit(card){
    const o=other(),b=body(h2()),small=walk.guests&&walk.guests.little,list=[girl,dog];let best=0,room=-1;
    if(o&&o.ox!==undefined&&o.kind==='dive')list.push({x:o.ox,z:o.oz});else if(b&&b!==cat&&live(h2())&&b.y<.5)list.push(b);
    if(small&&small.seen)list.push(small);
    for(const i of card===5?[4,2,0,1,3]:[0,1,2,3]){
      let d=1;for(const q of list)d=min(d,gap(q,exits[i]));
      if(d>.68)return i;
      if(d>room){room=d;best=i}
    }
    return best
  }
  function launch(hero,card,x1,z1,charge,leap,z,way=0){
    const a=game.acts[hero]||{hero,top:shed.x+.06,rate:1};
    Object.assign(a,{kind:'dive',t:0,rate:1,card,x1,z1,charge,leap:!!leap,z,cue:0,free:false,ox:(exits[way]||out).x,oz:(exits[way]||out).z,oh:PI});
    if(card===4){const z2=z1+.4;a.back={x:x1,z:z2,y:floorY+.8*heap(x1,z2)+.46}}
    if(card===5)a.girl={x:posts.girl.x,z:posts.girl.z,h:-PI/2,to:-PI*.76};
    game.acts[hero]=a;emit('whoosh',{hero,x:a.top,z,y:2.6});return a
  }
  // Up he may hurry, but a joke needs its time.
  const most=a=>a.kind==='dive'?1.12:1.45;
  function press(){
    const a=own();run.idle=0;
    if(run.phase==='run'||!a){run.eager++;return}
    if(a.kind==='top'){
      run.want=true;a.charge=min(3,a.charge+(run.wind>0?1:0));if(!(run.wind>0))run.wind=run.t<.25?.62:.44;else run.wind=min(run.wind+.13,run.left+.02);
      tell(3,1);emit('wiggle',{hero:a.hero,n:a.charge,x:cat.x,y:cat.y,z:cat.z});return
    }
    // On the way he hears her as well, and hurries up.
    run.want=true;a.rate=min(most(a),a.rate+.12);tell(3,0);emit('hurry',{hero:a.hero,x:cat.x,y:cat.y,z:cat.z})
  }

  // ---- Every step
  // What of the film belongs to the body itself, and what is only drawn over it.
  function wear(a,o){a.fun=o.f.k>0?Object.assign(a.fun&&a.fun.slide?a.fun:{slide:1},o.f):null;a.tilt=o.tilt;a.bank=o.bank;a.tumble=o.tumble;a.cradle=o.cradle}
  const bare=a=>{if(!a)return;if(a.fun&&a.fun.slide)a.fun=null;if(a!==girl&&a!==dog&&a.low&&a.tilt!==undefined)a.low=false;a.tilt=a.bank=a.tumble=a.cradle=0};
  function move(a,o,dt){
    a.x=o.x;a.y=o.y;a.z=o.z;a.heading=o.heading;a.floor=min(o.floor,o.y);a.pace=o.pace;a.speed=clamp(o.pace/2.42,0,1);a.air=o.air;a.v=o.v;a.windup=o.windup;a.impact=o.impact;a.goal=null;if(a.way&&a.way.length)a.way=[]
  }
  function mood(a,o){a.flop=o.flop;a.creep=o.creep;a.wiggle=o.wiggle;a.perk=o.perk;a.low=true}

  function advance(h,a,dt){
    const b=body(h),mineIs=mine(b)&&h===me();
    a.t+=dt*(a.kind==='top'?1:a.rate||1);
    if(a.kind==='climb'){
      cue(a,0,moves.off,()=>emit('hop',{hero:h,x:b.x,y:b.y,z:b.z}));cue(a,1,moves.edge,()=>emit('grab',{hero:h,x:grip,y:roofY(shed.eave,winter),z:a.z}));
      cue(a,2,moves.edge+a.hang*.55,()=>emit('crumbs',{hero:h,x:shed.eave,y:roofY(shed.eave,winter),z:a.z}));cue(a,3,moves.edge+a.hang+.1,()=>emit('scratch',{hero:h,x:shed.eave,y:2,z:a.z}));
      if(a.t>=climbing(a))arrive(a)
    }else if(a.kind==='top'){if(mineIs)ridge(a,dt);else ghost(a,b,dt)}
    else if(a.kind==='dive')dives(h,a,b,dt)
  }
  function cue(a,n,at,work){if(a.cue===n&&a.t>=at){a.cue=n+1;work()}}
  // His player walks him along the ridge, everybody else reads it off the body.
  function ghost(a,b,dt){
    a.z=b.z;a.h=b.heading;a.walk=b.pace;a.crouch=b.creep||0;a.shake=1;
    a.lost=b.y<1?(a.lost||0)+dt:0;if(a.lost>.8)finish(a.hero)
  }
  const wind=()=>run.wind>0;
  function ridge(a,dt){
    const s=run.push,x=s.x,z=s.z,p=hypot(x,z),L=a.look,ease=k=>1-Math.exp(-dt*k);
    run.t+=dt;run.idle=p>.2?0:run.idle+dt;
    // Along the ridge he goes where the stick points, towards the yard it means: down!
    const along=p>.25&&abs(z)>abs(x)*.8&&!wind(),off=p>.35&&x>abs(z)*1.1&&loose;
    if(p<.2)loose=true;
    tug=off?tug+dt:0;if(tug>.3&&!wind()){tug=0;run.want=true}
    const vz=along?(z>0?1:-1)*1.25*min(1,p):0,to=clamp(a.z+vz*dt,9.42,12.3);
    a.edge=along&&to===a.z?min(1,(a.edge||0)+dt*5):max(0,(a.edge||0)-dt*4);
    const blocked=other()&&other().kind!=='dive'&&abs(other().z-to)<.5&&abs(other().z-to)<abs(other().z-a.z);
    if(!blocked)a.z=to;
    a.walk+=((along&&a.edge<.1&&!blocked?1.25*min(1,p):0)-a.walk)*ease(10);
    const h=a.walk>.15?(z>0?0:PI):wind()||a.shake>.5?PI/2:PI*.61;a.h+=turn(a.h,h)*ease(a.walk>.15?12:7);
    // Wants to, does not dare, wants to: he sits down, looks at us, crouches and wiggles again.
    const beat=run.idle%3.6,eager=wind()||run.t>.9&&run.idle>.8&&beat>1.9&&beat<3.3&&!a.edge;
    a.crouch+=((eager?1:0)-a.crouch)*ease(13);a.shake+=((eager?1:0)-a.shake)*ease(9);if(a.crouch<.004)a.crouch=0;
    const back=beat<1.5&&beat>.35,meow=clamp(cat.meow||0,0,1);
    aimAt(L,'y',back?1.15:a.edge>.3?0:.12*sin(run.t*1.7),ease(9));aimAt(L,'x',back?.05:a.edge>.3?.55:.34,ease(9));aimAt(L,'z',back?.16*sin(beat*4):0,ease(6));
    L.wide=1-meow;L.open=max(meow,back&&beat>.9?.25:0);L.shut=.8*meow;
    if(run.want&&!wind()&&!run.wind)run.wind=run.t<.3?.4:.3;
    if(wind()){run.left=(run.left||0)+0;run.wind-=dt;run.held=(run.held||0)+dt;if(run.wind<=0||run.held>1.15){run.wind=run.held=0;whee(run.up);run.up=false;return}}
    // He cannot hold back for ever.
    if(run.idle>9&&!wind())run.want=true
  }
  function aimAt(o,k,v,e){o[k]+=(v-o[k])*e}

  // Lili has an opinion as well, when nobody plays her.
  const woof=()=>{if(!(walk.crew&&walk.crew.here('dog'))&&walk.who!=='dog'&&gap(dog,drift)<4)emit('woof',{x:dog.x,z:dog.z})};
  // What happens on the way down: holes, noises, and the snow of the roof.
  function dives(h,a,b,dt){
    const T=entry(a),card=cards[a.card],e=a.t-T,say=(name,at,more)=>emit(name,Object.assign({hero:h,card,x:a.x1,y:land(a),z:a.z1},more));
    if(!a.leap&&a.t<glide+.05)now.groove={z:a.z,x:min(shed.eave,(b?b.x:a.top)+.12),hero:h,n:a.id||(a.id=++film*2+(h==='red'?1:0))};
    let n=0;const at=(t,f)=>cue(a,n++,t,f);
    at(a.leap?.1:glide*.96,()=>say('edge',0,{x:shed.eave,y:roofY(shed.eave,winter),z:a.z}));
    if(card!=='catch')at(T-.02,()=>{mark(a);say('plop')});else at(T,()=>say('caught',0,{x:a.girl.x,y:.9,z:a.girl.z}));
    if(card==='tail'){at(T+.5,()=>say('mmf'));at(T+1.1,()=>say('mmf'));at(T+1.35,woof);at(T+2.02,()=>say('pop'));at(T+2.5,()=>say('sit',0,{x:a.ox,y:.1,z:a.oz}));at(T+3.2,()=>say('fluff',0,{x:a.ox,y:.4,z:a.oz}))}
    else if(card==='back'){at(T+.52,()=>say('rustle'));at(T+1.0,woof);at(T+1.62,()=>say('pop'));at(T+2.3,()=>say('giggle'));at(T+2.85,()=>say('out'));at(T+3.2,()=>say('fluff',0,{x:a.ox,y:.4,z:a.oz}))}
    else if(card==='ball'){at(T+.6,()=>say('rustle'));at(T+.95,()=>say('roll',0,{x:a.ox,y:.3,z:a.oz}));at(T+1.88,()=>say('blink',0,{x:a.ox,y:.5,z:a.oz}));at(T+2.5,()=>say('ears',0,{x:a.ox,y:.6,z:a.oz}));at(T+2.75,woof);at(T+3.3,()=>say('burst',0,{x:a.ox,y:.35,z:a.oz}));at(T+3.42,()=>say('fluff',0,{x:a.ox,y:.4,z:a.oz}))}
    else if(card==='snow'){at(T+.5,()=>say('rustle'));at(T+.8,woof);at(T+1.12,()=>say('rumble',0,{x:shed.x+.5,y:2.4,z:a.z1}));at(T+1.6,()=>{bury();say('whomp')});at(T+2.55,()=>say('pop'));at(T+3.42,()=>say('out'));at(T+3.95,()=>say('fluff',0,{x:a.ox,y:.4,z:a.oz}))}
    else if(card==='lili'){at(T+1.25,()=>say('sniff'));at(T+1.72,()=>say('out'));at(T+2.14,()=>say('sit',0,{x:a.back.x,y:.7,z:a.back.z}));at(T+3.38,()=>say('where',0,{x:a.back.x,y:.5,z:a.back.z-.5}));at(T+3.72,()=>say('lick',0,{x:a.back.x,y:.8,z:a.back.z-.4,on:'dog'}));at(T+4.2,()=>say('love',0,{x:a.back.x,y:1,z:a.back.z-.3}));at(T+5.0,()=>say('fluff',0,{x:a.ox,y:.4,z:a.oz}))}
    else{at(T+.35,()=>say('giggle',0,{x:a.girl.x,y:1.1,z:a.girl.z,who:'girl'}));at(T+1.1,()=>say('purr',0,{x:a.girl.x,y:.9,z:a.girl.z}));at(T+1.68,()=>say('lick',0,{x:a.girl.x,y:1,z:a.girl.z,on:'girl'}));at(T+2.4,()=>say('love',0,{x:a.girl.x,y:1.2,z:a.girl.z}))}
    if(e>=lasts[card])finish(h)
  }
  // The film is over, on every screen by itself.
  function finish(h){
    const a=game.acts[h],b=body(h);if(!a)return;
    game.acts[h]=null;
    if(a.card===4)undoFriend(dog);if(a.card===5){undoFriend(girl);if(arms)drop(false)}
    bare(b);
    if(h===me()&&mine(b)){
      ground(b,a);
      if(run.on){run.phase='after';run.t=0;if(run.want&&run.phase)again()}
    }
  }
  function undoFriend(a){if(!a)return;bare(a);if(a.part&&mine(a)){a.y=a.floor=floorY;a.pace=a.speed=0;a.goal=null}a.part=null}
  const again=()=>{run.want=false;run.phase='run';run.eager=0;run.t=0;cat.goal=null};
  // On his own paws, in a free place. `a` tells where he was going to come out.
  function ground(b,a){
    const p=a&&a.ox!==undefined?{x:a.ox,z:a.oz}:{x:b.x,z:b.z};let q=null;
    for(const r of [0,.3,.6,1,1.5])for(let i=0;i<(r?8:1)&&!q;i++){const s={x:p.x+sin(PI+i*PI/4)*r,z:p.z+cos(PI+i*PI/4)*r};if(wet(s)&&rim(s.x,s.z)>.9)q=s}
    if(!q||b.y>.5||rim(b.x,b.z)<.9||!wet(b)){q=q||{x:out.x,z:out.z};b.x=q.x;b.z=q.z}
    resetJump(b);b.y=b.floor=floorY;b.pace=b.speed=0;b.goal=null;b.way=[];b.flop=b.creep=b.wiggle=b.perk=0;b.low=false
  }
  function quit(){run.on=false;run.phase='';run.want=false;run.wind=run.held=0;run.then=null}

  // ---- Holes. The last eight stay for this walk.
  const shapes={tail:1,back:2,ball:3,snow:0,lili:0};
  function mark(a){
    const card=cards[a.card];
    print({x:card==='tail'?a.x1+.05:a.x1,z:a.z1,turn:PI/2+(card==='ball'?PI/2:.18*sin(a.z1*31+a.x1*17)),shape:shapes[card],track:card==='ball'})
  }
  function print(p){game.prints.push(p);if(game.prints.length>8)game.prints.shift();now.version++}
  // The snow of the roof has filled them all, only the newest one will be seen.
  function bury(){game.prints.length=0;now.version++;now.swept=true}
  // A hole in three digits, so two of them fit into one number on the wire.
  const digit=v=>clamp(round(v*11),0,9),pack=p=>digit(p.x-drift.x+.4)*100+digit(p.z-drift.z+.6)*10+p.shape;
  const unpack=n=>{const shape=n%10;return {x:floor(n/100)/11-.4+drift.x,z:floor(n%100/10)/11-.6+drift.z,turn:shape===3?PI:PI/2,shape,track:shape===3}};

  // The slide that needs Lili (4) or the arms of the girl (5), whoever's it is.
  function scene(card){for(const h in game.acts){const a=game.acts[h];if(a&&a.kind==='dive'&&a.card===card&&!a.free)return a}return null}
  // She does not want to any more: he hops down, on every screen.
  function letGo(card,say){
    const a=scene(card);if(!a)return;
    a.t=max(a.t,entry(a)+(card===4?4.55:lasts.catch-1));a.free=true;undoFriend(card===4?dog:girl);if(say)tell(7,card)
  }

  // ---- The friends below. Whoever is led by the game comes and looks on, and has a part in it.
  function friends(dt){
    let show=null;for(const h of ['cat','red']){const a=game.acts[h];if(a&&(!show||h===me()))show=a}
    const boss=walk.lead(),near=show&&gap(boss,drift)<8.5;
    for(const a of [girl,dog]){
      const who=a===girl?'girl':'dog',part=scene(a===dog?4:5),e=part?part.t-entry(part):0;
      // His part in the film. The body is moved by whoever has it, the pose is the same everywhere.
      if(part&&e>(a===girl?-.1:0)){
        // A scene of the walk has her now: then she has no arms and no back for him any more.
        if(mine(a)&&walk.given(a)){letGo(a===dog?4:5,true);continue}
        fresh(look);if(a===girl)girlPart(part,e,look);else liliPart(part,e,look);
        if(mine(a)){
          // From where she stands into her part, without a jump.
          if(!a.part)a.part={x:a.x-look.x,z:a.z-look.z,h:turn(look.heading,a.heading),t:0,time:max(.35,hypot(a.x-look.x,a.z-look.z)/2.5)};
          const p=a.part;p.t+=dt;const k=1-smooth(p.t/p.time),far=hypot(p.x,p.z);
          a.x=look.x+p.x*k;a.z=look.z+p.z*k;a.heading=look.heading+p.h*k;a.y=a.floor=a===dog?floorY+.8*heap(a.x,a.z):look.y;
          a.pace=max(look.pace,far>.12?1.5*far/p.time*bump(p.t/p.time,0,1):0);a.speed=clamp(a.pace/2.42,0,1);a.goal=null
        }
        wear(a,look);continue
      }
      if(a.part)undoFriend(a);
      if(!near||!led(a)){if(a.fun&&a.fun.slide&&!(arms&&a===girl))bare(a);continue}
      const p=posts[who],here=kit.go(a,round2(a,p),2.6,dt,.12)&&gap(a,p)<.14;
      if(here)kit.face(a,show.kind==='dive'&&show.t>entry(show)?{x:show.x1,z:show.z1}:cat.y>1||show.hero!==me()?{x:shed.eave,z:show.z}:{x:-8,z:9.2},dt,6);
      fresh(look);watch(a,who,show,look.f,here);wear(a,look)
    }
  }
  // Not through the drift but round it, on the side of the yard.
  const by={x:-5.05,z:10.95},by2={x:-5.35,z:8.75};
  function round2(a,p){
    const n=6;let hit=false;for(let i=1;i<n;i++)if(rim(mix(a.x,p.x,i/n),mix(a.z,p.z,i/n))<1.12)hit=true;
    if(!hit)return p;return p.z>10.4?a.z<8.9&&a.x<-5.6?by2:by:a.z>10.8?by:by2
  }
  // How they look on: up to the roof, wide open arms, snow in the face, and then laughing.
  function watch(a,who,show,f,here){
    const t=show.t,e=show.kind==='dive'?t-entry(show):-9,up=show.kind==='climb'?go(t,.5,1.2):show.kind==='top'?1:1-go(e,-.3,0);
    f.k=here?1:.6;
    if(who==='girl'){
      const bounce=.5+.5*sin(time*6.5);
      if(e<-.02){wide(f,(show.kind==='top'?1:show.kind==='dive'?1:.0)*(here?1:0));f.ry+=.03*bounce;f.ly+=.03*bounce;f.hx=-.42*up;f.wide=show.kind==='climb'?.8*up:.2;f.laugh=show.kind==='top'?.35+.25*bounce:0;f.mouth=show.kind==='dive'?.8:0}
      else if(show.card===4){f.laugh=hold(e,2.1,5.2,.2);f.right=hold(e,2.2,3.3,.2);f.rx=-.02;f.ry=.98;f.rz=.17;f.hx=.1}
      else{
        // The snow gets her as well. Then she claps.
        const s=hold(e,0,.62,.06,.2),c=hold(e,.95,3.4,.2),q=abs(sin(e*8.6));
        f.shield=s;f.turnaway=-.25*s;f.shut=.8*s;f.laugh=max(.4*s,hold(e,.7,9,.2)*(.7+.3*bounce));f.right=f.left=c;f.rx=-.025-.11*q;f.lx=.025+.11*q;f.ry=f.ly=.74;f.rz=f.lz=.29;f.lean=.12*c
      }
    }else{
      if(e<-.02){f.hx=-.5*up;f.sit=.0;f.wag=1;f.mouth=.35*up;f.tongue=.3*up;f.rear=.62*up*(show.kind==='top'||show.kind==='dive'?.5+.5*smooth(sin(time*2.6)*2):0);f.droop=.1}
      else{f.wag=1;f.bow=.8*hold(e,.25,1.5,.2)*(show.card===4?0:1);f.wide=hold(e,0,.8,.06);f.mouth=.55;f.tongue=.5*go(e,.6,.9);f.hx=.12;f.squash=.3*bump(e,0,.3);f.sit=go(e,1.6,1.9)*(show.card===4?0:1);f.hz=.18*sin(time*3)*go(e,1.6,2)}
    }
  }

  // ---- The girl of another player holds her arms open.
  const wants=()=>['cat','red'].some(h=>{const a=game.acts[h];return a&&h!==me()&&(a.kind!=='dive'||a.t<.2)});
  function lift(){arms={on:false,mine:true,t:0,hop:0};girl.goal=null;emit('call',{x:girl.x,z:girl.z})}
  function drop(say){
    if(!arms)return;if(say&&arms.mine)tell(5,0);arms=null;bare(girl)
  }
  function reach(dt,push){
    if(!arms)return;
    arms.t+=dt;const film=['cat','red'].some(h=>game.acts[h]&&game.acts[h].kind==='dive'&&game.acts[h].card===5);
    if(!arms.mine){if(!film&&arms.t>40)arms=null;else if(!film&&arms){fresh(look);watch(girl,'girl',{kind:'top',t:9},look.f,true);wear(girl,look)}return}
    if(film)return;
    if(!wants()&&arms.t>.6&&!game.acts.cat&&!game.acts.red){drop(true);return}
    if(push<.2)arms.eased=true;arms.tug=push>.35?(arms.tug||0)+dt:0;if(arms.tug>(arms.eased?.25:1.6)){drop(true);return}
    const here=kit.go(girl,round2(girl,posts.girl),2.7,dt,.1)&&gap(girl,posts.girl)<.4||gap(girl,posts.girl)<.22;
    if(here)kit.face(girl,{x:shed.eave,z:posts.girl.z},dt,8);
    if(here&&!arms.on){arms.on=true;tell(5,1)}
    fresh(look);watch(girl,'girl',{kind:'top',t:9},look.f,here);wear(girl,look)
  }

  // ---- The drift is deep: nobody walks in farther than up to the ankles. Whoever runs at it is
  // stopped softly, a little of it flies, and the thumb that pushes on leads him round. `fore` is
  // how far his forepaws are before the middle of him.
  const steps=[[girl,.02],[dog,.24],[cat,.14]].map(([a,fore])=>({a,fore,x:a.x,z:a.z,till:0}));
  function soft(dt){
    for(const w of steps){
      const a=w.a,x0=w.x,z0=w.z;w.x=a.x;w.z=a.z;
      if(!mine(a)||a.part||a.y>1||a===cat&&(own()||walk.tom&&(!walk.tom.out||walk.tom.on||walk.tom.arc)))continue;
      const r=rim(a.x,a.z);if(r>1.5)continue;
      // Out of it, square to its edge.
      let nx=(a.x-drift.x)/(drift.rx*drift.rx),nz=(a.z-drift.z)/(drift.rz*drift.rz);const l=hypot(nx,nz)||1;nx=l>1e-3?nx/l:0;nz=l>1e-3?nz/l:-1;
      const ahead=max(0,-(sin(a.heading)*nx+cos(a.heading)*nz)),most=.95+(.03+w.fore*ahead)/1.12;
      const k=clamp((most+.14-r)/.14,0,1);if(!k)continue;
      let sx=a.x-x0,sz=a.z-z0;const far=hypot(sx,sz);if(far>.3)sx=sz=0;
      // Of a step into it the nearer the less is left, and whoever is in too deep comes out again.
      const into=max(0,-(sx*nx+sz*nz)),out=into*k+min(max(0,most-r)*1.12,1.6*dt);
      // Rather round by the yard: on the other side is the wall of the shed.
      const side=into>.2*dt?(sin(a.heading)*nz-cos(a.heading)*nx+.7*nz>=0?1:-1)*.8*k*dt:0;
      if(out<=1e-5&&!side)continue;
      a.floor=nav.move(a,nx*out+nz*side,nz*out-nx*side,a.radius);
      // Nobody runs on the spot.
      a.pace=min(a.pace,.45+hypot(a.x-x0,a.z-z0)/dt);a.speed=clamp(a.pace/2.42,0,1);w.x=a.x;w.z=a.z;
      if(into>.7*dt&&k>.45&&time>w.till){w.till=time+1.1;emit('bump',{hero:a===girl?'girl':a===dog?'dog':me(),x:a.x-nx*(w.fore+.16),y:.12,z:a.z-nz*(w.fore+.16),nx,nz})}
    }
  }

  function tick(dt,push=0,input=null){
    if(!(dt>0))return;
    time+=dt;run.stick=push;run.push=input&&push>.02?input:still;
    now.near=gap(walk.lead(),drift);
    if(run.on&&walk.who!=='cat'){release();return}
    if(run.on&&run.phase==='run'){
      run.t+=dt;
      // A firm push on the stick calls it off before it has begun.
      if(push<.2)loose=true;tug=push>.35?tug+dt:0;
      if(tug>(loose?.3:1.6)){quit();emit('off',{});}
      else if(!walk.tom.arc&&!cat.air){
        const up=cat.y>.3&&gap(cat,seat)<.75;
        // One at a time over the bench.
        const o=other(),queue=o&&o.kind==='climb'&&o.t<moves.off+.12;
        if(up){if(cat.pace>.3)kit.rest(cat,dt);if(!queue)begin()}
        else if(kit.go(cat,stand,3.1,dt,.13)){if(gap(cat,stand)>1.1)quit();else if(!queue)begin()}
        else if(run.t>16)quit()
      }
    }
    for(const h of ['cat','red']){
      const a=game.acts[h];if(!a)continue;
      const b=body(h),mineIs=h===me()&&mine(b);
      // His player has gone, or he is at home by now: nobody goes on without him.
      if(!b||h!==me()&&!(walk.crew&&walk.crew.here(h))){game.acts[h]=null;bare(b);if(b&&mine(b)&&b.y>.5)ground(b,null);continue}
      if(now.feel){if(a.card===4)a.brow=now.feel('dog','brow')}
      advance(h,a,dt);const n=game.acts[h];if(!n)continue;
      at(n,pose,winter);if(mineIs){move(b,pose,dt);mood(b,pose)}b.low=true;wear(b,pose)
    }
    // The end of the round: he waits a moment for «Ещё!».
    if(run.on&&run.phase==='after'){
      run.t+=dt;if(push<.2)loose=true;
      if(push>.3&&(loose||run.t>.5)||run.t>3.2)quit();else kit.rest(cat,dt)
    }
    friends(dt);reach(dt,push);soft(dt);film3(dt);
    // A live Lili may walk away from it.
    if(walk.who==='dog'&&dog.part){pull=push>.35?pull+dt:0;if(pull>.45){pull=0;letGo(4,true)}}else pull=0;
    // Every now and then a little of it slides down by itself, when a cat is near to see it.
    if(walk.who==='cat'&&now.near<8&&!game.acts.cat&&!game.acts.red&&(hush-=dt)<=0){hush=12;emit('hush',{x:-8,y:1.5,z:9.75+1.2*random()})}
  }
  const still={x:0,z:0};

  // ---- The lens. It climbs with him to the back of the roof, sweeps down with him and waits
  // in front of the hole. It never looks at a cat with a window of the house behind him.
  const eye={P:[0,0,0],T:[0,0,0],p:[0,0,0],q:[0,0,0],yaw:0,far:3,id:'',cut:'',old:0};
  // From where, to where, and which of them belong together: into another group there is a cut.
  const views={
    climb:[-6.55,1.6,7.8,-8.15,1.56,9.72,'up'],top:[-10.5,3.06,8.3,-9.0,2.86,10.05,'roof'],
    fly:[-6.5,2.85,6.4,-7.2,.95,10,'down'],hole:[-6.62,2.3,7.6,-7.0,.6,10,'down'],roll:[-6.45,1.35,6.35,-6.95,.45,9.2,'down'],
    lili:[-6.72,1.7,7.45,-7.08,.98,10.1,'down'],reach:[-5.0,2.65,6.6,-6.3,1.05,9.9,'down'],hug:[-5.0,1.2,7.75,-5.5,.9,10,'down'],bye:[-4.75,1.5,6.7,-5.9,.55,9.5,'down']
  };
  // Whose slide my lens is about: my own, that of the cat I wait for, or the one Lili looks for.
  function subject(){
    const a=own();if(a)return a;
    for(const h in game.acts){const q=game.acts[h];if(!q)continue;
      if(walk.who==='girl'&&arms&&arms.mine&&arms.on&&(q.kind!=='climb'||q.t>moves.edge+q.hang+.06))return q;
      if(walk.who==='dog'&&dog.part&&q.kind==='dive'&&q.card===4)return q}
    return null
  }
  // Along the ridge it goes with him, at both ends one sees the whole of him and the yard below.
  const along=[0,0,0,0,0,0,'roof'];
  function roofView(a){const s=.86*clamp(a.z-10,-.6,2.4);for(let i=0;i<6;i++)along[i]=views.top[i]+(i%3===2?s:0);return along}
  function wish2(a){
    if(!a)return run.on&&run.phase==='after'?views.roll:null;
    // He pulls himself up, and there is a cut: two ears come over the edge of the roof.
    if(a.kind==='climb')return a.t<moves.edge+a.hang+.06?views.climb:views.top;
    if(a.kind==='top')return roofView(a);
    const T=entry(a),e=a.t-T,c=cards[a.card];
    if(a.t<(a.leap?T*.42:glide-.04))return roofView(a);
    if(c==='catch')return e<-.1?views.reach:e<lasts.catch-.95?views.hug:views.bye;
    if(e<0)return views.fly;
    if(c==='lili')return e>.7&&e<4.5?views.lili:e<=.7?views.hole:views.roll;
    return c==='ball'&&e>.75||c==='tail'&&e>2.05||c==='back'&&e>2.75||c==='snow'&&e>3.4?views.roll:views.hole
  }
  function film3(dt){
    const a=subject(),w=wish2(a),him=a?body(a.hero):cat;
    if(!w){lens=null;eye.id='';return}
    if(!eye.id){
      // It starts where the lens is just now, so that nothing jumps.
      const c=walk.lens,b=walk.lead();eye.id='slide'+(++film);eye.yaw=null;
      const from=a&&a===own()&&c&&hypot(c.x-b.x,c.z-b.z)<7&&hypot(c.x-b.x,c.z-b.z)>.8?[c.x,c.y,c.z,b.x,b.y+.42,b.z]:w;
      for(let i=0;i<3;i++){eye.P[i]=from[i];eye.T[i]=from[i+3];eye.p[i]=eye.q[i]=0}
      eye.cut=w[6];lens={id:eye.id,x:0,z:0,yaw:0,far:3,y:1,high:1,free:false}
    }else if(eye.cut!==w[6]){
      eye.cut=w[6];lens.id=eye.id='slide'+(++film);eye.yaw=null;for(let i=0;i<3;i++){eye.P[i]=w[i];eye.T[i]=w[i+3];eye.p[i]=eye.q[i]=0}
    }
    const fast=a&&a.kind==='dive'&&a.t<entry(a)+.3,k=fast?8.5:a&&a.kind==='climb'?4.6:4.2;
    // A soft spring for the lens, and a quicker one for what it looks at.
    spring(eye.P,eye.p,w,0,k,dt);spring(eye.T,eye.q,w,3,fast?9:5.4,dt);
    // On the way it keeps an eye on him.
    let tx=eye.T[0],ty=eye.T[1],tz=eye.T[2];
    if(a&&a.kind!=='top'&&(a.kind==='climb'||a.t<entry(a))){const s=a.kind==='climb'?.45:.5;tx=mix(tx,him.x,s);ty=mix(ty,him.y+.3,s*.8);tz=mix(tz,him.z,s*.8)}
    const dx=eye.P[0]-tx,dz=eye.P[2]-tz,l=hypot(dx,dz)||1,yaw=atan2(-dx,dz);
    // The stage turns the picture a little late, so it is told a little early.
    if(eye.yaw===null){eye.yaw=yaw;eye.rate=0}
    const rate=turn(eye.yaw,yaw)/dt;eye.rate+=(clamp(rate,-4,4)-eye.rate)*(1-Math.exp(-dt*14));eye.yaw=yaw;
    lens.x=tx+dx/l*.9;lens.z=tz+dz/l*.9;lens.yaw=yaw+eye.rate*.33;lens.far=max(.7,l-.9)/(now.aspect<=1?1.38:1);lens.y=ty;lens.high=eye.P[1];
    if(now.aspect<=1){lens.far*=1.3;lens.high+=.12}
  }
  function spring(p,v,w,o,k,dt){for(let i=0;i<3;i++){const f=(w[i+o]-p[i])*k*k-2*k*v[i];v[i]+=f*dt;p[i]+=v[i]*dt}}

  // ---- What the button says
  const up={id:'slide-up',label:'На крышу!',icon:'roof',at:null,range:3.4,bias:0,tap:start};
  const catchIt={id:'slide-catch',label:'Ловлю!',icon:'catch',at:posts.girl,range:5.5,bias:-7,tap:lift};
  const mid={id:'',label:'',icon:'slide',at:cat,hop:0,tap:press};
  const foot={x:-8.1,z:8.35};
  function offers(){
    if(walk.who==='girl'&&walk.crew&&!arms&&wants()&&mine(girl)&&!girl.perch)return [catchIt];
    if(!ready()||cat.y>.3&&gap(cat,seat)>.8)return none;
    up.at=foot;up.bias=walk.tom.on?-3.2:now.done?-1.6:-5;return [up]
  }
  // Her paws fly, and so does the snow.
  function dig(say=true){const a=scene(4);if(a)emit('dig',{x:a.x1,y:land(a),z:a.z1});if(say)tell(8)}
  const paws=()=>dig(),joy=()=>{girl.cheer=.6};
  function prompt(){
    if(arms&&arms.mine&&walk.who==='girl'){mid.id='slide-arms';mid.label='Ловлю!';mid.icon='catch';mid.hop=arms.on?2:1;mid.at=girl;mid.tap=joy;return mid}
    if(walk.who==='dog'&&dog.part){mid.id='slide-dig';mid.label='Ищи!';mid.icon='nose';mid.hop=2;mid.at=dog;mid.tap=paws;return mid}
    if(!run.on)return null;
    mid.at=cat;mid.tap=run.phase==='after'?again:press;
    const a=own(),out=a&&a.kind==='dive'&&a.t>entry(a)+.9||run.phase==='after';
    const going=a&&(a.kind==='top'||a.kind==='dive');
    mid.id=out?'slide-again':going?'slide-go':'slide-up';mid.label=out?'Ещё!':going?'Вжух!':'На крышу!';mid.icon=out||going?'slide':'roof';mid.hop=a&&a.kind==='top'?3:out?2:0;return mid
  }
  // His first idea on a new walk, later one of many.
  const dream={id:'slide',icon:'slide',at:foot,rank:1,say:'',quiet:false},patient={id:'slide-arms',icon:'catch',at:posts.girl,rank:0,quiet:true};
  function wish(){
    if(arms&&arms.mine&&walk.who==='girl'||walk.who==='dog'&&dog.part)return patient;
    if(walk.who!=='cat')return null;
    // In the middle of it nobody thinks of anything else: no bubble over his head.
    dream.quiet=run.on;dream.rank=run.on?0:now.done?2:1;dream.say=walk.skin==='red'?'Рыжик хочет скатиться с крыши!':'Винтер хочет скатиться с крыши!';return dream
  }
  // A finger on the shed or on the drift, from where he can see it.
  const touch=[{x:-8.9,y:2.3,z:10.3,r:64,tap:start},{x:-9,y:2.3,z:11.6,r:64,tap:start},{x:drift.x,y:.5,z:drift.z,r:52,tap:start}];
  const things=()=>ready()&&gap(cat,shed2)<15?touch:none,shed2={x:-8.6,z:10.4};
  function tap(q){
    if(walk.who==='dog'&&dog.part){if(q&&gap(q,drift)<1.8){dig();return true}return false}
    if(arms&&arms.mine&&walk.who==='girl'){if(q&&gap(q,posts.girl)<1.6){girl.cheer=.6;return true}drop(true);return false}
    if(!run.on)return false;
    if(run.phase==='run')return !!q&&gap(q,shed2)<2.6;
    if(run.phase==='after'){if(q&&gap(q,shed2)<2.6){again();return true}quit();return false}
    press();return true
  }
  function jump(){
    if(walk.who==='dog'&&dog.part){dig();return true}
    if(arms&&arms.mine&&walk.who==='girl'){girl.cheer=1;return true}
    if(!run.on)return false;
    if(run.phase==='run'||run.phase==='after'){quit();return false}
    // From the ridge right over the edge.
    if(run.phase==='top')run.up=true;
    press();return true
  }
  // Whatever was going on is over: down on the ground, the holes stay.
  function release(){
    const h=me(),was=run.on;quit();
    if(h==='dog'&&dog.part)letGo(4,true);if(h==='girl'&&girl.part)letGo(5,true);
    for(const q of ['cat','red']){const a=game.acts[q];if(!a)continue;const b=body(q);if(mine(b)||q===h){game.acts[q]=null;bare(b);if(mine(b)&&b===cat)ground(b,a.kind==='dive'?a:{ox:stand.x,oz:stand.z});if(a.card===4)undoFriend(dog);if(a.card===5)undoFriend(girl)}}
    if(was)tell(4);if(arms&&arms.mine)drop(true);
    for(const a of [girl,dog])if(a.part)undoFriend(a);else if(a.fun&&a.fun.slide)bare(a)
  }
  function hear(h,kind,...v){
    const b=body(h);
    if(kind===5){if(h==='girl'&&h!==me()){if(v[0])arms={on:true,mine:false,t:0};else if(arms&&!arms.mine)drop(false)}return}
    if(kind===7){if(v[0]===4||v[0]===5)letGo(v[0]);return}
    if(kind===8){if(h==='dog')dig(false);return}
    if(kind===6){if(!game.prints.length)for(const n of v)for(const m of [floor(n/1000),n%1000])if(m>0)print(unpack(m));return}
    if(h!=='cat'&&h!=='red'||h===me()||!b)return;
    // The same word twice is one word.
    const same=game.acts[h];if(same&&(kind===1&&same.kind==='climb'&&same.x0===v[3]&&same.z0===v[4]||kind===2&&same.kind==='dive'&&same.x1===v[1]&&same.z1===v[2]&&same.t<2))return;
    if(kind===1)game.acts[h]={hero:h,kind:'climb',t:v[0]?moves.seat-.02:0,z:v[1],hang:v[2],top:shed.x+.06,x0:v[3],z0:v[4],h0:v[5],rate:1,cue:0};
    else if(kind===2)launch(h,v[0],v[1],v[2],v[3],v[4]%2,v[5],floor(v[4]/2));
    else if(kind===3){const a=game.acts[h];if(a&&v[0])emit('wiggle',{hero:h,n:0,x:b.x,y:b.y,z:b.z});else if(a)a.rate=min(most(a),(a.rate||1)+.12)}
    else if(kind===4){const a=game.acts[h];if(a){game.acts[h]=null;bare(b);if(a.card===4)undoFriend(dog);if(a.card===5)undoFriend(girl)}}
  }
  // Whoever comes later sees the holes of the others. One of us tells him, that is enough.
  function greet(h){
    const first=['girl','dog','cat','red'].filter(q=>q!==h&&live(q))[0];
    if(first!==me()||!game.prints.length)return;
    const l=game.prints.map(pack),n=[];for(let i=0;i<l.length;i+=2)n.push(l[i]*1000+(l[i+1]||0));tell(6,...n)
  }
  // A live girl holds her arms open herself.
  const has=b=>{
    if(b===cat)return run.on&&run.phase!=='after'||!!own();
    if(b===girl&&arms&&arms.mine)return true;
    if(b.part)return true;
    // Whoever looks on stays where he is until the joke is over.
    let show=false;for(const h of ['cat','red'])if(game.acts[h])show=true;
    return show&&(b===girl||b===dog)&&led(b)&&gap(walk.lead(),drift)<8.5
  };
  // Whoever is too small for the roof waits before the drift, in the first row: there he creeps out.
  const below={x:-6.1,z:8.95},mound=[-.28,.28].map(x=>({x:drift.x+x,z:drift.z,r:drift.rz-.02}));
  function post(b){
    if(b===cat&&run.on&&run.phase!=='after')return below;
    for(const h in game.acts)if(game.acts[h]&&body(h)===b)return below;
    return null
  }
  return Object.assign(game,{body,entry,post,lumps:()=>mound,force(c){forced=c},offers,busy:()=>run.on||!!arms&&arms.mine&&walk.who==='girl'||walk.who==='dog'&&!!dog.part,prompt,wish,has,tick,jump,tap,things,release,hear,greet,gone(h){if(!game.acts[h]||h===me())return;game.acts[h]=null;const b=body(h);bare(b);if(b&&mine(b)&&b.y>.5)ground(b,null)},start,press,run,
    voice(){if(run.on&&run.phase==='top'){run.idle=0;emit('answer',{x:girl.x,y:1.2,z:girl.z});if(led(girl))girl.wave=1.1}return false},
    view:()=>lens})
}
