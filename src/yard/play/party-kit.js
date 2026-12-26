import {clamp,turn} from '../../navigation.js';
import {resetJump} from '../../leap.js';
import {plain} from '../antics.js';

// What «Тише едешь» (statue.js) and «Горячая картошка» (potato.js) have in common: how a body stands and runs in
// such a round, one row of numbers for his face, and small curves. No polygons, no page and no sounds in here.
const {PI,sin,cos,min,max,hypot,atan2,exp,round,abs}=Math;
export const heroes=['girl','dog','cat','red'],names={girl:'Девочка',dog:'Лили',cat:'Винтер',red:'Рыжик'};
export const gap=(a,b)=>hypot(a.x-b.x,a.z-b.z);
export const smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};
// Up from a to a+r, down again before b.
export const hold=(t,a,b,r=.2,q=r)=>smooth((t-a)/r)*(1-smooth((t-b+q)/q));
// A row of dice of its own: the ones of the yard stay as they are.
export function dicer(){let n=1;return {seed(k){n=(k*7919+13)%2147483646+1},next(){n=(Math.imul(n,48271)>>>0)%2147483647||1;return n/2147483647}}}

// On his own feet on this very spot, whatever he has been doing.
export function put(walk,b,q,y){
  const t=b===walk.cat?walk.tom:null;if(t){t.on=false;t.arc=null;t.den=null}
  resetJump(b);b.goal=null;b.way=[];b.stuck=0;b.floor=y;b.air=false;b.x=q.x;b.z=q.z;b.y=y;b.heading=q.h;b.pace=b.speed=b.glide=0
}
// The walk lets a body rest that nobody drives with the stick: how fast he really is lies in `glide`.
export function pace(b,v,dt,k){const old=b.glide||0;b.pace=old+(v-old)*(1-exp(-dt*k));if(b.pace<.03&&v===0)b.pace=0;b.glide=b.pace;b.speed=clamp(b.pace/2.42,0,1);b.goal=null;b.stuck=0}
export function face(b,h,dt,rate=8){b.heading+=clamp(turn(b.heading,h),-rate*dt,rate*dt)}
// Whom nobody plays comes along, the cat as well: with one friend only it is dull. `call` of a round, see rounds.js.
export const fetchCat=walk=>{if(walk.tom&&!walk.tom.out&&walk.tom.come&&walk.alone&&!walk.away(walk.cat)&&walk.who!=='cat')walk.tom.come()};
// One step where he looks, inside of `f`.
export function step(b,f,dt){b.x=clamp(b.x+sin(b.heading)*b.pace*dt,f.x0,f.x1);b.z=clamp(b.z+cos(b.heading)*b.pace*dt,f.z0,f.z1)}
// Straight to a place, true when there.
export function runTo(b,q,v,dt,near=.12){const d=gap(b,q);if(d<near){pace(b,0,dt,14);return true}face(b,atan2(q.x-b.x,q.z-b.z),dt,11);pace(b,min(v,.6+d*5),dt,8);const s=min(d,b.pace*dt);b.x+=(q.x-b.x)/d*s;b.z+=(q.z-b.z)/d*s;return false}
// Nobody stands in anybody.
export function apart(b,list,r,f){for(const o of list)if(o!==b){const x=b.x-o.x,z=b.z-o.z,d=hypot(x,z)||1e-3;if(d<r){const k=min(.04,(r-d)*.3);b.x=clamp(b.x+x/d*k,f.x0,f.x1);b.z=clamp(b.z+(z/d||1)*k,f.z0,f.z1)}}}

// One face for each of them. `mark` tells it apart from those of other games.
export function mask(mark){
  const f=Object.assign({},plain,{[mark]:1}),fx={white:0,snow:0,spray:0,dizzy:0,[mark]:1};let k=0;
  return {f,fx,
    // `want`: how much of it, `rate`: how quickly.
    begin(){for(const n in f)f[n]=0;f[mark]=1;return f},
    wear(b,want,dt,rate=12){k+=(want-k)*(1-exp(-dt*rate));f.k=k;if(!b.fun||b.fun===f||b.fun[mark])b.fun=f;if(!b.fx||b.fx===fx||b.fx[mark])b.fx=fx},
    bare(b){k=0;fx.white=fx.snow=fx.spray=fx.dizzy=0;if(!b)return;if(b.fun===f)b.fun=null;if(b.fx===fx)b.fx=null}}
}
// Kind words for each of them, thrown together into one number below a million, the same on every screen.
// `tests`: [[number of the word, how much of it he has done]], the first one who has most of it gets it.
export function judge(list,tests,rest){
  const out=[0,0,0,0];
  for(const [n,f] of tests){let best=null;for(const c of list)if(!out[c.i]&&f(c)>0&&(!best||f(c)>f(best)))best=c;if(best)out[best.i]=n}
  for(const c of list)if(!out[c.i])out[c.i]=rest;
  return out.reduce((s,n,i)=>s+n*Math.pow(8,i),0)
}
export const verdict=(n,i)=>Math.floor(n/Math.pow(8,i))%8;
export {clamp,turn,plain,PI,round,abs,max};
