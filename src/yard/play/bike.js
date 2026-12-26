import {floorY} from '../layout.js';
import {turn} from '../../navigation.js';
import {resetJump,prepareJump} from '../../leap.js';
import * as P from './bike-places.js';
import * as F from './bike-films.js';
import {makeSkill} from '../../skill.js';
import {freely} from '../../tickets.js';
import {amateur} from '../../pro.js';

// The bicycle of the summer. Rules only: no three, no page, no sound, Node plays them, see rules.js
// beside it. It stands at the shed and later wherever it was left. The girl rides: the stick says where
// to, but the bicycle has a weight of its own: it gathers speed, leans into a bend, rolls on when the
// stick is let go and swings round in a cloud of dust when it is pulled back. The arrow hops, over a
// ramp it is a big slow jump with a trick. The yellow button is held for a sprint: then the bar pulls to
// one side and she keeps her balance with the stick. Pressed twice at a walk it lifts the front wheel.
// Straight through a puddle is a splash, a bend or a sprint in it ends on her bottom.
//
// Stars lie along a lap round the yard, in any order. A lap without a fall opens «Профи»: the same
// stars one after the other, over the ramps in the air, and paws instead of a clock.
//
// Whoever moves the girl moves the bicycle, see crew.js. It is never told where it is on the way: every
// screen has it under her. The others hear of the beginning, the end and of what she does. Bubbles,
// ducks, stars and puddles are asked by every screen for itself, so that a splash is always under the
// wheel. Is she a friend led by the game, she rides a lap when somebody asks her for a race.
const {PI,sin,cos,abs,min,max,hypot,atan,atan2,exp,floor,sign}=Math,{clamp,mix,smooth}=F;
const heroes=['girl','dog','cat','red'],none=[],gap=(a,b)=>hypot(a.x-b.x,a.z-b.z),ease=(dt,k)=>1-exp(-dt*k);
export const bikeMedals=[
  {id:'bike-tune',name:'Мыльный оркестр',hint:'Лопни на велосипеде весь ряд пузырей',icon:'bike-tune'},
  {id:'bike-trick',name:'Летучий велосипед',hint:'Прыгни с трамплина и нажми стрелку в воздухе',icon:'bike-ramp'},
  {id:'bike-wheel',name:'На одном колесе',hint:'Поезжай тихо, нажми жёлтую два раза и держи',icon:'bike-wheel'},
  {id:'bike-gale',name:'Быстрее ветра',hint:'Держи «Быстрее!» и равновесие, считай до пяти',icon:'bike-fast'},
  {id:'bike-lap',name:'Звёздный круг',hint:'Собери на велосипеде все звёзды',icon:'bike-lap'},
  {id:'bike-pro',name:'Три лапки',hint:'Проедь круг «Профи» быстро и без падений',icon:'bike-pro'}
];
// What she does, as numbers for the network. New ones go to the end.
const BELL=0,HOP=1,TRICK=2,WHEEL=3,CRASH=4,TOPPLE=5,BUMP=6,SKID=7,PARADE=8,FAST=9,SLIDE=10,VEER=11,LAP=12,RACE=13,GOAL=14;
const TOP=5,GRASS=3.5,SPRINT=7.6,ROUGH=4.6,near=1.95,stunt=3,gale=5,N=P.stars.length;
// The bar at full sprint: a third of the scale to one side is fine. Longer than that she veers off, still longer she falls.
export const steady={green:1/3,veer:.6,fall:1.2};

export function makeBike({walk,nav,season='summer',random=Math.random,emit=()=>{},tell=()=>{},taken=()=>false,tickets=freely,pro=amateur}){
  if(season==='winter')return {};
  const {girl,dog,cat}=walk,kit=walk.kit;
  // The bicycle as one sees it. `rise`: how much the root comes up when it stands on one wheel.
  const b={x:P.stand.x,y:0,z:P.stand.z,h:P.stand.h,tilt:0,bank:-.06,tumble:0,rise:0,steer:.25,pedal:.6,roll:0,spin:0};
  // games.js makes a copy of what comes out of here, so everything that changes lives one step deeper.
  const now={aspect:1.33,calm:false,grow:0,on:0,ducks:0,wet:0,soaked:0,moved:false,bell:{x:0,z:0,at:-9},parade:9};
  const run={ride:null,call:null,dog:false},my={on:'',dash:1,push:{x:0,z:0},stick:0,want:0,goal:null,slow:true,stood:-9,race:-99,tapped:-9};
  // The lap: which stars she has, how often she fell. `pro`: one after the other, `i` is the next one, `t` the time;
  // `count` runs down before it, `goal` afterwards, as long as everybody is pleased.
  const ring={got:P.stars.map(()=>false),n:0,falls:0,pro:false,i:0,t:0,count:0,goal:0,paws:0,quiet:0},skill=makeSkill({random});
  const chalks=P.chalks.map((q,i)=>({x:q.x,z:q.z,i,hit:9,h:0}));
  const bubbles=P.rows.map(q=>({n:0,idle:99,done:false,at:q.at.map((p,i)=>({x:p[0],z:p[1],y:P.bubble.y+.13*sin(i*2.3),pop:-1,back:0,i}))}));
  const flock=P.ducks.map((d,i)=>({x:d.x,z:d.z,i,hit:9,quack:9,look:0,vx:0,vz:0,side:0})),chain={n:0,turns:0,side:0,idle:0,last:-1};
  const wetAt=P.puddles.map(()=>false),turned=P.puddles.map(()=>0),body0=F.pose(),spot={x:0,y:0,z:0};
  let roams=false,time=0,serial=0,later=[],owned=true,note=null,forced=0,deck=0;

  const mine=a=>!!a&&!walk.away(a),me=()=>walk.me?walk.me():walk.who;
  const body=h=>h==='girl'?girl:h==='dog'?dog:h===(walk.skin||'cat')?cat:walk.mate;
  const lead=()=>walk.who==='cat'?cat:walk.who==='dog'?dog:girl,slot=h=>h===(walk.skin||'cat')?walk.tom:walk.mate;
  const there=h=>{if(h==='girl'||h==='dog')return true;const j=slot(h);return !!j&&j.out&&!j.on&&!j.den};
  const live=h=>h===me()||!!walk.crew&&walk.crew.here(h);
  // Led by the game on this very screen, and nobody else needs him just now.
  const led=h=>{const a=body(h);return !!a&&mine(a)&&a!==lead()&&there(h)&&!taken(a)&&!walk.due(a)&&!a.perch&&!(walk.games&&walk.games.drafted(a))&&!playing(h)};
  // In the middle of a prank he has no time.
  const playing=h=>!!walk.antics&&!!walk.antics.acting&&!!walk.antics.acting(h);
  const own=()=>mine(girl);
  // Whoever rides at this screen: his are the medals.
  const pilot=()=>my.on==='ride';
  const free=(x,z,r=.24)=>nav.valid(x,z,r);
  const wearing=a=>a.fun&&a.fun.bike;

  function ready(){
    const a=lead();
    return !my.on&&!walk.over&&mine(a)&&!a.perch&&!a.air&&a.y<.3&&!walk.treasure&&there(me())&&!(walk.tom&&walk.tom.arc&&a===cat)&&!(walk.hunt&&walk.hunt.on)&&!(walk.car&&walk.car.riding())&&!(a===girl&&(walk.pouring||walk.bag))&&!taken(a)
  }
  const parked=()=>!run.ride&&!run.call;
  const act=(kind,...v)=>tell(3,kind,...v);
  // A word once more in a while, for whoever has lost it. A new one makes the old ones void.
  const again=(...v)=>{tell(...v);const id=++serial;later=[{at:time+1.3,v,id},{at:time+4.2,v,id}]};

  // ---- Up she gets
  const blank=()=>({stage:'mount',t:0,v:0,w:0,push:false,soft:false,air:false,vy:0,g:0,slope:0,up:false,o:0,jump:null,wheel:{on:false,o:0,t:0,done:false,best:0},skid:0,way:0,hold:0,back:0,bump:0,land:0,mirth:0,calm:now.calm?1:0,fast:false,sp:0,sway:0,tip:0,gust:.5,lean:random()<.5?-1:1,pull:0,good:0,gale:false,veer:0,frog:0,wet:0,
    from:{x:girl.x,y:max(0,girl.y-floorY),z:girl.z,h:girl.heading},to:null,tour:null,stuck:0,edge:0,said:time,heard:time,at:null,into:null,side:1,face:0,reach:0,nx:0,nz:0,h0:b.h,cue:0});
  function begin(tour){
    const r=run.ride=blank();r.tour=tour||null;wipe();run.call=null;later=[];b.bank=-.06;girl.goal=null;girl.way=[];nose(r);if(!tour)sit()
  }
  function sit(){
    const r=run.ride;r.stage='mount';r.t=0;r.from={x:girl.x,y:max(0,girl.y-floorY),z:girl.z,h:girl.heading};resetJump(girl);girl.goal=null;girl.way=[];now.on=1;if(own())say();emit('mount',{x:b.x,z:b.z,who:'girl'})
  }
  // The state of the ride, now and then once more: whoever comes late or has lost a word knows it all.
  function say(){const r=run.ride;r.said=time;tell(1,b.x,b.z,b.h,now.ducks,(r.wheel.on?1:0)+(r.fast?2:0)+(ring.pro?4:0),r.stage==='mount'?1:0)}
  function mount(){
    if(!ready()||me()!=='girl'||!parked()||gap(girl,b)>near+1)return false;
    if(walk.busy())walk.stop();begin();my.on='ride';my.want=0;my.goal=null;my.fresh=time;return true
  }
  // And off again: she hops to the free side, it stays where it is.
  function side(){
    for(const [x,z] of [[.62,-.05],[-.62,-.05],[.62,-.5],[-.62,-.5],[0,-.95],[.95,.2],[-.95,.2],[0,1.15]]){F.on({x:b.x,z:b.z,h:b.h},x,0,z,spot);if(free(spot.x,spot.z)&&P.rampAt(spot.x,spot.z)<=0)return {x:spot.x,y:0,z:spot.z,h:b.h}}
    return {x:b.x,y:0,z:b.z,h:b.h}
  }
  function off(){
    const r=run.ride;if(!r||r.stage!=='go'||r.air)return false;
    rest3(r);r.stage='off';r.t=0;r.v=0;r.to=side();b.y=0;settle();again(2,b.x,b.z,b.h,now.ducks);emit('off',{x:b.x,z:b.z});return true
  }
  const rest3=r=>{r.wheel.on=false;r.wheel.o=r.o=0;b.tilt=b.rise=b.tumble=0;r.skid=0;r.jump=null;r.fast=false;r.sp=r.sway=r.tip=r.pull=r.veer=r.good=0};
  // Not before our door, and not in the middle of a ramp that folds up.
  function settle(){
    b.tilt=b.rise=b.tumble=b.spin=0;b.y=0;b.bank=-.06;b.steer=.25;now.moved=true;
    if(P.doorstep(b)||!free(b.x,b.z,.2))for(let i=0;i<60;i++){const a=i*2.4,q=.5+.07*i,x=b.x+sin(a)*q,z=b.z+cos(a)*q;if(free(x,z,.34)&&P.inYard(x,z)&&!P.doorstep({x,z})){b.x=x;b.z=z;break}}
  }
  function bare(a){if(!a)return;if(wearing(a))a.fun=null;a.tilt=a.bank=a.tumble=a.sink=0;if(a!==girl&&a!==dog){a.low=false}}
  function ground(a,to){
    let q=to&&free(to.x,to.z,.22)?to:null;for(let i=0;i<70&&!q;i++){const k=i*2.4,l=.05*i,x=a.x+sin(k)*l,z=a.z+cos(k)*l;if(free(x,z,.24))q={x,z}}
    if(q){a.x=q.x;a.z=q.z}resetJump(a);a.y=a.floor=floorY;a.air=false;a.v=0;a.pace=a.speed=0;a.goal=null;a.way=[];a.stuck=0
  }
  // It is over, at once and whatever was going on. `told`: the others know it already.
  function end(told){
    const r=run.ride;if(!r)return;const mineToo=own(),was=r.stage;run.ride=null;
    // She has only been on her way to it.
    if(was==='come'){girl.goal=null;girl.way=[];return}
    if(was!=='off'){if(was==='crash'||was==='topple'||was==='slide'){b.x=r.at.x;b.z=r.at.z;b.h=r.at.h}settle();if(mineToo&&!told)again(2,b.x,b.z,b.h,now.ducks)}
    bare(girl);if(mineToo)ground(girl,was==='off'?r.to:side());over()
  }

  function over(){now.on=.99;wipe();if(my.on==='ride')my.on='';my.goal=null;emit('end',{x:b.x,z:b.z})}

  // ---- On the way
  const smoothAt=(x,a,c)=>smooth((x-a)/(c-a));
  const probe={x:0,y:floorY,z:0},wheel={x:0,y:floorY,z:0};
  function nose(r){r.nx=b.x+sin(b.h)*(P.bike.front-.06);r.nz=b.z+cos(b.h)*(P.bike.front-.06)}
  // Two round bodies on one stick: her own and the front wheel. Returns how much of the way was free.
  function shove(r,dx,dz){
    const l=hypot(dx,dz);probe.x=b.x;probe.z=b.z;probe.y=floorY;nav.move(probe,dx,dz,.30);
    const wx=probe.x+sin(b.h)*(P.bike.front-.06),wz=probe.z+cos(b.h)*(P.bike.front-.06);wheel.x=r.nx;wheel.z=r.nz;wheel.y=floorY;if(hypot(wx-r.nx,wz-r.nz)>.4){wheel.x=wx;wheel.z=wz}
    nav.move(wheel,wx-wheel.x,wz-wheel.z,.17);const ex=wheel.x-wx,ez=wheel.z-wz;if(abs(ex)+abs(ez)>1e-4)nav.move(probe,ex,ez,.30);
    // Out of the yard it does not go.
    const high=now.grow>.5&&now.on?P.rampAt(probe.x,probe.z)-P.rampAt(b.x,b.z):0;if(high>.07&&!r.air)probe.x=b.x;
    if(walk.games)for(const q of walk.games.lumps())if(!q.bike){const x=probe.x-q.x,z=probe.z-q.z,d=hypot(x,z)||1e-3,k=q.r+.28-d;if(k>0){probe.x+=x/d*k;probe.z+=z/d*k}}
    r.edge=0;const fx=probe.x+sin(b.h)*.3,fz=probe.z+cos(b.h)*.3;
    if(!P.inYard(fx,fz)&&(P.inYard(b.x+sin(b.h)*.3,b.z+cos(b.h)*.3)||!P.inYard(probe.x,probe.z))){r.edge=1;const a=P.inYard(probe.x,b.z)&&P.inYard(fx,b.z+cos(b.h)*.3),c=P.inYard(b.x,probe.z)&&P.inYard(b.x+sin(b.h)*.3,fz);if(a)probe.z=b.z;else if(c)probe.x=b.x;else{probe.x=b.x;probe.z=b.z}}
    const way=l>1e-6?((probe.x-b.x)*dx+(probe.z-b.z)*dz)/(l*l):1;b.x=probe.x;b.z=probe.z;nose(r);return way
  }
  // Something soft right before the front wheel, and she comes at some speed: a bush or a heap of straw.
  const heap={x:0,z:0,r:0,hay:0};
  function soft(r,dir){
    const fx=b.x+sin(dir)*.42,fz=b.z+cos(dir)*.42,hits=(x,z,q)=>{const dx=x-fx,dz=z-fz,d=hypot(dx,dz);return d<q+.27&&abs(dx*cos(dir)-dz*sin(dir))<q*.92&&dx*sin(dir)+dz*cos(dir)>0};
    for(const q of P.shrubs)if(hits(q.x,q.z,q.r)){heap.x=q.x;heap.z=q.z;heap.r=q.r;heap.hay=0;return true}
    const slide=walk.games&&walk.games.find('slide');
    if(slide&&slide.lumps)for(const q of slide.lumps())if(q.r>.5&&hits(q.x,q.z,q.r)){heap.x=q.x;heap.z=q.z;heap.r=q.r;heap.hay=1;return true}
    return false
  }
  function roll(r,dt,x,z,push){
    r.soft=!P.paved(b.x,b.z);
    // One finger on the button and none on the stick: straight on, and no more than that.
    const lone=r.fast&&push<.08&&!r.air;if(lone){x=sin(b.h);z=cos(b.h);push=1}
    // Against a wall nobody sprints, nor does she fall off there.
    const dash=r.fast&&!lone&&push>.3&&r.v>1.2&&!r.air&&!r.skid&&r.o<.05&&r.hold<=0?1:0;r.sp+=(dash-r.sp)*ease(dt,dash?3:6);
    const top=mix(r.soft?GRASS:TOP,r.soft?ROUGH:SPRINT,r.sp)*(r.tour?r.tour.pace:1);let aim=0,want=b.h,err=0,dir=b.h;
    for(const k of ['hold','back','bump','land','veer'])r[k]=max(0,r[k]-dt);r.mirth*=exp(-dt*.9);
    if(r.hold>0)push=0;r.push=push>.08;
    if(r.push&&!r.air){want=atan2(x,z);err=turn(b.h,want);aim=top*min(1,push)*(1-.68*smoothAt(abs(err),.45,1.8))}
    // On one wheel she keeps it going by herself.
    const up=r.o;if(up>.12&&!r.air)aim=max(aim,r.wheel.on?3:2.2);
    if(!r.skid&&!r.air&&r.v>2.9&&push>.4&&abs(err)>2.05){r.skid=.6;r.way=b.h;r.wheel.on=false;act(SKID);emit('skid',{x:b.x,z:b.z,h:b.h,k:r.v/TOP})}
    if(r.skid>0){
      // The hind wheel comes round, all of it slides on for a moment, and off she goes the other way.
      r.skid=max(0,r.skid-dt);r.v=max(0,r.v-9.5*dt);dir=r.way;b.h+=turn(b.h,want)*ease(dt,6.5);r.w+=(clamp(turn(r.way,want),-1,1)*2.4-r.w)*ease(dt,9);
      if(r.v<.3||!r.skid){r.skid=0;r.v=.5}
    }else{
      if(!r.air){
        if(aim>r.v)r.v=min(aim,r.v+max(3.2-.38*r.v,4.6*r.sp)*dt);else r.v=max(aim,r.v-(r.push?3.8:1.05+.2*r.v)*dt);if(!r.push&&aim===0&&r.v<.22)r.v=0;
        const W=r.v<.7?2.9:min(2.9,6.4/r.v)*(up>.2?.6:1)*(1-.5*r.sp);
        // At full speed the bar is stiff: a bend is for afterwards.
        r.w+=(clamp(err*3.8*(1-.68*r.sp),-W,W)*(r.push?1:0)-r.w)*ease(dt,r.push?8:5)
      }else r.w*=exp(-dt*2);
      // On a sprint it goes a little to the side the bar pulls to, and a lot when she veers.
      b.h+=r.w*dt*(r.air?.4:1);dir=b.h+(r.air?0:(r.veer>0?.75:.26)*r.sway*max(r.sp,r.veer>0?.6:0))
    }
    b.h=turn(0,b.h);if(balance(r,dt,err,push))return;
    const ahead=r.v>1.7&&!r.air&&!r.skid&&soft(r,dir);if(ahead){crash(heap);return}
    if(r.back>0)shove(r,-sin(b.h)*1.5*r.back/.24*dt,-cos(b.h)*1.5*r.back/.24*dt);
    else if(r.v>0){
      const d=r.v*dt,way=shove(r,sin(dir)*d,cos(dir)*d);
      if(way<.38){
        if(r.v>2.2&&r.bump<=0){const k=r.v/TOP;r.v=0;r.hold=.34;r.back=.24;r.bump=.7;r.sway*=.4;r.wheel.on=false;act(BUMP,k);bumped(k);if(r.edge)border()}
        else{r.v=max(min(r.v,.4),r.v-11*dt);r.stuck+=dt;if(r.edge&&push>.4)border()}
      }else r.stuck=0;
      // With the wheel against a wall one can still turn round.
      if(r.stuck>.3&&r.push){b.h+=clamp(err,-1,1)*3*dt;nose(r)}
    }
    rise(r,dt);hindWheel(r,dt);
    if(b.pedal>1e3)b.pedal%=2*PI;if(r.push&&!r.air&&!r.skid||up>.12&&r.wheel.on)b.pedal+=max(1.2,r.v/.31)*dt;
    r.pedals=r.push&&!r.air
  }
  // ---- The sprint. The bar pulls to one side, now left, now right, and the further it is the more it
  // wants to go on. The stick to the other side brings it back; in a sharp bend it goes over by itself.
  // `sway` −1…1, 1 is to her left. Returns whether she fell.
  function balance(r,dt,err,push){
    if(r.sp<.05&&!r.veer){r.sway*=exp(-dt*5);r.tip=max(0,r.tip-2*dt);r.pull=0;r.good=0;return false}
    if((r.gust-=dt)<=0){r.gust=.8+.9*random();r.lean=random()<.7?-r.lean:r.lean;
      // A stone in the way, now and then: so that one never quite gets used to it.
      if(r.sp>.7&&r.good>.8&&random()<.4){r.sway=clamp(r.sway+.32*r.lean,-1,1);r.land=max(r.land,.2);emit('jolt',{x:b.x,z:b.z,h:b.h})}}
    const side=clamp(1.25*sin(err),-1,1)*(abs(err)>PI/2?2-abs(err)/PI*2:1)*push,most=(.27+.22*clamp(r.good/4))*(r.soft?1.35:1)/skill.help;
    r.pull+=(r.lean*most-r.pull)*ease(dt,4);r.sway=clamp(r.sway+(.8*r.sway+r.pull+1.9*side-.3*r.w)*r.sp*dt,-1,1);
    const was=r.tip,off=abs(r.sway)>steady.green;r.tip=off?r.tip+dt:max(0,r.tip-1.5*dt);r.good=r.sp>.7&&!off?r.good+dt:off?0:r.good;
    if(r.good>=gale&&!r.gale){r.gale=true;r.mirth=1;skill.done(true);emit('gale',{x:b.x,z:b.z});if(pilot())emit('medal',{id:'bike-gale'})}
    if(was<steady.veer&&r.tip>=steady.veer){r.veer=.55;act(VEER,sign(r.sway));emit('veer',{x:b.x,z:b.z,h:b.h})}
    if(r.tip<steady.fall)return false;
    skill.done(false);slipDown(sign(r.sway)||1,null);return true
  }
  let warned=-9;const border=()=>{if(time-warned>7){warned=time;emit('edge',{x:b.x,z:b.z})}};
  function bumped(k){const r=run.ride;r.bump=.7;emit('bump',{x:b.x+sin(b.h)*.6,z:b.z+cos(b.h)*.6,k})}
  // Up and down: ramps, hops, and what she does in the air.
  function rise(r,dt){
    const g=now.grow>.6&&now.on?P.rampAt(b.x,b.z):0;
    if(!r.air){
      const up=g>r.g+1e-5,under=g<r.g-1e-5,was=r.g;r.g=g;
      // Over the top at some speed, or over the edge at the side: she flies.
      if(r.up&&(under||g>P.ramp.high-.004)&&r.v>2.1){r.up=false;b.y=max(g,was);lift(r,true);return}
      if(was-g>.07){b.y=was;r.up=false;fly(r,false,0);return}
      b.y=g;r.up=up||r.up&&g>0&&!under;r.slope+=((up?-1:under?1:0)*atan(P.slope)-r.slope)*ease(dt,14);return
    }
    r.vy-=(r.jump.big?5.6:8.4)*dt;b.y+=r.vy*dt;r.jump.t+=dt;if(r.jump.trick){r.jump.tt+=dt;if(r.jump.tt>=r.jump.long)r.jump.over=true}
    if(b.y>g||r.vy>0)return;
    b.y=g;r.g=g;r.air=false;r.land=.34;const j=r.jump;r.jump=null;r.slope=0;landed(j)
  }
  function landed(j){
    const r=run.ride;emit('land',{x:b.x,z:b.z,h:b.h,big:j.big,trick:j.trick||0,tricked:!!j.asked});
    if(j.big){r.mirth=1;if(j.asked&&pilot())emit('medal',{id:'bike-trick'})}
  }
  function lift(r,big){
    const boost=r.boost&&time-r.boost<.45?1.16:1;r.boost=0;const vy=big?(.52*r.v+.95)*boost:2.35;act(HOP,big?1:0,vy);fly(r,big,vy)
  }
  function fly(r,big,vy){
    r.air=true;r.vy=vy;r.wheel.on=false;r.sway*=.5;r.tip=0;r.g=b.y;const T=big?(vy+Math.sqrt(vy*vy+2*5.6*b.y))/5.6:2*vy/8.4;
    r.jump={big,t:0,T,trick:0,tt:0,long:0,asked:false,over:false,n:++serial};
    emit(big?'jump':'hop',{x:b.x,z:b.z,y:b.y,h:b.h,T,k:r.v/TOP});
    // Without being asked she only throws up her arms and her legs.
    if(big&&T>.85)r.jump.auto=.26
  }
  function trick(r,n,asked){
    const j=r.jump;if(!j||!j.big||j.trick&&(j.asked||!asked))return false;const left=j.T-j.t;if(left<.5)return false;
    Object.assign(j,{trick:n,tt:0,long:min(n===1?1.1:.86,left-.06),asked,h0:b.h});emit('trick',{x:b.x,y:b.y,z:b.z,n,asked});return true
  }
  // The arrow. On the ground a hop, on the way up a ramp a higher jump, in the air a trick.
  function hop(){
    const r=run.ride;if(!r||r.stage!=='go')return true;
    if(r.air){if(r.jump.big){const n=forced||[2,3,4][deck++%3];if(trick(r,n,true))act(TRICK,n)}return true}
    r.boost=time;if(r.skid||r.hold>0||r.o>.25)return true;
    if(r.v>2.1&&now.grow>.6&&(r.g>0||P.rampAt(b.x+sin(b.h)*r.v*.4,b.z+cos(b.h)*r.v*.4)>0))return true;
    lift(r,false);return true
  }
  // One wheel in the air. Holding the button lifts it, letting go lowers it, and in the middle, where it
  // nearly stands by itself, both are slow: that is the art of it.
  const HIGH=1.12;
  function hindWheel(r,dt){
    const w=r.wheel;let o=r.o;
    if(!r.air&&(w.on||o>0)){
      const calm=1-.66*smoothAt(o,.20,.40)*(1-smoothAt(o,.90,1.08));
      w.o+=((w.on?5.8:-6.4)*calm+(o-.62)*1.1-w.o*3.3)*dt;o+=w.o*dt;
      if(o<=0){o=0;if(w.o<-.7)emit('drop',{x:b.x,z:b.z});w.o=0;if(w.on&&r.v<.8)w.on=false}
      if(o>.3){w.t+=dt;if(w.t>=stunt&&!w.done){w.done=true;r.mirth=1;emit('stunt',{x:b.x,z:b.z});if(pilot())emit('medal',{id:'bike-wheel'})}}else if(o<.1){w.t=0;w.done=false}
      if(o>HIGH&&own()){topple();return}
      o=min(o,HIGH)
    }else if(r.air&&o>0)o=max(0,o-2*dt);
    r.o=o;lay(r,o,dt)
  }
  // Everything that turns and leans follows from the speed and the bend, on every screen the same.
  function lay(r,o,dt){
    const j=r.jump,u=j&&j.trick?clamp(j.tt/j.long):0,air=r.air?clamp(-r.vy*.09,-.24,.24):0;
    b.tilt=-o+(o>.05?0:(r.slope||0)+air);b.rise=max(0,-P.bike.rear*sin(o));
    const lean=r.v<.35&&!r.push&&!r.air?-.085:-clamp(atan(r.v*r.w/9.8)*1.2,-.5,.5);const reel=(r.sway||0)*(.52+.06*sin(time*17));b.bank+=((r.skid?lean*.4:lean)-reel-b.bank)*ease(dt,r.air?3:9);
    const s=clamp(r.w*.5/max(.8,r.v),-.6,.6)+(r.v<1.4&&r.v>.05?.10*sin(time*9)*(1-r.v/1.4):0)+(r.air?0:.55*(r.sway||0)+.07*(r.sp||0)*sin(time*15));b.steer+=((r.skid?-r.w*.25:s)-b.steer)*ease(dt,10);
    b.roll+=r.v/P.bike.wheel*dt;if(b.roll>1e3)b.roll%=2*PI;b.tumble=j&&j.trick===3?-smooth(u):0;b.whirl=j&&j.trick===2?2*PI*smooth(u):0
  }

  // ---- Films: into the green, off behind
  function crash(q){
    const r=run.ride,side=(q.x-b.x)*cos(b.h)-(q.z-b.z)*sin(b.h)>=0?1:-1;act(CRASH,b.x,b.z,b.h,q.x,q.z,q.hay*2+(side>0?1:0));dive({x:b.x,z:b.z,h:b.h},q.x,q.z,q.hay,side)
  }
  function dive(at,x,z,hay,side){const r=run.ride;rest3(r);Object.assign(r,{stage:'crash',t:0,cue:0,at,into:{x,z},hay,side,face:0,v:0,w:0,air:false});my.goal=null;b.y=0;fell()}
  function topple(){
    const r=run.ride;let far=0;for(;far<2.5;far+=.25)if(!free(b.x+sin(b.h)*(far+.75),b.z+cos(b.h)*(far+.75),.24)||!P.inYard(b.x+sin(b.h)*(far+.75),b.z+cos(b.h)*(far+.75)))break;
    act(TOPPLE,b.x,b.z,b.h,far);slip({x:b.x,z:b.z,h:b.h},far)
  }
  function slip(at,far){const r=run.ride;rest3(r);Object.assign(r,{stage:'topple',t:0,cue:0,at,reach:far,v:0,w:0,air:false});my.goal=null;b.y=0;fell()}
  // Down on its side, `p` the puddle it happened in: she ends up in the middle of it.
  function slipDown(side,p){
    const s=sin(b.h),c=cos(b.h),ok=l=>free(b.x+s*l,b.z+c*l,.26)&&P.inYard(b.x+s*l,b.z+c*l)&&P.rampAt(b.x+s*l,b.z+c*l)<=0;
    let far=0;while(far<2.3&&ok(far+.15))far+=.15;
    const q={x:b.x+s*.75-c*side*.45,z:b.z+c*.75+s*side*.45};if(p){q.x=p.x;q.z=p.z}
    let along=(q.x-b.x)*s+(q.z-b.z)*c;if(far<along+.85||!free(q.x,q.z,.2)){along=max(-.7,far-1.1);q.x=b.x+s*along;q.z=b.z+c*along;if(!free(q.x,q.z,.2)){q.x=b.x;q.z=b.z}}
    const reach=min(far,max(0,along)+1.2),flags=(side>0?1:0)+(p?2:0)+4*floor(reach*20);
    act(SLIDE,b.x,b.z,b.h,q.x,q.z,flags);lie({x:b.x,z:b.z,h:b.h},q.x,q.z,flags)
  }
  function lie(at,x,z,flags){const r=run.ride;rest3(r);Object.assign(r,{stage:'slide',t:0,cue:0,at,into:{x,z},side:flags%2?1:-1,wet:flags%4>1?1:0,reach:floor(flags/4)/20,face:0,v:0,w:0,air:false});my.goal=null;b.y=0;fell()}
  function fell(){if(ring.n||ring.pro)ring.falls++}
  function film(r,dt){
    const was=r.t;r.t+=dt;const c=r.stage==='crash',lies=r.stage==='slide',cues=c?F.crashCues:lies?F.slideCues:F.toppleCues,len=c?F.CRASH:lies?F.SLIDE:F.TOPPLE;
    for(const [t,cue] of cues)if(was<t&&r.t>=t)emit('film',{cue,kind:c?r.hay?'hay':'bush':lies?r.wet?'wet':'dry':'slip',x:c&&cue!=='hit'?r.into.x:girl.x,z:c&&cue!=='hit'?r.into.z:girl.z,bx:b.x,bz:b.z,h:r.at.h});
    if(r.t<len)return;
    r.stage='go';r.t=0;r.v=r.w=0;r.hold=.05;r.mirth=1;r.cue=0;if(c)r.leaves=9;if(lies&&r.wet){r.frog=8;now.soaked=9}b.tilt=b.rise=b.tumble=0;nose(r)
  }

  // ---- By herself: a lap past everything, for whoever has asked for it
  function tour(by){
    if(!own()||live('girl')||!led('girl')||!parked())return false;
    begin({pace:.64,i:0,t:0,by,wait:0});const r=run.ride;r.stage='come';r.t=0;
    let best=0,d=1e9;P.lap.forEach((p,i)=>{const e=hypot(p[0]-b.x,p[1]-b.z);if(e<d-.01){d=e;best=i}});r.tour.i=best;r.tour.from=best;emit('tour',{x:b.x,z:b.z});return true
  }
  // Where to now: {x,z,push}. A thumb that stays with it keeps the bar.
  const steer={x:0,z:0,push:0};
  function follow(r,dt,q){
    const l=P.lap;q.t+=dt;let p=l[q.i%l.length];
    if(hypot(p[0]-b.x,p[1]-b.z)<1.05+(r.air?1:0)||q.stick>2.4){q.stick=0;q.i++;q.done=(q.done||0)+1;p=l[q.i%l.length]}
    const dx=p[0]-b.x,dz=p[1]-b.z,d=hypot(dx,dz);if(q.near===undefined||d<q.near-.05||q.at!==q.i){q.near=d;q.at=q.i;q.stick=0}else q.stick=(q.stick||0)+dt;
    let push=1;
    // Whoever races her runs on his own feet: one waits for him.
    const him=q.by&&q.by!=='girl'?body(q.by):null;
    if(him){const e=gap(him,b);q.lag=e>(q.lag?4:8.5);q.idle=q.lag?(q.idle||0)+dt:0;if(q.idle>24)q.over=true;if(q.lag&&time-now.bell.at>5&&r.v<.2)bell();if(q.lag)push=0}
    // Pigeons before her: ring!
    if(walk.birdsAt&&hypot(walk.birdsAt.x-b.x,walk.birdsAt.z-b.z)<4.4&&time-now.bell.at>5)bell();
    steer.x=dx/d;steer.z=dz/d;steer.push=push;
    if(q.done>=l.length||q.t>95||q.over){steer.push=0;if(r.v<.5)off()}
    return steer
  }
  // A finger on the ground: she rides there.
  function finger(r,dt){
    const g=my.goal;while(g.way.length>1&&hypot(g.way[0].x-b.x,g.way[0].z-b.z)<.9)g.way.shift();
    const p=g.way[0],d=p?hypot(p.x-b.x,p.z-b.z):0;g.t+=dt;if(!p||d<(g.way.length>1?.9:.6+.22*r.v)||g.t>14||r.stuck>1){my.goal=null;steer.push=0;return steer}
    steer.x=(p.x-b.x)/d;steer.z=(p.z-b.z)/d;steer.push=g.way.length>1?.8:clamp(.35+d*.12,0,.85);return steer
  }

  // ---- It comes by itself when it is called, like a good horse
  function call(){
    const a=girl,h=a.heading;let to=null;for(const k of [.9,-.9,1.6,-1.6,2.3,-2.3,PI,0]){const x=a.x+sin(h+k)*1.15,z=a.z+cos(h+k)*1.15;if(free(x,z,.34)&&P.inYard(x,z)&&nav.clear({x,z},a)){to={x,z};break}}
    if(!to)return false;my.want=1;again(5,to.x,to.z,h);come(to.x,to.z,h);return true
  }
  function come(x,z,h){
    // From far away one only sees the last part of its way.
    const way=[{x:b.x,z:b.z}].concat(nav.path(b,[{x,z}])).concat({x,z}),seg=i=>gap(way[i],way[i+1]);let l=0;for(let i=0;i<way.length-1;i++)l+=seg(i);
    while(l>17&&way.length>1){const s=seg(0),cut=min(s,l-17);if(cut>=s-1e-6)way.shift();else{const k=cut/s;way[0]={x:mix(way[0].x,way[1].x,k),z:mix(way[0].z,way[1].z,k)}}l-=cut;if(l<=17.01)break}
    b.x=way[0].x;b.z=way[0].z;run.call={way,i:1,h,t:0,v:1,w:0};if(way[1])b.h=atan2(way[1].x-b.x,way[1].z-b.z);emit('come',{x:b.x,z:b.z,to:{x,z}})
  }
  function trot(dt){
    const c=run.call;c.t+=dt;const p=c.way[c.i],last=c.i>=c.way.length-1;if(!p||c.t>8){const q=c.way[c.way.length-1];b.x=q.x;b.z=q.z;arrive(c);return}
    const dx=p.x-b.x,dz=p.z-b.z,d=hypot(dx,dz),want=atan2(dx,dz);c.v+=((last?clamp(d*2.6,.8,5.6):5.6)-c.v)*ease(dt,3.4);const s=min(d,c.v*dt),old=b.h;
    if(d>1e-4){b.x+=dx/d*s;b.z+=dz/d*s;b.h+=turn(b.h,want)*ease(dt,9)}
    c.w+=(turn(old,b.h)/dt-c.w)*ease(dt,8);b.bank+=(-clamp(c.v*c.w*.1,-.4,.4)-b.bank)*ease(dt,8);b.steer=.16*sin(c.t*8)*(1-c.v/8)+clamp(c.w*.15,-.4,.4);b.roll+=c.v/P.bike.wheel*dt;b.pedal+=c.v/.6*dt;
    if(c.t-dt<.5&&c.t>=.5||c.t-dt<1.5&&c.t>=1.5)emit('bell',{x:b.x,z:b.z,own:false});
    if(d-s<.05){if(last)arrive(c);else c.i++}
  }
  function arrive(c){run.call=null;b.steer=.25;b.bank=-.06;now.moved=true;emit('here',{x:b.x,z:b.z});if(my.want>0&&me()==='girl'&&gap(girl,b)<near+.6)mount();my.want=0}

  // ---- What there is to do on the way. Every screen asks its own bicycle.
  function toys(dt){
    if(now.on&&!run.ride)now.on=max(0,now.on-dt/7);
    now.grow=clamp(now.grow+(now.on?dt/.8:-dt/.5));now.wet=max(0,now.wet-dt);now.soaked=max(0,now.soaked-dt);now.parade+=dt;
    if(!now.on&&!now.grow){if(!toys.idle){toys.idle=true;bubbles.forEach(q=>{q.n=0;q.idle=99;q.done=false;q.at.forEach(p=>{p.pop=-1;p.back=0})})}return}
    toys.idle=false;const r=run.ride;let up=!!r&&(r.stage==='go'),fx=b.x+sin(b.h)*.34,fz=b.z+cos(b.h)*.34;
    bubbles.forEach((q,k)=>{
      q.idle+=dt;for(const p of q.at){if(p.pop>=0)p.pop+=dt;else if(p.back>0)p.back=max(0,p.back-dt)
        else if(up&&now.grow>.7&&b.y<.8&&hypot(p.x-fx,p.z-fz)<.62){p.pop=0;q.idle=0;const n=q.n++;r.mirth=max(r.mirth,.5);emit('pop',{x:p.x,y:p.y,z:p.z,n,row:k,note:P.rows[k].tune[n]});
          if(q.n===q.at.length&&!q.done){q.done=true;r.mirth=1;emit('tune',{x:b.x,z:b.z,row:k});if(pilot())emit('medal',{id:'bike-tune'})}}}
      // A new row is blown when nobody has touched it for a while.
      if(q.n&&q.idle>P.bubble.hold){q.n=0;q.done=false;q.idle=99;q.at.forEach((p,i)=>{if(p.pop>=0){p.pop=-1;p.back=.5+.09*i}})}
    });
    if(up)puddles();if(run.ride===r&&r&&r.stage!=='go')up=false;ducks(dt,up);poles(dt,up);stars(dt,up)
  }
  // Straight through it, that is a joy. In a bend, on a sprint or on a skid the wheels are gone.
  function puddles(){
    const r=run.ride;for(let i=0;i<P.puddles.length;i++){
      const p=P.puddles[i],inside=b.y<.06&&hypot(p.x-b.x,p.z-b.z)<p.r+.12;if(inside&&!wetAt[i])turned[i]=b.h;
      if(inside&&!wetAt[i]&&r.v>1.1){now.wet=2.6;r.mirth=max(r.mirth,.8);emit('splash',{x:b.x,z:b.z,h:b.h,k:clamp(r.v/TOP+(r.land>0?.4:0),.3,1.3),i})}wetAt[i]=inside&&(r.v>1.1||wetAt[i]);
      if(!wetAt[i]||!own()||r.tour||r.v<1.7||r.o>.1)continue;
      const bend=turn(turned[i],b.h);if(r.sp>.35||abs(bend)>.27||r.skid>0){slipDown(r.sp>.35&&abs(r.sway)>.1?sign(r.sway):sign(bend)||1,p);wetAt[i]=false;return}
    }
  }
  // ---- The sticks of chalk rock and stand up again, whoever runs into them.
  function poles(dt,up){
    const r=run.ride,fx=b.x+sin(b.h)*.34,fz=b.z+cos(b.h)*.34;
    chalks.forEach(q=>{
      q.hit+=dt;if(q.hit<1.5)return;
      if(up&&b.y<.5&&r.v>.4&&min(hypot(q.x-fx,q.z-fz),hypot(q.x-b.x,q.z-b.z))<P.chalk.near){q.hit=0;q.h=b.h;if(own()){r.v*=.62;r.sway=clamp(r.sway+.22*(r.lean||1),-1,1)}emit('chalk',{x:q.x,z:q.z,i:q.i});return}
      for(const h of heroes){const a=body(h);if(a&&there(h)&&!(h==='girl'&&r)&&a.pace>.4&&a.y<.4&&hypot(q.x-a.x,q.z-a.z)<.30){q.hit=0;q.h=a.heading;emit('chalk',{x:q.x,z:q.z,i:q.i,soft:1});return}}
    })
  }
  // ---- The stars
  function wipe(){ring.got.forEach((_,i)=>{ring.got[i]=false});ring.n=ring.falls=ring.t=ring.count=ring.goal=ring.paws=ring.quiet=0;ring.pro=false}
  // The one to go for: the next in the row, else the nearest one, rather ahead than behind.
  function next(){
    if(ring.pro)return ring.goal>0?-1:ring.i;let best=-1,least=1e9;
    P.stars.forEach((q,i)=>{if(ring.got[i])return;const x=q.x-b.x,z=q.z-b.z,d=hypot(x,z),l=d+(x*sin(b.h)+z*cos(b.h)<0?5:0);if(l<least){least=l;best=i}});return best
  }
  function stars(dt,up){
    if(ring.goal>0){if((ring.goal-=dt)<=0)wipe();return}
    if(!up)return;const r=run.ride;ring.quiet+=dt;
    if(ring.count>0){
      const was=ring.count;ring.count-=dt;for(const n of [3,2,1])if(was>n*.75&&ring.count<=n*.75)emit('count',{x:b.x,z:b.z,n});
      if(ring.count<=0){ring.count=0;r.hold=0;emit('go',{x:b.x,z:b.z})}else if(own())r.hold=max(r.hold,.05);return
    }
    if(ring.pro){ring.t+=dt;if(own()&&ring.t>150){wipe();say();emit('late',{x:b.x,z:b.z});return}}
    const fx=b.x+sin(b.h)*.2,fz=b.z+cos(b.h)*.2,far=ring.pro?own()?P.star.strict:1.1:P.star.r;
    for(let i=0;i<N;i++){
      const q=P.stars[i];if(ring.got[i]||ring.pro&&i!==ring.i||hypot(q.x-fx,q.z-fz)>far)continue;
      if(ring.pro&&own()&&q.up&&b.y<.4)continue;
      ring.got[i]=true;ring.n++;ring.quiet=0;ring.i=(i+1)%N;r.mirth=max(r.mirth,.45);emit('star',{x:q.x,z:q.z,y:q.up?P.star.above:P.star.y,n:ring.n,left:N-ring.n,pro:ring.pro});
      if(ring.n===N&&own())round();return
    }
  }
  // All of them. The others are told, they may have seen it a little differently.
  function round(){
    const clean=!ring.falls,at={x:b.x,z:b.z};
    if(ring.pro){
      const paws=clean&&ring.t<=P.paws[0]?3:ring.t<=P.paws[1]?2:1,first=pro.best('bike')===null,best=pilot()&&pro.record('bike',ring.t,true);act(GOAL,paws);cheer(paws);
      emit('goal',Object.assign({paws,best:best&&!first,clean},at));if(paws===3&&pilot())emit('medal',{id:'bike-pro'});return
    }
    act(LAP,clean?1:0);cheer(0);const opened=clean&&pilot()&&pro.grant('bike','Велосипед','bike-pro');emit('lap',Object.assign({clean,opened,open:pro.open('bike'),mine:pilot()},at));if(pilot())emit('medal',{id:'bike-lap'})
  }
  function cheer(paws){ring.goal=paws?6:4.5;ring.paws=paws;ring.n=N;ring.got.forEach((_,i)=>{ring.got[i]=true});if(run.ride)run.ride.mirth=1}
  // «Профи»: from the nearest star once round, three beats and off.
  // She has never got on: her ticket comes back.
  function unpaid(){if(my.race>0)tickets.back('pro');my.race=-99}
  function launch(){
    const r=run.ride;if(!r||!own())return;wipe();const i=next();my.race=-99;my.goal=null;act(RACE,i);race(i)
  }
  function race(i){wipe();ring.pro=true;ring.i=clamp(floor(i),0,N-1);ring.count=2.6;emit('ready',{x:b.x,z:b.z,first:pro.best('bike')===null})}
  function ducks(dt,up){
    const r=run.ride,d=P.duck;chain.idle+=dt;if(chain.idle>7)chain.n=chain.turns=chain.side=0;
    flock.forEach((q,i)=>{
      q.hit+=dt;q.quack+=dt;if(!up)return;
      const dx=b.x-q.x,dz=b.z-q.z,s=dx*sin(b.h)+dz*cos(b.h),off=abs(dx*cos(b.h)-dz*sin(b.h));q.look=dx*dx+dz*dz<30?atan2(dx,dz):0;
      if(q.hit>1.6&&b.y<.35&&off<d.r+.12&&s>-.62&&s<.30&&r.v>.5){q.hit=0;q.vx=sin(b.h)*r.v*.5;q.vz=cos(b.h)*r.v*.5;chain.n=0;chain.turns=0;chain.side=0;emit('squeak',{x:q.x,z:q.z,i})}
      const now2=dz>=0?1:-1;if(q.side&&now2!==q.side&&abs(dx)<d.near&&q.hit>1.6&&r.v>.6){
        const w=dx>=0?1:-1;if(chain.last===i)chain.n=0;if(chain.side&&w!==chain.side)chain.turns++;chain.side=w;chain.last=i;chain.n++;chain.idle=0;q.quack=0;emit('quack',{x:q.x,z:q.z,i,n:chain.n});
        if(chain.n>=flock.length&&chain.turns>=d.turns&&own()){chain.n=chain.turns=0;const n=min(d.most,now.ducks+1);act(PARADE,n);parade(n)}
      }q.side=now2
    })
  }
  function parade(n){now.ducks=n;now.parade=0;if(run.ride)run.ride.mirth=1;emit('parade',{x:b.x,z:b.z,n})}
  function bell(){
    if(time-now.bell.at<.34)return false;const mineToo=pilot()||!!run.ride&&!!run.ride.tour&&own();now.bell.x=b.x;now.bell.z=b.z;now.bell.at=time;act(BELL);emit('bell',{x:b.x,z:b.z,own:mineToo,who:me()});clear();return true
  }
  // Somebody stands in the way. Whoever moves him lets him hop aside, at the bell already from afar.
  const steps={};
  function clear(){for(const h of heroes){const s=steps[h]||(steps[h]={t:0,k:1});s.rung=time}}
  function aside(dt){
    const r=run.ride;if(!r||r.stage!=='go'||r.v<1.1||r.air)return;
    for(const h of ['dog','cat','red']){
      const a=body(h);if(!a||!mine(a)||!there(h)||a.perch||a.y>.4||a.fun&&!wearing(a))continue;
      const s=steps[h]||(steps[h]={t:0,k:1,rung:-9}),dx=a.x-b.x,dz=a.z-b.z,ahead=dx*sin(b.h)+dz*cos(b.h),off=dx*cos(b.h)-dz*sin(b.h),far=time-s.rung<1.2?3.4:.55+r.v*.28;
      if(ahead<-.2||ahead>far||abs(off)>.62)continue;
      if(time-s.t>.5){s.k=off>=0?1:-1;if(!free(a.x+cos(b.h)*s.k*.5,a.z-sin(b.h)*s.k*.5,.2))s.k=-s.k}
      if(time-s.t>1.6&&ahead<far*.9){if(!a.air)prepareJump(a,a!==dog);emit('aside',{x:a.x,z:a.z,who:h})}s.t=time;
      a.floor=nav.move(a,cos(b.h)*s.k*3*dt,-sin(b.h)*s.k*3*dt,a.radius||.2)
    }
  }

  // ---- Who comes along
  // Lili races along beside her, as fast as the wheels.
  function racer(dt){
    const r=run.ride,was=run.dog;run.dog=!!r&&r.stage!=='come'&&dog!==lead()&&(was&&mine(dog)&&!live('dog')&&!walk.due(dog)&&!(walk.games&&walk.games.drafted(dog))||led('dog'))&&gap(dog,b)<22;
    if(!run.dog){if(was&&wearing(dog))dog.fun=null;if(was&&mine(dog)){dog.goal=null;dog.way=[]}return}
    const q=r.stage==='crash'||r.stage==='topple'||r.stage==='slide',k=racer.k||1,fast=clamp(r.v/3.4);let to=spot;
    if(q){const o=r.into&&r.stage!=='topple'?r.into:girl;to.x=o.x+cos(r.at.h)*.85*k;to.z=o.z-sin(r.at.h)*.85*k}else{F.on({x:b.x,z:b.z,h:b.h},1.02*k,0,-.05+.55*fast,to);if(!free(to.x,to.z,.27)||P.rampAt(to.x,to.z)>0){racer.k=-k;F.on({x:b.x,z:b.z,h:b.h},-1.02*k,0,-.05,to);if(!free(to.x,to.z,.27))F.on({x:b.x,z:b.z,h:b.h},0,0,-1.25,to)}}
    const d=gap(dog,to),v=clamp((q?0:r.v)*1.02+(d-.15)*2.4,0,7.8);
    if(d<.10&&r.v<.3||q&&d<.35){kit.rest(dog,dt);kit.face(dog,girl,dt,5)}
    else if(d<3.4&&nav.clear(dog,to,walk.games?walk.games.lumps():null)){dog.way=[];dog.goal=null;kit.step(dog,to.x-dog.x,to.z-dog.z,v*min(1,d/.22),dt)}
    else kit.go(dog,to,max(2.4,min(7.2,v)),dt,.25);
    // Joy is catching.
    const f=wearing(dog)?dog.fun:dog.fun?null:dog.fun=Object.assign({},body0.f,{bike:1});if(f){f.k=1;const w=ease(dt,5);f.whee+=((d>2.2?.9:fast*.8)-f.whee)*w;f.wag+=((q||r.v<1?1:.3)-f.wag)*w}
    if(r.air&&r.jump.big&&!racer.up&&dog.pace>2){racer.up=true;prepareJump(dog)}else if(!r.air)racer.up=false
  }

  // And whoever plays Lili or a cat has the legs for it as well: paws.js slows him down again by itself.
  function sprint(dt){
    const r=run.ride,a=lead(),to=a!==girl&&r&&r.v>2&&my.stick>.5&&gap(a,b)<18?r.v>5.3?2.5:1.95:1;my.dash+=(to-my.dash)*ease(dt,to>1?2.4:5);if(my.dash>1.02&&walk.dash!==undefined)walk.dash=max(walk.dash,my.dash)
  }

  // ---- Every body where it belongs. On my own screen that is what the others will hear.
  function wear(a,o){a.fun=Object.assign(wearing(a)?a.fun:{},o.f,{bike:1});a.tilt=o.tilt;a.bank=o.bank;a.tumble=o.tumble;a.sink=o.sink}
  function put(a,o){a.x=o.x;a.z=o.z;a.y=max(0,o.y)+floorY;a.heading=o.h;a.floor=floorY;a.air=!!o.air;a.v=0;a.windup=0;a.goal=null;if(a.way&&a.way.length)a.way=[]}
  function shape(r,o){
    if(r.stage==='mount')return F.mounting(b,r,o,time);if(r.stage==='off')return F.hopping(b,r,o,time);
    if(r.stage==='crash')return F.crashing(b,r,o,time);if(r.stage==='slide')return F.sliding(b,r,o,time);if(r.stage==='topple')return F.toppling(b,r,o,time);return F.riding(b,r,o,time)
  }
  function dress(){
    const r=run.ride;
    if(r&&r.stage!=='come'){const o=shape(r,body0);wear(girl,o);if(own()){put(girl,o);girl.heading=o.h+(b.whirl||0);girl.pace=r.v;girl.speed=0}}
  }
  // Another player's hero on my own bicycle, as it is on this very screen.
  function fit(a,h){
    const r=run.ride;
    if(h==='girl'&&r&&r.stage!=='go'&&r.stage!=='come'){const o=shape(r,body0);a.x=o.x;a.z=o.z;a.y=max(0,o.y)+floorY;a.heading=o.h;a.pace=a.speed=0;a.air=!!o.air;a.floor=floorY}
    else if(h==='girl'&&r)a.speed=0;
  }
  // Somebody else rides: speed, bend and height are those of the girl I see.
  function shadow(r,dt){
    if(r.stage==='mount'){r.t+=dt;if(r.t>=F.MOUNT){r.stage='go';r.t=0}lay(r,0,dt);return}
    if(r.stage==='crash'||r.stage==='topple'||r.stage==='slide'){film(r,dt);return}
    const h=r.h0,x=girl.x,z=girl.z,whirl=r.jump&&r.jump.trick===2;r.h0=girl.heading;const w=dt>0?turn(h,girl.heading)/dt:0;
    r.v+=(girl.pace-r.v)*ease(dt,12);if(!whirl)r.w+=(clamp(w,-4,4)-r.w)*ease(dt,7);r.push=r.v>.4&&girl.pace>r.v-.12;r.soft=!P.paved(x,z);
    for(const k of ['bump','land','veer'])r[k]=max(0,r[k]-dt);r.mirth*=exp(-dt*.9);r.sp+=((r.fast&&r.v>4?1:0)-r.sp)*ease(dt,4);r.sway+=((r.veer>0?.8*r.lean:.24*r.sp*sin(time*1.9))-r.sway)*ease(dt,5);r.skid=max(0,r.skid-dt);
    b.x=x;b.z=z;b.h=girl.heading;const y=max(0,girl.y-floorY);
    if(r.air){r.jump.t+=dt;if(r.jump.auto&&r.jump.t>r.jump.auto&&!r.jump.trick)trick(r,1,false);if(r.jump.trick)r.jump.tt+=dt;r.vy=dt>0?(y-b.y)/dt:0;if(r.jump.t>.25&&y<.05+P.rampAt(x,z)||r.jump.t>r.jump.T+.5){const j=r.jump;r.air=false;r.jump=null;r.land=.34;landed(j)}}
    b.y=y;if(r.push)b.pedal+=max(1.2,r.v/.31)*dt;
    r.o+=((r.wheel.on&&!r.air?.58+.10*sin(time*2.1):0)-r.o)*ease(dt,5);lay(r,r.o<.01?0:r.o,dt);b.whirl=0;
    if(time-r.heard>5.5)end(true)
  }

  // ---- Every step
  function tick(dt,push=0,input=null){
    if(!(dt>0))return;
    time+=dt;my.stick=push;my.push.x=input&&push>.02?input.x:0;my.push.z=input&&push>.02?input.z:0;
    if(note){const f=note;note=null;f()}
    for(let i=0;i<later.length;)if(later[i].at<=time){tell(...later[i].v);later.splice(i,1)}else i++;
    let r=run.ride;const mineNow=own();
    if(r&&owned!==mineNow){
      // She changes hands in the middle of it. Whoever plays her now goes on, a friend of the game gets off.
      if(!mineNow){r.heard=time;if(my.on==='ride')my.on='';again(2,b.x,b.z,b.h,now.ducks);end(true)}
      else if(lead()===girl){my.on='ride';r.v=girl.pace;r.air=false;r.jump=null;nose(r)}
      else end()
      r=run.ride
    }
    owned=mineNow;
    if(r&&mineNow){
      if(walk.games&&walk.games.drafted(girl)||walk.car&&walk.car.riding()){end();r=run.ride}
      else if(!r.tour&&my.on!=='ride')if(lead()===girl)my.on='ride';else{end();r=run.ride}
      if(r&&r.tour&&lead()===girl){r.tour=null;my.on='ride';if(r.stage==='come'){end();r=null}}
    }
    if(r){
      if(!mineNow)shadow(r,dt);
      else{
        if(r.stage==='come'){r.t+=dt;F.on({x:b.x,z:b.z,h:b.h},.55,0,0,spot);if(kit.go(girl,spot,3.2,dt,.3)&&gap(girl,b)<1.3||gap(girl,b)<.8||r.t>5&&gap(girl,b)<3)sit();else if(r.t>9){run.ride=null;now.on=.5;girl.goal=null;r=null}}
        else if(r.stage==='mount'){r.t+=dt;if(r.t>=F.MOUNT){r.stage='go';r.t=0;emit('sit',{x:b.x,z:b.z})}lay(r,0,dt)}
        else if(r.stage==='off'){r.t+=dt;if(r.t>=F.OFF){run.ride=null;bare(girl);ground(girl,r.to);over();r=null}}
        else if(r.stage==='go'){
          let x=my.push.x,z=my.push.z,p=my.on==='ride'?push:0;if(p>.12)my.goal=null;if(my.on==='ride'&&my.race>0)launch();
          if(p<=.12&&my.goal&&my.on==='ride'){const q=finger(r,dt);x=q.x;z=q.z;p=q.push}
          else if(r.tour){const q=follow(r,dt,r.tour);x=q.x;z=q.z;p=q.push}
          r=run.ride;if(r&&r.stage==='go'){roll(r,dt,x,z,p);if(r.jump&&r.jump.auto&&r.jump.t>r.jump.auto&&!r.jump.trick)trick(r,1,false)}
        }else film(r,dt);
        r=run.ride;if(r&&time-r.said>1.5&&r.stage!=='come'&&r.stage!=='off')say()
      }
    }
    if(run.call)trot(dt);
    if(r&&r.leaves>0)r.leaves-=dt;if(r&&r.frog>0)r.frog-=dt;
    if(my.race>0&&time-my.race>45)unpaid();
    toys(dt);aside(dt);racer(dt);sprint(dt);dress();
    if(my.on&&run.ride)walk.roams=roams=true;else if(roams)walk.roams=roams=false;
    solid(dt);shoot(dt)
  }
  // It stands there: nobody walks through it, nor through a ramp.
  function solid(dt){
    for(const h of heroes){
      const a=body(h);if(!a||!mine(a)||!there(h)||a.y>.45||a.perch||wearing(a)&&h!=='dog')continue;
      if(parked())for(const s of [-.22,.38]){const x=a.x-b.x-sin(b.h)*s,z=a.z-b.z-cos(b.h)*s,d=hypot(x,z)||1e-3,k=.24+(a.radius||.2)*.7-d;if(k>0)a.floor=nav.move(a,x/d*min(k,2.6*dt),z/d*min(k,2.6*dt),a.radius)}
      if(now.grow>.5)for(const q of P.ramps){const x=a.x-q.x,z=a.z-q.z,kx=P.ramp.half+.16-abs(x),kz=P.ramp.long-.12-abs(z);if(kx>0&&kz>0)a.floor=nav.move(a,kx<=kz?(sign(x)||1)*min(kx,2.6*dt):0,kx<=kz?0:(sign(z)||1)*min(kz,2.6*dt),a.radius)}
    }
  }

  // ---- The lens: behind her as on any walk, further back at speed and in the air, and always at the same
  // height: it does not fly up with her. For a fall there is a face to see, from the front or the side.
  const lens={id:'bike',x:0,z:0,yaw:0,far:3.6,y:.95,high:1.82,free:true,soft:true,own:true,melt:true},cut={id:'',x:0,z:0,yaw:0,far:3,y:.9,high:1,free:false,own:true,melt:true};
  let view=null,shots=0,scene='',eye=0,backFor=0,middle=null;
  function shoot(dt){
    const r=run.ride,tall=now.aspect<=1;
    if(!r||!my.on||r.stage==='come'||r.stage==='off'){view=null;scene='';backFor=0;return}
    const v=r.v,e=ease(dt,2.6);
    const want=(r.stage==='crash'||r.stage==='slide')&&r.t>.12||r.stage==='topple'&&r.t>.16?r.stage:'';
    if(want&&want!==scene){
      // On which side is room for it? Lili waits on the other one.
      const room=a=>{const h=r.at.h+a;return nav.cameraSpace(want==='topple'?b:r.into,sin(h),cos(h),3.4,1.2)+(nav.rounds.some(c=>c.h>1.2&&hypot(c.x-b.x-sin(h)*2.4,c.z-b.z-cos(h)*2.4)<c.r+.7)?-1.5:0)};
      const list=want==='topple'?[.46,-.46,.9,-.9]:[PI-.55,PI+.55,PI-1,PI+1];let best=list[0],most=-9;for(const a of list){const q=room(a);if(q>most+.05){most=q;best=a}}
      scene=want;eye=best;middle=null;racer.k=sin(eye)>0?-1:1;if(want!=='topple')r.face=(eye-PI)*(want==='slide'?.9:.65);cut.id='bike-'+want+(++shots)
    }
    if(!want&&scene){scene='';backFor=.16;cut.id='bike-back'+(++shots)}
    if(scene==='crash'||scene==='slide'){const k=F.go(r.t,.3,1.2),w=scene==='slide'?.86:.72;cut.x=mix(b.x,r.into.x,w);cut.z=mix(b.z,r.into.z,w);cut.yaw=-(r.at.h+eye);cut.far=mix(3.1,tall?2.1:2.45,k);cut.y=scene==='slide'?.62:.82;cut.high=scene==='slide'?1.05:1.28;view=cut;return}
    // Her face counts, the bicycle may leave the picture for a moment.
    if(scene==='topple'){const d=-.30+.28*clamp((b.x-r.at.x)*sin(r.at.h)+(b.z-r.at.z)*cos(r.at.h)-.72,-1,tall?-.66:1.35);middle=middle===null?d:middle+(d-middle)*ease(dt,5);cut.x=r.at.x+sin(r.at.h)*middle;cut.z=r.at.z+cos(r.at.h)*middle;cut.yaw=-(r.at.h+eye);cut.far=(tall?2.3:2.75)+1.0*max(0,middle);cut.y=.55;cut.high=.92;view=cut;return}
    if(backFor>0){backFor-=dt;cut.x=b.x+sin(b.h)*.4;cut.z=b.z+cos(b.h)*.4;cut.yaw=PI-b.h;cut.far=lens.far;cut.y=lens.y;cut.high=lens.high;view=cut;return}
    lens.far+=((tall?3.0:3.3)+.26*v+(r.air&&r.jump.big?1.1:0)-lens.far)*e;lens.y=.92;lens.x=b.x+sin(b.h)*(.25+.10*v);lens.z=b.z+cos(b.h)*(.25+.10*v);view=lens
  }

  // ---- What the button says
  // Whoever begins it pays for it: a quarter of an hour. Nobody is stopped on the way.
  const pay=f=>tickets.fee('bike',f);
  const start={id:'bike-go',ride:true,label:'Поехали!',icon:'bike',at:b,range:near,bias:-1.7,hop:1,tap:()=>pay(mount)},please={id:'bike-ask',label:'Наперегонки!',icon:'bike',at:b,range:2.3,bias:-1.1,tap:()=>pay(ask)};
  const up=()=>{const r=run.ride;if(r&&r.stage==='go'&&!r.air){r.fast=false;r.wheel.on=true;act(WHEEL,1);emit('pull',{x:b.x,z:b.z})}},low=()=>{const r=run.ride;if(r&&r.wheel.on){r.wheel.on=false;act(WHEEL,0)}};
  const wheelie={id:'bike-wheel',label:'На дыбы!',icon:'bike-wheel',at:girl,hold:{down:up,up:low}};
  // Held: a sprint. Twice in a row at a walk: up with the front wheel.
  const gust={id:'bike-fast',label:'Быстрее!',icon:'bike-fast',at:girl,hold:{
    down(){const r=run.ride;if(!r||r.stage!=='go')return;if(r.o>.05||time-my.tapped<.45&&r.v<3.4&&!r.air){my.tapped=-9;up();return}r.fast=true;act(FAST,1);emit('fast',{x:b.x,z:b.z})},
    up(long){const r=run.ride;my.tapped=long<.32&&r&&!r.wheel.on?time:-9;low();if(r&&r.fast){r.fast=false;act(FAST,0)}}}};
  const down={id:'bike-off',label:'Слезть',icon:'bike-off',at:girl,tap:off};
  // She has just got on: the same button that has called it sends her off, to the first star.
  const away={id:'bike-start',label:'Поехали!',icon:'bike',at:girl,hop:1,tap(){
    my.fresh=0;const i=next(),q=i<0?null:P.stars[i],s={x:b.x+sin(b.h)*4,z:b.z+cos(b.h)*4};my.goal={way:nav.path(b,[q||s],walk.games?walk.games.lumps().filter(q=>q.bike!==1):null),t:0};bell();return true}};
  function offers(){
    if(!ready())return none;const h=me();
    if(h==='girl')return parked()?[start]:none;
    return parked()&&!live('girl')&&there('girl')&&!walk.fetched&&gap(girl,b)<14&&!(mine(girl)&&!led('girl'))?[please]:none
  }
  // «Race me!»: she rides a lap, and whoever has asked runs beside her.
  function ask(){
    const h=me();if(h==='girl'||!ready()||!parked())return false;emit('ask',{x:lead().x,z:lead().z,who:h});
    if(own()){if(!tour(h))emit('busy',{})}else tell(6,heroes.indexOf(h));return true
  }
  function prompt(){
    const r=run.ride;if(my.on!=='ride'||!r||r.stage!=='go'||ring.count>0)return null;
    if(r.o>.05||r.wheel.on)return wheelie;
    if(my.fresh&&(r.push||r.v>.5||time-my.fresh>16))my.fresh=0;if(my.fresh)return away;
    if(r.fast||r.push||r.air||r.v>=.3)my.stood=time;my.slow=time-my.stood>.6;return my.slow?down:gust
  }
  const dream={id:'bike',icon:'bike',at:b,rank:2,say:'Покатаемся на велосипеде!',quiet:false};
  const chase={id:'bike-race',icon:'bike',at:b,rank:0,say:'Догоняй велосипед!'};
  function wish(){
    const t=run.ride&&run.ride.tour;if(t&&t.by===me()&&run.ride.stage==='go')return chase;
    if(!my.on&&(me()!=='girl'||run.ride))return null;dream.quiet=!!my.on;dream.rank=my.on?0:2;return dream}
  const touch=[{x:0,y:.55,z:0,r:54,tap:reach}];
  function reach(){
    if(!ready())return false;const h=me(),go=()=>pay(h==='girl'?mount:ask);
    if(gap(lead(),b)<near)return go();return walk.send(F.on({x:b.x,z:b.z,h:b.h},.7,0,0,{}),()=>{if(gap(lead(),b)<near+.4)go()})
  }
  const things=()=>{if(!ready()||run.ride||me()!=='girl'&&live('girl')||run.call||gap(lead(),b)>17)return none;touch[0].x=b.x;touch[0].z=b.z;return touch};
  function tap(p,px){
    const r=run.ride;if(my.on!=='ride'||!r)return false;if(r.stage!=='go')return true;
    if(px&&px({x:b.x,y:.8,z:b.z})<64){bell();return true}
    if(p&&P.inYard(p.x,p.z)&&hypot(p.x-b.x,p.z-b.z)<26){my.goal={way:nav.path(b,[p],walk.games?walk.games.lumps().filter(q=>q.bike!==1):null),t:0};return true}return true
  }
  // To her, wherever she is, or she to it.
  function fetchIt(){
    if(!parked()){if(run.call)my.want=1;return}
    if(gap(girl,b)<near){mount();return}
    if(!ready())return;if(walk.busy())walk.stop();if(!P.inYard(girl.x,girl.z)||!call())walk.send(F.on({x:b.x,z:b.z,h:b.h},.7,0,0,{}),mount)
  }
  const card={id:'bike',title:'Велосипед',icon:'bike',who:'girl',ticket:'bike',go(){if(me()==='girl')pay(fetchIt);else reach()}};
  const hard={id:'bike-pro',title:'Звёздный круг',icon:'bike-pro',who:'girl',pro:true,ticket:'pro',go(){tickets.fee('pro',()=>{const r=run.ride;if(!r||my.on!=='ride')fetchIt();my.race=max(time,.01)})}},cards=[card,hard];
  function menu(){
    const h=me(),not=h!=='girl'&&(live('girl')||run.ride)?'girl':'';card.off=my.on||!ready()?'busy':not;
    hard.off=h!=='girl'?'girl':!pro.open('bike')?'Сначала круг без падений!':my.on==='ride'&&!ring.pro||ready()?'':'busy';return cards
  }
  // On one wheel green is where it nearly stands by itself; on a sprint green is the middle.
  const scale={value:0,from:.26,to:.80,icon:'bike-wheel',fill:false},reel={value:.5,from:(1-steady.green)/2,to:(1+steady.green)/2,warm:[[.14,(1-steady.green)/2],[(1+steady.green)/2,.86]],hot:[[0,.14],[.86,1]],icon:'bike-fast',fill:false};
  function gauge(){
    const r=run.ride;if(!pilot()||!r||r.stage!=='go')return null;if(r.wheel.on||r.o>.12){scale.value=clamp(r.o/1.18);return scale}
    if(r.sp>.12||r.fast&&r.v>2){reel.value=.5-.5*r.sway;return reel}return null
  }

  // Whatever was going on is over: down on the ground, no trace left.
  function release(){
    if(run.ride&&own())end();
    if(run.dog&&wearing(dog))dog.fun=null;run.dog=false;if(roams)walk.roams=roams=false;my.on='';my.goal=null;my.want=0;unpaid();view=null;scene='';backFor=0
  }
  const has=a=>a===girl?!!run.ride:a===dog&&run.dog;
  // Round it, and round the ramps as long as they are there.
  const lying=[{x:0,z:0,r:.46,bike:1}].concat(P.ramps.reduce((l,q)=>l.concat([-.7,0,.7].map(z=>({x:q.x,z:q.z+z,r:.62,bike:2}))),[])),shown=[];
  function lumps(){shown.length=0;if(parked()){lying[0].x=b.x+sin(b.h)*.1;lying[0].z=b.z+cos(b.h)*.1;shown.push(lying[0])}if(now.grow>.3)for(let i=1;i<lying.length;i++)shown.push(lying[i]);return shown}

  // ---- What the others say
  function hear(h,kind,...v){
    const r=run.ride;
    if(kind===1){
      if(own()||h==='')return;
      if(!r){b.x=v[0];b.z=v[1];b.h=v[2];begin();if(!v[5]){run.ride.stage='go';run.ride.h0=b.h}}
      const q=run.ride;q.heard=time;q.tour=null;now.ducks=clamp(floor(v[3]),0,P.duck.most);if(q.stage==='go'){const k=floor(v[4])||0;q.wheel.on=k%2===1;q.fast=k%4>1;if(k>3&&!ring.pro&&!ring.goal){wipe();ring.i=next();ring.pro=true}else if(k<4&&ring.pro&&!ring.goal)wipe()}return
    }
    if(kind===2){
      if(r&&own())return;if(r)end(true);run.call=null;b.x=v[0];b.z=v[1];b.h=v[2];now.ducks=clamp(floor(v[3]),0,P.duck.most);b.tilt=b.rise=b.tumble=b.y=b.whirl=0;b.bank=-.06;b.steer=.25;now.moved=true;return
    }
    if(kind===3){
      const [what,...n]=v;if(what===BELL){now.bell.x=b.x;now.bell.z=b.z;now.bell.at=time;emit('bell',{x:b.x,z:b.z,own:false,who:h});clear();return}
      if(!r||own())return;r.heard=time;
      if(what===HOP){fly(r,!!n[0],n[1])}
      else if(what===TRICK)trick(r,n[0],true);else if(what===WHEEL)r.wheel.on=!!n[0];
      else if(what===CRASH)dive({x:n[0],z:n[1],h:n[2]},n[3],n[4],n[5]>1?1:0,n[5]%2?1:-1);else if(what===TOPPLE)slip({x:n[0],z:n[1],h:n[2]},n[3]);
      else if(what===BUMP)bumped(n[0]);else if(what===SKID){r.skid=.6;r.way=b.h;emit('skid',{x:b.x,z:b.z,h:b.h,k:r.v/TOP})}else if(what===PARADE)parade(clamp(floor(n[0]),1,P.duck.most));
      else if(what===FAST){r.fast=!!n[0];if(r.fast)emit('fast',{x:b.x,z:b.z})}else if(what===SLIDE)lie({x:n[0],z:n[1],h:n[2]},n[3],n[4],floor(n[5]));else if(what===VEER){r.veer=.55;r.lean=n[0]>0?1:-1;emit('veer',{x:b.x,z:b.z,h:b.h})}
      else if(what===RACE)race(n[0]);else if(what===LAP){cheer(0);emit('lap',{x:b.x,z:b.z,clean:!!n[0]})}else if(what===GOAL){const paws=clamp(floor(n[0]),1,3);cheer(paws);emit('goal',{x:b.x,z:b.z,paws})}
      return
    }
    // 4 was a cat in the basket: old pages may still say it.
    if(kind===5){if(r)return;come(v[0],v[1],v[2]);return}
    // Somebody would like to be driven, and she is led on my screen.
    if(kind===6){const who=heroes[v[0]];if(who)note=()=>{tour(who)}}
  }
  // Whoever comes in the middle sees it as well: the one of us who is first in the row tells him.
  function greet(h){
    const first=heroes.find(q=>q!==h&&live(q));if(first!==me())return;const r=run.ride;
    if(!r&&(now.moved||now.ducks))note=()=>tell(2,b.x,b.z,b.h,now.ducks);else if(r&&own())note=()=>{if(run.ride)say()}
  }
  return {b,now,run,my,ring,chalks,skill,next,launch,bubbles,flock,offers,prompt,wish,has,tick,tap,things,hear,greet,release,fit,lumps,menu,gauge,mount,off,call,ask,tour,bell,hop,
    busy:()=>!!my.on,jump(){if(!my.on)return false;return hop()},voice(){return !!my.on&&(bell(),true)},
    // The picture on the round button, see speech() in games.js.
    speech:()=>my.on?{icon:'bike-bell',label:'Дзынь!'}:null,
    view:()=>view,loose:()=>!!run.ride,still:()=>!!my.on,nameless:a=>a===girl&&!!run.ride&&(run.ride.stage==='crash'||run.ride.stage==='topple'||run.ride.stage==='slide'),force(n){forced=n},ready,topple,slipDown,crash}
}
