import {floorY,front,spruce} from './layout.js';
import {clamp,turn} from '../navigation.js';
import {plain} from './antics.js';
import {scenes as films,lengths,ramp,bump,hold} from './kitten-films.js';

// «Кто пищит?», the quest of the cats: somebody tiny squeaks behind the shed. He wins her
// trust, brings her to her mother, and from then on she lives in the yard and is the little
// shadow of the cat who is played. No polygons in here, a test plays it in Node; what one
// sees and hears is in kitten-parts.js, the little films are in kitten-films.js.
// Every screen walks her behind her leader itself. Only the steps of the story are told.
const {PI,sin,cos,abs,min,max,hypot,atan2,floor,round}=Math;
const gap=(a,b)=>hypot(a.x-b.x,a.z-b.z);
const ease=(dt,k)=>1-Math.exp(-dt*k);
const mix=(a,b,t)=>a+(b-a)*t;
// Her hiding place: boards lean on the south wall of the shed, open towards the yard.
export const nest={x:-9.75,z:12.70,heading:PI/2,stand:{x:-8.84,z:12.93},girl:{x:-6.5,z:12.5},dog:{x:-6.8,z:13.7}};
const mother=front.cats.filter(c=>c.id==='musya')[0].ground;
// Where she plays when no cat is out: at the foot of the old lime.
export const home={x:mother.x+.55,z:mother.z-.12};
// Where mother and child meet: `x,z` is the mother's place, `h` the side he comes from, `yaw` the
// lens. Open ground on both, no stump, no trunk and no resting dog between them and the lens, and
// the sun on their faces. The second one is for when somebody stands in the first.
export const laps=[{x:-23,z:56.1,h:1.13,yaw:-2.70},{x:-23.25,z:59.3,h:5.76,yaw:-4.19}];
// So far from the mother he is when they begin.
export const coming=1.75;
// Bits of keep: she trusts them, she has found her mother.
const FOUND=0,HOME=1;
// What the players tell each other. New ones go to the end.
const LEAD=1,FILM=2,BRAVE=3,CUT=4,RIDE=5,MEW=6,STATE=7;
const order=['peek','meet','mama','tail','roll','nap','crown','song','pet','sniff'];
const heroes=['girl','dog','cat','red'];
// What she can act, see `mime` in cats.js; roll, pitch and squash turn the whole of her.
const still={look:0,turn:0,meow:0,leap:0,arch:0,purr:0,wag:.35,box:0,nose:0,wash:0,snug:0,grab:0,nod:0,tilt:0,wide:0,shut:0,twist:0,crest:0,kick:0,mouth:0,droop:0,tongue:0,
  pitch:0,roll:0,yaw:0,squash:0,up:0,f:0,p:0};
const none=[];
// Where she plays beside him in each of her little games: `f` metres ahead of him, `p` to the side
// of the lens, `r` what she needs there. `left`: only with the lens on his left, where his tail lies.
const seats={tail:{f:-.62,p:.30,r:.12,left:true},roll:{f:.16,p:.52,r:.14},nap:{f:-.17,p:.27,r:.12,left:true},song:{f:.16,p:.36,r:.12},crown:{f:.95,p:0,r:.28}};
// So long she plays by herself after one of them, unless he calls or somebody touches her.
export const pause=25;
// The wishes after the quest: small things with her, and in between what a cat likes anyway.
const plays={tail:['Хвостом!','kitten-tail'],roll:['Кувырок!','kitten-roll'],nap:['Баю-бай','kitten-nap'],song:['Мяу хором!','kitten-song'],crown:['Баю-бай','kitten-crown']};

export function makeKitten({walk,nav,season='summer',random=Math.random,keep,emit=()=>{},tell=()=>{},taken=()=>false}){
  const {girl,dog,cat}=walk;
  const k=Object.assign({x:nest.x,y:floorY,z:nest.z,heading:nest.heading,speed:0,pose:'sit',seen:false,dark:1,air:false,vy:0,
    // Sitting on somebody (`seat`, how much: `on`), holding something (`paws`), and what of him touches her (`touch`).
    seat:null,on:0,paws:null,touch:[{by:'',part:'',k:0,dy:0,dz:0,dx:0},{by:'',part:'',k:0,dy:0,dz:0,dx:0}]},still);
  // Places on the models, for whoever follows them with his eyes: kitten-parts.js writes them.
  const spots={tail:{x:0,y:0,z:0,ok:false}};
  let mode='hide',boss='',time=0,out=0,brave=0,film=null,filmNo=0,done=false,quiet=4.5,mewed=-9,called=0,wink=0,told=-1,asked=0,stay=0,fond='';
  let trail=[],side=1,stand=0,gag=null,gagAt=3,lastGag='',tired=0,rideFor=0,echo=[],was={air:false,mew:0,low:false,twist:0,floor:0},way=null,wayAt=0,stuck=0,hopIn=0,flip=null,slept=0;
  let court=null,push=0,held=0,want=null,wantFor=0,turnNo=0,rest=6,busyBy='',calmFor=0,turns=0,retold=0,detour=0;
  const mime={},hush={},lens={id:'',x:0,z:0,yaw:0,far:1.5,y:.2,high:.5,free:false};
  const me=()=>walk.crew?walk.crew.me():walk.who==='cat'?walk.skin:walk.who;
  const bodyOf=h=>h==='girl'?girl:h==='dog'?dog:h===walk.skin?cat:walk.mate;
  const nameOf=a=>a===girl?'girl':a===dog?'dog':a===cat?walk.skin:walk.skin==='red'?'cat':'red';
  const pet=h=>h===walk.skin?walk.tom:walk.mate;
  const isCat=h=>h==='cat'||h==='red';
  const mine=h=>{const a=bodyOf(h);return !!a&&!walk.away(a)};
  // A cat is somebody to run after while he is out, whoever plays him or played him last.
  const about=h=>isCat(h)&&!!pet(h)&&!!pet(h).out;
  const played=h=>about(h)&&(walk.crew?walk.crew.here(h):h===me());
  const found=()=>!!keep&&keep.has('kitten',FOUND),settled=()=>!!keep&&keep.has('kitten',HOME);
  const busy=h=>{const a=bodyOf(h),j=pet(h);return !a||a.air||a.y>.25&&!(j&&j.on)||j&&(!!j.arc||!!j.den)||!!a.perch||a.creep>.25||a.flop>.25};
  let mum=null;const musya=()=>{const g=walk.guests;if(!g)return null;if(!mum||g.cats.indexOf(mum)<0)mum=g.cats.filter(c=>c.id==='musya')[0]||null;return mum};
  const say=(what,more)=>emit(what,Object.assign({x:k.x,y:k.y+k.up,z:k.z},more));
  const pi=(n=0,gain=1)=>{k.squeak=.42;say('pi',{n,gain})};

  // ---- On her own four paws
  // Drifts, balls and snowmen of the other games are no place for her, see bars() in games.js.
  const barred=(x,z,r)=>!!walk.games&&walk.games.bars(x,z,r),free=(x,z,r=.075)=>nav.valid(x,z,r),open=(x,z,r=.075)=>nav.valid(x,z,r)&&!barred(x,z,r);
  // She has run into one of them, or it has rolled into her: out of it and round.
  function dodge(){
    if(!walk.games||k.on>.02||!k.seen||mode==='hide'||mode==='court'||mode==='down')return;
    const x=k.x,z=k.z;walk.games.clear(k,.09);
    if(k.x!==x||k.z!==z)if(!free(k.x,k.z)){if(free(k.x,z))k.z=z;else if(free(x,k.z))k.x=x;else{k.x=x;k.z=z}}
  }
  function go(x,z,v,dt,turnRate=13){
    const dx=x-k.x,dz=z-k.z,n=hypot(dx,dz);
    k.speed+=((n>.012?v:0)-k.speed)*ease(dt,v>k.speed?9:14);
    if(n<.004)return true;
    const h=atan2(dx,dz),d=min(n,k.speed*dt),px=k.x+dx/n*d,pz=k.z+dz/n*d;
    if(v>.05&&n>.03)k.heading+=turn(k.heading,h)*ease(dt,turnRate);
    if(free(px,pz)){k.x=px;k.z=pz;stuck=0}
    else if(free(px,k.z)&&abs(dx)>.01){k.x=px;stuck+=dt*.5}else if(free(k.x,pz)&&abs(dz)>.01){k.z=pz;stuck+=dt*.5}
    else{stuck+=dt;k.speed*=1-ease(dt,16)}
    return n<.05
  }
  const calm=dt=>{k.speed+=-k.speed*ease(dt,14);if(k.speed<.02)k.speed=0};
  const face=(p,dt,rate=8)=>{k.heading+=turn(k.heading,atan2(p.x-k.x,p.z-k.z))*ease(dt,rate)};
  // A long way: from corner to corner.
  function travel(p,v,dt,near=.1){
    if(gap(k,p)<near){way=null;return true}
    if(!way||(wayAt-=dt)<=0||stuck>.6){way=nav.path(k,[p],walk.games&&walk.games.lumps());wayAt=.7;stuck=0}
    while(way.length&&gap(way[0],k)<.12)way.shift();
    const q=way[0]||p;go(q.x,q.z,min(v,.4+gap(k,p)*4),dt);return false
  }
  function hop(power=1){if(k.air||k.on>0)return false;k.air=true;k.vy=2.1*power;k.squashIn=.12;return true}
  function fly(dt){
    if(!k.air)return;
    k.vy-=11*dt;k.y+=k.vy*dt;
    if(k.y<=floorY&&k.vy<0){k.y=floorY;k.air=false;k.vy=0;k.land=.24;say('pat',{gain:.5});
      // Every third time the ground comes sooner than she thought.
      if(!film&&k.speed>1&&random()<.34)flip={t:0,time:.62,n:1}}
  }
  // Heels over head and up again.
  function tumble(dt){
    if(!flip)return;
    flip.t+=dt;const u=clamp(flip.t/flip.time,0,1);
    k.pitch=PI*2*flip.n*ramp(u,0,.86);k.squash=-.25*bump(u,.8,1);k.wide=max(k.wide,1-u*.4);k.kick=1-u;
    if(u>=1)flip=null
  }

  // ---- Who leads her
  function lead(h,loud){
    if(!about(h)||boss===h)return;
    boss=h;trail=[];tired=min(tired,6);gag=null;
    if(loud)tell(LEAD,heroes.indexOf(h))
  }
  // Out from behind the nearest bush, as if she had been there all the time.
  function appear(b){
    const list=nav.rounds.filter(c=>c.h<1.45&&c.r>.3).map(c=>({c,d:gap(c,b)})).filter(q=>q.d>3&&q.d<17).sort((p,q)=>p.d-q.d);
    let q=null;
    for(const {c} of list.slice(0,5)){
      const a=atan2(c.x-b.x,c.z-b.z);
      for(const s of [0,.5,-.5,1,-1]){const p={x:c.x+sin(a+s)*(c.r+.14),z:c.z+cos(a+s)*(c.r+.14)};if(!q&&open(p.x,p.z,.12)&&nav.path(p,[b]).length)q=p}
      if(q)break
    }
    if(!q){const h=b.heading+PI;q={x:b.x+sin(h)*.8,z:b.z+cos(h)*.8};if(!free(q.x,q.z,.1))q={x:b.x,z:b.z}}
    Object.assign(k,{x:q.x,z:q.z,y:floorY,heading:atan2(b.x-q.x,b.z-q.z),speed:0,air:false,vy:0,seat:null,on:0,dark:0});
    mode='run';way=null;trail=[];gag=flip=null;pi(1,.8)
  }
  // Broken off by somebody who is gone: whoever had the pose of the film gets his own face back.
  function bareAll(){stage.dogFun=null;if(dog.fun===hush)dog.fun=null;for(const h of ['girl','dog','cat','red']){const b=bodyOf(h);if(b&&b.fun===mime)b.fun=null}court=null}
  function toHome(){bareAll();Object.assign(k,{x:home.x,z:home.z,y:floorY,heading:-1,speed:0,air:false,vy:0,seat:null,on:0,dark:0});mode='home';gag=flip=film=null;boss='';fear=0}
  function toNest(){bareAll();Object.assign(k,{x:nest.x,z:nest.z,y:floorY,heading:nest.heading,speed:0,air:false,vy:0,seat:null,on:0,dark:1});mode='hide';gag=flip=film=null;boss=''}

  // ---- The little films. Every screen starts the same one from one message.
  function start(kind,h,extra=0,loud=true){
    const b=bodyOf(h);
    if(!b||!lengths[kind])return false;
    if(film)end(false);
    if(isCat(h))boss=h;
    gag=flip=null;way=null;k.air=false;k.vy=0;k.y=floorY;k.speed=0;
    // Whoever still sits on somebody comes down at the start of it: no film but her nap begins up there.
    const seated=k.on>.5;k.seat=null;k.on=0;
    film={kind,h,t:0,T:lengths[kind],x:extra,no:++filmNo,cue:0,side:1,at:{x:k.x,z:k.z,heading:k.heading},from:{x:b.x,z:b.z,heading:b.heading},say:{},mine:mine(h),seated,lap:kind==='mama'?laps[extra]||laps[0]:null};
    Object.assign(mime,plain);b.fun=mime;busyBy=h;mode='film';look();
    if(kind==='crown'){film.dog=dog;Object.assign(hush,plain);dog.fun=stage.dogFun=hush}
    if(kind==='mama'){const c=musya();if(c){c.act=wait(c);film.m=c;film.up=c.place==='ground'?0:1;film.c={x:c.x,y:c.y,z:c.z}}}
    if(loud)tell(FILM,order.indexOf(kind),heroes.indexOf(h),extra);
    return true
  }
  // Musya does nothing of her own while the film has her.
  function* wait(c){while(film&&film.m===c)yield;c.nod=c.tongue=c.shut=c.tilt=0;c.pose='sit';c.purr=0;
    // She looks after the two for a while. Where a new joke begins she is in the way: up she goes.
    for(let t=0;t<9;){const dt=yield;t+=dt;if([girl,dog,cat,walk.mate].some(a=>a&&(t>.6&&a.pace>.6&&gap(a,c)<.55||gap(a,c)<1.8&&(film||walk.antics&&walk.antics.acting(nameOf(a))||t>.6&&a===walk.lead()&&walk.busy()))))break}
    c.pose='stand';yield* back(c)}
  // And up to her bough again, as in friends.js.
  function* back(c){
    const p=c.perch,x=c.x,z=c.z,y=c.y,h=atan2(p.x-x,p.z-z);
    c.pose='crouch';for(let t=0;t<.35;){const dt=yield;t+=dt;c.heading+=turn(c.heading,h)*ease(dt,14)}
    for(let t=0;t<.8;){const dt=yield;t+=dt;const u=min(1,t/.8);c.x=x+(p.x-x)*u;c.z=z+(p.z-z)*u;c.y=y+(p.y-y)*u+4*1.1*u*(1-u);c.leap=sin(PI*u)**.5;c.pose='stand'}
    c.leap=0;Object.assign(c,{x:p.x,y:p.y,z:p.z,place:'perch',pose:c.home})
  }
  // The film is over, or somebody has had enough of it: the step of the story counts all the same.
  function end(cut){
    const f=film;if(!f)return;
    film=null;stage.dogFun=null;if(dog.fun===hush)dog.fun=null;const b=bodyOf(f.h);if(b&&b.fun===mime)b.fun=null;
    k.seat=null;k.on=0;k.paws=null;for(const q of k.touch)q.k=0;
    Object.assign(k,{y:floorY,air:false,vy:0,up:0,pitch:0,roll:0,yaw:0,squash:0});
    if(b&&f.mine&&f.kind!=='pet'&&f.kind!=='sniff'&&isCat(f.h))b.creep=0;
    const at=k.f||k.p?{x:k.x,z:k.z}:k;if(!free(at.x,at.z,.06)&&b){k.x=b.x;k.z=b.z}
    k.f=k.p=0;mode='follow';trail=[];gagAt=2.5;rest=max(rest,7);
    // He may have won some of her trust on an earlier visit: then it goes on from there.
    if(f.kind==='peek'){mode='court';court={t:0,step:0,since:0,duck:0,last:0};return}
    if(f.kind==='meet'){if(keep)keep.add('kitten',FOUND);tired=0}
    if(f.kind==='mama'){
      if(keep)keep.add('kitten',HOME);tired=0;
      calmFor=max(calmFor,8);
      if(f.m){
        const c=f.m;Object.assign(c,{nod:0,tongue:0,shut:0,tilt:0,leap:0});
        // Broken off before she has left her bough she stays up there, in the air she comes down.
        if(f.up&&f.t<2.15){c.act=null;Object.assign(c,{x:c.perch.x,y:c.perch.y,z:c.perch.z,place:'perch',pose:c.home})}
        else if(c.place!=='ground')Object.assign(c,{x:f.lap.x,z:f.lap.z,y:floorY,place:'ground'})
      }
    }
    if(plays[f.kind]){fulfil(f.kind);calmFor=pause;if(f.kind==='nap'||f.kind==='crown'){if(!cut){mode='sleep';slept=0;k.sleepOn=f.kind==='crown'?'dog':''}}}
    if(f.kind==='pet'||f.kind==='sniff')mode=f.back||'follow';
    if(!about(boss)&&mode==='follow')mode=settled()?'home':'hide'
  }
  // How far to the side of his nose the lens likes to stand: one wants to see both faces.
  const from={meet:1.45,tail:.85,roll:.55,nap:.6,song:.5,crown:1.75,pet:1.15,sniff:1.35};
  // What is in the way of a low lens that sees the point `c` from the direction `x,z`. 0: nothing.
  function hidden(c,x,z,far=2.1){
    let s=3*(far-nav.cameraSpace(c,x,z,far,1));
    const on=(o,r)=>{const l=(o.x-c.x)*x+(o.z-c.z)*z;return l>.15&&l<far+.3&&abs((o.x-c.x)*z-(o.z-c.z)*x)<r};
    // Near the glass a thin thing is a big one: what would only stand at the edge of the picture costs a little.
    const edge=(o,r)=>{const l=(o.x-c.x)*x+(o.z-c.z)*z;return l>.1&&l<1.4&&abs((o.x-c.x)*z-(o.z-c.z)*x)<r+.62*(1.4-l)};
    for(const o of nav.rounds)if(o.h>.2)s+=on(o,o.r+.32)?2:edge(o,o.r)?1.2:0;
    for(const o of nav.blocks)if(o.h>.2&&o.h<2.4&&o.x0<c.x+far&&o.x1>c.x-far&&o.z0<c.z+far&&o.z1>c.z-far){
      let n=0;
      for(let l=.3;l<far&&n<2;l+=.3)for(const w of [0,1,-1]){
        const k=w*max(0,.62*(1.4-l)),px=c.x+x*l+z*k,pz=c.z+z*l-x*k,g=w?0:.16;
        if((!w||l<1.4)&&px>o.x0-g&&px<o.x1+g&&pz>o.z0-g&&pz<o.z1+g)n=max(n,w?1.2:2)
      }
      s+=n
    }
    if(walk.games)for(const o of walk.games.lumps())if(on(o,o.r+.1))s+=1.5;
    if(walk.guests){
      for(const d of walk.guests.dogs){if(on(d,.5))s+=1.6;if(d.master&&on(d.master,.5))s+=1.6}
      for(const o of walk.guests.cats)if(o.place==='ground'&&on(o,.45))s+=1.6
    }
    // Friends with a player of their own stand where they like.
    for(const a of [girl,dog])if(walk.away(a)&&on(a,.45))s+=1.2;
    return s
  }
  function look(){
    // From where the two are seen from the side: the lens looks for room.
    const f=film,b=bodyOf(f.h),c={x:(b.x+k.x)/2,z:(b.z+k.z)/2},line=atan2(b.x-c.x||k.x-b.x,b.z-c.z||k.z-b.z);let best=-99;
    lens.id='kitten'+f.no;
    if(f.lap){f.yaw=f.lap.yaw;f.side=1;return}
    if(f.kind==='peek'||f.kind==='meet'&&gap(k,nest)<2){f.yaw=f.kind==='peek'?.14:.10;f.side=1;return}
    if(plays[f.kind]&&f.x)f.yaw=f.x;
    else{
      const e=walk.glance,eye=e?atan2(e.x,e.z):line+PI/2;
      for(let i=0;i<24;i++){
        const a=i*PI/12;let s=-hidden(c,sin(a),cos(a))-.16*abs(turn(eye,a))-1.5*abs(abs(turn(b.heading,a))-from[f.kind]);
        // Lili's strap must not hang before the glass.
        if(f.kind==='crown'&&abs(turn(atan2(girl.x-c.x,girl.z-c.z),a))<1.1)s-=1.6;
        // His tail lies on his left, and so does she.
        if(seats[f.kind]&&seats[f.kind].left&&turn(b.heading,a)<.1)s-=6;
        if(s>best){best=s;f.yaw=-a}
      }
    }
    // On which of his own sides the lens stands: then he can turn his face to it.
    f.side=turn(b.heading,-f.yaw)>0?1:-1
  }
  // The place for a little game: where he is, or a few steps aside. There he turns so that the lens
  // sees both faces, she has room on her side of him, and nothing stands before the glass.
  function plan(a,kind){
    const q=seats[kind],e=walk.glance,eye=e?atan2(e.x,e.z):a.heading,cats1=walk.guests?walk.guests.cats.filter(c=>c.place==='ground'):none,dogs1=walk.guests?walk.guests.dogs:none,near=(p,r)=>cats1.some(c=>gap(c,p)<r)||dogs1.some(c=>gap(c,p)<r+.35);let best=null,cost=1e9;
    for(const r of [0,.4,.8,1.2,1.7,2.3,3])for(let i=0;i<(r?12:1);i++){
      if(best&&cost<.9*r)return best;
      const x=a.x+sin(i*PI/6)*r,z=a.z+cos(i*PI/6)*r,p={x,z};
      if(!nav.valid(x,z,.24)||barred(x,z,.35)||r&&!nav.clear(a,p)||near(p,.6))continue;
      for(let j=0;j<24;j++){
        const l=j*PI/12-(j>12?2*PI:0),n=hidden(p,sin(l),cos(l))+.9*r;if(n>=cost)continue;
        for(const d of q.left?[1]:[1,-1]){
          const h=l-d*from[kind],hx=x+sin(h)*q.f+cos(h)*q.p*d,hz=z+cos(h)*q.f-sin(h)*q.p*d,v=n+.22*abs(turn(a.heading,h))+.14*abs(turn(eye,l));
          if(v<cost&&open(hx,hz,q.r)&&open((x+hx)/2,(z+hz)/2,.1)&&!near({x:hx,z:hz},.45)){cost=v;best={x,z,heading:h,yaw:-l||.001,cost:v}}
        }
      }
    }
    return best
  }
  // Under the lime: which of the two places is free, and where he stands there.
  const stood2=q=>({x:q.x+sin(q.h)*coming,z:q.z+cos(q.h)*coming}),tree=(q=>({x:q.x+sin(q.h)*coming*.6,z:q.z+cos(q.h)*coming*.6}))(laps[0]);
  function lapFor(a){
    let best=0,cost=1e9;
    laps.forEach((q,i)=>{
      const c=stood2(q),m={x:(q.x+c.x)/2,z:(q.z+c.z)/2};let s=2*i+.1*gap(a,c)+hidden(m,sin(-q.yaw),cos(-q.yaw),3);
      if(walk.guests)for(const d of walk.guests.dogs)for(const o of [d,d.master])if(o)s+=gap(o,q)<.9||gap(o,c)<.6?4:0;
      if(s<cost){cost=s;best=i}
    });
    return best
  }
  // What the films may touch.
  const stage={k,mime,free:open,season,nest,floorY,spots,dog,dogFun:null,say:(what,more)=>say(what,more),pi,ease,turn,
    // Moves the hero, but only where he is mine; the others see him come over the line.
    move(a,x,z,dt,h,rate=9){
      if(!film||!film.mine)return;
      const v=hypot(x-a.x,z-a.z)/max(dt,.004);if(nav.valid(x,z,.12)){a.x=x;a.z=z}
      if(h!==undefined)a.heading+=turn(a.heading,h)*ease(dt,rate);
      a.pace=min(v,3.4);a.speed=min(1,v/2.42);a.moved=true
    },
    stop(a){if(film&&film.mine){a.pace=a.speed=0}},
    low(a,v){if(film&&film.mine)a.creep=v},flop(a,v){if(film&&film.mine)a.flop=v},
    // Her place seen from him: f ahead, p to his left.
    beside(a,f,p,h){const s=sin(a.heading),c=cos(a.heading);k.x=a.x+s*f+c*p;k.z=a.z+c*f-s*p;if(h!==undefined)k.heading=a.heading+h},
    cue(f,n,at,fn){if(f.cue===n&&f.t>=at){f.cue++;fn()}},
    touch(i,by,part,w,dx=0,dy=0,dz=0){const q=k.touch[i];q.by=by;q.part=part;q.k=w;q.dx=dx;q.dy=dy;q.dz=dz;q.h=film?film.h:boss}
  };
  // Everything back to rest, but not the places that the models have found, see kitten-parts.js.
  function clean(){const {ax,ay,az,px,py,pz,lx,ly,lz}=mime;Object.assign(mime,plain);mime.ax=ax;mime.ay=ay;mime.az=az;mime.px=px;mime.py=py;mime.pz=pz;mime.lx=lx;mime.ly=ly;mime.lz=lz;return mime}
  function show(dt){
    const f=film,b=bodyOf(f.h);
    f.t+=dt;if(b.fun!==mime&&!(b.fun&&b.fun.k>0))b.fun=mime;
    clean().k=min(ramp(f.t,0,.2),1-ramp(f.t,f.T-.25,f.T));
    for(const q of k.touch)q.k=0;k.paws=null;
    films[f.kind](f.t,dt,f,b,mime,stage);
    if(f.t>=f.T)end(false)
  }

  // ---- She hides, he looks for her
  function hide(dt){
    k.seen=true;k.x+=(nest.x-k.x)*ease(dt,6);k.z+=(nest.z-k.z)*ease(dt,6);k.heading+=turn(k.heading,nest.heading)*ease(dt,8);k.speed=0;k.pose='crouch';k.dark=1;k.wide=.6;k.look=1;
    const c=cats().sort((p,q)=>gap(bodyOf(p),k)-gap(bodyOf(q),k))[0],b=c&&bodyOf(c),d=b?gap(b,k):99;
    if(!c||settled())return;
    quiet-=dt;
    if(quiet<=0&&d<34){quiet=7+1.5*(++asked%3);called=max(called,.9);pi(0,d<12?1:.8);if(!found())emit('hint',{n:told++})}
    if(b&&d<6)k.turn=clamp(turn(k.heading,atan2(b.x-k.x,b.z-k.z)),-.9,.9);
    // He has called: two ears come out, a word, and she is gone again.
    if(fear>0){fear-=dt;k.x-=.10*dt*hold(fear,.9,1.4,.05);k.crest=1;return}
    if(called>0){called=max(0,called-dt);const w=hold(called,0,.9,.14,.2);k.x=nest.x+.17*w;k.pose='sit';k.dark=1-.75*w}
  }
  const out2=[];function cats(){out2.length=0;if(played('cat'))out2.push('cat');if(played('red'))out2.push('red');return out2}
  // Step by step out of the hole. `brave` is 0 to 3, every step is told.
  const spot=n=>boss==='red'&&n>2?{x:nest.x+.83,z:nest.z+.53}:{x:nest.x+[.14,.27,.36,.43][n],z:nest.z+[0,.04,.09,.14][n]};
  function wooing(dt){
    const b=bodyOf(boss),c=court,near=boss===busyBy&&about(boss)&&gap(b,nest.stand)<.5;
    if(!near){if(b&&b.fun===mime)b.fun=null;court=null;mode='hide';quiet=3;for(const q of k.touch)q.k=0;k.paws=null;return}
    k.seen=true;c.t+=dt;c.since+=dt;c.step=max(0,c.step-dt);c.duck=max(0,c.duck-dt);c.glad=max(0,(c.glad||0)-dt);
    const winter=boss==='cat',q=spot(brave),back=c.duck>0?.13*sin(PI*min(1,c.duck/.5)):0,moving=gap(k,q)>.05;
    if(b.fun!==mime&&!(b.fun&&b.fun.k>0))b.fun=mime;
    clean().k=1;for(const t of k.touch)t.k=0;k.paws=null;
    // Two quick little steps, a stop to smell, two more.
    const v=c.duck>0?0:!winter&&brave>2?1.3:.55*(sin(c.t*7)>-.35?1:0);
    if(moving&&!c.duck)go(q.x,q.z,v,dt,6);else calm(dt);
    k.f=0;k.x-=back*dt*4;
    k.dark=1-ramp(k.x,nest.x+.10,nest.x+.34);
    // Half towards the lens, or one would only see the back of her head.
    k.heading+=turn(k.heading,atan2(b.x-k.x,b.z-k.z)-(moving?.15:.5))*ease(dt,5);
    k.pose='crouch';k.wide=c.duck>0?1:.55;k.look=1;k.droop=c.duck>0?1:.25*(1-brave/3);k.nose=!moving&&sin(c.t*2.2)>.3?.6:0;k.wag=.2+.2*brave;
    if(brave>1&&!moving&&!c.duck)k.pose='sit';
    if(winter){
      // He purrs, blinks slowly, lies a little lower every time and puts one paw forward.
      const g=c.glad;c.lie=(c.lie||0)+(.62+.12*brave-(c.lie||0))*ease(dt,4);if(mine(boss))b.creep=c.lie;
      mime.hy=.24;mime.shut=max(hold(1.3-g,.12,1.15,.3),.0);mime.neck=.3;mime.wag=.35;mime.hx=.10-.08*mime.shut;mime.hz=.12*sin(c.t*.9);
      if(brave>1){const p=ramp(c.t-c.last,.1,.7);mime.paw=.9*p;mime.px=-.05;mime.py=.05+.06*bump(c.t-c.last,.1,.7);mime.pz=.40}
    }else{
      // Ryzhik sits and lets the tip of his tail play. Nobody that small can bear it.
      const g=c.glad,p=1-g/1.3;mime.sit=1;mime.hy=.26;mime.wag=g>0?1:.25;mime.hx=.20;mime.hz=.10*sin(c.t*1.1);mime.shut=.7*hold(1.3-g,.5,1.2,.2);
      // The third time she forgets that she is shy: got it!
      if(brave>2&&!moving&&spots.tail.ok){
        if(!c.got){c.got=c.t;say('growl')}
        const u=c.t-c.got;k.heading+=turn(k.heading,atan2(spots.tail.x-k.x,spots.tail.z-k.z)-.5)*ease(dt,14);k.pose='beg';k.wide=1;k.wag=1;k.droop=0;k.paws={h:boss,part:'tail'};k.grab=.96*ramp(u,.02,.14);k.mouth=.4*bump(u,.4,.8)+.4*bump(u,.9,1.3);k.squash=.14*sin(u*13);k.up=.05*bump(u,0,.2);
        mime.wag=.7;mime.wide=.8*hold(u,.05,.9,.08,.3);mime.hz=.25*ramp(u,.5,.9);mime.mouth=.25*ramp(u,.7,1)
      }else if(brave>0&&!moving){k.wide=1;k.wag=1;k.yaw=.10*sin(c.t*20)*hold(c.since,.8,3.6,.3);k.look=.4}
      if(g>0&&p<.5)mime.squash=-.12*sin(PI*p*2)
    }
    // Nobody presses: she takes heart by herself.
    if(film)return;
    if(mine(boss)&&(c.pressed&&c.step<=0||c.since>4.6)){c.pressed=false;bolder()}
    if(brave>=3&&!moving&&(winter?c.t-c.last>.9:c.got?c.t-c.got>1.9:c.t-c.last>3.2)&&mine(boss))start('meet',boss)
  }
  function bolder(){
    const c=court;if(!c||brave>=3)return;
    brave++;c.since=0;c.step=1.15;c.last=c.t;c.ducked=false;tell(BRAVE,brave);pi(brave>2?1:0,.7);say('step',{n:brave})
  }
  // The yellow button while he waits for her. Every press is answered at once.
  function press(){
    const c=court;if(!c||mode!=='court')return;
    c.glad=max(c.glad||0,c.glad>.5?.5:1.3);const b=bodyOf(boss),q=boss==='cat'?{x:b.x+sin(b.heading)*.3,z:b.z+cos(b.heading)*.3,y:.34}:spots.tail.ok?spots.tail:b;
    emit(boss==='cat'?'mur':'swish',{x:q.x,y:q.y,z:q.z,h:boss});
    // Too fast: she only ducks, looks out again and goes on. Once for each step.
    if(c.step>.25&&!c.ducked){c.ducked=true;c.duck=.5;pi(0,.4)}
    c.pressed=true
  }

  // ---- The little shadow
  // What he does she does a moment later, and a little wrong.
  function copy(dt,b){
    const f=b.fun,mew=b.meow||0;
    if(b.air&&!was.air)echo.push({t:.30,what:'hop'});
    if(mew>.25&&was.mew<=.25&&time-mewed>1){mewed=time;echo.push({t:.62,what:'pi'})}
    if(b.swat>.3&&!(was.swat>.3))echo.push({t:.4,what:'swat'});
    const flop=b.flop>.5;if(flop&&!was.flop)echo.push({t:.35,what:'flop'});
    const tw=f&&f.twist>0;if(tw&&!was.twist)echo.push({t:.7,what:'shake'});
    was.air=b.air;was.mew=mew;was.swat=b.swat||0;was.flop=flop;was.twist=tw;
    for(let i=0;i<echo.length;){
      const e=echo[i];e.t-=dt;if(e.t>0){i++;continue}
      echo.splice(i,1);
      if(k.on>.5){if(e.what==='pi')pi(1);continue}
      if(e.what==='hop'){if(hop(1+.25*random())&&random()<.3)k.spin=random()<.5?1:-1}
      else if(e.what==='pi'){k.sing=.7;pi(1)}
      else if(!gag||gag.name!==e.what)gag={name:e.what,t:0,T:e.what==='flop'?1.5:e.what==='shake'?1.5:.7,copy:true}
    }
  }
  // Little jokes while he stands about. `u` runs from 0 to 1.
  const gags={
    // Down on her belly, and she means it.
    flop(u,t,dt,b){k.pose='crouch';k.squash=-.35*hold(u,0,.6,.1,.3);k.kick=.5*hold(u,.1,.7);k.wide=1},
    // She shakes herself so hard that she sits down.
    shake(u,t,dt,b){k.pose=u<.62?'stand':'sit';k.twist=hold(u,.05,.62,.1,.1);k.shut=k.twist;k.squash=-.35*bump(u,.6,.8);k.wide=u>.7?1:0;k.crest=.7*ramp(u,.5,.7)},
    swat(u,t){k.pose='sit';k.box=bump(u,.1,.7);k.wide=.6},
    // Up at him, with the head on one side.
    gaze(u,t,dt,b){k.pose='sit';face(b,dt);k.look=1;k.tilt=.35*sin(t*1.7)*hold(u,.1,.9);k.nod=.28;if(u>.55&&!gag.told){gag.told=true;k.sing=.6;pi(0,.7)}},
    // Her own tail is a stranger. Round and round, and then everything goes on turning.
    own(u,t,dt){
      k.pose='stand';const w=hold(u,.12,.62,.08,.1),h=k.heading;k.speed=1.6*w;k.heading+=11.5*w*dt;k.x+=sin(h+PI/2)*.5*w*dt;k.z+=cos(h+PI/2)*.5*w*dt;k.turn=1.1*hold(u,.02,.62,.08);
      if(u>.66){k.pose='sit';k.speed=0;k.tilt=.4*sin(t*7)*(1-ramp(u,.75,1));k.wide=1;k.yaw=.2*sin(t*5)*(1-ramp(u,.7,1))}
    },
    // The most interesting thing in the world is the tip of his tail.
    tail(u,t,dt,b){
      const q=spots.tail;if(!q.ok){k.pose='sit';face(b,dt);return}
      const x=q.x-k.x,z=q.z-k.z,d=hypot(x,z)||1;face(q,dt,14);k.wide=1;k.wag=1;
      // High up in the air: on her hind legs, and two little jumps that are far too small.
      if(q.y>.30){
        const h=b.heading,px=b.x-sin(h)*.44+cos(h)*.10*side,pz=b.z-cos(h)*.44-sin(h)*.10*side,l=hypot(px-k.x,pz-k.z);
        if(l>.05)go(px,pz,1.4,dt);else calm(dt);
        const j=max(0,sin((u-.42)*PI*7))*hold(u,.42,.86,.02);k.pose=l>.12?'stand':'beg';k.look=1;k.nod=.45;k.up=.13*j;k.leap=.6*j;k.paws={h:boss,part:'tail'};k.grab=.9*hold(u,.3,.9,.08);k.squash=.2*j;return
      }
      if(u<.3){k.pose='crouch';k.wag=1;k.yaw=.12*sin(t*21)*ramp(u,.1,.25);if(d>.34)go(q.x-x/d*.3,q.z-z/d*.3,.8,dt)}
      else{if(d>.2)go(q.x-x/d*.17,q.z-z/d*.17,1.6,dt);else calm(dt);k.pose='beg';k.paws={h:boss,part:'tail'};k.grab=.95*hold(u,.34,.9,.06,.1);k.mouth=.4*bump(u,.5,.8)+.3*bump(u,.7,.9);k.squash=.15*sin(t*13)*k.grab}
    },
    // On her back with all paws in the air: look, no hands!
    belly(u,t){const w=hold(u,.06,.9,.14,.16);k.roll=(gag.way||1)*PI*w;k.pose=w>.15?'back':'sit';k.kick=.8*hold(u,.2,.8);k.wide=.5;k.mouth=.35*bump(u,.3,.7);k.turn=.5*sin(t*2)},
    wash(u,t){k.pose='sit';k.wash=hold(u,.05,.92,.1)},
    // Too tired for one more step.
    tired(u,t,dt,b){k.pose='sit';face(b,dt,5);k.droop=.7;k.shut=.55*bump(t%2.2,.9,1.7);k.nod=.12;k.mouth=k.sing>0?.9:0}
  };
  function idle(dt,b){
    gagAt-=dt;
    if(!gag&&gagAt<=0){
      const list=['gaze','own','tail','belly','wash','gaze'].filter(n=>n!==lastGag&&!(n==='tail'&&!spots.tail.ok)),n=list[floor(random()*list.length)];
      lastGag=n;gag={name:n,t:0,T:{gaze:2.6,own:3.1,tail:3.6,belly:3.2,wash:3}[n],way:random()<.5?1:-1};gagAt=4+random()*5
    }
  }
  function play(dt,b){
    if(!gag)return false;
    gag.t+=dt;const u=gag.t/gag.T;if(u>=1){gag=null;return false}
    calm(dt);gags[gag.name](u,gag.t,dt,b);return true
  }
  // The way he came, a point every seven centimetres.
  function track(b){
    if(!trail.length||gap(b,trail[0])>.07){trail.unshift({x:b.x,z:b.z});if(trail.length>90)trail.pop()}
  }
  function behind(b,far){
    let left=far-gap(b,trail[0]);
    for(let i=1;i<trail.length;i++){const l=gap(trail[i-1],trail[i]);if(l>=left){const u=max(0,left)/(l||1);return {x:mix(trail[i-1].x,trail[i].x,u),z:mix(trail[i-1].z,trail[i].z,u)}}left-=l}
    return null
  }
  function follow(dt){
    const b=bodyOf(boss),j=pet(boss),d=gap(k,b);k.seen=true;k.dark=0;
    if(!about(boss)){leave();return}
    track(b);copy(dt,b);
    // He has been carried off, or jumped from one place to another.
    if(d>11){appear(b);return}
    const p=walk.games&&walk.games.post(b)||j.den&&under(b,j.den);if(!j.den)nook.a=9;if(p){below(dt,b,p);return}
    if(stuck>2.2){stuck=0;const q=behind(b,.6);if(q&&free(q.x,q.z,.06)){k.x=q.x;k.z=q.z}}
    // He sits on Lili, or in the spruce: up after him, or she waits below and looks up.
    if(j.on&&!j.arc&&d<1.6&&!k.air){ride(true,'tower');return}
    const away=b.perch||b.y>.3&&!b.air,pace=b.pace||0;
    if(fear>0){if(!away&&pace<.3&&d<4&&cower(dt,b))return;fear=0}
    if(pace>.3||d>1.15&&!away){
      stand=0;if(gag&&!gag.copy&&gag.name!=='tired')gag=null;
      if(gag&&gag.name==='tired'){
        // Left behind on purpose? He is gone too far: after him, and up on his back at a run.
        if(d>1.9||k.sat>3.6){gag=null;k.dash=1}else{k.sat=(k.sat||0)+dt;play(dt,b);return}
      }
      // He is far ahead already: first after him.
      if(gag&&gag.copy&&d>1.2)gag=null;
      if(play(dt,b)&&gag&&gag.copy)return;
      const q=behind(b,b.air?.4:.52)||b,far=gap(k,q);
      const v=clamp(pace*1.02+(d-.52)*3.4,0,4.6)*min(1,far/.12);
      // Small ones do not trot, they gallop: a bounce with every bound.
      // A trunk or a corner in between: for a moment she looks for the way round it.
      if(stuck>.35&&!(detour>0)){detour=1.4;way=null}
      if((detour-=dt)>0&&d>.6)travel(q,max(v,1.6),dt,.2);else go(q.x,q.z,v,dt);
      if(!k.air&&k.speed>1)k.up=.022*abs(sin(time*13));
      k.pose='stand';k.look=pace<1.4?1:0;k.wag=.6;tired+=k.speed*dt;
      if(b.creep>.3){k.pose='crouch';k.wide=1}
      if(k.dash){if(d<.75&&!b.air&&!busy(boss)){k.dash=0;ride(true)}}
      else if(tired>19&&!film&&!busy(boss)&&!j.on&&(settled()||gap(b,tree)>9)){tired=0;k.sat=0;gag={name:'tired',t:0,T:9};k.sing=.7;pi(2);say('tired')}
      return
    }
    // He stands: beside him, on the side of the lens, and she looks up.
    stand+=dt;
    if(gag&&gag.name==='tired'){play(dt,b);if(gag&&gag.t>4.2&&mine(boss)&&!busy(boss)){gag=null;ride(true)}return}
    if(b.creep>.3){k.pose='crouch';k.wide=1;k.yaw=.12*sin(time*19)*(b.wiggle||0);calm(dt);k.heading+=turn(k.heading,b.heading)*ease(dt,6);return}
    const e=walk.glance;if(e&&stand<.1){const s=cos(b.heading)*e.x-sin(b.heading)*e.z;side=s>0?1:-1}
    const s=sin(b.heading),c=cos(b.heading),q={x:b.x+s*.16+c*.36*side,z:b.z+c*.16-s*.36*side};
    if(!open(q.x,q.z,.09)){side=-side;q.x=b.x+s*.16+c*.36*side;q.z=b.z+c*.16-s*.36*side}
    if(!away&&!gag&&gap(k,q)>(k.settledIn?.3:.06)&&open(q.x,q.z,.07)){k.settledIn=false;go(q.x,q.z,min(1.7,.2+gap(k,q)*4),dt);k.pose='stand';k.look=1;return}
    k.settledIn=true;
    if(play(dt,b))return;
    calm(dt);k.pose='sit';k.look=1;face(b,dt,5);if(away){k.nod=.35;k.wide=.4}
    idle(dt,b)
  }

  // ---- Lili has barked, see fright.js. Up she goes and behind his legs, on the side where Lili is not,
  // and then one eye comes out on the left, and one on the right. Without him the safest place of all
  // is under the belly of the one who has barked.
  let fear=0,dread=0;
  function bark(a){
    if(!k.seen||film)return;
    if(mode==='court'){if(court)court.duck=.5;pi(0,.5);return}
    if(mode==='hide'){quiet=max(quiet,3.5);called=0;fear=1.4;dread=0;return}
    if(gap(a,k)>7||mode==='run'||mode==='down')return;
    if(mode==='sleep'){k.sleepOn='';k.seat=null;k.on=0;settle(bodyOf(boss)||a);mode='follow';trail=[]}
    if(fear<=0||dread>1.2){dread=0;pi(0,.7);gag=flip=null;if(mode==='follow'||mode==='home')hop(1.15)}
    fear=mode==='ride'?1.6:4.6;tired=min(tired,8)
  }
  const shiver=u=>{k.crest=u;k.wide=1;k.yaw+=.05*sin(time*46)*u};
  // `b`: the one who leads her, or nobody.
  function cower(dt,b){
    fear-=dt;dread+=dt;
    if(dread<.34){calm(dt);shiver(1);k.pose='stand';return true}
    const near=gap(dog,k)<8,there=dread>1.1,u=(dread-1.1)%1.7,peep=there?hold(u,.25,1.45,.22,.16):0,left=floor((dread-1.1)/1.7)%2?1:-1;
    let hx,hz;
    if(b){
      const l=gap(b,dog)||1,ux=near?(b.x-dog.x)/l:-sin(b.heading),uz=near?(b.z-dog.z)/l:-cos(b.heading),w=.24*peep*left;
      hx=b.x+ux*.27+uz*w;hz=b.z+uz*.27-ux*w;
      if(!open(hx,hz,.07)){hx=b.x+uz*.24*side;hz=b.z-ux*.24*side;if(!open(hx,hz,.06))return false}
    }else{const w=.23*peep-.04;hx=dog.x+sin(dog.heading)*w;hz=dog.z+cos(dog.heading)*w}
    const d=hypot(hx-k.x,hz-k.z);
    if(d>(there?1:.5)){
      if(b)go(hx,hz,3.6,dt,18);else travel({x:hx,z:hz},3.6,dt,.2);
      k.pose='stand';shiver(.8);k.droop=.8;if(!k.air)k.up=.026*abs(sin(time*13));dread=min(dread,1.09);return true
    }
    k.x+=(hx-k.x)*ease(dt,there?9:14);k.z+=(hz-k.z)*ease(dt,there?9:14);k.speed=d>.05?.5:0;
    if(b)face(near?dog:b,dt,10);else k.heading+=turn(k.heading,dog.heading)*ease(dt,12);
    k.pose='crouch';k.droop=1-peep;k.crest=.5*(1-peep);k.wide=1;k.look=b?1:0;k.nod=.16*peep;k.tilt=.2*left*peep;if(!b)k.turn=.6*left*peep;
    if(fear<=0){hop(.8);k.sing=.5;pi(1,.7);trail=[]}
    return true
  }

  // He is up in the spruce: not where the snow comes down, but beside it, where she sees both. All
  // of it comes from the side he sits on, so she stands in the same place on every screen.
  const nook={x:0,z:0,a:9};
  function under(b,den){
    const a=atan2(b.x-spruce.x,b.z-spruce.z);
    if(abs(turn(a,nook.a))>.2){
      nook.a=a;let best=-9;const land={x:spruce.x+sin(a)*2.53,z:spruce.z+cos(a)*2.53},her=den.girl||girl,off=den.off||dog;
      // On the side of the girl: on the other one Lili comes and goes.
      for(const w of [.42,-.42,.34,-.34,.55,-.55,.8,-.8,1.05,-1.05])for(const r of [3.5,3.25,2.8]){
        const q={x:spruce.x+sin(a+w)*r,z:spruce.z+cos(a+w)*r};if(!open(q.x,q.z,.14)||gap(q,land)<1.15)continue;
        const v=min(gap(q,her),.75)+min(gap(q,off),2)*.8-1.2*abs(w);if(v>best){best=v;nook.x=q.x;nook.z=q.z}
      }
      if(best===-9){nook.x=spruce.x+sin(a+.8)*3.4;nook.z=spruce.z+cos(a+.8)*3.4}
    }
    return nook
  }
  // Up there she cannot go: on the shed, on the rolling ball, on the hat of the snowman. She finds
  // herself a place in the first row, looks up, squeaks, and jumps for joy when he comes down.
  function below(dt,b,p){
    trail=[];k.settledIn=false;stand=0;if(gag&&!gag.copy)gag=null;tired=min(tired,6);
    const high=b.y>1;if(k.high&&b.y<.75&&!k.air){hop(1.3);k.sing=.6;pi(1)}if(high)k.high=true;else if(b.y<.75)k.high=false;
    if(gap(k,p)>(k.posted?.34:.12)){k.posted=false;if(!travel(p,min(4,1.6+gap(k,p)*2),dt,.1)){k.pose='stand';k.wag=.6;k.look=.6;if(!k.air&&k.speed>1)k.up=.022*abs(sin(time*13))}return}
    // Down comes the snow, on somebody else: she jumps, squeaks and shakes herself as well.
    const heap=pet(boss).heap;if(heap&&heap!==k.heap){hop(1.3);k.sing=.6;pi(1);if(heap.hit)echo.push({t:1.6,what:'shake'})}k.heap=heap;
    for(let i=0;i<echo.length;){const e=echo[i];if((e.t-=dt)>0){i++;continue}echo.splice(i,1);if(e.what==='shake')gag={name:'shake',t:0,T:1.5,copy:true}}
    k.posted=true;if(play(dt,b))return;
    calm(dt);face(b,dt,6);k.pose=sin(time*.8)>.5&&high?'beg':'sit';k.look=1;k.nod=.4;k.wide=.6;k.wag=.8;
    if((k.calls=(k.calls||0)-dt)<0){k.calls=4+random()*4;k.sing=.6;pi(0,.6)}
  }

  // ---- On his back
  function ride(on,how,loud=true){
    if(on){
      // The word may come late: he is up on the roof already.
      if(mode==='ride'||film||!about(boss)||bodyOf(boss).y>.6||walk.games&&walk.games.post(bodyOf(boss)))return false;
      mode='ride';rideFor=0;gag=flip=null;k.air=false;k.vy=0;k.boards=0;k.tower=how==='tower';k.from={x:k.x,z:k.z,y:k.y};k.seat={h:boss,part:'back',f:-.015,up:.0};k.on=0;tired=0;say('hopon');pi(1,.8)
    }else{
      if(mode!=='ride')return false;
      const b=bodyOf(boss);mode='down';k.boards=0;let q=null;
      for(const s of [side,-side])for(const f of [.05,-.3,.3]){const h=b.heading,p={x:b.x+sin(h)*f+cos(h)*.40*s,z:b.z+cos(h)*f-sin(h)*.40*s};if(!q&&open(p.x,p.z,.08))q=p}
      k.to=q||{x:b.x,z:b.z};say('hopoff')
    }
    if(loud&&mine(boss))tell(RIDE,on?1:0,how==='tower'?1:0);return true
  }
  function riding(dt){
    const b=bodyOf(boss),j=pet(boss);k.seen=true;k.dark=0;
    if(!about(boss)||j.den||j.arc&&k.boards>=1){k.x=b?b.x:k.x;k.z=b?b.z:k.z;k.on=0;k.seat=null;mode='follow';trail=[];k.y=floorY;if(!free(k.x,k.z,.06)&&b)settle(b);return}
    track(b);copy(dt,b);rideFor+=dt;k.boards=min(1,k.boards+dt/.46);
    const u=k.boards;k.on=ramp(u,.12,1);k.up=.30*sin(PI*u)*(u<1?1:0);k.x=mix(k.from.x,b.x,ramp(u,0,1));k.z=mix(k.from.z,b.z,ramp(u,0,1));k.heading+=turn(k.heading,b.heading)*ease(dt,u<1?12:30);
    k.speed=0;k.leap=u<1?hold(u,.05,.95,.12):b.air?.75:0;
    // Flat on his back with both paws round his neck; at a run she bounces, in the air she flies.
    const v=min(1,(b.pace||0)/2.4),t=time*13;
    if(u>=1){
      k.pose=v>.15||b.air?'crouch':'sit';k.up=v*.026*abs(sin(t*.5))+(b.air?.012:0);k.pitch=.10*v*sin(t);k.wide=b.air?1:.5*v;k.mouth=b.air?.7:0;k.wag=1;k.look=1;k.droop=.5*v;
      k.turn=v<.15?.7*sin(time*.9):0;k.tilt=.12*v*sin(t*.5);
      if(v<.1&&rideFor>4&&sin(time*.35)>.3){k.pose='loaf';k.shut=.8}
    }
    if(fear>0){fear-=dt;dread+=dt;k.pose='crouch';k.droop=1;shiver(hold(fear,0,1.6,.4,.1));k.squash=-.2*hold(fear,.3,1.6,.3,.1);k.up+=.05*bump(dread,0,.25)}
    if(film)return;
    // She has seen the lime tree. The last steps to her mother she goes on her own paws.
    if(!settled()&&found()&&u>=1&&mine(boss)&&!b.air&&gap(b,tree)<4.2){ride(false);k.sing=.7;pi(2);return}
    // He goes where she cannot: every screen lets her down by itself. A leap comes first.
    if(walk.games&&walk.games.post(b)){if(!b.air||b.y>.6)ride(false,'',false);return}
    // Long enough, or he has something better to do.
    const idleFor=(b.pace||0)<.1?(k.lazy=(k.lazy||0)+dt):k.lazy=0;
    if(k.tower){if(!j.on&&!j.arc)ride(false)}
    else if(mine(boss)&&u>=1&&(rideFor>24&&idleFor>.3||idleFor>6&&rideFor>9||b.creep>.3||j.on))ride(false)
  }
  function getDown(dt){
    k.seen=true;k.boards=min(1,k.boards+dt/.4);const u=k.boards;k.on=1-ramp(u,0,.8);k.up=.16*sin(PI*u);k.x=k.to.x;k.z=k.to.z;k.leap=hold(u,.05,.95,.12);k.speed=0;
    if(u>=1){k.seat=null;k.on=0;mode='follow';trail=[];k.land=.24;gagAt=2;settle(bodyOf(boss))}
  }
  function settle(b){if(!open(k.x,k.z,.06)&&b){for(const r of [.35,.6,.9,1.3,1.8])for(let i=0;i<12;i++){const q={x:b.x+sin(i*PI/6)*r,z:b.z+cos(i*PI/6)*r};if(open(q.x,q.z,.09)){k.x=q.x;k.z=q.z;return}}}}
  // Asleep until he moves; then a yawn, and after him.
  function sleeping(dt){
    const b=bodyOf(boss);k.seen=true;slept+=dt;
    if(k.sleepOn==='dog'){
      // On top of Lili, who does not dare to move.
      k.seat={h:'dog',part:'crown',f:-.02,up:-.02};k.on=1;k.pose='nap';k.shut=1;k.heading+=turn(k.heading,dog.heading)*ease(dt,20);k.x=dog.x;k.z=dog.z;
      if(dog.pace>.25||dog.air||slept>24||!about(boss)){k.sleepOn='';k.seat=null;k.on=0;settle(dog);mode='follow';gag={name:'shake',t:0,T:1.5};trail=[]}
      return
    }
    k.pose='nap';k.shut=1;k.purr=0;calm(dt);if(slept%6<dt&&slept>1)say('zzz');
    if(!about(boss)||gap(k,b)>1.1||b.pace>.6||slept>24){mode='follow';trail=[];gag={name:'gaze',t:0,T:1.4,copy:true};k.sing=.8;pi(2,.7)}
  }
  // From behind a bush to him, at a gallop; she cannot brake.
  function running(dt){
    const b=bodyOf(boss);k.seen=true;k.dark=0;
    if(!about(boss)){leave();return}
    const d=gap(k,b);k.pose='stand';k.wag=1;k.wide=.6;
    if(walk.games&&walk.games.post(b)){mode='follow';trail=[];return}
    if(travel(b,4.1,dt,.62)||d<.62){mode='follow';trail=[];if(k.speed>1.4)flip={t:0,time:.6,n:1};pi(1);say('hello');gagAt=1.6}
    if(!k.air&&k.speed>1)k.up=.026*abs(sin(time*13))
  }
  // Her cat has gone: a moment on her own, then back to where she lives.
  function leave(){bareAll();boss='';film=null;gag=null;const c=cats()[0]||['cat','red'].filter(about)[0];if(c){lead(c);mode='follow';return}mode='alone';out=0;k.on=0;k.seat=null;k.y=floorY}
  function alone(dt){
    k.seen=true;out+=dt;k.pose='sit';calm(dt);k.look=1;k.turn=.8*sin(time*1.3);
    const c=cats()[0];if(c){lead(c);mode='follow';return}
    if(out>3.5)settled()?toHome():toNest()
  }
  function atHome(dt){
    k.seen=true;k.dark=0;if(fear>0){if(gap(dog,k)<4.5&&dog.pace<.25&&!dog.air&&cower(dt,null))return;fear=0}
    // From under Lili back to where she lives.
    if(gap(k,home)>.3&&!cats().length){travel(home,1.8,dt,.2);k.pose='stand';k.wag=.6;return}
    k.speed=0;const m=musya();if(play(dt,m||girl))return;
    calm(dt);k.pose='sit';k.look=1;const a=[girl,dog].sort((p,q)=>gap(p,k)-gap(q,k))[0];if(gap(a,k)<6)face(a,dt,4);
    gagAt-=dt;if(gagAt<=0){const list=['own','belly','wash','gaze'].filter(n=>n!==lastGag),n=list[floor(random()*list.length)];lastGag=n;gag={name:n,t:0,T:3,way:1};gagAt=5+random()*5}
    const c=cats()[0];if(c){lead(c);gap(bodyOf(c),k)<14?mode='run':appear(bodyOf(c))}
  }

  // ---- What he would like now. After the quest something small and different every time.
  function fulfil(id){if(want&&want.id===id){want=null;rest=9+random()*7}}
  const old=['ride','den','bench','birds'];
  // Everything once before anything comes a second time.
  const bags=[[],[]];
  function draw(n,all){
    const bag=bags[n],can=q=>(q!=='crown'||gap(dog,cat)<9&&!walk.away(dog)&&!taken(dog))&&(q!=='ride'||!(walk.crew&&walk.crew.engaged()))&&!(walk.tom.resting&&walk.tom.resting(q));
    if(!bag.some(can)){bag.length=0;for(const q of all)bag.splice(floor(random()*(bag.length+1)),0,q);if(bag[0]===lastWish)bag.push(bag.shift())}
    const i=bag.findIndex(can);return i<0?all[0]:bag.splice(i,1)[0]
  }
  let lastWish='';
  function dream(){
    // One with her, one of his old ones, and so on.
    const n=turnNo++%2,id=lastWish=draw(n,n?old:Object.keys(plays));
    want={id,old:n===1,first:turnNo===1};wantFor=0;return want
  }
  // The old jokes come round again: whoever does one, has done it.
  function heeded(){
    const t=walk.tom;if(!want||!want.old||!t)return;
    if(want.id==='ride'&&t.on||want.id==='den'&&t.den||want.id==='bench'&&cat.floor>.3&&!cat.air||want.id==='birds'&&walk.hunt&&walk.hunt.on)fulfil(want.id)
  }
  function wish(){
    const h=me();if(!isCat(h)||!about(h))return null;
    // In the middle of it nobody thinks of anything else.
    if(film?film.mine&&film.h===h:mode==='court'&&boss===h)return {id:'kitten',icon:film&&plays[film.kind]?plays[film.kind][1]:found()?'kitten-mama':'kitten-ears',at:k,rank:0,quiet:true,say:'Пуговка!'};
    if(film||mode==='court')return null;
    if(!found()){
      if(mode!=='hide'||time<4.6)return null;
      return {id:'kitten',icon:'kitten-ears',at:nest.stand,rank:1,say:'Кто-то пищит за сарайчиком!'}
    }
    if(boss!==h)return null;
    // She runs after him and looks for her mother: nothing else is as important as that.
    if(!settled())return {id:'kitten',icon:'kitten-mama',at:stood2(laps[0]),rank:0,say:'Пуговке пора к маме!'};
    if(!want)return null;
    const at=want.old?walk.tom.place(want.id):k;
    return {id:want.old?want.id:'kitten',icon:want.old?walk.tom.pranks.filter(q=>q.id===want.id)[0].icon:plays[want.id][1],at,rank:want.first?1:2,say:want.old?'':'Поиграй с Пуговкой!'}
  }
  // ---- The yellow button
  const ready=()=>mode==='follow'&&!k.air||mode==='sleep'||mode==='ride';
  const scene=(kind,extra)=>Object.assign(kit=>act(kit,kind,extra),{tom:true});
  function offers(lead){
    const h=me(),a=bodyOf(h);if(film||!a||lead!==a||a.air)return none;
    if(isCat(h)){
      const j=pet(h);if(!j||!j.out||j.arc||j.den||a.y>.15||a.perch)return none;
      if(mode==='hide'&&!settled()&&gap(a,nest)<3.6)return [{id:'kitten-peek',label:'Заглянуть',icon:'kitten-ears',at:nest,range:3.6,bias:-8,scene:scene(found()?'meet':'peek')}];
      const m=musya();
      if(boss!==h||!ready()&&!(mode==='down'&&!settled()))return none;
      const list=[];
      if(!settled()){
        if(m&&gap(a,tree)<6)list.push({id:'kitten-mama',label:'К маме!',icon:'kitten-mama',at:tree,range:6,bias:-14,scene:scene('mama')});
        else if(gag&&gag.name==='tired')list.push({id:'kitten-ride',label:'На спинку!',icon:'kitten-ride',at:k,range:4,bias:-9,tap(){gag=null;ride(true)}});
        return list
      }
      if(gag&&gag.name==='tired')list.push({id:'kitten-ride',label:'На спинку!',icon:'kitten-ride',at:k,range:4,bias:-9,tap(){gag=null;ride(true)}});
      // After each of her games she plays by herself for a while, and the bubble leads on.
      else if(!j.on&&mode!=='ride'&&calmFor<=0){
        const id=want&&!want.old?want.id:again();
        if((id!=='crown'||!walk.away(dog)&&!taken(dog)&&gap(dog,a)<9)&&roomy(a))list.push({id:'kitten-play',label:plays[id][0],icon:plays[id][1],at:k,range:1.7,bias:want&&!want.old?-2.4:1.9,scene:scene(id)})
      }
      return list
    }
    if(!k.seen||mode==='hide'||mode==='court'||mode==='ride'||mode==='down'||mode==='run'||gap(a,k)>2||k.air||k.y>.2)return none;
    if(mode==='sleep'&&k.sleepOn)return none;
    if(h==='girl')return [{id:'kitten-pet',label:'Погладить',icon:'heart',face:'kitten-icon',at:k,range:1.7,bias:-1.2,scene:scene('pet')}];
    return [{id:'kitten-sniff',label:'Понюхать',icon:'nose',face:'kitten-icon',at:k,range:1.7,bias:-1.2,scene:scene('sniff')}]
  }
  // Where there is no room for two there is no button either. Asked anew after a step or two.
  const space2={x:1e9,z:0,at:-9,ok:false};
  function roomy(a){if(gap(a,space2)>.3||time-space2.at>2&&!space2.ok){space2.x=a.x;space2.z=a.z;space2.at=time;space2.ok=!!plan(a,'roll')}return space2.ok}
  // Without a wish the button still has a game, the next one after the last.
  let next=0;const again=()=>['tail','roll','song','nap'][next%4];

  // ---- My own part: up to her, then the film, and nobody in the picture.
  function* act(kit,kind,extra=0){
    const h=me(),a=bodyOf(h),cat1=isCat(h);
    if(film||!a)return;
    if(kind==='pet'||kind==='sniff'){
      const from=mode;kit.lock(h==='girl',h==='dog',6,true,false);a.goal=null;
      const reach=h==='girl'?.52:.60;
      for(let t=0;t<4&&gap(a,k)>reach+.05;){const dt=yield;t+=dt;const d=gap(a,k)||1,q={x:k.x+(a.x-k.x)/d*reach,z:k.z+(a.z-k.z)/d*reach};if(kit.go(a,nav.valid(q.x,q.z,a.radius)?q:k,2.1,dt,.06))break}
      if(gap(a,k)>1.1||film)return;
      kit.lock(h==='girl',h==='dog',6,false,false);yield* kit.look(a,k,.2);
      if(film)return;
      start(kind,h);film.back=from==='sleep'?'follow':from;yield* attend(kit,h);return
    }
    kit.lock(true,true,7,true,true);a.goal=girl.goal=dog.goal=null;
    // Off with the feather of the last hunt, before the lens comes close.
    if(a.plume>.9)a.plume=.9;
    const peek=kind==='peek'||kind==='meet'&&mode==='hide',which=kind==='mama'?lapFor(a):0,C=kind==='mama'?stood2(laps[which]):peek?nest.stand:null;
    // Among benches and bins, or right beside a drift, there is no room for two to play: a few steps
    // aside first, to where the lens sees both of them. `extra` says from where, on every screen.
    const aside=C?null:plan(a,kind);if(!C&&!aside)return;
    if(aside)extra=round(aside.yaw*100)/100||.01;if(kind==='mama')extra=which;
    const posts=peek?{girl:nest.girl,dog:nest.dog}:kind==='mama'?places({x:(C.x+laps[which].x)/2,z:(C.z+laps[which].z)/2},-laps[which].yaw):places(aside,-aside.yaw);
    posted=posts;
    if(C){
      // The last steps are his own: a thumb still on the stick must not turn him back at the door.
      kit.lock(true,true,7,gap(a,C)>2.6,true);
      // To her mother she runs on her own paws.
      if(kind==='mama'&&mode==='ride')ride(false);
      for(let t=0;t<9;){const dt=yield;t+=dt;walkOn(kit,dt);if(kit.go(a,C,2.4,dt,.06))break}
      if(gap(a,C)>.6)return;
      kit.lock(true,true,7,false,true);const to=peek?nest:laps[which];
      yield* kit.wait(.22,(u,dt)=>{kit.face(a,to,dt,16);walkOn(kit,dt)});
      if(kind==='mama')for(let t=0;t<1.6&&(mode!=='follow'||k.air||gap(k,a)>.8);){if(mode==='ride')ride(false);const dt=yield;t+=dt;walkOn(kit,dt)}
    }else{
      if(gap(a,aside)>.12)for(let t=0;t<3.4;){const dt=yield;t+=dt;walkOn(kit,dt);if(kit.go(a,aside,2.4,dt,.08))break}
      // She comes to him: it is only a step. Meanwhile he turns to where the lens will be.
      kit.lock(true,true,7,false,true);const to={x:0,z:0};
      for(let t=0;t<1.8&&(t<.24||t<1.3&&!posts.clear()||abs(turn(a.heading,aside.heading))>.12||mode==='ride'||mode==='down'||mode==='sleep'||gap(k,a)>.7||k.air);){
        if(mode==='ride')ride(false);if(mode==='sleep'){mode='follow';k.on=0;k.seat=null;settle(a)}
        const dt=yield;t+=dt;walkOn(kit,dt);to.x=a.x+sin(aside.heading);to.z=a.z+cos(aside.heading);kit.face(a,to,dt,12)
      }
      if(kind==='crown'&&!(yield* lieDown(kit,a))){kind='nap';extra=0;const q=plan(a,kind);if(!q||gap(q,a)>.1)return;extra=round(q.yaw*100)/100||.01;for(let t=0;t<.3;){const dt=yield;t+=dt;to.x=a.x+sin(q.heading);to.z=a.z+cos(q.heading);kit.face(a,to,dt,14)}}
    }
    if(kind==='crown')for(let t=0;t<1&&!posted.clear();){const dt=yield;t+=dt;walkOn(kit,dt)}
    if(film)return;
    if(!start(kind,h,extra))return;
    yield* attend(kit,h);
    if(kind==='peek'&&mode==='court'){
      // Now it is played for real: the stick may still take him away.
      kit.lock(true,true,7,true,true);
      while(mode==='court'||film){const dt=yield;walkOn(kit,dt);if(film)kit.lock(true,true,7,false,true)}
    }
    next++
  }
  let posted=null;
  function walkOn(kit,dt){
    const p=posted;if(!p)return;
    for(const [a,q] of [[girl,p.girl],[dog,p.dog]])if(q&&!walk.away(a)&&a!==walk.lead()&&!(film&&film.kind==='crown'&&a===dog)&&kit.go(a,q,2.3,dt,.14))kit.face(a,k,dt,5)
  }
  // Until the film is over. A thumb that pushes for a good while has seen enough.
  function* attend(kit,h){
    const no=film?film.no:0;held=0;
    while(film&&film.no===no){
      const dt=yield;walkOn(kit,dt);held=push>.5?held+dt:0;
      if(held>1.5&&film&&film.t>1){tell(CUT);end(true)}
    }
  }
  // Lili comes and sits down in front of him, if she is free to do so.
  function* lieDown(kit,a){
    if(walk.away(dog)||dog.air||walk.treasure)return false;
    let q=null;for(let i=0;i<16&&!q;i++){const h=a.heading+(i%2?1:-1)*Math.ceil(i/2)*PI/8,p={x:a.x+sin(h)*.95,z:a.z+cos(h)*.95};if(open(p.x,p.z,.28)&&nav.clear(a,p))q=p}
    if(!q)return false;
    posted=Object.assign({},posted,{dog:null});
    for(let t=0;t<4;){const dt=yield;t+=dt;walkOn(kit,dt);kit.face(a,q,dt,5);if(kit.go(dog,q,2.3,dt,.08))break}
    if(gap(dog,q)>.35)return false;
    yield* kit.wait(.35,(u,dt)=>{kit.face(dog,a,dt,12);kit.face(a,dog,dt,12)});return true
  }
  // Where the others stand: out of the picture, behind the lens or far to one side. `l` is the
  // side the lens looks from: nobody stands or walks before the glass.
  function places(c,l){
    const front=(x,z)=>{x-=c.x;z-=c.z;return x*sin(l)+z*cos(l)>-.5&&abs(x*cos(l)-z*sin(l))<1.35};
    const bad=(a,p)=>{let n=0;for(let i=1;i<=6;i++)if(front(a.x+(p.x-a.x)*i/6,a.z+(p.z-a.z)*i/6))n+=i===6?9:1;return n};
    const pick=(a,no)=>{
      if(gap(a,c)>2.2&&gap(a,c)<6&&!front(a.x,a.z)&&!(no&&bad(a,no)))return {x:a.x,z:a.z};
      const h=atan2(a.x-c.x,a.z-c.z);let best={x:a.x,z:a.z},cost=1e9;
      for(const r of [2.7,3.1,2.4])for(const s of [0,.4,-.4,.8,-.8,1.3,-1.3,1.9,-1.9,2.6]){
        const p={x:c.x+sin(h+s)*r,z:c.z+cos(h+s)*r};if(!open(p.x,p.z,.28)||no&&gap(p,no)<.8)continue;
        // Nor may the strap between the two hang before it.
        const v=bad(a,p)+abs(s)*.8+(no?1.5*bad(no,p):0);if(v<cost){cost=v;best=p}
      }
      return best
    },g=pick(girl);
    // `clear`: both of them have left the picture.
    return {girl:g,dog:pick(dog,g),clear:()=>[girl,dog].every(a=>walk.away(a)||a===dog&&posted&&!posted.dog||a===walk.lead()||!front(a.x,a.z)||gap(a,c)>3.4)}
  }

  // ---- Every small step
  function tick(dt,firm){
    if(!(dt>0))return;
    if(walk.guests&&walk.guests.little!==k)walk.guests.little=k;
    push=firm||0;time+=dt;calmFor=max(0,calmFor-dt);
    // In the middle of her films nobody needs the light under his paws, see winter-props.js.
    // One word now and then, so that a lost one does no harm: whose she is.
    if(boss&&mine(boss)&&found()&&walk.mate&&walk.mate.out&&(retold+=dt)>4){retold=0;tell(STATE,heroes.indexOf(boss),brave,turns)}
    if(walk.tom)walk.tom.staged=!!film&&film.h===walk.skin||mode==='court'&&boss===walk.skin;
    // Nothing is kept of the last picture but her place.
    const squash=k.land>0?-.30*sin(PI*k.land/.24):0;for(const n in still)k[n]=still[n];k.squash=squash;k.land=max(0,(k.land||0)-dt);
    k.sing=max(0,(k.sing||0)-dt);k.squeak=max(0,(k.squeak||0)-dt);
    // Somebody has to be there for her.
    if(!boss&&(mode==='hide'||mode==='home')&&found()&&cats().length){const c=cats().indexOf(fond)<0?cats()[0]:fond;boss=c;if(mine(c))tell(STATE,heroes.indexOf(c),brave,turns);if(mode==='home'&&gap(bodyOf(c),k)<14)mode='run';else if(mode==='hide'&&!settled()&&gap(bodyOf(c),k)<9){mode='run'}else appear(bodyOf(c))}
    if(mode==='hide'&&settled()&&!boss)toHome();
    const f=boss&&bodyOf(boss);
    if(film){if(!pet(film.h)&&isCat(film.h)||isCat(film.h)&&!about(film.h))end(true);else show(dt)}
    else if(mode==='hide')hide(dt);
    else if(mode==='court')wooing(dt);
    else if(mode==='follow')follow(dt);
    else if(mode==='ride')riding(dt);
    else if(mode==='down')getDown(dt);
    else if(mode==='run')running(dt);
    else if(mode==='sleep')sleeping(dt);
    else if(mode==='alone')alone(dt);
    else if(mode==='home')atHome(dt);
    if(!film){fly(dt);tumble(dt);dodge()}
    if(k.air){k.leap=1;k.wide=1;if(k.spin){k.yaw=k.spin*PI*2*clamp((k.y-floorY)*0+1-(k.vy+2.1)/4.2,0,1)}}else k.spin=0;
    if(k.sing>0){k.mouth=max(k.mouth,.9*sin(PI*min(1,k.sing/.6)));k.nod+=.3*sin(PI*min(1,k.sing/.6))}else if(k.squeak>0)k.mouth=max(k.mouth,.7*sin(PI*k.squeak/.42));
    // Boards are no air: whoever is mine walks round them.
    if(mode==='hide'||mode==='court'||film&&film.kind==='peek')for(const a of [girl,dog,cat])if(!walk.away(a)&&a.x>nest.x-.85&&a.x<nest.x+.45&&a.z>12.3&&a.z<13.12&&a.y<.3)a.z+=min(1.6*dt,13.12-a.z);
    // Whoever only steers gets there as well: he stands before her door, and things begin.
    if(!film&&!settled()&&(mode==='hide'||boss===me())){
      const h=me(),a=isCat(h)&&about(h)&&mine(h)&&bodyOf(h),at=a&&(mode==='hide'?gap(a,nest.stand)<.8?'peek':'':mode!=='court'&&found()&&gap(a,tree)<2.4?'mama':'');
      stay=at&&a===walk.lead()&&!walk.busy()&&!busy(h)&&!(walk.antics&&walk.antics.acting(h))?stay+dt*((a.pace||0)<.15?1:.35):0;
      if(stay>(at==='mama'?1.3:3.2)){stay=0;walk.play('guest',scene(at==='peek'&&found()?'meet':at))}
    }
    if(settled()&&boss===me()&&!film){
      heeded();rest=max(0,rest-dt);
      // The first small wish of a walk comes by itself, the others when he has nothing else in mind.
      if(!want&&rest<=0&&calmFor<=0&&mode==='follow'&&walk.tom&&(!turnNo||walk.tom.pranks.every(q=>q.done)))dream();
      if(want&&(wantFor+=dt)>40){want=null;rest=4}
    }
    return f
  }
  // The walk was stopped: everybody on his own feet, the step of the story stays.
  function release(){
    posted=null;
    if(film){const f=film;if(mine(f.h)){tell(CUT);end(true)}}
    if(mode==='court'){shy();quiet=4}
    if(mode==='down'){k.seat=null;k.on=0;mode='follow';trail=[];settle(bodyOf(boss))}
  }
  // What another player's game has said.
  function hear(hero,what,a,b,c){
    if(what===LEAD){if(!film)belongs(heroes[a])}
    else if(what===FILM){
      const kind=order[a],h=heroes[b];
      // The same word twice, or one that came late.
      if(!kind||!h||!bodyOf(h)||film&&film.kind===kind&&film.h===h&&film.t<1.5)return;
      if((kind==='pet'||kind==='sniff')&&mode==='hide')return;
      const from=mode;if(start(kind,h,c,false)&&film)film.back=from==='film'||from==='sleep'?'follow':from
    }
    else if(what===BRAVE){brave=clamp(floor(a),brave,3);if(mode==='court'&&court){court.last=court.t;court.since=0}}
    else if(what===CUT){if(film&&!film.mine)end(true)}
    else if(what===RIDE){if(isCat(hero)&&!mine(boss))belongs(hero);if(!mine(boss)&&(a?mode==='follow':mode==='ride'))ride(!!a,b?'tower':'',false)}
    // Of two calls at the same moment the newer one counts, everywhere the same, see `turns`.
    else if(what===MEW){if((b||0)>=turns||mode==='hide'){answer(heroes[a]);turns=max(turns,b||0)}}
    else if(what===STATE){
      const h=heroes[a],n=c||0;brave=max(brave,clamp(floor(b||0),0,3));if(!isCat(h))return;fond=h;
      if(boss===h){turns=max(turns,n);return}
      if(film||!found()||!about(h))return;
      // Two cats who both know her have come at the same time, each has called her his own. There is
      // only one of her: she stays with him who has called her last, or with the first of the two.
      if(boss&&(turns>n||turns===n&&heroes.indexOf(boss)<heroes.indexOf(h))){if(mine(boss)){retold=0;tell(STATE,heroes.indexOf(boss),brave,turns)}return}
      turns=n;belongs(h)
    }
  }
  // He does not wait for her at her door any more.
  function shy(h=boss){const b=bodyOf(h);if(b&&b.fun===mime)b.fun=null;if(b&&mine(h))b.creep=0;court=null;mode='hide';for(const q of k.touch)q.k=0;k.paws=null}
  // Somebody else leads her now.
  function belongs(h){
    if(!about(h)||boss===h)return;
    if(mode==='court')shy();
    boss=h;trail=[];gag=null;if(mode==='hide'&&found())appear(bodyOf(h));if(mode==='ride'||mode==='down'){k.on=0;k.seat=null;settle(bodyOf(h));mode='follow'}
  }
  // He has said «мяу»: she answers from her hole, or runs after him from now on.
  function answer(h){
    if(!isCat(h))return;
    if(mode==='hide'&&!settled()&&about(h)&&time-mewed>.5){mewed=time;called=.9;quiet=7;k.later=.55;echo.length=0;later=.5}
    else if(boss&&boss!==h&&about(h)&&!film&&mode!=='court'){lead(h);turns++;if(mode==='ride'||mode==='sleep'){k.on=0;k.seat=null;settle(bodyOf(h));mode='run'}else if(mode==='follow'&&gap(k,bodyOf(h))>2)mode='run'}
  }
  let later=0;const thing=[{x:0,y:0,z:0,r:38,tap(){calmFor=0;k.sing=.6;pi(1);if(!gag&&mode==='follow')gag={name:'belly',t:0,T:2.6,way:1}}}];
  if(walk.guests)walk.guests.little=k;
  return {settled,offers,wish,release,hear,bark,
    tick(dt,firm){if(later>0&&(later-=dt)<=0){pi(0,1);emit('ring',{x:nest.x+.3,z:nest.z})}tick(dt,firm)},
    // During her films a finger anywhere belongs to them; the stick is heard in attend().
    busy:()=>!!film&&film.mine&&film.h===me()||mode==='court'&&boss===me()&&mine(boss),
    prompt(){
      if(mode!=='court'||boss!==me()||film)return null;
      const c=court,w=boss==='cat';
      return {id:'kitten-court',label:w?'Мур-р!':'Хвостом!',icon:w?'kitten-purr':'kitten-swish',at:k,hop:c&&c.step<=0?2:0,tap:press}
    },
    // Friends led by the game keep out of the picture of another player.
    has(a){const f=film;return !!f&&(f.m===a||a!==walk.lead()&&(a===girl||a===dog)&&bodyOf(f.h)!==a&&!f.mine&&gap(a,k)<3.2)},
    jump(){if(film&&film.mine){pi(1,.6);return true}if(mode==='court'&&boss===me()){press();return true}return false},
    voice(who){if(isCat(who)&&about(who)){answer(who);tell(MEW,heroes.indexOf(who),turns);if(who===boss)calmFor=0;if(mode==='court'&&boss===who)press()}return false},
    tap(q){
      // `q` is null when the finger has met the sky or a wall: that is an answer worth as well.
      if(film&&film.mine){if(!q||gap(q,k)<1.2)say('love',{gain:.5});else pi(0,.5);return true}
      if(mode==='court'&&boss===me()){if(!q||gap(q,nest)<3){press();return true}return false}
      return false
    },
    things(){
      if(!k.seen||film)return none;
      if(mode==='hide'&&settled())return none;
      thing[0].x=k.x;thing[0].z=k.z;thing[0].y=k.y+k.up+.12+(k.on>.5?.4:0);return thing
    },
    view(){
      const h=me(),b=bodyOf(h);k.tall=spots.tall;
      if(film&&film.h===h&&film.mine){lens.free=false;films.lens(film,b,k,lens);return lens}
      if(mode==='court'&&boss===h&&mine(h)){lens.id='kitten'+filmNo;const q=(k.x+nest.stand.x+(boss==='red'&&!k.tall?.26:.04))/2;if(lens.id!==court.id){court.id=lens.id;lens.x=q;lens.yaw=.2}lens.x+=(q-lens.x)*.04;lens.z=nest.z+.14;lens.yaw+=((boss==='red'&&brave>2?-.1:.24)-lens.yaw)*.06;lens.far=k.tall?1.3:1.04;lens.y=.15;lens.high=.34;return lens}
      return null
    },
    greet(){if(boss&&mine(boss))tell(STATE,heroes.indexOf(boss),brave,turns)},
    // For the pictures, the map and the tests.
    k,spots,tree,plan,hidden,pause:()=>calmFor,film:()=>film,mode:()=>mode,boss:()=>boss,brave:()=>brave,start,want:()=>want,ride,appear,dream,mother,
    set(m,more){mode=m;Object.assign(k,more)},lead,bodyOf,nest,
    trust(n){if(n>0)keep.add('kitten',FOUND);if(n>1)keep.add('kitten',HOME)},tire(n){tired=n},begin(kind){walk.play('guest',scene(kind))},joke(name,T=3){gag={name,t:0,T,way:1}}}
  
}
