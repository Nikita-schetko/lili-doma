import {floorY} from '../layout.js';
import {clamp,turn} from '../../navigation.js';
import {resetJump} from '../../leap.js';
import {gradeAt} from '../terrain.js';
import {freely} from '../../tickets.js';
import {amateur} from '../../pro.js';
import * as S from './sleigh-run.js';
import * as F from './sleigh-films.js';
import * as W from './sleigh-lap.js';
import {makeBalls,GROUND,PAUSE} from './sleigh-balls.js';

// «Санки»: Lili pulls the wooden sledge through the snowy yard. Rules only: no three, no page, no sound,
// Node plays them. How it runs is in sleigh-run.js, how everybody looks on it in sleigh-films.js.
//
// A job for two. Lili is responsible for the way: her player steers, gathers speed, brakes with «Тпру!».
// Whoever sits behind her is responsible for the balance: he leans with the stick against the side it
// falls to, clings to the seat for two seconds, throws snowballs. What nobody plays the game does, with
// a will of its own and with mistakes: sleigh-lap.js has her and the girl. The lap is there as well.
//
// One sledge for everybody. Whoever presses gets on and pays the ticket, Lili is harnessed, the friends
// led by the game come along by themselves, others with the same button, also while it drives past.
//
// Over the network. The body of each hero has its owner, as everywhere in the yard, see crew.js: he says
// when he gets on and off. Lili's owner moves her; the sledge hangs on her rope on every screen by itself
// and is only put right by his word now and then. He counts the gates as well. When it goes over, whoever
// owns the girl says so once, and every screen plays the same film. A cat who rides alone asks for Lili.
const {PI,sin,cos,abs,min,max,hypot,exp,sign,floor}=Math;
const heroes=['girl','dog','cat','red'],none=[],gap=(a,b)=>hypot(a.x-b.x,a.z-b.z);
const beat=1.2;
// Numbers go over the network: new ones to the end.
const WHO=1,STATE=2,TIP=3,LEAN=4,JUMP=5,BEND=6,GO=7,LAP=8,BALL=9,KERB=10;
export const sleighMedals=[
  {id:'sleigh-long',name:'Каюр',hint:'Проедь круг через все флажки и ни разу не упади!',icon:'sleigh'},
  {id:'sleigh-drift',name:'Крутой занос',hint:'На полном ходу круто поверни санки и удержись!',icon:'sleigh-lean'},
  {id:'sleigh-hop',name:'Летучие санки',hint:'Разгонись и нажми стрелку прямо перед снежным бугорком!',icon:'sleigh-hop'},
  {id:'sleigh-gold',name:'Золотые санки',hint:'«Профи»: собери все медали на поворотах, не упади и успей, пока горят лапки!',icon:'sleigh-pro'}
];

export function makeSleigh({walk,nav:ground0,season='winter',emit=()=>{},tell=()=>{},taken=()=>false,bodyOf,rounds=null,random=Math.random,tickets=freely,pro=amateur}){
  if(season!=='winter')return {};
  const {girl,dog,cat}=walk,kit=walk.kit,team=S.makeTeam();
  // The drifts and snowmen of the other games stand in the way like a tree: we drive round them.
  let round=none;
  const nav=Object.assign({},ground0,{
    valid(x,z,R=.252){if(!ground0.valid(x,z,R))return false;for(const q of round)if(hypot(x-q.x,z-q.z)<q.r+R)return false;return true},
    move(p,dx,dz,R){const y=ground0.move(p,dx,dz,R);for(const q of round){const x=p.x-q.x,z=p.z-q.z,l=hypot(x,z)||1e-3,d=q.r+R*.8-l;if(d>0&&d<q.r+R){p.x+=x/l*d;p.z+=z/l*d}}return y}
  });
  // games.js makes a copy of what comes out of here, so everything that changes lives one step deeper.
  // `acts[hero]`: {stage:'go'|'hop'|'on'|'down',t,…}. `lean`: what all of them together do against the bend.
  const run={on:false,id:0,gone:0,goneAt:-9,n:0,t:0,bent:0,bentAt:-9,push:0,team,acts:{},leans:{},lean:0,tip:null,grow:0,powder:0,heaps:S.heaps.map(()=>9),start:{x:0,z:0},way:0,idle:0,
    // `rolls`: whoever sits there wants Lili to run, when the game leads her. `lap`: gates, time, medals, see sleigh-lap.js.
    rolls:false,eager:.8,holds:{},hold:0,grip:1,lap:W.fresh(),dive:false,sign:null,done:0,goals:null};
  // What I do: '' or 'ride'. `goal`: a finger on the ground, `auto`: a tap on «Поехали!».
  const my={on:'',t:0,stick:0,push:{x:0,z:0},side:0,held:false,lean:0,told:0,saidAt:0,goal:null,path:none,auto:0,still:0,clean:0,grip:1,tired:false,brake:false,back:0,ball:-9,whole:false,drift:null,gauge:0,hint:0,given:{}};
  const pose=F.pose(),spare=F.pose(),spot={x:0,z:0},was={x:0,z:0};
  const guide=W.makeGuide(random),rider=W.makeRider(random);let botGrip=1,serial=0,threw=0;
  let time=0,said=0,heard=0,lost=0,film=0,snap=null,last=-1,falls=0,lens=null,late=0,ease=0;

  const mine=a=>!!a&&!walk.away(a),me=()=>walk.who==='cat'?walk.skin||'cat':walk.who,lead=()=>walk.who==='cat'?cat:walk.who==='dog'?dog:girl;
  const body=bodyOf||(h=>h==='girl'?girl:h==='dog'?dog:h===(walk.skin||'cat')?cat:walk.mate),slot=h=>h===(walk.skin||'cat')?walk.tom:walk.mate;
  const there=h=>{if(h==='girl'||h==='dog')return true;const j=slot(h);return !!j&&j.out&&!j.on&&!j.den};
  const live=h=>h===me()||!!walk.crew&&walk.crew.here(h);
  // Led by the game on this very screen: nobody plays him, and nobody else needs him just now.
  const led=h=>{const a=body(h);return !!a&&mine(a)&&a!==lead()&&there(h)&&!taken(a)&&!walk.due(a)&&!a.perch};
  const act=h=>run.acts[h],on=h=>!!act(h)&&act(h).stage==='on',aboard=()=>heroes.filter(h=>h!=='dog'&&act(h)&&act(h).stage!=='down');
  // Is a cat on Lili's back? Then she cannot pull.
  const ridden=()=>!!walk.tom&&walk.tom.on||!!walk.mate&&walk.mate.on;
  const drafted=h=>!!rounds&&!!rounds.now()&&rounds.drafted(h);
  // Who steers: Lili's own player, else nobody but herself. `captain`: whose word it is when to go and when to stop.
  const pilot=()=>on('dog')&&live('dog')?'dog':'';
  const captain=()=>['dog','girl','cat','red'].find(h=>on(h)&&live(h))||'';
  const balls=run.balls=makeBalls({walk,body,emit:(what,d)=>{if(what==='back')struck(d);emit(what,d)},free:h=>there(h)&&!act(h)&&!!body(h)&&!body(h).perch});
  const judge=()=>mine(body(on('girl')?'girl':'dog'));
  const speaker=()=>act('dog')?mine(dog):heroes.find(h=>act(h)&&live(h))===me();
  const speed=()=>hypot(team.ux,team.uz);
  // Every ride has a number. A word about a ride that is over comes too late and must not begin it again.
  const who=(h,stage)=>tell(WHO,heroes.indexOf(h),stage,run.id),where=(mask,code)=>tell(STATE,team.x,team.z,team.h,mask?team.v:0,mask,code,run.id);
  const past=id=>id===run.gone&&time-run.goneAt<4;
  // While one hears a word nothing goes out, see `echo` in outing.js. An answer waits for the next step.
  let answers=[];
  const reply=(h,stage)=>{if(!answers.some(q=>q[0]===h))answers.push([h,stage])};
  // Where the sledge has been. On a slow line somebody else's word about himself is seconds old: he sits where it was then.
  // So he has got off only when he is neither near it nor on its trail.
  const trail=[],SPAN=.2,LONG=50;let traced=0;
  function trace(){if(!run.on){trail.length=0;return}if(time-traced<SPAN)return;traced=time;trail.push({x:team.x,z:team.z});if(trail.length>LONG)trail.shift()}
  const strays=(q,most)=>gap(q,team)>=most&&!trail.some(p=>gap(p,q)<2.6);

  // ---- Is my hero free to do it, and is there a Lili for it?
  function ready(){
    const a=lead();
    return !my.on&&!walk.over&&mine(a)&&!a.perch&&!a.air&&a.y<.3&&!walk.treasure&&there(me())&&!(walk.tom&&walk.tom.arc&&a===cat)&&!(walk.hunt&&walk.hunt.on)&&!(walk.car&&walk.car.riding())&&!drafted(me())
  }
  const lili=()=>on('dog')||me()==='dog'||!ridden()&&(led('dog')&&gap(dog,team)<34||live('dog')&&!taken(dog)&&gap(dog,team)<34);

  // ---- «Запрягай!» Whoever harnesses her pays, whoever only gets on rides for nothing.
  function call(){return !!ready()&&(run.on?board1():(tickets.fee('sleigh',()=>ready()&&board1()),true))}
  // The star: the same lap for whoever can do it already.
  function callPro(){return !!ready()&&!run.on&&(tickets.fee('pro',()=>{if(ready()&&board1()){run.lap=W.fresh(true);sayLap()}}),true)}
  function board1(){
    if(walk.busy())walk.stop();if(walk.tom&&walk.tom.on&&walk.who==='cat')walk.tom.alight();
    if(!run.on)begin();else if(act(me()))return false;
    board(me());aboard1();my.goal=null;my.auto=0;my.drift=null;my.hint=0;emit('call',{x:team.x,z:team.z,who:me()});return true
  }
  function aboard1(){my.on='ride';my.t=0;my.clean=0;my.given={};my.grip=1;my.tired=my.brake=my.held=false;my.back=0;my.whole=run.lap.n<2}
  function begin(x,z,h,id){
    run.on=true;run.id=id||1+floor(random()*9998);run.n++;run.t=0;run.acts={};run.leans={};run.lean=0;run.tip=null;run.way=0;run.go=false;run.bent=run.push=0;run.bentAt=-9;run.rolls=run.dive=false;run.eager=.8;run.holds={};run.hold=0;run.grip=botGrip=1;run.lap=W.fresh();run.done=0;run.sign=null;run.crest=0;rider.reset();guide.n=-1;S.rest(team);if(x!==undefined){team.x=x;team.z=z;team.h=h}
    said=heard=time;lost=0;run.start={x:team.x+cos(team.h)*1.1,z:team.z-sin(team.h)*1.1};if(!nav.valid(run.start.x,run.start.z,.25))run.start={x:team.x-cos(team.h)*1.1,z:team.z+sin(team.h)*1.1};
    // Its nose to where there is room for a run.
    let best=team.h,most=-9;for(let i=0;i<16;i++){const a=team.h+i*PI/8,d=S.open(nav,team.x,team.z,a,9)-abs(turn(team.h,a))*.8;if(d>most+1e-6){most=d;best=a}}run.nose=best
  }
  function board(h){run.acts[h]={stage:'go',t:0};if(mine(body(h)))who(h,1)}
  // Where each of them gets on: the girl on the side where she is, Lili before it, the cats from behind.
  function door(h){
    const c=cos(team.h),n=sin(team.h),b=body(h),at=(x,z)=>({x:team.x+c*x+n*z,z:team.z-n*x+c*z});if(h==='dog')return at(0,S.TOW-.04);
    const s=(b.x-team.x)*c-(b.z-team.z)*n>=0?1:-1,z=h==='girl'?-.1:h==='cat'?-1.0:.45,x=h==='cat'?.35:.66,p=at(s*x,z);return nav.valid(p.x,p.z,.22)?p:at(-s*x,z)
  }
  // Round the boards, not across them: Lili on her way to the nose, a cat on his way to the back.
  function round1(h,b,d){
    if(h==='girl'||run.go)return d;const c=cos(team.h),n=sin(team.h),x=(b.x-team.x)*c-(b.z-team.z)*n,z=(b.x-team.x)*n+(b.z-team.z)*c;
    if(abs(x)>.88||(h==='dog'?z>1.0||z<-1.6&&abs(x)>.6:h==='cat'?z<-.8:z>.2&&z<.7))return d;const s=x<0?-1:1,to=h==='dog'?(z<-1?-.7:1.15):h==='cat'?-.95:.45;
    return {x:team.x+c*1.0*s+n*to,z:team.z-n*1.0*s+c*to}
  }
  function seat(h,b){const a=act(h);a.stage='hop';a.t=0;a.from={x:b.x,z:b.z,y:max(0,b.y-floorY),h:b.heading};if(mine(b))who(h,2);emit(h==='dog'?'yoke':'hop',{who:h,x:b.x,y:b.y,z:b.z})}
  function boarding(dt){
    // The friends led by the game come by themselves: Lili and the girl from further off than a cat.
    if(!run.go&&!run.tip&&run.t<6)for(const h of heroes)if(!act(h)&&h!==me()&&led(h)&&!drafted(h)&&!(h==='dog'&&ridden())&&gap(body(h),team)<(h==='girl'||h==='dog'?26:9))board(h);
    let coming=false;
    for(const h of heroes){
      const a=act(h),b=body(h);if(!a||!b)continue;a.t+=dt;
      if(a.stage==='go'){
        const d=door(h),far=gap(b,d);if(a.t<5&&!(h!=='girl'&&h!=='dog'&&a.t>2.5))coming=true;
        if(!mine(b)){if(a.t>9)delete run.acts[h];continue}
        const v=speed(),near=h==='dog'?.30:.42;
        if((kit.go(b,round1(h,b,d),max(2.9,v+1.2),dt,h==='dog'?.12:.2)&&far<near+.7||far<near||v>.6&&gap(b,team)<1.35||a.t>3.2&&far<2.4)&&(h!=='dog'||far<.6||ground0.clear(b,d)))seat(h,b);
        else if(a.t>9)leave(h)
      }else if(a.stage==='hop'){
        coming=true;if(a.t>=(h==='dog'?F.YOKE:F.HOP)){a.stage='on';a.t=0;emit('sit',{who:h,x:b.x,y:.3,z:b.z});if(h!=='dog')team.jolt=1;if(h===me()&&on('dog'))my.hint=max(my.hint,1)}
      }else if(a.stage==='down'){if(a.t>=F.OFF+.06){delete run.acts[h];if(mine(b))ground(b,a.to)}}
    }
    return coming
  }

  // ---- Off it: hop() to the side, or at once.
  // How far a place is from the boards: nobody is to stand in the middle of the sledge.
  function beside(q){const n=sin(team.h),c=cos(team.h),x=q.x-team.x,z=q.z-team.z,k=clamp(x*n+z*c,-.62,.74);return hypot(x-n*k,z-c*k)}
  // And nobody walks through it: whoever comes against the boards slides along them.
  function solid(dt){
    const n=sin(team.h),c=cos(team.h);
    for(const h of heroes){
      const b=body(h);if(!b||act(h)||!mine(b)||!there(h)||b.perch||b.y>.24)continue;
      const x=b.x-team.x,z=b.z-team.z,k=clamp(x*n+z*c,-.62,.74),dx=x-n*k,dz=z-c*k,d=hypot(dx,dz),R=h==='girl'?.44:.38;if(d>=R)continue;
      const m=min(R-d,3.4*dt),q={x:b.x,y:b.y,z:b.z},s=x*c-z*n<0?-1:1;if(d>.04)ground0.move(q,dx/d*m,dz/d*m,.2);else ground0.move(q,c*s*m,-n*s*m,.2);b.x=q.x;b.z=q.z
    }
  }
  function ground(b,to){
    const p=to||{x:b.x,z:b.z},free=q=>nav.valid(q.x,q.z,.24)&&beside(q)>.46;let q=null;
    for(const k of [0,.3,.6,.9,1.3,1.8])for(let i=0;i<(k?10:1)&&!q;i++){const s={x:p.x+sin(i*PI/5)*k,z:p.z+cos(i*PI/5)*k};if(free(s))q=s}
    q=q||{x:S.home.x,z:S.home.z+1.2};if(gap(b,q)>.02){b.x=q.x;b.z=q.z}
    resetJump(b);b.y=b.floor=floorY;b.v=0;b.pace=b.speed=0;b.goal=null;b.way=[];b.stuck=0;if(b!==girl&&b!==dog)b.low=false;bare(b)
  }
  const bare=b=>{if(!b)return;if(b.fun&&b.fun.sleigh)b.fun=null;if(b.fx&&b.fx.sleigh)b.fx=null;if(b.sleigh){b.tilt=b.bank=b.tumble=b.sink=0;b.sleigh=false}};
  // `h` does not want to any more. Lili just steps out of her harness.
  function leave(h,quick){
    const a=act(h),b=body(h);if(!a)return;const own=mine(b);if(own)who(h,0);
    if(h==='dog'||a.stage==='go'||quick){delete run.acts[h];if(b){bare(b);if(own&&(a.stage!=='go'||beside(b)<.4))ground(b);if(h==='dog'&&a.stage!=='go')unhitched()}}
    else if(a.stage!=='down')hopOff(h);
    if(h===me()&&my.on)quit()
  }
  // No Lili before it. Whoever sits there may wait a little for her.
  function unhitched(){S.rest(team);run.go=run.rolls=run.dive=false;run.t=min(run.t,6);my.t=min(my.t,6);my.goal=null;my.auto=0;run.bent=run.push=0;emit('free',{x:team.x,z:team.z})}
  function hopOff(h){
    const a=act(h),b=body(h),n=sin(team.h),c=cos(team.h),s0=h==='girl'?1:-1,side=[s0,-s0].find(s=>nav.valid(team.x+c*.75*s,team.z-n*.75*s,.24))||s0,z=h==='girl'?-.05:h==='cat'?-.9:.5,x=.72+(h==='cat'?-.1:0);
    a.stage='down';a.t=0;a.from={x:b.x,z:b.z,y:max(0,b.y-floorY),h:b.heading};a.to={x:team.x+c*x*side+n*z,z:team.z-n*x*side+c*z};emit('off',{who:h,x:b.x,y:.2,z:b.z})
  }
  function quit(){my.on='';my.held=my.brake=false;my.lean=0;my.goal=null;walk.roams=false;lens=null}
  // Everybody off. The sledge stays where it is, on every screen.
  function end(){
    if(!run.on)return;for(const h of heroes)if(act(h)&&(mine(body(h))))leave(h);S.rest(team);run.go=false;where(0,2);over()
  }
  // Whoever still sits hops down, also when somebody else has said that it is over.
  function over(){run.on=false;run.rode=time;run.rolls=run.dive=false;run.lap.on=false;balls.clear();run.wreck=!!run.tip;run.gone=run.id;run.goneAt=time;run.tip=null;run.idle=0;team.v=0;for(const h of heroes)if(act(h)&&act(h).stage!=='down'){if(!mine(body(h)))delete run.acts[h];else leave(h,run.wreck||act(h).stage!=='on')}if(my.on)quit()}

  // ---- What I want with my thumb: Lili's player steers her
  function wants(dt){
    if(run.dive)return down(dt);
    if(my.auto>0){my.auto-=dt;if(my.stick>.2)my.auto=0;else return guide.steer(dog,dog.heading,team.v,run.lap.n%W.marks.length,dt,1)}
    if(my.stick>.08){my.goal=null;return {x:my.push.x,z:my.push.z,k:min(1,my.stick*1.08)}}
    return toGoal(dt)
  }
  function toGoal(dt){
    const g=my.goal;if(!g)return null;
    if(gap(dog,g)<.8||(g.t+=dt)>30){my.goal=null;run.rolls=false;return null}
    if((g.look-=dt)<=0){g.look=.5;my.path=ground0.path(dog,[g],round)}
    while(my.path.length>1&&gap(my.path[0],dog)<1.4)my.path.shift();const p=my.path[0]||g,d=gap(dog,g);
    return {x:p.x-dog.x,z:p.z-dog.z,k:clamp(.35+d*.16,0,.95)}
  }
  // Lili by herself, as fast as whoever sits there wants it: the stick up, faster, down, «Тпру!».
  function alone(dt){
    if(my.on&&captain()===me()){
      const f=my.stick>.3?my.push.x*sin(team.h)+my.push.z*cos(team.h):0,side=abs(my.side);
      if(f>.6&&f>side){if(!run.rolls&&!run.crest)roll();run.eager=1}else if(f<-.6&&-f>side){my.back+=dt;if(my.back>.22)run.eager=0}else{my.back=0;run.eager=.8}
    }else run.eager=.8;
    if(!run.rolls)return null;
    if(run.eager===0){team.brake=.1;if(team.v<.25)run.rolls=false;return null}
    if(my.goal)return toGoal(dt);
    if(run.dive)return down(dt);
    // On the top she looks down and waits for the word, but not for ever.
    if(run.crest>0){run.crest-=dt;if(run.crest<=0)dive();return null}
    guide.side=my.on&&me()!=='dog'?my.lean:0;
    const w=guide.steer(dog,dog.heading,team.v,run.lap.n%W.marks.length,dt,run.eager,run.lap.pro?run.lap.got:-1);if(w.cue)emit('squirrel',{x:dog.x,z:dog.z});return round2way(w,dt)
  }
  // Off the way and a wall before her nose: then she looks for the way round, like on any walk. And if the
  // sledge hangs behind a post, she tugs it free.
  const jam={t:0,n:0,path:null,left:0};
  function round2way(w,dt){
    jam.n=max(0,jam.n-dt*.12);
    if(jam.path){while(jam.path.length&&gap(jam.path[0],dog)<.9)jam.path.shift();if(!jam.path.length||(jam.left-=dt)<0){jam.path=null;guide.w=W.find(dog,run.lap.n%W.marks.length)}else{const p=jam.path[0];w.x=p.x-dog.x;w.z=p.z-dog.z;w.k=.6}}
    jam.t=team.v<.9&&w.k>.3?jam.t+dt:max(0,jam.t-dt*2);
    if(jam.t>1.1){
      jam.t=0;jam.n++;jam.path=ground0.path(dog,[W.way[guide.w]],round).slice();jam.left=8;
      if(jam.n>1.8){jam.n=.5;for(const k of [1.5,1.3])for(const a of [0,.8,-.8,1.6,-1.6]){const x=dog.x-sin(dog.heading+a)*k,z=dog.z-cos(dog.heading+a)*k;if(nav.valid(x,z,.3)&&S.inside(x,z)){team.x=x;team.z=z;team.ux=team.uz=0;S.hop(team,1.6);return w}}}
    }
    return w
  }
  // ---- «Съехать!» Down the hill she knows the way by herself: hold on!
  function dive(){run.crest=0;run.dive=true;run.rolls=true;guide.n=-1;guide.reset(dog,W.FOOT);guide.w=W.top+1;emit('dive',{x:dog.x,z:dog.z});return true}
  function down(dt){
    const w=guide.steer(dog,dog.heading,team.v,W.FOOT,dt,1,run.lap.pro?run.lap.got:-1),off=abs(turn(dog.heading,Math.atan2(w.x,w.z)));
    // First round, slowly: her passengers look down.
    if(off>.7)w.k=min(w.k,.5);else team.dive=.2;
    if(guide.w>=W.foot||gap(dog,W.marks[W.FOOT])<1.6||(run.diving=(run.diving||0)+dt)>14){run.dive=false;run.diving=0;guide.n=-1}
    return w
  }
  const word=n=>{if(mine(dog))did(n);else tell(GO,n);return true};
  function did(n){if(n===1){run.rolls=true;run.done=0}else if(n===2)run.rolls=false;else if(n===3&&!run.dive&&run.crest>0)dive()}
  const roll=()=>word(1);
  // Whoever sits there leans with the stick and clings with the yellow button, as long as the arms can do it.
  function leaning(dt){
    let k=0;const sits=my.on&&on(me())&&me()!=='dog';
    if(sits&&run.go)k=clamp(-my.side*1.25,-1,1);
    if(!sits)my.held=false;
    my.grip=S.tire(my.grip,my.held,dt);
    if(my.held&&my.grip<=0){my.held=false;my.tired=true;emit('tired',{who:me(),x:lead().x,z:lead().z})}
    if(my.tired&&my.grip>.4)my.tired=false;
    my.lean+=clamp(k-my.lean,-dt*5,dt*5);if(!my.on&&!my.lean)return;if(me()==='dog')return;
    run.leans[me()]=my.lean;run.holds[me()]=my.held?time:-9;
    if(walk.crew&&(abs(my.lean-my.told)>.34||!my.lean&&my.told||my.held!==my.clung)&&time-my.saidAt>.28){my.told=my.lean;my.clung=my.held;my.saidAt=time;tell(LEAN,heroes.indexOf(me()),my.lean,my.held?1:0)}
  }
  function leansNow(dt){
    const all=aboard().filter(on),people=all.filter(live),bot=all.indexOf('girl')>=0&&!live('girl')?'girl':people.length?'':all[0]||'';let k=0,hold=0;
    for(const h of people){k+=(run.leans[h]||0)*(h==='girl'||people.length===1?1:.6);if(time-(run.holds[h]||-9)<2.2)hold=1}
    if(bot){
      // The girl of the game is a help, not a guardian angel.
      const q=rider.step(team.bal,team.load,botGrip,speed(),dt);botGrip=S.tire(botGrip,q.hold,dt);k+=q.lean*(people.length?.45:1);if(!people.length&&q.hold)hold=1
    }
    run.dreamy=bot&&rider.dreamy>0;run.lean=clamp(k,-1,1);run.hold=hold;run.grip=me()!=='dog'&&my.on?my.grip:bot?botGrip:1;return run.lean
  }

  // ---- On the way
  function drive(dt){
    const own=mine(dog),drives=pilot()===me();
    was.x=team.x;was.z=team.z;
    if(own&&on('dog')){
      team.brake=max(0,team.brake-dt);team.dive=max(0,team.dive-dt);if(drives&&my.brake)team.brake=.1;
      const w=drives&&my.on?wants(dt):!live('dog')?alone(dt):null,b={x:dog.x,z:dog.z,heading:dog.heading};if(w&&!run.go){run.go=true;emit('go',{x:dog.x,z:dog.z})}
      team.push=w&&team.v<w.k*3?1:0;S.pull(team,b,w,dt,nav);dog.x=b.x;dog.z=b.z;dog.heading=b.heading;
      if(team.kerb>0&&!(time-(run.kerbAt||-9)<3.6)){run.kerbAt=time;kerb(dog.x+sin(dog.heading)*1.0,dog.z+cos(dog.heading)*1.0,dog.heading);tell(KERB,run.sign.x,run.sign.z,run.sign.h)}
      if(team.thud){emit('thud',{x:dog.x,z:dog.z,k:team.thud});team.jolt=1;team.thud=0}
    }else{
      // A puppet: how fast she goes is what one sees of her.
      team.v+=(dog.pace-team.v)*(1-exp(-dt*8));if(dog.pace>.6)run.go=true
    }
    S.slide(team,dog,dt,nav,own);if(own)dog.floor=floorY;
    const v=speed();run.way+=v*dt;bend(own,dt);
    // A hump under the runners: the quicker, the higher.
    // Whoever hops right there flies: the arrow a moment before the runners are on it.
    const q=S.overHump(team,was),flies=time-(run.jumped||-9)<.62;if(q&&v>2.2&&run.grow>.6&&S.hop(team,(flies&&v>3.4?3.3:min(2.4,.55*v))+(q.big?.55:0))){run.later=0;emit('lift',{x:team.x,z:team.z,k:v,big:flies&&v>3.4})}
    if(own&&run.grow>.6&&!dog.air&&S.humps.some(q=>gap(q,dog)<.6&&team.v>2.2&&!(run.hump===q&&time-run.humpAt<1)&&(run.hump=q,run.humpAt=time,true)))leap(.5*min(1,team.v/4)+.55);
    if(run.later>0&&(run.later-=dt)<=0)S.hop(team,1.7);
    if(team.land){emit('land',{x:team.x,z:team.z,k:team.land,big:run.peak>.3});if(run.peak>.5&&my.on&&on(me()))deed('sleigh-hop');team.jolt=1;team.land=0;run.peak=0}
    run.peak=max(run.peak||0,team.y);
    // Through the soft heaps: everybody is white for a moment.
    S.heaps.forEach((p,i)=>{if(run.heaps[i]>1.2&&run.grow>.8&&v>1.2&&(gap(p,dog)<.42||gap(p,team)<.5)){run.heaps[i]=-11;run.powder=1;emit('puff',{x:p.x,z:p.z,i:i,k:v})}});
    // Does it go over? The first bends are kind, and whoever has just fallen a few times gets it easier.
    ease=max(0,ease-v*dt/70);leansNow(dt);const side=S.sway(team,run.lean,run.hold,dt,(falls<1&&run.way<60?.86:1)-.09*ease);
    if(side&&judge()&&aboard().some(on)&&!(time-(run.fell||-99)<2)){const n=F.kinds.length,k=(floor(abs(girl.x*37.3+dog.z*91.7+time*7.1))+1+last)%n,q=k===last?(k+1)%n:k,kind=q===F.ANGEL&&!lawn(side,v)?last?0:1:q;last=kind;tip(side,kind,team.x,team.z,team.h,v);tell(TIP,team.x,team.z,team.h,side*(kind+1),v)}
    if(run.tip)return;
    drifting(dt,v);
    if(balls.run(team,.36,v)+balls.run(dog,.24,team.v))run.powder=max(run.powder,.6);
    gates(dt);noises(dt,v);toys(dt)
  }
  // ---- The lap. Lili's owner counts, the others hear it from him.
  const sayLap=(l=run.lap)=>{run.lapAt=time;tell(LAP,l.n,(l.clean?1:0)+(l.pro?2:0)+(l.on?4:0),l.got,round2(l.t),l.laps)};
  const round2=x=>Math.round(x*10)/10;
  function gates(dt){
    const l=run.lap;if(!run.go)return;if(!l.on){l.on=true;l.t=0}l.t+=dt;
    if(l.pro)W.golds.forEach((q,i)=>{if(!(l.got>>i&1)&&(gap(team,q)<.95||gap(dog,q)<.8)){l.got|=1<<i;emit('gold',{x:q.x,z:q.z,n:W.count(l.got)});if(speaker())sayLap()}});
    if(!speaker())return;
    const m=W.marks[l.n];if(gap(dog,m)<W.PASS&&(l.n!==W.CREST||live('dog')||guide.w===W.top&&gap(dog,m)<1)){l.n++;if(l.n>=W.marks.length){sayLap();home1();return}passed(l.n-1);sayLap()}
    else if(walk.crew&&time-(run.lapAt||-9)>5)sayLap()
  }
  function passed(i){
    emit('gate',{x:W.marks[i].x,z:W.marks[i].z,n:i+1,all:W.marks.length});
    if(i===W.CREST){run.crest=live('dog')?0:6.5;run.topAt=time}
  }
  // Home again! Everybody who has sat there all the time has done it.
  function home1(){
    const l=run.lap,paws=W.paws(l),gold=l.pro&&l.clean&&l.got===255&&paws>0,rode=my.on&&on(me())&&my.whole;
    emit('lap',{x:team.x,z:team.z,clean:l.clean,pro:l.pro,gold,t:l.t,got:W.count(l.got),paws,mine:rode});
    if(rode&&l.clean){deed('sleigh-long');pro.grant('sleigh','Санки','sleigh-pro')}
    if(rode&&gold){deed('sleigh-gold');pro.record('sleigh',round2(l.t),true)}
    const n=l.laps+1;run.lap=W.fresh(l.pro);run.lap.laps=n;run.lap.on=true;my.whole=true;my.given={};run.done=time;run.happy=time;guide.n=-1;
    // She stops before her own door. Once more?
    if(!live('dog'))run.rolls=false
  }
  function kerb(x,z,h){run.sign={x,z,h,at:time};emit('kerb',{x,z,who:'dog'})}
  // ---- Snowballs: mine with the pink button, and now and then one of the girl whom nobody plays.
  function toss(h){
    if(!(time-(h===me()?my.ball:threw)>PAUSE))return true;if(h===me())my.ball=time;else threw=time;
    const q=balls.target(h,team.h),b=body(h),n=serial=serial%90+1,x=b.x+sin(team.h+.35)*5,z=b.z+cos(team.h+.35)*5;
    balls.toss(h,q?q.kind:GROUND,q?q.i:0,x,z,n);tell(BALL,heroes.indexOf(h),q?q.kind:GROUND,q?q.i:0,x,z,n);return true
  }
  // My own hero, or, for Lili's player, the one behind her.
  const thrower=()=>me()!=='dog'?on(me())?me():'':on('girl')&&!live('girl')&&mine(girl)?'girl':'';
  function toys(dt){
    if(on('girl')&&!live('girl')&&mine(girl)&&speed()>2&&time-threw>6.5){const q=balls.target('girl',team.h);if(q&&q.d<6.4)toss('girl');else threw=time-5.6}
  }
  // One came back: snow all over us, and a push.
  function struck(d){run.powder=1;team.bv+=(d.n&1?1:-1)*2.6;team.jolt=1}
  // On the screens of the others Lili's bends come out rounder than she ran them. So hers says how hard it
  // pushes them outwards, once when a bend begins and once when it is over.
  function bend(own,dt){
    if(own){
      const k=abs(team.load)<.22?0:team.load,d=abs(k-run.bent);
      if(walk.crew&&(d>.3||!k&&run.bent)&&time-run.bentAt>.26){run.bent=k;run.bentAt=time;if(aboard().some(h=>!mine(body(h))))tell(BEND,k)}
    }else if(time-run.bentAt<1.6)run.push+=(run.bent-run.push)*(1-exp(-dt*11)),team.load=run.push;
    else run.push=team.load
  }
  const deed=id=>{if(my.given[id])return;my.given[id]=true;emit('medal',{id})};
  // A real bend at full speed, one runner in the air, and nobody has fallen: that is worth a medal.
  function drifting(dt,v){
    const d=my.drift,wild=v>3.9&&abs(team.bal)>.62&&team.out>.42;
    if(!d){if(wild&&my.on&&on(me()))my.drift={h:team.h,most:abs(team.bal),out:team.out,t:0};return}
    d.t+=dt;d.most=max(d.most,abs(team.bal));d.out=max(d.out,team.out);d.turned=max(d.turned||0,abs(turn(d.h,team.h)));
    if(abs(team.bal)<.3&&d.t>.3){if(d.turned>.8){emit('drift',{x:team.x,z:team.z,k:d.most});if(d.most>.74&&d.out>.5)deed('sleigh-drift')}my.drift=null}else if(d.t>6)my.drift=null
  }
  // Lili hops, and the sledge comes after her a moment later.
  function leap(k=1){if(dog.air||dog.y>.05)return false;dog.v=3.1*k;dog.air=true;dog.y=floorY+.001;return true}
  let ding=0;
  function noises(dt,v){
    // The bells on her harness swing with every bound.
    ding+=dt*(v<.25?0:.9+v*.62);if(ding>=1){ding-=1;emit('bells',{x:dog.x,z:dog.z,k:clamp(v/5,0,1),n:run.ring=((run.ring||0)+1)%8})}
    run.hiss=(run.hiss||0)-dt;if(run.hiss<=0&&v>1.1){run.hiss=.30;emit('hiss',{x:team.x,z:team.z,k:clamp(v/5.5,0,1),side:abs(team.side)})}
    const b=abs(team.bal);run.squeal=(run.squeal||0)-dt;if(b>S.GREEN&&v>2&&run.squeal<=0){run.squeal=.42;emit('squeal',{x:team.x,z:team.z,k:clamp((b-S.GREEN)/.4,0,1)})}
    if(b>.72&&!run.eek){run.eek=true;emit('eek',{x:team.x,z:team.z,who:on('girl')?'girl':aboard()[0]||'dog'})}else if(b<.4)run.eek=false
  }

  // ---- Over it goes
  // Room for an angel: the girl sits there, the ground is flat, and nothing stands where she stretches out.
  function lawn(side,v){
    const g=gradeAt(team.x,team.z),t={side,x:team.x,z:team.z,h:team.h,v};if(!on('girl')||hypot(g.x,g.z)>.03)return false;F.plan(t,nav);
    const c=t.girl,a=t.face,free=k=>nav.valid(c.x+sin(a)*k,c.z+cos(a)*k,.42);return gap(c,team)>1.45&&free(.5)&&free(0)&&free(-.55)
  }
  function tip(side,kind,x,z,h,v){
    team.x=x;team.z=z;team.h=h;const t=run.tip={t:0,wings:0,side,kind,x,z,h,v,lean:abs(S.bankOf(team)),from:{},at:0};F.plan(t,nav);t.score=F.score(run);
    for(const q of heroes){const b=body(q);if(act(q)&&act(q).stage!=='down'&&b){t.from[q]={x:b.x,z:b.z,y:max(0,b.y-floorY),h:b.heading,slip:q==='dog'?min(1,v/3):0};act(q).stage='on';act(q).t=0}}
    S.rest(team);falls++;ease=min(3,ease+1);run.fell=time;my.clean=0;my.drift=null;my.goal=null;my.auto=0;run.lean=0;run.leans={};run.holds={};run.hold=0;my.lean=0;my.held=my.brake=false;run.later=0;run.lap.clean=false;run.dive=false;run.crest=0;rider.reset();guide.n=-1;balls.balls.length=0
  }
  function tumbled(dt){
    const t=run.tip,a=t.t;
    // Whoever wants to go on pushes the stick: then they hurry.
    const step=dt*((t.t>1.3||t.wings>.6)&&my.on&&(my.stick>.5||my.want)?1.45:1);
    if(t.kind===F.ANGEL&&t.t>=F.REST&&t.wings<F.WINGS){const was=floor(t.wings*2*F.FLAPS/F.WINGS);t.wings+=step;if(floor(t.wings*2*F.FLAPS/F.WINGS)>was)emit('film',{cue:'soft',who:'girl',kind:'angel',x:girl.x,y:girl.y,z:girl.z,side:t.side})}else t.t+=step;
    F.wreck(t,team);
    for(const [at,cue,who] of t.score)if(a<=at&&t.t>at){const b=who&&body(who);emit('film',{cue,who:who||'girl',kind:F.kinds[t.kind],x:b?b.x:team.x,y:b?b.y+.4:.3,z:b?b.z:team.z,side:t.side})}
    if(t.t>=F.LAST){run.tip=null;S.rest(team);my.want=false;run.fell=time;if(mine(dog)&&on('dog')){dog.heading=team.h;dog.x=team.x+sin(team.h)*1.92;dog.z=team.z+cos(team.h)*1.92;S.kerb(dog)}}
  }

  // ---- What of a pose belongs to the body, and what is only drawn over it, see wear() in sled.js
  function wear(b,o){
    b.sleigh=true;b.fun=Object.assign(b.fun&&b.fun.sleigh?b.fun:{sleigh:1},o.f);b.tilt=o.tilt;b.bank=o.bank;b.tumble=o.tumble;b.sink=o.sink;
    const x=b.fx&&b.fx.sleigh?b.fx:b.fx={sleigh:1,white:0,snow:0,spray:0,dizzy:0};x.white=o.white;x.snow=o.snow;x.spray=o.spray>0&&o.spray<1?o.spray:0;x.dizzy=o.dizzy
  }
  function put(b,o){
    b.x=o.x;b.z=o.z;b.y=max(0,o.y)+floorY;b.heading=o.h;b.floor=o.y>.012&&!o.air?max(b.y,floorY+.045):floorY;b.pace=o.pace;b.speed=clamp(o.pace/2.42,0,1);b.air=false;b.v=o.air?o.v||.01:0;b.windup=0;b.impact=o.impact;b.goal=null;if(b.way&&b.way.length)b.way=[]
  }
  function shape(h,o){
    const a=act(h);if(!a||a.stage==='go')return null;
    if(run.tip&&run.tip.from[h])return F.tipped(run,h,o,time);
    if(a.stage==='down')return F.down(h,a,o);
    if(h==='dog'){F.yoke(run,F.fresh(o),time);return o}
    F.fresh(o);return a.stage==='hop'?F.hop(run,h,a,o,time):F.ride(run,h,o,time)
  }
  // The film knows nothing of the bushes on the way: whoever walks in it slides along them.
  function walks(b,o){const p={x:b.x,y:0,z:b.z};if(!ground0.valid(b.x,b.z,.15))return;ground0.move(p,o.x-b.x,o.z-b.z,.17);if(ground0.valid(p.x,p.z,.15)){o.x=p.x;o.z=p.z}else{o.x=b.x;o.z=b.z}}
  function dress(){
    for(const h of heroes){
      const b=body(h),a=act(h);if(!b||!a)continue;const o=shape(h,pose);if(!o){if(b.sleigh)bare(b);continue}
      if(h==='dog'&&!run.tip){
        if(mine(b)){
          if(a.stage==='hop'){const d=door('dog'),k=1-exp(-9*run.dt);const q={x:b.x,y:0,z:b.z};ground0.move(q,(d.x-b.x)*k,(d.z-b.z)*k,.2);b.x=q.x;b.z=q.z;b.heading+=turn(b.heading,team.h)*k;o.f.twist=F.line(a.t,.08,.66);o.f.wag=1}
          b.pace=team.v;b.speed=clamp(team.v/2.42,0,1);b.goal=null}
        else if(a.stage==='hop'){o.f.twist=F.line(a.t,.08,.66)}
      }else if(mine(b)){if(run.tip&&!(o.y>.1))walks(b,o);put(b,o)}
      wear(b,o)
    }
  }
  // The heroes of the others: on my own sledge, as it lies on this very screen.
  function fit(b,h){
    const a=act(h);if(!a||a.stage==='go'||h==='dog'&&!run.tip)return;
    if(!run.tip&&strays(b,8+team.v*2.4)){a.lost=(a.lost||0)+run.dt;if(a.lost>1){delete run.acts[h];bare(b)}return}a.lost=0;
    const o=shape(h,spare);if(o)put(b,o)
  }

  // ---- Every step
  function tick(dt,push=0,input=null){
    if(!(dt>0))return;
    time+=dt;run.dt=dt;my.stick=push;round=run.on&&walk.games&&walk.games.lumps?walk.games.lumps():none;my.push.x=input&&push>.02?input.x:0;my.push.z=input&&push>.02?input.z:0;
    // Left and right for whoever only leans: the thumb itself, or, if nobody tells it, seen along the sledge.
    my.side=!input||push<.05?0:input.a!==undefined?input.a:-(input.x*cos(team.h)-input.z*sin(team.h));
    if(snap)resume();
    trace();if(answers.length){const l=answers;answers=[];for(const [h,stage] of l){const a=act(h);if(mine(body(h))&&(stage===2?run.on&&!!a&&a.stage!=='down'&&a.stage!=='go':!a||a.stage==='down'))who(h,stage)}}
    balls.tick(dt);team.kerb=max(0,(team.kerb||0)-dt);
    run.grow+=clamp((run.on&&on('dog')?1:0)-run.grow,-dt*1.4,dt*1.4);run.powder=max(0,run.powder-dt/1.7);team.jolt=(team.jolt||0)*exp(-dt*7);
    for(let i=0;i<run.heaps.length;i++)run.heaps[i]=min(9,run.heaps[i]+dt);
    if(run.on){
      run.t+=dt;
      if(my.on){my.t+=dt;if(!act(me())){const b=lead();quit();bare(b)}}
      for(const h of heroes){
        const a=act(h),b=body(h);if(!a)continue;
        // Somebody has gone home or away, or a round wants him.
        if(!b||!there(h)&&a.stage!=='down'){delete run.acts[h];bare(b);continue}
        if(mine(b)&&(drafted(h)||h!==me()&&h==='dog'&&ridden()))leave(h,true);
        // Another one plays Lili now, or something has carried her off: the sledge waits for the next one.
        if(h==='dog'&&a.stage==='on'&&!run.tip){a.lost=gap(b,team)>(mine(b)?4:8+team.v*2.4)?(a.lost||0)+dt:0;if(mine(b)?a.lost:a.lost>.7){if(mine(b))who('dog',0);delete run.acts.dog;bare(b);unhitched();if(me()==='dog'&&my.on)quit()}}
        // His own screen says again and again that he walks about somewhere else: his goodbye has got lost.
        if(a.stage==='on'&&!run.tip&&!mine(b)&&walk.crew&&walk.crew.seen){const q=walk.crew.seen(h);if(!q||!strays(q,4+team.v*2.4))a.astray=0;else if(q.at!==a.at){a.at=q.at;a.astray=(a.astray||0)+1}if(a.astray>9){delete run.acts[h];bare(b);if(h==='dog')unhitched();continue}}
        // I play somebody now who sits there already.
        if(h===me()&&!my.on&&a.stage!=='down'&&mine(b))aboard1()
      }
      // A cat who drives by himself needs Lili, and whoever has her now gives her away.
      if(walk.tom&&walk.who==='cat'&&my.on&&(act('dog')?captain()===me():true)&&!live('dog')&&!(act('girl')&&live('girl')))walk.tom.wants=true;
      leaning(dt);
      if(run.tip){tumbled(dt);dress()}
      else{
        const coming=boarding(dt);
        // Lili waits until everybody sits, but a push on the stick does not wait for ever.
        if(!run.go){team.h+=clamp(turn(team.h,run.nose),-dt*2.6,dt*2.6)}
        const wait=coming&&run.t<(my.stick>.5?3.2:5.5)&&!run.go;
        if(on('dog')&&!wait&&!act('dog').lost){drive(dt);if(!run.tip)dress()}else dress()
      }
      if(my.on)walk.roams=!run.tip&&pilot()===me()&&run.go;
      watch(dt);speak()
    }else{
      for(const h of heroes)if(act(h)){const a=act(h),b=body(h);a.t+=dt;if(a.stage!=='down'||!b||a.t>=F.OFF+.06){delete run.acts[h];if(b&&mine(b))ground(b,a.to);else bare(b)}}
      dress();idle(dt)
    }
    solid(dt);
    // The body of my own hero after a change of heroes: nothing of the ride may stay on it.
    for(const h of heroes){const b=body(h);if(b&&b.sleigh&&!act(h))bare(b)}
    shoot(dt)
  }
  // Is there still anybody? Without a driver it stands, and after a moment it is over.
  function watch(dt){
    const v=speed(),any=heroes.some(h=>act(h)&&live(h));my.still=v<.22&&(my.stick<.12||!live('dog')&&my.back>.22)&&!run.tip&&!my.brake&&(!run.rolls||live('dog'))?my.still+dt:0;
    // She pushes and pushes against something and does not get on: then one may get off as well.
    my.stuck=v<.3&&my.stick>=.12&&live('dog')&&!run.tip&&!my.brake&&run.go?(my.stuck||0)+dt:0;if(my.stuck>2.5)my.still=max(my.still,1);
    my.gauge=max(0,my.gauge-dt);if(v>1.6)my.gauge=1.1;
    lost=any?0:lost+dt;
    if(speaker()&&lost>2.2&&v<.4||lost>7){end();return}
    // Lili's own screen has fallen silent. Then it stands where it is.
    if(!speaker()&&time-heard>7){over();run.gone=0}
    // Nobody pulls, because nobody has come: whoever sits there alone gets off by and by.
    if(!act('dog')&&my.on&&my.t>16&&run.t>16&&speaker())end();
    // They stand, and nobody touches anything any more: she has waited long enough.
    if(my.on&&my.still>28&&captain()===me())end()
  }
  function speak(){
    if(!speaker())return;heard=time;if(!walk.crew||time-said<beat)return;said=time;
    const mask=heroes.reduce((n,h,i)=>n|(act(h)&&act(h).stage!=='down'?1<<i:0),0);
    where(mask,run.tip?1:0)
  }
  // Nobody wants it: when no one is near and nobody looks it is back beside the porch.
  function idle(dt){
    if(S.road(team.x,team.z)&&hosts()){Object.assign(team,{x:S.home.x,z:S.home.z,h:S.home.h});where(0,2)}
    run.idle+=dt;if(late>0&&(late-=dt)<=0&&hosts())where(0,2);
    if(run.idle<50||gap(team,S.home)<.5||!hosts())return;
    const all=heroes.filter(there).map(body).filter(b=>b);if(all.some(b=>gap(b,team)<13||gap(b,S.home)<7)){run.idle=46;return}
    const c=walk.lens,a=lead();if(c&&gap(a,team)<34&&(team.x-c.x)*(a.x-c.x)+(team.z-c.z)*(a.z-c.z)>0){run.idle=46;return}
    Object.assign(team,{x:S.home.x,z:S.home.z,h:S.home.h});where(0,2)
  }
  const hosts=()=>!walk.crew||walk.crew.host()===me();

  // ---- What the others say
  function hear(h,kind,...v){
    if(h===me())return;
    if(kind===WHO){
      const q=heroes[v[0]],b=q&&body(q);if(!b||mine(b))return;const a=act(q);
      if(v[1]===0){if(a){if(q==='dog'||a.stage==='go'){delete run.acts[q];bare(b);if(q==='dog'&&a.stage!=='go'&&!run.tip)unhitched()}else if(a.stage!=='down')hopOff(q)}return}
      if(!run.on){if(past(v[2]))return;begin(undefined,0,0,v[2]);heard=time}else run.id=min(run.id,v[2]);
      if(v[1]===1){if(!a||a.stage==='down')run.acts[q]={stage:'go',t:0}}
      else if(!a||a.stage==='go'||a.stage==='down'){run.acts[q]={stage:'go',t:0};seat(q,b)}
    }else if(kind===STATE){
      const [x,z,h1,,mask,code,id]=v;
      if(code===2){if(run.on&&(id!==run.id||act('dog')&&mine(dog)&&on('dog')))return;if(run.on)over();run.gone=id;run.goneAt=time;if(gap(team,{x,z})>.02||abs(turn(team.h,h1))>.02)Object.assign(team,{x,z,h:h1});run.idle=0;return}
      if(run.on&&speaker())return;
      if(!run.on&&past(id))return;heard=time;if(!run.on){begin(x,z,h1,id);run.t=9;run.go=true}else run.id=min(run.id,id);
      if(!run.tip&&!code){
        const d=gap(team,{x:x+sin(h1)*v[3]*.2,z:z+cos(h1)*v[3]*.2});if(d>2.6||v[3]<.3&&d>.25){team.x=x;team.z=z;team.h=h1}
      }
      heroes.forEach((q,i)=>{
        const b=body(q),a=act(q),is=!!(mask>>i&1);if(!b)return;
        // Mine: he does not know yet what I have said, so I say it again.
        if(mine(b)){if(q===me()||a){if(!!a&&a.stage!=='down'&&a.stage!=='go'&&!is&&a.t>1.6)reply(q,2);else if(!a&&is)reply(q,0)}else if(is)reply(q,0);return}
        if(is&&!a){run.acts[q]={stage:'on',t:0}}else if(!is&&a&&a.stage!=='down'&&(a.t>2||a.stage==='on'&&a.t>1.6))delete run.acts[q],bare(b)
      })
    }else if(kind===TIP){
      if(!run.on||run.tip||time-(run.fell||-99)<1)return;last=abs(v[3])-1;heard=time;tip(sign(v[3]),clamp(abs(v[3])-1,0,F.kinds.length-1),v[0],v[1],v[2],v[4])
    }else if(kind===BEND){run.bent=clamp(v[0],-1.9,1.9);run.bentAt=time}
    else if(kind===LEAN){const q=heroes[v[0]];if(q){run.leans[q]=clamp(v[1],-1,1);run.holds[q]=v[2]?time:-9}}
    else if(kind===GO){if(mine(dog)&&run.on&&!run.tip)did(v[0])}
    else if(kind===LAP){if(run.on&&!speaker())heardLap(v)}
    else if(kind===BALL){const q=heroes[v[0]];if(q&&q!==me())balls.toss(q,v[1],v[2],v[3],v[4],v[5])}
    else if(kind===KERB)kerb(v[0],v[1],v[2])
    else if(kind===JUMP&&run.on&&!run.tip)hopped()
  }
  function heardLap([n,flags,got,t,laps]){
    const l=run.lap;if(laps<l.laps||laps===l.laps&&n<l.n&&!(flags&2)===!l.pro)return;
    const was=laps===l.laps?l.n:0;Object.assign(l,{clean:!!(flags&1),pro:!!(flags&2),on:!!(flags&4),got:laps===l.laps?l.got|got:got,t,laps});
    if(n>=W.marks.length){l.n=n;home1();return}l.n=n;if(n>was)passed(n-1);if(n<W.CREST+1)run.crest=0
  }
  // Whoever comes sees it where it stands, and the ride in the middle of it.
  function greet(){if(run.on){for(const h of heroes)if(on(h)&&mine(body(h)))who(h,2);said=-9;if(speaker())sayLap()}else if(gap(team,S.home)>.05)late=.6}

  // ---- The walk was stopped. Whoever only plays another one of us now rides on: resume() sees that in the next step.
  function release(){
    if(!run.on||!my.on&&!heroes.some(h=>act(h)&&mine(body(h))&&!live(h))){if(my.on)quit();return}
    if(!my.on)return;
    snap={t:time,me:me(),acts:{},v:team.v,gear:team.gear,tip:run.tip,go:run.go,rolls:run.rolls,at:{x:team.x,z:team.z,h:team.h},places:{}};
    for(const h of heroes){const a=act(h),b=body(h);if(!a||!mine(b))continue;snap.acts[h]=a;snap.places[h]={x:b.x,z:b.z,heading:b.heading};delete run.acts[h];if(a.stage==='go'&&beside(b)>.4)bare(b);else ground(b)}
    run.tip=null;quit();team.v=0
  }
  function resume(){
    const q=snap;snap=null;
    if(run.on&&time-q.t<.25&&me()!==q.me&&q.acts[me()]&&mine(lead())&&!q.tip){
      for(const h in q.acts){const b=body(h),p=q.places[h];if(!mine(b))continue;run.acts[h]=Object.assign(q.acts[h],{stage:q.acts[h].stage==='go'?'go':'on'});b.x=p.x;b.z=p.z;b.heading=p.heading;b.goal=null;b.way=[]}
      Object.assign(team,q.at);team.v=q.v;team.gear=q.gear;run.go=q.go;run.rolls=q.rolls||live('dog')!==true&&q.go;aboard1();return
    }
    for(const h in q.acts)if(mine(body(h)))who(h,0);
    if(!heroes.some(h=>act(h)&&live(h))){S.rest(team);where(0,2);over()}
  }

  // ---- The lens
  const view=(id,x,z,yaw,far,y,high,free)=>{
    if(!lens||lens.key!==id)lens={key:id,id:'sleigh'+(++film)+id,x,z,yaw,far,y,high,free:false,own:true,melt:false,soft:false};
    const k=1-exp(-(run.dt||.016)*6);lens.far+=(far-lens.far)*k;lens.y+=(y-lens.y)*k;lens.high+=(high-lens.high)*k;lens.x=x;lens.z=z;lens.yaw=yaw;lens.free=!!free;return lens
  };
  // The side of the sledge that has more room before it, seen from ahead.
  function front(){
    if(run.eye&&run.eye.n===run.n)return run.eye.a;let best=team.h+.6,most=-1;
    for(const k of [.42,-.42,.8,-.8,.2,1.4,-1.4]){const a=run.nose+k,x=team.x+sin(run.nose)*1.0,z=team.z+cos(run.nose)*1.0;let d=.4;for(;d<4.6;d+=.3)if(!nav.valid(x+sin(a)*d,z+cos(a)*d,.2))break;const n=min(d,4.2)-abs(abs(k)-.42)*.5;if(n>most+1e-6){most=n;best=a}}
    run.eye={n:run.n,a:best};return best
  }
  function shoot(){
    if(!my.on||!run.on||!act(me())){lens=null;return}
    const t=run.tip,v=speed(),s=sin(team.h),c=cos(team.h);
    if(t){
      const g=act('girl')?t.girl:t[me()]||t.girl,e=t.t,lies=t.kind===F.ANGEL&&!!act('girl'),near=lies?F.go(e,.05,.4):F.go(e,.2,1.1),x=F.mix(team.x+s*.4,g.x,near),z=F.mix(team.z+c*.4,g.z,near),a=t.face,flat=lies?F.go(e,.1,.45)*(1-F.go(e,.55,.95)):0,
        // Nearer still while she is licked: that is the picture one keeps.
        kiss=act('girl')&&act('dog')?F.go(e,F.LICK[0]-.2,F.LICK[0]+.35)*(1-F.go(e,F.BACK-.12,F.BACK+.18)):0;
      view('fall'+run.n,x+sin(a)*.2,z+cos(a)*.2,PI+PI-a-.22*t.side,F.mix(F.mix(3.5,2.35,near),1.6,flat)-.62*kiss,F.mix(F.mix(.55,.52,near),.22,flat),F.mix(F.mix(1.35,.98,near),1.9,flat));return
    }
    const coming=!run.go&&(!on('dog')||heroes.some(h=>act(h)&&(act(h).stage==='go'||act(h).stage==='hop'))||run.t<2.0);
    if(coming&&run.t<7&&my.t<7&&!run.rolls){
      // Whoever is still on the way there goes on seeing where he walks.
      if(gap(lead(),team)>2.7&&act(me()).stage==='go'){lens=null;return}
      const a=front();view('yoke'+run.n,team.x+s*.85,team.z+c*.85,2*PI-a,3.25,.55,1.12);return
    }
    // Not higher than this: over the roof of the shed the lens would forget that there is a wall.
    const mid=me()==='dog'?1.05+.08*v:.85+.10*v,fast=clamp(v/S.TOP,0,1);
    {const slip=run.dive?1:0;view('ride'+run.n+(run.fell||0),team.x+s*mid,team.z+c*mid,PI-team.h,3.35+1.2*fast+.5*slip,.36,2.08+.18*fast+.12*slip,pilot()===me()&&run.go)}
  }

  // The arrow: Lili hops, and right before a hump the whole sledge flies. Whoever sits behind may say when.
  function jump(){
    if(!my.on)return false;if(run.tip||!on(me())||!on('dog')||!run.go)return true;
    if(time-(my.jumpAt||-9)<.7)return true;my.jumpAt=time;tell(JUMP,1);
    if(!mine(dog)){run.jumped=time;emit('hold',{who:me(),x:lead().x,z:lead().z})}else hopped();return true
  }
  function hopped(){run.jumped=time;run.later=.30;if(mine(dog)&&leap(.85))emit('jump',{x:dog.x,z:dog.z})}

  // ---- What the button says
  const at={x:0,z:0},go={id:'sleigh-go',ride:true,label:'Запрягай!',icon:'sleigh',at,range:2.7,bias:-.4,tap:call};
  function offers(){
    if(!ready())return none;at.x=team.x;at.z=team.z;const d=gap(lead(),team);
    if(!run.on){// Right beside it, and only if nothing else is going on: whoever builds a snowman goes on with that.
      const other=walk.games&&walk.games.wish?walk.games.wish(1):null,near=other&&other.id!=='sleigh'?(other.rank===0?1.0:gap(other.at,team)<12?2.3:2.7):time-(run.rode||-99)<90?1.5:2.7;
      if(d<near&&lili()&&!ridden()||d<near&&ridden()&&walk.who==='cat'&&!walk.crew)return Object.assign(go,{label:'Запрягай!',icon:'sleigh',range:2.7,bias:-.4,hop:0,soon:false}),[go];return none}
    if(act(me())||run.tip)return none;
    if(me()==='dog')return !act('dog')&&d<15&&!ridden()?(Object.assign(go,{label:'Запрягай!',icon:'sleigh',range:15,bias:-20,hop:3,soon:true}),[go]):none;
    if(speed()<3.4&&d<3)return Object.assign(go,{label:'Садись!',icon:'sleigh-sit',range:3,bias:-6,hop:2,soon:true}),[go];
    return none
  }
  const mid={id:'',label:'',icon:'',at:null,hop:0},hold={down(){if(my.tired)return;my.held=true;emit('hold',{who:me(),x:lead().x,z:lead().z})},up(){my.held=false}};
  const stop1={down(){my.brake=true;my.auto=0;emit('whoa',{x:dog.x,z:dog.z,k:team.v})},up(){my.brake=false}};
  const say=(id,label,icon,tap,hop=0,more=null)=>{mid.id=id;mid.label=label;mid.icon=icon;mid.at=lead();mid.hop=hop;delete mid.tap;delete mid.hold;if(more)mid.hold=more;else mid.tap=tap;return mid};
  function start(){my.auto=1.5;roll();emit('hup',{x:dog.x,z:dog.z});return true}
  const slide1=()=>{if(me()==='dog'&&mine(dog)){run.crest=1;return dive()}return word(3)};
  // Lili's player stands on the top himself: the button is there as long as he looks down.
  const atTop=()=>!run.dive&&on('dog')&&(live('dog')?run.lap.n===W.FOOT&&my.still<6&&gap(dog,W.crest)<3.6:run.crest>0);
  function prompt(){
    if(!my.on)return null;const a=act(me()),drives=pilot()===me(),boss=captain()===me();
    if(run.tip)return say('sleigh-up','Ещё!','sleigh',()=>{my.want=true;return true});
    if(!a||a.stage!=='on'||!act('dog')&&me()==='dog')return say('sleigh-wait','Запрягай!','sleigh',()=>true);
    if(!on('dog')&&act('dog'))return say('sleigh-wait','Запрягай!','sleigh',()=>true);
    if(!on('dog'))return say('sleigh-off','Слезть','sleigh-off',()=>{leave(me());return true});
    if(atTop()&&(boss||me()==='girl'))return say('sleigh-dive','Съехать!','sleigh-down',slide1,2);
    if(boss&&!run.go)return say('sleigh-start','Поехали!','sleigh',start,1);
    if(my.still>.6&&boss&&run.done&&time-run.done<11&&run.lap.laps%2)return say('sleigh-again','Ещё круг!','sleigh-lap',start,1);
    if(my.still>.8)return boss?say('sleigh-off','Приехали!','sleigh-off',()=>{end();return true}):say('sleigh-off','Слезть','sleigh-off',()=>{leave(me());return true});
    // Lili's player is home again: that is the moment to get off. Whoever runs on has the brake back at once.
    if(me()==='dog'&&run.done&&time-run.done<6)return say('sleigh-off','Приехали!','sleigh-off',()=>{end();return true},1);
    if(me()==='dog')return say('sleigh-whoa','Тпру!','sleigh-whoa',null,abs(team.bal)>S.GREEN?3:0,stop1);
    if(my.tired)return say('sleigh-tired','Руки устали!','sleigh-tired',()=>true);
    return say('sleigh-lean','Держись!','sleigh-lean',null,abs(team.bal)>S.GREEN?3:0,hold)
  }
  // The pink button: a snowball in the middle of the ride. Lili's player asks the girl for one.
  const ball={id:'sleigh-ball',to:'',label:'Снежок!',icon:'snow',tap(){const h=thrower();return !!h&&toss(h)}};
  // And whoever stands gets off with it, whatever the yellow one offers.
  const down1={id:'sleigh-down1',to:'',label:'Слезть',icon:'sleigh-off',tap(){if(captain()===me())end();else leave(me());return true}};
  function pink(){
    if(!my.on||run.tip||!on(me())||!on('dog'))return null;if(my.still>.8||!run.go)return down1;if(!thrower())return null;const ask=me()==='dog';ball.id=ask?'sleigh-ask':'sleigh-ball';ball.label=ask?'Кидай!':'Снежок!';return ball
  }
  // Both see how far it leans over: whoever runs before it and whoever sits on it.
  const leans=()=>my.on&&on(me())&&on('dog')&&!run.tip&&aboard().length>0;
  const G=S.GREEN/2,D=S.RED/2,scale={value:.5,from:.5-G,to:.5+G,warm:[[.5-D,.5-G],[.5+G,.5+D]],hot:[[0,.5-D],[.5+D,1]],icon:'sleigh-lean'};
  function gauge(){if(!leans()||!(my.gauge>0))return null;scale.value=clamp(.5-.5*team.bal,0,1);return scale}
  const dream={id:'sleigh',icon:'sleigh',at:team,rank:2,say:'',quiet:false};
  function wish(){
    dream.quiet=!!my.on;dream.rank=2;dream.say='Санки ждут! Лили, запрягайся!';
    if(my.on){dream.rank=0;dream.at=run.lap.on&&run.rolls&&!(run.done&&time-run.done<8)?W.marks[run.lap.n%W.marks.length]:team;return dream}
    dream.at=team;
    if(run.on&&me()==='dog'&&!act('dog')&&ready()){dream.rank=0;dream.say='Лили зовут в упряжку!';return dream}
    return run.on?null:dream
  }
  function tap(p){
    if(!my.on)return false;if(run.tip){my.want=true;return true}
    if(captain()===me()&&p&&!run.dive&&S.inside(p.x,p.z)&&mine(dog)){my.goal={x:p.x,z:p.z,t:0,look:0};my.auto=0;if(!live('dog'))roll()}
    return true
  }
  const felt=[{x:0,y:.3,z:0,r:54,tap(){walk.send(door(me()),call)}}];
  function things(){if(run.on||!ready()||!lili())return none;felt[0].x=team.x;felt[0].z=team.z;return gap(lead(),team)<17?felt:none}
  const lies=[{x:0,z:0,r:.5},{x:0,z:0,r:.4}];
  function lumps(){if(run.on)return none;const s=sin(team.h),c=cos(team.h);lies[0].x=team.x-s*.25;lies[0].z=team.z-c*.25;lies[1].x=team.x+s*.42;lies[1].z=team.z+c*.42;return lies}
  function has(b){for(const h of heroes)if(act(h)&&body(h)===b)return true;return false}
  const card=()=>({id:'sleigh',title:'Санки с Лили',icon:'sleigh',ticket:'sleigh',at:door(me()),then:call,off:my.on||!lili()?'busy':''});
  const star=()=>({id:'sleigh-pro',title:'Санки: на время',icon:'sleigh-pro',pro:true,ticket:'pro',at:door(me()),then:callPro,off:!pro.open('sleigh')?'Сначала круг без падений!':my.on||run.on||!lili()?'busy':''});
  return {run,my,time:()=>time,guide,rider,offers,prompt,pink,wish,has,tick,tap,hear,greet,gone:h=>leave(h,true),release,fit,lumps,things,call,callPro,end,gauge,tip,dive:slide1,toss,
    busy:()=>!!my.on,jump,
    view:()=>lens,menu:()=>[card(),star()],loose:()=>run.on&&(!!act('dog')||!!act('girl')),still:()=>!!my.on,
    nameless:b=>run.on&&(run.go||!!run.tip)&&has(b),post:b=>run.on&&has(b)?run.start:null}
}
