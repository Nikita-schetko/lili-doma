import {clamp,turn} from '../../navigation.js';
import {floorY} from '../layout.js';
import {makeSkill} from '../../skill.js';
import * as F from './climb-films.js';
import {pose as freshPose} from './swing-films.js';
import {makeStand,heroes,gap} from './spin-kit.js';

// The red monkey bars. The girl climbs the ladder (stick up, or the button), and hand over hand to the other
// end: a press in the green is one bar, a hasty one and a hand slips, she dangles and laughs. Hasty once more
// and she rolls over the ground. The stick alone takes her across too, slowly. The pink button: upside down,
// and hello to whoever stands below. A cat runs up a post, walks on top (too quick and his paws go between
// the bars) and bats at her hands. Lili cannot climb: she leaps for a shoe and runs off with it.
//
// The owner of a body decides what becomes of it, the others are told stages, bars, slips and flights. The
// shoe belongs to the game: whoever moves Lili says that she has it, whoever moves the girl that it is back.
// Places and poses are in climb-films.js, the shoe, sounds and pictures in climb-parts.js. No page, no three.
const {PI,abs,min,max,exp,sin,cos,hypot,atan2,floor}=Math,none=[];
const {rig,last}=F;
export const climbMedals=[
  {id:'climb-across',name:'Обезьянка',hint:'Пройди по всем перекладинам за один раз: жми в зелёном и ни разу не сорвись.',icon:'climb-across'},
  {id:'climb-bat',name:'Летучая мышь',hint:'Повисни вниз головой и поздоровайся с тем, кто внизу.',icon:'climb-bat'},
  {id:'climb-top',name:'Канатоходец',hint:'За кота: пройди по самому верху туда и обратно и не провались.',icon:'climb-top'}
];
// Numbers go over the network: new ones to the end.
export const stages=['go','up','reach','hang','slip','bat','post','top','dangle','snap','leap','nose'];
export const shoeFor=38,near=13,catchAt=1.45;
const {isCat}=F,idx=h=>heroes.indexOf(h);

export function makeClimb(given){
  const {walk,nav,taken=()=>false}=given,K=makeStand('climb',{walk,nav,season:given.season,emit:given.emit||(()=>{}),tell:given.tell||(()=>{}),taken}),{tell,emit,mine,me,body,lead,there,live,led,random,ground,bare,wear,put,heroOf}=K;
  const on={},air={},jobs={},shoe={by:'',t:0},my={on:'',t:0,tug:0,loose:true,side:0,fwd:0,beat:0,zone:null,clean:false,row:0,hitAt:-9};
  const skill=makeSkill({wide:.27,from:.36,to:.97,random}),pose=freshPose(),spare=freshPose();let time=0,said=0,film=0,lens=null,called=-99;
  const crowd=()=>heroes.filter(h=>on[h]),is=(h,...s)=>!!on[h]&&s.indexOf(on[h].stage)>=0,hangs=()=>is('girl','hang','slip'),aloft=()=>is('girl','reach','hang','slip','bat');
  const spotOf=h=>{const b=body(h);return {x:b.x,y:max(0,b.y-floorY)+(h==='girl'?1.1:.45),z:b.z,who:h}};
  const ready=()=>K.ready()&&!my.on&&!air[me()];
  const door=(h,b)=>F.doorsOf(h).filter(d=>nav.valid(d.x,d.z,.22)).sort((p,q)=>gap(p,b)-gap(q,b))[0]||F.doorsOf(h)[0];

  // ---- Who does what up there
  function begin(h,stage='go'){
    return on[h]={h,stage,t:0,in:9,from:null,way:0,kick:0,pos:0,go:0,mv:9,step:.4,hand:1,slips:0,glad:0,swing:0,spin:0,back:false,hello:9,idle:0,a:1,b:1,x:rig.x,z:rig.z,head:-PI/2,pace:0,wob:0,bat:9,look:0,falls:-99,end:0,legs:0,side:1,dx:0,got:false,lick:9,leaps:0,wait:0,bot:false}
  }
  // The next stage. `quiet`: it came from somebody else.
  function stage(q,s,quiet){
    const b=body(q.h),was=q.stage;q.stage=s;q.t=0;
    if(was==='go'||s==='nose'||was==='nose'){q.in=0;q.from={x:b.x,y:max(0,b.y-floorY),z:b.z,h:b.heading};b.goal=null}
    if(s==='slip'||s==='dangle')q.falls=time;if(s!=='bat')q.back=false;if(s==='bat')q.swing=q.spin=0;
    if(!quiet&&mine(b)){tell(1,idx(q.h),stages.indexOf(s),q.pos,q.a*2+q.b,q.x,q.z);emit('stage',Object.assign(spotOf(q.h),{stage:s,was}))}
    else emit('stage',Object.assign(spotOf(q.h),{stage:s,was}))
  }
  function come(h=me()){
    if(h===me()){if(!ready())return false;if(walk.busy())walk.stop();if(walk.tom&&walk.tom.on&&walk.who==='cat')walk.tom.alight()}
    if(on[h]||air[h])return false;
    const q=begin(h),b=body(h);b.goal=null;delete jobs[h];if(isCat(h)){const d=door(h,b);q.a=d.a;q.b=d.b}
    // Led by the game she begins behind the bars: before them she would hide the shoe.
    if(h==='dog')q.side=h===me()&&b.z>=rig.z?1:-1;
    if(h===me())Object.assign(my,{on:'up',t:0,tug:0,loose:hypot(my.side,my.fwd)<.2,beat:0,zone:skill.zone(),clean:false,row:0});else q.bot=true;
    tell(1,idx(h),0,0,q.a*2+q.b,0,0);emit('come',spotOf(h));return true
  }
  function leave(h,tellIt){
    const q=on[h];if(!q)return;const b=body(h),was=q.stage!=='go';delete on[h];if(was&&b){bare(b);if(mine(b))ground(b,h==='dog'?{x:b.x,z:rig.z+q.side*1.05}:door(h,b))}
    if(tellIt&&b&&mine(b))tell(7,idx(h));if(h===me()&&my.on==='up')my.on=''
  }
  const target=h=>h==='dog'?{x:clamp(body('girl').x,rig.x-1,rig.x+1),z:rig.z+on.dog.side*1.05}:door(h,body(h));
  function arrive(q,dt){
    const b=body(q.h);if(!mine(b)){if(q.t>10)leave(q.h,false);return}
    const p=target(q.h);if(walk.kit.go(b,p,3.2,dt,.16)&&gap(b,p)<.75||q.t>3&&gap(b,p)<1.4)stage(q,q.h==='girl'?'up':q.h==='dog'?'snap':'post');else if(q.t>7)leave(q.h,true)
  }

  // ---- The girl
  function reachOut(q,way,hit,quiet){
    // hit 0: a hand has slipped.
    q.idle=0;if(!quiet)tell(4,q.pos,way,hit);
    if(hit<=0){q.hand=q.pos%2?1:-1;q.slips++;q.pos=q.go=Math.round(q.pos);q.mv=9;stage(q,'slip',true);return}
    q.pos=Math.round(q.pos);q.go=clamp(q.pos+way,0,last);q.at=q.pos;q.mv=0;q.step=hit>=2?.34:.46;q.kick=hit>=2?1:.5;q.hit=hit;if(me()==='girl')my.beat=0;emit('grab',Object.assign(spotOf('girl'),{n:q.go,hit}))
  }
  const period=()=>max(.70,1.0-.05*my.row),value=()=>{const k=my.beat%2;return k<1?k:2-k};
  function renew(){my.beat=0;my.zone=skill.zone()}
  function pressGirl(q){
    if(q.stage==='up'){q.way=min(F.WAY,q.way+rig.step/2);q.kick=1;emit('rung',Object.assign(spotOf('girl'),{n:q.way/rig.step*2}));if(q.way>=F.WAY-.01)stage(q,'reach');return}
    if(q.stage==='slip'){
      // Calm down first. Who hammers on loses the other hand as well.
      if(q.t<.38){if(q.t>.12)launch('girl',F.THROWN,1+(q.slips%2))}else{stage(q,'hang');renew()}return
    }
    if(q.stage==='bat'){if(q.t>F.FLIP&&!q.back)hello(q);return}
    if(q.stage!=='hang'||q.mv<.16)return;
    if(q.pos>=last&&q.mv>=q.step){launch('girl',F.JUMP);return}
    const z=my.zone||(my.zone=skill.zone()),v=q.mv<q.step?0:value(),e=skill.near(z,.08),
      // Too early is only the first time the mark goes up: then it swings to and fro and waits for her.
      hit=v>=z.from-.015&&v<=z.to+.015?2:v>=e[0]||my.beat>1?1:0;
    skill.done(hit===2);if(hit===0||my.beat>1.35){my.clean=false;my.row=0}else my.row++;reachOut(q,1,hit)
  }
  function hello(q){
    q.hello=0;let to='',d=2.6;const g=body('girl');for(const h of heroes)if(h!=='girl'&&there(h)&&!isUp(h)&&gap(body(h),g)<d){d=gap(body(h),g);to=h}
    if(to&&on[to])on[to].lick=0;if(to&&mine(body(to))&&to!==me())body(to).cheer=1;tell(11,idx(to));emit('hello',Object.assign(spotOf('girl'),{to}));if(to&&me()==='girl')emit('medal',{id:'climb-bat'})
  }
  const isUp=h=>is(h,'post','top','dangle');
  function flip(q){if(q.stage==='hang'&&q.mv>=q.step)stage(q,'bat');else if(q.stage==='bat'&&q.t>F.FLIP&&!q.back){q.back=true;q.t=0;tell(12)}}
  function girlRun(q,dt){
    const m=mine(body('girl'));q.kick*=exp(-dt*3.2);q.glad=max(0,q.glad-dt);q.idle+=dt;q.hello+=dt;
    if(q.stage==='reach'&&q.t>=F.TURN){q.stage='hang';q.t=0;q.idle=0;if(q.h===me()){renew();my.clean=true;my.row=0}}
    if(q.mv<q.step){q.mv+=dt;q.pos=q.at+(q.go-q.at)*F.smooth(min(1,q.mv/q.step));if(q.mv>=q.step){q.pos=q.go;landed(q)}}
    if(q.stage==='slip'&&q.t>=F.SLIP&&m){stage(q,'hang');if(q.h===me())renew()}
    if(q.stage==='bat'){if(q.back&&q.t>=F.FLIP){q.stage='hang';q.t=0;q.back=false;if(q.h===me())renew()}else{q.spin+=(-6.5*sin(q.swing)-.55*q.spin)*dt;q.swing=clamp(q.swing+q.spin*dt,-1.0,1.0)}}
    else{q.spin=q.kick*.1;q.swing*=exp(-dt*4)}
  }
  function landed(q){
    if(q.h===me())renew();if(q.go<last)return;
    q.glad=2;emit('across',Object.assign(spotOf('girl'),{mine:me()==='girl'}));for(const h in jobs)if(mine(body(h)))body(h).cheer=1;
    if(me()==='girl'&&my.clean&&my.row>=last){emit('medal',{id:'climb-across'})}my.clean=false
  }

  // ---- The cat
  function pressCat(q){
    if(q.stage==='dangle'){if(q.t>.5&&q.t<F.SCRAMBLE-.2)q.t=F.SCRAMBLE-.2;return}
    if(q.stage!=='top')return;const g=on.girl;
    if(hangs()&&abs(body('girl').x-q.x)<.75){swat(q.h);return}
    launch(q.h,F.JUMP,0,1)
  }
  function swat(h){
    const q=on[h],g=body('girl');if(!q||q.stage!=='top'||q.bat<1.1)return;q.bat=0;q.pace=0;q.head=g.x<q.x?-PI/2:PI/2;q.x=clamp(g.x+(g.x<q.x?.42:-.42),rig.x-1,rig.x+1);tell(9,idx(h),q.x,q.head);emit('swat',spotOf(h));tickle()
  }
  // He has touched her fingers: that tickles, and one hand is off. Her own screen says so.
  function tickle(){const g=on.girl;if(g&&g.stage==='hang'&&mine(body('girl'))){if(g.h===me()){my.clean=false;my.row=0}g.mv=9;g.pos=Math.round(g.pos);reachOut(g,1,0)}}
  function catRun(q,dt){
    q.bat+=dt;q.glad=max(0,q.glad-dt);q.look=max(0,q.look-dt);const m=mine(body(q.h));
    if(q.stage==='post'&&q.t>=F.POST){q.stage='top';q.t=0;q.x=rig.x+q.a*(rig.end-.18);q.z=rig.z+q.b*.30;q.head=-q.a*PI/2;q.end=q.a;q.legs=0;emit('top',spotOf(q.h))}
    if(q.stage==='dangle'&&q.t>=F.SCRAMBLE&&m){q.wob=0;q.falls=time;stage(q,'top')}
    if(q.stage!=='top'||!m)return;
    q.wob=clamp(q.wob+(q.pace>1.05?(q.pace-.75)*.62:-1.05)*dt,0,1);
    if(q.wob>=1){q.legs=0;if(time-q.falls<6){launch(q.h,F.JUMP,0,1);return}q.x=rig.x+clamp(Math.round((q.x-rig.x-.13)/rig.gap)*rig.gap+.13,-.9,.9);q.wob=0;q.pace=0;stage(q,'dangle');return}
    const s=q.x-rig.x>.82?1:q.x-rig.x<-.82?-1:0;if(s&&s!==q.end){q.end=s;if(++q.legs===2){q.glad=1.6;emit('walker',spotOf(q.h));if(q.h===me())emit('medal',{id:'climb-top'})}}
  }
  // `x,z`: where to, 0…1.
  function strut(q,x,z,dt){
    const n=min(1,hypot(x,z)),k=1-exp(-dt*8);if(q.bat<.6){q.pace=0;return false}
    q.pace+=((n>.12?n*1.75:0)-q.pace)*k;if(n>.12)q.head+=turn(q.head,atan2(x,z))*k;
    const X=q.x+(n>.12?x/hypot(x,z):0)*q.pace*dt,Z=q.z+(n>.12?z/hypot(x,z):0)*q.pace*dt;q.x=clamp(X,rig.x-1.0,rig.x+1.0);q.z=clamp(Z,rig.z-.46,rig.z+.46);return X!==q.x||Z!==q.z
  }

  // ---- Lili and the shoe
  const swinging=value;
  function pressDog(q){
    if(q.stage==='nose'){q.lick=0;tell(13);emit('lick',spotOf('dog'));return}
    if(q.stage!=='snap'||q.t<.25||time-my.hitAt<.35)return;my.hitAt=time;
    const v=swinging(),z=my.zone||(my.zone=skill.zone()),hit=v>=z.from-.015&&v<=z.to+.015;skill.done(hit);my.zone=skill.zone();spring(q,hit&&hangs()&&!shoe.by)
  }
  function spring(q,got){
    const g=body('girl');q.x=clamp(g.x,rig.x-1,rig.x+1);q.dx=.0;q.got=got;q.leaps++;q.stage='leap';q.t=0;tell(10,q.x,q.side,got?1:0);emit('leap',Object.assign(spotOf('dog'),{got}))
  }
  function dogRun(q,dt){
    const m=mine(body('dog')),g=body('girl');q.lick+=dt;
    if(q.stage==='leap'){
      if(q.got&&!shoe.by&&q.t>=.12+F.LEAP/2)grabShoe(m);
      if(q.t<(q.got?F.LEAP+.35:F.LEAP+.85))return;q.side=-q.side;q.stage='snap';q.t=0;if(!q.got)return;
      if(m)leave('dog',true);return
    }
    if(!m)return;
    if(!aloft()){q.wait+=dt;if(q.wait>1.4)leave('dog',true);return}q.wait=0;
    if(is('girl','bat')&&on.girl.t>.4&&q.stage==='snap'){q.x=F.barX(Math.round(on.girl.pos)+1)+.40;q.z=rig.z;stage(q,'nose');return}
    if(q.stage==='nose'&&!is('girl','bat')){q.z=rig.z+q.side*1.02;stage(q,'snap');return}
    if(q.stage==='snap'){q.x+=clamp(clamp(g.x,rig.x-1,rig.x+1)-q.x,-dt*1.3,dt*1.3);q.z=rig.z+q.side*1.02}
  }
  function grabShoe(own){shoe.by='dog';shoe.t=0;my.thief=false;my.look=0;if(own)tell(5);emit('shoe',Object.assign(spotOf('girl'),{mine:me()==='girl'}))}
  function giveBack(quiet){if(!shoe.by)return;shoe.by='';shoe.t=0;if(!quiet)tell(6);delete jobs.dog;emit('back',Object.assign(spotOf('girl'),{mine:me()==='girl'}))}

  // ---- Down
  function launch(h,kind,n=0,flips=0,way=0){
    const q=on[h],b=body(h);if(!q||q.stage==='go'||!b)return false;const o=shape(h,spare);if(!o)return false;
    if(q.stage==='bat'&&!flips&&q.t>F.FLIP*.7)flips=abs(q.spin)>1.1||abs(q.swing)>.45?1:0;
    const more=kind===F.THROWN?[0,.95,1.55][n]:0,to=K.clearing(h,{x:clamp(o.x,rig.x-1,rig.x+1),z:rig.z},way,1.32,more,a=>isUp(a)||a==='girl'&&aloft(),(x,z)=>abs(z-rig.z)>.92||abs(x-rig.x)>1.5);
    if(!to){leave(h,true);return true}
    if(mine(b))tell(3,idx(h),kind+10*n+100*flips,to.x,to.z);fly(h,kind,n,o,to.x,to.z,flips);return true
  }
  function fly(h,kind,n,o,x,z,flips){if(h==='girl')called=time;air[h]=F.drop(h,kind,n,o,x,z,flips);const bot=on[h]&&on[h].bot;air[h].bot=bot;delete on[h];if(h===me()){my.on='fly';my.t=0}emit('off',Object.assign(spotOf(h),{kind,flips}))}
  function soar(dt){
    for(const h of heroes){
      const f=air[h];if(!f)continue;const b=body(h),was=f.t;f.t+=dt;if(!b||!there(h)||!mine(b)&&!live(h)&&f.t>4){delete air[h];if(b)bare(b);continue}
      for(const [t,cue] of f.score)if(was<t&&f.t>=t){K.fresh(spare);F.falling(f,spare,K.winter);emit('film',{cue,who:h,x:spare.x,y:spare.y,z:spare.z,kind:f.kind})}
      if(f.t>=f.end){K.fresh(spare);F.falling(f,spare,K.winter);const p={x:spare.x,z:spare.z};delete air[h];bare(b);if(mine(b))ground(b,p);if(h===me()&&my.on==='fly')my.on=''}
    }
  }

  // ---- The friends whom nobody plays
  const mayStay=h=>{const b=body(h);return !!b&&mine(b)&&!live(h)&&there(h)&&!taken(b)};
  const places=[[-1.55,1.55],[1.7,1.35],[-1.9,.2]];
  function callGirl(){if(live('girl'))return false;called=time;if(mine(body('girl'))){if(!led('girl')||on.girl||air.girl)return false;const b=body('girl');if(gap(b,rig)>near+4)return false;return come('girl')}tell(8);return true}
  function friends(dt){
    const g=on.girl,busy=aloft()||is('girl','up');
    // Lili below, one cat on top, the rest look on.
    // A cat's player alone up there gets company: whom else should he tickle?
    if(isCat(me())&&is(me(),'top')&&on[me()].t>1.6&&!on.girl&&!air.girl&&!shoe.by&&time-called>9)callGirl();
    let k=0,cats=heroes.filter(h=>isCat(h)&&isUp(h)||is(h,'go')&&isCat(h)).length;
    for(const h of ['dog','cat','red','girl']){
      const b=body(h);if(!b||h===me()||live(h)||!mine(b)||air[h])continue;
      const q=on[h];
      if(q){if(!q.bot)q.bot=true;if(!mayStay(h)){leave(h,true);continue}if(h==='girl')girlBot(q,dt);else if(h==='dog')dogBot(q,dt);else catBot(q,dt);continue}
      if(h==='girl'&&shoe.by==='dog'&&!live('girl')){chase(dt);continue}
      if(h==='dog'&&shoe.by==='dog'){flee(dt);continue}
      const go=busy&&(jobs[h]?mayStay(h):led(h)&&gap(b,rig)<near);
      if(!go){if(jobs[h])endJob(h);continue}
      const j=jobs[h]||(jobs[h]={t:0,there:false});j.t+=dt;
      if(j.t>.6&&aloft()){if(h==='dog'&&!shoe.by){delete jobs[h];bare(b);come(h);continue}if(isCat(h)&&!cats&&j.t>1.6){cats++;delete jobs[h];bare(b);come(h);continue}}
      const p=places[k++%3],to={x:rig.x+p[0],z:rig.z+p[1]};if(walk.kit.go(b,to,2.6,dt,.25)){walk.kit.rest(b,dt);walk.kit.face(b,body('girl'),dt,5);j.there=true}else j.there=false
    }
  }
  function endJob(h){delete jobs[h];const b=body(h);if(b&&!air[h]&&!on[h])bare(b)}
  function girlBot(q,dt){
    q.wait+=dt;
    if(q.stage==='up'){if(q.wait>.45){q.wait=0;pressGirl(q)}}
    else if(q.stage==='hang'&&q.mv>=q.step){
      // With Lili's player below she takes her time.
      const slow=live('dog')&&is('dog','snap','leap')?2.6:1.15;if(shoe.by){if(q.wait>.7)launch('girl',F.JUMP);return}
      if(q.wait<slow)return;q.wait=0;if(q.pos>=last){launch('girl',F.JUMP);return}
      if(q.pos===3&&!q.done){q.done=1;stage(q,'bat');return}reachOut(q,1,random()<.13&&q.slips<2?0:random()<.6?2:1)
    }else if(q.stage==='bat'){if(q.wait>1.6&&q.done===1){q.done=2;q.wait=0;hello(q)}else if(q.wait>2&&q.done===2){q.done=3;q.wait=0;flip(q)}}
    else if(q.stage==='slip')q.wait=0
  }
  function dogBot(q,dt){
    const g=on.girl;if(q.stage!=='snap'||!g)return;q.late=(q.late===undefined?2.2:q.late)-dt;
    if(hangs()&&!shoe.by&&(q.late<0||g.stage==='slip'&&g.t>.25&&g.t<.6&&q.t>.4)){q.late=3.0+1.2*random();spring(q,g.stage==='slip'||g.idle>6||q.leaps>=2&&random()<.35)}
  }
  function catBot(q,dt){
    const g=on.girl,b=body('girl');if(q.stage!=='top')return;
    if(!aloft()){q.wait+=dt;if(q.wait>1.6)launch(q.h,F.JUMP,0,1);else strut(q,0,0,dt);return}q.wait=0;
    const x=clamp(b.x-.42,rig.x-1,rig.x+1)-q.x,z=rig.z-q.z;strut(q,abs(x)>.07?clamp(x*2.5,-.56,.56):0,abs(z)>.06&&abs(x)<.4?clamp(z*2,-.4,.4):0,dt);if(abs(x)<.12&&q.pace<.2){q.look=.5;q.head+=turn(q.head,PI/2)*min(1,dt*6)}
    // Only who hangs there and does nothing gets his paw.
    if(g.stage==='hang'&&g.idle>2.6&&abs(x)<.25&&q.bat>4.5)swat(q.h)
  }
  // She runs off with it, looks round, waits until one is near, and off again. In the end she lies down.
  const round=[[-2.1,3.0],[2.9,2.6],[3.0,-1.4],[-.4,2.5],[1.2,-2.2],[-2.2,-1.7]];
  function flee(dt){
    const b=body('dog'),g=body('girl');if(!mayStay('dog')){giveBack();return}
    const j=jobs.dog&&jobs.dog.kind==='flee'?jobs.dog:(jobs.dog={kind:'flee',t:0,run:0,to:null,there:false});j.t+=dt;const d=gap(b,g),tired=j.t>13;
    if(!tired&&(d<1.75||!j.to&&j.t<.4)&&!j.to){
      let best=-9;for(const p of round){const q={x:rig.x+p[0],z:rig.z+p[1]};if(!nav.valid(q.x,q.z,.3))continue;const s=gap(q,g)-.35*gap(q,b)+random();if(s>best&&gap(q,b)>.9){best=s;j.to=q}}
      if(j.to)emit('tease',spotOf('dog'))
    }
    if(j.to&&!tired){j.there=false;j.run+=dt;if(walk.kit.go(b,j.to,2.05,dt,.3)||j.run>4){j.to=null;j.run=0}}else{j.to=null;walk.kit.rest(b,dt);walk.kit.face(b,g,dt,6);j.there=true;j.tired=tired}
  }
  function chase(dt){
    const b=body('girl'),d=body('dog');if(!mayStay('girl')){giveBack();return}
    const j=jobs.girl&&jobs.girl.kind==='chase'?jobs.girl:(jobs.girl={kind:'chase',t:0,there:false});j.t+=dt;const far=gap(b,d);
    if(far<.85){walk.kit.rest(b,dt);endJob('girl');giveBack();return}
    if(j.t>12){walk.kit.rest(b,dt);walk.kit.face(b,d,dt,6);j.there=true;return}walk.kit.go(b,d,2.15,dt,.6)
  }

  // ---- How h looks at this moment
  function shape(h,o){
    const q=on[h];if(!air[h]&&(!q||q.stage==='go'))return null;K.fresh(o);if(air[h])return F.falling(air[h],o,K.winter);F.shaped(q,o,time);if(q.in<F.HOP&&q.from)F.hop({h,t:q.in,from:q.from},o);return o
  }
  function idler(h,o){
    const j=jobs[h],f=o.f;
    if(j.kind==='flee'){f.k=1;f.mouth=.28;f.wag=1;if(j.there){const k=.6+.4*sin(time*4);f.bow=j.tired?0:.8*k;f.sit=j.tired?1:0;f.hx=.1-.2*k;f.hz=.25*sin(time*6)}return}
    if(j.kind==='chase'){f.k=1;f.laugh=.8;if(j.there){f.right=f.left=1;f.rx=-.25;f.lx=.25;f.ry=f.ly=.75;f.rz=f.lz=.25;f.wide=.3}return}
    F.watching(h,o,on.girl,time,0)
  }

  // ---- Every step
  function tick(dt,push=0,input=null){
    if(!(dt>0))return;K.due();time+=dt;const ix=input?input.x||0:0,iz=input?input.z||0:0,cy=cos(eye.yaw),sy=sin(eye.yaw);my.side=ix*cy+iz*sy;my.fwd=ix*sy-iz*cy;if(push<.2)my.loose=true;
    if(!my.on&&mine(lead())){if(on[me()]){Object.assign(my,{on:'up',t:0,tug:0,loose:push<.2,zone:my.zone||skill.zone()});on[me()].bot=false;delete jobs[me()]}else if(air[me()])my.on='fly'}
    if(my.on)my.t+=dt;
    for(const h of crowd()){
      const q=on[h],b=body(h);if(!q)continue;if(!b||!there(h)||!mine(b)&&!live(h)&&!q.host||q.host&&!live(q.host)&&!mine(b)){leave(h,false);continue}
      // His own screen says every 1.3 s that he is up here. Long nothing: his goodbye has got lost.
      if(mine(b))q.quiet=0;else if((q.quiet=(q.quiet||0)+dt)>5.5&&q.stage!=='go'||q.quiet>15){leave(h,false);continue}
      q.t+=dt;q.in+=dt;if(q.stage==='go')arrive(q,dt);else if(h==='girl')girlRun(q,dt);else if(h==='dog')dogRun(q,dt);else catRun(q,dt)
    }
    steer(dt,push,ix,iz);friends(dt);soar(dt);
    if(shoe.by){shoe.t+=dt;if(push>.35)my.look+=dt;if(shoe.t>shoeFor&&mine(body('girl'))||shoe.t>shoeFor+6)giveBack(!mine(body('girl')))}
    const r=given.rounds&&given.rounds.now();if(r&&r.key!=='end'){for(const h of crowd())if(mine(body(h))&&r.in(h))leave(h,true);if(shoe.by&&mine(body('girl'))&&r.at>0)giveBack()}
    for(const h of heroes){
      const b=body(h);if(!b)continue;const o=there(h)?shape(h,pose):null;
      if(o){if(mine(b))put(b,o);wear(b,o)}else if(jobs[h]&&!on[h]&&(jobs[h].there||jobs[h].kind)){K.fresh(pose);idler(h,pose);wear(b,pose)}else if(h==='dog'&&shoe.by==='dog'&&!b.fun){K.fresh(pose);pose.f.mouth=.28;pose.f.wag=.6;wear(b,pose)}else if(h==='dog'&&shoe.by==='dog'&&b.fun.climb);else bare(b)
    }
    if(time-said>1.3&&crowd().some(h=>mine(body(h))&&on[h].stage!=='go')){said=time;state()}
    shoot(dt)
  }
  function steer(dt,push,ix,iz){
    if(my.on!=='up')return;const h=me(),q=on[h];if(!q){my.on='';return}
    if(q.stage==='go'){my.tug=push>.4?my.tug+dt:0;if(my.tug>(my.loose?.32:1.7)){leave(h,true);emit('cancel',{})}return}
    my.beat+=q.mv<q.step?0:dt/period();if(!my.loose)return;const {side,fwd}=my;
    if(h==='girl'){
      const on1=side<-.4||fwd>.5,down=fwd<-.55&&abs(side)<.5;my.tug=down?my.tug+dt:0;
      if(q.stage==='up'){
        const v=fwd>.3||side<-.4?.55:down?-.6:0,was=floor(q.way/(rig.step/2)+1e-6);q.way=clamp(q.way+v*dt,0,F.WAY);if(floor(q.way/(rig.step/2)+1e-6)!==was&&v)emit('rung',Object.assign(spotOf('girl'),{n:was+1}));
        if(q.way>=F.WAY&&v>0)stage(q,'reach');else if(q.way<=0&&down&&my.tug>.3)launch(h,F.JUMP)
      }else if(q.stage==='hang'){
        if(my.tug>.55)launch(h,F.JUMP);else if(q.mv>=q.step&&my.beat>1.02){if(on1&&q.pos<last){my.clean=false;my.row=0;reachOut(q,1,1)}else if(side>.4&&!on1&&q.pos>0){my.clean=false;reachOut(q,-1,1)}}
      }else if(q.stage==='bat'&&q.t>F.FLIP&&!q.back){q.spin+=-side*5.2*dt;if(my.tug>.55)launch(h,F.JUMP)}
    }else if(h==='dog'){my.tug=push>.5?my.tug+dt:0;if(my.tug>.35&&q.stage!=='leap')leave(h,true)}
    else if(q.stage==='top'){const edge=strut(q,ix,iz,dt);my.tug=edge&&push>.6?my.tug+dt:0;if(my.tug>.7)launch(h,F.JUMP,0,1,atan2(ix,iz))}
  }

  // ---- The others
  function fit(b,h){
    if(mine(b))return;const q=on[h];
    if(q&&!air[h]){if(q.stage==='up')q.way=clamp(b.y-floorY,0,F.WAY);else if(q.stage==='top'){q.x=clamp(b.x,rig.x-1,rig.x+1);q.z=clamp(b.z,rig.z-.46,rig.z+.46);q.head=b.heading;q.pace=b.pace||0}else if(q.stage==='snap'){q.x=clamp(b.x,rig.x-1,rig.x+1)}}
    const o=shape(h,spare);if(o)put(b,o)
  }
  function state(){for(const h of crowd()){const q=on[h];if(!mine(body(h))||q.stage==='go')continue;tell(2,idx(h),stages.indexOf(q.stage),Math.round(q.pos),q.a*2+q.b,h==='dog'?q.side:q.wob,shoe.by?1:0,q.x)}}
  function theirs(h,from,s,pos,ab,x){
    let q=on[h];if(!q){if(air[h]&&air[h].t<.8)return null;delete air[h];q=begin(h,s);q.in=9;q.t=9;q.pos=q.go=pos}
    q.host=from;q.quiet=0;q.a=ab<0?-1:1;q.b=ab-q.a*2<0?-1:1;if(x)q.x=x;return q
  }
  function heard(from,kind,...v){
    if(kind===8){if(mine(body('girl'))&&!live('girl'))callGirl();return}
    if(kind===5){if(!shoe.by&&!mine(body('dog')))grabShoe(false);return}
    if(kind===6){giveBack(true);return}
    if(kind===4){const q=on.girl;if(!q||mine(body('girl')))return;q.pos=v[0];if(q.stage!=='hang'&&v[2]>0){q.stage='hang';q.t=0}reachOut(q,v[1],v[2],true);return}
    if(kind===10){const q=on.dog;if(mine(body('dog')))return;const d=q||begin('dog','snap');d.host=from;d.x=v[0];d.side=v[1]<0?-1:1;d.got=!!v[2];d.stage='leap';d.t=0;emit('leap',Object.assign(spotOf('dog'),{got:d.got}));return}
    if(kind===11){const q=on.girl;if(!q||mine(body('girl')))return;q.hello=0;const to=heroes[v[0]]||'';if(to&&on[to])on[to].lick=0;if(to&&mine(body(to))&&to!=='girl')body(to).cheer=1;emit('hello',Object.assign(spotOf('girl'),{to}));return}
    if(kind===12){const q=on.girl;if(q&&!mine(body('girl'))&&q.stage==='bat'){q.back=true;q.t=0}return}
    if(kind===13){if(on.dog&&!mine(body('dog'))){on.dog.lick=0;emit('lick',spotOf('dog'))}return}
    const h=heroes[v[0]],b=h&&body(h);if(!b)return;
    if(kind===9){const q=on[h];if(!q||mine(b))return;q.stage='top';q.bat=0;q.x=v[1];q.head=v[2];emit('swat',spotOf(h));tickle();return}
    if(mine(b))return;
    if(kind===1){const s=stages[v[1]];if(!s)return;if(s==='go'){if(!on[h]){delete air[h];const q=begin(h);q.host=from;q.a=v[3]<0?-1:1;q.b=v[3]-q.a*2<0?-1:1}return}const had=on[h];const q=had||theirs(h,from,'go',v[2],v[3],v[4]);if(!q)return;q.host=from;q.quiet=0;q.a=v[3]<0?-1:1;q.b=v[3]-q.a*2<0?-1:1;q.pos=q.go=v[2];q.mv=9;if(v[4]){q.x=v[4];q.z=v[5]}if(s==='slip')q.hand=q.pos%2?1:-1;stage(q,s,true)}
    else if(kind===2){const s=stages[v[1]],q=theirs(h,from,s,v[2],v[3],0);if(!q)return;if(h==='dog'&&q.stage!=='leap')q.side=v[4]<0?-1:1;if(isCat(h))q.wob=v[4];if(q.stage!==s&&q.t>1&&s!=='slip'&&s!=='leap'&&s!=='reach'){q.stage=s;q.t=9}if(h==='girl'&&q.mv>=q.step&&abs(q.pos-v[2])>.5)q.pos=q.go=v[2];if(v[5]&&!shoe.by&&!mine(body('dog'))){shoe.by='dog';shoe.t=4}}
    else if(kind===3){K.fresh(spare);const o=shape(h,spare)||Object.assign(spare,{x:b.x,y:max(0,b.y-floorY),z:b.z,h:b.heading,tilt:0});fly(h,v[1]%10,floor(v[1]/10)%10,o,v[2],v[3],floor(v[1]/100))}
    else if(kind===7)leave(h,false)
  }
  function gone(h){leave(h,false);if(air[h]){delete air[h];const b=body(h);bare(b);if(b&&mine(b))ground(b)}}
  function greet(){state();if(shoe.by&&mine(body('dog')))tell(5)}

  // ---- The lens: from the open side, a little ahead of her, so that one sees her face. No post in between:
  // at either end the lens stands on the inner side of it.
  const eye={x:0,z:0,y:1,far:3,high:1.3,yaw:0,id:''};
  function shoot(dt){
    const h=me(),q=on[h],b=lead();let x=0,z=rig.z+.2,y=1.28,far=3.15,high=1.5,yaw=.42,id='';
    if(q&&q.stage!=='go'){
      id='climb';x=b.x;
      if(h==='girl'){if(q.stage==='up'){yaw=.02;y=.95+q.way*.4;x=rig.x+.55}else if(q.stage==='bat'){yaw=-.42;y=1.45;far=3.1;high=1.5;x=F.barX(Math.round(q.pos)+1)+.15}else{x-=.15;yaw=.42-.62*clamp((q.pos-3)/3,0,1)}}
      else if(h==='dog'){x=q.stage==='nose'?b.x-.25:b.x;y=1.05;far=3.2;high=1.15;yaw=.35}
      else{x=q.stage==='post'?b.x-q.a*.25:rig.x+(q.x-rig.x)*.8;y=q.stage==='post'?1.4:1.95;far=3.3;high=2.35;yaw=.25}
    }else if(h==='dog'&&shoe.by==='dog'&&shoe.t<2.1&&!(my.look>.3)&&!walk.over){
      // The thief with her booty in her mouth, from before. The stick takes the lens away at once.
      if(eye.id&&!my.thief){my.thief=true;eye.id=''}id='climb';x=b.x+sin(b.heading)*.12;z=b.z+cos(b.heading)*.12;y=.44;far=1.75;high=.72;yaw=-b.heading-.45
}else if(air[h]){const u=air[h].t/air[h].T;id='climb';x=b.x;z=b.z;y=u<.7?.9:h==='girl'?.62:.38;far=u<.7?3.4:h==='girl'?2.5:2;high=u<.7?1.45:1.05;yaw=eye.yaw}
    if(!id){lens=null;eye.id='';return}
    if(!eye.id){eye.id='climb'+(++film);Object.assign(eye,{x,z,y,far,high,yaw});lens={id:eye.id,x,z,yaw,far,y,high,free:false,own:true,melt:true}}
    const e=1-exp(-dt*(air[h]?6:3));for(const n of ['x','z','y','far','high','yaw'])lens[n]=eye[n]+=({x,z,y,far,high,yaw}[n]-eye[n])*e
  }

  // ---- What the buttons say
  const lone={x:0,z:0},climbUp={id:'climb',ride:true,label:'Полезли!',icon:'climb-up',at:lone,range:1.25,bias:-1.5,hop:1,tap:()=>come()},paws={id:'climb-paws',ride:true,label:'Наверх!',icon:'climb-post',at:lone,range:1.3,bias:-1.5,hop:1,tap:()=>come()};
  const bite={id:'climb-shoe',label:'Хвать туфлю!',icon:'climb-shoe',at:lone,range:2.2,bias:-2.6,hop:1,tap:()=>come()},yell={id:'climb-call',label:'Гав! Лезь!',icon:'climb-call',at:lone,range:1.6,bias:-.6,tap(){callGirl();emit('call',spotOf('dog'))}};
  const take={id:'climb-take',label:'Отдай туфлю!',icon:'climb-shoe',at:null,range:catchAt,bias:-5,hop:1,tap:()=>giveBack()},hand={id:'climb-give',label:'Отдать туфлю',icon:'climb-shoe',at:null,range:catchAt,bias:-3,hop:1,tap:()=>giveBack()};
  function offers(a){
    if(shoe.by==='dog'&&!my.on&&!walk.over){if(me()==='girl'&&gap(a,body('dog'))<catchAt+.2){take.at=body('dog');return [take]}if(me()==='dog'&&gap(a,body('girl'))<catchAt){hand.at=body('girl');return [hand]}}
    if(!ready()||gap(a,rig)>3.4)return none;const h=me(),d=door(h,a);lone.x=d.x;lone.z=d.z;
    if(h==='girl')return on.girl?none:[climbUp];
    if(h==='dog'){lone.x=clamp(a.x,rig.x-1,rig.x+1);lone.z=rig.z+(a.z>=rig.z?1.05:-1.05);if(aloft()&&!shoe.by)return [bite];return !on.girl&&!air.girl&&!shoe.by&&!live('girl')&&time-called>4&&gap(body('girl'),rig)<near?[yell]:none}
    return [paws]
  }
  const middle={id:'',label:'',icon:'',at:null,hop:0,tap:press},inZone=()=>{const q=on[me()],z=my.zone,v=me()==='dog'?swinging():value();return !!z&&!!q&&v>=z.from&&v<=z.to};
  function word(id,label,icon,hop){middle.id=id;middle.label=label;middle.icon=icon;middle.hop=hop?1:0;return middle}
  function prompt(){
    const h=me(),q=on[h];if(!q||my.on!=='up'||q.stage==='go')return null;middle.at=lead();
    if(h==='girl')return q.stage==='up'||q.stage==='reach'?word('climb-rung','Выше!','climb-up',1):q.stage==='slip'?word('climb-hold','Держись!','climb-hand',q.t>.45):q.stage==='bat'?word('climb-hello','Привет!','climb-hello',1):q.pos>=last?word('climb-jump','Прыг!','climb-jump',1):word('climb-hand','Раз-два!','climb-hand',inZone());
    if(h==='dog')return q.stage==='nose'?word('climb-lick','Лизь!','climb-lick',1):word('climb-snap','Хвать!','climb-shoe',inZone());
    if(q.stage==='dangle')return word('climb-hold','Держись!','climb-post',q.t>.5);
    return hangs()&&abs(body('girl').x-q.x)<.75?word('climb-swat','Цап!','climb-swat',1):word('climb-jump','Прыг!','climb-jump',0)
  }
  const over={id:'',to:'',label:'',icon:'climb-bat',tap(){const q=on.girl;if(q&&me()==='girl')flip(q)}};
  function pink(){const q=on.girl;if(me()!=='girl'||my.on!=='up'||!q||q.stage!=='hang'&&q.stage!=='bat')return null;over.id=q.stage==='bat'?'climb-back':'climb-over';over.label=q.stage==='bat'?'Обратно':'Вниз головой!';over.icon=q.stage==='bat'?'climb-hand':'climb-bat';return over}
  function press(){const h=me(),q=on[h];if(!q||my.on!=='up')return true;if(h==='girl')pressGirl(q);else if(h==='dog')pressDog(q);else pressCat(q);return true}
  const scale={value:0,from:0,to:0,icon:'climb-hand',warm:null,hot:null};
  function gauge(){
    const h=me(),q=on[h];if(!q||my.on!=='up')return null;scale.hot=null;
    if(isCat(h)){if(q.stage!=='top')return null;scale.icon='climb-top';scale.value=q.wob;scale.from=0;scale.to=.5;scale.warm=[.5,.78];scale.hot=[.78,1];return scale}
    if(!my.zone)return null;if(h==='girl'?q.stage!=='hang'||q.pos>=last:q.stage!=='snap'||!hangs())return null;
    scale.icon=h==='dog'?'climb-shoe':'climb-hand';scale.value=h==='dog'?swinging():value();scale.from=my.zone.from;scale.to=my.zone.to;scale.warm=h==='dog'?null:skill.near(my.zone,.08);return scale
  }
  const words={girl:'Кто пройдёт по перекладинам?',dog:'Позови на лесенку!',cat:'Винтер хочет на самый верх!',red:'Рыжик хочет на самый верх!'},dream={id:'climb',icon:'climb-across',at:{x:rig.x+.85,z:rig.z+1},rank:2,say:''},lost={id:'climb-lost',icon:'climb-shoe',at:null,rank:0,say:'Догони Лили! У неё туфля!'};
  function wish(){if(shoe.by==='dog'&&me()==='girl'&&!my.on){lost.at=body('dog');return lost}dream.quiet=!!my.on;dream.rank=my.on?0:2;dream.icon=isCat(me())?'climb-post':me()==='dog'?'climb-shoe':'climb-across';dream.say=words[me()];return dream}
  const felt=[{x:rig.x,y:1.5,z:rig.z,r:56,tap(){const h=me();walk.send(h==='dog'?{x:rig.x,z:rig.z+1.15}:door(h,lead()),()=>{if(h!=='dog'||aloft())come();else callGirl()})}}],things=()=>ready()&&gap(lead(),rig)<11?felt:none;
  function menu(){const h=me(),p=h==='dog'?{x:rig.x,z:rig.z+1.15}:door(h,lead());return [{id:'climb',title:'Лесенка',icon:'climb-across',at:p,off:on[h]?'уже там':'',then(){if(h!=='dog'||aloft())come();else{callGirl();emit('call',spotOf('dog'))}}}]}
  function jump(){if(my.on==='fly')return true;if(my.on!=='up')return false;const h=me(),q=on[h];if(!q||q.stage==='go')return true;if(h==='dog'){pressDog(q);return true}if(q.stage==='reach'||q.stage==='post')return true;launch(h,F.JUMP,0,isCat(h)?1:0);return true}
  function release(){
    for(const h of crowd())if(mine(body(h)))leave(h,true);
    for(const h of heroes){const b=body(h),f=air[h];if(!b||!mine(b))continue;if(f){delete air[h];bare(b);ground(b,f.t>f.T?{x:b.x,z:b.z}:{x:f.gx,z:f.gz});tell(7,idx(h))}bare(b)}
    for(const h in jobs)delete jobs[h];my.on='';lens=null;eye.id=''
  }
  const has=b=>{if(b===lead()&&my.on)return true;const h=heroOf(b);return !!h&&!!(on[h]||air[h]||jobs[h])};
  return {on,air,jobs,my,shoe,body,offers,prompt,pink,wish,has,tick,hear:K.listen(heard),greet,gone,release,fit,menu,gauge,things,come,press,launch,jump,callGirl,giveBack,pose:shape,time:()=>time,
    flip:()=>over.tap(),place:{x:rig.x,z:rig.z,r:15},busy:()=>!!my.on,view:()=>lens,tap(){if(!my.on)return false;if(my.on==='up'&&on[me()]&&on[me()].stage!=='go')press();return true},
    loose:()=>!!shoe.by||['girl','dog'].some(h=>on[h]||air[h]||jobs[h]),still:()=>!!my.on,nameless:b=>{const h=heroOf(b);return !!h&&!!(air[h]||on[h]&&on[h].stage!=='go')},
    post:b=>{const h=heroOf(b);return h&&on[h]&&on[h].stage!=='go'&&h!=='dog'?{x:rig.x-.5,z:rig.z+1.35}:null}}
}
