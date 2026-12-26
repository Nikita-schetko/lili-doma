import {floorY} from './layout.js';
import {heightAt} from './terrain.js';
import {clamp,turn} from '../navigation.js';
import {resetJump} from '../leap.js';
import * as F from './sled-films.js';

// «Горка»: down the hill behind the house on a big bright ring, in summer on a piece of cardboard.
// One press at the top, and my hero flops on; whoever is near flops on as well, the friends who are
// led by the game by themselves, a friend with a player of his own with the same button. A wiggle,
// a push, and down it goes: the stick steers, the arrow makes a hop. At the bottom waits a soft heap
// and one of six surprises (sled-films.js), and the ring comes up again by itself on its rope.
//
// One ring for everybody. Whoever has pressed is the pilot: he steers it, says when it goes off and
// which surprise it will be. Every screen plays the same ride from that one word and sets the riders
// on its own ring, see fit(): nobody ever hangs beside it. The body of each rider is moved by its
// owner, as everywhere in the yard, see crew.js. No polygons, no page and no sounds in here.
const {PI,sin,cos,abs,min,max,hypot,atan2,round,floor,pow,exp}=Math;
const {go,line,bump,hold,mix,smooth,heap,place,at,PUSH,HOP,cards,down,sOf,uOf}=F;
const gap=(a,b)=>hypot(a.x-b.x,a.z-b.z),heroes=['girl','dog','cat','red'],none=[];
// The ring, the small one, and Lili's own belly.
const BIG=0,SMALL=1,BELLY=2;
// How far from the ring somebody still hears the call, and how long it waits for him.
const near=9,patience=2.1,longest=4.2,rope=1.62,rests=3.4;
const rest=[F.rest.big,F.rest.small];
// Where one gets on: beside the ring, each on his own side of it.
const doors={girl:[.25,1.42],dog:[-1.40,-.30],cat:[.35,-1.36],red:[-1.05,-1.25],small:[-.15,-.98]};
export const mask=crew=>crew.reduce((n,h)=>n|1<<heroes.indexOf(h),0),crewOf=n=>heroes.filter((h,i)=>n>>i&1);

export function makeSled({walk,nav,season='winter',keep,emit=()=>{},tell=()=>{},taken=()=>false}){
  const winter=season==='winter',{girl,dog,cat}=walk,kit=walk.kit;
  // games.js makes a copy of what comes out of here, so everything that changes lives one step deeper.
  const now={aspect:1.33,done:false,near:9,rode:0},things=[BIG,SMALL].map(i=>Object.assign(F.ringPose(),{i,s:rest[i][0],u:rest[i][1],where:'top',idle:99,vs:0,vu:0}));
  const run={ride:null,tow:null},game={run,rings:things,now};
  const pose=F.pose(),spare=F.pose(),q0=F.ringPose(),spot={x:0,z:0},here={x:0,y:0,z:0};
  // What my own hero is doing: '', 'ride' (with all that belongs to it), 'after' or 'up'.
  const my={on:'',t:0,want:false,tug:0,loose:true,push:{x:0,z:0},stick:0,lean:0,owed:0};
  let deck=[],last=-1,forced=-1,time=0,film=0,lens=null,serial=0;

  const mine=a=>!!a&&!walk.away(a);
  const me=()=>walk.who==='cat'?walk.skin||'cat':walk.who;
  const body=h=>h==='girl'?girl:h==='dog'?dog:h===(walk.skin||'cat')?cat:walk.mate;
  const lead=()=>walk.who==='cat'?cat:walk.who==='dog'?dog:girl;
  const slot=h=>h===(walk.skin||'cat')?walk.tom:walk.mate;
  // Is he out in the yard at all, and on his own feet?
  const there=h=>{if(h==='girl'||h==='dog')return true;const j=slot(h);return !!j&&j.out&&!j.on&&!j.den};
  const live=h=>h===me()||!!walk.crew&&walk.crew.here(h);
  // Led by the game on this very screen: nobody plays him, and nobody else needs him just now.
  const led=h=>{const a=body(h);return !!a&&mine(a)&&a!==lead()&&there(h)&&!taken(a)&&!walk.due(a)&&!a.perch};
  const inRide=h=>!!run.ride&&!!run.ride.acts[h];
  const riding=h=>inRide(h)&&run.ride.acts[h].stage!=='run';
  const top=(v,o=spot)=>place(rest[v][0],rest[v][1],o);
  const placeOf=t=>place(t.s,t.u,{x:0,z:0});

  // ---- Is my hero free to do it?
  function ready(){
    const a=lead();
    return !my.on&&!walk.over&&mine(a)&&!a.perch&&!a.air&&a.y<.3&&!walk.treasure&&there(me())&&!(walk.tom&&walk.tom.arc&&a===cat)&&!(walk.hunt&&walk.hunt.on)&&!(walk.car&&walk.car.riding())
  }
  const atTop=v=>things[v].where==='top';

  // ---- The call: here is a ring, who comes along?
  function call(v=BIG){
    if(!ready())return false;
    if(run.ride)return join();
    if(walk.busy())walk.stop();
    if(walk.tom&&walk.tom.on&&walk.who==='cat')walk.tom.alight();
    begin(me(),v,++serial%90);tell(1,v,run.ride.n);aboard(me());
    emit('call',{x:heap.x,z:heap.z,who:me()});return true
  }
  function begin(h,v,n){
    if(run.tow)unhitch();
    run.ride={v,n,summer:!winter,pilot:h,phase:'call',t:0,e:0,rate:1,acts:{},crew:[],seats:{},tail:false,s0:rest[v===BELLY?BIG:v][0],u:v===BELLY?0:rest[v][1],vu:0,to:null,wait:PUSH,skip:0,turn:1,card:0,hops:[],cue:0,cues:0,was:{},hit:null,heard:0,settled:0};
    if(v!==BELLY)Object.assign(things[v],{where:'ride',idle:0});
    seat()
  }
  // I come along: with the button, or because the game has led me here.
  function aboard(h){
    const r=run.ride;if(!r||r.phase!=='call'||r.acts[h])return false;
    r.acts[h]={stage:'run',t:0};if(h===me()){my.on='ride';my.t=my.tug=0;my.loose=my.stick<.2;lead().goal=null}return true
  }
  function join(){
    const r=run.ride;if(!r||r.phase!=='call'||r.v!==BIG||!ready())return false;
    if(walk.busy())walk.stop();if(walk.tom&&walk.tom.on&&walk.who==='cat')walk.tom.alight();
    aboard(me());tell(2,heroes.indexOf(me()),0);return true
  }
  // Who has a seat, in the same order on every screen.
  function seat(){
    const r=run.ride,old=r.seats;r.crew=heroes.filter(h=>r.acts[h]);r.seats=r.v===BELLY?{dog:[0,0,0,'belly']}:F.seatsOf(r.crew,winter,r.v===SMALL);r.tail=r.v===BIG&&F.tailed(r.crew);
    // Whoever sits already moves up a little for the next one.
    for(const h of r.crew){const a=r.acts[h];if(a.stage==='on'&&old[h]&&old[h][3]!==r.seats[h][3]){a.from=old[h];a.moved=r.t}}
  }
  const thingOf=(r,h)=>r.tail&&h==='red'?things[SMALL]:r.v===BELLY?r.self||(r.self=Object.assign(F.ringPose(),{i:-1})):things[r.v];
  const door=h=>{const r=run.ride,small=r.tail&&h==='red'||r.v===SMALL,[s,u]=doors[small?'small':h],t=small?things[SMALL]:things[BIG];return at(t.s+s,t.u+u)};

  const chief=r=>r.acts[r.pilot]&&live(r.pilot)?r.pilot:heroes.find(h=>r.acts[h]&&live(h))||'';
  function calling(r,dt){
    r.t+=dt;const p=placeOf(things[r.v]);let coming=0;
    // It lies as it has come. While they get on it turns its nose downhill.
    if(r.v!==BELLY){const e=1-exp(-dt*6);for(const t of things)if(t.where==='ride'){t.h+=turn(t.h,0)*e;t.s+=(rest[t.i][0]-t.s)*e;t.u+=(rest[t.i][1]-t.u)*e;t.roll=0}r.u=things[r.v].u;r.s0=things[r.v].s}
    for(const h of heroes){
      const b=body(h);let a=r.acts[h];if(!b)continue;
      if(!a&&h!==me()&&r.v===BIG&&r.t<patience&&led(h)&&gap(b,p)<near&&abs(heightAt(b.x,b.z)-heightAt(p.x,p.z))<2.2){aboard(h);tell(2,heroes.indexOf(h),0);a=r.acts[h]}
      if(!a)continue;
      a.t+=dt;
      if(a.stage==='run'&&mine(b)){
        coming++;const d=door(h);
        if(kit.go(b,d,3.5,dt,.16)&&gap(b,d)<.7||a.t>2.6&&gap(b,p)<3.4)hop(h,b);
        else if(a.t>longest)drop(h)
      // Somebody else's hero is on his way: one waits for him too, but not for ever.
      }else if(a.stage==='run'){if(a.t<longest)coming++}
      else if(a.stage==='hop'){coming++;if(a.t>=HOP){a.stage='on';a.t=0;r.settled=0;const t=thingOf(r,h);t.jolt=0;emit('sit',Object.assign({who:h},placeOf(t)))}}
      if(h===me()&&a.stage!=='run')my.sat=true
    }
    r.settled+=dt;
    // The pilot decides. Has he got off again, the next one who is played does, and without any it is over.
    // With friends about who have a mind of their own he waits a little for them.
    const first=chief(r);if(!first){cancel();return}
    if(first!==me()||r.acts[first].stage!=='on')return;
    const pals=heroes.some(h=>h!==me()&&live(h)&&!r.acts[h]&&there(h)&&gap(body(h),p)<near);
    if(!coming&&r.settled>.18&&r.t>(pals?patience:.7)||r.t>longest+1)leave()
  }
  function hop(h,b){
    const r=run.ride,a=r.acts[h];a.stage='hop';a.t=0;a.s=sOf(b.x,b.z);a.u=uOf(b.x,b.z);a.h=turn(down,b.heading);seat();
    if(mine(b))tell(2,heroes.indexOf(h),1);emit('hop',{who:h,x:b.x,y:b.y,z:b.z})
  }
  // ---- Off! Which surprise: all of them before one comes back, and never the same twice running.
  function possible(c,crew){
    const n=crew.length;
    if(c===5)return n>1&&crew.indexOf('dog')>=0&&!!run.ride&&run.ride.v===BIG;
    if(run.ride&&run.ride.v===BELLY)return c===0||c===1;
    if(c===2||c===4)return n>1||c===4;
    return true
  }
  // Dice of its own, thrown by where everybody stands at that moment. The ones of the yard stay
  // as they are: nobody else's walk goes another way because somebody has a ride.
  let dice=0;const random=()=>{if(!dice)dice=floor(abs(girl.x*7919.3+dog.z*104729.7+cat.x*1299.7+time*15485.9))%2147483646+1;dice=(Math.imul(dice,48271)>>>0)%2147483647||1;return dice/2147483647};
  function draw(crew){
    if(forced>=0){const c=forced;if(possible(c,crew))return c}
    for(let n=0;n<2;n++){
      if(!deck.length){
        deck=[0,1,2,3,4,5];for(let i=deck.length-1;i>0;i--){const j=floor(random()*(i+1)),q=deck[i];deck[i]=deck[j];deck[j]=q}
        // What this child has never seen comes first.
        if(keep)deck.sort((p,q)=>keep.has('sled',p+1)-keep.has('sled',q+1))
      }
      const i=deck.findIndex(c=>c!==last&&possible(c,crew));if(i>=0)return deck.splice(i,1)[0];
      deck=[]
    }
    return last===0?1:0
  }
  function leave(){
    const r=run.ride,crew=heroes.filter(h=>r.acts[h]&&r.acts[h].stage!=='run');
    const card=draw(crew);last=card;start(crew,card,random()<.5?-1:1,0,r.skip);say();
    if(keep){keep.add('sled',0);keep.add('sled',card+1)}
  }
  // One word with all of it. He repeats it on the way, for whoever has missed it or comes late.
  function say(){const r=run.ride;r.said=r.t+r.e;tell(3,r.v+10*r.n,mask(r.crew),r.card+10*(r.turn>0?1:0),r.t+(r.phase==='end'?r.e:0),r.u,r.skip,r.phase==='end'?1:0)}
  function start(crew,card,turn0,t,skip){
    const r=run.ride;for(const h of heroes)if(r.acts[h]&&crew.indexOf(h)<0)drop(h);
    for(const h of crew)if(!r.acts[h])r.acts[h]={stage:'on',t:9};else if(r.acts[h].stage==='run')Object.assign(r.acts[h],{stage:'on',t:9});
    seat();Object.assign(r,{phase:'ride',t,e:0,card,turn:turn0,skip,cue:0,wait:r.v===BELLY?.34:PUSH,s0:r.v===BELLY?F.reached(skip):things[r.v].s});
    r.end=F.endsAt(card)-skip;r.hops=F.ownHops(skip);r.id=++film;now.done=true;now.rode++;emit('ready',{who:r.pilot})
  }

  // ---- On the way
  const boss=r=>r.acts[r.pilot]&&live(r.pilot)?r.pilot:r.crew.find(live)||'';
  function sliding(r,dt){
    // Whoever is still in the air when they set off lands in it all the same.
    for(const h of r.crew){const a=r.acts[h];if(a&&a.stage==='hop'&&(a.t+=dt)>=HOP){a.stage='on';a.t=0;emit('sit',Object.assign({who:h},placeOf(thingOf(r,h))))}}
    const was=r.t-r.wait;r.t+=dt;const t=r.t-r.wait,own=boss(r)===me(),k=own&&r.acts[me()]?my.push.x*cos(down)-my.push.z*sin(down):0;
    if(t>0){
      // The stick leans it to one side. Nobody falls off the run: near its edge it comes back by itself.
      if(own){const edge=max(0,abs(r.u)-.72)*(r.u>0?1:-1),late=go(r.t-r.wait,r.end-1.4,r.end-.5);r.vu+=(k*6.4*(1-late)-r.vu*2.3-edge*26-r.u*(.7+5*late))*dt;r.u=clamp(r.u+r.vu*dt,-1.02,1.02)}
      else if(r.to!==null){const v=(r.to-r.u)*7;r.vu+=(v-r.vu)*(1-exp(-dt*8));r.u=clamp(r.u+r.vu*dt,-1.02,1.02)}
      else r.vu*=exp(-dt*3)
    }else if(r.v!==BELLY)r.u+=(0-r.u)*(1-exp(-dt*2));
    const q=thingOf(r,'');F.ringRide(r,q);trail(r,dt);
    if(own&&r.t+r.e-(r.said||0)>1.1)say();
    noises(r,was,t);
    if(t>=r.end)finale(r)
  }
  // An arrow, a tap or the button on the way down: hop! Whoever sits on it may do it.
  function jump(h,when){
    const r=run.ride;if(!r||r.phase!=='ride')return false;
    const t=when===undefined?r.t-r.wait+r.skip:when,T=.56;
    if(t<.25+r.skip||t>r.end+r.skip-.7||r.hops.some(q=>t>q.t-.12&&t<q.t+q.T+.06))return false;
    r.hops=r.hops.filter(q=>!(q.t>t&&q.t<t+T+.1)).concat({t,h:.46,T,by:h});return true
  }
  function finale(r){
    r.phase='end';r.e=0;const q=thingOf(r,'');r.hit={s:q.s,u:q.u,y:q.y,h:q.h};
    for(const h of r.crew){F.fresh(spare);if(r.v===BELLY)belly(r,q,spare);else F.riding(r,h,thingOf(r,h),spare,winter);r.was[h]={s:spare.s,u:spare.u,y:spare.y,h:spare.h}}
    r.cue=0;emit('crash',{card:cards[r.card],x:heap.x,z:heap.z,v:r.v});if(boss(r)===me())say()
  }
  // The small one behind: it swings out in every bend and runs into the big one when that stops.
  function trail(r,dt){
    if(!r.tail)return;
    const a=things[BIG],b=things[SMALL],n=max(1,Math.ceil(dt/.012)),h=dt/n;
    for(let i=0;i<n;i++){
      b.vs*=exp(-h*.5);b.vu*=exp(-h*1.6);b.s+=b.vs*h;b.u+=b.vu*h;
      const ds=a.s-b.s,du=a.u-b.u,d=hypot(ds,du)||1e-3,want=d>rope?rope:d<1.36?1.36:d;if(want===d)continue;
      const k=(d-want)/d,ps=ds*k,pu=du*k;b.s+=ps;b.u+=pu;const soft=d>rope?1:.35;b.vs+=ps/h*soft*.6;b.vu+=pu/h*soft*.6;
      const v=r.phase==='ride'?F.speedAt(max(0,r.t-r.wait+r.skip))+1.2:1.5,l=hypot(b.vs,b.vu);if(l>v){b.vs*=v/l;b.vu*=v/l}
    }
    const to=atan2(a.u-b.u,a.s-b.s);b.h+=turn(b.h,to)*(1-exp(-dt*9));const t=r.t-r.wait+r.skip-.30;F.hopAt(r.hops,t,q0);b.y=r.phase==='ride'?q0.y:0;b.squash=q0.w>=0?-.3*sin(PI*min(1,q0.w*2)):.7*exp(-6*q0.since)*cos(17*q0.since);b.tilt=q0.w>=0?.3*(q0.w-.42):0;b.bank=clamp(-b.vu*.09,-.2,.2);b.roll=0
  }
  // Without a ring: on her belly, ears in the wind.
  function belly(r,q,o){
    const t=r.t-r.wait,f=o.f,fast=t>0?clamp(F.speedAt(t+r.skip)/5,0,1):0;o.s=q.s;o.u=q.u;o.h=q.h*.35+.10*sin(r.t*3)*fast;o.y=q.y+(t<0?.34*4*line(r.t,.06,r.wait)*(1-line(r.t,.06,r.wait)):0);
    f.k=1;f.splat=go(r.t,.05,r.wait);f.wind=fast;f.tongue=.9;f.lap=.5*sin(r.t*14);f.mouth=.6;f.wide=.7;f.hx=-.18;f.hy=.2*sin(r.t*2.1);o.bank=-clamp(r.vu*.16,-.34,.34);o.tilt=q.tilt;f.squash=q.squash*.4
  }
  function ends(r,dt){
    r.e+=dt*r.rate;const q=thingOf(r,'');
    if(r.v!==BELLY)F.ringEnd(r,q);trail(r,dt);noises(r,r.e-dt*r.rate,r.e);
    if(boss(r)===me()&&r.t+r.e-(r.said||0)>1.3)say();
    if(r.e>=F.lasts[r.card])over(r)
  }
  // It is over, on every screen by itself. The ring stays where it is until somebody wants it.
  function over(r){
    run.ride=null;for(const h of r.crew)letGo(h,r);
    for(const t of things)if(t.where==='ride')Object.assign(t,{where:'low',idle:0,y:0,tilt:0,bank:0,squash:0});
    if(my.on==='ride'){my.on='after';my.t=0;if(my.want)again()}
  }
  function letGo(h,r){
    const b=body(h);if(!b)return;bare(b);
    if(mine(b)){const S=r&&r.phase==='end'?F.standOf(r.card,h):null;ground(b,S&&r.e>=F.lasts[r.card]-.02?at(S[0],S[1]):null)}
  }
  // On his own feet in a free place near where he is.
  function ground(b,to){
    const p=to||{x:b.x,z:b.z},free=q=>nav.valid(q.x,q.z,.21)&&F.rim(q.x,q.z)>1.04;let q=null;
    for(const k of [0,.3,.6,1,1.5,2.2])for(let i=0;i<(k?10:1)&&!q;i++){const s={x:p.x+sin(i*PI/5)*k,z:p.z+cos(i*PI/5)*k};if(free(s))q=s}
    q=q||at(F.standOf(0,'girl')[0],0);
    if(gap(b,q)>.02||!to){b.x=q.x;b.z=q.z}
    resetJump(b);b.y=b.floor=floorY;b.air=false;b.v=0;b.pace=b.speed=0;b.goal=null;b.way=[];b.stuck=0;b.flop=b.creep=b.wiggle=b.perk=0;b.low=false
  }
  // One of them does not want to any more, in the middle of whatever.
  function drop(h,tellIt=true){
    const r=run.ride;if(!r||!r.acts[h])return;const a=r.acts[h];delete r.acts[h];const b=body(h);
    if(b&&a.stage!=='run')letGo(h,null);
    if(tellIt&&b&&mine(b))tell(4,1<<heroes.indexOf(h));
    if(h===me()&&my.on==='ride')my.on='';
    if(r.phase==='call')seat();else{r.crew=r.crew.filter(q=>q!==h);if(!r.crew.some(q=>r.acts[q]))stopRide()}
  }
  function cancel(){const r=run.ride;if(!r)return;for(const h of Object.keys(r.acts))drop(h);if(run.ride===r)stopRide()}
  function stopRide(){
    const r=run.ride;run.ride=null;if(!r)return;
    for(const t of things)if(t.where==='ride'){const up=t.s<rest[BIG][0]+1.2;Object.assign(t,{where:up?'top':'low',idle:0,y:0,tilt:0,bank:0,squash:0});if(up){t.back=1}}
  }

  // ---- What of a pose belongs to the body, and what is only drawn over it
  function wear(b,o){
    b.fun=Object.assign(b.fun&&b.fun.sled?b.fun:{sled:1},o.f);b.tilt=o.tilt;b.bank=o.bank;b.tumble=o.tumble;b.rein=winter?0:o.rein;
    const x=b.fx&&b.fx.sled?b.fx:b.fx={sled:1,white:0,snow:0,spray:0,dizzy:0,hay:0,straw:0};x.white=winter?o.white:0;x.snow=winter?o.snow:0;x.hay=winter?0:o.white;x.straw=winter?0:o.snow;x.spray=winter&&o.spray>0&&o.spray<1?o.spray:0;x.dizzy=o.dizzy;
    if(b!==girl&&b!==dog){b.flop=o.flop;b.creep=o.creep;b.wiggle=o.wiggle;b.perk=o.perk;b.low=true}
  }
  const bare=b=>{if(!b)return;if(b.fun&&b.fun.sled)b.fun=null;if(b.fx&&b.fx.sled)b.fx=null;b.tilt=b.bank=b.tumble=b.sink=b.rein=0;if(b!==girl&&b!==dog){b.flop=b.creep=b.wiggle=b.perk=0;b.low=false}};
  function put(b,o){
    place(o.s,o.u,spot);b.x=spot.x;b.z=spot.z;// Nobody's body is ever below the ground: deep in the snow he is only drawn, see `sink` in
    // yard-stage.js. Sitting on something he has that under him, flying he has a speed.
    b.y=max(0,o.y)+floorY;b.sink=max(0,-o.y);b.heading=down+o.h;b.floor=o.y>.012&&!o.air?max(b.y,floorY+.045):floorY;b.pace=o.pace;b.speed=clamp(o.pace/2.42,0,1);b.air=false;b.v=o.air?o.v||.01:0;b.windup=0;b.impact=o.impact;b.goal=null;if(b.way&&b.way.length)b.way=[]
  }
  // How h looks at this moment. Nothing: he goes on his own feet.
  function shape(r,h,o){
    const a=r.acts[h];if(!a||a.stage==='run')return null;
    F.fresh(o);const q=thingOf(r,h);
    if(r.phase==='end'){F.ending(r,h,q,o,winter);return o}
    if(r.v===BELLY)belly(r,q,o);else F.riding(r,h,q,o,winter);
    if(a.from){const k=go(r.t,a.moved,a.moved+.38);if(k>=1||r.phase!=='call')a.from=null;else{const s=o.s,u=o.u,y=o.y,H=o.h;F.seated(q,a.from,o);o.s=mix(o.s,s,k);o.u=mix(o.u,u,k);o.y=mix(o.y,y,k)+.5*k*(1-k);o.h+=turn(o.h,H)*k}}
    if(a.stage==='hop'){
      // From the ground onto his place: down in the knees, up, and plump.
      o.rein=0;
      const w=line(a.t,.12,HOP),to=[o.s,o.u,o.y,o.h],f=o.f;if(a.t<.12){for(const n in f)f[n]=0;o.s=a.s;o.u=a.u;o.y=0;o.h=a.h+turn(a.h,atan2(to[1]-a.u,to[0]-a.s))*go(a.t,0,.12);o.tilt=o.bank=0;f.k=1;f.squash=.55*bump(a.t,-.02,.16);return o}
      const k=go(w,.35,1),h0=a.h+turn(a.h,atan2(to[1]-a.u,to[0]-a.s));for(const n in f)if(n!=='k')f[n]*=k;f.k=1;o.s=mix(a.s,to[0],w);o.u=mix(a.u,to[1],w);o.y=to[2]*w+4*(h==='girl'?.34:.42)*w*(1-w);o.air=w>0&&w<1;o.v=(to[2]+4*(h==='girl'?.34:.42)*(1-2*w))/(HOP-.12);o.h=h0+turn(h0,to[3])*k;o.tilt*=k;o.bank*=k;f.wide=max(f.wide,1-w);f.squash=-.3*sin(PI*w)
    }else if(r.phase==='call'){
      // Up there they wait for the others: a look round, a bounce, come on!
      const f=o.f,i=heroes.indexOf(h),s=r.t+i*1.3;f.squash+=.55*exp(-6*a.t)*cos(15*a.t);f.hy=.45*sin(s*1.5);f.hx=-.05;if(h==='girl')f.laugh=.35+.3*sin(s*3);else f.wag=1;if(h==='dog'){f.mouth=.4;f.tongue=.5}
    }
    return o
  }

  // ---- Up again. The ring comes along by itself on its rope: the girl pulls it, or Lili with her
  // teeth. A cat does not think of walking. He sits in it like a king and is pulled.
  const pullers=['girl','dog','cat','red'];
  function hitch(h,auto){
    const t=things[BIG];if(t.where==='ride')return false;
    run.tow={by:h,auto:!!auto,t:0,cats:{},ease:0};t.where='tow';t.idle=0;return true
  }
  function again(){
    my.want=false;if(run.ride)return call();
    const t=things[BIG],p=placeOf(t);
    if(t.where==='top'){my.on='';if(gap(lead(),top(BIG))<6)return call();return false}
    if(run.tow){if(run.tow.auto&&my.on==='up'){run.tow.hurry=1;emit('hurry',{x:lead().x,z:lead().z});return true}
      if(mine(body(run.tow.by))){run.tow.auto=true;my.on='up';my.t=my.tug=0;return true}my.on='up';my.t=my.tug=0;return true}
    // Whoever of us has hands or teeth and is near.
    const near2=h=>{const b=body(h);return b&&mine(b)&&there(h)&&!offHill(b)&&(h===me()||led(h)&&gap(b,p)<6)},h=walk.who!=='cat'&&near2(me())?me():pullers.find(near2);if(!h)return false;
    hitch(h,true);my.on='up';my.t=my.tug=0;my.loose=my.stick<.2;tell(6,heroes.indexOf(h),1);emit('up',{x:p.x,z:p.z,who:h});return true
  }
  // Off the hill the ring stays behind, and out there nobody takes it up again.
  const offHill=b=>b.x<18.6||b.z>42.6||b.z<3;
  const nose={x:0,z:0},ahead=h=>!!run.tow&&run.tow.auto&&h!==run.tow.by&&led(h)&&gap(body(h),body(run.tow.by))<9;
  function towing(dt){
    const w=run.tow,t=things[BIG],b=body(w.by);w.t+=dt;
    if(!b||!there(w.by)||w.by!==me()&&!mine(b)&&!live(w.by)){unhitch();return}
    const own=mine(b);
    // Said again for whoever has come in since, or has lost the word.
    if((w.said=(w.said||0)+dt)>2&&t.s>rest[BIG][0]+3){w.said=0;if(own)tell(6,heroes.indexOf(w.by),w.auto?1:0);for(const h of Object.keys(w.cats))if(mine(body(h)))tell(7,heroes.indexOf(h),1)}
    // He has let go of it long ago, and that word was lost.
    w.dumb=own||t.s<=rest[BIG][0]+3?0:(w.dumb||0)+dt;if(w.dumb>7){unhitch();return}
    if(w.auto&&own&&(my.on==='up'||w.by!==me())){
      // The way up beside the run, not through the heap.
      const d=place(rest[BIG][0]-1.1,.25,nose),s=sOf(b.x,b.z),low=s>-1.6&&abs(uOf(b.x,b.z))<2.3,way=low?at(-2.2,-2.45):d;
      if(kit.go(b,way,w.hurry?4.3:3.4,dt,low?.5:.3)&&!low&&gap(b,d)<.9){arrived();return}
      if(w.t>40){unhitch();return}
    }
    // Whoever has pressed and neither pulls nor sits runs along beside it.
    if(w.auto&&my.on==='up'&&w.by!==me()&&!w.cats[me()]&&walk.who!=='cat'){const a=lead(),o=at(t.s-.3,t.u-1.5);if(kit.go(a,o,4.2,dt,.35))kit.face(a,b,dt,6)}
    // A friend with four legs or two runs ahead, up there first, and not through whoever pulls.
    if(w.auto)for(const h of ['dog','girl'])if(ahead(h)){const a=body(h),o=at(sOf(b.x,b.z)-1.35,uOf(b.x,b.z)-.55);if(kit.go(a,o,w.hurry?5:4.3,dt,.35))kit.face(a,b,dt,6)}
    // On its rope behind him. It comes round by itself.
    const s=sOf(b.x,b.z),u=uOf(b.x,b.z),ds=s-t.s,du=u-t.u,dist=hypot(ds,du)||1e-3;if(dist>14){unhitch();return}
    w.ease=min(1,w.ease+dt/.5);if(dist>rope+.15){const k=min((dist-rope-.15)/dist,dt*4.2/dist);t.s+=ds*k;t.u+=du*k;t.h+=turn(t.h,atan2(du,ds))*(1-exp(-dt*6));w.roll=(w.roll||0)+dt}
    t.y=0;t.tilt=.02*sin((w.roll||0)*7);t.bank=.03*sin((w.roll||0)*5.3);t.squash=.05*sin((w.roll||0)*9);
    // Whoever stops, or goes down again, has let go of it.
    if(own&&!w.auto){w.still=b.pace<.3?(w.still||0)+dt:0;if(w.still>1.8||s>t.s+.7||b.perch){tell(6,heroes.indexOf(w.by),2);unhitch();return}}
    if(offHill(b)){unhitch();return}
    // Arrived by hand: near the top it takes its old place by itself.
    if(t.s<rest[BIG][0]+1.5&&(!w.auto||!own)&&b.pace<.6){unhitch();return}
    passengers(w,dt)
  }
  function passengers(w,dt){
    for(const h of ['cat','red']){
      const b=body(h),a=w.cats[h];if(!b||h===w.by)continue;
      if(!there(h)||h!==me()&&!mine(b)&&!live(h)){if(a){delete w.cats[h];bare(b)}continue}
      if(!a&&mine(b)&&w.t>.35&&Object.keys(w.cats).length<1&&(h===me()?my.on==='up':led(h)&&gap(b,placeOf(things[BIG]))<4)){
        if(gap(b,placeOf(things[BIG]))>1.5){if(h===me()||w.t<6)kit.go(b,placeOf(things[BIG]),3.2,dt,1.3);continue}
        w.cats[h]={t:0,s:sOf(b.x,b.z),u:uOf(b.x,b.z),h:turn(down,b.heading)};tell(7,heroes.indexOf(h),1);emit('hop',{who:h,x:b.x,y:b.y,z:b.z})
      }
      const c=w.cats[h];if(!c)continue;c.t+=dt;
      // His own screen says every two seconds that he sits there, see towing(). Silent for so long: he has jumped off.
      c.dumb=mine(b)||things[BIG].s<=rest[BIG][0]+3?0:(c.dumb||0)+dt;if(c.dumb>7){delete w.cats[h];bare(b)}
    }
  }
  const throne=[0,winter?.27:.05,-.05,'king'];
  function pulled(w,h,o){
    const a=w.cats[h],q=things[BIG],f=F.fresh(o).f;F.seated(q,throne,o);F.hold2('king',h,o,a.t,winter,none);o.h=q.h;
    const s=a.t;f.hy=.7*sin(s*.8);f.hx=-.08;f.shut=.85*hold(s%5,2,3.4,.2);f.wag=.4;f.neck=.35;
    if(s<HOP){const k=line(s,.08,HOP),to=[o.s,o.u,o.y];o.s=mix(a.s,to[0],k);o.u=mix(a.u,to[1],k);o.y=to[2]*k+1.6*k*(1-k);o.air=k>0&&k<1;o.v=(to[2]+1.6*(1-2*k))/(HOP-.08);f.sit=go(k,.5,1);o.h=a.h+turn(a.h,q.h)*go(k,.2,1)}
    return o
  }
  // How whoever pulls it goes: the rope over her shoulder, in his teeth.
  function haul(w,h,o){
    const f=F.fresh(o).f,b=body(h),k=min(1,w.t/.4)*go(b.pace,.1,.8);f.k=.9*min(1,w.t/.4);
    if(h==='girl'){f.right=1;f.rx=-.15;f.ry=.62;f.rz=.10;f.fist=1;f.lean=.42*k;f.hy=-.35*hold(w.t%6,3.6,4.8,.3);f.laugh=.5*hold(w.t%6,3.6,4.8,.3)}
    else{f.hx=.10*k;f.neck=-.25*k;f.shut=.35*k;f.mouth=.12;f.wag=h==='dog'?1:.3;if(h!=='dog'){f.squash=.25*k;f.hx=.16*k}}
    return o
  }
  function unhitch(){
    const w=run.tow,t=things[BIG];run.tow=null;if(!w)return;
    const up=t.s<rest[BIG][0]+2.6;Object.assign(t,{where:up?'top':'low',idle:0,y:0,tilt:0,bank:0,squash:0});if(up)t.back=1;
    bareTow(w);if(my.on==='up')my.on=''
  }
  function bareTow(w){for(const h of heroes){const b=body(h);if(!b)continue;if(w.cats[h]){bare(b);if(mine(b))ground(b,null)}else if(h===w.by)bare(b)}}
  function arrived(){const pressed=my.on==='up';unhitch();my.on='';if(pressed&&gap(lead(),top(BIG))<6)call()}

  // ---- When nobody looks it is back at the top. Whatever stands crooked there takes its place.
  function idle(dt){
    for(const t of things){
      if(t.where==='ride'||t.where==='tow')continue;t.idle+=dt;
      if(t.where==='low'&&t.idle>6&&unseen(t)){Object.assign(t,{where:'top',s:rest[t.i][0],u:rest[t.i][1],h:0,y:0,roll:0,back:0})}
      if(t.where==='top'&&t.back){const e=1-exp(-dt*5);t.s+=(rest[t.i][0]-t.s)*e;t.u+=(rest[t.i][1]-t.u)*e;t.h+=turn(t.h,0)*e;t.roll=0;if(hypot(t.s-rest[t.i][0],t.u-rest[t.i][1])<.01){t.s=rest[t.i][0];t.u=rest[t.i][1];t.h=0;t.back=0}}
      t.squash*=exp(-dt*6);if(abs(t.squash)<.002)t.squash=0
    }
  }
  function unseen(t){
    const a=lead(),p=placeOf(t),q=top(t.i,{x:0,z:0}),c=walk.lens;if(gap(a,p)<9||gap(a,q)<6)return false;
    // Behind the lens, or far off.
    const back=o=>{if(gap(a,o)>38||!c)return true;const vx=a.x-c.x,vz=a.z-c.z,l=hypot(vx,vz)||1;return ((o.x-c.x)*vx+(o.z-c.z)*vz)/l<1.5};return back(p)&&back(q)
  }

  // ---- What one hears. Every noise has its moment, `r.cues` are those that have been.
  function noises(r,a,b){
    const hit=t=>a<t&&b>=t,q=thingOf(r,''),p=place(q.s,q.u,spot),on=(what,more)=>emit(what,Object.assign({x:p.x,y:q.y+.3,z:p.z,v:r.v,card:cards[r.card]},more));
    if(r.phase==='ride'){
      if(hit(-.0001)||a<=-r.wait&&b>-r.wait)on('wiggle');if(hit(-.62))on('gulp');if(hit(0)){on('push');for(const h of r.crew)emit('squeal',{who:h,x:p.x,z:p.z,n:0})}
      const T=r.skip;for(const o of r.hops){if(hit(o.t-T)){on('lift',{big:o.h>.3});if(o.h>.3)for(const h of r.crew)emit('squeal',{who:h,x:p.x,z:p.z,n:1})}if(hit(o.t+o.T-T))on('land',{big:o.h>.3})}
      if(b>0&&floor(b/.28)!==floor(a/.28))on('rush',{k:clamp(F.speedAt(b+T)/5,0,1),lean:r.vu});return
    }
    for(const [t,what,who] of r.score||(r.score=F.score(r)))if(hit(t))emit('film',{what,who,card:cards[r.card],x:who&&body(who)?body(who).x:p.x,y:who&&body(who)?body(who).y+.4:q.y+.3,z:who&&body(who)?body(who).z:p.z,v:r.v})
  }

  // ---- Every step
  function tick(dt,push=0,input=null){
    if(!(dt>0))return;
    time+=dt;my.stick=push;my.push.x=input&&push>.02?input.x:0;my.push.z=input&&push>.02?input.z:0;if(push<.2)my.loose=true;
    if(my.owed){tell(4,my.owed);my.owed=0}
    now.near=gap(lead(),top(BIG));const r=run.ride;
    // I play somebody now who sits there already or has the rope: from here on it is me who does it.
    if(!my.on&&mine(lead())){const h=me(),w=run.tow;my.on=r&&r.acts[h]?'ride':w&&(w.cats[h]||w.by===h&&w.auto)?'up':'';if(my.on){my.t=my.tug=0;my.loose=push<.2}}
    if(my.on)my.t+=dt;
    if(r){
      // Somebody has gone, or has gone home: nobody waits for him.
      for(const h of Object.keys(r.acts)){const b=body(h);if(!b||!there(h)||h!==me()&&!mine(b)&&!live(h)&&!r.acts[h].free){const away=!b||!there(h);if(away){delete r.acts[h];bare(b)}else if(!(walk.crew&&walk.crew.far(b)))drop(h)}}
      if(r.phase==='call'){
        // A firm push on the stick calls it off before it has begun.
        if(my.on==='ride'){my.tug=push>.35?my.tug+dt:0;if(my.tug>(my.loose?.32:1.7)){drop(me());emit('off',{})}}
        if(run.ride===r)calling(r,dt);if(run.ride===r&&r.t>12)cancel()
      }else if(r.phase==='ride')sliding(r,dt);
      else{if(my.on==='ride'&&r.e>1.6)r.rate=my.want||my.stick>.4?1.25:1;ends(r,dt)}
      const n=run.ride;if(n)for(const h of heroes)if(n.acts[h]){
        const b=body(h);if(!b)continue;const o=shape(n,h,pose);if(!o){if(b.fun&&b.fun.sled)bare(b);continue}
        if(mine(b))put(b,o);wear(b,o)
      }
      if(run.ride)others(dt)
    }
    if(run.tow){towing(dt);const w=run.tow;if(w)for(const h of heroes){const b=body(h);if(!b)continue;if(w.cats[h]){pulled(w,h,pose);if(mine(b))put(b,pose);wear(b,pose)}else if(h===w.by){haul(w,h,pose);wear(b,pose)}}}
    idle(dt);
    if(my.on==='up'){
      my.tug=push>.35?my.tug+dt:0;
      if(!run.tow)my.on='';else if(my.tug>(my.loose?.3:1.6)){my.on='';const w=run.tow;if(w.cats[me()]){delete w.cats[me()];const b=lead();bare(b);ground(b,null);tell(7,heroes.indexOf(me()),0)}else w.auto=false}
    }
    if(my.on==='after'){
      if(push>.3&&(my.loose||my.t>.5)||my.t>rests)my.on='';else kit.rest(lead(),dt)
    }
    hooking();soft(dt);shoot(dt)
  }
  // After the ride: whoever simply walks up again has the ring behind him.
  let hooked=-9;
  function hooking(){
    const t=things[BIG];if(run.tow||run.ride||t.where!=='low'||t.idle>30||my.on||time-hooked<1)return;
    // He wants to go up, he does not only roll on: whoever has just let go would have it in his hand again.
    const a=lead(),s=sOf(a.x,a.z);if(!(my.stick>.2||a.goal||a.way&&a.way.length)||!(s<t.s-1.0&&s>t.s-3.2&&a.pace>.6&&gap(a,placeOf(t))<3.4))return;
    const p=placeOf(t),h=pullers.find(h=>{const b=body(h);return b&&mine(b)&&there(h)&&!offHill(b)&&!b.perch&&sOf(b.x,b.z)<t.s&&!taken(b)&&(h===me()||led(h))&&gap(b,p)<3.6});
    if(h&&hitch(h,false)){hooked=time;tell(6,heroes.indexOf(h),0);emit('up',{x:p.x,z:p.z,who:h})}
  }
  // Friends who have no seat, or no wish for one: down the side they run and wait at the bottom.
  function others(dt){
    const r=run.ride;if(r.phase==='call')return;
    for(const h of heroes){
      const b=body(h);if(r.acts[h]||!b||!led(h)||gap(b,heap)>34||b.x<17)continue;
      const u=h==='girl'?2.7:h==='dog'?-2.7:3.3,goal=at(r.phase==='end'||sOf(b.x,b.z)>-5?-.4:-2.4,u);
      if(kit.go(b,goal,3.5,dt,.3))kit.face(b,placeOf(thingOf(r,'')),dt,6)
    }
  }
  // The heap is deep: nobody walks through it. He is stopped softly and led round it.
  const steps=[girl,dog,cat].map(a=>({a,till:0}));
  function soft(dt){
    for(const w of steps){
      const a=w.a,h=a===girl?'girl':a===dog?'dog':walk.skin||'cat';if(!mine(a)||a.y>.6||riding(h)||run.tow&&run.tow.cats[h]||a.x<20||a===cat&&!there(h))continue;
      const k=F.rim(a.x,a.z);if(k>1.12)continue;
      const s=sOf(a.x,a.z)/(heap.along*heap.along),u=uOf(a.x,a.z)/(heap.across*heap.across),l=hypot(s,u)||1e-3;place(s/l,u/l,spot);const nx=spot.x-heap.x,nz=spot.z-heap.z,by=min((1.12-k)*1.3,2.4*dt),side=(sin(a.heading)*nz-cos(a.heading)*nx>=0?1:-1)*.7*dt*min(1,a.pace);
      a.floor=nav.move(a,nx*by+nz*side,nz*by-nx*side,a.radius);
      if(a.pace>1.2&&time>w.till){w.till=time+1.2;emit('bump',{x:a.x,z:a.z,nx,nz})}
    }
  }

  // ---- The heroes of the others: on my own ring, as it lies on this very screen
  // Is he far from it by his own word, and not only a moment late? His player has begun anew, or has
  // somebody else now: then he is not on it.
  const strayed=(a,b,t)=>{if(gap(b,place(t.s,t.u,spot))<9)a.lost=0;else if(!a.lost)a.lost=time;return a.lost>0&&time-a.lost>.6};
  function fit(b,h){
    const r=run.ride,w=run.tow;
    if(r&&r.acts[h]&&r.acts[h].stage!=='run'&&strayed(r.acts[h],b,thingOf(r,h))){drop(h,false);return}
    if(w&&w.cats[h]&&strayed(w.cats[h],b,things[BIG])){delete w.cats[h];bare(b);return}
    if(r&&r.acts[h]&&r.acts[h].stage!=='run'){
      if(r.phase==='ride'&&h===boss(r)){place(0,0,spot);const seat0=r.seats[h],t=thingOf(r,h),c=cos(t.h),n=sin(t.h);if(seat0&&!(r.tail&&h==='red'))r.to=clamp(uOf(b.x,b.z)-(c*seat0[0]+n*seat0[2]),-1,1)}
      const o=shape(r,h,spare);if(o)put(b,o)
    }else if(w&&w.cats[h]){pulled(w,h,spare);put(b,spare)}
  }

  // ---- What the others say
  function hear(h,kind,...v){
    const b=body(h);if(h===me()||!b)return;
    const r=run.ride;
    if(kind===1){
      // Two have pressed in the same moment: the first in the row is the pilot, the other one gets on.
      if(r&&(r.phase!=='call'||r.n===v[1]&&r.pilot===h))return;
      if(r){if(heroes.indexOf(h)<heroes.indexOf(r.pilot)){r.pilot=h;r.n=v[1]}hearOn(h,0);return}
      if(run.tow)unhitch();begin(h,v[0],v[1]);hearOn(h,0)
    }else if(kind===2){const who=heroes[v[0]];if(who)hearOn(who,v[1])}
    else if(kind===3){
      const vehicle=v[0]%10,n=floor(v[0]/10),crew=crewOf(v[1]),card=v[2]%10,turn0=v[2]>=10?1:-1;
      if(r&&r.phase!=='call'&&r.n===n){
        // Only a reminder. Whoever has come off here is set on again by nobody.
        if(boss(r)!==me()&&r.phase==='ride'){const d=v[3]-(r.t-.15);if(abs(d)>.9)r.t+=d*.5}
        // But whoever has got off, and that word was lost, gets off with the next one.
        if(!v[6]&&r.phase==='ride'&&r.t>r.wait+.8)for(const q of heroes)if(r.acts[q]&&crew.indexOf(q)<0&&!mine(body(q)))drop(q,false);
        if(run.ride===r)amiss(crew,v);return
      }
      if(r&&r.phase!=='call')return;
      if(v[6]>0&&v[3]>F.PUSH+9)return;
      if(!r){if(run.tow)unhitch();begin(h,vehicle,n)}amiss(crew,v);
      run.ride.n=n;run.ride.pilot=h;const mineToo=crew.filter(q=>{const a=body(q);return a&&(!mine(a)||run.ride.acts[q])});
      if(mineToo.length)start(mineToo,card,turn0,v[6]>0?PUSH+F.endsAt(card)-v[5]-.05:v[3],v[5]);else{stopRide()}
      if(run.ride)run.ride.u=v[4];last=card
    }else if(kind===4){for(const q of crewOf(v[0]))if(r&&r.acts[q]&&!mine(body(q)))drop(q,false)}
    else if(kind===5)jump(h,r&&r.phase==='ride'?max(v[0],r.t-r.wait+r.skip):undefined);
    else if(kind===6){const who=heroes[v[0]];if(v[1]===2){if(run.tow&&!mine(body(run.tow.by)))unhitch();return}if(!who||r)return;if(run.tow&&run.tow.by===who){run.tow.dumb=0;return}
      // Two have taken the rope at the same moment: the first in the row keeps it, the other one hears so.
      if(run.tow&&mine(body(run.tow.by))&&heroes.indexOf(run.tow.by)<v[0])return;if(run.tow){if(mine(body(run.tow.by))&&my.on==='up'&&run.tow.by===me())my.on='';unhitch()}const a=body(who);if(!a)return;const t=things[BIG];if(gap(a,placeOf(t))>8){t.s=sOf(a.x,a.z)+1.2;t.u=uOf(a.x,a.z)}hitch(who,!!v[1])}
    else if(kind===7){const who=heroes[v[0]],w=run.tow,a=who&&body(who);if(!w||!a||mine(a))return;if(v[1]){if(w.cats[who])w.cats[who].dumb=0;else w.cats[who]={t:0,s:sOf(a.x,a.z),u:uOf(a.x,a.z),h:turn(down,a.heading)}}else if(w.cats[who]){delete w.cats[who];bare(a)}}
  }
  // He believes that one of mine sits there, and he does not: said again with the next step, see tick().
  function amiss(crew,v){if(!v[6]&&v[3]>PUSH+.8&&v[3]<PUSH+F.endsAt(v[2]%10)-1.5)for(const q of crew)if(mine(body(q))&&!run.ride.acts[q])my.owed|=1<<heroes.indexOf(q)}
  function hearOn(h,hopping){
    const r=run.ride,b=body(h);if(!r||r.phase!=='call'||!b||mine(b))return;
    const a=r.acts[h]||(r.acts[h]={stage:'run',t:0});if(hopping&&a.stage==='run')hop(h,b)
  }
  // Whoever comes in the middle of it sees it as well.
  function greet(){if(run.ride&&run.ride.phase!=='call'&&boss(run.ride)===me())say()}

  // ---- The lens: from the front while they wiggle, low behind them on the way, in front of the
  // heap when they come, and beside whoever has the joke.
  const eye={P:[0,0,0],T:[0,0,0],p:[0,0,0],v:[0,0,0],cut:'',id:'',yaw:null,rate:0,wide:1,fresh:true},W=[0,0,0,0,0,0,''];
  const view=(s,u,y,ts,tu,ty,cut)=>{W[0]=s;W[1]=u;W[2]=y;W[3]=ts;W[4]=tu;W[5]=ty;W[6]=cut;return W};
  function framed(){
    const r=run.ride;
    if(r&&r.acts[me()]&&my.on==='ride'){
      const q=thingOf(r,me()==='red'&&r.tail?'':me()),t=r.t-r.wait;
      if(r.phase==='call'){
        // Whoever still runs to his place shall not run through the picture: till then it stays as it was.
        if(!r.front&&(r.acts[me()].stage==='run'&&r.acts[me()].t<1.2||heroes.some(h=>comes(r,h)&&inWay(body(h),q))))return eye.id&&eye.cut==='tow'?view(q.s-.55,q.u-3.75,1.2,q.s,q.u,.58,'tow'):null;
        r.front=true;return view(q.s+2.55,q.u-1.15,1.08,q.s-.12,q.u-.02,.60,'front')
      }
      if(r.phase==='ride'){
        if(r.v===BELLY)return t<.25?view(q.s-2.9,q.u+.5,1.05,q.s+.6,q.u,.35,'low'):t<r.end-1.25?view(q.s-2.6,q.u*.6+.35,.95,q.s+1.2,q.u*.85,.35,'low'):view(.7,-2.85,.92,max(q.s,-6)*.9,q.u*.8,.32,'meet');
        if(t<.12)return view(q.s+2.35-.32*r.t,q.u-.98-.12*r.t,.96,q.s-.16,q.u-.02,.58,'front');
        if(t<r.end-1.30)return view(q.s-3.35-(r.tail?1.2:0)-(now.calm?.8:0),q.u*.55+(r.tail?.9:.25),1.62+(r.tail?.25:0),q.s+1.1,q.u*.9,.50,'low');
        return view(1.5,-2.75,1.22,max(q.s,-7)*.86,q.u*.8,.55,'meet')
      }
      const e=r.e,c=cards[r.card];return closing(r,e,c,q)
    }
    const w=run.tow;
    if(w&&my.on==='up'&&w.auto){
      const t=things[BIG],b=body(w.by),s=sOf(b.x,b.z),u=uOf(b.x,b.z),m=(s+t.s)/2-(now.aspect<=1?.42:0),n=(u+t.u)/2;return view(m-.55,n-3.75,1.2,m-.1,n,.60,'tow')
    }
    return null
  }
  // Is he on his way to it, or just about to go?
  const comes=(r,h)=>{const a=r.acts[h],b=body(h);return !!b&&there(h)&&(a?a.stage==='run':r.t<1.7&&h!==me()&&mine(b))};
  const inWay=(b,q)=>{if(!b)return false;const s=sOf(b.x,b.z)-q.s,u=uOf(b.x,b.z)-q.u;return s>.35&&s<11&&u>-6&&u<1.2};
  function closing(r,e,c,q){
    if(c==='heads')return e<.75?view(2.9,-2.0,1.25,-.3,0,.6,'meet'):e<F.popTime(r.crew.length-1)+.80?view(3.0,-.85,1.12,.05,.12,.78,'meet'):view(4.35,-.95,1.08,1.6,.10,.48,'meet');
    if(c==='solo'){const k=go(e,.25,1.7);return view(4.6+1.0*k,-1.5-.5*k,1.38+.80*k,mix(-.6,2.5,k),mix(0,.05,k)+(now.aspect<=1?.42*go(e,2.4,3.2):0),mix(.6,.42,k),'meet')}
    if(c==='pile')return e<1.9?view(4.75,-1.2,1.05,mix(-.6,1.7,go(e,0,.8)),0,.75+.55*bump(e,.35,1.75),'meet'):winter?view(4.55,-.95,1.02,2.0,.02,.56,'meet'):view(4.75,-.8,.72,2.0,.02,.62,'meet');
    if(c==='spin')return e<2.75?view(-1.75,-3.55,1.25,mix(q.s,-2.6,.35),q.u*.6,.52,'side'):view(-1.95,-4.95,1.12,-2.7,-1.2,.44,'side');
    if(c==='alone'){const a=go(e,.40,1.10),b=go(e,1.42,2.05),d=go(e,2.35,3.15);
      // And nearer, for the face in the middle of the ring.
      return view(mix(mix(1.5,.45,b),-.80,d),mix(mix(-2.75,-3.0,b),-2.45,d),mix(mix(1.22,1.30,b),1.42,d),mix(mix(mix(-3.6,.35,a),-2.45,b),-2.62,d),mix(mix(0,.72,b),.55,d),mix(mix(mix(.5,1.15,a),.58,b),.40,d),'meet')}
    return e<2.95?view(1.05,-2.70,1.0,-1.6,-1.02,.50,'meet'):view(-.55,-4.45,1.15,-2.15,-1.35,.45,'meet')
  }
  function shoot(dt){
    const w=framed(),r=run.ride;if(!w){lens=null;eye.id='';return}
    if(!eye.id){
      // It starts where the lens is just now, so that nothing jumps.
      const c=walk.lens,b=lead();eye.yaw=null;eye.fresh=true;eye.id='sled'+(++film);eye.cut=w[6];// To the front it is a clean cut: on the way round the lens would go through somebody.
      const soft=c&&w[6]!=='tow'&&w[6]!=='front'&&hypot(c.x-b.x,c.z-b.z)<8&&hypot(c.x-b.x,c.z-b.z)>.6;
      const A=soft?[sOf(c.x,c.z),uOf(c.x,c.z),max(.4,c.y-heightAt(b.x,b.z)),sOf(b.x,b.z),uOf(b.x,b.z),.5]:w;for(let i=0;i<3;i++){eye.P[i]=A[i];eye.T[i]=A[i+3];eye.p[i]=eye.v[i]=0}
      lens={id:eye.id,x:0,z:0,yaw:0,far:3,y:1,high:1,free:false,own:true,melt:true}
    }else if(eye.cut!==w[6]){eye.cut=w[6];eye.fresh=true;lens.id=eye.id='sled'+(++film);eye.yaw=null;for(let i=0;i<3;i++){eye.P[i]=w[i];eye.T[i]=w[i+3];eye.p[i]=eye.v[i]=0}}
    // On the way both run along with the ring, only sideways and up they are lazy.
    const ride=r&&r.phase==='ride'&&w[6]==='low',k=ride?5.5:3.4;
    // Whoever is followed on foot shall not run out of the picture: the lens knows how fast he goes.
    const goes=w[6]==='tow'&&eye.was===w[6]?clamp((w[0]-eye.at)/dt,-5,5):0;eye.was=w[6];eye.at=w[0];eye.go=(eye.go||0)+(goes-(eye.go||0))*(1-exp(-dt*6));
    spring(eye.P,eye.p,w,0,k,dt,eye.go);spring(eye.T,eye.v,w,3,ride?8:5,dt,eye.go);
    let v=eye.go;if(ride){v=F.speedAt(max(0,r.t-r.wait+r.skip));eye.P[0]=w[0];eye.T[0]=w[3];eye.p[0]=eye.v[0]=v}
    const a=place(eye.P[0],eye.P[1],spot),ax=a.x,az=a.z,c=place(eye.T[0],eye.T[1],spot);let tx=c.x,tz=c.z;const dx=ax-tx,dz=az-tz,l=hypot(dx,dz)||1,yaw=atan2(-dx,dz);
    if(eye.yaw===null){eye.yaw=yaw;eye.rate=0}const rate=turn(eye.yaw,yaw)/dt;eye.rate+=(clamp(rate,-4,4)-eye.rate)*(1-exp(-dt*12));eye.yaw=yaw;
    // The stage follows its point a little late, so it is told where that will be.
    const ahead=v/9.5;place(eye.T[0]+ahead,eye.T[1],spot);tx=spot.x;tz=spot.z;const tall=now.aspect<=1;
    // On a phone held upright the last pictures need more room, or somebody stands half outside.
    // Not where Lili goes on alone: behind that lens stands the signpost.
    const wide=!tall?1:r&&r.phase==='end'&&cards[r.card]!=='solo'?1.66:w[6]==='tow'?1.72:1.34;eye.wide=eye.fresh?wide:eye.wide+(wide-eye.wide)*(1-exp(-dt*2.2));eye.fresh=false;
    lens.x=tx+dx/l*.9;lens.z=tz+dz/l*.9;lens.yaw=yaw+eye.rate*.3;lens.far=max(.7,l-.9)/(tall?1.38:1)*eye.wide;lens.y=eye.T[2];lens.high=eye.P[2]+(tall?.18:0)+(ride&&!now.calm?.022*sin(time*31)*min(1,v/5):0)
  }
  function spring(p,v,w,o,k,dt,vs=0){for(let i=0;i<3;i++){const f=(w[i+o]-p[i])*k*k-2*k*(v[i]-(i?0:vs));v[i]+=f*dt;p[i]+=v[i]*dt}}

  // ---- What the button says
  const icon=winter?'sled':'sled-box',first={id:'sled-go',label:'Поехали!',icon,at:{x:0,z:0},range:5.2,bias:-4.2,hop:0,tap:()=>call(BIG)};
  const more={id:'sled-up',label:'Ещё!',icon:'sled-up',at:{x:0,z:0},range:3.4,bias:-2.4,tap:again},slip={id:'sled-belly',label:'На пузе!',icon:'sled-belly',at:dog,range:1,bias:-1.4,tap:plop};
  const little={id:'sled-small',label:'Поехали!',icon,at:{x:0,z:0},range:4.4,bias:-3,hop:0,tap:()=>call(SMALL)},mid={id:'',label:'',icon,at:lead(),hop:0,tap:press};
  function offers(a){
    const r=run.ride,out=none;if(!ready())return out;first.bias=-4.2;
    if(r){if(r.phase==='call'&&r.v===BIG&&!r.acts[me()]){Object.assign(first.at,placeOf(things[BIG]));first.hop=3;first.bias=-8;return [first]}return bellyOffer()}
    if(things[BIG].where==='tow'){const t=things[BIG],p=placeOf(t);if(t.s<rest[BIG][0]+4&&gap(a,p)<4){Object.assign(first.at,p);first.hop=2;return [first]}return out}
    if(atTop(BIG)){top(BIG,first.at);if(gap(a,first.at)<first.range){first.hop=now.done?0:1;return [first]}return bellyOffer()}
    Object.assign(more.at,placeOf(things[BIG]));if(gap(a,more.at)<more.range&&!offHill(a))return [more];
    // The big one is still down there. Whoever stands at the top takes the small one.
    if(atTop(SMALL)&&gap(a,top(SMALL,little.at))<4.4)return [little];
    return bellyOffer()
  }
  // Lili needs no ring: on the run, looking down.
  const onRun=()=>{const s=sOf(dog.x,dog.z);return walk.who==='dog'&&s>rest[BIG][0]+1.2&&s<-8&&abs(uOf(dog.x,dog.z))<1.5&&cos(dog.heading-down)>.35};
  function bellyOffer(){if(onRun()&&!run.ride){slip.at=dog;return [slip]}return none}
  function plop(){
    if(!ready()||run.ride||!onRun())return false;
    if(walk.busy())walk.stop();const s=sOf(dog.x,dog.z);begin('dog',BELLY,++serial%90);const r=run.ride;r.acts.dog={stage:'on',t:9};r.u=clamp(uOf(dog.x,dog.z),-1,1);my.on='ride';my.t=0;r.skip=F.when(s+.35);seat();
    const card=draw(['dog']);last=card;start(['dog'],card,random()<.5?-1:1,0,r.skip);say();if(keep){keep.add('sled',0);keep.add('sled',7)}emit('plop',{x:dog.x,z:dog.z});return true
  }
  function press(){
    const r=run.ride;
    if(my.on==='after')return again();if(my.on==='up'){if(run.tow){run.tow.hurry=1;emit('hurry',{x:lead().x,z:lead().z})}return true}
    if(!r)return false;
    if(r.phase==='call'){r.settled=max(r.settled,.1);if(chief(r)===me()&&r.acts[me()]&&r.acts[me()].stage==='on')r.t=max(r.t,patience+.01);emit('eager',{x:lead().x,z:lead().z,who:me()});return true}
    if(r.phase==='ride'){if(jump(me()))tell(5,r.hops[r.hops.length-1].t);emit('eager',{x:lead().x,z:lead().z,who:me()});return true}
    my.want=true;emit('eager',{x:lead().x,z:lead().z,who:me()});return true
  }
  function prompt(){
    if(!my.on)return null;const r=run.ride;mid.at=lead();
    if(my.on==='after'||my.on==='up'||r&&r.phase==='end'){mid.id='sled-more';mid.label='Ещё!';mid.icon='sled-up';mid.hop=my.on==='up'?0:1;return mid}
    const go2=r&&r.phase==='ride'&&r.t>r.wait;mid.id=go2?'sled-hop':'sled-go';mid.label=go2?'Прыг!':'Поехали!';mid.icon=go2?'sled-hop':r&&r.v===BELLY?'sled-belly':icon;mid.hop=go2?1:2;return mid
  }
  // The place that nobody should miss: once for everybody, later one wish of many.
  const dream={id:'sled',icon:'sled-hill',at:top(BIG,{x:0,z:0}),rank:1,say:''};
  const words={girl:winter?'Бежим на горку! Там ватрушка!':'Бежим на горку! Там картонка!',dog:'Лили хочет на горку!',cat:'Винтер хочет на горку!',red:'Рыжик хочет на горку!'};
  // On the way nobody has another wish: the bubble stays empty.
  function wish(){dream.quiet=!!my.on;dream.rank=my.on?0:now.done?2:1;dream.say=words[me()];return dream}
  // A finger on the ring, from wherever one sees it.
  const touch=[{x:0,y:.3,z:0,r:56,tap(){if(things[BIG].where==='low')again();else walk.send(at(rest[BIG][0]-.9,1.3),()=>call(BIG))}}];
  function touchable(){if(!ready()||things[BIG].where==='ride')return none;Object.assign(touch[0],placeOf(things[BIG]));return gap(lead(),touch[0])<16?touch:none}
  function tap(p){
    if(!my.on)return false;const r=run.ride;
    if(my.on==='after'){if(p&&gap(p,placeOf(things[BIG]))<1.6){again();return true}my.on='';return false}
    if(my.on==='up'){if(p&&gap(p,lead())<3.5){press();return true}return false}
    press();return true
  }
  // Whatever was going on is over: down on the ground, no trace left.
  function release(){
    if(my.on==='ride'&&run.ride){const r=run.ride;for(const h of heroes)if(r.acts[h]&&(h===me()||mine(body(h))))drop(h)}
    if(run.tow&&(my.on==='up'||mine(body(run.tow.by)))){tell(6,heroes.indexOf(run.tow.by),2);unhitch()}
    hooked=time;my.on='';my.want=false;lens=null;eye.id='';for(const h of heroes){const b=body(h);if(b&&!riding(h)&&!(run.tow&&(run.tow.cats[h]||run.tow.by===h)))bare(b)}
  }
  const has=b=>{
    const r=run.ride,w=run.tow;
    if(b===lead()&&my.on&&my.on!=='after')return true;
    for(const h of heroes)if(body(h)===b){
      if(r&&r.acts[h])return true;
      if(w&&(w.cats[h]||h===w.by&&w.auto||(h==='dog'||h==='girl')&&ahead(h)))return true;
      if(r&&r.phase!=='call'&&b!==lead()&&mine(b)&&there(h)&&b.x>=17&&gap(b,heap)<34&&!walk.due(b)&&!b.perch&&!taken(b))return true
    }
    return false
  };
  const foot=at(-2.5,2.75),heaps=[{x:heap.x,z:heap.z,r:1.42}],own=[{x:0,z:0,r:.86},{x:0,z:0,r:.6}];
  function lumps(){heaps.length=1;things.forEach((t,i)=>{if(t.where!=='top'&&t.where!=='low')return;place(t.s,t.u,own[i]);
    // Leaning on the heap it is a part of it: between the two nobody shall get stuck.
    if(gap(own[i],heap)>heaps[0].r+own[i].r+.45)heaps.push(own[i])});return heaps}
  return Object.assign(game,{body,cards,offers,prompt,wish,has,tick,tap,hear,greet,gone:h=>drop(h,false),release,fit,lumps,call,again,plop,press,draw,my,jumpNow:jump,force(c){forced=c},
    busy:()=>!!my.on,jump(){if(my.on){press();return true}if(onRun()&&dog.pace>.8)return plop();return false},things:touchable,view:()=>lens,loose:()=>!!run.ride&&(inRide('girl')||inRide('dog'))||!!run.tow&&!!run.tow.auto,
    still:()=>!!my.on,
    nameless:b=>heroes.some(h=>riding(h)&&body(h)===b),post:b=>heroes.some(h=>body(h)===b&&(riding(h)||!!run.tow&&(run.tow.by===h||!!run.tow.cats[h])))&&(run.ride||gap(b,heap)<4)?foot:null,
    // Where the ring is just now, for the spray. And for a lens of the tests.
    eyeNow(){const t=thingOf(run.ride||{v:0},'');place(t.s,t.u,here);here.y=t.y;return here},
    eyeAt(){const p=game.eyeNow();return {x:p.x,z:p.z,y:heightAt(p.x,p.z)+p.y,h:down}}})
}
