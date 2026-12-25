// What the two rounds that begin right at home share, tag.js and hide.js beside this file: who can touch
// and see whom, where to run to, how a friend led by the game runs away, a place for the lens, and the
// clockwork chick who plays along when nobody else is at home. No three, no page, no sound: Node plays it.
import {turn,clamp} from '../navigation.js';
import {heroes} from '../rounds.js';
const {hypot,sin,cos,atan2,min,max,abs,exp,PI,ceil}=Math;
export {turn,clamp,hypot,sin,cos,atan2,min,max,abs,exp,PI};
export const gap=(a,b)=>hypot(a.x-b.x,a.z-b.z),ease=(dt,k)=>1-exp(-dt*k),ground=.018,puss=h=>h==='cat'||h==='red';
export const smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x)},bump=(t,a,b)=>t<=a||t>=b?0:sin(PI*(t-a)/(b-a)),hold=(t,a,b,e=.15,l=e)=>smooth((t-a)/e)*smooth((b-t)/l);
// The chick has no player and no seat: the fifth of the list, only in these two games.
export const all=heroes.concat('toy'),no=h=>all.indexOf(h);
export const titles={girl:'Девочка',dog:'Лили',cat:'Винтер',red:'Рыжик',toy:'Цыпа'};
// How fast each of them runs by himself, see home-crew.js.
export const paces={girl:2.2,dog:2.42,cat:2.18,red:2.18,toy:2};

// Where one can run to, all over the flat, each a step away from walls and doorways.
export const spots=[['lounge',-1.66,-1.35],['lounge',-.66,-3.73],['lounge',.28,-4.24],['lounge',.68,-1.61],['lounge',-2.1,-3.1],['hall',.19,.89],['hall',.1,3.7],['hall',.35,1.75],
  ['passage',2.77,.65],['passage',3.35,1.22],['passage',5.54,1.22],['passage',7.22,.65],['passage',9.16,.91],['kitchen',4.59,-1.48],['kitchen',4.76,-3.61],['balcony',3.67,-5.79],['balcony',5.1,-5.55],
  ['playroom',7.45,-2.36],['playroom',7.9,-4.36],['playroom',8.57,-3.19],['playroom',8.76,-2.05]].map(([room,x,z])=>({room,x,z}));

// Not through a wall. On and before the same sofa is fine, round the frame of a door is not.
export function touches(nav,roomOf,a,b,reach){
  const d=gap(a,b);if(d>reach||abs(a.y-b.y)>.7)return false;
  if(roomOf(a)===roomOf(b))return true;
  for(let i=1,n=ceil(d/.08);i<n;i++)if(!nav.valid(a.x+(b.x-a.x)*i/n,a.z+(b.z-a.z)*i/n,.015))return false;
  return true
}
// Does `eye` see him who crouches there? From him up to the eye: what stands close before him hides him.
export function sees(nav,eye,b,tall=.25,far=4){
  const d=gap(eye,b);if(d>far)return false;if(d<.3)return true;
  return nav.cameraSpace(b,(eye.x-b.x)/d,(eye.z-b.z)/d,d,tall)>=d-.24
}
const along=(from,way)=>{let n=0,p=from;for(const q of way){n+=gap(p,q);p=q}return n};
// The next place for whoever runs away: not past him who comes, not into the corner he has just been in.
export function flee(nav,b,from,random,last){
  let best=null,most=-1e9;const d=gap(b,from);
  const near=spots.map(p=>({p,d:gap(p,b),k:random()})).filter(q=>q.d>1.3&&q.d<7.5&&q.p!==last).sort((p,q)=>(q.k*2.4-abs(q.d-3.8)*.4+.45*min(5,gap(q.p,from)))-(p.k*2.4-abs(p.d-3.8)*.4+.45*min(5,gap(p.p,from)))).slice(0,4);
  for(const q of near){
    const way=nav.path(b,[q.p]),first=way.find(p=>gap(b,p)>.16);if(!first)continue;
    const away=((first.x-b.x)*(b.x-from.x)+(first.z-b.z)*(b.z-from.z))/(gap(first,b)*max(.1,d)),n=away*(d<3?3:.8)+q.k-.3*abs(along(b,way)-4.2);
    if(n>most){most=n;best=q.p}
  }
  return best
}
// Along the way to `goal`, at most `far` metres: steps for the scent, {x,z,a}.
export function steps(nav,from,goal,far,wide=.24){
  const out=[];let p={x:from.x,z:from.z},left=wide*.8,n=0,k=1;
  for(const q of nav.path(p,[goal]).concat([goal])){
    const l=gap(p,q),x=(q.x-p.x)/(l||1),z=(q.z-p.z)/(l||1);
    while(left<l&&n+left<far){k=-k;out.push({x:p.x+x*left+z*.07*k,z:p.z+z*left-x*.07*k,a:atan2(x,z)});left+=wide}
    n+=l;left-=l;if(n>far)break;p=q
  }
  return out
}
// A face wants to be seen: where a lens has room before him, `r` metres away and `off` beside his nose.
export function before(nav,b,r=1.25,off=.4){
  const free=(a,d)=>{for(let i=.35;i<=d;i+=.1)if(!nav.valid(b.x+sin(a)*i,b.z+cos(a)*i,.13))return i-.1;return d};
  let best=0,most=-9;for(const w of [off,-off,0,2*off,-2*off,3*off,-3*off]){const n=free(b.heading+w,r)-abs(w)*.12;if(n>most+.02){most=n;best=w}}
  const a=b.heading+best,d=max(.7,free(a,r));return {x:b.x+sin(a)*d,z:b.z+cos(a)*d,d}
}
// Which way to turn, so that there is room for that.
export function facing(nav,b,r=1.6){
  let best=b.heading,most=-9;
  for(let i=0;i<16;i++){const a=b.heading+i*PI/8;let d=.3;while(d<r&&nav.valid(b.x+sin(a)*d,b.z+cos(a)*d,.14))d+=.1;const n=d-.05*abs(turn(b.heading,a));if(n>most){most=n;best=a}}
  return best
}
// Two of them from the side: for Lili who is alone at home. With friends there the lens of home-lens.js does it.
export function aside(nav,a,b,{r=1.5,y=.72,ty=.3,fov=50}={}){
  const m={x:(a.x+b.x)/2,z:(a.z+b.z)/2},line=atan2(b.x-a.x,b.z-a.z);let best=null,most=-9;
  for(let i=0;i<16;i++){
    const w=line+i*PI/8;let d=.3;while(d<r&&nav.valid(m.x+sin(w)*(d+.1),m.z+cos(w)*(d+.1),.13))d+=.1;
    const n=d/r*2+abs(sin(w-line))*1.3-.12*abs(turn(a.heading+PI,w));if(n>most){most=n;best=[w,d]}
  }
  const [w,d]=best,up=1-d/r;return {x:m.x+sin(w)*d,y:y+.7*up,z:m.z+cos(w)*d,tx:m.x,ty,tz:m.z,fov:fov+22*up,time:.45,follow:3}
}

// ---- The clockwork chick «Цыпа»: a tin toy with a key in its back. It runs until the spring is down, droops,
// tips over, winds itself up again and is off. Its body is like that of the others, so that the same rules hold.
export const wound=9,rewind=1.5;
export function makeChick(nav,random=Math.random){
  const b={hero:'toy',x:0,y:ground,z:0,heading:0,speed:0,pace:0,floor:ground,air:false,on:false,spring:wound,down:0,key:0,hop:0,way:[],goal:null,refresh:0,stuck:0,t:0};
  function appear(p){
    let q=p;for(let i=0;i<60&&!nav.valid(q.x,q.z,.27);i++)q={x:p.x+sin(i*2.4)*(.5+i*.03),z:p.z+cos(i*2.4)*(.5+i*.03)};
    Object.assign(b,{x:q.x,z:q.z,y:ground,on:true,pace:0,speed:0,spring:wound,down:0,hop:0,way:[],goal:null,stuck:0,t:0})
  }
  function shift(x,z){const ox=b.x,oz=b.z;nav.move(b,x,z);if(!nav.valid(b.x,b.z,.2)){b.x=ox;b.z=oz}return hypot(b.x-ox,b.z-oz)}
  function go(goal,speed,dt,near=.1){
    b.refresh-=dt;const d=gap(b,goal);
    if(d<=near){b.pace*=1-ease(dt,14);b.way=[];b.goal=null;return true}
    if(!b.goal||b.refresh<=0&&gap(goal,b.goal)>.12){b.goal={x:goal.x,z:goal.z};b.refresh=.3;b.way=nav.path(b,[goal]);if(nav.valid(goal.x,goal.z,.252))b.way.push(b.goal);else if(!b.way.length)return true}
    while(b.way.length&&gap(b.way[0],b)<.06)b.way.shift();
    const q=b.way[0];if(!q){b.goal=null;return true}
    b.pace+=(speed-b.pace)*ease(dt,8);const l=gap(q,b),k=min(l,b.pace*dt),went=shift((q.x-b.x)/l*k,(q.z-b.z)/l*k);
    b.heading+=turn(b.heading,atan2(q.x-b.x,q.z-b.z))*ease(dt,12);
    b.stuck=went<k*.2?b.stuck+dt:0;if(b.stuck>.5){b.stuck=0;b.way=[];b.goal=null;return true}
    return false
  }
  // The clockwork itself. True while it lies there and winds.
  function tick(dt){
    b.t+=dt;b.speed=clamp(b.pace/2.42,0,1);b.key+=dt*(b.down?-16:.6+b.pace*4);b.hop=max(0,b.hop-dt);
    if(b.down>0){b.down=max(0,b.down-dt);b.pace=0;if(!b.down)b.spring=wound*(.75+.5*random());return true}
    if(b.pace>.3)b.spring-=dt;return false
  }
  return Object.assign(b,{appear,go,tick,shift,rest(dt){b.pace*=1-ease(dt,14);if(b.pace<.02)b.pace=0},tired:()=>b.spring<1.4,topple(){b.down=rewind;b.pace=0;b.way=[];b.goal=null}})
}
