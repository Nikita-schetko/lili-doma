// What the carousel (spin.js) and the training machine (gym.js) have in common: who plays whom, who is
// led by the game on this very screen, how a hero is put onto a thing and how he comes back to the ground.
// No three and no page in here.
import {floorY} from '../layout.js';
import {clamp} from '../../navigation.js';
import {resetJump} from '../../leap.js';
import {fresh} from './swing-films.js';
const {PI,sin,cos,abs,max,floor,hypot}=Math;
export const heroes=['girl','dog','cat','red'],isCat=h=>h==='cat'||h==='red';
export const gap=(a,b)=>hypot(a.x-b.x,a.z-b.z);
// A film of the swings (swing-films.js) runs down its lane along +z. Here it may go any way: from
// (x0,z0) towards `h`.
export function along(o,x0,z0,h){
  const x=o.x,z=o.z,s=sin(h),c=cos(h);o.x=x0+x*c+z*s;o.z=z0-x*s+z*c;o.h+=h;return o
}
// `name` marks everything that this game has put on a body, so that it takes off nothing else.
export function makeStand(name,{walk,nav,season,emit:show,tell:post,taken}){
  const winter=season==='winter',{girl,dog,cat}=walk;
  // What follows from a message of somebody else is only told, and a medal only given, in the next step:
  // until then the yard takes everything for an echo of him.
  let hearing=false,dice=0;const later=[];
  const tell=(...v)=>{if(hearing)later.push(()=>post(...v));else post(...v)},emit=(what,d)=>{if(hearing&&what==='medal')later.push(()=>show(what,d));else show(what,d)};
  const mine=a=>!!a&&!walk.away(a);
  const me=()=>walk.who==='cat'?walk.skin||'cat':walk.who;
  const body=h=>h==='girl'?girl:h==='dog'?dog:h===(walk.skin||'cat')?cat:walk.mate;
  const lead=()=>walk.who==='cat'?cat:walk.who==='dog'?dog:girl;
  const slot=h=>h===(walk.skin||'cat')?walk.tom:walk.mate;
  const there=h=>{if(h==='girl'||h==='dog')return true;const j=slot(h);return !!j&&j.out&&!j.on&&!j.den};
  const live=h=>h===me()||!!walk.crew&&walk.crew.here(h);
  // Led by the game on this very screen: nobody plays him, and nobody else needs him just now.
  const led=h=>{const a=body(h);return !!a&&mine(a)&&a!==lead()&&there(h)&&!taken(a)&&!walk.due(a)&&!a.perch&&!(walk.tom&&walk.tom.arc&&a===cat)};
  const ready=()=>{
    const a=lead();
    return !walk.over&&mine(a)&&!a.perch&&!a.air&&a.y<.3&&!walk.treasure&&there(me())&&!(walk.tom&&walk.tom.arc&&a===cat)&&!(walk.hunt&&walk.hunt.on)&&!(walk.car&&walk.car.riding())&&!(walk.see&&walk.see.riding())
  };
  // Dice of its own: nobody else's walk goes another way because somebody plays here.
  const random=()=>{if(!dice)dice=floor(abs(girl.x*7919.3+dog.z*104729.7+cat.x*1299.7))%2147483646+1;dice=(Math.imul(dice,48271)>>>0)%2147483647||1;return dice/2147483647};
  const heroOf=b=>heroes.find(h=>body(h)===b)||'';
  // On his own feet in a free place near `p`.
  function ground(b,p){
    p=p||b;let q=null;
    for(const k of [0,.25,.5,.8,1.2,1.7,2.3])for(let i=0;i<(k?10:1)&&!q;i++){const s={x:p.x+sin(i*PI/5)*k,z:p.z+cos(i*PI/5)*k};if(nav.valid(s.x,s.z,.24))q=s}
    q=q||{x:8.4,z:-1.2};b.x=q.x;b.z=q.z;resetJump(b);b.y=b.floor=floorY;b.air=false;b.v=0;b.pace=b.speed=0;b.goal=null;b.way=[];b.stuck=0;
    if(b!==girl&&b!==dog){b.flop=b.creep=b.wiggle=b.perk=0;b.low=false}
  }
  const bare=b=>{if(!b)return;if(b.fun&&b.fun[name]){b.fun=null;b.tilt=b.bank=b.tumble=b.sink=0;if(b!==girl&&b!==dog){b.flop=b.creep=b.wiggle=b.perk=0;b.low=false}}if(b.fx&&b.fx[name])b.fx=null};
  // What is only drawn over the body, and what belongs to the body itself.
  function wear(b,o){
    b.fun=Object.assign(b.fun&&b.fun[name]?b.fun:{[name]:1},o.f);b.tilt=o.tilt;b.bank=o.bank;b.tumble=o.tumble;
    const x=b.fx&&b.fx[name]?b.fx:b.fx={[name]:1,white:0,snow:0,spray:0,dizzy:0};x.white=winter?o.white:0;x.snow=winter?o.snow:0;x.spray=winter&&o.spray>0&&o.spray<1?o.spray:0;x.dizzy=o.dizzy;
    if(b!==girl&&b!==dog){b.flop=o.flop;b.creep=o.creep;b.wiggle=o.wiggle;b.perk=o.perk;b.low=o.flop>.3}
  }
  function put(b,o){
    b.x=o.x;b.z=o.z;b.y=max(0,o.y)+floorY;b.sink=max(0,o.sink||0);b.heading=o.h;b.floor=floorY;b.pace=o.pace;b.speed=clamp(o.pace/2.42,0,1);b.air=false;b.v=o.air?o.v||.01:0;b.windup=0;b.impact=o.impact||0;b.goal=null;if(b.way&&b.way.length)b.way=[]
  }
  // Where somebody may come down who flies from `p` about that way: nobody there and nothing. `way` as a
  // heading, `more`: how far he still slides. Null: nowhere.
  function clearing(h,p,way,far,more,busy,keep=()=>true){
    let best=40,spot=null;
    for(const k of [0,.3,-.3,.6,-.6,1,-1,1.4,-1.4,1.9,-1.9,2.5,-2.5,PI])for(const e of [1,.8,1.2]){
      const s=sin(way+k),c=cos(way+k),x=p.x+s*far*e,z=p.z+c*far*e,X=x+s*more,Z=z+c*more;let cost=abs(k)+abs(e-1);
      if(!keep(x,z)||!nav.valid(x,z,.27)||more&&(!nav.valid(X,Z,.27)||!nav.valid((x+X)/2,(z+Z)/2,.27)))continue;
      for(const a of heroes){const o=body(a);if(a!==h&&o&&there(a)&&!busy(a)&&(gap(o,{x,z})<.6||gap(o,{x:X,z:Z})<.6))cost+=4}
      if(cost<best){best=cost;spot={x,z}}
    }
    return spot
  }
  return {winter,clearing,girl,dog,cat,tell,emit,mine,me,body,lead,there,live,led,ready,random,heroOf,ground,bare,wear,put,fresh,
    due(){while(later.length)later.shift()()},
    listen:f=>(...v)=>{hearing=true;try{f(...v)}finally{hearing=false}}}
}
