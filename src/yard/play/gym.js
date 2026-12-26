import {clamp} from '../../navigation.js';
import {floorY} from '../layout.js';
import {amateur} from '../../pro.js';
import * as F from './gym-films.js';
import {pose as freshPose} from './swing-films.js';
import {makeStand,heroes,gap} from './spin-kit.js';
import {makeSteps,strong,find} from './gym-steps.js';

// The training machine with the two yellow arms. Two big buttons, the left foot and the right foot: the one that glows is
// next, and each right press is a stride at once, clank, and the number over the head goes up. How quick one presses is how
// quick it goes. Now and then the same foot comes twice. The wrong foot: a stumble; once more soon after it, and the legs are
// in a knot, she whirls round and sits on the ground with stars about her head. That is the end of this go, see gym-steps.js.
// Whoever does nothing gets off by himself; a cat has fallen asleep by then. After thirty strides a friend takes hold on
// the other side of the post: then it is a tug, both of them left, right, as quick as they can. He came unasked, so he may
// win but not end the go: she stumbles, he is proud and gets off, on she goes. Against a player the loser flies.
//
// The owner of whoever trains decides who has won; everybody else is told strides, slips and flights. Places
// and poses are in gym-films.js, polygons and sounds in gym-parts.js. No page and no three in here.
const {PI,abs,min,max,exp,floor,sin,cos,atan2}=Math,none=[];
const {rig}=F;
export const gymMedals=[{id:'gym-strong',name:'Силач',hint:'Сделай на тренажёре двадцать шагов подряд и ни разу не сбейся.',icon:'gym-strong'}];
export const inRow=strong,callAt=30,again=45;const near=13,yank=.085;
// How strong they are, and nobody would have thought it of the small ones.
const force={girl:1,dog:1.05,cat:.97,red:1.02};

export function makeGym(given){
  const {walk,nav,taken=()=>false,pro=amateur}=given,K=makeStand('gym',{walk,nav,season:given.season,emit:given.emit||(()=>{}),tell:given.tell||(()=>{}),taken}),{tell,emit,mine,me,body,lead,there,live,led,random,ground,bare,wear,put,heroOf}=K;
  // `swing` −1 the left foot is ahead, 1 the right one; `aim` which of them has just been pressed, `at` how long ago, and
  // `same`: this very foot comes once more, so the arms are on their way back already. `pace` 0…1.
  const m={time:0,pace:0,aim:0,same:false,at:9,swing:0,v:0,tug:0,pull:0,rep:0,row:0,heat:0,wob:0,big:1,near:9,shown:0,duels:0,next:callAt,fight:0},on={},air={},jobs={};
  const my={on:'',t:0,tug:0,loose:true,stick:0,wins:0,told:-9,fell:-9,medal:-9,wrong:-1,first:false,done:null};
  const st=makeSteps({random,cue:mark}),pose=freshPose(),spare=freshPose();let time=0,said=0,film=0,lens=null;
  const crowd=()=>heroes.filter(h=>on[h]),who=i=>heroes.find(h=>on[h]&&on[h].i===i)||'',up=h=>!!on[h]&&on[h].stage==='on';
  const spotOf=h=>{const b=body(h);return {x:b.x,y:b.y+(h==='girl'?1.1:.55),z:b.z,who:h}};
  const door=(i,b)=>F.doors[i].filter(d=>nav.valid(d.x,d.z,.24)).sort((a,c)=>gap(a,b)-gap(c,b))[0]||F.doors[i][0];
  const ready=()=>K.ready()&&!my.on&&!air[me()];
  // Free for me: nobody there, or a friend of the game who gives way.
  const free=i=>{const h=who(i);return !h||!live(h)&&mine(body(h))};

  // ---- Up and down
  function begin(h,i,stage='go'){on[h]={h,i,stage,t:0,kick:0,good:9,miss:9,skip:9,foot:-1,sleep:0,yawn:0,idle:0,glad:0,duel:false,from:null};return on[h]}
  function come(i){
    if(!ready())return false;if(i===undefined)i=free(0)?0:1;if(!free(i))return false;
    if(walk.busy())walk.stop();if(walk.tom&&walk.tom.on&&walk.who==='cat')walk.tom.alight();
    const h=who(i);if(h)leave(h,true);
    begin(me(),i);lead().goal=null;Object.assign(my,{on:'train',fell:-9,t:0,tug:0,loose:my.stick<.2,first:!(pro.best('gym')>=5),done:null});st.begin(0);tell(1,heroes.indexOf(me()),i,0);emit('come',Object.assign(spotOf(me()),{i}));return true
  }
  function hopOn(q,quiet){
    const b=body(q.h);q.t=0;q.from={x:b.x,y:max(0,b.y-floorY),z:b.z,h:b.heading};b.goal=null;q.stage='hop';fresh(q.i);
    if(!quiet&&mine(b))tell(1,heroes.indexOf(q.h),q.i,1);emit('hop',spotOf(q.h))
  }
  // A new go counts from nothing, also when somebody still holds on at the other side.
  const fresh=i=>{const empty=!crowd().some(h=>up(h));if(!i||empty)Object.assign(m,{rep:0,row:0,heat:0,pace:0,aim:0,same:false,at:9,next:callAt});if(empty)Object.assign(m,{tug:0,pull:0,duels:0})};
  function getOn(q,dt){
    const b=body(q.h);q.t+=dt;if(q.stage==='hop'){if(q.t>=F.HOP){q.stage='on';q.t=0;emit('sit',spotOf(q.h))}return}
    if(!mine(b)){if(q.t>9)leave(q.h,false);return}
    const p=door(q.i,b);if(walk.kit.go(b,p,3.2,dt,.16)&&gap(b,p)<.75||q.t>2.8&&gap(b,p)<1.4)hopOn(q);else if(q.t>7)leave(q.h,true)
  }
  function leave(h,tellIt){
    const q=on[h];if(!q)return;if(h===me())bank();const b=body(h),was=q.stage!=='go',i=q.i;delete on[h];delete jobs[h];if(was&&b){bare(b);if(mine(b))ground(b,door(i,b))}
    if(tellIt&&b&&mine(b))tell(7,heroes.indexOf(h));if(h===me()&&my.on==='train')my.on='';calm()
  }
  const calm=()=>{if(!who(0)||!who(1)){m.pull=0;m.fight=0}};

  // ---- Strides
  // Both of them up there: now it is about who pulls harder. A friend who has won is `done`, he only gets off yet.
  const duel=()=>up(who(0))&&up(who(1))&&!on[who(1)].done;
  // What I have reached so far, for good. The number is for the line that is said when I am down.
  function bank(){if(!st.on)return null;st.end();const n=st.n;my.done=n?{n,record:pro.record('gym',n)&&n>3}:null;return my.done}
  // What my own feet say, see gym-steps.js.
  function mark(what,d){
    const h=me(),i=heroes.indexOf(h);
    if(what==='step'){m.same=d.twice;stroke(h,d.foot,d.n);if(time-my.told>.16||d.n%5===0){my.told=time;tell(4,i,d.foot,d.n)}}
    else if(what==='slip'){my.wrong=d.why==='late'?-1:my.pressed;stroke(h,-1);my.told=time;tell(4,i,-1,d.n)}
    else if(what==='knot'){m.wob=1;launch(h,F.KNOT)}
    else launch(h,F.SHRUG)
  }
  function press(f){const q=on[me()];if(!q||q.stage!=='on'||my.on!=='train'||q.i&&!duel())return false;my.pressed=f;st.press(f);return true}
  // Foot f of h has made a stride or a pull, the n-th; −1: it has slipped.
  function stroke(h,f,n){
    const p=on[h];if(!p||p.stage!=='on')return;p.idle=0;if(p.sleep>.35)emit('wake',spotOf(h));p.sleep=0;p.glad=0;
    if(f<0){p.miss=0;p.kick=0;p.good=9;m.wob=1;m.same=false;if(duel())m.pull+=p.i?.10:-.10;else if(p.i===0){m.row=0;m.pace=0;m.aim=0}emit('miss',spotOf(h));return}
    p.kick=1;p.good=0;p.skip=f===p.foot?0:9;p.foot=f;p.miss=max(p.miss,.55);
    if(duel()){m.pull=clamp(m.pull+(p.i?-1:1)*yank*force[h],-1.05,1.05);emit('pull',Object.assign(spotOf(h),{k:abs(m.pull),foot:f}));return}
    if(p.i!==0)return;
    m.pace+=((m.aim?min(1,.34/max(.05,m.at)):0)-m.pace)*.36;m.aim=f?1:-1;m.at=0;if(!p.skip)m.v-=m.aim*5;m.rep=n;m.row++;m.shown=time;
    const was=pro.best('gym');emit('rep',Object.assign(spotOf(h),{n,row:m.row,heat:m.heat,pace:m.pace,foot:f,twice:m.same,best:h===me()&&was>9&&n===was+1}));
    if(m.row===inRow){emit('strong',spotOf(h));if(h===me()){my.medal=time;emit('medal',{id:'gym-strong'})}}
  }
  function run(dt){
    m.time=time;m.at+=dt;const a=who(0),on0=!!a&&up(a),fight=duel(),mean=me(),q=on[mean];
    if(q&&q.stage==='on'&&st.on){st.pull(fight);st.step(dt)}
    // A light one is carried along: his arm goes on by itself, to and fro.
    m.big=a&&a!=='girl'?1.25:1;const u=m.at,calmer=F.smooth((u-.8)/1.2),drift=a==='dog'&&on0&&!fight?.30*sin(time*2.2):a&&a!=='girl'&&on0?.35*sin(time*1.5):on0?0:.10*sin(time*.8);
    // A press drives the arms to its side. Without the next one they swing out, slower and smaller; and if the same foot is
    // wanted once more, they come back at once, so that one sees it on the leg as well.
    if(u>.7)m.pace*=exp(-dt*1.3);const far=.66+.34*m.pace;
    const to=!m.aim||!on0||fight?0:m.aim*far*(m.same?1-1.25*F.smooth((u-.07)/.22):u<.3?1:exp(-(u-.3)*.75)*cos((u-.3)*2.4));
    for(let left=dt;left>1e-6;left-=.02){const e=min(.02,left);m.v+=((to+drift*calmer-m.swing)*190-m.v*21)*e;m.swing+=m.v*e}m.swing=clamp(m.swing,-1.15,1.15);
    m.heat+=(min(1,.55*m.pace+.5*min(1,m.rep/50))*(on0&&!fight?1:0)-m.heat)*(1-exp(-dt*1.6));
    m.wob*=exp(-dt*2.5);if(fight){m.fight+=dt;m.pull+=m.pull*dt*(.10+.035*max(0,m.fight-7))}else m.pull*=exp(-dt*3);
    m.tug+=(m.pull+(fight?.05*sin(time*23)*(1-abs(m.pull)):0)-m.tug)*(1-exp(-dt*7));if(abs(m.tug)<.002)m.tug=0;
    // Who has pulled it over has won. The owner of him who trains says so.
    if(duel()&&m.fight>1.2&&abs(m.pull)>=1&&mine(body(a)))won(m.pull>0?a:who(1),m.pull>0?who(1):a,true)
  }
  function feel(q,dt){
    const h=q.h;q.t+=dt;q.miss+=dt;q.good+=dt;q.skip+=dt;q.kick*=exp(-dt*3.4);q.glad=max(0,q.glad-dt);q.idle+=dt;q.duel=duel();
    // A cat with nothing to do. The others only yawn.
    const cat=F.isCat(h);q.yawn=cat?F.bump(q.idle,2.6,4.2):F.bump(q.idle,5,6.6);
    if(cat&&!q.duel){const was=q.sleep;q.sleep=clamp(q.sleep+(q.idle>3.8?dt*.7:-dt*3),0,1);if(was<.6&&q.sleep>=.6)emit('asleep',spotOf(h));if(q.sleep>.9&&floor(q.idle/2.9)!==floor((q.idle-dt)/2.9))emit('snore',spotOf(h))}else q.sleep=max(0,q.sleep-dt*3);
    if(q.idle>2.6&&q.idle-dt<=2.6&&cat||q.idle>5&&q.idle-dt<=5&&!cat)emit('yawn',spotOf(h))
  }
  // The one stays and is proud, the other one rolls away. `spared`: a friend of the game has won against a player who trains.
  function won(w,l,tellIt,spared=false){
    if(!on[w]||!on[l])return;if(tellIt)spared=on[l].i===0&&live(l)&&!live(w);
    const p=on[w];p.glad=spared?1.7:2.4;p.idle=0;m.pull=m.fight=0;m.duels++;m.next=m.rep+again;m.aim=0;m.same=false;if(w===me())my.wins++;if(spared)p.done=true;
    if(tellIt)tell(5,heroes.indexOf(w),heroes.indexOf(l),spared?1:0);emit('won',Object.assign(spotOf(w),{loser:l,mine:w===me(),spared}));
    if(!spared){if(mine(body(l)))launch(l,F.THROWN);return}
    // It was no mistake of his feet: what he has done in a row stays, too.
    if(l===me()){const row=m.row;st.jolt();my.wrong=-1;stroke(l,-1);m.row=row;my.told=time;tell(4,heroes.indexOf(l),-1,st.n)}
  }
  function launch(h,kind){
    const q=on[h],b=body(h);if(!q||q.stage!=='on'||!b)return false;
    const p={x:b.x,z:b.z},s=b.z>=rig.z?1:-1,way=q.i?-PI/2:kind===F.THROWN?atan2(.9,s):kind===F.KNOT?atan2(-.35,s):atan2(0,s),n=kind===F.THROWN?1:0;
    const to=K.clearing(h,p,way,kind===F.THROWN||kind===F.JUMP?1.5:kind===F.KNOT?1.15:.98,kind===F.THROWN?.95:0,a=>!!on[a],(x,z)=>abs(x-rig.x)>1.15||abs(z-rig.z)>.8);
    if(!to){leave(h,true);return true}
    if(mine(b))tell(3,heroes.indexOf(h),kind+10*n,to.x,to.z,p.x,p.z,b.y);fly(h,kind,n,p,to.x,to.z,b.y);return true
  }
  function fly(h,kind,n,p,x,z,y){
    const f=air[h]=F.flight(h,kind,n,p,x,z,max(0,y||0));f.round=0;f.i=on[h]?on[h].i:0;if(h===me())bank();delete on[h];delete jobs[h];if(h===me()){my.on='fly';my.t=0;if(kind===F.KNOT||kind===F.THROWN)my.fell=time}calm();emit('off',Object.assign(spotOf(h),{kind}))
  }
  function soar(dt){
    for(const h of heroes){
      const f=air[h];if(!f)continue;const b=body(h),was=f.t;f.t+=dt;if(!b||!there(h)||!mine(b)&&!live(h)&&f.t>4){delete air[h];if(b)bare(b);continue}
      for(const [t,cue] of f.score)if(was<t&&f.t>=t){K.fresh(spare);F.flying(f,spare,K.winter);emit('film',{cue,who:h,x:spare.x,y:spare.y,z:spare.z,kind:f.kind})}
      if(h===me()&&my.done&&f.t>f.T+.12){emit('done',Object.assign(spotOf(h),my.done));my.done=null}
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
        const want=!who(1-i)&&up(me())&&(i===1||m.rep>=m.next&&m.row>2&&on[me()].glad<=0);
        if(want&&j.t>.4&&!list.some(o=>on[o])){begin(h,1-i);tell(1,heroes.indexOf(h),1-i,0);emit('rival',spotOf(h));continue}
        const b=body(h),p=[{x:rig.x-.2,z:rig.z-1.65},{x:rig.x+1.6,z:rig.z-1.1},{x:rig.x+1.9,z:rig.z+.2}][k++%3];
        if(walk.kit.go(b,p,2.6,dt,.25)){walk.kit.rest(b,dt);walk.kit.face(b,rig,dt,5);j.there=true}else j.there=false;
        if(j.there&&h==='girl'&&m.row>0&&m.row%10===5&&m.at<dt*2){b.cheer=1;emit('cheer',spotOf(h))}
        continue
      }
      if(q.stage!=='on')continue;
      // He has won and has been proud: down he goes, and I go on.
      if(q.done){if(q.glad<=.2)launch(h,F.STEP);continue}
      // He does not pull like a clock: each time as quick as he feels just now, out of step now and then, and he gets tired.
      if(duel()){
        if(m.fight<dt*2){j.at=.55+.3*random();j.beat=.29+.18*random();j.tired=0}
        if((j.at-=dt)<0){j.tired++;const slips=random()<.08;j.foot=1-(j.foot||0);j.at=slips?.85:j.beat*(.8+.45*random())*(1+.012*j.tired);stroke(h,slips?-1:j.foot);tell(4,heroes.indexOf(h),slips?-1:j.foot,0)}
      }
      // I have gone: he does too, as soon as he has been proud enough.
      if(!duel()&&i===0&&!up(me())&&q.t>2&&q.glad<=0||!duel()&&q.t>9&&!on[me()])leave(h,true)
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
    if(!my.on&&mine(lead())){if(on[me()]){Object.assign(my,{on:'train',t:0,tug:0,loose:push<.2,done:null});st.begin(0);delete jobs[me()]}else if(air[me()])my.on='fly'}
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
    for(const h of crowd()){const q=on[h];if(!q||!mine(body(h)))continue;const o=crowd().find(k=>k!==h&&on[k].i===q.i&&rank(k)<rank(h));if(o){const other=1-q.i;if(h===me()&&!who(other)){leave(h,true);begin(h,other);my.on='train';st.begin(0);tell(1,heroes.indexOf(h),other,0)}else leave(h,true)}}
  }
  function steer(dt){
    if(my.on!=='train')return;const q=on[me()];if(!q){my.on='';bank();return}
    my.tug=my.stick>.4?my.tug+dt:0;if(q.stage==='go'){if(my.tug>(my.loose?.32:1.7)){leave(me(),true);emit('cancel',{})}return}
    if(q.stage==='on'&&my.tug>(my.loose?.34:1.5))launch(me(),F.STEP)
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
      if(v[2]){m.rep=v[3];m.row=v[5];if(abs(v[4]-m.pull)>.05)m.pull=v[4]}
    }else if(kind===3){if(!theirs)return;fly(h,v[1]%10,floor(v[1]/10),{x:v[4],z:v[5]},v[2],v[3],v[6]||0)}
    else if(kind===4){if(theirs){m.same=false;stroke(h,v[1],v[2]||m.rep+1)}}
    else if(kind===5){const l=heroes[v[1]];if(on[h]&&l&&on[l])won(h,l,false,!!v[2]);else if(l&&mine(body(l))&&up(l))launch(l,F.THROWN)}
    else if(kind===7&&theirs)leave(h,false)
  }
  function gone(h){leave(h,false);if(air[h]){delete air[h];const b=body(h);bare(b);if(b&&mine(b))ground(b)}}
  function greet(){for(const h of crowd())if(mine(body(h))&&up(h))tell(1,heroes.indexOf(h),on[h].i,2);if(up(me()))state()}

  // ---- The lens: from the side of the yellow arms, so that both faces are seen when two of them pull, and so high
  // that the medal which drops in at the top does not lie on them
  const eye={x:0,z:0,y:1,far:3,high:1.3,yaw:0,id:''};
  function shoot(dt){
    const h=me(),q=on[h],b=lead();let x=0,z=0,y=.8,far=2.6,high=1.2,yaw=.86,id='';
    if(q&&q.stage!=='go'){const small=h!=='girl'&&who(0)!=='girl';id='gym';x=rig.x-.42;z=rig.z+.05;if(who(1)){x=rig.x-.62;yaw=.58;far=2.6;high=1.15}y=small?.66:who(1)?.84:1.0;if(small)far-=.35;
      // A phone that lies on its side: the buttons are nearer to the feet there.
      if(my.wide)y-=who(1)?.10:.08;
      // The medal drops in at the top: a step back, so that it does not lie on his face.
      if(time-my.medal<3){far+=.75;y+=small?.38:.42}}
    else if(air[h]&&air[h].kind!==F.STEP){id='gym';x=b.x;z=b.z;y=h==='girl'?.56:.36;far=air[h].kind===F.KNOT?2.35:2.8;high=1.10;yaw=eye.yaw||.3}
    if(!id){lens=null;eye.id='';return}
    if(!eye.id){eye.id='gym'+(++film);Object.assign(eye,{x,z,y,far,high,yaw});lens={id:eye.id,x,z,yaw,far,y,high,free:false,own:true,melt:true}}
    const e=1-exp(-dt*3);for(const n of ['x','z','y','far','high','yaw'])lens[n]=eye[n]+=({x,z,y,far,high,yaw}[n]-eye[n])*e
  }

  // ---- What the button says
  const go={id:'gym',ride:true,label:'Тренажёр!',icon:'gym-ride',at:{x:0,z:0},range:1.35,bias:-1.6,hop:1,tap:()=>come(0)},rival={id:'gym-rival',ride:true,label:'Кто сильнее?',icon:'gym-pull',at:{x:0,z:0},range:1.9,bias:-2.4,hop:1,tap:()=>come(1)},more={id:'gym-more',label:'Ещё раз!',icon:'gym-ride',at:null,range:3,bias:-1.6,hop:2,tap:encore};
  function offers(a){
    if(!ready()||gap(a,rig)>3)return none;
    // For a while after a tumble it goes on saying «once more».
    if(time-my.fell<5&&free(0)){more.at=a;return [more]}
    if(free(0)){const p=door(0,a);go.at.x=p.x;go.at.z=p.z;return [go]}
    // Somebody trains already: from any side one runs round the post to pull against him.
    if(who(0)&&free(1)){rival.at.x=a.x;rival.at.z=a.z;return gap(a,rig)<2.1?[rival]:none}
    return none
  }
  // Down again: while the stars still turn about my head it says «once more».
  function prompt(){const f=air[me()];if(my.on!=='fly'||!f||f.kind===F.SHRUG||f.t<f.T+.45||!free(0))return null;more.at=lead();return more}
  function encore(){
    const h=me(),f=air[h],b=lead();if(!f)return come(0);if(f.t<f.T)return false;
    K.fresh(spare);F.flying(f,spare,K.winter);delete air[h];bare(b);ground(b,{x:spare.x,z:spare.z});my.on='';return come(0)
  }
  // The two feet. Whoever has just stumbled looks for them first. Twice the same: it goes out for a blink and glows again, and
  // the other one turns pale at the very moment of the press: not this one now.
  const board={list:[{id:'gym-0',icon:'gym-left',label:'Левая нога',color:'#ffb9ab',lit:false,mark:''},{id:'gym-1',icon:'gym-right',label:'Правая нога',color:'#a9dcff',lit:false,mark:''}],down:press};
  function pads(){
    const q=on[me()];if(my.on!=='train'||!q||q.stage!=='on'||!st.on||q.i&&!duel())return null;const paw=me()!=='girl',lost=st.trip<find;
    for(const i of [0,1]){const p=board.list[i];p.icon=(paw?'gym-paw-':'gym-')+(i?'right':'left');p.lit=glows()===i;p.dim=m.same&&!lost&&st.want!==i;p.mark=lost&&my.wrong===i?'bad':''}
    return board
  }
  const glows=()=>st.on&&!st.over&&st.trip>=find&&!(m.same&&st.since<.11)?st.want:-1;
  // The first time: which button the drawn hand shows, or −1.
  const teach=()=>my.first&&my.on==='train'&&up(me())&&st.n<5&&!duel()?glows():-1;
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
  return {m,on,air,jobs,my,body,who,offers,prompt,wish,has,tick,hear:K.listen(heard),greet,gone,release,fit,menu,things,come,press,launch,jump,pads,glows,teach,steps:st,own:()=>my.on==='train'&&up(me())?on[me()]:null,
    // Where the number would lie under something of the page: the medal, or, on a phone on its side, the upper edge above a small one.
    aside:()=>my.on==='train'&&(my.wide?me()!=='girl':time-my.medal<3),beaten:()=>up(me())&&!on[me()].i&&(pro.best('gym')||1e9)<m.rep,pose:shape,
    place:{x:rig.x,z:rig.z,r:15},busy:()=>!!my.on,view(aspect){my.wide=aspect>1.9;return lens},tap:()=>!!my.on,
    loose:()=>['girl','dog'].some(h=>on[h]||air[h]||jobs[h]),still:()=>!!my.on,nameless:b=>{const h=heroOf(b);return !!h&&!!(up(h)||air[h])},
    post:b=>{const h=heroOf(b);return h&&up(h)?{x:rig.x-.2,z:rig.z+1.5}:null}}
}
