import {go,bump,hold,mix,way,sin,cos,max,PI,achoo,toes} from './nook-acts.js';

// Under the sofa of the living room. Lili creeps in head first, her bottom stays stuck for a
// moment, then only the tail is out and wags. Winter's tail lies there and twitches. The girl
// slides in on her back like a mechanic under a car: two feet, and the toes wave. Ryzhik turns
// round in there: two eyes and a paw that feels for whoever passes. Two of them: all noses out.
// The front of the sofa stands .43 m before the spot, 19 cm of air under it. The films measure from
// a place a little nearer to it, `near`; who has just come out needs the room for his tail.
const near=.15;
const time={in:h=>h==='girl'?3.0:h==='dog'?2.4:h==='red'?2.3:1.9,out:h=>h==='girl'?2.0:1.7};

function dog(q,o,f){
  const {t,phase,time:c}=q;
  let deep=0,low=0,turned=0;
  if(phase==='in'){
    // A bow, a look underneath, in with the nose; the bottom will not follow, hup, hup, and it does.
    const look=hold(t,.04,.62,.2,.16),stuck=hold(t,1.02,1.86,.12,.1),hup=max(0,sin((t-1.02)*PI/.28))*stuck;
    f.bow=look;f.hx=-.25*look;f.hz=.25*sin(t*8)*look;low=go(t,.5,.78);
    deep=way(t,[0,0],[.3,-.38],[.52,-.38],[1.02,.22],[1.86,.27],[2.12,.72],[2.4,.68])+.035*hup;
    f.wag=1;o.pace=.5*hold(t,.5,1.05,.1)+.8*hup+.5*hold(t,1.8,2.1,.08);
    o.yaw+=.17*sin((t-1.02)*22)*stuck;o.roll+=.06*sin((t-1)*22)*stuck;
    q.lift=hold(t,.86,2.02,.16,.08)*(.6+.55*hup);q.rattle=stuck
  }else if(phase==='stay'){deep=.68;low=1}
  else{
    // Backwards out again, a turn, dust in the nose.
    deep=way(t,[0,.68],[.16,.62],[.42,.02],[.6,-.1],[1,0]);low=1-go(t,.38,.62);turned=go(t,.55,.95);o.pace=.7*hold(t,.02,.95,.08);q.lift=hold(t,0,.42,.08);
    if(t>1.0)achoo('dog',t-1.0,o,f)
  }
  const inside=phase==='stay',out=inside?q.peek:0;
  f.low=low;o.f+=deep;o.y-=.105*low;o.high*=1-.12*low;
  // The tail: straight out under the edge and up before it. It has a life of its own.
  const lie=low*(phase==='in'?go(t,1.75,2.1):phase==='out'?1-go(t,.1,.4):1),w=.5+.35*sin(c*1.3)+q.stir*.9+q.near*.45;
  if(lie>0&&out<.5){const a=c*(8.5+4*q.near);q.tail=[mix(-.6,-1.02,lie)+.10*sin(a*2)*w-.25*q.found,0,(.44*sin(a)*w+.35*q.wig)*lie]}
  if(inside){
    o.side+=.05*q.wig;o.yaw+=.10*sin(c*17)*q.stir;quake(q);
    if(out>0){
      // Round about in there, unseen, and the nose comes out where the tail was.
      const k=go(out,.55,1);o.yaw+=PI*go(out,.36,.64);o.f+=way(out,[0,0],[.42,.46],[.56,.46],[1,.12]);
      o.y-=.02*k;f.aim=k;f.ax=.10*sin(c*1.1);f.ay=.115+.018*sin(c*2.2);f.az=.52;f.hy=.42*sin(c*1.25)*k;f.hz=.12*sin(c*.9)*k;f.wide=(.5+.3*sin(c*1.7))*k;f.wag=1
    }
  }
  o.yaw+=PI*turned
}

// Winter pours himself in like water. His tail lies out on the floor, and the tip cannot keep still.
// Ryzhik turns round at once: two eyes, and a paw that feels for whoever passes.
const smoothly=t=>Math.max(0,Math.min(1,(t-1.15)/1.1));
function puss(q,o,f){
  const {t,phase,time:c,cats:p}=q,red=q.red;
  let deep=0,low=0,turned=0,round=0;
  if(phase==='in'){
    const aim=hold(t,.1,.72,.2,.1);
    low=go(t,.02,.32);p.creep=low;p.wiggle=aim;p.perk=.5*aim;
    deep=way(t,[0,0],[.3,-.14],[.72,-.16],[1.25,.42],[1.6,.6]);o.pace=.75*hold(t,.7,1.5,.06);
    q.lift=.45*hold(t,.9,1.6,.1);if(red)round=smoothly(t)
  }else if(phase==='stay'){deep=.6;low=1;p.creep=1;round=red?1:0}
  else{
    if(red){deep=way(t,[0,.60],[.3,.05],[.55,-.12],[1.0,0]);round=1;turned=0}
    else{deep=way(t,[0,.6],[.4,.05],[.6,-.1],[1,0]);turned=go(t,.55,.95)}
    low=1-go(t,.36,.62);p.creep=low;o.pace=.7*hold(t,.02,.95,.08);q.lift=.5*hold(t,0,.4,.08);
    if(t>1.0)achoo(q.h,t-1.0,o,f)
  }
  o.f+=deep;o.y-=.075*low;o.high*=1-.16*low;
  const inside=phase==='stay',out=red?round:inside?q.peek:0;
  if(!red&&low>0&&out<.5){const w=.35+.65*max(0,sin(c*.9))+q.stir+q.near*.5;q.tail=[-1.52+.08*sin(c*3.4)*w-.1*q.found,0,(.34*sin(c*5.2)*w+.3*q.wig)*low]}
  if(inside){o.side+=.05*q.wig;o.yaw+=.10*sin(c*19)*q.stir;quake(q)}
  if(out>0){
    // Flat on his belly at the edge, the chin on the floor.
    const s=phase==='out'?low:1,k=go(out,.55,1),e=k*s;
    o.yaw+=PI*go(out,.36,.64);o.f+=s*way(out,[0,0],[.42,.36],[.56,.36],[1,-.19]);p.creep=mix(p.creep,.8*s,k);p.flop=.35*e;p.perk=(.35+.35*sin(c*.8))*e;f.wide=(.55+.4*q.near)*e;f.hy=.38*sin(c*1.1)*e;f.hz=.10*sin(c*.7)*e;
    if(red&&inside){
      // The paw: out, to the left, to the right, a pat on the floor, and quickly back.
      const u=(c*.55)%1,r=hold(u,.08,.86,.1,.1)*k*(1-q.stir*.5)*go(t,.1,.4),a=sin((u-.1)*PI*4);
      f.paw=r;f.px=.02+.13*a;f.py=.03+.05*Math.abs(Math.cos((u-.1)*PI*4));f.pz=.37+.10*r
    }
  }
  o.yaw+=PI*turned
}

// ---- The girl: back to the sofa, down on her bottom, «Тсс!», flat on her back, and three times
// she draws up her knees and pushes off. Then there are only two feet.
const LIE=1.50,home=.06;
function girl(q,o,f){
  const {t,phase,time:c}=q;let turned=1,sit=0,lie=0,at=0,knees=0;
  if(phase==='in'){
    turned=go(t,0,.42);sit=go(t,.2,.55)*(1-go(t,1.08,1.42));lie=go(t,1.02,1.42);
    const hush=hold(t,.5,1.12,.16,.14);f.right=hush;f.rx=.0;f.ry=.475;f.rz=.095;f.lean=.12*hush;f.hz=.14*hush;f.laugh=.25*hush;
    // Her feet stay where they push, then she draws them after her.
    let u=0;for(let i=0;i<3;i++){const a=1.45+.47*i;u+=go(t,a,a+.2);knees+=go(t,a,a+.2)*(1-go(t,a+.2,a+.44))}
    at=way(t,[0,0],[.5,-.33],[1.02,-.33],[1.42,-.98])+(home+.98)*u/3;
    q.lift=hold(t,1.3,2.9,.2,.1)*(.5+.5*knees);q.rattle=.4*knees;o.crouch=.5*hold(t,.05,.45,.15);f.mouth=.4*knees
  }else if(phase==='stay'){lie=1;at=home}
  else{
    // Out with a slide, up, a cloud of dust: a sneeze, and onto her feet.
    at=way(t,[0,home],[.12,home],[.55,-.98],[.72,-.98],[1.05,-.33],[1.62,-.12],[2,0]);lie=1-go(t,.66,1.05);sit=go(t,.7,1.05)*(1-go(t,1.6,1.95));
    knees=.8*hold(t,.02,.3,.1);q.lift=hold(t,0,.5,.06);if(t>1.0)achoo('girl',t-1.0,o,f);f.laugh=.8*hold(t,1.62,2,.12,.1);o.crouch=.35*hold(t,1.55,1.95,.15)
  }
  const inside=phase==='stay',out=inside?q.peek:0;
  // Whether she sits or lies or is on the way from one to the other: her bottom is on the floor.
  o.yaw+=PI*turned;o.f+=at;o.pitch-=LIE*lie;o.y+=(.10-mix(.668,.10,sit)*cos(LIE*lie))*max(sit,lie);f.seat=sit;o.crouch=max(o.crouch,.9*knees);
  if(lie>.4)f.wide=.4*lie;
  q.toes=lie*(1-out);
  if(inside){
    o.side+=.04*q.wig;o.yaw+=.07*sin(c*15)*q.stir;quake(q);
    // The stick: she kicks, her heels drum on the floor.
    o.pace=.55*q.stir+.35*q.found;o.crouch=max(o.crouch,.32*q.stir*(.5+.5*sin(c*11)));
    if(out>0){
      const there=out>.5,k=there?go(out,.5,1):1-go(out,0,.5);
      if(there){
        // On her belly now, chin on her fists, the hair on the floor.
        o.pitch=1.49;o.f+=1.17+.75*(1-k)-at+home;o.y=.085;f.neck=.5;f.hx=-1.2;f.hy=.35*sin(c*1.1);f.hz=.10*sin(c*.8);
        f.right=f.left=1;f.rx=-.12;f.lx=.12;f.ry=f.ly=.97;f.rz=f.lz=.075;f.laugh=.75*hold((c*.31)%1,.55,.95,.1)+.1;f.wide=0;o.crouch=0;o.pace=0
      }else o.f+=.85*(1-k)
    }
  }
}
// The whole sofa breathes with whoever lies under it, and hops when he wriggles.
function quake(q){const c=q.time;q.lift=.14+.05*sin(c*3.1)+.5*q.stir*(.5+.5*sin(c*19))+.35*q.found*(.5+.5*sin(c*23));q.rattle=max(q.stir,.6*q.found)}
export const sofa={
  id:'sofa',room:'lounge',label:'Под диван!',icon:'nook-sofa',time,
  spots:[{x:1.0,z:-4.28,h:PI/2},{x:1.0,z:-3.70,h:PI/2}],
  finger:[[1.44,.3,-4.4,.24],[1.44,.3,-4.0,.24],[1.44,.3,-3.6,.24],[1.44,.3,-3.2,.24],[1.44,.3,-2.6,.2],[1.44,.3,-2.1,.2]],
  finders:[[-.24,-.38],[-.24,.38],[-.46,0]],
  look:[[1.06,-2.72],[.52,-3.02],[.95,-1.78],[.30,-2.15]],
  grab:q=>q.girl?[.20,0,.15]:q.red?[.25,0,.07]:[.25,0,.12],
  pose(q,o,f){(q.dog?dog:q.girl?girl:puss)(q,o,f);o.f+=near*(q.phase==='in'?go(q.t,0,.5):q.phase==='out'?1-go(q.t,.45,q.T-.1):1)},after:toes,
  shot(q,wide){
    // Alone: near the tail. Somebody comes to look: along the sofa into the room.
    const n=q.mate?q.peek:0,z=(q.slot?.30:0)*(1-n)+.30*n,k=q.crowd*(1-.6*n),m=(a,b)=>a+(b-a)*k;
    return wide?[m(-.16,-.38)-.24*n,m(.52,.80)+.16*n,m(-4.90,-4.97)+z,m(1.12,1.0),m(.20,.24),m(-4.20,-3.92)+z,m(40,47)]:[m(-.34,-.52)-.3*n,m(.68,1.0)+.1*n,m(-4.94,-4.97)+z,m(1.22,1.06),m(.18,.26),m(-4.24,-4.08)+z,m(52,60)]
  },
  // Its painter is made with the page, not in the middle of the first joke.
  early:true,
  prop(kit){
    // The sofa itself: it tips on its back feet. The guitar on it goes along.
    const m=kit.loose('lounge',[-2.06,-.1,-2.6],[1.22,1.3,-1.38]),guitar=kit.find('lounge','Guitar');
    const T=kit.T,back=new T.Matrix4(),turn=new T.Matrix4(),rest=guitar&&guitar.matrix.clone(),on=guitar&&new T.Matrix4().makeTranslation(-.42,0,-1.984),off=guitar&&new T.Matrix4().makeTranslation(.42,0,1.984),e=new T.Euler();
    let up=0,v=0,still=true;
    function set(a,y,r){
      // About the line of the back feet, so that they stay on the floor.
      turn.makeRotationFromEuler(e.set(-a,0,r));back.makeTranslation(.42,0,2.36);m.makeTranslation(-.42,y,-2.36).multiply(turn).multiply(back);
      if(guitar){guitar.matrix.copy(off).multiply(m).multiply(on).multiply(rest);guitar.matrixWorldNeedsUpdate=true}
    }
    return {
      update(list,dt,t){
        let lift=0,rattle=0,knock=0;for(const q of list){lift=max(lift,q.lift||0);rattle=max(rattle,q.rattle||0);knock=max(knock,q.knock)}
        // A heavy thing on a spring: it comes up quickly and settles with a small bounce.
        v+=((lift*.055-up)*260-v*17)*dt;up+=v*dt;
        if(!list.length&&Math.abs(up)<3e-4&&Math.abs(v)<.01){if(!still){still=true;up=v=0;m.identity();if(guitar){guitar.matrix.copy(rest);guitar.matrixWorldNeedsUpdate=true}}return}
        still=false;const h=max(0,sin(PI*knock));set(max(-.004,up)+.045*h*(knock>0?1:0),.045*h,.009*sin(t*37)*rattle+.012*sin(t*31)*h)
      },
      reset(){up=v=0;still=true;m.identity();if(guitar){guitar.matrix.copy(rest);guitar.matrixWorldNeedsUpdate=true}}
    }
  },
  cues:[['in',.85,'rub',.5],['in',1.9,'boing',.5,'puffs'],['out',.35,'rub',.5,'fluff'],['out',1.36,'sneeze',.8,'fluff']]
};
