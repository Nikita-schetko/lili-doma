import {makeSkill} from '../../skill.js';
import {rings,ends} from './hoop-flight.js';

// How one aims at the ring, see hoop.js: where the green part of the scale is, how fast the little
// ball runs along it, and what comes of the throw. No walk, no page: tests/yard-hoop.mjs lets a
// slow and a quick hand throw thousands of times and counts.
const {PI,sin,cos,abs,min,max,floor}=Math,clamp=(x,a,b)=>max(a,min(b,x));
// The orange part on both sides: there the ball dances on the ring and may fall either way.
export const EDGE=.055;
export function makeAim({random=Math.random}={}){
  const skill=makeSkill({wide:.135,from:.09,to:.965,easy:1.55,hard:.76,random});
  return {
    get help(){return skill.help},done:skill.done,
    // `d` metres from the ring, `flat` how much from the side (0 before it, 1 beside the board), `back`: over
    // the head. Far away and from the side it is narrower and quicker. `pro`: the green part swims.
    zone({d,flat=0,back=false,pro=false}){
      const side=clamp((flat-.6)/.4,0,1),z=skill.zone(clamp(1.32-.095*(d-1.2),.70,1.32)*(1-.2*side)*(back?.88:1)*(pro?.68:1));
      return {from:z.from,to:z.to,place:z.place,half:clamp(1.20-.055*d,.80,1.12)*(1-.08*side)*(pro?.8:Math.sqrt(skill.help)),swim:pro?.10:0,wave:random()*6.28}
    }
  }
}
// To and fro. It is quicker towards the far end, and a little quicker every time it turns.
export function runs(c,dt){
  c.t+=dt;c.u+=dt/c.half*min(1.5,1+.06*floor(c.u));const q=c.u%2,x=q<1?q:2-q;c.v=x*(.62+.38*x);
  if(c.swim){const w=c.width/2,m=clamp(c.mid+c.swim*sin(c.t*2.1+c.wave),.04+w,.97-w);c.from=m-w;c.to=m+w}
  return c.v
}
export const at=n=>ends.indexOf(n);
export const warm=c=>[max(0,c.from-EDGE),min(1,c.to+EDGE)];
// In the middle of the green it goes clean through, near its edge it dances and falls in. In the
// orange it dances as well, but there nobody knows. `behind`: the board is between him and the ring.
export function judge(c,v,q,behind=false){
  const m=(c.from+c.to)/2,w=(c.to-c.from)/2,g=abs(v-m)/w;
  if(g<=.5)return at('swish');
  if(g<=1)return q<.36&&!behind?at('bank'):q<.7?at('dance'):q<.82&&!behind?at('stuck'):at('swish');
  const e=abs(v-m)-w;
  if(e<EDGE)return q<.3?at('dance'):at('tease');
  if(v<m)return e>.42?at('bonk'):e<.17||q<.4?at('front'):q>.86?at('bonk'):at('air');
  return e<.14||q<.35&&!c.back?at('board'):at('over')
}

// ---- «Профи»: five spots in an arc round one ring, from corner to corner, and one minute.
export const MINUTE=60,HOT=3,MORE=3;
const arc=[[-70,2.75],[-37,3.35],[0,3.9],[37,3.35],[70,2.75]];
export const spots=rings.map(o=>arc.map(([a,r])=>({x:o.x+o.dir*cos(a*PI/180)*r,z:o.z+sin(a*PI/180)*r*o.dir})));
// Somebody of the game jumps about before him now and then, never in the first seconds.
export const guarded=left=>left<49&&left>37||left<25&&left>13;
