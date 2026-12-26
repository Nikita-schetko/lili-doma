import {plain} from '../yard/antics.js';
import {parse,arrange,STYLES,GAP} from '../jukebox.js';
import {songs as own} from '../own.js';
import {tracks} from './speaker-songs.js';
import {amateur} from '../pro.js';
import {makeDance,pace,HEART} from './dance.js';

// The blue speaker on the shelf over the kitchen sofa. Rules only: no three, no page, no sound, Node plays them.
// It is fetched first: one hops on the sofa; the girl jumps for it, takes it in both hands, carries it to the tea table and
// switches it on; an animal bangs against the shelf from below, and it tumbles down on the table by itself. There it stands
// where everybody sees it, with two buttons of its own: another tune, and back on the shelf. While it plays everybody in the kitchen
// sways and dances, each in his way; and whoever presses «Танцуй!» plays the game of dance.js: a friend whom nobody plays shows
// the moves, and is there none, the speaker itself: it gets eyes, hands and boots, see `pal`.
//
// `live` is the same on every screen: {n which tune, t seconds since it began, by, stamp}, and `out`: it stands on the
// table. The highest stamp counts. Where it is while somebody has it in his hands says his film: see `box`.
// What one hears is in speaker-parts.js, and there the clock of the sound leads: see `clock`.
export const speakerMedals=[
  {id:'speaker-star',name:'Звезда танцпола',hint:'Танцы на кухне: повтори по памяти 7 движений!',icon:'speaker-dance'},
  {id:'speaker-dj',name:'Диджей',hint:'Послушай на кухне пять разных мелодий!',icon:'speaker'}
];
const {sin,cos,abs,min,max,hypot,atan2,floor,round,exp,PI}=Math,heroes=['girl','dog','cat','red'],none=[],E=PI/2;
const smooth=x=>{x=max(0,min(1,x));return x*x*(3-2*x)},gap=(a,b)=>hypot(a.x-b.x,a.z-b.z);
export const list=own.concat(tracks),styleOf=i=>list[i].st||STYLES[i%STYLES.length];
export const place={x:2.773,y:2.133,z:-3.457},floor_=.018;
// Where one stands before the jump, and where on the sofa: the tea table leaves this gap.
export const spot={x:3.76,z:-4.22},seat={x:3.10,y:.43,z:-3.62},by={x:3.76,z:-4.62},DANCE=.74;
// What a body can dance; the number goes over the network, new ones to the end. The four of the game are `steps`, in the order of the big buttons.
export const moves=['spin','flip','shimmy','paws','bow','moon','hop','rump','giggle','ask'],steps=[6,0,7,3],GIGGLE=8,ASK=9;
// On the tea table, behind the napkin, its face to the room; and where one stands to put it there.
export const table={x:3.597,y:.850,z:-3.325,yaw:-1.22},put={x:3.74,z:-3.83},LAST={take:2.75,back:2.4,swipe:1.6,dance:DANCE};
const GOT=.80,PUT=2.05,ON=2.35,UP=1.55,SWIPE=.45,FLY=.78,codes=['dance','take','back'],lerp=(a,b,k)=>a+(b-a)*k,go01=(t,a,b)=>smooth((t-a)/(b-a));
const kitchen={x0:3.75,x1:5.35,z0:-2.6,z1:-.45};
export const dancers=[{x:4.55,z:-1.45},{x:5.15,z:-1.95},{x:3.95,z:-.95},{x:4.95,z:-.75}];
// The game: where the one who shows stands, where I do (a second player who is tall goes behind the first, a small one to the other side),
// and where the others keep out of the picture.
export const stage={box:{x:3.93,z:-2.97},show:{x:4.42,z:-2.86},mine:[{x:4.74,z:-2.52},{x:5.28,z:-3.05},{x:4.60,z:-3.45},{x:4.07,z:-2.08},{x:5.32,z:-2.00}],beside:{x:5.00,z:-2.45},crowd:[{x:4.58,z:-3.98},{x:5.26,z:-3.66},{x:4.95,z:-4.34},{x:5.28,z:-4.22}]};
export const buttons=[{id:'dance-hop',icon:'speaker-hop',label:'Прыг!',color:'#ffc2d4'},{id:'dance-spin',icon:'speaker-spin',label:'Кружись!',color:'#bfe4ff'},{id:'dance-rump',icon:'speaker-rump',label:'Попой!',color:'#d3f2b8'},{id:'dance-paws',icon:'speaker-paws',label:'Лапы вверх!',color:'#ffe49a'}];
const liked={girl:[0,3,2,4],dog:[3,0,2,4],cat:[2,5,3,0],red:[1,2,1,4]};
const facts=[];
// A pulse is what one dances to: every beat of a slow tune, every second one of a quick one.
export function fact(i){
  if(facts[i])return facts[i];
  const s=parse(list[i]),beat=60/s.bpm,m=s.bar===3&&beat<.5?3:beat<.56?2:1;
  return facts[i]={length:arrange(list[i],styleOf(i)).length+GAP,pulse:beat*m,lead:s.lead*beat}
}

export function makeSpeaker({w,emit=()=>{},tell=()=>{},taken=()=>false,heroOf,pro=amateur,random}){
  let live=null,out=false,left=0,cool=0,stamp=0,said=0,game=null,guest=null,aspect=1.33,heard={},force=false,called=0,eye=null;
  const acts={},groove={},me=()=>w.me(),idx=h=>heroes.indexOf(h),mine=h=>{const b=w.body(h);return !!b&&!w.away(b)},there=b=>!!b&&w.roomOf(b)==='kitchen';
  const pulse=()=>{if(!live)return null;const f=fact(live.n),x=(live.t-f.lead)/f.pulse;return {x,k:x-floor(x),off:abs(x-round(x))*f.pulse,each:f.pulse}};
  const report=()=>{if(live)tell(1,live.n,round(live.t*10),live.stamp,idx(live.by),out?1:0);else tell(1,-1,0,stamp,idx(me()),out?1:0)};
  function set(n,t,by,s,on=out){
    const was=live;stamp=s;out=!!on;
    if(n<0||!list[n]){live=null;if(was)emit('off',place);return}
    live={n,t,by,stamp:s};force=true;if(!was||was.n!==n)emit('song',Object.assign({n},place))
  }
  function press(what){
    const n=what==='off'||what==='home'?-1:live?(live.n+1)%list.length:0;set(n,0,me(),stamp+1,what!=='home');said=0;report();
    if(n>=0){heard[n]=1;if(Object.keys(heard).length===5)emit('medal',{id:'speaker-dj'})}
  }
  // Another tune, from anywhere in the kitchen: it hops at once, and whoever wanted it takes a turn.
  function next(){
    if(cool>0||!out)return;cool=.5;press('next');emit('next',{h:me(),x:table.x,y:table.y,z:table.z});const b=w.lead();if(b&&!acts[me()]&&dances(b)&&!w.other(b))begin(me(),'dance',0)
  }

  // ---- What a body does: a film of its own for every hero, the same on all screens. Only its owner moves it.
  function begin(h,kind,m=0,good=true,told=true,d=DANCE){
    const b=w.body(h);if(!b)return false;const q=acts[h];if(q&&q.kind!=='dance'&&kind==='dance')return false;
    if(q)free(h,q);calm(h);
    acts[h]={kind,m,good,t:0,x:b.x,z:b.z,h:b.heading,d,y:max(0,b.y-floor_),to:kind==='dance'&&eye&&mine(h)?atan2(eye.x-b.x,eye.z-b.z)+(h===me()||game&&game.show===h?0:.5*sin(b.x*9)):b.heading,f:Object.assign({},plain),hit:false,b};
    if(told&&mine(h))tell(2,idx(h),codes.indexOf(kind),m,good?1:0,round(d*100));
    if(kind==='dance'&&!(good&&m===ASK))emit(good?m===GIGGLE?'giggle':'step':'oops',{h,x:b.x,z:b.z,y:b.y+.5,mine:h===me(),m:good?steps.indexOf(m):m,game:!!game});
    return true
  }
  function calm(h){const q=groove[h],b=w.body(h);if(q){if(b&&b.fun===q)b.fun=null;delete groove[h]}}
  function free(h,q=acts[h]){if(!q)return;if(q.b.fun===q.f)q.b.fun=null;q.b.tilt=q.b.bank=q.b.tumble=q.b.sink=0;if(acts[h]===q)delete acts[h]}
  const last=q=>q.kind==='dance'?q.d:q.kind==='back'&&q.b!==w.body('girl')?LAST.swipe:LAST[q.kind];
  function end(h){
    const q=acts[h];if(!q)return;const b=w.body(h);free(h,q);
    // Called away with it in the hands: it stands on the table all the same.
    if(q.kind==='take'&&q.t>GOT&&!q.on&&h===me()&&!out)press('off');
    if(b&&!w.away(b)){if(q.kind!=='dance'){const p=q.kind==='take'?q.t>1.9?put:spot:h==='girl'?q.t<.6?put:spot:put;b.x=p.x;b.z=p.z}else{b.x=q.x;b.z=q.z;b.heading=q.to}b.y=b.floor=floor_;b.air=false;b.v=0;b.speed=b.pace=0}
  }
  const aim=atan2(table.x-put.x,table.z-put.z),west=-E-.42;
  // Down with it. On the sofa, a jump for the shelf, down again, a step to the table, and there it is switched on.
  function take(h,q,b){
    const f=q.f,t=q.t,kid=h==='girl',k=go01(t,0,.34)*(1-go01(t,1.10,1.46)),stretch=go01(t,.36,.58)*(1-go01(t,.98,1.12)),bang=t>.66&&t<.95?abs(sin((t-.66)*21)):0,leap=t>.5&&t<1.04?sin(PI*(t-.5)/.54):0,walk=go01(t,1.50,1.92),press=t>ON-.22&&t<ON+.20?sin(PI*(t-ON+.22)/.42):0;
    f.k=min(1,t*6)*(1-go01(t,2.60,2.75));
    if(kid){
      const has=go01(t,.40,.62)*(1-go01(t,PUT,PUT+.16)),down=go01(t,.98,1.40),lay=go01(t,1.80,PUT);
      f.right=f.left=max(has,0);f.rx=-.15;f.lx=.15;f.ry=f.ly=lerp(lerp(1.32,.90,down),.86,lay);f.rz=f.lz=lerp(lerp(.16,.27,down),.40,lay);f.grip=0;f.flat=.7*has;f.toe=stretch;f.hx=-.45*stretch+.18*lay*(1-go01(t,PUT+.1,ON+.2));f.lean=.24*lay*(1-go01(t,PUT+.1,ON+.25))+.16*press;f.mouth=.4*leap;f.laugh=go01(t,ON,ON+.15);
      if(press){f.right=max(f.right,press);f.rx=lerp(f.rx,-.05,press);f.ry=lerp(f.ry,.98-.06*press,press);f.rz=lerp(f.rz,.42,press)}
    }else{
      f.rear=max(stretch,go01(t,1.94,2.12)*(1-go01(t,2.50,2.68)));f.hx=-.35*stretch-.1*go01(t,1.94,2.12);f.neck=.4*stretch;f.mouth=.5*bang;f.wag=1;f.squash=-.08*stretch;f.wide=t>GOT&&t<1.6?.8:0;
      if(press){f.paw=press;f.px=-.03;f.py=(h==='dog'?.66:.58)+.10*press;f.pz=.24}
    }
    if(w.away(b))return;
    const x=lerp(q.x,spot.x,min(1,t*9)),z=lerp(q.z,spot.z,min(1,t*9));b.x=lerp(lerp(x,seat.x,k),put.x,walk);b.z=lerp(lerp(z,seat.z,k),put.z,walk);
    b.y=floor_+(seat.y-floor_)*k+.24*(sin(PI*min(1,t/.34))+(t>1.10&&t<1.46?sin(PI*(t-1.10)/.36):0))+(kid?.33*leap:.06*bang);
    b.floor=floor_+(seat.y-floor_)*k;b.heading=q.h=west+(aim-west)*go01(t,1.12,1.60);b.air=false;b.v=0;b.windup=0;b.speed=b.pace=0
  }
  // Up with it again. The girl carries it back, an animal gives it one from below, and it flies there.
  function bring(h,q,b){
    const f=q.f,t=q.t,kid=h==='girl';let k=0,walk=0,face=aim,y=0;
    if(kid){
      k=go01(t,.92,1.26)*(1-go01(t,1.86,2.20));walk=go01(t,.45,.85);const has=go01(t,.02,.26)*(1-go01(t,UP,UP+.14)),up=go01(t,.30,.62),high=go01(t,1.20,1.45);
      f.k=min(1,t*6)*(1-go01(t,2.25,2.40));f.right=f.left=has;f.rx=-.15;f.lx=.15;f.ry=f.ly=lerp(lerp(.86,.92,up),1.32,high);f.rz=f.lz=lerp(lerp(.40,.27,up),.16,high);f.flat=.7*has;f.lean=.24*(1-up)*has;f.toe=high*(1-go01(t,1.7,1.9));f.hx=-.45*high*(1-go01(t,1.7,1.9));f.laugh=go01(t,UP,UP+.2);
      face=aim+(west-aim)*go01(t,.40,.80);y=.24*((t>.92&&t<1.26?sin(PI*(t-.92)/.34):0)+(t>1.86&&t<2.20?sin(PI*(t-1.86)/.34):0))+(t>1.28&&t<1.80?.33*sin(PI*(t-1.28)/.52):0)
    }else{
      const hit=t>SWIPE-.25&&t<SWIPE+.25?sin(PI*(t-SWIPE+.25)/.5):0;f.k=min(1,t*6)*(1-go01(t,1.45,1.60));f.rear=go01(t,0,.2)*(1-go01(t,1.2,1.45));f.paw=hit;f.px=-.03;f.py=(h==='dog'?.62:.54)+.24*hit;f.pz=.24;f.hx=-.10-.45*go01(t,SWIPE,SWIPE+.4);f.wag=1;f.mouth=.4*go01(t,SWIPE,SWIPE+.2);f.wide=.6;face=aim-.5*go01(t,SWIPE,SWIPE+.5)
    }
    if(w.away(b))return;
    const x=lerp(q.x,put.x,min(1,t*9)),z=lerp(q.z,put.z,min(1,t*9));b.x=lerp(lerp(x,spot.x,walk),seat.x,k);b.z=lerp(lerp(z,spot.z,walk),seat.z,k);
    b.y=floor_+(seat.y-floor_)*k+y;b.floor=floor_+(seat.y-floor_)*k;b.heading=q.h=face;b.air=false;b.v=0;b.windup=0;b.speed=b.pace=0
  }
  // Where the thing itself is, on every screen: in somebody's film, or where the last word has left it.
  const B={x:0,y:0,z:0,yaw:0,spin:0,roll:0,size:1,tall:1,held:false},rest=on=>{const p=on?table:place;B.x=p.x;B.y=p.y;B.z=p.z;B.yaw=on?table.yaw:0;B.spin=B.roll=0;B.size=B.tall=1;B.held=false;return B};
  function mid(k,arc,turns){const s=k<0?0:k>1?1:k;B.x=lerp(place.x,table.x,s);B.z=lerp(place.z,table.z,s);B.y=lerp(place.y,table.y,s)+arc*4*s*(1-s);B.yaw=table.yaw*s;B.spin=turns*2*PI*s;B.held=true;return B}
  // Awake it stands on its boots at the edge of the table, bigger than asleep, and dances the four moves in its own way.
  function lively(){
    const k=smooth(pal.k),on=pal.m>=0||pal.m<-1,u=on?min(1,pal.t/pal.d):0,s=sin(PI*u),v=on?smooth(u*5)*(1-smooth((u-.82)/.18)):0,m=pal.m===-2?'drop':pal.m===-3?'clap':moves[pal.m]||'',S=x=>sin(u*PI*x);
    const to=eye?atan2(-(eye.z-B.z),eye.x-B.x):table.yaw;let turn=to-B.yaw;turn-=2*PI*round(turn/(2*PI));
    B.x=lerp(B.x,stage.box.x,k);B.z=lerp(B.z,stage.box.z,k);B.yaw+=turn*k;B.size=1+.72*k;B.y+=.080*k+.16*sin(PI*k);
    if(!on&&game&&D.st==='mine'){const b=w.lead();let q=atan2(-(b.z-B.z),b.x-B.x)-B.yaw;q-=2*PI*round(q/(2*PI));B.yaw+=.55*q*smooth(D.t*3)*k}
    if(!on)return B;
    if(m==='hop'){const up=u<.2?0:u<.82?sin(PI*(u-.2)/.62):0;B.y+=.28*up;B.tall=u<.2?1-.35*sin(PI*u/.4):u>.82?1-.3*sin(PI*(u-.82)/.18):1+.18*up}
    else if(m==='spin'){B.y+=.09*s;B.yaw+=2*PI*smooth(u)}
    else if(m==='flip'){B.y+=.34*s;B.spin=2*PI*smooth((u-.08)/.84)}
    else if(m==='rump'){B.yaw-=2.5*v;B.roll=.42*S(7)*v;B.y+=.03*abs(S(7))*v}
    else if(m==='paws'){B.y+=.07*v+.06*abs(S(3))*v;B.tall=1+.12*v;B.roll=.10*S(4)*v}
    else if(m==='giggle'){B.y+=.02*abs(S(16))*v;B.roll=.08*S(16)*v;B.spin=-.18*v}
    else if(m==='ask')B.roll=.34*v;
    else if(m==='clap')B.y+=.035*abs(S(4))*v;
    else if(m==='drop'){B.spin=1.35*v;B.y+=.10*sin(PI*min(1,u*5))-.02*v}
    return B
  }
  function box(){
    for(const h of heroes){
      const q=acts[h];if(!q||q.kind==='dance')continue;const t=q.t,b=q.b,up=q.kind==='back';
      if(h!=='girl'){
        if(!up){if(t<GOT)return rest(false);if(t<GOT+FLY){const u=(t-GOT)/FLY;return mid(u*u*.45+u*.55,.30,1)}rest(true);const s=t-GOT-FLY;B.y+=.12*exp(-s*5)*abs(sin(s*10));B.spin=.25*exp(-s*5)*sin(s*17);return B}
        if(t<SWIPE)return rest(true);if(t<SWIPE+FLY)return mid(1-(t-SWIPE)/FLY,.42,2);rest(false);B.spin=.3*exp(-(t-SWIPE-FLY)*5)*sin((t-SWIPE-FLY)*17);return B
      }
      const a=up?go01(t,.16,.30)*(1-go01(t,UP-.04,UP+.10)):go01(t,GOT-.06,GOT+.08)*(1-go01(t,PUT-.22,PUT));if(a<=0)return rest(up?t<1:t>1.4);
      const far=q.f.rz+.02,y=b.y+q.f.ry+.05,hx=b.x+sin(b.heading)*far,hz=b.z+cos(b.heading)*far,on=up?t<1:t>1.4;rest(on);
      const yaw=up?lerp(table.yaw,b.heading+E,go01(t,.40,1.10)):lerp(b.heading+E,table.yaw,go01(t,1.30,1.95));B.x=lerp(B.x,hx,a);B.y=lerp(B.y,y,a);B.z=lerp(B.z,hz,a);B.yaw=lerp(B.yaw,yaw,a);B.held=true;return B
    }
    rest(out);return out&&pal.k>0?lively():B
  }
  function dance(h,q,b){
    const f=q.f,u=min(1,q.t/q.d),k=sin(PI*u),kid=h==='girl',cat=h==='cat'||h==='red',S=x=>sin(u*PI*x);let y=0,yaw=0,bank=0,tumble=0,tilt=0,slide=0,sink=0;
    for(const n in plain)f[n]=0;
    f.k=min(1,q.t*9)*(1-smooth((u-.86)/.14));
    const arms=(x,y,z)=>{f.right=f.left=1;f.rx=-x;f.lx=x;f.ry=f.ly=y;f.rz=f.lz=z};
    if(!q.good){
      // The wrong one: down on the bottom, or the legs in a knot; the last time flat on the back. A very surprised face.
      const down=smooth(u*5)*(1-smooth((u-.84)/.16));f.wide=down;f.mouth=.5*down;f.hz=.35*S(22)*down*(1-.7*u);
      if(q.m===1){
        const w=down*(1-.5*u);bank=.34*S(9)*w;yaw=.9*S(5)*w;y=.03*abs(S(9))*w;f.mouth=.8*down;
        if(kid){f.feet=down;f.ux=.10;f.vx=-.10;f.uz=.13;f.vz=-.04;f.bend=.1;arms(.42,1.0+.18*S(11),.05)}else{f.rear=.5*down;f.splat=0;f.wag=0;f.whee=.3*down}
      }else if(kid){f.hip=down;f.hipy=.24;f.bend=-.15;f.laugh=.75*smooth((u-.3)/.2)*down;arms(.26,.35,.12);if(q.m===2){f.right=f.left=1;f.rx=-.12;f.lx=.12;f.ry=f.ly=.86;f.rz=f.lz=.07;f.flat=.6}y=.12*sin(PI*min(1,u*5))}
      else if(q.m===2){f.back=down;f.kick=.8*S(14)*down;f.tongue=h==='dog'?.8*down:0;f.mouth=.7*down;f.hy=.5;yaw=-1.15*down;y=.22*sin(PI*min(1,u*5))}
      else{f.sit=down;f.droop=.6*down;y=.12*sin(PI*min(1,u*5))}
      if(q.m!==1&&(kid||q.m!==2))yaw=.5*S(9)*(1-u)
    }else{
      const m=moves[q.m]||'spin';f.mouth=.45*k;f.whee=.55*k;f.wag=1;f.tongue=h==='dog'?.5*k:0;
      if(m==='spin'){y=.16*k;yaw=2*PI*smooth(u);if(kid)arms(.36,1.02,.03)}
      else if(m==='flip'){y=(kid?.55:.42)*k;tumble=-smooth((u-.08)/.8);if(kid)arms(.12,1.15,.12)}
      else if(m==='shimmy'){bank=.26*S(4)*k;y=.05*abs(S(4));f.squash=-.16*abs(S(4));f.hz=.3*S(4);if(kid)arms(.2,.86+.1*S(4),.2)}
      else if(m==='paws'){const v=smooth(u*5)*(1-smooth((u-.8)/.2));y=.09*abs(S(3))*v;f.hz=.2*S(4);if(kid){arms(.17,1.27,.02);f.k=min(1,q.t*14)*(1-smooth((u-.86)/.14))}else{f.rear=v;f.hx=-.25*v}}
      else if(m==='bow'){if(kid){f.bend=.4*k;arms(.32,.7,-.1);yaw=.5*S(2)}else{f.bow=k;f.wag=1;yaw=.35*S(4)}y=.10*max(0,sin(u*PI*2-PI))}
      // Down first, then high up: a hop is nothing else.
      else if(m==='hop'){const up=u<.2?0:u<.82?sin(PI*(u-.2)/.62):0;y=(kid?.32:.44)*up;f.squash=u<.2?-.55*sin(PI*u/.4):u>.82?-.45*sin(PI*(u-.82)/.18):.28*up;f.whee=up;if(kid)arms(.30,.62+.30*up,.02)}
      // The back turned to whoever looks on, the bottom wiggles, and he looks over his shoulder.
      else if(m==='rump'){const v=smooth(u*4.5)*(1-smooth((u-.82)/.18));yaw=-2.45*v;bank=.24*S(7)*v;f.hy=1.05*v;f.hz=.12*S(7)*v;f.squash=-.1*abs(S(7))*v;y=.03*abs(S(7))*v;if(kid){f.lean=.55*v;arms(.17,.55,.13)}else if(cat)f.arch=.5*v;else f.bow=.30*v}
      // The one who has shown it laughs behind his paws.
      else if(m==='giggle'){const v=smooth(u*6)*(1-smooth((u-.86)/.14)),j=.02*S(26);f.whee=f.tongue=0;f.mouth=.55*v;f.hz=.12*S(12)*v;f.squash=-.10*abs(S(12))*v;if(kid){f.laugh=v;f.right=f.left=v;f.rx=-.045;f.lx=.045;f.ry=f.ly=1.115+j;f.rz=f.lz=.155;f.flat=1}else{f.bow=v;f.hands=v;f.hh=(cat?.24:.31)+j;f.hd=cat?.27:.34;f.hx=.92*v;f.neck=-.6*v;f.shut=v;f.droop=.35*v;f.hz=.05*S(12)*v;tilt=.10*v;sink=(cat?.035:.055)*v;bank=.05*S(20)*v}}
      else if(m==='ask'){const v=smooth(u*5)*(1-smooth((u-.7)/.3));f.whee=f.mouth=f.tongue=0;f.hz=.55*v;f.wide=.5*v}
      else{slide=-.34*sin(PI*u);f.hx=-.2*k;f.shut=.8*k;bank=.12*S(6);if(kid)arms(.3,.62,-.08);else if(cat)f.arch=.5*k}
    }
    b.tilt=tilt;b.bank=bank;b.tumble=tumble;b.sink=sink;
    if(w.away(b))return;
    // Whoever dances shows his face: the first move turns him to the one who looks on. In the middle of a hop the next one begins where he is.
    let turn=q.to-q.h;turn-=2*PI*round(turn/(2*PI));const base=q.h+turn*smooth(u*2.6);
    b.heading=base+yaw;b.x=q.x+sin(q.h)*slide;b.z=q.z+cos(q.h)*slide;b.y=floor_+max(y,q.y*(1-smooth(u*4)));b.floor=floor_;b.air=false;b.v=0;b.windup=b.impact=0;b.speed=b.pace=0
  }
  const dances=b=>!!live&&there(b)&&b.y<.1&&!b.air;

  // ---- The game: dance.js counts, here everybody does it. A free friend shows, Lili before the others, or else the speaker on its table.
  const D=makeDance({random:random||w.random,wait:beatIn,cue(what,q){
    const pal=game&&friend(),b=w.lead(),at=b?{x:b.x,y:b.y,z:b.z,h:me()}:{x:4.6,y:0,z:-2.3,h:me()};
    if(what==='show'){if(pal)begin(pal,'dance',steps[q.m],true,true,max(.40,min(DANCE,q.time*.94)));else act(steps[q.m],min(.80,q.time*.94));if(q.i===0&&!pal)sayRow();emit('show',{m:q.m,i:q.i,h:pal})}
    else if(what==='turn')emit('turn',at);
    else if(what==='move'){begin(me(),'dance',steps[q.m],true,true,.62);emit('right',Object.assign(at,q))}
    else if(what==='row'){emit('row',Object.assign(at,q));if(pal)begin(pal,'dance',ASK,true,true,.5);else act(-3,.6);if(q.n===HEART)emit('medal',{id:'speaker-star'});if(q.n===8)press('next')}
    else if(what==='slip'){
      begin(me(),'dance',q.last?2:q.m%2,false,true,q.last?1.9:1.55);if(pal)begin(pal,'dance',GIGGLE,true,true,1.5);else{act(GIGGLE,1.5);emit('chuckle',stage.box)}
      if(q.last)result(at,q.n);emit('slip',Object.assign(at,q))
    }
    else if(what==='top'){begin(me(),'dance',3,true,true,1.4);if(pal)begin(pal,'dance',2,false,true,1.9);else act(-2,1.9);result(at,q.n,true)}
    else if(what==='again'){if(q.nod){if(pal)begin(pal,'dance',ASK,true,true,.5);else act(ASK,.5)}}
    else if(what==='wild'){game.wild=-1;party(me());tell(3,idx(me()))}
    else if(what==='end'){emit('done',Object.assign(at,q));leave()}
  }});
  function result(at,n,won=false){const was=pro.best('dance'),record=pro.record('dance',n);emit('fall',Object.assign({},at,{n,won,record:record&&was>0}))}
  // How long until the half beat that is nearest to so many seconds from now.
  // A move of a row (`step`) is counted in whole half beats, the same number each time: rounding what is left of the beat made one move
  // twice as long as the next whenever the wanted time lies in the middle between two.
  function beatIn(s,step=false){
    const p=pulse();if(!p)return s;const half=p.each/2,x=p.x*2,first=(1-(x-floor(x)))*half;if(!step)return max(.08,first+max(0,round((s-first)/half))*half);
    let k=max(1,round(s/half));if(k*half<.7*s)k++;const t=(round(x)+k-x)*half;return t<.7*k*half?t+half:t
  }
  const friend=()=>{const h=game&&game.show,b=h&&w.body(h);return b&&w.here(h)&&!taken2(h)&&there(b)&&gap(b,stage.show)<.5?h:''};
  const playing=()=>!!game,spare=h=>{const b=w.body(h);return !!b&&h!==me()&&w.here(h)&&!taken2(h)&&!taken(b)&&!w.aide.busy(h)};
  // Nobody who is played stands there; `late`: of two who have chosen the same place the later one in the list of heroes gives way.
  const empty=(p,late=false,r=.5)=>!heroes.some(h=>{const q=w.body(h);return h!==me()&&q&&w.live(h)&&there(q)&&(!late||idx(h)<idx(me()))&&gap(q,p)<r});
  // A small one behind the girl would not see himself: on the way from his place to the lens she stands in between.
  const behind=p=>{
    const g=w.body('girl');if(me()==='girl'||!g||!w.live('girl')||!there(g)||g.z<p.z+.2)return false;
    const x=(p.x+stage.box.x)/2-.05,z=min(-.22,(p.z+stage.box.z)/2+2.05);return abs(p.x+(x-p.x)*(g.z-p.z)/(z-p.z)-g.x)<.38
  },choose=list=>list.find(p=>empty(p)&&!behind(p))||list.find(p=>empty(p));
  function start(){
    const b=w.lead();if(game||!b||!live||!out||!dances(b)||w.other(b)||acts[me()]&&acts[me()].kind!=='dance')return false;
    if(acts[me()])end(me());for(const h of heroes)if(w.aide.name(h)==='speaker')w.aide.stop(h);
    const show=empty(stage.show)&&['dog','girl','cat','red'].find(spare)||'',m=stage.mine,list=[show?stage.beside:m[0]].concat(me()==='girl'?[m[1],m[2],m[3],m[4]]:[m[3],m[1],m[4],m[2]]);
    game={show,list,at:choose(list)||list[0],t:0,since:0,here:false,mute:0,push:0,held:true,wild:-1};D.begin();emit('begin',{h:me(),x:b.x,y:b.y,z:b.z});
    if(show)w.aide.start(k=>teach(k,show),show,{name:'speaker'});called=0;return true
  }
  // The one who shows comes to his place and stays there as long as the game goes on.
  function* teach(k,h){const b=w.body(h);yield* k.bring(b,stage.show,2.5,.1,5);while(game&&game.show===h){const dt=yield;if(eye&&!acts[h])k.face(b,eye,dt)}}
  // Everything as before: he walks about, the music plays on. What he has reached stays, whichever way he goes.
  function leave(){
    if(!game)return;const h=game.show,shown=game.said;if(D.n)pro.record('dance',D.n);game=null;D.stop();pal.m=-1;const q=acts[me()];if(q&&q.kind==='dance')end(me());
    if(h&&w.aide.name(h)==='speaker')w.aide.stop(h);if(shown)tell(4,idx(me()),0);emit('leave',{h:me()})
  }
  function lead(dt){
    const b=w.lead();if(!b||w.other(b)||!there(b)&&game.t>4){leave();return}
    // Somebody has switched it off or put it away: no dance without music.
    game.t+=dt;game.mute=live&&out?0:game.mute+dt;if(game.mute>.8){leave();return}
    // Two have begun in the same moment and run to the same place.
    if(game.t<7&&!empty(game.at,game.here,.42)){const p=choose(game.list);if(p&&p!==game.at){game.at=p;game.here=false;game.since=game.t}}
    if(!game.here){if(!acts[me()]&&(w.kit.go(b,game.at,2.6,dt,.1)||game.t-game.since>2.6))game.here=true}else if(eye&&!acts[me()])w.kit.face(b,eye,dt,9);
    if(D.st==='in'&&game.here&&game.t>.55&&(game.show&&!friend()||heroes.some(q=>q!==game.show&&w.aide.name(q)==='speaker'&&w.body(q).z>-3.2)?game.t>3.2:true))D.ready();
    const h=game.show;if(h&&!w.aide.busy(h)&&spare(h)&&game.t>.5)w.aide.start(k=>teach(k,h),h,{name:'speaker'});
    if(D.st==='wild'){const n=floor(D.t/.80);if(n!==game.wild){game.wild=n;const m=[1,6,0,3][n%4];act([6,0,3,6][n%4],.78);for(const q of heroes){const a=w.body(q);if(a&&mine(q)&&(q===me()||spare(q)||w.aide.name(q)==='speaker'&&!taken2(q))&&!(n===0&&acts[q])&&dances(a))begin(q,'dance',m,true,true,.78)}}}
    D.step(dt)
  }
  // The speaker comes alive: `m` what it does, `t` since when, `d` how long, `k` how awake it is. On the other screens too: one word for a whole row, and one when he leaves.
  const pal={m:-1,t:0,d:1,k:0,look:0};
  function act(m,d){pal.m=m;pal.t=0;pal.d=d}
  function sayRow(){let a=0,b=0;D.row.forEach((m,i)=>{if(i<8)a+=m*Math.pow(4,i);else b+=m*Math.pow(4,i-8)});game.said=true;tell(4,idx(me()),D.row.length,a,b)}
  function alive(dt){
    pal.t+=dt;if(pal.m>=0&&pal.t>pal.d||pal.m<-1&&pal.t>pal.d)pal.m=-1;
    if(guest){guest.left-=dt;if((guest.next-=dt)<=0&&guest.i<guest.row.length){const n=guest.row.length,time=beatIn(pace(n),true);guest.next=time;if(!game)act(steps[guest.row[guest.i]],min(.80,time*.94));guest.i++}if(guest.left<=0||!out)guest=null}
    const on=out&&(game&&(!friend()||D.st==='wild')||guest&&!game);pal.k=max(0,min(1,pal.k+(on?dt*3.2:-dt*2.6)))
  }
  // Everybody in the kitchen does the same, at once.
  function party(from){
    const p=w.body(from);emit('party',{x:p?p.x:4.5,z:p?p.z:-1.5});
    for(const h of heroes){const b=w.body(h);if(h!==from&&b&&mine(h)&&h!==me()&&!acts[h]&&dances(b)&&w.alone(b))begin(h,'dance',1,true)}
  }

  // ---- Friends whom nobody plays come by themselves, and dance as long as there is music and somebody to dance with.
  function* join(k,h,i){
    // While I play they stand aside and only sway.
    const b=w.body(h),was=playing(),to=(was?stage.crowd:dancers)[i];yield* k.bring(b,to,was?2.7:2.1,.12,9);
    for(let n=0,last=-9;live&&b&&there(b)&&n<40&&playing()===was;){
      if(was){if(D.st!=='wild')k.face(b,eye||stage.mine[0],yield);else yield;continue}
      k.face(b,{x:4.55,z:-1.1},yield);const p=pulse();if(!p)return;
      const x=floor(p.x);if(x!==last&&p.k<.3&&x%2===(idx(h)&1)){last=x;n++;const m=liked[h];yield;if(!live||taken2(h))return;begin(h,'dance',m[n%m.length],!(h==='red'&&n%3===1))}
    }
  }
  const taken2=h=>{const b=w.body(h);return !b||!w.alone(b)||w.live(h)||w.other(b)};
  function invite(){
    if(!live||!there(w.lead()))return;
    let i=0;for(const h of heroes){
      const b=w.body(h),slot=i++;if(!b||h===me()||!w.here(h)||taken2(h)||taken(b)||w.aide.busy(h)||w.given(b)||game&&h===game.show)continue;
      w.aide.start(function*(k){yield* join(k,h,slot)},h,{name:'speaker'})
    }
  }
  function tick(dt){
    cool=max(0,cool-dt);if(game)lead(dt);alive(dt);
    if(live){
      live.t+=dt;for(let k=0;k<9&&live.t>=fact(live.n).length;k++){live.t-=fact(live.n).length;live.n=(live.n+1)%list.length;emit('song',Object.assign({n:live.n,quiet:true},place));if(there(w.lead()))heard[live.n]=1}
      // Whoever put it on tells where it is. Has he gone, the first of the others does.
      const dj=w.live(live.by)&&w.here(live.by)?live.by:heroes.find(h=>w.here(h)&&w.live(h));
      said+=dt;if(said>8&&dj===me()){said=0;live.by=me();report()}
      called-=dt;if(called<=0){called=1.3;invite()}
    }else if(out&&heroes.find(h=>w.here(h)&&w.live(h))===me()){
      // Silent on the table: said now and then for who comes later, and when nobody has been here for a minute it is tidied away.
      said+=dt;if(said>8){said=0;report()}left=heroes.some(h=>w.here(h)&&w.live(h)&&there(w.body(h)))?0:left+dt;if(left>60){left=0;press('home')}
    }
    for(const h of heroes){
      const q=acts[h];if(!q)continue;const b=w.body(h);if(!b||b!==q.b){free(h,q);continue}
      q.t+=dt;
      if(!w.away(b)&&(w.other(b)||h!==me()&&w.live(h))){end(h);continue}
      b.fun=q.f;(q.kind==='take'?take:q.kind==='back'?bring:dance)(h,q,b);
      if(q.kind!=='dance'){
        const kid=h==='girl',own=h===me()&&mine(h),cue=(n,at,what,p)=>{if(q.t>=at&&!q[n]){q[n]=true;emit(what,Object.assign({h},p));return true}return false};
        if(q.kind==='take'){cue('hit',GOT-.06,kid?'grab':'knock',place);cue('laid',kid?PUT:GOT+FLY,'laid',table);if(cue('on',ON,'switch',table)&&own)press(live?'off':'next')}
        else{cue('hit',kid?.2:SWIPE,kid?'grab':'knock',table);if(cue('on',kid?UP:SWIPE+FLY,'laid',place)&&own)press('home')}
      }
      if(q.t>=last(q))end(h)
    }
    for(const h of heroes)sway(h,dt)
  }
  // In the game I look at the one who shows, and he at me while I dance.
  function watch(h,b){
    if(!game||!game.here)return 0;const p=h===me()?D.st==='show'?friend()?stage.show:stage.box:null:h===game.show&&D.st==='mine'?w.lead():null;if(!p)return 0;
    let a=atan2(p.x-b.x,p.z-b.z)-b.heading;a-=2*PI*round(a/(2*PI));return max(-.75,min(.75,a*.6))
  }
  // Whoever only stands in the kitchen while there is music sways with it, a little. Every screen does it by itself.
  function sway(h,dt){
    const b=w.body(h),p=pulse();let q=groove[h];
    const yes=p&&b&&!acts[h]&&there(b)&&b.y<.1&&!b.air&&b.speed<.06&&(!b.fun||q&&b.fun===q)&&!w.other(b)&&(w.away(b)||!taken(b)||w.aide.name(h)==='speaker'||!!game&&h===me());
    if(!yes&&!q)return;if(!q)q=groove[h]=Object.assign({},plain);
    q.k=max(0,min(1,q.k+(yes?dt*2.2:-dt*5)));if(!b||q.k<=0||b.fun&&b.fun!==q){if(b&&b.fun===q)b.fun=null;delete groove[h];return}
    b.fun=q;if(!p)return;const a=sin(PI*p.x+idx(h)),d=1-abs(sin(PI*p.x));q.squash=-.07*d;q.hz=.16*a;q.wag=1;q.hy+=(watch(h,b)-q.hy)*min(1,dt*7);
    if(game&&h===me()){q.wide=.35;q.mouth=.15;if(h!=='girl'){q.shut=0;return}}
    if(h==='girl'){q.right=q.left=.8;q.rx=-.17-.03*a;q.lx=.17-.03*a;q.ry=.80+.05*a;q.ly=.80-.05*a;q.rz=q.lz=.16;q.mouth=.2}else if(h==='dog')q.tongue=.4;else q.shut=.7
  }
  // Fetch it, or tidy it away.
  function* go(k,home,then){
    const b=w.lead(),p=home?put:spot;if(home!==out)return;yield* k.bring(b,p,2.3,.1,8);if(gap(b,p)>.6||home!==out)return;
    yield* k.look(b,home?table:place,.1);begin(me(),home?'back':'take');while(acts[me()])yield;if(then)then()
  }
  const novice=()=>!(pro.best('dance')>=2);
  // One lens for all of it: whoever shows is behind and to the left, I am in front, both look into it. The narrower the screen the more they
  // stand behind each other. At the fall it comes near.
  function lens(){
    const b=w.lead(),kid=me()==='girl',n=max(0,min(1,(1.25-aspect)/.75)),pal=friend(),s=pal?stage.show:stage.box,tall=kid?1.05:.56,fall=D.st==='fall'&&!D.won;
    if(fall)return {x:b.x+.30-.15*n,y:floor_+(kid?1.05:.86),z:b.z+1.62+.35*n,tx:b.x-.20+.12*n,ty:floor_+(kid?.52:.40),tz:b.z-.1,fov:52+8*n,time:.35,follow:6};
    // Both have to be in the picture, whatever its shape: it opens as wide as they stand apart.
    const x=(b.x+s.x)/2,z=(b.z+s.z)/2,cx=x+(b.x<s.x+.3?-.05:.38-.1*n),cz=min(-.22,z+2.05+.45*n),seen=[b,s].map((p,i)=>{const d=hypot(p.x-cx,p.z-cz);return [atan2(p.x-cx,cz-p.z),(i&&!pal?.34:(kid?.26:.22)+(i?0:.26*n))/d]}),lo=min(seen[0][0]-seen[0][1],seen[1][0]-seen[1][1]),hi=max(seen[0][0]+seen[0][1],seen[1][0]+seen[1][1]);
    // A small one who stands in front would have his face behind the big buttons: the lens looks down as far as he needs it.
    const {atan,tan}=Math,y=1.36+.12*n,fov=min(74,max((kid?52:49)+10*n,atan(tan((hi-lo)/2)/aspect)*360/PI)),chin=kid?1:me()==='dog'?.47:.29,
      down=max(atan((y-(tall+(pal==='girl'?1.25:pal&&D.st!=='wild'?.6:1.05))/2+.15+.10*n+.13*max(0,min(1,(aspect-1.4)/.6)))/(cz-z)),atan((y-chin)/(cz-b.z-.2))-atan((.50-.16*n)*tan(fov*PI/360)));
    return {x:cx,y,z:cz,tx:cx+tan((lo+hi)/2)*(cz-z),ty:y-tan(down)*(cz-z),tz:z,fov,time:.6,follow:4};
  }
  const reach=(home,then)=>w.play(k=>go(k,home,then),{soft:false,name:'speaker'}),music=()=>{if(out&&!live){press('next');emit('switch',Object.assign({h:me()},table))}};
  // As if it lay a step away: whatever stands nearer than that has the button first.
  const hint=()=>({id:'speaker-dance',label:'Танцуй!',icon:'speaker-dance',at:{x:w.lead().x-.8,z:w.lead().z},look:w.lead(),range:9,bias:-.08,far:true,tap:start});
  return {acts,film:begin,dance:start,game:D,pal,leave,at:()=>game,box,next,out:()=>out,get live(){return live},pulse,list,press,
    // Where one looks from: speaker-parts.js knows the lens.
    see(p,a){eye=p;if(a)aspect=a},now:()=>live,place,
    // The sound runs by a clock of its own, and nobody hears that the picture follows it. True once: a word has come, the sound has to follow.
    clock(n,t){if(!live)return;if(live.n!==n){if(t<1||t>fact(n).length-2)live.n=n;else return}if(abs(live.t-t)<1.5)live.t=t},
    follow(){const f=force;force=false;return f},
    has:b=>!!acts[heroOf(b)]||!!game&&b===w.lead(),busy:()=>!!game,
    offers(b){
      if(!there(b))return none;if(live)return dances(b)||acts[me()]&&acts[me()].kind==='dance'?[hint()]:none;
      if(out)return [{id:'speaker-on',label:'Музыка!',icon:'speaker',at:put,look:table,range:2.2,bias:-.1,tap:music}];
      return [{id:'speaker-on',label:'Музыка!',icon:'speaker',at:by,look:place,range:1.0,bias:0,soft:true,scene:k=>go(k,false)}]
    },
    // As long as it stands on the table, anywhere in the kitchen.
    extras(b){
      if(!out||!there(b)||acts[me()]&&acts[me()].kind!=='dance')return none;const list=[{id:'speaker-home',label:'На полку!',icon:'speaker-home',tap(){reach(true)}}];
      if(live)list.unshift({id:'speaker-next',label:'Другая песня',icon:'speaker-next',tap:next});return list
    },
    pads(){
      if(!game||['in','show','mine','good','slip'].indexOf(D.st)<0)return null;
      // Whoever has never played sees where to press; the light goes on a little after her move, so that he has looked first.
      const told=D.st==='mine'&&novice()&&D.row.length<3&&D.t>.35?D.want():-1,mine=D.st==='mine'||D.st==='good';
      return {list:buttons.map((q,i)=>Object.assign({lit:D.glow===i||told===i,dim:!mine&&D.glow!==i,mark:game.mark===i&&game.t-game.marked<.3?game.good?'good':'bad':''},q)),down(i){
        const p=pulse(),was=D.want();if(D.press(i,!!p&&p.off<.12)&&game){game.mark=i;game.marked=game.t;game.good=i===was}
      }}
    },
    // The drawn hand: on which button it points, for whoever plays for the first time.
    hand:()=>game&&D.st==='mine'&&novice()&&D.row.length<3&&D.t>.5?D.want():-1,
    // What stands in the bubble over the one who shows.
    bubble:()=>game&&D.glow>=0?{m:D.glow,h:friend()}:null,
    prompt:()=>game&&D.st==='wild'&&D.t>.3?{id:'speaker-again',label:'Ещё раз!',icon:'speaker-dance',at:w.lead(),tap(){leave();start()}}:null,
    // A finger beside the buttons does not end the game; the stick and the arrow do.
    tap:()=>!!game,
    steer(a,f,dt){
      if(!game)return false;const on=hypot(a,f);if(on<.2)game.held=false;game.push=on>.45&&(!game.held||game.t>2)?game.push+dt:0;if(game.push>.18)leave();return true
    },
    // One sees who bangs, and what hops up there.
    view(){
      if(game)return lens();
      const q=acts[me()];if(!q||q.kind==='dance'||q.t>last(q)-.2)return null;const kid=me()==='girl',shelf=q.kind==='take'?q.t<1.25:kid&&q.t>.7;
      return q.kind==='back'&&!kid?{x:5.05,y:1.75,z:-2.75,tx:3.15,ty:1.38,tz:-3.55,fov:62,time:.45}:shelf?{x:4.85,y:1.62,z:-4.25,tx:2.95,ty:1.42,tz:-3.55,fov:54,time:.45}:{x:4.72,y:1.52,z:-2.42,tx:3.62,ty:.80,tz:-3.55,fov:54,time:.45,follow:4}
    },
    things(){if(!there(w.lead())||game)return none;const p=box();return p.held?none:[{x:p.x,y:p.y,z:p.z,r:46,tap(){if(!out)reach(false);else if(live)next();else music()}}]},
    tick,jump(){if(game){leave();return true}return !!acts[me()]},
    release(){leave();for(const h of heroes){calm(h);if(acts[h]&&(h===me()||w.body(h)&&!w.away(w.body(h))))end(h)}},
    gone(h){calm(h);if(acts[h])free(h);if(guest&&guest.h===h)guest=null},
    greet(){if(live?live.by===me()||!w.live(live.by):out)report()},
    hear(from,n,...v){
      if(n===1){
        const [song,t,s,by,on]=v,h=heroes[by];if(!h||s<stamp||!Number.isInteger(song)||song>=list.length)return;
        // Two banged at the same moment: the first in the list of heroes has it.
        if(s===stamp&&live&&live.by!==h&&live.stamp===s&&idx(live.by)<by&&w.live(live.by))return;
        const at=t/10+.12;if(live&&s===stamp&&live.n===song&&abs(live.t-at)<.45){live.by=h;out=!!on;return}
        if(song<0&&!live){stamp=s;out=!!on;return}
        set(song,at,h,s,on)
      }else if(n===2){const h=heroes[v[0]];if(h&&!mine(h))begin(h,codes[v[1]]||'dance',v[2]|0,!!v[3],false,v[4]>=20&&v[4]<=300?v[4]/100:DANCE)}
      else if(n===3&&heroes[v[0]])party(heroes[v[0]]);
      else if(n===4&&v[1]===0){if(guest&&guest.h===heroes[v[0]])guest=null}
      else if(n===4&&heroes[v[0]]&&v[1]>0&&v[1]<17){const row=[];for(let i=0;i<v[1];i++)row.push(floor((i<8?v[2]:v[3])/Math.pow(4,i%8))%4);guest={h:heroes[v[0]],row,i:0,next:0,left:row.length*1.3+6}}
    },
    menu(){const dancing={id:'speaker-dance',title:'Танцы',icon:'speaker-dance',at:out?stage.mine[0]:spot,then(){if(!out)reach(false,start);else{music();start()}}};return out?[live?{id:'speaker',title:'Другая музыка',icon:'speaker-next',at:put,then:next}:{id:'speaker',title:'Музыка',icon:'speaker',at:put,then:music},dancing,{id:'speaker-off',title:'Убрать колонку',icon:'speaker-home',at:put,then:()=>reach(true)}]:
      [{id:'speaker',title:'Музыка',icon:'speaker',at:spot,then:()=>reach(false)},dancing]}
  }
}
