import {clamp,turn} from '../../navigation.js';
import {gradeAt} from '../terrain.js';

// How the sledge behaves on the snow: Lili runs faster and faster, the sledge hangs on its rope, swings
// out in every bend and leans over when that was too quick. Only numbers: rules, buttons and players
// are in sleigh.js, polygons in sleigh-parts.js. No page and no three in here, Node plays it.
//
// The sledge is a weight on a rope. It goes on as it goes, the runners hold it a little sideways, and
// whenever the rope is tight it comes along. `h` is where its nose points, +x is its left, as everywhere.
const {PI,sin,cos,abs,min,max,hypot,atan2,exp,sign}=Math;
const smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};

// From the middle of the sledge to Lili's back when the rope is tight, and how near it may slide up to her.
const TAIL=.45;
export const TOW=1.98,NEAR=1.30,DECK=.25,HALF=.20,WIDE=.33;
// At a trot, at full speed, and on top of it for a moment.
export const TROT=2.3,TOP=5.2,SPURT=1.1;
// The yard, the pavements round the house and the hill are for sledges. Where cars drive Lili stops short.
export const road=(x,z)=>x<-27.12&&z<47.5||z>47.05&&x>-7.7;
export const inside=(x,z)=>!road(x,z);
// Back to the kerb, `d` metres at most.
export function kerb(p,d=9){if(road(p.x,p.z)){if(p.x<-20)p.x=min(-27.1,p.x+d);else p.z=max(47.03,p.z-d)}return p}
// Where it stands when nobody wants it: beside our porch, its nose to the long straight drive.
export const home={x:-7.05,z:-7.25,h:0};
// Humps to jump over and soft heaps to run into. They grow while somebody drives and go away again.
// The last but one is the big one in the middle of the hill, on the way down.
export const humps=[{x:-6.5,z:5.9,h:0},{x:3.6,z:25.4,h:PI/2},{x:13.9,z:1.4,h:0},{x:-1.4,z:-19.6,h:PI/2},{x:3.1,z:-3.2,h:0},{x:26.15,z:20.55,h:-.4486,big:true},{x:5.8,z:46.3,h:PI/2}];
export const heaps=[[-5.4,-.8],[-6.6,13.6],[-5.5,22.4],[9.9,25.8],[14.3,14.2],[13.3,-13.4],[7.6,-19.4],[-9.8,-19.5],[3.3,13.4],[2.8,-13.6],[22.5,25.7],[-2.4,46.8],[18.3,36.4]].map(([x,z])=>({x,z}));

export const makeTeam=(p=home)=>({x:p.x,z:p.z,h:p.h,ux:0,uz:0,y:0,vy:0,v:0,w:0,gear:0,spurt:0,bal:0,bv:0,load:0,course:p.h,side:0,out:0,run:0,free:9,hit:0,tight:0,red:0,slope:0,brake:0,dive:0});
export function rest(R){R.ux=R.uz=R.y=R.vy=R.v=R.w=R.gear=R.spurt=R.bal=R.bv=R.load=R.side=R.out=R.hit=R.red=R.slope=R.brake=R.dive=0;R.course=R.h}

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
  // Up the hill she has to pull, down it goes by itself.
  const g=gradeAt(L.x,L.z),up=g.x*sin(L.heading)+g.z*cos(L.heading);to*=up>0?1-min(.45,up*.85):1+min(.24,-up*.55);if(R.dive>0)to=max(to,k*(TOP+1.1*min(1,-up*4)));
  if(abs(err)>1.9)to*=.42;if(R.free<9)to=min(to,.5+R.free*1.7);
  // «Тпру!»: all four paws in the snow.
  if(R.brake>0){to=0;R.gear=max(0,R.gear-2.2*dt)}
  R.v+=clamp(to-R.v,-(R.brake>0?6.2:k>.06?4.4:2.7)*dt,(R.v<1.6?3.4:R.dive>0?3:1.75)*dt);if(R.v<.03&&(!k||R.brake>0))R.v=0;
  const d=R.v*dt,ox=L.x,oz=L.z,p={x:L.x,y:0,z:L.z};
  if(d>0){
    nav.move(p,sin(L.heading)*d,cos(L.heading)*d,.30);
    // Not onto the road: along the kerb at most. Whoever has been put there may walk back.
    if(road(p.x,p.z)&&!road(ox,oz)){R.kerb=.5;if(!road(p.x,oz))p.z=oz;else if(!road(ox,p.z))p.x=ox;else{p.x=ox;p.z=oz}}
    if(!nav.valid(p.x,p.z,.2)&&nav.valid(ox,oz,.2)){p.x=ox;p.z=oz}
    // Round the sledge, never through it: when she turns about she takes a bend.
    const x=p.x-R.x,z=p.z-R.z,l=hypot(x,z)||1e-3;if(l<1.02){const q={x:p.x,y:0,z:p.z};nav.move(q,x/l*(1.02-l),z/l*(1.02-l),.28);const s=sin(L.heading),c=cos(L.heading);if(s*x+c*z<0){const a=s*z-c*x>=0?d:-d;nav.move(q,z/l*a,-x/l*a,.28)}p.x=q.x;p.z=q.z}
    const went=hypot(p.x-ox,p.z-oz);if(went<d*.45){if(R.v>2.6&&!(R.hit>0)){R.hit=.7;R.thud=R.v}R.v*=exp(-dt*9)}
    kerb(p,3*dt+.02);L.x=p.x;L.z=p.z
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
  // On the hill it wants down by itself, and faster than she runs.
  const g=gradeAt(R.x,R.z),up=g.x*s+g.z*c,over=g.x*c-g.z*s;R.slope=up;R.cross=over;if(R.y<=0&&(speed>.3||R.v>.1)){along-=5.2*up*dt;side-=2.2*over*dt}
  // Slowly the runners hold like rails, quickly they only scrape.
  along*=exp(-dt*(R.y>0?.05:.75));side*=exp(-dt*(R.y>0?.05:6.2-4.5*smooth((speed-1.6)/2.6)));
  const p={x:R.x+(s*along+c*side)*dt,y:0,z:R.z+(c*along-s*side)*dt};
  const pull2=()=>{
    const x=L.x-p.x,z=L.z-p.z,l=hypot(x,z)||1e-3;R.tight=l/TOW;
    if(l>TOW){p.x+=x/l*(l-TOW);p.z+=z/l*(l-TOW)}
    // When she stops the sledge slides up to her heels and stays there.
    else if(l<NEAR&&speed>.02){const q=min(NEAR-l,(2.4+2*speed*max(0,-R.slope)*4)*dt);p.x-=x/l*q;p.z-=z/l*q}
  };
  pull2();
  const q={x:x0,y:0,z:z0};nav.move(q,p.x-x0,p.z-z0,.27);if(!nav.valid(q.x,q.z,.2))nav.move(q,0,0,.27);p.x=q.x;p.z=q.z;
  R.x=p.x;R.z=p.z;R.ux=(p.x-x0)*f;R.uz=(p.z-z0)*f;
  // At the end of the rope it swings out like a whip, but not like a rocket.
  {const v=hypot(R.ux,R.uz),most=min(7.4,1.6+1.35*max(R.v,1));if(v>most){R.ux*=most/v;R.uz*=most/v}}
  held(R,L,nav,mine);
  const v=hypot(R.ux,R.uz),to=atan2(L.x-R.x,L.z-R.z);R.run+=v*dt;
  if(v>.05||R.tight>.99)R.h+=turn(R.h,to)*(1-exp(-dt*(R.tight>.97?5.5+1.2*v:1.6*min(1,v))));
  // Its tail is as solid as its middle: along a wall it swings round only as far as there is room, or whoever
  // sits there would have the wall in the back.
  {const tx=-sin(R.h)*TAIL,tz=-cos(R.h)*TAIL;if(!nav.valid(R.x+tx,R.z+tz,.2)){
    const e={x:R.x,y:0,z:R.z},m={x:R.x,y:0,z:R.z};nav.move(e,tx,tz,.2);nav.move(m,e.x-R.x-tx,e.z-R.z-tz,.27);if(nav.valid(m.x,m.z,.2)){R.x=m.x;R.z=m.z}}}
  R.side=R.ux*cos(R.h)-R.uz*sin(R.h);R.out=v>1?abs(turn(R.h,atan2(R.ux,R.uz))):0;
  // What pushes them outwards: the bend that the sledge really takes, and the runners that scrape sideways.
  let rate=0;if(v>.8){const now=atan2(R.ux,R.uz);rate=turn(R.course,now)*f;R.course=now}else R.course=atan2(R.ux||s,R.uz||c);
  // It grows with the square of the speed: at a trot nobody falls off. Down the hill it is much harder.
  const quick=v/TOP,wild=1+.9*min(1,max(0,-R.slope)*3),out=R.y>0?0:(-clamp(rate,-4,4)*v/9.4*KICK*(.25+.75*quick)+clamp(R.side,-3,3)*.10*quick)*wild-over*.45*min(1,quick*2);const most=MOST*(1+.35*min(1,max(0,-R.slope)*3));R.load+=(clamp(out,-most,most)-R.load)*(1-exp(-dt*9));
  // In the air for a moment, and down with a bump.
  if(R.y>0||R.vy>0){R.y+=R.vy*dt-3.9*dt*dt;R.vy-=7.8*dt;if(R.y<=0){R.y=0;R.vy=0;R.land=v}}
}
export const hop=(R,up)=>{if(R.y>0)return false;R.vy=up;R.y=1e-4;return true};
// Over one of the humps just now, and going along it?
export function overHump(R,was){for(const q of humps){const x=R.x-q.x,z=R.z-q.z,r=q.big?1.1:.70;if(hypot(x,z)<r&&!(hypot(was.x-q.x,was.z-q.z)<r)&&abs(sin(R.course-q.h))<.75)return q}return null}

// ---- The balance, -1…1: +1 and it goes over to its left. `lean` is how far they lean to the left, `hold` how
// firmly they cling to the seat. Up to GREEN it is fun, up to RED one runner hangs in the air and
// squeals, and whoever stays in the red for a moment flies off.
export const KICK=2.3,MOST=1.32,LEAN=.78,CLING=.52,GREEN=.5,RED=.8,LAST=.4;
export function sway(R,lean,hold,dt,kind=1){
  const to=R.load*kind*(1-CLING*hold)+lean*LEAN,a=(to-R.bal)*26-R.bv*8.4;R.bv+=a*dt;R.bal+=R.bv*dt;
  if(R.y>0)R.bv*=exp(-dt*6);
  R.bal=clamp(R.bal,-1.2,1.2);
  // Standing it does not fall over, whatever they do on it.
  R.red=abs(R.bal)>RED&&hypot(R.ux,R.uz)>1.5&&!(R.y>0)?R.red+dt:max(0,R.red-3*dt);return R.red>LAST?sign(R.bal):0
}
// How long one can cling, and how long the arms need until they can do it again.
export const GRIP=2,REST=3;
export const tire=(g,on,dt)=>clamp(g+(on?-dt/GRIP:dt/REST),0,1);
// How far it leans over for the eye, in radians: at first one runner only gets light.
export const bankOf=R=>{const b=abs(R.bal);return -sign(R.bal)*(b<.3?b*.12:.036+(b-.3)*.60)};
