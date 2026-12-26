import {plain} from '../yard/antics.js';
import {parse,arrange,STYLES,GAP} from '../jukebox.js';
import {songs as own} from '../own.js';
import {tracks} from './speaker-songs.js';

// The blue speaker on the shelf over the kitchen sofa. Rules only: no three, no page, no sound, Node plays them.
// It is fetched first: one hops on the sofa; the girl jumps for it, takes it in both hands, carries it to the tea table and
// switches it on; an animal bangs against the shelf from below, and it tumbles down on the table by itself. There it stands
// where everybody sees it, with two buttons of its own: another tune, and back on the shelf. While it plays everybody in the kitchen dances, each in his way; whoever presses in time with
// the pulse makes the others join in, whoever misses it lands on his bottom.
//
// `live` is the same on every screen: {n which tune, t seconds since it began, by, stamp}, and `out`: it stands on the
// table. The highest stamp counts. Where it is while somebody has it in his hands says his film: see `box`.
// What one hears is in speaker-parts.js, and there the clock of the sound leads: see `clock`.
export const speakerMedals=[
  {id:'speaker-star',name:'Звезда танцпола',hint:'Музыка на кухне: станцуй 8 раз подряд в ритм!',icon:'speaker-dance'},
  {id:'speaker-dj',name:'Диджей',hint:'Послушай на кухне пять разных мелодий!',icon:'speaker'}
];
const {sin,cos,abs,min,max,hypot,atan2,floor,round,exp,PI}=Math,heroes=['girl','dog','cat','red'],none=[],E=PI/2;
const smooth=x=>{x=max(0,min(1,x));return x*x*(3-2*x)},gap=(a,b)=>hypot(a.x-b.x,a.z-b.z);
export const list=own.concat(tracks),styleOf=i=>list[i].st||STYLES[i%STYLES.length];
export const place={x:2.773,y:2.133,z:-3.457},floor_=.018;
// Where one stands before the jump, and where on the sofa: the tea table leaves this gap.
export const spot={x:3.76,z:-4.22},seat={x:3.10,y:.43,z:-3.62},by={x:3.76,z:-4.62},moves=['spin','flip','shimmy','paws','bow','moon'],DANCE=.74;
// On the tea table, behind the napkin, its face to the room; and where one stands to put it there.
export const table={x:3.597,y:.850,z:-3.325,yaw:-1.22},put={x:3.74,z:-3.83},LAST={take:2.75,back:2.4,swipe:1.6,dance:DANCE};
const GOT=.80,PUT=2.05,ON=2.35,UP=1.55,SWIPE=.45,FLY=.78,codes=['dance','take','back'],lerp=(a,b,k)=>a+(b-a)*k,go01=(t,a,b)=>smooth((t-a)/(b-a));
const kitchen={x0:3.75,x1:5.35,z0:-2.6,z1:-.45};
export const dancers=[{x:4.55,z:-1.45},{x:5.15,z:-1.95},{x:3.95,z:-.95},{x:4.95,z:-.75}];
const liked={girl:[0,3,2,4],dog:[3,0,2,4],cat:[2,5,3,0],red:[1,2,1,4]};
const facts=[];
// A pulse is what one dances to: every beat of a slow tune, every second one of a quick one.
export function fact(i){
  if(facts[i])return facts[i];
  const s=parse(list[i]),beat=60/s.bpm,m=s.bar===3&&beat<.5?3:beat<.56?2:1;
  return facts[i]={length:arrange(list[i],styleOf(i)).length+GAP,pulse:beat*m,lead:s.lead*beat}
}

export function makeSpeaker({w,emit=()=>{},tell=()=>{},taken=()=>false,heroOf}){
  let live=null,out=false,left=0,cool=0,stamp=0,said=0,combo=0,misses=0,fresh=9,heard={},force=false,called=0,eye=null;
  const acts={},groove={},me=()=>w.me(),idx=h=>heroes.indexOf(h),mine=h=>{const b=w.body(h);return !!b&&!w.away(b)},there=b=>!!b&&w.roomOf(b)==='kitchen';
  const pulse=()=>{if(!live)return null;const f=fact(live.n),x=(live.t-f.lead)/f.pulse;return {x,k:x-floor(x),off:abs(x-round(x))*f.pulse,each:f.pulse}};
  const report=()=>{if(live)tell(1,live.n,round(live.t*10),live.stamp,idx(live.by),out?1:0);else tell(1,-1,0,stamp,idx(me()),out?1:0)};
  function set(n,t,by,s,on=out){
    const was=live;stamp=s;out=!!on;
    if(n<0||!list[n]){live=null;combo=0;if(was)emit('off',place);return}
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
  function begin(h,kind,m=0,good=true,told=true){
    const b=w.body(h);if(!b)return false;const q=acts[h];if(q&&q.kind!=='dance'&&kind==='dance')return false;
    if(q)free(h,q);calm(h);
    acts[h]={kind,m,good,t:0,x:b.x,z:b.z,h:b.heading,to:kind==='dance'&&eye&&mine(h)?atan2(eye.x-b.x,eye.z-b.z)+(h===me()?0:.5*sin(b.x*9)):b.heading,f:Object.assign({},plain),hit:false,b};
    if(told&&mine(h))tell(2,idx(h),codes.indexOf(kind),m,good?1:0);
    if(kind==='dance')emit(good?'step':'oops',{h,x:b.x,z:b.z,y:b.y+.5,mine:h===me(),m});
    return true
  }
  function calm(h){const q=groove[h],b=w.body(h);if(q){if(b&&b.fun===q)b.fun=null;delete groove[h]}}
  function free(h,q=acts[h]){if(!q)return;if(q.b.fun===q.f)q.b.fun=null;q.b.tilt=q.b.bank=q.b.tumble=0;if(acts[h]===q)delete acts[h]}
  const last=q=>q.kind==='back'&&q.b!==w.body('girl')?LAST.swipe:LAST[q.kind];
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
  const B={x:0,y:0,z:0,yaw:0,spin:0,held:false},rest=on=>{const p=on?table:place;B.x=p.x;B.y=p.y;B.z=p.z;B.yaw=on?table.yaw:0;B.spin=0;B.held=false;return B};
  function mid(k,arc,turns){const s=k<0?0:k>1?1:k;B.x=lerp(place.x,table.x,s);B.z=lerp(place.z,table.z,s);B.y=lerp(place.y,table.y,s)+arc*4*s*(1-s);B.yaw=table.yaw*s;B.spin=turns*2*PI*s;B.held=true;return B}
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
    return rest(out)
  }
  function dance(h,q,b){
    const f=q.f,u=min(1,q.t/DANCE),k=sin(PI*min(1,u*1.0)),kid=h==='girl',cat=h==='cat'||h==='red';let y=0,yaw=0,bank=0,tumble=0,tilt=0,slide=0;
    for(const n in plain)f[n]=0;
    f.k=min(1,q.t*9)*(1-smooth((u-.86)/.14));
    const arms=(x,y,z)=>{f.right=f.left=1;f.rx=-x;f.lx=x;f.ry=f.ly=y;f.rz=f.lz=z};
    if(!q.good){
      // Out of time: down on the bottom, and a very surprised face.
      const down=smooth(u*4)*(1-smooth((u-.8)/.2));f.wide=down;f.mouth=.5*down;f.hz=.35*sin(u*22)*down;
      if(kid){f.hip=down;f.hipy=.24;f.bend=-.15;f.laugh=.7*down;arms(.26,.35,.12)}else{f.sit=down;f.droop=.6*down}
      y=.10*sin(PI*min(1,u*4));yaw=.5*sin(u*9)*(1-u)
    }else{
      const m=moves[q.m]||'spin';f.mouth=.45*k;f.whee=.55*k;f.wag=1;f.tongue=h==='dog'?.5*k:0;
      if(m==='spin'){y=.20*k;yaw=2*PI*smooth(u);if(kid)arms(.34,1.02,.05)}
      else if(m==='flip'){y=(kid?.55:.42)*k;tumble=-smooth((u-.08)/.8);if(kid)arms(.12,1.15,.12)}
      else if(m==='shimmy'){bank=.26*sin(u*PI*4)*k;y=.05*abs(sin(u*PI*4));f.squash=-.16*abs(sin(u*PI*4));f.hz=.3*sin(u*PI*4);if(kid)arms(.2,.86+.1*sin(u*PI*4),.2)}
      else if(m==='paws'){y=.12*abs(sin(u*PI*2));if(kid){arms(.20,1.22,.04);f.hz=.2*sin(u*PI*4)}else{f.rear=k;f.hz=.2*sin(u*PI*4)}}
      else if(m==='bow'){if(kid){f.bend=.4*k;arms(.32,.7,-.1);yaw=.5*sin(u*PI*2)}else{f.bow=k;f.wag=1;yaw=.35*sin(u*PI*4)}y=.10*max(0,sin(u*PI*2-PI))}
      else{slide=-.34*sin(PI*u);f.hx=-.2*k;f.shut=.8*k;bank=.12*sin(u*PI*6);if(kid)arms(.3,.62,-.08);else if(cat)f.arch=.5*k}
    }
    b.tilt=tilt;b.bank=bank;b.tumble=tumble;
    if(w.away(b))return;
    // Whoever dances shows his face: the first move turns him to the one who looks on.
    let turn=q.to-q.h;turn-=2*PI*round(turn/(2*PI));const base=q.h+turn*smooth(u*2);
    b.heading=base+yaw;b.x=q.x+sin(q.h)*slide;b.z=q.z+cos(q.h)*slide;b.y=floor_+y;b.floor=floor_;b.air=false;b.v=0;b.windup=b.impact=0;b.speed=b.pace=0
  }
  const dances=b=>!!live&&there(b)&&b.y<.1&&!b.air;
  // My press, now: in time or not.
  function step(){
    const b=w.lead(),p=pulse(),q=acts[me()];if(!p||q&&(q.kind!=='dance'||q.t<.42)||!q&&!dances(b))return;
    if(q){const {x,z,to}=q;end(me());b.x=x;b.z=z;b.heading=to}
    const good=p.off<=.15+.03*min(4,misses);fresh=0;
    if(good){combo++;misses=max(0,misses-1)}else{combo=0;misses++}
    const own=liked[me()],m=good?combo%4===0?3:own[(combo-1)%own.length]:0;
    begin(me(),'dance',m,good);emit('combo',{n:combo,x:b.x,z:b.z});
    if(good&&combo%4===0){party(me());tell(3,idx(me()))}
    if(combo===8)emit('medal',{id:'speaker-star'})
  }
  // Four in time: everybody in the kitchen does the same, at once.
  function party(from){
    const p=w.body(from);emit('party',{x:p?p.x:4.5,z:p?p.z:-1.5});
    for(const h of heroes){const b=w.body(h);if(h!==from&&b&&mine(h)&&h!==me()&&!acts[h]&&dances(b)&&w.alone(b))begin(h,'dance',3,true)}
  }

  // ---- Friends whom nobody plays come by themselves, and dance as long as there is music and somebody to dance with.
  function* join(k,h,i){
    const b=w.body(h),to=dancers[i];yield* k.bring(b,to,2.1,.12,9);
    for(let n=0,last=-9;live&&b&&there(b)&&n<40;){
      k.face(b,{x:4.55,z:-1.1},yield);const p=pulse();if(!p)return;
      const x=floor(p.x);if(x!==last&&p.k<.3&&x%2===(idx(h)&1)){last=x;n++;const m=liked[h];yield;if(!live||taken2(h))return;begin(h,'dance',m[n%m.length],!(h==='red'&&n%3===1))}
    }
  }
  const taken2=h=>{const b=w.body(h);return !b||!w.alone(b)||w.live(h)||w.other(b)};
  function invite(){
    if(!live||!there(w.lead()))return;
    let i=0;for(const h of heroes){
      const b=w.body(h),slot=i++;if(!b||h===me()||!w.here(h)||taken2(h)||taken(b)||w.aide.busy(h)||w.given(b))continue;
      w.aide.start(function*(k){yield* join(k,h,slot)},h,{name:'speaker'})
    }
  }
  function tick(dt){
    fresh+=dt;cool=max(0,cool-dt);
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
  // Whoever only stands in the kitchen while there is music sways with it, a little. Every screen does it by itself.
  function sway(h,dt){
    const b=w.body(h),p=pulse();let q=groove[h];
    const yes=p&&b&&!acts[h]&&there(b)&&b.y<.1&&!b.air&&b.speed<.06&&(!b.fun||q&&b.fun===q)&&!w.other(b)&&(w.away(b)||!taken(b));
    if(!yes&&!q)return;if(!q)q=groove[h]=Object.assign({},plain);
    q.k=max(0,min(1,q.k+(yes?dt*2.2:-dt*5)));if(!b||q.k<=0||b.fun&&b.fun!==q){if(b&&b.fun===q)b.fun=null;delete groove[h];return}
    b.fun=q;if(!p)return;const a=sin(PI*p.x+idx(h)),d=1-abs(sin(PI*p.x));q.squash=-.07*d;q.hz=.16*a;q.wag=1;
    if(h==='girl'){q.right=q.left=.8;q.rx=-.17-.03*a;q.lx=.17-.03*a;q.ry=.80+.05*a;q.ly=.80-.05*a;q.rz=q.lz=.16;q.mouth=.2}else if(h==='dog')q.tongue=.4;else q.shut=.7
  }
  // Fetch it, or tidy it away.
  function* go(k,home){
    const b=w.lead(),p=home?put:spot;if(home!==out)return;yield* k.bring(b,p,2.3,.1,8);if(gap(b,p)>.6||home!==out)return;
    yield* k.look(b,home?table:place,.1);begin(me(),home?'back':'take');while(acts[me()])yield
  }
  const reach=home=>w.play(k=>go(k,home),{soft:false,name:'speaker'}),start=()=>{if(out&&!live){press('next');emit('switch',Object.assign({h:me()},table))}};
  // As if it lay a step away: whatever stands nearer than that has the button first.
  const hint=()=>({id:'speaker-dance',label:'Танцуй!',icon:'speaker-dance',at:{x:w.lead().x-.8,z:w.lead().z},look:w.lead(),range:9,bias:-.08,far:true,tap:step});
  return {acts,film:begin,dance:step,box,next,out:()=>out,get at(){return live},pulse,list,press,
    // Where one looks from: speaker-parts.js knows the lens.
    see(p){eye=p},now:()=>live,place,combo:()=>combo,
    // The sound runs by a clock of its own, and nobody hears that the picture follows it. True once: a word has come, the sound has to follow.
    clock(n,t){if(!live)return;if(live.n!==n){if(t<1||t>fact(n).length-2)live.n=n;else return}if(abs(live.t-t)<1.5)live.t=t},
    follow(){const f=force;force=false;return f},
    has:b=>!!acts[heroOf(b)],busy:()=>false,
    offers(b){
      if(!there(b))return none;if(live)return dances(b)||acts[me()]&&acts[me()].kind==='dance'?[hint()]:none;
      if(out)return [{id:'speaker-on',label:'Музыка!',icon:'speaker',at:put,look:table,range:2.2,bias:-.1,tap:start}];
      return [{id:'speaker-on',label:'Музыка!',icon:'speaker',at:by,look:place,range:1.0,bias:0,soft:true,scene:k=>go(k,false)}]
    },
    // As long as it stands on the table, anywhere in the kitchen.
    extras(b){
      if(!out||!there(b)||acts[me()]&&acts[me()].kind!=='dance')return none;const list=[{id:'speaker-home',label:'На полку!',icon:'speaker-home',tap(){reach(true)}}];
      if(live)list.unshift({id:'speaker-next',label:'Другая песня',icon:'speaker-next',tap:next});return list
    },
    gauge(){
      const p=fresh<5&&pulse();if(!p||!there(w.lead()))return null;
      const each=p.each,near=(.15+.03*min(4,misses))/each;return {value:(p.x+.5)-floor(p.x+.5),from:.5-near,to:.5+near,icon:'speaker-dance'}
    },
    // One sees who bangs, and what hops up there.
    view(){
      const q=acts[me()];if(!q||q.kind==='dance'||q.t>last(q)-.2)return null;const kid=me()==='girl',shelf=q.kind==='take'?q.t<1.25:kid&&q.t>.7;
      return q.kind==='back'&&!kid?{x:5.05,y:1.75,z:-2.75,tx:3.15,ty:1.38,tz:-3.55,fov:62,time:.45}:shelf?{x:4.85,y:1.62,z:-4.25,tx:2.95,ty:1.42,tz:-3.55,fov:54,time:.45}:{x:4.72,y:1.52,z:-2.42,tx:3.62,ty:.80,tz:-3.55,fov:54,time:.45,follow:4}
    },
    things(){if(!there(w.lead()))return none;const p=box();return p.held?none:[{x:p.x,y:p.y,z:p.z,r:46,tap(){if(!out)reach(false);else if(live)next();else start()}}]},
    tick,jump(){return !!acts[me()]},
    release(){for(const h of heroes){calm(h);if(acts[h]&&(h===me()||w.body(h)&&!w.away(w.body(h))))end(h)}},
    gone(h){calm(h);if(acts[h])free(h)},
    greet(){if(live?live.by===me()||!w.live(live.by):out)report()},
    hear(from,n,...v){
      if(n===1){
        const [song,t,s,by,on]=v,h=heroes[by];if(!h||s<stamp||!Number.isInteger(song)||song>=list.length)return;
        // Two banged at the same moment: the first in the list of heroes has it.
        if(s===stamp&&live&&live.by!==h&&live.stamp===s&&idx(live.by)<by&&w.live(live.by))return;
        const at=t/10+.12;if(live&&s===stamp&&live.n===song&&abs(live.t-at)<.45){live.by=h;out=!!on;return}
        if(song<0&&!live){stamp=s;out=!!on;return}
        set(song,at,h,s,on)
      }else if(n===2){const h=heroes[v[0]];if(h&&!mine(h))begin(h,codes[v[1]]||'dance',v[2]|0,!!v[3],false)}
      else if(n===3&&heroes[v[0]])party(heroes[v[0]])
    },
    menu:()=>out?[live?{id:'speaker',title:'Другая музыка',icon:'speaker-next',at:put,then:next}:{id:'speaker',title:'Музыка',icon:'speaker',at:put,then:start},{id:'speaker-off',title:'Убрать колонку',icon:'speaker-home',at:put,then:()=>reach(true)}]:
      [{id:'speaker',title:'Музыка',icon:'speaker',at:spot,then:()=>reach(false)}]
  }
}
