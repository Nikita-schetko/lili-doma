import {floorY} from './layout.js';
import {clamp,turn} from '../navigation.js';

// Winter, or Ryzhik, hunts pigeons: flat on the ground he creeps up to a flock,
// wiggles, leaps right into the middle and lands on his belly. They are always
// quicker. What he gets is a feather on the nose. No polygons in here, a test
// plays it in Node. The view reads the body of the cat and the few fields below.
const {PI,sin,cos,abs,min,max,hypot,atan2}=Math;
const gap=(a,b)=>hypot(a.x-b.x,a.z-b.z);
const ease=(dt,k)=>1-Math.exp(-dt*k);
const smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};
// From how far he smells an adventure, from where he can leap, and how near he gets.
export const sight=9,spring=2.6,close=1.62,brave=2.05;
// How long the feather sails down and how long he wears it.
export const sail=2.1,wear=9;
// What a bag full of feathers brings: the white pigeon walks behind him, then she
// rides on his back, and in the end a whole flock parades after him.
export const gifts=[{at:3,kind:1,seconds:26},{at:7,kind:2,seconds:26},{at:12,kind:3,seconds:34}];
// The white one among all pigeons, see pigeons.js.
export const white=8;
// What the hunt bends in the body of the cat. All of it is zero without a hunt.
export const poses={creep:9,flop:20,wiggle:12,perk:7};
const none=[];
export const huntMedals=[];

export function makeHunt({walk,nav,season='summer',random=Math.random,emit=()=>{}}){
  const {girl,dog,cat}=walk,winter=season==='winter',tom=()=>walk.tom;
  const goal={creep:0,flop:0,wiggle:0,perk:0},stick={x:0,z:0},reach={at:-9,f:null,ok:false},shot={id:'hunt',x:0,z:0,yaw:0,far:1.42,y:.17,high:.5,free:false};
  const hunt={on:false,phase:'',flock:null,glance:null,feathers:0,last:0,noticed:0,guests:[]};
  let time=0,rest=0,aim=null,lean=0,filmed=false,pressed=false,wag=0,owed=null,tease=null,tails=[],held=0;
  const mine=a=>!walk.away(a);
  // Not into a drift or a snowman either, see bars() in games.js.
  const free=(q,r=.21)=>nav.valid(q.x,q.z,r)&&!(walk.games&&walk.games.bars(q.x,q.z,.1));

  // ---- Is there somebody to hunt?
  function near(){
    const f=walk.birds&&walk.birds.nearest(cat),d=f?gap(cat,f):99;
    if(!f||!f.grounded||d>sight||d<1.3)return null;
    // The way there is only looked for now and then, the button asks in every frame.
    if(time-reach.at>.4||reach.f!==f||time<reach.at){
      let long=0,p=cat;
      reach.at=time;reach.f=f;reach.ok=nav.clear(cat,f);
      if(!reach.ok){const way=nav.path(cat,[f]);for(const q of way){long+=gap(p,q);p=q}reach.ok=!!way.length&&long<12&&gap(p,f)<.6}
    }
    return reach.ok?f:null
  }
  function offers(){
    const t=tom();
    if(hunt.on||rest>0||walk.who!=='cat'||!mine(cat)||!t||!t.out||t.on||t.arc||t.den||cat.air||cat.y>.2||cat.perch||walk.over)return none;
    // At his own door the button means «home».
    if(gap(cat,walk.threshold)<2.3)return none;
    const f=near();
    if(!f)return none;
    // The first time it is a real adventure, above all when he is looking at them. After
    // that the spruce, a bench and a stranger right next to him are more important.
    const d=gap(cat,f),again=t.pranks.some(q=>q.id==='birds'&&q.done),sees=abs(turn(cat.heading,atan2(f.x-cat.x,f.z-cat.z)))<1.15;
    return [{id:'hunt',label:'Охота!',icon:'hunt',face:'antic-hunt',at:f,range:sight,bias:(again?1.7:sees?-1.6:.6)+.1*d-d,scene:stalk}]
  }

  // ---- Those who wait: out of the picture, down low and very quiet.
  function aside(a,u,s,wide){
    const f=hunt.flock,x=a.x-cat.x,z=a.z-cat.z,along=min(x*u.x+z*u.z,-.35),off=(x*u.z-z*u.x)*s;
    for(const k of [max(wide,off),wide+.5,wide-.35])for(const b of [along,along-.8,-.2]){
      const q={x:cat.x+u.x*b+u.z*k*s,z:cat.z+u.z*b-u.x*k*s};
      if(free(q,.28)&&gap(q,f)>3.2&&nav.clear(a,q))return q
    }
    return {x:a.x,z:a.z}
  }
  function crowd(k,dt,posts,watch=1){
    if(mine(girl)){if(k.go(girl,posts.girl,2.2,dt,.14))k.face(girl,cat,dt,5);girl.crouch+=(.42*watch-girl.crouch)*ease(dt,6)}
    if(mine(dog)){if(k.go(dog,posts.dog,2.2,dt,.14))k.face(dog,cat,dt,5);dog.sit=(dog.sit||0)+(.7*watch-(dog.sit||0))*ease(dt,6)}
  }

  // ---- The hunt itself
  const stalk=Object.assign(function*(k){
    const f=near();
    if(!f)return;
    try{
      Object.assign(hunt,{on:true,phase:'creep',flock:f,glance:null,noticed:0});cat.low=true;
      pressed=false;wag=0;held=0;goal.creep=1;
      k.lock(true,true,0,false,true);
      for(const t of tails)if(t.a===cat)t.left=0;
      const d0=gap(cat,f)||1,u={x:(f.x-cat.x)/d0,z:(f.z-cat.z)/d0};
      const side=((girl.x-cat.x)*u.z-(girl.z-cat.z)*u.x)<0?-1:1;
      // The lens looks past him from the side where nobody stands.
      lean=.5*side;
      const posts={girl:aside(girl,u,side,1.35),dog:aside(dog,u,side,1.95)};
      emit('hunt-start',{x:f.x,z:f.z});
      let t=0,look=1.5+random()*1.1,back=0,eased=hypot(stick.x,stick.z)<.2,wait=0,early=false,tried=0,mark={x:cat.x,z:cat.z};

      // ---- Creeping. The stick helps, but he finds the way alone.
      for(;;){
        const dt=yield;t+=dt;crowd(k,dt,posts);
        if(!f.grounded){early=true;break}
        const d=gap(cat,f),push=hypot(stick.x,stick.z),x=(f.x-cat.x)/(d||1),z=(f.z-cat.z)/(d||1),along=push>.1?(stick.x*x+stick.z*z)/push:0;
        if(push<.2)eased=true;
        // A thumb held away from the birds calls it off.
        back=push>.35&&along<-.3?back+dt:0;
        if(back>(eased?.55:2)){emit('hunt-off',{x:cat.x,z:cat.z});rest=.8;return}
        const g=hunt.glance;let sneak=0;
        const v=.8+.55*smooth((d-4)/1.6);
        if(push>.1){
          wait=0;tried=0;
          if(along>-.3){
            // Half his own nose, half the stick: nobody misses a flock.
            const a=.45+.55*max(0,along),sx=stick.x/push-along*x,sz=stick.z/push-along*z;
            let mx=x*a+sx*.6,mz=z*a+sz*.6;
            if(d<close+.02){mx=sx*.6;mz=sz*.6}
            const n=hypot(mx,mz);
            if(n>.12&&!(g&&g.seen&&g.age<g.shy+.5)){k.step(cat,mx/n*2,mz/n*2,v,dt);sneak=cat.pace}else k.rest(cat,dt)
          }else k.rest(cat,dt)
        }else if(g)k.rest(cat,dt);
        else if(d>spring-.3){
          k.go(cat,f,v,dt,spring-.32);
          // A friend or a fence in the way: he does not run on the spot for ever.
          if(!tried){mark.x=cat.x;mark.z=cat.z}
          tried+=dt;if(tried>1.4){if(gap(mark,cat)<.35){early=true;break}tried=0}
        }else{k.rest(cat,dt);wait+=dt}
        if(cat.pace<.2)k.face(cat,f,dt,6);

        // ---- One of them lifts its head. To freeze now is the best joke.
        if(!g&&t>look&&d<7.5){
          const b=f.birds[Math.floor(random()*f.birds.length)];
          hunt.glance={b,age:0,life:1.35,seen:false,shy:0};
          if(walk.birds.alert)walk.birds.alert(b,cat,1.35);
          emit('hunt-look',{x:b.x,z:b.z})
        }
        if(g){
          g.age+=dt;
          if(!g.seen&&g.age>.5&&sneak>.35){g.seen=true;g.shy=g.age;g.life=max(g.life,g.age+.75);hunt.noticed++;emit('hunt-seen',{x:g.b.x,z:g.b.z})}
          if(g.age>g.life){hunt.glance=null;look=t+1.9+random()*1.6}
        }
        // Who, me? I am only lying here.
        goal.perk=g&&g.seen?1:0;

        // ---- The button. Too early it only makes him wiggle.
        wag=max(0,wag-dt);
        if(pressed){pressed=false;if(d<=spring+.08)break;wag=.85;emit('hunt-wiggle',{x:cat.x,z:cat.z})}
        goal.wiggle=wag>0||d<=spring&&wait>.5?1:0;
        // He cannot hold back for ever.
        if(wait>4.6)break;
        if(t>45){early=true;break}
      }

      // ---- The leap
      const from=gap(cat,f);
      hunt.phase='leap';hunt.glance=null;goal.perk=0;
      const to=!early&&nav.clear(cat,f)?middle(f):ahead(f),stars=early?1:1+(from<=brave?1:0)+(hunt.noticed?0:1);
      goal.wiggle=1;
      yield* k.wait(early?.16:.42,(q,dt)=>{k.rest(cat,dt);k.face(cat,to,dt,14);crowd(k,dt,posts)});
      goal.wiggle=0;goal.creep=0;
      const far=gap(cat,to),roll=far>1&&random()<(stars===3?.75:.3),seconds=.6+.07*far;
      emit('hunt-leap',{x:to.x,z:to.z,roll,seconds,early});
      tom().leap(to,.66+.16*far,seconds);
      let sent=false;
      while(tom().arc){
        const dt=yield,a=tom().arc,q=a?a.t/a.time:1;
        crowd(k,dt,posts,.4);
        // They leave while he is still on his way up: nobody is ever touched.
        if(q>.12&&!sent){sent=true;if(f.grounded&&walk.birds.scatter)walk.birds.scatter(f,to,cat)}
        cat.tumble=roll?smooth((q-.06)/.86):0;
        if(q>.86)goal.flop=1
      }
      cat.tumble=0;

      // ---- On his belly
      hunt.phase='flop';goal.flop=1;filmed=false;
      const before=hunt.feathers;hunt.feathers+=stars;hunt.last=stars;
      owed=gifts.find(g=>before<g.at&&hunt.feathers>=g.at)||null;
      frame();emit('hunt-flop',{x:cat.x,z:cat.z,stars,early});
      k.lock(true,true,0,true,true);
      const h=cat.heading,watch=(dt,cheer)=>{crowd(k,dt,posts,0);if(mine(girl))girl.cheer=max(girl.cheer,cheer)};
      yield* k.wait(.5,(q,dt)=>{
        // On snow a belly slides a little further.
        const s=(winter?1.7:.95)*(1-q)**2*dt;cat.floor=nav.move(cat,sin(h)*s,cos(h)*s,cat.radius);cat.pace=cat.speed=0;watch(dt,0)
      });
      filmed=true;goal.perk=1;cat.plume=sail+wear;
      emit('hunt-feather',{x:cat.x,z:cat.z,sail,wear,stars,all:hunt.feathers});
      if(!owed||owed.kind!==3)tease=visitor();
      yield* k.wait(sail,(q,dt)=>{k.rest(cat,dt);watch(dt,q<.55?abs(sin(PI*3*q)):0)});
      emit('hunt-count',{x:cat.x,z:cat.z,stars,all:hunt.feathers,gift:owed?owed.kind:0});tom().count('birds',cat);
      yield* k.wait(1.05,(q,dt)=>{k.rest(cat,dt);watch(dt,0)});
      // Ah… ah… tchoo!
      yield* k.wait(.72,(q,dt)=>{k.rest(cat,dt);cat.sneeze=max(.5*sin(PI*min(1,q/.42)),smooth((q-.42)/.5))});
      emit('hunt-sneeze',{x:cat.x,z:cat.z});
      if(tease&&!(owed&&owed.kind<3)){tease.left=0;tease=null}
      yield* k.wait(.62,(q,dt)=>{k.rest(cat,dt);cat.sneeze=-(1-smooth((q-.22)/.6));watch(dt,sin(PI*q))});
      cat.sneeze=0;goal.flop=0;
      yield* k.wait(.3,(q,dt)=>{k.rest(cat,dt);watch(dt,0)});
      rest=1.5
    }finally{calm()}
  },{tom:true});
  // The emptiest spot in the middle of them.
  function middle(f){
    let best={x:f.x,z:f.z},score=-9;
    for(const r of [0,.18,.36])for(let i=0;i<(r?8:1);i++){
      const q={x:f.x+sin(i*PI/4)*r,z:f.z+cos(i*PI/4)*r};let room=9;
      if(!free(q,.24))continue;
      for(const b of f.birds)room=min(room,hypot(b.x-q.x,b.z-q.z));
      if(room-r*.4>score){score=room-r*.4;best=q}
    }
    return {x:best.x,y:floorY,z:best.z}
  }
  // They are gone, or a fence is in the way: a leap to where they have been, as far as he can.
  function ahead(f){
    const a=atan2(f.x-cat.x,f.z-cat.z),far=min(2.2,gap(cat,f));
    for(const r of [far,far*.7,far*.4,.3])for(const s of [0,.35,-.35]){
      const q={x:cat.x+sin(a+s)*r,y:floorY,z:cat.z+cos(a+s)*r};
      if(free(q,.24)&&nav.clear(cat,q))return q
    }
    return {x:cat.x,y:floorY,z:cat.z}
  }
  // From where one sees his face, with room for the lens.
  function frame(){
    let best=-9;
    for(const a of [.32,-.32,.6,-.6,1,-1,1.4,-1.4]){
      const h=cat.heading+a,x=sin(h),z=cos(h);let s=nav.cameraSpace(cat,x,z,2.8,1.1)-.25*abs(a);
      for(const c of nav.rounds){const l=(c.x-cat.x)*x+(c.z-cat.z)*z;if(l>.2&&l<3&&abs((c.x-cat.x)*z-(c.z-cat.z)*x)<c.r+.3)s-=1.5}
      if(s>best+.01){best=s;shot.yaw=-h;shot.side=a>0?1:-1}
    }
    shot.x=cat.x+sin(cat.heading)*.16;shot.z=cat.z+cos(cat.heading)*.16
  }
  // Whatever has happened: up on his feet again.
  function calm(){
    if(!hunt.on)return;
    // The leap was the joke. Whoever does not wait for the feather has done it all the same.
    if(hunt.phase!=='creep')tom().count('birds',cat);
    Object.assign(hunt,{on:false,phase:'',flock:null,glance:null});
    goal.creep=goal.flop=goal.wiggle=goal.perk=0;cat.sneeze=cat.tumble=0;cat.low=false;filmed=pressed=false;aim=null;
    if(mine(girl))girl.crouch=0;
    if(mine(dog))dog.sit=0;
    if(tease&&!(owed&&owed.kind<3))tease.left=0;
    tease=null;
    if(owed){const g=owed;owed=null;follow(cat,g.kind,g.seconds);emit('hunt-gift',{kind:g.kind,seconds:g.seconds,at:g.at})}
  }

  // ---- Pigeons that have come along by themselves. Each `guest` says where a bird is
  // for the time being: pigeons.js flies it there and later back to its flock.
  const makeGuest=i=>({i,x:cat.x,y:floorY,z:cat.z,yaw:0,pace:0,act:'look',look:0,air:false});
  // On his back she is always exactly where he is, also after the last step of a frame.
  const makeRider=(i,a)=>({i,up:.7,pace:0,act:'look',look:0,air:true,
    get x(){return a.x-sin(a.heading)*.05},get z(){return a.z-cos(a.heading)*.05},get y(){return a.y+this.up},get yaw(){return a.heading}});
  function send(t){for(const g of t.birds){const i=hunt.guests.indexOf(g);if(i>=0)hunt.guests.splice(i,1)}}
  function add(t){
    // A bird can only be in one place.
    for(const o of tails.slice())if(o.birds.some(g=>t.birds.some(q=>q.i===g.i))){send(o);tails.splice(tails.indexOf(o),1)}
    tails.push(t);for(const g of t.birds)hunt.guests.push(g);return t
  }
  // The kitten runs in his footsteps as well: the birds leave her that place and walk behind her,
  // and none of them ever stands in her, see kitten.js.
  const little=()=>{const k=walk.guests&&walk.guests.little;return k&&k.seen&&!(k.on>.3)?k:null};
  function apart(g,dt){
    const k=little();if(!k||g.air||g.y>.2)return;
    let x=g.x-k.x,z=g.z-k.z;const d=hypot(x,z)||1e-3,out=min(.42-d,2.4*dt);if(out<=0)return;
    x=g.x+x/d*out;z=g.z+z/d*out;if(free({x,z},.06)){g.x=x;g.z=z}
  }
  // The white one lands next to him and has a good look at his nose.
  function visitor(){
    const s=shot.side||1,at=[1.75,2.1,1.3,-1.6,-2].map(k=>({x:cat.x+sin(cat.heading+k*s)*.52,z:cat.z+cos(cat.heading+k*s)*.52})).filter(q=>free(q,.1)&&!(little()&&gap(little(),q)<.45))[0];
    if(!at||!walk.birds)return null;
    // Both of them in the picture.
    shot.x+=(at.x-cat.x)*.3;shot.z+=(at.z-cat.z)*.3;
    const g=makeGuest(white);g.x=at.x;g.z=at.z;g.yaw=atan2(cat.x-at.x,cat.z-at.z);
    return add({a:cat,kind:0,left:9,birds:[g],path:none})
  }
  function follow(a,kind,seconds){
    if(!walk.birds)return null;
    const f=kind===3&&walk.birds.flocks.slice().sort((p,q)=>q.birds.length-p.birds.length)[0];
    const birds=kind===2?[makeRider(white,a)]:(f?f.birds.map(b=>b.i):[white]).map(makeGuest);
    if(kind!==2)birds.forEach((g,j)=>{const s=.62+.36*(j>>1);g.x=a.x-sin(a.heading)*s;g.z=a.z-cos(a.heading)*s;g.yaw=a.heading});
    return add({a,kind,left:seconds,birds,path:[{x:a.x,z:a.z}],still:0,hop:0})
  }
  function trail(t,dt){
    const {a,path}=t;
    if(a.pace>.15)t.still=0;else t.still+=dt;
    if(t.kind===2){
      // On his back. When he jumps she would rather use her wings.
      const g=t.birds[0];t.hop+=((a.air||a.creep>.3?1:0)-t.hop)*ease(dt,a.air?14:5);
      g.up=.425+.26*t.hop;g.air=t.hop>.12;
      g.act='look';g.look=.9*sin(time*.9)*(sin(time*.37)>-.3?1:0);return
    }
    const k=little();t.room=(t.room||0)+((k&&gap(k,a)<1.4?.5:0)-(t.room||0))*ease(dt,3);
    if(gap(a,path[0])>.07){path.unshift({x:a.x,z:a.z});if(path.length>64)path.pop()}
    t.birds.forEach((g,j)=>{
      // On in his footsteps, one behind the other, a whole flock two by two.
      const pair=t.birds.length>1?(j%2?.18:-.15)+.05*sin(j*2.3+time*.9):0;
      let left=.62+t.room+.36*(pair?j>>1:j)+(pair&&j%2?.11:0)-gap(a,path[0]),q=null;
      for(let i=1;i<path.length&&!q;i++){const l=gap(path[i-1],path[i]);if(l>=left)q={x:path[i-1].x+(path[i].x-path[i-1].x)*max(0,left)/l,z:path[i-1].z+(path[i].z-path[i-1].z)*max(0,left)/l};left-=l}
      const last=path[path.length-1],h=path.length>1?atan2(path[path.length-2].x-last.x,path[path.length-2].z-last.z):a.heading;
      if(!q){q={x:last.x-sin(h)*left,z:last.z-cos(h)*left};if(!free(q,.08))q=last}
      if(pair)q={x:q.x+cos(g.yaw)*pair,z:q.z-sin(g.yaw)*pair};
      const x=q.x-g.x,z=q.z-g.z,d=hypot(x,z),v=d<.05||t.still>.35&&d<.3?0:min(3.4,.25+d*5);
      g.pace+=(v-g.pace)*ease(dt,12);
      if(d>.01&&v){const s=min(d,g.pace*dt);g.x+=x/d*s;g.z+=z/d*s;g.yaw+=turn(g.yaw,atan2(x,z))*ease(dt,12)}
      g.y=floorY;g.air=d>1.6;
      // He stands still: we have only been looking for crumbs here, all the time.
      const idle=sin(time*.8+j*2.1);
      g.act=v?'walk':idle>.15?'peck':'look';g.look=v?0:idle<-.4?1.15*(j%2?1:-1):0
    })
  }
  const about=a=>a===cat?tom():walk.mate;
  function escort(dt){
    for(let i=0;i<tails.length;){
      const t=tails[i],j=about(t.a);t.left-=dt;
      if(!j||!j.out||j.on||j.den||t.kind&&t.a.y>.35&&!t.a.air||walk.car&&walk.car.riding())t.left=0;
      if(t.left<=0){send(t);tails.splice(i,1);continue}
      if(t.kind)trail(t,dt);
      else{const g=t.birds[0];g.act='look';g.look=0;g.dip=max(0,sin(time*5.2))*(sin(time*1.3)>.1?1:0)}
      if(t.kind!==2)for(const g of t.birds)apart(g,dt);
      i++
    }
  }

  // ---- Every frame, before the scenes
  function tick(dt,input){
    time+=dt;rest=max(0,rest-dt);stick.x=input?input.x||0:0;stick.z=input?input.z||0:0;
    // The poses melt away by themselves, wherever the hunt was cut. `low` tells the others
    // that nobody should tickle him now, see antics.js.
    if(mine(cat))cat.low=hunt.on;
    if(mine(cat))for(const key in poses){const v=cat[key]||0,w=goal[key],n=v+(w-v)*ease(dt,poses[key]*(w<v&&!hunt.on?1.6:1));cat[key]=abs(n-w)<.012?w:n}
    for(const a of [cat,walk.mate]){
      if(!a)continue;
      if(a.plume>0)a.plume=max(0,a.plume-dt);
      const p=a.flip;
      if(p){p.t+=dt;a.tumble=p.on&&p.t<p.time?smooth((p.t/p.time-.06)/.86):0;if(p.t>=p.time)a.flip=null}
    }
    // The lens looks past him at the birds.
    if(hunt.phase==='creep'&&gap(cat,hunt.flock)>.8){const f=hunt.flock,h=atan2(f.x-cat.x,f.z-cat.z);aim=aim===null?h:aim+turn(aim,h)*ease(dt,3)}
    held=max(0,held-dt);
    escort(dt)
  }
  // While he creeps there is always something to press.
  const press={id:'stalk',label:'',icon:'hunt',face:'antic-hunt',at:cat,hop:0,tap(){pressed=true}};
  function prompt(){
    if(!hunt.on||hunt.phase!=='creep')return null;
    const d=gap(cat,hunt.flock),ready=d<=spring+(press.id==='pounce'?.12:0);
    press.id=ready?'pounce':'stalk';press.label=ready?'Прыг!':'Крадись…';press.icon=ready?'pounce':'hunt';press.face='antic-'+press.icon;
    // How much the button jumps with impatience: 0…3.
    press.hop=ready?3:d<4.2?2:d<6.3?1:0;press.at=hunt.flock;
    return press
  }
  return Object.assign(hunt,{offers,prompt,tick,release:calm,follow,stalk,near,
    // The arrow means the same as the button.
    leap(){if(hunt.phase==='creep')pressed=true;return hunt.on},
    // A voice in the bushes: all of them look round.
    call(){
      if(hunt.phase!=='creep'||hunt.glance)return;
      const f=hunt.flock;hunt.noticed++;
      hunt.glance={b:f.birds[0],age:.5,life:1.7,seen:true,shy:.5};
      if(walk.birds.alert)for(const b of f.birds)walk.birds.alert(b,cat,1.2);
      emit('hunt-seen',{x:f.x,z:f.z})
    },
    // A finger on the ground: on the birds it is the button, far behind him the end.
    tap(q){
      if(!hunt.on)return false;
      if(hunt.phase!=='creep'||gap(q,hunt.flock)<gap(cat,hunt.flock)+.8){pressed=hunt.phase==='creep';return true}
      return false
    },
    // Where the lens should look while he creeps; her own finger is stronger.
    look(){held=3},
    gaze:(k=1)=>hunt.on&&hunt.phase!=='flop'&&aim!==null&&!held?PI-aim-lean*k:null,
    view:()=>hunt.on&&filmed?shot:null,
    parade:()=>tails.some(t=>t.a===cat&&t.kind===3),
    // Another player hunts. His pose comes with his body, the rest in four little signs:
    // 1 x z somersault seconds, 2 seconds the feather stays, 3 a sneeze, 4 kind seconds of a gift.
    hear(a,v){
      if(v[0]===1)a.flip={t:-.17,time:v[4]||.75,on:!!v[3]};
      else if(v[0]===2)a.plume=sail+(v[1]||wear);
      else if(v[0]===4)follow(a,v[1],v[2])
    }
  })
}
