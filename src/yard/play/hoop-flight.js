import {court,hoops,floorY} from '../layout.js';

// The ways of the ball, see hoop.js. A way is thought out once, in the moment it begins, and then it
// is only a list of places in time. Whoever hears of a throw (where, at which hoop, what comes of it,
// a number for the dice) works out the very same way: nobody has to send where the ball is.
// No polygons, no page, no sounds: `cues` say what one would hear and when.
const {PI,sin,cos,abs,min,max,hypot,sqrt,atan2,pow,floor}=Math,tau=PI*2;
const mix=(a,b,k)=>a+(b-a)*k,smooth=x=>{x=max(0,min(1,x));return x*x*(3-2*x)};
// A ball for children. RIM and HOOP are those of basket() in furniture.js.
export const R=.15,RIM=2.35,HOOP=.205,G=8.4,STEP=1/60,low=floorY+R;
export const rings=hoops.map(h=>({x:h.x+h.dir*.84,z:h.z,dir:h.dir,post:h.x}));
export const middle={x:(court.x0+court.x1)/2,z:(rings[0].z+rings[1].z)/2};
// Where the ball may lie: always so far from the mesh that one gets at it.
const pen={x0:court.x0+.42,x1:court.x1-.42,z0:court.z0+.1,z1:court.z1-.42},wall={x0:court.x0+R+.06,x1:court.x1-R-.06,z0:court.z0-.2,z1:court.z1-R-.06};
export const within=(p,m=0)=>p.x>court.x0-m&&p.x<court.x1+m&&p.z>court.z0-1-m&&p.z<court.z1+m;
// What can come of a throw. The place in this list goes over the network: new ones to the end.
export const ends=['swish','bank','dance','tease','front','board','air','over','bonk','stuck'];
export const goes=out=>out<3||out===9;

const dice=seed=>{let s=(seed*7919+101)%2147483647||1;return ()=>(s=s*48271%2147483647)/2147483647};
function pencil(x,y,z){
  const xs=[x],ys=[y],zs=[z],cues=[],w={x,y,z,vx:0,vy:0,vz:0,cues,xs,ys,zs,main:-1,goal:-1,free:0,tip:-1,ring:[0,0],
    get t(){return (xs.length-1)*STEP},
    dot(x,y,z){w.x=x;w.y=y;w.z=z;xs.push(x);ys.push(y);zs.push(z)},
    cue(what,k=1){cues.push({t:w.t,what,k,x:w.x,y:w.y,z:w.z})},
    // In a bow to that place; `peak` is how high it goes. Afterwards v is how fast it comes in.
    bow(X,Y,Z,peak){
      const x=w.x,y=w.y,z=w.z,top=max(peak,y+.04,Y+.04),up=sqrt(2*G*(top-y)),T=up/G+sqrt(2*(top-Y)/G),n=max(2,Math.round(T/STEP)),d=n*STEP,vy=(Y-y+.5*G*d*d)/d;
      for(let i=1;i<=n;i++){const t=i*STEP;w.dot(x+(X-x)*t/d,y+vy*t-.5*G*t*t,z+(Z-z)*t/d)}
      w.vx=(X-x)/d;w.vz=(Z-z)/d;w.vy=vy-G*d
    },
    // From here on only the ground and the mesh have a say, until it lies.
    fall(vx,vy,vz){
      let x=w.x,y=w.y,z=w.z,roll=false;
      for(let i=0;i<600;i++){
        vy-=G*STEP;x+=vx*STEP;y+=vy*STEP;z+=vz*STEP;
        if(y<=low){
          y=low;
          if(vy<-.75){w.x=x;w.y=y;w.z=z;w.cue('thud',min(1,-vy/5));vy*=-.7;vx*=.88;vz*=.88}else{vy=0;if(!roll){roll=true}}
        }
        for(const [k,a,b] of [['x',wall.x0,wall.x1],['z',wall.z0,wall.z1]]){
          const p=k==='x'?x:z,v=k==='x'?vx:vz;if(p>=a&&p<=b||(p<a?v>=0:v<=0))continue;
          if(abs(v)>.7){w.x=x;w.y=y;w.z=z;w.cue('fence',min(1,abs(v)/4))}
          if(k==='x'){x=max(a,min(b,x));vx*=-.6}else{z=max(a,min(b,z));vz*=-.6}
        }
        for(const o of rings){
          const ox=x-o.post,oz=z-o.z,d=hypot(ox,oz)||1e-3,r=.12+R;if(d>=r||y>2.3)continue;
          const v=(vx*ox+vz*oz)/d;x=o.post+ox/d*r;z=o.z+oz/d*r;if(v<0){if(v<-.7){w.x=x;w.y=y;w.z=z;w.cue('board',.4)}vx-=1.6*v*ox/d;vz-=1.6*v*oz/d}
        }
        if(roll){
          // The last bit of the way it rolls to where one can pick it up.
          const s=hypot(vx,vz),k=max(0,s-.8*STEP)/(s||1);vx*=k;vz*=k;
          const px=max(pen.x0-x,0)+min(pen.x1-x,0),pz=max(pen.z0-z,0)+min(pen.z1-z,0);let out=hypot(px,pz)>.004;x+=px*.05;z+=pz*.05;
          for(const o of rings){const ox=x-o.post,oz=z-o.z,d=hypot(ox,oz)||1e-3;if(d<.72){x+=ox/d*(.72-d)*.06;z+=oz/d*(.72-d)*.06;out=out||d<.715}}
          if(s<.04&&!out){w.dot(x,y,z);break}
        }
        w.dot(x,y,z)
      }
      w.vx=w.vy=w.vz=0
    },
    // Through the net: it is held for a moment and comes out below.
    net(o,vy=2){
      if(w.goal<0){w.goal=w.t;w.cue('swish')}
      const x=w.x,y=w.y,z=w.z,n=18;for(let i=1;i<=n;i++){const u=i/n;w.dot(mix(x,o.x,smooth(u*1.6)),y-.40*(1-pow(1-u,1.5))-.06*u,mix(z,o.z,smooth(u*1.6)))}
      w.ring[1]=w.t
    }};
  return w
}
const done=w=>{
  const n=w.xs.length-1,last=w.cues.length?w.cues:[];
  return {n,T:n*STEP,main:w.main,goal:w.goal,free:w.free,tip:w.tip,ring:w.ring,cues:last,end:{x:w.xs[n],z:w.zs[n]},
    // Where it is at that moment.
    at(t,o){
      const k=max(0,min(n,t/STEP)),i=min(n-1,Math.floor(k)),u=n?k-i:0,j=max(0,i);
      o.x=n?mix(w.xs[j],w.xs[j+1],u):w.xs[0];o.y=n?mix(w.ys[j],w.ys[j+1],u):w.ys[0];o.z=n?mix(w.zs[j],w.zs[j+1],u):w.zs[0];return o
    }}
};

// A throw at a hoop. `crown`: how high the head of whoever throws is, for the one that comes down on it.
export function shoot({x,y,z,hoop,out,seed,crown=1.33}){
  const w=pencil(x,y,z),o=rings[hoop]||rings[0],rnd=dice(seed),dx=x-o.x,dz=z-o.z,d=hypot(dx,dz)||1e-3,s=rnd()<.5?-1:1;
  // From the hoop to him, but never through the board: from behind it the ball comes in from above.
  let ux=dx/d,uz=dz/d;const behind=ux*o.dir<.12;if(behind){ux=o.dir*.6;uz=(uz<0?-1:1)*.8}
  const peak=behind?RIM+1.6:RIM+.52+.1*d,side=-uz;
  const what=ends[out]||'swish';
  const into=()=>{w.ring[0]=w.t;w.net(o);w.free=w.t;w.fall(ux*(.25+.5*rnd())+(rnd()-.5)*.9,-1.1,uz*.4+(rnd()-.5)*1.2)};
  if(what==='swish'){w.bow(o.x,RIM,o.z,peak);w.main=w.t;into()}
  else if(what==='bank'){
    w.bow(o.x-o.dir*.11,RIM+.46,o.z+(behind?0:max(-.14,min(.14,uz*.16))),peak+.1);w.main=w.t;w.cue('board',.7);w.ring[0]=w.t;w.bow(o.x,RIM,o.z,w.y+.06);into()
  }else if(what==='dance'||what==='tease'){
    // It dances on the ring: a hop, a hop, round and round, and everybody holds his breath.
    const a0=atan2(ux,uz),y0=RIM+R*.72;w.bow(o.x+ux*HOOP,y0,o.z+uz*HOOP,peak);w.main=w.t;w.cue('rim',1);w.ring[0]=w.t;
    const a1=a0+PI+.5*s;w.bow(o.x+sin(a1)*HOOP,y0,o.z+cos(a1)*HOOP,y0+.34);w.cue('rim',.6);
    const a2=a1+PI*.8*s;w.bow(o.x+sin(a2)*HOOP,y0-.02,o.z+cos(a2)*HOOP,y0+.13);w.cue('rim',.35);w.cue('spin');
    // If it falls outside, then to the front and never behind the board.
    const inn=what==='dance',last=o.dir*PI/2+(rnd()-.5)*1.5,rest=(s*(last-a2)%tau+tau)%tau,turns=rest+(rest>2.2?2*tau:3*tau),n=Math.round((2+.5*rnd())/STEP);
    // Up to `tip` both ways are the very same one: who blows at it in time makes a goal of it, see puff() in hoop.js.
    w.tip=w.t+.7*n*STEP;
    for(let i=1;i<=n;i++){
      // Slower and slower, and at the very end it makes up its mind.
      if(i===floor(n*.45))w.cue('spin',.7);
      const u=i/n,a=a2+s*turns*(1-pow(1-u,1.7)),e=smooth((u-.72)/.28),r=inn?HOOP*(1-.9*e):HOOP*(1+.95*e);
      w.dot(o.x+sin(a)*r,y0-.02+.012*sin(u*31)*(1-e)+(inn?-R*.7*e:.02*sin(e*PI)-.05*e),o.z+cos(a)*r)
    }
    if(inn)into();
    else{const q=hypot(w.x-o.x,w.z-o.z)||1,ax=(w.x-o.x)/q,az=(w.z-o.z)/q;w.ring[1]=w.t;w.cue('slip');w.free=w.t+.1;w.fall(ax*1.1,.2,az*1.1)}
  }else if(what==='stuck'){
    // Between the ring and the board, as if it were sitting in an armchair.
    w.bow(o.x-o.dir*.075,RIM+R*.86,o.z+.03*s,peak+.12);w.main=w.t;w.cue('stuck');w.ring[0]=w.t;
    const x0=w.x,y0=w.y,z0=w.z,n=Math.round(1.9/STEP);
    for(let i=1;i<=n;i++){const t=i*STEP,k=(t<.3?0:smooth((t-.3)/1.2))*.9+.1;w.dot(x0+o.dir*.016*k*sin(t*17),y0+.012*k*abs(sin(t*17)),z0+.04*k*sin(t*8.5));if(i===Math.round(.75/STEP)||i===Math.round(1.35/STEP))w.cue('creak')}
    w.bow(o.x,RIM,o.z,w.y+.07);into()
  }else if(what==='front'){
    w.bow(o.x+ux*(HOOP+.03),RIM+R*.6,o.z+uz*(HOOP+.03),peak-.12);w.main=w.t;w.cue('rim',1);w.ring=[w.t,w.t];w.free=w.t+.1;
    const v=1.3+.16*d,a=(rnd()-.5)*.9;w.fall((ux*cos(a)+side*sin(a))*v,2.7+.5*rnd(),(uz*cos(a)+ux*sin(a))*v)
  }else if(what==='board'){
    w.bow(o.x-o.dir*(behind?-.02:.11),RIM+.70,o.z+s*(.24+.25*rnd()),peak+.22);w.main=w.t;w.cue('board',1);w.ring=[w.t,w.t];w.free=w.t+.1;
    w.fall(o.dir*(2.5+.12*d+.6*rnd()),1.3,s*(.5+.8*rnd()))
  }else if(what==='air'){
    // From behind the board it only gets below it.
    const k=min(d*.45,.62+.4*rnd());if(behind)w.bow(x-dx*.35,1.5,z-dz*.35,2.02);else w.bow(o.x+ux*k,1.75,o.z+uz*k,min(peak-.3,RIM+.45));w.main=w.t;w.cue('whiff');w.ring=[w.t,w.t];w.free=w.t;w.fall(w.vx*.7,w.vy,w.vz*.7)
  }else if(what==='over'){
    // Over the board into the mesh of the fence, and that throws it back like a trampoline.
    const edge=o.dir>0?wall.x0:wall.x1;w.bow(edge,2.72,max(wall.z0+.4,min(wall.z1-.4,o.z-uz*.5+s*.3)),RIM+2.1);w.main=w.t;w.cue('fence',1.5);w.ring=[w.t,w.t];
    w.bow(o.x+o.dir*(4.2+2.4*rnd()),low,o.z+s*(1+1.6*rnd()),RIM+2.35);w.cue('thud',1);w.free=w.t;w.fall(w.vx*.8,-w.vy*.66,w.vz*.8)
  }else{
    // Straight up, and straight down again: plonk.
    w.bow(x+.02*s,crown+R*.9,z,max(y,crown)+1.25);w.main=w.t;w.cue('bonk');w.ring=[w.t,w.t];w.free=w.t+.35;const a=rnd()*tau;w.fall(sin(a)*.9,2.1,cos(a)*.9)
  }
  return done(w)
}
// To a friend, in a soft bow, from hand to hand. Has he gone away meanwhile, it bounces on.
export function toss({x,y,z,tx,ty,tz}){
  const w=pencil(x,y,z),d=hypot(tx-x,tz-z);w.bow(tx,ty,tz,max(y,ty)+.28+.075*d);w.main=w.goal=-1;w.free=w.arrive=w.t;w.ring=[w.t,w.t];w.fall(w.vx*.6,w.vy,w.vz*.6);const p=done(w);p.arrive=w.arrive;return p
}
// It drops, or it is pushed.
export function drop({x,y,z,vx=0,vy=0,vz=0}){const w=pencil(x,max(low,y),z);w.free=.25;w.fall(vx,vy,vz);return done(w)}
