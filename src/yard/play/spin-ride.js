import {pace} from './spin-films.js';

// How the carousel turns under a finger, how long somebody holds on, and the stars on the string. Only numbers: no heroes,
// no page, no three, so that robots can ride it thousands of times (tests/yard-spin.mjs).
//
// A finger pulls the disc towards its own speed, not at once: heavy when it stands, and it flies when it runs. Above
// `pace.wild` every full turn hangs a star on the string, above `pace.mad` two of them, and all the while the hands slip.
// Below `slow` the stars are saved and the hands get hold again, but with every save they last a little shorter.
const {PI,min,max,abs,pow}=Math,tau=PI*2;
// `calm`: so many seconds without a new star, and his head goes round enough: he gets off. `bored`: nobody does anything at all.
export const slow=1.7,calm=saves=>max(18,42-4*saves),bored=14,shrink=.82,brakes=2.7;
const soft=x=>{x=min(1,max(0,x));return x*x*(3-2*x)};
export const ride=()=>({a:.4,w:0,dir:1,n:0,part:0,boost:0,fix:0,brake:0,near:9,whirl:0});
// `force`: what all the fingers do together, in radians a second; more than zero is the way in which `a` grows. `idle`: nobody plays here.
export function pull(d,force,dt,idle=false){
  // The one who begins says which way it goes.
  if(d.w<.3&&force*d.dir<0&&abs(force)>.5)d.dir=-d.dir;
  const f=force*d.dir,aim=min(pace.most,f*.98);let v=0;
  if(f>0&&aim>d.w&&d.brake<=0)v+=min(1.6,(aim-d.w)*.55)*(.46+.54*soft(d.w/2.2));else v-=.085*d.w+.09;
  if(f<0)v-=min(2.4,-f*.42);
  if(idle)v-=.5+.35*d.w;
  if(d.brake>0)v-=brakes;
  if(d.boost>0){const e=min(d.boost,dt*2.4);d.boost-=e;d.w+=e}
  d.w=min(pace.most,max(0,d.w+v*dt));d.a+=d.dir*d.w*dt
}
// A foot against the ground: enough for fun, never for more.
export const kick=(d,k=1)=>{d.boost+=.62*k*max(0,1-d.w/2.7)};
// How much of his hold goes in a second.
export const losing=(w,q)=>w>pace.wild?(.064+.044*(w-pace.wild))*(q.rail?1.18:1)/(q.firm||1)/pow(shrink,q.saves||0):0;
// `q.grip` 1…0. `q.left`: the seconds that are left at this speed; the body shows them, see seated() in spin-films.js.
export function hold(q,w,dt){
  const v=losing(w,q);
  if(v)q.grip=max(0,q.grip-v*dt);else if(w<slow)q.grip=min(1,q.grip+dt*.62);
  q.left=v?q.grip/v:9;return q.grip
}
// The stars of this step: how many have come onto the string.
export function count(d,dt){
  if(d.w<=pace.wild){if(d.w<slow)d.part=0;return 0}
  d.part+=d.w*dt/tau;if(d.part<1)return 0;
  d.part-=1;const k=d.w>pace.mad?2:1;d.n+=k;return k
}
