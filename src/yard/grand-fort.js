import {turn} from '../navigation.js';
import {auto,heroes,spot,gap,toward,ease,smooth,go,bump,hold,mix} from './grand-kit.js';

// The house of the red blanket, an act of grand.js. Two halves, and the house stays for the walk.
//   «Домик!»     1 they come out, she with the blanket in her arms, he with three folding chairs under his:
//                clack, clack, he puts two up in passing and leans the third one on the car. 2 the two shake
//                it out and throw it over the car and the chairs, and everybody runs in below it while it flies.
//                3 he takes his own chair to its place and seeks: in his pockets, in his thermos, he asks grandma, he looks under his chair, and
//                behind him somebody giggles. 4 «Бу!»: all jump out, he falls onto his chair and laughs.
//   «Щекотать!»  Then he hides himself (see `life`): the blanket has a big head, and two white socks stick
//                out. 5 one steals up to them, 6 tickles them, 7 the whole house comes down on everybody and
//                one head after the other looks out. 8 The two put it up again.
// g.share(n): 1 the house stands, 2 and he is hidden in it. Whoever comes later finds it like that.
// `film` is what grand-fort-parts.js draws; the blanket itself falls by its own weight, see grand-cloth.js.
const {PI,sin,cos,abs,min,max}=Math;
const cat=h=>h==='cat'||h==='red',out=PI/2;
// Where they stand: she beside the chairs, he at the car, both turned a little to the path.
const holds={gran:spot(-3.10,.06,PI-.30),gramps:spot(-1.24,.34,.42)};
const chair=spot(-3.0,1.32,out-.10),back=spot(-3.98,.55,out+.1),beside=spot(-3.58,.92,out+.05),afar=spot(-3.82,.72,out-.05),den=spot(-1.86,-.13,out),door=spot(-1.72,.62,-out),stage=spot(-2.62,1.44,out-.10);
// He goes in below the hem here. And his way with the chairs: round the bonnet, along the backs of two of them.
const entry=spot(-1.56,.66,-out),route=[spot(-2.10,2.66),spot(-2.08,.55),spot(-2.06,-1.02,-out)];
// The heroes: before the house, in it, and where they land when they jump out. Then beside the socks.
const waits={girl:spot(-1.22,1.26,-out+.45),dog:spot(-1.22,2.12,-out+.4),cat:spot(-1.40,1.69,-out+.2),red:spot(-3.62,1.75,PI-.5)};
const inside={girl:spot(-1.24,-.68,out),dog:spot(-1.72,-.90,out),cat:spot(-2.14,-.70,out),red:spot(-1.47,-.40,out)},peeks={girl:.58,dog:.74,cat:.62,red:.60};
const leaps={girl:spot(-1.20,.44,out),dog:spot(-1.86,.56,out-.2),cat:spot(-2.32,.84,out),red:spot(-1.56,1.16,out)};
// When he has found the cat he runs off across its nose: so it stays at the door. Everybody else jumps a moment later.
const atDoor=spot(-2.06,.20,out),later=(h,run)=>run.v[0]&&h!==run.who?.42:0;
const socks=spot(-1.86,.24),beside4={girl:spot(-2.54,.06,PI-.36),dog:spot(-1.14,.10,.14),cat:spot(-2.31,.52,PI+.58),red:spot(-1.40,.54,-.58)};
// Under the fallen blanket, one beside the other, and all heads look out at its front hem.
const rows={girl:spot(-2.22,-.08,out),dog:spot(-1.82,-.18,out),cat:spot(-2.53,.0,out),red:spot(-2.02,.12,out)};
export const gags=['pocket','thermos','gran','chair'],each=2.9;
const pile=spot(-1.42,.56,out),looks=spot(-3.46,.52,out-.25);
const throwing=1.75,built=4.6,fallen=7.0,again=4.8;
// How far somebody is under the roof of the house, 0…1: there the blanket lies on him.
export const within=b=>{const s=auto.z-b.z,f=b.x-auto.x;return (b.y||0)>.5?0:smooth((s+2.62)/.25)*smooth((-.8-s)/.1)*smooth((.12-f)/.26)*smooth((f+2.35)/.25)};

export function fortAct(g){
  const {gran,gramps}=g,done={},film={on:false,roll:0,held:0,fly:0,up:0,tied:0,lift:0,chairs:[0,0,0],flat:0,giggle:0,shake:0,drawing:0,thermos:0,gust:0,carry:0,lean:0,sits:0,hem:0,lift1:0,open:0,shin:0,under:{girl:0,dog:0,cat:0,red:0,gramps:0},out:{girl:0,dog:0,cat:0,red:0,gramps:0},peep:{girl:0,dog:0,cat:0,red:0},shut:0,drop:0,tuck:0,toss:0,over:0,jump:0,near:0};
  let giggle=0,heard=-9,peek=0,tickled=0,extra=0,rest=0,hides=0,games=0,sat=0,cleaned=true,bold=false,inn={},leg=0,step=0,lifts=0,work=null;const laid=[0,0,0];
  const standing=()=>!!g.shared&&g.shared[0]>0,hidden=()=>!!g.shared&&g.shared[0]===2;
  // «Щекотать!» is a scene of its own and begins with the fifth stage.
  const kind=run=>run.stage===1&&run.v[0]===5?5:run.stage;
  const cue=(run,dt,t)=>run.t>=t&&run.t-dt<t;
  // Numbers of the two that the core does not put back by itself.
  function clean(){for(const b of [gran,gramps]){const p=b.p;p.search=p.shh=p.slap=p.talk=p.wonder=p.twist=p.soles=p.toes=p.swift=0;p.shoes=1}}
  const at=(s,f,y=1)=>{const q=spot(s,f);return {x:q.x,y,z:q.z}};

  // ---- He or she sits on the folding chair, on the ground, holds a hem. Said in every step.
  function onChair(b,k){b.p.sit=max(b.p.sit,k);b.p.seat=.47}
  function onGround(b,k){b.p.sit=max(b.p.sit,k);b.p.seat=.12}
  // He in the den: the shoes off, the soles to the path.
  function denned(k,toes){const q=gramps.p;onGround(gramps,k);q.shoes=k>.5?0:1;q.soles=k;q.toes=toes;q.nod=.12*k}

  function begin(){parted=0;bold=false;giggle=peek=tickled=extra=sat=0;heard=-9;leg=step=0;laid[0]=laid[1]=laid[2]=0;work=null;film.jump=film.toss=film.drop=0;inn={};clean();cleaned=false}
  function staged(run){extra=kind(run)===6?0:extra;if(kind(run)===3){heard=-9;film.thermos=0}if(kind(run)<5)film.flat=0}

  // ---- The bodies, on the screen that leads them.
  const p={x:0,z:0,h:0};
  function mark(h,run){
    const s=kind(run),t=run.t;
    if(s===1)return waits[h];
    if(s===2)return t<throwing+.15?waits[h]:inside[h];
    if(s===3)return inside[h];
    if(s===4)return h==='cat'&&run.v[0]&&run.who===h?atDoor:leaps[h];
    if(s===5||s===6)return beside4[h];
    if(s===7)return t<.35?beside4[h]:rows[h];
    return t<1.6?rows[h]:waits[h]
  }
  function move(h,dt,k,run){
    const b=g.body(h),q=mark(h,run),s=kind(run);
    if(s===4){
      const t=run.t-booAt(run)-.05*heroes.indexOf(h)-later(h,run);
      if(t<0){p.x=inside[h].x+(h===run.who&&run.t>1?peeks[h]:0);p.z=inside[h].z;p.h=inside[h].h;slide(b,p,1.6,dt);return}
      if(t<.5){p.x=q.x;p.z=q.z;p.y=undefined;p.h=q.h;g.spring(b,p,dt,.42);return}
      p.x=q.x;p.z=q.z;p.h=toward(q,gramps);g.stand(b,p,2,dt);return
    }
    // Into the house nose first, and turned round in there. A little deeper when he looks.
    if(s===3||s===2&&t2in(run)){p.x=q.x+(s===3?peeks[h]*peek:0);p.z=q.z;p.h=q.h;if(gap(b,p)>.6){
      // From wherever he has come: on his own feet round the car to the door, and only from there straight in.
      if(indoors(b))walkTo(b,b.x-auto.x>.42?porch:p,3,dt);else g.stand(b,porch,3,dt);return}slide(b,p,s===3?2.3:1.4,dt);return}
    if(s===7&&run.t>=.35){p.x=q.x;p.z=q.z;p.h=q.h;if(gap(b,p)>.34&&indoors(b))walkTo(b,p,2,dt);else g.stand(b,p,2,dt);return}
    g.stand(b,q,h===run.who?2.6:2.4,dt)
  }
  const pegs=spot(-2.76,.20,PI+.28),porch=spot(-1.80,.36);
  const indoors=b=>{const s=auto.z-b.z,f=b.x-auto.x;return s<-.95&&s>-2.6&&f<.85&&f>-2.3||gap(b,porch)<.72};
  const t2in=run=>run.t>=throwing+.15;
  // Straight on, under the blanket there is no way for nav.js to find.
  function walkTo(b,q,v,dt){
    const d=gap(b,q),n=min(d,v*dt);b.goal=null;b.way.length=0;b.stuck=0;b.moved=true;if(d>1e-4){b.x+=(q.x-b.x)/d*n;b.z+=(q.z-b.z)/d*n}
    b.pace+=(v-b.pace)*ease(dt,12);b.speed=min(1,b.pace/2.42);b.heading+=turn(b.heading,toward(b,q))*ease(dt,14)
  }

  // In and out below the hem, quick as a mouse, the face stays where it was.
  function slide(b,q,v,dt){const d=gap(b,q),n=min(d,v*dt);b.goal=null;b.way.length=0;b.stuck=0;b.moved=true;b.pace*=1-ease(dt,12);b.speed=min(1,b.pace/2.42);if(d>1e-4){b.x+=(q.x-b.x)/d*n;b.z+=(q.z-b.z)/d*n}b.heading+=turn(b.heading,q.h)*ease(dt,10)}
  // The curtain comes down when the last nose is behind it.
  const inIt=()=>heroes.every(h=>!g.in(h)||g.body(h).x<inside[h].x+.13);

  // ---- The picture
  function tick(dt,run){
    const s=kind(run);clean();
    giggle=max(0,giggle-dt*1.1);film.shake=film.gust=film.lift=film.shut=0;film.held=film.roll=film.fly=film.over=film.tuck=0;film.hem=film.shin=film.carry=film.sits=0;film.jump=max(0,film.jump-dt*2);film.toss=max(0,film.toss-dt);
    for(const h of heroes)film.peep[h]=0;roofed(dt,s!==3);
    // Another one has said «Бу!»: while one listens nothing can be sent, so it waits for the next step.
    if(bold){bold=false;if(g.mine()&&s===3){g.next(4,0);return}}
    if(s===1)coming(dt,run);else if(s===2)house(dt,run);else if(s===3)seeks(dt,run);else if(s===4)boo(dt,run);
    else if(s===5||s===6)tickle(dt,run);else if(s===7)falls(dt,run);else puts(dt,run);
    film.giggle=giggle
  }
  // Whoever is below the blanket carries it on his head, in a film or on his way through the yard, and before
  // the big ones the door goes up.
  function roofed(dt,opens){
    let tall=0;
    for(const h of heroes){const b=g.body(h),w=b&&(b===g.walk.lead()||g.live(h)||g.led(h)||g.in(h))?within(b):0;film.under[h]=w;if(h==='girl'&&b&&g.in(h))tall=max(tall,nearDoor(b))}
    film.under.gramps=gramps.u===1?within(gramps):0;if(gramps.u===1&&!gramps.p.sit)tall=max(tall,nearDoor(gramps));
    film.open+=((opens&&standing()?tall:0)-film.open)*ease(dt,6);if(film.open<.004)film.open=0
  }
  const nearDoor=b=>{const s=auto.z-b.z,f=b.x-auto.x;return s>-2.05&&s<-.9?smooth((f+.75)/.25)*smooth((.85-f)/.3):0};
  // Below it he makes himself small.
  function duck(){const w=film.under.gramps,q=gramps.p;if(!w||q.sit>.3)return;q.crouch=max(q.crouch,.85*w);q.bend=max(q.bend,.45*w)}
  // Curious what comes out of the car. One hops, one wags.
  function eager(run,h,t,more=1){
    const f=g.fun(h),bob=abs(sin(t*6.4+heroes.indexOf(h)));
    if(h==='girl'){f.laugh=.8;f.wide=.3;f.squash=.35*bob*more-.1;const c=.5+.5*sin(t*13);f.right=f.left=more;f.rx=-.03-.07*c;f.lx=.03+.07*c;f.ry=f.ly=.88;f.rz=f.lz=.25}
    else{f.wag=1;f.hx=-.24-.08*bob;f.squash=.18*bob*more;f.wide=.4;if(h==='dog'){f.mouth=.45;f.tongue=.4}else f.neck=.3}
  }
  function coming(dt,run){
    const t=run.t,up=run.v[0]>0,a=g.to(gran,holds.gran,1.6),b=up?g.to(gramps,stage,2.1):chairs(dt,run);
    if(cue(run,dt,.05))g.emit('ah',{x:gran.x,y:1.2,z:gran.z});
    for(const h of heroes)if(g.in(h))eager(run,h,t);
    for(const q of [gran,gramps]){g.glance(q,g.body(run.who)||g.walk.lead(),1);q.p.laugh=.6+.2*sin(t*3)}
    if(up){film.on=true;film.up=1;film.tied=mix(film.tied,1,ease(dt,3));film.drawing=1;film.chairs[0]=film.chairs[1]=film.chairs[2]=1;if(g.mine()&&(a&&b||t>9))g.next(3,0,run.v[1]||0);return false}
    // The red bundle on her arm, from the very door.
    film.on=gran.u>.3||t>9;film.roll=1;film.up=film.tied=0;film.drawing=0;
    bundle(1);
    if(g.mine()&&(a&&b||t>12))g.next(2,0,run.v[1]||0);return a&&b||t>12
  }
  function stool(i,k){const was=film.chairs[i];film.chairs[i]=k;if(was<.92&&k>=.92)g.emit('clack',at(i===2?-3.0:-2.6,i===2?.83:-.67-i*.62,.4))}
  // Three folded chairs under his left arm, from the very door. He puts two up in passing, a hand at every back:
  // clack, clack. His own one leans on the car until the blanket hangs. Then he is at his corner of it.
  const backOf=[Object.assign(spot(-2.52,-.67),{y:1.02}),Object.assign(spot(-2.52,-1.29),{y:1.02}),Object.assign(spot(-3.0,.62),{y:1.02}),Object.assign(spot(-.98,.80),{y:.94})];
  function chairs(dt,run){
    if(run.snap>0||run.t>10)leg=3;
    while(leg<3&&gramps.u===1&&gap(gramps,route[leg])<[.36,.4,.16][leg])leg++;
    const f=gramps.x-auto.x,ready=[leg>2||leg===2&&f<-.38,leg>2||leg===2&&f<-.92,leg>2&&gap(gramps,holds.gramps)<.42];
    let left=0;
    for(let i=0;i<3;i++){
      if(ready[i])laid[i]+=dt;else left++;const l=laid[i];if(i<2)stool(i,go(l,.02,.46));else film.lean=go(l,.0,.32);
      const w=hold(l,.01,i<2?.62:.45,.16,.22);if(w>.01&&run.t<10)g.touch('gramps','l',backOf[i<2?i:3],'',w,0,.06*(1-go(l,.1,.45)))
    }
    film.carry=gramps.u>.35?left:0;if(laid[2]>=.28&&laid[2]-dt<.28)g.emit('peg',at(-1,.8,.4));
    if(left){g.hand(gramps,'l',.30,.80,.10,1);g.palm(gramps,'l',-1,.1,0);gramps.p.lean=-.12}
    const there=g.to(gramps,leg<3?route[leg]:holds.gramps,leg?leg<3?1.9:2.4:2.8);return leg===3&&(there||gap(gramps,holds.gramps)<.3)&&laid[2]>.3
  }
  const bundle=k=>{if(gran.u<.4)return;for(const q of ['l','r'])g.hand(gran,q,q==='l'?.21:-.21,.90,.30,k),g.palm(gran,q,q==='l'?-.5:.5,.75,-.2)};
  // Both their hands to the hem: `h` how high, `over` how far towards the house, `near` how close to each other.
  function hems(k,h,over,z=.42,his=1){
    if(k<.01)return;
    for(const [b,o] of [[gran,1],[gramps,-1]])for(const q of ['l','r']){const x=(q==='l'?.10:-.10)+o*over,y=h*(b===gran?.92:1.06)+.03;if(b===gramps&&his<1&&!(his*k>.004))continue;g.hand(b,q,x,y,z,b===gramps?k*his:k);if(k>.4)g.palm(b,q,q==='l'?-.7:.7,.1,-.4)}
  }
  function house(dt,run){
    const t=run.t,A=throwing;g.to(gran,t>A+1.1?pegs:holds.gran,1.4);g.to(gramps,holds.gramps,1.6);
    film.on=true;film.chairs[0]=film.chairs[1]=1;if(film.chairs[2]<1){film.lean=1;film.carry=1}for(const q of [gran,gramps]){q.p.laugh=.55+.35*hold(t,A,built,.3);q.p.look=(q===gran?.12:-.12)}
    // Out of her arms between the two, shaken twice, and up it goes.
    const open=go(t,.05,.55),swing=go(t,A-.28,A+.22),sink=go(t,A+.35,A+1.25),snap=bump(t,.95,1.2)+bump(t,1.28,1.52);
    film.roll=1-go(t,.12,.4);film.held=t<A+.14?open:0;film.near=1-open;
    if(t<.3)bundle(1-open);
    hems(open*(1-go(t,A+.35,A+.9)),mix(mix(1.18,1.05,bump(t,A-.45,A-.05)),1.58,swing)+.17*snap,mix(0,.30,swing));
    if(cue(run,dt,.2))g.emit('rustle',at(-2,.4));if(cue(run,dt,1.02)||cue(run,dt,1.34))g.emit('flap',at(-2,.4,1));
    if(cue(run,dt,A-.1)){film.toss=.5;g.emit('whoosh',at(-1.9,-.5,1.4))}
    film.fly=t<A?0:hold(t,A,A+1.0,.18,.35);film.up=go(t,A+.75,A+1.5);film.gust=hold(t,A+.05,A+.7,.1,.4);
    // He ties the front hem up beside the car, she pats the drawing onto it.
    const tie=hold(t,A+1.5,A+2.45,.3,.3),pin=hold(t,A+1.7,A+2.7,.3,.3);film.tied=go(t,A+1.75,A+2.3);
    if(tie>.01){const q=at(-.86,-.02,1.17);g.touch('gramps','r',q,'',tie);g.glance(gramps,q,tie)}
    if(pin>.01){const q=at(-2.34,.10,.72);g.touch('gran','r',q,'',pin);g.glance(gran,q,pin);gran.p.bend=.42*pin}
    film.drawing=go(t,A+1.95,A+2.2);if(cue(run,dt,A+2.1))g.emit('peg',at(-2.3,.2,.7));
    for(const h of heroes)if(g.in(h)){if(t<A)eager(run,h,run.age);else crawled(h,go(t,A+.75,A+1.2),t,1)}
    for(const h of heroes)film.under[h]*=go(t,A+.7,A+1.1);film.open=0;
    if(cue(run,dt,A+1.1))g.emit('giggles',at(-1.6,-.4,.6));
    if(g.mine()&&t>=built)g.next(3,0,run.v[1]||0,film.chairs[2]<1?1:0);return t>=built
  }
  // How they are in there: she kneels, Lili and the cats lie low. `look` 1 the face is out of the door.
  function crawled(h,k,t,look){
    const f=g.fun(h),i=heroes.indexOf(h),b=.5+.5*sin(t*2.1+i*1.9),g1=giggle*sin(t*24+i);
    if(h==='girl'){
      f.kneel=k;f.laugh=mix(.35,.9,look)*k*(1-.0*b)+.3*giggle;f.lean=.16*look+.05*b;f.hy=.10*sin(t*1.3);f.hz=.12*sin(t*1.7)*look;f.wide=.4*(1-look);f.squash=.10*g1-.25*(1-look);
      // Both hands before her mouth, or it would be heard.
      const m=max(giggle,1-look)*k;if(m>.05){f.right=f.left=m;f.rx=-.035;f.lx=.035;f.ry=f.ly=.70;f.rz=f.lz=.20}
    }else if(h==='dog'){f.bow=.0;f.sit=.8*k;f.low=.0;f.wag=1;f.hx=mix(.12,-.12,look);f.hz=.18*sin(t*1.9)*look;f.mouth=.35*look+.3*giggle;f.tongue=.5*look;f.neck=mix(-.6,.2,look);f.squash=-.2*(1-look)+.1*g1;f.wide=.4}
    else{f.sit=.9*k;f.wag=.6;f.hx=mix(.1,-.2,look);f.hz=.16*sin(t*1.5+1);f.neck=mix(-.5,.3,look);f.wide=.5;f.shut=.7*giggle;f.squash=.1*g1}
  }
  // ---- He seeks. One joke after the other; behind his back they look out, and when he turns, nobody is there.
  function seeks(dt,run){
    // First his own chair has to come to its place.
    const n=run.v[0]||0,late=run.v[2]?1.15:0,t=run.t-late,gag=gags[((run.v[1]||0)+n)%4],age=run.age;
    film.up=film.drawing=1;film.tied=max(0,film.tied-dt*3);film.on=true;film.chairs[0]=film.chairs[1]=1;if(film.chairs[2]<1)third(dt,late?run.t:9);
    const since=age-heard,start=hold(since,.12,1.5,.12,.35),turned=hold(since,.42,1.45,.25,.35);
    peek+=((since>.15&&since<1.5?0:1)-peek)*ease(dt,since<1?14:5);film.shake=giggle;film.shut=peek<.5&&inIt()?1:0;
    for(const h of heroes)if(g.in(h)){const w=home(h);film.under[h]=max(film.under[h],w);film.peep[h]=smooth(peek*1.3-.3)*w;if(w>.02)crawled(h,w,age,peek);else eager(run,h,age,.4)}
    // Nobody has pressed anything yet: once it giggles by itself, so that everybody sees the curtain fall.
    if(n===1&&heard<0&&t>1.15&&g.mine())titter();
    const q=gramps.p,p1=gran.p,k=1-start;g.to(gran,afar,1.2);
    let place=stage;const tent=at(-1.5,-.3);
    p1.laugh=.45+.3*bump(t,1,2.6);g.glance(gran,gramps,.8);
    if(gag==='pocket'){q.search=k*hold(t,.35,2.65,.25);q.nod=.35*q.search;q.wonder=.5;if(cue(run,dt,.6)||cue(run,dt,1.6))g.emit('pat',{x:gramps.x,y:1,z:gramps.z});shrug(k*hold(t,2.45,3.3,.25,.2))}
    else if(gag==='thermos'){
      // Out of his jacket, off with the cup, one eye to the hole. Then an ear.
      const out1=hold(t,.15,3.15,.25,.25)*k,eye=hold(t,.6,1.9,.25),ear=hold(t,1.95,2.9,.25);film.thermos=out1;q.grip.r=.8*out1;
      const m=max(eye,ear);g.touch('gramps','r','gramps',ear>eye?'cheek':'face',out1*max(.02,m),ear>eye?-.09:-.04,ear>eye?.0:-.02,ear>eye?.02:.13,-1);if(m<.5)g.hand(gramps,'r',-.12,1.12,.30,out1*(1-m));
      q.wink=eye>.6?1:0;q.nod=.28*eye;q.lean=-.3*ear;q.wonder=max(.4,ear);q.eyes=1+.5*ear;if(cue(run,dt,.7))g.emit('pop',{x:gramps.x,y:1.4,z:gramps.z});shrugOne(k*hold(t,2.7,3.3,.2,.2))
    }else if(gag==='gran'){
      // «Не видела?» She points: over there, far away! And as soon as he goes, she winks at you.
      const ask=hold(t,.1,1.35,.25),show=hold(t,.85,2.5,.25,.3),far=t>1.45;if(far)place=away;
      g.glance(gramps,gran,ask*k);shrug(ask*k*.9);q.wonder=ask;
      if(show>.01){const w=at(1.2,3.6,1.25);g.touch('gran','l',{x:gran.x+(w.x-gran.x)*.12,y:1.16,z:gran.z+(w.z-gran.z)*.12},'',show);g.glance(gran,w,show*(1-go(t,1.7,1.95)));p1.eyes=1+.4*show;p1.wonder=.6*show*(1-go(t,1.6,1.8))}
      if(t>1.75){p1.look=mix(p1.look,.35,go(t,1.75,2));p1.wink=t>2&&t<2.75?-1:0;p1.laugh=.7;p1.shh=hold(t,2.2,3.2,.2)}
      // A hand over his brow, like a sailor.
      const sail=hold(t,1.8,3.1,.25)*k;if(sail>.01){g.hand(gramps,'r',-.11,1.60,.20,sail);if(sail>.3)g.palm(gramps,'r',.2,-1,-.15);q.look=.5*sin((t-1.8)*2.6)*sail;q.wonder=.3}
    }else{
      const down=hold(t,.45,2.7,.4,.35)*k;place=under;q.crouch=.85*down;q.bend=.7*down;q.nod=.6*down;q.look=.35*sin(t*3)*down;q.wonder=.5;if(down>.5)g.touch('gramps','r',at(-3.02,1.14,.50),'',.8*down);shrug(k*hold(t,2.75,3.3,.2,.2));if(cue(run,dt,1.2))g.emit('hm',{x:gramps.x,y:1,z:gramps.z})
    }
    g.to(gramps,place,late&&t<.1?1.9:1.5);
    // «А?!» He has heard something. Slowly round to the house, and nobody there but a red blanket.
    if(start>.01){q.eyes=1+.7*start;q.wonder=start;q.laugh=0;const a=turn(gramps.heading,toward(gramps,tent));q.look=mix(q.look,max(-1.3,min(1.3,a)),turned);q.twist=max(-.6,min(.6,a*.5))*turned;q.nod=mix(q.nod,.05,turned)}
    if(g.mine()&&t>=each){if(n>=2)g.next(4,1);else g.next(3,n+1,run.v[1]||0)}
  }
  function third(dt,t){
    film.lean=1-go(t,.12,.42);film.carry=1;stool(2,t>3?min(1,film.chairs[2]+dt*3):go(t,.82,1.22));const w=hold(t,.0,.40,.12,.1),v=hold(t,.78,1.3,.12,.2);
    if(w>.01)g.touch('gramps','l',backOf[3],'',w);if(v>.01)g.touch('gramps','l',backOf[2],'',v);if(t>.3&&t<.85){g.hand(gramps,'l',.30,.80,.10,1);g.palm(gramps,'l',-1,.1,0)}
  }
  const away=spot(-2.46,1.50,out+.55),under=spot(-2.34,1.34,-.35);
  // 1 when he is really in his place in there; on the way to it nobody pulls the hem to himself.
  const home=h=>{const b=g.body(h),q=inside[h],f=b.x-q.x;return smooth((.45-abs(b.z-q.z))/.25)*smooth((peeks[h]+.32-f)/.25)*smooth((f+.4)/.25)};
  function shrug(w){if(w<.01)return;for(const q of ['l','r']){g.hand(gramps,q,q==='l'?.40:-.40,1.02,.24,w);if(w>.3)g.palm(gramps,q,q==='l'?.2:-.2,1,.15)}gramps.p.wonder=max(gramps.p.wonder,.8*w);gramps.p.lean=.2*w}
  function shrugOne(w){if(w<.01)return;g.hand(gramps,'l',.40,1.02,.24,w);if(w>.3)g.palm(gramps,'l',.2,1,.15)}

  // ---- «Бу!» Either they jump out by themselves, or he has found them: a hand at the hem, two noses.
  const booAt=run=>run.v[0]?1.65:.12;
  function boo(dt,run){
    const t0=booAt(run),t=run.t-t0,q=gramps.p,L=3.9+extra;film.on=true;film.up=film.drawing=1;for(let i=0;i<3;i++)film.chairs[i]=1;film.thermos=0;
    g.to(gran,afar,1.2);const who=g.body(run.who);
    if(t<0){
      // On tiptoe up to the door, down on his knees: whose eyes are these?
      g.to(gramps,peeps[run.who],2);const down=go(run.t,.75,1.2),seen=go(run.t,1.15,1.4),i=inside[run.who],low={girl:.78,dog:.62,cat:.36,red:.36}[run.who];
      q.crouch=.8*down;q.bend=(run.who==='girl'?.35:.75)*down;q.nod=.2*down;q.eyes=1+.6*seen;q.wonder=.4+.5*seen;g.glance(gramps,i,1);gran.p.shh=hold(run.t,.1,1.5,.2);gran.p.laugh=.4;film.shut=seen<.2&&inIt()?1:0;film.tied=0;
      // He lifts the hem, and there they are, nose to nose.
      if(down>.1)g.touch('gramps',from(run.who)>0?'r':'l',{x:i.x+.42,y:low+.34*seen,z:i.z},'',down);
      for(const h of heroes)if(g.in(h)){const w=home(h);film.under[h]=max(film.under[h],w);film.peep[h]=h===run.who?seen*w:0;crawled(h,w,run.age,h===run.who?seen:0);if(h===run.who){const f=g.fun(h);f.hy=from(h)*1.0*seen;f.wide=seen;f.laugh=0;f.mouth=0}}return
    }
    film.shake=.6*hold(t,0,.7,.02,.4);film.shut=0;film.tied=go(t,.5,1.4);
    if(cue(run,dt,t0)){film.jump=1;g.emit('boo',{x:who.x,y:.9,z:who.z,h:run.who})}
    for(const h of heroes){
      if(!g.in(h))continue;const e=t-later(h,run);film.under[h]*=1-go(e,.1,.3);if(e<0){crawled(h,1,run.age,0);continue}const f=g.fun(h),u=hold(e,0,.75,.06,.3),i=heroes.indexOf(h);
      if(h==='girl'){f.laugh=1;f.wide=1-go(t,.5,.9);f.right=f.left=max(u,.9);const c=.5+.5*sin(t*13);f.rx=mix(-.03-.07*c,-.26,u);f.lx=mix(.03+.07*c,.26,u);f.ry=f.ly=mix(.88,1.22,u);f.rz=f.lz=mix(.25,.12,u);f.squash=.3*u+.18*abs(sin(t*7))*(1-u);f.flat=.6*u}
      else{f.wag=1;f.mouth=h==='dog'?.6:.5*u;f.tongue=h==='dog'?.5*(1-u):0;f.wide=.8*u;f.rear=.7*bump(t,.1,.9);f.hx=-.25;f.puff=cat(h)?.3*u:0;f.squash=.2*u+.12*abs(sin(t*7+i))*(1-u)}
    }
    // He leaps, his glasses hang from one ear, two steps back, and there is the chair, thank goodness.
    g.to(gramps,chair,2.8);const there=gap(gramps,chair)<.35&&t>.6;if(there)sat+=dt;
    const fright=hold(t,0,.95,.05,.3);q.eyes=1+fright;if(gramps.wears===1)q.glasses=t>.06&&t<2.35?3:1;q.wonder=fright;if(fright>.02)for(const s of ['l','r']){g.hand(gramps,s,s==='l'?.17:-.17,1.36,.34,fright);if(fright>.3)g.palm(gramps,s,s==='l'?.12:-.12,.05,1)}
    if(there){onChair(gramps,go(sat,.0,.28));if(sat>=.24&&sat-dt<.24){g.emit('plump',{x:gramps.x,y:.6,z:gramps.z});film.jump=.4}}
    const ha=go(sat,.3,.6);q.laugh=ha;q.slap=ha*hold(t,1.7,3.3,.2);g.glance(gramps,who,ha*.35);q.lean=.2*sin(t*5)*ha;
    if(t>2.3&&t<2.9)g.touch('gramps','r','gramps','face',hold(t,2.3,2.9,.2),-.06,.03,.03);
    if(sat>.4&&sat-dt<=.4)g.emit('ho',{x:gramps.x,y:1.2,z:gramps.z,all:true});
    laughs(t,L);if(t>1.2)done[run.who]=true;if(cue(run,dt,t0+2.4))g.emit('love',{x:gramps.x,y:1.3,z:gramps.z});
    if(g.mine()&&t>=L)g.end()
  }
  // He comes from the side, so that one sees both noses.
  const from=h=>h==='cat'?1:-1,peeps={};for(const h of heroes)peeps[h]=spot(auto.z-inside[h].z+.76*from(h),.34,from(h)>0?.3:PI-.3);
  function laughs(t,L){const p=gran.p,w=hold(t,.35,L-.4,.35,.35);p.laugh=mix(.6,1,w);p.bend=.10*w*(1+.5*sin(t*6));p.nod=.12*w+.05*sin(t*12)*w;g.glance(gran,gramps,.8);g.touch('gran','l','gran','cheek',w,.02,-.03,0,1);g.touch('gran','r','gran','cheek',w,-.02,-.03,0,-1)}

  // ---- Two white socks
  function tickle(dt,run){
    const t=run.t,s=kind(run),q=gramps.p,me=g.body(run.who),d=gap(me,beside4[run.who]);
    film.on=true;film.up=1;film.tied=0;film.drawing=1;for(let i=0;i<3;i++)film.chairs[i]=1;const there=hide(dt,2.1);
    g.to(gran,afar,1.2);tickled=max(0,tickled-dt*.8);
    const on=s===6?go(t,.1,.4):0,fun=s===6?max(.55,min(1,tickled)):.0;if(there)denned(1,s===6?fun*on:.12);
    if(there){q.laugh=on*(.6+.4*fun);film.shake=on*fun*.9;if(s===6)giggle=max(giggle,.5*on)}
    // Grandma knows it all, and says nothing.
    gran.p.shh=s===5?hold(t,.1,2,.2):0;gran.p.laugh=s===5?.5:.9;g.glance(gran,s===5&&t<1?me:socks,1);if(s===6)laughs(t,9);
    for(const h of heroes)if(g.in(h)){
      const f=g.fun(h),i=heroes.indexOf(h),near=gap(g.body(h),beside4[h])<.3?1:0;inn[h]=(inn[h]||0)+(near-(inn[h]||0))*ease(dt,7);const w=inn[h],beat=sin(t*15+i*2);
      if(h==='girl'){
        f.kneel=w;f.laugh=s===6?.95:.4;f.lean=.2*w;f.hx=-.25*w;f.hy=-.75*w;f.wide=.3;
        if(s===5&&w<.6){f.right=1;f.rx=-.02;f.ry=1.08;f.rz=.16;f.neck=.2}// on tiptoe, a finger on her lips
        if(w>.3){g.touch('girl','right','gramps','sole',w*(s===6?1:.5),-.05+.02*beat,-.03+.02*sin(t*11),.03,-1);if(s===6)g.touch('girl','left','gramps','sole',w*on,-.05-.02*beat,.05+.03*cos(t*12),.02,-1)}
      }else if(h==='dog'){
        f.wag=1;f.mouth=.4;f.tongue=s===6?1:.3;f.lap=sin(t*9);f.shut=.5*on;f.bow=.25*w;if(s===6)g.touch('dog','aim','gramps','sole',w*on,.05+.02*sin(t*4),.03*sin(t*9),.02,1);else{f.hx=.1;f.wide=.4;f.neck=.4}
      }else{
        f.wag=1;f.sit=.7*w;f.wide=.6;f.hx=.15;const hit=s===6?abs(sin(t*8)):.0;f.paw=0;if(w>.3)g.touch(h,'paw','gramps','sole',w*max(on*hit,s===5?.35*bump(t%1,.3,.8):0),h==='cat'?-.04:.04,.02,.05,h==='cat'?-1:1)
      }
    }
    if(s===6){
      for(let k=0;k<6;k++)if(cue(run,dt,.35+k*.75))g.emit(k%2?'ho':run.who==='dog'?'lick':'tickle',{x:socks.x,y:.5,z:socks.z});
      if(run.t>.8)done.tickle=true;
      if(g.mine()&&t>=3.1)g.next(7,0)
    }else if(g.mine()&&(d<.3&&there&&t>1.1&&(t>2.6||heroes.every(h=>!g.in(h)||gap(g.body(h),beside4[h])<.35))||t>7))g.next(6,0)
  }
  // ---- Down it comes. First only hills that giggle; then ears, a nose, a girl, and last he, with crooked glasses.
  const order=['cat','dog','girl','red'],firstOut=1.95,gapOut=.62;
  function outAt(h){let n=0;for(const q of order){if(q===h)return firstOut+n*gapOut;if(g.in(q))n++}return firstOut+n*gapOut+.15}
  function falls(dt,run){
    const t=run.t,q=gramps.p,L=fallen+extra,w0=go(t,.3,.6);film.on=true;film.drawing=1-go(t,.2,.4);film.tied=0;
    film.up=t<.28?1:0;film.flat=go(t,.3,.75);film.drop=hold(t,.28,L+1,.01)*(1-.93*go(t,1.3,1.9));film.over=hold(t,.28,.95,.05,.25);film.tuck=t>1.4?1:0;
    if(cue(run,dt,.30)){film.toss=.4;film.jump=1;g.emit('whoosh',at(-1.7,.2,1));}if(cue(run,dt,.62))g.emit('clack',at(-2.8,-.4,.3));if(cue(run,dt,.75))g.emit('clack',at(-2.8,-1.3,.3));if(cue(run,dt,1.05))g.emit('flump',at(-1.7,.3,.4));
    film.shin=0;film.sits=w0;g.to(gramps,pile,1.2);g.to(gran,t<1.15?back:looks,1.2);onGround(gramps,1);film.open=0;q.shoes=0;q.soles=1;q.toes=.25;
    const wriggle=hold(t,.9,2.6,.3,.5);film.shake=wriggle;giggle=max(giggle,.6*wriggle);
    if(cue(run,dt,1.25)||cue(run,dt,1.8))g.emit('giggles',at(-1.8,.2,.5));
    for(const h of heroes.concat('gramps')){
      const him=h==='gramps';if(!him&&!g.in(h))continue;const a=outAt(h),o=film.out[h]=go(t,a,a+.38);film.under[h]=him&&t<.3?1:go(t,.55,.8);
      if(cue(run,dt,a+.12))g.emit('out',{x:him?gramps.x:g.body(h).x,y:.7,z:him?gramps.z:g.body(h).z,h});
      if(him)continue;
      const f=g.fun(h),i=heroes.indexOf(h),w=go(t,.1,.5),look=sin(t*1.4+i*2)*.35*o;
      if(h==='girl'){
        // Down on her bottom, her hands in her lap: so no knee and no elbow comes through the blanket.
        f.seat=w;f.right=f.left=w;f.rx=-.045;f.lx=.045;f.ry=f.ly=.20;f.rz=f.lz=.20;f.laugh=mix(.3,1,o);f.shut=1-o;f.hy=look;f.hz=.14*sin(t*2)*o;f.squash=mix(-.5,.1*sin(t*9),o);f.lean=mix(.3,.05,o)}
      else if(h==='dog'){f.sit=w;f.neck=mix(-.8,.4,o);f.hx=mix(.3,-.15,o);f.wag=1;f.mouth=.5*o;f.tongue=.6*o;f.hy=look;f.shut=1-o;f.hz=.3*bump(t,a+.4,a+1.0)*sin(t*22)}
      else{f.sit=w;f.neck=mix(-.8,.4,o);f.hx=mix(.3,-.2,o);f.wide=.8*o;f.hy=look;f.shut=1-o}
    }
    for(const n of ['l','r'])g.touch('gramps',n,'gramps','belly',go(t,.5,.8),n==='l'?.05:-.05,-.06,.06);
    const o=film.out.gramps;if(gramps.wears===1)q.glasses=t>.4?3:1;q.laugh=mix(.7,1,o);q.look=mix(0,.4*sin(t*1.3),o);q.eyes=1;q.nod=mix(.5,-.05,o);
    if(t>outAt('gramps')+.2&&cue(run,dt,outAt('gramps')+.35))g.emit('ho',{x:gramps.x,y:1,z:gramps.z,all:true});
    if(cue(run,dt,outAt('gramps')+1.1))g.emit('love',{x:gramps.x,y:1.1,z:gramps.z});
    laughs(t,L);if(g.mine()&&t>=L)g.next(8,0)
  }

  // ---- And up again. All heads dive below it once more; then a hem in every hand, high, and it sinks onto the chairs.
  function puts(dt,run){
    const T=run.t,t=T-.45,a=g.to(gran,holds.gran,1.7),b=T>1.15?g.to(gramps,holds.gramps,1.6):g.to(gramps,pile,1);film.on=true;film.flat=1-go(t,.7,1.3);film.tied=0;film.drop=T<.75?1:0;film.tuck=T<.6?1:0;film.open=0;
    for(const h of heroes){
      const o=film.out[h]=1-go(T,.05,.5);if(!g.in(h))continue;film.under[h]=1-go(t,.75,1.1);const low=1-go(t,.95,1.3);film.sits=low;
      if(t>.95)eager(run,h,run.age,go(t,1.1,1.5));const f=g.fun(h);
      if(h==='girl'){f.seat=low;f.laugh=.8;f.squash=mix(-.35,f.squash,1-low);if(low>.5){f.right=f.left=1;f.rx=-.045;f.lx=.045;f.ry=f.ly=.20;f.rz=f.lz=.20}}else{f.sit=low;f.neck=mix(f.neck,-.8*(1-o),low);f.wag=1}
    }
    film.out.gramps=1-go(T,.0,.4);film.under.gramps=1-go(T,1.15,1.35);
    // He stays down until it is over his head, then up on his feet.
    if(T<1.2){onGround(gramps,1-go(T,1.0,1.2));gramps.p.shoes=T<.7?0:1;gramps.p.soles=1-go(T,.6,.8);gramps.p.crouch=.9*go(T,.95,1.15);if(T<1)for(const n of ['l','r'])g.touch('gramps',n,'gramps','belly',1,n==='l'?.05:-.05,-.06,.06)}else gramps.p.crouch=.9*(1-go(T,1.2,1.55));
    if(cue(run,dt,.3))g.emit('giggles',at(-1.9,.1,.5));
    // Only when everything hangs again he finds a hand for his glasses.
    if(gramps.wears===1)gramps.p.glasses=T<3.75?3:1;
    const lift=go(t,.5,1.25);film.lift=hold(t,.25,1.75,.3,.3);film.fly=hold(t,.35,2.1,.4,.4);film.up=go(t,1.75,2.5);film.held=0;
    hems(hold(t,.3,2.2,.3,.4),mix(.7,1.6,lift),mix(.05,.22,lift),.42,go(T,1.3,1.55));gran.p.bend=.35*hold(t,.1,.7,.2);
    if(cue(run,dt,1.05))g.emit('whoosh',at(-1.9,-.4,1.2));if(cue(run,dt,1.45))g.emit('clack',at(-2.7,-.8,.4));
    const tie=hold(t,2.5,3.3,.25,.25);film.tied=go(t,2.7,3.1);if(tie>.01){const q=at(-.86,-.02,1.17);g.touch('gramps','r',q,'',tie);g.glance(gramps,q,tie)}
    film.drawing=go(t,2.9,3.1);const pin=hold(t,2.6,3.5,.25,.25);if(pin>.01){const q=at(-2.34,.16,.66);g.touch('gran','r',q,'',pin);g.glance(gran,q,pin);gran.p.bend=max(gran.p.bend,.42*pin)}
    for(const q of [gran,gramps])q.p.laugh=.75;if(g.mine()&&T>=again)g.end()
  }

  // ---- What one presses
  const knob={id:'grand-fort',label:'',icon:'grand-fort',at:door,hop:1,tap:()=>poke()};
  function titter(told){
    const run=g.run;if(!run)return;giggle=1;if(run.age-heard>1.6||heard<0)heard=run.age;
    if(!told){g.emit('giggle',Object.assign(at(-1.6,-.3,.6),{h:run.who}));g.tell(1)}
  }
  function jumpOut(){const run=g.run;if(!run||kind(run)!==3)return;if(g.mine())g.next(4,0);else{giggle=1;g.tell(2)}}
  function more(told){tickled=min(1.4,tickled+.6);giggle=1;if(!told){g.emit('tickle',{x:socks.x,y:.5,z:socks.z});g.tell(3)}}
  function poke(){
    const run=g.run;if(!run)return;const s=kind(run);
    if(s===3)titter();else if(s===5||s===6)more();
    else{giggle=max(giggle,.7);const b=g.body(run.who);if(run.who==='girl'&&!g.walk.away(b)&&(s<3||s===8))b.cheer=1;if((s===4||s===7)&&extra<2.4&&run.t>2)extra+=.6;g.emit(s===7?'giggles':'joy',{x:b.x,y:.8,z:b.z,h:run.who});g.tell(4)}
  }
  function talk(h,n){if(n===1)titter(true);else if(n===2)bold=true;else if(n===3)more(true);else if(n===4&&g.run){const s=kind(g.run);giggle=max(giggle,.7);if((s===4||s===7)&&extra<2.4)extra+=.6}}
  // With the face of whoever plays here.
  const two={};for(const h of heroes)two[h]=[['Хи-хи!','grand-giggle'+(h==='girl'?'':'-'+h)],['Бу!','grand-boo'+(h==='girl'?'':'-'+h)]];
  const myself=()=>two[g.me()]||two.girl;

  // ---- He hides. To the door, down on his haunches, the hem up with one hand, below it and in, and it falls behind
  // him; there he turns round, sits down and puts his feet out. True when he sits.
  function hide(dt,v){
    const q=gramps.p,d=gap(gramps,den);if(gramps.u<1||d>2.2)step=0;else if(step<3&&d<.09)step=3;else if(step===3&&d>.3)step=0;
    if(step===3){g.to(gramps,den,1);hides=min(1,hides+dt*1.25);film.shin=go(hides,.80,1);film.hem=1-go(hides,.62,.85);film.lift1=1;if(hides>.15)denned(go(hides,.15,.7),.10);q.crouch=.95*(1-go(hides,.75,1));q.bend=max(q.bend,.35*(1-go(hides,.3,.8)));return hides>.7}
    hides=0;
    if(step===0){
      const there=g.to(gramps,entry,v),n=1-go(gap(gramps,entry),.2,1.4);q.crouch=.25+.2*n;q.bend=.2;q.shh=gap(gramps,entry)>.5&&v<1.5?1:0;g.glance(gramps,g.walk.lead(),.7*(1-n));if(there||gap(gramps,entry)<.12){step=1;lifts=0}
    }else{
      if(step===1){g.to(gramps,entry,v);lifts+=dt*max(1,v);if(lifts>.85)step=2}else g.to(gramps,den,v);
      // The hem stays up where his hand has put it until his head is through.
      film.lift1=go(lifts,.30,.78);film.hem=go(lifts,.18,.4);q.crouch=.95*go(lifts,.35,.85);q.bend=mix(.55,.35,go(lifts,.4,.85))*go(lifts,.1,.5);q.nod=.2;
      g.touch('gramps','r',at(-1.72,.05,mix(.62,1.27,film.lift1)),'',go(lifts,0,.2)*go(gramps.x-auto.x,.05,.35));
    }
    return false
  }
  // ---- The two at rest beside the house: he on his chair, she with her arm round him. Then he has an idea.
  function idle(dt){
    clean();cleaned=false;const p=gran.p,q=gramps.p,near=g.walk.lead(),d=gap(near,door);still();
    const t=g.time;rest+=dt;const a=g.to(gran,hidden()?afar:beside,1.1);
    if(!hidden()){
      const b=g.to(gramps,chair,1.3);step=0;sat=b?min(1,sat+dt*2.4):0;if(b)onChair(gramps,smooth(sat));tie(1,dt,2.4);
      g.glance(gran,near,d<9?1:.3);g.glance(gramps,near,d<9?1:.3);p.laugh=.35+.4*hold(t%11,7,9.5,.4);q.laugh=.3+.5*hold(t%11,7.4,9.8,.4);
      if(a&&b){g.touch('gran','l','gramps','shoulder',go(rest,1,1.6),0,.03,0,-1);p.lean=.2;q.wave=hold(t%13,2,4,.3)*(d>2.2&&d<14?1:0)}
    }else{
      const deep=hide(dt,1.05);tie(step>1?0:1,dt,step>2?4:2);
      if(deep){denned(go(hides,.25,1),.10+.35*bump(t%4.6,0,1.1));film.shake=.35*bump(t%4.6,2,2.8)}
      // She looks at you, at the socks, and at you again: well?
      const w=t%5;g.glance(gran,w<2.2?near:socks,1);p.laugh=.5+.3*bump(w,2.4,4);p.shh=hold(w,.4,2,.25);if(w>2.6&&w<4.4){const s1=at(-2.3,.35,.75);g.touch('gran','l',s1,'',hold(w,2.6,4.4,.3)*.9)}
      if(d<6&&t%4.6<dt)g.emit('hum',{x:socks.x,y:.5,z:socks.z})
    }
    roofed(dt,true);if(!hidden())duck()
  }
  const tie=(to,dt,v)=>{film.tied+=(to-film.tied)*ease(dt,v);if(abs(film.tied-to)<.01)film.tied=to};
  let lonely=0,since=0,was=0,parted=0;
  // Called away before it stood: the two do not drop everything, they build on by themselves, on every screen.
  function builds(dt){
    const r=work;clean();cleaned=false;r.t+=dt;r.age+=dt;film.shake=film.gust=film.lift=film.shut=film.held=film.roll=film.fly=film.over=film.tuck=film.hem=film.shin=film.carry=0;film.jump=max(0,film.jump-dt*2);film.toss=max(0,film.toss-dt);roofed(dt,false);
    if(r.stage===1){if(coming(dt,r)){r.stage=2;r.t=0}}
    else if(house(dt,r)){work=null;if(g.first())g.share(1)}
  }
  function life(dt,where){
    if(where!=='fort'){work=null;if(!cleaned){clean();cleaned=true}if(standing()){still();film.tied=1;roofed(dt,true)}rest=0;return false}
    if(work){builds(dt);lonely=since=0;was=1;return true}
    // They have just hugged somebody: first both wave good-bye, see `linger` in grand.js, then he goes to his chair.
    if(parted>0){parted-=dt;still();film.tied=1;roofed(dt,true);duck();return false}
    idle(dt);const state=g.shared?g.shared[0]:1;if(state!==was){was=state;since=0;rest=0}since+=dt;
    // Everybody has gone: he comes out, and both go back into the warm car. Their house stays.
    const near=heroes.some(h=>g.live(h)&&g.body(h)&&gap(g.body(h),door)<8.5);lonely=near?0:lonely+dt;
    if(!g.first())return true;
    if(lonely>9){lonely=0;if(state===2)g.share(1);g.where='car';return true}
    if(near&&state===1&&since>(done.tickle?26:2.6))g.share(2);else if(state===2&&since>55)g.share(1);
    return true
  }
  // The house as it hangs there: nobody holds it, nothing pulls at it.
  function still(){film.on=true;film.up=film.drawing=1;film.held=film.roll=film.fly=film.over=film.lift=film.drop=film.tuck=film.flat=film.gust=film.shake=film.jump=film.toss=film.thermos=film.giggle=film.shut=film.carry=film.hem=film.shin=film.lean=film.sits=0;giggle=0;for(let i=0;i<3;i++)film.chairs[i]=1;for(const h in film.out)film.out[h]=0;for(const h in film.peep)film.peep[h]=0}
  // Another act has the two now. If he sat in there he comes out below the blanket, small, and it slides off his back.
  function along(dt){
    if(!standing())return;parted=2.4;still();film.tied=min(1,film.tied+dt*2);roofed(dt,true);duck();step=hides=0;
    gramps.p.shoes=film.under.gramps>.2&&gramps.pace<.1?0:1
  }

  // ---- The lens
  const shot={id:'grand-fort',x:0,z:0,yaw:0,far:0,y:0,high:0,free:false,soft:true,own:true};
  // [s, f, how far round, how far away, the height it looks at, its own height]; a tall screen is narrow and has
  // numbers of its own: from grandma to the door of the car.
  const lens={
    wide:{come:[-1.95,.35,.20,4.5,.85,1.75],shake:[-2.0,.1,.16,4.0,.92,1.50],hang:[-2.05,.05,.14,3.7,.84,1.50],seek:[-2.12,.1,.10,3.9,.80,1.42],ask:[-2.20,.1,.10,3.9,.80,1.42],nose:[-1.66,.12,.0,2.6,.72,1.15],boo:[-2.42,.45,.20,3.6,.82,1.42],feet:[-1.80,.16,.0,2.05,.44,.98],fall:[-2.1,.1,.10,3.6,.72,1.55],heads:[-1.98,.10,.05,2.9,.68,1.46],again:[-2.0,.1,.20,4.3,.95,1.7]},
    tall:{come:[-1.85,.45,.10,4.5,.80,1.9],shake:[-2.12,.1,.06,4.3,.80,1.65],hang:[-2.02,.05,.06,4.1,.78,1.6],seek:[-2.42,.2,.05,4.0,.74,1.45],ask:[-2.78,.75,.05,2.7,1.00,1.45],nose:[-1.60,.12,.0,2.7,.62,1.15],boo:[-2.46,.5,.05,4.25,.74,1.5],feet:[-1.80,.16,.0,2.3,.34,1.0],fall:[-2.15,.1,.05,4.1,.62,1.65],heads:[-1.86,.10,.02,3.0,.56,1.5],again:[-2.12,.1,.08,4.3,.85,1.75]}};
  function view(run,aspect){
    const s=kind(run),t=run.t,l=aspect<1?lens.tall:lens.wide,asks=s===3&&gags[((run.v[1]||0)+(run.v[0]||0))%4]==='gran'&&t>.15&&t<each-.35;
    const q=s===1?l.come:s===2?t<throwing+.9?l.shake:l.hang:s===3?asks?l.ask:l.seek:s===4?t<booAt(run)?booAt(run)>1&&t<.5?l.seek:l.nose:l.boo:s===5||s===6?l.feet:s===7?t<1.7?l.fall:l.heads:l.again;
    spot(q[0],q[1],0,shot);shot.yaw=-PI/2+q[2];shot.far=q[3];shot.y=q[4];shot.high=q[5];return shot
  }

  // One stands beside a chair and before the blanket, never in it: the house is no ghost. Only a scene leads in.
  const stools=[[-2.73,-.67],[-2.73,-.98],[-2.73,-1.29],[-3.0,.80]].map(([s,f])=>Object.assign(spot(s,f),{r:.24,hard:true}))
      .concat(Object.assign(spot(-1.75,-1.13),{r:0,ahead:1.11,side:.82,hard:true})),
    chairs4=stools.slice(0,4),lump=stools.concat([[-1.45,-.75,.62],[-2.2,-.75,.72],[-2.2,-1.5,.5],[-1.45,-1.5,.5]].map(([s,f,r])=>Object.assign(spot(s,f),{r})));
  const nothing=[],feel=[Object.assign(spot(-1.52,.05),{y:.25,r:54}),Object.assign(spot(-1.9,-.1),{y:.75,r:60}),Object.assign(spot(-1.3,-.2),{y:1.1,r:50})];
  // The same places while nobody plays, for `signs`: there a finger asks for the act and is no giggle.
  const knock=feel.map(q=>({x:q.x,y:q.y,z:q.z,r:q.r}));
  return {id:'fort',most:60,range:5,film,begin,staged,tick,move,poke,talk,view,life,
    // Nobody works at it just now, for the test.
    ready:()=>!work,
    offers(h){
      if(hidden()&&g.where==='fort')return [{id:'tickle',label:'Щекотать!',icon:'grand-socks',v:[5],at:socks,range:3.6,bias:done.tickle?-1.2:-3.6,hop:done.tickle?1:2}];
      const again=done[h];return [{id:'fort',label:standing()?'Прятки!':'Домик!',icon:'grand-fort',v:[standing()?1:0,games*2%4],bias:again?1.2:-3.2,hop:again?0:1}]
    },
    joins:(h,run)=>kind(run)<=3&&!(kind(run)===3&&run.v[0]>=2)||kind(run)===5||kind(run)===6?{label:'И я!',icon:kind(run)<5?'grand-fort':'grand-socks'}:null,
    // Whoever has walked away is not called back for his socks.
    wish:h=>g.where==='fort'&&hidden()&&!done.tickle?gap(g.body(h),socks)<9?{icon:'grand-socks',rank:1,say:'Кто это тут спрятался?',at:socks}:null:done[h]?null:{icon:'grand-fort',rank:1,say:'Построим домик из пледа!'},
    choice:run=>kind(run)===3&&(run.v[0]>0||run.t>.5)?myself():null,pick(i){i?jumpOut():titter()},
    prompt(run){const s=kind(run);knob.label=s===5||s===6?'Щекотать!':s===7?'Ха-ха!':s===4?'Бу!':'Ура!';knob.icon=s===5||s===6||s===7?'grand-socks':s===4?myself()[1][1]:'grand-fort';return knob},
    // A finger on the blanket is a giggle, on the socks a tickle.
    things(run){const s=kind(run);if(s===3){feel[1].tap=feel[2].tap=()=>titter();return feel}if(s===5||s===6){feel[0].tap=()=>more();return feel}return nothing},
    signs:()=>g.where==='fort'||standing()?knock:nothing,of:()=>g.where==='fort'&&hidden()?'gramps':'',
    lies:()=>g.run&&g.run.a.id==='fort'||work?film.chairs[1]>.5?film.up>=1?stools:chairs4:nothing:standing()?lump:nothing,
    placed(v){if(v[0]===1)hides=step=0},along,pause(){clean();cleaned=true;if(work){work=null;if(g.first())g.share(1)}},
    stop(run,ok){
      const s=kind(run),begun=!ok&&s<3&&!standing()&&!(run.v[0]>0)&&(gran.u>0||gramps.u>0);clean();cleaned=true;rest=0;giggle=peek=0;film.thermos=0;film.hem=film.shin=film.open=0;for(const h in film.out)film.out[h]=0;for(const h in film.peep)film.peep[h]=0;
      if(begun&&g.walk.over!==true){work={stage:s,t:run.t,age:run.age,v:[0],who:run.who,cast:0,snap:0,a:run.a};g.where='fort';return}
      // Broken off before it hung: it hangs there all the same a moment later, nobody has to do it again.
      if(s>1||run.v[0]>0){if(run.who===g.me()||g.first())g.share(1);g.where='fort';sat=s===4&&run.t>2?1:0}
      else{film.on=false;film.chairs[0]=film.chairs[1]=film.chairs[2]=0;film.roll=film.held=film.carry=film.lean=0}
      if(ok){if(s===4){done[run.who]=true;g.mark(0);games++}if(s===8){done.tickle=true;g.mark(1)}}
    }};
}
