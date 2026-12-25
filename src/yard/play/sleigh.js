import {floorY} from '../layout.js';
import {clamp,turn} from '../../navigation.js';
import {resetJump} from '../../leap.js';
import * as S from './sleigh-run.js';
import * as F from './sleigh-films.js';

// «Санки»: Lili pulls the wooden sledge through the snowy yard. Rules only: no three, no page, no sound,
// Node plays them. How it runs is in sleigh-run.js, how everybody looks on it in sleigh-films.js.
//
// One sledge for everybody. Whoever presses gets on, Lili is harnessed, the friends led by the game
// come along by themselves, others with the same button, also while it drives slowly past. Who drives:
// Lili's player, else the girl's, else a cat's. The others lean against the bend.
//
// Over the network. The body of each hero has its owner, as everywhere in the yard, see crew.js: he says
// when he gets on and off. Lili's owner moves her; the sledge hangs on her rope on every screen by itself
// and is only put right by his word now and then. When it goes over, whoever owns the girl says so once,
// and every screen plays the same film. A cat who drives alone asks for Lili, like the one on her back.
const {PI,sin,cos,abs,min,max,hypot,exp,sign,floor}=Math;
const heroes=['girl','dog','cat','red'],none=[],gap=(a,b)=>hypot(a.x-b.x,a.z-b.z);
const beat=1.2,LONG=120;
// Numbers go over the network: new ones to the end.
const WHO=1,STATE=2,TIP=3,LEAN=4,JUMP=5,BEND=6;
export const sleighMedals=[
  {id:'sleigh-long',name:'Каюр',hint:'Объезжай на санках весь двор и ни разу не упади!',icon:'sleigh'},
  {id:'sleigh-drift',name:'Крутой занос',hint:'На полном ходу круто поверни санки и удержись!',icon:'sleigh-lean'},
  {id:'sleigh-hop',name:'Летучие санки',hint:'Разгонись и нажми стрелку прямо перед снежным бугорком!',icon:'sleigh-hop'}
];

export function makeSleigh({walk,nav:ground0,season='winter',emit=()=>{},tell=()=>{},taken=()=>false,bodyOf,rounds=null,random=Math.random}){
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
  const run={on:false,id:0,gone:0,goneAt:-9,n:0,t:0,bent:0,bentAt:-9,push:0,team,acts:{},leans:{},lean:0,tip:null,grow:0,powder:0,heaps:S.heaps.map(()=>9),start:{x:0,z:0},way:0,idle:0};
  // What I do: '' or 'ride'. `goal`: a finger on the ground, `auto`: a tap on «Поехали!».
  const my={on:'',t:0,stick:0,push:{x:0,z:0},side:0,held:false,lean:0,hand:0,told:0,saidAt:0,goal:null,path:none,auto:0,still:0,clean:0,drift:null,gauge:0,hint:0,given:{}};
  const pose=F.pose(),spare=F.pose(),spot={x:0,z:0},was={x:0,z:0};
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
  // Who drives, and whose word it is whether it goes over.
  const pilot=()=>on('dog')&&live('dog')?'dog':['girl','cat','red'].find(h=>on(h)&&live(h))||'';
  const judge=()=>mine(body(on('girl')?'girl':'dog'));
  const speaker=()=>act('dog')?mine(dog):heroes.find(h=>act(h)&&live(h))===me();
  const speed=()=>hypot(team.ux,team.uz);
  // Every ride has a number. A word about a ride that is over comes too late and must not begin it again.
  const who=(h,stage)=>tell(WHO,heroes.indexOf(h),stage,run.id),where=(mask,code)=>tell(STATE,team.x,team.z,team.h,mask?team.v:0,mask,code,run.id);
  const past=id=>id===run.gone&&time-run.goneAt<4;

  // ---- Is my hero free to do it, and is there a Lili for it?
  function ready(){
    const a=lead();
    return !my.on&&!walk.over&&mine(a)&&!a.perch&&!a.air&&a.y<.3&&!walk.treasure&&there(me())&&!(walk.tom&&walk.tom.arc&&a===cat)&&!(walk.hunt&&walk.hunt.on)&&!(walk.car&&walk.car.riding())&&!drafted(me())
  }
  const lili=()=>on('dog')||me()==='dog'||!ridden()&&(led('dog')&&gap(dog,team)<34||live('dog')&&!taken(dog)&&gap(dog,team)<34);

  // ---- «Запрягай!»
  function call(){
    if(!ready())return false;
    if(walk.busy())walk.stop();if(walk.tom&&walk.tom.on&&walk.who==='cat')walk.tom.alight();
    if(!run.on)begin();else if(act(me()))return false;
    board(me());my.on='ride';my.t=0;my.clean=0;my.given={};my.goal=null;my.auto=0;my.drift=null;my.hint=0;emit('call',{x:team.x,z:team.z,who:me()});return true
  }
  function begin(x,z,h,id){
    run.on=true;run.id=id||1+floor(random()*9998);run.n++;run.t=0;run.acts={};run.leans={};run.lean=0;run.tip=null;run.way=0;run.go=false;run.bent=run.push=0;run.bentAt=-9;S.rest(team);if(x!==undefined){team.x=x;team.z=z;team.h=h}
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
        if(kit.go(b,round1(h,b,d),max(2.9,v+1.2),dt,h==='dog'?.12:.2)&&far<near+.7||far<near||v>.6&&gap(b,team)<1.35||a.t>3.2&&far<2.4)seat(h,b);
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
  function unhitched(){S.rest(team);run.go=false;run.t=min(run.t,6);my.t=min(my.t,6);my.goal=null;my.auto=0;run.bent=run.push=0;emit('free',{x:team.x,z:team.z})}
  function hopOff(h){
    const a=act(h),b=body(h),n=sin(team.h),c=cos(team.h),s0=h==='girl'?1:-1,side=[s0,-s0].find(s=>nav.valid(team.x+c*.75*s,team.z-n*.75*s,.24))||s0,z=h==='girl'?-.05:h==='cat'?-.9:.5,x=.72+(h==='cat'?-.1:0);
    a.stage='down';a.t=0;a.from={x:b.x,z:b.z,y:max(0,b.y-floorY),h:b.heading};a.to={x:team.x+c*x*side+n*z,z:team.z-n*x*side+c*z};emit('off',{who:h,x:b.x,y:.2,z:b.z})
  }
  function quit(){my.on='';my.held=false;my.hand=my.lean=0;my.goal=null;walk.roams=false;lens=null}
  // Everybody off. The sledge stays where it is, on every screen.
  function end(){
    if(!run.on)return;for(const h of heroes)if(act(h)&&(mine(body(h))))leave(h);S.rest(team);run.go=false;where(0,2);over()
  }
  // Whoever still sits hops down, also when somebody else has said that it is over.
  function over(){run.on=false;run.wreck=!!run.tip;run.gone=run.id;run.goneAt=time;run.tip=null;run.idle=0;team.v=0;for(const h of heroes)if(act(h)&&act(h).stage!=='down'){if(!mine(body(h)))delete run.acts[h];else leave(h,run.wreck||act(h).stage!=='on')}if(my.on)quit()}

  // ---- What I want with my thumb
  function wants(dt){
    if(my.auto>0){my.auto-=dt;if(my.stick>.2)my.auto=0;else return {x:sin(team.h),z:cos(team.h),k:1}}
    if(my.stick>.08){my.goal=null;return {x:my.push.x,z:my.push.z,k:min(1,my.stick*1.08)}}
    const g=my.goal;if(!g)return null;
    if(gap(dog,g)<.8||(g.t+=dt)>24){my.goal=null;return null}
    if((g.look-=dt)<=0){g.look=.5;my.path=ground0.path(dog,[g],round)}
    while(my.path.length>1&&gap(my.path[0],dog)<1.4)my.path.shift();const p=my.path[0]||g,d=gap(dog,g);
    return {x:p.x-dog.x,z:p.z-dog.z,k:clamp(.35+d*.16,0,.95)}
  }
  // Who sits there leans with the stick, and whoever holds the yellow button leans against it by himself.
  function leaning(dt){
    let k=0;const drives=pilot()===me();
    if(my.on&&on(me())){
      if(!drives&&me()!=='dog')k=clamp(-my.side*1.25,-1,1);
      if(my.held&&!(me()==='dog'&&on('girl')&&live('girl'))){
        // To the side where it is needed, and it stays that side as long as the finger lies there.
        if(!my.hand)my.hand=abs(team.bal)>.10?-sign(team.bal):abs(team.load)>.08?-sign(team.load):0;k=my.hand||0;
        if(my.hand&&team.bal*my.hand>.55)k*=.35
      }else my.hand=0
    }
    my.lean+=clamp(k-my.lean,-dt*5,dt*5);if(!my.on&&!my.lean)return;
    run.leans[me()]=my.lean;
    if(walk.crew&&(abs(my.lean-my.told)>.34||!my.lean&&my.told)&&time-my.saidAt>.28){my.told=my.lean;my.saidAt=time;tell(LEAN,heroes.indexOf(me()),my.lean)}
  }
  let balance=0;
  function leansNow(dt){
    // The girl of the game sees it coming, only a little late, and not with all her weight.
    const free=on('girl')&&!live('girl')||!on('girl')&&aboard().some(h=>!live(h)&&on(h)),to=free&&abs(team.bal)>.34?-sign(team.bal)*.40:0;balance+=(to-balance)*(1-exp(-dt*3.2));
    let k=free?balance:0;for(const h of heroes)if(on(h)&&live(h))k+=run.leans[h]||0;run.lean=clamp(k,-1,1);return run.lean
  }

  // ---- On the way
  function drive(dt){
    const own=mine(dog),who=pilot(),drives=who===me();
    was.x=team.x;was.z=team.z;
    if(own&&on('dog')){
      const w=drives&&my.on?wants(dt):null,b={x:dog.x,z:dog.z,heading:dog.heading};if(w&&!run.go){run.go=true;emit('go',{x:dog.x,z:dog.z})}
      team.push=w&&team.v<w.k*3?1:0;S.pull(team,b,w,dt,nav);dog.x=b.x;dog.z=b.z;dog.heading=b.heading;
      if(team.thud){emit('thud',{x:dog.x,z:dog.z,k:team.thud});team.jolt=1;team.thud=0}
    }else{
      // A puppet: how fast she goes is what one sees of her.
      team.v+=(dog.pace-team.v)*(1-exp(-dt*8));if(dog.pace>.6)run.go=true
    }
    S.slide(team,dog,dt,nav,own);if(own)dog.floor=floorY;
    const v=speed();run.way+=v*dt;bend(own,dt);
    // A hump under the runners: the quicker, the higher.
    // Whoever hops right there flies: the arrow a moment before the runners are on it.
    const q=S.overHump(team,was),flies=time-(run.jumped||-9)<.62;if(q&&v>2.2&&run.grow>.6&&S.hop(team,flies&&v>3.4?3.3:min(2.4,.55*v))){run.later=0;emit('lift',{x:team.x,z:team.z,k:v,big:flies&&v>3.4})}
    if(own&&run.grow>.6&&!dog.air&&S.humps.some(q=>gap(q,dog)<.6&&team.v>2.2&&!(run.hump===q&&time-run.humpAt<1)&&(run.hump=q,run.humpAt=time,true)))leap(.5*min(1,team.v/4)+.55);
    if(run.later>0&&(run.later-=dt)<=0)S.hop(team,1.7);
    if(team.land){emit('land',{x:team.x,z:team.z,k:team.land,big:run.peak>.3});if(run.peak>.5&&my.on&&on(me()))deed('sleigh-hop');team.jolt=1;team.land=0;run.peak=0}
    run.peak=max(run.peak||0,team.y);
    // Through the soft heaps: everybody is white for a moment.
    S.heaps.forEach((p,i)=>{if(run.heaps[i]>1.2&&run.grow>.8&&v>1.2&&(gap(p,dog)<.42||gap(p,team)<.5)){run.heaps[i]=-11;run.powder=1;emit('puff',{x:p.x,z:p.z,i:i,k:v})}});
    // Does it go over? The first bends are kind, and whoever has just fallen a few times gets it easier.
    ease=max(0,ease-v*dt/70);const side=S.sway(team,leansNow(dt),dt,(falls<1&&run.way<60?.84:1)-.16*ease);
    if(side&&judge()&&aboard().some(on)&&!(time-(run.fell||-99)<2)){const k=(floor(abs(girl.x*37.3+dog.z*91.7+time*7.1))+1+last)%3,kind=k===last?(k+1)%3:k;last=kind;tip(side,kind,team.x,team.z,team.h,v);tell(TIP,team.x,team.z,team.h,side*(kind+1),v)}
    if(run.tip)return;
    drifting(dt,v);
    if(my.on&&on(me())&&run.go){my.clean+=v*dt;if(my.clean>LONG)deed('sleigh-long')}
    noises(dt,v)
  }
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
    const b=abs(team.bal);if(b>.78&&!run.eek){run.eek=true;emit('eek',{x:team.x,z:team.z,who:on('girl')?'girl':aboard()[0]||'dog'})}else if(b<.4)run.eek=false
  }

  // ---- Over it goes
  function tip(side,kind,x,z,h,v){
    team.x=x;team.z=z;team.h=h;const t=run.tip={t:0,side,kind,x,z,h,v,lean:abs(S.bankOf(team)),from:{},at:0};F.plan(t,nav);t.score=F.score(run);
    for(const q of heroes){const b=body(q);if(act(q)&&act(q).stage!=='down'&&b){t.from[q]={x:b.x,z:b.z,y:max(0,b.y-floorY),h:b.heading,slip:q==='dog'?min(1,v/3):0};act(q).stage='on';act(q).t=0}}
    S.rest(team);falls++;ease=min(3,ease+1);run.fell=time;my.clean=0;my.drift=null;my.goal=null;my.auto=0;run.lean=balance=0;run.leans={};my.lean=my.hand=0;run.later=0
  }
  function tumbled(dt){
    const t=run.tip,a=t.t;
    // Whoever wants to go on pushes the stick: then they hurry.
    t.t+=dt*(t.t>1.3&&my.on&&(my.stick>.5||my.want)?1.45:1);F.wreck(t,team);
    for(const [at,cue,who] of t.score)if(a<=at&&t.t>at){const b=who&&body(who);emit('film',{cue,who:who||'girl',kind:F.kinds[t.kind],x:b?b.x:team.x,y:b?b.y+.4:.3,z:b?b.z:team.z,side:t.side})}
    if(t.t>=F.LAST){run.tip=null;S.rest(team);my.want=false;run.fell=time;run.hold=.05;if(mine(dog)&&on('dog')){dog.heading=team.h;dog.x=team.x+sin(team.h)*1.92;dog.z=team.z+cos(team.h)*1.92}}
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
  function dress(){
    for(const h of heroes){
      const b=body(h),a=act(h);if(!b||!a)continue;const o=shape(h,pose);if(!o){if(b.sleigh)bare(b);continue}
      if(h==='dog'&&!run.tip){
        if(mine(b)){
          if(a.stage==='hop'){const d=door('dog'),k=1-exp(-9*run.dt);b.x+=(d.x-b.x)*k;b.z+=(d.z-b.z)*k;b.heading+=turn(b.heading,team.h)*k;o.f.twist=F.line(a.t,.08,.66);o.f.wag=1}
          b.pace=team.v;b.speed=clamp(team.v/2.42,0,1);b.goal=null}
        else if(a.stage==='hop'){o.f.twist=F.line(a.t,.08,.66)}
      }else if(mine(b))put(b,o);
      wear(b,o)
    }
  }
  // The heroes of the others: on my own sledge, as it lies on this very screen.
  function fit(b,h){
    const a=act(h);if(!a||a.stage==='go'||h==='dog'&&!run.tip)return;
    if(!run.tip&&gap(b,team)>8+team.v*2.4){a.lost=(a.lost||0)+run.dt;if(a.lost>1){delete run.acts[h];bare(b)}return}a.lost=0;
    const o=shape(h,spare);if(o)put(b,o)
  }

  // ---- Every step
  function tick(dt,push=0,input=null){
    if(!(dt>0))return;
    time+=dt;run.dt=dt;my.stick=push;round=run.on&&walk.games&&walk.games.lumps?walk.games.lumps():none;my.push.x=input&&push>.02?input.x:0;my.push.z=input&&push>.02?input.z:0;
    // Left and right for whoever only leans: the thumb itself, or, if nobody tells it, seen along the sledge.
    my.side=!input||push<.05?0:input.a!==undefined?input.a:-(input.x*cos(team.h)-input.z*sin(team.h));
    if(snap)resume();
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
        if(a.stage==='on'&&!run.tip&&!mine(b)&&walk.crew&&walk.crew.seen){const q=walk.crew.seen(h);if(!q||gap(q,team)<4+team.v*2.4)a.astray=0;else if(q.at!==a.at){a.at=q.at;a.astray=(a.astray||0)+1}if(a.astray>9){delete run.acts[h];bare(b);if(h==='dog')unhitched();continue}}
        // I play somebody now who sits there already.
        if(h===me()&&!my.on&&a.stage!=='down'&&mine(b)){my.on='ride';my.t=0;my.clean=0;my.given={}}
      }
      // A cat who drives by himself needs Lili, and whoever has her now gives her away.
      if(walk.tom&&walk.who==='cat'&&my.on&&(act('dog')?pilot()===me():true)&&!live('dog')&&!(act('girl')&&live('girl')))walk.tom.wants=true;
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
    const v=speed(),any=heroes.some(h=>act(h)&&live(h));my.still=v<.22&&my.stick<.12&&!run.tip?my.still+dt:0;
    my.gauge=max(0,my.gauge-dt);if(abs(team.bal)>.26&&v>1.8)my.gauge=1.1;
    lost=any?0:lost+dt;
    if(speaker()&&lost>2.2&&v<.4||lost>7){end();return}
    // Lili's own screen has fallen silent. Then it stands where it is.
    if(!speaker()&&time-heard>7){over();run.gone=0}
    // Nobody pulls, because nobody has come: whoever sits there alone gets off by and by.
    if(!act('dog')&&my.on&&my.t>16&&run.t>16&&speaker())end()
  }
  function speak(){
    if(!speaker())return;heard=time;if(!walk.crew||time-said<beat)return;said=time;
    const mask=heroes.reduce((n,h,i)=>n|(act(h)&&act(h).stage!=='down'?1<<i:0),0);
    where(mask,run.tip?1:0)
  }
  // Nobody wants it: when no one is near and nobody looks it is back beside the porch.
  const out=q=>q.x<S.fence.x0-1||q.x>S.fence.x1+1||q.z<S.fence.z0-1||q.z>S.fence.z1+1;
  function idle(dt){
    if(out(team)&&hosts()){Object.assign(team,{x:S.home.x,z:S.home.z,h:S.home.h});where(0,2)}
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
        if(mine(b)){if(q===me()||a){if(!!a&&a.stage!=='down'&&a.stage!=='go'&&!is&&a.t>1.6)who(q,2);else if(!a&&is)who(q,0)}else if(is)who(q,0);return}
        if(is&&!a){run.acts[q]={stage:'on',t:0}}else if(!is&&a&&a.stage!=='down'&&(a.t>2||a.stage==='on'&&a.t>1.6))delete run.acts[q],bare(b)
      })
    }else if(kind===TIP){
      if(!run.on||run.tip||time-(run.fell||-99)<1)return;last=abs(v[3])-1;heard=time;tip(sign(v[3]),clamp(abs(v[3])-1,0,2),v[0],v[1],v[2],v[4])
    }else if(kind===BEND){run.bent=clamp(v[0],-1.9,1.9);run.bentAt=time}
    else if(kind===LEAN){const q=heroes[v[0]];if(q)run.leans[q]=clamp(v[1],-1,1)}
    else if(kind===JUMP&&run.on&&!run.tip)hopped()
  }
  // Whoever comes sees it where it stands, and the ride in the middle of it.
  function greet(){if(run.on)said=-9;else if(gap(team,S.home)>.05)late=.6}

  // ---- The walk was stopped. Whoever only plays another one of us now rides on: resume() sees that in the next step.
  function release(){
    if(!run.on||!my.on&&!heroes.some(h=>act(h)&&mine(body(h))&&!live(h))){if(my.on)quit();return}
    if(!my.on)return;
    snap={t:time,me:me(),acts:{},v:team.v,gear:team.gear,tip:run.tip,go:run.go,at:{x:team.x,z:team.z,h:team.h},places:{}};
    for(const h of heroes){const a=act(h),b=body(h);if(!a||!mine(b))continue;snap.acts[h]=a;snap.places[h]={x:b.x,z:b.z,heading:b.heading};delete run.acts[h];if(a.stage==='go'&&beside(b)>.4)bare(b);else ground(b)}
    run.tip=null;quit();team.v=0
  }
  function resume(){
    const q=snap;snap=null;
    if(run.on&&time-q.t<.25&&me()!==q.me&&q.acts[me()]&&mine(lead())&&!q.tip){
      for(const h in q.acts){const b=body(h),p=q.places[h];if(!mine(b))continue;run.acts[h]=Object.assign(q.acts[h],{stage:q.acts[h].stage==='go'?'go':'on'});b.x=p.x;b.z=p.z;b.heading=p.heading;b.goal=null;b.way=[]}
      Object.assign(team,q.at);team.v=q.v;team.gear=q.gear;run.go=q.go;my.on='ride';my.t=0;my.clean=0;my.given={};return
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
      const g=act('girl')?t.girl:t[me()]||t.girl,e=t.t,near=F.go(e,.2,1.1),x=F.mix(team.x+s*.4,g.x,near),z=F.mix(team.z+c*.4,g.z,near),a=t.face;
      view('fall'+run.n,x+sin(a)*.2,z+cos(a)*.2,PI+PI-a-.22*t.side,F.mix(3.5,2.35,near),F.mix(.55,.52,near),F.mix(1.35,.98,near));return
    }
    const coming=!run.go&&(!on('dog')||heroes.some(h=>act(h)&&(act(h).stage==='go'||act(h).stage==='hop'))||run.t<2.0);
    if(coming&&run.t<7&&my.t<7){
      // Whoever is still on the way there goes on seeing where he walks.
      if(gap(lead(),team)>2.7&&act(me()).stage==='go'){lens=null;return}
      const a=front();view('yoke'+run.n,team.x+s*.85,team.z+c*.85,2*PI-a,3.25,.55,1.12);return
    }
    // Not higher than this: over the roof of the shed the lens would forget that there is a wall.
    const mid=me()==='dog'?1.05+.08*v:.85+.10*v,fast=clamp(v/S.TOP,0,1);
    view('ride'+run.n+(run.fell||0),team.x+s*mid,team.z+c*mid,PI-team.h,3.35+1.2*fast,.36,2.08+.18*fast,pilot()===me()&&run.go)
  }

  // The arrow: Lili hops, and right before a hump the whole sledge flies. Whoever sits behind may say when.
  function jump(){
    if(!my.on)return false;if(run.tip||!on(me())||!on('dog')||!run.go)return true;
    if(time-(my.jumpAt||-9)<.7)return true;my.jumpAt=time;tell(JUMP,1);
    if(!mine(dog)){run.jumped=time;emit('hold',{who:me(),x:lead().x,z:lead().z})}else hopped();return true
  }
  function hopped(){run.jumped=time;run.later=.30;if(mine(dog)&&leap(.85))emit('jump',{x:dog.x,z:dog.z})}

  // ---- What the button says
  const at={x:0,z:0},go={id:'sleigh-go',label:'Запрягай!',icon:'sleigh',at,range:2.7,bias:-1.7,tap:call};
  function offers(){
    if(!ready())return none;at.x=team.x;at.z=team.z;const d=gap(lead(),team);
    if(!run.on){if(d<go.range&&lili()&&!ridden()||d<go.range&&ridden()&&walk.who==='cat'&&!walk.crew)return Object.assign(go,{label:'Запрягай!',icon:'sleigh',range:2.7,bias:-1.7,hop:0,soon:false}),[go];return none}
    if(act(me())||run.tip)return none;
    if(me()==='dog')return !act('dog')&&d<15&&!ridden()?(Object.assign(go,{label:'Запрягай!',icon:'sleigh',range:15,bias:-20,hop:3,soon:true}),[go]):none;
    if(speed()<3.4&&d<3)return Object.assign(go,{label:'Садись!',icon:'sleigh-sit',range:3,bias:-6,hop:2,soon:true}),[go];
    return none
  }
  const mid={id:'',label:'',icon:'',at:null,hop:0},hold={down(){my.held=true;emit('hold',{who:me(),x:lead().x,z:lead().z})},up(){my.held=false;my.hand=0}};
  const say=(id,label,icon,tap,hop=0,more=null)=>{mid.id=id;mid.label=label;mid.icon=icon;mid.at=lead();mid.hop=hop;delete mid.tap;delete mid.hold;if(more)mid.hold=more;else mid.tap=tap;return mid};
  function start(){my.auto=1.5;emit('hup',{x:dog.x,z:dog.z});return true}
  function spurt(){if(team.spurt>-0&&team.spurt<=0&&time-(my.spurtAt||-9)>4){team.spurt=2.2;my.spurtAt=time;team.gear=min(1,team.gear+.25);emit('hup',{x:dog.x,z:dog.z,fast:1})}return true}
  function prompt(){
    if(!my.on)return null;const a=act(me()),drives=pilot()===me();
    if(run.tip)return say('sleigh-up','Ещё!','sleigh',()=>{my.want=true;return true});
    if(!a||a.stage!=='on'||!act('dog')&&me()==='dog')return say('sleigh-wait','Запрягай!','sleigh',()=>true);
    if(!on('dog'))return say('sleigh-off','Слезть','sleigh-off',()=>{leave(me());return true});
    if(drives&&!run.go)return say('sleigh-start','Поехали!','sleigh',start,1);
    if(my.still>.8)return drives?say('sleigh-off','Приехали!','sleigh-off',()=>{end();return true}):say('sleigh-off','Слезть','sleigh-off',()=>{leave(me());return true});
    if(me()==='dog'&&on('girl')&&live('girl'))return say('sleigh-spurt','Быстрее!','sleigh',spurt);
    return say('sleigh-lean','Держись!','sleigh-lean',null,abs(team.bal)>.5?3:0,hold)
  }
  // Lili's own player with the girl's behind her: that one keeps the balance, not she.
  const leans=()=>my.on&&on(me())&&on('dog')&&!run.tip&&aboard().length>0&&!(me()==='dog'&&on('girl')&&live('girl'));
  const scale={value:.5,from:.21,to:.79,icon:'sleigh-lean'};
  function gauge(){if(!leans()||!(my.gauge>0))return null;scale.value=clamp(.5-.5*team.bal,0,1);return scale}
  const dream={id:'sleigh',icon:'sleigh',at:team,rank:2,say:'',quiet:false};
  function wish(){
    dream.quiet=!!my.on;dream.rank=2;dream.say='Санки ждут! Лили, запрягайся!';
    if(my.on){dream.rank=0;return dream}
    if(run.on&&me()==='dog'&&!act('dog')&&ready()){dream.rank=0;dream.say='Лили зовут в упряжку!';return dream}
    return run.on?null:dream
  }
  function tap(p){
    if(!my.on)return false;if(run.tip){my.want=true;return true}
    if(pilot()===me()&&p){const g={x:clamp(p.x,S.fence.x0+.5,S.fence.x1-.5),z:clamp(p.z,S.fence.z0+.5,S.fence.z1-.5),t:0,look:0};my.goal=g;my.auto=0}
    return true
  }
  const felt=[{x:0,y:.3,z:0,r:54,tap(){walk.send(door(me()),call)}}];
  function things(){if(run.on||!ready()||!lili())return none;felt[0].x=team.x;felt[0].z=team.z;return gap(lead(),team)<17?felt:none}
  const lies=[{x:0,z:0,r:.5},{x:0,z:0,r:.4}];
  function lumps(){if(run.on)return none;const s=sin(team.h),c=cos(team.h);lies[0].x=team.x-s*.25;lies[0].z=team.z-c*.25;lies[1].x=team.x+s*.42;lies[1].z=team.z+c*.42;return lies}
  function has(b){for(const h of heroes)if(act(h)&&body(h)===b)return true;return false}
  const card=()=>({id:'sleigh',title:'Санки с Лили',icon:'sleigh',at:door(me()),then:call,off:my.on||run.on&&!lili()||!lili()?'busy':''});
  return {run,my,offers,prompt,wish,has,tick,tap,hear,greet,release,fit,lumps,things,call,end,gauge,tip,
    busy:()=>!!my.on,jump,
    view:()=>lens,menu:()=>[card()],loose:()=>run.on&&(!!act('dog')||!!act('girl')),still:()=>!!my.on,
    nameless:b=>run.on&&(run.go||!!run.tip)&&has(b),post:b=>run.on&&has(b)?run.start:null}
}
