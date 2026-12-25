import {clamp,turn} from '../../navigation.js';
import {courtyard} from '../layout.js';

// How the sledge behaves on the snow: Lili runs faster and faster, the sledge hangs on its rope, swings
// out in every bend and leans over when that was too quick. Only numbers: rules, buttons and players
// are in sleigh.js, polygons in sleigh-parts.js. No page and no three in here, Node plays it.
//
// The sledge is a weight on a rope. It goes on as it goes, the runners hold it a little sideways, and
// whenever the rope is tight it comes along. `h` is where its nose points, +x is its left, as everywhere.
const {PI,sin,cos,abs,min,max,hypot,atan2,exp,sign}=Math;
const smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};

// From the middle of the sledge to Lili's back when the rope is tight, and how near it may slide up to her.
export const TOW=1.98,NEAR=1.30,DECK=.25,HALF=.20,WIDE=.33;
// At a trot, at full speed, and on top of it for a moment.
export const TROT=2.3,TOP=5.2,SPURT=1.1;
// Not down the hill, not through the passage and out to the cars: here the ride is at home.
export const fence={x0:courtyard.x0+.7,x1:courtyard.x1-.75,z0:courtyard.z0+.6,z1:courtyard.z1-.75};
export const inside=(x,z)=>x>fence.x0&&x<fence.x1&&z>fence.z0&&z<fence.z1;
// Where it stands when nobody wants it: beside our porch, its nose to the long straight drive.
export const home={x:-7.05,z:-7.25,h:0};
// Humps to jump over and soft heaps to run into. They grow while somebody drives and go away again.
export const humps=[{x:-6.5,z:5.9,h:0},{x:3.6,z:25.4,h:PI/2},{x:13.9,z:1.4,h:0},{x:-1.4,z:-19.6,h:PI/2},{x:3.1,z:-3.2,h:0}];
export const heaps=[[-5.4,-.8],[-6.6,13.6],[-5.5,22.4],[9.9,25.8],[14.3,14.2],[13.3,-13.4],[7.6,-19.4],[-9.8,-19.5],[3.3,13.4],[2.8,-13.6]].map(([x,z])=>({x,z}));

export const makeTeam=(p=home)=>({x:p.x,z:p.z,h:p.h,ux:0,uz:0,y:0,vy:0,v:0,w:0,gear:0,spurt:0,bal:0,bv:0,load:0,course:p.h,side:0,out:0,run:0,free:9,hit:0,tight:0});
export function rest(R){R.ux=R.uz=R.y=R.vy=R.v=R.w=R.gear=R.spurt=R.bal=R.bv=R.load=R.side=R.out=R.hit=0;R.course=R.h}

// How far one gets in this direction before something stands there.
export function open(nav,x,z,h,far,R=WIDE){
  const s=sin(h),c=cos(h);
  for(let d=.35;d<far;d+=.3){const a=x+s*d,b=z+c*d;if(!inside(a,b)||!nav.valid(a,b,R))return d-.3}
  return far
}
// The child says where to, Lili finds the way between the posts by herself.
const looks=[0,.22,-.22,.45,-.45,.72,-.72,1.05,-1.05];
function dodge(R,L,to,nav){
  const far=.9+R.v*.62;let best=to,most=-1;
  for(const k of looks){
    // On the side where she is already looking, and only as far off as it must be.
    const a=k*(R.duck<0?-1:1),d=open(nav,L.x,L.z,to+a,far),n=d>=far-.31?10-abs(k):d/far-abs(k)*.4;
    if(n>most+1e-6){most=n;best=to+a;R.free=d>=far-.31?9:d;if(!k&&d>=far-.31)break}
  }
  if(best!==to)R.duck=sign(best-to);return best
}

// ---- Lili, on the screen of whoever leads her. `want`: {x,z,k}, a direction and how firmly, or null.
export function pull(R,L,want,dt,nav){
  const k=want?min(1,want.k):0;let err=0;R.free=9;
  if(k>.06)err=turn(L.heading,dodge(R,L,atan2(want.x,want.z),nav));
  // At a gallop the bends get wide. Standing she turns round on the spot.
  const most=4.5/(1+.34*R.v),w=k>.06?clamp(err*6.5,-most,most):0;R.w+=(w-R.w)*(1-exp(-dt*11));L.heading+=R.w*dt;
  // Straight on she gets quicker and quicker, a bend costs a little of it.
  R.gear=clamp(R.gear+(k>.55?(1-smooth(abs(R.w)/1.5))/3.7-.10*abs(R.w):-1.1)*dt,0,1);R.spurt=max(0,R.spurt-dt);
  let to=k*(TROT+(TOP-TROT)*smooth(R.gear))+(R.spurt>0&&k>.5?SPURT:0);
  if(abs(err)>1.9)to*=.42;if(R.free<9)to=min(to,.5+R.free*1.7);
  R.v+=clamp(to-R.v,-(k>.06?4.4:2.7)*dt,(R.v<1.6?3.4:1.75)*dt);if(R.v<.03&&!k)R.v=0;
  const d=R.v*dt,ox=L.x,oz=L.z,p={x:L.x,y:0,z:L.z};
  if(d>0){
    nav.move(p,sin(L.heading)*d,cos(L.heading)*d,.30);
    // Not further out than the fence. If somebody has put her outside of it she may walk back, but she never jumps.
    if(p.x<fence.x0&&p.x<ox||p.x>fence.x1&&p.x>ox)p.x=ox;if(p.z<fence.z0&&p.z<oz||p.z>fence.z1&&p.z>oz)p.z=oz;if(!nav.valid(p.x,p.z,.2)&&nav.valid(ox,oz,.2)){p.x=ox;p.z=oz}
    // Round the sledge, never through it: when she turns about she takes a bend.
    const x=p.x-R.x,z=p.z-R.z,l=hypot(x,z)||1e-3;if(l<1.02){const q={x:p.x,y:0,z:p.z};nav.move(q,x/l*(1.02-l),z/l*(1.02-l),.28);p.x=q.x;p.z=q.z}
    const went=hypot(p.x-ox,p.z-oz);if(went<d*.45){if(R.v>2.6&&!(R.hit>0)){R.hit=.7;R.thud=R.v}R.v*=exp(-dt*9)}
    L.x=p.x;L.z=p.z
  }
  R.hit=max(0,R.hit-dt)
}
// The rope holds her as well: the sledge hangs behind a bench, and she does not get any further.
function held(R,L,nav,mine){
  const x=L.x-R.x,z=L.z-R.z,l=hypot(x,z)||1e-3,much=l-TOW-.12;if(!(much>0)||!mine)return;
  const p={x:L.x,y:0,z:L.z};nav.move(p,-x/l*much,-z/l*much,.26);L.x=p.x;L.z=p.z;R.v*=.9
}

// ---- The sledge, on every screen from where Lili is there.
export function slide(R,L,dt,nav,mine=true){
  const f=1/dt,x0=R.x,z0=R.z,s=sin(R.h),c=cos(R.h),speed=hypot(R.ux,R.uz);
  let along=R.ux*s+R.uz*c,side=R.ux*c-R.uz*s;
  // Slowly the runners hold like rails, quickly they only scrape.
  along*=exp(-dt*(R.y>0?.05:.75));side*=exp(-dt*(R.y>0?.05:6.2-4.5*smooth((speed-1.6)/2.6)));
  const p={x:R.x+(s*along+c*side)*dt,y:0,z:R.z+(c*along-s*side)*dt};
  const pull2=()=>{
    const x=L.x-p.x,z=L.z-p.z,l=hypot(x,z)||1e-3;R.tight=l/TOW;
    if(l>TOW){p.x+=x/l*(l-TOW);p.z+=z/l*(l-TOW)}
    // When she stops the sledge slides up to her heels and stays there.
    else if(l<NEAR&&speed>.02){const q=min(NEAR-l,2.4*dt);p.x-=x/l*q;p.z-=z/l*q}
  };
  pull2();
  const q={x:x0,y:0,z:z0};nav.move(q,p.x-x0,p.z-z0,.27);if(!nav.valid(q.x,q.z,.2))nav.move(q,0,0,.27);p.x=q.x;p.z=q.z;
  R.x=p.x;R.z=p.z;R.ux=clamp((p.x-x0)*f,-8,8);R.uz=clamp((p.z-z0)*f,-8,8);
  held(R,L,nav,mine);
  const v=hypot(R.ux,R.uz),to=atan2(L.x-R.x,L.z-R.z);R.run+=v*dt;
  if(v>.05||R.tight>.99)R.h+=turn(R.h,to)*(1-exp(-dt*(R.tight>.97?5.5+1.2*v:1.6*min(1,v))));
  R.side=R.ux*cos(R.h)-R.uz*sin(R.h);R.out=v>1?abs(turn(R.h,atan2(R.ux,R.uz))):0;
  // What pushes them outwards: the bend that the sledge really takes, and the runners that scrape sideways.
  let rate=0;if(v>.8){const now=atan2(R.ux,R.uz);rate=turn(R.course,now)*f;R.course=now}else R.course=atan2(R.ux||s,R.uz||c);
  const g=R.y>0?0:-clamp(rate,-4,4)*v/9.4+clamp(R.side,-3,3)*.10;R.load+=(clamp(g,-1.9,1.9)-R.load)*(1-exp(-dt*9));
  // In the air for a moment, and down with a bump.
  if(R.y>0||R.vy>0){R.y+=R.vy*dt-3.9*dt*dt;R.vy-=7.8*dt;if(R.y<=0){R.y=0;R.vy=0;R.land=v}}
}
export const hop=(R,up)=>{if(R.y>0)return false;R.vy=up;R.y=1e-4;return true};
// Over one of the humps just now, and going along it?
export function overHump(R,was){for(const q of humps){const x=R.x-q.x,z=R.z-q.z;if(hypot(x,z)<.70&&!(hypot(was.x-q.x,was.z-q.z)<.70)&&abs(sin(R.course-q.h))<.75)return q}return null}

// ---- The balance, -1…1: +1 and it goes over to its left. `lean` is how far they lean to the left.
export function sway(R,lean,dt,kind=1){
  const to=R.load*kind+lean*.72,a=(to-R.bal)*24-R.bv*7.6;R.bv+=a*dt;R.bal+=R.bv*dt;
  if(R.y>0){R.bv*=exp(-dt*6)}
  R.bal=clamp(R.bal,-1.35,1.35);
  // Standing it does not fall over, whatever they do on it.
  R.edge=abs(R.bal)>1&&hypot(R.ux,R.uz)>1.5&&!(R.y>0)?(R.edge||0)+dt:0;return R.edge>.10?sign(R.bal):0
}
// How far it leans over for the eye, in radians: up to a third first one runner only gets light.
export const bankOf=R=>{const b=abs(R.bal);return -sign(R.bal)*(b<.3?b*.10:.03+(b-.3)*.62)};
