import {clamp} from '../../navigation.js';
import {at,place,sOf,uOf,down} from '../sled-films.js';
import {heightAt} from '../terrain.js';

// The way down for whoever has no sledge: beside the run of the ring, on the east side of it, over an
// icy strip that widens below. How fast one gets, how the balance sways and what comes of it when it is
// lost. No page and no three, Node plays it. Rules, buttons and players are in slip.js.
// `s` and `u` are the measure of the hill, see sled-films.js: metres on, metres to the left.
const {sin,abs,min,max,exp,sign}=Math;
export {at,place,sOf,uOf,down};
export const ease=(x,a=0,b=1)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
// Everybody has a place of his own up there, the cats look through the gaps, and a lane of his own below.
export const starts={girl:[-23.35,1.35],cat:[-24.3,1.78],dog:[-23.35,2.15],red:[-24.3,2.5]};
export const lanes={girl:2.5,cat:3.25,dog:4.0,red:4.75};
export const laneAt=(h,s)=>starts[h][1]+(lanes[h]-starts[h][1])*ease(s,-20,-11.5);
// How far over he may drift when he leans: never into the ring, the heap or the bushes.
export const inside=(u,s)=>clamp(u,1.42+.76*ease(s,-20,-11.5),2.6+2.38*ease(s,-19,-11.5));
// Here one comes up and asks for it. Below: where the deep snow begins, the stripes one can reach, the end.
export const home=at(-23.8,2.05),FOOT=-3.4,stripes=[-2,-.2,1.5,2.9],GOLD=2.9,LAST=4.35;
// A picture on a stick shows where, beside the first metre of it.
export const post=[-22.1,3.5];
// The flag of the best one stands beside the stripes. HARD: how much livelier it is for whoever stands.
export const flagU=5.75,HARD=1.45;
export const GREEN=.30,RED=.66,FULL=5.4;
const slope=[];for(let s=-26;s<=6;s+=.25){const a=at(s-.4,2.9),b=at(s+.4,2.9);slope.push((heightAt(a.x,a.z)-heightAt(b.x,b.z))/.8)}
export const grade=s=>{const k=clamp((s+26)*4,0,slope.length-1.001),i=Math.floor(k);return slope[i]+(slope[i+1]-slope[i])*(k-i)};

// ---- Three ways to lose it, and none of them stops the ride
export const lasts={back:1.7,lie:1.65,roll:1.25};
const order=['back','lie','roll'];
export const fresh=(h,seed=0,hard=1)=>({s:starts[h][0],u:starts[h][1],v:0,bal:0,w:0,mode:'sit',mt:0,flips:0,t:0,since:0,seed,hard,cool:0,pad:9,side:1,first:Math.floor(seed*7)%3,spin:0,bump:0});
// One small step. `k` is the stick, 1: to the left. Gives 'flip', 'up' or 'stop' when something begins.
export function slide(o,dt,k=0){
  o.t+=dt;o.since+=dt;o.cool=max(0,o.cool-dt);o.pad+=dt;
  const g=grade(o.s),fast=clamp(o.v/FULL,0,1),slow=ease(o.v,.5,1.8);let word='';
  if(o.mode==='sit'){
    // It begins kindly: the first second nothing happens at all, and after a tumble neither.
    const p=ease(o.since,.35,1.6)*slow*(.50+.62*fast)*o.hard,z=o.seed*6.28,sway=.62*sin(o.t*1.55+z)+.38*sin(o.t*2.7+z*2.3);
    o.w+=(p*(o.bal*4.0+sway*2.6)+k*6.0-o.w*3.5-o.bal*(1-slow)*9)*dt;o.bal=clamp(o.bal+o.w*dt,-1,1);
    if(abs(o.bal)>=.995&&slow>.4){o.side=sign(o.bal);o.mode=order[(o.first+o.flips)%3];o.mt=0;o.flips++;o.v*=.72;o.w=0;word='flip'}
  }else{
    o.mt+=dt;o.bal*=exp(-dt*3);o.w=0;
    if(o.mt>=lasts[o.mode]){o.mode='sit';o.mt=0;o.since=0;o.bal=0;word='up'}
  }
  // In the middle it is like glass, askew the hand and the boot brake, and the deep snow brakes everybody.
  const off=ease(abs(o.bal),GREEN*.8,1),rub=o.mode==='sit'?.50+1.15*off:o.mode==='back'?1.05:o.mode==='lie'?1.25:1.55,deep=ease(o.s,FOOT-1,FOOT+.6);
  o.v+=(9.8*g-rub*(1-.35*deep)-deep*1.10-.052*o.v*o.v)*dt;if(o.s<-8)o.v=max(o.v,1.3);if(o.s>3.7)o.v*=exp(-dt*3.2);
  o.v=max(0,o.v);o.s=min(LAST,o.s+o.v*dt);
  return o.v<.22&&o.s>-8||o.s>=LAST-.01?'stop':word
}
// A push with both hands: faster, and the balance does not like it. Head over heels it helps to get up sooner.
export function paddle(o,side){
  if(o.mode!=='sit'){if(o.cool>0)return false;o.cool=.22;o.mt+=.24;return true}
  if(o.cool>0||o.v<.4&&o.s>-8)return false;
  o.cool=.42;o.pad=0;o.v+=.62*max(0,1-o.v/7.2);o.w+=(side||(o.bal>=0?1:-1))*(.85+.45*o.hard);return true
}
// Two side by side who lean towards each other: bump, and both have something to do. `du`: he is to my left.
export function knock(o,ds,du){
  if(o.mode!=='sit'||(o.bumped||0)>o.t-1||abs(ds)>.62||abs(du)>.46)return false;
  o.bumped=o.t;o.w-=sign(du||1)*1.5;return true
}
// How a friend does it when nobody plays him. `skill` 0…1: how late he sees it.
export function guide(o,dt,skill=.6){
  const q=o.eye||(o.eye={see:0,hold:0,next:2.2});q.see+=(o.bal+o.w*.10-q.see)*(1-exp(-dt*(3.2+7*skill)));
  if(q.hold)q.hold=abs(q.see)>.10?q.hold:0;else if(abs(q.see)>.42-.18*skill)q.hold=-sign(q.see);
  if((q.next-=dt)<0){q.next=1.1+1.5*abs(sin(o.t*7+o.seed*9));q.push=abs(q.see)<.2}else q.push=false;
  return q.hold*(.55+.35*skill)
}
