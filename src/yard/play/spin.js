import {clamp,turn} from '../../navigation.js';
import {floorY} from '../layout.js';
import {makeSkill} from '../../skill.js';
import * as F from './spin-films.js';
import {pose as freshPose} from './swing-films.js';
import {makeStand,heroes,gap} from './spin-kit.js';

// The little carousel. Four chairs, four handrails. Who sits there pushes off with a foot, who stands
// outside runs along at a rail: both press in time, and each good push makes it faster. First it is a joy,
// then everything blurs and one hangs on the wheel like a flag, and then off they fly, one after the other.
// Whoever has turned enough walks in waves for a while and bumps into his friends. Five stars over the pole
// light up one by one as long as it is wild and I still hold on: that is «Космонавт».
//
// Every screen turns the disc by itself. Each push is told, and once in a while how fast it is and who sits
// where; the owner of a body says when he flies off and where to. Places are in spin-films.js, polygons and
// sounds in spin-parts.js. No page and no three in here.
const {PI,sin,cos,abs,min,max,hypot,exp,atan2,floor}=Math;
const {hub,pace}=F,none=[];
export const spinMedals=[{id:'spin-space',name:'Космонавт',hint:'Удержись на самой быстрой карусели, пока не загорятся все звёзды.',icon:'spin-space'}];
// One star for so many seconds of wild speed. How far away a friend may be and still come along.
export const stars=5,perStar=1.7;const call=13;
// Claws hold better than paws.
const firm={girl:1,dog:.86,cat:1.22,red:1.08};

export function makeSpin(given){
  const {walk,nav,taken=()=>false}=given,K=makeStand('spin',{walk,nav,season:given.season,emit:given.emit||(()=>{}),tell:given.tell||(()=>{}),taken}),{tell,emit,mine,me,body,lead,there,live,led,random,ground,bare,wear,put,heroOf}=K;
  // games.js makes a copy of what comes out of here, so everything that changes lives one step deeper.
  const disc={a:.4,w:0,boost:0,fix:0,brake:0,near:9,whirl:0,lit:0},on={},air={},dizzy={},knocks={},jobs={};
  const my={on:'',t:0,tug:0,loose:true,stick:0,held:0,best:0,turns:0,beat:0,hot:0,row:0,friend:0,zone:null,hitAt:-9};
  const skill=makeSkill({wide:.27,random});let time=0,said=0,film=0,lens=null;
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
  function begin(h,rail,stage='go'){on[h]={h,i:rail?4:0,rail,stage,t:0,grip:1,kick:0,foot:0,miss:9,turns:0,from:null,to:null,beatAt:0};delete dizzy[h];return on[h]}
  function come(rail){
    if(!ready())return false;if(walk.busy())walk.stop();if(walk.tom&&walk.tom.on&&walk.who==='cat')walk.tom.alight();
    begin(me(),rail);lead().goal=null;Object.assign(my,{on:rail?'push':'ride',t:0,tug:0,loose:my.stick<.2,held:0,hot:0,row:0,friend:0,beat:0,zone:skill.zone(1.15)});disc.lit=0;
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
    if(h===me()&&(my.on==='ride'||my.on==='push'))my.on='';delete jobs[h]
  }
  // How far his head goes on turning.
  function giddy(h,turns){const k=clamp((turns-1.5)/4,0,1);if(k>.05)dizzy[h]={t:0,k:.4+.6*k,T:1.6+(F.WOOZY-1.6)*k,bonk:false,said:false}}

  // ---- The disc
  function whirl(dt){
    const n=riders(),mad=n.some(h=>played(h)),v=disc.w;
    let drag=.13*v+.07;
    // Nobody plays here any more: it comes to rest soon.
    if(!mad)drag+=.5+.35*v;drag+=disc.brake*2.6;disc.brake=max(0,disc.brake-dt*1.4);
    if(disc.boost>0){const e=min(disc.boost,dt*2.4);disc.boost-=e;disc.w+=e}
    disc.w=clamp(disc.w-drag*dt,0,pace.most);if(!n.length&&disc.w<.03)disc.w=0;
    disc.a+=disc.w*dt;if(!n.length&&!disc.w)disc.a+=(.05*sin(time*.41)+.03*sin(time*.17))*dt;
    if(disc.fix){const e=disc.fix*(1-exp(-dt*3));disc.a+=e;disc.fix-=e}
    disc.whirl+=(F.smooth((disc.w-pace.wild+1.1)/1.7)-disc.whirl)*(1-exp(-dt*4));
    const level=disc.w>pace.wild?2:disc.w>pace.joy?1:0;if(level>(disc.level||0)&&n.length)emit('level',Object.assign(mid(n[floor(random()*n.length)]),{n:level,all:n.length}));if(level!==disc.level&&(level>(disc.level||0)||disc.w<pace.wild-.5&&level<2))disc.level=level;
    const turned=floor(disc.a/(PI*2));if(turned!==disc.round){disc.round=turned;if(disc.w>.4)emit('round',at({w:disc.w}))}
  }
  function hang(q,dt){
    const h=q.h,b=body(h),v=disc.w;q.t+=dt;q.miss+=dt;q.kick*=exp(-dt*4);q.turns+=v*dt/(PI*2);
    const wild=v-pace.wild;
    // The faster, the sooner the paws let go. When it is only fun they find hold again.
    if(wild>0&&q.t>.6)q.grip-=dt*(.055+.17*wild*wild)*(q.i>3?1.5:1)/firm[h]*(played(h)?1:1.15);else q.grip=min(1,q.grip+dt*.4);
    q.grip=max(0,q.grip);
    if(q.grip<.42&&!q.warned){q.warned=true;emit('slip',mid(h))}if(q.grip>.7)q.warned=false;
    if(q.grip<=0&&mine(b))launch(h,F.THROWN);
  }
  // `q` 0…1: how good it was.
  function shove(h,q,k=1){
    const p=on[h];if(!p||p.stage!=='on')return;
    if(q>0){
      const crew=heroes.filter(c=>on[c]&&on[c].stage==='on'&&played(c)).length;
      p.kick=1;p.foot=1-p.foot;disc.boost+=(disc.w<1.2?.95:.78)*q*k*(crew>1?.72:1);emit('push',Object.assign(mid(h),{w:disc.w,q,own:h===me()}))
    }else{p.miss=0;p.grip=max(.12,p.grip-.10);disc.w=max(0,disc.w-.28);emit('miss',mid(h))}
  }
  // The scale goes to and fro, the faster the disc the quicker.
  const period=()=>1.55-.55*F.smooth(disc.w/4.6),value=()=>{const k=my.beat%2;return k<1?k:2-k};
  function press(){
    const q=on[me()];if(my.on==='after'){my.on='';return sit()}
    if(!q||q.stage!=='on')return true;if(time-my.hitAt<.32)return true;my.hitAt=time;
    const v=value(),z=my.zone,near=skill.near(z,.08),hit=v>=z.from-.015&&v<=z.to+.015?1:v>near[0]&&v<near[1]?.45:-1;
    shove(me(),hit);tell(4,heroes.indexOf(me()),hit);skill.done(hit===1);my.row=hit===1?my.row+1:0;
    if(hit>0)my.zone=skill.zone(disc.w>pace.joy?1:1.15);return true
  }

  // ---- Off!
  function launch(h,kind,n=-1){
    const q=on[h],b=body(h);if(!q||q.stage!=='on'||!b)return false;
    const w=F.angle(disc.a,q.i),r=q.i>3?hub.rail+.4:hub.chair+.35,p=F.spot(w,r),v=disc.w;
    if(kind===F.THROWN&&n<0)n=random()<.55?1:2;if(kind!==F.THROWN)n=0;
    // Outwards and a little on with the turn.
    const far=kind===F.STEP?.85:kind===F.JUMP?1.15+.34*v:1.55+.7*random(),to=K.clearing(h,p,PI/2+w+(kind===F.STEP?0:.5),far,kind===F.THROWN?F.slide[n]:0,a=>!!on[a],(x,z)=>hypot(x-hub.x,z-hub.z)>1.4);
    if(!to){leave(h,true);return true}const x1=to.x,z1=to.z;
    if(mine(b))tell(3,heroes.indexOf(h),kind+10*n,x1,z1,p.x,p.z,q.turns);
    fly(h,kind,n,p,x1,z1,q.turns);return true
  }
  function fly(h,kind,n,p,x1,z1,turns){
    const b=body(h),f=air[h]=F.flight(h,kind,n,p,x1,z1,kind===F.STEP?.2:.35);f.round=turns>2?1:0;f.turns=turns;delete on[h];delete jobs[h];delete dizzy[h];
    if(h===me()){my.on='fly';my.t=0;my.n=n;my.kind=kind}
    emit('off',{who:h,x:p.x,y:.7,z:p.z,kind,left:riders().length})
  }
  function soar(dt){
    for(const h of heroes){
      const f=air[h];if(!f)continue;const b=body(h),was=f.t;f.t+=dt;
      if(!b||!there(h)||!mine(b)&&!live(h)&&f.t>4){delete air[h];if(b)bare(b);continue}
      for(const [t,cue] of f.score)if(was<t&&f.t>=t){K.fresh(spare);F.flying(f,spare,winter);emit('film',{cue,who:h,x:spare.x,y:spare.y,z:spare.z,kind:f.kind})}
      if(f.t>=f.end){
        K.fresh(spare);F.flying(f,spare,winter);const p={x:spare.x,z:spare.z};delete air[h];bare(b);if(mine(b))ground(b,p);giddy(h,f.turns);
        if(h===me()&&my.on==='fly')my.on=''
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

  // ---- The friends whom nobody plays: one runs at a rail and pushes, the others sit down. He pushes as
  // long as he can and a little longer. Whoever has flown off looks on and comes back when it is slow.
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
        // The first ride has a helper. Later it is me who has to do it.
        if(slow&&(j.next-=dt)<0){
          const rail=my.on==='ride'&&!pushing&&!my.friend;if(place(h,rail)<0)return;
          if(rail){pushing=true;my.friend=1}begin(h,rail);tell(1,heroes.indexOf(h),rail?4:0,0);j.next=4;return
        }
        looksOn(h,j,k,dt);return
      }
      if(q.stage!=='on')return;
      if(q.rail){
        // Each time a rail comes round: shove. He never lets go by himself, that is the joke.
        j.at-=dt;if(j.at<0&&disc.w<3.9){j.at=1.05;shove(h,1,.9);tell(4,heroes.indexOf(h),.9)}
      }else if(my.on==='push'&&(j.at-=dt)<0){j.at=6+4*random();if(disc.w>1.2)emit('cheer',mid(h))}
    })
  }
  function endJob(h){delete jobs[h];const b=body(h);if(b&&!on[h]&&!air[h]&&!knocks[h]&&!dizzy[h])bare(b)}
  function looksOn(h,j,k,dt){
    const b=body(h);if(!j.spot||j.t-(j.spotAt||0)>9){j.spot=door({x:hub.x+[-2,2.1,1.2][k%3],z:hub.z+[1.4,1.2,2][k%3]},2.05);j.spotAt=j.t}
    if(walk.kit.go(b,j.spot,2.6,dt,.25)){walk.kit.rest(b,dt);walk.kit.face(b,hub,dt,5);j.there=true;if(h==='girl'&&disc.w>pace.joy&&floor(j.t/4)!==floor((j.t-dt)/4)){b.cheer=1;emit('cheer',mid(h))}}else j.there=false
  }

  // ---- How h looks at this moment. Nothing: he goes on his own feet.
  function shape(h,o){
    const q=on[h];if(!air[h]&&!knocks[h]&&(!q||q.stage==='go'))return null;
    K.fresh(o);if(air[h])return F.flying(air[h],o,winter);if(knocks[h])return F.bonked(knocks[h],o);
    F.seated(q,disc,o);if(q.i>3){const p=F.spot(F.angle(disc.a,q.i),q.R=railAt(q));o.x=p.x;o.z=p.z}
    if(q.stage==='hop'&&q.from)F.hop(q,o);return o
  }
  // How far from the pole he is at his rail: the longer he flies behind it the further.
  const railAt=q=>F.mix(hub.run,hub.rail+(q.h==='girl'?1.18:.62),max(F.smooth((disc.w-3.1)/.9),F.flag(q)));

  // ---- Every step
  function tick(dt,push2=0,input=null){
    if(!(dt>0))return;K.due();time+=dt;my.stick=push2;if(push2<.2)my.loose=true;disc.near=gap(lead(),hub);
    // I play somebody now who sits there already.
    if(!my.on&&mine(lead())){const q=on[me()];if(q){Object.assign(my,{on:q.rail||q.i>3?'push':'ride',t:0,tug:0,loose:push2<.2,friend:1,zone:my.zone||skill.zone()});delete jobs[me()]}else if(air[me()])my.on='fly'}
    if(my.on)my.t+=dt;
    whirl(dt);
    for(const h of crowd()){const q=on[h],b=body(h);if(!b||!there(h)||!mine(b)&&!live(h)&&!q.host||q.host&&!live(q.host)&&!mine(b)){leave(h,false);continue}
      // His own screen says every 1.3 s that he sits here. Long nothing: he has got off, and that word was lost.
      if(mine(b))q.dumb=0;else if((q.dumb=(q.dumb||0)+dt)>5.5&&q.stage==='on'){leave(h,false);continue}
      if(q.stage==='on')hang(q,dt);else getOn(q,dt)}
    settle();steer(dt);friends(dt);soar(dt);stagger(dt);space(dt);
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
  function steer(dt){
    if(my.on!=='ride'&&my.on!=='push'){return}
    const q=on[me()];if(!q){my.on='';return}
    if(q.stage==='go'){my.tug=my.stick>.35?my.tug+dt:0;if(my.tug>(my.loose?.32:1.7)){leave(me(),true);emit('cancel',{})}return}
    my.beat+=dt/period();my.tug=my.loose&&my.stick>.5||my.stick>.5&&my.tug>0?my.tug+dt:0;if(q.stage!=='on')return;
    if(my.tug>.38){
      if(q.i>3||disc.w<1.1){launch(me(),F.STEP);return}
      if(disc.brake<=0)emit('brake',mid(me()));disc.brake=max(disc.brake,.4);if(time-(my.brakeAt||-9)>.5){my.brakeAt=time;tell(5,heroes.indexOf(me()))}
    }
  }
  // The stars over the pole.
  function space(dt){
    const q=on[me()],was=floor(my.hot/perStar);
    if(q&&q.stage==='on'&&disc.w>pace.wild)my.hot+=dt;else my.hot=max(0,my.hot-dt*(q?.8:3));
    const n=min(stars,floor(my.hot/perStar));disc.lit=my.hot/perStar;
    if(n>was&&was<stars){emit('star',at({n}));if(n===stars){emit('space',mid(me()));emit('medal',{id:'spin-space'});my.hot=0}}
  }

  // ---- The heroes of the others: on the disc as it stands on this very screen
  function fit(b,h){if(mine(b))return;const o=shape(h,spare);if(o)put(b,o)}
  // Who of mine sits where, one digit for each hero, and the disc if I am the first in the row.
  function state(boss){let code=0;for(const h of heroes){const q=on[h];code=code*10+(q&&mine(body(h))&&q.stage==='on'?q.i+1:0)}tell(2,heroes.indexOf(me()),code,boss?1:0,((disc.a%(PI*2))+PI*2)%(PI*2),disc.w+disc.boost)}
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
      if(v[2]){disc.fix=turn(disc.a%(PI*2),v[3]+v[4]*.22);disc.w+=(v[4]-disc.w-disc.boost)*.7;disc.w=clamp(disc.w,0,pace.most)}
    }else if(kind===3){
      if(!theirs)return;const p={x:v[4],z:v[5]};if(!on[h])begin(h,false,'on');fly(h,v[1]%10,floor(v[1]/10),p,v[2],v[3],v[6]||0)
    }else if(kind===4){if(!theirs)return;if(!on[h]||on[h].stage!=='on')return;shove(h,v[1])}
    else if(kind===5){disc.brake=max(disc.brake,.5);if(on[h])emit('brake',mid(h))}
    else if(kind===6){const o=heroes[v[1]];if(theirs&&o&&body(o)&&!knocks[o]&&!on[o]&&!air[o])bonk(h,o)}
    else if(kind===7){if(!theirs)return;const q=on[h];if(q)q.turns=v[1];leave(h,false)}
  }
  function gone(h){leave(h,false);const b=body(h);for(const l of [air,dizzy,knocks])if(l[h]){delete l[h];bare(b);if(b&&mine(b))ground(b)}}
  function greet(){if(on[me()])state(crowd().find(played)===me());for(const h of crowd())if(mine(body(h))&&on[h].stage==='on')tell(1,heroes.indexOf(h),on[h].i,2)}

  // ---- The lens. Slowly it goes round with me and looks into my face, and the yard turns behind me. When
  // it gets fast it stays behind, and we whirl past. Who flies off is met from the front.
  const eye={x:0,z:0,y:1,far:4,high:1.3,yaw:0,id:''};
  function shoot(dt){
    const h=me(),q=on[h],b=lead();let x=hub.x,z=hub.z,y=.70,far=3.1,high=1.75,yaw=eye.yaw,id='';
    if((my.on==='ride'||my.on==='push')&&q&&q.stage!=='go'){
      // At a rail one runs towards the lens, on this side of the disc: a cat would be hidden behind it.
      const w=F.angle(disc.a,q.i),me2=q.i>3?-PI/2-w-1.05:PI/2-w,u=F.smooth((disc.w-1.4)/1.2);id='spin';
      if(!eye.id)yaw=me2;else{const most=F.mix(1.7,.32,u)*dt,d=turn(eye.yaw,me2);yaw=eye.yaw+(u>.6?.32*dt:clamp(d*min(1,dt*3),-most,most))}
      // Closer to my own face as long as there is time to look into it.
      const p=F.spot(w,(q.i>3?.55:.30)*(1-u));x=p.x;z=p.z;far=F.mix(2.6,3.0,u)+(q.i>3?.4:0);high=F.mix(1.3,1.6,u)
    }else if(air[h]&&air[h].kind!==F.STEP){
      const f=air[h],u=f.t/f.T,to=atan2(-sin(f.dir),cos(f.dir));id='spin';const l=to+.75,r=to-.75;yaw=eye.id?eye.yaw+clamp(turn(eye.yaw,abs(turn(eye.yaw,l))<abs(turn(eye.yaw,r))?l:r)*min(1,dt*2.4),-3*dt,3*dt):l;
      x=b.x;z=b.z;y=u<1?.55:h==='girl'?.6:.38;far=u<.8?3.3:2.4;high=u<.8?1.4:1
    }
    if(!id){lens=null;eye.id='';return}
    if(!eye.id){eye.id='spin'+(++film);Object.assign(eye,{x,z,y,far,high,yaw});lens={id:eye.id,x,z,yaw,far,y,high,free:false,own:true,melt:true}}
    const e=1-exp(-dt*(air[h]?7:3)),k=1-exp(-dt*2.4);eye.x+=(x-eye.x)*e;eye.z+=(z-eye.z)*e;eye.y+=(y-eye.y)*e;eye.far+=(far-eye.far)*k;eye.high+=(high-eye.high)*k;eye.yaw=yaw;
    lens.x=eye.x;lens.z=eye.z;lens.y=eye.y;lens.far=eye.far;lens.high=eye.high;lens.yaw=eye.yaw
  }

  // ---- What the button says
  const go={id:'spin',ride:true,label:'Карусель!',icon:'spin-ride',at:{x:0,z:0},range:1.7,bias:-1.7,hop:1,tap:sit},aid={id:'spin-push',ride:true,label:'Крути!',icon:'spin-push',at:{x:0,z:0},range:1.8,bias:-2.4,hop:1,tap:push},middle={id:'',label:'',icon:'',at:null,hop:0,tap:press};
  const others=()=>crowd().filter(h=>h!==me()&&on[h].i<4&&!on[h].rail&&live(h)).length;
  function offers(a){
    if(!ready()||dizzy[me()]&&dizzy[me()].t<1.2||gap(a,hub)>2.6)return none;const p=door(a),out=[];
    // Somebody sits there and nobody pushes: that is for me.
    if(others()&&!crowd().some(h=>on[h].i>3||on[h].rail)&&place(me(),true)>=0){aid.at.x=p.x;aid.at.z=p.z;out.push(aid)}
    if(place(me(),false)>=0){go.at.x=p.x;go.at.z=p.z;out.push(go)}return out
  }
  const inZone=()=>{const v=value(),z=my.zone;return z&&v>=z.from&&v<=z.to};
  function prompt(){
    const q=on[me()];if(!q||my.on!=='ride'&&my.on!=='push')return null;middle.at=lead();middle.hop=q.stage==='on'&&inZone()?1:0;
    const rail=q.rail||q.i>3;middle.id=rail?'spin-shove':'spin-foot';middle.label=rail?'Крути!':'Толкай!';middle.icon=rail?'spin-push':'spin-foot';return middle
  }
  const scale={value:0,from:0,to:0,icon:'spin-disc',warm:null};
  function gauge(){const q=on[me()];if(!q||q.stage!=='on'||!my.zone)return null;scale.value=value();scale.from=my.zone.from;scale.to=my.zone.to;scale.warm=skill.near(my.zone,.08);return scale}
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
    for(const h in jobs)delete jobs[h];my.on='';my.hot=0;lens=null;eye.id=''
  }
  const has=b=>{if(b===lead()&&my.on)return true;const h=heroOf(b);return !!h&&!!(on[h]||air[h]||knocks[h]||jobs[h])};
  return {disc,on,air,dizzy,knocks,jobs,my,body,offers,prompt,wish,has,tick,hear:K.listen(heard),greet,gone,release,fit,menu,gauge,things,sit,push,press,launch,jump,pose:shape,bonk,skill,
    place:{x:hub.x,z:hub.z,r:15},busy:()=>!!my.on,view:()=>lens,tap(){if(!my.on)return false;if(my.on!=='fly')press();return true},
    loose:()=>['girl','dog'].some(h=>on[h]||air[h]||knocks[h]||jobs[h]),still:()=>!!my.on,nameless:b=>{const h=heroOf(b);return !!h&&!!(on[h]&&on[h].stage==='on'||air[h])},
    post:b=>{const h=heroOf(b);return h&&on[h]&&on[h].stage==='on'?door({x:hub.x-1,z:hub.z+1.6},1.9):null}}
}
