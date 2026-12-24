import {clamp,turn} from './navigation.js';

// Hold a world-space bearing while the stick is held. Feeding the camera's
// own changing angle back into the stick would turn a straight run into a circle.
export function followCamera(s){
  let held=false,base=0,last=0,grace=0,finish=0,target=0,velocity=0;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  function reset(){held=false;grace=finish=velocity=0}
  function orbit(delta){
    s.yaw+=delta;
    if(held)base+=delta;
    grace=.83;finish=velocity=0;
  }
  function center(){
    reset();target=Math.PI-s.heading;finish=1.7;s.tilt=0
  }
  // `from`: where up on the stick leads, if that is not where the lens looks just now.
  function basis(side,forward,from=s.yaw){
    if(!s.follow||s.projecting||Math.hypot(side,forward)<.09){
      held=false;
      return s.projecting?0:s.yaw
    }
    const angle=Math.atan2(side,forward);
    const amount=Math.abs(angle);
    if(!held){held=true;base=from;last=amount}
    // Hysteresis keeps a thumb wobble from repeatedly steering the camera.
    // Sliding the stick back up resumes forward movement in the new view.
    else if(amount<last-.12||(amount<.07&&last>.07)){
      let delta=turn(base,s.yaw);
      // At a U-turn both arcs are equally short. Match the side of the thumb.
      if(Math.abs(delta)>Math.PI-.06)delta=angle<0?-Math.PI:Math.PI;
      base+=delta*(amount<.07?1:1-amount/last);
      last=amount
    }else if(amount>last)last=amount;
    return base
  }
  function update(dt,x,z,manual,autoRoute){
    grace=Math.max(0,grace-dt);
    if(manual||grace||s.projecting){finish=velocity=0;return}
    if((s.follow||autoRoute)&&Math.hypot(x,z)>.1){
      target=Math.atan2(x,-z);finish=1.4
    }
    if(finish<=0)return;
    finish-=dt;
    const error=turn(s.yaw,target),limit=reduced?2.15:3.25;
    const desired=clamp(error*5.7,-limit,limit);
    velocity+=(desired-velocity)*(1-Math.exp(-dt*19));
    const step=velocity*dt;
    s.yaw+=Math.abs(step)>Math.abs(error)?error:step;
    s.tilt*=Math.exp(-dt*3.3);
    if(Math.abs(error)<.002)velocity=0
  }
  function frameObject(yaw){
    reset();target=yaw;finish=1.45
  }
  return {reset,orbit,center,basis,update,frameObject}
}
