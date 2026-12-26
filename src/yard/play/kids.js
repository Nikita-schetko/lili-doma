// Children who play in the yard. Rules only: no three, no page, no sound, Node plays them. See rules.js
// beside it. What their arms and legs do is in kids-films.js, how they look in kids-wear.js and
// kids-model.js, what one sees and hears of it in kids-parts.js.
//
// Three of them, all invented. Стёпа goes round and round on his scooter, in winter he is a snow plough
// with a shovel. Лера draws on the paving, in winter she builds a fort. Тишка is small, comes along
// with whoever is there and repeats everything: «Гав!» They can be made to jump, greeted, stroked,
// crept up on, and they play tag: first one has to catch all three, then they come after us.
//
// Every screen walks them by itself. The first player leads them: he says what each does next, and now
// and then where everybody is, `n` only grows. What a player does to one of them his own screen says
// at once. In a round of tag its boss says where they run.
import {floorY,home} from '../layout.js';
import {turn,clamp} from '../../navigation.js';
import {plain} from '../antics.js';
import {heroes} from '../../rounds.js';
import {heroPose} from './kids-films.js';
const {PI,sin,cos,min,max,abs,hypot,atan2,exp,floor,round}=Math;
const gap=(a,b)=>hypot(a.x-b.x,a.z-b.z),ease=(dt,k)=>1-exp(-dt*k),none=[],r2=v=>round(v*100)/100;
export const kidsMedals=[
  {id:'kids-boo',name:'Тихие лапки',hint:'Подкрадись к ребятам сзади и крикни «Бу!» каждому из троих.',icon:'kids-boo'},
  {id:'kids-tag',name:'Быстрее всех',hint:'Поймай в салках сам всех троих ребят!',icon:'kids-tag'},
  {id:'kids-free',name:'Неуловимый',hint:'Убеги в салках от ребят, чтобы никто тебя не коснулся.',icon:'kids-free'}
];
// What a child does. The number goes over the network: new ones to the end.
export const LIFE=0,JUMP=1,BOO=2,PET=3,LICK=4,FIVE=5,HIDE=6,PEACE=7,LOOK=8,COPY=9,AHA=10,CALL=11,TAG=12,DOWN=13,SPLAT=14;
export const lasts=[0,3,3.4,3.4,2.8,2.1,0,2.8,5.5,1.8,2,0,0,0,2.4];
// What Тишка repeats.
export const GAV=1,MEW=2,HOP=3,WAVE=4;
export const names=['Стёпа','Лера','Тишка'];
// The scooter goes round four corners. She draws where many people pass.
export const loop=[{x:-6.3,z:-9.6},{x:3.1,z:-9.6},{x:3.1,z:5.9},{x:-6.3,z:5.9}];
export const spots=[{x:-5.7,z:-6.4,h:PI},{x:3.1,z:-1.2,h:0},{x:-5.4,z:2.2,h:PI},{x:3.1,z:11.2,h:0}];
// Before the fort she kneels, `r` keeps the ways of the others round it.
export const fort={x:-1.15,z:-7.35,r:.62,h:PI,at:{x:-1.15,z:-8.35}};
export const drawFor=24,buildFor=46,noisy=1,near=2.8;
export const phases=[['catch',34],['swap',3,true],['flee',24],['bow',3,true]];
const CATCH='catch',FLEE='flee';
const pace=[2.7,2.55,1.8],burst=[3.4,3.2,2.45],tall=[1.36,1.3,1];
// ops of tell()
const ACT=1,STATE=2,GOALS=3,TOUCH=4,TICKLE=5,SCARE=6;
const cat=h=>h==='cat'||h==='red';

export function makeKids({walk,nav,season='summer',random=Math.random,rounds=null,emit=()=>{},tell=()=>{},taken=()=>false}){
  const {girl,dog}=walk,winter=season==='winter';
  const kids=names.map((name,i)=>({i,name,x:0,z:0,y:floorY,heading:0,speed:0,code:LIFE,arg:0,who:'',n:0,t:0,since:99,
    // `there`: she is where she wants to be. `work`: how far the picture or the fort is.
    there:false,work:0,rest:0,bother:0,fond:-99,glee:0,noise:0,seen:0,ahaAt:-99,look:null,way:none,wayTo:{x:0,z:0},wayAt:-9,stuck:0,to:{x:0,z:0},
    hop:-1,wind:1,puff:0,shy:0,quick:0,win:0,safe:0,had:0,belled:-9,offer:null}));
  const [step,lera,tiny]=kids;
  // Everything that changes lives in here: games.js makes a copy of what comes out below.
  const core={time:0,kids,winter,art:{i:0,work:0,old:-1},fort:{k:winter?.34:0,shake:0},
    // The scooter or the shovel. Whoever jumps for fright lets it fall, and fetches it afterwards.
    ride:{on:true,x:0,z:0,h:0},tag:{on:false,key:'',by:[0,0,0],c:{x:0,z:0},hits:{},safe:0,beat:0,R:null,grab:0,rest:0,flee:0,level:0},films:{}};
  const tag=core.tag,booed=[false,false,false],was={};
  let said=0,turnOf=0,lookedAt=0,lens=null,lensFor=0,film=0,started=false;
  for(const h of heroes)was[h]={bark:false,meow:false,air:false,wave:false,cheer:false};

  const me=()=>walk.me?walk.me():walk.who,body=h=>h==='girl'?girl:h==='dog'?dog:h===(walk.skin||'cat')?walk.cat:walk.mate;
  const slot=h=>h===(walk.skin||'cat')?walk.tom:walk.mate;
  const out=h=>{if(!body(h))return false;if(!cat(h))return true;const j=slot(h);return !!j&&!!j.out&&!j.on&&!j.den};
  const live=h=>h===me()||!!walk.crew&&walk.crew.here(h);
  const leads=()=>!walk.crew||walk.crew.host()===me()||!walk.crew.host();
  const lead=()=>body(me())||girl;
  const company=()=>!!walk.crew&&walk.crew.company();
  const quiet=k=>k.code===LIFE||k.code===LOOK;
  const cue=(k,what,more)=>emit(what,Object.assign({i:k.i,x:k.x,y:k.y,z:k.z,h:tall[k.i]},more));

  function place(k,x,z,h){k.x=k.to.x=x;k.z=k.to.z=z;k.y=floorY;k.heading=h;k.way=none;k.speed=0}
  function begin(){
    started=true;place(step,-2,-9.6,PI/2);place(lera,winter?fort.at.x:spots[0].x,(winter?fort.at.z:spots[0].z)+.02,winter?0:spots[0].h);place(tiny,winter?-2.3:-4.6,winter?-8.7:-6.9,PI);
    step.arg=1;lera.there=true
  }

  // ---- One of them begins something. `x,z`: for HIDE the place to run to, else where he is.
  function set(k,code,who,arg,n,x,z,t=0){
    const old=k.code;
    if(code!==LIFE||old!==LIFE||arg!==k.arg)k.rest=0;
    if(k===step&&core.ride.on&&code!==LIFE){core.ride.on=false;core.ride.x=k.x+cos(k.heading)*.24;core.ride.z=k.z-sin(k.heading)*.24;core.ride.h=k.heading}
    if(k.i===1&&code===LIFE&&arg!==k.arg){core.art.old=k.arg;k.work=0}
    k.code=code;k.who=who||'';k.arg=arg;k.n=n;k.t=t;k.since=0;k.way=none;k.there=false;k.stuck=0;
    if(code===HIDE){k.to.x=x;k.to.z=z}
    else if(gap(k,{x,z})>.35){if(gap(k,{x,z})>6){k.x=x;k.z=z}k.drift={x:x-k.x,z:z-k.z}}
    if(code===JUMP||code===BOO){k.bother=min(6,k.bother+1);k.had=core.time+(k.i===2?9:0);if(k.i===1&&winter&&core.fort.k>.3){core.fort.k=max(.05,core.fort.k-.34);core.fort.shake=1;cue(k,'crash',{x:fort.x,z:fort.z})}}
    if(code===PEACE)k.bother=0;
    if(code===BOO||code===JUMP)for(const q of kids)if(q!==k&&gap(q,k)<7&&quiet(q))q.glee=2.6;
    if(who&&body(who)&&t<.4&&(code===BOO||code===PET||code===LICK||code===FIVE||code===PEACE))part(who,code,k);
    if(code===DOWN)k.puff=0
  }
  function act(k,code,who='',arg=0,x=k.x,z=k.z){
    const n=k.n+1;set(k,code,who,arg,n,x,z);tell(ACT,k.i,code+16*arg,heroes.indexOf(who)+1,n,x,z,0)
  }

  // ---- On their feet
  function face(k,x,z,dt,q=8){if(hypot(x-k.x,z-k.z)>.05)k.heading+=turn(k.heading,atan2(x-k.x,z-k.z))*ease(dt,q)}
  function halt(k,dt){k.speed*=1-ease(dt,11);if(k.speed<.02)k.speed=0;if(k.speed>.1)nav.move(k,sin(k.heading)*k.speed*dt,cos(k.heading)*k.speed*dt,.2)}
  // True as soon as he is there.
  function go(k,x,z,speed,dt,close=.16){
    const l=hypot(x-k.x,z-k.z);if(l<close){halt(k,dt);k.way=none;return true}
    if(!k.way.length||hypot(k.wayTo.x-x,k.wayTo.z-z)>.6||k.stuck>.8){
      if(core.time-k.wayAt>(k.stuck>.8?.9:.35)||!k.way.length&&core.time-k.wayAt>.2){k.wayAt=core.time;k.stuck=0;k.wayTo.x=x;k.wayTo.z=z;k.way=nav.path(k,[{x,z}],walk.games&&walk.games.lumps?walk.games.lumps().filter(q=>q!==wall):none)}
      if(!k.way.length){halt(k,dt);return l<1}
    }
    let q=k.way[0];while(k.way.length>1&&gap(k,q)<.28){k.way.shift();q=k.way[0]}
    if(k.way.length===1&&gap(k,q)<.1&&l>close){k.way=none;halt(k,dt);return l<.9}
    let dx=q.x-k.x,dz=q.z-k.z;const d=hypot(dx,dz)||1;dx/=d;dz/=d;
    // Round whoever stands there. Only the one who is after him does not make him swerve.
    let slow=1;for(const h of heroes){
      if(!out(h)||tag.on)continue;const a=body(h),ax=a.x-k.x,az=a.z-k.z,f=ax*dx+az*dz,o=ax*dz-az*dx;
      if(f>0&&f<1.5&&abs(o)<.62){const s=o>0?-1:1,w=(1.5-f)*.9;dx+=dz*s*w;dz-=(q.x-k.x)/d*s*w;if(f<.8)slow=.45;if(k===step&&!winter&&core.time-k.belled>3){k.belled=core.time;cue(k,'bell')}}
    }
    const a=atan2(dx,dz),off=turn(k.heading,a);k.heading+=clamp(off*ease(dt,k===step&&quiet(k)&&!winter?6:10),-7*dt,7*dt);
    const want=speed*slow*(l>1||tag.on&&tag.key===FLEE?1:max(.35,l))*clamp(.2+cos(off),.2,1);k.speed+=(want-k.speed)*ease(dt,6);
    const x0=k.x,z0=k.z,m=k.speed*dt;nav.move(k,sin(a)*m,cos(a)*m,.2);
    if(hypot(k.x-x0,k.z-z0)<m*.3)k.stuck+=dt;else k.stuck=max(0,k.stuck-dt);
    return false
  }
  // Nobody walks through a child: he makes room.
  function aside(k,dt){
    for(const h of heroes)if(out(h)){const a=body(h),d=gap(a,k),r=cat(h)?.34:.46;if(d<r&&a.y<.6){const x=d>.02?(k.x-a.x)/d:cos(a.heading),z=d>.02?(k.z-a.z)/d:-sin(a.heading);nav.move(k,x*min(r-d,1.8*dt),z*min(r-d,1.8*dt),.18)}}
    if(!(k===lera&&k.code===LIFE&&k.there)||rounds&&rounds.only()&&!tag.on)unveil(k,dt);
    for(const q of kids)if(q!==k){const d=gap(q,k);if(d<.46){const x=d>.02?(k.x-q.x)/d:1,z=d>.02?(k.z-q.z)/d:0;nav.move(k,x*min(.46-d,.8*dt),z*min(.46-d,.8*dt),.18)}}
    if(lead().fun&&!tag.on)clear(k,dt)
  }
  // Nor does he stand right before the lens: a step to the side, and one sees the hero again. In a round he makes
  // room for all who stand together there, and quickly: nobody wants to see a back when somebody is crowned.
  function unveil(k,dt){
    const c=walk.lens,a=lead(),R=rounds&&rounds.now(),all=R&&R.at>0&&R.in(me())&&R.name!=='kids';if(!c||!isFinite(c.x+c.z))return;
    const x=a.x-c.x,z=a.z-c.z,l=hypot(x,z);if(l<1||l>(all?8.5:7))return;
    const f=((k.x-c.x)*x+(k.z-c.z)*z)/l,o=((k.x-c.x)*z-(k.z-c.z)*x)/l;if(f<-.3||f>l-.35)return;
    // On his way he may pass: pushed back at every step he would stand there for good.
    if(all&&k.speed>.5&&k.stuck<.4)return;
    let r=.16+.44*clamp(f/l,0,1)+.12,lo=-r,hi=r;
    if(all){
      // As the lens sees them: near to it the gap may be narrower.
      const u=clamp(f/l,0,1);lo=hi=0;for(const h of R.players())if(out(h)&&gap(body(h),a)<3.2){const b=body(h),q=((b.x-c.x)*z-(b.z-c.z)*x)/l*u;lo=min(lo,q);hi=max(hi,q)}
      lo-=.62;hi+=.62
    }
    if(o<lo||o>hi)return;
    const to=o-lo<hi-o?lo-.03:hi+.03,s=clamp(to-o,-(all?5:1.9)*dt,(all?5:1.9)*dt);nav.move(k,z/l*s,-x/l*s,.18)
  }
  // In a film of a game the lens is near and there are two or three in the picture. Nobody stands before any of
  // them then: he goes to that side to which it is not so far, and looks on from there.
  function clear(k,dt){
    const c=walk.lens,a=lead();if(!c||!isFinite(c.x+c.z)||k.speed>1.2)return;const x=a.x-c.x,z=a.z-c.z,l=hypot(x,z);if(l<1||l>6)return;
    const f=((k.x-c.x)*x+(k.z-c.z)*z)/l,o=((k.x-c.x)*z-(k.z-c.z)*x)/l;if(f<-.3||f>l-.2)return;
    let lo=0,hi=0;const u=clamp(f/l,.15,1);for(const h of heroes)if(h!==me()&&out(h)&&gap(body(h),a)<1.9){const b=body(h),q=((b.x-c.x)*z-(b.z-c.z)*x)/l*u;lo=min(lo,q);hi=max(hi,q)}
    lo-=.30+.35*u;hi+=.30+.35*u;if(o<=lo||o>=hi)return;
    const s=clamp((o-lo<hi-o?lo-.03:hi+.03)-o,-2.8*dt,2.8*dt);nav.move(k,z/l*s,-x/l*s,.18)
  }
  // A small hop of his own, it ends where it began.
  function hops(k,dt,on,gapFor=.12){if(k.hop<0){if(on)k.hop=0}else{k.hop+=dt;if(k.hop>.36+gapFor)k.hop=on?0:-1}k.y=floorY+(k.hop>=0&&k.hop<.36?.13*sin(PI*k.hop/.36):0)}

  // ---- Their own life
  // Whoever hides must not be found because a child stands beside him and looks.
  const shy=h=>!!walk.games&&walk.games.nameless(body(h));
  function nearestHero(k,far,only){let b='',d=far;for(const h of heroes)if(out(h)&&(!only||only(h))&&!shy(h)){const l=gap(body(h),k);if(l<d){d=l;b=h}}return b}
  function life(k,dt){
    const boss=leads();k.glee=max(0,k.glee-dt);k.y=floorY;
    // Somebody comes from the front: he looks at him.
    const h=nearestHero(k,4.5);k.look=h&&abs(turn(k.heading,atan2(body(h).x-k.x,body(h).z-k.z)))<1.5?body(h):null;
    if(k===step){
      const q=loop[k.arg%4],o=core.ride;
      if(!o.on){if(go(k,o.x,o.z,1.7,dt,.4)||k.stuck>2){o.on=true;k.way=none}return}
      if(k.rest>0){k.rest-=dt;halt(k,dt);if(k.look&&k.rest>1)face(k,k.look.x,k.look.z,dt,3);if(k.rest<=0&&boss)act(k,LIFE,'',(k.arg+1)%4);else if(k.rest<=0)k.rest=.5;return}
      if(k.glee>1){halt(k,dt);return}
      if(go(k,q.x,q.z,winter?1.25:2.15,dt,.3))k.rest=k.arg%2?4.5:1.6
    }else if(k===lera){
      const q=winter?fort.at:spots[k.arg%4],h=winter?0:q.h;
      if(!k.there){k.there=go(k,q.x,q.z,1.5,dt,.14);return}
      halt(k,dt);k.heading+=turn(k.heading,h)*ease(dt,5);
      if(winter){core.fort.k=min(1,core.fort.k+dt/buildFor);k.work=core.fort.k;return}
      k.work=min(1.25,k.work+dt/drawFor);if(k.work>=1&&k.rest===0){k.rest=5;cue(k,'done')}
      if(k.rest>0){k.rest=max(.01,k.rest-dt);hops(k,dt,k.rest>2.4);if(k.rest<=.02&&boss)act(k,LIFE,'',(k.arg+1)%4)}
    }else{
      // After whoever is nearest and played by somebody, else he helps Лера.
      if(k.pal&&(!out(k.pal)||shy(k.pal)||gap(body(k.pal),k)>9||!live(k.pal)))k.pal='';
      const near_=nearestHero(k,k.pal?gap(body(k.pal),k)-1.5:6.5,live);if(near_)k.pal=near_;
      const a=k.pal?body(k.pal):lera;let x,z;
      if(k.pal){
        // Beside him and a little ahead, on the side where he is already: there one sees him.
        const l=gap(a,k),s=sin(a.heading)*(k.z-a.z)-cos(a.heading)*(k.x-a.x)>0?-1:1,w=a.heading+s*.95;x=a.x+sin(w)*1.5;z=a.z+cos(w)*1.5;
        if(!nav.valid(x,z,.25)){x=a.x+(k.x-a.x)/(l||1)*1.45;z=a.z+(k.z-a.z)/(l||1)*1.45}
        const d=hypot(x-k.x,z-k.z);
        // He looks up at him, and after a while there is something in the grass: now one could creep up.
        if(a.pace<.5&&(l<2.3&&l>.8&&d<1.5||d<.4)){halt(k,dt);k.idle=(k.idle||0)+dt;if(k.idle%11<6)face(k,a.x,a.z,dt,5);else face(k,2*k.x-a.x,2*k.z-a.z,dt,4);return}
        if(a.pace>.5)k.idle=0
      }
      else{x=lera.x+cos(lera.heading)*.95;z=lera.z-sin(lera.heading)*.95+.2;if(hypot(x-k.x,z-k.z)<.5||k.there&&hypot(x-k.x,z-k.z)<1.4){k.there=true;halt(k,dt);face(k,lera.x+sin(lera.heading)*.5,lera.z+cos(lera.heading)*.5,dt,5);return}k.there=false}
      go(k,x,z,k.pal?min(2.75,1+a.pace*.8):1.15,dt,.3)
    }
  }
  // Behind which bush: on the side away from the noise, not past it.
  let shrubs=null;
  function cover(k,from){
    shrubs=shrubs||nav.rounds.filter(c=>c.h>.6&&c.h<1.45&&c.r>.4);
    const list=[];for(const b of shrubs){const d=gap(b,k),f=gap(b,from);if(d>16||f<3)continue;const r=b.r+.36,x=b.x+(b.x-from.x)/f*r,z=b.z+(b.z-from.z)/f*r;if(nav.valid(x,z,.24))list.push({x,z,cost:d-.4*min(10,f)})}
    list.sort((a,b)=>a.cost-b.cost);for(const q of list.slice(0,3))if(nav.path(k,[q]).length)return q;return null
  }

  // ---- What they notice. Only the first player decides, for everybody; what a finger does is in tap().
  function notice(dt){
    const boss=leads()&&!tag.on;
    for(const h of heroes){
      const a=out(h)?body(h):null,w=was[h];if(!a)continue;
      const bark=h==='dog'&&a.bark>.3,meow=cat(h)&&a.meow>.3,air=!!a.air,wave=h==='girl'&&(a.wave>.5||a.cheer>.9);
      const b=bark&&!w.bark,m=meow&&!w.meow,j=air&&!w.air,v=wave&&!w.wave;w.bark=bark;w.meow=meow;w.air=air;w.wave=wave;
      if(!boss)continue;
      if(b)for(const k of kids){
        const d=gap(k,a);if(d>(k===tiny?near*.6:near))continue;
        if(k.code===HIDE){k.t=min(k.t,1);continue}
        if(quiet(k)||k.code===COPY||k.code===AHA||(k.code===JUMP||k.code===BOO)&&k.t>1.3){const q=k.bother>=2.9?cover(k,a):null;if(q)act(k,HIDE,h,0,q.x,q.z);else act(k,JUMP,h)}
      }
      // The small one says it all over again.
      const say=b?GAV:m?MEW:j?HOP:v?WAVE:0;
      if(say&&quiet(tiny)&&tiny.t>.5&&gap(tiny,a)<6.5)act(tiny,COPY,h,say)
    }
    lookedAt-=dt;if(!boss||lookedAt>0)return;lookedAt=1.4;
    // Somebody swings or rides: that is worth a clap.
    for(const h of heroes)if(out(h)){
      const a=body(h),f=a.fun;if(!(a.perch||f&&f.k>.5&&(f.dangle>.4||f.whee>.3||f.hip>.5)||a.y>1.2))continue;
      for(const k of kids)if(k!==lera&&k.code===LIFE&&core.time-(k.clapped||-99)>32&&gap(a,k)<8.5){k.clapped=core.time;act(k,LOOK,h);return}
    }
  }
  // My own steps: whoever runs up from behind is heard, whoever creeps or stops now and then is not.
  function listen(dt){
    const h=me(),a=lead();
    for(const k of kids){
      const d=gap(k,a),ahead=abs(turn(k.heading,atan2(a.x-k.x,a.z-k.z)))<1.15;
      k.seen=ahead&&d<4.2?1:max(0,k.seen-dt*1.2);
      if(d>5||!quiet(k)||tag.on||!out(h)){k.noise=max(0,k.noise-dt*.6);continue}
      if(a.pace>1.55&&!a.air)k.noise=min(1.4,k.noise+dt*(d<2.4?1.3:.72)*(k===lera&&k.there?.85:1)*(k===step&&k.speed>1?0:1));else k.noise=max(0,k.noise-dt*.4);
      if(k.noise>=noisy&&!ahead&&d<2.6&&d>.9&&core.time-k.ahaAt>16&&(k!==tiny||k.pal!==h||k.idle%11>6)){k.ahaAt=core.time;act(k,AHA,h)}
    }
  }
  const unseen=k=>quiet(k)&&!k.seen&&k.noise<noisy&&k.glee<=0&&core.time-k.ahaAt>4;

  // ---- The films run out
  function run(k,dt){
    k.t+=dt;k.since+=dt;k.bother=max(0,k.bother-dt*.09);k.puff=max(0,k.puff-dt);k.quick=max(0,k.quick-dt);k.win=max(0,k.win-dt);
    if(k.drift){const e=ease(dt,5);nav.move(k,k.drift.x*e,k.drift.z*e,.18);k.drift.x*=1-e;k.drift.z*=1-e;if(hypot(k.drift.x,k.drift.z)<.04)k.drift=null}
    const a=k.who&&body(k.who)&&out(k.who)?body(k.who):null,c=k.code;k.look=a;
    if(c===LIFE){life(k,dt);aside(k,dt);return}
    if(c===TAG||c===DOWN){if(!tag.on){set(k,LIFE,'',k===lera||k===step?k.arg:0,k.n,k.x,k.z)}else game(k,dt);aside(k,dt);return}
    if(c===HIDE){
      if(!k.there){k.there=go(k,k.to.x,k.to.z,2.7,dt,.2)||k.t>9;k.t=min(k.t,9.5)}else{halt(k,dt);if(a)face(k,a.x,a.z,dt,5)}
      if(leads()&&k.there&&k.bother<1.6&&k.t>14)act(k,LIFE,'',k.life||0);
      return
    }
    if(c===CALL){if(a){const w=k.i*2.1+.6,x=a.x+sin(a.heading+w-2.1)*1.9,z=a.z+cos(a.heading+w-2.1)*1.9;if(gap(k,a)<2.4||go(k,x,z,3.7,dt,.4)){halt(k,dt);face(k,a.x,a.z,dt);hops(k,dt,true)}else k.y=floorY}if(k.t>22)set(k,LIFE,'',k.life||0,k.n,k.x,k.z);return}
    halt(k,dt);
    if(c===JUMP||c===BOO){k.y=floorY+(k.t<.5?(c===BOO?.36:.27)*sin(PI*k.t/.5):0);if(a&&k.t>.12)face(k,a.x,a.z,dt,c===BOO?9:7)}
    else if(c===LOOK){if(a)face(k,a.x,a.z,dt,5);hops(k,dt,k.t>.6&&k.t<4.4,.25)}
    else if(c===COPY&&k.arg===HOP){k.y=floorY+(k.t>.35&&k.t<.75?.17*sin(PI*(k.t-.35)/.4):0);if(a)face(k,a.x,a.z,dt,4)}
    else{k.y=floorY;if(a)face(k,a.x,a.z,dt,8)}
    aside(k,dt);
    if(k.t<lasts[c])return;
    // Too much noise: off behind a bush. He says so for everybody, the others wait for his word.
    if((c===JUMP||c===BOO)&&k.bother>=3.4&&leads()&&a){const q=cover(k,a);if(q){act(k,HIDE,k.who,0,q.x,q.z);return}}
    if(c===PET||c===LICK||c===FIVE||c===PEACE)k.fond=core.time;
    if(leads())act(k,LIFE,'',k.life||0);else set(k,LIFE,'',k.life||0,k.n,k.x,k.z)
  }
  const marks={[JUMP]:[[.02,'oy'],[.5,'land'],[1.15,'laugh']],[BOO]:[[.02,'shriek'],[.5,'land'],[1.1,'laugh'],[2.2,'laugh']],[PET]:[[.5,'purr'],[1.4,'heart'],[2.2,'laugh']],[LICK]:[[.3,'slurp'],[.8,'laugh'],[1.5,'heart']],[FIVE]:[[.62,'five'],[.95,'laugh']],
    [HIDE]:[[.05,'eek']],[PEACE]:[[.4,'heart'],[1,'laugh'],[1.6,'heart']],[LOOK]:[[.5,'hooray'],[2.6,'hooray']],[COPY]:[[.5,'copy'],[1.05,'laugh']],[AHA]:[[.12,'aha'],[.9,'laugh']],[SPLAT]:[]};
  function cues(k,t0){const l=marks[k.code];if(l&&t0<=k.t)for(const [at,what] of l)if(at>t0&&at<=k.t)cue(k,what,{arg:k.arg,who:k.who})}

  // ---- Tag. First all three are caught, whoever touches one: he sits down and laughs. Then they
  // come after us, and tickle. In the air nobody is touched.
  const players=()=>tag.R?tag.R.players().filter(out):[];
  const boss=()=>!!tag.R&&tag.R.boss();
  function chaser(k){let b=null,d=99;for(const h of players()){const l=gap(body(h),k);if(l<d){d=l;b=body(h)}}return b}
  function decide(){
    const l=[],goals=[];
    for(const k of kids){
      let x=k.x,z=k.z;const a=k.code===TAG?chaser(k):null;
      if(a){
        const d=gap(a,k);
        if(d<6.2){
          let best=-99;const aw=atan2(k.x-a.x,k.z-a.z);
          for(let i=0;i<13;i++){
            const w=aw+(i%2?1:-1)*ceil2(i)*.42,r=i<9?3.6:2.4,q={x:k.x+sin(w)*r,z:k.z+cos(w)*r};if(!nav.valid(q.x,q.z,.32)||!nav.clear(k,q))continue;
            let s=99;for(const h of players()){const b=body(h),m={x:(k.x+q.x)/2,z:(k.z+q.z)/2};s=min(s,gap(b,q)+.7*gap(b,m))}
            s-=max(0,gap(q,tag.c)-9)*1.6;for(const g of goals)s-=max(0,1.6-gap(g,q));s-=abs(turn(k.heading,w))*.18;s+=random()*.5;
            if(s>best){best=s;x=q.x;z=q.z}
          }
        }else if(gap(k,tag.c)>8){x=k.x+(tag.c.x-k.x)*.4;z=k.z+(tag.c.z-k.z)*.4}
      }
      goals.push({x,z});k.to.x=x;k.to.z=z;l.push(r2(x),r2(z))
    }
    tell(GOALS,...l)
  }
  const ceil2=i=>floor((i+1)/2);
  function game(k,dt){
    k.y=floorY;
    if(k.code===DOWN){halt(k,dt);const a=chaser(k);k.look=a;if(tag.key!==CATCH)k.code=TAG;return}
    const a=chaser(k);k.look=a;if(!a){halt(k,dt);return}
    // Lili gallops: before and behind her they are quicker as well.
    const d=gap(k,a),swift=clamp(a.pace/2.45,1,1.42);
    if(tag.key===CATCH){
      // «Меня нет!»: with his hands before his eyes nobody can see him.
      if(k===tiny&&(k.shy>0||d<1.9&&k.t>1.5)){k.shy=k.shy>0?max(0,k.shy-dt):2.6;halt(k,dt);if(k.shy>.4||d<1.5){k.shy=max(k.shy,.4);k.y=floorY;return}k.shy=0;k.t=0}
      if(k.puff>0){halt(k,dt);return}
      const run_=gap(k,k.to)>.3;
      if(!run_){halt(k,dt);face(k,a.x,a.z,dt);hops(k,dt,d>2.6);k.wind=min(1,k.wind+dt*.3);if(d<3&&boss())tag.beat=min(tag.beat,.2);return}
      const fast=d<4;k.wind=clamp(k.wind-dt*(fast?.21:-.2),0,1);if(k.wind<=0){k.puff=1.15;k.wind=.7;cue(k,'puff')}
      go(k,k.to.x,k.to.z,(fast?burst[k.i]:pace[k.i])*(1+.05*tag.level)*min(1.24,swift),dt,.25)
    }else if(tag.key===FLEE){
      if(k.puff>0||k.win>0){if(k.win>.9&&d<1.5)go(k,2*k.x-a.x,2*k.z-a.z,1.9,dt);else{halt(k,dt);face(k,a.x,a.z,dt)}hops(k,dt,k.win>0&&k.win<.9);return}
      if(k.quick<=0&&d<4&&k.wind>=1){k.quick=1.25;k.wind=0;cue(k,'eek')}k.wind=min(1,k.wind+dt*.27);
      // They do not all come from the same side.
      const side=(k.i-1)*.9*clamp((d-1.2)/3,0,1),l=d||1;
      go(k,a.x+(a.z-k.z)/l*side,a.z-(a.x-k.x)/l*side,(k.quick>0?burst[k.i]:pace[k.i]*.93)*swift,dt,.12)
    }else{
      // Before and after: in a row before us.
      const c=lead();
      if(tag.key==='bow'){
        // For the last picture they come to his sides and all look the same way, into the lens: see feast().
        const w=c.heading+[-1.5,2.7,1.5][k.i],x=c.x+sin(w)*.95,z=c.z+cos(w)*.95;
        if(!nav.valid(x,z,.2)||k.stuck>.6||go(k,x,z,3,dt,.22)){halt(k,dt);face(k,k.x+sin(c.heading)*3,k.z+cos(c.heading)*3,dt);hops(k,dt,true)}else k.y=floorY
      }
      else{halt(k,dt);face(k,a.x,a.z,dt);hops(k,dt,true)}
    }
  }
  function caught(k,h,x,z){
    if(tag.by[k.i]||k.code!==TAG)return;
    tag.by[k.i]=heroes.indexOf(h)+1;set(k,DOWN,h,0,k.n+1,x,z);cue(k,'caught',{n:tag.by.filter(Boolean).length,mine:h===me()});
    if(boss())pass()
  }
  const packed=()=>tag.by[0]+5*tag.by[1]+25*tag.by[2];
  function pass(){tag.R.share(packed());if(tag.by.every(Boolean)){tag.full=1.4;tag.spare=tag.R.left}}
  function tickled(k,h){
    tag.hits[h]=(tag.hits[h]||0)+1;k.win=1.5;k.puff=0;part(h,TICKLE+90,k);cue(k,'tickle',{who:h,mine:h===me()})
  }
  function chase(dt){
    const R=tag.R,h=me(),a=lead();tag.safe-=dt;tag.rest-=dt;tag.grab=max(0,tag.grab-dt);
    if(R.in(h)&&out(h))for(const k of kids){
      const d=gap(k,a);
      if(tag.key===CATCH&&k.code===TAG&&!tag.by[k.i]&&core.time>k.safe&&d<(tag.grab>0?1.12:.66)){tell(TOUCH,k.i,r2(k.x),r2(k.z));caught(k,h,k.x,k.z);break}
      if(tag.key===FLEE&&tag.safe<=0&&!a.air&&d<.62&&k.win<=0&&k.puff<=0&&k.t>.6){tag.safe=2.8;tell(TICKLE,k.i);tickled(k,h);break}
    }
    if(tag.key===FLEE)tag.flee+=dt;
    if(!R.boss())return;
    if(tag.key===CATCH){
      tag.beat-=dt;if(tag.beat<=0){tag.beat=company()?1.2:.62;decide()}
      if(tag.full>0){tag.full-=dt;if(tag.full<=0)R.next()}
    }
  }
  const roundCard={title:'Салки',icon:'kids-tag',words:'Догони ребят, потом убегай!',phases,min:1,max:4,late:true,pranks:false,
    ok:()=>!walk.over&&!(walk.car&&walk.car.riding()),
    // They come running from wherever they are. Those from far away have been round the corner all the time.
    call(){const h=me(),a=lead();for(const k of kids){let x=k.x,z=k.z;if(gap(k,a)>13){const w=nav.path(a,[k]);let l=9,p=a;for(const q of w){const d=gap(p,q);if(d>=l){x=p.x+(q.x-p.x)*l/d;z=p.z+(q.z-p.z)*l/d;l=0;break}l-=d;p=q}if(l>0){x=p.x;z=p.z}k.x=x;k.z=z}k.safe=0;act(k,CALL,h,0,x,z)}},
    begin(r){Object.assign(tag,{on:true,R:r,by:[0,0,0],hits:{},safe:0,beat:0,full:0,flee:0,grab:0,rest:0,spare:0});const a=body(r.host)||lead();tag.c.x=a.x;tag.c.z=a.z;for(const k of kids){k.code=TAG;k.who='';k.t=0;k.wind=1;k.puff=k.shy=k.quick=k.win=0;k.way=none;k.to.x=k.x;k.to.z=k.z;k.safe=core.time+1.2;k.quick=0;k.drift=null}},
    phase(r,key){tag.key=key;tag.R=r;tag.beat=0;tag.full=0;tag.safe=1;for(const k of kids){k.way=none;k.t=0;k.shy=0;k.puff=0;if(key!==CATCH&&k.code===DOWN)k.code=TAG;if(key==='bow'||key==='swap')k.wind=1}if(r.in(me())){if(key==='bow')feast(4.4);emit('phase',{key,x:lead().x,z:lead().z})}},
    tick(r,dt){tag.R=r;chase(dt)},
    extra(r){const n=r.extra,l=[n%5,floor(n/5)%5,floor(n/25)%5];l.forEach((q,i)=>{if(q&&!tag.by[i]){if(tag.key===CATCH)caught(kids[i],heroes[q-1]||'',kids[i].x,kids[i].z);else tag.by[i]=q}})},
    end(r){
      // Alone it goes by how well he runs: a little faster next time, or a little slower. Nobody is told.
      if(tag.on&&!company()&&tag.flee>1)tag.level=clamp(tag.level+(tag.by.every(Boolean)&&tag.spare>8?1:tag.by.filter(Boolean).length<2?-1.5:0),-4,4);
      tag.on=false;tag.key='';tag.R=null;for(const k of kids)if(k.code===TAG||k.code===DOWN||k.code===CALL)set(k,LIFE,'',k.life||0,k.n+1,k.x,k.z);for(const k of kids){k.bother=0;k.fond=-99;k.glee=2}},
    label:()=>tag.key===CATCH?'Поймай ребят! '+tag.by.filter(Boolean).length+' из 3':tag.key===FLEE?'Убегай! Можно прыгать':tag.key==='swap'?'Теперь водят они!':'Ура!',
    awards:r=>r.players().map(h=>{
      const n=tag.by.filter(q=>q===heroes.indexOf(h)+1).length,t=tag.hits[h]||0,free=!t&&tag.flee>18;
      return {hero:h,title:n===3?'Молния!':free?'Неуловимый!':n?'Догонялкин!':'Хохотун!',icon:n===3?'kids-tag':free?'kids-free':'kids-laugh',medal:n===3?'kids-tag':free?'kids-free':undefined}
    })};

  // ---- The heroes in it: their part of a film, on every screen.
  function acts(dt){
    for(const h in core.films){
      const f=core.films[h];if(!f)continue;const a=body(h);f.t+=dt;
      const T=f.code===BOO?1.25:f.code===TICKLE+90?1.2:f.code===FIVE?1.5:2.3;
      // Whoever wants to go on goes on.
      if(!a||f.t>T||f.t>.7&&a.pace>.9&&f.code!==TICKLE+90||a.air&&f.t>.5){bare(h);continue}
      // My own hero has it as a quiet pose of the walk, for a friend's this is the only one who knows.
      const own=!(walk.away&&walk.away(a));if(!f.pose)f.pose=Object.assign({},plain,{k:0});
      if(!own&&a.fun&&a.fun!==f.pose||own&&walk.busy&&walk.busy()){bare(h);continue}
      heroPose(f.pose,h,f.code,f.t,T,a,f.k);if(own&&walk.mime)walk.mime(a,f.pose);else a.fun=f.pose;
      if(own&&a.pace<.5&&f.code!==TICKLE+90)a.heading+=turn(a.heading,atan2(f.k.x-a.x,f.k.z-a.z))*ease(dt,9)
    }
  }

  // ---- The button
  const greet=k=>act(k,cat(me())?PET:me()==='dog'?LICK:FIVE,me());
  function boo(k){
    act(k,BOO,me());emit('mine',{i:k.i});k.noise=0;watch(k,2.4);
    if(!booed[k.i]){booed[k.i]=true;const n=booed.filter(Boolean).length;emit('booed',{n,x:k.x,z:k.z});if(n===3)emit('medal',{id:'kids-boo'})}
  }
  const hello={girl:'Дай пять!',dog:'Лизнуть!',cat:'Потереться',red:'Потереться'};
  const offers_=[],mk=(id,label,icon,tap)=>({id,label,icon,at:null,range:1.9,bias:-1,tap:()=>tap(kids[pick.i])}),pick={i:0};
  const oBoo=mk('kids-boo','Бу!','kids-boo',boo),oHi=mk('kids-hi','','kids-five',k=>{greet(k);watch(k,2)}),oPeace=mk('kids-peace','Мириться!','kids-heart',k=>{act(k,PEACE,me());watch(k,2.4)}),oTag=mk('kids-tag','Салки!','kids-tag',()=>rounds&&rounds.start('kids'));
  oBoo.bias=-2.3;oBoo.range=1.95;oBoo.hop=1;oBoo.soon=true;oPeace.range=2.4;oPeace.bias=-2;oPeace.hop=1;oTag.range=2.6;oTag.hop=1;oTag.bias=-1.4;
  const oGrab={id:'kids-grab',label:'Хватай!',icon:'kids-grab',at:null,range:3,bias:-50,hop:3,soon:true,tap(){tag.grab=.34;tag.rest=1.3;const a=lead();part(me(),TICKLE+91,kids[pick.i]);emit('grab',{x:a.x,z:a.z})}};
  const oScare={id:'kids-scare',label:'Бу!',icon:'kids-boo',at:null,range:3,bias:-50,hop:1,soon:true,tap(){const k=kids[pick.i];tag.rest=4.5;tell(SCARE,k.i);scare(k,me())}};
  function scare(k,h){k.puff=1.7;k.quick=0;k.t=0;part(h,BOO,k);cue(k,'shriek');k.scared=core.time}
  function nearest(a,ok,far=3){let b=null,d=far;for(const k of kids)if(ok(k)){const l=gap(a,k);if(l<d){d=l;b=k}}return b}
  function offers(a){
    offers_.length=0;const h=me();if(!out(h)||a!==lead())return none;
    if(tag.on){
      if(!tag.R||!tag.R.in(h)||tag.rest>0)return none;
      const k=nearest(a,q=>q.code===TAG&&!(tag.key===FLEE&&(q.puff>0||q.win>0)),2.8);if(!k)return none;
      const o=tag.key===CATCH?oGrab:tag.key===FLEE?oScare:null;if(!o)return none;pick.i=k.i;o.at=k;offers_.push(o);return offers_
    }
    // The door is the door: there the button takes one home.
    if(gap(a,porch)<2.7)return none;
    // Nor in the middle of basketball or on the swing: there the button belongs to the ball.
    if(walk.games&&walk.games.still&&walk.games.still())return none;
    const hid=nearest(a,q=>q.code===HIDE&&q.there,2.4),k=hid||nearest(a,quiet,2.6);if(!k)return none;
    pick.i=k.i;let o;
    if(hid)o=oPeace;
    else if(unseen(k)&&gap(a,k)<1.95)o=oBoo;
    else if(core.time-k.fond<16&&rounds&&!rounds.why('kids'))o=oTag;
    else{o=oHi;o.label=hello[h];o.icon=h==='girl'?'kids-five':h==='dog'?'kids-lick':'kids-rub'}
    // A cat sees pigeons everywhere: whoever stands right beside him comes first. The small one is always
    // about: he must not take the button from the errands.
    if(o.base===undefined)o.base=o.bias;o.bias=o.base-(cat(h)&&k!==tiny&&gap(a,k)<1.7?1.9:0)+(k===tiny&&o!==oPeace?2.2:0);
    o.at=k;offers_.push(o);return offers_
  }
  // A close look from the side, only for whoever did it.
  function watch(k,seconds){
    const a=lead(),w=atan2(k.x-a.x,k.z-a.z),x=(a.x+k.x)/2,z=(a.z+k.z)/2,yaw=[PI-w+1.32,PI-w-1.32].sort((p,q)=>room(q)-room(p))[0];
    function room(y){return nav.cameraSpace?nav.cameraSpace({x,z},-sin(y),cos(y),3,1.2):3}
    if(room(yaw)<1.7){lens=null;return}
    lensFor=seconds;lens={id:'kids'+(++film),film:'kids'+film,x,z,yaw,far:2.5,y:.62,high:1.15,free:false,soft:true}
  }
  // The end of the round: they all hop round him, so the lens comes to the front, where there is room.
  function feast(seconds){
    const a=lead();let best=0,most=-9;
    for(const o of [.35,-.35,0,.8,-.8,1.3,-1.3,2,-2]){const y=-a.heading+o,n=(nav.cameraSpace?min(3.2,nav.cameraSpace({x:a.x,z:a.z},-sin(y),cos(y),3.4,1.2)):3)-.35*abs(o);if(n>most){most=n;best=y}}
    if(most<1.5)return;lensFor=seconds;lens={id:'kids'+(++film),film:'kids'+film,x:a.x,z:a.z,yaw:best,far:3.1,y:.66,high:1.2,free:false,soft:true}
  }
  const things_=kids.map(k=>({x:0,y:.7,z:0,r:46,tap(){
    const a=lead(),meet=()=>{const o=offers(a)[0];if(o&&gap(a,k)<o.range+.3&&o!==oTag)o.tap();else if(quiet(k))greet(k)};
    if(gap(a,k)<1.7)meet();else walk.send({x:k.x+(a.x-k.x)/gap(a,k)*1.1,z:k.z+(a.z-k.z)/gap(a,k)*1.1},()=>{if(gap(a,k)<2.6&&k.code!==CALL&&!tag.on)meet()})
  }}));
  function things(){
    if(tag.on||!out(me())||walk.busy&&walk.busy())return none;const a=lead(),l=[];
    for(const k of kids)if((quiet(k)||k.code===HIDE)&&gap(a,k)<13){const q=things_[k.i];q.x=k.x;q.z=k.z;l.push(q)}return l
  }
  const porch=home.side==='x'?{x:home.x+.75,z:home.z}:{x:home.x,z:home.z-.75},wall={x:fort.x,z:fort.z,r:fort.r},walls=[wall];

  // ---- The others
  function hear(from,op,i,...v){
    const k=kids[i];
    if(op===ACT||op===STATE){
      if(!started)begin();const [q,h,n,x,z,t=0]=v,code=q%16,arg=floor(q/16);if(!k||!(code<lasts.length)||!isFinite(x+z+n))return;
      if(tag.on||code===TAG||code===DOWN)return;
      if(op===STATE&&n<k.n&&k.since<4)return;
      if(op===ACT&&n<k.n)return;
      // Two have said something at the same moment: what a player did counts more than what the child would have done.
      const dull=q=>q===LIFE||q===LOOK||q===COPY,same=code===k.code&&(arg===k.arg||code!==LIFE);
      if(n===k.n&&!same&&(op===ACT?!dull(k.code)||dull(code)&&heroes.indexOf(from)>heroes.indexOf(me()):k.since<1.5))return;
      if(n===k.n&&same){if(code!==HIDE){const d=gap(k,{x,z});if(d>6){k.x=x;k.z=z}else if(d>.7)k.drift={x:x-k.x,z:z-k.z}}return}
      // A film that is long over here must not begin again.
      if(op===STATE&&lasts[code]&&t>lasts[code])return;
      if(code===LIFE)k.life=arg;
      set(k,code,heroes[h-1]||'',arg,n,x,z,t);return
    }
    if(op===GOALS){if(tag.on&&!boss()){const l=[i].concat(v);kids.forEach((k,j)=>{if(isFinite(l[2*j]+l[2*j+1])){k.to.x=l[2*j];k.to.z=l[2*j+1];if(gap(k,k.to)>7&&k.code===TAG){k.x=k.to.x;k.z=k.to.z}}})}return}
    if(!k||!tag.on)return;
    if(op===TOUCH)caught(k,from,v[0],v[1]);else if(op===TICKLE)tickled(k,from);else if(op===SCARE)scare(k,from)
  }
  function report(dt){
    said-=dt;if(said>0||!leads()||tag.on||!company())return;said=3;turnOf=(turnOf+1)%3;
    const k=kids[turnOf],q=k.code===HIDE?k.to:k;tell(STATE,k.i,k.code+16*k.arg,heroes.indexOf(k.who)+1,k.n,r2(q.x),r2(q.z),r2(min(99,k.t)))
  }
  // Nobody anywhere near and nothing between them and anybody: then they live on in every second step, with the time of both.
  let owed=0,odd=0,lonely=false,lookAt=0;
  const remote=()=>!heroes.some(h=>core.films[h])&&!kids.some(k=>k.code!==LIFE||heroes.some(h=>{const b=out(h)&&body(h);return !!b&&gap(b,k)<10}));
  function tick(dt){
    if((lookAt-=dt)<=0){lookAt=.4;lonely=!tag.on&&!lens&&remote()}
    owed+=dt;if(lonely&&!tag.on&&!kids.some(k=>k.code!==LIFE)&&++odd%2)return;dt=owed;owed=0;
    // Nobody plays after all.
    if(rounds&&!tag.on&&tiny.code===CALL&&tiny.t>1.5&&!(rounds.now()&&rounds.now().name==='kids'))for(const k of kids)if(k.code===CALL)set(k,LIFE,'',k.life||0,k.n,k.x,k.z);
    if(!started)begin();core.time+=dt;core.fort.shake=max(0,core.fort.shake-dt*1.4);
    for(const k of kids)if(k.code===LIFE)k.life=k.arg;
    notice(dt);listen(dt);
    for(const k of kids){const t0=k.since===0?-1:k.t,c=k.code;run(k,dt);if(k.code===c)cues(k,t0)}
    acts(dt);report(dt);if(lens){lensFor-=dt;if(lensFor<=0||lensFor<1.4&&lead().pace>1)lens=null}
  }
  // The pose of the film before goes first: a friend would keep it for good, nobody else knows of it.
  function part(h,code,k){if(core.films[h])bare(h);core.films[h]={code,t:0,k}}
  function bare(h){const f=core.films[h],a=body(h);core.films[h]=null;if(!f||!a)return;if(a.fun===f.pose)a.fun=null;if(walk.mime&&f.pose)walk.mime(a,null)}
  function release(){for(const h in core.films)if(core.films[h])bare(h);lens=null;tag.grab=0}
  return {core,kids,names,round:roundCard,offers,tick,hear,things,release,cover,act,
    // Whoever runs after them has no strap on: it would only trip up everybody.
    loose:()=>tag.on,passing:true,lumps:()=>winter&&core.fort.k>.12?walls:none,view:()=>lens,
    greet(){said=0},busy:()=>false}
}
