import {turn} from '../navigation.js';
import {auto,heroes,spot,gap,toward,ease,smooth,go,bump,hold,mix} from './grand-kit.js';

// The warm bonnet, an act of grand.js, only for the cats. 1 He jumps up, turns to the glass, and there
// sit two whom he knows. 2 Grandpa lets the wipers go: the head follows, a paw follows, faster and
// faster. The second time there is water with it, the third time the horn squeaks. 3 A finger runs along
// behind the glass, he hunts it, and at last the paw lies on it with the glass between them. 4 The cat
// sleeps with his cheek on the glass, grandpa opposite in the same pose, and grandma says «ш-ш».
// In winter the frost on the metal melts below him: a spot stays that looks like a cat.
const {PI,sin,cos,min,max,hypot,atan2}=Math,out=PI/2;
const cat=h=>h==='cat'||h==='red';
// Where he sits: before grandpa. A second cat sits before grandma and hunts her finger.
const seats={f:1.50,main:.30,other:-.36};
const wide=[[.5,1.2],[2.05,1.0],[3.35,.8],[4.3,.62],[5.0,.5]],wipes=5.9,hunt=7.4,sleep=8;
// Where the finger runs: across the glass from −1 on her side to 1 on his, and up from the bonnet.
const run1=[[.50,.68],[.22,.74],[.62,.64],[.30,.76],[.42,.70]],leaps=[1.35,2.55,3.7,4.85];

export function bonnetAct(g){
  const {gran,gramps,car}=g,done={},film={spot:0,melting:0,x:0,z:0,h:0,on:{cat:0,red:0}};
  let landed=0,flick=-9,extra=0,hit=-9,jumps=0,sat=0,plays=0,k2=0,cleaned=true;
  const p={x:0,y:0,z:0,h:0},q={x:0,y:0,z:0},cue=(run,dt,t)=>run.t>=t&&run.t-dt<t;
  const side=(h,run)=>h===run.who?seats.main:seats.other;
  // A point of the windscreen in the yard: `o` before the glass, or behind it with a minus.
  function pane(u,v,o,to={}){const a=car.screen(u,v,o);spot(a[0],a[2],0,to);to.y=a[1];return to}
  function clean(){tips.gran.on=tips.gramps.on=0;for(const b of [gran,gramps]){const n=b.p;n.shh=n.wonder=n.talk=n.twist=n.search=n.slap=0;n.point=0}}
  function begin(){for(const h in lies)lies[h][0]=lies[h][1]=0;landed=0;flick=-9;extra=0;hit=-9;jumps=0;clean();cleaned=false}
  function staged(run){flick=hit=-9;extra=0;if(run.stage===3)jumps=0}

  // ---- His body, on the screen that leads it.
  function perch(h,run){
    const s=run.stage,t=run.t,e=side(h,run);p.h=-out;let f=seats.f,x=e;
    if(s===3){const [u]=finger(run,h===run.who);x=mix(e,(u-(e>0?.36:-.36))*.62+e,.8);f=1.43-.33*reaching(run)}
    if(s===2)f-=.05*hold(t,1.9,5.6,.3);
    // Round he goes once, as they all do, and lies down along the glass.
    if(s===4){const c=go(t,.9,2.3);p.h=-out-PI*2*c+(e>0?.62:-.62)*go(t,2.0,2.6);f=mix(seats.f,1.30,go(t,1.8,2.6));x=e+.02}
    spot(x,f,p.h,p);p.y=car.bonnet(x,f)+.004;return p
  }
  function move(h,dt,k,run){
    const b=g.body(h);if(!cat(h)){const at=h==='girl'?looks.girl:looks.dog;g.stand(b,at,2.2,dt);return}
    const s=run.stage,a=perch(h,run);
    if(s===1&&!up(b)){const f=h===run.who?ground.main:ground.other;if(gap(b,f)>.12&&!b.air&&!(landed>0)){g.stand(b,f,2.9,dt);return}landed=.001}
    if(!up(b)||b.air){g.spring(b,{x:a.x,y:a.y,z:a.z,h:-out},dt);return}
    landed+=dt;const d=gap(b,a),n=min(d,.9*dt);if(d>1e-4){b.x+=(a.x-b.x)/d*n;b.z+=(a.z-b.z)/d*n}
    const w=s===2&&run.v[0]===2?bump(run.t,3.02,3.42):0;
    g.lift(b,a.y+.34*w);b.heading+=turn(b.heading,a.h)*ease(dt,s===4?9:8);
  }
  const up=b=>(b.y||0)>.5,ground={main:spot(seats.main,2.62,-out),other:spot(seats.other-.1,2.62,-out)},looks={girl:spot(-1.95,3.45,-out+.5),dog:spot(-2.5,3.15,-out+.3)};
  // Flat before the jump, and at last flat for good. Said after everybody else, or hunt.js lets him get up.
  const lies={cat:[0,0],red:[0,0]};
  function flat(h,run,dt){
    const s=run.stage,t=run.t,b=g.body(h),l=lies[h],e=ease(dt,5),lie=s===4?go(t,2.2,2.9):0,stalk=s===3?hold(t-lastLeap(run),.45,1.3,.2)*.55:s===2?.4*hold(t,1.6,2.0,.15):0;
    l[0]=s===4?lie:l[0]+(0-l[0])*e;l[1]+=(stalk-l[1])*e;if(g.walk.away(b))return;
    b.flop=l[0];b.creep=l[1];b.wiggle=l[1]>.2?1:0;b.perk=l[1];b.low=l[0]>.3||l[1]>.3
  }
  // Whoever jumps off is no longer askew, be it in the middle of the film.
  const bent={cat:false,red:false};
  function level(h){
    if(!bent[h])return;bent[h]=false;film.on[h]=0;const b=g.body(h);if(!b)return;b.tilt=b.bank=0;if(!g.walk.away(b)){b.flop=b.creep=b.wiggle=b.perk=0;b.low=false}
  }
  const lastLeap=run=>{let l=-9;for(const t of leaps)if(run.t>=t)l=t;return max(l,hit)};
  // How far he is stretched to the glass, 0…1.
  const reaching=run=>{let w=0;for(const t of leaps)w=max(w,hold(run.t,t-.12,t+.45,.12,.3));w=max(w,hold(run.t,hit-.02,hit+.4,.1,.25));return run.t>leaps[3]?hold(run.t,leaps[3]-.12,hunt-.5,.12,.4):w};
  // Where the finger is: every time he jumps it is somewhere else already, only the last time it stays.
  function finger(run,his=true){
    let n=min(4,jumps),u=1;for(let i=0;i<4;i++)if(run.t>=leaps[i])n=max(n,i+1);
    const at=run1[min(4,n)],from=run1[max(0,min(4,n)-1)],l=max(-9,lastLeap(run));u=go(run.t,l+.10,l+.34);
    const x=mix(from[0],at[0],u)+.05*sin(run.t*2.3),y=mix(from[1],at[1],u)+.035*sin(run.t*3.7);
    two[0]=his?x:-x;two[1]=y;return two
  }
  const two=[0,0];

  // ---- The picture
  function tick(dt,run){
    clean();cleaned=false;const s=run.stage,t=run.t,me=g.body(run.who);g.sit(gran);g.sit(gramps);k2+=dt;
    const inside=gran.u===0&&gramps.u===0,a=gran.p,b=gramps.p;car.wipers=0;
    for(const h of heroes){if(!cat(h))continue;if(!g.in(h)){level(h);continue}const c=g.body(h),y=up(c)?1:0;bent[h]=true;flat(h,run,dt);film.on[h]=y&&!c.air?1:0;if(y&&!g.walk.away(c))c.floor=c.y-.5;c.tilt=(c.tilt||0)+(-.20*y*cos(turn(-out,c.heading))-(c.tilt||0))*ease(dt,8);c.bank=(c.bank||0)+(.20*y*sin(turn(-out,c.heading))-(c.bank||0))*ease(dt,8)}
    g.glance(gran,me,.9);g.glance(gramps,me,.9);
    if(s===1){
      if(cue(run,dt,.05))g.emit('mew',{x:me.x,y:.4,z:me.z,h:run.who});
      const u=up(me)?1:0;sat+=(u-sat)*ease(dt,6);if(u&&!film.hop){film.hop=true;g.emit('hop',{x:me.x,y:me.y,z:me.z})}
      for(const h of heroes)if(g.in(h)&&cat(h)){
        // Up here he sniffs the warm metal, then he sits and looks: who is that in there?
        const f=g.fun(h),y=up(g.body(h))?1:0,n=hold(landed,.25,1.0,.2)*y;f.sit=.95*y*(1-n);f.wag=.7;f.wide=.4;f.hx=mix(-.16,.42,n);f.neck=.2*y+.3*n;f.hz=.18*sin(k2*1.6)*y*(1-n);f.shut=.7*n;
        // As long as the two are still on their way he washes a paw.
        if(!inside&&landed>1.6){const l=.5+.5*sin(k2*6);f.paw=.9;f.px=.03;f.py=.33+.03*l;f.pz=.17;f.tongue=.7*l;f.hx=.35;f.lap=l*2-1}
      }
      a.laugh=.5;b.laugh=.4;a.eyes=1+.4*hold(t,0,1.4,.1);b.bend=.12*sat;b.wonder=.5*sat;a.wave=-.8*hold(t,.2,1.5,.2);
      if(g.mine()&&up(me)&&!me.air&&inside&&landed>1.1||g.mine()&&t>16)g.next(2,run.v[0]||0)
    }else{film.hop=false;if(s===2)swish(dt,run,me);else if(s===3)glass(dt,run);else doze(dt,run)}
    friends(run)
  }
  function friends(run){for(const h of ['girl','dog'])if(g.in(h)&&h!==run.who){const f=g.fun(h),c=.5+.5*sin(k2*12);if(h==='girl'){f.laugh=run.stage===4?.4:.9;if(run.stage===4){f.right=1;f.rx=-.015;f.ry=1.08;f.rz=.17}else{f.right=f.left=1;f.rx=-.03-.07*c;f.lx=.03+.07*c;f.ry=f.ly=.9;f.rz=f.lz=.24}}else{f.sit=1;f.wag=1;f.hx=-.3;f.hz=.2*sin(k2*1.7);f.mouth=.4;f.tongue=.4}}}
  // His eyes on a place: the whole head goes with it.
  function follow(h,at,w){
    const c=g.body(h),f=g.fun(h),y=turn(c.heading,toward(c,at)),d=max(.12,hypot(at.x-c.x,at.z-c.z)-.2);
    f.hy=mix(f.hy,max(-1.1,min(1.1,y)),w);f.hx=mix(f.hx,max(-.75,min(.5,-atan2(at.y-(c.y+.40),d)*.9)),w)
  }
  // ---- «Вжик!»
  function swish(dt,run,me){
    const t=run.t,a=gran.p,b=gramps.p,joke=run.v[0]||0;let w=0,n=0;
    wide.forEach(([x,l],i)=>{if(t>=x)n=i;w=max(w,bump(t,x,x+l));if(cue(run,dt,x+.03)||cue(run,dt,x+l*.55))g.emit('wipe',Object.assign(pane(.3,.5,.05,{}),{n:i}))});
    w=max(w,bump(t,flick,flick+.55));car.wipers=smooth(w);
    const wet=joke===1?go(t,2.95,3.1):0,toot=joke===2?go(t,3.0,3.06):0;
    if(joke===1&&(cue(run,dt,2.95)||cue(run,dt,3.2)))g.emit('splash',pane(.32,.35,.06,{}));
    if(joke===2&&cue(run,dt,3.0))g.emit('squeak',{x:auto.x,y:1,z:auto.z});
    for(const h of heroes){
      if(!g.in(h)||!cat(h))continue;const f=g.fun(h),main=h===run.who,tip=car.wiper(main?0:1);spot(tip[0],tip[2],0,q);q.y=tip[1];
      f.sit=.9*(1-hold(t,1.95,5.5,.3)*.85);f.wag=1;f.wide=.8;f.neck=.25;f.mouth=.25*bump(t,.55,1.1);follow(h,q,t>.4?1:0);
      // First only the eyes, then a paw, then both and with all his heart.
      const c=g.body(h),near=1-go(gap(c,q),.62,.95),slap=(n>=1||t<flick+.6)?hold(w,.35,2,.25)*near:0;
      if(n<4||t<flick+.6){if(slap>.03)g.touch(h,'paw',q,'',slap,0,0,.0)}else{const both=hold(t,5.0,wipes,.15,.2);g.touch(h,'hands',q,'',both);f.hx=-.2}
      if(wet){f.twist=t>3.35&&t<4.25?(t-3.35)/.9:0;f.shut=hold(t,3.0,3.5,.05,.2);f.squash=-.4*bump(t,2.98,3.3)}
      if(toot){f.puff=hold(t,3.02,4.2,.08,.6);f.arch=hold(t,3.02,3.8,.06,.4);f.wide=1}
      if(cue(run,dt,wide[1][0]+.55)||cue(run,dt,wide[2][0]+.4)||cue(run,dt,wide[3][0]+.3))g.emit('pat',{x:q.x,y:q.y,z:q.z})
    }
    // One hand at the lever, both laugh; the second one with her hands on her cheeks.
    b.laugh=mix(.4,1,go(t,1.2,2.4));b.eyes=1;b.bend=.10;g.touch('gramps','l',lever,'',.9,0,.02*sin(t*9)*w,0);b.nod=.05;
    a.laugh=mix(.5,1,go(t,2.2,3));const m=hold(t,2.6,wipes-.3,.3);if(m>.02){g.touch('gran','l','gran','cheek',m,.02,-.03,0,1);g.touch('gran','r','gran','cheek',m,-.02,-.03,0,-1)}
    if(wet){b.wonder=hold(t,2.95,3.7,.1);b.eyes=1+.8*hold(t,2.95,3.7,.1)}if(toot){b.wonder=hold(t,3.0,3.8,.05);b.eyes=1+.9*hold(t,3,3.9,.05);a.eyes=1+.5*hold(t,3,3.7,.05)}
    if(cue(run,dt,2.5)||cue(run,dt,4.4))g.emit('ha',{x:auto.x+.4,y:1.2,z:auto.z});
    if(g.mine()&&t>=wipes+extra)g.next(3,run.v[0]||0)
  }
  const lever=Object.assign(spot(.53,.46),{y:1.0});
  // From a place in the yard into the space of the model that sits in the car.
  function own(b,at,to){const dx=at.x-b.x-(b.ox||0),dz=at.z-b.z-(b.oz||0),s=sin(b.heading),c=cos(b.heading);to.x=dx*c-dz*s;to.y=at.y-(b.y||0)-(b.oy||0);to.z=dx*s+dz*c;return to}
  // Where the two forefingers shall be; grand-bonnet-parts.js measures where they really are, and `fix` is what is missing.
  const tips=film.tips={gran:{on:0,hand:'r',x:0,y:0,z:0,fix:{x:0,y:0,z:0}},gramps:{on:0,hand:'l',x:0,y:0,z:0,fix:{x:0,y:0,z:0}}};
  const tipOf={x:0,y:0,z:0};
  function points(b,hand,u,v,w){
    // The tip of the forefinger is on the glass, the palm eleven centimetres behind it.
    const e=tips[b.id];pane(u,v,-.012,tipOf);e.on=w;e.hand=hand;e.x=tipOf.x;e.y=tipOf.y;e.z=tipOf.z;tipOf.x+=e.fix.x;tipOf.y+=e.fix.y;tipOf.z+=e.fix.z;
    own(b,tipOf,tipOf);const x=tipOf.x-(hand==='r'?-.17:.17),y=tipOf.y-1.0,z=tipOf.z-.1,l=hypot(x,y,z)||1;
    g.hand(b,hand,tipOf.x-x/l*.115,tipOf.y-y/l*.115,tipOf.z-z/l*.115,w);g.palm(b,hand,0,-1,.15);b.p.grip[hand]=.85*w;if(hand==='r')b.p.point=w;else b.p.point=pointLeft
  }
  const pointLeft={l:1,r:0};
  function glass(dt,run){
    const t=run.t,a=gran.p,b=gramps.p,L=hunt+extra,caught=go(t,leaps[3]+.05,leaps[3]+.3),show=hold(t,.1,L-.25,.35,.3);
    const other=heroes.some(h=>cat(h)&&h!==run.who&&g.in(h));
    let [u,v]=finger(run,true);points(gramps,'l',u,v,show);b.bend=.45*show;b.nod=-.10*show;gramps.ahead=.17*show;b.laugh=mix(.45,1,caught);b.eyes=1+.3*(1-caught);
    g.touch('gramps','r',wheel,'',.8,0,.03,0);pane(u,v,.03,q);
    for(const h of heroes){
      if(!g.in(h)||!cat(h))continue;const main=h===run.who,f=g.fun(h);if(!main){const w=finger(run,false);pane(w[0],w[1],.03,q);points(gran,'r',w[0],w[1],show);a.bend=.50*show;gran.ahead=.17*show}
      const r=reaching(run);f.wag=1;f.wide=1-.7*caught;f.neck=.3;f.sit=(1-r)*.35*(1-go(t,.2,.6));follow(h,q,1);
      // One jump, both paws on the glass; and at last the pads on the very finger.
      if(r>.02){g.touch(h,'hands',q,'',r,0,main?-.02:-.02,0)}
      f.shut=.9*hold(caught,.8,9,.2)*go(t,leaps[3]+.7,leaps[3]+1.1);f.rub=0;f.squash=.15*bump(t%1.2,0,.4)*(1-r)
    }
    for(let i=0;i<4;i++)if(cue(run,dt,leaps[i]))g.emit(i<3?'pat':'caught',{x:q.x,y:q.y,z:q.z});
    if(!other){a.laugh=.8;g.glance(gran,q,1);a.lean=.35;const m=hold(t,.5,L-.4,.3);g.touch('gran','r','gran','chest',m,-.03,.06,.05)}else a.laugh=.8;
    if(cue(run,dt,2.7)||cue(run,dt,leaps[3]+.5))g.emit('ha',{x:auto.x+.4,y:1.2,z:auto.z});
    if(t>1)done[run.who]=true;
    if(g.mine()&&t>=L)g.next(4,run.v[0]||0)
  }
  const wheel=Object.assign(spot(.26,.34),{y:.86}),arms=Object.assign(spot(.44,.42),{y:.95}),print=spot(.05,1.59,out);
  // ---- Cheek to cheek, with the glass between them.
  function doze(dt,run){
    const t=run.t,a=gran.p,b=gramps.p,L=sleep+extra,yawn=hold(t,.15,1.1,.25),yawn2=hold(t,1.0,2.0,.25),d=go(t,2.3,3.4)*(1-go(t,L-.5,L));
    for(const h of heroes)if(g.in(h)&&cat(h)){
      const f=g.fun(h),l=go(t,2.2,3.0),br=.5+.5*sin(t*1.9);f.mouth=.9*yawn;f.shut=max(.8*yawn,l);f.hx=mix(-.35*yawn,.10+.05*br,l);const m=h===run.who?1:-1;f.hz=mix(0,.36*m,l);f.hy=mix(0,.76*m,l);f.neck=.25*l;f.wag=.35*(1-l);f.squash=.05*sin(t*1.9)*l
    }
    // He yawns after him, leans over the wheel to him, cheek to cheek, and is gone.
    b.wonder=yawn2;b.eyes=1-max(yawn2*.9,d);b.nap=d;b.bend=.8*d;b.nod=-.6*d+.05*sin(t*1.9)*d;b.lean=-.4*d;b.look=mix(b.look,-.95,d);gramps.ahead=.17*d;b.laugh=.3*(1-go(t,.2,1));
    g.touch('gramps','l',arms,'',max(.6*(1-yawn2),d),0,.0,0);if(d<.02)g.touch('gramps','r',wheel,'',.6*(1-yawn2),0,.03,0);
    // She sees them both, and then you: «ш-ш-ш».
    const hush=hold(t,3.4,L-.6,.35);a.laugh=.45;a.look=mix(a.look,.95,hush);a.shh=hush;a.nod=.05;const pat=hold(t,2.6,3.5,.3);if(pat>.02)g.touch('gran','l','gramps','shoulder',pat,0,.03,0,-1);
    if(cue(run,dt,.2)||cue(run,dt,1.05))g.emit('yawn',{x:auto.x,y:1,z:auto.z,h:run.t>1?'gramps':run.who});for(let i=0;i<5;i++){if(cue(run,dt,3.3+i*2.2))g.emit('snore',{x:gramps.x,y:1.1,z:gramps.z});if(cue(run,dt,4.3+i*2.2))g.emit('purr',{x:g.body(run.who).x,y:1.1,z:g.body(run.who).z})}
    // The print lies in the middle of the white, ears to the glass: so everybody can read it.
    if(t>3){film.spot=min(1,film.spot+dt*.35);film.x=print.x;film.z=print.z;film.h=print.h}film.melting=t>3?1:0;
    if(t>2)done[run.who]=true;if(g.mine()&&t>=L)g.end()
  }

  const knob={id:'grand-bonnet',label:'',icon:'',at:gramps,hop:1,tap:()=>poke()};
  function press(run,told){
    const s=run.stage,t=run.t,c=g.body(run.who);
    if(s===2){if(t>flick+.6&&t<wipes-.8){flick=t;if(extra<1.2)extra+=.2;g.emit('wipe',Object.assign(pane(.3,.5,.05,{}),{n:3}))}else g.emit('chirp',{x:c.x,y:c.y+.3,z:c.z,h:run.who})}
    else if(s===3){if(t>lastLeap(run)+.75&&t<leaps[3]-.3){hit=t;jumps=min(3,jumps+1);g.emit('pat',{x:q.x,y:q.y,z:q.z})}else g.emit('chirp',{x:c.x,y:c.y+.3,z:c.z,h:run.who})}
    else if(s===4){if(extra<6&&t>3)extra+=1.5;g.emit('purr',{x:c.x,y:1.1,z:c.z})}
    else g.emit('chirp',{x:c.x,y:.4,z:c.z,h:run.who});
    if(!told)g.tell(1)
  }
  const poke=()=>{if(g.run)press(g.run)};
  const shot={id:'grand-bonnet',x:0,z:0,yaw:0,far:0,y:0,high:0,free:false,soft:true,own:true};
  // [s, f, how far round to HER side, how far away, the height it looks at, its own height]. From there one sees them
  // all: his whole face, the finger and the pads of the paw. From his own side the pillar of the car is before him.
  // `pair`: with two cats one would hide the other, so from ahead and from above.
  const lens={
    wide:[[.10,1.45,.55,2.7,.95,1.75],[.34,.80,.80,1.45,1.12,1.62],[.33,.86,.84,1.36,1.14,1.60],[.30,.95,.80,1.45,1.05,1.6],[.35,.92,.80,1.10,1.06,1.48],[.12,.86,.62,1.80,1.02,1.70]],
    tall:[[.10,1.45,.45,3.0,.95,1.95],[.30,.84,.70,1.75,1.12,1.80],[.30,.88,.78,1.60,1.14,1.75],[.30,.92,.75,1.70,1.05,1.7],[.34,.90,.75,1.35,1.04,1.62],[.10,.90,.55,2.00,1.0,1.85]],
    pair:[[.0,1.4,.30,2.7,.95,1.95],[-.02,.92,.26,2.05,1.02,2.15],[-.02,.92,.26,1.95,1.02,2.15],[-.02,.95,.26,2.05,1.0,2.15],[-.02,1.0,.42,1.85,1.0,2.0],[-.02,.95,.26,2.1,1.0,2.1]]};
  function view(run,aspect){
    const s=run.stage,t=run.t,tall=aspect<1,two=g.in('cat')&&g.in('red');
    // For the sleep close to the two cheeks, and then back a little: grandma has something to tell you.
    const l=(two?lens.pair:tall?lens.tall:lens.wide)[s<4?s-1:t<2.2?3:t<5?4:5];
    spot(l[0],l[1],0,shot);shot.yaw=-out+l[2];shot.far=l[3]*(two&&tall?1.12:1);shot.y=l[4];shot.high=l[5];return shot
  }
  // At the end he stands before the bonnet and looks at the two, and at the spot where he has slept.
  const last={id:'grand-bye',x:0,z:0,yaw:-out+.34,far:0,y:.88,high:1.95,free:false,soft:true,own:true};
  function bye(aspect){spot(.05,1.85,0,last);last.yaw=-out+.34;last.far=aspect<1?3.0:2.7;last.high=1.95;
    // In winter from higher up, and nearer: what is that in the frost?
    if(g.winter){spot(.08,1.55,0,last);last.yaw=-out+.16;last.far=aspect<1?1.8:1.95;last.high=2.35}return last}
  return {id:'bonnet',bye,most:50,range:5,film,begin,staged,tick,move,poke,view,talk(){if(g.run)press(g.run,true)},
    offers:h=>cat(h)?[{id:'bonnet',label:'На капот!',icon:'grand-bonnet',v:[plays%3],bias:done[h]?1.2:-3.2,hop:done[h]?0:1}]:none,
    joins:(h,run)=>cat(h)&&run.stage<4?{label:'И я!',icon:'grand-bonnet'}:null,
    wish:h=>cat(h)&&!done[h]&&g.where!=='fort'?{icon:'grand-bonnet',rank:1,say:'Капот тёплый! Прыгай!'}:null,
    prompt(run){const s=run.stage;knob.label=s===2?'Вжик!':s===3?'Лови!':s===4?'Мур!':'Тепло!';knob.icon=s===2?'grand-wiper':s===3?'grand-finger':s===4?'grand-doze':'grand-bonnet';return knob},
    things:run=>{if(run.stage!==3&&run.stage!==2)return none;touch1[0].tap=poke;touch1[0].x=q.x;touch1[0].y=q.y;touch1[0].z=q.z;return touch1},
    pause(){if(!cleaned){clean();cleaned=true}},
    stop(run,ok){
      car.wipers=0;clean();cleaned=true;film.hop=false;film.melting=0;film.on.cat=film.on.red=0;
      for(const h in bent)level(h);
      // From the house of the blanket they have come back into the warm car, and there they stay.
      if(run.stage>1)g.where='car';
      if(ok||run.stage>=3){plays++;done[run.who]=true;g.mark(run.who==='red'?1:0)}
    }}
}
const none=[],touch1=[{x:0,y:0,z:0,r:60,tap(){}}];
