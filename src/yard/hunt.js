import {floorY} from './layout.js';
import {clamp,turn} from '../navigation.js';

// Winter, or Ryzhik, hunts pigeons, and he has to do it himself: flat on the ground he creeps up to
// them while their beaks are down, lies as still as a rug while one of them looks round, and from the
// right distance he leaps. Too far: he lands on his belly at their feet. Too near: they have seen him
// first and flap into his face. Right: he has got one! It lifts him off the ground, drags him round and
// gets away, and a feather stays on his nose. Nobody is hurt and nobody loses: whoever misses gets the
// funnier end. No polygons in here, a test plays it in Node. The view reads the body of the cat, the
// films below and a few fields. What friends can do for him is in hunt-help.js.
//
// Whoever runs, barks or shouts near the flock while he creeps scares it away. Then he turns round to him:
// «Мрр-р!», his ears flat, his tail like a whip, and he stays cross for a while. The other one may make it
// up: stroke him, lick him, rub cheeks with him. Then there is a feather and the pigeons come back.
const {PI,sin,cos,abs,min,max,hypot,atan2,sqrt}=Math;
const gap=(a,b)=>hypot(a.x-b.x,a.z-b.z);
const ease=(dt,k)=>1-Math.exp(-dt*k);
const smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};
const bump=(t,a,b)=>t<=a||t>=b?0:sin(PI*(t-a)/(b-a)),hold=(t,a,b,e=.15)=>smooth((t-a)/e)*smooth((b-t)/e);
// From how far he smells an adventure.
export const sight=9;
// Metres to the middle of the flock. Between `near` and `far` he gets one, from `leap` on he may jump
// at all, at `face` they do not wait any longer.
export const ring={near:1.5,far:2.35,leap:3.5,face:1.12};
// Metres to the flock: nearer than this nobody may run, bark or shout.
export const loud=6;
// Where the two cats differ. `notice`: how quickly pigeons get suspicious of him (1 as usual, .6 slower),
// `sees`: the same for one look at a cat who moves. `drag`: how fast and far a pigeon drags him along,
// `grip`: how long his paws hold. `cross`: seconds he is offended if nobody makes it up.
export const manners={cat:{notice:.6,sees:.95,drag:.92,grip:1,cross:14},red:{notice:1.35,sees:1.15,drag:1.4,grip:1.3,cross:9}};
// How long the feather sails down and how long he wears it.
export const sail=2.1,wear=9;
// What a bag full of feathers brings: the white pigeon walks behind him, then she
// rides on his back, and in the end a whole flock parades after him.
export const gifts=[{at:3,kind:1,seconds:26},{at:7,kind:2,seconds:26},{at:12,kind:3,seconds:34}];
// The white one among all pigeons, and the clever one on the bench, see pigeons.js.
export const white=8,loner=22;
// How long he can hold on at most, and what makes a real aeroplane of him.
export const longest=6.2,plane=5;
// What the guard of a flock sees: half the angle, and how far.
export const cone={half:.6,far:5};
// What the hunt bends in the body of the cat. All of it is zero without a hunt.
export const poses={creep:9,flop:20,wiggle:12,perk:7};
export const huntMedals=[
  {id:'hunt-paws',name:'Ловкие лапки',hint:'Подкрадись к голубям и прыгни с жёлтых следов!',icon:'hunt-paws'},
  {id:'hunt-ghost',name:'Тихий хвост',hint:'Поймай голубя так, чтобы никто не заметил!',icon:'hunt-ghost'},
  {id:'hunt-plane',name:'Котолёт',hint:'Держись за голубя, пока не сосчитаешь до пяти!',icon:'hunt-plane'}
];
// The ends, by number: they go over the network. `far` lies there and they look at him, `near` has them
// all round his head, `gone`: they have flown before he could leap.
export const ends={far:['stare','poke','laugh','slide'],near:['swirl','flip','moult'],gone:['duck','wash','after','grump'],right:['round','bounce','screw','sledge','white']};
const hows=['right','far','near','gone'];
// What his face and paws do, in the words of `plain` in antics.js. Every screen plays it by itself.
export const films=['','fly','proud','dizzy','stare','poke','laugh','slide','swirl','flip','moult','duck','wash','after','hat','grump','sulk'];
const lasts={proud:1.7,dizzy:2.1,stare:3.1,poke:2.6,laugh:2.7,slide:2.6,swirl:2.4,flip:2,moult:2.4,duck:1.8,wash:2.4,after:1.5,grump:2.7,sulk:99};
const none=[];

export function makeHunt({walk,nav,season='summer',random=Math.random,emit:out=()=>{}}){
  // `bot`: it is a free cat, led by this screen. The page does not take his leap for that of its player.
  const emit=(n,d)=>out(n,bot?Object.assign({bot:true},d):d);
  const {girl,dog,cat}=walk,winter=season==='winter',tom=()=>walk.tom;
  const goal={creep:0,flop:0,wiggle:0,perk:0},stick={x:0,z:0},reach=new Map(),shot={id:'hunt',x:0,z:0,yaw:0,far:2,y:.2,high:.8,free:false},lens={x:0,z:0,yaw:0,far:2,y:.2,high:.8};
  const hunt={on:false,wild:false,phase:'',flock:null,glance:null,alarm:0,kind:'',how:'',end:'',feathers:0,last:0,noticed:0,caught:0,held:0,d:9,near:ring.near,far:ring.far,guests:[],crumbs:null};
  // Who looks up, and since when. `slave`: another cat hunts the same flock, and his screen says so.
  const W={mode:'peck',t:0,len:2,b:null,seen:false,to:0,feint:false,slave:0},glance={b:null,age:0,life:0,seen:false,shy:0,fill:0,quiet:false};
  let line={tell(){},emit(){}},time=0,rest=0,live=false,bot=null,aim=null,lean=0,filmed=false,pressed=false,wag=0,readyAt=-9,owed=null,tease=null,tails=[],held=0,flight=null,flushed='',luck=0,skill=0,hunts=0,plan='',plans=0;
  const dealt={},shows=new Map(),rivals={},feuds={},ways=()=>manners[walk.skin==='red'?'red':'cat'];
  // Who has spoilt it, and which friend of the game comes along to make it up.
  let culprit=null,penitent=null,shushed=-9;
  const ask=(what,...v)=>{const b=walk.birds;return b&&b[what]?b[what](...v):undefined};
  const every=()=>walk.birds?walk.birds.every||walk.birds.flocks:none,byId=i=>every().find(f=>f.id===i)||null;
  const mine=a=>!walk.away(a),number=()=>walk.skin==='red'?3:2,bodyOf=n=>n===number()?cat:walk.mate;
  const say=(what,d)=>line.emit(what,Object.assign({bot:!!bot},d)),tell=(op,...v)=>line.tell(op,number(),...v);
  // Not into a drift or a snowman either, see bars() in games.js.
  const free=(q,r=.21)=>nav.valid(q.x,q.z,r)&&!(walk.games&&walk.games.bars(q.x,q.z,.1));
  // Another one than last time, always. A test may stack the deck: hunt.deck={far:'poke'}.
  function deal(name,list){if(hunt.deck&&hunt.deck[name])return hunt.deck[name];let q;do q=list[Math.floor(random()*list.length)%list.length];while(list.length>1&&q===dealt[name]);return dealt[name]=q}

  // ---- Is there somebody to hunt?
  const spot=f=>f.alone&&f.birds?f.birds[0]:f;
  function reached(f){
    let r=reach.get(f);if(!r)reach.set(f,r={at:-9,ok:false});
    // The way there is only looked for now and then, the button asks in every frame.
    if(time-r.at>.4||time<r.at){
      let long=0,p=cat;const to=f.alone?{x:f.x+(f.place.fx||0)*1.5,z:f.z+(f.place.fz||0)*1.5}:f;
      r.at=time;r.ok=nav.clear(cat,to);
      if(!r.ok){const way=nav.path(cat,[to]);for(const q of way){long+=gap(p,q);p=q}r.ok=!!way.length&&long<12&&gap(p,to)<.6}
    }
    return r.ok
  }
  const foreign=f=>!!f.host&&f.host.by!==undefined&&f.host.by!==number();
  function near(){
    const list=[];if(!walk.birds)return null;
    const f=walk.birds.nearest(cat),l=walk.birds.lone;
    if(f)list.push(f);if(l&&l.grounded&&l.state==='ground'&&gap(cat,l)<6.4)list.push(l);
    list.sort((a,b)=>gap(cat,a)-gap(cat,b));
    for(const q of list){const d=gap(cat,q);if(q.grounded&&d<=sight&&d>=1.3&&reached(q))return q}
    return null
  }
  const ready=()=>{const t=tom();return !live&&!(rest>0)&&mine(cat)&&!!t&&t.out&&!t.on&&!t.arc&&!t.den&&!cat.air&&!(cat.y>.2)&&!cat.perch&&!walk.over};
  // `card`: he has asked for it in the window of games, then the door behind him does not count.
  function offers(card){
    const t=tom();
    if(walk.who!=='cat'||!ready())return none;
    // At his own door the button means «home».
    if(card!==true&&gap(cat,walk.threshold)<2.3)return none;
    const f=near();
    if(!f)return none;
    // The first time it is a real adventure, above all when he is looking at them. After
    // that the spruce, a bench and a stranger right next to him are more important.
    const d=gap(cat,f),again=t.pranks.some(q=>q.id==='birds'&&q.done),sees=abs(turn(cat.heading,atan2(f.x-cat.x,f.z-cat.z)))<1.15;
    return [{id:'hunt',label:'Охота!',icon:'hunt',face:'antic-hunt',at:f,range:sight,bias:(again?1.7:sees?-1.6+.25*max(0,d-6):.6)+.1*d-d,scene:stalk}]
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
  // A friend whom nobody plays is allowed to help once in a hunt: the girl throws crumbs, Lili walks
  // round them and says a very small «вуф», or her collar rings at the worst moment.
  const aid={at:0,step:0,t:0,way:none};
  function helps(k,dt,posts){
    const f=hunt.flock;if(!plan||!f||f.alone||hunt.phase!=='creep'||aid.step===9)return false;
    const who=plan==='crumbs'?girl:dog;if(!mine(who)||walk.lead()===who)return false;
    aid.t+=dt;
    if(!aid.step){if(aid.t<aid.at||W.mode!=='peck'||hunt.d<3.1||gap(who,f)>8)return false;aid.step=1;aid.t=0;
      if(plan==='drive'){
        // Round them, never through them.
        const x=(f.x-cat.x)/(hunt.d||1),z=(f.z-cat.z)/(hunt.d||1),s=(who.x-f.x)*z-(who.z-f.z)*x>0?1:-1;
        aid.way=[{x:f.x+z*s*3.1,z:f.z-x*s*3.1},{x:f.x+x*2.7+z*s*.5,z:f.z+z*2.7-x*s*.5}];
        if(!aid.way.every(q=>free(q,.3))){aid.step=9;return false}
      }}
    if(plan==='crumbs'){
      k.rest(girl,dt);k.face(girl,f,dt,9);girl.crouch*=1-ease(dt,8);girl.throw=min(1,aid.t/.7);
      if(aid.step===1&&aid.t>.45){aid.step=2;const d=hunt.d||1,far=min(1.7,max(0,d-2.2));say('crumbs',{x:f.x+(cat.x-f.x)/d*far,z:f.z+(cat.z-f.z)/d*far,by:girl,own:true})}
      if(aid.t>.75){girl.throw=0;aid.step=9}return true
    }
    // She has seen them as well, and she is so glad!
    if(plan==='spoil'){dog.dip=0;if(k.go(dog,f,3.4,dt,1.4)||gap(dog,f)<2.2||aid.t>3){aid.step=9;say('spoil',{x:dog.x,z:dog.z});spook(dog)}return true}
    if(plan==='jingle'){k.rest(dog,dt);dog.shake=.3*sin(aid.t*44)*bump(aid.t,0,.6);if(aid.step===1){aid.step=2;say('jingle',{x:dog.x,z:dog.z});startle(.0)}if(aid.t>.6){dog.shake=0;aid.step=9}return true}
    if(aid.step<=aid.way.length){if(k.go(dog,aid.way[aid.step-1],1.7,dt,.25)||aid.t>7){aid.step++;aid.t=0;dog.goal=null}dog.dip=.25;return true}
    k.rest(dog,dt);k.face(dog,f,dt,9);dog.dip=.6*hold(aid.t,0,1,.2);
    if(aid.step===aid.way.length+1&&aid.t>.35){aid.step++;say('drive',{x:dog.x,z:dog.z,own:true})}
    if(aid.t>1.1){aid.step=9;posts.dog={x:dog.x,z:dog.z}}return true
  }
  function crowd(k,dt,posts,watch=1){
    const busy=watch>.3&&helps(k,dt,posts)?plan==='crumbs'?girl:dog:null;
    const led=a=>mine(a)&&a!==busy&&a!==penitent&&!(bot&&a===walk.lead());
    if(led(girl)&&!bot){if(k.go(girl,posts.girl,2.2,dt,.14))k.face(girl,cat,dt,5);girl.crouch+=(.42*watch-girl.crouch)*ease(dt,6)}
    if(led(dog)&&!bot){if(k.go(dog,posts.dog,2.2,dt,.14))k.face(dog,cat,dt,5);dog.sit=(dog.sit||0)+(.7*watch-(dog.sit||0))*ease(dt,6)}
  }

  // ---- Heads up, heads down
  const watched=()=>hunt.flock&&hunt.flock.guard>=0;
  // The guard sees what is before her, the others are busy eating.
  function inCone(p=cat){
    const f=hunt.flock,b=W.b;if(!f||!b)return false;
    return hypot(p.x-b.x,p.z-b.z)<cone.far&&abs(turn(W.yaw,atan2(p.x-b.x,p.z-b.z)))<cone.half
  }
  const danger=()=>W.mode==='look'&&(!watched()||inCone());
  function begin(f){
    Object.assign(W,{mode:'peck',t:0,len:1.6,b:null,seen:false,feint:false,yaw:0,slave:0});
    if(hunt.kind==='guard'&&f.birds){
      const a=atan2(cat.x-f.x,cat.z-f.z);W.b=f.birds[0];f.guard=W.b.i;W.mode='look';W.len=2.2;W.yaw=W.to=a+PI*(.75+.5*random());W.b.watch=W.yaw
    }
  }
  function turns(dt,f){
    W.t+=dt;if(W.slave>0){W.slave-=dt;if(W.mode!=='peck'&&W.t>W.len){W.mode=W.mode==='rise'?'look':'peck';W.t=0;W.len=W.mode==='look'?1.3:9}return}
    const calm=min(1,skill/4);
    if(W.t<W.len)return;
    W.t=0;
    if(watched()){
      if(W.mode==='look'){
        // The way back to where he lies comes sooner or later, but one hears it before.
        const me=atan2(cat.x-W.b.x,cat.z-W.b.z),him=luck>1&&random()<.7;luck=him?0:luck+1;
        W.mode='rise';W.len=.62;W.to=him?me:W.yaw+(random()<.5?-1:1)*(1.3+random()*1.2);W.b.watch=W.yaw+turn(W.yaw,W.to)*.45
      }else{W.mode='look';W.len=2+random()*1.3;W.yaw=W.to;W.b.watch=W.to;W.seen=false;tell(2,2,W.b.i,W.len,W.to);return}
    }else if(W.mode==='peck'){
      const list=f.birds;W.b=list[Math.floor(random()*list.length)%list.length];
      W.mode='rise';W.seen=false;W.len=W.feint?.26:f.alone?.45:.72-.18*calm;const life=W.len+(f.alone?.75+.6*random():1.1+.7*random());W.life=life;ask('alert',W.b,cat,life)
    }else if(W.mode==='rise'){W.mode='look';W.len=W.life-W.len;return}
    else{
      // The clever one looks as if she were done, and up is her head again.
      W.feint=!!f.alone&&!W.feint&&random()<.35;
      W.mode='peck';W.len=W.feint?.42:f.alone?1.2+random()*1:1.9-.3*calm+random()*1.4;return
    }
    emit('hunt-look',{x:W.b.x,z:W.b.z});say('look',{x:W.b.x,z:W.b.z});tell(2,1,W.b.i,watched()?W.len:W.life,W.to)
  }
  // Somebody has made a noise: up go the heads, now.
  function startle(much,p){
    if(!live||hunt.phase!=='creep')return;
    hunt.alarm=min(1.2,hunt.alarm+much);
    if(!watched()&&W.mode==='peck'&&!W.slave){W.t=W.len;W.feint=true;turns(0,hunt.flock)}
    if(p&&hunt.flock.birds)for(const b of hunt.flock.birds)ask('alert',b,p,.9);
    if(much>.05){hunt.noticed++;emit('hunt-seen',{x:hunt.flock.x,z:hunt.flock.z})}
  }
  // The others: whoever runs about near them, or walks right into them. A played Lili who comes
  // slowly drives them before her.
  let pushed=0;
  function company(dt,f){
    const m=walk.mate,busy=plan==='drive'&&aid.step>0&&aid.step<9;
    for(const a of [girl,dog,m&&m.out&&!m.on?m:null]){
      if(!a||a===cat||a.y>.3)continue;const d=gap(a,f),own=!walk.away(a)&&walk.lead()!==a;
      if(d<(a===dog?1.35:1)){spook(a);return}
      // First all the heads go up, and whoever stops then has spoilt nothing yet.
      if(!own&&a.pace>2&&d<loud){hunt.alarm+=(1.1+1.4*(1-d/loud))*dt;if(!W.seen&&W.mode==='peck')startle(.06,a);if(hunt.alarm>=1){spook(a);return}}
      if(a===dog&&!busy&&!own&&d<3.1&&!f.goal&&(pushed-=dt)<=0){pushed=.6;shove(f,dog,.7)}
    }
  }
  // It is his fault, not that of the cat.
  function spook(a){if(!live||hunt.phase!=='creep'||flushed)return;culprit=a;hunt.alarm=1.2;flushed='friend'}
  // Away from p, if there is room.
  function shove(f,p,by,v=.8){
    if(!f||f.alone)return false;const d=gap(p,f)||1;
    for(const s of [0,.5,-.5,1,-1]){const a=atan2(f.x-p.x,f.z-p.z)+s,q={x:f.x+sin(a)*by,z:f.z+cos(a)*by};if(free(q,.8)&&nav.clear(f,q)){lead(f,q,v);return true}}
    return false
  }
  function lead(f,q,v){ask('herd',f,q.x,q.z,v);tell(3,q.x,q.z)}

  // ---- A cat whom nobody plays has his own head: he creeps when they eat and waits when they look.
  // Now and then he is too greedy, and now and then too early.
  function brain(dt,d,out){
    bot.t+=dt;out.x=out.z=0;const f=spot(hunt.flock),l=d||1;
    if(danger()||W.mode==='rise'&&W.t>bot.slow){bot.wait=.25+.3*random();return}
    if((bot.wait-=dt)>0)return;
    if(d>bot.want){out.x=(f.x-cat.x)/l*.9;out.z=(f.z-cat.z)/l*.9}
    else if((bot.sure+=dt)>.5&&W.mode==='peck')pressed=true;
    if(bot.t>26)pressed=true
  }

  // ---- The hunt itself
  function* chase(k,brainy){
    const f=near();
    if(!f)return;
    const S={x:0,z:0};
    try{
      live=true;bot=brainy;Object.assign(hunt,{on:!bot,wild:!!bot,phase:'creep',flock:f,glance:null,noticed:0,alarm:0,how:'',end:'',d:gap(cat,spot(f))});cat.low=true;hunts++;
      // The first one is a plain flock, after that everything may come.
      hunt.kind=f.alone?'lone':!foreign(f)&&f.birds&&f.birds.length>3&&(hunt.deck&&hunt.deck.kind?hunt.deck.kind==='guard':hunts>1&&dealt.kind!=='guard'&&random()<(skill>1?.55:.4))?'guard':'flock';dealt.kind=hunt.kind;
      // Kind at first, and kinder after a miss.
      const give=clamp(.22-.07*skill,-.06,.22);hunt.near=(f.alone?1.3:ring.near)-give*.5;hunt.far=(f.alone?2.25:ring.far)+give;
      pressed=false;wag=0;held=0;goal.creep=1;readyAt=-9;flushed='';culprit=penitent=null;forget(number());plan=bot||f.alone?'':hunt.deck&&hunt.deck.plan!==undefined?hunt.deck.plan:['crumbs','drive','','jingle','crumbs','spoil','','drive'][plans++%8];Object.assign(aid,{at:5+3*random(),step:0,t:0});
      k.lock(true,true,0,false,true);
      if(!bot)for(const t of tails)if(t.a===cat)t.left=0;
      const d0=gap(cat,f)||1,u={x:(f.x-cat.x)/d0,z:(f.z-cat.z)/d0};
      const side=((girl.x-cat.x)*u.z-(girl.z-cat.z)*u.x)<0?-1:1;
      // The lens looks past him from the side where nobody stands.
      lean=.5*side;
      const posts={girl:aside(girl,u,side,1.35),dog:aside(dog,u,side,1.95)};
      const other=foreign(f);if(!other)ask('host',f,{by:number(),noise});
      begin(f);if(other)W.slave=9;
      if(!bot)emit('hunt-start',{x:f.x,z:f.z});say('start',{x:f.x,z:f.z,kind:hunt.kind});tell(1,f.id,f.x,f.z,hunt.kind==='guard'?1:0);
      let t=0,back=0,eased=hypot(stick.x,stick.z)<.2,lazy=0,full=0,rush=0,hint=5.5,told=0,strolled=0,again=2;

      // ---- Creeping. The stick is all his own now. Whoever does nothing lies there and wags.
      for(;;){
        const dt=yield;t+=dt;if(!bot)S.x=stick.x,S.z=stick.z;else brain(dt,hunt.d,S);
        crowd(k,dt,posts);
        if(!f.grounded){flushed=flushed||'gone';break}
        const c=spot(f),d=hunt.d=gap(cat,c),push=min(1,hypot(S.x,S.z)),x=(c.x-cat.x)/(d||1),z=(c.z-cat.z)/(d||1),along=push>.1?(S.x*x+S.z*z)/push:0;
        turns(dt,f);if(live)company(dt,f);
        if((again-=dt)<0){again=1.5;tell(7,f.id,f.x,f.z)}
        if(push<.2)eased=true;
        const look=danger(),seen=look&&W.seen;
        // With a thumb on the stick all the time he forgets himself and runs. That is heard.
        full=push>.8&&!seen?full+dt:max(0,full-3*dt);rush=smooth((full-1.6)/1);
        let sneak=0;
        if(push>.1){
          lazy=0;
          const v=push*(1.02+.7*smooth((d-4)/1.8))*(1+.7*rush)*(seen?.35:1);
          // Close to them he can also creep backwards, and does not take his eyes off them.
          if(d<ring.leap&&along<-.35){k.rest(cat,dt);cat.floor=nav.move(cat,S.x/push*v*.62*dt,S.z/push*v*.62*dt,cat.radius);k.face(cat,c,dt,6);sneak=v*.62;cat.pace=cat.speed=0;cat.speed=.16}
          else{k.step(cat,S.x/push*2,S.z/push*2,v,dt);sneak=cat.pace}
        }else{k.rest(cat,dt);lazy+=dt;if(cat.pace<.2)k.face(cat,c,dt,4)}
        // Away from them, far enough or for long enough: he has changed his mind.
        back=push>.35&&along<-.3?back+dt:0;
        if(back>(eased&&d>ring.leap+.1?.55:2.2)||d>sight+2.4){emit('hunt-off',{x:cat.x,z:cat.z});rest=.8;return}

        // ---- How much they have noticed
        let up=0;const way=ways();
        if(look&&W.t>.24&&sneak>.12){
          // One look is forgiven, at the second one they go.
          up=(.45+.75*min(1,sneak/.6))*(skill<1?.75:1)*way.sees;
          if(!W.seen){W.seen=true;hunt.noticed++;emit('hunt-seen',{x:W.b.x,z:W.b.z});say('seen',{x:W.b.x,z:W.b.z})}
        }
        if(rush&&d<5.4){up+=.34*rush*min(1,sneak)*way.notice;if(rush>.3&&time-told>.42){told=time;say('noise',{x:cat.x,z:cat.z});if(!watched()&&W.mode==='peck')W.t+=.35}}
        if(d<hunt.near-.06)up+=(.22+.9*clamp((hunt.near-d)/.4,0,1))*way.notice;
        hunt.alarm=clamp(hunt.alarm+(up||(sneak>.12?-.05:-.14))*dt,0,1.2);
        if(d<ring.face&&!f.alone||d<.8)hunt.alarm=1.2;
        if(hunt.alarm>=1){flushed=flushed||(d<hunt.near?'near':'self');break}

        // ---- What one sees over them, and what he does with himself
        const g=W.b&&(W.mode!=='peck'&&(!watched()||inCone()||W.mode==='rise'))?W.b:null;
        if(g||hunt.alarm>.12){
          const b=g||c;if(glance.b!==b||glance.quiet!==!g){glance.b=b;glance.age=0;glance.quiet=!g}
          glance.age+=dt;glance.seen=!!g&&(W.seen||hunt.alarm>.75);glance.fill=hunt.alarm;hunt.glance=bot?null:glance
        }else hunt.glance=null;
        goal.perk=seen?1:0;
        wag=max(0,wag-dt);
        goal.wiggle=wag>0||lazy>1.4&&!look&&sin(time*1.1)>-.2||lazy>.45&&good()&&!look?1:0;
        if(!bot&&lazy>hint){hint=hint<9?15:lazy+12;say('hint',{far:d>hunt.far,near:d<hunt.near})}
        // He has fallen asleep over it.
        if(lazy>38||t>110){emit('hunt-off',{x:cat.x,z:cat.z});rest=1.5;return}

        // ---- The button. From afar it only makes him wiggle, and while they look he does not dare.
        const may=d<=ring.leap&&!look&&!(W.mode==='rise'&&!watched());
        if(may)readyAt=time;
        if(pressed){
          pressed=false;
          if(may||d<=ring.leap&&time-readyAt<.32)break;
          wag=.85;emit('hunt-wiggle',{x:cat.x,z:cat.z});if(look&&d<=ring.leap)say('wait',{x:cat.x,z:cat.z})
        }
        // Lying there for so long he is a stone for them, and they come nearer by themselves.
        if(lazy>20&&!strolled&&d>2.2&&!f.alone&&!foreign(f)&&W.mode==='peck'&&!bot){strolled=1;const k=min(1.6,d-1.9)/d,q={x:f.x+(cat.x-f.x)*k,z:f.z+(cat.z-f.z)*k};if(free(q,.6))lead(f,q,.5)}
      }

      // ---- The leap
      const d=hunt.d,c=spot(f),clear=f.alone||nav.clear(cat,f);
      const how=hunt.how=flushed?flushed==='near'?'near':'gone':d<hunt.near?'near':d<=hunt.far&&clear?'right':'far';
      hunt.phase='leap';hunt.glance=null;goal.perk=goal.wiggle=0;
      // Nobody walks under him meanwhile.
      if(f.goal)f.goal=null;
      // Too far, and they only look on: they are his until he has landed.
      if(how!=='far'&&!foreign(f))ask('host',f,null);
      const prey=how==='right'?pick(f):null;
      const end=hunt.end=how==='right'?prey&&prey.i===white&&!(hunt.deck&&hunt.deck.right)?'white':deal('right',ends.right.slice(0,4)):how==='far'?deal('far',f.alone?['stare','laugh']:winter?ends.far:ends.far.slice(0,3)):how==='near'?deal('near',ends.near):flushed==='self'?deal('gone',ends.gone.slice(0,2)):flushed==='friend'&&culprit?'grump':'after';
      const word=(to,h)=>tell(4,hows.indexOf(how),ends[how].indexOf(end),to.x,to.z,how==='right'?prey.i:f.id,h);
      if(end==='grump'){yield* grumble(k,f,word,posts);rest=1;return}
      if(how==='gone'&&end!=='after'){
        // It was his own fault. Up they go, over his head, and he?.. He has only been washing himself.
        word(cat,cat.heading);ask('scatter',f,cat,null);
        filmed=false;frame();shot.id='hunt'+hunts;filmed=true;goal.creep=end==='duck'?1:0;goal.flop=end==='duck'?1:0;show(cat,end);say(end,{x:cat.x,z:cat.z});
        k.lock(true,true,0,true,true);
        yield* k.wait(.9,(q,dt)=>{k.rest(cat,dt);crowd(k,dt,posts,.2)});
        goal.flop=goal.creep=0;yield* k.wait(lasts[end]-.9,(q,dt)=>{k.rest(cat,dt);crowd(k,dt,posts,0)});
        rest=1;return
      }
      const to=how==='right'?onto(prey,f):how==='near'?hop(c):how==='far'?before(c,d):ahead(c);
      const heading=atan2(to.x-cat.x,to.z-cat.z)||cat.heading,h1=how==='near'?atan2(c.x-cat.x,c.z-cat.z):gap(to,cat)>.05?heading:cat.heading;
      // Somebody has run into them: they do not wait for his leap.
      if(how==='gone'&&f.grounded)ask('scatter',f,cat,cat);
      goal.wiggle=1;
      yield* k.wait(end==='after'||flushed?.12:.3,(q,dt)=>{k.rest(cat,dt);k.face(cat,how==='near'?c:to,dt,14);crowd(k,dt,posts)});
      goal.wiggle=0;goal.creep=0;
      const far=gap(cat,to),roll=how==='near'?end==='flip'?-1:0:how==='far'?far>1&&random()<.4?1:0:far>1.2&&random()<.3?1:0,seconds=how==='near'?.62:.55+.07*far;
      // They have flown already when he only jumps after them, or it was he who frightened them.
      emit('hunt-leap',{x:to.x,z:to.z,roll,seconds,how,early:how==='gone'});word(to,h1);
      profile(to,how);
      tom().leap(to,how==='near'?.52:.5+.16*far,seconds);
      let sent=false;
      while(tom().arc){
        const dt=yield,a=tom().arc,q=a?a.t/a.time:1;
        crowd(k,dt,posts,.4);
        // They leave while he is still on his way up: nobody is ever touched, but for the one.
        if(q>(how==='near'?.02:.12)&&!sent&&how!=='far'){
          sent=true;if(prey)grab(cat,prey.i);
          if(f.grounded)ask('scatter',f,how==='near'?c:to,cat,how==='near')
        }
        cat.tumble=roll?roll*smooth((q-.06)/.86):0;
        if(q>.86&&how!=='right')goal.flop=1
      }
      cat.tumble=0;
      const bag=hunt.feathers;hunt.held=0;
      if(how==='right')yield* soar(k,f,prey,end,posts);
      else yield* belly(k,f,how,end,posts,h1);
      // ---- What he has got out of it
      const stars=how==='right'?hunt.noticed?2:3:how==='near'||end==='after'?1:0;
      hunt.last=stars;skill=how==='right'?min(5,skill+1):max(-1,skill-.5);
      if(!bot){
        hunt.feathers+=stars;owed=gifts.find(g=>bag<g.at&&hunt.feathers>=g.at)||null;
        tom().count('birds',cat);
        if(how==='right'){hunt.caught++;say('medal',{id:'hunt-paws'});if(!hunt.noticed)say('medal',{id:'hunt-ghost'});if(hunt.held>=plane)say('medal',{id:'hunt-plane'})}
      }
      if(stars){
        cat.plume=sail*.62+wear;emit('hunt-feather',{x:cat.x,z:cat.z,sail:sail*.62,wear,stars,all:hunt.feathers});
        if(!bot)emit('hunt-count',{x:cat.x,z:cat.z,stars,all:hunt.feathers,gift:owed?owed.kind:0})
      }
      k.lock(true,true,0,true,true);
      yield* finish(k,how,end,stars,posts);
      rest=1.2
    }finally{
      // Stopped in the middle of his own step: what that step has still written goes as well.
      if(live)calm();else{Object.assign(hunt,{phase:'',glance:null,alarm:0});goal.creep=goal.flop=goal.wiggle=goal.perk=0;hush(cat)}
    }
  }
  // Somebody else has scared them. He looks after them, turns round, and tells him what he thinks of it.
  function* grumble(k,f,word,posts){
    const a=culprit,h=indexOf(a),n=number();goal.creep=0;word(a,atan2(a.x-cat.x,a.z-cat.z)||cat.heading);ask('scatter',f,a,null);
    k.lock(true,true,0,true,true);yield* k.wait(.38,(q,dt)=>{k.rest(cat,dt);k.face(cat,a,dt,13);crowd(k,dt,posts,0)});
    filmed=false;frame(0,'cross');shot.id='hunt'+hunts;filmed=true;show(cat,'grump');tell(11,h,f.id,a.x,a.z);offend(n,h,f);
    yield* k.wait(lasts.grump-.35,(q,dt)=>{k.rest(cat,dt);if(q<.7)k.face(cat,a,dt,6);if(a!==walk.lead())penitent=mine(a)?a:null;if(penitent&&q<.55){k.rest(a,dt);k.face(a,cat,dt,6)}crowd(k,dt,posts,0)});
    // A friend whom nobody plays knows what is to be done.
    if(!penitent||!feuds[n])return;
    for(let t=0;t<5&&gap(a,cat)>.76;){const dt=yield;t+=dt;const l=gap(a,cat)||1;k.rest(cat,dt);k.go(a,{x:cat.x+(a.x-cat.x)/l*.62,z:cat.z+(a.z-cat.z)/l*.62},2.7,dt,.1);crowd(k,dt,posts,0)}
    a.goal=null;if(gap(a,cat)>1.4)return;
    yield* k.wait(.25,(q,dt)=>{k.rest(cat,dt);k.rest(a,dt);k.face(a,cat,dt,14);k.face(cat,a,dt,14)});
    frame(0,'far');yield* k.wait(peace(n,h),(q,dt)=>{k.rest(cat,dt);k.rest(a,dt);crowd(k,dt,posts,0)})
  }
  // ---- Who is cross with whom: every screen knows it. By the number of the cat: {h, f, left, t}.
  const indexOf=a=>a===girl?0:a===dog?1:a===cat?number():5-number(),named=i=>i===0?girl:i===1?dog:bodyOf(i),ids=['girl','dog','cat','red'];
  function offend(n,h,f){
    const a=bodyOf(n);if(!a)return;feuds[n]={n,h,f,left:manners[ids[n]].cross,t:0};say('grump',{x:a.x,z:a.z,n,h,who:ids[h]})
  }
  function forget(n){const q=feuds[n];if(!q)return;delete feuds[n];const s=shows.get(bodyOf(n));if(s&&(s.name==='sulk'||s.name==='grump'))s.name=''}
  // They are friends again: a feather for him, and the pigeons are not afraid any more. Seconds of the film.
  // Whoever says it tells the others; the film itself goes its own way, see antics.js.
  function peace(n,h,heard=false){
    const q=feuds[n],a=bodyOf(n);if(!q||!a)return .1;forget(n);hush(a);
    if(!heard)tell12(n,h);ask('hurry',q.f);say('peace',{x:a.x,z:a.z,n,h,who:ids[h]});
    a.plume=max(a.plume||0,sail*.62+wear);
    if(a===cat&&mine(cat)&&walk.who==='cat'){const bag=hunt.feathers;hunt.feathers++;owed=owed||gifts.find(g=>bag<g.at&&hunt.feathers>=g.at)||null;emit('hunt-count',{x:cat.x,z:cat.z,stars:1,all:hunt.feathers,gift:owed?owed.kind:0});if(!live&&owed){const g=owed;owed=null;follow(cat,g.kind,g.seconds);emit('hunt-gift',{kind:g.kind,seconds:g.seconds,at:g.at})}}
    if(heard)return 0;const kind=h===0?dealt.kiss==='carry'?'belly':'carry':h===1?'lick':'rub';if(!h)dealt.kiss=kind;
    return walk.antics&&walk.antics.film&&walk.antics.film(kind,ids[h],ids[n],0)?{carry:4.6,belly:4.4,lick:3.2,rub:3.4}[kind]:.6
  }
  const tell12=(n,h)=>line.tell(12,n,h);
  function moods(dt){
    for(const n in feuds){
      const q=feuds[n],a=bodyOf(+n),j=a===cat?tom():a,s=shows.get(a);q.t+=dt;
      if(!a||!j||!j.out||j.den){delete feuds[n];if(a)hush(a);continue}
      // Nobody has said sorry. He forgets it by himself, cats do.
      if((q.left-=dt)<0){forget(+n);say('huff',{x:a.x,z:a.z,n:+n});continue}
      if(q.t>lasts.grump&&ids[n]==='cat'&&!(live&&a===cat)&&(!s||!s.name))show(a,'sulk');
      // Winter does not even look at him. Ryzhik has said it once and is as he was before; for a while one may still make it up.
      if(ids[n]==='cat'&&q.t>lasts.grump&&mine(a)&&!(a.pace>.1)&&!a.air){const w=named(q.h);if(w)a.heading+=turn(a.heading,atan2(a.x-w.x,a.z-w.z))*ease(dt,3)}
    }
    // Whoever runs about near a hunter is told in time.
    const p=api.prey(),l=walk.lead();
    if(p&&p.cat!==l&&!p.f.alone&&l.pace>1.7&&time-shushed>7&&gap(l,p.f)<loud+2.5){shushed=time;say('hush',{x:p.cat.x,z:p.cat.z})}
  }
  const stalk=Object.assign(k=>chase(k,null),{tom:true});
  // From the ring, the one that is nearest to his nose. Is the white one among them, then her.
  function pick(f){
    const list=(f.birds||none).slice().sort((a,b)=>gap(a,cat)-gap(b,cat)),w=list.findIndex(b=>b.i===white);
    return w>=0&&w<3&&random()<.6?list[w]:list[0]
  }
  const good=()=>hunt.d>=hunt.near&&hunt.d<=hunt.far;
  // Right before their feet, or as far as the fence in between allows, but never among them.
  function before(c,d){
    const x=(c.x-cat.x)/(d||1),z=(c.z-cat.z)/(d||1);
    const full=q=>(hunt.flock.birds||none).some(b=>gap(b,q)<.55||hypot(b.gx-q.x,b.gz-q.z)<.55);
    for(const r of [1.12,1.3,1.5,1.8,2.2,2.6]){if(r>d)break;const q={x:c.x-x*r,y:floorY,z:c.z-z*r};if(!full(q)&&free(q,.24)&&nav.clear(cat,q))return q}
    return {x:cat.x,y:floorY,z:cat.z}
  }
  // Right on her, or as near as a wall behind her lets him.
  function onto(b,f){
    if(f.alone)return {x:b.x,y:b.y-.05,z:b.z};
    const l=gap(b,cat)||1;for(const back of [0,.2,.4,.6,.8]){const k=max(0,l-back)/l,q={x:cat.x+(b.x-cat.x)*k,y:floorY,z:cat.z+(b.z-cat.z)*k};if(free(q))return q}
    return {x:cat.x,y:floorY,z:cat.z}
  }
  // Straight up, and there they are, all of them.
  function hop(c){const l=gap(c,cat)||1,q={x:cat.x+(c.x-cat.x)/l*.2,y:floorY,z:cat.z+(c.z-cat.z)/l*.2};return free(q)?q:{x:cat.x,y:floorY,z:cat.z}}
  // They are gone, or a fence is in the way: a leap to where they have been, as far as he can.
  function ahead(f){
    const a=atan2(f.x-cat.x,f.z-cat.z),far=min(2.2,gap(cat,f));
    for(const r of [far,far*.7,far*.4,.3])for(const s of [0,.35,-.35]){
      const q={x:cat.x+sin(a+s)*r,y:floorY,z:cat.z+cos(a+s)*r};
      if(free(q,.24)&&nav.clear(cat,q))return q
    }
    return {x:cat.x,y:floorY,z:cat.z}
  }

  // ---- He has got one
  // She sits in his paws: a guest like the others, only that she is where he is, see lift().
  function grab(a,i){
    const b=(walk.birds&&walk.birds.birds||none)[i];if(!b)return null;
    const g={i,x:b.x,y:b.y,z:b.z,yaw:b.yaw,pace:0,act:'look',look:0,air:false,now:true,tall:1};
    return add({a,kind:9,left:12,birds:[g],path:none,up:false})
  }
  const caughtBy=a=>tails.find(t=>t.kind===9&&t.a===a)||null;
  function lift(t,dt){
    const g=t.birds[0],a=t.a;if(!t.up)return;
    // Where his paws are: see `cling` in winter-acts.js, turned with his body.
    const q=-(a.tilt||0),low=t.v===3,hy=low?.17:.42,hz=low?.36:.28,fw=hz*cos(q)-hy*sin(q);
    g.x=a.x+sin(a.heading)*fw;g.z=a.z+cos(a.heading)*fw;g.y=a.y+hy*cos(q)+hz*sin(q)-.02+.018*sin(time*31);g.yaw=a.heading;g.air=true;g.tall=0
  }
  function* soar(k,f,prey,end,posts){
    const v=ends.right.indexOf(end),t0=caughtBy(cat);if(t0){t0.up=true;t0.v=v}
    hunt.phase='fly';goal.flop=v===3?1:0;show(cat,'fly',v);tell(5,v,prey.i);say('fly',{x:cat.x,z:cat.z,v});
    // Round a middle that the stick can pull along. On which side is there more room?
    const R=[1,.85,.42,1.25,.95][v]*sqrt(ways().drag),speed=[2.5,2.2,2.7,2.9,1.7][v]*ways().drag,h=cat.heading,room=s=>{let n=0;for(let i=0;i<8;i++)n+=+nav.valid(cat.x+cos(h)*R*s+sin(i*PI/4)*R,cat.z-sin(h)*R*s+cos(i*PI/4)*R,.22);return n};
    const s=room(1)>=room(-1)?1:-1,c={x:cat.x+cos(h)*R*s,z:cat.z-sin(h)*R*s};let a=atan2(cat.x-c.x,cat.z-c.z),t=0,grip=1,beat=0,still=0;
    const F=flight={grip,t:0,v,c};
    // Free hands for the lens: it stays where it is and he flies round before it.
    frame(1.9+1.25*R);
    while(grip>0&&t<longest){
      const dt=yield;t+=dt;F.t=t;crowd(k,dt,posts,0);cheers(dt,.7);
      // Every press is a firmer grip. Without any it lasts long enough to laugh.
      grip-=dt*(.35+.07*t)/ways().grip;if(pressed){pressed=false;grip=min(1,grip+.17);say('hold',{x:cat.x,z:cat.z})}if(bot&&random()<dt*bot.grip)grip=min(1,grip+.2);
      F.grip=max(0,grip);const go=smooth(t/.35),vx=stick.x,vz=stick.z;
      if(!bot&&hypot(vx,vz)>.15){c.x+=vx*1.3*dt;c.z+=vz*1.3*dt}
      a+=s*speed*go/R*dt*(v===2?.7+.2*t:1);
      const nx=c.x+sin(a)*R,nz=c.z+cos(a)*R,dx=nx-cat.x,dz=nz-cat.z,want=hypot(dx,dz),k1=want>.12?.12/want:1,ox=cat.x,oz=cat.z;
      cat.floor=nav.move(cat,dx*k1,dz*k1,cat.radius);
      const went=hypot(cat.x-ox,cat.z-oz);
      // A wall, a bush: the round goes on beside it.
      if(went<want*k1*.6){still+=dt;c.x=cat.x-sin(a)*R;c.z=cat.z-cos(a)*R;if(still>.25){a+=PI*.6*s;c.x=cat.x-sin(a)*R;c.z=cat.z-cos(a)*R;still=0}}else still=0;
      cat.heading+=turn(cat.heading,v===2?a+s*PI/2:went>.004?atan2(cat.x-ox,cat.z-oz):cat.heading)*ease(dt,14);
      // The sledge takes a run first, like an aeroplane.
      const high=v===1?.10+.62*abs(sin(PI*t/.8)):v===2?.35+.5*smooth(t/2):v===3?.03+.5*smooth((t-1.3)/.6):v===4?.95*smooth(t/1.4)+.06*sin(t*3):.5+.07*sin(t*8);
      const y=max(cat.floor,floorY)+high*go;cat.y+=(y-cat.y)*ease(dt,16);cat.v=0;cat.air=true;cat.pace=cat.speed=0;
      if(v===1&&Math.floor(t/.8)>beat){beat++;say('bump',{x:cat.x,z:cat.z});cat.impact=.12}
      // The lens stays outside of the circle and looks after him a little.
      lens.x=c.x*.55+cat.x*.45;lens.z=c.z*.55+cat.z*.45
    }
    hunt.held=t;flight=null;
    if(t0)t0.left=0;show(cat,'');goal.flop=0;
    // Down he comes.
    say('away',{x:cat.x,z:cat.z,t});cat.v=v===4?0:.6;cat.air=true;hunt.phase='flop';const last=hunt.landing=deal('land',v===2?['dizzy']:v===4?['proud']:['proud','belly','dizzy']);tell(6,films.indexOf(last==='belly'?'':last));
    if(last==='belly')goal.flop=1;
    for(let n=0;n<1.2&&(cat.y>cat.floor+.02||!n);){const dt=yield;n+=dt;cat.pace=cat.speed=0;crowd(k,dt,posts,0)}
    emit('hunt-flop',{x:cat.x,z:cat.z,stars:3,how:'right'})
  }
  // ---- He has not
  function* belly(k,f,how,end,posts,h){
    hunt.phase='flop';goal.flop=1;frame(0,how);
    emit('hunt-flop',{x:cat.x,z:cat.z,stars:0,how});show(cat,end);say(end,{x:cat.x,z:cat.z});tell(6,films.indexOf(end));
    if(how==='far'&&!foreign(f))ask('host',f,null);
    if(how==='far')ask('perform',f,ends.far.indexOf(end)+1,cat.x+sin(h)*.12,cat.z+cos(h)*.12,h,lasts[end]);
    const push=end==='slide'?2.9:winter?1.7:.95,turnBy=how==='near'&&end==='swirl'?PI*4:0,h0=cat.heading;
    let went=0;
    yield* k.wait(.55,(q,dt)=>{
      // On snow a belly slides a little further.
      const s=how==='near'?0:push*(1-q)**2*dt;cat.floor=nav.move(cat,sin(h)*s,cos(h)*s,cat.radius);cat.pace=cat.speed=0;crowd(k,dt,posts,0);cheers(dt,.4);
      if(turnBy){cat.heading=h0+turnBy*.5*q;went=q}
    });
    goal.perk=1;
    if(turnBy)yield* k.wait(.5,(q,dt)=>{cat.heading=h0+turnBy*(.5+.5*smooth(q*.5+.5)*q);goal.flop=0;crowd(k,dt,posts,0)})
  }
  function cheers(dt,much){if(bot||!mine(girl))return;girl.cheer=max(girl.cheer,much*abs(sin(time*8)))}
  // The rest of it: he may be called away from it by the stick at any time.
  function* finish(k,how,end,stars,posts){
    const film=how==='right'?hunt.landing:end,all=how==='right'?film==='belly'?1.9:lasts[film]:max(.6,lasts[end]-.9),watch=(dt,c)=>{crowd(k,dt,posts,0);if(mine(girl)&&!bot)girl.cheer=max(girl.cheer,c)};
    if(how==='right'){show(cat,film==='belly'?'':film);say(film,{x:cat.x,z:cat.z});frame(0,'right');goal.flop=film==='belly'?1:0;goal.perk=1;if(owed&&owed.kind!==3||!owed)tease=random()<.4?visitor():null}
    yield* k.wait(all,(q,dt)=>{k.rest(cat,dt);watch(dt,how==='right'?abs(sin(PI*4*q))*(1-q*.5):0);if(q>.75)goal.flop=0;if(film==='flip')goal.flop=q<.4?1:0});
    if(how==='far')shoo(hunt.flock);
    if(film==='belly'||end==='poke'||end==='moult'){
      // Ah… ah… tchoo!
      goal.flop=1;
      yield* k.wait(.62,(q,dt)=>{k.rest(cat,dt);cat.sneeze=max(.5*sin(PI*min(1,q/.42)),smooth((q-.42)/.5))});
      emit('hunt-sneeze',{x:cat.x,z:cat.z});
      if(tease&&!(owed&&owed.kind<3)){tease.left=0;tease=null}
      yield* k.wait(.55,(q,dt)=>{k.rest(cat,dt);cat.sneeze=-(1-smooth((q-.22)/.6));watch(dt,sin(PI*q))});
      cat.sneeze=0;goal.flop=0
    }
    yield* k.wait(.25,(q,dt)=>{k.rest(cat,dt);watch(dt,0)})
  }
  // They walk on a little and go on eating: once more, please!
  function shoo(f){if(f&&f.grounded&&!foreign(f))shove(f,cat,1.6,1)}

  // From where one sees his face, with room for the lens. `wide`: he and the bird fly round before it.
  // `h` is the way from him to the lens; the stage has it the other way round, so its yaw is −h.
  // It cuts once, when he leaps, and from there on it glides: `lens` is where it is going to.
  function frame(wide,how){
    let best=-9;const l=walk.lens,now=filmed?-lens.yaw:l?atan2(l.x-cat.x,l.z-cat.z):cat.heading+PI,far=wide?wide:how==='far'?2.7:how?2.35:2;
    for(let i=0;i<16;i++){
      const h=now+i*PI/8,x=sin(h),z=cos(h),off=abs(turn(h,cat.heading));let s=nav.cameraSpace(cat,x,z,far+.4,1.1);
      // Not across the whole circle, and for a face from half ahead of him.
      // A cross face is the whole joke: for that the lens goes round to the other side of him.
      if(how==='cross')s-=1.7*abs(off-.62);else{s-=.28*abs(turn(now,h));if(!wide)s-=.6*abs(off-(how==='far'?1.35:.55))}
      for(const c of nav.rounds){const l=(c.x-cat.x)*x+(c.z-cat.z)*z;if(l>.2&&l<far+.3&&abs((c.x-cat.x)*z-(c.z-cat.z)*x)<c.r+.3)s-=1.5}
      if(s>best+.01){best=s;lens.yaw=turn(0,-h);shot.side=turn(cat.heading,h)>0?1:-1}
    }
    const on=how==='far'?.55:wide?0:.12;lens.x=cat.x+sin(cat.heading)*on;lens.z=cat.z+cos(cat.heading)*on;
    lens.far=far;lens.y=wide?.42:how==='far'?.24:.28;lens.high=wide?1.7:how==='far'?1:.78;glide(0)
  }
  function glide(dt){for(const n of ['x','z','yaw','far','y','high'])shot[n]=dt?n==='yaw'?shot.yaw+turn(shot.yaw,lens.yaw)*ease(dt,3):shot[n]+(lens[n]-shot[n])*ease(dt,3.4):filmed?shot[n]:lens[n]}
  // In the leap already the lens goes to the side: one has to see how far it is.
  function profile(to,how){
    filmed=false;frame(0,how==='near'?'near':'far');lens.x=cat.x+(to.x-cat.x)*.62;lens.z=cat.z+(to.z-cat.z)*.62;lens.far=2.9;lens.y=.36;lens.high=1.05;glide(0);shot.id='hunt'+hunts;filmed=true
  }

  // ---- What his face and his paws do. The same on every screen, by the clock of that screen.
  function show(a,name,v=0){
    let s=shows.get(a);if(!s)shows.set(a,s={name:'',v:0,t:0,k:0,fun:{k:0}});
    if(name)Object.assign(s,{name,v,t:0});else s.name='';
  }
  function act(dt){
    shows.forEach((s,a)=>{
      const on=!!s.name&&!(a.fun&&a.fun!==s.fun&&a.fun.k>0);s.t+=dt;
      if(s.name!=='fly'&&s.t>(lasts[s.name]||0)&&s.name)s.name='';
      if(s.name==='fly'&&s.t>longest+1.5)s.name='';
      s.k=on?min(1,s.k+dt/.16):max(0,s.k-dt/.2);
      const f=s.fun,t=s.t;let tilt=0,bank=0;
      if(on){for(const n in f)f[n]=0;const w=sin(t*9);
        switch(s.name){
          case 'fly':{const v=s.v;f.cling=1;f.hh=v===3?.17:.42;f.hd=v===3?.36:.28;f.wide=v===4?.2:1;f.mouth=v===4?.3:.45+.35*sin(t*7);f.shut=v===4?.8:0;f.puff=v===4?0:.4;f.hz=.12*w;
            tilt=[-.86,-.95,-1.18,-.04,-1.22][v]+.10*w;bank=[.24,.12,.05,.16,.08][v]*sin(t*5);break}
          case 'proud':f.sit=1;f.neck=.35;f.hx=-.24;f.shut=.85*hold(t,.35,1.5,.12);f.wag=1;f.mouth=.25*bump(t,.2,.6);f.hz=.10*sin(t*3.4);break;
          case 'dizzy':f.sit=1;f.wide=1;f.hz=.42*cos(t*6.4)*(1-t/2.6);f.hx=.22*sin(t*6.4)*(1-t/2.6);f.mouth=.25;f.droop=.6;bank=.13*sin(t*6.4)*(1-t/2.4);f.shut=hold(t,1.55,1.75,.05);break;
          case 'stare':f.wide=1-.7*smooth((t-2.3)/.3);f.droop=.75;f.hy=t>.8&&t<2.3?.62*(sin((t-.8)*4.2)>0?1:-1):0;f.neck=-.2;f.mouth=.35*hold(t,2.35,2.95,.1);f.hx=.18*smooth((t-2.3)/.3);break;
          case 'poke':f.wide=hold(t,.1,.9,.1);f.shut=hold(t,1,2.3,.07)*.95;f.droop=.8;f.hx=-.10+.12*max(0,sin(t*11))*hold(t,1,2.2,.1);f.neck=-.3*hold(t,.9,2.2,.1);break;
          case 'laugh':f.droop=1;f.shut=.9*hold(t,.6,2.4,.2);f.hx=.34*hold(t,.5,2.5,.2);f.neck=-.35;f.hz=.14*sin(t*2.6);break;
          case 'slide':f.wide=1;f.mouth=.7*hold(t,0,.9,.1);f.hy=1.0*hold(t,1.1,1.6,.1)-1.0*hold(t,1.75,2.3,.1);f.droop=.5;break;
          case 'swirl':f.rear=hold(t,.0,1.5,.12);f.hands=f.rear;f.hh=.44+.05*sin(t*26);f.hd=.16+.05*cos(t*26);f.wide=hold(t,0,1.2,.1);f.shut=.9*hold(t,.35,.9,.06);f.mouth=.6*hold(t,0,1.4,.1);f.puff=.8*hold(t,0,1.6,.1);f.sit=smooth((t-1.5)/.2);f.hz=.35*cos(t*7)*smooth((t-1.5)/.2);bank=.1*sin(t*7)*smooth((t-1.5)/.2);break;
          case 'flip':f.wide=1;f.puff=hold(t,0,1,.1);f.droop=.7;f.hz=.3*sin(t*6)*smooth((t-.6)/.3);f.mouth=.4*hold(t,.1,.8,.1);break;
          case 'moult':f.shut=.95*hold(t,.1,1.1,.08);f.puff=.7*hold(t,0,1.3,.1);f.wide=smooth((t-1.2)/.12);f.droop=.7;f.hz=.2*sin(t*5);f.mouth=.3;break;
          case 'duck':f.shut=.95*hold(t,.02,.95,.06);f.droop=1;f.neck=-.5*hold(t,0,1,.1);f.wide=smooth((t-1)/.15);f.hy=.7*sin((t-1)*4)*smooth((t-1)/.2);break;
          case 'wash':{const l=hold(t,.35,1.75,.15);f.sit=smooth(t/.2);f.paw=l;f.px=-.045;f.py=.40+.03*sin(t*9);f.pz=.205;f.tongue=.9*l*(.6+.4*sin(t*9));f.lap=l*sin(t*9);f.shut=.7*l;f.wide=hold(t,0,.35,.08);
            // And one eye looks whether anybody has seen it.
            f.hy=.75*hold(t,1.75,2.35,.12);f.hx=-.12*l;break}
          // «Мрр-р!» A paw stamps, and then he looks the other way with his nose up: hmpf.
          case 'grump':{const off=smooth((t-1.75)/.25);f.lash=hold(t,0,2.9,.15);f.droop=hold(t,0,2.9,.12);f.puff=.75*hold(t,0,2.2,.15);f.shut=.42*(1-off)+.9*off;f.mouth=.75*hold(t,.12,.95,.08)+.35*bump(t,1.15,1.5);
            f.hx=.16*hold(t,.1,1.6,.15)-.34*off;f.hz=.09*sin(t*31)*hold(t,.12,.95,.1);f.hy=.95*off*hold(t,1.7,2.9,.15);f.neck=.45*off;f.paw=bump(t,.95,1.2)+bump(t,1.28,1.53);f.px=.05;f.py=.17;f.pz=.27;f.squash=.35*(bump(t,1.1,1.3)+bump(t,1.43,1.63));break}
          // Winter turns his back on everybody and washes, very thoroughly. Ryzhik does not sulk.
          case 'sulk':{const still_=(a.pace||0)<.1?1:0;f.lash=.35;f.sit=.95*still_;f.groom=still_;f.groomAt=max(.01,t);f.shut=.7;f.droop=.4*(1-still_);f.hx=.1;break}
          case 'after':f.wide=1;f.hx=-.45*hold(t,.2,1.4,.15);f.neck=.3;f.mouth=.4;f.droop=.3;break
        }
      }
      if(s.k>0){f.k=smooth(s.k);a.fun=f}else if(a.fun===s.fun)a.fun=null;
      a.tilt=(a.tilt||0)+(tilt-(a.tilt||0))*ease(dt,13);a.bank=(a.bank||0)+(bank-(a.bank||0))*ease(dt,13);
      if(!s.k&&!s.name){a.tilt=a.bank=0;if(a.fun===s.fun)a.fun=null;shows.delete(a)}
    })
  }
  function hush(a){const s=shows.get(a);if(!s)return;shows.delete(a);a.tilt=a.bank=0;if(a.fun===s.fun)a.fun=null}

  // Whatever has happened: up on his feet again.
  function calm(){
    if(!live)return;
    // The leap was the joke. Whoever does not wait for the feather has done it all the same.
    if(hunt.phase!=='creep'&&!bot&&hunt.end!=='grump')tom().count('birds',cat);
    const f=hunt.flock,up=hunt.phase==='fly'||hunt.phase==='flop'&&cat.y>cat.floor+.02;
    if(f&&f.host&&!foreign(f))ask('host',f,null);
    for(const t of tails)if(t.kind===9&&t.a===cat)t.left=0;
    // Nobody hangs in the air: down on free ground.
    if(up){cat.floor=nav.move(cat,0,0,cat.radius);cat.y=cat.floor;cat.air=false;cat.v=0;cat.impact=0}
    hush(cat);tell(8);flight=null;
    Object.assign(hunt,{on:false,wild:false,phase:'',flock:null,glance:null,alarm:0});live=false;
    goal.creep=goal.flop=goal.wiggle=goal.perk=0;cat.sneeze=cat.tumble=0;cat.low=false;filmed=pressed=false;aim=null;plan='';
    if(!bot){if(mine(girl))girl.crouch=girl.throw=0;if(mine(dog))dog.sit=dog.shake=0}
    if(tease&&!(owed&&owed.kind<3))tease.left=0;
    tease=null;bot=null;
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
    lens.x+=(at.x-cat.x)*.3;lens.z+=(at.z-cat.z)*.3;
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
      if(!j||!j.out||j.on||j.den||t.kind&&t.kind!==9&&t.a.y>.35&&!t.a.air||walk.car&&walk.car.riding())t.left=0;
      if(t.left<=0){send(t);tails.splice(i,1);continue}
      if(t.kind===9){lift(t,dt);i++;continue}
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
    if(mine(cat))cat.low=live;
    if(mine(cat))for(const key in poses){const v=cat[key]||0,w=key==='flop'&&cat.sprawl?1:goal[key],n=v+(w-v)*ease(dt,poses[key]*(w<v&&!live?1.6:1));cat[key]=abs(n-w)<.012?w:n}
    for(const a of [cat,walk.mate]){
      if(!a)continue;
      if(a.plume>0)a.plume=max(0,a.plume-dt);
      const p=a.flip;
      if(p){p.t+=dt;a.tumble=p.on&&p.t<p.time?p.on*smooth((p.t/p.time-.06)/.86):0;if(p.t>=p.time)a.flip=null}
    }
    // The lens looks past him at the birds.
    if(hunt.phase==='creep'&&hunt.on&&gap(cat,hunt.flock)>.8){const f=spot(hunt.flock),h=atan2(f.x-cat.x,f.z-cat.z);aim=aim===null?h:aim+turn(aim,h)*ease(dt,3)}
    held=max(0,held-dt);
    for(const n in rivals)elsewhere(+n,rivals[n],dt);
    moods(dt);if(filmed)glide(dt);act(dt);escort(dt)
  }
  // While he creeps there is always something to press.
  const press={id:'stalk',label:'',icon:'hunt',face:'antic-hunt',at:cat,hop:0,now:true,tap(){pressed=true}};
  function prompt(){
    if(!hunt.on)return null;
    if(hunt.phase==='fly')return Object.assign(press,{id:'hold',label:'Держись!',icon:'hunt-hold',face:'hunt-hold-icon',hop:3,at:cat});
    if(hunt.phase!=='creep')return null;
    const look=danger()||W.mode==='rise'&&!watched(),d=hunt.d,may=d<=ring.leap;
    // How much the button jumps with impatience: 0…3. It is highest where the leap is good.
    if(look)Object.assign(press,{id:'freeze',label:'Замри!',icon:'hunt-freeze',face:'hunt-freeze-icon',hop:0});
    else Object.assign(press,may?{id:'pounce',label:'Прыг!',icon:'pounce',face:'antic-pounce',hop:good()?3:0}:{id:'stalk',label:'Крадись…',icon:'hunt',face:'antic-hunt',hop:d<5?1:0});
    press.at=hunt.flock;return press
  }
  // What the guard sees just now, for the picture: on every screen the same.
  const ray={x:0,z:0,yaw:0,k:0,hot:false};
  function beam(){
    let f=null,b=null;if(live&&hunt.phase==='creep'&&watched()){f=hunt.flock;b=W.b;ray.yaw=W.yaw;ray.k=W.mode==='look'?1:max(0,1-W.t/W.len);ray.hot=inCone()}
    else for(const n in rivals){const r=rivals[n];if(r.f.guard>=0&&r.f.host){f=r.f;b=f.birds.find(q=>q.i===f.guard);if(b){ray.yaw=b.watch||0;ray.k=1;ray.hot=false}}}
    if(!b||!f)return null;ray.x=b.x;ray.z=b.z;return ray
  }
  // How near he is: from the left to the right, and the green part is the right moment to leap. In the
  // air it is the strength of his paws.
  const from=5.6,to=.7,share=d=>clamp((from-d)/(from-to),0,1),scale={value:0,from:0,to:0,icon:'',fill:false};
  function gauge(){
    if(!hunt.on)return null;
    if(hunt.phase==='fly'&&flight)return Object.assign(scale,{value:flight.grip,from:.3,to:1,icon:'hunt-hold',fill:true});
    if(hunt.phase!=='creep'||hunt.d>from+.6)return null;
    return Object.assign(scale,{value:share(hunt.d),from:Math.round(share(hunt.far)*100)/100,to:Math.round(share(hunt.near)*100)/100,icon:'antic-pounce',fill:false})
  }
  // Somebody has made a noise near them, see shout() in pigeons.js.
  function noise(x,z,soft){
    if(!live||hunt.phase!=='creep')return;
    const f=hunt.flock;if(soft&&hypot(x-cat.x,z-cat.z)<.1){call();return}
    // Who was it? One of us, and too near: that was that.
    const who=[girl,dog,walk.mate].filter(a=>a&&a!==cat&&hypot(a.x-x,a.z-z)<1.6).sort((a,b)=>gap(a,{x,z})-gap(b,{x,z}))[0];
    if(who&&hypot(f.x-x,f.z-z)<loud){spook(who);return}
    startle(soft?.12:.5,{x,z});
    if(!soft)shove(f,{x,z},1.1,1.3)
  }
  // A voice in the bushes: all of them look round.
  function call(){if(hunt.phase!=='creep'||!hunt.on)return;startle(.2,cat)}

  // ---- The hunt of a cat on another screen. His body comes by itself; here are his birds and his face.
  // 1 it begins: flock x z guard, 2 somebody looks up (1) or the guard looks on (2): bird seconds where to,
  // 3 they walk to x z, 4 the leap: how end x z bird or flock heading, 5 he hangs on a bird: end bird,
  // 6 on the ground: film, 7 the same as 1 once more, 8 it is over. 11 he is cross: with whom, which flock,
  // where that one stands; 12 peace: with whom.
  function word(op,n,...v){
    // 12: somebody has made it up with him. This one comes from the friend, so it may be my own cat.
    if(op===12){if(feuds[n]&&Number.isFinite(v[0]))peace(n,v[0],true);return}
    const a=bodyOf(n);if(n===number()&&mine(cat)||!a||v.some(q=>!Number.isFinite(q)))return;
    if(op===8){over(n);return}
    // Never into a wall, whatever has come along the wire.
    const w=op===1||op===7?[v[1],v[2]]:op===3?v:null;if(w&&!nav.valid(w[0],w[1],.45)&&!(byId(v[0])||{}).alone)return;
    if(op===11){if(ids[v[0]]&&v[0]!==n)offend(n,v[0],byId(v[1]));return}
    let r=rivals[n];
    if(op===1||op===7){if(op===1)forget(n);
      const f=byId(v[0]);if(!f)return;
      if(r&&r.f!==f){over(n);r=null}
      if(!r){r=rivals[n]={f,left:9,glance:null};if(op===1)say('start',{x:v[1],z:v[2],far:true})}
      r.left=6;if(op===1)r.leapt=false;
      if(!f.grounded||f.state!=='ground'||gap(f,{x:v[1],z:v[2]})>1.2)ask('summon',f,v[1],v[2]);
      // Two cats and one flock: the birds listen to the first of them, in the order of the heroes.
      if(!(live&&hunt.flock===f)||n<number())ask('host',f,{by:n});
      if(live&&hunt.flock===f&&n<number())W.slave=9;
      f.guard=v[3]&&f.birds?f.birds[0].i:f.guard;return
    }
    if(!r)return;r.left=6;const f=r.f,all=walk.birds&&walk.birds.birds||none;
    if(op===2){
      const b=all[v[1]];if(!b)return;
      if(v[0]===2){b.watch=v[3];if(live&&hunt.flock===f&&W.slave>0)Object.assign(W,{b,mode:'look',t:0,len:v[2],yaw:v[3],seen:false});return}
      ask('alert',b,a,v[2]);r.glance={b,age:0,life:v[2],seen:false,fill:0,quiet:false};
      if(live&&hunt.flock===f&&W.slave>0)Object.assign(W,{b,mode:'rise',t:0,len:.6,life:v[2],seen:false})
    }else if(op===3)ask('herd',f,v[0],v[1],1);
    else if(op===4){
      const how=hows[v[0]],end=ends[how]&&ends[how][v[1]],h=v[5];r.glance=null;r.leapt=true;if(!end)return;ask('host',f,null);
      say('leapt',{x:v[2],z:v[3],how});
      if(how==='right'){grab(a,v[4]);ask('scatter',f,{x:v[2],z:v[3]},a)}
      else if(how==='far'){ask('perform',f,ends.far.indexOf(end)+1,v[2]+sin(h)*.12,v[3]+cos(h)*.12,h,lasts[end]+1)}
      else ask('scatter',f,{x:v[2],z:v[3]},a,how==='near');
      if(how==='gone'&&end!=='after')show(a,end)
    }else if(op===5){let t=caughtBy(a);if(!t)t=grab(a,v[1]);if(t){t.up=true;t.v=v[0]}show(a,'fly',v[0]);say('fly',{x:a.x,z:a.z,v:v[0]})}
    else if(op===6){const t=caughtBy(a);if(t){t.left=0;say('away',{x:a.x,z:a.z,t:0})}show(a,films[v[0]]||'');if(t||/^(swirl|flip|moult)$/.test(films[v[0]]))a.plume=max(a.plume||0,sail*.62+wear)}
  }
  function over(n){
    const r=rivals[n];if(!r)return;delete rivals[n];const a=bodyOf(n);
    if(r.f.host&&r.f.host.by===n)ask('host',r.f,live&&hunt.flock===r.f?{by:number(),noise}:null);
    if(live&&hunt.flock===r.f)W.slave=0;
    if(a){const t=caughtBy(a);if(t)t.left=0;const s=shows.get(a);if(s&&s.name==='fly')s.name=''}
  }
  // His screen has fallen silent: the birds are their own again.
  function elsewhere(n,r,dt){
    const a=bodyOf(n),j=a===cat?tom():a;
    if((r.left-=dt)<0||!a||!j||!j.out||mine(a)&&n===number()){over(n);return}
    const g=r.glance;if(g&&(g.age+=dt)>g.life)r.glance=null
  }
  const api=Object.assign(hunt,{offers,prompt,gauge,beam,good,spot,tick,
    // A free cat goes on, whatever I have just broken off: his scene ends by itself, see aide in walk.js.
    release(){if(!bot)calm()},follow,stalk,near,ready,word,films:shows,W,cone,call,shove,
    // What the game hunt-help.js gives him: words to the other screens and to the page.
    join(l){line=l},
    // A free cat has seen that they eat out of her hand.
    alone:grip=>k=>chase(k,{t:0,wait:.6,sure:0,slow:.12+.3*random(),want:deal('want',[1.9,2.1,2.7,1.95,1.45]),grip:1.2+random()}),
    // Crumbs at x z: the nearest flock runs there. `true`: some have seen them.
    crumbs(x,z,seconds=7){
      if(!nav.valid(x,z,.45))return null;
      const list=every().filter(f=>f.grounded&&!f.alone&&f.state==='ground').sort((a,b)=>gap(a,{x,z})-gap(b,{x,z})),f=list[0];
      if(!f||gap(f,{x,z})>7.5)return null;if(foreign(f))return f;
      if(live&&hunt.flock===f){if(hunt.phase!=='creep')return f;hunt.alarm=max(0,hunt.alarm-.5);if(W.mode==='peck')W.len=W.t+4.5;tell(3,x,z)}
      ask('feed',f,x,z,seconds);return f
    },
    // Lili has said «вуф»: they walk away from her.
    drive(x,z){if(!live||hunt.phase!=='creep'||hunt.flock.alone||gap(hunt.flock,{x,z})>6)return false;if(foreign(hunt.flock))return false;shove(hunt.flock,{x,z},1.3,1.15);if(W.mode==='peck')W.len=max(W.len,W.t+1.6);return true},
    // Where somebody hunts just now: mine, that of a free cat, or that of a friend. For whoever wants to help.
    prey(){if(live&&hunt.phase==='creep')return {f:hunt.flock,cat};for(const n in rivals)if(!rivals[n].leapt)return {f:rivals[n].f,cat:bodyOf(+n)};return null},
    // The arrow means the same as the button.
    leap(){if(hunt.on&&(hunt.phase==='creep'||hunt.phase==='fly'))pressed=true;return hunt.on},
    // A finger on the ground: on the birds it is the button, far behind him the end.
    tap(q){
      if(!hunt.on)return false;
      if(hunt.phase!=='creep'||gap(q,hunt.flock)<gap(cat,hunt.flock)+.8){pressed=hunt.phase==='creep'||hunt.phase==='fly';return true}
      return false
    },
    // Where the lens should look while he creeps; her own finger is stronger.
    look(){held=3},
    gaze:(k=1)=>hunt.on&&hunt.phase==='creep'&&aim!==null&&!held?PI-aim-lean*k:null,
    // A hunt of a free cat is shown to whoever stands there and looks on.
    view:()=>filmed&&(hunt.on||hunt.wild&&walk.lead().pace<.2&&gap(walk.lead(),cat)<7)?shot:null,
    // «?» over the one who looks up, on every screen.
    peep(){if(hunt.glance)return hunt.glance;for(const n in rivals)if(rivals[n].glance)return rivals[n].glance;return null},
    parade:()=>tails.some(t=>t.a===cat&&t.kind===3),
    // The old signs of another player: 1 x z somersault seconds, 2 seconds the feather stays, 3 a sneeze,
    // 4 kind seconds of a gift.
    hear(a,v){
      if(v[0]===1)a.flip={t:-.17,time:v[4]||.75,on:v[3]||0};
      else if(v[0]===2)a.plume=sail+(v[1]||wear);
      else if(v[0]===4)follow(a,v[1],v[2])
    },
    // Who is cross with me, or with a friend whom I lead: {n, h, cat}. And that is over now.
    cross(){for(const n in feuds){const q=feuds[n],a=bodyOf(+n),b=named(q.h);if(a&&b&&a!==walk.lead()&&(b===walk.lead()||mine(b))&&q.t>1)return {n:+n,h:q.h,cat:a,id:ids[n]}}return null},
    peace,feuds
  });
  return api
}
