import {turn} from '../navigation.js';
import {prepareJump} from '../leap.js';
import {props,front} from './layout.js';

// The girl has a voice and two hands. The round voice button is «Ко мне!»: Lili comes racing
// from wherever she is, brakes with all four paws, sits down in front of her and looks up.
// Then the yellow button has one thing at a time: «Дай лапу!», «Кружись!», «Жди», and the
// arrow is «Ап!»: over the girl's arm, over the log, up on a bench. Now and then Lili does it
// a little wrong. No lesson and no order: anything may be pressed at any moment, the stick is
// always free, and whoever walks away simply takes her Lili along.
//
// Lili of the game does all this in the second script (`walk.aide`), the touching is told by
// the films of films-girl.js. A Lili with a player of her own only gets a picture: over her
// head, on the ground and on her yellow button. What she makes of it is her own affair.
const {PI,sin,cos,abs,min,max,hypot,atan2}=Math;
const gap=(a,b)=>hypot(a.x-b.x,a.z-b.z);
const run=3.7,near=1.7;
// What goes over the network: call, a sign for a live Lili, her answer, how Lili sits or creeps.
const CALL=1,ASK=2,YES=3,POSE=4;
const signs=['','paw','spin','up'];
const words={paw:'Дай лапу!',spin:'Кружись!',stay:'Жди!',come:'Ко мне!'},dogWords={paw:'Дать лапу',spin:'Кружиться',up:'Прыгнуть'};
// The number of the girl's gesture, see `sign` in films-girl.js.
const gesture={call:0,paw:1,spin:2,stay:3,up:4,there:5,left:6};
const seats=props.concat(front.props).filter(p=>p.kind==='bench'||p.kind==='log'||p.kind==='stump');

export function girlPlay({walk,nav,random=Math.random,keep,emit=()=>{},tell=()=>{},taken=()=>false}){
  const {girl,dog}=walk;
  // `scene`: what my Lili is doing for me. `cmd`: what I have said and she has not begun yet.
  let scene='',cmd='',later=0,time=0,still=0,offered='',offeredAt=0,offeredTo=-9,called=false,came=0,said=0,shot=null,shots=0,waits=0,since=0,sneaky=false;
  // Of a live Lili: how she sits there, and until when I expect her.
  let pose=0,poseAt=-9,told=0,toldAt=-9,expects=-9;
  // On the screen of a live Lili: the girl has called, the girl would like something.
  let heard=-99,wanted='',wantedAt=-9;
  const kid=()=>walk.who==='girl',led=()=>walk.alone(dog),film=(...v)=>!!walk.antics&&walk.antics.film(...v),acting=h=>walk.antics?walk.antics.acting(h):'';
  const calm=()=>kid()&&!walk.busy()&&!taken(girl)&&!walk.over&&!girl.perch&&!(walk.car&&walk.car.riding());
  // Something of hers that is more important than a trick.
  const chores=()=>!!(walk.toy||walk.fetched||walk.bowl||walk.pouring||walk.treasure);

  // ---- A little wrong now and then, and never the same twice running
  const bags={},last={};
  function deal(name,cards){
    let bag=bags[name];
    if(!bag||!bag.length){
      bag=bags[name]=cards.slice();
      for(let i=bag.length-1;i>0;i--){const j=Math.floor(random()*(i+1)),q=bag[i];bag[i]=bag[j];bag[j]=q}
      // The first time in a walk she knows exactly what is meant.
      if(last[name]===undefined){const i=bag.indexOf(cards[0]),q=bag[bag.length-1];bag[bag.length-1]=bag[i];bag[i]=q}
    }
    let i=bag.length-1;while(i>0&&bag[i]===last[name])i--;
    if(bag[i]===last[name]){const more=cards.filter(c=>c!==last[name]);bag.push(more[Math.floor(random()*more.length)]||bag[i]);i=bag.length-1}
    return last[name]=bag.splice(i,1)[0]
  }

  // ---- Quiet poses of Lili, in the words of `plain` in antics.js
  const prick={wide:.9,neck:.45,hx:-.1},brakes={skid:1,wide:.9,mouth:.45,hx:-.12,neck:.1},eager={sit:1,hx:-.36,wag:1,mouth:.45,tongue:.4,wide:.45},proud={sit:1,hx:-.2,wag:1,mouth:.5,tongue:.35,neck:.3,puff:.3,hy:0};
  const waiting={sit:1,hx:-.3,hy:0,hz:0,wag:.4,wide:.6,neck:.2,mouth:0,droop:.2},creeping={low:1,hx:-.04,neck:.28,wide:.5,droop:.5,wag:0},innocent={sit:1,hy:0,hx:-.42,wide:.5,shut:0,wag:.15,neck:.1,droop:.3};
  const shown=[null,waiting,creeping,innocent];
  // The others see her sit or creep as well. The same number again and again: a message may be lost.
  function wear(k,n){k.mime(dog,shown[n]);if(told!==n||time-toldAt>1.5){told=n;toldAt=time;tell(POSE,n)}}
  // She can hardly keep still: she shivers, shifts from paw to paw, half gets up and sits again.
  function fidget(p,t,far){
    const itch=min(1,t/7),up=max(0,sin(t*2.3))**6*itch;
    p.sit=1-.32*up;p.hz=.16*sin(t*1.3)*(1-itch*.4)+.03*sin(t*31)*itch;p.hx=-.3-.08*sin(t*.9);p.neck=.2+.25*up;p.wag=.35+.5*max(0,sin(t*.8));p.mouth=.3*up;p.droop=.2+.3*itch*max(0,-sin(t*.7));p.wide=.55+.25*(far>4?1:0)
  }

  // ---- Where she sits down: in front of the girl, on the side she comes from
  function place(r=.8){
    const a=atan2(dog.x-girl.x,dog.z-girl.z);
    for(let i=0;i<14;i++){const k=a+(i%2?1:-1)*Math.ceil(i/2)*PI/7,q={x:girl.x+sin(k)*r,z:girl.z+cos(k)*r};if(nav.valid(q.x,q.z,.25))return q}
    return {x:dog.x,z:dog.z}
  }
  // A lens for a scene. Of several bearings it takes the one with most room and least of a
  // swing; the first ones look best. `yaw` as the stage wants it: it hangs at (−sin yaw, cos yaw).
  function frame(at,bearings,{far,y,high,lasts=5,side=true}){
    const c=walk.lens;if(!c||!kid())return;
    const was=atan2(c.x-girl.x,c.z-girl.z);let best=-9,k=was;
    bearings.forEach((q,i)=>{
      const x=sin(q),z=cos(q),before=(p,r,t0)=>{const dx=p.x-at.x,dz=p.z-at.z,t=dx*x+dz*z;return t>t0&&t<far+.5&&abs(dx*z-dz*x)<r+.3};
      // Neither a trunk nor a neighbour may stand before the lens.
      const posts=(nav.rounds.some(p=>p.h>.4&&before(p,p.r,.2))?1.2:0)+(walk.guests&&walk.guests.everyone.some(p=>before(p,.2,.8)||p.master&&before(p.master,.3,.6))?1.6:0);
      const room=min(far+.3,nav.cameraSpace(at,x,z,far,high))-posts-.4*abs(turn(was,q))-.12*i;if(room>best){best=room;k=q}
    });
    shot={id:'girl'+shots++,x:at.x,z:at.z,yaw:-k,far,y,high,free:false,soft:true,side,lasts,at:time,gx:girl.x,gz:girl.z}
  }
  // The two of them. `side`: from beside, with both faces; otherwise over the girl's shoulder
  // towards the one who comes running or who waits over there.
  function look(side,lasts=side?9:3){
    const a=atan2(dog.x-girl.x,dog.z-girl.z),d=gap(dog,girl),m=side?min(3,d)*.5:.5,at={x:girl.x+sin(a)*m,z:girl.z+cos(a)*m};
    if(side)frame(at,[a+1.42,a-1.42,a+1.1,a-1.1],{far:max(1.9,min(3.2,1.15+.8*d)),y:.52,high:.98,lasts});
    else{
      // The further away she is the more exactly behind the girl, or she would be out of the picture.
      const q=max(.24,min(.62,.1+.9/d)),b=a+PI;frame(at,[b-q,b+q,b-q-.3,b+q+.3],{far:2.75,y:.62,high:1.22,lasts,side:false})
    }
  }

  // ---- What Lili does, step by step. `k` are the steps of friends.js.
  // She gives everything up for this: a ball, water, another scene of the girl.
  const leave=()=>!kid()||chores()||walk.busy()||walk.over;
  const strides=dt=>{if((since-=dt)<0&&dog.pace>2){since=.235;emit('tread',{x:dog.x,z:dog.z})}};
  function* come(k,happy){
    scene='come';
    const from=gap(dog,girl),leap=happy||from>6&&came>0&&random()<.34;came++;
    dog.goal=null;k.mime(dog,prick);if(from>2.6)look(false);
    yield* k.wait(from<1.4?.08:.2,(u,dt)=>k.face(dog,girl,dt,18));
    if(from>2.4)emit('yip',{x:dog.x,z:dog.z});
    k.mime(dog,null);
    const stop=leap?.86:.8,brake=leap?0:.62;let slow=0;
    for(let t=0;t<12;){
      const dt=yield;t+=dt;if(leave())return;
      // She may be on her way herself: then Lili runs along at her side.
      if(girl.pace>.5&&(slow+=dt)>.5&&gap(dog,girl)<1.5)return;
      const q=place(stop),d=gap(dog,girl);strides(dt);
      if(leap&&d<4.6&&calm()&&girl.pace<.2)k.mime(girl,open);
      if(d<=stop+brake+.02||d<1.05)break;
      if(d<2.8&&nav.clear(dog,q))k.step(dog,q.x-dog.x,q.z-dog.z,run,dt);else if(k.go(dog,q,run,dt,.1))break
    }
    if(leap&&gap(dog,girl)<1.35&&girl.pace<.3){k.mime(girl,null);yield* ready(k);if(film('snug','dog','girl',1)){yield* settle(k);yield* before(k);return}}
    // All four brakes: the seat goes down, the forelegs are stiff, and she slides on.
    let v=min(run,dog.pace);
    if(v>1.6&&gap(dog,girl)>1.02){
      k.mime(dog,brakes);emit('skid',{x:dog.x,z:dog.z,heading:dog.heading});
      for(let t=0;t<.6&&v>.12;){
        const dt=yield;t+=dt;v=max(0,v-(v*4.6+1.5)*dt);const d=gap(dog,girl);if(d<.68)break;
        k.face(dog,girl,dt,9);const h=atan2(girl.x-dog.x,girl.z-dog.z);nav.move(dog,sin(h)*v*dt,cos(h)*v*dt,dog.radius);dog.moved=true;dog.pace=0;dog.speed=0
      }
    }
    if(calm()&&girl.pace<.2)look(true);
    yield* before(k)
  }
  // After a film the two stand where they stood before it.
  function* settle(k){yield* k.wait(.05)}
  // She sits in front of the girl and waits for what comes next.
  function* before(k){
    scene='front';let bored=0,off=false;
    for(let t=0;;){
      const dt=yield;t+=dt;const d=gap(dog,girl);
      if(leave()||girl.pace>.5&&d>1.5||girl.pace>1.2)return;
      if(cmd){const c=cmd;cmd='';yield* act(k,c);
        // The longer ones end with a wait of their own.
        if(leave()||c!=='paw'&&c!=='spin')return;
        t=0;scene='front';continue}
      // Nothing happens? She has better things to do.
      if(t>12)return;
      if(off=d>(off?.9:1.02)||d<(off?.6:.5)){k.go(dog,place(.8),1.9,dt,.05);k.mime(dog,null);continue}
      dog.goal=null;k.rest(dog,dt);k.face(dog,girl,dt,10);k.mime(dog,eager);
      if(t>7&&!bored){bored=1;emit('ask',{x:dog.x,z:dog.z})}
    }
  }
  // Her own gesture before it fades out first, in a moment.
  function* ready(k){if(acting('girl')==='sign'||acting('dog')==='sign'){walk.antics.quit('girl');for(let t=0;t<.6&&acting('girl');)t+=yield}}
  function* act(k,c){
    since=0;if(shot&&shot.side)shot.at=time;yield* ready(k);
    if(c==='paw'||c==='spin'){
      if(gap(dog,girl)>1)yield* k.bring(dog,()=>place(.8),2.4,.1,2.5);
      if(!kid()||gap(dog,girl)>1.6)return;
      const x=deal(c,c==='paw'?[0,1,0,2,3]:[0,1,0,2]);keep&&keep.add('girl',c==='paw'?1:2);
      k.mime(dog,null);if(!shot)look(true);
      // Both paws, and the whole of Lili behind them.
      if(!(x===3?film('snug','dog','girl',0):film(c,'girl','dog',x)))return;
      yield* k.wait(.12);return
    }
    if(c==='up'){yield* up(k);return}
    if(c==='stay'){yield* stay(k);return}
    if(c==='come')yield* come(k)
  }

  // ---- «Жди»
  function* stay(k){
    scene='stay';waits=0;shot=null;sneaky=deal('stay',[0,1,0,2])===1;keep&&keep.add('girl',3);
    film('sign','girl','',gesture.stay);
    const spot={x:dog.x,z:dog.z};let whine=3.5,frozen=0,moved=0,watched=0;
    for(;;){
      const dt=yield;waits+=dt;const d=gap(dog,girl),to=atan2(girl.x-dog.x,girl.z-dog.z);
      if(!kid()||chores()||walk.over)return;
      if(cmd){const c=cmd;cmd='';if(c==='come')yield* come(k,waits>7&&d>3.4&&random()<.75);else yield* act(k,c);return}
      // Not for ever: she can wait very well, but not THAT well.
      if(waits>26&&!sneaky||waits>40){emit('cant',{x:dog.x,z:dog.z});yield* come(k,d>4);return}
      if(sneaky&&(d>1.7||moved)&&waits>1.1){
        // The girl looks ahead and walks: now! Does she stop or look round: nothing has happened at all.
        const sees=girl.pace<.25||cos(turn(girl.heading,atan2(dog.x-girl.x,dog.z-girl.z)))>.35;
        watched=sees?watched+dt:0;
        if(sees&&watched>.12||frozen>0){
          if(frozen<=0&&moved>.4){frozen=1.3;emit('caught',{x:dog.x,z:dog.z})}
          frozen=max(0,frozen-dt);k.rest(dog,dt);
          innocent.hy=.95*(sin(moved*9)>0?1:-1);innocent.hx=-.42+.04*sin(waits*5);wear(k,moved?3:1);
          // Caught right behind her: then she may stay there.
          if(moved&&d<1.6&&girl.pace<.2&&watched>2.6){emit('love',{x:dog.x,y:0,z:dog.z});girl.cheer=max(girl.cheer,.7);yield* before(k);return}
          continue
        }
        // Close behind her heels, where the lens can see her.
        if(d>1.2){moved+=dt;wear(k,2);k.go(dog,girl,d>1.75?min(3.1,girl.pace+.5+(d-1.75)*.5):.8,dt,1.15);continue}
      }
      k.rest(dog,dt);if(gap(dog,spot)<.5)k.face(dog,girl,dt,3.4);
      fidget(waiting,waits,d);waiting.hy=max(-.5,min(.5,turn(dog.heading,to)*.5));wear(k,1);
      if((whine-=dt)<0&&d>2.2){whine=4.5+random()*3;emit('whine',{x:dog.x,z:dog.z})}
    }
  }

  // ---- «Ап!»
  // The bench or the log next to them, rather the one she is looking at.
  function seatNear(){
    const q={x:girl.x+sin(girl.heading)*.9,z:girl.z+cos(girl.heading)*.9};let best=null,d=2.5;
    for(const p of seats){const r=hypot(max(0,abs(q.x-p.x)-p.w/2),max(0,abs(q.z-p.z)-p.d/2));if(r<d&&gap(p,girl)<3.4){d=r;best=p}}
    return best
  }
  // A run and a leap from a to b, over whatever is in the middle.
  function* fly(k,a,b,top,v=3.3){
    dog.goal=null;yield* k.bring(dog,a,3.1,.14,3);
    yield* k.look(dog,b,.1);
    const l=gap(a,b)||1,x=(b.x-a.x)/l,z=(b.z-a.z)/l,off=.357*v+.12;let up=false;
    for(let t=0;t<2.2;){
      const dt=yield;t+=dt;const s=(dog.x-a.x)*x+(dog.z-a.z)*z,left=l*top-s;
      if(!up&&left<off+.15*v){up=true;prepareJump(dog)}
      if(s>l-.12&&!dog.air)return;
      const n=max(.12,l-s);k.step(dog,x*n+(a.x+x*s-dog.x)*3,z*n+(a.z+z*s-dog.z)*3,v,dt)
    }
  }
  function* up(k){
    scene='up';keep&&keep.add('girl',4);k.mime(dog,null);
    const p=walk.away(girl)?null:seatNear();
    if(p){
      const long=p.kind==='log',h=p.ry||0,f=long?{x:0,z:girl.z>p.z?1:-1}:p.kind==='stump'?dirTo(p,dog):{x:sin(h),z:cos(h)};
      const a={x:p.x+f.x*(long?1.75:1.35),z:p.z+f.z*(long?1.75:1.35)},b=long?{x:a.x,z:p.z-f.z*1.6}:{x:p.x+f.x*.07,z:p.z+f.z*.07};
      if(long)a.x=b.x=max(p.x-.7,min(p.x+.7,dog.x));
      if(nav.valid(a.x,a.z,.25)&&(!long||nav.valid(b.x,b.z,.25))){
        film('sign','girl','',gesture.there);
        // The girl, the seat and the flight in one picture.
        const h1=atan2(f.x,f.z),m={x:p.x+(girl.x-p.x)*.4,z:p.z+(girl.z-p.z)*.4};
        if(long)frame(m,[h1+1.15,h1-1.15,h1+.8,h1-.8],{far:3.5,y:.5,high:1.15,lasts:6});else frame(m,[h1,h1+.4,h1-.4],{far:2.6,y:.62,high:1.12,lasts:9});
        if(long){yield* fly(k,a,b,.5);emit('land',{x:dog.x,z:dog.z});girl.cheer=max(girl.cheer,.9);yield* k.wait(.2);yield* before(k);return}
        // Up on the seat, round to the girl, and what a view from here!
        yield* k.bring(dog,a,3,.14,3);yield* k.look(dog,p,.12);prepareJump(dog);
        for(let t=0;t<1.1;){const dt=yield;t+=dt;const d=gap(dog,b);if(d>.05)k.step(dog,b.x-dog.x,b.z-dog.z,dog.y>.05?min(2.4,.4+d*3):.7,dt);if(t>.3&&!dog.air&&dog.y>.2)break}
        if(dog.y<.2)return;
        dog.goal=null;emit('perch',{x:dog.x,y:dog.y,z:dog.z});
        for(let t=0;t<3.4;){const dt=yield;t+=dt;if(leave()||cmd||girl.pace>.8&&t>.8)break;k.rest(dog,dt);k.face(dog,{x:p.x+f.x*4,z:p.z+f.z*4},dt,8);proud.hy=.55*sin(t*2.1);k.mime(dog,proud);if(t<1.4&&girl.pace<.2)girl.cheer=max(girl.cheer,.5)}
        k.mime(dog,null);
        // Down again, a long soft leap towards her.
        const down={x:p.x+f.x*1.25,z:p.z+f.z*1.25};yield* k.look(dog,down,.12);
        for(let t=0;t<1.2&&(gap(dog,down)>.2||dog.air||dog.y>.05);){const dt=yield;t+=dt;k.step(dog,down.x-dog.x,down.z-dog.z,1.9,dt)}
        yield* before(k);return
      }
    }
    const x=deal('up',[0,1,0,2]);
    if(x===2&&!walk.away(girl)&&gap(dog,girl)<1.5&&film('snug','dog','girl',1)){yield* settle(k);yield* before(k);return}
    // Over her arm, on the side where there is room, and always towards the lens: she runs up
    // on the far side of the girl.
    const s=sin(girl.heading),c=cos(girl.heading),eye=kid()&&walk.lens,f=eye&&(eye.x-girl.x)*s+(eye.z-girl.z)*c>0?-1:1,far=1.95*f,past=f>0?1.6:-1.15;
    const way=n=>{const o=.47*n;return [{x:girl.x+s*far-c*o,z:girl.z+c*far+s*o},{x:girl.x-s*past-c*o,z:girl.z-c*past+s*o}]};
    const side=[1,-1].find(n=>{const [a,b]=way(n);return nav.valid(a.x,a.z,.26)&&nav.valid(b.x,b.z,.26)&&nav.clear(a,b)});
    if(!side){girl.cheer=walk.away(girl)?girl.cheer:1;prepareJump(dog);yield* k.wait(.9);return}
    const [a,b]=way(side);
    if(walk.away(girl))tell(YES,side>0?gesture.up:gesture.left);else film('sign','girl','',side>0?gesture.up:gesture.left);
    if(kid())arch(side,f);
    if(x===1){
      // The other way round is much easier: under it.
      yield* k.bring(dog,a,3,.14,3);yield* k.look(dog,b,.1);
      for(let t=0;t<2.4&&gap(dog,b)>.2;){const dt=yield;t+=dt;k.mime(dog,gap(dog,girl)<1.25?creeping:null);k.step(dog,b.x-dog.x,b.z-dog.z,2.1,dt)}
      k.mime(dog,null)
    }else{yield* fly(k,a,b,1.95/(1.95+abs(past)));emit('land',{x:dog.x,z:dog.z})}
    if(kid())girl.cheer=max(girl.cheer,.8);
    // Both faces again, for whatever comes next.
    yield* k.wait(.45);if(calm()&&girl.pace<.2&&gap(dog,girl)<2.6)look(true);
    yield* before(k)
  }
  const dirTo=(p,q)=>{const l=gap(p,q)||1;return {x:(q.x-p.x)/l,z:(q.z-p.z)/l}};
  // Past her other shoulder, from behind or from the front (`f` −1): the arm like a bar, and Lili
  // flies right towards the lens.
  function arch(side,f=1){
    const k=girl.heading+(f>0?PI:0),q=side*f,r=girl.heading-side*PI/2;
    frame({x:girl.x+sin(r)*.22,z:girl.z+cos(r)*.22},f>0?[k-q*.5,k-q*.8,k-q*.2]:[k-q*.35,k-q*.6,k-q*.1],{far:2.9,y:.58,high:.9})
  }
  const open={right:1,left:1,rx:-.30,ry:.62,rz:.34,lx:.30,ly:.62,lz:.34,flat:1,lean:.32,laugh:.6,hx:-.1,wide:.3};

  // ---- Me and my voice
  function begin(name,make){
    walk.aide.stop();scene='';
    const ok=walk.aide.start(function*(k){try{yield* make(k)}finally{scene='';waits=0;sneaky=false;shot=null;k.mime(dog,null);k.mime(girl,null);if(told){told=0;tell(POSE,0)}}},'dog',{far:6,loose:true,name});
    if(!ok)scene='';return ok
  }
  const minded=()=>/^girl-/.test(walk.aide.name);
  // What of hers may not be broken off: the ball, the water, and her part in another game.
  // She comes as soon as that is over.
  // Behind the bush nothing has happened yet: from there she comes at once, the bush can wait.
  const engaged=()=>taken(dog)||!minded()&&walk.aide.name!=='toilet'&&walk.due(dog);
  function summon(){
    if(!led()||walk.see&&walk.see.has(dog)){later=time+6;return false}
    if(engaged()||chores()){later=time+9;return true}
    // In the middle of a trick: that one ends softly, and here she is again.
    if(minded()){if(/^(paw|spin|snug)$/.test(acting('dog'))){walk.antics.quit('dog');walk.antics.quit('girl')}if(scene!=='come')cmd='come';later=0;return true}
    if(acting('dog')&&walk.antics){walk.antics.quit('dog');later=time+3;return true}
    cmd='';later=0;return begin('girl-come',come)
  }
  let calls=-9;
  function call(){
    const again=time-calls<1.1;calls=time;called=true;if(keep)keep.add('girl',0);emit('call',{x:girl.x,z:girl.z,again});
    if(walk.busy()||girl.perch){girl.wave=max(girl.wave,.8);return}
    // Both hands full of snow, or a cat in her arms: then only her voice.
    if(taken(girl)){if(led())later=time+9;else if(walk.away(dog)&&!again)tell(CALL);return}
    if(!again&&!acting('girl'))film('sign','girl','',gesture.call);else if(!acting('girl'))girl.wave=max(girl.wave,.7);
    if(led())summon();
    else if(walk.away(dog)){if(!again){expects=time+14;tell(CALL)}}
    else later=time+4
  }
  // Said and done: with my own Lili at once, a live one gets a picture.
  function say(c){
    offered='';if(c!=='up')said++;emit('say',{c,x:girl.x,z:girl.z});
    if(walk.away(dog)){const n=signs.indexOf(c);if(n>0){film('sign','girl','',gesture[c]);tell(ASK,n)}return}
    cmd=c;if(minded()){if(/^(paw|spin|snug)$/.test(acting('dog'))){walk.antics.quit('dog');walk.antics.quit('girl')}return}
    begin('girl-front',before)
  }
  // One thing at a time on the yellow button. `free`: after three of them whatever else there is.
  function next(){
    if(!offered||offered==='free'&&time-offeredAt>8){offered=said>2?'free':deal('say',walk.away(dog)?['paw','spin']:['paw','spin','stay']);if(said>2)said=0;offeredAt=time}
    return offered
  }

  // ---- What a live Lili is told
  function hear(hero,what,v=0){
    if(what===POSE){pose=shown[v]?v:0;poseAt=time;return}
    if(what===YES){if(kid()&&(v===gesture.up||v===gesture.left)&&!walk.busy()){film('sign','girl','',v);arch(v===gesture.up?1:-1)}return}
    if(walk.who!=='dog'||hero!=='girl')return;
    if(what===CALL){heard=time;wanted='';emit('called',{x:girl.x,z:girl.z})}
    else if(what===ASK&&signs[v]){wanted=signs[v];wantedAt=time;heard=-9;emit('wanted',{c:wanted})}
  }
  function answer(){
    const c=wanted;wanted='';if(!c)return;
    if(c==='up'){walk.play('guest',function*(k){k.lock(false,true,9,true);try{yield* up(k)}finally{k.mime(dog,null)}});return}
    if(gap(dog,girl)>1.7){walk.send(place(-.8),()=>{wanted=c;wantedAt=time;answer()});return}
    // The girl's sign fades out first.
    due={c,x:deal(c,c==='paw'?[0,1,0,2,3]:[0,1,0,2]),t:1.2};if(acting('girl')==='sign')walk.antics.quit('girl');begun(0)
  }
  let due=null;
  function begun(dt){if((due.t-=dt)<0||(due.x===3?film('snug','dog','girl',0):film(due.c,'dog','girl',due.x)))due=null}
  // On the other screens she sits there and shivers too.
  const worn={};let wornK=0;
  function mirror(dt){
    if(!walk.away(dog)){if(dog.quiet===worn){dog.quiet=null}wornK=0;return}
    const n=time-poseAt<4?pose:0,w=shown[n];
    if(!w&&!wornK)return;
    wornK+=((w?1:0)-wornK)*(1-Math.exp(-dt*9));
    if(w){if(n===1)fidget(waiting,time%40,3);for(const q in w)worn[q]=(worn[q]||0)+(w[q]-(worn[q]||0))*(1-Math.exp(-dt*12));for(const q in worn)if(w[q]===undefined&&q!=='k')worn[q]*=1-min(1,dt*9)}
    if(!w&&wornK<.03){wornK=0;for(const q in worn)worn[q]=0;if(dog.quiet===worn)dog.quiet=null;return}
    worn.k=wornK;dog.quiet=worn
  }

  function tick(dt,push){
    time+=dt;still=girl.pace<.3?still+dt:0;mirror(dt);
    if(due){if(walk.who==='dog')begun(dt);else due=null}
    // Down they go: the lens looks where the two of them will be sitting.
    if(shot&&!shot.lap&&acting('girl')==='snug'){
      const a=atan2(dog.x-girl.x,dog.z-girl.z),c=walk.lens,n=c&&turn(a,atan2(c.x-girl.x,c.z-girl.z))<0?-1:1;
      // On the side where it hangs: Lili looks into it from the first moment, on the other side one would see two backs.
      frame({x:girl.x+sin(a)*.14,z:girl.z+cos(a)*.14},[a+1.42*n],{far:2.1,y:.46,high:.92,lasts:4.7});shot.lap=true
    }
    if(!kid()){shot=null;later=0;cmd='';return}
    // The stick takes the lens back at once, so does a walk away from the place.
    if(shot&&(push>.05||walk.busy()||walk.ordered()||hypot(girl.x-shot.gx,girl.z-shot.gz)>.7||time-shot.at>shot.lasts||!minded()&&time-shot.at>1.2&&!acting('girl')))shot=null;
    if(later){if(time>later)later=0;else if(led()&&!engaged()&&!chores()&&!walk.aide.busy('dog')&&!acting('dog')&&!walk.busy()){later=0;if(gap(dog,girl)>1.1)begin('girl-come',come);else begin('girl-front',before)}}
    if(!minded())cmd='';
    // She turns to her Lili, as long as nobody touches the stick.
    // «Жди»: when she stops she looks round, and so does the lens: is Lili still there?
    const back=scene==='stay'&&still>.7&&gap(dog,girl)>1.05;
    if(back&&!shot&&push<.02&&calm()&&!walk.ordered())look(gap(dog,girl)<1.9,60);
    const at=minded()&&(scene==='come'||scene==='front'||back)||time<expects&&gap(dog,girl)<9;
    if(at&&calm()&&push<.02&&girl.pace<.1&&!walk.ordered()&&(!acting('girl')||acting('girl')==='sign'))girl.heading+=turn(girl.heading,atan2(dog.x-girl.x,dog.z-girl.z))*(1-Math.exp(-dt*(scene==='come'?6:9)));
    // A live Lili has come: how nice.
    if(time<expects&&walk.away(dog)&&gap(dog,girl)<1.3){expects=-9;girl.cheer=max(girl.cheer,.8);offered='';emit('love',{x:dog.x,y:0,z:dog.z})}
  }

  return {hear,tick,say,scene:()=>scene,waits:()=>waits,view:()=>shot,
    voice(who){if(who!=='girl'||!kid())return false;call();return true},
    jump(){
      if(!calm()||walk.see&&walk.see.riding()||walk.hunt&&walk.hunt.on)return false;
      if(walk.away(dog)){if(gap(dog,girl)>3)return false;say('up');return true}
      if(!led()||engaged()||chores()||gap(dog,girl)>4.2||dog.air||walk.aide.busy('dog')&&!minded())return false;
      if(scene==='up'||acting('dog')==='snug')return true;
      say('up');return true
    },
    offers(lead){
      if(walk.who==='dog'){
        if(!wanted||time-wantedAt>8)return [];
        return [{id:'girl-yes',label:dogWords[wanted],icon:'cmd-'+wanted,at:lead,range:9,bias:-14,hop:2,tap:answer}]
      }
      if(!kid()||girl.air||taken(girl)||taken(dog))return [];
      const d=gap(dog,girl),go=(c,bias,hop,far=near)=>[{id:'girl-'+c,label:words[c],icon:'cmd-'+(c==='come'?'call':c),at:c==='come'?lead:dog,range:c==='come'?1:far,bias,hop,soon:scene==='front',tap(){if(c==='come')call();else say(c)}}];
      if(scene==='stay')return d>1.25&&waits>.8?go('come',-2.2,waits>5?waits>12?2:1:0):[];
      // While she is still in the air the next thing is there already.
      if(scene==='up'){const c=next();return c==='free'?[]:go(c,-6,0,6)}
      // She strolls about: what the button says it goes on saying as long as the girl stands there.
      const lately=time-offeredTo<.3;
      if(d>near+(lately?.7:0)||dog.y>.1||dog.air||chores()||walk.aide.busy('dog')&&!minded()||scene==='come'||!led()&&!walk.away(dog))return [];
      const mine=scene==='front'||walk.away(dog)&&dog.pace<.3&&still>.8;
      if(!mine&&(lately?still<.2:still<1.4||dog.pace>.5))return [];
      const c=next();if(c==='free')return [];
      offeredTo=time;
      // An errand right here comes first, unless she has been called for this.
      const w=walk.tasks&&walk.tasks.find(q=>!q.done);
      return go(c,scene==='front'?-1.7-d:w?3.2:1.4,0,near+(lately?.7:0))
    },
    wish(){
      if(walk.who==='dog'){
        if(wanted&&time-wantedAt<8)return {id:'girl-do',icon:'cmd-'+wanted,at:{x:girl.x,z:girl.z},rank:0,say:words[wanted]||'Ап!'};
        if(time-heard<14&&gap(dog,girl)>1.4)return {id:'girl-call',icon:'cmd-call',at:{x:girl.x,z:girl.z},rank:0,say:'Девочка зовёт! Бежим!'};
        return null
      }
      if(!kid())return null;
      if(scene==='stay'&&waits>2.5&&gap(dog,girl)>1.6)return {id:'girl-call',icon:'cmd-call',at:{x:dog.x,z:dog.z},rank:0,voice:true,say:'Лили ждёт! Позови её.'};
      // Until she has called once in her life: her own voice comes before any errand and any game, for a short while.
      if(!called&&time>4&&time<90&&!(keep&&keep.has('girl',0))&&!walk.mess&&!walk.bag&&!walk.asked&&(led()||walk.away(dog)))return {id:'girl-call',icon:'cmd-call',at:{x:girl.x,z:girl.z},rank:time<45?.5:2,voice:true,say:'Позови Лили! Нажми на ладошку.'};
      return null
    },
    release(){cmd='';due=null;later=0;if(!walk.aide.busy('dog'))shot=null},
    greet(){told=0;toldAt=-9}
  }
}
