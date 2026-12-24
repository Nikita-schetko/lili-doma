import {clamp,turn} from '../navigation.js';

// The little films of roles.js, told like those in films.js: `t` in seconds, `a` is whoever
// begins. beg: a paw on her knee. give: out of the mouth into the hand. pour: the bowl under
// the tap and down to the ground. drink, pat, roll, and peek, the look back at the child.
const {PI,sin,cos,abs,min,max,atan2}=Math;
const smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};
const go=(t,a,b)=>smooth((t-a)/(b-a));
const bump=(t,a,b)=>t<=a||t>=b?0:sin(PI*(t-a)/(b-a));
const hold=(t,a,b,e=.18,l=e)=>smooth((t-a)/e)*smooth((b-t)/l);
const mix=(a,b,k)=>a+(b-a)*k;

export const rolesLong={beg:3.2,give:1.9,pour:3.3,drink:3.3,pat:3.3,roll:3.6,peek:2.6};
// A film that is done before its time makes room for the next one.
const cut=(e,t,end)=>{if(t>=end)e.t=99};

export const rolesFilms={
  beg({e,o,f,me,he,t,x,a,girl,eye,near,face,pivot,touch}){
    // The first time with all her art, later a quick tap: she knows how it works by now.
    const L=x?1.45:3.2,yes=x?.75:2.15,s=hold(t,0,L-.05,x?.16:.3,.25),ask=hold(t,.02,yes+.1,.2,.2),glad=go(t,yes,yes+.25)*go(L-t,0,.25);
    f.k=min(smooth(t/.14),smooth((L-t)/.22));cut(e,t,L);
    face(go(t,0,.25)*go(L-t,0,.3));if(!x)pivot(.75,s);
    if(!girl){
      near(.6,s);
      const w=he?hold(t,x?.12:.34,yes+.28,.24,.2):hold(t,.1,yes+.2,.25),pat=x?bump(t,.42,.66):max(bump(t,.95,1.25),bump(t,1.5,1.8));
      f.sit=s*(1-.5*bump(t,yes+.1,L));f.paw=w;
      if(he)touch(0,'paw',w,'knee',-1,.035+.085*pat,.035);else{f.px=-.07;f.py=.36+.07*sin(t*9);f.pz=.33}
      // Head to one side, then to the other, and eyes as big as saucers.
      f.hx=-.40*ask-.12*glad;f.hz=(x?.26:mix(.34,-.30,go(t,1.25,1.5)))*ask;f.neck=.25*ask+.2*glad;f.wide=.95*ask;f.droop=.8*ask;f.wag=mix(.25,1,glad);
      f.mouth=.55*glad;f.tongue=.55*glad;f.squash=.35*bump(t,yes+.05,yes+.4);o.y+=.09*bump(t,yes+.08,yes+.42)
    }else{
      // She looks down, melts, and strokes the cheek of the beggar.
      f.lean=.45*s;f.hx=.34*s-.1*glad;f.hy=.12*eye*s;f.hz=-.16*eye*hold(t,.3,yes,.3);f.wide=.55*bump(t,.05,.8);f.neck=.12*s;
      const w=x?0:hold(t,1.2,2.75,.32,.3);f.right=w;if(w)touch(0,'right',w,'cheek',1,.0+.012*sin(t*8),.0);
      f.laugh=.75*go(t,x?.3:1.05,x?.6:1.5)*go(L-t,0,.25);f.shut=.4*bump(t,yes,yes+.5);f.hx+=.2*bump(t,yes,yes+.22)+.16*bump(t,yes+.24,yes+.44)
    }
  },
  give({e,o,f,me,he,t,L,a,girl,eye,near,face,touch}){
    const s=hold(t,0,L-.05,.2,.3);face(go(t,0,.2)*go(L-t,0,.3));
    if(!girl){
      near(.6,s);f.sit=s;f.hx=-.38*hold(t,0,.75,.18,.25);f.neck=.35*hold(t,0,.8,.2,.25);f.wag=1;f.wide=.6*hold(t,.1,.75,.12);f.mouth=.35*bump(t,.5,.8);
      // The other hand strokes her crown: eyes shut, chin up.
      const w=hold(t,.85,1.7,.16,.2);f.shut=.9*w;f.squash=-.14*w;f.droop=.5*w;f.hz=.18*eye*w;f.tongue=.5*go(t,.95,1.2)*go(L-t,0,.25);f.mouth=max(f.mouth,.3*w)
    }else{
      f.lean=.75*s;f.hx=.3*s;f.neck=.1*s;f.laugh=.6*hold(t,.35,L-.05,.25);
      const take=hold(t,.04,.98,.24,.26),up=go(t,.62,.95);f.left=take;touch(0,'left',take*(1-up),'nose',-1,-.02,-.01);
      // With the ball in it the hand goes up to her belt.
      if(up>0){f.left=take;f.lx=mix(.06,.2,up);f.ly=mix(.5,.74,up);f.lz=mix(.4,.2,up)}
      const w=hold(t,.78,1.74,.22,.24),q=(t-.85)*7.5;f.right=w;touch(1,'right',w,'crown',-1,.012,.03+.05*sin(q))
    }
  },
  // The numbers of her two hands are where the rim of the bowl is; `held` tells the stage that
  // the bowl goes with them, see yard-stage.js.
  pour({f,t,L}){
    const tap=hold(t,0,1.3,.26,.3),low=go(t,2.02,2.62),s=hold(t,0,2.98,.26,.24),kneel=hold(t,1.95,L-.02,.42,.4);
    f.right=f.left=s;f.kneel=kneel;
    const y=mix(mix(.80,.955,tap),.13,low),z=mix(mix(.33,.43,tap),.46,low),w=.168;
    f.rx=-w;f.lx=w;f.ry=f.ly=y;f.rz=f.lz=z;f.held=t<2.72?1:0;
    f.lean=.1*tap+.95*low*go(L-t,0,.4);f.hx=.2*s+.1*low;f.wide=.35*tap;f.mouth=.18*tap;
    // «Come and drink!» with her head to one side.
    f.laugh=.55*go(t,2.7,2.95)*go(L-t,0,.2);f.hx-=.3*go(t,2.75,3);f.hz=.16*go(t,2.8,3.05)*go(L-t,0,.2)
  },
  drink({f,o,t,L,eye}){
    const w=hold(t,.02,2.42,.26,.22),q=(t-.2)*3.4,u=q-Math.floor(q);
    f.aim=w;f.ax=0;f.ay=.085+.014*sin(q*2*PI);f.az=.475;
    // The tongue goes down flat and comes up like a spoon.
    f.tongue=w*mix(.45,1,bump(u,0,.8));f.lap=u<.55?mix(1,-1,smooth(u/.55)):mix(-1,1,smooth((u-.55)/.45));f.wag=.55;f.shut=.35*w;f.droop=.12*w;
    // Up again, a last lick over the nose, content.
    const p=go(t,2.45,2.72)*go(L-t,0,.22),lick=bump(t,2.55,3.02);
    f.sit=.7*p;f.hx=-.2*p;f.tongue=max(f.tongue,lick);if(lick>0)f.lap=mix(-1,1,clamp((t-2.55)/.42,0,1));f.wag=max(f.wag,p);f.mouth=.3*p;f.hy=.45*eye*p;f.wide=.5*p
  },
  pat({o,f,me,he,t,L,a,girl,eye,near,face,pivot,touch}){
    // Both open up to the lens a little, and the arm that strokes is the one behind: two faces.
    const s=hold(t,.02,L-.05,.36,.4);face(go(t,0,.25)*go(L-t,0,.3));pivot(.10,s);o.yaw+=(girl?.42:.18)*eye*s;
    if(girl){
      near(.60,s);f.kneel=hold(t,0,L-.02,.4,.42);
      // Along the soft ear, twice, and then the whole face between two hands. Never over the head:
      // her arms are short, and she would hide the very face she strokes.
      const w=hold(t,.42,L-.4,.3,.3),l=hold(t,1.6,L-.4,.28,.3),q=clamp((t-.5)/1.05,0,.999)*2,u=q-Math.floor(q),two=go(t,1.55,1.85),n=eye>0?-1:1;
      const own=[mix(.01-.05*smooth(u),-.035+.012*sin(t*9),two),mix(mix(.03,-.10,smooth(u)),-.01+.012*cos(t*9),two)],other=[.012*sin(t*9+1.4),-.01];
      // Which cheek of Lili's is next to which hand. The first touch brings the body along, and that
      // is always the right hand, see touch.js.
      const r1=n>0?w:l,l1=n>0?l:w,R=n>0?own:other,F=n>0?other:own;
      f.right=r1;touch(0,'right',r1,'cheek',1,R[0],R[1]);f.left=l1;touch(1,'left',l1,'cheek',0,F[0],F[1]);
      f.lean=.22*s;f.hx=-.02*s;f.hz=.14*eye*s;f.laugh=.6*hold(t,.9,L-.15,.3);f.shut=.5*hold(t,1.9,2.6,.25)
    }else{
      const w=hold(t,.55,L-.45,.22,.3),q=(t-.5)*2*PI/.52;
      f.sit=s;f.shut=.95*w;f.droop=.45*w;f.wag=1;f.hx=-.16*s+.05*sin(q)*w;f.neck=.2*s-.12*w;f.squash=-.13*w*(.6+.4*sin(q));
      f.hz=(.12*sin(t*3.1)+.2*eye)*w;f.mouth=.35*w;f.tongue=.5*go(t,1.2,1.6)*go(L-t,0,.3);
      // Do not stop! A paw on her knee.
      const m=hold(t,2.45,L-.02,.2,.18);f.paw=m;touch(0,'paw',m,'knee',-1,.05+.03*sin(t*14));f.wide=.9*go(t,2.6,2.8)*go(L-t,0,.2);f.shut*=1-go(t,2.55,2.75)
    }
  },
  roll({o,f,t,L,eye}){
    // Down on her elbows, over one shoulder, and then with the whole back into the grass.
    const s=hold(t,.28,2.75,.5,.42),w=hold(t,.8,2.5,.25,.3),q=t*7.4;
    f.k=min(smooth(t/.12),smooth((L-t)/.2));
    f.bow=.9*bump(t,0,.62);f.back=s;f.hy=eye*(.7+.15*sin(q*.5)*w);f.kick=sin(t*17)*w*.8;f.wag=1;f.mouth=.65*w+.3*bump(t,0,.5);f.tongue=.9*w;f.shut=.85*w*(.5+.5*sin(t*2.3+.6));f.hz=.28*sin(q*.5)*w;f.droop=.6*s;
    o.yaw+=eye*1.05*s+.2*sin(q)*w;o.roll+=.17*sin(q+.7)*w;o.f+=.05*sin(q*.5)*w;o.y+=.012*abs(sin(q))*w;
    // Up and shake it off, and proud of it.
    f.twist=t>2.86&&t<L-.06?(t-2.86)/(L-2.92)*.8+.1:0;f.puff=.5*go(t,3.15,3.35)*go(L-t,0,.15)
  },
  // Who is it now? She looks round over her shoulder, right at the child.
  peek({o,f,me,t,L,girl,dog,eye}){
    // Whoever begins to walk looks ahead again.
    const still=1-smooth((me.pace-.15)/.6),s=hold(t,.02,L-.05,.3,.4)*still,far=girl?1.15:1.35;
    f.k=min(smooth(t/.12),smooth((L-t)/.25))*max(.02,still);
    o.pace=.4*bump(t,0,.4)*still;o.yaw+=eye*(girl?.95:.8)*s;f.hy=eye*far*s;f.wide=.5*bump(t,.25,1);f.wag=1;
    if(girl){f.laugh=.55*hold(t,.45,L-.2,.25)*still;f.hz=.13*eye*s;f.hx=-.06*s;o.wave=hold(t,.35,1.9,.2,.3)*still}
    else{f.hx=-.16*s;f.hz=.2*eye*bump(t,.9,1.9)*still;f.mouth=.5*hold(t,.35,L-.2,.2)*still;f.tongue=(dog?.8:0)*hold(t,.5,L-.2,.25)*still;f.neck=.2*s;f.shut=dog?0:.8*bump(t,.9,1.5)*still;o.y+=(dog?.05:.03)*(bump(t,.42,.62)+.7*bump(t,.66,.86))*still}
  }
};

// What one hears of it, see `said` in films-more.js.
export const rolesSaid={
  beg({a,h,x,at}){
    if(a){at(0,x?.16:.4,'play',{sound:'whine',gain:x?.45:.7});if(!x)at(1,1.1,'play',{sound:'thump',gain:.35});at(2,x?.95:2.35,'love')}
    else if(!x){at(0,1.3,'giggle')}
  },
  give({a,at}){if(a){at(0,.62,'play',{sound:'catch',gain:.6});at(1,1.05,'love')}},
  pour({at}){at(0,2.58,'play',{sound:'plop',gain:.5,low:1})},
  drink({at}){at(0,2.62,'play',{sound:'lap',gain:.8});at(1,2.9,'love')},
  pat({a,at}){if(a){at(0,2.05,'giggle')}else{at(0,.8,'play',{sound:'rub',gain:.5});at(1,1.15,'love');at(2,1.75,'play',{sound:'rub',gain:.5});at(3,2.5,'play',{sound:'whine',gain:.35})}},
  roll({at}){at(0,.62,'play',{sound:'fluff',gain:.7});at(1,1.05,'play',{sound:'rub',gain:.9});at(2,1.5,'play',{sound:'rustle',gain:.4});at(3,1.9,'play',{sound:'rub',gain:.9});at(4,2.92,'play',{sound:'flaps',gain:.7,burst:'fluff'})}
};
