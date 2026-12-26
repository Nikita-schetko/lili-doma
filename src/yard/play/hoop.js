import {court,floorY} from '../layout.js';
import {clamp,turn} from '../../navigation.js';
import {resetJump,prepareJump} from '../../leap.js';
import {R,RIM,low,rings,middle,within,ends,goes,shoot,toss,drop} from './hoop-flight.js';
import {makeAim,runs,judge,warm,at,HOT,spots,guarded} from './hoop-aim.js';
import {makeFive} from './hoop-pro.js';
import {freely} from '../../tickets.js';
import {amateur} from '../../pro.js';

// Basketball. Rules only: no three, no page, no sound, Node plays them. See rules.js beside it.
//
// There is one ball, and whoever has touched it last is its owner: his screen says what happens to
// it, the others follow. Every touch has a number `n` that only grows, so a word that comes late or
// twice changes nothing. A throw is one word with its dice in it: every screen works out the whole
// way by itself, over the ring, round the ring or into the fence, see hoop-flight.js.
// Everybody has the ball in his own way: the girl bounces it, Lili pushes it with her nose and
// balances it there, a cat stands on it like in a circus. The strokes on the board belong to all.
const {PI,sin,cos,abs,min,max,hypot,atan2,round,floor,exp}=Math;
const gap=(a,b)=>hypot(a.x-b.x,a.z-b.z),heroes=['girl','dog','cat','red'],none=[],r2=v=>round(v*100)/100;
const ease=(dt,k)=>1-exp(-dt*k),smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x)},go=(t,a,b)=>smooth((t-a)/(b-a)),bump=(t,a,b)=>t<=a||t>=b?0:sin(PI*(t-a)/(b-a)),mix=(a,b,k)=>a+(b-a)*k;
export const hoopMedals=[
  {id:'hoop-three',name:'Три подряд',hint:'Закинь мяч в кольцо три раза подряд!',icon:'hoop-three'},
  {id:'hoop-far',name:'С середины поля',hint:'Встань на звезду в середине и попади в кольцо!',icon:'hoop-far'},
  {id:'hoop-back',name:'Через голову',hint:'Повернись к кольцу спиной и попади!',icon:'hoop-back'},
  {id:'hoop-pro',name:'Пять точек',hint:'«Профи»: попади с пяти точек за минуту!',icon:'hoop-pro'},
  {id:'hoop-block',name:'Не пройдёт!',hint:'Подпрыгни перед другом и сбей его мяч!',icon:'hoop-block'}
];
// What the numbers in tell() are.
const HOLD=1,SHOT=2,PASS=3,LIE=4,ASK=5,SUM=6,LOAD=7,FIVE=8,PUFF=9;
// The board for the strokes hangs on the mesh at the far side, right before whoever comes in.
export const slate={x:middle.x,y:1.64,z:court.z0-.24};
// Where it waits: before the ring and a little aside, so that the very first throw is a short one. The star is for later.
export const home={x:rings[1].x+rings[1].dir*3.1,z:rings[1].z+.9};
const run=2.42,star=1.5;
// How high a hero is, where the ball leaves him, how high he reaches and where he likes to catch.
const crown={girl:1.32,dog:.86,cat:.60,red:.60},leaves={girl:[.20,1.36],dog:[.42,1.02],cat:[.24,.62],red:[.24,.62]},reach={girl:1.55,dog:1.02,cat:.72,red:.72},chest={girl:.98,dog:.70,cat:.52,red:.52};
const pet=h=>h!=='girl',puss=h=>h==='cat'||h==='red';
export const HANG=1.35,FALL=.42;
// So far below the ring he hangs: the paws in the ropes, the face free.
const HUNG=1.06;

export function makeHoop({walk,nav,season='winter',random=Math.random,emit=()=>{},tell=()=>{},taken=()=>false,rounds=null,tickets=freely,pro=amateur}){
  const winter=season==='winter',{girl,dog,cat,kit}=walk;
  // games.js makes a copy of what comes out of here: everything that changes lives one step deeper.
  const core={n:0,by:'',where:'lie',kind:'',x:home.x,y:low,z:home.z,t:9,path:null,shot:null,to:'',cue:0,done:false,total:0,party:0,since:999,rider:null,beat:0,calm:0,up:0,hot:false};
  const my={charge:null,after:0,seek:false,leap:null,row:0,puffs:0,ask:0,push:0,tug:0,told:0,ridden:0,lens:0,played:false,told1:false,look:0,more:false};
  const aim=makeAim({random}),who={};let time=0,said=0,sum=0,lens=null,film=0,last='',lone=0;
  for(const h of heroes)who[h]={h,k:0,load:0,on:0,mood:'',moodT:0,ask:0,f:{hoop:1,k:0},still:0,job:'',t:0,wait:0,at:{x:0,z:0},swing:0,spun:0,tricky:0};

  const mine=a=>!!a&&!walk.away(a);
  const me=()=>walk.who==='cat'?walk.skin||'cat':walk.who;
  const body=h=>h==='girl'?girl:h==='dog'?dog:h===(walk.skin||'cat')?cat:walk.mate;
  const lead=()=>walk.who==='cat'?cat:walk.who==='dog'?dog:girl;
  const slot=h=>h===(walk.skin||'cat')?walk.tom:walk.mate;
  const there=h=>{if(h==='girl'||h==='dog')return true;const j=slot(h);return !!j&&j.out&&!j.on&&!j.den&&!j.arc};
  const live=h=>h===me()||!!walk.crew&&walk.crew.here(h);
  // Led by the game on this very screen, and nobody else needs him just now.
  const led=h=>{const a=body(h);return !!a&&mine(a)&&a!==lead()&&there(h)&&!taken(a)&&!walk.due(a)&&!a.perch};
  const holder=()=>core.where==='held'?core.by:'';
  // A round of another game has him.
  const away=(h=me())=>{const r=rounds&&rounds.now();return !!r&&r.at>0&&r.key!=='end'&&r.in(h)};
  // The ball is in play, and I am there.
  const awake=()=>core.since<50;
  const here=(a=lead(),m=1.2)=>within(a,m);
  const playing=()=>awake()&&here(lead(),2.2)&&!walk.over;
  const riding=()=>!!core.rider&&core.rider.h===me();

  // ---- Is he free to have it?
  function able(h){
    const a=body(h);if(!a||!mine(a)||!there(h)||a.perch||walk.over||core.rider&&core.rider.h===h)return false;
    if(h===me())return !walk.busy()&&!(walk.car&&walk.car.riding())&&!(walk.see&&walk.see.riding())&&!(walk.hunt&&walk.hunt.on)&&!walk.treasure&&!(a===dog&&(dog.carry||walk.fetched))&&!(a===girl&&(walk.bag||walk.pouring))&&!away();
    return led(h)
  }

  // ---- The ball changes hands
  function give(h,n){
    const was=holder();Object.assign(core,{n,by:h,where:'held',kind:'',path:null,shot:null,to:'',t:0,since:0,beat:.5,calm:0,up:0,done:true,hot:h===me()&&my.row>=HOT});
    if(was&&was!==h&&was===me())quit();
    Object.assign(who[h],{ask:0,load:0,t:0,wait:0,plan:''});return was
  }
  // `how`: '' from the ground, 'air' out of the air in a jump, 'pass' a friend has thrown it, 'snatch'.
  function take(h,how=''){
    if(!mine(body(h)))return false;
    const b=body(h);give(h,core.n+1);say();emit('take',{who:h,how,x:b.x,y:chest[h],z:b.z,me:h===me()});
    if(h===me()){my.seek=false;my.ask=0;my.played=true;my.look=how===''&&!five.running()?.9:0;if(!my.told1){my.told1=true;emit('teach',{who:h})}}
    return true
  }
  function flying(kind,path,by,n,age,more){
    Object.assign(core,{n,by,where:'air',kind,path,t:age,since:0,shot:null,to:'',hot:false,done:path.goal>=0&&age>path.goal+.3},more);
    core.cue=0;if(age>.5)while(core.cue<path.cues.length&&path.cues[core.cue].t<age-.05)core.cue++;
    who[by].load=0;place()
  }
  function place(){if(core.path){core.path.at(core.t,core);if(core.t>=core.path.T){core.where='lie';core.x=core.path.end.x;core.z=core.path.end.z;core.y=low;core.path=null;core.kind='';core.t=0}}}
  // Where it leaves him.
  function from(h,back){const b=body(h),[f,y]=leaves[h],s=back&&h==='girl'?-.02:f;return {x:r2(b.x+sin(b.heading)*s),y:r2(y+max(0,b.y-floorY)),z:r2(b.z+cos(b.heading)*s)}}
  const code=s=>heroes.indexOf(s.by)+4*s.hoop+(s.back?8:0)+(s.ride?16:0)+(s.hot?32:0);
  function fire(h,s){
    const q=from(h,s.back);Object.assign(s,q,{by:h,seed:floor(random()*1000),hot:core.hot&&h===me()});
    launch(s,core.n+1,0);tell(SHOT,core.n,code(s),s.x,s.y,s.z,s.out*1000+s.seed,0)
  }
  function launch(s,n,age){
    flying('shot',shoot(Object.assign({crown:crown[s.by]},s)),s.by,n,age,{shot:s,hot:!!s.hot});
    if(s.ride)core.rider={h:s.by,t:age,path:core.path,o:rings[s.hoop],look:below(rings[s.hoop],s.x,s.z)};
    if(age<.5)emit('throw',{who:s.by,x:s.x,y:s.y,z:s.z,back:!!s.back,ride:!!s.ride,hot:!!s.hot})
  }
  // From there one sees the ring best: a little aside of the way the ball has come, never from behind.
  function below(o,x,z){
    let ux=x-o.x,uz=z-o.z;const d=hypot(ux,uz)||1;ux/=d;uz/=d;if(ux*o.dir<.3){ux=.55*o.dir;uz=(uz<0?-1:1)*.83}
    return atan2(ux,uz)+.55*(uz*o.dir>0?-1:1)
  }
  function pass(h,to){
    const b=body(to);if(holder()!==h||!b||!mine(body(h)))return false;
    const a=body(h),q=from(h),v=min(b.pace,2)*.55,tx=b.x+sin(b.heading)*v,tz=b.z+cos(b.heading)*v,x=r2(clamp(tx,court.x0+.5,court.x1-.5)),z=r2(clamp(tz,court.z0+.4,court.z1-.5));
    if(!within(b,.6))return false;
    a.heading=atan2(b.x-a.x,b.z-a.z);throwTo(h,to,q.x,q.z,x,z,core.n+1,0);who[to].ask=0;tell(PASS,core.n,heroes.indexOf(h)+4*heroes.indexOf(to),q.x,q.z,x,z,0);return true
  }
  function throwTo(h,to,x,z,tx,tz,n,age,y=0){flying('pass',toss({x,y:y||leaves[h][1],z,tx,ty:chest[to],tz}),h,n,age,{to});if(age<.5)emit('pass',{who:h,to,x,y:1,z})}
  // Back to whoever has thrown, wherever it is just now: a pass to himself. The height goes along with it.
  function back(p){
    const h=me(),i=heroes.indexOf(h),x=r2(core.x),z=r2(core.z),y=max(2,round(core.y*10));
    throwTo(h,h,x,z,r2(p.x),r2(p.z),core.n+1,0,y/10);tell(PASS,core.n,i*5+16*y,x,z,r2(p.x),r2(p.z),0)
  }
  // Out of his hands, for whatever reason: it rolls away a little.
  function let_go(h,push=0){
    if(holder()!==h||!mine(body(h)))return;
    const b=body(h),x=r2(clamp(core.x,court.x0+.4,court.x1-.4)),z=r2(clamp(core.z,court.z0+.2,court.z1-.4)),v=push*.9;
    roll(h,x,z,r2(sin(b.heading)*v),r2(cos(b.heading)*v),core.n+1);tell(LIE,core.n,heroes.indexOf(h),x,z,core.vx,core.vz,0)
  }
  function roll(h,x,z,vx,vz,n,age=0,y=.5){flying('loose',drop({x,y,z,vx,vz,vy:y>.5?1.2:0}),h,n,age,{vx,vz})}
  // Somebody jumps up right before him, and smack: that was no goal. Whoever jumps says so, on his own
  // screen he has seen it. For whoever has thrown it is no miss.
  function swat(){
    const s=core.shot;if(core.where!=='air'||core.kind!=='shot'||core.done||core.t<.05||core.t>.55)return;
    const o=rings[s.hoop],d=hypot(o.x-s.x,o.z-s.z)||1,ux=(o.x-s.x)/d,uz=(o.z-s.z)/d;
    for(const q of heroes){
      const b=body(q);if(q===s.by||!b||!mine(b)||!there(q)||!b.air||b.y<floorY+.12||q!==me()&&core.t>.32||core.rider&&core.rider.h===q)continue;
      const f=(b.x-s.x)*ux+(b.z-s.z)*uz,l=(b.x-s.x)*uz-(b.z-s.z)*ux;if(f<-.1||f>min(d,2.1)||abs(l)>.85)continue;
      const e=l>0?1:-1,x=r2(b.x),z=r2(b.z),vx=r2(uz*e*2.3-ux*.8),vz=r2(-ux*e*2.3-uz*.8);
      hit(q,s.by,x,z,vx,vz,core.n+1);tell(LIE,core.n,heroes.indexOf(q),x,z,vx,vz,2);if(q===me()&&live(s.by))emit('medal',{id:'hoop-block'});return
    }
  }
  function hit(q,by,x,z,vx,vz,n){
    const b=body(q),y=reach[q]+.1+(b?max(0,b.y-floorY):.4);roll(q,x,z,vx,vz,n,0,y);emit('swat',{who:q,by,x,y,z,me:by===me(),mine:q===me()});
    if(joins(q))feel(q,'laugh');if(by&&by!==q&&joins(by))feel(by,'oh')
  }

  // ---- What the owner says, and says again for whoever has missed it
  function speaker(){const b=core.by&&body(core.by);if(core.by&&b&&(live(core.by)||mine(b)))return mine(b);return first()}
  // The first of the players says it as well, only less often: whoever had the ball last may be somebody
  // who has just come and knows nothing yet.
  const first=(but='')=>heroes.find(h=>h!==but&&live(h))===me();
  function say(){
    said=0;const i=heroes.indexOf(core.by);
    if(core.where==='held')tell(HOLD,core.n,i,core.total,core.hot?1:0);
    else if(core.where==='air'){
      const s=core.shot,p=core.path;
      if(core.kind==='shot')tell(SHOT,core.n,code(s),s.x,s.y,s.z,s.out*1000+s.seed,r2(core.t));
      else if(core.kind==='pass'&&core.to===core.by&&core.t<p.arrive+1)return;
      else tell(LIE,core.n,i,r2(p.end.x),r2(p.end.z),0,0,1)
    }else if(core.n)tell(LIE,core.n,max(0,i),r2(core.x),r2(core.z),0,0,1)
  }
  function hear(h,kind,...v){
    if(h===me())return;
    // The higher number counts. Whoever knows of more strokes says so.
    if(kind===SUM){if(v[0]>core.total&&v[0]<1e5)core.total=floor(v[0]);else if(v[0]<core.total){my.more=true;sum=max(sum,4.8)}return}
    if(kind===ASK){const q=heroes[v[0]];if(q&&!mine(body(q)||null)&&body(q)){who[q].ask=5;core.since=min(core.since,20);emit('ask',{who:q,x:body(q).x,z:body(q).z})}return}
    if(kind===FIVE){five.hear(h,...v);return}
    if(kind===PUFF){if(core.kind==='shot'&&core.by===me())puffed(min(3,v[0]|0));return}
    if(kind===LOAD){const q=heroes[v[0]];if(q&&body(q)&&!mine(body(q)))who[q].load=v[1]?max(.01,who[q].load):0;return}
    const n=v[0],by=heroes[(kind===LIE||kind===HOLD?v[1]:v[1]%4)|0];if(!by||!Number.isFinite(n))return;
    if(kind===HOLD&&v[2]>core.total&&v[2]<1e5)core.total=floor(v[2]);
    // Older than what I know, or the same word again. Two have touched it in one moment: the first in the row has it.
    if(n<core.n||n===core.n&&(by===core.by||heroes.indexOf(by)>heroes.indexOf(core.by)))return;
    // Who is led on my own screen has no ball that I do not know of.
    // His friends believe he has it, and he does not: a word has got lost. Then it lies at his feet, for all of them,
    // or each would wait for the other one's throw for ever.
    if(mine(body(by))&&kind!==LIE&&live(by)){
      if(n>core.n){
        core.n=n;const b=body(by);
        // While my line was down somebody led me, and I have picked it up over there. A throw of mine goes on.
        if(kind===HOLD&&holder()!==by){core.n=n+1;said=99;if(core.where!=='air'||core.by!==by)Object.assign(core,{by,where:'lie',kind:'',path:null,shot:null,to:'',x:r2(b.x),z:r2(b.z),y:low,t:0,since:0})}
      }
      return
    }
    const was=holder();
    if(kind===HOLD){give(by,n);core.hot=!!v[3];const b=body(by);if(b)emit('take',{who:by,how:'',x:b.x,y:chest[by],z:b.z,me:false})}
    else if(kind===SHOT){const c=v[1]|0,s={by,hoop:c>>2&1,back:!!(c&8),ride:!!(c&16),hot:!!(c&32),x:v[2],y:v[3],z:v[4],out:floor(v[5]/1000),seed:v[5]%1000};if(!ends[s.out])return;launch(s,n,max(0,v[6]))}
    else if(kind===PASS){const to=heroes[v[1]>>2&3];throwTo(by,to,v[2],v[3],v[4],v[5],n,max(0,v[6]),(v[1]>>4)/10)}
    else if(kind===LIE){if(v[6]===2)hit(by,core.shot&&core.where==='air'?core.shot.by:'',v[2],v[3],v[4],v[5],n);else if(v[6]){Object.assign(core,{n,by,where:'lie',kind:'',path:null,shot:null,x:v[2],z:v[3],y:low,t:0,since:min(core.since,30)})}else roll(by,v[2],v[3],v[4],v[5],n)}
    if(was===me())quit()
  }
  function greet(h){if((core.n||core.total)&&(speaker()||first(h))){my.more=true;sum=9;if(core.n)say()}}

  // ---- My throw. A finger on the button: the scale runs to and fro. It is let go: off it goes.
  // The hoop that is near, or the one he runs to. With his back to a near one it goes over his head.
  function pick(a){
    let best=0,cost=99,back=false;
    rings.forEach((o,i)=>{const d=gap(a,o),off=abs(turn(a.heading,atan2(o.x-a.x,o.z-a.z))),b=off>2.1&&d<4.6&&d>1&&!(my.look>0),c=d+(b?0:3.4*go(off,.9,2.2));if(c<cost){cost=c;best=i;back=b}});
    return {hoop:best,back,d:gap(a,rings[best])}
  }
  const zone=(p,a)=>aim.zone({d:p.d,flat:abs(a.z-rings[p.hoop].z)/(p.d+.01),back:p.back,pro:five.running()});
  function begin(){
    const h=me(),a=lead(),run=five.own();if(holder()!==h||my.charge||!able(h)||run&&!five.ready())return false;
    const p=pick(a);if(run){p.hoop=run.hoop;p.back=false;p.d=gap(a,rings[p.hoop])}
    const z=zone(p,a);my.charge={t:0,u:0,v:0,hoop:p.hoop,back:p.back,d:p.d,from:z.from,to:z.to,mid:(z.from+z.to)/2,width:z.to-z.from,half:z.half,swim:z.swim,wave:z.wave,auto:false};
    a.goal=null;my.after=0;who[h].load=.01;tell(LOAD,heroes.indexOf(h),1);emit('load',{who:h,x:a.x,z:a.z});return true
  }
  // Somebody who only taps the button gets the same with two taps.
  function up(seconds){const c=my.charge;if(!c)return;if(seconds<.2&&!c.auto){c.auto=true;return}fly()}
  function fly(){
    const c=my.charge,h=me(),a=lead();if(!c)return;my.charge=null;who[h].load=0;
    if(holder()!==h){return}
    const out=judge(c,c.v,random(),(a.x-rings[c.hoop].x)*rings[c.hoop].dir<.2);
    // Nobody rides on a ball that burns, and with a clock running there is no time for it.
    const ride=puss(h)&&ends[out]==='swish'&&!c.back&&c.d<6.2&&c.d>1.2&&!core.hot&&!five.running()&&(!my.ridden||random()<.4);if(ride)my.ridden++;
    went(c,out,ride)
  }
  function went(c,out,ride){
    const h=me(),a=lead(),quick=five.running(),bonk=ends[out]==='bonk';
    // Whoever has got it on his own head needs a moment.
    my.after=bonk?quick?1.3:2:.5;my.puffs=0;fire(h,{hoop:c.hoop,back:c.back,out,ride,d:c.d});my.last={d:c.d,back:c.back,n:core.n,out,x:a.x};
    my.film={t:0,out,hoop:c.hoop,push:0,ride,quick,phase:'fly',joy:false,ten:false,f:0,b:0,e:0}
  }
  // ---- It dances on the ring, and everybody blows. Three to seven puffs in time and it goes in after
  // all; whoever has thrown it counts them. Until path.tip both ways are the same.
  const shaky=()=>core.where==='air'&&core.kind==='shot'&&!core.done&&core.path.tip>0&&core.t>core.path.main&&core.t<core.path.tip+.2;
  function puff(){
    if(!shaky())return false;const h=me();who[h].blow=.32;emit('puff',{who:h,x:rings[core.shot.hoop].x,y:RIM-.35,z:rings[core.shot.hoop].z});
    if(mine(body(core.by)))puffed(1);else tell(PUFF,1);return true
  }
  function puffed(n){
    if(!shaky())return;const s=core.shot;my.puffs+=n;
    if(ends[s.out]!=='tease'||core.t>=core.path.tip-.02||my.puffs<3+s.seed%5)return;
    const last=my.last&&my.last.n===core.n;launch(Object.assign({},s,{out:at('dance')}),core.n+1,core.t);if(last)my.last.n=core.n;say()
  }
  function quit(){const c=my.charge;my.charge=null;if(c){who[me()].load=0;tell(LOAD,heroes.indexOf(me()),0)}}

  // ---- Through the ring
  function goal(){
    const s=core.shot,o=rings[s.hoop];core.done=true;core.total++;const ten=core.total%10===0;
    if(ten)core.party=5;
    emit('goal',{who:s.by,total:core.total,ten,x:o.x,y:RIM,z:o.z,me:s.by===me(),out:ends[s.out],hot:!!s.hot,five:s.by===me()&&five.running()?five.count()+1:0});
    for(const h of heroes)if(joins(h))feel(h,ten?'dance':h===s.by?'yes':'joy');
    if(s.by===me()){
      my.row++;aim.done(true);const l=my.last;
      if(my.row%3===0)emit('medal',{id:'hoop-three'});
      if(my.row===HOT){emit('hot',{who:s.by,x:o.x,y:RIM,z:o.z,me:true});pro.grant('hoop','Баскетбол','hoop-pro')}
      if(l&&l.n===core.n){if(l.back)emit('medal',{id:'hoop-back'});else if(l.d>6.35)emit('medal',{id:'hoop-far'})}
      five.goal(!!s.hot)
    }
  }
  function missed(){
    const s=core.shot;core.done=true;emit('miss',{who:s.by,out:ends[s.out],x:core.x,y:core.y,z:core.z,me:s.by===me()});
    if(s.by===me()){my.row=0;aim.done(false)}
    for(const h of heroes)if(joins(h))feel(h,h===s.by?ends[s.out]==='bonk'?'bonk':'oh':ends[s.out]==='bonk'||ends[s.out]==='over'?'laugh':'oh')
  }
  const joins=h=>{const b=body(h);return !!b&&there(h)&&within(b,1.5)&&!(core.rider&&core.rider.h===h)};
  function feel(h,what){const q=who[h];q.mood=what;q.moodT=0}

  // ---- The ball in every step
  function ball(dt){
    core.t+=dt;core.since+=dt;
    if(core.where==='held'){
      const h=core.by,b=body(h),q=who[h];
      if(!b||!there(h)||b.perch){if(b&&mine(b))let_go(h);else if(core.t>4)lay(h);return}
      q.still=b.pace>.25?0:q.still+dt;
      const moving=b.pace>.25,hz=moving?2.15:1.5,was=core.beat;core.beat+=dt*hz;core.calm=clamp(core.calm+(q.still>(h==='girl'?1.5:.45)?dt/.45:-dt/.22),0,1);
      const l=q.load>0?1:0;core.up+=(l-core.up)*ease(dt,l?12:16);
      const f=h==='girl'?mix(.36,.26,core.up):h==='dog'?.60:mix(0,.40,core.up),side=h==='girl'?-.23*(1-core.up):0,s=sin(b.heading),c=cos(b.heading);
      core.x=clamp(b.x+s*f+c*side,court.x0,court.x1);core.z=clamp(b.z+c*f-s*side,court.z0-1,court.z1);core.y=low;
      if(h==='girl'&&core.calm<.5&&core.up<.4&&floor(core.beat)!==floor(was))emit('dribble',{x:core.x,y:.1,z:core.z,fast:moving});
      if(pet(h)&&moving&&floor(core.beat*.5)!==floor(was*.5))emit('nudge',{x:core.x,y:.1,z:core.z,cat:puss(h)});
      if(!mine(b))return;
      core.since=0;
      if(!within(b,.45)||!able(h))let_go(h);
      return
    }
    if(core.where!=='air')return;
    const p=core.path,s=core.shot;
    while(core.cue<p.cues.length&&p.cues[core.cue].t<=core.t){const c=p.cues[core.cue++];emit('cue',{name:c.what,k:c.k,x:c.x,y:c.y,z:c.z,who:core.by})}
    if(core.kind==='shot'&&!core.done){const o=ends[s.out];if(p.goal>=0){if(core.t>=p.goal)goal()}else if(core.t>=(o==='bonk'||o==='over'?p.main:p.free))missed()}
    place()
  }
  // Whoever had it is gone: it lies where he stood, on every screen by itself.
  function lay(h){const x=clamp(core.x,court.x0+.5,court.x1-.5),z=clamp(core.z,court.z0+.2,court.z1-.5);Object.assign(core,{where:'lie',kind:'',path:null,shot:null,x,z,y:low,t:0});if(h===me())quit()}

  // ---- Who gets it. Standing by the ball is enough; high in the air one has to jump for it.
  function grasp(h,b){
    if(core.where==='held'||!able(h))return '';
    // Somebody has his minute: the ball is his. Only whoever jumps into it may have it.
    const r=five.runner();if(r&&r.stage<3&&r.h!==h&&!b.air)return '';
    const d=gap(b,core);
    if(core.where==='lie')return d<.62?'ground':'';
    const p=core.path,own=core.by===h,late=core.t>=p.free;
    if(core.kind==='pass'){
      if(core.to===h&&core.t>p.arrive-.14&&core.t<p.arrive+.6&&d<1.35)return 'pass';
      if(own&&core.t<p.arrive+.4)return ''
    }else if(own&&(!late||core.shot&&ends[core.shot.out]==='bonk'&&core.t<p.main+1.7))return '';
    if(d>.60||core.y>reach[h]+max(0,b.y-floorY))return '';
    if(late&&(core.kind!=='loose'||!own||core.t>1.1))return b.air&&core.y>.6?'air':'ground';
    // Before that only for whoever really jumps for it, and never while it sits on the ring.
    return !own&&b.air&&core.t>.22&&(core.kind!=='shot'||core.t<p.ring[0]||core.t>p.ring[1])?'air':''
  }
  function catches(){
    const h=me(),a=lead();
    if(!my.charge&&my.after<=0&&(core.since<60||a.pace>.1||my.seek)){const how=grasp(h,a);if(how&&(how!=='ground'||core.n||my.seek||a.pace>.1)){take(h,how==='ground'?'':how);return}}
    for(const q of heroes)if(q!==h&&led(q)&&(who[q].job==='fetch'||core.kind==='pass'&&core.to===q)){const how=grasp(q,body(q));if(how){take(q,how==='ground'?'':how);return}}
  }

  // ---- Friends whom nobody plays. They fetch the ball, throw it over, try it themselves, look up
  // to the ring and are glad. Never quicker than the child.
  const order=['dog','girl','cat','red'];
  // Who jumps about before the one with the clock: the ginger one likes it best.
  const guard=r=>r&&r.stage===2&&guarded(r.left)?['red','cat','dog'].find(h=>h!==r.h&&!live(h)&&!!body(h)&&there(h)):'';
  function mates(dt){
    const on=playing()&&!away(),ball=holder(),a=lead(),o=rings[pick(ball&&body(ball)||a).hoop];let fetch='';
    if(on&&core.where!=='held'&&(core.where==='lie'||core.t>core.path.free-.2)&&!(core.kind==='pass'&&core.path&&core.t<core.path.arrive+.5)){
      // Whoever is nearest goes, but the one who plays has the first right.
      const at=core.where==='air'&&core.path.T-core.t<2.5?core.path.end:core,mine2=gap(a,at),wait=mine2<3?2.6:1;let best=99;lone+=dt;
      if(!five.runner()&&lone>wait||my.ask>0)for(const h of order)if(led(h)&&within(body(h),3)&&!live(h)){const d=gap(body(h),at);if(d<best){best=d;fetch=h}}
      if(my.seek&&mine2<best+2.5)fetch=''
    }else lone=0;
    const five_=five.runner(),block=guard(five_);
    order.forEach((h,i)=>{
      const q=who[h],b=body(h);
      if(!on||!b||!led(h)||gap(b,middle)>13){if(q.job){q.job='';if(b)b.goal=null}return}
      if(core.rider&&core.rider.h===h)return;
      q.t+=dt;
      if(block===h){
        // Before his nose, up on two legs, and hop! One has to wait until he is down again.
        const p=spots[five_.hoop][five_.i],ring=rings[five_.hoop],l=gap(p,ring);q.job='guard';q.guard=.2;q.at.x=p.x+(ring.x-p.x)/l*1.1;q.at.z=p.z+(ring.z-p.z)/l*1.1;
        if(b.air||b.windup>0)return;
        if(kit.go(b,q.at,3,dt,.2)){kit.face(b,p,dt,10);if((q.hop=(q.hop||0)+dt)>2.1){q.hop=0;prepareJump(b,puss(h))}}return
      }
      if(ball===h){q.job='ball';mine_(h,b,q,dt);return}
      if(fetch===h){q.job='fetch';const at=core.where==='air'&&core.path.T-core.t<1.6&&core.y<.4?core.path.end:core;kit.go(b,at,h==='girl'?2.5:3,dt,.3);return}
      if(core.kind==='pass'&&core.where==='air'&&core.to===h){q.job='catch';kit.rest(b,dt);kit.face(b,core,dt,14);return}
      // A place beside the hoop from where one sees everything and stands in nobody's way.
      if(five_&&five_.stage<3){
        // Beside the post, on the side he does not throw from: there one sees them, and nobody stands on a spot.
        const w=rings[five_.hoop],k=spots[five_.hoop][five_.i].z<w.z?1:-1;q.job='look';q.wait=0;q.at.x=w.x+w.dir*(h==='girl'?-.2:.25);q.at.z=w.z+k*(h==='dog'?1.1:h==='girl'?1.9:h==='cat'?2.6:3.1)
      }else if(q.job!=='look'||(q.wait-=dt)<=0||gap(q.at,o)>5){
        q.job='look';q.wait=3+random()*4;const s=h==='dog'?1:h==='girl'?-1:h==='cat'?1:-1,far=h==='dog'?1.3:h==='girl'?2.2:2.6;
        q.at.x=o.x+o.dir*(far+random()*.8);q.at.z=o.z+s*(puss(h)?1.35:2.1+random()*.7);if(gap(q.at,a)<1){q.at.z=o.z-s*2.3}
      }
      if(kit.go(b,q.at,h==='girl'?2.3:2.8,dt,.25)){kit.face(b,core.where==='held'?body(core.by):core,dt,7);
        // Now and then: throw it to me!
        if(ball===me()&&!my.charge&&core.t>5.5&&q.ask<=0&&my.told<=0&&gap(a,o)>4.6){q.ask=5;my.told=16;emit('ask',{who:h,x:b.x,z:b.z,led:true})}
        // On his toes, and up, when it dances on the ring.
        if(pet(h)&&core.where==='air'&&core.kind==='shot'&&core.t>core.path.main&&core.t<core.path.ring[1]&&!b.air&&random()<dt*1.2)prepareJump(b,puss(h))}
    })
  }
  // One of them has the ball.
  function mine_(h,b,q,dt){
    const o=rings[pick(b).hoop],d=gap(b,o),pal=heroes.find(p=>p!==h&&who[p].ask>0&&live(p)&&within(body(p),.6))||(live(me())&&within(lead(),.4)&&me()!==h?me():heroes.find(p=>p!==h&&live(p)&&body(p)&&within(body(p),.4)));
    if(q.t>1e3)q.t=0;
    if(!q.plan){
      // He keeps it for a breath, then he throws it over, or he tries it himself.
      q.plan=who[pal]&&who[pal].ask>0?'pass':!pal||random()<.34?'shoot':'pass';q.t=0;q.pause=.7+random()*.7
    }
    if(pal&&who[pal].ask>0&&q.plan!=='aim')q.plan='pass';
    if(q.plan==='pass'){
      if(!pal){q.plan='shoot';return}
      kit.rest(b,dt);kit.face(b,body(pal),dt,9);
      if(q.t>(who[pal].ask>0?.45:q.pause)&&abs(turn(b.heading,atan2(body(pal).x-b.x,body(pal).z-b.z)))<.3){if(gap(b,body(pal))<.9){kit.go(b,{x:b.x+(b.x-body(pal).x),z:b.z+(b.z-body(pal).z)},2,dt,.2);if(q.t<3)return}q.plan='';pass(h,pal)}
      return
    }
    if(q.plan==='shoot'){
      const x=o.x+o.dir*2.4,z=o.z+clamp(b.z-o.z,-1.6,1.6);
      if(d>3.8||d<1.3){if(kit.go(b,{x,z},h==='girl'?2.3:2.7,dt,.3)&&q.t<9)q.t=max(q.t,3);if(q.t<9)return}
      q.plan='aim';q.t=0;q.load=.01;q.out=-1
    }
    // He aims, wags, sticks out his tongue. Sometimes it goes in and sometimes on his own nose.
    kit.rest(b,dt);kit.face(b,o,dt,10);
    if(q.t>1.15){
      const g=random(),n=['swish','bank','dance','stuck','tease','front','board','bonk','over'],w=[.12,.12,.16,.06,.16,.12,.08,.13,.05];let i=0,s=0;while(i<8&&(s+=w[i])<g)i++;
      q.plan='';q.load=0;fire(h,{hoop:rings.indexOf(o),back:false,out:ends.indexOf(n[i]),ride:puss(h)&&i===0&&d<6,d})
    }
  }

  // ---- A cat who hugs the ball flies along with it, hangs in the net for a while and plops down.
  function rider(dt){
    const r=core.rider;if(!r)return;const b=body(r.h);r.t+=dt;
    if(!b||!there(r.h)){core.rider=null;return}
    // The cat of somebody else is put there in fit().
    if(mine(b))seatRider(r,b);
    if(r.t>=r.path.main+HANG+FALL){core.rider=null;land(b);emit('plump',{who:r.h,x:b.x,y:0,z:b.z});feel(r.h,'yes')}
  }
  const spot={x:0,y:0,z:0};
  function seatRider(r,b){
    const m=r.path.main,o=r.o,t=r.t;b.goal=null;if(b.way&&b.way.length)b.way=[];b.pace=b.speed=0;b.windup=b.impact=0;b.floor=floorY;b.air=true;b.v=.01;
    // He turns his face to whoever looks up at him.
    const h0=atan2(o.x-r.path.at(0,spot).x,o.z-spot.z),f=my.film,look=h0+turn(h0,r.look+(f&&f.ride&&f.turns&&f.turns.ring||0));
    if(t<m){r.path.at(t,spot);b.x=spot.x;b.z=spot.z;b.y=max(floorY,spot.y-.10);b.heading=h0}
    else if(t<m+HANG){const e=.11*go(t,m+.1,m+.42);b.x=o.x+sin(look)*e;b.z=o.z+cos(look)*e;b.y=mix(RIM-.10,RIM-HUNG,go(t,m,m+.18))+.02*sin((t-m)*9);b.heading=mix(h0,look,go(t,m+.05,m+.42))+.22*sin((t-m)*5)*go(t,m+.4,m+.6)}
    else{const u=clamp((t-m-HANG)/FALL,0,1),x=o.x+o.dir*.5;b.x=mix(o.x,x,u);b.z=o.z;b.y=mix(RIM-HUNG,floorY,u*u);b.v=-3*u-.01;b.heading=look}
  }
  function land(b){
    if(!mine(b))return;resetJump(b);b.y=b.floor=floorY;b.air=false;b.impact=.235;b.tilt=b.bank=b.sink=0;
    if(!nav.valid(b.x,b.z,.2)){for(let i=0;i<24;i++){const a=i*PI/4,d=.3+.25*(i>>3),x=b.x+sin(a)*d,z=b.z+cos(a)*d;if(nav.valid(x,z,.21)){b.x=x;b.z=z;break}}}
  }

  // ---- What one sees of them: only drawn over whatever the body does
  function pose(h,b,dt){
    const q=who[h],f=q.f,holds=holder()===h,ride=core.rider&&core.rider.h===h,dogy=h==='dog';let on=0,sink=0,bank=0,tilt=0,dizzy=0,creep=0,wiggle=0,swat=0;
    for(const n in f)if(n!=='hoop'&&n!=='k')f[n]=0;
    if(q.load>0&&holds){q.load=min(6,q.load+dt)}else if(!holds)q.load=0;
    if(q.ask>0)q.ask-=dt;if(q.guard>0)q.guard-=dt;if(q.blow>0)q.blow-=dt;if(q.mood){q.moodT+=dt;if(q.moodT>(q.mood==='dance'?4.6:q.mood==='bonk'?2.3:1.7))q.mood=''}
    const out=core.where==='air'&&core.by===h&&core.t<.62?core.t:-1,back=out>=0&&core.shot&&core.shot.back;
    if(ride){
      const t=core.rider.t,m=core.rider.path.main;on=1;f.wide=1;f.mouth=.7*bump(t,.1,m);
      if(t<m){f.hands=1;f.hh=.16;f.hd=.10;f.wag=.4;tilt=mix(-.5,.6,t/m)}
      else{const up=1-go(t,m+HANG-.05,m+HANG+.12);f.held=1;f.paw=up;f.px=-.07;f.py=.84;f.pz=-.01;f.kick=t<m+HANG?.9:.3;f.hz=.12+.2*sin(t*5);f.hx=.10;f.puff=.4;bank=t<m+HANG?.16*sin((t-m)*6):0}
    }else if(holds){
      on=1;const L=core.up,T=q.load,calm=core.calm*(1-L),bt=core.beat;
      if(h==='girl'){
        // The hand waits up there for the ball and pushes it down again.
        const u=bt-floor(bt),push=.07*bump(u,.45,.9)-.015,spin=calm,effort=min(1,T/1.2);
        f.right=1;f.rx=mix(mix(-.23,-.24,spin),-.135,L);f.ry=mix(mix(.86-push,1.10+.015*sin(core.t*3),spin),mix(.80,.92,effort),L);f.rz=mix(mix(.36,.27,spin),.235,L);
        f.offer=spin*(1-L);f.flat=1-spin*(1-L);f.left=L;f.lx=.135;f.ly=mix(.80,.92,effort);f.lz=.235;
        f.lean=mix(.16*(1-spin),-.06,L);f.hx=mix(mix(.06,-.18,spin),-.24,L);f.hy=mix(-.12,0,L);f.hz=.10*spin;f.laugh=.35*spin;f.squash=L*(.30+.12*sin(T*5));f.puff=.45*L;f.tongue=0;f.wide=.3*L
      }else if(dogy){
        // On the run before her nose. When she stands still it sits up there, and she squints at it.
        const up=max(calm,L);f.hx=mix(.42,-.62,up)+.03*sin(core.t*6)*up;f.neck=mix(-.12,.22,up);f.wag=.8;f.hz=.07*sin(core.t*4.1)*up;f.wide=.9*up;f.mouth=.15*(1-up);f.squash=.52*L*min(1,.3+T);f.shut=0;bank=.03*sin(core.t*3.3)*up
      }else{
        const L2=L;sink=-(2*R-.035)*(1-L2);const w=calm;bank=(.05+.05*w)*sin(core.t*(b.pace>.25?9:4.2))*(1-L2);tilt=.04*sin(core.t*3.1)*(1-L2);f.wag=.3;f.wide=.35;f.neck=.12;
        f.sit=.0;creep=.8*L2;wiggle=L2;f.perk=0
      }
    }else if(out>=0){
      // Up on the toes, the arms after the ball.
      on=1;const e=1-go(out,.38,.62),j=bump(out,0,.5);
      if(h==='girl'){f.right=f.left=f.flat=e;f.rx=-.13;f.lx=.13;f.ry=f.ly=back?1.19:1.20;f.rz=f.lz=back?-.02:.20;f.squash=-.7*j;f.hx=back?-.75*e:-.30*e;f.lean=back?-.55*e:.05*e;f.wide=.6*e;f.mouth=.3*e;sink=-.24*j}
      else if(dogy){f.hx=mix(-.70,-.25,out/.62);f.rear=.55*j;f.squash=-.5*j;f.neck=.35*e;f.wide=.8;f.wag=1;sink=-.20*j}
      else{swat=bump(out,-.12,.42);f.wide=.8;sink=-.12*j}
    }else if(core.where==='air'&&core.kind==='pass'&&core.to===h){on=1;if(h==='girl'){f.right=f.left=1;f.rx=-.14;f.lx=.14;f.ry=f.ly=.95;f.rz=f.lz=.28;f.wide=.5;f.laugh=.3}else{f.hx=-.35;f.wide=.8;f.wag=1}}
    else if(q.blow>0){on=1;f.puff=1;f.hx=-.42;f.lean=-.08;f.squash=.12*sin(q.blow*20);f.mouth=.25}
    else if(q.guard>0&&!b.air){
      // «Не пущу!»
      on=1;const w=sin(time*8);f.rear=.85;f.hx=-.15;f.wag=1;if(dogy){f.mouth=.5;f.tongue=.5}else{f.hands=.9;f.hh=.42+.05*w;f.hd=.15;f.wide=.5}bank=.10*w
    }
    else if(q.ask>0){
      // «Мне!»
      on=1;const w=sin(time*9+heroes.indexOf(h));if(h==='girl'){f.right=f.left=1;f.rx=-.17-.03*w;f.lx=.17-.03*w;f.ry=f.ly=1.17;f.rz=f.lz=.10;f.laugh=.5;f.squash=-.35*abs(w);sink=-.05*abs(w)}else if(dogy){f.rear=.85;f.hx=-.2;f.mouth=.5;f.tongue=.5;f.wag=1}else{f.rear=.85;f.hands=.8;f.hh=.40+.04*w;f.hd=.17;f.wide=.6}
    }
    else if(core.where==='air'&&core.kind==='shot'&&!core.done&&b.pace<.5&&joins(h)){
      // Is it going in? Every nose follows the ball, she presses her hands together.
      on=1;const up=clamp(atan2(core.y-(h==='girl'?1.15:dogy?.62:.42),max(.25,hypot(core.x-b.x,core.z-b.z))),0,1.35),w=sin(time*11);f.hx=-.56*up;f.wide=.7;f.squash=.05*w;
      if(h==='girl'){f.right=f.left=1;f.rx=-.035;f.lx=.035;f.ry=f.ly=.99+.008*w;f.rz=f.lz=.17;f.mouth=.22;f.lean=-.05*up}else if(dogy){f.wag=1;f.neck=.25;f.mouth=.2}else{f.rear=.55;f.hands=.5;f.hh=.30;f.hd=.12;f.wag=.4}
    }
    const t=q.moodT;
    if(q.mood&&!holds&&!ride&&out<.3){
      on=1;const e=hold(t,0,1.7);
      if(q.mood==='yes'||q.mood==='joy'||q.mood==='dance'){
        const d=q.mood==='dance',k=d?hold(t,0,4.6):e,w=abs(sin(t*(d?6.2:8)+heroes.indexOf(h)*.8));
        if(h==='girl'){f.laugh=.95*k;f.right=f.left=k;f.rx=-.19;f.lx=.19;f.ry=f.ly=1.08+.10*w;f.rz=f.lz=.06+.05*w;f.squash=(.35-.8*w)*k;sink=-(d?.12:.16)*w*k;f.hz=d?.16*sin(t*6.2)*k:0}
        else if(dogy){f.rear=(d?.8:.7)*k;f.wag=1;f.mouth=.6*k;f.tongue=.6*k;f.shut=.6*k;f.hz=.2*sin(t*6)*k;sink=-.10*w*k}
        else{f.rear=.8*k;f.hands=.7*k;f.hh=.36+.06*w;f.hd=.16;f.shut=.7*k;f.wag=.5;sink=-.08*w*k;f.hz=.16*sin(t*6+1)*k}
      }else if(q.mood==='bonk'){
        const s=hold(t,.02,2.3);dizzy=hold(t,.1,1.5);f.squash=.8*bump(t,0,.28)*(h==='girl'?.6:1);f.shut=.9*bump(t,0,.5);f.wide=.5*s;f.hz=.26*sin(t*5)*s*(1-go(t,1.2,1.6));f.hx=.12*bump(t,0,.4);
        if(h==='girl'){const u=go(t,.18,.45)*(1-go(t,1.7,2.1));f.right=u;f.rx=-.07;f.ry=1.24;f.rz=.06;f.laugh=.95*go(t,.8,1.1)*s}else{f.sit=.95*go(t,.1,.35)*(1-go(t,1.8,2.2));f.tongue=.7*go(t,.5,.8)*s;f.wag=go(t,1,1.3)}
      }else if(q.mood==='laugh'){f.laugh=e;f.shut=.6*e;f.wag=1;f.mouth=pet(h)?.6*e:0;f.hz=.12*sin(t*7)*e;f.squash=.15*sin(t*14)*e}
      else{
        // «Ой!» Both hands at the cheeks.
        const k=hold(t,0,1.35);f.wide=.9*k;if(h==='girl'){f.right=f.left=k;f.rx=-.085;f.lx=.085;f.ry=f.ly=1.10;f.rz=f.lz=.13;f.mouth=.55*k*(1-go(t,.7,1));f.laugh=.7*go(t,.75,1)*k}else{f.hz=.34*k;f.puff=.0;f.droop=.5*k;f.sit=.7*k}
      }
    }
    q.k+=(on-q.k)*ease(dt,on?14:10);if(q.k<.02&&!on)q.k=0;
    if(!q.k){if(q.on)bare(h,b);return}
    q.on=1;f.k=q.k;if(!b.fun||b.fun.hoop)b.fun=f;
    q.sink=mix(q.sink||0,sink,ease(dt,holds||ride?16:30));b.sink=abs(q.sink)>.003?q.sink:0;b.bank=bank*q.k;b.tilt=tilt*q.k;
    if(dizzy||b.fx&&b.fx.hoop){const x=b.fx&&b.fx.hoop?b.fx:b.fx={hoop:1,white:0,snow:0,spray:0,dizzy:0};x.dizzy=dizzy;if(!dizzy)b.fx=null}
    if(puss(h)&&mine(b)){b.creep=creep;b.wiggle=wiggle;q.low=creep>0||q.low;if(creep>.3)b.low=true;else if(q.low){b.low=false;if(!creep)q.low=false}if(swat>0||q.swat){b.swat=swat;q.swat=swat>0}}
  }
  const hold=(t,a,b,e=.18)=>go(t,a,a+e)*(1-go(t,b-e,b));
  function bare(h,b=body(h)){
    const q=who[h];if(!b||!q.on)return;q.on=0;q.k=0;q.sink=0;if(b.fun===q.f)b.fun=null;if(b.fx&&b.fx.hoop)b.fx=null;b.sink=b.bank=b.tilt=0;
    if(puss(h)){if(q.low)b.low=false;b.creep=b.wiggle=0;if(q.swat)b.swat=0;q.low=q.swat=false}
  }

  // ---- Every step
  function tick(dt,push=0){
    if(!(dt>0))return;
    time+=dt;my.push=push;const a=lead(),h=me();
    if(my.told>0)my.told-=dt;if(my.ask>0){my.ask-=dt;if(holder()===h)my.ask=0}if(core.party>0)core.party-=dt;
    if(my.leap)leap(dt,a);
    // Picked up from the ground: he looks for the ring, or the first throw would be the one over the head.
    if(my.look>0){my.look-=dt;if(holder()===h&&push<.3&&!my.charge&&able(h)){const o=rings[pick(a).hoop];a.heading+=turn(a.heading,atan2(o.x-a.x,o.z-a.z))*ease(dt,9)}}
    if(!core.n&&!core.total&&!near(a)&&!busyAny()&&!five.runner())return;
    if(core.rider&&!core.rider.path)core.rider=null;
    ball(dt);swat();rider(dt);five.tick(dt,push);
    if(my.after>0){my.after-=dt;if(!a.air)kit.rest(a,dt)}
    if(my.charge){
      const c=my.charge,o=rings[c.hoop];
      if(holder()!==h||!able(h))quit();
      else{
        runs(c,dt);kit.rest(a,dt);const to=atan2(o.x-a.x,o.z-a.z)+(c.back?PI:0);a.heading+=turn(a.heading,to)*ease(dt,11);
        // Nobody stands there for ever: his arms get tired, and it is off, a hair beside the green.
        if(c.t>9){c.v=min(1,c.to+.02);fly()}
      }
    }
    if(my.seek)seek(dt,push);
    catches();mates(dt);
    for(const q of heroes){const b=body(q);if(b&&(q==='girl'||q==='dog'||there(q)||core.rider&&core.rider.h===q))pose(q,b,dt);else if(b&&who[q].on)bare(q,b)}
    // Said again, for whoever has not heard it. Quiet when nobody plays.
    said+=dt;sum+=dt;
    if(walk.crew&&core.n&&said>(awake()?2:7)*(speaker()?1:2.4)&&(speaker()||first()))say();
    if(walk.crew&&core.total&&sum>6&&(speaker()||my.more||sum>9&&first())){sum=0;my.more=false;tell(SUM,core.total)}
    shoot_(dt)
  }
  const near=a=>within(a,7),busyAny=()=>heroes.some(h=>who[h].on||who[h].job);
  // To the ball, wherever it rolls. The stick calls it off.
  function seek(dt,push){
    const a=lead();my.tug=push>.35?my.tug+dt:0;
    if(holder()||!able(me())||my.tug>.25||(my.seekFor+=dt)>14){my.seek=false;a.goal=null;return}
    const at=core.where==='air'&&core.y<.5&&core.path.T-core.t<1.4?core.path.end:core;kit.go(a,at,run*1.12,dt,.28)
  }
  function fetch(){if(!able(me())||holder())return false;my.seek=true;my.seekFor=0;my.tug=0;core.since=min(core.since,20);lead().goal=null;return true}
  // The girl has no jump of her own on the walk. Here she has.
  function leap(dt,a){
    const l=my.leap;if(!mine(girl)){my.leap=null;return}
    // Whoever is played meanwhile: what goes up comes down. Only another game that has her puts her where it wants.
    if(a!==girl&&taken(girl)){my.leap=null;girl.air=false;girl.v=0;return}
    l.v-=11.5*dt;girl.y+=l.v*dt;girl.air=true;girl.v=l.v;if(girl.y<=floorY&&l.v<0){girl.y=floorY;girl.air=false;girl.v=0;my.leap=null;emit('land',{x:girl.x,z:girl.z})}
  }
  function jump(){
    const h=me();if(my.charge||riding()||my.after>0||five.running())return true;
    if(h!=='girl'||!playing()||!here(girl,.3)||walk.busy()||girl.perch)return false;
    if(!my.leap&&girl.y<=floorY+.01){my.leap={v:3.55};girl.cheer=max(girl.cheer,.7);emit('jump',{x:girl.x,y:.4,z:girl.z})}return true
  }
  // «Мне!»
  function ask(){
    const h=me();my.ask=5;who[h].ask=5;tell(ASK,heroes.indexOf(h));emit('ask',{who:h,x:lead().x,z:lead().z,me:true});return true
  }
  function snatch(){const h=me(),q=holder();if(!q||q===h||core.t<1.1||!able(h)||gap(lead(),body(q))>1.35)return false;return take(h,'snatch')}

  // ---- «Пять точек», see hoop-pro.js
  const five=makeFive({core,my,walk,kit,pro,tickets,emit,me,lead,live,there,holder,able,away,take,quit,back,begin,
    word:(...v)=>tell(FIVE,...v),fresh(){quit();my.film=null;my.seek=false;my.ask=0},
    cheer(won){core.party=4;my.film={t:9,out:0,hoop:0,push:0,phase:'face',joy:true,ten:won,f:0,b:0,e:0};last='five';for(const h of heroes)if(joins(h))feel(h,won?'dance':'joy')}});

  // ---- What the button says
  const go1={id:'hoop-go',label:'Играть!',icon:'hoop',at:{x:0,z:0},range:6.4,bias:-2.6,tap:fetch};
  const throw_={id:'hoop-shoot',label:'Бросай!',icon:'hoop-shoot',at:null,range:9,bias:-30,soon:true,hold:{down:begin,up}};
  const over={id:'hoop-over',label:'Через голову!',icon:'hoop-back',at:null,range:9,bias:-30,soon:true,hold:{down:begin,up}};
  const give_={id:'hoop-pass',label:'Пас!',icon:'hoop-pass',face:'',at:null,range:9,bias:-31,hop:2,soon:true,tap(){const h=me(),to=give_.to;return pass(h,to)}};
  const again={id:'hoop-again',label:'Ещё разок!',icon:'hoop-pro',at:null,range:9,bias:-33,hop:2,soon:true,tap:()=>five.start()},blow={id:'hoop-blow',label:'Дуй!',icon:'hoop-blow',at:null,range:9,bias:-40,hop:3,soon:true,tap:puff};
  const block_={id:'hoop-block',label:'Сбей!',icon:'hoop-block',at:null,range:9,bias:-16,hop:3,soon:true,tap(){const a=lead(),b=body(block_.foe);if(b)a.heading=atan2(b.x-a.x,b.z-a.z);return me()==='girl'?jump():walk.hop()}},ask_={id:'hoop-ask',label:'Мне!',icon:'hoop-ask',at:null,range:9,bias:-12,soon:true,tap:ask},snap={id:'hoop-snatch',label:'Цап!',icon:'hoop-ball',at:null,range:9,bias:-14,soon:true,tap:snatch};
  const faces={girl:'girl-icon',dog:'lili-icon',cat:'winter-icon',red:'cat-ryzhik'};
  function offers(a){
    const h=me(),q=holder();if(walk.over||away())return none;
    if(shaky()&&here(a,3.4)){blow.at=a;return [blow]}
    if(five.again()&&here(a,1)){again.at=a;return [again]}
    if(q===h){
      const pal=heroes.filter(p=>p!==h&&who[p].ask>0&&body(p)&&there(p)&&within(body(p),.6)).sort((p,s)=>+live(s)-+live(p)||gap(a,body(p))-gap(a,body(s)))[0];
      if(pal){give_.to=pal;give_.face=faces[pal];give_.at=a;return [give_]}
      const o=pick(a).back?over:throw_;o.at=a;o.hop=my.played&&!my.last?1:0;return [o]
    }
    if(!here(a,3.4)||!able(h))return none;
    const r=five.runner();
    // Whoever stands by somebody with the clock, or before one who aims, jumps. Nothing else is offered there.
    const foe=r&&r.stage<3&&r.h!==h&&live(r.h)?r.h:q&&live(q)&&who[q].load>0?q:'';
    if(foe&&here(a,.6)&&gap(a,body(foe))<2.9){block_.at=a;block_.foe=foe;return [block_]}
    if(r&&r.h!==h)return none;
    if(q){if(!here(a,.6))return none;if(live(q)&&core.t>1.1&&gap(a,body(q))<1.15){snap.at=a;return [snap]}if(who[h].ask>0)return none;ask_.at=a;return [ask_]}
    // Whoever has thrown may run below the ring at once.
    if(my.seek||core.where==='air'&&core.kind==='shot'&&core.by!==h&&core.t<core.path.main)return none;
    go1.at.x=core.x;go1.at.z=core.z;go1.range=my.played&&awake()?11:6.4;go1.label=my.played&&awake()?'Мяч!':'Играть!';go1.icon=my.played&&awake()?'hoop-ball':'hoop';go1.bias=my.played&&awake()?-16:-2.6;return [go1]
  }
  const now_={id:'hoop-now',label:'Отпусти!',icon:'hoop-shoot',at:null,soon:true,tap:()=>{if(my.charge)fly();return true}};
  function prompt(){
    const c=my.charge;if(!c){if(!five.running())return null;const b=shaky()?blow:throw_;b.at=lead();if(b===throw_)throw_.hop=0;return b}const g=c.v>=c.from&&c.v<=c.to;now_.at=lead();now_.label=c.auto?'Жми!':'Отпусти!';now_.icon=c.back?'hoop-back':'hoop-shoot';now_.hop=g?3:0;return now_
  }
  const scale={value:0,from:0,to:1,icon:'hoop-ball'};
  function gauge(){const c=my.charge;if(!c)return null;const k=v=>round(v*250)/250;scale.value=c.v;scale.from=k(c.from);scale.to=k(c.to);scale.warm=warm(c);scale.warm=[k(scale.warm[0]),k(scale.warm[1])];return scale}
  const dream={endless:true,id:'hoop',icon:'hoop',at:home,rank:2,say:''},words={girl:'Поиграем в баскетбол?',dog:'Лили хочет мячик в кольцо!',cat:'Винтер хочет в баскетбол!',red:'Рыжик хочет в баскетбол!'};
  function wish(){
    if(walk.over)return null;const a=lead();
    if(playing()&&here(a,.5)&&my.played){dream.rank=0;dream.quiet=holder()===me()||!!my.charge||!!my.film;dream.icon=holder()===me()?'hoop-shoot':'hoop-ball';dream.at=holder()===me()?rings[pick(a).hoop]:holder()?body(holder()):core;dream.say=holder()===me()?'Держи кнопку и отпусти на зелёном!':'Беги за мячом!';return dream}
    dream.quiet=false;dream.rank=2;dream.icon='hoop';dream.at=core.where==='held'?home:core;dream.say=words[me()];return dream
  }
  const card={id:'hoop',title:'Баскетбол',icon:'hoop',at:home,then:()=>{if(!holder())fetch();else ask()}};
  const hard={id:'hoop-pro',title:'Пять точек',icon:'hoop-pro',pro:true,ticket:'pro',at:{x:0,z:0},then:()=>{five.start()}},cards=[card,hard];
  function menu(){card.off=walk.over?'busy':'';hard.off=five.why();const p=five.place(lead());hard.at.x=p.x;hard.at.z=p.z;return cards}
  // A finger on the ball, or on the friend who shall have it.
  const touch=[{x:0,y:R,z:0,r:50,tap(){if(!fetch()&&!holder())walk.send({x:core.x,z:core.z},fetch)}}],pals=[];
  function things(){
    const h=me(),a=lead();if(!here(a,9)||!able(h)||my.charge)return none;
    if(holder()===h){pals.length=0;for(const p of heroes)if(p!==h&&body(p)&&there(p)&&within(body(p),.5)&&(live(p)||led(p)))pals.push({x:body(p).x,y:.5,z:body(p).z,r:44,tap(){pass(h,p)}});return pals}
    if(core.where==='held'||gap(a,core)>14)return none;touch[0].x=core.x;touch[0].y=core.y;touch[0].z=core.z;return touch
  }
  function tap(){if(!my.charge)return riding()||five.running();if(my.charge.auto)fly();return true}

  // ---- Everything stops: nobody hangs in the air, nothing is left on a face
  function release(){
    five.release();quit();my.after=0;my.seek=false;my.film=null;lens=null;last='';
    if(my.leap){my.leap=null;girl.y=floorY;girl.air=false;girl.v=0}
    if(core.rider&&mine(body(core.rider.h))){const b=body(core.rider.h);core.rider=null;b.x=clamp(b.x,court.x0+.5,court.x1-.5);land(b)}
    if(holder()===me())let_go(me());
    for(const h of heroes){const q=who[h],b=body(h);q.job=q.plan='';q.mood='';q.ask=q.guard=q.blow=0;if(b)bare(h,b)}
  }
  const has=b=>{
    if(b===lead()&&(my.charge||my.after>0||my.seek||riding()||five.running()))return true;
    if(b===girl&&my.leap&&b!==lead())return true;
    for(const h of heroes)if(body(h)===b)return !away(h)&&!!who[h].job||!!core.rider&&core.rider.h===h;return false
  };
  function fit(b,h){const r=core.rider;if(r&&r.h===h)seatRider(r,b)}

  // ---- The lens: over the shoulder while one aims, below the ring while it flies, then the faces.
  const eye={x:0,y:0,z:0,tx:0,ty:0,tz:0};
  // Nobody stands right before the glass.
  const crowded=(x,z)=>heroes.some(h=>{const b=body(h);return !!b&&there(h)&&b.y<1.2&&hypot(b.x-x,b.z-z)<1.05});
  const inside=(x,z)=>x>court.x0+.3&&x<court.x1-.3&&z>court.z0-.25&&z<court.z1-.3;
  // Where the lens stands: `turns` are the sides it may choose from, the best one first. It is chosen
  // once for every cut, or the picture would jump as soon as a friend walks by.
  const around=[0,.35,-.35,.7,-.7,1.05,-1.05,1.4,-1.4];
  function stand(k,cut,x,z,yaw,far,turns=around){
    if(!k.turns)k.turns={};let a=k.turns[cut];
    if(a===undefined){
      const X=q=>x+sin(yaw+q)*far,Z=q=>z+cos(yaw+q)*far,good=turns.filter(q=>inside(X(q),Z(q)));
      a=good.find(q=>!crowded(X(q),Z(q)));if(a===undefined)a=good.length?good[0]:turns[0];k.turns[cut]=a
    }
    eye.x=clamp(x+sin(yaw+a)*far,court.x0+.3,court.x1-.3);eye.z=clamp(z+cos(yaw+a)*far,court.z0-.2,court.z1-.3)
  }
  function framed(){
    const a=lead(),h=me(),c=my.charge,m=my.film,tall=core.tall,small=pet(h);
    const run=five.running()?five.own():null;if(run&&m&&(m.phase!=='fly'||core.kind!=='shot'))my.film=null;
    if(c||run&&!my.film){
      // Over his shoulder, himself on one side of the picture and the ring on the other. A phone held
      // upright is narrow: there the lens stands almost behind him.
      const k=run?run.eye:c,o=rings[(run||c).hoop],p=run?spots[run.hoop][run.i]:a,d=run?gap(p,o):c.d,away1=atan2(p.x-o.x,p.z-o.z),far=(small?2.9:2.75)*(tall?1.35:1),w=(tall?.20:.50)*((p.z-o.z)*o.dir>0?1:-1);
      if(!k.yaw)k.yaw=away1;stand(k,'aim',p.x,p.z,k.yaw,far,[w,-w,w*.4,-w*.4,w*1.6,-w*1.6]);eye.y=small?.85:1.30;
      const near=hypot(eye.x-p.x,eye.z-p.z),u=d*near/(near+hypot(eye.x-o.x,eye.z-o.z));eye.tx=p.x-sin(away1)*u;eye.tz=p.z-cos(away1)*u;eye.ty=small?mix(.55,RIM,.24):mix(.9,RIM,.40);if(run)eye.ty+=tall?.42:small?.30:.20;return 'aim'+(run?run.i:'')
    }
    if(!m)return '';
    const o=rings[m.hoop],p=core.path&&core.kind==='shot'&&core.by===h?core.path:null,out=ends[m.out];
    if(m.phase==='fly'){
      if(out==='bonk')m.phase='face';
      else{
        // The throw is seen from behind him till the ball is nearly there: an empty ring is no picture.
        const near=m.ride?.05:p?clamp((p.ring[0]||p.main)-.62,.26,1.1):.26;if(m.t<near)return last.indexOf('aim')?'':'aim+';
        const until=m.ride?core.rider?99:0:p?max(p.ring[1],p.main)+.45:0;
        if(m.t>until||m.t>6)m.phase=m.quick?'end':m.ten&&m.push<.3?'board':(m.joy||m.push<.3)&&!my.seek?'face':'end';
        else{
          if(!m.at)m.at=p&&core.shot?{x:core.shot.x,z:core.shot.z}:{x:a.x,z:a.z};const q=below(o,m.at.x,m.at.z),uz=m.at.z-o.z;
          // It dances up there: for a second one sees who blows, with cheeks like balloons, then how it ends.
          const c=p&&(out==='dance'||out==='tease')?core.t-p.ring[0]:0;
          if(c>.5&&c<1.65&&(p.tip<0||core.t<p.tip-.3)){const side=m.side||(m.side=(a.z-o.z)*o.dir>0?-1:1);stand(m,'blow',a.x,a.z,a.heading+.5*side,(small?1.2:1.7)*(tall?1.2:1));eye.y=small?.34:.92;eye.tx=a.x;eye.tz=a.z;eye.ty=small?.52:1.22;return 'blow'}
          // The cat on his ball: along with him from the side, all the way up.
          if(m.ride&&core.rider&&core.rider.path&&core.rider.t<core.rider.path.main-.12){
            const x=o.x-m.at.x,z=o.z-m.at.z,l=hypot(x,z)||1,e=m.over||(m.over=inside(a.x+z/l*2.2,a.z-x/l*2.2)?1:-1),w=tall?2.7:2.1;
            eye.x=clamp(a.x+(z*e*.86+x*.5)/l*w,court.x0+.3,court.x1-.3);eye.z=clamp(a.z+(-x*e*.86+z*.5)/l*w,court.z0-.2,court.z1-.3);eye.y=.55+.55*a.y;eye.tx=a.x;eye.tz=a.z;eye.ty=.35+a.y;return 'ride'
          }
          if(out==='over'){eye.x=o.x+o.dir*4.3;eye.z=o.z+1.3*(uz>0?1:-1);eye.y=1.35;eye.tx=o.x;eye.tz=o.z;eye.ty=2.15}
          else{stand(m,'ring',o.x,o.z,q,(m.ride?2.55:2.35)*(tall?1.25:1));eye.y=m.ride?1.05:1.25;eye.tx=o.x;eye.tz=o.z;eye.ty=m.ride?1.76:RIM-.12}
          return 'ring'
        }
      }
    }
    // Ten of them: everybody looks at the board, where a star comes out of the strokes.
    if(m.phase==='board'){
      if(m.b>2.1||m.push>.28)m.phase=m.push>.28?'end':'face';
      else{eye.x=slate.x-.5;eye.z=slate.z+(tall?4.2:3.1);eye.y=1.42;eye.tx=slate.x;eye.tz=slate.z;eye.ty=1.5;return 'board'}
    }
    if(m.phase==='face'){
      const bonk=out==='bonk';
      if((bonk?m.t>3.1:m.f>(m.ten?1.9:1.25))||m.push>.28||!(m.joy||bonk))m.phase='end';
      else{
        const side=m.side||(m.side=(a.z-o.z)*o.dir>0?-1:1);stand(m,'face',a.x,a.z,m.ride?(o.dir>0?PI/2:-PI/2)+.3*side:a.heading+.42*side,(small?1.55:2.1)*(tall?1.2:1));eye.y=small?.86:1.34;eye.tx=a.x;eye.tz=a.z;eye.ty=bonk?small?.62:1.16:small?.62:1.24;return 'face'
      }
    }
    // Back behind him, so that forward is forward again.
    if(m.e>.12||m.ride||last===''||!last.indexOf('aim')){my.film=null;return ''}
    stand(m,'back',a.x,a.z,a.heading+PI,small?2.3:3.2);eye.y=small?1.1:1.75;eye.tx=a.x;eye.tz=a.z;eye.ty=small?.5:1.05;return 'back'
  }
  function shoot_(dt){
    const m=my.film;if(m){m.t+=dt;if(m.phase==='face')m.f+=dt;else if(m.phase==='board')m.b+=dt;else if(m.phase==='end')m.e+=dt;m.push=my.push>.35?m.push+dt:0;if(core.kind==='shot'&&core.by===me()&&core.done&&core.path&&core.path.goal>=0){m.joy=true;if(core.total%10===0)m.ten=true}}
    const cut=framed();if(!cut){lens=null;last='';return}
    if(cut==='aim+')return;
    if(cut!==last||!lens){film++;last=cut;lens={id:'hoop'+film+cut,own:true,melt:true}}
    const dx=eye.x-eye.tx,dz=eye.z-eye.tz,l=hypot(dx,dz)||1;
    lens.x=eye.tx+dx/l*.9;lens.z=eye.tz+dz/l*.9;lens.yaw=atan2(-dx,dz);lens.far=max(.5,l-.9)/(core.tall?1.38:1);lens.y=eye.ty;lens.high=eye.y
  }

  return {core,my,who,home,offers,prompt,gauge,wish,menu,things,tap,tick,jump,has,fit,hear,greet,release,
    busy:()=>!!my.charge||riding()||five.running(),view(aspect){core.tall=aspect<=1;return lens},
    loose:()=>playing()&&(!!who.dog.job||!!who.girl.job||holder()==='girl'||holder()==='dog'||!!my.charge||my.played),still:()=>!!my.charge||my.played&&playing(),
    nameless:b=>!!core.rider&&body(core.rider.h)===b,
    // For the picture and the tests.
    body,holder,playing,begin,up,take,pass,ask,snatch,fetch,fire,zone,pick,five,aim,puff,shaky,
    force(out){const h=me();if(holder()!==h)return false;const p=pick(lead());quit();went({hoop:five.running()?five.own().hoop:p.hoop,back:p.back,d:p.d},at(out),out==='swish'&&puss(h)&&!five.running());return true}}
}
