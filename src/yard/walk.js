import {spawn,home,zoneAt,floorY} from './layout.js';
import {climb,stride} from './terrain.js';
import {hold} from './leash.js';
import {makeRoles,fields,bowl} from './roles.js';
import {turn,clamp} from '../navigation.js';
import {steady} from './steady.js';
import {prepareJump,leapStep,settle,settleTimers,resetJump} from '../leap.js';

// The whole walk without a single polygon: who goes where, what Lili wants and
// what the button does. The view listens to `emit`. A test plays it in Node.
const run=2.42;
const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const ease=(dt,k)=>1-Math.exp(-dt*k);
const threshold=home.side==='x'?{x:home.x+.75,z:home.z}:{x:home.x,z:home.z-.75};
const doorway=Math.atan2(home.x-threshold.x,home.z-threshold.z);

export function makeWalk({nav,season='summer',random=Math.random,emit=()=>{}}){
  // Winter the cat is the third hero. `winter` is a season here, so his own part
  // of the walk is called `tom`, see winter-play.js.
  const girl={...spawn.girl},dog={...spawn.dog},cat={...spawn.dog},heroes={girl,dog,cat};
  const task=(id,title,need=1)=>({id,title,need,have:0,done:false});
  const tasks=[
    task('sniff','Понюхать новости',3),
    task('toilet','Дела под кустиком'),
    task('friends','Найти друзей',2),
    task('water','Попить воды'),
    task('ball',season==='winter'?'Поймать снежки':'Поиграть в мячик',3),
    season==='winter'?task('tree','Зажечь ёлку',3):task('pigeons','Вспугнуть голубей',2)
  ];
  const by=id=>tasks.find(t=>t.id===id);
  const smelled=new Set();
  const state={girl,dog,cat,tasks,season,who:'girl',length:2.8,pull:0,mess:null,bag:false,birdsAt:null,lights:0,over:false,
    // Neighbours with their dogs, see friends.js. `treasure` is what Lili carries for them.
    guests:null,treasure:'',
    // The cat hunts pigeons, see hunt.js. `birds` are those of this screen, from pigeons.js.
    hunt:null,birds:null,
    // The family car with its jokes, see kadjar-play.js. It plugs in like the neighbours.
    car:null,tom:null,see:null,
    // Other players, see crew.js: `mate` is the second cat, `toy` a ball that lies and
    // waits for a live Lili, `bowl` fresh water for her.
    crew:null,mate:null,skin:'cat',toy:null,bowl:null,
    // `fetched`: the ball in her mouth is for the girl. `pouring`: a bowl is on its way.
    // `asked`: what Lili has begged for, {what,at}. `clip`: the strap is on her collar.
    fetched:false,pouring:false,asked:null,clip:true,
    // Pranks with each other, see antics.js. Only in the common yard.
    antics:null,
    // Lili's own game, see paws.js: `dash` is how much faster than a trot she gallops, `roams`: the
    // game has the stick, but the lens follows as on any walk; `scent`: the way to her wish;
    // `hush`: who hides just now, no name hangs over her.
    dash:1,roams:false,scent:null,hush:'',
    // Everything that came later, see games.js. `hold`: the finger lies on the yellow button.
    games:null,hold:{on:false,t:0},
    act:'',phase:0,time:0};
  // Two scenes can run side by side. `script` is mine: I have pressed the button for it.
  // `aide` belongs to a friend whom nobody plays, she does her half by herself while my own
  // stick and button stay free. A run knows whose bodies it has, how far the strap may reach
  // (`far`, `loose`: it is off), whether it can still be called off (`soft`) and how to film it.
  let script=null,aide=null,inside=null,order=null,after=null;
  let idle=0,strollTo=null,strollFor=0,side=1,insist=0,nap=0,eased=true,gone=false,parted=false,lookAt=0;
  let mark=null,late=0,closest=0,drawn=0,wing=1,wingFor=0,stood=0,post=null,clipAt=0,catching=false,lasting=null,lastFor=0;const shown={id:'',at:null};
  const has=(r,a)=>!!r&&(a===girl?r.girl:a===dog?r.dog:r.cat);

  // Whom the player moves. On Lili's back Winter steers her.
  const leading=()=>state.who==='cat'&&state.tom.on?dog:heroes[state.who];
  // Who has to stand and wait: a scene has them, or they are in the air.
  // Whom another player moves. He is only shown here, nothing may push or turn him.
  const away=a=>!!state.crew&&state.crew.far(a);
  const loose=()=>!!state.crew&&state.crew.loose();
  // Everybody may go home, see src/home-crew.js.
  const lodger=()=>true;
  // With door.js the way home is a game of its own. A walk without games keeps this plain one.
  const plain=()=>lodger()&&!(state.games&&state.games.find('door'));
  const held=a=>away(a)||taken(a)||kept(a)||has(aide,a);
  // The same without the script of a friend: something stronger has this body, or a prank.
  const taken=a=>!!state.see&&state.see.has(a)||has(script,a)||a===cat&&!!state.tom&&!!state.tom.arc||!!state.games&&state.games.has(a);
  const kept=a=>a!==leading()&&!!state.antics&&state.antics.kept(a);
  // Who I am, and whether this friend is led by the game on my screen.
  const me=()=>state.who==='cat'?state.skin:state.who;
  const alone=a=>!away(a)&&a!==leading()&&a!==heroes[state.who]&&(a===girl||a===dog||a===cat&&!!state.tom&&state.tom.out);

  function place(a,p,radius){
    Object.assign(a,{x:p.x,z:p.z,y:floorY,heading:p.heading,speed:0,pace:0,radius,floor:floorY,
      way:[],goal:null,refresh:0,stuck:0});
  }
  function start(){
    place(girl,spawn.girl,.24);place(dog,spawn.dog,.252);place(cat,spawn.dog,.2);
    Object.assign(girl,{crouch:0,throw:0,wave:0,cheer:0,look:0,pet:0});
    Object.assign(dog,{bark:0,dip:0,shake:0,sit:0,carry:false,impact:0,swat:0});
    Object.assign(cat,{meow:0,impact:0,swat:0});
    resetJump(dog);resetJump(cat);state.length=2.8;stop()
  }
  // Everything is over: mine and hers. What lies about in the yard stays there for whoever comes.
  function stop(){dismiss();calloff();
    strollTo=null;girl.way=[];dog.way=[];cat.way=[];poses.forEach(q=>{q.want=null});
    if(dog.carry&&!state.treasure&&!state.fetched&&!away(dog)){dog.carry=false;emit('drop')}
  }
  // Only mine: she goes on with hers.
  function calloff(){
    const r=script;script=null;if(r)end(r);
    grip=null;state.hold.on=false;
    order=after=null;state.act='';state.phase=0;insist=0;
    for(const a of [girl,dog,cat])if(!has(aide,a)){a.way=[];if(!away(a))neutral(a)}
    if(state.guests)state.guests.release();
    if(state.car)state.car.release();
    if(state.hunt)state.hunt.release();
    if(state.tom)state.tom.release();
    if(state.antics)state.antics.release();
    if(state.see)state.see.release();
    if(state.games)state.games.release()
  }
  // Only hers. Called from the middle of her own scene it ends with that step.
  function dismiss(){
    const r=aide;if(!r)return;
    if(inside===r){r.dead=true;return}
    aide=null;end(r);for(const a of [girl,dog,cat])if(has(r,a)&&!away(a)){a.goal=null;a.way=[];neutral(a)}
  }
  // A scene that is broken off tidies up after itself, see `finally` in roles.js.
  function end(r){
    if(r.film&&state.antics)for(const [a,h] of [[girl,'girl'],[dog,'dog']])if(has(r,a)&&state.antics.acting(h)===r.film)state.antics.quit(h);
    if(r.gen&&inside!==r)r.gen.return();else r.dead=true
  }
  function neutral(a){
    mime(a,null);
    if(a===girl)Object.assign(girl,{crouch:0,throw:0,pet:0,look:0,reachUp:0});else if(a===dog)Object.assign(dog,{dip:0,shake:0,sit:0})
  }
  // A pose for the face and the limbs, in the words of `plain` in antics.js. It comes and goes
  // softly; `mime(body,null)` lets it go. Only on this screen: what all shall see is a film.
  // It lies in `body.quiet`: `body.fun` belongs to the films of the games, see funOf() there.
  const poses=new Map(),spots=/^([aprlguv][xyz]|h[xyzhdw]|lefty|hip[yz]|toe|groom(Side|At))$/;
  function mime(a,numbers){
    let q=poses.get(a);if(!q){if(!numbers)return;poses.set(a,q={want:null,k:0,now:{}})}
    q.want=numbers
  }
  function easePoses(dt){
    poses.forEach((q,a)=>{
      const w=away(a)?null:q.want,e=ease(dt,9);
      if(!w&&!q.k)return;
      q.k+=((w?1:0)-q.k)*e;
      if(!w&&q.k<.03||away(a)){q.k=0;if(a.quiet===q.now)a.quiet=null;q.now={};return}
      // Where a hand goes is no matter of degree: it starts from there, only its weight grows,
      // and then it follows quickly.
      const swift=ease(dt,26);
      for(const n in w||q.now){
        const place=spots.test(n)&&!/^h[xyz]$/.test(n),v=w?w[n]:place?q.now[n]:0,was=q.now[n];
        q.now[n]=was===undefined?place?v:v*e:was+(v-was)*(place?swift:e)
      }
      if(w)for(const n in q.now)if(w[n]===undefined)q.now[n]*=1-e;
      q.now.k=q.k;a.quiet=q.now
    })
  }

  // ---- Moving about
  function face(a,p,dt,k=11){if(!away(a))a.heading+=turn(a.heading,Math.atan2(p.x-a.x,p.z-a.z))*ease(dt,k)}
  function step(a,x,z,speed,dt){
    if(away(a))return;
    if(a===dog){
      // Lili never runs through the girl, her way bends round her feet.
      const gx=girl.x-dog.x,gz=girl.z-dog.z,l=Math.hypot(x,z)||1,ux=x/l,uz=z/l,along=gx*ux+gz*uz,off=gx*uz-gz*ux;
      if(along>0&&along<l&&along<1.3&&Math.abs(off)<.5&&Math.hypot(x-gx,z-gz)>.5){
        // In a narrow gap there is no way round: then the girl has to make room.
        // Nor is one that leads into a lamp post.
        const k=[off>0?-.56:.56,off>0?.56:-.56].find(k=>{const q={x:girl.x+uz*k,z:girl.z-ux*k};return nav.valid(q.x,q.z,.2)&&nav.clear(dog,q)});
        if(k){x=gx+uz*k;z=gz-ux*k}
      }
    }
    const n=Math.hypot(x,z);
    a.moved=true;
    a.pace+=((n>1e-5?speed:0)-a.pace)*ease(dt,speed>a.pace?a.zip||9:14);
    if(n>1e-5){
      a.heading+=turn(a.heading,Math.atan2(x,z))*ease(dt,15);
      // Uphill it is slower, downhill a little faster, see terrain.js.
      const d=Math.min(a.pace*dt*stride(climb(a.x,a.z,x/n,z/n)),n>1?Infinity:n),ox=a.x,oz=a.z;
      a.floor=nav.move(a,x/n*d,z/n*d,a.radius);
      const moved=Math.hypot(a.x-ox,a.z-oz);
      a.stuck=moved<d*.2?a.stuck+dt:0;
      // Running on the spot against a wall looks silly.
      if(moved<d*.2)a.pace*=1-ease(dt,20)
    }
    a.speed=clamp(a.pace/run,0,1);
  }
  function rest(a,dt){if(away(a))return;a.pace+=-a.pace*ease(dt,14);if(a.pace<.02)a.pace=0;a.speed=clamp(a.pace/run,0,1);a.stuck=0}
  // Drifts, balls and snowmen of the games: one walks round them.
  const lumps=()=>state.games?state.games.lumps():null;
  // Returns true on arrival, or when the way is blocked and this is close enough.
  // One with a mind of his own is not waited for.
  function go(a,goal,speed,dt,near=.09){
    if(away(a))return true;
    const d=gap(a,goal);
    let planned=false;
    a.refresh-=dt;
    if(d<=near){a.way=[];rest(a,dt);return true}
    if(a.stuck>.55){a.stuck=0;a.way=[];a.goal=null;if(d<near+.6)return true}
    if(!a.goal||a.refresh<=0&&gap(goal,a.goal)>.12){
      a.goal={x:goal.x,z:goal.z};a.refresh=.3;
      a.way=nav.path(a,[goal],lumps());planned=true;
      const end=a.way[a.way.length-1];
      if(end&&gap(end,goal)>.02&&nav.valid(goal.x,goal.z,a.radius))a.way.push(a.goal)
    }
    while(a.way.length&&gap(a.way[0],a)<.09)a.way.shift();
    if(!a.way.length){
      // No way to get any closer counts as an arrival, not as a reason to wait.
      a.goal=null;rest(a,dt);
      return planned||d<near+.45
    }
    const q=a.way[0],last=a.way.length===1;
    step(a,q.x-a.x,q.z-a.z,last?Math.min(speed,.5+d*3.4):speed,dt);
    return false
  }

  // ---- Little scenes. Each `yield` waits for the next frame and gets its dt.
  function* wait(seconds,each){for(let t=0;t<seconds;){const dt=yield;t+=dt;each&&each(Math.min(1,t/seconds),dt)}}
  function* bring(a,goal,speed,near,limit=14){
    a.goal=null;
    for(let t=0;t<limit;){const dt=yield;t+=dt;if(go(a,typeof goal==='function'?goal():goal,speed,dt,near))return true}
    return false
  }
  function* look(a,p,seconds=.22){yield* wait(seconds,(u,dt)=>face(a,p,dt,18))}
  function count(id,at){
    const t=by(id);
    if(!t||t.done)return;
    t.have++;
    emit('progress',{task:t,at});
    if(t.have>=t.need){
      t.done=true;emit('done',{task:t,at,all:tasks.every(q=>q.done)})
    }
  }
  const steps={wait,bring,look,face,step,go,rest,ease,count,mime};
  // `body` belongs to this run now, `far` is the strap it needs. A friend's own script gives way.
  function claim(r,a,far=0,gentle=false){
    r[a===girl?'girl':a===dog?'dog':'cat']=true;r.far=Math.max(far,0);r.soft=gentle;
    if(r!==aide&&has(aide,a))dismiss()
  }
  // The errands of the girl and of Lili, each with her own half, see roles.js.
  const roles=makeRoles({walk:state,nav,random,emit,steps,away,alone,held,claim,by,count,smelled,heel,start:launch});
  function* leave(r){
    claim(r,girl,0,true);claim(r,cat,0,true);
    if(away(girl)){claim(r,dog,0,true);yield* bring(leading(),threshold,2.4,.3);emit('leave');return}
    yield* bring(girl,threshold,2.4,.2,7);
    r.soft=false;girl.heading+=turn(girl.heading,doorway);
    emit('leave')
  }
  // Up to a friend for a prank. He may be gone before I am there: then nothing happens.
  // The stick calls it off, the little film goes on by itself.
  const prank=o=>play('guest',Object.assign(function*(){
    const a=leading(),b=o.body||state.crew.body(o.to);
    // Only the two who play: whoever looks on may step out of the picture, see `aside`.
    const r=script;for(const c of [girl,dog,cat])if(a===c||b===c)claim(r,c,9,true);a.goal=null;
    const goal=()=>{
      const k=o.rear?b.heading+Math.PI:Math.atan2(a.x-b.x,a.z-b.z),q={x:b.x+Math.sin(k)*o.reach,z:b.z+Math.cos(k)*o.reach};
      return nav.valid(q.x,q.z,a.radius)?q:{x:b.x,z:b.z}
    };
    for(let t=0;t<1.7&&(gap(a,b)>o.reach+.16||o.rear&&gap(a,goal())>.2);){const dt=yield;t+=dt;if(go(a,goal(),2.9,dt,.08))break}
    if(gap(a,b)>o.reach+1)return;
    yield* look(a,b,.14);if(o.go()===false)return;
    yield* wait(o.time,(u,dt)=>face(a,b,dt,8))
  },{tom:true}));
  // Scenes with the neighbours are written in friends.js out of the same steps.
  const kit=Object.assign({},steps,{lock(g,d,far=0,gentle=false,c=false){
    const r=script;if(!r)return;
    r.girl=g;r.dog=d;r.cat=c;r.far=far;r.soft=gentle;if(g&&has(aide,girl)||d&&has(aide,dog))dismiss();
    // Both are needed: the ball goes into her pocket first.
    if(g&&d&&state.fetched&&!away(dog)){state.fetched=dog.carry=false;emit('drop')}
  }});
  const own=Object.assign({},steps,{lock(){}});
  const scenes=Object.assign({leave,guest:(r,scene)=>scene(kit)},roles.scenes);
  // Only one body is needed for these: whoever is chosen meanwhile, she finishes it by herself.
  const alight=/^(guest|toilet|pat|roll|sniff|leave)$/;
  const fresh=(name,solo)=>({name,solo,gen:null,girl:false,dog:false,cat:false,far:0,soft:false,loose:false,film:'',shot:null,dead:false,t:0});
  function play(name,arg){
    if(script||!scenes[name])return false;
    // Lili is in the middle of a game with somebody else: she cannot be stroked now.
    if(name==='pat'&&state.games&&state.games.has(dog))return false;
    // Lili needs her back for everything but his own jokes.
    if(state.tom&&!(arg&&arg.tom)&&alight.test(name))state.tom.alight();
    const r=fresh(name,name!=='guest'&&name!=='leave');
    order=after=null;state.act=name;script=r;turns++;r.gen=scenes[name](r,arg);advance(r);idle=0;eased=false;
    return true
  }
  function finish(r){
    // The lens may look on a little longer than the scene is long.
    if(r===script&&r.shot&&r.shot.stay){lasting=r.shot;lastFor=r.shot.stay}
    for(const a of [girl,dog,cat])if(has(r,a)){a.goal=null;a.way=[]}
    if(r===aide)aide=null;else{script=null;state.act='';girl.goal=dog.goal=cat.goal=null}
  }
  // One step of a run. Scenes may break off themselves or each other in the middle of it.
  function advance(r,dt){
    const was=inside;inside=r;let done;
    try{done=r.gen.next(dt).done}finally{inside=was}
    if(r.dead){r.gen.return();if(r===aide)aide=null;return}
    if(done&&(r===script||r===aide))finish(r)
  }
  // ---- The second script. `scene` is a generator function: one of roles.js, or with
  // walk.aide.start() one of a later game, which gets the steps `k` like those of friends.js
  // (k.wait, k.bring, k.go, k.look, k.face, k.mime, k.rest …). Only for a friend who is alone.
  // The name is given in so many letters: a build for the web shortens those of functions.
  function launch(scene,a,name){
    if(aide||inside||!alone(a)||held(a)||state.over||state.car&&state.car.riding())return false;
    const r=fresh(name,true);r[a===girl?'girl':a===dog?'dog':'cat']=true;
    aide=r;r.gen=scene(r);advance(r);return true
  }
  const helper={
    // true: she has begun. `who` is 'dog' or 'girl'; `far` metres of strap, or `loose` without it.
    start:(scene,who='dog',{far=6,loose=false,name='game'}={})=>launch(r=>{r.far=far;r.loose=loose;return scene(own)},heroes[who],name),
    // Busy at all, or with this body, or with this scene.
    busy:who=>!!aide&&(!who||has(aide,heroes[who]||null)||aide.name===who),
    stop:dismiss,get name(){return aide?aide.name:''}
  };
  function assist(dt){
    const r=aide;
    if(!r){roles.mind(dt);return}
    const a=r.girl?girl:r.dog?dog:cat;
    // Somebody plays her now, or something stronger has her: what she has begun lies there.
    if(!alone(a)||state.over||state.see&&state.see.has(a)||state.games&&state.games.has(a)||(r.t+=dt)>95){dismiss();return}
    // In the middle of somebody else's prank she waits.
    if(taken(a)||kept(a)&&state.antics.acting(a===girl?'girl':a===dog?'dog':state.skin)!==r.film){rest(a,dt);return}
    // The girl walks on: she gives up a smell she has not reached yet. Water she drinks up first.
    if(r.soft&&!r.loose&&a===dog&&r.name!=='lapUp'&&gap(girl,dog)>(girl.pace>1?3.2:r.far+.4)){dismiss();return}
    // A ball in the air or a full bowl is better than any plan of her own.
    if((r.name==='sniff'||r.soft&&/^(toilet|light)$/.test(r.name))&&(state.toy||state.bowl||state.pouring)){dismiss();return}
    // Nor does she stand with her nose in the grass while the girl is far ahead.
    if(r.name==='sniff'&&girl.pace>1&&gap(girl,dog)>2.7){dismiss();return}
    advance(r,dt)
  }

  // ---- What the button offers here
  let stock=[];
  function action(){
    if(state.over)return null;
    // Pulling a stick needs the button in the middle of a scene.
    if(script)return state.guests&&state.guests.prompt()||state.car&&state.car.prompt()||state.tom&&state.tom.prompt()||state.hunt&&state.hunt.prompt()||state.see&&state.see.prompt()||state.games&&state.games.prompt()||null;
    if(state.games&&state.games.busy())return state.games.prompt();
    if(state.car&&state.car.riding())return state.car.prompt();
    const list=stock=[],lead=leading(),purr=state.who==='cat',kid=state.who==='girl';
    // In the middle of a game only the neighbours have something to offer.
    const playing=!!state.guests&&!!state.guests.playing()&&!state.mess&&!state.bag;
    const offer=(id,label,icon,at,range,bias,arg)=>{
      const d=gap(lead,at);
      if(d<=range)list.push({id,label,icon,at,arg,score:d+bias})
    };
    const plug=(o,more)=>{
      const d=gap(lead,o.at);
      if(d<=o.range)list.push(Object.assign({id:o.id,label:o.label,icon:o.icon,at:o.at,arg:o.scene,tap:o.tap,score:d+o.bias},more))
    };
    const best=()=>list.sort((a,b)=>a.score-b.score)[0]||null;
    // In a round only that round has something to say.
    if(state.games&&(state.games.only()||state.games.waits())){for(const o of state.games.offers(lead))plug(o,{face:o.face,hop:o.hop,soon:o.soon,hold:o.hold});const o=best();shown.id=o?o.id:'';shown.at=o?o.at:null;return o}
    // A cat has jokes in his head. The errands are left to Lili and the girl.
    // Neighbours are his friends as well as Lili's, see cat-friends.js.
    if(purr){
      if(state.guests)for(const o of state.guests.offers(lead,girl,dog))plug(o,{face:o.face});
      if(state.hunt)for(const o of state.hunt.offers())plug(o,{face:o.face});
      for(const o of state.tom.offers())plug(o);
      if(state.see)for(const o of state.see.offers())plug(o,{face:o.face});
      if(state.games)for(const o of state.games.offers(lead))plug(o,{face:o.face,soon:o.soon,hold:o.hold});
      if(gone&&plain())offer('leave','Домой','home',threshold,1.9,state.tom.on?-3:1.2);
      // What the button says it goes on saying, unless something is clearly nearer: no flicker
      // under a small finger while two friends walk about.
      for(const o of list){if(o.id===shown.id&&o.at===shown.at)o.score-=.4;if(state.tom.meant(o))o.score-=2}
      const a=best();shown.id=a?a.id:'';shown.at=a?a.at:null;state.tom.showing(shown.id);
      return a
    }
    // The girl has hands, Lili has a nose: each has a list of her own, see roles.js. Together
    // they have the seesaw, the car and the way home. `both`: nobody else leads one of the two.
    const both=!away(girl)&&!away(dog)&&gap(girl,dog)<7,all=tasks.every(t=>t.done);
    for(const o of roles.offers(lead))plug(o,{arg:o.arg,hop:o.hop});
    if((all||gone)&&plain())offer('leave','Домой','home',threshold,all?2.6:1.9,all?-6:1.2);
    // The neighbours. The girl has only the help of her Lili, so it is Lili who barks.
    // Whom she meets herself she strokes, see girl-friends.js: here she helps in a game of Lili's.
    if(state.guests&&(kid?both:gap(girl,dog)<7||away(girl)))for(const o of state.guests.offers(lead,girl,dog))if(!kid||/^(reply|reach|gift|photo|mend)$/.test(o.id))
      plug(kid&&says[o.id+o.icon]?Object.assign({},o,{label:says[o.id+o.icon]}):o,{face:o.face,guest:true});
    if(state.car&&!playing&&both)for(const o of state.car.offers(lead,girl,dog))plug(o);
    if(state.tom&&!playing)for(const o of state.tom.offers())plug(o);
    if(state.see&&!playing)for(const o of state.see.offers())plug(o,{face:o.face});
    if(state.games&&!playing)for(const o of state.games.offers(lead))plug(o,{face:o.face,hop:o.hop,soon:o.soon,hold:o.hold});
    if(playing)return list.filter(a=>a.guest).sort((a,b)=>a.score-b.score)[0]||null;
    if(!list.length){const o=roles.idle(lead,idle,shown.id);if(o)list.push(o)}
    const o=best();shown.id=o?o.id:'';return o
  }
  // The bark belongs to Lili, the girl asks her for it.
  const says={replywoof:'Лили, голос!',replyhowl:'Лили, пой!'};
  function act(a){
    if(a&&a.tap){a.tap();return true}
    if(a&&a.hold){a.hold.down&&a.hold.down();a.hold.up&&a.hold.up(0);return true}
    return a?play(scenes[a.id]?a.id:'guest',a.arg):false
  }
  function use(){const a=action();lit.free();return act(a)}
  // The same on the page: what the yellow button shows, and a finger on it. It does not change
  // under the finger, whichever game it belongs to, see steady.js. What is no longer there goes at once.
  const over={hand:()=>!state.fetched||!dog.carry,lapUp:()=>!state.bowl,clean:()=>!state.mess,bin:()=>!state.bag,serve:()=>!!state.bowl||state.pouring};
  const lit=steady(()=>state.time,{ripe:()=>leading().pace>.3?0:1.5,dead:o=>o.past?o.past():!!over[o.id]&&over[o.id](),there:o=>stock.some(q=>q.id===o.id)});
  let turns=0;const was={x:0,z:0};
  const button=()=>{
    // Put down somewhere else, out of the car or behind the curtain: there it is a new picture.
    const a=leading();if(gap(a,was)>1)turns++;was.x=a.x;was.z=a.z;
    return lit.show(action(),state.who+state.skin+turns+(script?'?':'')+(state.games&&state.games.busy()?'!':'')+(state.over?'.':''))
  };
  const press=()=>act(lit.press(action()));
  // The finger goes down on a button that wants to be held, and up again. True: it was such a button.
  let grip=null;
  function grab(on){
    if(on){const a=grip?null:button();if(!a||!a.hold)return !!grip;grip=a.hold;state.hold.on=true;state.hold.t=0;grip.down&&grip.down();return true}
    const g=grip;if(!g)return false;grip=null;state.hold.on=false;g.up&&g.up(state.hold.t);return true
  }
  // The place that moves the current wish forward. Also feeds the map.
  function target(id){
    const lead=leading(),at=roles.target(id,lead);
    if(at)return at;
    if(id==='friends'&&state.guests)return state.guests.target(lead)||threshold;
    if(id==='pigeons')return state.birdsAt||{x:-6.1,z:16.4};
    return threshold
  }
  // A game in the middle of its story comes first, a new one before the errands, and one
  // that can wait fills the empty bubble, see choose() in games.js.
  function wish(){return state.games?state.games.choose(errand,!script&&!state.games.busy()):errand()||null}
  function errand(){
    if(state.who==='cat')return state.tom.wish();
    return roles.wish(target)
  }

  // ---- Company
  // Is there a fence or a bench between the two? Then the strap is let out until
  // the one who follows has found the way round.
  function open(a,b){
    const n=Math.ceil(gap(a,b)/.14);
    for(let i=1;i<n;i++)if(!nav.valid(a.x+(b.x-a.x)*i/n,a.z+(b.z-a.z)*i/n,.03))return false;
    return true
  }
  // On the move Lili trots half a step ahead. Standing still bores her.
  function heel(dt){
    dog.goalAge=(dog.goalAge||0)+dt;
    if(girl.pace>.4){
      strollTo=null;nap=0;
      // Behind the cat both keep to one side of him, or the strap would cross his back.
      const wide=leading()===cat?.08:.62;
      const spot=k=>({x:girl.x+Math.sin(girl.heading)*1.02+Math.cos(girl.heading)*wide*k,
        z:girl.z+Math.cos(girl.heading)*1.02-Math.sin(girl.heading)*wide*k});
      // Not on the far side of a fence: the strap would be left hanging over it.
      const free=q=>nav.valid(q.x,q.z,.27)&&open(girl,q);
      let q=spot(side);
      if(!free(q)){side=-side;q=spot(side)}
      if(!free(q))q={x:girl.x-Math.sin(girl.heading)*.8,z:girl.z-Math.cos(girl.heading)*.8};
      // Slower and slower near her place, never a full stop: that looks like a shiver.
      const d=gap(dog,q),speed=clamp(girl.pace*.92+(d-.25)*2.1,0,3.6)*Math.min(1,d/.25);
      if(d<.02)rest(dog,dt);
      else if(!parted&&d<3&&nav.clear(dog,q,lumps())){dog.way=[];dog.goal=null;step(dog,q.x-dog.x,q.z-dog.z,speed,dt)}
      else go(dog,q,Math.max(1.3,speed),dt,.15);
      return
    }
    // Far behind, with no strap that could hold her: she comes racing.
    if(catching=gap(dog,girl)>(catching?1.5:3.1)){
      strollTo=null;strollFor=1.6;go(dog,girl,3.5,dt,1.2);return
    }
    if(parted){
      strollTo=null;strollFor=1;
      if(!go(dog,girl,2.6,dt,.6))return
    }
    // In the middle of a talk with another dog she does not wander off.
    const host=state.guests&&state.guests.host();
    if(host){strollTo=null;strollFor=1.5;rest(dog,dt);face(dog,host,dt,6);return}
    strollFor-=dt;nap+=dt;
    if(strollTo){
      if(go(dog,strollTo,1.15,dt,.12)||strollFor<-4){strollTo=null;strollFor=1.3+random()*2.4}
      return
    }
    rest(dog,dt);
    if(gap(dog,girl)>2.1||strollFor<=0){
      strollFor=0;
      for(let i=0;i<7;i++){
        const a=random()*7,r=.75+random()*.75,q={x:girl.x+Math.sin(a)*r,z:girl.z+Math.cos(a)*r};
        if(nav.valid(q.x,q.z,.31)&&nav.clear(dog,q)&&!(i<6&&(hides(q)||meets(q)))){strollTo=q;dog.goal=null;break}
      }
      if(!strollTo){strollTo={x:girl.x,z:girl.z};dog.goal=null;strollFor=1}
    }else if(strollFor<1.5)face(dog,girl,dt,4);
    // A quick smell of the ground, or a polite sit when she looks at her friend.
    dog.dip=strollFor>1.9?.42*Math.max(0,Math.sin(strollFor*3.1)):dog.dip*(1-ease(dt,9))
  }
  // Two friends play a little film. Every lens looks at them from one side or the other,
  // so whoever looks on stands at an end of the pair, behind somebody's back.
  function aside(a,dt){
    const q=state.antics&&state.antics.stage&&state.antics.stage(a);
    // The leader walks on: then he comes along, until the leader stands still again.
    const lead=leading();
    if(!q||lead.pace>.4&&(a.wing==='off'||gap(a,lead)>1.6)){a.wing=q?'off':null;return false}
    if(a.wing==='off')a.wing=null;
    const bad=(p,axis=q.axis)=>{const x=p.x-q.x,z=p.z-q.z,r=Math.hypot(x,z);return r<1.4||r<3&&Math.abs(x*Math.cos(axis)-z*Math.sin(axis))>.85};
    if(!a.wing&&!bad(a)||a.wing==='here'){a.wing=a.wing||'here';rest(a,dt);face(a,q,dt,4);return true}
    if(!a.wing){
      // Both ends of the lead on the same side, or it would cut across the picture.
      const pal=a===dog&&!away(girl)?girl:a===girl&&!away(dog)?dog:null,at=o=>o.wing&&o.wing.x!==undefined?o.wing:o;
      let best=null,cost=Infinity;
      for(const k of [0,.3,-.3,Math.PI,2.84,-2.84])for(const r of [1.75,2.2,2.7]){
        const p={x:q.x+Math.sin(q.axis+k)*r,z:q.z+Math.cos(q.axis+k)*r},x=p.x-a.x,z=p.z-a.z,u=clamp(((q.x-a.x)*x+(q.z-a.z)*z)/(x*x+z*z||1),0,1);
        if(!nav.valid(p.x,p.z,.28)||[girl,dog,cat].some(o=>o!==a&&(o!==cat||state.tom&&state.tom.out)&&gap(at(o),p)<.55))continue;
        const n=gap(a,p)+(pal?1.4*gap(at(pal),p):0)+(Math.hypot(a.x+x*u-q.x,a.z+z*u-q.z)<.8?1.5:0)+(nav.clear(a,p)?0:1);
        if(n<cost){cost=n;best=p}
      }
      if(!best){rest(a,dt);face(a,q,dt,4);return true}
      a.wing=best;a.goal=null
    }
    if(go(a,a.wing,2.9,dt,.12)){rest(a,dt);face(a,q,dt,5)}
    return true
  }
  // On the way to this spot she would shove a cat aside.
  function meets(q){
    return [state.tom&&state.tom.out&&!state.tom.on?cat:null,state.mate&&state.mate.out&&!state.mate.on?state.mate:null].some(a=>{
      if(!a||a.y>.4)return false;
      const x=q.x-dog.x,z=q.z-dog.z,u=clamp(((a.x-dog.x)*x+(a.z-dog.z)*z)/(x*x+z*z||1),0,1);
      return Math.hypot(dog.x+x*u-a.x,dog.z+z*u-a.z)<.5
    })
  }
  // Is this spot between the lens and Winter? He is small and quickly hidden.
  function hides(q){
    const p=leading(),c=state.lens;
    if(state.who!=='cat'||!c)return false;
    const x=c.x-p.x,z=c.z-p.z,l=Math.hypot(x,z)||1,along=((q.x-p.x)*x+(q.z-p.z)*z)/l;
    return along>.15&&along<l+.3&&Math.abs((q.x-p.x)*z-(q.z-p.z)*x)/l<.62
  }
  // The strap comes off as soon as one of the two has something to do far away, and goes on
  // again when both are side by side and nothing is going on. With puppets the distance decides.
  // In a game it lies on the ground, whoever is standing where.
  const off=()=>loose()||!state.clip||!!state.games&&state.games.loose();
  function strap(){
    const d=gap(girl,dog),far=away(girl)&&away(dog);
    if(state.clip){
      if(!loose()&&(aide&&(aide.loose||d>Math.max(aide.far,2.8)-.3)||far&&d>4.2||state.dash>1.15)){state.clip=false;clipAt=state.time+2.6;emit('clip',false)}
      // Taken over by the game far away, or let go by a game: a strap never drags anybody. It is
      // unclipped, she runs up, and together it goes on again.
      else if(!loose()&&!far&&d>state.length+.7){state.clip=false;clipAt=state.time+.8;emit('clip',false)}
    }else if(state.time>clipAt&&d<(far?2.4:1.8)&&!(state.dash>1.05)&&(far||!loose()&&!aide&&!script&&!state.toy&&!state.fetched&&open(girl,dog))){state.clip=true;emit('clip',true)}
  }
  // Lili leads. On the way her big friend keeps out of the picture, behind the lens. When Lili has
  // stood still for a while she comes round to where the child sees her face, ready for a game.
  // Both times she takes the way round the side: never through the lens.
  function escort(dt){
    const c=state.lens,x=c?c.x-dog.x:-Math.sin(dog.heading)*2.4,z=c?c.z-dog.z:-Math.cos(dog.heading)*2.4,l=Math.hypot(x,z)||1,ux=x/l,uz=z/l,d=gap(girl,dog);
    // Seen from Lili: `r` metres towards the lens, `k` metres to the side.
    const at=(k,r)=>({x:dog.x+ux*r+uz*k,z:dog.z+uz*r-ux*k}),r=(girl.x-dog.x)*ux+(girl.z-dog.z)*uz,k=(girl.x-dog.x)*uz-(girl.z-dog.z)*ux;
    const free=q=>nav.valid(q.x,q.z,.26)&&open(dog,q),behind=r>l+.1,hand=Math.abs(k)>.12?Math.sign(k):wing;
    if(dog.pace>.35){stood=0;post=null}else stood+=dt;
    if(parted){post=null;go(girl,dog,2.4,dt,.6);return}
    const stay=()=>{girl.goal=null;rest(girl,dt);face(girl,dog,dt,4)};
    // Behind the bush nobody walks round her to have a look.
    if(state.act==='toilet'){stay();return}
    // Out of the picture is good enough for a moment, and so is a place where one sees her well.
    if(dog.pace<=.35&&(behind&&stood<1&&d<4.2||d<1.75&&r<.1&&(Math.abs(k)>.5||r<-.4))){stay();return}
    if(stood>=1){
      if(!post||!nav.valid(post.x,post.z,.24)||gap(post,dog)>1.9){
        // Beyond her and to one side, rather there where she is already.
        post=[.85,1.2,.5].reduce((all,w)=>all.concat([w*hand,-w*hand]),[]).map(w=>at(Math.sin(w)*1.35,-Math.cos(w)*1.35)).filter(q=>free(q)&&nav.clear(dog,q))[0]||null
      }
      const by=post&&r>.6?[at(1.5*hand,0),at(-1.5*hand,0)].filter(free)[0]:post;
      if(by){if(go(girl,by,2.7,dt,.1)&&by===post)stay()}
      else if(d>2.6)go(girl,dog,2.4,dt,1.4);else stay();
      return
    }
    // One step behind the lens and a little aside: the strap runs past below it.
    const out=Math.max(l,1.7)+.62;
    const q=(!behind&&r<l+.1&&Math.abs(k)<1.2?[at(1.55*hand,Math.max(-.5,Math.min(r+.4,l*.7))),at(-1.55*hand,.3)]:!behind?[at(1.45*hand,out),at(1.2*hand,l*.8)]:
      [at(.6*hand,out),at(-.6*hand,out),at(0,out),at(1.05*hand,.7),at(-1.05*hand,.7)]).concat([at(1.05*hand,.7),at(-1.05*hand,.7)]).find(free);
    if(!q){if(d>2.2)go(girl,dog,2.8,dt,1.5);else rest(girl,dt);return}
    const e=gap(girl,q);
    if(e<.05)stay();
    else if(e<3&&nav.clear(girl,q,lumps())){girl.way=[];girl.goal=null;step(girl,q.x-girl.x,q.z-girl.z,clamp(dog.pace*.95+(e-.3)*1.9,0,3.3)*Math.min(1,e/.3),dt)}
    else go(girl,q,3.1,dt,.2)
  }
  function tag(dt,boss){
    const d=gap(girl,boss),near=boss===dog,room=near?state.length*.62:1.9,behind=near?.7:.15,out=near?.95:1.3;
    // Behind a small cat she would fill the picture, so she walks on until she is beside him.
    drawn=boss.pace>.4?1.6:drawn-dt;
    // At the leader's side. Right behind the girl would hide them from the camera.
    const beside=(k,w=out)=>({x:boss.x-Math.sin(boss.heading)*behind+Math.cos(boss.heading)*w*k,z:boss.z-Math.cos(boss.heading)*behind-Math.sin(boss.heading)*w*k});
    const free=q=>nav.valid(q.x,q.z,.26)&&open(boss,q);
    // With the cat as the hero she keeps to the side away from the lens.
    if(state.who!=='cat')wing=-side;
    else if((wingFor-=dt)<=0&&hides(beside(wing))&&!hides(beside(-wing))){wing=-wing;wingFor=.8}
    if(!near&&drawn<=0&&hides(girl))drawn=.8;
    const q=(near?boss.pace>.4:drawn>0)&&([beside(wing),beside(-wing)].find(free)||!near&&[beside(-side,.85),beside(side,.85)].find(free));
    if(parted&&near)go(girl,dog,2.4,dt,.6);
    else if(q){
      const e=gap(girl,q);
      if(e<(near?.02:.12)){rest(girl,dt);if(!near)face(girl,boss,dt,2.5)}
      else if(e<3&&nav.clear(girl,q,lumps())){girl.way=[];girl.goal=null;step(girl,q.x-girl.x,q.z-girl.z,clamp(boss.pace*.92+(e-.25)*2.1,0,3.3)*Math.min(1,e/.25),dt)}
      else go(girl,q,2.6,dt,.15)
    }else if(d>room-.35)go(girl,boss,clamp((d-room+.35)*2.9,0,3.1),dt,room*.7);
    else{girl.goal=null;rest(girl,dt);face(girl,boss,dt,3.4)}
  }

  function tick(dt,input){
    if(!(dt>0))return;
    state.time+=dt;if(state.hold.on)state.hold.t+=dt;if(state.crew)state.crew.pose(dt);
    if(state.hunt)state.hunt.tick(dt,input);
    if(!away(dog))dog.dip*=1-ease(dt,9);
    if(state.car){
      state.car.tick(dt,input);
      // On a ride both sit in the car. It carries them and nobody walks.
      if(state.car.riding()){if(state.guests)state.guests.tick(dt);if(state.tom)state.tom.tick(dt,0);if(state.crew)state.crew.hold();return}
    }
    if(gap(away(girl)?leading():girl,threshold)>3)gone=true;
    const lead=leading(),dogLeads=lead===dog;
    const push=input?Math.hypot(input.x,input.z):0;
    // A firm push on the stick calls off a scene that has not really begun. A
    // thumb that was already pushing when the button was pressed gets more time.
    if(push<.2)eased=true;
    insist=push>.35&&script&&script.soft?insist+dt:0;
    if(insist>(eased?.3:2.5)){calloff();emit('cancel')}
    if(push>.02||script)idle=0;else idle+=dt;
    if(lasting&&((lastFor-=dt)<0||push>.02||order||script))lasting=null;
    if(!held(lead)){
      if(push>.02){order=after=null;lead.goal=null;step(lead,input.x/push*2,input.z/push*2,run*Math.min(1,push)*(state.bag?.92:1)*(state.dash||1)*(lead.top||1),dt)}
      else if(order){
        // Somebody stands on that very spot: near enough, or she would run there for ever.
        const left=gap(lead,order);
        if(!mark||gap(lead,mark)>.25&&(left>1.1||left<closest-.1)){mark={x:lead.x,z:lead.z};closest=left;late=0}else late+=dt;
        if(go(lead,order,run,dt,.13)||late>1.2){const f=after;order=after=null;lead.goal=null;f&&f()}
      }else rest(lead,dt)
    }
    for(const a of [girl,dog])if(a!==lead){
      if(state.over)rest(a,dt);
      // A game wants her to stay where she is.
      else if(state.games&&state.games.keepsOff(a)){if(!held(a))rest(a,dt)}
      else if(!held(a)&&!aside(a,dt))a===dog?heel(dt):lead===dog?escort(dt):tag(dt,lead)
    }
    if(state.tom&&lead!==cat&&!held(cat)&&!(state.tom.out&&!state.tom.on&&!state.over&&aside(cat,dt)))state.tom.trail(dt,state.over);
    // Whoever waits inside a scene slows down instead of running on the spot.
    for(const a of [girl,dog,cat]){if(held(a)&&!a.moved)rest(a,dt);a.moved=false}
    if(script)advance(script,dt);
    assist(dt);roles.tick(dt);easePoses(dt);
    if(!dog.air&&dog.y<.3){
      const mine=has(script,girl)||has(aide,girl),hers=has(script,dog)||has(aide,dog),x=dog.x-girl.x,z=dog.z-girl.z,d=Math.hypot(x,z)||1,k=Math.min(.46-d,(hers?1.4:3)*dt);
      // Whoever is in the middle of something stands firm, the other one gives way.
      if(k>0){if(!away(girl)&&(away(dog)||hers||dogLeads&&!mine))nav.move(girl,-x/d*k,-z/d*k,girl.radius);else if(!away(dog))dog.floor=nav.move(dog,x/d*k,z/d*k,dog.radius)}
    }
    // Reel out for a scene, and take the slack back in afterwards.
    if((lookAt-=dt)<=0){lookAt=.2;strap();parted=!off()&&!script&&!has(aide,dog)&&!has(aide,girl)&&!dog.air&&dog.y<.1&&!open(girl,dog)}
    const wanted=Math.max(script?script.far:0,aide?aide.far:0)||parted&&9||state.antics&&(state.antics.kept(dog)||state.antics.kept(girl))&&9||(fields[zoneAt(girl.x,girl.z)?.id]?4.6:lead===dog?3.9:2.8);
    state.length+=(Math.max(wanted,wanted<state.length?Math.min(state.length,gap(girl,dog)+.2):0)-state.length)*ease(dt,wanted>state.length?9:2.2);
    // Two players, no strap: in the closed yard Lili may run about by herself.
    if(state.clip&&gap(girl,dog)>state.length+.7)strap();
    const h=!off()&&!away(girl)&&!away(dog)&&hold(girl,dog,state.length,dt);
    if(off())state.pull*=1-ease(dt,9);
    if(h){
      state.pull+=(h.pull-state.pull)*ease(dt,12);
      if(h.dog&&(h.dog.dx||h.dog.dz))dog.floor=nav.move(dog,h.dog.dx,h.dog.dz,dog.radius);
      if(!has(script,girl)&&h.girl&&(h.girl.dx||h.girl.dz))nav.move(girl,h.girl.dx,h.girl.dz,girl.radius)
    }
    if(state.guests)state.guests.tick(dt);
    if(!away(dog)){leapStep(dog,dog,dt);settle(dog,dog);settleTimers(dog,dt)}
    if(state.tom)state.tom.tick(dt,push);
    if(state.antics)state.antics.tick(dt);
    if(state.see)state.see.tick(dt,push,input);
    if(state.games)state.games.tick(dt,push,input);
    if(!away(girl)){girl.wave=Math.max(0,girl.wave-dt/1.1);girl.cheer=Math.max(0,girl.cheer-dt/.8)}
    if(state.crew)state.crew.hold()
  }
  function send(p,then){
    if(script){
      if(script.soft)calloff();
      else if(held(leading()))return false
    }
    const lead=leading();
    lead.goal=mark=null;late=0;order={x:p.x,z:p.z};after=then||null;return true
  }
  // A cat on her back has said «мяу».
  function nudge(){return !state.act&&!state.treasure&&prepareJump(dog)}
  function flock(n){
    for(let i=0;i<n;i++)count('pigeons',dog);
    if(n&&state.tom&&!(state.hunt&&state.hunt.on)&&!(state.games&&state.games.only()))state.tom.count('birds',cat)
  }
  function hop(){
    if(state.games&&state.games.jump())return true;
    if(state.see&&state.see.riding())return state.see.jump();
    if(state.hunt&&state.hunt.on)return state.hunt.leap();
    if(state.who==='cat'&&!state.tom.on)return state.tom.jump(!has(script,cat));
    // On the run for the ball she jumps, over a bowl she does not.
    if(state.act&&state.act!=='toss'||state.treasure||has(aide,dog)&&!aide.loose)return false;
    // Up on a Lili who has a player of her own: he feels a nudge. The girl alone throws up her arms.
    if(away(dog)){if(state.who==='girl')girl.cheer=1;else state.crew.tell('hop');return true}
    const ok=prepareJump(dog);
    if(ok)girl.cheer=1;
    return ok
  }
  // Her scene and me in one picture: a little further off, and half way to where I stand.
  const framed={};
  function onlooker(){
    const q=aide&&aide.shot,a=leading(),d=q?gap(a,q):9;
    if(!q||state.who==='cat'||idle<.5||order||d>3||state.games&&state.games.busy())return null;
    return Object.assign(framed,q,{x:q.x+(a.x-q.x)*.5,z:q.z+(a.z-q.z)*.5,far:q.far+.3+d*.45,high:q.high+.2})
  }
  // Without a name: the girl and Lili take turns, as on their first walks.
  function swap(to){
    const next=to||(state.who==='dog'?'girl':'dog'),tom=state.tom,was=heroes[state.who],body=heroes[next];
    if(next===state.who||next==='cat'&&(!tom||state.car&&state.car.riding()))return state.who;
    // From his tree Winter comes down at once.
    const up=!!state.see&&state.see.riding(),seated=up&&!!body.perch;
    // A scene for one body goes on without me: whoever I was finishes it by herself. And
    // what the other one was doing I go on with, unless it was only half begun.
    const goesOn=!!script&&script.solo&&!up&&was!==cat&&has(script,was)&&!has(script,body);
    if(script&&!script.soft&&!goesOn&&!(tom&&tom.den)&&!(state.hunt&&state.hunt.on)&&!up&&!(state.games&&state.games.busy()))return state.who;
    const mine=goesOn?script:null,hers=aide&&has(aide,body)&&aide.solo&&!aide.soft&&scenes[aide.name]?aide:null;
    if(mine){script=null;state.act='';insist=0}
    if(hers)aide=null;else dismiss();
    // To the friend on the other end one changes without getting off.
    if(script&&!seated||state.games&&state.games.busy())stop();
    if(next==='cat')tom.come();
    state.who=next;order=after=lasting=null;girl.goal=dog.goal=cat.goal=null;strollTo=post=null;stood=-3;state.asked=null;
    if(mine)aide=mine;
    if(hers){script=hers;state.act=hers.name;eased=false}
    roles.calm(4);
    return state.who
  }
  start();
  return Object.assign(state,{kit,bowlAt:bowl,lead:leading,tick,nudge,lodger,prank,thrownTo:roles.thrownTo,away,use,action,play,send,wish,target,flock,hop,swap,stop,start,count,
    // For the games that build on the roles. `me()`: 'girl', 'dog', 'cat' or 'red'. `alone(body)`: a
    // friend whom nobody plays and who is led on this very screen. `aide`: her own script, see launch().
    // `mime(body,{sit:1,…}|null)`: a pose for her face and limbs. `loose()`: the strap is off.
    // `given(body)`: a scene of mine or the seesaw has her. `due(body)`: she has something to finish.
    me,alone,aide:helper,mime,loose:off,given:a=>has(script,a)||!!state.see&&state.see.has(a),due:roles.due,moving:a=>a.pace>.25,
    // For the page: what the yellow button shows, and the finger on it.
    button,press,grab,
    // The scene of a friend may be watched too, if it plays right next to me and I stand still.
    view:()=>script?script.shot:lasting||onlooker(),
    busy:()=>!!script,ordered:()=>order,threshold,smelled})
}
