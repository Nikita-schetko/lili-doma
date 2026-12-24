// The little films of Пуговка, see kitten.js. Each one is a pure function of its own clock, so
// it looks the same on every screen: `t` seconds, `f` the film, `a` the hero with her, `m` his
// face and paws (`plain` in antics.js), `s` the stage. No polygons in here.
const {PI,sin,cos,min,max,abs,hypot,atan2}=Math;
const clamp=x=>x<0?0:x>1?1:x,smooth=x=>x*x*(3-2*x);
export const ramp=(t,a,b)=>smooth(clamp((t-a)/(b-a)));
export const bump=(t,a,b)=>t<=a||t>=b?0:sin(PI*(t-a)/(b-a));
export const hold=(t,a,b,e=.18,f=e)=>ramp(t,a,a+e)*(1-ramp(t,b-f,b));
const mix=(a,b,t)=>a+(b-a)*t;
const gap=(a,b)=>hypot(a.x-b.x,a.z-b.z);
export const lengths={peek:4.9,meet:9,mama:14.6,tail:6.2,roll:5.4,nap:6.4,crown:6.4,song:6.2,pet:5.6,sniff:6.2};
// How far apart the two stand when their noses touch: his neck stretched, and her short one.
const NOSE=.50;

// Falls over on her back (w 0 to 1) round her own length, to the side `d`.
function over(k,w,d){k.roll=d*PI*w;if(w>.12)k.pose='back';k.up=max(k.up,.06*sin(PI*w))}
// She steps from her place at the start of the film to a place beside him, eased.
function glide(k,p,u,h,dt,s,rate=9){
  const x=k.x,z=k.z;k.x=mix(p.x,p.tx,u);k.z=mix(p.z,p.tz,u);
  const v=hypot(k.x-x,k.z-z)/max(dt,.004);k.speed+=(min(v,3)-k.speed)*s.ease(dt,14);
  if(h!==undefined)k.heading+=s.turn(k.heading,h)*s.ease(dt,rate);else if(v>.12)k.heading+=s.turn(k.heading,atan2(k.x-x,k.z-z))*s.ease(dt,13)
}
const place=(a,q,p,h=a.heading)=>({x:a.x+sin(h)*q+cos(h)*p,z:a.z+cos(h)*q-sin(h)*p});
const towards=(a,b)=>atan2(b.x-a.x,b.z-a.z);

export const scenes={
  // Flat in front of the gap. Two eyes in the dark; a nose; a sneeze; and both of them jump.
  peek(t,dt,f,a,m,s){
    const k=s.k,h=towards(a,k),scare=ramp(t,2.62,2.72)*(1-ramp(t,3.25,3.7));
    if(!f.at0)f.at0={x:a.x,z:a.z};
    const back=.13*ramp(t,2.62,2.8);s.move(a,f.at0.x-sin(h)*back,f.at0.z-cos(h)*back,dt,h,8);if(t<2.6||t>2.85)s.stop(a);
    s.low(a,.95*hold(t,-.2,2.66,.35,.08));
    m.wide=max(.6*hold(t,.9,2.6),scare);m.neck=.45*hold(t,.3,2.6,.5,.1)-.5*scare;m.hx=.16*hold(t,.3,2.6,.4,.1);m.puff=scare;m.squash=-.4*bump(t,2.6,2.76)+.2*bump(t,2.74,3.05);
    m.droop=.7*scare;m.sit=ramp(t,3.3,3.75);m.wag=.3+.7*scare;m.hz=-f.side*.32*ramp(t,3.7,4.1);m.hy=.24*ramp(t,.3,.9)*(1-scare);m.shut=max(bump(t,1.55,1.95),bump(t,3.95,4.45));
    // She: nothing but eyes at first.
    const out=.10*ramp(t,1.35,1.7)+.09*ramp(t,2,2.3)-.25*ramp(t,2.62,2.74)+.23*ramp(t,3.7,4.3),n=s.nest||f.at;
    k.x=f.at.x+.06+out;k.z=f.at.z;k.heading+=s.turn(k.heading,towards(k,a)-.45)*s.ease(dt,4);k.pose=t>4?'sit':'crouch';
    k.dark=1-.8*hold(t,1.9,2.68,.35,.08)-.85*ramp(t,3.75,4.3);k.wide=max(.5,scare);k.look=1;k.shut=max(bump(t,.72,.96),bump(t,1.02,1.24),ramp(t,2.36,2.44)*(1-ramp(t,2.7,2.76)),bump(t,3.5,3.68));
    k.nose=hold(t,1.6,2.3);k.nod=.45*ramp(t,2.3,2.5)*(1-ramp(t,2.58,2.64))-.55*bump(t,2.58,2.8);k.mouth=.8*bump(t,2.54,2.74);k.droop=max(.5*hold(t,0,1.9),scare);k.crest=scare;k.tilt=.4*ramp(t,4.15,4.5);
    s.cue(f,0,.3,()=>s.say('rustle',{gain:.6}));s.cue(f,1,2.6,()=>{s.say('chi');s.say('jump',{h:f.h})});s.cue(f,2,4.2,()=>s.pi(0,.8))
  },
  // Nose to nose; one big lick over the whole of her head, and over she goes. Then under his chin.
  meet(t,dt,f,a,m,s){
    const k=s.k,d=-f.side;
    if(!f.p){f.p=1;
      // At her door he looks along the wall, wherever she has been playing: the lens knows that place.
      const h=gap(a,s.nest.stand)<.5?towards(a,{x:s.nest.x+.43,z:s.nest.z+.14}):towards(a,k);f.h0=h;f.from.x=a.x;f.from.z=a.z;const g=max(NOSE,min(gap(a,k),.75));
      f.q={x:a.x+sin(h)*g,z:a.z+cos(h)*g};if(!s.free(f.q.x,f.q.z,.07))f.q={x:k.x,z:k.z};f.g=gap(a,f.q)}
    const h=f.h0,go=(f.g-NOSE)*ramp(t,.8,1.35)+.07*ramp(t,1.95,2.3)-.05*ramp(t,3.2,3.6)+.0*t;
    s.move(a,f.from.x+sin(h)*go,f.from.z+cos(h)*go,dt,h,8);if(t>1.4&&(t<1.95||t>3.7))s.stop(a);
    s.low(a,.6*(1-ramp(t,.5,1.1)));
    // Her two brave steps, then her nose goes up to his.
    const under=ramp(t,6.35,7.2),u=ramp(t,.05,.7);
    if(t<6.3)glide(k,{x:f.at.x,z:f.at.z,tx:f.q.x,tz:f.q.z},u,t<.5?undefined:h+PI,dt,s);
    else{const e=place(a,.29,.06*f.side,h),v=under;glide(k,{x:f.q.x,z:f.q.z,tx:e.x,tz:e.z},v,-f.yaw-.35*s.turn(-f.yaw,h+PI),dt,s,6)}
    const kiss=hold(t,1.05,2.15,.3,.16),lick=hold(t,2.2,3.3,.14,.2),fall=ramp(t,3.02,3.42)*(1-ramp(t,4.95,5.35)),shake=hold(t,5.4,6.2,.1,.15),near=ramp(t,7,7.5);
    k.pose=t<.72?'stand':'sit';k.look=t<3?1:0;k.wide=max(.6*(1-u),hold(t,3.1,5.2,.1,.4));k.nose=kiss>.3?1:0;k.nod=.30*hold(t,.7,2.15,.3)-.55*lick+.25*hold(t,4,4.9)*0+.2*near;
    k.shut=max(bump(t,1.4,1.85),lick>.1?lick:0,shake,near);k.droop=max(.4*(1-u),lick,.5*fall);k.squash=-.42*lick*ramp(t,2.35,2.8)+.15*bump(t,3.3,3.6);k.mouth=.5*bump(t,3.6,4.7);
    k.crest=max(ramp(t,2.7,3)*(1-ramp(t,6.1,6.4)));k.twist=shake;k.purr=near;k.wag=.4+.6*kiss;k.tilt=-.3*f.side*near;
    over(k,fall,d);k.kick=.9*hold(t,3.35,4.9,.15,.2);k.turn=fall>.5?-d*.5*sin(t*2.2):0;
    // He.
    const stroke=ramp(t,2.35,3.05);
    m.aim=max(kiss,lick)*.95;m.neck=.5*kiss+.35*lick;m.shut=max(bump(t,1.45,1.95),.9*lick,near);m.tongue=lick;m.lap=mix(-1,1,stroke)*lick;m.wide=.6*hold(t,3.35,4.2,.1,.3);
    m.hx=.66*hold(t,3.4,6.6,.3)+.40*near;m.hz=f.side*.34*hold(t,3.7,5,.25)-f.side*.22*near;m.hy=f.side*.55*near;m.sit=ramp(t,3.7,4.2);m.wag=.3+.5*near;m.mouth=.25*hold(t,3.5,4.4);m.neck+=.2*near;m.squash=-.12*near;
    s.touch(0,'nose',lick>kiss?stroke>.55?'crown':'brow':'nose',max(kiss,lick),0,lick>kiss?.015:0,0);
    s.cue(f,0,1.2,()=>s.say('nose'));s.cue(f,1,2.35,()=>s.say('lick',{big:1}));s.cue(f,2,3.35,()=>s.say('plop'));s.cue(f,3,3.75,()=>s.pi(1,.8));s.cue(f,4,5.45,()=>s.say('ruffle'));
    s.cue(f,5,7.2,()=>{s.say('purr',{h:f.h});s.say('love',{gain:1.2})});s.cue(f,6,8,()=>s.pi(2,.5))
  },
  // Under the old lime. She sees her mother, her mother sees her. `f.lap` is the place for it, see
  // kitten.js: both turn a little towards the lens, so that one sees two faces and no back.
  mama(t,dt,f,a,m,s){
    const k=s.k,c=f.m,o=f.lap,h=o.h,w=s.turn(h,-f.yaw)>0?1:-1,sin1=sin(h),cos1=cos(h),at=(q,p)=>({x:o.x+sin1*q+cos1*p*w,z:o.z+cos1*q-sin1*p*w});
    // ---- The mother: up on the bough she hears it, down she comes.
    const up=f.up,down=ramp(t,2.15,2.95),y=c?c.perch.y:2.3;
    if(c){
      const p=c.perch,fly=up*clamp((t-2.15)/.8);
      if(up&&t<2.15){c.x=p.x;c.y=p.y;c.z=p.z;c.pose=t<1.05?c.home:t<1.75?'stand':'crouch';c.look=1;c.heading+=s.turn(c.heading,towards(p,a))*s.ease(dt,5)}
      else{
        const g=.14*ramp(t,3.9,4.7);c.x=up?mix(p.x,o.x,fly):f.c.x+(o.x-f.c.x)*ramp(t,0,.8);c.z=up?mix(p.z,o.z,fly):f.c.z+(o.z-f.c.z)*ramp(t,0,.8);c.x+=sin1*g;c.z+=cos1*g;
        c.y=up?mix(p.y,s.floorY,fly)+(fly<1?.9*fly*(1-fly):0):s.floorY;c.leap=up&&fly<1?sin(PI*fly)**.5:0;c.heading+=s.turn(c.heading,h+w*.55*ramp(t,4.3,5.1)*(1-.8*hold(t,9.5,11.7,.4)))*s.ease(dt,9);
        c.pose=fly<1&&up?'stand':t<3.4?'crouch':t<4.9?'stand':'sit'
      }
      c.speed=t>3.9&&t<4.7?.25:0;c.place=up&&t<2.9?'perch':'ground';c.meow=.9*max(bump(t,1.25,1.75),bump(t,3.3,3.8));c.arch=0;c.wash=0;c.nose=hold(t,5.05,5.75,.2)>.4?1:0;
      const s1=bump(t,5.9,6.75),s2=bump(t,6.85,7.7),s3=bump(t,7.8,8.6),lick=max(s1,s2,s3),far=hold(t,9.7,11.5,.35),stroke=t<6.75?ramp(t,5.9,6.75):t<7.7?ramp(t,6.85,7.7):ramp(t,7.8,8.6);
      c.turn=-w*(.66*far+.34*hold(t,4.6,9.5,.4));c.nod=-1.02*hold(t,4.95,8.8,.4)-.10*lick+.36*lick*stroke+far*(.10-.24*bump(t,10.2,10.7)+.34*ramp(t,10.55,11.1))-.42*ramp(t,11.9,12.5);
      c.tongue=max(lick,hold(t,10.15,11.15,.14,.2));c.shut=max(.9*hold(t,5.2,5.8),.75*lick,ramp(t,12.2,12.7));c.look=t<5?1:0;c.purr=t>5.2?1:0;c.wag=.5;c.tilt=w*.2*ramp(t,12,12.6);c.snug=0
    }
    // ---- The child: one squeak, stiff with wonder, then she runs, falls over her own paws and rolls into the soft belly.
    const start=place(at(1.75,0),.10,-.34*w,h+PI),run=clamp((t-3.65)/1.05),q=at(.42,.03);
    if(t<3.6){
      if(!f.seat)f.seat=f.seated?1:.001;
      const e=ramp(t,.05,.55);k.x=mix(f.at.x,start.x,e);k.z=mix(f.at.z,start.z,e);k.up=.24*sin(PI*e)*(f.seated?1:.2)+(f.seated?.36*(1-e):0);k.speed=e<1?1:0;f.s=start;
      k.pose=t<.6?'stand':t>2.9?'stand':'sit';const at1=c||o;k.heading+=s.turn(k.heading,towards(k,at1))*s.ease(dt,9);k.look=1;k.nod=.5*hold(t,.7,2.7,.3);k.wide=ramp(t,1.3,1.6);k.mouth=.9*max(bump(t,.8,1.2),bump(t,3,3.3));k.wag=.2+.8*ramp(t,2.95,3.1);k.tilt=.25*hold(t,1.4,2.1)
    }else{
      const e=run<.55?run*.95:mix(.5225,1,smooth(clamp((run-.55)/.45))),x=k.x,z=k.z;k.x=mix(f.s.x,q.x,e);k.z=mix(f.s.z,q.z,e);
      if(t<4.8){const v=hypot(k.x-x,k.z-z)/max(dt,.004);k.speed=min(v,3);k.heading+=s.turn(k.heading,atan2(q.x-f.s.x,q.z-f.s.z))*s.ease(dt,14);k.pose='stand';k.up=.03*abs(sin(t*13))*(1-ramp(run,.5,.55));k.wide=1;k.wag=1;
        const r=clamp((run-.5)/.5);k.pitch=2*PI*smooth(r);k.up+=.07*sin(PI*r)}
      else{
        // Under the big chin, eyes shut, pushed flat by every stroke of the tongue.
        const s1=bump(t,5.9,6.75),s2=bump(t,6.85,7.7),s3=bump(t,7.8,8.6),lick=max(s1,s2,s3),snug=ramp(t,8.7,9.4);
        k.speed=0;const e=at(mix(.42,.27,snug),mix(.03,.10,snug));k.x+=(e.x-k.x)*s.ease(dt,7);k.z+=(e.z-k.z)*s.ease(dt,7);k.heading+=s.turn(k.heading,h+PI-w*(.72+.5*snug))*s.ease(dt,7);
        k.pose='sit';k.nose=hold(t,5.05,5.75,.15)>.3?1:0;k.nod=.42*hold(t,4.95,5.85,.25)-.18*lick;k.squash=-.32*lick;k.droop=max(.8*lick,.3*snug);k.shut=max(.95*hold(t,5.75,8.7,.2),bump(t,5.3,5.6),ramp(t,9.4,9.9)*(1-hold(t,10,11.6))*(1-ramp(t,12.8,13.2)),bump(t,13.7,13.95));k.crest=.8*ramp(t,6.3,6.6)*(1-ramp(t,12,12.6));k.purr=1;k.wag=.8;k.look=hold(t,9.9,11.7)>.3?1:0;
        k.tilt=w*.35*snug;k.wide=.4*max(hold(t,10.4,11.4),hold(t,12.9,14.4))
      }
    }
    // ---- And he: proud, then a little to one side, looking at a leaf. But mothers wash everybody.
    const come=ramp(t,7.6,9.2),far=hold(t,9.7,11.5,.35),g=mix(1.75,.56,come),pp=-.36*come,e=at(g,pp),there=ramp(t,0,.7),wet=ramp(t,10.35,11.0);
    if(t<.7){e.x=mix(f.from.x,e.x,there);e.z=mix(f.from.z,e.z,there)}
    s.move(a,e.x,e.z,dt,t<7.6?h+PI-w*.2:h+PI-w*.3*come,6);if(t<7.6||t>9.25)s.stop(a);
    m.sit=max(hold(t,.6,7.5,.4,.3),ramp(t,9.2,9.6));m.hx=-.42*up*hold(t,.7,2.7,.35)+.16*hold(t,3,5,.4)+.12*ramp(t,12.2,12.7);m.hy=-w*.62*hold(t,5.8,7.6,.35)*(1-bump(t,6.6,7.2)*.8);m.wag=.3+.5*ramp(t,3.5,4);
    m.shut=max(bump(t,2.95,3.25),bump(t,7,7.4),far*ramp(t,10.1,10.3),ramp(t,12.2,12.8));m.wide=.7*hold(t,9.6,10.15,.15);m.droop=.75*hold(t,10.15,11.5,.15,.3);m.squash=-.30*bump(t,10.2,11.2);m.neck=.3*ramp(t,9,9.5)*(1-ramp(t,11.4,11.8))-.25*bump(t,10.2,11);
    m.puff=.22*wet*(1-ramp(t,13,13.6));m.hz=w*.22*ramp(t,11.8,12.4);m.mouth=.28*hold(t,11.2,12,.2);
    s.cue(f,0,.8,()=>s.pi(1,1.1));s.cue(f,1,1.25,()=>s.say('mama',{x:c?c.x:o.x,z:c?c.z:o.z,y}));s.cue(f,2,2.15,()=>up&&s.say('leaves',{x:o.x,z:o.z,y}));s.cue(f,3,2.97,()=>s.say('pat',{x:o.x,z:o.z}));s.cue(f,4,3.02,()=>s.pi(2,1.1));s.cue(f,5,3.32,()=>s.say('mama',{x:o.x,z:o.z,soft:1}));
    s.cue(f,6,4.25,()=>s.say('plop'));s.cue(f,7,5.15,()=>s.say('nose'));s.cue(f,8,5.95,()=>s.say('lick'));s.cue(f,9,6.9,()=>{s.say('lick');s.say('purr',{h:'musya'})});s.cue(f,10,7.85,()=>s.say('lick'));
    s.cue(f,11,8.8,()=>s.say('love',{gain:1.4}));s.cue(f,12,10.25,()=>s.say('lick',{h:f.h,big:1}));s.cue(f,13,12.1,()=>{s.say('love',{gain:1.6});s.say('purr',{h:f.h})})
  },
  // His tail is alive. She stalks it, wags, jumps, and hangs on when he pulls it away.
  tail(t,dt,f,a,m,s){
    const k=s.k,q=s.spots.tail,d=f.side;
    const grab=hold(t,2.12,4.5,.08,.16),roll=hold(t,4.55,5.5,.22,.2);
    // Behind him, on the side of the lens.
    const wait=place(a,-.62,.30*d),near=q.ok?{x:q.x,z:q.z}:place(a,-.32,.1*d),l=max(.05,gap(wait,near)),hit={x:near.x+(wait.x-near.x)/l*.17,z:near.z+(wait.z-near.z)/l*.17};
    s.stop(a);
    const u=ramp(t,.05,.85),j=clamp((t-1.95)/.24);
    if(t<1.95)glide(k,{x:f.at.x,z:f.at.z,tx:wait.x,tz:wait.z},u,t<.7?undefined:towards(wait,near),dt,s);
    else if(t<4.55){k.x+=((j<1?mix(wait.x,hit.x,j):hit.x)-k.x)*s.ease(dt,26);k.z+=((j<1?mix(wait.z,hit.z,j):hit.z)-k.z)*s.ease(dt,26);k.heading+=s.turn(k.heading,towards(k,near))*s.ease(dt,12);k.speed=0}
    else k.speed=0;
    const creep=hold(t,.75,1.98,.25,.05);
    k.pose=creep>.3?'crouch':t<2?'stand':t<4.5?'beg':'sit';k.yaw=.13*sin(t*21)*hold(t,1.2,1.92,.1);k.wide=max(creep,grab);k.look=1;k.wag=1;k.up=.12*sin(PI*j)*(j<1?1:0);k.leap=j>0&&j<1?1:0;
    k.paws={h:f.h,part:'tail'};k.grab=.98*grab;k.mouth=.5*max(bump(t,2.5,2.9),bump(t,3.2,3.6));k.squash=.14*sin(t*11)*hold(t,2.4,4.3);k.nod=-.25*hold(t,2.5,4.3)+.2*sin(t*9)*hold(t,2.5,4.2);
    over(k,roll,-d);k.kick=roll;k.crest=.5*grab;k.pitch=.06*sin(t*12)*grab;
    // He sits like a statue; only his tail and one eye know.
    m.sit=1;m.wag=t<2.1?1:t<4.5?.9+.1*sin(t*8):.4;m.hy=d*.95*(bump(t,1.2,1.8)*.7+hold(t,2.3,4.2,.3)+.8*hold(t,4.7,5.9,.25));m.wide=.7*hold(t,2.12,2.7,.06,.3);m.shut=max(bump(t,3,3.5),hold(t,5,5.8,.2));m.squash=.14*bump(t,2.12,2.4);m.hz=d*.18*hold(t,4.7,5.9);m.hx=.1;m.mouth=.2*hold(t,4.7,5.6);
    s.cue(f,0,.4,()=>s.say('swish',{h:f.h}));s.cue(f,1,1.98,()=>s.pi(1));s.cue(f,2,2.15,()=>s.say('pat'));s.cue(f,3,3.2,()=>s.say('growl'));s.cue(f,4,4.6,()=>s.say('plop'));s.cue(f,5,5,()=>{s.say('love');s.pi(2,.6)})
  },
  // He rolls over. So does she, the wrong way round first.
  roll(t,dt,f,a,m,s){
    const k=s.k,d=f.side;s.stop(a);
    const q=place(a,.16,.52*d),b=ramp(t,.2,.62)*(1-ramp(t,4.55,4.95));
    glide(k,{x:f.at.x,z:f.at.z,tx:q.x,tz:q.z},ramp(t,.05,.75),t<.55?undefined:a.heading+.15*d,dt,s);
    m.back=b;m.kick=1.0*hold(t,.7,4.4,.2)*(.6+.4*sin(t*6));m.hy=d*.8*hold(t,1.1,4.4,.35);m.shut=.8*hold(t,3.2,4.3);m.mouth=.35*hold(t,2.2,3.2);m.wag=1;m.wide=.3*hold(t,.7,1.6);
    // First only her front end lies down, and she looks whether that was right.
    const try1=hold(t,1.0,1.75,.2,.12),w=hold(t,2.0,4.7,.24,.24);
    k.pose=t<.8?'stand':try1>.3?'stretch':'sit';k.turn=-d*.7*hold(t,.7,2,.2);k.wide=max(try1,.7*hold(t,2.1,3));k.look=1;k.tilt=d*.3*hold(t,.75,1.05,.1);k.yaw=.16*sin(t*15)*try1;
    over(k,w,-d);k.kick=w*(.65+.35*sin(t*7));k.mouth=.6*hold(t,2.4,4.2)*abs(sin(t*4.5));k.squash=.1*sin(t*9)*w;k.twist=hold(t,4.85,5.35,.08);
    s.cue(f,0,.5,()=>s.say('plop',{h:f.h}));s.cue(f,1,2.15,()=>s.say('plop'));s.cue(f,2,2.6,()=>s.pi(1));s.cue(f,3,3.4,()=>{s.say('love');s.say('purr',{h:f.h})});s.cue(f,4,4.85,()=>s.say('ruffle'))
  },
  // Round and round to make a bed, and asleep with his tail for a blanket.
  nap(t,dt,f,a,m,s){
    const k=s.k,d=f.side;s.stop(a);
    // He sits; his tail lies round his left side as far as his paws. That is her bed.
    const q=place(a,-.17,.27),u=ramp(t,.1,.8),spin=clamp((t-.9)/1.5),end=a.heading-.12;
    if(t<.9)glide(k,{x:f.at.x,z:f.at.z,tx:q.x,tz:q.z},u,undefined,dt,s);
    else{
      const w=smooth(spin),h=end+(1-w)*3.4*PI,r=.06*sin(PI*spin);k.x=q.x+sin(h)*r;k.z=q.z+cos(h)*r;k.heading+=s.turn(k.heading,h)*s.ease(dt,18);k.speed=spin<1?.6:0
    }
    const bed=ramp(t,2.35,2.8),yawn=bump(t,2.9,3.8),deep=ramp(t,3.9,4.5);
    k.pose=bed<.3?'stand':t<3.8?'loaf':'nap';k.mouth=1.0*yawn;k.shut=max(yawn,.6*hold(t,2.5,2.9),deep);k.nod=.45*yawn;k.droop=.4*yawn;k.squash=-.12*bump(t,2.3,2.7)-.05*deep*(1+sin(t*2.6));k.tilt=.22*deep;k.nod+=.24*deep;
    k.paws={h:f.h,part:'tail'};k.grab=.9*ramp(t,3.7,4.3);
    // The yawn jumps over to him.
    const his=bump(t,3.9,4.9),low=ramp(t,.9,1.4);m.sit=1;m.hx=.50*low*(1-his)-.30*his;m.hy=.95*low*(1-his);m.hz=.12*low;m.mouth=.95*his;m.shut=max(his,bump(t,2,2.4),ramp(t,5,5.5));m.wag=0;m.neck=.25*ramp(t,5,5.5);
    s.cue(f,0,2.45,()=>s.say('plop',{gain:.5}));s.cue(f,1,2.95,()=>s.pi(2,.5));s.cue(f,2,4.8,()=>s.say('purr',{h:f.h}));s.cue(f,3,5,()=>s.say('zzz'));s.cue(f,4,5.3,()=>s.say('love',{gain:.6}))
  },
  // A hat for Lili. It is warm, it purrs, and she must not move.
  crown(t,dt,f,a,m,s){
    const k=s.k,o=s.dog,d=f.side,seat=f.seat0||(f.seat0={h:'dog',part:'crown',f:-.03,up:-.015});
    s.stop(a);const g=s.dogFun;if(g){g.k=min(ramp(t,0,.25),1-ramp(t,f.T-.25,f.T));g.sit=1;const on=ramp(t,1.25,1.5);
      g.hx=-.22*hold(t,.3,1.1)+.10*on;g.wide=.9*hold(t,1.2,2.4,.1,.4);g.shut=max(bump(t,2.7,3),bump(t,3.2,3.5),ramp(t,5.1,5.7));g.squash=-.25*bump(t,1.3,1.6);g.droop=.7*on;g.wag=t>2.6?1:.1;g.mouth=.5*hold(t,3.7,5,.3);g.hy=.0;g.hz=.05*sin(t*1.6)*on;g.neck=.2*on}
    const run=place(o,.44,.16,o.heading),u=ramp(t,.05,.62),j=clamp((t-.86)/.44);
    if(t<.86){glide(k,{x:f.at.x,z:f.at.z,tx:run.x,tz:run.z},u,t<.5?undefined:towards(run,o),dt,s);k.pose=t>.62?'crouch':'stand';k.yaw=.1*sin(t*24)*ramp(t,.6,.7);k.look=1;k.wide=1;k.nod=.3*ramp(t,.5,.7)}
    else{
      k.seat=seat;k.on=smooth(j);k.up=.26*sin(PI*j)*(1-.4*j);k.leap=j<1?1:0;k.speed=0;k.x=mix(run.x,o.x,j);k.z=mix(run.z,o.z,j);
      const spin=clamp((t-1.6)/.9);k.heading+=s.turn(k.heading,o.heading+(j<1?PI:PI*(1-smooth(spin))*1))*s.ease(dt,j<1?4:11);
      const yawn=bump(t,2.7,3.5),deep=ramp(t,3.6,4.2);k.pose=j<1?'stand':t<1.6?'crouch':t<2.5?'sit':t<3.6?'loaf':'nap';k.mouth=yawn;k.nod=.35*yawn;k.shut=max(yawn,deep);k.wide=.5*(1-ramp(t,2,2.5));k.droop=.3*deep;k.squash=-.3*bump(t,1.3,1.55)
    }
    m.sit=1;m.hy=0;m.hz=d*.3*hold(t,1.6,5.8,.4);m.wide=.6*hold(t,.9,1.8);m.shut=max(bump(t,3.8,4.5),ramp(t,5.2,5.7));m.mouth=.25*hold(t,2,3.4);m.wag=.4;m.hx=-.12;
    s.cue(f,0,.88,()=>s.pi(1));s.cue(f,1,1.32,()=>s.say('pat'));s.cue(f,2,2.75,()=>s.pi(2,.5));s.cue(f,3,4.3,()=>s.say('zzz'));s.cue(f,4,4.6,()=>s.say('love'))
  },
  // Who sings better? He begins; the last note throws her on her back.
  song(t,dt,f,a,m,s){
    const k=s.k,d=f.side;s.stop(a);
    const q=place(a,.16,.36*d);glide(k,{x:f.at.x,z:f.at.z,tx:q.x,tz:q.z},ramp(t,.05,.6),t<.4?undefined:a.heading+.30*d,dt,s);
    const his=max(hold(t,.6,1.2,.1),hold(t,2.35,3.15,.1),hold(t,4.95,5.8,.12)),hers=max(hold(t,1.4,1.95,.08),hold(t,3.35,4.25,.08),hold(t,5.05,5.75,.1)),fall=hold(t,4.18,4.95,.16,.14);
    m.sit=1;m.mouth=1.0*his;m.hx=-.42*his+.12;m.shut=max(his,bump(t,4.5,4.9));m.hy=d*.5*hold(t,1.3,2.2)+d*.5*hold(t,3.3,4.9);m.hz=d*.22*hold(t,1.4,2.1);m.wide=.6*max(hold(t,1.5,2),hold(t,3.5,4.6));m.squash=.22*his-.15*bump(t,2.2,2.36);m.wag=.6;m.neck=.25*his;
    k.pose=t<.6?'stand':'sit';k.mouth=1.0*hers;k.nod=.62*hers+.18*(1-hers);k.shut=min(1,1.4*hers);k.squash=.30*hers-.25*max(bump(t,1.25,1.42),bump(t,3.2,3.38));k.look=1;k.turn=-.8*d*max(hold(t,.6,1.35,.15),hold(t,2.25,3.25,.15));k.tilt=.3*d*hold(t,.7,1.2);k.wide=1-hers;k.wag=1;k.crest=.8*hold(t,3.5,4.9);k.pitch=-.5*bump(t,4.05,4.35);
    over(k,fall,d);k.kick=fall;if(fall>.2){k.shut=0;k.wide=1}
    s.cue(f,0,.62,()=>s.say('mew',{h:f.h}));s.cue(f,1,1.42,()=>s.say('sing',{n:0}));s.cue(f,2,2.37,()=>s.say('mew',{h:f.h,n:1}));s.cue(f,3,3.36,()=>s.say('sing',{n:1}));s.cue(f,4,4.3,()=>s.say('plop'));s.cue(f,5,4.97,()=>{s.say('mew',{h:f.h,n:2});s.say('sing',{n:2})});s.cue(f,6,5.2,()=>s.say('love'))
  },
  // The girl on one knee, her palm between the ears. Then the whole of her wants to be stroked.
  pet(t,dt,f,a,m,s){
    const k=s.k,h=f.h0===undefined?(f.h0=towards(a,k)):f.h0,d=f.side;s.stop(a);
    if(f.mine)a.heading+=s.turn(a.heading,h)*s.ease(dt,8);
    const w=hold(t,.0,5.4,.55,.55),q=place(f.from,.47,-.02,h),fall=ramp(t,2.55,2.95)*(1-ramp(t,5.0,5.35));
    glide(k,{x:f.at.x,z:f.at.z,tx:q.x,tz:q.z},ramp(t,.1,.6),h+PI-.85*d,dt,s,6);
    m.kneel=w;m.look=0;m.lean=.35*w;m.mouth=.0;m.laugh=.5*hold(t,3.1,4.9,.3);m.hz=.08*sin(t*1.8);m.hx=.12*w;
    const hand=hold(t,.55,5,.3,.35),stroke=.5-.5*cos(clamp((t-.9)/1.55)*4*PI);
    m.left=hand;s.touch(0,'hand',fall>.45?'belly':stroke>.5?'nape':'crown',hand,0,fall>.45?.02:.012,0);
    k.pose='sit';const under=hold(t,.8,2.55,.2);k.nod=.32*under*(1-.6*stroke);k.shut=max(.95*under*(.5+.5*stroke),.0);k.squash=(.16-.32*stroke)*under;k.droop=.55*under*(1-stroke);k.purr=t>.9?1:0;k.look=1;k.wag=1;k.tilt=.25*d*under;
    over(k,fall,-d);const tick=hold(t,3.0,4.95,.15);k.kick=tick*.8;k.mouth=.5*tick*abs(sin(t*5));k.wide=.3*tick;if(tick>.2){k.paws={h:'girl',part:'hand'};k.grab=.85*hold(t,3.25,4.9,.2)}
    s.cue(f,0,1,()=>s.say('purr'));s.cue(f,1,1.3,()=>s.say('love',{gain:.7}));s.cue(f,2,2.7,()=>s.say('plop',{gain:.6}));s.cue(f,3,3.1,()=>s.pi(1,.7));s.cue(f,4,4,()=>{s.say('love',{gain:1.1});s.pi(2,.6)})
  },
  // Lili is as big as a house, and as careful as can be. Then something tickles.
  sniff(t,dt,f,a,m,s){
    const k=s.k,d=f.side,h=f.h0===undefined?(f.h0=towards(a,k)):f.h0;s.stop(a);if(f.mine)a.heading+=s.turn(a.heading,h)*s.ease(dt,8);
    const q=place(f.from,.62,0,h),r=place(f.from,1.02,0,h),room=f.room===undefined?(f.room=s.free(r.x,r.z,.07)?1:0):f.room;
    const blow=ramp(t,2.5,2.95)*room,again=ramp(t,3.85,4.4);
    const u=ramp(t,.05,.6),e={x:mix(q.x,r.x,blow*(1-again)),z:mix(q.z,r.z,blow*(1-again))};
    if(t<.7)glide(k,{x:f.at.x,z:f.at.z,tx:q.x,tz:q.z},u,h+PI-.5*d,dt,s,8);else{const x=k.x;const z=k.z;k.x=e.x;k.z=e.z;k.speed=min(3,hypot(k.x-x,k.z-z)/max(dt,.004))*(again>0?1:0);k.heading+=s.turn(k.heading,h+PI-.5*d)*s.ease(dt,8)}
    const nosy=hold(t,.45,1.95,.4,.2),wind=ramp(t,1.95,2.3)*(1-ramp(t,2.42,2.5)),chi=ramp(t,2.42,2.5)*(1-ramp(t,2.75,3.1)),kiss=hold(t,4.75,5.95,.3,.2);
    m.bow=.55*max(nosy,kiss)+.2*chi;m.aim=.95*max(nosy,kiss);m.neck=.35*nosy;m.shut=max(wind*.7,chi,bump(t,5.1,5.5));m.hx=-.42*wind+.55*chi;m.mouth=.8*max(wind*.6,chi)+.3*hold(t,3.2,4.6);m.wide=.8*hold(t,2.95,3.6,.1,.3);m.puff=.5*chi;m.squash=.2*wind-.3*chi;m.droop=.6*chi;m.wag=t<1?.3:1;m.hz=.28*hold(t,3.1,4.3,.25);
    s.touch(0,'nose',kiss>.02?'nose':'brow',max(nosy,kiss),0,kiss>.02?0:.02,0);
    const roll=clamp((t-2.5)/.95);k.pose=t<.6?'stand':'sit';k.nod=.35*max(nosy,kiss);k.look=1;k.wide=max(.6*nosy,hold(t,2.45,4,.05,.3));k.crest=max(.45*nosy*abs(sin(t*9)),hold(t,2.45,4.4,.05,.4));k.shut=max(.8*bump(t,1.1,1.5),kiss*bump(t,5,5.6));k.nose=kiss>.3?1:0;
    k.pitch=-2*PI*2*smooth(roll)*(roll<1?1:0);k.up=.09*sin(PI*roll)*(roll<1?1:0);k.kick=roll>0&&roll<1?1:0;k.tilt=.45*sin((t-3.4)*9)*hold(t,3.4,3.9,.1);if(again>0&&again<1){k.pose='stand';k.up=.03*abs(sin(t*13))}k.mouth=.8*max(bump(t,3.7,4),bump(t,4.45,4.7));k.wag=1;
    s.cue(f,0,.5,()=>s.say('sniffs',{gain:.6}));s.cue(f,1,2.42,()=>s.say('dogchi'));s.cue(f,2,2.6,()=>s.say('puff'));s.cue(f,3,3.72,()=>s.pi(1));s.cue(f,4,4.47,()=>s.pi(2));s.cue(f,5,5,()=>{s.say('nose');s.say('love',{gain:.8})})
  }
};

// To which side of the lens he stands who comes from `h`.
const s1=(h,yaw)=>sin(h+yaw)<0?1:-1;
// The lens of each film: close and low, on the side that look() in kitten.js has found.
scenes.lens=function(f,a,k,l){
  const t=f.t;l.yaw=f.yaw;l.free=false;
  if(f.kind==='peek'){const back=ramp(t,2.6,2.9);l.x=mix(-9.20,-9.27,ramp(t,.4,2))+.05*back;l.z=12.88;l.far=mix(1.18,.90,ramp(t,.4,2.2))+.18*back;if(k.tall){l.far*=1.3+.10*back;l.x+=.10+.05*back}l.y=.14;l.high=.33;return}
  if(f.kind==='mama'){
    // First both of them and the bough, then down into the grass and close.
    const home=f.lap,near=ramp(t,2.3,3.5),snug=ramp(t,4.6,6),h=home.h,q=mix(k.tall?.92:.85,.30,snug)+.12*ramp(t,8.4,9.6);
    // An upright phone is narrow: there the lens begins half behind him, and one looks past the two at the bough.
    if(k.tall)l.yaw=f.yaw+(s1(h,f.yaw)*.62)*(1-ramp(t,3.9,5.3));
    l.x=home.x+sin(h)*q;l.z=home.z+cos(h)*q;l.far=(f.up?mix(3.1,2.0,near):2.0)*(k.tall?mix(1.02,1.08,near):1);l.far=mix(l.far,.86,snug)+.22*ramp(t,8.4,9.6);l.y=f.up?mix(1.0,.28,near):.28;l.y=mix(l.y,.22,snug)+.03*ramp(t,8.4,9.6);l.high=f.up?mix(.75,.55,near):.55;l.high=mix(l.high,.36,snug);return
  }
  const wide={meet:.90-.12*hold(t,1.2,3.1,.6),tail:1.2,roll:1.25,nap:1.02,crown:1.45,song:1.15,pet:1.45,sniff:1.5}[f.kind],y={meet:.19,tail:.2,roll:.13,nap:.2,crown:.46,song:.24,pet:.38,sniff:.28}[f.kind];
  const o=f.kind==='crown'&&f.dog||k,w=f.kind==='sniff'?.45:f.kind==='meet'?.58:.5;
  const x=mix(a.x,o.x,w),z=mix(a.z,o.z,w);
  // It never jumps with her: a slow hand holds the camera.
  if(!f.lens)f.lens={x,z};const e=t<.1?1:1-Math.exp(-3.6*max(0,t-(f.lt||0)));f.lt=t;f.lens.x+=(x-f.lens.x)*e;f.lens.z+=(z-f.lens.z)*e;
  l.x=f.lens.x;l.z=f.lens.z;l.far=wide;l.y=y;l.high=y+.32
};
