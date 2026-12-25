// Distances are metres. The three stages all use the same physics clock.
const duration=cat=>cat?.196:.172;
const impulse=cat=>cat?4.53:4.32;
const gravity=cat=>cat?12.8:12.1;
function ease(a,b,x){
  const k=Math.max(0,Math.min(1,(x-a)/(b-a)));
  return k*k*(3-2*k)
}
export function resetJump(p){
  p.windup=p.impact=p.swat=p.v=0;
  p.air=false;
}
export function prepareJump(p,cat=false){
  if(p.air||p.windup>0||p.impact>.035||p.swat>.08)return false;
  p.windup=duration(cat);p.impact=0;
  return true
}
export function leapStep(p,position,dt,cat=false){
  const g=gravity(cat);
  let push=false;
  if(p.windup>0){
    p.windup=Math.max(0,p.windup-dt);
    if(!p.windup){
      p.v=impulse(cat);p.air=true;push=true
    }
  }
  const was=position.y;
  position.y+=(p.v-g*dt*.5)*dt;
  // On a slow device one step down is longer than the edge of a cushion is thick: nobody falls through
  // the sofa he is over, or just over the edge of, and is stuck in it.
  if(position.y<p.floor&&was>p.floor-.07)position.y=p.floor;
  p.v-=g*dt;
  return push
}
export function settle(p,position){
  if(position.y>p.floor){
    p.air=true;
    p.windup=0;
    return
  }
  if(p.air&&p.v<-.8)p.impact=.235;
  position.y=p.floor;p.air=false;p.v=0
}
export function settleTimers(body,dt){
  if(body.impact>0)body.impact=Math.max(0,body.impact-dt)
}
export function driveScale(p,cat){
  // Keep moving under the player while the rear legs load, then push off.
  if(p.windup)return 1-.53*ease(0,.6,1-p.windup/duration(cat));
  if(p.impact>0)return 1-.28*ease(0,.18,p.impact);
  return 1
}
export function poseFor(p,cat=false){
  const o=p.pose||(p.pose={});
  o.crouch=o.launch=o.rise=o.tuck=o.reach=o.land=0;
  o.swat=p.swat||0;
  if(p.windup>0){
    const k=1-p.windup/duration(cat);
    o.crouch=ease(0,.64,k)*(1-ease(.66,1,k));
    o.launch=ease(.7,1,k);
  }else if(p.air){
    const speed=impulse(cat),v=p.v||0;
    const phase=1-v/speed;
    const height=Math.max(0,(p.p||p).y-p.floor);
    const reach=Math.max(ease(1.14,1.84,phase),
      ease(0,1.2,-v)*(1-ease(.04,.43,height)));
    o.launch=1-ease(.01,.42,phase);
    o.rise=ease(0,.25,phase)*(1-ease(.34,1.01,phase));
    o.tuck=ease(.38,.95,phase)*(1-reach);
    o.reach=reach;
  }else if(p.impact>0){
    const t=.235-p.impact;
    o.reach=1-ease(0,.068,t);
    o.land=ease(0,.069,t)*(1-ease(.077,.235,t));
  }
  return o
}
// A compact optional sample accompanies the existing airborne bit. Older
// clients can still move around the same apartment without sending it.
export function jumpSample(p){
  return p.air?Math.round(p.v*100):Math.round((p.windup||0)*1000)
}
export function followJump(other,m,age){
  if(other.air&&!m.a&&other.v<-.8)other.impact=.235;
  other.air=!!m.a;
  if(other.air){
    other.v=m.j==null?0:m.j/100-Math.min(.09,age)*12;
    other.windup=0;
  }else{
    other.v=0;other.windup=Math.max(0,(m.j||0)*.001-age)
  }
}
