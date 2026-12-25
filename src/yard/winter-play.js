import {spruce,spawn,floorY} from './layout.js';
import {clamp,turn} from '../navigation.js';
import {resetJump,prepareJump,leapStep,settle,settleTimers} from '../leap.js';

// Winter the cat in the yard: how he comes out, rides on Lili, hides in the
// spruce and drops its snow on her. No polygons here either, a test plays it in
// Node. In the yard `winter` means the season, so the cat's part is called `tom`.
const {PI,sin,cos,abs,min,max,hypot,atan2}=Math;
const gap=(a,b)=>hypot(a.x-b.x,a.z-b.z);
// Where he sits on the bough, and where its snow comes down.
export const perch={r:1.9,y:2.28,tip:2.53,land:2.53};
// Height of Lili's back over the ground.
export const back=.49;
const squat=.17;
// The place on the bough on that side of the spruce.
export const bough=a=>{
  const at=r=>({x:spruce.x+Math.sin(a)*r,z:spruce.z+Math.cos(a)*r});
  return {a,r:spruce.r,stand:at(spruce.r+.36),land:at(perch.land),...at(perch.r),y:perch.y}
};

export function makeWinterPlay({walk,nav,season='summer',random=Math.random,emit=()=>{}}){
  const {girl,dog,cat,kit}=walk,winter=season==='winter';
  const away=a=>!!walk.crew&&walk.crew.far(a),second=()=>!!walk.mate&&walk.mate.on;
  // No place on Lili: the other cat is there, or she is busy with the girl of another player.
  const taken2=()=>second()||!!walk.crew&&walk.crew.engaged()||!!walk.antics&&walk.antics.acting('dog')==='belly';
  const joke=(id,icon,title)=>({id,icon,title,need:1,have:0,done:false});
  const tom={out:false,on:false,arc:null,den:null,load:0,rustle:0,fall:null,heap:null,
    pranks:[joke('ride','ride','Верхом на Лили'),joke('den','den',winter?'Снег с ёлки':'Шишки с ёлки'),
      joke('bench','bench','Прыг на лавку'),joke('birds','bird','Охота на голубей')]};
  const benches=nav.blocks.filter(b=>b.id==='bench').map(b=>({b,x:(b.x0+b.x1)/2,z:(b.z0+b.z1)/2}));
  let prompt=null,leave=false,tug=0,loose=true,called=0,lost=0,roam=null,rest=2,play=0,wing=1;
  // The ride is offered right next to Lili only, and not all the time: after one, or when
  // nobody wanted it, the button leaves her in peace. A finger on Lili always works.
  const pause=75,ignored=7;let asleep=0,shown='',offered=0,clock=0;
  // The same bench and the spruce rest for a while after a joke, or the button would keep a child
  // in one place who presses whatever shines. Up in the tree he waits so long for a finger.
  const again=20,bored=12,rests={bench:null,benchTill:0,denTill:0};

  function done(id,at){
    const t=tom.pranks.find(q=>q.id===id);
    if(t.done||walk.who!=='cat')return;
    t.done=true;t.have=1;emit('prank',{id,at:{x:at.x,z:at.z},all:tom.pranks.every(q=>q.done)})
  }

  // ---- In the air
  // A leap from here to there, crouching first. `to` may be something that moves.
  function leap(to,height,time,end){
    tom.arc={t:-squat,time,x:cat.x,y:cat.y,z:cat.z,to,height,end};
    cat.air=false;cat.v=0;cat.windup=.001;cat.impact=0;cat.pace=cat.speed=0
  }
  function fly(dt){
    const a=tom.arc,p=typeof a.to==='function'?a.to():a.to;
    a.t+=dt;
    if(a.t<0){
      cat.windup=max(.001,-a.t/squat*.196);
      if(gap(p,a)>.05)cat.heading+=turn(cat.heading,atan2(p.x-a.x,p.z-a.z))*(1-Math.exp(-dt*22));
      return
    }
    const u=min(1,a.t/a.time);
    cat.windup=0;cat.air=true;cat.floor=u<.5?a.y:p.y;
    cat.x=a.x+(p.x-a.x)*u;cat.z=a.z+(p.z-a.z)*u;cat.y=a.y+(p.y-a.y)*u+a.height*4*u*(1-u);
    cat.v=((p.y-a.y)+a.height*4*(1-2*u))/a.time;
    if(u<1)return;
    tom.arc=null;cat.air=false;cat.v=0;cat.floor=cat.y=p.y;cat.impact=.235;
    if(a.end)a.end()
  }
  const free=(q,r=.21)=>nav.valid(q.x,q.z,r);
  // Somewhere on the ground next to Lili.
  function beside(){
    for(const r of [.66,.9,1.25,1.7])for(const a of [PI/2,-PI/2,2.2,-2.2,PI,.9,-.9,0]){
      const q={x:dog.x+sin(dog.heading+a)*r,z:dog.z+cos(dog.heading+a)*r,y:floorY};
      if(free(q)&&gap(q,girl)>.4)return q
    }
    return {x:dog.x,z:dog.z,y:floorY}
  }
  function under(){
    const n=tom.den;
    for(const r of [n.r+.62,n.r+.95])for(const k of [0,.45,-.45,.85,-.85,1.3,-1.3]){
      const q={x:spruce.x+sin(n.a+k)*r,z:spruce.z+cos(n.a+k)*r,y:floorY};
      if(free(q)&&gap(q,dog)>.55&&gap(q,girl)>.45)return q
    }
    return {x:n.stand.x,z:n.stand.z,y:floorY}
  }

  // ---- Coming out
  // Near the front door he comes through it, further on he catches up with them.
  function come(){
    if(tom.out)return;
    const ok=q=>free(q,.24)&&gap(q,girl)>.55&&gap(q,dog)>.55,door=walk.threshold,home=gap(girl,door)<7;
    let p=null;
    if(home)for(const r of [1.5,1,2,.5,0])for(const a of [0,.5,-.5,1,-1,1.6,-1.6]){const h=spawn.girl.heading+a,q={x:door.x+sin(h)*r,z:door.z+cos(h)*r};if(!p&&ok(q))p=q}
    for(const r of [2.4,1.8,1.2,.8])for(const a of [PI,2.5,-2.5,1.9,-1.9,1.2,-1.2,.5,-.5]){
      if(p)break;
      const q={x:girl.x+sin(girl.heading+a)*r,z:girl.z+cos(girl.heading+a)*r};
      if(ok(q)&&nav.clear(q,girl))p=q
    }
    p=p||{x:girl.x,z:girl.z};
    tom.out=true;resetJump(cat);
    Object.assign(cat,{x:p.x,z:p.z,y:floorY,floor:floorY,pace:0,speed:0,heading:home?spawn.girl.heading:girl.heading,way:[],goal:null,stuck:0});
    emit('tom-out',{x:cat.x,z:cat.z,door:home})
  }

  // ---- Alone. While somebody else is played, he walks along the way cats do.
  function trail(dt,over){
    if(!tom.out||tom.on||tom.arc)return;
    const boss=walk.lead(),mate=boss===girl?dog:girl,d=gap(cat,boss);
    if(over){kit.rest(cat,dt);return}
    // In the middle of a scene he sits down in the first row, not on the stage.
    if(walk.busy()&&d<7){roam=null;kit.rest(cat,dt);kit.face(cat,dog,dt,4);return}
    lost=d>9&&!walk.busy()?lost+dt:0;
    if(lost>7){tom.out=false;come();lost=0;return}
    if(boss.pace>.4||d>3.1){
      roam=null;rest=1+random()*2;
      const at=k=>({x:boss.x-sin(boss.heading)*1.15+cos(boss.heading)*.95*k,z:boss.z-cos(boss.heading)*1.15-sin(boss.heading)*.95*k});
      const good=q=>free(q,.24)&&gap(q,mate)>.5&&nav.clear(boss,q);
      let q=at(wing);
      if(!good(q)){wing=-wing;q=at(wing)}
      if(!good(q))q={x:boss.x-sin(boss.heading)*1.3,z:boss.z-cos(boss.heading)*1.3};
      const e=gap(cat,q),v=clamp(boss.pace*.95+(e-.3)*2,0,3.8)*min(1,e/.25);
      if(e<.03)kit.rest(cat,dt);
      else if(d<3.4&&nav.clear(cat,q,walk.games?walk.games.lumps():null)){cat.way=[];cat.goal=null;kit.step(cat,q.x-cat.x,q.z-cat.z,v,dt)}
      else kit.go(cat,q,max(1.5,v),dt,.2);
      return
    }
    if(roam){if(kit.go(cat,roam,1.05,dt,.12)||(rest-=dt)<-5){roam=null;rest=2.5+random()*4}return}
    kit.rest(cat,dt);rest-=dt;
    if(rest<=0)for(let i=0;i<8;i++){
      const a=random()*7,r=1.1+random()*1.1,q={x:boss.x+sin(a)*r,z:boss.z+cos(a)*r};
      if(free(q,.27)&&gap(q,mate)>.7&&nav.clear(cat,q)){roam=q;cat.goal=null;break}
    }
    if(!roam&&rest<=0)rest=2;
    if(!roam&&rest>1.2)kit.face(cat,random()<.5?dog:boss,dt,2.5);
    // Now and then a paw at something only he can see.
    if(!play&&random()<dt*.12)play=.75
  }

  // ---- The scenes. They run like those of the neighbours, see walk.js.
  const scene=f=>Object.assign(f,{tom:true});
  const mount=scene(function*(k){
    if(tom.on||taken2())return;
    k.lock(false,true,6,false,true);
    const side=s=>({x:dog.x+cos(dog.heading)*.62*s,z:dog.z-sin(dog.heading)*.62*s});
    const near=[side(1),side(-1)].filter(q=>free(q)).sort((a,b)=>gap(a,cat)-gap(b,cat)+(gap(a,girl)<.5?2:0)-(gap(b,girl)<.5?2:0))[0];
    cat.goal=null;
    // The girl may stand on that very spot: close to Lili is good enough.
    if(near)for(let t=0;t<6;){const dt=yield;t+=dt;if(k.go(cat,near,2.7,dt,.14)||t>.7&&gap(cat,dog)<.95)break}
    // A fence between the two: he does not fly over it.
    if(gap(cat,dog)>1.5)return;
    yield* k.look(cat,dog,.1);
    leap(()=>({x:dog.x,y:dog.y+back,z:dog.z}),.3,.36);
    while(tom.arc)yield;
    if(taken2()){leap(beside(),.2,.3);while(tom.arc)yield;return}
    tom.on=true;sync();emit('tom-ride',{x:dog.x,z:dog.z});done('ride',dog);
    // Lili had not expected that.
    yield* k.wait(.5,u=>{dog.shake=.35*sin(u*34)*(1-u)});
    dog.shake=0
  });
  const dismount=scene(function*(k){
    k.lock(false,true,6,false,true);
    alight();
    while(tom.arc)yield
  });
  // Off her back at once, for whatever is more important.
  function alight(){
    if(!tom.on||away(cat))return;
    tom.on=false;asleep=pause;cat.x=dog.x;cat.z=dog.z;cat.y=dog.y+back;cat.heading=dog.heading;
    leap(beside(),.22,.34)
  }
  const onBench=bench=>scene(function*(k){
    const {b}=bench,m=.34,spots=[{x:b.x0-m,z:bench.z},{x:b.x1+m,z:bench.z},{x:bench.x,z:b.z0-m},{x:bench.x,z:b.z1+m}].filter(q=>free(q)).sort((p,q)=>gap(p,cat)-gap(q,cat));
    if(tom.on||!spots.length)return;
    k.lock(false,false,0,true,true);
    yield* k.bring(cat,spots[0],2.6,.14,14);
    if(gap(cat,bench)>1.9)return;
    k.lock(false,false,0,false,true);yield* k.look(cat,bench,.1);
    leap({x:bench.x,y:b.h+.01,z:bench.z},.26,.4);
    while(tom.arc)yield
  });

  // Which side of the spruce: near him, with room for Lili below and for the lens.
  function nook(){
    const base=atan2(cat.x-spruce.x,cat.z-spruce.z);let best=null,cost=Infinity;
    const at=(a,r)=>({x:spruce.x+sin(a)*r,z:spruce.z+cos(a)*r});
    for(let i=0;i<24;i++){
      const a=base+i*PI/12,stand=at(a,spruce.r+.36),land=at(a,perch.land);
      if(!free(stand)||!free(land,.3))continue;
      const girlAt=[1,-1].map(s=>at(a+.62*s,3.7)).filter(q=>free(q,.3)&&nav.clear(land,q)),off=[1,-1].map(s=>at(a+.5*s,3.1)).filter(q=>free(q,.3)&&nav.clear(land,q));
      if(!girlAt.length||!off.length)continue;
      for(const lean of [.5,-.5,.25,-.25]){
        const x=sin(a+lean),z=cos(a+lean),room=nav.cameraSpace(land,x,z,far,1.7),post=nav.rounds.some(c=>c!==spruce&&c.h>1.2&&hypot(c.x-land.x,c.z-land.z)<far+1&&abs((c.x-land.x)*z-(c.z-land.z)*x)<c.r+.35&&(c.x-land.x)*x+(c.z-land.z)*z>.6);
        const s=abs(turn(base,a))+4*(1-room/far)+(post?3:0)+.1*abs(lean);
        // The girl stands on the side the lens does not look over.
        const g=girlAt.sort((p,q)=>((q.x-land.x)*x+(q.z-land.z)*z<(p.x-land.x)*x+(p.z-land.z)*z?1:-1))[0];
        if(s<cost){cost=s;best={a,r:spruce.r,stand,land,girl:g,off:off.find(q=>gap(q,g)>.9)||off[0],yaw:-(a+lean),smile:a+lean+(lean>0?-.55:.55),...at(a,perch.r),y:perch.y}}
      }
    }
    return best
  }
  const far=3.6;
  const hide=scene(function*(k){
    const place=nook();
    // From Lili's back he gets off first.
    if(tom.on||!place)return;
    k.lock(false,false,0,true,true);
    yield* k.bring(cat,place.stand,2.8,.16,16);
    if(gap(cat,place.stand)>.8)return;
    k.lock(true,true,8,false,true);yield* k.look(cat,spruce,.12);
    emit('tom-climb',{x:cat.x,z:cat.z});
    girl.goal=dog.goal=null;leave=false;tug=0;loose=false;called=0;tom.load=0;tom.den=place;
    leap({x:place.x,y:place.y,z:place.z},.34,.52);
    // Ryzhik is too heavy for a bough: down he comes together with the snow, see play/cats.js.
    const clumsy=walk.skin==='red';let fell=false;
    let mood='away',since=0,want=false,hits=0,still=0,held=0;
    // Lili is trusting: she comes to smell under the tree again and again.
    const crowd=dt=>{
      since+=dt;
      if(k.go(girl,place.girl,2.4,dt,.2))k.face(girl,tom.heap&&tom.heap.hit?dog:place,dt,5);
      if(called){called=0;still=0;if(mood!=='sniff'){mood='come';since=0;dog.goal=null}}
      if(mood==='away'){
        if(k.go(dog,place.off,2,dt,.2))k.face(dog,place,dt,4);
        if(since>2.3){mood='come';since=0;dog.goal=null}
      }else if(mood==='come'){
        if(k.go(dog,place.land,2.4,dt,.12)||since>6){mood='sniff';since=0}
      }else{
        // Half turned to the lens, so that the snowdrift has a face.
        k.rest(dog,dt);k.face(dog,{x:dog.x+sin(place.smile),z:dog.z+cos(place.smile)},dt,5);dog.dip=.5*max(0,sin(since*2.6));
        if(since>5.2){mood='away';since=0;dog.dip=0;dog.goal=null}
      }
    };
    for(let first=true;tom.arc;first=false){const dt=yield;if(!first)crowd(dt)}
    cat.heading=place.a;tom.rustle=1;emit('tom-hide',place);
    const below=()=>gap(dog,place.land)<1.05&&dog.y<.2;
    // A press is answered at once: the bough shakes, and Lili comes to see what it is.
    const press={id:'plop',label:winter?'Плюх!':'Бум!',icon:'plop',at:cat,tap(){if(!want){held=0;called=1}tom.rustle=max(tom.rustle,.8);cat.swat=.4;emit('tom-rustle',{x:cat.x,y:cat.y,z:cat.z});want=true;still=0}};
    // Two good ones, or a miss, and there is only one thing left to do up here.
    const off={id:'tom-climbdown',label:'Слезть!',icon:'down',at:cat,hop:1,tap(){leave=true}};
    prompt=press;
    while(!leave){
      const dt=yield;crowd(dt);
      cat.heading+=turn(cat.heading,place.a+.12*sin(walk.time*1.3))*k.ease(dt,8);if(cat.swat)cat.swat=max(0,cat.swat-dt*2);
      // Nobody presses: he has had enough and comes down by himself.
      if((still+=dt)>bored){leave=true;continue}
      if(!want||tom.load<1)continue;
      // It falls when she is there. She is on her way, but he does not wait for ever.
      if(!below()&&(held+=dt)<2.2)continue;
      want=false;prompt=null;still=0;
      // ---- Down it comes
      tom.load=0;tom.rustle=1;
      const time=.44,tip={x:spruce.x+sin(place.a)*perch.tip,z:spruce.z+cos(place.a)*perch.tip};
      const aim=below()?dog:place.land;
      tom.fall={age:0,time,x:tip.x,y:place.y-.2,z:tip.z,tx:aim.x,ty:aim===dog?.5:floorY,tz:aim.z,hit:aim===dog};
      emit('tom-shake',{...place,fall:tom.fall});
      yield* k.wait(time,(u,dt)=>{tom.fall.age+=dt;cat.swat=.8*sin(PI*u);if(aim===dog)k.rest(dog,dt);else crowd(dt)});
      cat.swat=0;tom.fall=null;
      const hit=aim===dog;
      tom.heap={age:0,x:aim.x,z:aim.z,shake:0,hit,heading:dog.heading};
      emit('tom-plop',{x:aim.x,z:aim.z,hit});
      if(hit){
        dog.dip=0;
        yield* k.wait(1.35,(u,dt)=>{k.rest(dog,dt);dog.sit=min(1,u*9);k.face(girl,dog,dt,8);girl.cheer=max(girl.cheer,u>.45?abs(sin(PI*3*u)):0)});
        emit('tom-fluff',{x:dog.x,z:dog.z});
        yield* k.wait(1.2,(u,dt)=>{tom.heap&&(tom.heap.shake=u);dog.sit=max(0,1-u*3);dog.shake=.95*sin(u*46)*sin(PI*min(1,u*1.1));k.face(girl,dog,dt,8);girl.cheer=max(girl.cheer,abs(sin(PI*2*u)))});
        dog.sit=dog.shake=0;if(tom.heap)tom.heap.shake=1;
        // She shakes herself and comes back at once: such a tree has to be looked at.
        done('den',dog);hits++;mood='come'
      }else{
        // She comes to look what that was. Never away again after a miss: a child who
        // presses all the time would chase her off for ever.
        mood='come';hits=9
      }
      since=0;dog.goal=null;prompt=hits<2?press:off;if(clumsy){prompt=null;leave=fell=true}
    }
    if(hits)rests.denTill=clock+again;
    prompt=null;dog.dip=0;
    leap(under(),.25,.5);emit('tom-down',place);
    for(let first=true;tom.arc;first=false){const dt=yield;if(!first)crowd(dt)}
    tom.den=null;if(fell&&walk.games){const q=walk.games.find('cats');if(q)q.thud('red')}
  });

  // ---- What the button offers
  function offers(){
    if(!tom.out)return [];
    const seen=id=>tom.pranks.find(q=>q.id===id).done,list=[];
    const ground=!cat.air&&!tom.arc&&dog.y<.1&&!dog.air&&!walk.treasure&&!taken2();
    // Another player has the cat: only he decides where he sits.
    if(walk.who==='girl'||away(cat))return list;
    if(tom.on)return [{id:'tom-off',label:walk.who==='cat'?'Слезть':'Ссадить',icon:'down',at:dog,range:9,bias:walk.who==='cat'?0:8.6,scene:dismount}];
    if(walk.who==='dog'){
      if(ground)list.push({id:'tom-ride',label:'Покатать',icon:'ride',at:cat,range:1.6,bias:7.6,scene:mount});
      return list
    }
    const a=atan2(cat.x-spruce.x,cat.z-spruce.z),edge={x:spruce.x+sin(a)*spruce.r,z:spruce.z+cos(a)*spruce.r};
    if(!(walk.mate&&walk.mate.den)&&!resting('den'))list.push({id:'tom-den',label:'На ёлку!',icon:'den',at:edge,range:2.8,bias:seen('den')?.3:-3,scene:hide});
    const seat=cat.y<.2&&bench();
    if(seat&&!resting('bench',seat))list.push({id:'tom-bench',label:'Прыг!',icon:'bench',at:seat,range:2,bias:seen('bench')?.2:-3.5,scene:onBench(seat)});
    if(ground&&asleep<=0)list.push({id:'tom-ride',label:'Верхом!',icon:'ride',at:dog,range:shown==='tom-ride'?1.7:1.3,bias:seen('ride')?2.4:.6,scene:mount});
    return list
  }
  // The joke has just been played here.
  function resting(id,seat){return id==='den'?clock<rests.denTill&&tom.pranks[1].done:id==='bench'&&clock<rests.benchTill&&(!seat||rests.bench===seat)}
  // A seat nobody sits on.
  const taken=q=>!!walk.guests&&walk.guests.dogs.some(d=>gap(d,q)<.9||d.master&&d.master.sit&&gap(d.master,q)<1.4);
  function bench(){
    return benches.filter(q=>!taken(q)).sort((p,q)=>gap(p,cat)-gap(q,cat))[0]
  }
  // What he dreams of: one thing at a time, and never the same one for long. Whoever does
  // not follow it for a while is not asked again and again, he has another idea. A stranger
  // right next to him comes first, a ride last.
  const patience=20,cold=80,close=4.2,tired={};
  let want=null,dull=0,best=0,glance=0;
  const open=(id,any)=>{const t=tom.pranks.find(q=>q.id===id);return !t.done&&!(id==='ride'&&(walk.treasure||taken2()||!any&&asleep>0))};
  const stranger=skip=>walk.guests&&walk.guests.stranger?walk.guests.stranger(walk.lead(),skip):null;
  const cool=key=>tired[key]>clock;
  const valid=w=>w.who?!w.who.known&&!w.who.gone:open(w.id,w.any);
  const goal=w=>w.who?walk.guests.nearby(w.who):w.id==='ride'?dog:place(w.id);
  const choose=w=>{want=w;dull=0;best=w?gap(walk.lead(),goal(w)):0};
  const pal=who=>({id:'friend',key:'friend '+who.id,who,icon:who.kind==='cat'?'cat':'friends'});
  function dream(any){
    const me=walk.lead(),list=[],no=any?()=>false:cool;
    for(const t of tom.pranks)if(open(t.id,any)&&!no(t.id))list.push({id:t.id,key:t.id,icon:t.icon,any,cost:t.id==='ride'?30:gap(me,place(t.id))+(t.id==='birds'?2:0)});
    const who=stranger(id=>no('friend '+id));
    // They live behind the house. From the yard he goes there when nothing else is left.
    if(who){const d=gap(me,who);list.push(Object.assign(pal(who),{cost:d<close?-9:d<16?d-3:d+16}))}
    choose(list.sort((a,b)=>a.cost-b.cost)[0]||null);return want
  }
  // `any`: somebody asks for it, also when everything has been turned down a moment ago.
  function wish(any){
    if(want&&!valid(want))want=null;
    const w=want||dream(any);
    return w?{id:w.id,icon:w.icon,at:goal(w),face:w.who&&w.who.icon}:null
  }
  function longing(dt){
    if(walk.who!=='cat'||walk.busy())return;
    if((glance-=dt)<=0){
      glance=.3;const who=stranger(id=>cool('friend '+id));
      if(who&&gap(walk.lead(),who)<close&&!(want&&want.who&&(want.who===who||gap(walk.lead(),want.who)<close)))choose(pal(who))
    }
    if(!want||!valid(want))return;
    const r=gap(walk.lead(),goal(want));
    // A dog who comes nearer by himself is no answer, only his own steps are.
    if(r<best-.6){best=r;if(walk.lead().pace>.3)dull=0}dull+=dt;
    if(dull>patience){tired[want.key]=clock+cold;want=null}
  }
  function place(id){
    if(id==='ride')return {x:dog.x,z:dog.z};
    if(id==='birds')return walk.birdsAt||{x:-6.1,z:16.4};
    if(id==='bench'){const q=bench();return {x:q.x,z:q.z}}
    const me=walk.lead(),a=atan2(me.x-spruce.x,me.z-spruce.z);
    return {x:spruce.x+sin(a)*2.5,z:spruce.z+cos(a)*2.5}
  }

  // ---- Every frame
  function sync(){cat.x=dog.x;cat.z=dog.z;cat.y=dog.y+back;cat.floor=dog.floor;cat.heading=dog.heading;cat.pace=dog.pace;cat.speed=dog.speed;cat.air=false;cat.v=0}
  function tick(dt,push){
    clock+=dt;
    // A puppet: his own player moves him, see crew.js.
    if(!tom.out||away(cat))return;
    longing(dt);asleep=max(0,asleep-dt);
    // Seen for a while and not pressed: he does not want to ride now.
    if(shown==='tom-ride'&&!walk.busy()&&asleep<=0&&walk.who==='cat'){if((offered+=dt)>ignored){offered=0;asleep=pause}}else if(walk.busy())offered=0;
    if(gap(cat,dog)>2.2)shown='';
    tom.rustle=max(0,tom.rustle-dt*1.5);
    if(tom.den&&!tom.arc)tom.load=min(1,tom.load+dt/1.5);
    if(tom.heap){tom.heap.age+=dt;if(tom.heap.age>(tom.heap.hit?1.35+1.2+.6:3.2))tom.heap=null}
    // He asks for Lili when she is free. Once she is his, he keeps her.
    tom.wants=!!tom.den&&(tom.wants||!walk.crew||!walk.crew.engaged());
    if(tom.den&&!tom.arc){
      // A firm push on the stick means: down again.
      if(push<.2)loose=true;
      tug=push>.35?tug+dt:0;
      if(tug>(loose?.3:2.5)&&walk.who==='cat')leave=true
    }
    if(play>0){play=max(0,play-dt);cat.swat=.85*sin(PI*(1-play/.75));if(!play)cat.swat=0}
    // Two jumped on in the same moment: Winter may stay.
    if(tom.on&&second()&&walk.skin==='red')alight();
    if(tom.on){sync();return}
    if(tom.arc){fly(dt);return}
    if(tom.den)return;
    leapStep(cat,cat,dt,true);settle(cat,cat);settleTimers(cat,dt);
    if(cat.floor>.3&&!cat.air){const q=benches.filter(q=>gap(q,cat)<1.2)[0];if(q){done('bench',cat);rests.bench=q;rests.benchTill=clock+again}}
    // Three friends never stand inside each other. Whoever is played stays put.
    const m=walk.mate;
    if(cat.y<.3)for(const a of m&&m.out&&!m.on&&!m.den?[girl,dog,m]:[girl,dog]){
      let x=a.x-cat.x,z=a.z-cat.z,d=hypot(x,z);
      // On the very same spot: any direction will do, but not the same for both.
      if(d<.01){x=walk.skin==='red'?1:-1;z=0;d=1e-3;x*=d}
      const k=min(.42-d,3*dt);
      if(k<=0||a.y>.3)continue;
      if(walk.lead()===cat&&(!walk.busy()||!!cat.fun)&&!away(a))a.floor=nav.move(a,x/d*k,z/d*k,a.radius);
      else cat.floor=nav.move(cat,-x/d*k,-z/d*k,cat.radius)
    }
  }
  // The arrow. In the tree it means: down.
  function jump(free){
    // While Lili is still under the snow he waits and comes down after it.
    if(tom.den){if(tom.arc)return false;leave=true;return true}
    return !!free&&!tom.arc&&!play&&prepareJump(cat,true)
  }
  // Whatever was going on is over. He stands on the ground, or stays on her back.
  function release(){
    if(away(cat)){prompt=null;return}
    prompt=null;leave=false;play=0;roam=null;cat.swat=0;
    const n=tom.den,a=tom.arc;
    if(n){const q=under();cat.x=q.x;cat.z=q.z}
    else if(a){const p=typeof a.to==='function'?beside():a.to;cat.x=p.x;cat.z=p.z;cat.y=max(floorY,p.y)}
    if(n||a){if(n||cat.y<.3)cat.y=floorY;cat.floor=cat.y;resetJump(cat);cat.pace=cat.speed=0}
    tom.den=tom.arc=tom.fall=tom.heap=null;tom.load=tom.rustle=0
  }
  // Where to look from while he sits in the tree.
  function view(){
    const n=tom.den;
    if(!n||away(cat))return null;
    return {id:'den',x:spruce.x+sin(n.a)*2.15,z:spruce.z+cos(n.a)*2.15,yaw:n.yaw,far,y:1.1,high:1.6,free:false}
  }
  return Object.assign(tom,{come,trail,tick,leap,offers,wish,place,
    // What the yellow button says now, see action() in walk.js.
    showing(id){shown=id},
    // The bubble and the button mean the same: is this offer what he is dreaming of?
    meant:o=>!!want&&(want.who?o.at===want.who||o.at===want.who.ground:o.id==='tom-'+want.id||want.id==='birds'&&o.id==='hunt'),
    jump,alight,release,view,mount,hide,onBench,bench,benches,taken,resting,count:done,
    prompt:()=>prompt,call(){called=1},
    // Is Lili near enough and still enough to be climbed?
    reach:()=>!cat.air&&!tom.arc&&dog.y<.1&&!dog.air&&!walk.treasure&&!taken2()&&gap(cat,dog)<7,
    // For a picture he stands in the first of these places that is free.
    pose(spots,heading){
      release();tom.on=false;const p=spots.find(q=>free(q,.2)&&gap(q,girl)>.35&&gap(q,dog)>.35)||spots[0];
      Object.assign(cat,{x:p.x,z:p.z,y:floorY,floor:floorY,pace:0,speed:0,heading});resetJump(cat)
    }})
}
