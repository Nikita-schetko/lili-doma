import {clamp,turn} from './navigation.js';

// The camera of the flat for a visit from the common yard. The girl is as tall as two
// dogs, so she has a lens of her own: higher, never in a wall, a cupboard or the beam over a
// door. During a prank nose to nose the lens steps aside and shows both faces.
// Plain numbers: a test puts her everywhere and looks in all directions.
const lift=1.02;
// Things that hang or stand higher than a dog sees, [x0,x1,z0,z1]: cupboards and shelves on
// the walls, the upper bunk, curtains, a palm. Nobody bumps into them, only the lens would.
const high=[[5.78,6.25,-3.65,-.65],[2.62,2.93,-4.45,-2.45],[1.5,2.12,3.08,3.95],[3.7,5.27,3.66,4.05],[7.94,9.99,-1.16,0],[6.27,6.62,-4.55,-4.05],
  [-.85,1.2,-5.41,-5],[1.5,2.1,-5.41,-5.08],[4.05,5.02,-6.65,-6.28],[7.25,8.95,-5.41,-5.08],[3.38,3.6,2.35,2.85]];
// The beams over the five doors, 2.24 m high, and the two big lamps.
export const beams=[[0,0,1.6],[4.425,0,1.28],[2.5,1.85,1.04],[4.475,1.85,1.04],[7.23,-1.36,1.02]].map(([x,z,w])=>({x,z,w}));
const lamps=[[0,-2.7],[8.15,-3.38]],toy={hero:'toy',x:.69,z:-2.56};
const smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};

export function makeLens(blocks){
  const walls=blocks.filter(b=>b.wall||b.h>1.15).map(b=>({x0:b.x0,x1:b.x1,z0:b.z0,z1:b.z1,h:b.wall?9:b.h}));
  for(const [x0,x1,z0,z1] of high)walls.push({x0,x1,z0,z1,h:2.4});
  // She stands right beside it, within its margin: only the thing itself is in the way then, and
  // away from it the view is free.
  function edge(p,x,z,b,far,margin){
    const x0=(b.x0-p.x)/x,x1=(b.x1-p.x)/x,z0=(b.z0-p.z)/z,z1=(b.z1-p.z)/z,t=Math.max(Math.min(x0,x1),Math.min(z0,z1)),end=Math.min(Math.max(x0,x1),Math.max(z0,z1));
    // In the folds of a curtain: it hangs round her, the wall behind it is a block of its own.
    return t<=end&&end>0&&t>=0&&t-margin<far?Math.max(.03,t-margin):far
  }
  // How far the lens can go from p in this direction. `h` is the height of the lens.
  function space(p,dx,dz,far,h=1.7,margin=.13){
    const x=dx||1e-6,z=dz||1e-6;
    for(const b of walls){
      if(b.h<h-.12)continue;
      const x0=(b.x0-margin-p.x)/x,x1=(b.x1+margin-p.x)/x,z0=(b.z0-margin-p.z)/z,z1=(b.z1+margin-p.z)/z;
      const t=Math.max(Math.min(x0,x1),Math.min(z0,z1)),end=Math.min(Math.max(x0,x1),Math.max(z0,z1));
      if(t<=end&&end>0&&t<far)far=t>=0?Math.max(.03,t):edge(p,x,z,b,far,margin)
    }
    return far
  }
  function jamb(p,dx,dz,far){
    for(const b of beams){
      const t=(b.z-p.z)/(dz||1e-6);
      if(t>1.3&&t<far+.1&&Math.abs(p.x+dx*t-b.x)>b.w/2-.38)far=t-.17
    }
    return far
  }
  // The highest place for a lens at this spot.
  function ceiling(x,z){
    let top=2.36;
    for(const b of beams)if(Math.abs(x-b.x)<b.w/2+.2)top=Math.min(top,2.08+.28*smooth((Math.abs(z-b.z)-.14)/.4));
    for(const [a,b] of lamps)top=Math.min(top,2.06+.3*smooth((Math.hypot(x-a,z-b)-.42)/.35));
    return top
  }

  // ---- Behind the girl
  const eye={x:0,y:0,z:0,tx:0,ty:0,tz:0,fov:62};
  let back=0,up=0,fresh=true;
  // With the wall right behind her one would look down on her crown: the lens comes round to the
  // side where there is room.
  const cramped=(p,far)=>yaw=>Math.max(0,1.15-Math.min(space(p,-Math.sin(yaw),Math.cos(yaw),far),jamb(p,-Math.sin(yaw),Math.cos(yaw),far)));
  function girl(p,yaw,tilt,portrait,dt,heading,speed,cut,s){
    // Nor along a wall with half a curtain in the picture.
    if(s){const bad=cramped(p,portrait?2.75:2.5);yaw+=round(s,dt,bad,cut,y=>bad(y)*2+bad(y-.3)+bad(y+.3))}
    const dx=-Math.sin(yaw),dz=Math.cos(yaw),far=portrait?2.75:2.5,safe=space(p,dx,dz,far);
    let want=safe;
    // Ease in before a door frame reaches the lens, then release slowly.
    if(speed>.05){const q={x:p.x+Math.sin(heading)*.28,z:p.z+Math.cos(heading)*.28};want=Math.min(safe,.45*safe+.55*space(q,dx,dz,far))}
    const height=t=>1.8+tilt+.52*(1-smooth(t/1.7));
    // Past the edge of a door the lens would show half a wall: it comes into the room after her.
    const edge=jamb(p,dx,dz,want);want=Math.min(want,edge);
    if(fresh||cut){back=Math.min(safe,edge);up=height(back);fresh=false}
    back=Math.min(safe,back+(want-back)*(1-Math.exp(-dt*(want<back?12:4.7))));
    up+=(height(back)-up)*(1-Math.exp(-dt*12));
    const tight=1-smooth(back/1.7),x=p.x+dx*back,z=p.z+dz*back;
    eye.x=x;eye.z=z;eye.y=p.y+clamp(up,1.2,ceiling(x,z)-p.y);
    // With her back to a wall one looks over her head at the floor before her feet.
    const ahead=.3+.55*tight;
    eye.tx=p.x-dx*ahead;eye.ty=p.y+lift-.42*tight;eye.tz=p.z-dz*ahead;
    eye.fov=(portrait?66:59)+tight*13;
    return eye
  }

  // ---- Round somebody, or out of a corner, while my hero stands
  // `bad(yaw)`: how badly he is seen from there, 0 is fine. Comes back with how far beside s.yaw the
  // lens is just now. Later s.yaw itself goes there, so that up on the stick is up in the picture.
  let still=0,goal=null,swing=0,last=0,rest=0;
  // `fine(yaw)`: the same for a place it goes to, which may well be better than just not bad.
  function round(s,dt,bad,cut,fine=bad){
    // A finger that turns the lens knows better.
    if(Math.abs(turn(last,s.yaw))>.004&&still>1.6){rest=2;s.yaw+=swing;swing=0;goal=null}
    rest=Math.max(0,rest-dt);still=s.speed>.05||s.air||s.windup>0?0:still+dt;
    if(cut)swing=0;
    if(!still)goal=null;
    else if(rest<=0&&(still>.35||cut)&&bad(goal===null?s.yaw+swing:goal)>0){
      const from=s.yaw+swing;let least=fine(from);goal=from;
      for(let i=1;i<=15&&least>0;i++)for(const k of [1,-1]){const y=from+k*i*.16,n=fine(y);if(n<least-.02){least=n;goal=y}}
    }
    const to=goal===null?0:turn(s.yaw,goal);
    swing=cut?to:swing+clamp((to-swing)*(1-Math.exp(-dt*3.6)),-1.9*dt,1.9*dt);if(Math.abs(swing)<.002&&!to)swing=0;
    if(goal!==null&&still>1.5){const k=swing*(1-Math.exp(-dt*4));s.yaw+=k;swing-=k}
    last=s.yaw;return swing
  }
  // The others before the lens of a pet: `tall` of them, and who is too tall to look over.
  // The big balloon rests in the lounge, and he likes to sit right behind it.
  const tall={girl:1.4,dog:.86,cat:.55,red:.55,toy:.55},wide={girl:.24,dog:.24,cat:.16,red:.16,toy:.22};let over=0,bare=false;
  function crossed(p,yaw,dist,list,each){
    const dx=-Math.sin(yaw),dz=Math.cos(yaw);
    for(let i=list.length-bare;i>=0;i--){const b=i<list.length?list[i]:toy,x=b.x-p.x,z=b.z-p.z,t=x*dx+z*dz;if(t>.3&&t<dist+.1&&Math.abs(x*dz-z*dx)<wide[b.hero]+.2*(1-t/dist))each(b,t)}
  }
  // How far beside s.yaw a pet is looked at, and in `lens.over` how much higher than usual.
  function pet(s,list,dist,dt,cut){
    // Without a cat at home there is no balloon either, see tricks.js.
    bare=!!s.house&&!s.house.paired();
    const p=s.p,hid=yaw=>{let n=0;crossed(p,yaw,dist,list,(b,t)=>{if(need(b,t,dist)>.75)n++});return n};
    const d=round(s,dt,yaw=>hid(yaw)&&hid(yaw)+(space(p,-Math.sin(yaw),Math.cos(yaw),dist,1.2)<1.3?.6:0),cut);
    let up=0;crossed(p,s.yaw+d,dist,list,(b,t)=>{up=Math.max(up,Math.min(.75,need(b,t,dist)))});
    over=cut?up:over+(up-over)*(1-Math.exp(-dt*(up>over?5:2.2)));api.over=over<.004?0:over;return d
  }
  // From this high the ray to the pet passes over his back.
  const need=(b,t,dist)=>Math.max(0,.3+(tall[b.hero]-.24)*dist/t-1.42);

  // ---- Two nose to nose
  const shot={x:0,y:0,z:0,tx:0,ty:0,tz:0,fov:50,k:0},mid={x:0,z:0},spot={x:0,z:0};
  let film=0,angle=0,arm=1.6;
  // Not out through a door either: its frame would cover one of them.
  function inside(p,dx,dz,far){
    for(const b of beams){const t=(b.z-p.z)/(dz||1e-6);if(t>.1&&t<far+.2&&Math.abs(p.x+dx*t-b.x)<b.w/2+.1)far=Math.max(.3,t-.2)}
    return far
  }
  // Whether somebody at q is seen from the lens, his shoulders too.
  function sees(x,z,q,h){
    const l=Math.hypot(q.x-x,q.z-z)||1,nx=(q.z-z)/l*.24,nz=(x-q.x)/l*.24;
    return [-1,0,1].every(k=>{const dx=q.x+nx*k-x,dz=q.z+nz*k-z,d=Math.hypot(dx,dz)||1;spot.x=x;spot.z=z;return space(spot,dx/d,dz/d,d,h,.01)>d-.01})
  }
  // The balloon of the lounge rests on the floor: close to the lens it is as big as a house.
  function balloon(x,z){
    const dx=mid.x-x,dz=mid.z-z,t=clamp(((toy.x-x)*dx+(toy.z-z)*dz)/(dx*dx+dz*dz||1),0,1);
    return t<.8&&Math.hypot(x+dx*t-toy.x,z+dz*t-toy.z)<.55
  }
  // `v` from antics.js: where the friend is, which film, and whether the girl is one of the two.
  function pair(me,v,aspect,dt,from){
    shot.k+=((v?1:0)-shot.k)*(1-Math.exp(-dt*(v?4.2:5.5)));
    if(!v){if(shot.k<.004){shot.k=0;film=0}return shot}
    mid.x=(me.x+v.x)/2;mid.z=(me.z+v.z)/2;const tall=v.tall,far=(tall?2.05:1.5)*(aspect<=1?1.2:1);
    if(film!==v.id){
      film=v.id;
      // From the side, where there is room, and rather from where the lens is now.
      const line=Math.atan2(v.x-me.x,v.z-me.z),now=Math.atan2(from.x-mid.x,from.z-mid.z);let best=-1e9;
      for(let i=0;i<32;i++){
        const a=i*Math.PI/16,dx=Math.sin(a),dz=Math.cos(a),room=inside(mid,dx,dz,space(mid,dx,dz,far,tall?1.35:.75)),x=mid.x+dx*room,z=mid.z+dz*room;
        const seen=sees(x,z,me,tall?1.2:.7)&&sees(x,z,v,tall?1.2:.7);
        // On its way there it should not have to pass through a cupboard.
        const gx=x-from.x,gz=z-from.z,go=Math.hypot(gx,gz)||1,through=space(from,gx/go,gz/go,go,1.2,.02)<go-.02;
        const score=room/far*2.4+Math.abs(Math.sin(a-line))*1.5-Math.abs(turn(a,now))*.24-(seen?0:3)-(balloon(x,z)?1.6:0)-(through?.9:0);
        if(score>best){best=score;angle=a;arm=room}
      }
    }
    // The two may run on while one looks: what was free a moment ago is a wall now, and with a wall between them there is
    // nothing to be seen at all, then the usual lens has the picture again.
    const sx=Math.sin(angle),sz=Math.cos(angle),free=inside(mid,sx,sz,space(mid,sx,sz,arm,tall?1.35:.75));
    if(free<.3&&arm>.45){shot.k=Math.max(0,shot.k-dt*(4.2+6));return shot}
    // Close by in a small room: from higher up, and as wide as the two are.
    const reach=Math.min(arm,free),near=clamp(1-reach/far,0,1),x=mid.x+sx*reach,z=mid.z+sz*reach,y=Math.max(0,me.y-.02);
    shot.x=x;shot.z=z;shot.y=Math.min(ceiling(x,z),y+(tall?1.18:.74)+near*(tall?1:.8));
    shot.tx=mid.x;shot.tz=mid.z;shot.ty=y+(tall?aspect>1?.78:.68:.33);   // the banner of a round must not lie over their faces
    const wide=2*Math.atan((tall?.74:.66)/Math.hypot(reach,shot.y-shot.ty)/Math.min(1.5,aspect))*180/Math.PI;
    shot.fov=clamp(wide,aspect<=1?58:46,92);
    return shot
  }
  const api={girl,pair,pet,space,ceiling,over:0,reset(){fresh=true;shot.k=0;film=0;still=swing=rest=0;goal=null;over=api.over=0}};
  return api
}
