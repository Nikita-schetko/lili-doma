import {clamp,turn} from '../../navigation.js';
import {floorY} from '../layout.js';
import {makeTwirl} from '../../twirl.js';
import {amateur} from '../../pro.js';
import * as F from './spin-films.js';
import {pose as freshPose} from './swing-films.js';
import {makeStand,heroes,gap} from './spin-kit.js';
import * as R from './spin-ride.js';

// The little carousel. Four chairs, four handrails. A finger that draws circles anywhere on the picture turns it, the way it
// is drawn, the quicker the faster; whoever stands outside runs along at a rail and draws as well. First it is a joy, then
// everything blurs: every full turn hangs a star on the string over the heads, and all the while the hands slip, legs in the
// air like flags, a hand comes off. Brake in time, and when it is slow the stars rain into the pocket; hold on too long, and
// off they fly, one after the other, and the stars are scattered over the ground. Speed, hold and stars: spin-ride.js.
//
// Whoever has turned enough walks in waves for a while and bumps into his friends. Every screen turns the disc by itself.
// What a finger has drawn is told, and once in a while how fast it is and who sits where; the owner of a body says when he
// flies off and where to. Places are in spin-films.js, polygons and sounds in spin-parts.js. No page and no three in here.
const {PI,sin,cos,abs,min,max,hypot,exp,atan2,floor}=Math;
const {hub,pace}=F,none=[];
export const spinMedals=[{id:'spin-space',name:'Космонавт',hint:'Собери на карусели десять звёзд и затормози, пока все не разлетелись.',icon:'spin-space'}];
// So many saved stars in one ride are the medal. How far away a friend may be and still come along.
export const enough=10;const call=13;
// Claws hold better than paws.
const firm={girl:1,dog:.94,cat:1.12,red:1.05};

export function makeSpin(given){
  const {walk,nav,taken=()=>false,pro=amateur}=given,K=makeStand('spin',{walk,nav,season:given.season,emit:given.emit||(()=>{}),tell:given.tell||(()=>{}),taken}),{tell,emit,mine,me,body,lead,there,live,led,random,ground,bare,wear,put,heroOf}=K;
  // games.js makes a copy of what comes out of here, so everything that changes lives one step deeper.
  const disc=R.ride(),on={},air={},dizzy={},knocks={},jobs={};
  // `raw` what my finger has drawn since the last step, `sum` since the last word to the others. `idle`, `calm`, `astray`: the
  // seconds without any of my hands, without a new star, without anything like a circle. `taught`: the first full circle has been drawn, the hand on the picture goes.
  const my={on:'',t:0,tug:0,loose:true,stick:0,friend:0,hitAt:-9,raw:0,sum:0,sentAt:-9,finger:false,drawn:0,taught:false,idle:0,calm:0,pocket:0,record:false,medal:false,brake:false,brakeTill:-9,brakeAt:-9,knob:'foot',saved:0,again:false,fell:-99,over:false,lost:0,mark:0,downAt:-9,astray:0,way:null,stir:0,round:false};
  const twirl=makeTwirl();let time=0,said=0,film=0,lens=null;
  const pose=freshPose(),spare=freshPose();
  const winter=K.winter,played=h=>!!h&&live(h),crowd=()=>heroes.filter(h=>on[h]);
  const mid=h=>{const b=body(h);return {x:b.x,y:b.y+.6,z:b.z,who:h}};
  const at=(more)=>Object.assign({x:hub.x,y:.6,z:hub.z},more);
  const riders=()=>heroes.filter(h=>on[h]&&on[h].stage==='on');

  // ---- Up and down
  function place(h,rail){
    const b=body(h),w=atan2(-(b.z-hub.z),b.x-hub.x);let best=-1,least=9;
    for(let i=rail?4:0;i<(rail?8:4);i++){if(crowd().some(k=>k!==h&&on[k].i===i))continue;const d=abs(turn(F.angle(disc.a,i),w));if(d<least){least=d;best=i}}
    return best
  }
  // A free spot at the edge, on the side where he is already.
  function door(b,r=1.36){
    const w=atan2(-(b.z-hub.z),b.x-hub.x);
    for(const k of [0,.25,-.25,.5,-.5,.8,-.8,1.2,-1.2,1.7,-1.7,2.4,-2.4,PI])for(const e of [0,.18]){const p=F.spot(w+k,r+e);if(nav.valid(p.x,p.z,.25))return p}
    return {x:hub.x+1.5,z:hub.z+.6}
  }
  const ready=()=>K.ready()&&!my.on&&!air[me()]&&!knocks[me()];
  function begin(h,rail,stage='go'){on[h]={h,i:rail?4:0,rail,stage,t:0,grip:1,left:9,off:0,peel:0,legs:0,stop:0,saves:0,firm:firm[h]*(played(h)?1:.80+.24*random()),rate:0,kick:0,foot:0,miss:9,turns:0,from:null,to:null};delete dizzy[h];return on[h]}
  const fresh=more=>Object.assign(my,{t:0,tug:0,friend:0,raw:0,sum:0,idle:0,calm:0,pocket:0,record:false,medal:false,brake:false,brakeTill:-9,knob:'foot',again:false,fell:-99,over:false,lost:0,astray:0,way:null,stir:0,round:false},more);
  function come(rail){
    if(!ready())return false;if(walk.busy())walk.stop();if(walk.tom&&walk.tom.on&&walk.who==='cat')walk.tom.alight();
    begin(me(),rail);lead().goal=null;fresh({on:rail?'push':'ride',loose:my.stick<.2});
    tell(1,heroes.indexOf(me()),rail?4:0,0);emit('come',Object.assign(mid(me()),{rail}));return true
  }
  const sit=()=>come(false),push=()=>come(true);
  function hopOn(q,i,quiet){
    const b=body(q.h);q.i=i;q.t=0;q.from={x:b.x,y:max(0,b.y-floorY),z:b.z,h:b.heading};b.goal=null;q.stage=q.rail?'on':'hop';
    if(!quiet&&mine(b))tell(1,heroes.indexOf(q.h),i,1);emit(q.rail?'grab':'hop',mid(q.h))
  }
  function getOn(q,dt){
    const b=body(q.h);q.t+=dt;
    if(q.stage==='hop'){if(q.t>=F.HOP){q.stage='on';q.t=0;emit('sit',mid(q.h))}return}
    if(!mine(b)){if(q.t>9)leave(q.h,false);return}
    if(!q.to||q.t-(q.toAt||0)>1.2){q.to=door(b);q.toAt=q.t}
    // Nobody jumps onto a disc that flies past: one waits, and it slows down.
    if(walk.kit.go(b,q.to,3.2,dt,.16)&&gap(b,q.to)<.8||q.t>2.8&&gap(b,q.to)<1.4){
      walk.kit.rest(b,dt);walk.kit.face(b,hub,dt,8);
      if(abs(disc.w)<(q.rail?2.2:1.7)){const i=place(q.h,q.rail);if(i<0){leave(q.h,true);return}hopOn(q,i)}else{disc.brake=max(disc.brake,.6);q.t=min(q.t,4)}
    }else if(q.t>7)leave(q.h,true)
  }
  // He does not sit there any more, without a flight. `soft`: he only gets down.
  function leave(h,tellIt){
    const q=on[h];if(!q)return;const b=body(h),up=q.stage!=='go';delete on[h];
    if(up&&b){bare(b);if(mine(b))ground(b,door(b));giddy(h,q.turns)}
    if(tellIt&&b&&mine(b))tell(7,heroes.indexOf(h),min(99,q.turns));
    if(h===me()&&(my.on==='ride'||my.on==='push'))my.on='';if(h===me())my.brake=false;delete jobs[h]
  }
  // How far his head goes on turning.
  function giddy(h,turns){const k=clamp((turns-1.5)/4,0,1);if(k>.05)dizzy[h]={t:0,k:.4+.6*k,T:1.6+(F.WOOZY-1.6)*k,bonk:false,said:false}}

  // ---- The disc
  // All the fingers together. One alone turns it and turns it back; when there are more of them each helps the way it goes.
  function force(){
    let top=0,all=0,n=0;for(const h of heroes){const q=on[h];if(!q||q.stage!=='on'||abs(q.rate)<.2)continue;n++;all+=abs(q.rate);if(abs(q.rate)>abs(top))top=q.rate}
    return n<2?top:all*(disc.w>.1?disc.dir:top<0?-1:1)
  }
  function whirl(dt){
    const n=riders(),mad=n.some(played);
    R.pull(disc,force(),dt,!mad);disc.brake=max(0,disc.brake-dt*1.4);if(!n.length&&disc.w<.03)disc.w=0;
    if(!n.length&&!disc.w)disc.a+=(.05*sin(time*.41)+.03*sin(time*.17))*dt;
    if(disc.fix){const e=disc.fix*(1-exp(-dt*3));disc.a+=e;disc.fix-=e}
    disc.whirl+=(F.smooth((disc.w-pace.wild+1.1)/1.7)-disc.whirl)*(1-exp(-dt*4));
    const level=disc.w>pace.wild?2:disc.w>pace.joy?1:0;if(level>(disc.level||0)&&n.length)emit('level',Object.assign(mid(n[floor(random()*n.length)]),{n:level,all:n.length}));if(level!==disc.level&&(level>(disc.level||0)||disc.w<pace.wild-.5&&level<2))disc.level=level;
    const turned=floor(disc.a/(PI*2));if(turned!==disc.round){disc.round=turned;if(disc.w>.4)emit('round',at({w:disc.w}))}
  }
  const to=(a,b,dt,k)=>a+(b-a)*(1-exp(-dt*k));
  function hang(q,dt){
    const h=q.h,b=body(h),v=disc.w,wild=v>pace.wild;q.t+=dt;q.miss+=dt;q.kick*=exp(-dt*4);q.turns+=v*dt/(PI*2);
    if(h!==me())q.rate*=exp(-dt/.45);
    if(!wild||q.t>.6)R.hold(q,v,dt);
    // What one sees of it: the legs go up, then finger after finger, and a good second before the end one hand flies off.
    q.legs=to(q.legs,F.smooth((.93-q.grip)/.50),dt,8);q.peel=to(q.peel,wild?F.smooth((3.3-q.left)/1.5):0,dt,7);q.off=to(q.off,wild?F.smooth((1.9-q.left)/.55):0,dt,9);q.stop=to(q.stop,disc.brake>0?1:0,dt,10);
    const k=floor(q.peel*4.2);if(k>(q.fingers||0))emit('finger',Object.assign(mid(h),{n:k,own:h===me()}));q.fingers=k;
    if(q.off>.3&&!q.warned){q.warned=true;emit('slip',Object.assign(mid(h),{own:h===me()}))}if(q.off<.05)q.warned=false;
    // My last hand has gone, and those whom nobody plays follow me through the air.
    if(q.doom&&(q.doom-=dt)<=0)q.grip=0;
    if(q.grip<=0&&mine(b))launch(h,F.THROWN)
  }
  // A foot against the ground: somebody who does not know the circles yet gets it going all the same.
  function shove(h,k=1){
    const p=on[h];if(!p||p.stage!=='on')return;R.kick(disc,k);p.kick=1;p.foot=1-p.foot;emit('push',Object.assign(mid(h),{w:disc.w,q:k,own:h===me()}))
  }
  function press(){
    const q=on[me()];if(!q||q.stage!=='on')return true;if(time-my.hitAt<.32)return true;my.hitAt=time;my.idle=0;
    shove(me());tell(4,heroes.indexOf(me()),0,1);return true
  }
  // ---- My finger. Clockwise on the screen is clockwise seen from above, and there `a` gets smaller.
  function finger(phase,q){
    if(phase===0){if(my.on!=='ride'&&my.on!=='push')return false;twirl.down(q.x,q.y);my.drawn=my.mark=0;my.downAt=time;return my.finger=true}
    // A swipe is no circle, but it is not nothing: it gives a kick, as a short tap does.
    if(!my.finger)return false;if(phase===2){my.finger=false;twirl.up();if(q.travel>=40&&abs(my.drawn)<1.6)press();return false}
    turned(twirl.move(q.x,q.y));return true
  }
  function turned(d){
    const p=on[me()];if(!d||!p||p.stage!=='on')return;my.raw-=d;my.drawn+=d;my.idle=0;if(abs(my.drawn)>5.6)my.taught=true;
    if(abs(my.drawn-my.mark)>2.4){my.mark=my.drawn;my.astray=0}
  }
  // A thumb that goes round on the stick means the same circles, and not that he wants to get off: true.
  function stirred(dt,input){
    const a=input&&my.stick>.5?atan2(input.z,input.x):null,d=a===null||my.way===null?0:turn(my.way,a);my.way=a;
    my.stir=my.stir*exp(-dt/.25)+(abs(d)<2.2?d:0)/.25;if(a===null)my.stir=0;const round=abs(my.stir)>1.6;if(round&&!my.finger){if(!my.round)my.drawn=my.mark=0;turned(d)}return my.round=round
  }
  function draw(dt){
    const q=on[me()];if(!q||q.stage!=='on'){my.raw=0;return}
    q.rate=q.rate*exp(-dt/.22)+my.raw/.22;my.sum+=my.raw;my.raw=0;
    if(abs(my.sum)>.3&&time-my.sentAt>.34){my.sentAt=time;tell(4,heroes.indexOf(me()),my.sum,0);my.sum=0}
    my.astray=my.brake||disc.w>2?0:my.astray+dt;if(my.brake||time<my.brakeTill){my.idle=0;drag(.25)}
  }
  // Feet on the ground. The others hear it twice a second as long as it lasts.
  function drag(k){
    if(disc.brake<=0)emit('brake',Object.assign(mid(me()),{w:disc.w}));disc.brake=max(disc.brake,k);
    if(time-my.brakeAt>.5){my.brakeAt=time;tell(5,heroes.indexOf(me()))}
  }

  // ---- Off!
  function launch(h,kind,n=-1){
    const q=on[h],b=body(h);if(!q||q.stage!=='on'||!b)return false;
    const w=F.angle(disc.a,q.i),r=q.i>3?hub.rail+.4:hub.chair+.35,p=F.spot(w,r),v=disc.w;
    if(kind===F.THROWN&&n<0)n=random()<.55?1:2;if(kind!==F.THROWN)n=0;
    // Outwards and a little on with the turn.
    const far=kind===F.STEP?.85:kind===F.JUMP?1.15+.34*v:1.55+.7*random(),to=K.clearing(h,p,PI/2+w+(kind===F.STEP?0:.5*disc.dir),far,kind===F.THROWN?F.slide[n]:0,a=>!!on[a],(x,z)=>hypot(x-hub.x,z-hub.z)>1.4);
    if(!to){leave(h,true);return true}const x1=to.x,z1=to.z;
    if(mine(b))tell(3,heroes.indexOf(h),kind+10*n,x1,z1,p.x,p.z,q.turns);
    fly(h,kind,n,p,x1,z1,q.turns);return true
  }
  function fly(h,kind,n,p,x1,z1,turns){
    const b=body(h),f=air[h]=F.flight(h,kind,n,p,x1,z1,kind===F.STEP?.2:.35);f.round=turns>2?1:0;f.turns=turns;delete on[h];delete jobs[h];delete dizzy[h];
    if(h===me()){my.on='fly';my.t=0;my.n=n;my.kind=kind;my.brake=my.over=false;if(kind===F.THROWN){my.fell=time;my.lost=disc.n;let k=0;for(const o of riders())if(!played(o)&&mine(body(o)))on[o].doom=.22+.26*k++}}
    emit('off',{who:h,x:p.x,y:.7,z:p.z,kind,left:riders().length})
  }
  function soar(dt){
    for(const h of heroes){
      const f=air[h];if(!f)continue;const b=body(h),was=f.t;f.t+=dt;
      if(!b||!there(h)||!mine(b)&&!live(h)&&f.t>4){delete air[h];if(b)bare(b);continue}
      for(const [t,cue] of f.score)if(was<t&&f.t>=t){K.fresh(spare);F.flying(f,spare,winter);emit('film',{cue,who:h,x:spare.x,y:spare.y,z:spare.z,kind:f.kind})}
      if(h===me()&&!my.over&&f.t>f.T+(f.kind===F.THROWN?.85:.35)){my.over=true;if(my.pocket||f.kind===F.THROWN)emit('sum',Object.assign(mid(h),{n:my.pocket,record:my.record,lost:my.lost,fell:f.kind===F.THROWN}))}
      if(f.t>=f.end){
        K.fresh(spare);F.flying(f,spare,winter);const p={x:spare.x,z:spare.z};delete air[h];bare(b);if(mine(b))ground(b,p);giddy(h,f.turns);
        if(h===me()&&my.on==='fly'){my.on='';if(my.again)come(false)}
      }
    }
  }

  // ---- The yard goes on turning
  function stagger(dt){
    for(const h of heroes){
      const z=dizzy[h];if(!z)continue;const b=body(h);z.t+=dt;
      if(!b||!there(h)||z.t>=z.T||on[h]||air[h]||taken(b)||b.perch){delete dizzy[h];if(b)bare(b);continue}
      if(!z.said){z.said=true;emit('woozy',mid(h))}
      if(!mine(b))continue;
      // In waves: his own feet carry him to the side, first left, then right.
      const k=F.sway(z),s=cos(z.t*3.6)*(b.pace>.3?1.25:.45)*k*dt,x=b.x+cos(b.heading)*s,q=b.z-sin(b.heading)*s;
      if(nav.valid(x,q,.24)){b.x=x;b.z=q}
      if(z.bonk||z.t<.3)continue;
      for(const o of heroes){
        const c=body(o);if(o===h||!c||!there(o)||on[o]||air[o]||knocks[o]||c.perch||gap(b,c)>.46||taken(c))continue;
        z.bonk=true;bonk(h,o);tell(6,heroes.indexOf(h),heroes.indexOf(o));break
      }
    }
    for(const h of heroes){
      const k=knocks[h];if(!k)continue;const b=body(h);k.t+=dt;
      if(!b||!there(h)||k.t>=F.KNOCK){delete knocks[h];if(b){K.fresh(spare);k.t=F.KNOCK;F.bonked(k,spare);bare(b);if(mine(b))ground(b,spare)}}
    }
  }
  function bonk(h,o){
    const a=body(h),b=body(o);if(!a||!b)return;const dir=atan2(b.x-a.x,b.z-a.z);
    for(const [k,c,w] of [[h,a,dir+PI],[o,b,dir]]){
      let far=.42;while(far>.05&&!nav.valid(c.x+sin(w)*far,c.z+cos(w)*far,.24))far-=.1;delete dizzy[k];
      knocks[k]={h:k,t:0,dir:w,x0:c.x,z0:c.z,far:max(0,far),h0:c.heading};if(mine(c))c.goal=null
    }
    emit('bonk',{x:(a.x+b.x)/2,y:.6,z:(a.z+b.z)/2,who:h,me:h===me()||o===me()})
  }

  // ---- The friends whom nobody plays: one runs at a rail and gives it a shove now and then, the others sit down. Wild is
  // only what my circles make it. Whoever has flown off looks on and comes back when it is slow.
  const handy=['cat','dog','girl','red'];
  function friends(dt){
    const mineOn=my.on==='ride'||my.on==='push';
    if(!mineOn){for(const h of Object.keys(jobs))endJob(h);return}
    const list=handy.filter(h=>h!==me()&&body(h)&&mine(body(h))&&!live(h)&&!air[h]&&!knocks[h]&&!dizzy[h]&&(jobs[h]?there(h)&&!taken(body(h)):led(h)&&gap(body(h),hub)<call));
    for(const h of Object.keys(jobs))if(list.indexOf(h)<0)endJob(h);
    const slow=disc.w<1.5;let pushing=crowd().some(h=>on[h].i>3||on[h].rail);
    list.forEach((h,k)=>{
      let j=jobs[h];if(!j)j=jobs[h]={kind:'watch',t:0,next:.3+.5*k,at:0,there:false};j.t+=dt;
      const q=on[h];
      if(!q){
        // The first ride has a helper, unless somebody who is played stands by: the rail is his. Later it is me who has to do it.
        if(slow&&(j.next-=dt)<0){
          const rail=my.on==='ride'&&!pushing&&!my.friend&&!heroes.some(o=>o!==me()&&played(o)&&!on[o]&&there(o)&&gap(body(o),hub)<5);if(place(h,rail)<0)return;
          if(rail){pushing=true;my.friend=1}begin(h,rail);tell(1,heroes.indexOf(h),rail?4:0,0);j.next=4;return
        }
        looksOn(h,j,k,dt);return
      }
      if(q.stage!=='on')return;
      if(q.rail){
        j.at-=dt;if(j.at<0&&disc.w<1.35){j.at=1.6;shove(h,.7);tell(4,heroes.indexOf(h),0,1)}
      }else if(my.on==='push'&&(j.at-=dt)<0){j.at=6+4*random();if(disc.w>1.2)emit('cheer',mid(h))}
    })
  }
  function endJob(h){delete jobs[h];const b=body(h);if(b&&!on[h]&&!air[h]&&!knocks[h]&&!dizzy[h])bare(b)}
  function looksOn(h,j,k,dt){
    const b=body(h);// On the far side of the disc: his face is in the picture, and he does not stand before the lens.
    if(!j.spot||j.t-j.spotAt>9||eye.id&&abs(turn(j.yaw,eye.yaw))>.9){const w=(j.yaw=eye.yaw)+PI+[-.55,.55,1.15][k%3];j.spot=door({x:hub.x-2*sin(w),z:hub.z+2*cos(w)},2.05);j.spotAt=j.t}
    if(walk.kit.go(b,j.spot,2.6,dt,.25)){walk.kit.rest(b,dt);walk.kit.face(b,hub,dt,5);j.there=true;if(h==='girl'&&disc.w>pace.joy&&floor(j.t/4)!==floor((j.t-dt)/4)){b.cheer=1;emit('cheer',mid(h))}}else j.there=false
  }

  // Shall the drawn hand show how it goes? Until the first circle, and again when nobody has understood, also under a finger
  // that only scratches to and fro.
  const hint=()=>{const q=on[me()];return !!q&&q.stage==='on'&&disc.w<2&&(my.finger?my.astray>2&&time-my.downAt>2:!my.taught&&pro.best('spin')===null||my.astray>5)};

  // ---- How h looks at this moment. Nothing: he goes on his own feet.
  function shape(h,o){
    const q=on[h];if(!air[h]&&!knocks[h]&&(!q||q.stage==='go'))return null;
    K.fresh(o);if(air[h])return F.flying(air[h],o,winter);if(knocks[h])return F.bonked(knocks[h],o);
    F.seated(q,disc,o);
    if(q.stage==='hop'&&q.from)F.hop(q,o);return o
  }

  // ---- Every step
  function tick(dt,push2=0,input=null){
    if(!(dt>0))return;K.due();time+=dt;my.stick=push2;if(push2<.2)my.loose=true;disc.near=gap(lead(),hub);
    // I play somebody now who sits there already.
    if(!my.on&&mine(lead())){const q=on[me()];if(q){fresh({on:q.rail||q.i>3?'push':'ride',loose:push2<.2,friend:1});q.firm=firm[me()];delete jobs[me()]}else if(air[me()])my.on='fly'}
    if(my.on)my.t+=dt;
    draw(dt);whirl(dt);
    for(const h of crowd()){const q=on[h],b=body(h);if(!b||!there(h)||!mine(b)&&!live(h)&&!q.host||q.host&&!live(q.host)&&!mine(b)){leave(h,false);continue}
      // His own screen says every 1.3 s that he sits here. Long nothing: he has got off, and that word was lost.
      if(mine(b))q.dumb=0;else if((q.dumb=(q.dumb||0)+dt)>5.5&&q.stage==='on'){leave(h,false);continue}
      if(q.stage==='on')hang(q,dt);else getOn(q,dt)}
    settle();steer(dt,input);friends(dt);soar(dt);stagger(dt);sky(dt);
    // A round for everybody has begun, and he is in it.
    const round=given.rounds&&given.rounds.now();if(round&&round.key!=='end')for(const h of heroes)if(mine(body(h))&&round.in(h)){if(on[h])leave(h,true);if(dizzy[h]){delete dizzy[h];bare(body(h))}}
    for(const h of crowd())if(mine(body(h))&&h!==me()&&!jobs[h]&&!live(h)&&on[h].stage==='on'&&(!crowd().some(played)||taken(body(h)))){if(disc.w<1.3||taken(body(h)))leave(h,true)}
    for(const h of heroes){
      const b=body(h);if(!b)continue;const o=there(h)?shape(h,pose):null;
      if(o){if(mine(b))put(b,o);wear(b,o)}
      else if(dizzy[h]){K.fresh(pose);F.woozy(dizzy[h],pose,h);wear(b,pose)}
      else if(jobs[h]&&!on[h]&&jobs[h].there){K.fresh(pose);F.watching(b,h,disc,pose,time);wear(b,pose)}
      else bare(b)
    }
    const boss=crowd().find(h=>played(h));
    if(time-said>1.3&&crowd().some(h=>mine(body(h))&&on[h].stage==='on')&&crowd().indexOf(me())>=0){said=time;state(boss===me())}
    shoot(dt)
  }
  // Two on one place: the later one in the row moves on, he who owns him says so.
  function settle(){
    for(const h of crowd()){const q=on[h];if(q.stage==='go')continue;const o=crowd().find(k=>k!==h&&on[k].stage!=='go'&&on[k].i===q.i&&heroes.indexOf(k)<heroes.indexOf(h));if(o&&mine(body(h))){const i=place(h,q.i>3);if(i>=0){q.i=i;tell(1,heroes.indexOf(h),i,2)}else leave(h,true)}}
  }
  // The stick lets go: at a walk one gets off, faster one drags a foot first.
  function steer(dt,input){
    if(my.on!=='ride'&&my.on!=='push'){return}
    const q=on[me()];if(!q){my.on='';return}if(stirred(dt,input))my.tug=0;
    if(q.stage==='go'){my.tug=my.stick>.35?my.tug+dt:0;if(my.tug>(my.loose?.32:1.7)){leave(me(),true);emit('cancel',{})}return}
    my.tug=my.loose&&my.stick>.5||my.stick>.5&&my.tug>0?my.tug+dt:0;if(q.stage!=='on')return;
    if(my.tug>.38){if(q.i>3||disc.w<1.1){launch(me(),F.STEP);return}drag(.25)}
    // The button changes with the speed, but not under a finger.
    if(!my.brake)my.knob=disc.w>(my.knob==='brake'?1.25:2.2)?'brake':'foot';
    // Nobody does anything, or his head has gone round for a long time without a star: he gets down by himself.
    // Whoever waits for a friend may sit there twice as long.
    my.idle+=dt*(heroes.some(h=>h!==me()&&played(h)&&there(h)&&gap(body(h),hub)<5)?.5:1);my.calm+=dt;const others=riders().some(h=>h!==me()&&played(h)&&abs(on[h].rate)>.3);if(others||disc.w>pace.wild)my.idle=0;
    if(my.idle>R.bored||my.calm>R.calm(q.saves)&&disc.w<pace.wild&&!others){if(disc.w<1.1||q.i>3&&disc.w<2)launch(me(),F.STEP);else drag(.25)}
  }
  let heardN=0,heardAt=-9,savedAt=-9,waited=0;
  // The stars over the pole. Whoever is still on it when it is slow has them; when nobody is, they are scattered.
  function sky(dt){
    const list=riders().filter(played),q=on[me()],mineOn=!!q&&q.stage==='on';
    if(!list.length){if(disc.n)emit('lost',at({n:disc.n}));disc.n=disc.part=0;return}
    const k=R.count(disc,dt);if(k){my.calm=0;emit('star',at({n:disc.n,k}))}
    // Slow, and they are mine. The first one in the row says how many, so that nobody reads another number than his friend;
    // whoever has not heard it after half a second trusts his own eyes.
    const word=time-heardAt<2?heardN:0;
    if((disc.n||word)&&disc.w<R.slow){
      const first=crowd().find(played)===me();if(!first&&mineOn&&!word&&(waited+=dt)<.6)return;
      const n=first?disc.n:word||disc.n;disc.n=waited=0;heardAt=-9;savedAt=time;if(!n)return;if(first)tell(8,heroes.indexOf(me()),n);for(const h of riders())on[h].saves++;
      if(mineOn){my.pocket+=n;my.saved++;my.calm=0;if(pro.record('spin',my.pocket))my.record=true}
      emit('save',Object.assign(mid(mineOn?me():list[0]),{n,all:mineOn?my.pocket:n,own:mineOn,record:mineOn&&my.record}));
      if(mineOn&&my.pocket>=enough&&!my.medal){my.medal=true;emit('space',mid(me()));emit('medal',{id:'spin-space'})}
    }else waited=0
  }

  // ---- The heroes of the others: on the disc as it stands on this very screen
  function fit(b,h){if(mine(b))return;const o=shape(h,spare);if(o)put(b,o)}
  // Who of mine sits where, one digit for each hero, and the disc if I am the first in the row.
  function state(boss){let code=0;for(const h of heroes){const q=on[h];code=code*10+(q&&mine(body(h))&&q.stage==='on'?q.i+1:0)}tell(2,heroes.indexOf(me()),code,boss?1:0,((disc.a%(PI*2))+PI*2)%(PI*2),disc.dir*(disc.w+disc.boost),disc.n)}
  function heard(from,kind,...v){
    const h=heroes[v[0]],b=h&&body(h);if(!b)return;const theirs=!mine(b);
    if(kind===1){
      if(!theirs)return;const [,i,stage]=v;if(air[h]&&stage)delete air[h];
      const q=on[h]||begin(h,i>3);q.rail=i>3;q.host=from;q.dumb=0;if(stage===1&&q.stage==='go')hopOn(q,i,true);else if(stage===2){q.i=i;q.stage='on'}
    }else if(kind===2){
      let code=v[1];for(let k=heroes.length;k--;){
        const c=heroes[k],d=code%10;code=floor(code/10);const a=body(c),q=on[c];if(!a||mine(a))continue;
        if(d){if(air[c])continue;const n=q||begin(c,d>4);n.host=from;n.i=d-1;n.rail=d>4;if(n.stage==='go'||!q){n.stage='on';n.t=max(n.t,1)}}
        else if(q&&q.host===from&&q.stage==='on'&&(q.quiet=(q.quiet||0)+1)>1)leave(c,false);if(d&&on[c])on[c].quiet=on[c].dumb=0
      }
      if(v[2]){
        const w=abs(v[4]);if(w>.3||disc.w<.3)disc.dir=v[4]<0?-1:1;disc.fix=turn(disc.a%(PI*2),v[3]+v[4]*.22);disc.w=clamp(disc.w+(w-disc.w-disc.boost)*.7,0,pace.most);
        // One star more or less is only the way the word has come.
        if(v[5]>disc.n||v[5]<disc.n-1)disc.n=disc.w>R.slow?v[5]:disc.n
      }
    }else if(kind===3){
      if(!theirs)return;const p={x:v[4],z:v[5]};if(!on[h])begin(h,false,'on');fly(h,v[1]%10,floor(v[1]/10),p,v[2],v[3],v[6]||0)
    }else if(kind===4){if(!theirs)return;if(!on[h]||on[h].stage!=='on')return;if(v[2])shove(h,1);else on[h].rate=clamp(on[h].rate+v[1]/.45,-14,14)}
    else if(kind===5){if(disc.brake<=0&&on[h])emit('brake',Object.assign(mid(h),{w:disc.w}));disc.brake=max(disc.brake,.9)}
    else if(kind===6){const o=heroes[v[1]];if(theirs&&o&&body(o)&&!knocks[o]&&!on[o]&&!air[o])bonk(h,o)}
    else if(kind===8){if(theirs&&time-savedAt>2.5){heardN=v[1];heardAt=time}}
    else if(kind===7){if(!theirs)return;const q=on[h];if(q)q.turns=v[1];leave(h,false)}
  }
  function gone(h){leave(h,false);const b=body(h);for(const l of [air,dizzy,knocks])if(l[h]){delete l[h];bare(b);if(b&&mine(b))ground(b)}}
  function greet(){if(on[me()])state(crowd().find(played)===me());for(const h of crowd())if(mine(body(h))&&on[h].stage==='on')tell(1,heroes.indexOf(h),on[h].i,2)}

  // ---- The lens. It looks into my face when I sit down and then stands still, for a finger draws circles on this picture:
  // we go round in it. When nobody touches it and it rests, it comes round to my face again. Who flies off is met from the front.
  const eye={x:0,z:0,y:1,far:4,high:1.3,yaw:0,id:''};
  // Something tall between him and the lens, the swing or the bars: 1.
  function shut(x,z,yaw){
    for(let d=.5;d<4.7;d+=.2){const X=x-sin(yaw)*d,Z=z+cos(yaw)*d;for(const b of nav.blocks)if(b.h>1.2&&X>b.x0-.3&&X<b.x1+.3&&Z>b.z0-.3&&Z<b.z1+.3)return 1}return 0
  }
  function shoot(dt){
    const h=me(),q=on[h],b=lead();let x=hub.x,z=hub.z,y=.86,far=3.1,high=1.75,yaw=eye.yaw,id='';
    if((my.on==='ride'||my.on==='push')&&q&&q.stage!=='go'){
      // At a rail one runs towards the lens, on this side of the disc: a cat would be hidden behind it.
      const w=F.angle(disc.a,q.i),me2=q.i>3?-PI/2-w-1.05:PI/2-w,u=F.smooth((disc.w-.1)/.9);id='spin';
      if(!eye.id)yaw=me2;else if(disc.w<.3&&!my.finger)yaw=eye.yaw+clamp(turn(eye.yaw,me2)*min(1,dt*2),-1.2*dt,1.2*dt);
      // Closer to my own face as long as there is time to look into it.
      const p=F.spot(w,(q.i>3?.55:.30)*(1-u));x=p.x;z=p.z;y=F.mix(.74,.92,u);far=F.mix(2.7,2.95,u)+(q.i>3?.35:0);high=F.mix(1.3,1.80,u)
    }else if(air[h]&&air[h].kind!==F.STEP){
      const f=air[h],u=f.t/f.T,to=atan2(-sin(f.dir),cos(f.dir));id='spin';
      // From the front and a little from the side, wherever no post and no bench stands between us.
      if(f.look===undefined){let least=99;for(const k of [.75,-.75,1.15,-1.15,.35,-.35,1.7,-1.7,2.3,-2.3]){
        const w=to+k;let cost=abs(turn(eye.id?eye.yaw:w,w))*.5+abs(abs(k)-.75);for(const e of [.1,.5,1])cost+=2*shut(f.ox+(f.gx-f.ox)*e,f.oz+(f.gz-f.oz)*e,w);
        if(cost<least){least=cost;f.look=w}
      }}
      yaw=eye.id?eye.yaw+clamp(turn(eye.yaw,f.look)*min(1,dt*2.6),-3*dt,3*dt):f.look;
      x=b.x;z=b.z;y=u<1?.55:h==='girl'?.6:.38;far=u<.8?3.3:2.4;high=u<.8?1.4:1
    }
    if(!id){lens=null;eye.id='';return}
    if(!eye.id){eye.id='spin'+(++film);Object.assign(eye,{x,z,y,far,high,yaw});lens={id:eye.id,x,z,yaw,far,y,high,free:false,own:true,melt:true}}
    const e=1-exp(-dt*(air[h]?7:3)),k=1-exp(-dt*2.4);eye.x+=(x-eye.x)*e;eye.z+=(z-eye.z)*e;eye.y+=(y-eye.y)*e;eye.far+=(far-eye.far)*k;eye.high+=(high-eye.high)*k;eye.yaw=yaw;
    lens.x=eye.x;lens.z=eye.z;lens.y=eye.y;lens.far=eye.far;lens.high=eye.high;lens.yaw=eye.yaw
  }

  // ---- What the button says
  const go={id:'spin',ride:true,label:'Карусель!',icon:'spin-ride',at:{x:0,z:0},range:1.7,bias:-1.7,hop:1,tap:sit},aid={id:'spin-push',ride:true,label:'Крути!',icon:'spin-push',at:{x:0,z:0},range:1.8,bias:-2.4,hop:1,tap:push},foot={id:'',label:'',icon:'',at:null,hop:0,now:true,tap:press};
  // Held as long as it takes. The first times it glows at the right moment, afterwards one has to look at the hands.
  const stopper={id:'spin-brake',label:'Тормози!',icon:'spin-brake',at:null,hop:0,now:true,hold:{down(){my.brake=true;my.brakeTill=time+.5;my.idle=0},up(){my.brake=false}}},more={id:'spin-again',label:'Ещё раз!',icon:'spin-ride',at:null,hop:1,now:true,tap(){my.again=true}};
  const others=()=>crowd().filter(h=>h!==me()&&on[h].i<4&&!on[h].rail&&live(h)).length;
  function offers(a){
    const fell=time-my.fell<14;if(!ready()||!fell&&(dizzy[me()]&&dizzy[me()].t<1.2||gap(a,hub)>2.6)||gap(a,hub)>6.5)return none;const p=door(a),out=[];
    // Whoever has flown off may try again at once, from where he lies.
    go.ride=!fell;go.range=fell?7:1.7;go.bias=fell?-7:-1.7;
    // Somebody sits there and nobody pushes: that is for me.
    if(others()&&!crowd().some(h=>on[h].i>3||on[h].rail)&&place(me(),true)>=0){aid.at.x=p.x;aid.at.z=p.z;out.push(aid)}
    if(place(me(),false)>=0){go.at.x=p.x;go.at.z=p.z;out.push(go)}return out
  }
  function prompt(){
    const q=on[me()];if(my.on==='fly'){const f=air[me()];if(!f||f.kind!==F.THROWN||f.t<f.T+1.1)return null;more.at=lead();more.hop=my.again?0:1;return more}
    if(!q||my.on!=='ride'&&my.on!=='push')return null;
    if(my.knob==='brake'){stopper.at=lead();stopper.hop=my.saved<2&&q.peel>.45||q.off>.4&&my.saved<4?1:0;return stopper}
    const rail=q.rail||q.i>3;foot.at=lead();foot.id=rail?'spin-shove':'spin-foot';foot.label='Толкай!';foot.icon=rail?'spin-push':'spin-foot';return foot
  }
  const words={girl:'Бежим на карусель!',dog:'Лили хочет на карусель!',cat:'Винтер хочет на карусель!',red:'Рыжик хочет на карусель!'},dream={id:'spin',icon:'spin-ride',at:{x:hub.x,z:hub.z},rank:2,say:''};
  function wish(){dream.quiet=!!my.on;dream.rank=my.on?0:2;dream.say=words[me()];return dream}
  const felt=[{x:hub.x,y:.5,z:hub.z,r:52,tap(){walk.send(door(lead()),()=>{if(others()&&place(me(),true)>=0&&disc.w>1.2)push();else sit()})}}];
  const things=()=>ready()&&disc.near<12?felt:none;
  function menu(){const p=door(lead());return [{id:'spin',title:'Карусель',icon:'spin-ride',at:p,off:place(me(),false)<0?'заняты':'',then:()=>sit()}]}
  function jump(){
    if(my.on==='fly')return true;if(my.on!=='ride'&&my.on!=='push')return false;const q=on[me()];
    if(q&&q.stage==='on')launch(me(),disc.w<.8?F.STEP:F.JUMP);return true
  }
  function release(){
    for(const h of crowd())if(mine(body(h)))leave(h,true);
    for(const h of heroes){const b=body(h);if(!b||!mine(b))continue;const f=air[h];if(f){delete air[h];bare(b);ground(b,f.t>f.T?{x:b.x,z:b.z}:{x:f.gx,z:f.gz});tell(7,heroes.indexOf(h),0)}if(knocks[h]){delete knocks[h];bare(b);ground(b)}delete dizzy[h];bare(b)}
    for(const h in jobs)delete jobs[h];my.on='';my.fell=-99;my.brake=my.finger=my.again=false;disc.n=disc.part=0;lens=null;eye.id=''
  }
  const has=b=>{if(b===lead()&&my.on)return true;const h=heroOf(b);return !!h&&!!(on[h]||air[h]||knocks[h]||jobs[h])};
  return {disc,on,air,dizzy,knocks,jobs,my,body,offers,prompt,wish,has,tick,hear:K.listen(heard),greet,gone,release,fit,menu,finger,hint,things,sit,push,press,launch,jump,pose:shape,bonk,
    place:{x:hub.x,z:hub.z,r:15},busy:()=>!!my.on,view:()=>lens,tap(){if(!my.on)return false;if(my.on!=='fly')press();return true},
    loose:()=>['girl','dog'].some(h=>on[h]||air[h]||knocks[h]||jobs[h]),still:()=>!!my.on,nameless:b=>{const h=heroOf(b);return !!h&&!!(on[h]&&on[h].stage==='on'||air[h])},
    post:b=>{const h=heroOf(b);return h&&on[h]&&on[h].stage==='on'?door({x:hub.x-1,z:hub.z+1.6},1.9):null}}
}
