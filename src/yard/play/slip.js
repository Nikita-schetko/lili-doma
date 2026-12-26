import {floorY} from '../layout.js';
import {clamp,turn} from '../../navigation.js';
import {resetJump} from '../../leap.js';
import {rim,pose} from '../sled-films.js';
import * as R from './slip-run.js';
import * as P from './slip-films.js';

// Down the hill without a sledge, on one's own bottom. One presses at the top beside the ring, sits down
// on the icy strip, whoever is near sits down as well, a wiggle, and off. The stick keeps the balance, the
// yellow button pushes with both hands: faster, and wobblier. Below the deep snow stops everybody, the
// further the better, and turns him into a snowman: he hops about like that, and bursts. The best one of
// today has a flag standing there. Rules only: no three, no page, no sound, Node plays them.
//
// Every body is moved by its owner, see crew.js, and he says what it does with STATE: at each change and
// once in 1.2 seconds. The others draw the same pose over the place that comes with the body. Nobody has
// to wait for anybody: the first press sends off all who sit there, whoever hears nothing goes by himself.
const {PI,sin,cos,abs,min,max,hypot,atan2,exp,floor,imul}=Math;
const gap=(a,b)=>hypot(a.x-b.x,a.z-b.z),heroes=['girl','dog','cat','red'],none=[];
const GO=1,STATE=2,LAND=3,OFF=4,BEST=5,codes=['run','sit','ready','sit2','back','lie','roll','man','boom'];
export const slipMedals=[
  {id:'slip-clean',name:'Неваляшка',hint:'Съедь с горки на попе и ни разу не перевернись',icon:'slip-lean'},
  {id:'slip-gold',name:'До золотой',hint:'Доезжай на попе до золотой полосы',icon:'slip-far'},
  {id:'slip-boom',name:'Снежный бабах',hint:'Стань снеговиком и бахнись о другого снеговика',icon:'slip-boom'}
];

// The flag stands till the evening: the best one of today lies in this browser, like the ring's friends.
const key='lili.3d.slip',today=()=>{const d=new Date();return d.getFullYear()*1e4+d.getMonth()*100+d.getDate()};
function kept(){try{const q=JSON.parse(localStorage.getItem(key));if(q&&q.day===today()&&heroes.indexOf(q.who)>=0&&Number.isFinite(q.s))return {who:q.who,s:clamp(q.s,-5,R.LAST),u:R.flagU,t:-9}}catch(e){/* Private mode, Node. */}return null}
const keepFlag=b=>{try{localStorage.setItem(key,JSON.stringify({day:today(),who:b.who,s:b.s}))}catch(e){/* Then it stands for this visit. */}};

export function makeSlip({walk,nav,season='winter',rounds,emit=()=>{},tell=()=>{},taken=()=>false,tickets,pro}){
  if(season!=='winter')return {};
  const {girl,dog,cat}=walk,kit=walk.kit,run={acts:{},best:kept(),race:null,seed:0,hard:false},my={on:'',t:0,push:{x:0,z:0},stick:0,tug:0,free:true,prizes:[],clean:false,hopped:false};
  const now={aspect:1.33},spare=pose(),work=pose(),spot={x:0,z:0};let time=0,lens=null,serial=0;
  const mine=a=>!!a&&!walk.away(a),me=()=>walk.who==='cat'?walk.skin||'cat':walk.who;
  const body=h=>h==='girl'?girl:h==='dog'?dog:h===(walk.skin||'cat')?cat:walk.mate,lead=()=>walk.who==='cat'?cat:walk.who==='dog'?dog:girl;
  const slot=h=>h===(walk.skin||'cat')?walk.tom:walk.mate,there=h=>{if(h==='girl'||h==='dog')return true;const j=slot(h);return !!j&&j.out&&!j.on&&!j.den};
  const live=h=>h===me()||!!walk.crew&&walk.crew.here(h),act=h=>run.acts[h]||null,sled=()=>walk.games&&walk.games.find('sled');
  const led=h=>{const a=body(h);return !!a&&mine(a)&&a!==lead()&&there(h)&&!taken(a)&&!walk.due(a)&&!a.perch};
  const waits=a=>!!a&&(a.stage==='run'||a.stage==='sit'),party=()=>heroes.filter(h=>waits(act(h))),moving=()=>heroes.some(h=>act(h)&&/ready|slide/.test(act(h).stage));

  const drafted=h=>{const r=rounds&&rounds.now&&rounds.now();return !!r&&r.at>0&&r.key!=='end'&&r.in(h)};
  function ready(){
    const a=lead();
    return !my.on&&!act(me())&&!walk.over&&mine(a)&&!a.perch&&!a.air&&a.y<.3&&!walk.treasure&&there(me())&&!taken(a)&&!(walk.tom&&walk.tom.arc&&a===cat)&&!(walk.hunt&&walk.hunt.on)&&!(walk.car&&walk.car.riding())
  }
  // Dice of its own, see sled.js: nobody else's walk goes another way because somebody slides.
  let dice=0;const random=()=>{if(!dice)dice=floor(abs(girl.x*7919.3+dog.z*104729.7+time*15485.9))%2147483646+1;dice=(imul(dice,48271)>>>0)%2147483647||1;return dice/2147483647};
  // ---- Up there: who comes along?
  function call(hard=false){
    if(!ready())return false;
    if(gap(lead(),R.home)>12){walk.send(R.home,()=>call(hard));return true}
    if(walk.busy())walk.stop();if(walk.tom&&walk.tom.on&&walk.who==='cat')walk.tom.alight();
    const first=!party().length;if(first)run.hard=!!hard;enter(me());my.on='go';my.t=my.tug=0;my.free=my.stick<.2;lead().goal=null;
    emit('call',{who:me(),x:R.home.x,z:R.home.z,first});return true
  }
  function enter(h){
    const a=run.acts[h]={stage:'run',t:0,own:true,o:R.fresh(h),said:-9,heard:time,wait:0};if(!moving()&&party().length===1)run.since=time;
    say(h);return a
  }
  // The word for everybody who sits there now, whoever says it.
  function off(){
    const seed=1+floor(random()*997);tell(GO,seed,run.hard?1:0);start(seed)
  }
  function start(seed){
    run.seed=seed;run.race={seed,list:{},n:0,told:false};
    for(const h of heroes){const a=act(h);if(!a||!waits(a)||!mine(body(h)))continue;if(a.stage==='sit')set(h,'ready');else a.hurry=true}
    emit('ready',{who:me(),x:R.home.x,z:R.home.z})
  }
  const seedOf=h=>{const x=sin(run.seed*12.9898+heroes.indexOf(h)*78.233)*43758.5453;return x-floor(x)};
  function set(h,stage){const a=act(h);a.stage=stage;a.t=0;say(h)}
  function say(h){const a=act(h);if(!a)return;a.said=time;const c=a.stage==='slide'?a.o.mode==='sit'?3:codes.indexOf(a.o.mode):codes.indexOf(a.stage);tell(STATE,heroes.indexOf(h),c,a.stage==='slide'&&c>3?a.o.mt:a.t,a.o.v,a.o.bal,a.h||0,a.o.side)}

  // ---- One small step of somebody I move
  function step(h,a,dt){
    const b=body(h),o=a.o,mineNow=h===me();a.t+=dt;
    if(a.stage==='run'){
      const d=R.at(...R.starts[h]);
      if(kit.go(b,d,mineNow?3.6:4.3,dt,.14)&&gap(b,d)<.7||a.t>3.4&&gap(b,d)<1.4){
        a.h0=turn(R.down,b.heading);o.s=R.sOf(b.x,b.z);o.u=R.uOf(b.x,b.z);set(h,'sit');emit('sit',{who:h,x:b.x,z:b.z})
      }else if(a.t>6.5)drop(h);
      return
    }
    if(a.stage==='sit'){const k=1-exp(-dt*9);o.s+=(R.starts[h][0]-o.s)*k;o.u+=(R.starts[h][1]-o.u)*k;if(a.hurry&&a.t>P.HOP)set(h,'ready');return}
    if(a.stage==='ready'){
      if(a.t>=P.READY){const s=o.s,u=o.u;a.o=Object.assign(R.fresh(h,seedOf(h),run.hard?R.HARD:1),{s,u,v:1.7});set(h,'slide');emit('push',{who:h,x:b.x,z:b.z})}return
    }
    if(a.stage==='slide'){
      let k;
      if(mineNow)k=clamp((my.push.x*cos(R.down)-my.push.z*sin(R.down))*1.25,-1,1);else{k=R.guide(o,dt,h==='red'?.42:.55+.25*seedOf(h));if(o.eye.push&&o.v<4.6)R.paddle(o,0)}
      const was=o.mode,word=R.slide(o,dt,k);
      // Askew he drifts a little to that side, and comes back into his lane.
      const lane=R.laneAt(h,o.s);o.u+=(R.inside(lane+(mineNow?.85:.5)*o.bal,o.s)-o.u)*(1-exp(-dt*4));
      for(const q of heroes){const c=q!==h&&act(q);if(c&&c.stage==='slide'&&R.knock(o,c.o.s-o.s,c.o.u-o.u))emit('knock',{who:h,x:b.x,z:b.z})}
      o.spin+=dt*(1.6+1.1*o.v)*(heroes.indexOf(h)%2?-1:1)*(o.v>.3?1:0);
      if(word==='flip'){say(h);emit('flip',{who:h,mode:o.mode,x:b.x,z:b.z,mine:mineNow})}
      else if(word==='up'){say(h);emit('upright',{who:h,was,x:b.x,z:b.z})}
      else if(word==='stop')land(h,a);
      return
    }
    if(a.stage==='man'){hopping(h,a,dt);return}
    if(a.stage==='boom'&&a.t>=P.BOOM){finish(h)}
  }
  // ---- Below: how far was it?
  function land(h,a){
    const o=a.o;tell(LAND,heroes.indexOf(h),o.s,o.u,o.flips);arrive(h,o.s,o.u);
    // What one has earned comes when the faces are free again, see finish().
    if(h===me()){my.prizes=[];if(!o.flips)my.prizes.push('slip-clean');if(o.s>=R.GOLD)my.prizes.push('slip-gold');if(run.hard&&pro)pro.record('slip',o.s);my.clean=!o.flips}
    if(h===me())my.hopped=false;a.left=h===me()?3.9:3.0+1.6*seedOf(h);a.h=(h==='cat'||h==='red')?turn(0,o.spin):0;set(h,'man');emit('man',{who:h,x:body(h).x,z:body(h).z})
  }
  function arrive(h,s,u){
    if(run.race){run.race.list[h]=s;run.race.n++}
    if(s>R.FOOT-1&&(!run.best||s>run.best.s+.04)){run.best={who:h,s,u:R.flagU,t:time};keepFlag(run.best);const q=R.at(s,R.flagU);emit('flag',{who:h,x:q.x,z:q.z,mine:h===me()})}
  }
  // The race is over when nobody slides any more. Every screen looks for itself.
  function judge(){
    const r=run.race;if(!r||r.told||!r.n||moving())return;r.told=true;const l=Object.keys(r.list);if(l.length<2)return;
    const who=l.sort((a,b)=>r.list[b]-r.list[a])[0];r.won=who;const b=body(who);if(b)emit('win',{who,x:b.x,z:b.z,mine:who===me()})
  }
  // ---- The snowman. The stick hops him about, the button is the bang, and two of them who meet burst both.
  const free=(x,z)=>nav.valid(x,z,.24)&&rim(x,z)>1.16&&R.sOf(x,z)>-9;
  function hopping(h,a,dt){
    const o=a.o,own=h===me(),cycle=P.HOPS+.07,k=a.t-.95,j=k<0?-1:(k%cycle)/P.HOPS,n=k<0?-1:floor(k/cycle);a.left-=dt;
    if(own&&my.stick>.3){a.want=turn(R.down,atan2(my.push.x,my.push.z));if(a.t<8.5)a.left=max(a.left,1.1);if(j>.2)my.hopped=true}else if(own&&eye.on==='meet')a.want=atan2(eye.P[1]-o.u,eye.P[0]-o.s);
    if(n!==a.n){
      a.n=n;a.go=n>=0&&(!own||my.stick>.3||n<3);if(n>=0)emit('hop',{who:h,x:body(h).x,z:body(h).z});
      if(!own){const q=heroes.filter(q=>q!==h&&act(q)&&act(q).stage==='man'&&act(q).t>.8).sort((p,q)=>gap(body(p),body(h))-gap(body(q),body(h)))[0];if(q)a.want=atan2(R.uOf(body(q).x,body(q).z)-o.u,R.sOf(body(q).x,body(q).z)-o.s);else if(a.want===undefined)a.want=.9*(seedOf(h)-.5)}
    }
    if(a.want!==undefined)a.h+=turn(a.h,a.want)*(1-exp(-dt*9));
    if(a.go&&j>.14&&j<=1){const d=P.STEP*(h==='girl'?1.1:h==='dog'?1:.85)*dt/(P.HOPS*.86),s=o.s+cos(a.h)*d,u=o.u+sin(a.h)*d,p=R.place(s,u,spot);if(free(p.x,p.z)){o.s=s;o.u=u}}
    if(a.t>.9)for(const q of heroes){const c=act(q);if(q===h||!c||c.stage!=='man'||c.t<.7)continue;if(gap(body(q),body(h))<(P.men[q].r+P.men[h].r)*1.02){
      if((own||q===me()&&mine(body(q)))&&my.hopped&&my.prizes.indexOf('slip-boom')<0)my.prizes.push('slip-boom');emit('bump',{who:h,x:body(h).x,z:body(h).z});if(c.own&&mine(body(q)))bang(q);bang(h);return}}
    if(a.left<=0)bang(h)
  }
  function bang(h){const b=body(h);set(h,'boom');emit('bang',{who:h,x:b.x,z:b.z})}
  function finish(h){
    const own=h===me();remove(h);tell(OFF,heroes.indexOf(h));if(!own)return;my.on='after';my.t=0;for(const id of my.prizes)emit('medal',{id});my.prizes=[];if(my.clean&&pro)pro.grant('slip','С горки','slip-pro');my.clean=false
  }
  function drop(h,tellIt=true){if(!act(h))return;const a=act(h);if(a.stage!=='run')remove(h);else delete run.acts[h];if(tellIt&&mine(body(h)))tell(OFF,heroes.indexOf(h));if(h===me()&&my.on==='go')my.on=''}
  // Back on his own feet, in a free place near where he is.
  function remove(h){
    const b=body(h),a=act(h);delete run.acts[h];if(!b)return;bare(b);if(!mine(b)||a&&a.stage==='run')return;
    const ok=q=>nav.valid(q.x,q.z,.21)&&rim(q.x,q.z)>1.04;let q=null;
    for(const k of [0,.3,.6,1,1.5,2.2])for(let i=0;i<(k?10:1)&&!q;i++){const s={x:b.x+sin(i*PI/5)*k,z:b.z+cos(i*PI/5)*k};if(ok(s))q=s}
    if(q){b.x=q.x;b.z=q.z}resetJump(b);b.y=b.floor=floorY;b.air=false;b.v=0;b.pace=b.speed=0;b.goal=null;b.way=[];b.stuck=0;b.low=false
  }

  // ---- What belongs to the body, and what is only drawn over it, as in sled.js
  function wear(b,o){
    b.fun=Object.assign(b.fun&&b.fun.slip?b.fun:{slip:1},o.f);b.tilt=o.tilt;b.bank=o.bank;b.tumble=o.tumble;b.sink=o.sink;
    const x=b.fx&&b.fx.slip?b.fx:b.fx={slip:1,white:0,snow:0,spray:0,dizzy:0,hay:0,straw:0};x.white=o.white;x.snow=o.snow;x.spray=o.spray>0&&o.spray<1?o.spray:0;x.dizzy=o.dizzy;
    if(b!==girl&&b!==dog){b.flop=o.flop;b.creep=b.wiggle=b.perk=0;b.low=true}
  }
  function bare(b){if(!b)return;const was=b.fun&&b.fun.slip;if(was)b.fun=null;if(b.fx&&b.fx.slip)b.fx=null;if(!was)return;b.tilt=b.bank=b.tumble=b.sink=0;if(b!==girl&&b!==dog){b.flop=b.creep=b.wiggle=b.perk=0;b.low=false}}
  function put(b,o){
    R.place(o.s,o.u,spot);b.x=spot.x;b.z=spot.z;b.y=max(0,o.y)+floorY;b.heading=R.down+o.h;b.floor=o.y>.012&&!o.air?max(b.y,floorY+.045):floorY;
    b.pace=b.speed=0;b.air=false;b.v=o.air?o.v||.01:0;b.windup=0;b.impact=0;b.goal=null;if(b.way&&b.way.length)b.way=[]
  }
  const draw=(h,o)=>{const a=act(h);if(!a)return null;if(a.stage==='man'){const k=a.t-.95,c=P.HOPS+.07;a.hop=k<0?0:min(1,k%c/P.HOPS);a.jolt=a.t<.4?1-a.t/.4:0}return P.shape(a,h,o,time,run.hard)};

  // ---- Somebody else's hero, as his player tells it
  function follow(h,a,dt){
    const b=body(h),o=a.o;a.t+=dt;o.s=R.sOf(b.x,b.z);o.u=R.uOf(b.x,b.z);o.pad+=dt;
    if(a.stage==='slide'){if(o.mode!=='sit'){o.mt+=dt;if(o.mt>R.lasts[o.mode]){o.mode='sit';o.mt=0;o.bal=0}}else o.bal*=exp(-dt*.8);o.spin+=dt*(1.6+1.1*o.v)*(heroes.indexOf(h)%2?-1:1)*(o.v>.3?1:0)}
    if(a.stage==='man')a.left=max(.8,(a.left===undefined?6:a.left)-dt);
    if(time-a.heard>4.2)drop(h,false)
  }
  function tick(dt,push=0,input=null){
    if(!(dt>0))return;time+=dt;my.stick=push;my.push.x=input&&push>.02?input.x:0;my.push.z=input&&push>.02?input.z:0;if(push<.2)my.free=true;
    const h0=me();if(act(h0)&&mine(lead()))my.on='go';else if(my.on==='go')my.on='';if(my.on)my.t+=dt;
    for(const h of heroes){
      const a=act(h),b=body(h);if(!a)continue;
      if(!b||!there(h)){delete run.acts[h];if(b)bare(b);continue}
      const own=mine(b);if(own&&!a.own){a.own=true;a.said=-9;if(a.stage==='man')a.left=min(a.left||2,2)}else if(!own&&a.own){a.own=false;a.heard=time}
      // A round that has begun wants him: up on his feet.
      if(own&&drafted(h)){drop(h);continue}
      if(own)step(h,a,dt);else follow(h,a,dt);
      if(act(h)&&act(h).own&&time-act(h).said>1.2)say(h)
    }
    gather(dt);
    for(const h of heroes){const a=act(h),b=body(h);if(!a||!b)continue;const o=draw(h,work);if(!o){if(b.fun&&b.fun.slip)bare(b);continue}if(mine(b))put(b,o);wear(b,o)}
    judge();
    if(my.on==='after'){if(push>.3&&(my.free||my.t>.5)||my.t>4.5)my.on='';else kit.rest(lead(),dt)}
    shoot(dt)
  }
  // They sit there and wait for each other, but not for long.
  function gather(dt){
    const l=party();if(!l.length)return;const t=time-(run.since||0),busy=heroes.some(h=>act(h)&&act(h).stage==='ready');
    if(!busy)for(const h of ['girl','dog','cat','red'])if(!act(h)&&h!==me()&&t<2.2&&led(h)&&gap(body(h),R.home)<13&&l.some(live))enter(h);
    // A friend who sits there while all the players have gone goes after them, or gets up again.
    if(!l.some(live))for(const h of l)if(act(h).own&&(act(h).wait=(act(h).wait||0)+dt)>.8){if(moving())act(h).hurry=true;else drop(h)}
    const a=act(me());if(!a||!waits(a)||!mine(lead()))return;
    // A firm push on the stick calls it off.
    if(a.stage==='sit'||a.stage==='run'){my.tug=my.stick>.35?my.tug+dt:0;if(my.tug>(my.free?.5:1.8)){drop(me());emit('off',{});return}}
    if(a.stage!=='sit'||a.hurry)return;
    const first=l.filter(live)[0]===me(),coming=l.some(h=>act(h).stage==='run'&&act(h).t<4),pals=heroes.some(h=>h!==me()&&live(h)&&!act(h)&&there(h)&&gap(body(h),R.home)<12);
    if(blocked()&&t<11)return;
    // A child needs its time to see the button of a friend; whoever does not want to wait presses «Поехали!».
    if(first&&!coming&&a.t>.5&&t>(pals?6:1.2)||t>(first?8.5:10))off()
  }
  // The ring goes first if it is just setting off beside us.
  const blocked=()=>{const g=sled(),r=g&&g.run&&g.run.ride;return !!r&&r.phase!=='end'&&g.rings[0].s<-15};

  // ---- The others
  function fit(b,h){const a=act(h);if(!a||a.stage==='run')return;const s=draw(h,spare);if(!s)return;b.heading=R.down+s.h;b.y=max(0,s.y)+floorY}
  function hear(from,kind,...v){
    if(kind===GO){run.hard=!!v[1];start(v[0]);return}
    const h=heroes[v[0]],b=h&&body(h);if(!b)return;
    if(kind===LAND){if(!mine(b)){if(run.race||act(h))arrive(h,v[1],v[2])}return}
    if(kind===BEST){if(!run.best||v[1]>run.best.s+.04)run.best={who:h,s:v[1],u:v[2],t:time-9};return}
    if(mine(b))return;
    if(kind===OFF){if(act(h)){delete run.acts[h];bare(b)}return}
    if(kind!==STATE)return;
    const c=v[1],mode=c>=3&&c<=6?c===3?'sit':codes[c]:'',stage=mode?'slide':codes[c];if(!stage)return;
    let a=act(h);if(!a){a=run.acts[h]={stage:'run',t:0,own:false,o:R.fresh(h,seedOf(h)),said:time,heard:time};if(stage==='run'&&party().length===1){run.since=time;emit('call',{who:h,x:R.home.x,z:R.home.z,first:true})}}
    const was=a.stage,o=a.o;a.own=false;a.heard=time;
    if(was!==stage){a.stage=stage;a.t=c>3&&c<7?0:v[2];if(stage==='sit'){a.h0=0;emit('sit',{who:h,x:b.x,z:b.z})}else if(stage==='slide')emit('push',{who:h,x:b.x,z:b.z});else if(stage==='man'){a.left=6;emit('man',{who:h,x:b.x,z:b.z})}else if(stage==='boom')emit('bang',{who:h,x:b.x,z:b.z})}
    else if(abs(a.t-v[2])>.5&&!mode)a.t=v[2];
    if(mode){if(mode!==o.mode){if(mode!=='sit')emit('flip',{who:h,mode,x:b.x,z:b.z});o.mode=mode;o.mt=mode==='sit'?0:v[2]}o.v=v[3];o.bal=v[4];o.side=v[6]||1}
    if(stage==='man'||stage==='boom')a.h=v[5]
  }
  function greet(){if(run.best)tell(BEST,heroes.indexOf(run.best.who),run.best.s,run.best.u);for(const h of heroes)if(act(h)&&act(h).own)say(h)}

  // ---- The lens: their faces while they wiggle, low behind them on the way, and in front of the snowman
  const eye={on:'',P:[0,0,0],T:[0,0,0],angle:0,next:0,look:0,near:0};
  function framed(){
    const a=act(me());if(my.on!=='go'||!a||a.stage==='run')return null;const o=a.o,tall=now.aspect<=1;
    if(a.stage==='sit'||a.stage==='ready'){const n=heroes.filter(h=>act(h)&&act(h).stage!=='run').length;return n>1?[-20.1,1.72,1.12,-23.8,2.06,.48,'front']:[o.s+2.7,o.u-1.0,1.02,o.s-.2,o.u,.52,'front']}
    if(a.stage==='slide'){
      // He comes round and looks at us, or he is a ball of snow: closer and lower, till he sits again.
      const n=eye.near+=((o.mode==='sit'?0:o.mode==='back'?1:.6)-eye.near)*.06;return [o.s-3.1+.95*n,o.u*.96+.10,1.55-.42*n,o.s+1.2-.5*n,o.u,.42+.08*n,'low']
    }
    // In front of the snowman, from the side where nobody and nothing stands between.
    if(eye.on!=='meet'||(eye.look-=1/60)<0){eye.look=.6;let best=1e9;angles.forEach((c,i)=>{const k=hides(o,c)-(eye.on==='meet'&&i===eye.angle?1.5:0)+i*.1;if(k<best-1e-6){best=k;eye.next=i}});eye.angle=eye.next}
    const c=angles[eye.angle];return [o.s+c[0],o.u+c[1],1.25,o.s,o.u,tall?.62:.58,'meet']
  }
  const angles=[[3.0,-1.15],[1.3,-3.0],[2.7,1.7],[-.4,-3.3],[.9,3.1]];
  function hides(o,c){
    let n=0;for(let k=.25;k<=1.3;k+=.15){const p=R.place(o.s+c[0]*k,o.u+c[1]*k,spot);if(!nav.valid(p.x,p.z,.18)||rim(p.x,p.z)<.8)n+=2}
    const l=hypot(c[0],c[1]);for(const h of heroes){const b=h!==me()&&body(h);if(!b||!there(h))continue;const s=R.sOf(b.x,b.z)-o.s,u=R.uOf(b.x,b.z)-o.u,f=(s*c[0]+u*c[1])/l,w=abs(s*c[1]-u*c[0])/l;if(f>.25&&f<l+.6&&w<.62)n+=3}
    return n
  }
  function shoot(dt){
    const w=framed();if(!w){lens=null;eye.on='';eye.near=0;return}
    if(eye.on!==w[6]){eye.on=w[6];for(let i=0;i<3;i++){eye.P[i]=w[i];eye.T[i]=w[i+3]}lens={id:'slip'+(++serial),x:0,z:0,yaw:0,far:3,y:1,high:1,free:false,own:true,melt:true}}
    const low=w[6]==='low',k=1-exp(-dt*(low?7:4));for(let i=0;i<3;i++){eye.P[i]+=(w[i]-eye.P[i])*k;eye.T[i]+=(w[i+3]-eye.T[i])*k}
    if(low){eye.P[0]=w[0];eye.T[0]=w[3]}
    const a=R.place(eye.P[0],eye.P[1],spot),ax=a.x,az=a.z,v=low?act(me()).o.v/9.5:0,c=R.place(eye.T[0]+v,eye.T[1],spot),tx=c.x,tz=c.z,b=R.at(eye.T[0],eye.T[1]),dx=ax-b.x,dz=az-b.z,l=hypot(dx,dz)||1,tall=now.aspect<=1;
    lens.yaw=atan2(-dx,dz);lens.x=tx+dx/l*.9;lens.z=tz+dz/l*.9;lens.far=max(.7,l-.9)*(tall?1.05:1);lens.y=eye.T[2];lens.high=eye.P[2]+(tall?.15:0)
  }

  // ---- Buttons
  const top={id:'slip-go',label:'На попе!',icon:'slip',at:R.home,range:2.4,bias:-4.2,hop:0,tap:()=>call()},mid={id:'',label:'',icon:'',at:null,hop:0,tap:null};
  function offers(a){
    if(!ready()||rounds&&rounds.now&&rounds.now()&&rounds.now().in(me()))return none;const d=gap(a,R.home),open=party().some(h=>h!==me());
    if(open&&d<9){top.range=9;top.bias=-8;top.hop=3;return [top]}
    top.range=2.4;top.bias=-4.2;top.hop=run.rode?0:1;return d<2.4&&!moving()?[top]:none
  }
  const put2=(id,label,icon,hop,tap)=>{mid.id=id;mid.label=label;mid.icon=icon;mid.hop=hop;mid.tap=tap;mid.at=lead();return mid};
  function press(){
    const a=act(me());if(!a)return false;const o=a.o,b=lead(),at={who:me(),x:b.x,z:b.z};
    if(waits(a)){if(a.stage==='sit'&&!blocked())off();else a.hurry=true;return true}
    if(a.stage==='slide'){const side=o.bal>.05?1:o.bal<-.05?-1:random()<.5?1:-1;if(R.paddle(o,side))emit(o.mode==='sit'?'paddle':'kick',at);return true}
    if(a.stage==='man'&&a.t>.7)a.left=min(a.left,.42);return true
  }
  function again(){my.on='';if(!ready())return false;walk.send(R.home,()=>call(run.hard));emit('up',{who:me(),x:lead().x,z:lead().z});return true}
  function prompt(){
    if(!my.on)return null;if(my.on==='after')return put2('slip-more','Ещё!','slip',1,again);
    const a=act(me());if(!a)return null;run.rode=true;
    if(waits(a)||a.stage==='ready')return put2('slip-start','Поехали!','slip',a.stage==='sit'?2:0,press);
    if(a.stage==='slide')return a.o.mode==='sit'?put2('slip-paddle','Греби!','slip-paddle',a.o.s<R.FOOT&&a.o.cool<=0&&abs(a.o.bal)<R.GREEN?1:0,press):put2('slip-kick','Вставай!','slip-kick',3,press);
    return put2('slip-bang','Бах!','slip-boom',a.stage==='man'&&a.t>1.4?2:0,press)
  }
  const G=R.GREEN/2,D=R.RED/2,scale={value:.5,from:.5-G,to:.5+G,warm:[[.5-D,.5-G],[.5+G,.5+D]],hot:[[0,.5-D],[.5+D,1]],icon:'slip-lean'};
  function gauge(){const a=act(me());if(my.on!=='go'||!a||a.stage!=='slide'&&a.stage!=='ready'||a.o.mode!=='sit')return null;scale.value=clamp(.5-.5*a.o.bal,0,1);return scale}
  const dream={id:'slip',icon:'slip',at:R.home,rank:2,say:'Съедем с горки на попе?',quiet:false};
  // Only for whoever is near: to the hill itself the ring calls, and nobody is fetched from the other end of the yard.
  function wish(){const d=gap(lead(),R.home);dream.quiet=!!my.on;dream.rank=my.on||d<12&&party().length&&ready()?0:2;return my.on||d<16?dream:null}
  const sign=[{x:0,y:.5,z:0,r:50,tap(){walk.send(R.home,()=>call())}}];
  function things(){if(!ready())return none;const p=R.at(...R.post);sign[0].x=p.x;sign[0].z=p.z;return gap(lead(),p)<15?sign:none}
  function tap(){if(my.on==='after'){my.on='';return false}if(my.on!=='go')return false;press();return true}
  function release(){for(const h of heroes)if(act(h)&&(h===me()||act(h).own&&!live(h)))drop(h);my.on='';lens=null;eye.on=''}
  const has=b=>b===lead()&&my.on==='go'||heroes.some(h=>act(h)&&body(h)===b);
  const card=()=>({id:'slip',title:'С горки на попе',icon:'slip',at:R.home,then:()=>call(),off:my.on||act(me())?'busy':''});
  const star=()=>({id:'slip-pro',title:'С горки: стоя!',icon:'slip-pro',pro:true,ticket:'pro',go(){const f=()=>walk.send(R.home,()=>call(true));if(tickets)tickets.fee('pro',f);else f()},off:!pro||!pro.open('slip')?'Сначала съедь и не упади!':my.on||act(me())?'busy':''});
  return {run,my,now,body,call,off,offers,prompt,gauge,wish,things,tap,has,tick,hear,greet,gone:h=>drop(h,false),release,fit,busy:()=>!!my.on,jump(){if(my.on!=='go')return false;press();return true},
    view:()=>lens,menu:()=>[card(),star()],loose:()=>!!act('girl')||!!act('dog'),still:()=>!!my.on,steady:()=>my.on==='go',nameless:b=>heroes.some(h=>act(h)&&act(h).stage!=='run'&&body(h)===b),home:R.home}
}
