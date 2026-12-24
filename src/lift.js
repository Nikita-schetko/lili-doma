import {floors} from './stairs-paint.js';

// The lift of our stairwell as a clockwork: where it is, how far its doors are open, whether the
// lamp on the ceiling burns. Both halves of the front door use one of their own, the yard on the
// ground floor and the flat on the fourth, see yard/door-parts.js and home-door-parts.js. No
// three and no page in here. `at` is the floor on which one looks at it.
const {min,max,floor}=Math,ease=x=>x*x*(3-2*x);
export function makeLift({at=1,reduced=false,random=Math.random,play=()=>{}}={}){
  let where=at,to=at,beat=0,rest=6,door=0,lamp=0,on=0,called=false,flash=9;
  const state={open:0,lamp:0,cabin:0,digit:at-1};
  return {state,
    // Somebody has just stepped out of it: the doors are open, the lamp burns.
    here(){where=to=at;door=1;lamp=1;on=1;flash=9;called=true},
    // `near`: the front door is open. `call`: somebody goes to the lift or comes out of it.
    update(dt,{near=false,call=false}={}){
      if(near&&!on){flash=0;play('click')}
      if(on&&!near&&!call)flash=9;
      on=near||call?1:0;flash+=dt;
      // An old lamp: it blinks once and then it burns. Off again it fades.
      const goal=!on?0:reduced||flash>.34?1:flash<.09?.7:flash<.19?.25:.85;
      lamp+=(goal-lamp)*min(1,dt*(on?26:3.2));
      if(call){to=at;if(!called){called=true;beat=min(beat,.1)}}else called=false;
      if(near&&to!==at){to=at;if(where!==at)play('hum')}
      if(where!==to){
        if((beat-=dt)<=0){where+=where<to?1:-1;beat=call?.09:near?.34:.95;if(where===to)rest=9+random()*24}
      }else if(!near&&!call&&door<=0&&(rest-=dt)<0){
        // Somebody else in the house goes for a ride.
        to=1+floor(random()*floors);if(to===where)rest=2;beat=.6
      }
      const wide=call&&where===at;
      if(wide&&door<=0)play('ding');
      door=min(1,max(0,door+(wide?dt/.62:-dt/.85)));
      state.open=reduced?+(door>.5):ease(door);state.lamp=lamp;state.cabin=min(1,state.open*1.15);state.digit=where-1;
      return state
    },
    reset(){called=false;door=lamp=on=0;where=to=at;state.open=state.lamp=state.cabin=0;state.digit=at-1}}
}
