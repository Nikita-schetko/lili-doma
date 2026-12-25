import {turn,clamp} from './navigation.js';

// The small words every nook tells its films with, see nooks-list.js, and the one film that
// belongs to all of them: somebody has found what sticks out. He leans in, tugs or tickles,
// tugs again, and plop! they both fly apart and look at each other. No three.js, no page.
const {PI,sin,cos,min,max,abs,atan2,hypot}=Math;
export const smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};
export const go=(t,a,b)=>smooth((t-a)/(b-a));
export const bump=(t,a,b)=>t<=a||t>=b?0:sin(PI*(t-a)/(b-a));
export const hold=(t,a,b,e=.18,l=e)=>smooth((t-a)/e)*smooth((b-t)/l);
export const mix=(a,b,k)=>a+(b-a)*k;
// A line through [time,value] knots, soft at every knot: the way of a body through a film.
export function way(t,...knots){
  if(t<=knots[0][0])return knots[0][1];
  for(let i=1;i<knots.length;i++)if(t<knots[i][0])return mix(knots[i-1][1],knots[i][1],smooth((t-knots[i-1][0])/(knots[i][0]-knots[i-1][0])));
  return knots[knots.length-1][1]
}

// When he who is inside comes out, and how long both are busy with it.
export const plop=1.12,tug=2.15;
export const tugs=t=>.55*bump(t,.34,.72)+hold(t,.74,plop,.2,.05);
// The finder. `at`: what he reaches for, seen from his feet; `side`: on which side of it he stands.
export function finder(h,t,at,o,f,side=1){
  const r=hold(t,.02,plop+.03,.3,.06),y=tugs(t),off=go(t,plop,plop+.16)*(1-go(t,1.66,2.02)),fall=bump(t,plop,1.55),up=go(t,1.6,2.05);
  o.yaw+=atan2(at.x,at.z)*r;
  // Turned to it already, so it lies straight ahead of him.
  const d=hypot(at.x,at.z),ahead=min(d,h==='girl'?.52:h==='dog'?.62:.46),step=clamp(d-ahead,-.3,.6)*r,a=atan2(at.x,at.z);
  o.side+=sin(a)*step;o.f+=cos(a)*step;
  if(h==='girl'){
    f.kneel=hold(t,.02,plop+.02,.3,.12);f.right=r;f.rx=-.05+.02*sin(t*31)*r;f.ry=at.y+.03;f.rz=ahead-.05*y;
    f.left=hold(t,.7,plop+.03,.16,.06);f.lx=.05;f.ly=at.y+.03;f.lz=ahead-.05*y;
    f.lean=.5*r*(1-y)-.7*y;f.hx=.25*r;f.laugh=.55*hold(t,.2,plop,.2)+hold(t,1.6,tug,.2,.25);f.mouth=.6*y
  }else{
    f.bow=.85*r*(1-.3*y);f.aim=r;f.ax=0;f.ay=max(.05,at.y+.015);f.az=ahead-.07*y;f.mouth=.34*r;f.wag=r;f.shut=.7*y;f.neck=-.5*y;f.droop=.4*y;
    if(h!=='dog'){f.puff=.4*y}
  }
  // Out it comes, and over he goes: onto his bottom, legs in the air.
  o.f-=.30*go(t,plop,plop+.22)*(1-go(t,1.78,2.12));o.y+=.14*bump(t,plop,plop+.3);
  if(h==='girl'){f.seat=off*(1-up);o.pitch-=.30*fall;f.wide=hold(t,plop,1.75,.05,.2);f.laugh=max(f.laugh*(1-f.wide),hold(t,1.62,tug,.16,.25))}
  else{f.sit=off;f.wide=hold(t,plop,1.85,.05,.2);o.pitch-=.55*fall;f.kick=fall;f.hz=.3*sin(t*13)*hold(t,1.4,1.95,.15);f.mouth=max(f.mouth,.5*hold(t,1.5,tug,.15));f.wag=max(f.wag,off)}
}
// A sneeze: the head goes back, back, and down with a jerk. `t` from its beginning, .62 s long.
export function achoo(h,t,o,f){
  const a=bump(t,0,.42)*(t<.36?1:1-go(t,.36,.42)),b=bump(t,.36,.66);
  f.hx+=-.42*a+.62*b;f.mouth=max(f.mouth,.5*a);f.shut=max(f.shut,go(t,.1,.25)*(1-go(t,.62,.8)));f.squash+=.25*a-.4*b;f.lean+=h==='girl'?-.25*a+.6*b:0;o.f-=.05*b;f.neck+=.2*a
}
// Her toes: one foot after the other nods, both turn in and out, and by themselves they stop to listen.
// Only the joints: her walk sets them anew in every frame. The shoe on a joint has the same name, and what
// is turned there stays and adds up.
const foot={};
export function toes(q,m){
  if(!(q.toes>0))return;
  const feet=foot[m.root.uuid]||(foot[m.root.uuid]=(()=>{const l=[];m.root.traverse(n=>{if(n.isGroup&&n.name==='Foot')l.push(n)});return l})()),c=q.time,busy=.35+.65*max(0,sin(c*.8))+q.near*.5+q.found;
  feet.forEach((n,i)=>{const s=i?1:-1,a=c*(5.2+4*q.near+7*q.found);n.rotateX(q.toes*(.16+.20*busy*sin(a+i*PI)));n.rotateY(q.toes*s*(.22+.26*busy*sin(a*.5)))})
}
export {PI,sin,cos,min,max,abs,atan2,hypot,clamp,turn};
