import {run as slope,heightAt} from './terrain.js';
import {clamp,turn} from '../navigation.js';
import {plain} from './antics.js';

// «Горка»: where the ring is at every moment and how each of them looks on it, from the first
// wiggle up there to the surprise in the soft heap at the bottom. Rules, buttons and players are
// in sled.js, polygons in sled-parts.js. No page and no three in here, a test plays it in Node.
//
// Everything is told in the measure of the hill: `s` metres on from the middle of the heap (above
// it is less than zero), `u` metres to the left of whoever goes down, `h` turned from straight
// down, `y` over the ground. place() makes a point of the yard out of it.
const {PI,sin,cos,abs,min,max,hypot,atan2,sqrt,pow,exp,floor}=Math,tau=2*PI;
export const ground=heightAt;
export const smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};
export const go=(t,a,b)=>smooth((t-a)/(b-a));
export const line=(t,a,b)=>clamp((t-a)/(b-a),0,1);
export const bump=(t,a,b)=>t<=a||t>=b?0:sin(PI*(t-a)/(b-a));
export const hold=(t,a,b,e=.18,l=e)=>smooth((t-a)/e)*smooth((b-t)/l);
export const mix=(a,b,k)=>a+(b-a)*k;
const spring=(x,f=13,d=5)=>x<=0?0:1-exp(-d*x)*cos(f*x);

// ---- The way down
const dx=slope.to.x-slope.from.x,dz=slope.to.z-slope.from.z;
export const long=hypot(dx,dz),ux=dx/long,uz=dz/long,down=atan2(ux,uz);
const lx=cos(down),lz=-sin(down);
// The heap lies where the run is over, a little across. `top`: where the ring waits.
const mid=long+1.75;
export const heap={x:slope.from.x+ux*mid,z:slope.from.z+uz*mid,along:1.3,across:1.75,h:.74};
export const top=-.95-mid,rest={big:[top,0],small:[top-.55,-1.75]};
export function place(s,u,o){o.x=heap.x+ux*s+lx*u;o.z=heap.z+uz*s+lz*u;return o}
export const sOf=(x,z)=>(x-heap.x)*ux+(z-heap.z)*uz,uOf=(x,z)=>(x-heap.x)*lx+(z-heap.z)*lz;
export const at=(s,u)=>place(s,u,{x:0,z:0});
// How far out of the middle of the heap: 1 on its edge.
export function rim(x,z){
  const p=sOf(x,z)/heap.along,q=uOf(x,z)/heap.across,a=atan2(p,q);
  return hypot(p,q)/(1+.05*sin(3*a+1.4)+.035*sin(5*a+.6))
}
export function mound(x,z){const r=rim(x,z);return r>=1?0:heap.h*pow(1-pow(r,2.2),1.25)*(1+.07*sin(x*3.1+z)+.05*sin(z*4.3-x*1.7))}
const moundAt=(s,u)=>mound(heap.x+ux*s+lx*u,heap.z+uz*s+lz*u);

// How far one has got t seconds after the push. Worked out once, the same on every screen.
const STEP=1/60,way=[top];
for(let s=top,v=.75;s<3;){v+=(s<-4.4?2.3*(1-pow(v/5.25,3)):-(v-4.6)*1.5)*STEP;s+=v*STEP;way.push(s)}
export const reached=t=>{const k=clamp(t/STEP,0,way.length-1.001),i=floor(k);return way[i]+(way[i+1]-way[i])*(k-i)};
export const when=s=>{let a=0,b=way.length-1;while(b-a>1){const m=a+b>>1;way[m]<s?a=m:b=m}return a*STEP};
export const speedAt=t=>(reached(t+.02)-reached(t-.02))/.04;

// ---- The moments: on they flop, a wiggle, a look into the deep, and off.
export const PUSH=1.35,HOP=.52;
export const cards=['heads','solo','pile','spin','alone','race'];
export const lasts=[4.7,4.7,5.0,5.0,5.2,4.8];
// Where each surprise takes over from the ride.
const from=[-2.05,-2.05,-2.05,-7,-6.4,-3.1];
export const endsAt=card=>when(from[card]);
// Small humps that everybody knows by now: where, how high, how long in the air.
const humps=[[6.2,.15,.42],[12.2,.36,.62],[17.4,.17,.42]].map(([s,h,T])=>({t:when(top+s),h,T}));
export const ownHops=t0=>humps.filter(q=>q.t>t0+.2).map(q=>({t:q.t,h:q.h,T:q.T,by:''}));
export function hopAt(list,t,o){
  o.y=0;o.w=-1;o.h=0;o.since=9;
  for(const q of list){const w=(t-q.t)/q.T;if(w>=0&&w<1){o.y=4*q.h*w*(1-w);o.w=w;o.h=q.h}else if(w>=1)o.since=min(o.since,t-q.t-q.T)}
  return o
}

// ---- Who sits where. x to the left, z ahead, y over the ground, all from the middle of the ring.
// In summer it is a big flat piece of cardboard, there they sit in a row. Lili looks over the girl's
// right shoulder, on the side of the lens: from the front one sees all their faces side by side.
const winterSeats={girl:[0,.13,-.27,'girl'],behind:[-.21,.36,-.70,'behind'],bow:[-.05,.40,.60,'bow'],dog:[0,.15,-.20,'captain'],king:[0,.27,-.06,'king'],mast:[0,.38,-.62,'mast'],small:[0,.20,-.02,'king']};
const summerSeats={girl:[0,.045,-.26,'girl'],behind:[-.21,.05,-.69,'behind'],bow:[.03,.05,.44,'bow'],dog:[0,.05,-.18,'captain'],king:[0,.05,.0,'king'],mast:[0,.05,-.72,'mast'],small:[0,.045,0,'king']};
export function seatsOf(crew,winter,small){
  const S=winter?winterSeats:summerSeats,out={},g=crew.indexOf('girl')>=0,d=crew.indexOf('dog')>=0,cats=crew.filter(h=>h==='cat'||h==='red');
  if(small){const [x,y,z]=S.small;for(const h of crew)out[h]=[x,h==='girl'?y-.08:y,z-(h==='girl'?.12:0),h==='girl'?'girl':h==='dog'?'captain':'king'];return out}
  if(g)out.girl=S.girl;if(d)out.dog=g?S.behind:S.dog;
  if(cats[0])out[cats[0]]=g?S.bow:d?S.mast:S.king;
  // Two cats: the second one is the king of the small one, which is hooked on behind.
  if(cats[1])out[cats[1]]=S.small;
  return out
}
export const tailed=crew=>crew.indexOf('cat')>=0&&crew.indexOf('red')>=0;

// ---- Poses. `o` is where he is, `o.f` what his face and his limbs do (see `plain` in antics.js).
const blank={s:0,u:0,y:0,h:0,pace:0,air:false,v:0,tilt:0,bank:0,tumble:0,flop:0,creep:0,wiggle:0,perk:0,white:0,dizzy:0,snow:0,spray:0,impact:0,floor:0,windup:0,rein:0};
export const pose=()=>Object.assign({f:Object.assign({},plain)},blank);
export const fresh=o=>{for(const k in blank)o[k]=blank[k];for(const k in plain)o.f[k]=0;o.f.k=1;return o};
// `roll`: round its own middle, before anything else.
export const ringPose=()=>({s:0,u:0,y:0,h:0,tilt:0,bank:0,roll:0,squash:0});

// The ring on its way, t seconds after they have made up their minds.
const air={y:0,w:-1,h:0,since:9};
export function ringRide(r,q){
  const t=r.t-r.wait,go2=t>0;
  q.s=go2?reached(t+r.skip):r.s0;q.u=r.u;
  hopAt(r.hops,t+r.skip,air);
  const lean=clamp(r.vu*.11,-.24,.24),yaw=go2?atan2(r.vu,max(2,speedAt(t+r.skip)))*.9:0;
  // Before it goes off everybody wiggles, and the ring wiggles with them.
  const eager=hold(r.t,.12,r.wait,.15,.12)*(r.wait>.5?1:0);
  q.h=(go2?spinOf(r,t+r.skip):0)+yaw+.10*sin(r.t*13)*eager;
  q.y=air.y;q.bank=-lean+.05*sin(r.t*13+.7)*eager+(air.w>=0?.05*sin(air.w*PI)*r.turn:0);
  q.tilt=air.w>=0?.32*(air.w-.42)*min(1,air.h*3.5):go2?.03*sin(t*9):.10*bump(r.t,r.wait-.22,r.wait+.35)-.05*eager;
  q.squash=air.w>=0?-.35*sin(PI*min(1,air.w*2.4)):.9*exp(-6*air.since)*cos(17*air.since)+(go2?.05*sin(t*23):.12*abs(sin(r.t*13))*eager);
  return q
}
// Once round on the way, slowly: then one sees all the faces.
export const spinOf=(r,t)=>(r.tail?0:r.turn*tau*go(t,r.skip+(r.wait>.5?1.55:.9),r.skip+(r.wait>.5?3.9:2.9)))+.16*sin(t*1.9)*min(1,t);

// A seat on the ring q as it lies right now.
export function seated(q,seat,o){
  const [x,y,z]=seat,c=cos(q.h),n=sin(q.h);
  o.u=q.u+c*x+n*z;o.s=q.s-n*x+c*z;o.y=q.y+y*(1-.10*q.squash)-z*sin(q.tilt)+x*sin(q.bank);o.h=q.h;o.tilt=q.tilt;o.bank=q.bank;return o
}
// What each of them does with his arms and paws up there. `t` runs, `b` is how he feels: brave 0…1.
export function hold2(kind,h,o,t,winter,crew){
  const f=o.f;
  if(kind==='girl'){
    f.seat=1;
    // The handles left and right of her. On the cardboard she holds the rope like the reins of a horse.
    if(winter){f.right=f.left=1;f.rx=-.33;f.lx=.33;f.ry=f.ly=.35;f.rz=f.lz=.06;f.fist=0}
    else{f.right=f.left=1;f.rx=-.13;f.lx=.13;f.ry=f.ly=.36;f.rz=f.lz=.33;f.fist=0;o.rein=1}
  }else if(kind==='behind'){f.sit=1;f.hands=1;f.hh=winter?.19:.40;f.hd=.36;f.neck=.25;f.hx=.06}
  else if(kind==='captain'){f.sit=1;f.hands=1;f.hh=winter?.29:.12;f.hd=winter?.40:.34;f.neck=.5}
  else if(kind==='bow'){f.sit=1}
  else if(kind==='king'){f.sit=1;f.neck=.3}
  else if(kind==='mast'){f.rear=.9;f.hands=1;f.hh=winter?.40:.62;f.hd=.34}
}

// She is quicker without a ring: off it, past it on the outside, and there she stands before anybody else.
const RUN=2.7;
function gallop(r,t,o,q){
  // She jumps off where her seat is at that moment. The ring turns on without her.
  const [sx,,sz]=r.seats.dog,h1=spinOf(r,r.end-RUN+r.skip)+q.h-spinOf(r,r.t-r.wait+r.skip);
  const f=o.f,s0=reached(r.end-RUN+r.skip)-sin(h1)*sx+cos(h1)*sz,u0=q.u+cos(h1)*sx+sin(h1)*sz,S=stands[5].dog,k=line(t,0,.52),w=line(t,.52,RUN-.22),lane=-1.62;
  for(const n in f)f[n]=0;const s=mix(s0+.52*5*k,S[0],w*(.62+.38*w)),u=k<1?mix(u0,lane,smooth(k)):mix(lane,S[1],go(w,.7,1)),was=w<1?1:0;
  o.s=s;o.u=u;o.y=k<1?mix(o.y,0,k)+1.5*k*(1-k):.10*abs(sin(t*10.5))*was;o.air=k<1;o.v=0;o.tilt=o.bank=0;o.pace=k<1?0:6.2*hold(t,.50,RUN-.12,.1,.2);
  o.h=k<1?-.25*sin(PI*k):PI*.80*go(t,RUN-.30,RUN-.02);f.k=1;f.tongue=.9*go(t,.4,.6);f.mouth=.5;f.wind=.75*was*go(t,.3,.5);f.wide=1-go(t,.3,.6);
  // A look back over the shoulder as she goes past: are you coming?
  f.hy=.55*hold(t,1.0,1.6,.15);f.bow=.9*go(t,RUN-.12,RUN)
}
// On the way: what it does to them. `i` is his place in the row, so that nobody does it all at once.
export function riding(r,h,q,o,winter){
  const seat=r.seats[h],kind=seat[3],f=o.f,i=r.crew.indexOf(h),t=r.t-r.wait,girl=h==='girl',dog=h==='dog';
  seated(q,seat,o);hold2(kind,h,o,r.t,winter,r.crew);
  if(dog&&cards[r.card]==='race'&&t>r.end-RUN){gallop(r,t-r.end+RUN,o,q);return}
  const eager=hold(r.t,.12,r.wait,.15,.12)*(r.wait>.5?1:0),gulp=hold(r.t,r.wait-.66,r.wait+.10,.16,.1),off=go(t,0,.35),fast=clamp(speedAt(max(0,t)+r.skip)/5.5,0,1)*(t>0?1:0);
  // A wiggle with the bottom. The back goes the other way.
  o.bank+=.12*sin(r.t*13+2.6+i*.4)*eager;o.y+=.018*abs(sin(r.t*13+i))*eager;f.hz=-.10*sin(r.t*13+2.2+i*.4)*eager;
  hopAt(r.hops,t+r.skip-.03-.03*i,air);const w=air.w,up=w>=0?sin(PI*w):0,big=min(1,air.h*3.2),thump=exp(-7*air.since)*cos(15*air.since)*(air.since<1?1:0);
  // Off the seat they go when it falls away under them, and down again a moment later.
  o.y+=.30*air.h*up*(w>.3?1:.4);o.tilt+=w>=0?.10*sin(PI*w)*(i%2?1:-1):0;
  const lean=clamp(r.vu*.16,-.34,.34);o.bank+=-lean*.7;f.hz+=lean*.35;
  const joy=off*(.55+.45*sin(t*5+i*1.7)),fly=up*big,down2=max(0,thump);
  f.wide=max(gulp,.35*off,fly);f.squash=-.35*fly+.5*down2;f.wind=fast;f.hx+=.26*gulp-.10*off*(1-gulp)-.16*fly;f.hy=.16*sin(t*2.3+i*2)*off*(1-fly);
  if(girl){
    f.lean=.30*gulp-.36*bump(t,-.12,.42)-.16*fast+.3*bump(r.t,r.wait-.24,r.wait);f.laugh=max(.6*joy*(1-fly),.25*eager);f.mouth=max(.9*fly,.8*bump(t,.0,.9));
    // Arms up in the air, every time.
    const k=smooth(fly*1.6)*(big>.55?1:.0);if(k>0){f.rx=mix(f.rx,-.24,k);f.lx=mix(f.lx,.24,k);f.ry=f.ly=mix(f.ry,.80,k);f.rz=f.lz=mix(f.rz,.02,k);f.flat=k}
  }else if(dog){
    f.wag=.9;f.mouth=max(.35,.75*fly,.8*bump(t,0,.8));f.tongue=max(.3,.9*off);f.lap=.5*sin(t*15);f.neck=max(f.neck,.35*gulp);if(kind==='behind')f.hz+=.14
  }else{
    f.droop=.9*fast;f.wag=.5*off;f.puff=.75*max(fly,bump(t,.0,.8));f.mouth=max(.85*fly,.8*bump(t,.05,.75));f.shut=.8*down2;f.wide*=1-.6*down2
  }
  o.air=false;o.pace=0
}

// ---- What happens at the bottom. `e` runs since the surprise has taken over, `r.hit` is how the ring
// came in, `r.was[h]` where each of them was on it. Every film ends with everybody on his own feet.
const order=['girl','dog','cat','red'],isCat=h=>h==='cat'||h==='red';
// From a to b in a curve that rises `high` over the straight line. Points are [s,u,y].
function fly(o,e,a,b,T0,T,high){
  const w=line(e,T0,T0+T);o.s=mix(a[0],b[0],w);o.u=mix(a[1],b[1],w);o.y=mix(a[2],b[2],w)+4*high*w*(1-w);o.air=w>0&&w<1;o.v=(b[2]-a[2]+4*high*(1-2*w))/T;return w
}
// Everything that hangs on them flies off. The girl laughs, and wipes her sleeve.
function shake(h,o,e,T=.95){
  if(e<0)return;const f=o.f;f.k=max(f.k,1);
  if(h==='girl'){const l=hold(e,0,T,.12,.2);f.brush=line(e,.05,T-.1);f.laugh=max(f.laugh,.85*l);const k=1-go(e,.2*T,.8*T);o.white*=k;o.snow*=k;return}
  // Once it is off it stays off.
  if(e>=T){o.white=o.snow=0;return}
  f.twist=line(e,0,.84*T);f.puff=max(f.puff,go(e,.78*T,.84*T));f.wag=go(e,.8*T,.9*T);f.sit*=1-go(e,0,.1);f.mouth=.4*go(e,.84*T,.92*T);
  o.spray=line(e,0,.84*T);const left=1-go(e,.25*T,.6*T);o.white*=left;o.snow*=left
}
// The girl hops down: knees up, arms out, hair behind her.
function leapt(f,w){const k=w>0&&w<1?sin(PI*w):0;if(k<=0)return;f.right=f.left=max(f.right,k);f.rx=-.33;f.lx=.33;f.ry=f.ly=.76;f.rz=f.lz=.10;f.flat=k;f.seat=max(f.seat,.42*k);f.mouth=max(f.mouth,.6*k)}
const laughAt=(h,f,k,e)=>{if(h==='girl'){f.laugh=max(f.laugh,k)}else{f.shut=max(f.shut,.95*k);f.mouth=max(f.mouth,.4*k);f.wag=max(f.wag,k);f.hz+=.10*sin(e*13+(isCat(h)?1:0))*k}};
// Where they stand at the end, one beside the other, their faces to whoever looks on.
const stands=[
  {girl:[2.15,.15],dog:[2.3,-.72],cat:[2.4,.92],red:[2.95,.3]},
  {girl:[3.3,1.2],dog:[3.95,-.25],cat:[3.1,-1.15],red:[2.2,-.4]},
  {girl:[2.5,.15],dog:[2.7,-.85],cat:[2.75,1.0],red:[3.3,.2]},
  {girl:[-2.75,-1.62],dog:[-1.62,-1.72],cat:[-3.72,-1.42],red:[-4.25,-.45]},
  {girl:[-3.2,.08],dog:[-2.85,-1.05],cat:[-2.55,1.35],red:[-3.75,1.35]},
  {girl:[-2.35,-1.62],dog:[-1.15,-1.95],cat:[-3.25,-1.45],red:[-4.0,-.75]}
];
export const standOf=(card,h)=>stands[card][h];
const watchers=(r,h)=>r.crew.filter(q=>q!==h);
// Who goes on alone when the ring stops: Lili of course, or the last one in the row.
export const slider=crew=>crew.indexOf('dog')>=0?'dog':crew[crew.length-1];
// Their heads come out one after the other, the girl last of all.
const popsUp=crew=>['dog','red','cat','girl'].filter(h=>crew.indexOf(h)>=0);
export const popTime=k=>1.18+.47*k;
const burrow={girl:[-.05,.04,-.80],dog:[.18,-.74,-.28],cat:[.22,.78,-.12],red:[-.30,1.22,-.12]};
const poke={girl:.60,dog:.35,cat:.25,red:.25};

// The ring itself, once the ride is over.
export function ringEnd(r,q){
  const e=r.e,c=cards[r.card],a=r.hit;q.s=a.s;q.u=a.u;q.y=a.y;q.h=a.h;q.tilt=0;q.bank=0;q.roll=0;q.squash=0;
  if(c==='heads'){
    // It runs up the heap a little and stays there, askew.
    const w=1-pow(1-line(e,0,.34),2.2);q.s=mix(a.s,-1.42,w);q.tilt=-.36*go(e,0,.26)+.10*exp(-5*max(0,e-.3))*sin(16*max(0,e-.3));q.y=mix(a.y,.16,w);q.squash=.7*bump(e,.08,.36)-.4*bump(e,.36,.6)
  }else if(c==='solo'){
    // Its nose digs in, its back goes up: whoever sits there goes on.
    const w=1-pow(1-line(e,0,.2),2);q.s=mix(a.s,-1.72,w);q.tilt=.34*bump(e,.02,.46)-.10*exp(-5*max(0,e-.4))*sin(15*max(0,e-.4));q.y=mix(a.y,.05,w)+.10*bump(e,.02,.46);q.squash=.8*bump(e,0,.3)
  }else if(c==='pile'){
    // Up into the sky it goes, over and over, and comes down on all of them.
    const T0=.06,T=1.72,w=line(e,T0,T0+T);const P=pileAt(r);
    q.s=mix(a.s+.35*go(e,0,.1),P[0]+.02,w);q.u=mix(a.u,P[1],w);const rest=ringOver(r);q.y=mix(a.y,rest,w)+4*2.35*w*(1-w);q.tilt=-2*tau*smooth(w);q.h=a.h+((roof(r)?PI:tau)-a.h)*w;
    if(w>=1){const s=e-T0-T;q.tilt=.10*exp(-3.4*s)*sin(11*s)-.05;q.bank=.09*exp(-3*s)*cos(12*s);q.squash=.9*exp(-6*s)*cos(16*s);
      // Cardboard does not go round anybody. It is a roof over their heads, till she pushes it off.
      if(roof(r)){const off=go(e,3.72,4.12),k=1-off;q.tilt=(q.tilt+.16)*k;q.bank=q.bank*k+.5*bump(e,3.72,4.12);q.u+=1.95*off;q.y=mix(rest,0,off*off)+.12*bump(e,3.72,4.0);return q}
      const drop=go(e,3.95,4.2);q.y=mix(rest,0,drop)+.05*bump(e,4.2,4.4);q.tilt*=1-drop;q.bank*=1-drop}
  }else if(c==='spin'){
    const w=line(e,0,2.15),s=1-pow(1-w,2.1);q.s=mix(a.s,-2.62,s);q.u=mix(a.u,0,go(e,0,1.8))+.34*sin(e*3.4)*(1-w)*w*3;q.h=a.h+r.turn*3*tau*(.5*w+.5*smooth(w));q.bank=.09*r.turn*(1-w)+.06*exp(-4*max(0,e-2.15))*sin(18*max(0,e-2.15));q.squash=.10*sin(e*21)*(1-w)
  }else if(c==='alone'){
    aloneRing(r,e,q)
  }else{
    // Sideways it stops, their faces to her, and a wave of all that lies there goes over somebody.
    const w=1-pow(1-line(e,0,.52),2);q.s=mix(a.s,-2.35,w);q.h=a.h-PI/2*go(e,0,.42);q.bank=.22*bump(e,.05,.62);q.squash=.6*bump(e,.38,.7)
  }
  return q
}
// Over the heap, through the air, upright round it like a wheel, and down like a coin on the table.
const aloneTo=r=>{const h=r.crew.indexOf('cat')>=0?'cat':r.crew.indexOf('red')>=0?'red':r.crew.indexOf('dog')>=0?'dog':'girl';return stands[4][h]};
function aloneRing(r,e,q){
  const a=r.hit,up=1.02,t1=1.12,t2=1.66,t3=3.05,t4=4.0,to=aloneTo(r),big=.945;
  q.h=a.h;
  if(e<t1){const w=e/t1;q.s=mix(a.s,.42,w*(1.12-.12*w));q.u=a.u*(1-w);const m=moundAt(q.s+.35,q.u),n=moundAt(q.s-.35,q.u);q.y=mix(0,max(m,n,moundAt(q.s,q.u)),.96);q.tilt=-atan2(m-n,.7)*.9;q.squash=.4*bump(e,.55,.8);return}
  if(e<t2){const w=(e-t1)/(t2-t1);q.s=mix(.42,2.35,w);q.u=0;q.y=mix(moundAt(.42,0)*.96,big,w)+4*.62*w*(1-w);q.bank=PI/2*go(w,.1,.85);q.tilt=.5*w*(1-w);q.h=a.h*(1-w);q.roll=2*w;return}
  if(e<t3){
    // Half round the heap, leaning into the bend.
    const w=(e-t2)/(t3-t2),v=w*(1.15-.15*w),p=v*PI,S=2.35,U=2.75,k=smooth(line(w,.55,1));q.s=mix(S*cos(p),to[0],k);q.u=mix(U*sin(p),to[1],k);
    q.y=big+.07*abs(sin(e*13))*(1-w);q.h=PI*smooth(v);q.bank=PI/2-.26*sin(PI*w);q.roll=2+7.5*w;return
  }
  // It cannot make up its mind which way to fall.
  const w=line(e,t3,t4),b=PI/2*(1-pow(w,1.6)),s=(e-t3);q.s=to[0];q.u=to[1];q.h=PI+9*w*w*1.6;q.bank=b;q.y=max(0,big*sin(b));q.roll=9.5+2*w;if(w>=1){q.bank=0;q.y=0;q.squash=.6*exp(-6*(s-(t4-t3)))*cos(18*(s-(t4-t3)))}
}
const pileAt=r=>[1.95,r.crew.indexOf('girl')>=0?0:-.05];
const roof=r=>r.summer&&r.crew.indexOf('girl')>=0,ringOver=r=>roof(r)?.80:r.crew.length>1?.15:.02;

// Everybody else. The words for face and limbs are laid by hand for each of them.
const ringNow=ringPose();
export function ending(r,h,q,o,winter){
  const e=r.e,c=cards[r.card],f=o.f,a=r.was[h],A=[a.s,a.u,a.y],i=r.crew.indexOf(h),girl=h==='girl',dog=h==='dog',cat=isCat(h),end=lasts[r.card],S=stands[r.card][h],alone=r.crew.length===1;
  o.h=a.h;f.k=1;
  if(c==='heads'){
    const p=burrow[h],row=popsUp(r.crew),n=row.indexOf(h),T0=.03+.05*i,T=.5,pop=popTime(n),m=moundAt(p[0],p[1]),deep=min(p[2],m-(girl?1.50:dog?1.10:.75)),high=m-poke[h],last=popTime(row.length-1)+.3,leave=last+.62+.13*n,off=.42;
    if(e<T0+T){
      const w=fly(o,e,A,[p[0],p[1],deep],T0,T,girl?.72:.95);f.wide=1;f.mouth=.9;f.wind=1-w;o.h=a.h*(1-w);
      if(girl){o.tilt=1.15*smooth(w);f.right=f.left=1;f.flat=1;f.rx=-.26;f.lx=.26;f.ry=f.ly=1.12;f.rz=f.lz=.16;f.seat=1-go(w,0,.4)}else{o.tumble=smooth(w);if(dog){f.rear=.3}else f.puff=.8}
      return
    }
    o.s=p[0];o.u=p[1];o.h=0;
    if(e<pop){o.y=deep;f.shut=1;return}
    const s=e-pop,up=spring(s*1.15,15,6);
    if(e<leave){
      o.y=mix(deep,high,min(1.12,up))+.02*sin(e*3+i);o.white=.95;o.snow=.7;
      const look=girl?0:hold(s,.22,.50,.07)*.55-hold(s,.50,.80,.07)*.55,burst=row[row.length-1]!==h?go(e,popTime(row.length-1)-.04,popTime(row.length-1)+.12):0,side=p[1]>0?-1:1;
      f.wide=max(hold(s,.12,.9,.08),burst*(1-go(e,last+.02,last+.2)));f.hy=look*(1-burst)+.75*side*burst*(1-go(e,last+.25,last+.45));f.hz=.10*side*burst;f.hx=-.06;
      const glad=go(e,last+.05,last+.25);
      if(girl){
        // Up she shoots with both arms in the air.
        const w=max(0,1-go(s,.75,1.05));f.right=f.left=1;f.flat=w;f.rx=-mix(.16,.27,w);f.lx=mix(.16,.27,w);f.ry=f.ly=mix(.78,1.16,w)+.03*sin(e*12)*w;f.rz=f.lz=mix(.20,.06,w);f.mouth=.95*(1-go(s,.3,.6));f.laugh=max(.9*go(s,.3,.55),glad*(.7+.3*sin(e*9)));f.hx=-.12*w
      }else{f.sit=1;f.neck=.45*go(s,0,.2);f.squash=-.4*bump(s,0,.3);if(dog){f.tongue=.7*go(s,.35,.6);f.mouth=.5*f.tongue}else{f.droop=.5*(1-go(s,.1,.25));f.shut=.9*(hold(s,.32,.40,.03)+hold(s,.46,.54,.03))}laughAt(h,f,glad,e)}
      return
    }
    // Over the edge and down in front of it.
    const w=fly(o,e,[p[0],p[1],high],[S[0],S[1],0],leave,off,.34);f.k=1;o.white=.95;o.snow=.7;f.mouth=.4;o.impact=w>=1?.235*(1-go(e,leave+off,leave+off+.2)):0;if(girl){f.laugh=.6;f.right=f.left=1-w;f.rx=-.24;f.lx=.24;f.ry=f.ly=1.0;f.rz=f.lz=.1;f.seat=.42*sin(PI*w)}
    shake(h,o,e-leave-off-.05,min(1.0,end-leave-off-.1));return
  }
  if(c==='solo'){
    const me=slider(r.crew)===h;
    if(me){
      const T0=.07,T=.62,on=T0+T,far=S[0];
      if(e<on){const w=fly(o,e,A,[1.5,a.u*.5,0],T0,T,.72);o.h=a.h*(1-w);f.wide=1;f.mouth=.9;f.wind=1;f.splat=go(w,.05,.6);o.flop=cat?go(w,.1,.6):0;o.tilt=-.25*bump(w,0,.7)+.16*bump(w,.6,1);if(girl){f.seat=1;arms(f,1);o.tilt=0}return}
      // On the belly, all four from him, round and round, and nobody can do anything about it.
      const w=line(e,on,on+1.95),k=1-pow(1-w,2.3),s=e-on;o.s=mix(1.5,far,k);o.u=mix(a.u*.5,S[1],k);o.h=r.turn*2*tau*(1-pow(1-w,1.9));o.bank=.05*sin(e*9)*(1-w);
      const rise=go(e,3.12,3.42),still=go(e,on+1.6,on+2.0);
      f.wind=1-go(w,.3,.8);f.wide=1-rise;f.squash=.5*bump(s,-.02,.24);f.mouth=.55;f.hx=-.12;
      if(girl){f.seat=1-rise;arms(f,(1-still)*1);f.laugh=.95;o.y=0}
      else if(dog){f.splat=1-rise;f.tongue=.8;f.lap=.5*sin(e*9)*(1-still);f.wag=still;f.hz=.22*hold(e,on+1.75,3.1,.12)*sin((e-on)*2.2);f.wide=max(0,1-go(e,on+2.05,on+2.2));f.shut=.9*(hold(e,on+1.72,on+1.80,.03)+hold(e,on+1.92,on+2.0,.03))}
      else{o.flop=1-rise;f.k=1;f.hz=.15*sin(e*3);f.wide=1-rise;f.shut=.9*(hold(e,on+1.72,on+1.80,.03)+hold(e,on+1.92,on+2.0,.03))}
      o.snow=.55*go(e,on,on+.6);o.white=.5*go(e,on,on+.4);shake(h,o,e-3.45);return
    }
    // The others stay where they are, with their mouths open.
    seated(q,r.seats[h],o);hold2(r.seats[h][3],h,o,e,winter,r.crew);const out=2.45+.16*i,l=slider(r.crew),lx=S;
    if(e<out){
      const jerk=bump(e,.02,.42);o.tilt+=.34*jerk;f.wide=1-go(e,1.7,1.95);f.mouth=.75*hold(e,.05,1.0,.1);f.hx=.25*jerk-.05;f.hz=.05*sin(e*4+i);if(cat){f.puff=hold(e,.02,.9,.05,.3);f.neck=.4}
      // Heads go round with her.
      f.hy=.20*sin(e*8)*hold(e,.8,2.0,.2);laughAt(h,f,go(e,1.7,2.0),e);if(girl&&e>1.7){f.right=f.left=1}return
    }
    const top=[-.05,mix(o.u,S[1],.5)*.6,0];top[2]=moundAt(top[0],top[1])-.10;const from2=[o.s,o.u,o.y],m1=out+.42,m2=m1+.10,m3=m2+.44;o.tilt=o.bank=0;f.k=1;f.laugh=girl?.7:0;f.hands=f.right=f.left=f.sit=o.rein=0;f.seat=girl?1-go(e,out,out+.2):0;o.h*=1-go(e,out,m1);if(girl)leapt(f,e<m2?line(e,out,m1):line(e,m2,m3));
    if(e<m2){fly(o,e,from2,top,out,m1-out,.42);o.impact=e>m1?.2:0}else{const w=fly(o,e,top,[S[0],S[1],0],m2,m3-m2,.30);o.impact=w>=1?.235*(1-go(e,m3,m3+.2)):0}
    if(!girl)f.wag=1;const t=e-m3;if(t>0){f.hy=(S[1]>0?-1:1)*.5*hold(t,.05,.9,.15);laughAt(h,f,hold(t,.1,1.1,.15),e)}return
  }
  if(c==='pile'){
    const P=pileAt(r),hasGirl=r.crew.indexOf('girl')>=0,cats=r.crew.filter(isCat),crown=cats.length&&r.crew.length>1?cats[cats.length-1]:'',ringDown=1.78;
    const bottom=girl||!hasGirl&&dog||alone;
    if(h===crown){
      // The smallest one comes last, and there is only one place left.
      const T0=.10,T=2.05,at2=hasGirl?[P[0]-(roof(r)?.10:.03),P[1],crownY(r,e)]:[P[0]-.12,P[1],.36],leave=3.42;
      if(e<leave){const w=fly(o,e,A,at2,T0,T,2.2);o.tumble=2*smooth(w);o.h=a.h*(1-w);f.wide=1-go(e,3.05,3.2);f.sit=go(w,.75,1);f.puff=1-go(e,2.5,2.9);f.mouth=.7*(1-w);const s=e-T0-T;f.squash=.6*bump(s,0,.22);f.shut=.95*hold(s,.55,.64,.03)+.95*hold(s,.74,.83,.03);f.hy=.35*hold(s,.2,.5,.08);if(s>.9)laughAt(h,f,go(s,.9,1.1),e);return}
      const w=fly(o,e,at2,[S[0],S[1],0],leave,.46,.24);f.sit=0;o.impact=w>=1?.235*(1-go(e,leave+.46,leave+.66)):0;f.wag=1;shake(h,o,e-leave-.55,.85);return
    }
    if(bottom){
      const T0=.03,T=.70,w=fly(o,e,A,[P[0],P[1],0],T0,T,1.05),s=e-T0-T;o.h=a.h*(1-w);
      if(!girl){
        const up=go(e,3.7,4.0);o.tumble=smooth(w);o.flop=cat?go(w,.7,1)*(1-up):0;f.splat=go(w,.6,1)*(1-up);f.wide=max(1-w,hold(s,.0,.6,.1),hold(e,ringDown,ringDown+.5,.05));f.shut=.9*bump(s,0,.3);f.squash=.5*bump(s,0,.25)+.6*bump(e,ringDown,ringDown+.3);f.mouth=.5;f.tongue=dog?.6*go(s,.4,.6):0;f.hx=-.15;laughAt(h,f,hold(e,2.7,3.7,.2),e);
        const m=fly2(o,e,S,4.02,.3);if(m>0){shake(h,o,e-4.32,.62)}o.snow=.5*go(s,0,.2);return}
      // Down on her bottom, legs in the air for a moment.
      const rise=go(e,3.95,4.3);f.seat=mix(go(e,0,.1),1-rise,go(e,3.9,3.95));o.tilt=-.35*bump(w,.2,1)-.30*bump(s,0,.34);arms(f,(1-go(s,.05,.3))*(1-rise));f.wide=max(1-w,hold(s,.02,.5,.08))*(1-go(e,2.35,2.5));f.mouth=max(.9*(1-w),.7*hold(e,ringDown-.25,ringDown+.35,.1));
      // She sees it coming.
      f.hx=-.55*hold(e,1.05,ringDown-.02,.18,.08)+.22*bump(e,ringDown,ringDown+.3)-.22*hold(e,2.2,3.3,.12);f.squash=.55*bump(s,0,.26)+.6*bump(e,ringDown,ringDown+.3)+(crown?.5*bump(e,2.15,2.4):0);f.shut=.95*hold(e,ringDown-.05,ringDown+.22,.06);
      f.laugh=.95*hold(e,2.55,end,.2);const k=hold(e,ringDown+.3,3.9,.2);f.right=max(f.right,k);f.left=max(f.left,k);if(k>0){f.rx=mix(f.rx,-.30,k);f.lx=mix(f.lx,.30,k);f.ry=f.ly=mix(f.ry,.50,k);f.rz=f.lz=mix(f.rz,.22,k);f.flat*=1-k}
      if(e>4.3)leapt(f,fly2(o,e,S,4.34,.36));return
    }
    // Beside her on their bellies, their noses out under the ring.
    const second=dog,P2=second?[P[0]+.80,P[1]-.50]:[P[0]+.78,P[1]+.52],h2=second?-.34:.40,T0=.10+.05*i,T=.88+.12*i,w=fly(o,e,A,[P2[0],P2[1],0],T0,T,1.35),s=e-T0-T,leave=3.62+.12*i,up=go(e,leave-.2,leave);
    o.tumble=(second?1:2)*smooth(w);o.h=mix(a.h,h2,w);f.wide=max(1-w,hold(s,0,.5,.08),hold(e,ringDown,ringDown+.6,.05))*(1-go(e,2.6,2.8));f.mouth=.8*(1-w)+.3*w;
    if(cat)o.flop=go(w,.7,1)*(1-up);else{f.splat=go(w,.65,1)*(1-up);f.tongue=.6*go(e,2.5,2.7)}
    f.squash=.5*bump(s,0,.25)+.6*bump(e,ringDown,ringDown+.3);f.hx=-.10+.25*bump(e,ringDown,ringDown+.35);laughAt(h,f,hold(e,2.7,leave,.2),e);o.snow=.5*go(s,0,.2);o.white=.4*go(s,0,.2);
    if(e>leave){fly2(o,e,S,leave,.4);o.h=mix(h2,0,go(e,leave,leave+.4))}shake(h,o,e-leave-.45,.82);return
  }
  if(c==='spin'){
    const out=2.75+.14*i,stop=2.15;seated(q,r.seats[h],o);hold2(r.seats[h][3],h,o,e,winter,r.crew);
    const w=line(e,0,stop),dizzy=go(e,1.5,2.2)*(1-go(e,4.3,4.8));o.dizzy=dizzy;
    if(e<out){
      const spin=(1-w)*(1-w)+.25*(1-w);o.bank+=.42*r.turn*spin*-1;f.hz=.35*r.turn*spin+.20*sin(e*5+i)*go(e,stop-.2,stop+.2);f.hx=.14*cos(e*5+i)*go(e,stop-.2,stop+.2)-.05;f.wide=1-go(e,stop,stop+.3)*.35;f.mouth=.9*spin+.25;f.wind=min(1,spin*2);if(girl)f.laugh=.35*(1-w)*sin(e*4+1);else if(dog){f.tongue=.8;f.lap=sin(e*14)*(1-w)}else{f.puff=1-w;f.neck=.4}
      o.tilt+=.25*bump(e,stop-.02,stop+.36);return
    }
    // Off it, and the ground goes round.
    const off=.42,walk=1.0,t=e-out-off,G=[o.s,o.u,o.y],mid=[S[0],S[1]*.74,0];o.tilt=o.bank=0;f.hands=f.right=f.left=o.rein=0;f.sit=0;f.seat=girl?1-go(e,out,out+.2):0;
    const h0=o.h,to=S[1]>0?PI/2:-PI/2,turned=mix(h0,to,go(e,out,out+off));o.h=turned;
    if(t<0){const w=fly(o,e,G,mid,out,off,.34);f.wide=1;if(girl)leapt(f,w);return}
    o.y=0;o.air=false;const k=line(t,0,walk),drunk=(1-k*.4);o.s=mix(mid[0],S[0],k)+.20*sin(t*6.6+i)*k*(1-k)*3;o.u=mix(mid[1],S[1],k);o.pace=1.0*hold(t,.05,walk,.1);o.bank=.26*sin(t*6.6+i*.7)*drunk*(1-go(t,walk,walk+.2));o.h=to+.45*sin(t*6.6+1.2+i)*(1-k);
    f.hz=-.24*sin(t*6.6+i)*(1-go(t,walk+.1,walk+.5));f.wide=.6*(1-go(t,walk,walk+.3));f.mouth=.3;
    if(!girl){const sit=go(t,walk-.05,walk+.12)*(1-go(e,end-.25,end));f.sit=sit;f.squash=.5*bump(t,walk+.02,walk+.25)}else{f.squash=.35*bump(t,walk-.05,walk+.2)}
    laughAt(h,f,hold(t,walk+.15,9,.2)*(1-go(e,end-.2,end)),e);return
  }
  if(c==='alone'){
    // One hump too many. They sit in the snow and look after it.
    const T0=.03+.06*i,T=.52,land=T0+T,off=[a.s+2.0,mix(a.u,S[1],.8),0],w=fly(o,e,A,off,T0,T,.62),slip=go(e,land,land+.75),ringBack=3.05,hoop=aloneTo(r)===S;
    o.h=mix(a.h,0,w);if(e>=land){const k=1-pow(1-line(e,land,land+.8),2);o.s=mix(off[0],S[0],k);o.u=mix(off[1],S[1],k)}
    aloneRing(r,e,ringNow);const see=go(e,.8,1.1)*(1-go(e,4.1,4.4)),dx1=ringNow.u-o.u,ds1=ringNow.s-o.s,ang=clamp(atan2(dx1,ds1),-2.2,2.2);
    // Whoever cannot turn his head any further turns round himself.
    o.h+=ang*.55*see*go(e,1.7,2.4);f.hy=clamp((ang-o.h)*.9,-.95,.95)*see;f.hx=-.24*bump(e,1.0,1.75)*see;
    f.wide=max(1-w,.9*see)*(1-go(e,4.2,4.4));f.mouth=max(.9*(1-w),.55*hold(e,1.0,1.8,.15),.6*hold(e,3.3,4.0,.15));const up=go(e,end-.42,end-.1);
    if(girl){f.seat=1-up;arms(f,1-go(e,land,land+.3));o.tilt=-.3*bump(e,land,land+.4)}else{o.tumble=smooth(w);f.sit=go(w,.8,1)*(1-up);f.puff=cat?1-go(e,1.4,2):0;f.tongue=dog?.5*go(e,4.2,4.4):0}
    f.squash=.55*bump(e,land,land+.26);
    if(hoop){f.neck=-.7*hold(e,ringBack+.1,4.0,.3)+.5*go(e,4.12,4.3);f.shut=.95*hold(e,3.75,4.08,.12,.05);f.squash+=.4*bump(e,3.98,4.2);f.hy*=1-go(e,3.2,3.5);f.hx=mix(f.hx,-.35,hold(e,3.1,3.7,.2))}
    laughAt(h,f,go(e,4.25,4.45),e);o.snow=.35*go(e,land,land+.1);if(end-e<.05)o.snow=0;return
  }
  // ---- race: Lili is there before them, and gets all of it.
  if(dog){
    o.s=S[0];o.u=S[1];const u=e;const wave=.40,shaken=1.95;
    // She turns to whoever looks on, as if to say: did you see that?
    o.h=mix(PI*.80,PI*.06,go(u,.72,1.12));
    f.bow=.9*(1-go(u,.10,.24));f.wag=1-go(u,wave-.05,wave);f.mouth=.5*(1-go(u,wave-.1,wave));f.tongue=.5*(1-go(u,.2,.35));
    // White from the nose to the tail. Two eyes.
    const w=go(u,wave,wave+.06);o.white=w;o.snow=w;f.squash=.35*bump(u,wave,wave+.25);f.shut=max(hold(u,wave-.02,wave+.62,.04,.05),.95*hold(u,1.28,1.36,.03),.95*hold(u,1.5,1.58,.03));f.wide=go(u,wave+.62,wave+.7)*(1-go(u,shaken-.1,shaken));f.sit=go(u,wave,wave+.2)*(1-go(u,shaken-.12,shaken));f.droop=.6*f.sit;f.hz=.20*hold(u,1.62,shaken-.05,.1);
    shake(h,o,u-shaken,1.05);if(u>shaken+1.05){f.mouth=.5;f.tongue=.6;laughAt(h,f,hold(u,3.2,end,.15),u);o.h=mix(PI*.06,-.85,go(u,3.1,3.5))}return
  }
  const out=3.2+.14*i,wet=2.25;seated(q,r.seats[h],o);hold2(r.seats[h][3],h,o,e,winter,r.crew);
  // Her place on the ring is empty, and they look at her.
  const world=atan2(-1.95-o.u,-1.15-o.s),face=clamp(turn(o.h,world),-1.1,1.1);
  if(e<out){
    const oh=hold(e,.35,1.5,.08,.2);o.bank+=.30*bump(e,.05,.6);f.hy=face*go(e,.3,.55);f.wide=max(1-go(e,0,.1),oh)*(1-go(e,wet-.1,wet));f.mouth=.8*oh;laughAt(h,f,hold(e,1.3,wet-.08,.15),e);
    const s=hold(e,wet-.06,wet+.55,.08,.2);if(girl){f.shield=s;f.turnaway=0;if(s>.02){f.right=f.left=1-s;o.rein=0}f.laugh=max(f.laugh,.9*go(e,wet+.5,wet+.7))}else{f.arch=0;f.puff=max(s,hold(e,.3,.9,.08));f.shut=max(f.shut,.95*s);f.neck=-.4*s}
    o.white=.8*go(e,wet+.12,wet+.3);o.snow=.5*o.white;return
  }
  const from3=[o.s,o.u,o.y],w=(o.tilt=o.bank=0,f.hands=f.right=f.left=f.sit=o.rein=0,f.seat=girl?1-go(e,out,out+.2):0,fly(o,e,from3,[S[0],S[1],0],out,.42,.32));o.white=.8;o.snow=.4;o.h=o.h+turn(o.h,girl?-.75:-.9)*go(e,out,out+.4);f.mouth=.3;if(girl)leapt(f,w);o.impact=w>=1?.235*(1-go(e,out+.42,out+.62)):0;shake(h,o,e-out-.5,1.0)
}
// Both arms up in the air. `k` 1: all the way.
function arms(f,k){if(k<=0)return;f.right=f.left=max(f.right,k);f.rx=-.24;f.lx=.24;f.ry=f.ly=.80;f.rz=f.lz=.06;f.flat=k}
// The last little hop to where he will stand.
function fly2(o,e,S,T0,T){const w=line(e,T0,T0+T);if(w<=0)return 0;const s=o.s,u=o.u,y=o.y;o.s=mix(s,S[0],w);o.u=mix(u,S[1],w);o.y=mix(y,0,w)+4*.22*w*(1-w);o.air=w<1;o.impact=w>=1?.235*(1-go(e,T0+T,T0+T+.2)):0;return w}
const crownY=(r,e)=>(roof(r)?.87:.82)+.02*sin(e*7);

// The noises and splashes of each surprise: [when, what, who]. In order, so that nothing is said twice.
export function score(r){
  const c=cards[r.card],all=r.crew,out=[],say=(t,what,who='')=>out.push([t,what,who]),each=(f)=>all.forEach((h,i)=>f(h,i)),end=lasts[r.card];
  if(c==='heads'){
    const row=popsUp(all),last=popTime(row.length-1)+.3,leave=last+.62;
    say(.02,'crash');each((h,i)=>say(.50+.05*i,'plop',h));say(.60,'whump');say(.95,'stir');row.forEach((h,n)=>{say(popTime(n),'pop',h);if(n===row.length-1)say(popTime(n)+.1,'tada',h)});each(h=>say(last+.08,'laugh',h));row.forEach((h,n)=>{const t=leave+.13*n;say(t,'out',h);say(t+.55,'shake',h)})
  }else if(c==='solo'){
    const me=slider(all);say(.02,'crash');say(.08,'yell',me);say(.72,'belly',me);say(1.2,'glide',me);say(1.9,'glide',me);each((h,i)=>{if(h!==me){say(1.75,'laugh',h);say(2.45+.16*i,'out',h);say(2.92+.16*i,'land',h)}});say(2.6,'blink',me);say(3.12,'out',me);say(3.5,'shake',me)
  }else if(c==='pile'){
    say(.02,'crash');say(.08,'whirl');say(.76,'oof',all.indexOf('girl')>=0?'girl':all[0]);each((h,i)=>{if(h!=='girl')say(1.0+.17*i,'plop',h)});say(1.78,'hoop');say(2.18,'land',all[all.length-1]);each(h=>say(2.7,'laugh',h));each((h,i)=>say(3.45+.16*i,'out',h));each((h,i)=>{if(h!=='girl')say(4.05+.1*i,'shake',h)})
  }else if(c==='spin'){
    say(.02,'spin');say(1.0,'spin');say(2.12,'stop');say(2.2,'dizzy');each((h,i)=>{say(2.75+.14*i,'out',h);say(4.2+.14*i,'sit',h)});each(h=>say(4.3,'laugh',h))
  }else if(c==='alone'){
    say(.03,'lost');each((h,i)=>say(.55+.06*i,'plop',h));say(.62,'climb');say(1.12,'boing');say(1.68,'land');say(1.75,'roll');say(2.3,'roll');say(3.05,'coin');say(4.0,'hoop');each(h=>say(4.3,'laugh',h))
  }else{
    say(.02,'skid');say(.38,'wave');say(.42,'whump','dog');say(1.3,'blink','dog');say(1.52,'blink','dog');each(h=>{if(h!=='dog')say(1.35,'laugh',h)});say(1.97,'shake','dog');say(2.3,'wet');each((h,i)=>{if(h!=='dog'){say(3.2+.14*i,'out',h);say(3.75+.14*i,'shake',h)}});say(3.3,'laugh','dog')
  }
  return out.filter(q=>q[0]<end).sort((a,b)=>a[0]-b[0])
}
