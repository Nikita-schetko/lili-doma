import {front,floorY} from './layout.js';
import {turn} from '../navigation.js';
import {auto,floor,heroes,post,calm,spot,before,gap,toward,ease,smooth,go,bump,hold,mix} from './grand-kit.js';
import {thing,handPath,line,onKnee,inArms} from './grand-candy.js';

// «Где мои очки?» Out on the path grandpa pushes his glasses up to rub his eyes, and they are gone. He
// pats his pockets, shakes hands with a lamp post, holds a book upside down, and over his head hangs a
// cloud with a pair of glasses. The first time they sit on his own forehead, and everybody sees it but he.
// Later they lie on the bonnet, hang on a twig, in the grass, or a pigeon walks up and down with them.
// Whoever finds them puts them on and trots back like that. Then one sees through his eyes: a blur, the black
// frame comes down, and the world has edges again. «О-о-о! Так это же ты!»
//
// What everybody knows without a scene, see share() in grand.js: [where they are, what he is doing, the
// how many-th time]. Where: 0 on his nose, 1 on his forehead, 2 bonnet, 3 twig, 4 grass, 5 pigeon.
// Stages: 1 off to look for them, 2 there they are, 3 back with them on one's own nose, 4 he gets them, 5 only for
// the forehead: all point at it, he looks everywhere else. Every stage has [where, which of two endings].
const {PI,sin,cos,abs,min,max,atan2}=Math;
const FIND={girl:[0,0,2.9,3.0,3.0,3.9],dog:[0,0,3.0,3.1,2.9,3.1],cat:[0,0,3.1,3.2,2.9,3.2]},SEEN=1.75,POINT=4.1,END=8.0;
// What he does while he looks for them, and how long: pockets, the lamp, the book, and the very first moment.
const DO=[7,15.5,8,3.4];
const lamp=front.props.filter(p=>p.kind==='lamp'&&abs(p.z-auto.z)<6)[0],tree=front.trees.filter(p=>p.z<auto.z&&p.z>auto.z-9)[0];
// The twig looks to the path, its tip hangs `twig.long` metres from the trunk.
export const twig={x:tree.x,z:tree.z,h:-.95,y:1.27,long:.42};
const off=(q,a,d)=>({x:q.x+sin(a)*d,z:q.z+cos(a)*d});
export const hides=[null,null,
  Object.assign(spot(-.42,1.62),{y:.86}),
  Object.assign(off(twig,twig.h,twig.long),{y:twig.y+.095}),
  {x:-24.95,z:24.5,y:floor+.035},
  {x:-25.75,z:24.35,y:floor}];
// The frame of the film through his eyes, for grand-sweets.js and for the lens, in widths of the page: `w` how wide it is, `x`
// its middle, seen from the middle of the page, `gx` and `gy` the middle of the right glass, + is right and up. A wide page
// holds both glasses. A tall one has room for one whole glass: the bridge is at its left edge.
export const TILT=9*PI/180,frameOf=aspect=>{
  const tall=aspect<1,w=tall?1.86:min(1.02,1.55/aspect),high=w*(tall?.62:.5),r=.2375*w,gx=tall?.035:r*cos(TILT);
  return {tall,w,high,x:gx-r*cos(TILT),gx,gy:r*sin(TILT)-.015*high}
};
const kindOf=h=>h==='girl'?'girl':h==='dog'?'dog':'cat';

export function glassesAct(g){
  const {gran,gramps}=g,both=[gran,gramps],{local,from0,then,holdOut}=handPath();
  const specs=thing('specs'),branch=thing('twig'),items=[specs,branch],shades=[{x:0,y:0,z:0,r:0,k:0},{x:0,y:0,z:0,r:0,k:0}],cloud={k:0,side:0},glint={k:0,a:{x:0,y:0,z:0},la:'',x:0,y:0,z:0};
  // The film through his eyes: how much of a blur, how far the frame has come down (−1: not yet), whether one looks out of his head.
  const film={blur:0,frame:-1,inside:false,hidden:false,yaw:0};
  // One pigeon, see grand-sweets.js: fold 1 wings shut, dip 1 the beak on the ground, `wears` how much the glasses are on it.
  const bird={k:0,x:0,y:0,z:0,yaw:0,pitch:0,dip:0,look:0,nod:0,fold:1,beat:0,flap:0,wears:0};
  const done={},near={},bag=[];let lost=0,what=0,clock=0,seq=0,called=-9,since=0,next=0,shown=0,kind='girl',said={},twinkle=0,away=0,strut=0,lastPlace=1,grown=false,busy=false;
  const at0=hides.map(q=>q&&{x:q.x,y:q.y,z:q.z});at0[2].y=0;
  // Both stand side by side before the lens and are half turned to each other: so one sees two faces and no back.
  const home={gramps:spot(-1.72,2.72,1.22),gran:spot(-2.20,2.08,1.5)},toHim=spot(-1.72,2.72,.66),closer=spot(-1.72,2.72,.36),stage={x:home.gramps.x,z:home.gramps.z,heading:home.gramps.h},C=before(stage,.10,-.30,{}),arms=inArms(g,'gran',.25,.55);
  const besides={girl:[.17,-.62,.42],dog:[.24,-.76,.34],cat:[.24,-.62,.34]};
  const wait=spot(-1.45,2.62,1.45),POLE=-.30,shake=Object.assign(off(lamp,POLE,.47),{h:POLE+PI}),hand={x:0,y:0,z:0},to={x:0,z:0,h:0};
  const placeOf=n=>{const q=at0[n];if(n===2&&!q.y)q.y=g.car.bonnet(-.42,1.62)+.034;return q};

  // ---- Where they lie. One player says it, all know it.
  function placed(v){
    const was=lost;lost=v[0]|0;what=v[1]|0;seq=v[2]|0;clock=0;said={};
    if(lost!==was||!lost)gramps.wears=lost?lost===1?2:0:1;
    if(lost===3)grown=true;if(lost)lastPlace=lost;else if(was)next=max(next,g.time+40)
  }
  // The forehead first, then the other four in any order.
  function pickPlace(){
    if(!lost&&!seq)return 1;
    if(!bag.length)for(const n of [2,3,4,5])bag.splice(g.random()*(bag.length+1)|0,0,n);
    let n=bag.pop();if(n===lastPlace&&bag.length){bag.unshift(n);n=bag.pop()}return n
  }
  const watched=()=>heroes.some(h=>g.live(h)&&g.here(h)&&gap(g.body(h),post)<9);

  // ---- The calm life: his funny mistakes, seen from the path by whoever comes.
  function life(dt,where){
    const now=g.time;if(now-called>.3)since=now;called=now;rest();if(busy){busy=false;plainFace()}
    // Whatever came of the last scene, one screen says it to all.
    if(now-since>1&&lost!==(g.shared?g.shared[0]|0:0)&&g.first())g.share(lost,0,seq+1);
    if(where!=='out')return false;
    const close=watched();
    if(!lost){if(close&&now-since>3.2&&now>next&&gran.u===1&&gramps.u===1&&g.first()){const n=pickPlace();g.share(n,3,seq+1)}return false}
    // First they wave good-bye, and when nobody is there any more they go home without them.
    if(!close||now-since<2.6)return false;
    clock+=dt;const L=DO[what]||7;if(clock>L&&g.first())g.share(lost,what===3||what===2?0:what===0?seq>>1&1?1:2:0,seq+1);else if(clock>L+3)clock=0;
    const t=clock,p=gran.p,q=gramps.p,me=nearest();
    g.to(gran,calm.gran,1);plainFace();
    q.glasses=what===3&&t<.35?1:lost===1?2:0;q.eyes=.52+.4*bump(t%3.1,.2,.5);q.wonder=.25;
    g.glance(gran,gramps,.75);p.laugh=.3+.6*hold(t%6,2.2,4.6,.4);p.nod=.05;
    if(what===3){
      // Up with them, how his eyes itch! And when he opens them again the world has gone soft.
      const there=g.to(gramps,wait,1.1),rub=hold(t,.95,2.2,.3);q.eyes=t<2.2?0:.5;q.wonder=go(t,2.3,2.7);
      if(rub>.02&&there)g.touch('gramps','l','gramps','face',rub,.03,.0+.012*sin(t*13),.035);q.look=.5*bump(t,2.3,3.4);q.glasses=t<.25&&lost===1?1:q.glasses
    }else if(what===0){
      g.to(gramps,wait,1.1);q.search=hold(t,.2,5.6,.4);q.look+=.55*sin(t*1.3)*hold(t,.2,6.5,.4);q.nod=.18+.12*sin(t*2.1);q.wonder=.4;
      for(const c of [.7,1.2,1.7,2.4,2.9,4.3,4.8])cue(t,dt,c)&&g.emit('pat',{x:gramps.x,y:1,z:gramps.z});
      // And there he blinks at you, very near and very friendly, and takes you for somebody else.
      if(me){const k=hold(t,5.2,6.9,.3);q.bend=.5*k;q.nod+=.1*k;if(k>.1)g.glance(gramps,me,k)}
    }else if(what===1){
      // «О-очень рад!» What a tall and quiet man.
      const there=t<11.2?g.to(gramps,shake,1.15):g.to(gramps,wait,1.15);if(there&&t<11.2&&!said.at){said.at=t}
      const u=said.at===undefined?-1:t-said.at;
      if(u>=0&&t<11.2){
        const grip=hold(u,.55,3.5,.35,.3),pump=grip>.9?.045*sin(u*11):0;hand.x=lamp.x+sin(POLE)*.055;hand.z=lamp.z+cos(POLE)*.055;hand.y=1.10+pump;
        g.touch('gramps','r',hand,'',grip);g.palm(gramps,'r',.75,.1,.65);q.talk=hold(u,.5,2.6,.2);q.smile=1;q.nod=.32*bump(u,.15,.7)+.22*bump(u,2.7,3.4);q.bend=.28*hold(u,.1,3.4,.3);q.laugh=.5*hold(u,1.2,3.2,.3);
        // He waits for an answer, and lifts his eyebrows: the man says nothing.
        q.wonder=hold(u,3.6,5.2,.2);q.look=.22*hold(u,3.7,5.2,.3);q.lean=.3*hold(u,3.7,5.0,.3);
        if(cue(u,dt,.55))g.emit('meet',{x:gramps.x,y:1.4,z:gramps.z});for(const c of [1.1,1.65,2.2])if(cue(u,dt,c))g.emit('post',{x:lamp.x,y:1,z:lamp.z})
      }
      p.laugh=.35+.65*go(t,4.5,6)*(1-go(t,11,12.5))
    }else{
      // He has found something to read. How odd they write today!
      g.to(gramps,wait,1.1);const k=hold(t,.3,7.4,.4);q.read=k;q.flip=1;q.nod=.42*k;q.lean=.38*k*sin(t*1.1);q.look=.10*sin(t*2.6)*k;q.wonder=.75*hold(t,2.6,6.6,.4);q.eyes=.5;
      const farAway=.10*hold(t,3.0,6.2,.5)*sin(t*1.5);
      if(k>.02){g.touch('gramps','l','gramps','chest',k,.115,.05,.24+farAway);g.touch('gramps','r','gramps','chest',k,-.115,.05,.24+farAway);if(k>.3){g.palm(gramps,'l',-.35,.2,-.9);g.palm(gramps,'r',.35,.2,-.9)}}
      if(cue(t,dt,.5)||cue(t,dt,4.2))g.emit('page',{x:gramps.x,y:1.2,z:gramps.z})
    }
    if(t<.2&&!said.lost&&what!==1){said.lost=true;if(what===3)g.emit('lost',{x:gramps.x,y:1.5,z:gramps.z,say:false})}
    if(what===3&&cue(t,dt,2.5))g.emit('lost',{x:gramps.x,y:1.5,z:gramps.z,say:true});
    // As long as he still has them they do not lie there already.
    if(q.glasses===1){specs.k=glint.k=shades[0].k=0;bird.wears=0}
    // What is on his mind hangs over him.
    cloud.k=what===3?go(t,2.3,2.9):go(t,0,.4);cloud.side=what===1?-1:0;
    return busy=true
  }
  const cue=(t,dt,c)=>t>=c&&t-dt<c,nearest=()=>{let b=null,d=3;for(const h of heroes)if(g.here(h)&&gap(g.body(h),gramps)<d){d=gap(g.body(h),gramps);b=g.body(h)}return b};
  function plainFace(){for(const b of both){const q=b.p;q.wonder=q.shh=q.search=q.slap=q.swift=q.talk=q.hug=q.flip=q.slip=q.fit=0;q.smile=.35}}

  // Whoever just stands there and looks on shall see him, wherever he goes: the lens leans over to him, and as far as
  // there is room the hero stays in the picture as well. If she has come from another side it turns once to where one sees
  // both and him at the lamp. After that it stays as it is, a finger may turn it, and the stick has it back at once.
  const lean={id:'grand-watch',x:0,z:0,yaw:0,far:3,y:.78,high:1.3,free:true,soft:true,own:true};let leant=-9;const FRONT=-PI/2-.02;
  function watch(aspect){
    if(!busy||!cloud.k&&what!==3)return null;
    const l=g.walk.lead(),tall=aspect<1,half=tall?.93*aspect:.554*aspect,most=tall?3.5:4.4,edge=aspect>1.7?.5:.72,x=l.x-gramps.x,z=l.z-gramps.z;
    if(gap(l,gramps)>9)return null;
    const off=abs(turn(film.yaw,FRONT));if(g.time-leant>.5)lean.free=off<.7;else if(off<.1)lean.free=true;leant=g.time;lean.yaw=FRONT;
    // How far the hero is beside him in the picture, and how far behind him. The middle lies `k` of the way to the hero:
    // as near to the hero as both still have room, neither right before the lens, and he clear of the buttons at the
    // `edge`: a telephone on its side has them further in.
    const side=abs(x*cos(film.yaw)+z*sin(film.yaw)),deep=x*sin(film.yaw)-z*cos(film.yaw);let k=edge/(edge+.96),far=0;
    for(;k>0;k-=.03){far=max(tall?2.7:2.5,1.9+k*deep,1.3-(1-k)*deep,k*side/(half*edge)+k*deep,(1-k)*side/(half*.96)-(1-k)*deep);if(far<=most)break}
    // Too far apart: then it is about him alone.
    if(k<=0){k=0;far=tall?2.9:3.2}
    lean.x=mix(gramps.x,l.x,k);lean.z=mix(gramps.z,l.z,k);lean.far=far;return lean
  }

  // ---- What lies there while nobody plays, and in the first stage of a scene.
  function rest(){
    cloud.k=0;film.blur=0;film.frame=-1;film.inside=false;specs.k=0;specs.b=null;specs.u=specs.arc=0;specs.turn=false;specs.pitch=specs.roll=0;bird.k=0;for(const q of shades)q.k=0;glint.k=0;
    branch.k=grown?1:0;branch.a=twig;branch.la='';branch.yaw=twig.h;branch.roll=0;branch.pitch=0;
    if(lost>1)lying(lost);
    // On the forehead they catch the sun as well: in winter the fur is as dark as the frame.
    if(lost===1){const u=g.time%2.3;glint.k=.8*bump(u,0,.7);glint.a='gramps';glint.la='face';glint.x=.05;glint.y=.115;glint.z=.05}
  }
  function lying(n){
    // The shade and the glitter are a draw call of their own: only for whoever is near enough to see them.
    const q=placeOf(n),t=g.time,close=gap(g.walk.lead(),post)<12?1:0;
    if(n===3){grown=true;branch.k=1}
    if(n===5){walkBird(t);return}
    specs.k=1;specs.a=q;specs.la='';specs.x=specs.y=specs.z=0;
    if(n===2){specs.yaw=PI/2+.5;specs.pitch=-.05}else if(n===3){specs.yaw=twig.h+.25;specs.pitch=.12;specs.roll=.10*sin(t*1.7)}else{specs.yaw=PI/2-.7;specs.pitch=-.28;specs.roll=.12}
    if(n!==3){const s=shades[0];s.k=close;s.x=q.x-.04;s.y=n===2?q.y-.03:floorY;s.z=q.z;s.r=.15}
    // Every now and then they catch the sun.
    const u=t%2.7;glint.k=close*bump(u,0,.75);glint.a=q;glint.la='';glint.x=.04;glint.y=.02;glint.z=.07
  }
  // Up and down, chest out, the head goes first. How well one sees!
  function walkBird(t){
    const q=at0[5],u=(t*.16)%2,k=u<1?u:2-u,way=smooth(min(1,max(0,(k-.12)/.76))),stop=k<.12||k>.88,step=stop?0:sin(t*11);
    bird.k=1;bird.x=q.x+.03*sin(t*.9);bird.z=q.z+(way-.5)*1.7;bird.y=floorY;bird.fold=1;bird.pitch=-.10;bird.dip=0;bird.flap=0;bird.wears=1;
    const side=u<1?0:PI,back=u<1?PI:0,f=smooth(stop?(k>.88?(k-.88)/.12:1-(k>.12?0:k/.12)):0);
    bird.yaw=stop?k>.88?mix(0,PI,u<1?f*.5:1-f*.5):mix(PI,2*PI,u>=1?f*.5:1-f*.5):side;
    bird.nod=stop?0:.020*step;bird.look=stop?.7*sin(t*2.3):.12*sin(t*1.3);strut=t;
    const close=gap(g.walk.lead(),post)<12?1:0,s=shades[1];s.k=close;s.x=bird.x;s.y=floorY;s.z=bird.z;s.r=.17;
    const w=t%3.1;glint.k=.8*close*bump(w,0,.7);glint.a=beak;glint.la='';beak.x=bird.x+sin(bird.yaw)*.18;beak.y=.36;beak.z=bird.z+cos(bird.yaw)*.18;glint.x=glint.y=glint.z=0
  }
  const beak={x:0,y:0,z:0};

  // ---- The scene
  function begin(run){kind=kindOf(run.who);said={};away=0;for(const h of heroes)near[h]=0;rest()}
  function staged(run){said={};const n=run.v[0]|0;// Two have pressed in the same moment, and the first one has found them: then they are lost once more.
    if(n&&!lost&&run.stage<4){lost=n;gramps.wears=n===1?2:0}if(n===3)grown=true;shot.id=run.stage===2?'grand-find':run.stage===4?'grand-got':'grand-look'}
  // Where the hero stands to take them, and how he is turned.
  function reach(n,h){
    const q=placeOf(n),k=kindOf(h);
    if(n===2){if(k==='cat'){spot(-.62,2.42,-PI/2,to);return to}spot(-.42-(k==='dog'?.0:.05),k==='dog'?2.52:2.36,-PI/2,to);return to}
    if(n===3){const d=k==='girl'?.78:k==='dog'?.52:1.0,p=off(twig,twig.h,d);to.x=p.x;to.z=p.z;to.h=twig.h+PI;return to}
    // From the path to it, half turned to the lens.
    const d=n===5?k==='girl'?.62:k==='dog'?.74:.66:k==='girl'?.44:k==='dog'?.50:.46,a=n===5?-.5:-1.15;to.x=q.x+sin(a)*d;to.z=q.z+cos(a)*d;to.h=a+PI;return to
  }
  function mark(h,run){
    const s=run.stage,n=run.v[0]|0,k=kindOf(h);
    if(h===run.who){
      if((s===1||s===2)&&n>1){
        // Once they sit on her nose she turns round, to be looked at.
        reach(n,h);if(s===2)to.h+=turn(to.h,-finds(n).yaw+(k==='girl'?.25:.45))*.92*go(run.t,worn[k](n)+.25,worn[k](n)+.75);return to
      }
      // For the forehead first from a step away, then as near as a short arm needs it.
      const o=besides[k],far=s===5?mix(k==='girl'?-.20:-.12,k==='girl'?.12:k==='dog'?.19:.13,go(run.t,1.9,2.6)):0;before(stage,o[0],o[1]+far,to);
      to.h=toward(to,stage)-o[2]-(s===4?.28*go(run.t+(n===1?SEEN:0),SEEN+2.0,SEEN+2.7):0);return to
    }
    // The friends sit with grandma and look on.
    if(h==='girl'){before(stage,-.30,-1.16,to);to.h=toward(to,C);return to}
    if(h==='dog'){before(stage,kind==='girl'?-.10:.0,kind==='girl'?-1.10:-1.25,to);to.h=PI/2+(kind==='girl'?.35:.5);return to}
    before(stage,h==='red'?.5:.1,-1.5,to);to.h=PI/2+.4;return to
  }
  // One cat looks on from grandma's arms, see inArms(). While they look for them she only waits for him.
  const lap=(h,run)=>h!==run.who&&(h==='cat'||h==='red'&&!g.in('cat'))&&run.stage>2;
  const up={x:0,y:0,z:0,h:0};
  function move(h,dt,k,run){
    const b=g.body(h),s=run.stage,t=run.t,n=run.v[0]|0;
    if(h===run.who&&s===2&&kind==='cat'&&(n===2||n===3)){
      // Up with one leap, and down again when he has them.
      const T=FIND.cat[n];
      if(t>.35&&t<T-.75){if(n===2){spot(-.62,1.55,PI/2+.85,up);up.y=g.car.bonnet(-.62,1.55)}else{const p=off(twig,twig.h,.20);up.x=p.x;up.z=p.z;up.y=twig.y+.118;up.h=twig.h}if(g.spring(b,up,dt,.45))g.lift(b,up.y);return}
      if(t>=T-.75){const q=reach(n,h);up.x=q.x;up.z=q.z;up.y=undefined;up.h=q.h;if((b.y||0)>.05)g.spring(b,up,dt,.42);return}
    }
    if(lap(h,run)){arms.move(h,dt);return}
    g.stand(b,mark(h,run),h===run.who?s===3?2.5:2.6:2.4,dt)
  }
  const who=run=>g.body(run.who),tall={girl:1.12,dog:.52,cat:.42},from=(b,h)=>({x:b.x,y:(b.y||0)+tall[kind],z:b.z,h});
  const face={x:0,y:0,z:0},faceOf=b=>{const l=1-.32*b.p.crouch-.17*b.p.bend;face.x=b.x+sin(b.heading)*.1*b.p.bend;face.z=b.z+cos(b.heading)*.1*b.p.bend;face.y=(b===gran?1.36:1.54)*l;return face};
  function eye(f,b,q,k){const a=turn(b.heading,toward(b,q));f.hy+=max(-1.1,min(1.1,a))*k;f.hx+=max(-.6,min(.5,(tall[kind]+(b.y||0)-q.y)*(kind==='girl'?.9:.75)))*k}

  function tick(dt,run){
    const s=run.stage,t=run.t,me=who(run),f=g.fun(run.who),n=run.v[0]|0,p=gran.p,q=gramps.p;
    called=g.time;rest();plainFace();kind=kindOf(run.who);
    for(const h of heroes)if(g.in(h)){const d=lap(h,run)?1-arms.up(g.body(h)):gap(g.body(h),mark(h,run));near[h]+=((d<.3?1:0)-near[h])*ease(dt,6)}else near[h]=0;
    // Far away from everything: he has been taken along somewhere else.
    if(g.mine()&&gap(me,post)>14){if((away+=dt)>.8){g.end();return}}else away=0;
    g.to(gran,home.gran,1.3);g.to(gramps,s===5&&t>2.1?closer:s===4&&n>1&&t<SEEN+1?toHim:home.gramps,1.4);
    g.glance(gran,s<4?me:gramps,.8);p.laugh=.45+.3*sin(t*2);p.smile=1;
    if(s!==4){q.glasses=n===1?2:0;q.eyes=.5+.35*bump(t%2.7,.2,.5);q.wonder=.4}
    if(s===1)off1(dt,run,me,f,n);else if(s===2)found(dt,run,me,f,n);else if(s===3)back(dt,run,me,f,n);else if(s===5)forehead(dt,run,me,f);else gets(dt,run,me,f,n);
    if(s>3)onKnee(g,gramps,(1-q.search)*(1-q.slap));
    guests(dt,run)
  }
  // He looks for them, now with both hands.
  function blind(t,k=1){const q=gramps.p;q.search=k;q.look+=.5*sin(t*1.4)*k;q.nod=.15;cloud.k=k;cloud.side=0}
  // When they have arrived on the nose of the finder.
  const worn={girl:n=>n===5?2.6:1.7,dog:n=>n===5?1.75:n===3?1.55:1.58,cat:n=>n===5?1.75:n===3?1.55:1.58};
  function off1(dt,run,me,f,n){
    const t=run.t,d=gap(me,mark(run.who,run));blind(run.age);
    if(cue(t,dt,.05))g.emit(run.v[1]?'glint':'go',run.v[1]?placeOf(n):{x:gramps.x,y:1.4,z:gramps.z});if(cue(t,dt,.3))g.emit('voice',from(me,run.who));
    // The girl shades her eyes, Lili has her nose on the ground, a cat goes on tiptoe.
    f.wag=1;f.wide=.5;f.hx=kind==='dog'?.34:.05;f.k=.8;if(kind==='dog'){f.hx+=.08*sin(t*9);f.neck=.2}else if(kind==='girl'){f.laugh=.4*bump(t,0,1)}
    if(kind==='dog'&&t%.9<dt&&t>.4)g.emit('snuff',from(me,run.who));
    // The joke of the forehead waits for him: he may still be on his way out of the car.
    const late=n===1&&gap(gramps,home.gramps)>.5;
    if(g.mine()&&(d<.08&&!late||t>8||d<.35&&t>7))g.next(n===1?5:2,n,run.v[1]||0)
  }
  // On one's own nose, see `turn` in grand-sweets.js. `k` 0…1 how far they have come there.
  const nose={girl:[0,.034,-.020,1],dog:[0,.052,-.085,.92],cat:[0,.040,-.030,.80]};
  function wear(h,k,arc=0){
    const o=nose[kind];specs.k=mix(1,o[3],k);specs.b=h;specs.lb='nose';specs.u=k;specs.arc=arc;specs.turn=k;specs.ox=o[0];specs.oy=o[1];specs.oz=o[2]
  }
  function found(dt,run,me,f,n){
    const t=run.t,L=FIND[kind][n]||3,q=placeOf(n),h=run.who;blind(run.age,.9);
    // From when to when they come up onto his nose.
    const b=worn[kind](n),a=b-(kind==='girl'?.45:.38),on=line(t,a,b),glad=go(t,b+.05,b+.35);
    shown=on;if(n===3)branch.roll=.10*sin(t*24)*hold(t,.55,1.5,.1,.4);
    if(kind==='girl')girlFinds(dt,run,me,f,n,q,a,b);
    else if(kind==='dog')dogFinds(dt,run,me,f,n,q,a);
    else catFinds(dt,run,me,f,n,q,a);
    if(n===5){withBird(dt,run,me,n,t,a)}
    const arc=kind==='girl'?.0:n===3?.02:.22;
    if(on>0){wear(h,smooth(on),arc);glint.k=0;shades[0].k=0}
    // How big everything is all of a sudden!
    if(glad>0){const l=turn(me.heading,-finds(n).yaw)*glad*(1-go(t,L-.45,L-.1));f.hy=mix(f.hy,max(-1.05,min(1.05,l)),glad);f.wide=max(f.wide,.9*glad*(1-go(t,L-.6,L-.3)));f.hz+=.22*glad*sin((t-b)*5);f.hx-=.10*glad;if(kind==='girl')f.laugh=max(f.laugh,.85*go(t,b+.5,b+.8))}
    if(cue(t,dt,b))g.emit('plop',{...from(me),y:from(me).y+.05});if(cue(t,dt,b+.5))g.emit('voice',from(me,h));
    if(t>=L&&g.mine()&&(me.y||0)<.08)g.next(3,n,run.v[1]||0);else if(t>L+2&&g.mine())g.next(3,n,run.v[1]||0)
  }
  function girlFinds(dt,run,me,f,n,q,a,b){
    const t=run.t,down=n>3?hold(t,.0,n===4?1.35:2.0,.4,.45):0,grab=n===5?1.75:.72;
    // There! One hand on her heart, the other one goes there, and up to her own nose.
    f.kneel=down;f.wide=.8*hold(t,0,.8,.1,.3);f.laugh=.35*go(t,.8,1.1);if(n===3)f.squash=.55*hold(t,.1,1.15,.3);
    const low=n>3;from0(-.05,.85,.19);hand.x=q.x;hand.y=n===5?.30:q.y;hand.z=q.z;if(n===5){const p=before(me,.40,-.05,hand);p.y=.34}
    then(local(me,hand,n===5?0:.0),line(t,.12,.58));then([-.085,1.075,.155],line(t,a-.28,b-.12));then([-.06,.86,.2],line(t,b+.12,b+.5));holdOut(f,'r');
    if(n===5){f.offer=hold(t,.2,a,.3,.3);f.squash=.05*sin(t*6)*down}
    from0(.05,.87,.18);if(low)then([.10,.50,.20],down);holdOut(f,'l');
    if(t>=grab&&t<b+.05&&n!==5){const u=line(t,grab,grab+.12);specs.a=q;specs.b=run.who;specs.lb='r';specs.u=u;specs.y=.0}
    if(shown>0){specs.a=run.who;specs.la='r'}
    if(n!==5)eye(f,me,q,1-go(t,grab,a));if(cue(t,dt,grab)&&n!==5)g.emit('take',q);if(n===4&&(cue(t,dt,.35)||cue(t,dt,.6)))g.emit('dig',q);if(n===3&&cue(t,dt,.72))g.emit('shake',q)
  }
  function dogFinds(dt,run,me,f,n,q,a){
    const t=run.t;f.wag=1;
    if(n===2){
      // Up on the edge of the bonnet with both paws, a push with the nose, and hop.
      const w=hold(t,.05,1.9,.35,.4);f.rear=.8*w;f.hands=w;f.hh=g.car.bonnet(-.42,2.0)-.0;f.hd=.42;const aim=hold(t,.55,1.22,.25,.12);if(aim>.02)g.touch('dog','aim',q,'',aim,0,.02,0);f.hx-=.5*bump(t,1.15,1.6)
    }else if(n===3){
      // Two paws on the trunk, and the whole twig trembles.
      const w=hold(t,.05,1.75,.3,.4);f.rear=.9*w;f.hands=w;f.hh=.66+.03*sin(t*22)*hold(t,.5,1.15,.1);f.hd=.40;f.hx=-.55*w;f.mouth=.4*w;if(cue(t,dt,.55)||cue(t,dt,.95))g.emit('shake',q);if(cue(t,dt,.6))g.emit('yip',from(me))
    }else if(n===4){
      const w=hold(t,.0,1.12,.3,.14);f.bow=.55*w;if(w>.02)g.touch('dog','aim',q,'',w,.03*sin(t*11),-.01,.02*sin(t*9));f.hx-=.7*bump(t,1.05,1.6);if(cue(t,dt,.25)||cue(t,dt,.55)||cue(t,dt,.85))g.emit('dig',q);if(cue(t,dt,.15))g.emit('snuff',from(me));
      if(cue(t,dt,2.05))g.emit('sneeze',from(me));f.hx+=.4*bump(t,1.95,2.3);f.squash=-.15*bump(t,1.98,2.3)
    }
    if(shown>0&&n!==5){specs.a=q;specs.la=''}
    const ok=go(t,a+.6,a+.9);f.sit=ok;f.mouth=max(f.mouth,.4*ok);f.tongue=.5*ok
  }
  function catFinds(dt,run,me,f,n,q,a){
    const t=run.t;f.wag=.8;
    if(n===2||n===3){
      f.sit=go(t,.85,1.0)*(1-go(t,FIND.cat[n]-.95,FIND.cat[n]-.8));if(cue(t,dt,.38)||cue(t,dt,FIND.cat[n]-.75))g.emit('hop',from(me));if(n===3&&cue(t,dt,.80))g.emit('shake',q);
      const pat=hold(t,.85,a,.12,.1)*(.5+.5*sin(t*17));if(pat>.02)g.touch(run.who,'paw',q,'',pat,0,.03,0)
    }else if(n===4){
      // Flat on the ground, the bottom wiggles, and a leap.
      f.bow=.7*hold(t,.0,.72,.25,.12);f.rub=.35*sin(t*16)*hold(t,.2,.7,.1);f.wide=.8;const w=hold(t,.72,1.2,.12,.1);if(w>.02)g.touch(run.who,'aim',q,'',w,0,.02,0);if(cue(t,dt,.78))g.emit('dig',q)
    }
    if(shown>0&&n!==5){specs.a=q;specs.la=''}if(n!==5&&t<a)eye(f,me,q,.8)
  }
  // The pigeon and whoever has come for the glasses.
  function withBird(dt,run,me,n,t,a){
    const f=g.fun(run.who),q=at0[5],k=go(t,0,.45),girl=kind==='girl',fly=girl?a+.15:a-.08,u=max(0,t-fly);
    bird.x=mix(bird.x,q.x,k);bird.z=mix(bird.z,q.z,k);bird.yaw+=turn(bird.yaw,toward(q,me))*k;bird.nod*=1-k;
    // Once more he looks at the visitor through both glasses.
    bird.look=.45*bump(t,.55,1.0)-.45*bump(t,1.0,1.4)*(girl?1:0);bird.pitch=-.12;bird.k=1;
    const give=girl?hold(t,1.35,1.95,.25,.2):0;bird.dip=.62*give;if(girl){bird.x+=(me.x-q.x)*.16*give;bird.z+=(me.z-q.z)*.16*give}
    const off0=girl?t>=1.72:t>=a-.02;bird.wears=off0?0:1;
    if(u>0){
      const v=min(1,u/1.7);bird.fold=1-go(u,0,.12);bird.flap=1;bird.beat=u*52;bird.pitch=-.5*bump(u,0,.8);const side=toward(me,q);bird.x+=sin(side+.5*v)*3.4*v*v+.1*u;bird.z+=cos(side+.5*v)*3.4*v*v;bird.y=floorY+2.9*v*(.4+.6*v);bird.yaw=side+.5*v;bird.k=1-go(u,1.35,1.7)
    }
    const s=shades[1];s.k=max(0,1-u*1.6);s.x=bird.x;s.z=bird.z;s.y=floorY;s.r=.17;specs.k=bird.wears?0:1;glint.k=0;
    if(girl){if(off0){specs.a=run.who;specs.la='r';specs.y=.03}eye(f,me,beak,1-go(t,1.9,2.1));if(cue(t,dt,1.0)||cue(t,dt,1.7))g.emit('coo',{x:q.x,y:.3,z:q.z});if(cue(t,dt,1.72))g.emit('take',from(me))}
    else{
      if(off0){beak.y=.36;specs.a=beak;specs.la=''}f.neck=.35*hold(t,.35,1.1,.3,.1);f.hx+=kind==='dog'?.42*hold(t,.2,1.05,.3,.1):.10;f.wide=.7*hold(t,.3,1.3,.2);f.sit=kind==='cat'?0:go(t,2.2,2.5);
      if(kind==='dog'){f.bow=.45*hold(t,.25,1.05,.3,.1);f.squash=-.2*bump(t,.95,1.3);f.mouth=.9*bump(t,1.1,1.45)}else{f.bow=.5*hold(t,.1,1.0,.3,.1);f.puff=.5*bump(t,1.1,1.8)}
      if(cue(t,dt,.6))g.emit('coo',{x:q.x,y:.3,z:q.z});if(cue(t,dt,1.12))g.emit('voice',from(me,run.who))
    }
    if(cue(t,dt,fly))g.emit('wings',{x:q.x,y:.3,z:q.z})
  }
  // Back to him, and everybody on the way sees how well they suit him.
  function back(dt,run,me,f,n){
    const t=run.t;blind(run.age,1);wear(run.who,1);specs.a=run.who;specs.la='nose';lostDrawn();
    f.wag=1;f.hx=-.12;f.wide=.2;f.hz=.07*sin(t*9);if(kind==='girl'){f.laugh=.7;f.k=.75}else if(kind==='dog'){f.mouth=.45;f.tongue=.5}
    const d=gap(me,mark(run.who,run));if(g.mine()&&(d<.07||t>8||d<.35&&t>6))g.next(4,n,run.v[1]||0)
  }
  const lostDrawn=()=>{shades[0].k=0;shades[1].k=0;bird.k=0;glint.k=0;if(!grown)branch.k=0};

  // ---- 5. On his own forehead. Everybody sees them.
  function forehead(dt,run,me,f){
    const t=run.t,q=gramps.p,p=gran.p,down=hold(t,2.25,POINT+.3,.45,.3),push=hold(t,2.6,POINT-.12,.35,.2),point=hold(t,.15,2.45,.3,.3),
      // The glasses go down with the hand that touches them, from the forehead onto the nose.
      slip=go(t,3.12,3.5),fy=mix(.088,.004,slip),fz=mix(.022,.050,slip);q.slip=slip;
    cloud.k=1-go(t,.2,.6);
    // Where? Up? Behind him? Not there either.
    q.look=.95*hold(t,.55,1.05,.18)-1.05*hold(t,1.15,1.75,.2);q.nod=-.45*hold(t,1.75,2.35,.2);q.eyes=1.25-.5*go(t,2.3,2.6);q.wonder=.9;if(t>2.2)g.glance(gramps,me,1);
    q.search=.8*hold(t,0,.5,.1,.3);if(t>.5&&t<2.4)g.hand(gramps,'l',.30,1.00,.22,hold(t,.5,2.3,.3)),g.hand(gramps,'r',-.30,1.00,.22,hold(t,.5,2.3,.3)),g.palm(gramps,'l',.1,.9,.4),g.palm(gramps,'r',-.1,.9,.4);
    q.bend=down;q.nod=max(q.nod,.35*down);q.crouch=kind==='girl'?.40*down:kind==='dog'?.62*down:down;
    // She has known it for a long time, and can hardly stand for laughter.
    p.laugh=.75;p.bend=.12*(1+.4*sin(t*7));if(point>.02){const a=faceOf(gramps);hand.x=mix(gran.x,a.x,.55);hand.z=mix(gran.z,a.z,.55);hand.y=1.50;g.touch('gran','l',hand,'',point);p.grip.l=1;p.point=point}
    if(kind==='girl'){
      f.laugh=.55+.3*sin(t*3);f.squash=.25*abs(sin(t*6))*point;const a=faceOf(gramps);hand.x=a.x;hand.z=a.z;hand.y=1.62-.33*q.bend-.05;
      from0(-.05,.90,.18);then(local(me,hand),line(t,.1,.45)*(1-line(t,2.1,2.45))*.72);
      if(push>.02)g.touch('girl','right','gramps','face',push,-.012,fy,fz+.012);else holdOut(f,'r');from0(.05,.93,.17);holdOut(f,'l');eye(f,me,a,.8)
    }else{
      f.sit=1-go(t,2.5,2.8);f.wag=1;f.mouth=.4;const a=faceOf(gramps);eye(f,me,a,1-push);
      if(kind==='dog'){f.squash=.2*abs(sin(t*7))*point;f.tongue=.4*(1-go(t,2.5,2.7));f.rear=.8*push;if(push>.02){f.hands=push;f.hh=.62;f.hd=.36;g.touch('dog','aim','gramps','face',push,0,fy,fz)}if(cue(t,dt,.25)||cue(t,dt,1.3))g.emit('yip',from(me))}
      else{f.mouth=.5*bump(t,.2,.7);f.paw=.6*point*(.5+.5*sin(t*5));f.px=.02;f.py=.34;f.pz=.24;if(push>.02){f.sit=.1;f.rear=.9*push;g.touch(run.who,'paw','gramps','face',push,0,fy,fz+.01)}if(cue(t,dt,.25)||cue(t,dt,1.5))g.emit('mew',from(me,run.who))}
    }
    if(cue(t,dt,.15))g.emit('laugh',{x:gran.x,y:1.3,z:gran.z});if(cue(t,dt,.5)&&kind==='girl')g.emit('giggle',from(me,run.who));if(cue(t,dt,1.2))g.emit('go',{x:gramps.x,y:1.4,z:gramps.z});
    // Plop: down they come onto his nose.
    if(t>POINT-.55){q.glasses=3;q.slip=0;q.eyes=1.6}if(cue(t,dt,POINT-.55))g.emit('plop',{x:gramps.x,y:1.2,z:gramps.z});
    if(t>=POINT&&g.mine())g.next(4,1,run.v[1]||0)
  }

  // ---- 4. He feels something soft, and something hard. And then he sees.
  function gets(dt,run,me,f,n){
    // From his own forehead they have come down already.
    const t=run.t+(n===1?SEEN:0),q=gramps.p,p=gran.p,t0=t-SEEN,inside=t0>=0&&t0<2.35,after=t-SEEN-2.35,two=(run.v[1]||0)>1;
    lostDrawn();specs.k=0;const low=1-(kind==='girl'?1:.55)*go(after,.9,1.5);
    q.bend=(kind==='girl'?.62:1)*(after>0?low:go(t,0,.4));q.crouch=(kind==='girl'?.05:kind==='dog'?.45:.95)*(after>0?low:go(t,0,.5));
    g.glance(gramps,me,1);q.nod=.1;
    if(t0<0){
      // First her hair. «А это кто?» Then the frame.
      const feel=hold(t,.1,.74,.25,.2),take=go(t,.62,.84),up=go(t,1.10,1.4),has=t>=1.02;q.eyes=.45;q.wonder=.8*feel;
      if(feel>.02&&t<.64)g.touch('gramps','r',run.who,'crown',feel,.03*sin(t*9),.02,.03);else if(up>.02)g.touch('gramps','r','gramps','face',1,-.115,mix(-.10,.012,go(t,1.3,1.7)),mix(.20,.050,go(t,1.3,1.7)));else if(take>.02)g.touch('gramps','r',run.who,'nose',take,kind==='girl'?-.09:-.07,.05,.02);
      // By the hinge he takes them, level, and up to his own nose.
      q.fit=t>.6?1:0;
      if(!has){wear(run.who,1);specs.a=run.who;specs.la='nose';q.glasses=0}else{q.glasses=4;q.grip.r=.6}
      f.hx=-.22;f.hz=.10*sin(t*4);f.wag=1;f.sit=1;if(kind==='girl'){f.sit=0;f.laugh=.6;f.shut=.7*feel;f.squash=-.15*feel}else{f.shut=.8*feel;f.mouth=.3}
      if(cue(t,dt,.3))g.emit('lost',{x:gramps.x,y:1.4,z:gramps.z});if(cue(t,dt,1.02))g.emit('take',from(me));p.laugh=.6;return
    }
    // Through his eyes: a pink spot, a grey spot, and then: you!
    q.glasses=3;q.swift=1;q.fit=q.slip=0;
    if(inside&&takes()){film.inside=true;film.frame=t0<.45?-1:line(t0,.45,1.0);film.blur=1-go(t0,.95,1.3)}
    if(cue(t0,dt,.05)&&n!==1)g.emit('take',{x:gramps.x,y:1.4,z:gramps.z});if(cue(t0,dt,.95))g.emit('sharp',{x:gramps.x,y:1.4,z:gramps.z});if(cue(t0,dt,1.45))g.emit('voice',from(me,run.who));
    const see=go(t0,1.2,1.5),wave=hold(t0,1.35,2.4,.2);
    // Into his eyes as long as he looks through them, and later half to him and half to the lens.
    f.hy+=max(-1.1,min(1.1,turn(me.heading,toward(me,gramps))))*mix(1,.55,go(after,.2,.8));
    f.wag=1;f.wide=.35*see*(1-go(after,0,.4));f.hz=.16*sin(t0*3.2);
    if(kind==='girl'){f.laugh=.35+.6*see;f.hx=-.26*(after>0?low:1);const c=sin(t*11);from0(-.05,.90,.18);then([-.19,1.10+.012*abs(c),.12],max(wave,0));spinWave(c,wave);holdOut(f,'r');f.flat=.8*wave;from0(.05,.90,.18);holdOut(f,'l');if(after>.3)f.squash=.3*abs(sin(t*7))*hold(after,.3,2.6,.3)}
    else{f.sit=1;f.hx=-.30*(after>0?.6+.4*low:1);f.mouth=.5;if(kind==='dog'){f.tongue=.6;f.squash=.12*abs(sin(t*6))*see}else{f.shut=.9*hold(t0,1.5,2.1,.2);f.neck=.3;f.mouth=.3*bump(t0,1.3,1.8)}}
    if(!(after>0)){q.eyes=1.6;p.laugh=.7;return}
    // «О-о-о! Так это же ты!»
    const oh=hold(after,0,.8,.05,.2),ha=hold(after,.75,END-SEEN-2.6,.2,.4);q.eyes=1+.9*oh;q.wonder=oh;q.laugh=ha;q.talk=.8*oh;q.look*=mix(1,.35,go(after,.3,.9));p.laugh=max(.6,ha);p.bend=.10*ha*(1+.5*sin(t*6));
    if(cue(after,dt,.03))g.emit('who',{x:gramps.x,y:1.4,z:gramps.z});if(cue(after,dt,.95)){g.emit('ho',{x:gramps.x,y:1.4,z:gramps.z});g.emit('laugh',{x:gran.x,y:1.3,z:gran.z})}
    if(two){
      // The other ending: and where is his book? And his key? And his … He looks at her and winks.
      const pat=hold(after,1.35,2.6,.2);q.search=pat;q.laugh*=1-pat;q.wonder=max(q.wonder,pat);q.look=mix(q.look,.5*sin(t*3),pat);q.wink=hold(after,2.95,3.35,.08);if(cue(after,dt,1.5)||cue(after,dt,1.9)||cue(after,dt,2.3))g.emit('pat',{x:gramps.x,y:1,z:gramps.z});if(cue(after,dt,2.8))g.emit('ho',{x:gramps.x,y:1.4,z:gramps.z})
    }else{q.slap=hold(after,1.15,2.7,.25,.3);for(const c of [1.45,1.98,2.5])if(cue(after,dt,c))g.emit('slap',{x:gramps.x,y:.6,z:gramps.z})}
    // Thank you, my eyes.
    const pet=hold(after,3.0,END,.35);if(pet>.02&&after<END-SEEN-2.45){g.touch('gramps','r',run.who,'crown',pet,.04*sin(t*7),.02,-.01);q.bend=max(q.bend,(kind==='girl'?.35:1)*pet);q.crouch=max(q.crouch,kind==='girl'?0:kind==='dog'?.4*pet:.9*pet);f.shut=.85*pet;f.squash=-.10*pet}
    if(cue(after,dt,3.2))g.emit('love',{x:me.x,y:kind==='girl'?1.4:.75,z:me.z});if(after>.5)done[run.who]=true;
    if(t>=END&&g.mine()){g.share(0,0,seq+1);g.end()}
  }
  function spinWave(c,k){if(k>.3)then([-.19+.05*c,1.11,.12],1)}
  function guests(dt,run){
    const t=run.age;for(const h of heroes){
      if(!g.in(h)||h===run.who||!(near[h]>.03))continue;const f=g.fun(h),b=g.body(h),s=run.stage;if(lap(h,run)){if(arms.hold(h,dt,s===5&&run.t<2.6?'r':''))f.hy=max(-.9,min(.9,turn(b.heading,toward(b,gramps))))*.8;continue}f.k=min(1,near[h]*1.4);const q=s<4&&s!==2?gramps:g.body(run.who);f.hy=max(-1,min(1,turn(b.heading,toward(b,q))))*.8;
      if(h==='girl'){const c=.5+.5*sin(t*13);f.laugh=.85;f.right=f.left=.95;f.rx=-.03-.07*c;f.lx=.03+.07*c;f.ry=f.ly=.86;f.rz=f.lz=.25;continue}
      f.sit=1;f.wag=1;f.hx=-.12;f.hz=.14*sin(t*1.6);if(h==='dog'){f.mouth=.35;f.tongue=.45}else f.shut=.5
    }
  }

  // ---- The thumb
  const moreAt={id:'grand-more',label:'',icon:'grand-glasses',at:gramps,hop:1,tap:()=>poke()};
  function poke(told){const run=g.run;if(!run)return;const b=who(run);g.emit(run.stage>3?'ho':'voice',run.stage>3?{x:gramps.x,y:1.4,z:gramps.z}:from(b,run.who));if(!told)g.tell(1)}
  const names={girl:'glasses',dog:'scent',cat:'spy'},label={girl:'Найти очки!',dog:'Искать!',cat:'Искать!'},pic=n=>n===1?'grand-forehead':'grand-glasses';
  const shot={id:'grand-look',x:0,z:0,yaw:0,far:0,y:0,high:0,free:false,soft:true,own:true},eyes={id:'grand-eyes',x:0,z:0,yaw:0,far:.4,y:0,high:0,free:false,soft:false,own:true};
  const there={x:0,y:0,z:0},list=[],takes=()=>g.in(g.me());
  const api={id:'glasses',most:60,range:6,items,shades,cloud,glint,bird,film,takes,watch,
    // A finger on him, on the cloud over his head or on the glasses themselves: that is what it is about.
    of:()=>lost?'gramps':'',signs(){signs.length=0;if(lost&&!g.run){if(busy){brow.x=gramps.x;brow.y=1.95;brow.z=gramps.z;signs.push(brow)}if(lost>1){const q=there0();spy.x=q.x;spy.y=q.y;spy.z=q.z;signs.push(spy)}}return signs},
    // No cat shall sit on them: while two may be up on the bonnet they lie somewhere else.
    pause(){const a=g.run&&g.run.a.id;if(lost===2&&(a==='bonnet'||a==='candy'&&g.live('red'))&&g.first())g.share(pickPlace(),0,seq+1)},
    // While they play something else the glasses lie where they are now, and the pigeon goes on with its walk.
    asleep(){rest()},lost:()=>lost,what:()=>what,placed,life,begin,staged,tick,move,poke,talk(){poke(true)},
    offers(h){
      if(!lost)return [];const k=kindOf(h),fresh=!done[h],o=(n,more)=>Object.assign({id:names[k]+(n||''),v:[lost,n+2*(seq&1)],bias:fresh?-3.2:1.0,hop:fresh?1:0},more);list.length=0;
      list.push(o(0,lost===1?{label:'Да вот же они!',icon:'grand-forehead'}:{label:label[k],icon:'grand-lost'}));
      // Whoever has seen them glitter goes there by himself.
      if(lost>1)list.push(o(1,{label:'Очки!',icon:'grand-glasses',at:there0(),range:2.3,bias:-3.4,hop:1}));return list
    },
    lies(){pile.length=0;if(lost===5&&bird.k>.5&&bird.y<.1){heap.x=bird.x;heap.z=bird.z;pile.push(heap)}return pile},
    joins:(h,run)=>run.stage>3?null:{label:'И я!',icon:'grand-glasses'},
    // Lili has the scent of them, a cat has seen them from above: their way leads right there. The girl asks him first.
    wish:h=>!lost||done[h]&&lost===0?null:{icon:lost===1?'grand-forehead':'grand-lost',rank:done[h]?2:1,at:h!=='girl'&&lost>1?there0():post,say:'Дедушка потерял очки!'},
    prompt(run){const s=run.stage,n=run.v[0]|0;moreAt.label=s===1?'Где же?':s===2?'Вот они!':s===3?'Бегу!':s===5?'На лбу!':'Ха-ха!';moreAt.icon=s===5?'grand-forehead':s===4?'grand-gramps':'grand-glasses';return moreAt},
    view(run,aspect){
      const s=run.stage,b=who(run),tallScreen=aspect<1,wide=tallScreen?1.25:1,n=run.v[0]|0,low=kind==='girl'?1:kind==='dog'?.62:.5,t=run.t;
      if(s===4&&film.inside){
        // From his eyes down to whoever stands there.
        const o=frameOf(aspect),wide1=(tallScreen?.6745:.5543)*aspect,q=sights[kind],D=q[tallScreen?1:0],far=.42;before(b,q[4],0,sight);
        const d=gap(gramps,sight)||1,x=(sight.x-gramps.x)/d,z=(sight.z-gramps.z)/d,start=d-D;
        // One looks through the middle of the right glass, not at the bridge of the nose.
        const yaw=atan2(x,-z)-Math.atan(2*(o.gx-(tallScreen?.07:.01))*wide1),high=q[2],hy=q[3]-2*o.gy*wide1*D;
        eyes.yaw=yaw;eyes.x=gramps.x+x*start+sin(yaw)*far;eyes.z=gramps.z+z*start-cos(yaw)*far;eyes.far=far/(tallScreen?1.38:1);eyes.high=high;eyes.y=high-(high-hy)*(far+.9)/D;return eyes
      }
      shot.soft=!(s===4&&t+(n===1?SEEN:0)>SEEN+2.2);shot.id=s===2?'grand-find':s===4&&!shot.soft?'grand-got':'grand-look';
      if(s===1||s===3){
        // Behind him on the way there, and before him on the way back.
        const q=mark(run.who,run),d=gap(b,q),h=d>.5?toward(b,q):b.heading,fwd=s===1?1:-1,k=s===1?go(d,.4,1.6):go(d,.8,2.4);
        const yaw=s===1?PI-h-.4:-h-.45,end=-PI/2-.12,mixed=yaw+turn(yaw,s===1&&n>1?finds(n).yaw:end)*(1-k);
        shot.x=b.x+sin(h)*.3*fwd*k;shot.z=b.z+cos(h)*.3*fwd*k;shot.yaw=mixed;shot.far=(kind==='girl'?2.5:2.1)*wide;shot.y=mix(.55,.95,low);shot.high=mix(1.05,1.45,low);return shot
      }
      if(s===2){const v=finds(n),q=placeOf(n),k=n===2?0:.45;shot.x=mix(n===2?nose2.x:b.x,q.x,k);shot.z=mix(n===2?nose2.z:b.z,q.z,k);shot.yaw=v.yaw;shot.far=v.far*wide*(kind==='girl'?1.12:1);shot.y=v.y===undefined?mix(.24,.52,low):v.y;shot.high=v.high===undefined?mix(.75,1.1,low):v.high;if(n===3&&kind!=='girl'){shot.y=kind==='cat'?1.22:.95;shot.far*=1.12}return shot}
      shot.x=C.x;shot.z=C.z;shot.yaw=-PI/2-.02;shot.far=(kind==='girl'?1.36:1.34)*wide;shot.y=kind==='girl'?1.12:.90;shot.high=kind==='girl'?1.22:1.04;
      // First his forehead with the glasses on it has to be seen, then he comes down to a small one.
      if(s===4&&kind!=='girl'){const k=go(t+(n===1?SEEN:0),SEEN+2.6,SEEN+3.4);shot.y+=.07*k;shot.high+=.05*k;shot.far+=.10*k*wide}
      if((s===5||s===4&&n>1)&&kind!=='girl'){const k=1-(s===5?go(t,2.1,2.9):go(t,.1,.8));shot.y+=.30*k;shot.high+=.18*k;shot.far+=.34*k*wide}return shot
    },
    stop(run,ok){
      if(ok){done[run.who]=true;lost=0;gramps.wears=1;next=g.time+40}
      // He has them already, only the film has been left early: then they are found all the same.
      else if(run.stage===4&&run.t>SEEN&&run.who===g.me())g.share(0,0,seq+1);
      if(done[run.who])g.mark(min(2,heroes.indexOf(run.who)));plainFace();rest()
    }};
  // How far from the face of each hero his eyes are, on a wide page and on a tall one, how high, how high that face is, and
  // how far ahead of the middle of the body.
  const sight={x:0,z:0},sights={girl:[.60,.70,1.47,1.17,.03],dog:[.57,.63,.98,.605,.24],cat:[.50,.62,.86,.415,.16]};
  const signs=[],brow={x:0,y:0,z:0,r:44,n:0},spy={x:0,y:0,z:0,r:44,n:1};
  const pile=[],heap={x:0,z:0,r:.2},there0=()=>{const q=there;if(lost===5){q.x=at0[5].x;q.z=at0[5].z;q.y=.3;return q}return placeOf(lost)};
  // The lens at each place: from where one sees both the glasses and the face.
  const nose2=spot(-.50,2.42),looks=[null,null,{yaw:-PI/2-.95,far:1.55,y:.98,high:1.26},{yaw:-1.15,far:1.75,y:1.18,high:1.30},{yaw:-1.05,far:1.35},{yaw:-1.05,far:1.45,high:.95}],finds=n=>looks[n]||looks[4];
  rest();return api
}
