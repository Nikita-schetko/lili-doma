import {props,trees,thujas,bushes,hoops,spruce,blocks,front,hillside,wildwood} from './layout.js';
import {heightAt} from './terrain.js';

// Nothing solid may stand between the lens and those one wants to see: no post, no beam, no bin,
// no friend. What stands in the yard is known here as upright round things, `lean` looks for the
// smallest step aside (or a little nearer) from which everybody is seen, and `cover` says how much
// one thing hides. No models and no page in here, a test plays it in Node: tests/yard-eyeline.mjs.
const {sin,cos,abs,min,max,hypot,atan2,PI}=Math;
const clip=x=>x<0?0:x>1?1:x;

// ---- What stands there for good: {x,z,r,y0,y1}
function things(){
  const all=[],add=(x,z,r,y1,y0=0)=>all.push({x,z,r,y0,y1});
  const kinds={
    lamp({x,z}){add(x,z,.1,.94);add(x,z,.055,3.4,.94)},
    bin({x,z}){add(x,z,.23,.96)},
    bags({x,z}){add(x,z,.12,1.28)},
    nodogs({x,z}){add(x,z,.21,1.32,.8)},
    dogsign({x,z}){add(x-.2,z,.17,1.5,.8);add(x+.2,z,.17,1.5,.8)},
    sign({x,z}){add(x,z,.04,1.8);add(x,z,.28,2.45,1.8)},
    // The pavilion: two posts, the braces under its roof, the table with its benches.
    gazebo({x,z}){
      for(const a of [-.68,.68]){
        add(x+a,z,.09,2.42);
        for(const s of [-1,1])for(let u=.06;u<1;u+=.13)add(x+a,z+s*(.05+.77*u),.075,1.83+.7*u,1.63+.7*u)
      }
      for(const a of [-.45,0,.45])add(x+a,z,.36,.78)
    },
    sandbox({x,z,w}){for(const a of [-1,1])for(const b of [-1,1])add(x+a*(w/2-.065),z+b*(w/2-.065),.09,2.3)},
    swing({x,z}){for(const a of [-1.75,1.75])for(const s of [-1,1])for(const u of [.1,.35,.6,.85])add(x+a,z+s*(.68-.63*u),.1,2.02*u+.3,2.02*u-.3)},
    ladder({x,z}){for(const a of [-1.12,1.12])for(const s of [-.55,.55])add(x+a,z+s,.07,2.3)},
    bars({x,z}){add(x-.8,z,.09,1.8);add(x+.1,z,.2,1.2)},
    bench({x,z,w,d,ry=0}){
      const along=w>d,l=max(w,d)/2-.2;
      for(const a of [-l,0,l]){const px=x+(along?a:0),pz=z+(along?0:a);add(px,pz,.27,.5);add(px-.2*sin(ry),pz-.2*cos(ry),.2,.92,.5)}
    },
    flag({x,z}){add(x,z,.05,3.7);add(x-.36,z,.42,3.66,3.06)},bollard({x,z}){add(x,z,.07,.9)},
    stump({x,z}){add(x,z,.36,.44)},log({x,z}){for(const a of [-.8,-.27,.27,.8])add(x+a,z,.25,.42)}
  };
  for(const p of props.concat(front.props))if(kinds[p.kind])kinds[p.kind](p);
  for(const t of trees.concat(front.trees))add(t.x,t.z,.15,1.95);
  for(const t of thujas)add(t.x,t.z,.27,.95);
  for(const b of bushes.concat(front.bushes))add(b.x,b.z,.55,1.02);
  for(const h of hoops)add(h.x,h.z,.12,3);
  // The spruce spreads its skirt and its glass balls above the heads, see `reach` in greenery.js.
  for(const [r,a,b] of [[1.6,0,1.6],[2.42,1.6,2.7],[2.1,2.7,3.4],[1.6,3.4,5]])add(spruce.x,spruce.z,r,b,a);
  add(front.lime.x,front.lime.z,.38,2.6);
  for(const {x,z,to} of front.waymarks){const n=hypot(to[0],to[1]);add(x,z,.08,2.3);for(const a of [.1,.45,.8])add(x+to[0]/n*a,z+to[1]/n*a,.2,1.78,1.34);add(x,z,.2,2.5,2)}
  for(const c of front.cars.concat(front.megane)){const along=c.w>c.d;for(const a of [-1.4,-.5,.5,1.4])add(c.x+(along?a:0),c.z+(along?0:a),.88,abs(a)>1?1:c.h)}
  // What stands on the hill stands as much higher.
  const from=all.length;
  for(const p of hillside)kinds[p.kind](p);
  for(const t of wildwood.trees)add(t.x,t.z,.15,1.95);
  for(const b of wildwood.bushes)add(b.x,b.z,.5,1);
  for(let i=from;i<all.length;i++){const q=all[i],h=heightAt(q.x,q.z);q.y0+=h;q.y1+=h}
  return all
}

// Two roofs on posts: the pavilion and the sandbox.
const lids=props.filter(p=>p.kind==='gazebo'||p.kind==='sandbox').map(p=>({x:p.x,z:p.z,a:p.kind==='gazebo'?1.6:1.25,b:p.kind==='gazebo'?1.5:1.25}));
const nets=blocks.filter(b=>b.id==='fence'&&b.h>2),rails=blocks.filter(b=>b.id==='fence'&&b.h<2);
const crosses=(b,p,q)=>{
  const dx=q.x-p.x||1e-6,dz=q.z-p.z||1e-6,x0=(b.x0-p.x)/dx,x1=(b.x1-p.x)/dx,z0=(b.z0-p.z)/dz,z1=(b.z1-p.z)/dz;
  return max(min(x0,x1),min(z0,z1),0)<=min(max(x0,x1),max(z0,z1),1)
};
export function makeEyeline(){
  const still=things(),near=[];
  let nx=1e9,nz=1e9;
  // Only what is close by is asked, and the list is made anew after every metre.
  function around(p){
    if(hypot(p.x-nx,p.z-nz)>1){nx=p.x;nz=p.z;near.length=0;for(const q of still)if(hypot(q.x-nx,q.z-nz)<7.5)near.push(q)}
    return near
  }
  // How much of a body of half width `half` one thing hides, seen from `eye`: 0…1. `at`: {x,y,z}.
  function cover(eye,at,q,half=.2){
    const dx=at.x-eye.x,dz=at.z-eye.z,D=hypot(dx,dz)||1e-3,x=q.x-eye.x,z=q.z-eye.z,t=(x*dx+z*dz)/D;
    if(t<-q.r*.5||t>D-.12)return 0;
    const f=max(t,.12),y=eye.y+(at.y-eye.y)*f/D;if(y<q.y0-.05||y>q.y1+.05)return 0;
    const s=(x*dz-z*dx)/f,r=q.r*D/f;
    return clip((min(s+r,half)-max(s-r,-half))/(2*half))
  }
  // How much of the picture it fills: 0…1. `wide`, `tall`: tangents of half the picture.
  function fill(eye,at,q,wide,tall){
    const dx=at.x-eye.x,dz=at.z-eye.z,D=hypot(dx,dz)||1e-3,x=q.x-eye.x,z=q.z-eye.z,t=(x*dx+z*dz)/D;
    if(t<-q.r)return 0;
    const f=max(t,.14),s=(x*dz-z*dx)/D/f,r=q.r/f,p=(at.y-eye.y)/D;
    const a=min(s+r,wide)-max(s-r,-wide);if(a<=0)return 0;
    const b=min((q.y1-eye.y)/f-p,tall)-max((q.y0-eye.y)/f-p,-tall);
    return b<=0?0:clip(a/(2*wide))*clip(b/(2*tall))
  }
  // One bearing: what it costs to look from there. `seen`: those one wants to see, {x,y,z,half,w}.
  const from={x:0,y:0,z:0};
  function price(at,yaw,far,high,seen,list,wide,tall){
    from.x=at.x-sin(yaw)*far;from.z=at.z+cos(yaw)*far;from.y=high;
    let cost=0;
    for(const s of seen){let open=1;for(const q of list)if(q.of!==s.of||!q.of)open*=1-cover(from,s,q,s.half);cost+=2.6*s.w*(1-open)}
    // Nor does it hang right beside a post, or under a roof looking out.
    for(const q of list)if(q.y1>high-.3&&q.y0<high+.3){const d=hypot(q.x-from.x,q.z-from.z)-q.r;if(d<.5)cost+=1.4*(1-max(0,d)/.5)}
    for(const l of lids){
      if(abs(at.x-l.x)<l.a-.4&&abs(at.z-l.z)<l.b-.4)continue;
      for(let u=0;u<.7;u+=.2)if(abs(from.x+(at.x-from.x)*u-l.x)<l.a+.1&&abs(from.z+(at.z-from.z)*u-l.z)<l.b+.1){cost+=u?.35:.6;break}
    }
    // Right behind the mesh of the court it would be a picture of green wire.
    for(const b of nets){const d=hypot(max(b.x0-from.x,from.x-b.x1,0),max(b.z0-from.z,from.z-b.z1,0));if(d<.7)cost+=1.1*(1-d/.7);if(crosses(b,from,at))cost+=.4}
    // Nor does one look out through the railing by the street.
    for(const b of rails)if(from.y<b.h+.6){const d=hypot(max(b.x0-from.x,from.x-b.x1,0),max(b.z0-from.z,from.z-b.z1,0));if(d<.8)cost+=1.5*(1-d/.8);if(from.y<b.h+.25&&crosses(b,from,at))cost+=1.2}
    // Whatever is well behind those two is a part of the view, not in its way. A friend beside
    // them may be seen, a post right before the glass is never welcome.
    const D=hypot(from.x-at.x,from.z-at.z);
    for(const q of list){const t=((q.x-from.x)*(at.x-from.x)+(q.z-from.z)*(at.z-from.z))/(D||1);if(t<D*.8){const v=fill(from,at,q,wide,tall);if(v>.02)cost+=(q.of?2.4:6)*(v-.02)}}
    return cost
  }
  // How far the outermost of them sticks out of the picture at its side, as a tangent.
  function outside(at,yaw,far,seen,wide){
    const dx=sin(yaw),dz=-cos(yaw);let o=0;
    for(const s of seen)if(s.of){const x=s.x-at.x+dx*far,z=s.z-at.z+dz*far,t=max(.3,x*dx+z*dz);o=max(o,(abs(x*dz-z*dx)+(s.side||.3))/t-wide)}
    return o
  }
  // How much those one wants to see hide of each other.
  function mutual(at,yaw,far,high,seen,both){
    from.x=at.x-sin(yaw)*far;from.z=at.z+cos(yaw)*far;from.y=high;let n=0;
    for(const s of seen)for(const q of both)if(q.of!==s.of)n+=s.w*cover(from,s,q,s.half);
    return n
  }
  // Pressed flat against a wall the lens sees nothing but the top of a head.
  const squeeze=k=>k<1?2.6*(1-k):0;
  // The smallest turn of the lens about `at`, and how much nearer: {lean,pull,cost,plain}.
  // `room(yaw,far,high)`: how far the walls let it. `more`: what moves, of the same kind as `still`.
  // `both`: the bodies of those in `seen`. No step aside may bring one of them before the other.
  // `now`, `held`: where it is already. There it stays as long as one sees well from it.
  const best={lean:0,pull:1,cost:0,plain:0},steps=[0,.17,-.17,.34,-.34,.54,-.54,.78,-.78,1.05,-1.05,1.35,-1.35,1.7,-1.7],pulls=[1,.78,.58];
  function lean(at,yaw,far,high,seen,{more=null,both=null,room=null,wide=.74,tall=.55,most=1.4,now=0,held=1,step=.55,tight=1,skip=null}={}){
    let list=around(at);if(more&&more.length)list=list.concat(more);if(skip)list=list.filter(q=>!skip(q));
    // Nobody gets cut off by the edge because of it.
    const rim=outside(at,yaw,far,seen,wide),hid=both?mutual(at,yaw,far,high,seen,both):0;
    // A wall behind her is no reason to turn away: the lens rises and looks down, as ever. But it
    // does not go where there is less room than here.
    const wall=(p,open)=>.9*max(0,1-open/(far*p))+squeeze(open/(far*.5)),walls=wall(1,room?room(yaw,far,high):far);
    const push=w=>w>walls?.25*walls+w-walls:.25*w;
    const see=(a,p,open)=>{const f=max(.5,min(far*p,open));return price(at,yaw+a,f,high,seen,list,wide,tall)+push(wall(p,open))+(a||p<1?4*max(0,outside(at,yaw+a,f,seen,wide)-max(0,rim)):0)+(a&&both?4*max(0,mutual(at,yaw+a,f,high,seen,both)-hid):0)};
    const open=a=>room?room(yaw+a,far,high):far,toll=(a,p)=>step*abs(a)+tight*(1-p);
    const o=open(0);best.plain=see(0,1,o);best.lean=0;best.pull=1;best.cost=best.plain;
    if(now||held<1){const c=see(now,held,open(now));if(c<.12||c<best.plain&&best.plain<.1){best.cost=c;best.lean=now;best.pull=held;return best}}
    if(best.plain<.1)return best;
    for(const a of steps)if(abs(a)<=most){const o=open(a);for(const p of pulls){
      const c=see(a,p,o)+toll(a,p);if(c<best.cost-1e-6){best.cost=c;best.lean=a;best.pull=p}
    }}
    if(now||held<1){const c=see(now,held,open(now))+toll(now,held);if(c<best.cost+.14){best.cost=c;best.lean=now;best.pull=held}}
    return best
  }
  return {lean,cover,fill,around,still}
}
// The shape of a body in the way: a child is tall and thin, an animal low and long.
export const shapes={girl:{r:.2,h:1.32},dog:{r:.2,h:.76,l:.22},cat:{r:.16,h:.5,l:.15},red:{r:.16,h:.5,l:.15}};

// ---- The way to a wish that lies behind the lens. Drawn as it is it would run out of the picture
// below one's feet. So it goes round my hero in a soft bow, to the side on which one gets there
// sooner, and there it ends. `side` is that side as one sees it: −1 left, 1 right, 0: all is ahead.
export function makeBow(){
  const way=[],pool=[],far={x:0,z:0},spin=(a,b)=>atan2(sin(b-a),cos(b-a));
  let turned=0;
  function ahead(p,list,d){
    let x=p.x,z=p.z;
    for(const q of list){const l=hypot(q.x-x,q.z-z);if(l>=d){far.x=x+(q.x-x)*d/l;far.z=z+(q.z-z)*d/l;return far}d-=l;x=q.x;z=q.z}
    far.x=x;far.z=z;return far
  }
  function trace(p,heading,eye,list){
    if(!list||!list.length){turned=0;return list}
    const q=ahead(p,list,2.4),d=hypot(q.x-p.x,q.z-p.z),lens=atan2(eye.x-p.x,eye.z-p.z),off=spin(lens,atan2(q.x-p.x,q.z-p.z));
    // Once it goes round it goes on, or it would jump from side to side under a turning lens.
    if(d<1.1||abs(off)>(turned?1.45:1.15)){turned=0;return list}
    if(!turned||abs(off)>.6)turned=off<0?-1:1;
    const s=turned,end=s*1.12,from=spin(lens,heading);let sweep=end-from;
    // Not across the picture right before the lens, but round the far side of her.
    if(from*s<0&&abs(from)>.9)sweep-=s*2*PI*(s*sweep>0?1:0);
    const n=max(5,Math.ceil(abs(sweep)/.24));way.length=0;
    const put=(a,r)=>{const i=way.length,q=pool[i]||(pool[i]={x:0,z:0});q.x=p.x+sin(a)*r;q.z=p.z+cos(a)*r;way.push(q)};
    for(let i=0;i<=n;i++){const u=i/n;put(lens+from+sweep*u,.62+.34*sin(min(1,u*2)*PI/2)+.5*u*u)}
    put(lens+end+s*.05,2.1);return way
  }
  // Seen from the lens an angle that grows goes to the right.
  return {trace,get side(){return turned}}
}
// Corners cut off twice: a way that bends like smoke. `from` is where it begins and is not in the
// answer. The same few points are used in every frame.
export function makeRound(){
  const pools=[[],[]],lists=[[],[]],one=[];
  return (from,list)=>{
    let a=one;a.length=0;a.push(from);for(const q of list)a.push(q);
    for(let k=0;k<2&&a.length>2;k++){
      const pool=pools[k],out=lists[k],put=(p,q,u)=>{const i=out.length,r=pool[i]||(pool[i]={x:0,z:0});r.x=p.x+(q.x-p.x)*u;r.z=p.z+(q.z-p.z)*u;out.push(r)};out.length=0;
      put(a[0],a[0],0);
      for(let i=0;i<a.length-1;i++){if(i)put(a[i],a[i+1],.25);if(i<a.length-2)put(a[i],a[i+1],.75)}
      put(a[a.length-1],a[a.length-1],0);a=out
    }
    a.shift();return a
  }
}
