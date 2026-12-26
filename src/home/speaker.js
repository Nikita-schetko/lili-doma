import {plain} from '../yard/antics.js';
import {parse,arrange,STYLES,GAP} from '../jukebox.js';
import {songs as own} from '../own.js';
import {tracks} from './speaker-songs.js';

// The blue speaker on the shelf over the kitchen sofa. Rules only: no three, no page, no sound, Node plays them.
// Nobody reaches it: one hops on the sofa and bangs against the shelf from below. A bang: music. One more: the next
// tune. A long one: off. While it plays everybody in the kitchen dances, each in his way; whoever presses in time with
// the pulse makes the others join in, whoever misses it lands on his bottom.
//
// `live` is the same on every screen: {n which tune, t seconds since it began, by, stamp}. The highest stamp counts.
// What one hears is in speaker-parts.js, and there the clock of the sound leads: see `clock`.
export const speakerMedals=[
  {id:'speaker-star',name:'Звезда танцпола',hint:'Музыка на кухне: станцуй 8 раз подряд в ритм!',icon:'speaker-dance'},
  {id:'speaker-dj',name:'Диджей',hint:'Послушай на кухне пять разных мелодий!',icon:'speaker'}
];
const {sin,cos,abs,min,max,hypot,atan2,floor,round,PI}=Math,heroes=['girl','dog','cat','red'],none=[],E=PI/2;
const smooth=x=>{x=max(0,min(1,x));return x*x*(3-2*x)},gap=(a,b)=>hypot(a.x-b.x,a.z-b.z);
export const list=own.concat(tracks),styleOf=i=>list[i].st||STYLES[i%STYLES.length];
export const place={x:2.773,y:2.133,z:-3.457},floor_=.018;
// Where one stands before the jump, and where on the sofa: the tea table leaves this gap.
export const spot={x:3.76,z:-4.22},seat={x:3.10,y:.43,z:-3.62},long=.65,by={x:3.76,z:-4.62},moves=['spin','flip','shimmy','paws','bow','moon'],DANCE=.74,KNOCK=1.55;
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
  let live=null,stamp=0,said=0,combo=0,misses=0,fresh=9,heard={},force=false,called=0,eye=null;
  const acts={},groove={},me=()=>w.me(),idx=h=>heroes.indexOf(h),mine=h=>{const b=w.body(h);return !!b&&!w.away(b)},there=b=>!!b&&w.roomOf(b)==='kitchen';
  const pulse=()=>{if(!live)return null;const f=fact(live.n),x=(live.t-f.lead)/f.pulse;return {x,k:x-floor(x),off:abs(x-round(x))*f.pulse,each:f.pulse}};
  const report=()=>{if(live)tell(1,live.n,round(live.t*10),live.stamp,idx(live.by));else tell(1,-1,0,stamp,idx(me()))};
  function set(n,t,by,s){
    const was=live;stamp=s;
    if(n<0||!list[n]){live=null;combo=0;if(was)emit('off',place);return}
    live={n,t,by,stamp:s};force=true;if(!was||was.n!==n)emit('song',Object.assign({n},place))
  }
  function press(what){
    const n=what==='off'?-1:live?(live.n+1)%list.length:0;set(n,0,me(),stamp+1);said=0;report();
    if(n>=0){heard[n]=1;if(Object.keys(heard).length===5)emit('medal',{id:'speaker-dj'})}
  }

  // ---- What a body does: a film of its own for every hero, the same on all screens. Only its owner moves it.
  function begin(h,kind,m=0,good=true,told=true){
    const b=w.body(h);if(!b)return false;const q=acts[h];if(q&&q.kind==='knock'&&kind!=='knock')return false;
    if(q)free(h,q);calm(h);
    acts[h]={kind,m,good,t:0,x:b.x,z:b.z,h:b.heading,to:kind==='dance'&&eye&&mine(h)?atan2(eye.x-b.x,eye.z-b.z)+(h===me()?0:.5*sin(b.x*9)):b.heading,f:Object.assign({},plain),hit:false,b};
    if(told&&mine(h))tell(2,idx(h),kind==='knock'?1:0,m,good?1:0);
    if(kind==='dance')emit(good?'step':'oops',{h,x:b.x,z:b.z,y:b.y+.5,mine:h===me(),m});
    return true
  }
  function calm(h){const q=groove[h],b=w.body(h);if(q){if(b&&b.fun===q)b.fun=null;delete groove[h]}}
  function free(h,q=acts[h]){if(!q)return;if(q.b.fun===q.f)q.b.fun=null;q.b.tilt=q.b.bank=q.b.tumble=0;if(acts[h]===q)delete acts[h]}
  function end(h){
    const q=acts[h];if(!q)return;const b=w.body(h);free(h,q);
    if(b&&!w.away(b)){if(q.kind==='knock'){b.x=spot.x;b.z=spot.z}else{b.x=q.x;b.z=q.z;b.heading=q.to}b.y=b.floor=floor_;b.air=false;b.v=0;b.speed=b.pace=0}
  }
  function knock(h,q,b){
    const f=q.f,t=q.t,up=smooth(t/.34),back=smooth((t-1.15)/.36),k=up*(1-back),stretch=smooth((t-.36)/.24)*(1-smooth((t-.98)/.16)),bang=t>.66&&t<.95?abs(sin((t-.66)*21)):0,kid=h==='girl';
    f.k=min(1,t*6)*(1-smooth((t-1.4)/.15));
    if(kid){f.right=stretch;f.rx=-.09;f.ry=1.20+.07*bang;f.rz=.12;f.toe=stretch;f.hx=-.45*stretch;f.mouth=.4*bang}
    else{f.rear=stretch;f.hx=-.35*stretch;f.neck=.4*stretch;f.paw=0;f.mouth=.5*bang;f.wag=1;f.squash=-.08*stretch}
    if(w.away(b))return;
    b.x=q.x+(spot.x-q.x)*min(1,t*9)*(1-k)+(seat.x-q.x)*k;b.z=q.z+(spot.z-q.z)*min(1,t*9)*(1-k)+(seat.z-q.z)*k;
    b.y=floor_+(seat.y-floor_)*k+.24*(sin(PI*min(1,t/.34))+(t>1.15?sin(PI*min(1,(t-1.15)/.36)):0))+.06*bang;
    b.floor=floor_+(seat.y-floor_)*k;b.heading=t<1.15?-E-.42:q.h=-E+.9;b.air=false;b.v=0;b.windup=0;b.speed=b.pace=0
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
    const b=w.lead(),p=pulse(),q=acts[me()];if(!p||q&&(q.kind==='knock'||q.t<.42)||!q&&!dances(b))return;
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
    fresh+=dt;
    if(live){
      live.t+=dt;for(let k=0;k<9&&live.t>=fact(live.n).length;k++){live.t-=fact(live.n).length;live.n=(live.n+1)%list.length;emit('song',Object.assign({n:live.n,quiet:true},place));if(there(w.lead()))heard[live.n]=1}
      // Whoever put it on tells where it is. Has he gone, the first of the others does.
      const dj=w.live(live.by)&&w.here(live.by)?live.by:heroes.find(h=>w.here(h)&&w.live(h));
      said+=dt;if(said>8&&dj===me()){said=0;live.by=me();report()}
      called-=dt;if(called<=0){called=1.3;invite()}
    }
    for(const h of heroes){
      const q=acts[h];if(!q)continue;const b=w.body(h);if(!b||b!==q.b){free(h,q);continue}
      q.t+=dt;
      if(!w.away(b)&&(w.other(b)||h!==me()&&w.live(h))){end(h);continue}
      b.fun=q.f;(q.kind==='knock'?knock:dance)(h,q,b);
      if(q.kind==='knock'&&!q.hit&&q.t>.72){q.hit=true;emit('knock',place);if(h===me()&&mine(h))press(q.m===1?'off':'next')}
      if(q.t>=(q.kind==='knock'?KNOCK:DANCE))end(h)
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
  function* go(k,off){
    const b=w.lead();yield* k.bring(b,spot,2.3,.1,8);if(gap(b,spot)>.6)return;
    yield* k.look(b,place,.1);begin(me(),'knock',off?1:0);while(acts[me()])yield
  }
  const reach=off=>w.play(k=>go(k,off),{soft:false,name:'speaker'});
  // As if it lay a step away: whatever stands nearer than that has the button first.
  const hint=()=>({id:'speaker-dance',label:'Танцуй!',icon:'speaker-dance',at:{x:w.lead().x-.8,z:w.lead().z},look:w.lead(),range:9,bias:-.08,far:true,tap:step});
  return {acts,film:begin,dance:step,get at(){return live},pulse,list,press,
    // Where one looks from: speaker-parts.js knows the lens.
    see(p){eye=p},now:()=>live,place,combo:()=>combo,
    // The sound runs by a clock of its own, and nobody hears that the picture follows it. True once: a word has come, the sound has to follow.
    clock(n,t){if(!live)return;if(live.n!==n){if(t<1||t>fact(n).length-2)live.n=n;else return}if(abs(live.t-t)<1.5)live.t=t},
    follow(){const f=force;force=false;return f},
    has:b=>!!acts[heroOf(b)],busy:()=>false,
    offers(b){
      const out=[];if(!there(b))return none;
      if(live){
        out.push({id:'speaker-next',label:'Дальше!',icon:'speaker-next',at:by,range:1.0,bias:-.10,hold:{down(){},up(t){if(live&&!acts[me()])reach(t>=long)}}});
        if(dances(b)||acts[me()]&&acts[me()].kind==='dance')out.push(hint())
      }else out.push({id:'speaker-on',label:'Музыка!',icon:'speaker',at:by,look:place,range:1.0,bias:0,soft:true,scene:k=>go(k,false)});
      return out
    },
    gauge(){
      if(live&&w.hold.on&&w.hold.t>.18&&gap(w.lead(),spot)<1.1)return {value:min(1,w.hold.t/long*.8),from:.8,to:1,icon:'speaker-off'};
      const p=fresh<5&&pulse();if(!p||!there(w.lead()))return null;
      const each=p.each,near=(.15+.03*min(4,misses))/each;return {value:(p.x+.5)-floor(p.x+.5),from:.5-near,to:.5+near,icon:'speaker-dance'}
    },
    // One sees who bangs, and what hops up there.
    view:()=>acts[me()]&&acts[me()].kind==='knock'&&acts[me()].t<KNOCK-.2?{x:4.85,y:1.62,z:-4.25,tx:2.95,ty:1.42,tz:-3.55,fov:54,time:.45}:null,
    things:()=>there(w.lead())?[Object.assign({r:44,tap(){reach(false)}},place)]:none,
    tick,jump(){return !!acts[me()]},
    release(){for(const h of heroes){calm(h);if(acts[h]&&(h===me()||w.body(h)&&!w.away(w.body(h))))end(h)}},
    gone(h){calm(h);if(acts[h])free(h)},
    greet(){if(live&&(live.by===me()||!w.live(live.by)))report()},
    hear(from,n,...v){
      if(n===1){
        const [song,t,s,by]=v,h=heroes[by];if(!h||s<stamp||!Number.isInteger(song)||song>=list.length)return;
        // Two banged at the same moment: the first in the list of heroes has it.
        if(s===stamp&&live&&live.by!==h&&live.stamp===s&&idx(live.by)<by&&w.live(live.by))return;
        const at=t/10+.12;if(live&&s===stamp&&live.n===song&&abs(live.t-at)<.45){live.by=h;return}
        if(song<0&&!live){stamp=s;return}
        set(song,at,h,s)
      }else if(n===2){const h=heroes[v[0]];if(h&&!mine(h))begin(h,v[1]?'knock':'dance',v[2]|0,!!v[3],false)}
      else if(n===3&&heroes[v[0]])party(heroes[v[0]])
    },
    menu:()=>live?[{id:'speaker',title:'Другая музыка',icon:'speaker-next',at:spot,then:()=>reach(false)},{id:'speaker-off',title:'Выключить музыку',icon:'speaker-off',at:spot,then:()=>reach(true)}]:
      [{id:'speaker',title:'Музыка',icon:'speaker',at:spot,then:()=>reach(false)}]
  }
}
