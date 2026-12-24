import {clamp,turn} from '../navigation.js';

// The little films of «Где моя девочка?», see paws.js, told like those in films.js. cover: Lili
// puts both paws over her eyes and may not look. tumble: found! She leaps at the girl, both
// roll into the grass and there is one long lick over the whole laughing face. kneel: the same
// where the ground is hard: she goes down on her knees with open arms, and Lili flies into them.
const {PI,sin,cos,abs,min,max,atan2}=Math;
const smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};
const go=(t,a,b)=>smooth((t-a)/(b-a));
const bump=(t,a,b)=>t<=a||t>=b?0:sin(PI*(t-a)/(b-a));
const hold=(t,a,b,e=.18,l=e)=>smooth((t-a)/e)*smooth((b-t)/l);
const mix=(a,b,k)=>a+(b-a)*k;

export const liliLong={cover:9,tumble:7.4,dare:3.6,kneel:5};
// How far beside the girl who lies in the grass Lili stands, in metres.
const beside=.50;
// The strokes of the tongue: when each begins and how long it takes.
export const kisses=[[1.62,.46],[2.3,.5],[3.05,.95]];

// She lies with her head far behind her heels: the lens, which looks at the middle between `own`
// and `seen`, moves along while she is down.
export function lying(seen,own,g,t){const k=go(t,.7,1.5)*(1-go(t,4.5,5.4));seen.x+=(2*g.x-own.x-seen.x)*k;seen.z+=(2*g.z-own.z-seen.z)*k}

export const liliFilms={
  cover({f,o,t,L}){
    const s=hold(t,0,L,.34,.3),w=hold(t,.12,L-.05,.3,.26);
    f.k=min(smooth(t/.12),smooth((L-t)/.2));
    // Down on her elbows, a paw over each eye, and the tail stays up and goes to and fro.
    f.bow=s;f.hands=w;f.hh=.31;f.hd=.34;f.hx=.92*w;f.neck=-.6*w;f.shut=w;f.droop=.35*w;f.wag=.75;o.y-=.055*w;o.pitch+=.10*w;
    f.hz=.06*sin(t*2.3)*w
  },
  // «Мне спрятаться, а тебе не смотреть!» Both hands over her eyes, a look between them, and
  // then a finger at Lili: you!
  dare({o,f,t,L,eye}){
    const s=hold(t,.02,1.75,.3,.22),peep=hold(t,1.05,1.7,.14),show=hold(t,1.8,L-.1,.24,.35),q=sin(t*5);
    f.k=min(smooth(t/.14),smooth((L-t)/.25));
    f.right=max(s,show);f.left=s;f.flat=s*(1-show);f.lean=.45*show;f.hx=.04*s-.06*show;f.hz=.10*q*s+.16*eye*show;
    const x=mix(.055,.118,peep),y=1.12,z=.14;
    f.lx=x;f.ly=y;f.lz=z;f.rx=mix(-x,-.06,show);f.ry=mix(y,.80+.02*sin(t*9),show);f.rz=mix(z,.46,show);
    f.shut=s*(1-peep);f.wide=.8*peep;f.laugh=max(.35*s,.75*show);o.y+=.05*bump(t,1.78,2.1)+.03*bump(t,2.15,2.4)
  },
  tumble({e,o,f,me,he,t,L,a,girl,eye,touch}){
    // Everything is told from where she stands and which way she looks: that is the same on
    // every screen, while Lili is still running round there.
    const g=girl?me:he;if(!g)return;
    // Lili lands on the far side of her, seen from the lens: two faces in one picture.
    const h=g.heading,s=sin(h),c=cos(h),side=girl?-eye:eye,cheek=side>0?1:0;
    f.k=min(smooth(t/.14),smooth((L-t)/.25));
    const fall=go(t,.70,1.02),up=go(t,4.62,5.06),down=fall*(1-up),lie=hold(t,1.0,4.6,.2,.4),hug=hold(t,4.85,L-.12,.2,.35);
    // Up again as children do it: the knees to her, a swing onto her bottom, and from there on one knee.
    const sits=go(t,4.38,4.74),off=go(t,5.14,5.44),sit=sits*(1-off);
    let u=-1,last=0;for(const [k,d] of kisses){if(t>=k&&t<k+d)u=(t-k)/d;if(t>=k+d)last=k+d}
    const on=u<0?0:sin(PI*u);
    if(girl){
      // Arms up, «Oh!», and over she goes: her feet fly out ahead of her, down on her back.
      const a1=hold(t,.12,1.0,.12,.2),w=lie,q=sin(t*7.5),kick=sin(t*11)*hold(t,1.5,4.2,.4);
      o.pitch=-1.50*down;o.y+=-.015*down+.05*bump(t,1.0,1.22)+.10*bump(t,.62,1.0);o.f+=.66*fall*(1-sits)+.17*sit;f.seat=sit;
      o.crouch=(.50+.13*kick)*down*(1-sits)+.25*bump(t,5.1,5.5);f.lean=.22*bump(t,4.62,5.1);
      f.wide=hold(t,.05,1.0,.1);f.mouth=.9*hold(t,.1,1.1,.1);f.laugh=max(lie,.5*hug);
      // The tongue pushes the whole head over. Between two strokes she gasps for air.
      f.shut=max(.95*hold(t,1.45,3.95,.12,.2)*(u<0?.75:1),.9*hold(t,5.55,L-.3,.3));
      f.hy=side*(-.38*on+.16*lie-.75*hold(t,4.02,4.62,.18));f.hz=side*(.32*on+.14*hug*sin(t*2.6));f.hx=-.12*on+.12*lie;
      f.right=max(a1,.9*lie);f.left=max(a1,.9*lie);
      f.rx=mix(-.20,-.13+.02*q,w);f.lx=mix(.20,.13+.02*q,w);f.ry=mix(1.12,.80+.03*q,w);f.ly=mix(1.12,.80-.03*q,w);f.rz=f.lz=mix(.10,.24,w);f.flat=a1*(1-w);
      f.kneel=hug;f.over=-side;f.hug=hold(t,5.35,L-.3,.4,.3);if(f.hug)touch(0,'hug',f.hug,'collar');o.roll+=.05*sin(t*2.6)*hug
    }else{
      const jump=go(t,.36,.98),back=go(t,4.8,5.45),w=jump*(1-go(t,L-.45,L-.05)),near=.56;
      // There beside her, and at the end round her knees into her arms.
      const x=g.x+mix(-s*.05+c*beside*side,s*near,back)+c*.34*side*sin(PI*back),z=g.z+mix(-c*.05-s*beside*side,c*near,back)-s*.34*side*sin(PI*back);
      o.dx+=(x-me.x)*w;o.dz+=(z-me.z)*w;
      o.yaw+=turn(me.heading,h+PI)*w+turn(h+PI,atan2(-c*side,s*side))*go(t,.55,1.05)*(1-back);o.pace=.8*bump(t,4.8,5.5);
      // A deep bow with a wiggling tail, and then all four in the air.
      const air=bump(t,.36,.98);o.y+=.40*air+.05*bump(t,4.7,5.2);f.bow=.95*bump(t,-.12,.44);f.wag=1;f.wide=.7*hold(t,.02,.7,.1);f.mouth=.5*hold(t,.1,1.2,.1);
      f.rear=.42*air;f.hands=.8*air;f.hh=.62;f.hd=.36;
      f.squash=.35*bump(t,.34,.62)-.4*bump(t,.96,1.2);
      const k=go(t,1.2,1.55)*(1-go(t,4.1,4.4)),r=last?smooth((t-last)/.16):0;
      if(k)touch(0,'aim',k,'cheek',cheek,u<0?mix(.05,-.05,r):mix(-.05,.05,u),0);
      f.tongue=max(k*(u<0?mix(1,.7,r):1),.5*hug);f.lap=k*(u<0?mix(1,-1,r):mix(-1,1,smooth(u*1.05)));f.shut=max(.5*k,.95*hold(t,5.6,L-.35,.25));f.mouth=max(f.mouth,.4*k,.3*hug);
      f.hx=(u<0?mix(-.15,.15,r):mix(.15,-.15,u))*k-.12*hug;f.sit=hold(t,5.25,L-.15,.35,.3);f.neck=.3*hug;f.droop=.5*hug;f.hz=side*.2*hug
    }
  },
  kneel({o,f,me,he,t,L,girl,eye,touch}){
    const g=girl?me:he;if(!g)return;
    const h=g.heading,s=sin(h),c=cos(h),side=girl?-eye:eye,down=hold(t,.05,L-.08,.4,.4),hug=hold(t,1.0,L-.3,.32,.3),sway=sin(t*2.8)*hug;
    f.k=min(smooth(t/.14),smooth((L-t)/.25));
    if(girl){
      const open=hold(t,.1,1.15,.18,.28);
      f.kneel=down;f.over=-side;f.hug=hug;if(hug)touch(0,'hug',hug,'collar');
      f.right=f.left=open*(1-hug);f.rx=-.36;f.lx=.36;f.ry=f.ly=mix(.92,.62,down);f.rz=f.lz=.30;
      f.wide=hold(t,.05,1.0,.12);f.mouth=.6*open;f.laugh=max(open,.6*hug);f.shut=.9*hold(t,1.35,L-.45,.25);
      f.hz=side*.14*sway+.1*down;f.hx=-.40*hug;f.hy=-side*.55*hug;f.lean=-.12*down;o.roll+=.05*sway
    }else{
      // A little leap over the last metre, right into her arms, and there she sits down and licks.
      const x=mix(1.05,.60,go(t,.45,.98)),w=hold(t,.4,L-.03,.1,.4),fly=bump(t,.45,.98);
      o.dx+=(g.x+s*x-me.x)*w;o.dz+=(g.z+c*x-me.z)*w;o.yaw+=turn(me.heading,h+PI)*w;o.pace=.8*bump(t,.4,1);
      o.y+=.16*fly;f.rear=.25*fly;f.hands=.5*fly;f.hh=.55;f.hd=.34;f.bow=.7*bump(t,-.1,.46);f.squash=-.25*bump(t,.96,1.2);
      f.wag=1;f.sit=hold(t,1.15,L-.15,.35,.3);f.neck=.3*hug;f.droop=.5*hug;f.shut=.95*hold(t,1.5,L-.45,.25);f.mouth=.35*hold(t,.1,L-.3,.2);f.tongue=.5*hug;
      f.hz=side*(.2*hug-.1*sway);f.hx=-.12*hug;o.roll-=.05*sway
    }
  }
};
export const liliSaid={
  cover({at}){at(0,.12,'play',{sound:'fluff',gain:.5})},
  dare({at}){at(0,1.05,'giggle')},
  // The flop itself, with leaves or snow, comes from paws-parts.js.
  tumble({a,h,to,at}){
    if(a){at(0,.40,'play',{sound:'boing',gain:.5});kisses.forEach(([k],i)=>at(1+i,k+.05,'lick',{of:h,on:to,n:i,big:true}));at(1+kisses.length,5.75,'love')}
    else{at(0,.16,'play',{sound:'gasp',gain:.7});at(1,1.75,'giggle');at(2,2.0,'kissed');at(3,3.0,'giggle');at(4,4.05,'giggle')}
  },
  kneel({a,at}){if(a){at(0,.44,'play',{sound:'boing',gain:.4});at(1,1.35,'love');at(2,2.6,'love')}else{at(0,.16,'play',{sound:'gasp',gain:.6});at(1,1.2,'giggle')}}
};
