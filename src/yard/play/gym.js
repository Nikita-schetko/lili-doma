import {clamp} from '../../navigation.js';
import {floorY} from '../layout.js';
import {makeSkill} from '../../skill.js';
import * as F from './gym-films.js';
import {pose as freshPose} from './swing-films.js';
import {makeStand,heroes,gap} from './spin-kit.js';

// The training machine with the two yellow arms. Each press in time is one stride: clank, and the number
// over the head goes up. It gets quicker, cheeks get red, drops fly. Whoever misses has his feet run in the
// air. A cat who does nothing for a while falls asleep up there. After a dozen strides a friend takes hold on
// the other side of the post: then it is a tug, until one of them lets go and rolls over the ground.
//
// The owner of whoever trains decides who has won; everybody else is told strides, slips and flights. Places
// and poses are in gym-films.js, polygons and sounds in gym-parts.js. No page and no three in here.
const {PI,abs,min,max,exp,floor,sin,atan2}=Math,none=[];
const {rig}=F;
export const gymMedals=[{id:'gym-strong',name:'Силач',hint:'Сделай на тренажёре двенадцать шагов подряд и ни разу не сбейся.',icon:'gym-strong'}];
export const inRow=12,callAt=17,enough=30;const near=13;
// How strong they are, and nobody would have thought it of the small ones.
const force={girl:1,dog:1.08,cat:.95,red:1.02};

export function makeGym(given){
  const {walk,nav,taken=()=>false}=given,K=makeStand('gym',{walk,nav,season:given.season,emit:given.emit||(()=>{}),tell:given.tell||(()=>{}),taken}),{tell,emit,mine,me,body,lead,there,live,led,random,ground,bare,wear,put,heroOf}=K;
  // `go`: how much way she has on, 0…1. A press in the green gives it, and as long as it lasts the legs go by themselves.
  const m={time:0,go:0,step:0,at:9,swing:0,tug:0,pull:0,rep:0,row:0,heat:0,wob:0,big:1,near:9,shown:0,duels:0,next:callAt,fight:0},on={},air={},jobs={};
  const my={on:'',t:0,tug:0,loose:true,stick:0,beat:0,hitAt:-9,zone:null,wins:0};
  const skill=makeSkill({wide:.26,random}),pose=freshPose(),spare=freshPose();let time=0,said=0,film=0,lens=null;
  const crowd=()=>heroes.filter(h=>on[h]),who=i=>heroes.find(h=>on[h]&&on[h].i===i)||'',up=h=>!!on[h]&&on[h].stage==='on';
  const spotOf=h=>{const b=body(h);return {x:b.x,y:b.y+(h==='girl'?1.1:.55),z:b.z,who:h}};
  const door=(i,b)=>F.doors[i].filter(d=>nav.valid(d.x,d.z,.24)).sort((a,c)=>gap(a,b)-gap(c,b))[0]||F.doors[i][0];
  const ready=()=>K.ready()&&!my.on&&!air[me()];
  // Free for me: nobody there, or a friend of the game who gives way.
  const free=i=>{const h=who(i);return !h||!live(h)&&mine(body(h))};

  // ---- Up and down
  function begin(h,i,stage='go'){on[h]={h,i,stage,t:0,kick:0,good:9,miss:9,sleep:0,yawn:0,idle:0,glad:0,duel:false,from:null};return on[h]}
  function come(i){
    if(!ready())return false;if(i===undefined)i=free(0)?0:1;if(!free(i))return false;
    if(walk.busy())walk.stop();if(walk.tom&&walk.tom.on&&walk.who==='cat')walk.tom.alight();
    const h=who(i);if(h)leave(h,true);
    begin(me(),i);lead().goal=null;Object.assign(my,{on:'train',t:0,tug:0,loose:my.stick<.2,beat:0,zone:skill.zone(1.1)});tell(1,heroes.indexOf(me()),i,0);emit('come',Object.assign(spotOf(me()),{i}));return true
  }
  function hopOn(q,quiet){
    const b=body(q.h);q.t=0;q.from={x:b.x,y:max(0,b.y-floorY),z:b.z,h:b.heading};b.goal=null;q.stage='hop';if(!who(1-q.i)||q.i===0)fresh();
    if(!quiet&&mine(b))tell(1,heroes.indexOf(q.h),q.i,1);emit('hop',spotOf(q.h))
  }
  const fresh=()=>{if(!crowd().some(h=>up(h)))Object.assign(m,{rep:0,row:0,heat:0,go:0,tug:0,pull:0,duels:0,next:callAt})};
  function getOn(q,dt){
    const b=body(q.h);q.t+=dt;if(q.stage==='hop'){if(q.t>=F.HOP){q.stage='on';q.t=0;emit('sit',spotOf(q.h))}return}
    if(!mine(b)){if(q.t>9)leave(q.h,false);return}
    const p=door(q.i,b);if(walk.kit.go(b,p,3.2,dt,.16)&&gap(b,p)<.75||q.t>2.8&&gap(b,p)<1.4)hopOn(q);else if(q.t>7)leave(q.h,true)
  }
  function leave(h,tellIt){
    const q=on[h];if(!q)return;const b=body(h),was=q.stage!=='go',i=q.i;delete on[h];delete jobs[h];if(was&&b){bare(b);if(mine(b))ground(b,door(i,b))}
    if(tellIt&&b&&mine(b))tell(7,heroes.indexOf(h));if(h===me()&&my.on==='train')my.on='';calm()
  }
  const calm=()=>{if(!who(0)||!who(1)){m.pull=0;m.fight=0}};

  // ---- Strides
  // Both of them up there: now it is about who pulls harder.
  const duel=()=>up(who(0))&&up(who(1));
  function stroke(h,q,by=1){
    const p=on[h];if(!p||p.stage!=='on')return;p.idle=0;
    if(p.sleep>.35)emit('wake',spotOf(h));if(p.done>0)return;p.sleep=0;p.glad=0;
    if(q<=0){p.miss=0;p.kick=0;p.good=9;m.wob=1;m.go*=.3;if(duel())m.pull+=(p.i?.06:-.06);else if(p.i===0){m.row=0;m.heat=max(0,m.heat-.12)}emit('miss',spotOf(h));return}
    p.kick=1;if(q>=1)p.good=0;
    if(duel()){m.pull=clamp(m.pull+(p.i?-1:1)*.17*q*by*force[h],-1.05,1.05);emit('pull',Object.assign(spotOf(h),{k:abs(m.pull)}));return}
    if(p.i!==0)return;
    m.go=min(1,max(.3,m.go)+(q>=1?.5:.2));m.at=0;m.rep++;m.row=q>=1?m.row+1:m.row;m.heat=min(1,m.rep/16);m.shown=time;
    emit('rep',Object.assign(spotOf(h),{n:m.rep,row:m.row,heat:m.heat,exact:q>=1}));
    if(m.row===inRow){p.glad=1.7;emit('strong',spotOf(h));if(h===me())emit('medal',{id:'gym-strong'})}
    // That is enough for today: arms up, and down one gets.
    if(m.rep===enough){p.glad=1.7;p.done=1.5;emit('enough',Object.assign(spotOf(h),{n:enough}))}
  }
  const period=()=>1.5-.52*m.heat,value=()=>{const k=my.beat%2;return k<1?k:2-k};
  function press(){
    const q=on[me()];if(!q||q.stage!=='on'||time-my.hitAt<.3)return true;my.hitAt=time;
    const v=value(),z=my.zone,e=skill.near(z,.07),hit=v>=z.from-.015&&v<=z.to+.015?1:v>e[0]&&v<e[1]?.5:-1;
    stroke(me(),hit);tell(4,heroes.indexOf(me()),hit);skill.done(hit===1);if(hit>0)my.zone=skill.zone();return true
  }
  function run(dt){
    m.time=time;m.at+=dt;const a=who(0),on0=!!a&&up(a);
    // A light one is carried along: his arm goes on by itself, to and fro.
    m.big=a&&a!=='girl'?1.25:1;const drift=a==='dog'&&up(a)&&!duel()?.30*sin(time*2.2):a&&a!=='girl'&&up(a)?.35*sin(time*1.5):0;
    // The stride itself: wide and quick right after the press, then slower and smaller until the next one.
    m.go=on0&&!duel()?max(0,m.go-dt*.36):m.go*exp(-dt*4);const push=F.bump(m.at,0,.7);m.step+=dt*PI*(1.0+1.1*m.go+.9*push);
    const most=a==='girl'?.82:1.05,wide=F.smooth(min(1,m.go*1.6))*min(1,.70+.18*m.heat+.16*push);m.swing=wide*most*sin(m.step)+(on0?drift*(1-wide):.10*sin(time*.8));
    m.wob*=exp(-dt*2.5);if(duel())m.fight+=dt;else m.pull*=exp(-dt*3);
    m.tug+=(m.pull+(duel()?.05*sin(time*23)*(1-abs(m.pull)):0)-m.tug)*(1-exp(-dt*7));if(abs(m.tug)<.002)m.tug=0;
    // Who has pulled it over has won. The owner of him who trains says so.
    if(duel()&&m.fight>1.2&&abs(m.pull)>=1&&mine(body(a)))won(m.pull>0?a:who(1),m.pull>0?who(1):a,true)
  }
  function feel(q,dt){
    const h=q.h;if(q.done>0&&(q.done-=dt)<=0&&mine(body(h))){launch(h,F.STEP);return}
    q.t+=dt;q.miss+=dt;q.good+=dt;q.kick*=exp(-dt*3.4);q.glad=max(0,q.glad-dt);q.idle+=dt;q.duel=duel();
    // A cat with nothing to do. The others only yawn.
    const cat=F.isCat(h);q.yawn=cat?F.bump(q.idle,2.6,4.2):F.bump(q.idle,5,6.6);
    if(cat&&!q.duel){const was=q.sleep;q.sleep=clamp(q.sleep+(q.idle>3.8?dt*.7:-dt*3),0,1);if(was<.6&&q.sleep>=.6)emit('asleep',spotOf(h));if(q.sleep>.9&&floor(q.idle/2.9)!==floor((q.idle-dt)/2.9))emit('snore',spotOf(h))}else q.sleep=max(0,q.sleep-dt*3);
    if(q.idle>2.6&&q.idle-dt<=2.6&&cat||q.idle>5&&q.idle-dt<=5&&!cat)emit('yawn',spotOf(h))
  }
  // The one stays and is proud, the other one rolls away.
  function won(w,l,tellIt){
    if(!on[w]||!on[l])return;const p=on[w];p.glad=2.4;p.idle=0;m.pull=m.fight=0;m.duels++;m.next=m.rep+9;if(w===me())my.wins++;
    if(tellIt)tell(5,heroes.indexOf(w),heroes.indexOf(l));emit('won',Object.assign(spotOf(w),{loser:l,mine:w===me()}));if(mine(body(l)))launch(l,F.THROWN)
  }
  function launch(h,kind){
    const q=on[h],b=body(h);if(!q||q.stage!=='on'||!b)return false;
    const p={x:b.x,z:b.z},s=b.z>=rig.z?1:-1,way=q.i?-PI/2:kind===F.THROWN?atan2(.9,s):atan2(0,s),n=kind===F.THROWN?1:0;
    const to=K.clearing(h,p,way,kind===F.THROWN?1.5:kind===F.JUMP?1.5:.98,kind===F.THROWN?.95:0,a=>!!on[a],(x,z)=>abs(x-rig.x)>1.15||abs(z-rig.z)>.8);
    if(!to){leave(h,true);return true}
    if(mine(b))tell(3,heroes.indexOf(h),kind+10*n,to.x,to.z,p.x,p.z,b.y);fly(h,kind,n,p,to.x,to.z,b.y);return true
  }
  function fly(h,kind,n,p,x,z,y){
    const f=air[h]=F.flight(h,kind,n,p,x,z,max(0,y||0));f.round=0;f.i=on[h]?on[h].i:0;delete on[h];delete jobs[h];if(h===me()){my.on='fly';my.t=0}calm();emit('off',Object.assign(spotOf(h),{kind}))
  }
  function soar(dt){
    for(const h of heroes){
      const f=air[h];if(!f)continue;const b=body(h),was=f.t;f.t+=dt;if(!b||!there(h)||!mine(b)&&!live(h)&&f.t>4){delete air[h];if(b)bare(b);continue}
      for(const [t,cue] of f.score)if(was<t&&f.t>=t){K.fresh(spare);F.flying(f,spare,K.winter);emit('film',{cue,who:h,x:spare.x,y:spare.y,z:spare.z,kind:f.kind})}
      if(f.t>=f.end){K.fresh(spare);F.flying(f,spare,K.winter);const p={x:spare.x,z:spare.z};delete air[h];bare(b);if(mine(b))ground(b,p);if(h===me()&&my.on==='fly')my.on=''}
    }
  }

  // ---- The friends whom nobody plays: one of them comes to the other side when I am warm, the rest look on
  const handy=['dog','girl','red','cat'];
  function friends(dt){
    if(my.on!=='train'){for(const h of Object.keys(jobs))endJob(h);return}
    const list=handy.filter(h=>h!==me()&&body(h)&&mine(body(h))&&!live(h)&&!air[h]&&(jobs[h]?there(h)&&!taken(body(h)):led(h)&&gap(body(h),rig)<near));
    for(const h of Object.keys(jobs))if(list.indexOf(h)<0)endJob(h);
    const i=on[me()]?on[me()].i:0;let k=0;
    for(const h of list){
      const j=jobs[h]||(jobs[h]={t:0,at:1.2,there:false,tired:0});j.t+=dt;const q=on[h];
      if(!q){
        // Behind the post it needs somebody on the machine at once, on it a rival when I am warm.
        const want=!who(1-i)&&up(me())&&(i===1||(m.row>=inRow&&m.duels<1||m.rep>=m.next)&&m.rep<enough&&on[me()].glad<=0);
        if(want&&j.t>.4&&!list.some(o=>on[o])){begin(h,1-i);tell(1,heroes.indexOf(h),1-i,0);emit('rival',spotOf(h));continue}
        const b=body(h),p=[{x:rig.x-.2,z:rig.z-1.65},{x:rig.x+1.6,z:rig.z-1.1},{x:rig.x+1.9,z:rig.z+.2}][k++%3];
        if(walk.kit.go(b,p,2.6,dt,.25)){walk.kit.rest(b,dt);walk.kit.face(b,rig,dt,5);j.there=true}else j.there=false;
        if(j.there&&h==='girl'&&(m.row===5||m.row===10)&&m.at<dt*2){b.cheer=1;emit('cheer',spotOf(h))}
        continue
      }
      if(q.stage!=='on')continue;
      // He pulls well, but not for ever, and now and then his paws slip.
      if(duel()&&m.fight>.8&&(j.at-=dt)<0){j.at=1.02+.25*random();j.tired+=1;const hit=random()<.78?.62-.03*min(12,j.tired):-1;stroke(h,hit);tell(4,heroes.indexOf(h),hit)}
      // I have gone: he does too.
      if(!duel()&&q.t>7&&i===0&&!up(me()))leave(h,true)
    }
  }
  function endJob(h){delete jobs[h];const b=body(h);if(on[h])leave(h,true);if(b&&!air[h])bare(b)}

  // ---- How h looks at this moment
  function shape(h,o){
    const q=on[h];if(!air[h]&&(!q||q.stage==='go'))return null;K.fresh(o);if(air[h])return F.flying(air[h],o,K.winter);F.trained(q,m,o);if(q.stage==='hop'&&q.from)F.hop(q,o);return o
  }
  function watching(b,h,o){const f=o.f;f.k=1;f.hy=.12*m.swing;f.hx=-.08;f.wide=.5*abs(m.tug);if(h==='girl')f.laugh=.6*F.hold(time%5,1,2.6,.3);else{f.sit=1;f.wag=.8}}

  // ---- Every step
  function tick(dt,push=0){
    if(!(dt>0))return;K.due();time+=dt;my.stick=push;if(push<.2)my.loose=true;m.near=gap(lead(),rig);
    if(!my.on&&mine(lead())){if(on[me()]){Object.assign(my,{on:'train',t:0,tug:0,loose:push<.2,zone:my.zone||skill.zone()});delete jobs[me()]}else if(air[me()])my.on='fly'}
    if(my.on)my.t+=dt;
    for(const h of crowd()){const q=on[h],b=body(h);if(!q)continue;if(!b||!there(h)||!mine(b)&&!live(h)&&!q.host||q.host&&!live(q.host)&&!mine(b)){leave(h,false);continue}
      // His own screen says every 1.3 s that he is up here. Long nothing: he has got off, and that word was lost.
      if(mine(b))q.dumb=0;else if((q.dumb=(q.dumb||0)+dt)>5.5&&q.stage==='on'){leave(h,false);continue}
      if(q.stage==='on')feel(q,dt);else getOn(q,dt)}
    run(dt);settle();steer(dt);friends(dt);soar(dt);
    // A round for everybody has begun, and he is in it.
    const round=given.rounds&&given.rounds.now();if(round&&round.key!=='end')for(const h of crowd())if(mine(body(h))&&round.in(h))leave(h,true);
    for(const h of crowd())if(mine(body(h))&&h!==me()&&!jobs[h]&&(!live(h)||taken(body(h))))leave(h,true);
    for(const h of heroes){
      const b=body(h);if(!b)continue;const o=there(h)?shape(h,pose):null;
      if(o){if(mine(b))put(b,o);wear(b,o)}else if(jobs[h]&&!on[h]&&jobs[h].there){K.fresh(pose);watching(b,h,pose);wear(b,pose)}else bare(b)
    }
    if(time-said>1.3&&up(me())){said=time;state()}
    shoot(dt)
  }
  // Two on one place: a player before a friend of the game, then the first in the row. The other one steps down.
  function settle(){
    const rank=h=>(live(h)?0:10)+heroes.indexOf(h);
    for(const h of crowd()){const q=on[h];if(!q||!mine(body(h)))continue;const o=crowd().find(k=>k!==h&&on[k].i===q.i&&rank(k)<rank(h));if(o){const other=1-q.i;if(h===me()&&!who(other)){leave(h,true);begin(h,other);my.on='train';tell(1,heroes.indexOf(h),other,0)}else leave(h,true)}}
  }
  function steer(dt){
    if(my.on!=='train')return;const q=on[me()];if(!q){my.on='';return}
    my.tug=my.stick>.4?my.tug+dt:0;if(q.stage==='go'){if(my.tug>(my.loose?.32:1.7)){leave(me(),true);emit('cancel',{})}return}
    my.beat+=dt/period();if(q.stage==='on'&&my.tug>(my.loose?.34:1.5))launch(me(),F.STEP)
  }

  // ---- The others
  function fit(b,h){if(mine(b))return;const o=shape(h,spare);if(o)put(b,o)}
  function state(){let code=0;for(const h of heroes){const q=on[h];code=code*10+(q&&mine(body(h))&&q.stage==='on'?q.i+1:0)}tell(2,heroes.indexOf(me()),code,mine(body(who(0))||null)?1:0,m.rep,m.pull,m.row)}
  function heard(from,kind,...v){
    const h=heroes[v[0]],b=h&&body(h);if(!b)return;const theirs=!mine(b);
    if(kind===1){
      if(!theirs)return;const [,i,stage]=v;if(air[h]&&stage)delete air[h];const q=on[h]&&on[h].i===i?on[h]:begin(h,i);q.host=from;if(stage===1&&q.stage==='go')hopOn(q,true);else if(stage===2){q.stage='on'}
    }else if(kind===2){
      let code=v[1];for(let k=heroes.length;k--;){
        const c=heroes[k],d=code%10;code=floor(code/10);const a=body(c),q=on[c];if(!a||mine(a))continue;
        if(d){if(air[c])continue;const n=q&&q.i===d-1?q:begin(c,d-1);n.host=from;n.quiet=n.dumb=0;if(n.stage==='go'){n.stage='on';n.t=1}}
        else if(q&&q.host===from&&q.stage==='on'&&(q.quiet=(q.quiet||0)+1)>1)leave(c,false)
      }
      if(v[2]){m.rep=v[3];m.row=v[5];m.heat=min(1,m.rep/16);if(abs(v[4]-m.pull)>.05)m.pull=v[4]}
    }else if(kind===3){if(!theirs)return;fly(h,v[1]%10,floor(v[1]/10),{x:v[4],z:v[5]},v[2],v[3],v[6]||0)}
    else if(kind===4){if(theirs)stroke(h,v[1])}
    else if(kind===5){const l=heroes[v[1]];if(on[h]&&l&&on[l])won(h,l,false);else if(l&&mine(body(l))&&up(l))launch(l,F.THROWN)}
    else if(kind===7&&theirs)leave(h,false)
  }
  function gone(h){leave(h,false);if(air[h]){delete air[h];const b=body(h);bare(b);if(b&&mine(b))ground(b)}}
  function greet(){for(const h of crowd())if(mine(body(h))&&up(h))tell(1,heroes.indexOf(h),on[h].i,2);if(up(me()))state()}

  // ---- The lens: from the side of the yellow arms, so that both faces are seen when two of them pull, and so high
  // that the medal which drops in at the top does not lie on them
  const eye={x:0,z:0,y:1,far:3,high:1.3,yaw:0,id:''};
  function shoot(dt){
    const h=me(),q=on[h],b=lead();let x=0,z=0,y=.8,far=2.8,high=1.2,yaw=1.0,id='';
    if(q&&q.stage!=='go'){const small=h!=='girl'&&who(0)!=='girl';id='gym';x=rig.x-.42;z=rig.z+.05;if(who(1)){x=rig.x-.62;yaw=.32;far=2.75;high=1.15}y=small?.80:1.14;if(small)far-=.35}
    else if(air[h]&&air[h].kind!==F.STEP){id='gym';x=b.x;z=b.z;y=h==='girl'?.6:.4;far=2.8;high=1.15;yaw=eye.yaw||.3}
    if(!id){lens=null;eye.id='';return}
    if(!eye.id){eye.id='gym'+(++film);Object.assign(eye,{x,z,y,far,high,yaw});lens={id:eye.id,x,z,yaw,far,y,high,free:false,own:true,melt:true}}
    const e=1-exp(-dt*3);for(const n of ['x','z','y','far','high','yaw'])lens[n]=eye[n]+=({x,z,y,far,high,yaw}[n]-eye[n])*e
  }

  // ---- What the button says
  const go={id:'gym',ride:true,label:'Тренажёр!',icon:'gym-ride',at:{x:0,z:0},range:1.35,bias:-1.6,hop:1,tap:()=>come(0)},rival={id:'gym-rival',ride:true,label:'Кто сильнее?',icon:'gym-pull',at:{x:0,z:0},range:1.9,bias:-2.4,hop:1,tap:()=>come(1)},middle={id:'',label:'',icon:'',at:null,hop:0,tap:press};
  function offers(a){
    if(!ready()||gap(a,rig)>3)return none;
    if(free(0)){const p=door(0,a);go.at.x=p.x;go.at.z=p.z;return [go]}
    // Somebody trains already: from any side one runs round the post to pull against him.
    if(who(0)&&free(1)){rival.at.x=a.x;rival.at.z=a.z;return gap(a,rig)<2.1?[rival]:none}
    return none
  }
  const inZone=()=>{const v=value(),z=my.zone;return z&&v>=z.from&&v<=z.to};
  function prompt(){const q=on[me()];if(!q||my.on!=='train')return null;middle.at=lead();middle.hop=q.stage==='on'&&inZone()?1:0;const d=!!who(1);middle.id=d?'gym-tug':q.sleep>.5?'gym-wake':'gym-step';middle.label=d?'Тяни!':q.sleep>.5?'Проснись!':'Раз-два!';middle.icon=d?'gym-pull':'gym-step';return middle}
  const scale={value:0,from:0,to:0,icon:'gym-weight',warm:null};
  function gauge(){const q=on[me()];if(!q||q.stage!=='on'||!my.zone)return null;scale.value=value();scale.from=my.zone.from;scale.to=my.zone.to;scale.warm=skill.near(my.zone,.07);return scale}
  const words={girl:'Кто тут самый сильный?',dog:'Лили хочет на тренажёр!',cat:'Винтер хочет на тренажёр!',red:'Рыжик хочет на тренажёр!'},dream={id:'gym',icon:'gym-ride',at:{x:F.doors[0][0].x,z:F.doors[0][0].z},rank:2,say:''};
  function wish(){dream.quiet=!!my.on;dream.rank=my.on?0:2;dream.say=words[me()];return dream}
  const felt=[{x:rig.x-.2,y:.8,z:rig.z,r:50,tap(){const i=free(0)?0:1;walk.send(door(i,lead()),()=>come(i))}}],things=()=>ready()&&m.near<11&&(free(0)||free(1))?felt:none;
  function menu(){const i=free(0)?0:1,p=door(i,lead());return [{id:'gym',title:'Тренажёр',icon:'gym-ride',at:p,off:free(i)?'':'заняты',then:()=>come(i)}]}
  function jump(){if(my.on==='fly')return true;if(my.on!=='train')return false;if(up(me()))launch(me(),F.JUMP);return true}
  function release(){
    for(const h of crowd())if(mine(body(h)))leave(h,true);
    for(const h of heroes){const b=body(h),f=air[h];if(!b||!mine(b))continue;if(f){delete air[h];bare(b);ground(b,f.t>f.T?{x:b.x,z:b.z}:{x:f.gx,z:f.gz});tell(7,heroes.indexOf(h))}bare(b)}
    for(const h in jobs)delete jobs[h];my.on='';lens=null;eye.id=''
  }
  const has=b=>{if(b===lead()&&my.on)return true;const h=heroOf(b);return !!h&&!!(on[h]||air[h]||jobs[h])};
  return {m,on,air,jobs,my,body,who,offers,prompt,wish,has,tick,hear:K.listen(heard),greet,gone,release,fit,menu,gauge,things,come,press,launch,jump,pose:shape,
    place:{x:rig.x,z:rig.z,r:15},busy:()=>!!my.on,view:()=>lens,tap(){if(!my.on)return false;if(my.on==='train')press();return true},
    loose:()=>['girl','dog'].some(h=>on[h]||air[h]||jobs[h]),still:()=>!!my.on,nameless:b=>{const h=heroOf(b);return !!h&&!!(up(h)||air[h])},
    post:b=>{const h=heroOf(b);return h&&up(h)?{x:rig.x-.2,z:rig.z+1.5}:null}}
}
