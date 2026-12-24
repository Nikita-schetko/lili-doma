// Use the dog's animated footfalls on both screens, without network audio events.
export function makePawsteps(sound,rugs){
  let prev=null,x=0,z=0,air=false,variant=-1,accent=false;
  return function pawsteps(s,contact,active){
    if(!active){prev=null;return}
    const remote=(s.mode==='chase'||s.mode==='watch')&&s.role==='cat';
    const dog=remote?s.other:s,p=remote?dog:s.p;
    const distance=Math.hypot(p.x-x,p.z-z);
    const grounded=!dog.air&&!s.hop;
    const landing=air&&grounded;
    const hit=p===prev&&grounded&&distance<.5&&
      (landing||contact&&dog.speed>.025&&distance>.0001);
    x=p.x;z=p.z;air=!!dog.air;prev=p;
    if(!hit)return;
    const gap=remote&&!s.watchDog?Math.hypot(x-s.p.x,z-s.p.z):0;
    if(gap>=6)return;
    const soft=dog.floor>.1||rugs.some(r=>Math.abs(x-r.x)<r.w/2&&Math.abs(z-r.z)<r.d/2);
    // Vary left/right emphasis and never repeat the previous recording.
    variant=(variant+1+Math.floor(Math.random()*7))%8;
    accent=!accent;
    const volume=(landing?1.23:accent?1:.79)*Math.min(1,(6-gap)/4.5);
    sound.play('step',variant,volume,soft)
  }
}
