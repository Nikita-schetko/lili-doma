import {long,more} from './films-more.js';
import {clamp,turn} from '../navigation.js';

// The little films of the pranks, see antics.js: who does what at which moment. Each one
// is told like a joke: he gets ready, he touches, the other one answers, both enjoy it.
// No three.js here: a film only fills numbers. `o` moves the whole body, `f` is what face
// and limbs act (see `plain`), and `o.touch` says which part of him belongs on which part
// of the friend. How a tongue finds a cheek is the business of touch.js and the models.
const {PI,sin,cos,abs,min,max,hypot,atan2}=Math;
const smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};
const go=(t,a,b)=>smooth((t-a)/(b-a));
const bump=(t,a,b)=>t<=a||t>=b?0:sin(PI*(t-a)/(b-a));
const hold=(t,a,b,e=.18,l=e)=>smooth((t-a)/e)*smooth((b-t)/l);
const mix=(a,b,k)=>a+(b-a)*k;

export const length={sniff:3.4,five:4.6,clap:1.7,lick:4.3,tail:3.7,shake:3.4,boo:2.3,hug:3.6,belly:4.4,heap:4,ball:.8,splat:2.2,bow:1.1,brr:.8,rub:3.4,carry:5,drench:3.2};
for(const k in long)length[k]=long[k];

// The strokes of a tongue: when each begins, and how long it takes.
const strokes={dog:[[.75,.52],[1.45,.52],[2.15,.72]],cat:[[.62,.95],[1.75,.72]],puss:[[.6,.24],[.88,.24],[1.16,.24],[1.44,.24],[1.72,.24],[2,.24],[2.28,.24]]};
export const licks=(from,to)=>from!=='dog'?strokes.puss:to==='girl'?strokes.dog:strokes.cat;
// Which stroke it is now, from 0 to 1, or -1 between two of them.
function stroke(list,t){for(const [a,d] of list)if(t>=a&&t<a+d)return (t-a)/d;return -1}
// How far the head has come back since the last stroke, 0 to 1. Before the first one it is there.
function rest(list,t){let end=-1;for(const [a,d] of list)if(t>=a+d)end=a+d;return end<0?1:smooth((t-end)/.16)}
export const twist=[.62,2.24];
export const whirl=[.62,2.45];
const spin=t=>PI*6*smooth((t-whirl[0])/(whirl[1]-whirl[0]));

// `me` and `he` are the two bodies, `h` and `e.to` their names. `e.eye` is 1 or -1: on which
// of his own sides the lens stands. Like actors they turn a little towards it.
export function play(h,e,o,f,me,he){
  const {kind,role,t,x,to}=e,girl=h==='girl',dog=h==='dog',a=role==='a',L=length[kind];
  const dx=he?he.x-me.x:0,dz=he?he.z-me.z:0,d=hypot(dx,dz)||1,ux=dx/d,uz=dz/d,pup=to==='dog',kid=to==='girl';
  f.k=min(smooth(t/.16),smooth((L-t)/.22));
  // Turned to the friend whatever his heading is, and as near as the joke needs.
  const face=k=>{if(he)o.yaw+=turn(me.heading,atan2(dx,dz))*k};
  const near=(want,k)=>{if(he){const s=clamp(d-want,-.5,.75)*k;o.dx+=ux*s;o.dz+=uz*s}};
  // Both turn together round the middle between them, so that her face is seen and not her hat.
  const pivot=(angle,k)=>{
    if(!he)return;
    const w=angle*(girl?eye:-eye)*k,c=cos(w)-1,s=sin(w),x=-dx/2,z=-dz/2;
    o.dx+=x*c+z*s;o.dz+=z*c-x*s;o.yaw+=w
  };
  const touch=(i,by,k,at,n=-1,rise=0,ahead=0)=>{const q=o.touch[i];q.by=by;q.k=k;q.to=to;q.at=at;q.n=n;q.dy=rise;q.dz=ahead};
  const low=girl||kid,eye=e.eye||1;

  if(kind==='lick'){
    const list=licks(a?h:to,a?to:h),u=stroke(list,t),r=rest(list,t),on=u<0?0:sin(PI*u),last=list[list.length-1],end=last[0]+last[1];
    const s=hold(t,.05,end+.1,.42,.3);
    face(go(t,0,.3)*go(L-t,0,.3));
    o.yaw+=(a?.2:.32)*eye*s;
    if(a&&dog){
      // Bouncing up to her, then with the whole length of the tongue.
      near(kid?.53:.62,s);o.y+=.07*bump(t,.02,.3);
      const w=go(t,.35,.7)*go(end+.12-t,0,.2);
      f.wag=1;f.shut=.55*w;f.tongue=max(w*(u<0?mix(1,.75,r):1),.45*hold(t,end+.1,L,.2));f.mouth=.35+.35*w;
      f.lap=u<0?mix(1,-1,r):mix(-1,1,smooth(u*1.05));f.hx=(u<0?mix(-.22,.18,r):mix(.18,-.22,u))*w;
      if(kid){f.rear=.7*hold(t,.3,end+.12,.35);f.hands=hold(t,.3,end+.12,.32);touch(1,'hands',f.hands,'knee',-1,.06)}
      else f.neck=.2*w;
      touch(0,'aim',w,kid?'cheek':'brow',kid?1:-1,u<0?mix(.075,-.08,r):mix(-.08,.075,u));
      // Proud of it, panting.
      const p=go(t,end+.15,end+.5);f.sit=p*go(L-t,0,.3);f.hz+=.22*p*sin((t-end)*3);f.hy+=.7*eye*p*go(L-t,0,.3);f.droop=.25*p
    }else if(a){
      // A cat does it quickly, neatly and many times.
      near(kid?.46:pup?.6:.5,s);
      const w=go(t,.25,.55)*go(end+.1-t,0,.18);
      f.shut=.8*w;f.tongue=w*(u<0?.4:1);f.lap=u<0?-1:mix(-1,1,smooth(u*1.1));f.wag=.8;f.neck=.25*w;
      if(kid||pup){f.rear=.9*hold(t,.2,end+.1,.3);f.hands=hold(t,.24,end+.1,.24);touch(1,'hands',f.hands,kid?'knee':'nose',-1,kid?.05:-.16)}else f.sit=.5*w;
      touch(0,'aim',w,kid?'nose':pup?'nose':'crown',-1,u<0?-.012:mix(-.02,.03,u));
      const p=go(t,end+.1,end+.4);f.sit=max(f.sit,p*go(L-t,0,.3));f.tongue=max(f.tongue,.6*bump(t,end+.35,end+.75));f.lap=max(f.lap,sin(PI*clamp((t-end-.35)/.4,0,1)))
    }else if(girl){
      // Her head goes along with every stroke. She squeezes her eyes shut and laughs.
      const big=u<0?0:on*(pup?1:.35);
      f.kneel=hold(t,.02,L-.02,.4,.45);f.lean=.1*s-.1*big;f.shut=hold(t,.62,end+.15,.12);f.laugh=hold(t,.7,L-.15,.2);
      f.hy=-.22*hold(t,.5,end+.1,.2)*(pup?1:0)-.12*big;f.hz=.32*big;f.hx=-.26*big-.03;f.neck=-.06*big;
      if(pup){f.wipe=clamp((t-end-.2)/1.05,0,1);if(f.wipe>=1)f.wipe=0}
    }else if(pup||!dog){
      // The cat under a tongue as big as his face: squashed, combed upwards and offended.
      const big=pup?1:.4;
      f.sit=hold(t,.05,L-.05,.3);f.shut=hold(t,.45,end+.02,.12);f.droop=hold(t,.5,end+.3,.15);f.squash=-.55*on*big;
      f.hx=(u<0?-.34*(1-r):mix(.42,-.34,u)*min(1,u*7))*big+.1*s*(1-big);f.neck=-.4*hold(t,.5,end,.15)*big;f.hz=(pup?.1:.34)*(u<0?.4:1)*hold(t,.5,end,.2);
      if(pup){const w=hold(t,end+.06,end+.78,.07,.12);f.wide=w;f.puff=.3*w;f.neck+=.4*w;f.hy=.8*eye*w;f.twist=t>end+.78&&t<L-.12?(t-end-.78)/(L-.12-end-.78):0;f.sit*=1-go(t,end+.6,end+.8)}else{f.mouth=0;f.wag=1;f.rub=-.45*hold(t,end,L-.1,.25)}
    }else{
      // Lili bends down to him, cross-eyed with tenderness, and licks her own nose afterwards.
      f.sit=hold(t,.1,L-.1,.35);f.neck=.15*s;f.hx=.34*s+.06*on;f.shut=.7*hold(t,.6,end,.15);f.wag=1;f.droop=.4*s;
      const p=bump(t,end+.1,end+.62);f.tongue=p;f.lap=mix(-1,1,clamp((t-end-.1)/.5,0,1));f.mouth=.3*p;f.wide=.6*hold(t,end+.05,L-.2,.1)
    }
  }else if(kind==='shake'){
    // First the sly look at the friend, then everything flies.
    const w=clamp((t-twist[0])/(twist[1]-twist[0]),0,1);
    if(he&&he!==me)f.hy=clamp(turn(me.heading,atan2(dx,dz)),-.9,.9)*hold(t,.02,.6,.14);
    f.wide=.6*hold(t,.05,.5,.1);f.mouth=.3*hold(t,.05,.55,.12)+.75*hold(t,twist[1]+.1,L,.2);f.squash=-.45*bump(t,.3,twist[0]+.12);
    f.twist=w<1?w:0;o.spray=f.twist;o.snow=t<twist[1]?1:0;
    const p=go(t,twist[1],twist[1]+.25)*go(L-t,0,.35);f.puff=p;f.tongue=.5*p;f.wag=p;f.hz=.16*p*sin((t-twist[1])*5);f.squash+=.35*bump(t,twist[1],twist[1]+.3)
  }else if(kind==='drench'){
    // Everything lands on the friend: he hides, then he shakes it off or brushes it away.
    const s=hold(t,.05,1.55,.12,.25),after=go(t,1.55,1.8);
    face(.9*go(t,0,.2)*go(L-t,0,.3));o.yaw+=.4*eye*hold(t,.05,L-.05,.2,.3);
    if(girl){f.shield=s;f.turnaway=-.3*s;f.shut=.25+.75*hold(t,.35,1.5,.1);f.shut*=hold(t,.05,1.8,.1);f.lean=-.3*s;f.laugh=hold(t,.7,L-.1,.25);f.brush=clamp((t-1.65)/1.3,0,1);if(f.brush>=1)f.brush=0;f.hx=-.1*s+.05*s*sin(t*21)}
    else if(dog){f.shut=s;f.droop=s;f.hx=.3*s;f.neck=-.4*s;f.squash=-.25*s;f.twist=t>1.6&&t<3.05?(t-1.6)/1.45:0}
    else{
      f.droop=s;f.shut=s;f.squash=-.45*s;f.neck=-.7*s;f.hy=.5*s*(x&1?1:-1);f.wide=hold(t,1.6,2.25,.07,.15);f.puff=.35*after;f.arch=.25*hold(t,1.55,2.2,.1);
      f.twist=t>2.15&&t<L-.05?(t-2.15)/(L-2.2):0
    }
  }else if(kind==='sniff'){
    const s=hold(t,.02,1.45,.35,.2),q=.5+.5*sin(t*21),show=!kid&&!girl;
    if(kid&&a){
      // Her hand first, then the tip of her nose.
      near(dog?.72:.56,hold(t,0,2.6,.4));face(go(t,0,.3));f.neck=.35+.25*q*s;f.wag=1;f.hx=.05*q;
      touch(0,'aim',hold(t,.2,1.5,.25),'palm',0,.03+.012*q);
      if(t>1.5){f.rear=(dog?.42:.75)*hold(t,1.5,2.5,.22);f.hands=f.rear;touch(1,'hands',f.rear,'knee');touch(0,'aim',hold(t,1.62,2.45,.18),'nose',-1,.0)}
      f.shut=.6*hold(t,1.75,2.4,.12);f.sit=max(f.sit,go(t,2.55,2.9)*go(L-t,0,.3))
    }else if(girl){
      f.kneel=hold(t,0,L-.02,.38,.4);f.right=hold(t,.1,1.5,.25);f.rx=-.08;f.ry=.46;f.rz=.42;face(go(t,0,.3)*go(L-t,0,.3));
      f.hx=.16*(1-go(t,1.4,1.7));f.shut=hold(t,1.72,2.5,.1);f.laugh=hold(t,1.75,L-.1,.2);f.neck=-.2*hold(t,1.7,2.4,.12);f.wide=.5*hold(t,.3,1.4,.2)
    }else{
      // Nose to nose. Then he who was asked shows the other end, as dogs do.
      near(dog&&!pup||!dog&&pup?.74:pup?.9:.56,a?hold(t,0,L-.3,.35):0);
      const back=he?turn(me.heading,atan2(dx,dz)):0,round=a?0:PI*(go(t,1.4,1.75)-go(t,2.55,2.85));
      o.yaw+=back*go(t,0,.3)*go(L-t,0,.3)+round;o.pace=a?0:.35*(bump(t,1.4,1.78)+bump(t,2.52,2.88));
      f.wag=1;f.neck=(.3+.3*q)*s;f.hx=.04*sin(t*21)*s;f.wide=a?0:.7*hold(t,.4,1.3,.1);
      // Only one of the two reaches out, or both would chase each other's nose.
      if(a)touch(0,'aim',hold(t,.15,1.4,.22),'nose',-1,0);else f.hx+=(pup&&!dog?-.25:!pup&&dog?.3:0)*s;
      if(a&&t>1.5){f.neck=.3+.4*q;touch(0,'aim',hold(t,1.72,2.45,.16),'tail',-1,pup?-.1:-.06)}
      if(!a){f.hy=.9*hold(t,1.85,2.5,.14);f.wide=max(f.wide,hold(t,1.9,2.5,.1));o.y+=.09*bump(t,2.52,2.86)}
    }
    if(x&1&&a){const k=bump(t,2.5,2.78),j=bump(t,2.76,3.15);f.hx+=-.5*k+.6*j;f.shut=max(f.shut,k,j);f.mouth=max(f.mouth,.5*k);f.squash=.3*k-.4*j;o.f+=-.05*j}
  }else if(kind==='five'){
    if(!a)return;
    const s=hold(t,.05,L-.1,.24);
    f.sit=girl?0:s;f.mouth=.3*s;f.wag=s;
    if(girl){f.kneel=kid?0:s;f.right=s;f.flat=s;f.rx=-.13+.02*sin(t*6);f.ry=.98-.35*f.kneel;f.rz=.35;f.wide=.3*s}
    else{f.paw=s;f.px=dog?-.1:-.05;f.py=(dog?.53:.4)+.02*sin(t*7);f.pz=dog?.36:.27}
  }else if(kind==='clap'){
    // Once high, once low, and a hop for joy.
    const up=hold(t,.02,.98,.14),h1=bump(t,.18,.46),h2=bump(t,.52,.86),wind=bump(t,0,.24);
    face(go(t,0,.15)*go(L-t,0,.2));near(low?(dog||pup?.74:.6):dog!==pup?.64:.54,a?hold(t,0,1.1,.16):0);
    if(girl){f.kneel=kid?0:hold(t,0,1.15,.16);f.right=up;f.flat=1;f.laugh=go(t,.3,.45)*go(L-t,0,.2);f.lean=-.25*wind;o.cheer=.9*bump(t,1.05,L)}
    else{f.sit=.9*hold(t,0,1,.12);f.paw=up;f.mouth=.8*go(t,.32,.45)*go(L-t,0,.2);f.wag=1;f.tongue=dog?.4*go(t,.5,.8)*go(L-t,0,.2):0;o.y+=.16*bump(t,1.02,1.42);f.squash=.4*bump(t,1,1.4)-.35*bump(t,1.4,L)}
    touch(0,girl?'right':'paw',up*max(.35,h1,h2),'mid',-1,mix(low?.58:dog||pup?.5:.42,low?.34:.24,go(t,.5,.62)))
  }else if(kind==='tail'){
    // He bites into the brush, she turns round and round, and he flies behind her like a flag.
    const r=spin(t),v=bump(t,whirl[0],whirl[1]),after=hold(t,whirl[1],L-.1,.12,.4),wob=sin((t-whirl[1])*7.5)*after;
    if(a){
      const s=go(t,.28,.5)*go(whirl[1]+.05-t,0,.16),base=he?he.heading:me.heading,far=.74+.2*v,at=base+PI+r;
      if(he){o.dx+=(he.x+sin(at)*far-me.x)*s;o.dz+=(he.z+cos(at)*far-me.z)*s;o.yaw+=turn(me.heading,at+PI)*s}
      o.y+=.16*bump(t,.24,.5)+(.1+.2*v)*s+.14*bump(t,whirl[1],whirl[1]+.3);
      f.squash=-.35*bump(t,0,.26)-.4*bump(t,whirl[1]+.28,whirl[1]+.52);f.bow=.6*bump(t,0,.3);f.cling=s;f.wide=max(s,.4*after);f.mouth=.5*s;touch(0,'hands',s,'tail');
      f.sit=after;f.hz=.32*wob;f.hy=.2*after*cos((t-whirl[1])*7.5);o.dizzy=after
    }else{
      o.yaw+=r;o.pace=.8*v;o.y+=.03*abs(sin(t*15))*v;o.roll=-.1*v;
      f.wide=hold(t,.3,whirl[1],.08);f.hy=.7*hold(t,.3,whirl[1],.12);f.mouth=.5*v;f.wag=t<whirl[0]?1:0;f.hz=.3*wob;f.tongue=.7*after;f.sit=.8*go(t,whirl[1]+.15,whirl[1]+.4)*go(L-t,0,.35);o.roll+=.07*wob;o.dizzy=after
    }
  }else if(kind==='boo'){
    if(a){
      const s=hold(t,0,.75,.08,.2),j=bump(t,0,.42);
      if(girl){f.right=f.left=s;f.flat=1;f.rx=-.24;f.lx=.24;f.ry=f.ly=1.02;f.rz=f.lz=.2;f.lean=.35*s;f.mouth=s}
      else{o.y+=.16*j;f.rear=.8*s;f.hands=s;f.hh=dog?.78:.5;f.hd=dog?.34:.2;f.mouth=s;f.wide=s}
      f.laugh=girl?hold(t,.8,L-.1,.2):0;if(!girl){f.bow=hold(t,.95,L-.15,.2);f.wag=1;f.mouth=max(f.mouth,.7*f.bow);f.tongue=dog?.5*f.bow:0}
      o.f+=.12*s
    }else{
      const j=bump(t,.1,.72),s=hold(t,.08,1.05,.05,.25),p=go(t,1.1,1.35)*go(L-t,0,.25);
      o.y+=(girl?.13:.5)*j;f.wide=s;f.squash=.4*j-.5*bump(t,.7,.92);
      if(girl){f.right=f.left=s;f.flat=1;f.rx=-.2;f.lx=.2;f.ry=f.ly=1.0;f.rz=f.lz=.16;f.lean=-.4*s;f.mouth=.8*s;f.laugh=p}
      else{f.arch=dog?0:s;f.puff=s;f.droop=.6*s;o.roll=.06*sin(t*38)*hold(t,.7,1.1,.06);f.mouth=dog?.5*s:.3*s;f.bow=.8*p;f.wag=p;if(dog)o.shake=.4*sin(t*44)*bump(t,1,1.3)}
      // Round to the one who did it.
      face(go(t,.5,.95)*go(L-t,0,.25))
    }
  }else if(kind==='hug'){
    const s=hold(t,.05,L-.1,.45,.4),sway=sin(t*2.9)*hold(t,.6,L-.4,.4),press=.5+.5*sin(t*5.8);
    face(go(t,0,.3)*go(L-t,0,.3));
    if(a)near(kid?.5:pup?.66:.5,s);
    // From the side, both a little open to the lens: her cheek on the curls, and two faces.
    pivot(.12,s);o.yaw+=(girl?eye>0?.30:.44:.10)*eye*s;
    if(girl&&!kid){f.kneel=s;f.over=-eye;f.hug=hold(t,.35,L-.25,.4,.35);touch(0,'hug',f.hug,'collar');f.shut=.9*hold(t,.8,L-.5,.25);f.hz=.16*sway+eye*(eye>0?.1:.24)*s;f.hx=-.34*f.hug;f.hy=.8*eye*f.hug;f.lean=-.12*s;f.laugh=.45*f.shut}
    else if(girl){f.hug=hold(t,.3,L-.25,.4,.35);touch(0,'hug',f.hug,'collar');f.shut=.9*f.hug;f.hz=.2*s*(a?1:-1);f.laugh=.3*f.shut}
    else{f.sit=s;f.shut=.95*hold(t,.7,L-.5,.25);f.hz=.22*eye*s-.12*sway;f.hx=-.12*s;f.neck=(dog?-.22:.3)*s;f.droop=.5*s;f.wag=1;f.squash=-.12*press*f.shut-(dog?.25*s:0);f.tongue=dog?.35*f.shut:0;f.mouth=dog?.3*f.shut:0}
    o.roll+=.05*sway*(a?1:-1)
  }else if(kind==='carry'){
    // Up into her arms, a dance with him, and gently down again. Either of them may begin.
    const up=go(t,.75,1.25)*go(4.2-t,0,.45);
    if(girl){
      face(go(t,0,.3)*go(L-t,0,.3));near(.5,hold(t,.05,L-.2,.35));
      f.kneel=max(hold(t,0,1.15,.35,.4),hold(t,3.75,L-.02,.3,.35));
      // Both hands take him by his sides and go up and down with him. Half way he turns round: over his back then.
      const v=up*(1-up);f.left=f.right=max(hold(t,.2,1.22,.3,.2),hold(t,3.78,4.45,.2,.25));
      f.rx=-.125;f.lx=.125;f.ly=.29+.39*up;f.ry=f.ly-.2*v;f.lz=.43-.07*up-.6*v;f.rz=f.lz+.12*v;
      f.cuddle=go(t,.7,1.1)*go(4.3-t,0,.4);const dance=hold(t,1.4,3.7,.4);
      f.shut=.95*hold(t,1.7,3.5,.25);f.laugh=.5*hold(t,1.2,3.6,.3);o.roll+=.075*sin(t*3.6)*dance;o.yaw+=.4*sin(t*1.8)*dance;f.hz=.14*dance*sin(t*3.6+.6);f.hx=.12*dance
    }else{
      o.carry=up;f.held=up;f.shut=.95*hold(t,1.4,3.7,.25);f.wag=.6;f.droop=.25*up;f.sit=max(hold(t,.05,.8,.25),go(t,4.4,4.65)*go(L-t,0,.25));f.hz=.18*up*sin(t*1.8);f.kick=.3*up*sin(t*3.6);
      f.hx=-.15*hold(t,.2,.9,.2);f.wide=.5*bump(t,.75,1.35)
    }
  }else if(kind==='belly'){
    // On her back. The hand goes round in circles, and one hind leg cannot keep still.
    const s=hold(t,.12,L-.12,.5,.5),r=hold(t,.75,L-.75,.25);
    face(go(t,0,.3)*go(L-t,0,.3));pivot(.8,hold(t,.05,L-.05,.5,.5));
    if(girl){near(pup?.62:.48,hold(t,.05,L-.15,.4));f.kneel=hold(t,0,L-.02,.4,.45);f.right=hold(t,.5,L-.55,.3);f.left=pup?hold(t,.6,L-.6,.3):0;const q=t*9;touch(0,'right',f.right,'belly',-1,.02,.05*sin(q));touch(1,'left',f.left,'chest',-1,.07,.03*cos(q));f.lean=.25*s;f.laugh=hold(t,1.1,L-.2,.3);f.hx=-.22*r;f.hz=.1*sin(t*4)*r}
    else{f.back=s;f.hy=eye*(dog?.6:.9);o.yaw+=eye*1.15*s;f.kick=sin(t*(dog?25:19))*r;f.shut=.95*r;f.mouth=.55*r;f.tongue=dog?.8*r:.35*r;f.hz=.2*r*sin(t*3);f.wag=1;f.droop=.6*s}
  }else if(kind==='rub'){
    const s=hold(t,.05,L-.1,.3,.35);
    if(a){
      // There along him, a turn, and back again: past her legs, or under the chin of a friend.
      const w=kid?.27:pup?.3:.24,u=clamp((t-.35)/2.5,0,1),far=clamp(d-(kid?.02:.3),0,.75),v=u<.5?smooth(u*2.0):smooth((1-u)*2.0),side=x&1?1:-1;
      const along=v*far*(kid?1.35:1),off=side*w*sin(PI*min(1,v*1.25)*.5),turnd=PI*go(u,.42,.58);
      o.dx+=ux*along+uz*off;o.dz+=uz*along-ux*off;face(1*go(t,0,.25)*go(L-t,0,.25));o.yaw-=turnd*side;
      o.pace=.42*hold(t,.35,2.95,.15);f.rub=side*mix(1,-1,go(u,.42,.58))*hold(t,.6,2.7,.25);f.shut=.9*hold(t,.7,2.6,.2);f.wag=1;f.neck=.2*s
    }else if(girl){f.hx=.42*s;f.hy=.35*sin((t-.4)*2.4)*s;f.laugh=.6*hold(t,.7,L-.2,.3);f.right=hold(t,.6,2.7,.35);touch(0,'right',f.right,'back',-1,.05);f.lean=.45*f.right}
    else{f.sit=dog?s:.8*s;f.shut=.8*hold(t,.7,2.6,.25);f.neck=.2*s;f.hx=dog?.35*s:.05;f.hy=.4*sin((t-.4)*2.4)*s;f.hz=.25*s*sin(t*2.4);f.wag=1;f.rub=dog?0:.5*hold(t,.7,2.6,.25);f.tongue=dog?.6*bump(t,2.6,3.1):0;f.lap=mix(-1,1,clamp((t-2.6)/.5,0,1))}
  }else if(kind==='heap'){
    // A picture for the child: all of them run up, squeeze in beside each other with their faces
    // to the lens, one hop, and click. `e.spot` is his place in it, `e.n` the side of the middle
    // he sits on, `e.right` and `e.left` whom her arms are for, see row() in antics.js.
    const p=e.spot||{x:me.x,z:me.z,h:me.heading},n=e.n||0,far=hypot(p.x-me.x,p.z-me.z),reach=min(1,1.2/(far||1)),X=(p.x-me.x)*reach,Z=(p.z-me.z)*reach,w=go(t,.04,.66)*go(L-t,0,.46),s=hold(t,.42,L-.12,.32,.34),press=hold(t,.8,L-.45,.25),b=bump(t,1.12,1.5),click=hold(t,1.55,2.45,.1,.2);
    o.dx+=X*w;o.dz+=Z*w;o.pace=min(1,far*1.5)*max(bump(t,.02,.72),.7*bump(t,L-.5,L));
    o.yaw+=turn(me.heading,p.h)*go(t,.16,.72)*go(L-t,0,.42)-.26*n*s;
    o.dx-=.035*n*press*cos(p.h);o.dz+=.035*n*press*sin(p.h);
    f.squash=.3*b-.26*bump(t,.62,1.1)-.25*bump(t,1.48,1.75);o.y+=.08*b;f.shut=.9*hold(t,.9,1.5,.14,.08)+.5*bump(t,2.6,3.2);f.wag=1;f.wide=.35*click;
    f.hy=.2*n*s;f.hz=.20*n*press+.05*sin(t*4+n)*press;
    if(girl){
      f.kneel=hold(t,.28,L-.02,.36,.42);f.laugh=press;f.hx=-.08*press;
      f.hz=(e.right==='dog'?.15:e.left==='dog'?-.15:e.right&&!e.left?.12:e.left&&!e.right?-.12:0)*press+.05*sin(t*4)*press;
      // An arm round each of them. A hand that has nobody waves.
      const arm=hold(t,.55,L-.36,.32,.28),hail=hold(t,1.3,2.7,.25);
      if(e.right){touch(0,'right',arm,e.right==='dog'?'nape':'back',-1,.02);o.touch[0].to=e.right;f.right=arm}else{f.right=hail;f.flat=hail;f.rx=-.27;f.ry=.92+.03*sin(t*13);f.rz=.12}
      if(e.left){touch(1,'left',arm,e.left==='dog'?'nape':'back',-1,.02);o.touch[1].to=e.left;f.left=arm}else{f.left=hail;f.flat=hail;f.lx=.27;f.ly=.92+.03*sin(t*13);f.lz=.12}
    }else{f.sit=s*(1-.6*b);f.mouth=.6*press;f.tongue=dog?.55*press:0;f.neck=.15*press;f.droop=.25*press;f.hx=-.10*press}
  }else if(kind==='ball'){
    // Wherever he runs, he looks to whom he throws.
    if(he)face(.9*go(t,0,.12)*go(L-t,0,.3));
    if(girl)o.throw=clamp(t/.78,0,1);
    else{f.k=smooth(t/.08)*smooth((L-t)/.2);f.squash=-.3*bump(t,0,.2)+.3*bump(t,.18,.5);f.paw=hold(t,.05,.55,.1);f.px=mix(-.12,.04,go(t,.12,.4));f.py=mix(dog?.3:.2,dog?.6:.44,go(t,.1,.35));f.pz=mix(.16,dog?.5:.34,go(t,.12,.35));o.y+=.1*bump(t,.15,.55);f.wide=.5}
  }else if(kind==='splat'){
    const s=hold(t,0,.55,.05,.15);
    f.k=smooth((L-t)/.2);f.shut=s;f.squash=-.5*bump(t,0,.3);f.droop=s;f.neck=-.4*s;
    if(girl){f.mouth=.6*s;f.laugh=hold(t,.5,L-.1,.2);f.brush=clamp((t-.6)/.9,0,1);if(f.brush>=1)f.brush=0;f.lean=-.3*s}
    else if(dog)f.twist=t>.5&&t<2.1?(t-.5)/1.6:0;
    else{f.wide=hold(t,.5,1.05,.06);f.twist=t>1&&t<2.1?(t-1)/1.1:0}
  }else if(kind==='brr'){
    const s=bump(t,.03,.8);f.k=min(1,s*3);f.wide=s;f.mouth=.5*s;if(girl)f.laugh=s;else{f.puff=.5*s;f.wag=1}
  }else if(kind==='bow'){
    const s=hold(t,0,L-.05,.12,.2);o.y+=girl?.05*bump(t,.05,.45):.14*bump(t,.05,.5);f.squash=.35*bump(t,.05,.5)-.35*bump(t,.5,.75);f.hz=.25*sin(t*8)*s;f.wag=1;
    if(girl)f.laugh=s;else{f.mouth=.5*s;f.shut=.6*hold(t,.55,L-.05,.1)}o.yaw+=.35*sin(t*6)*s
  }else if(more[kind])more[kind]({h,e,o,f,me,he,t,L,x,to,a,girl,dog,pup,kid,d,eye,near,face,pivot,touch})
}
