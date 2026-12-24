import {clamp} from '../navigation.js';

// The little films of girl-play.js, told like those in films.js: `t` in seconds. Here a hero
// plays his own part whoever has begun: the girl gives the sign, Lili does it, and every now
// and then she does it a little wrong. `x` says which of the endings it is.
//   paw   0 into the palm and shaken  1 far too eager: clap, clap, clap  2 no paw, but a chin
//   spin  0 round once after her finger  1 again and again, until she is dizzy  2 both of them
//   snug  0 both paws, and down they go  1 the same out of a leap into her arms
//   sign  the girl alone, for a Lili who is far away or has a player of her own:
//         0 «Ко мне!» 1 «Дай лапу!» 2 «Кружись!» 3 «Жди» 4 the right arm to jump over 5 «Туда!» 6 the left arm
const {PI,sin,cos,abs,min,max}=Math,tau=PI*2;
const smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};
const go=(t,a,b)=>smooth((t-a)/(b-a));
const bump=(t,a,b)=>t<=a||t>=b?0:sin(PI*(t-a)/(b-a));
const hold=(t,a,b,e=.18,l=e)=>smooth((t-a)/e)*smooth((b-t)/l);
const mix=(a,b,k)=>a+(b-a)*k;

export const girlLong={paw:3.4,spin:3.7,snug:4.6,sign:3.2};
// How long this ending really takes.
export const lasts=(kind,x)=>kind==='paw'?[3.3,2.9,3.4][x]||3.4:kind==='spin'?[2.7,3.7,3.7][x]||3.7:kind==='sign'?[1.55,2.6,2.4,1.5,2.9,1.7,2.9][x]||3:girlLong[kind];
const cut=(e,t,end)=>{if(t>=end)e.t=99};
// When her finger draws the circles, and how many.
const rounds=[[.5,1.6,1],[.5,2.25,3],[.5,1.75,1]];
const whirl=(t,x)=>{const [a,b,n]=rounds[x]||rounds[0],u=clamp((t-a)/(b-a),0,1);return tau*n*(n>1?u*u*(1.8-.8*u):smooth(u))};

export const girlFilms={
  paw({e,o,f,t,x,girl,eye,near,face,pivot,touch}){
    const L=lasts('paw',x),s=hold(t,.02,L-.05,.3,.36);f.k=min(smooth(t/.14),smooth((L-t)/.24));cut(e,t,L);
    // Side by side with the lens, like two actors: both open up to it a little, and the hand she
    // gives is the one next to it. So one sees the palm, the paw in it and two faces.
    const left=(girl?eye:-eye)>0,m=left?1:-1,n=left?1:0;
    face(go(t,0,.22)*go(L-t,0,.3));pivot(.10,s);o.yaw+=(girl?.34:.16)*eye*s;
    // Two shakes, up and down, both hands together.
    const shake=x?0:.045*sin((t-1.2)*tau*1.9)*hold(t,1.2,2.25,.08,.1),taps=[.42,.78,1.10,1.40];
    let tap=0,hit=0;if(x===1)for(const q of taps){tap=max(tap,bump(t,q-.2,q+.02));hit=max(hit,bump(t,q,q+.2))}
    if(girl){
      f.kneel=hold(t,0,L-.02,.38,.42);
      const w=hold(t,.08,x===2?2.75:2.4,.26,.24),X=.055*m,Y=(x===2?.40:.435)+shake-.035*hit-(x===2?.02*go(t,1.15,1.35):0),Z=x===2?.44:.45;f.offer=-m*w;
      if(left){f.left=w;f.lx=X;f.ly=Y;f.lz=Z}else{f.right=w;f.rx=X;f.ry=Y;f.rz=Z}
      f.lean=.12*s;f.hx=.1*s-.06*bump(t,.3,.9);f.hz=.1*eye*hold(t,.2,1,.2);f.wide=(x?.7:.45)*hold(t,.22,x===2?1.35:.95,.2,.12);f.neck=.1*s;
      f.laugh=hold(t,x===1?.5:x===2?1.45:1.05,L-.16,.22,.26)*(x===1?1:.75);f.hx+=x===1?-.16*hit:0;f.shut=(x===1?.6:.35)*bump(t,1.5,2.4);
      // Well done! The other hand goes over the curls, or squeezes that cheek.
      const p=hold(t,x===2?1.75:x?1.85:2.1,L-.42,.24,.24),q=(t-2)*8.5;f[left?'right':'left']=p;if(p)touch(1,left?'right':'left',p,x===2?'cheek':'crown',x===2?n:-1,x===2?.014*sin(q):.012,x===2?.014*cos(q):.03+.045*sin(q))
    }else{
      near(x===2?.80:mix(x?.92:.86,.74,go(t,x?1.7:1.95,x?2.1:2.4)),s);f.sit=s;f.wag=mix(.35,1,go(t,.9,1.2));f.neck=.12*s;
      if(x===2){
        // What does she want? Head to one side, head to the other… oh, that hand looks soft.
        const h=hold(t,1.02,2.72,.3,.26);f.hz=(mix(.36,-.34,go(t,.52,.72)))*hold(t,.1,1.02,.16,.2)+.1*sin(t*2.2)*h;f.hx=-.3*hold(t,0,1.02,.2,.25);f.wide=.75*hold(t,.08,1.05,.12,.12);
        touch(0,'aim',h,'palm',n,.052,-.075);f.shut=.95*hold(t,1.3,2.7,.2,.14);f.droop=.5*h;f.squash=-.1*bump(t,1.25,1.75);f.mouth=.12*h;f.sit=s*(1-.12*h);
        f.wide=max(f.wide,.6*go(t,2.8,2.95)*go(L-t,0,.2))
      }else if(x===1){
        const w=hold(t,.04,2.36,.12,.2);f.paw=w;f.offer=w;touch(0,'paw',w,'palm',n,.018+.17*tap,-.03*tap);
        f.hx=-.26*s-.1*tap;f.hz=.14*eye*sin(t*9)*w;f.wide=.7*hold(t,0,1.6,.1);f.mouth=.6*w;f.tongue=.55*hold(t,.5,L-.2,.25);f.squash=.22*tap-.12*hit;f.wag=1;o.y+=.03*tap
      }else{
        const w=hold(t,.66,2.36,.3,.24);f.paw=w;f.offer=w;touch(0,'paw',w,'palm',n,.018,0);
        f.hx=-.3*s+.5*shake;f.hz=mix(.3,-.05,go(t,.6,.95))*hold(t,.14,1.3,.18,.3);f.wide=.6*hold(t,.1,1.05,.14);f.mouth=.5*go(t,1.05,1.3)*go(L-t,0,.25);f.tongue=.45*go(t,1.2,1.5)*go(L-t,0,.25);f.squash=1.1*shake
      }
      const p=hold(t,x?1.95:2.2,L-.42,.2,.22);if(x!==2){f.shut=.9*p;f.droop=.45*p;f.squash-=.13*p;f.hz+=.16*eye*p}
    }
  },
  spin({e,o,f,t,x,girl,eye,near,face,pivot,touch}){
    const L=lasts('spin',x),q=whirl(t,x),[a,b]=rounds[x]||rounds[0],s=hold(t,.02,L-.05,.26,.34),v=bump(t,a-.02,b+.04),after=go(t,b,b+.22)*go(L-t,0,.3),wob=sin((t-b)*7.6)*after;
    f.k=min(smooth(t/.14),smooth((L-t)/.24));cut(e,t,L);face(go(t,0,.2)*go(L-t,0,.3));pivot(.2,s);if(girl&&x!==2)o.yaw+=.36*eye*s;
    // Always towards the lens first, so that her face comes round before her tail.
    const way=eye;
    if(girl){
      const both=x===2?hold(t,a-.05,b+.05,.14,.18):0,w=hold(t,.06,b+.12,.22,.24)*(1-both);
      // One finger over her nose, and round it goes.
      f.right=w;f.rx=-.02+.15*sin(q)*-way;f.ry=.80+.03*sin(t*5);f.rz=.50-.10*(1-cos(q))*.5;f.lean=.34*s*(1-both);f.hx=.26*s*(1-both)*(1-after);f.hy=.22*sin(q)*way*w;f.wide=.4*hold(t,.1,b,.2);f.mouth=.25*hold(t,.2,b,.2);
      if(x===2){o.yaw-=way*q;o.pace=.32*v;f.right=max(f.right,both);f.left=both;f.flat=both;if(both>.01){f.rx=mix(f.rx,-.24,both);f.ry=mix(f.ry,1.05,both);f.rz=mix(f.rz,.02,both);f.lx=.24;f.ly=1.05;f.lz=.02}o.y+=.03*abs(sin(q*2))*both;f.laugh=.8*go(t,a,a+.25)*go(L-t,0,.25);
        f.hz=.26*wob;o.roll+=.07*wob;o.dizzy=.9*after;f.hx+=.1*after}
      else{f.laugh=(x?1:.75)*go(t,b-.1,b+.2)*go(L-t,0,.25);f.shut=.5*bump(t,b+.2,b+.9);
        // Two small claps for it, or both hands to her cheeks when it goes wrong.
        const c=hold(t,b+.18,L-.2,.2,.22);if(c){const u=x?0:.5+.5*cos((t-b-.18)*tau*2.1);f.right=max(f.right,c);f.left=c;f.rx=mix(f.rx,x?-.10:-.03-.13*u,c);f.ry=mix(f.ry,x?1.0:.86,c);f.rz=mix(f.rz,x?.17:.27,c);f.lx=x?.10:.03+.13*u;f.ly=x?1.0:.86;f.lz=x?.17:.27;f.lean=mix(f.lean,.2,c)}}
    }else{
      near(.76,s);o.yaw+=way*q;o.pace=.75*v*(x===1?1.4:1);o.y+=.018*abs(sin(q*2.2))*v;o.roll=-.07*way*v;
      // Her nose goes after the finger, her back bends after her nose.
      const w=hold(t,.06,b,.2,.16);f.neck=.4*w;f.hx=-.5*w;f.hy=way*.5*v;f.wide=.7*hold(t,.05,.6,.14);f.wag=1;f.mouth=.45*go(t,a,a+.3)*go(L-t,0,.25);f.tongue=.5*go(t,b,b+.25)*go(L-t,0,.25);
      if(x){f.wide=max(f.wide,.5*after);f.hz=.34*wob;o.roll+=.10*wob;o.yaw+=.16*wob;f.sit=.85*go(t,b+.35,b+.62)*go(L-t,0,.35);f.droop=.3*after;o.dizzy=after;f.shut=.35*bump(t,b+.7,b+1.2)}
      else{f.sit=.95*go(t,b+.05,b+.3)*go(L-t,0,.32);f.hx-=.3*after;f.hz=.14*eye*after;f.puff=.35*after;f.squash=.16*bump(t,b+.2,b+.5)}
    }
  },
  snug({e,o,f,t,x,L,girl,eye,near,face,touch}){
    // On her hind legs, all her weight on two small shoulders… and down they go. Then she turns
    // round, sits down on the girl like a cat on a cushion and looks as if this had been the plan.
    const up=hold(t,x?.0:.05,1.34,x?.16:.32,.26),fall=go(t,.72,1.06),lap=go(t,1.32,1.78)*go(3.86-t,0,.34),s=hold(t,0,L-.04,.24,.3),lick=hold(t,2.3,3.0,.2,.2),lu=clamp((t-2.42)/.5,0,1);
    f.k=min(smooth(t/.12),smooth((L-t)/.24));face(go(t,0,.2)*go(L-t,0,.3));
    if(girl){
      // On one knee first, straight from the ground: half standing she would sit on a chair that is not there.
      const down=fall*go(4.14-t,0,.36),rise=go(t,3.55,3.7)*go(L-t,0,.4);
      f.seat=down;f.kneel=rise;o.f-=.16*down;o.pitch-=.16*bump(t,.68,1.0);
      // Arms out to catch her, then flying up, then round the whole big bundle.
      const reach=hold(t,.02,.72,.2,.16),fly=hold(t,.7,1.2,.12,.18),arms=max(reach,fly);
      f.right=f.left=arms;const u=go(t,.62,.78);f.rx=mix(-.13,-.30,u);f.lx=mix(.13,.30,u);f.ry=f.ly=mix(.78,.86-.4*down,u);f.rz=f.lz=mix(.36,.16,u);
      f.lean=-.34*bump(t,.5,1.12);f.wide=max(.6*hold(t,.05,.5,.12),.95*hold(t,.62,1.22,.08,.2));f.mouth=.75*hold(t,.62,1.16,.08,.16);
      f.hug=hold(t,1.42,3.92,.34,.3);f.over=eye;if(f.hug)touch(0,'hug',f.hug,'collar');
      f.laugh=.95*hold(t,1.16,L-.2,.2,.3);f.hy=.62*eye*f.hug;f.hx=-.24*f.hug-.06*bump(t,1.0,1.5);f.hz=.10*eye*f.hug-.26*eye*lick*sin(PI*lu);f.shut=max(.85*hold(t,2.36,3.1,.12),.5*bump(t,1.5,2.1))
    }else{
      if(x)o.y+=.30*bump(t,-.1,.5);
      f.rear=.95*up;f.hands=up;if(up)touch(1,'hands',up,'shoulder',-1,-.03);
      near(mix(mix(.52,.40,fall),.09,lap),s);o.y+=.135*lap+.10*bump(t,1.3,1.75)+.10*bump(t,3.72,4.14);
      o.yaw+=eye*1.22*lap;o.pace=.5*(bump(t,1.24,1.8)+bump(t,3.7,4.2));
      f.sit=max(lap,.9*go(t,4.1,4.4)*go(L-t,0,.24));f.wag=1;f.wide=max(.5*hold(t,.05,.6,.12),.6*hold(t,1.72,2.25,.12));f.mouth=max(.4*up,.55*hold(t,1.6,L-.2,.2));
      // Straight into the lens, very proud. One lick over the shoulder for the cushion.
      f.hx=-.16*lap;f.tongue=max(.55*hold(t,1.7,2.3,.2,.12),.95*lick,.5*hold(t,3.05,L-.15,.2));f.hz=.12*eye*lap*(1-lick);f.lap=lick?mix(-1,1,smooth(lu)):0;f.neck=.15*up+.15*lap;
      if(lick)touch(0,'aim',lick,'cheek',1,mix(-.05,.06,lu));f.shut=.6*lick;f.squash=.18*bump(t,1.62,1.95)-.2*bump(t,.98,1.3);f.puff=.25*lap*(1-lick)
    }
  },
  sign({e,o,f,t,x,girl,me,eye}){
    const L=lasts('sign',x),s=hold(t,.02,L-.04,.2,.3),still=1-smooth((me.pace-.2)/.7);cut(e,t,L);
    f.k=min(smooth(t/.12),smooth((L-t)/.22));if(!girl)return;
    if(x===0){
      // Down to her knees, clap, clap: come here! On the run only an arm goes up.
      const a=max(bump(t,.16,.40),bump(t,.50,.74)),w=hold(t,.05,1.05,.18,.26)*still,open=hold(t,.98,L-.04,.2,.28)*still;
      f.lean=.72*w+.2*open;f.right=f.left=max(w,open);f.rx=mix(-.10,-.32,open);f.lx=-f.rx;f.ry=f.ly=mix(.45+.12*a,.74,open);f.rz=f.lz=mix(.18+.05*a,.30,open);f.flat=open;
      f.hx=-.42*w-.12*open;f.mouth=.95*max(hold(t,.14,.42,.07),hold(t,.48,.86,.07));f.laugh=.6*open;f.wide=.45*w;f.squash=-.16*a;o.wave=.95*hold(t,.06,1.3,.16,.3)*(1-still);f.k*=max(.25,still)
    }else if(x===1){f.kneel=hold(t,0,L-.02,.36,.4);f.right=f.offer=s;f.rx=-.055;f.ry=.43;f.rz=.38+.03*sin(t*6);f.hz=.16*eye*s;f.wide=.5*s;f.laugh=.35*go(t,.7,1.1)*go(L-t,0,.3);f.neck=.1*s}
    else if(x===2){const q=tau*2*go(t,.3,2.0);f.right=s;f.rx=-.02+.17*sin(q);f.ry=.86+.02*sin(t*5);f.rz=.46-.10*(1-cos(q))*.5;f.lean=.25*s;f.hx=.18*s;f.hy=.2*sin(q)*s;f.mouth=.3*s;f.laugh=.3*go(t,.9,1.4)*go(L-t,0,.3)}
    else if(x===3){
      // A flat hand towards her nose, and a finger's nod: wait.
      const p=max(bump(t,.36,.6),bump(t,.68,.92));f.right=s;f.flat=1;f.rx=-.075;f.ry=.94-.02*p;f.rz=.35+.05*p;f.lean=.2*s;f.hx=.18*s+.12*p;f.wide=.35*s;f.mouth=.35*hold(t,.3,.95,.1);f.laugh=.3*go(t,1,1.2)*go(L-t,0,.25)
    }else if(x===4||x===6){
      // An arm like a little fence, on the side she comes from.
      f.kneel=hold(t,0,L-.02,.32,.4);const w=hold(t,.1,L-.32,.24,.3);const q=x===4?1:-1;if(q>0){f.right=w;f.rx=-.42;f.ry=.47;f.rz=.12}else{f.left=w;f.lx=.42;f.ly=.47;f.lz=.12}f.lean=-.1*w;f.hy=-.55*q*hold(t,.2,1.55,.24);f.hx=-.1*w;f.wide=.7*hold(t,.3,1.4,.2);f.mouth=.5*hold(t,.5,1.5,.14);f.laugh=go(t,1.42,1.65)*go(L-t,0,.3);f.shut=.35*bump(t,1.1,1.5)
    }else{
      const w=hold(t,.04,1.2,.16,.26);f.right=w;f.flat=0;f.rx=-.20;f.ry=.84+.03*bump(t,.2,.5);f.rz=.40;f.lean=.2*w;f.wide=.5*w;f.mouth=.7*hold(t,.14,.5,.08);f.laugh=.6*go(t,.8,1.1)*go(L-t,0,.3);f.hx=-.1*w
    }
  }
};

// What one hears of it, see `said` in films-more.js.
export const girlSaid={
  paw({h,x,at}){
    if(h==='girl'){at(0,x===1?.62:x===2?1.55:1.15,'giggle')}
    else if(x===1){at(0,.42,'play',{sound:'catch',gain:.5});at(1,.78,'play',{sound:'catch',gain:.5});at(2,1.1,'play',{sound:'catch',gain:.5});at(3,1.4,'play',{sound:'catch',gain:.6});at(4,2.1,'love')}
    else if(x===2){at(0,.5,'play',{sound:'whine',gain:.4});at(1,1.3,'play',{sound:'sigh',gain:.7});at(2,2.2,'love')}
    else{at(0,.96,'play',{sound:'catch',gain:.55});at(1,1.35,'play',{sound:'thump',gain:.3});at(2,2.4,'love')}
  },
  spin({h,x,at}){
    const [a,b]=rounds[x]||rounds[0];
    if(h==='girl'){at(0,b-.05,'giggle');if(!x)at(1,b+.3,'play',{sound:'clap',gain:.45})}
    else{at(0,a+.05,'play',{sound:'swoop',gain:.55});if(x){at(1,b,'dizzy')}else at(1,b+.25,'love')}
  },
  snug({h,x,at}){
    if(h==='girl'){at(0,.68,'up');at(1,1.0,'oof');at(2,1.4,'giggle');at(3,3.1,'giggle')}
    else{if(x)at(0,.04,'play',{sound:'swoop',gain:.6});at(1,1.76,'play',{sound:'fluff',gain:.6});at(2,2.46,'lick',{of:h,on:'girl',n:1,big:true});at(3,3.0,'love')}
  },
  sign({h,x,at}){
    if(h!=='girl')return;
    if(x===0){at(0,.02,'play',{sound:'call'});at(1,.30,'play',{sound:'clap',gain:.4});at(2,.64,'play',{sound:'clap',gain:.4})}
    else at(0,.05,'play',{sound:x===3?'hush':'hup',gain:.8})
  }
};
