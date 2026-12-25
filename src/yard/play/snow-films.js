import {clamp} from '../../navigation.js';

// The little films of the snowball games, told like those in films.js: `t` in seconds.
//   aim     the arm goes back and trembles, a ball in the hand or in the paw
//   nyah    missed! tongue out
//   frosty  the third ball on the same one: for two seconds he is a snowman and only his face looks
//           out, he hops twice, it bursts, he shakes himself. In summer he is a little fountain
//   haha    whoever has seen that laughs
//   scoop   a handful from the heap
//   party   the dance round a snowman that is ready
// No three.js here. `o.man` (0…1) is how much snowman there is round him, `o.fount` how high the
// water stands over his head: snow-parts.js draws both.
const {PI,sin,abs,min,max}=Math;
const smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};
const go=(t,a,b)=>smooth((t-a)/(b-a));
const bump=(t,a,b)=>t<=a||t>=b?0:sin(PI*(t-a)/(b-a));
const hold=(t,a,b,e=.18,l=e)=>smooth((t-a)/e)*smooth((b-t)/l);
const mix=(a,b,k)=>a+(b-a)*k;

export const snowLong={aim:3.6,nyah:1.5,frosty:3.3,haha:2.1,scoop:.95,party:4.4};
// When he bursts out of the snow again, and until when the stick has to wait.
export const BURST=2.05;
// Whoever is on the run does not sit down for it.
const calmly=b=>1-smooth((b.pace-.3)/.7);

export const snowFilms={
  aim({o,f,t,girl,dog,face}){
    face(go(t,0,.16));const w=go(t,0,.24),tire=go(t,1.3,2.6),shiver=tire*sin(t*46);
    f.k=min(f.k,w);f.wide=.45*w;f.squash=-.10*w+.03*shiver;
    // Up to .34 her arm goes back, see `wind` in walker.js. There it stays.
    if(girl){o.throw=.345*w+.012*shiver;f.laugh=.35*w;f.hz=.10*w;f.hx=-.05*w}
    else{
      // Up on the hind legs with one paw far back: so he looks over a wall, too.
      f.rear=(dog?.62:.70)*w;f.paw=w;f.px=-.20;f.py=(dog?.78:.52)+.02*shiver;f.pz=(dog?.05:.02);f.hz=.12*w;f.mouth=.3*w;f.wag=1;o.roll=.05*w
    }
  },
  nyah({o,f,me,t,L,girl,dog,eye,face}){
    const s=hold(t,.05,L-.05,.14,.2),q=calmly(me);face(.55*s*q);
    f.tongue=s;f.lap=.7*sin(t*21)*s;f.mouth=.45*s;f.shut=.5*bump(t,.1,.75);f.wide=.4*hold(t,.7,L,.12);f.hz=.24*sin(t*11)*s;f.hx=-.10*s;f.wag=1;f.squash=.16*abs(sin(t*9.5))*s*q;o.y+=.07*abs(sin(t*9.5))*s*q;
    if(girl){
      // Both hands at the ears, and they flap.
      f.right=f.left=s*q;f.flat=s;f.rx=-.17;f.lx=.17;f.ry=f.ly=1.03+.03*sin(t*24);f.rz=f.lz=.05;f.laugh=.35*s
    }else if(dog)f.droop=.3*s
  },
  frosty({o,f,t,L,girl,dog,eye}){
    // Plump: everything is white. Two stiff hops, he looks left and right, and out he bursts.
    const inside=go(t,.02,.20)*(t<BURST?1:0),free=t>BURST?t-BURST:0,h1=bump(t,.62,.94),h2=bump(t,1.14,1.46),hop=max(h1,h2);
    f.k=min(1,t/.08)*smooth((L-t)/.22);o.man=inside*(1+.10*bump(t,.10,.42));o.fount=hold(t,.05,BURST,.25,.12);
    o.y+=.13*hop;o.roll+=.10*sin(t*7.5)*inside*go(t,.45,.65)*(1-hop)+.13*(h1-h2);o.yaw+=.5*(h1-h2);
    f.squash=-.35*bump(t,0,.22)-.22*bump(t,.92,1.08)-.22*bump(t,1.44,1.6)+.3*bump(t,BURST-.12,BURST+.2);
    f.shut=.95*hold(t,0,.55,.05,.12)+.5*bump(t,BURST-.15,BURST+.35);f.wide=.95*hold(t,.55,BURST,.1);f.puff=.6*hold(t,.5,1.5,.12);f.hy=.55*sin((t-.5)*4.6)*hold(t,.6,BURST-.1,.15);f.droop=.5*inside;
    if(girl){f.laugh=hold(t,BURST+.2,L,.2);f.brush=free>.25?clamp((free-.25)/.8,0,1):0;if(f.brush>=1)f.brush=0}
    else{f.sit=.95*go(t,.02,.24)*(1-go(t,BURST,BURST+.2));f.twist=free>.12&&free<1.12?(free-.12)/1.0:0;f.mouth=.5*go(t,BURST+.75,BURST+1);f.tongue=dog?.6*go(t,BURST+.8,L-.2):0;f.wag=1}
  },
  haha({o,f,me,t,L,girl,dog,eye,face}){
    const s=hold(t,.08,L-.05,.2,.28),q=calmly(me),beat=abs(sin(t*10.5));face(.7*s*q);
    f.squash=.13*beat*s;f.shut=.8*hold(t,.3,L-.3,.2);
    if(girl){f.laugh=s;f.lean=.32*s*q;f.hx=-.16*s;f.hz=.10*sin(t*5)*s;f.right=s*q;f.flat=.8*s;f.rx=-.04;f.ry=.60;f.rz=.20}
    else{f.sit=.75*s*q;f.mouth=.95*s;f.tongue=dog?.6*s:.2*s;f.wag=1;f.hx=-.28*s;f.hz=.16*sin(t*5.5)*s;f.paw=.8*hold(t,.45,L-.35,.2)*q;f.px=-.07;f.py=.16+.09*beat;f.pz=dog?.34:.24}
  },
  scoop({o,f,t,L,girl,dog}){
    const s=hold(t,0,L,.2,.24),dig=sin(t*22);
    if(girl){o.crouch=.95*s;f.k=0}
    else{f.neck=-.35*s;f.hx=.55*s;f.paw=s;f.px=-.08;f.py=.09+.07*dig;f.pz=(dog?.36:.26)+.05*dig;f.wag=1}
  },
  party({o,f,me,t,L,h,girl,dog,face}){
    // Everybody hops to the same beat, each with a turn of his own in the middle.
    const s=hold(t,.05,L-.05,.25,.3),q=calmly(me),step=t*2.15,beat=abs(sin(step*PI)),n=girl?0:dog?1:2,w=go(t,1.55+.12*n,2.45+.12*n);
    o.y+=(girl?.07:.12)*beat*s*q;o.yaw+=2*PI*w*q*(n===1?-1:1);o.roll+=.12*sin(step*PI)*s*q;
    f.squash=(.20*beat-.10)*s;f.laugh=s;f.mouth=.7*s;f.wag=1;f.hz=.18*sin(step*PI)*s;f.shut=.5*bump(t,1.5,2.7);
    if(girl){o.cheer=s*q;f.right=f.left=0}
    else{f.rear=.85*s*q;f.hands=0;f.tongue=dog?.6*s:0;f.paw=s*q;f.px=-.12+.05*sin(step*PI);f.py=(dog?.74:.50)+.08*beat;f.pz=dog?.22:.16}
  }
};
// What one hears in them, see `said` in films-more.js.
export const snowSaid={
  aim({at}){at(0,.1,'play',{sound:'snow-wind',gain:.5})},
  nyah({at}){at(0,.12,'play',{sound:'snow-nyah',gain:.7})},
  frosty({at,h}){at(0,.03,'white');at(1,.05,'play',{sound:'snow-plump',gain:1});at(2,.64,'play',{sound:'snow-hop',gain:.7});at(3,1.16,'play',{sound:'snow-hop',gain:.7});at(4,BURST,'play',{sound:'snow-pop',gain:1});at(5,BURST+.35,'giggle')},
  haha({at,h}){at(0,.18,'giggle')},
  scoop({at}){at(0,.1,'play',{sound:'snow-scoop',gain:.7})},
  party({at}){at(0,.4,'giggle')}
};
