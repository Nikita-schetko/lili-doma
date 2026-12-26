import {clamp,turn} from '../../navigation.js';
import {floorY} from '../layout.js';
import * as F from './climb-films.js';
import {pose as freshPose} from './swing-films.js';
import {makeStand,heroes,gap} from './spin-kit.js';
import {amateur} from '../../pro.js';

// The red monkey bars. The girl hangs there by both hands and swings; one press when her free hand is at the next bar, and
// she has it. Too early or on the way back: the hand closes on nothing, she dangles by the other one and laughs. Once more
// before two clean ones and she sits on the ground. At the end she turns round, so it goes on for ever, always quicker.
// Right at the end of a big swing she flies over a bar. The pink button: upside down, and hello to whoever stands below.
// A cat runs along the rail by himself and leans over: press the other side. Lili leaps for the shoe when it is over her nose
// and runs off with it.
//
// The owner of a body decides what becomes of it, the others are told stages, bars, slips and flights. The
// shoe belongs to the game: whoever moves Lili says that she has it, whoever moves the girl that it is back.
// Places and poses are in climb-films.js, the shoe, sounds and pictures in climb-parts.js. No page, no three.
const {PI,abs,min,max,exp,sin,cos,hypot,atan2,floor,pow}=Math,none=[];
const {rig,last}=F;
export const climbMedals=[
  {id:'climb-across',name:'Обезьянка',hint:'Пройди по всем перекладинам за один раз: хватайся, когда рука у перекладины, и ни разу не сорвись.',icon:'climb-across'},
  {id:'climb-bat',name:'Летучая мышь',hint:'Повисни вниз головой и поздоровайся с тем, кто внизу.',icon:'climb-bat'},
  {id:'climb-top',name:'Канатоходец',hint:'За кота: пробеги по самому верху туда и обратно четыре раза и не свались.',icon:'climb-top'}
];
// Numbers go over the network: new ones to the end.
export const stages=['go','up','reach','hang','slip','bat','post','top','dangle','snap','leap','nose','pout'];
const some=(n,a,b,c)=>n+' '+(n%10===1&&n%100!==11?a:n%10>1&&n%10<5&&(n%100<12||n%100>14)?b:c);
export const barsOf=n=>some(n,'перекладина','перекладины','перекладин'),metresOf=n=>some(n,'метр','метра','метров');
// `ROUNDS`: so often there and back without falling over makes the medal of the cat.
export const shoeFor=38,near=13,catchAt=1.45,ROUNDS=4;
const {isCat}=F,idx=h=>heroes.indexOf(h);

export function makeClimb(given){
  const {walk,nav,taken=()=>false,pro=amateur}=given,K=makeStand('climb',{walk,nav,season:given.season,emit:given.emit||(()=>{}),tell:given.tell||(()=>{}),taken}),{tell,emit,mine,me,body,lead,there,live,led,random,ground,bare,wear,put,heroOf}=K;
  const on={},air={},jobs={},shoe={by:'',t:0},my={on:'',t:0,tug:0,loose:true,side:0,fwd:0,clean:false,hitAt:-9,learnt:{girl:0,dog:0,cat:0},score:null,falls:0,free:-9,pad:-9,side0:0,good:false};
  const pose=freshPose(),spare=freshPose();let time=0,said=0,film=0,lens=null,called=-99;
  const crowd=()=>heroes.filter(h=>on[h]),is=(h,...s)=>!!on[h]&&s.indexOf(on[h].stage)>=0,hangs=()=>is('girl','hang','slip'),aloft=()=>is('girl','reach','hang','slip','bat');
  const spotOf=h=>{const b=body(h);return {x:b.x,y:max(0,b.y-floorY)+(h==='girl'?1.1:.45),z:b.z,who:h}};
  const ready=()=>K.ready()&&!my.on&&!air[me()];
  // Whom one is for the hints, both cats learn the same.
  const novice=()=>{const h=me(),k=isCat(h)?'cat':h;return my.learnt[k]<(k==='girl'?3:2)&&!(k==='girl'&&pro.best('climb')>=6)&&!(k==='cat'&&pro.best('climb-top')>=10)};
  const door=(h,b)=>F.doorsOf(h).filter(d=>nav.valid(d.x,d.z,.22)).sort((p,q)=>gap(p,b)-gap(q,b))[0]||F.doorsOf(h)[0];

  // ---- Who does what up there
  function begin(h,stage='go'){
    return on[h]={h,stage,t:0,in:9,from:null,way:0,kick:0,pos:0,at:0,go:0,mv:9,step:.4,hand:1,had:false,slips:0,glad:0,
      u:.55,A:.12,T:1.6,flow:0,n:0,risk:0,turn:9,skip:true,passed:false,rail:0,lean:0,push:0,calm:1.2,gusts:0,run:0,fluster:0,saved:9,eye:undefined,misses:0,swing:0,spin:0,back:false,hello:9,idle:0,a:1,b:1,x:rig.x,z:rig.z,head:-PI/2,pace:0,wob:0,bat:9,look:0,falls:-99,end:0,legs:0,side:1,dx:0,got:false,lick:9,leaps:0,wait:0,bot:false}
  }
  // The next stage. `quiet`: it came from somebody else.
  function stage(q,s,quiet){
    const b=body(q.h),was=q.stage;q.stage=s;q.t=0;
    if(was==='go'||s==='nose'||was==='nose'){q.in=0;q.from={x:b.x,y:max(0,b.y-floorY),z:b.z,h:b.heading};b.goal=null}
    if(s==='slip'||s==='dangle')q.falls=time;if(s!=='bat')q.back=false;if(s==='bat')q.swing=q.spin=0;if(s==='hang')hangOn(q);if(s==='dangle')q.saved=9;
    if(!quiet&&mine(b)){tell(1,idx(q.h),stages.indexOf(s),Math.round(q.pos),q.a*2+q.b,q.x,q.z);emit('stage',Object.assign(spotOf(q.h),{stage:s,was}))}
    else emit('stage',Object.assign(spotOf(q.h),{stage:s,was}))
  }
  function come(h=me()){
    if(h===me()){if(!ready())return false;if(walk.busy())walk.stop();if(walk.tom&&walk.tom.on&&walk.who==='cat')walk.tom.alight()}
    if(on[h]||air[h])return false;
    const q=begin(h),b=body(h);b.goal=null;delete jobs[h];if(isCat(h)){const d=door(h,b);q.a=d.a;q.b=d.b}
    // Led by the game she begins behind the bars: before them she would hide the shoe.
    if(h==='dog')q.side=h===me()&&b.z>=rig.z?1:-1;
    if(h===me())Object.assign(my,{on:'up',hitAt:time,t:0,tug:0,loose:hypot(my.side,my.fwd)<.2,clean:true,score:null,pad:-9});else q.bot=true;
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
  // Both hands on a bar, not swinging yet: back first, then ahead, and there is the next one.
  function hangOn(q){q.u=q.stage==='hang'&&q.slipped?.68:.56;q.A=.10;q.mv=9;q.skip=!q.slipped;q.slipped=false;q.passed=q.had=false;q.back=false;q.pos=q.at=q.go=Math.round(q.pos)}
  // `d` bars on, with `hit`: 0 a hand has closed on nothing, 2 she has it, 3 she has flown over one.
  function reachOut(q,d,hit,quiet){
    q.pos=q.at=Math.round(q.pos);if(!quiet)tell(4,q.pos,q.a*max(1,d),hit,q.flow,q.hand);
    if(hit<=0){q.slips++;q.flow=floor(max(0,q.flow)/2);q.mv=9;q.go=q.pos;q.slipped=true;stage(q,'slip',true);return}
    q.idle=0;q.go=clamp(q.pos+q.a*d,0,last);q.mv=0;q.step=d>1?.62:max(.16,.27-.004*max(0,q.flow));q.kick=hit>2?1.5:1;q.hit=hit;q.flow+=d;q.passed=q.had=true;q.turn=9;
    emit('grab',Object.assign(spotOf('girl'),{x:F.hangX(q.go),n:q.flow,hit}))
  }
  function pressGirl(q){
    if(q.stage==='up'){q.way=min(F.WAY,q.way+rig.step/2);q.kick=1;emit('rung',Object.assign(spotOf('girl'),{n:q.way/rig.step*2}));if(q.way>=F.WAY-.01)stage(q,'reach');return}
    if(q.stage==='slip'){if(q.t>.55)again(q);return}
    if(q.stage==='bat'){if(q.t>F.FLIP&&!q.back)hello(q);return}
    // A thumb that has just caught one and trembles is no mistake, and while she turns round there is nothing to catch.
    if(!F.near(q)&&(!F.free(q)||q.t<.28||q.since<.30))return;
    if(F.near(q)){const d=F.far(q)?2:1;q.n+=d;q.risk=max(0,q.risk-1);my.learnt.girl++;reachOut(q,d,d+1);return}
    miss(q)
  }
  function miss(q){my.clean=false;if(q.risk>0){fall(q);return}q.risk=q.n<8?1:2;reachOut(q,1,0)}
  function again(q){const idle=q.idle;stage(q,'hang');q.idle=idle>6?4:0}
  function fall(q){my.falls++;launch('girl',my.falls%3?F.DOWN:F.THROWN,my.falls%3?0:1)}
  function hello(q){
    q.hello=0;let to='',d=2.6;const g=body('girl');for(const h of heroes)if(h!=='girl'&&there(h)&&!isUp(h)&&gap(body(h),g)<d){d=gap(body(h),g);to=h}
    if(to&&on[to])on[to].lick=0;if(to&&mine(body(to))&&to!==me())body(to).cheer=1;tell(11,idx(to));emit('hello',Object.assign(spotOf('girl'),{to}));if(to&&me()==='girl')earn('climb-bat')
  }
  const isUp=h=>is(h,'post','top','dangle');
  function flip(q){if(q.stage==='hang'&&q.mv>=q.step&&q.turn>=F.ROUND)stage(q,'bat');else if(q.stage==='bat'&&q.t>F.FLIP&&!q.back){q.back=true;q.t=0;tell(12)}}
  function girlRun(q,dt){
    const m=mine(body('girl')),own=q.h===me();q.kick*=exp(-dt*3.2);q.glad=max(0,q.glad-dt);q.idle+=dt;q.hello+=dt;q.turn+=dt;q.since=q.mv<q.step?0:q.since+dt;
    if(q.stage==='reach'&&q.t>=F.TURN){q.idle=0;q.stage='hang';q.t=0;hangOn(q)}
    if(q.stage==='hang'||q.stage==='slip'){
      // Whoever does not know it yet gets a slow first swing.
      const T=F.rhythm(q.flow)*(own&&novice()&&q.n<2?1.22:1),A=q.stage==='slip'?.05:F.breadth(q.flow)*(q.flow<0?1:1-.4*F.line(q.idle,3.5,7));
      q.T+=(T-q.T)*min(1,dt*3);q.A+=(A-q.A)*(1-exp(-dt*(q.stage==='slip'?3.5:2.3)));q.u+=dt/q.T;
      // One she has let go by: the swing gets smaller.
      if(!q.passed&&q.stage==='hang'&&!q.skip&&q.u>F.open(q).to){q.passed=true;if(m&&q.flow>0)q.flow--}
      if(q.u>=1){q.u-=1;q.skip=q.passed=q.had=false}
    }
    // Whoever lands when this swing is nearly over waits for the next one: no light that only blinks.
    if(q.mv<q.step){q.mv+=dt;q.pos=q.at+(q.go-q.at)*F.smooth(min(1,q.mv/q.step));if(q.mv>=q.step){q.pos=q.at=q.go;q.hand=-q.hand;const w=F.open(q);if(q.u>w.from&&(w.to-q.u)*q.T<.36)q.had=true;landed(q)}}
    if(m&&q.stage==='slip'&&q.t>=F.SLIP)again(q);
    // Hands get tired.
    if(own&&F.free(q)&&q.idle>7)miss(q);
    if(q.stage==='bat'){if(m&&own&&!q.back&&q.t>9&&q.hello>6&&abs(q.spin)<.5)flip(q);if(q.back&&q.t>=F.FLIP){q.stage='hang';q.t=0;q.idle=0;hangOn(q)}else{q.spin+=(-6.5*sin(q.swing)-.55*q.spin)*dt;q.swing=clamp(q.swing+q.spin*dt,-1.0,1.0)}}
    else{q.spin=q.kick*.1;q.swing*=exp(-dt*4)}
  }
  // Has she come to the end of the bars, she turns round and goes back: what was behind is ahead now.
  function landed(q){
    if(q.a>0?q.go<last:q.go>0)return;const mineHere=me()==='girl',end=q.a>0;
    q.a=-q.a;q.u=(q.u+.5)%1;q.skip=q.passed=true;q.turn=0;q.glad=1.4;
    emit('across',Object.assign(spotOf('girl'),{mine:mineHere,end}));for(const h in jobs)if(mine(body(h)))body(h).cheer=1;
    if(mineHere){if(my.clean)earn('climb-across');my.clean=true}
  }

  // ---- The cat
  // The one who is played runs along the rail nearer to the lens, there and back, always quicker. Now and then a gust: he
  // leans over, further and further. The other side sets him straight. -1 is the left side of the picture, 1 the right.
  function balance(side){
    const h=me(),q=on[h];if(!q||my.on!=='up'||!isCat(h))return;my.pad=time;my.padAt=side;my.good=true;
    if(q.stage==='dangle'){if(q.t>.3&&q.saved>=9){q.saved=0;q.risk=4;q.lean=q.push=0;q.calm=1;emit('grip',spotOf(h))}return}
    if(q.stage!=='top'||!q.rail||q.bat<.75)return;
    if(q.push&&side===-q.push){q.push=0;q.gusts++;q.risk=max(0,q.risk-1);q.calm=max(.16,(.55+.75*random())*pow(.965,q.gusts));my.learnt.cat++;emit('right',Object.assign(spotOf(h),{n:q.gusts}))}
    else{my.good=false;q.fluster+=.34;if(q.push)q.lean+=q.push*.30;else gust(q,side,.22+.45*q.fluster);emit('wrong',spotOf(h))}
    tell(14,idx(h),q.push,q.lean,q.gusts)
  }
  function gust(q,side,k=.10){q.push=side;q.lean=side*max(k,abs(q.lean)*.5);emit('gust',Object.assign(spotOf(q.h),{side}))}
  function lose(q){q.lost=true;launch(q.h,F.JUMP,0,1)}
  const lasts=q=>2.35*pow(.972,q.gusts);
  function pushed(q,dt){if(q.push)q.lean=clamp(q.lean+q.push*dt/lasts(q)*(.3+1.55*abs(q.lean)),-1.05,1.05);else q.lean*=exp(-dt*7)}
  function runAlong(q,dt){
    const z=rig.z+q.rail*rig.half;q.fluster=max(0,q.fluster-dt*.3);
    if(q.bat<.75){q.pace=0;return}
    if(abs(q.z-z)>.015){const d=clamp(z-q.z,-dt*1.2,dt*1.2);q.z+=d;q.head+=turn(q.head,d>0?0:PI)*min(1,dt*11);q.pace=1;return}
    q.z=z;if(!q.way)q.way=q.x>rig.x?-1:1;
    const off=turn(q.head,q.way*PI/2);q.head+=clamp(off,-dt*9,dt*9);const go=abs(off)<.5;
    q.pace+=((go?min(2.3,.62+.024*q.run):.2)-q.pace)*min(1,dt*8);if(go){q.x+=q.way*q.pace*dt;q.run+=q.pace*dt}
    if((q.x-rig.x)*q.way>.93){q.x=rig.x+.93*q.way;q.way=-q.way;q.legs++;if(q.legs%2===0&&q.legs<=ROUNDS*2){q.glad=1.1;emit('walker',Object.assign(spotOf(q.h),{n:q.legs/2}));if(q.legs===ROUNDS*2)earn('climb-top')}}
    if(!q.push&&(q.calm-=dt)<=0)gust(q,random()<.5?-1:1);
    pushed(q,dt);if(abs(q.lean)<1&&q.fluster<1.25)return;
    q.legs=0;if(q.risk>0){lose(q);return}
    q.lean=q.push=0;q.wob=0;q.pace=0;q.fluster=0;stage(q,'dangle')
  }
  function pressCat(q){
    if(q.stage==='dangle'){balance(1);return}
    if(q.stage==='top'&&swats(q))swat(q.h)
  }
  const swats=q=>hangs()&&abs(body('girl').x-q.x)<.45&&q.bat>1.1;
  function swat(h){
    const q=on[h],g=body('girl');if(!q||q.stage!=='top'||q.bat<1.1)return;q.bat=0;q.pace=0;
    if(q.rail)q.head=q.z>rig.z?PI:0;else{q.head=g.x<q.x?-PI/2:PI/2;q.x=clamp(g.x+(g.x<q.x?.42:-.42),rig.x-1,rig.x+1)}
    tell(9,idx(h),q.x,q.head);emit('swat',spotOf(h));tickle()
  }
  // He has touched her fingers: that tickles, and one hand is off. Her own screen says so.
  function tickle(){const g=on.girl;if(g&&g.stage==='hang'&&mine(body('girl'))){if(g.h===me())my.clean=false;g.mv=9;g.pos=Math.round(g.pos);reachOut(g,1,0)}}
  function catRun(q,dt){
    q.bat+=dt;q.glad=max(0,q.glad-dt);q.look=max(0,q.look-dt);const m=mine(body(q.h)),own=q.h===me()&&my.on==='up';
    if(q.stage==='post'&&q.t>=F.POST){q.stage='top';q.t=0;q.x=rig.x+q.a*(rig.end-.18);q.z=rig.z+q.b*.30;q.head=-q.a*PI/2;q.way=0;emit('top',spotOf(q.h))}
    if(q.stage==='dangle'&&m){
      if(!q.rail){if(q.t>=F.SCRAMBLE)stage(q,'top')}
      else if(q.saved<9){q.saved+=dt;if(q.saved>=.42){q.saved=9;stage(q,'top')}}
      else if(q.t>F.HELD)lose(q)
    }
    if(q.stage!=='top')return;
    if(m)q.rail=own?1:0;if(own)runAlong(q,dt);else{pushed(q,dt);q.wob=0}
  }
  // `x,z`: where to, 0…1.
  function strut(q,x,z,dt){
    const n=min(1,hypot(x,z)),k=1-exp(-dt*8);if(q.bat<.6){q.pace=0;return false}
    q.pace+=((n>.12?n*1.75:0)-q.pace)*k;if(n>.12)q.head+=turn(q.head,atan2(x,z))*k;
    const X=q.x+(n>.12?x/hypot(x,z):0)*q.pace*dt,Z=q.z+(n>.12?z/hypot(x,z):0)*q.pace*dt;q.x=clamp(X,rig.x-1.0,rig.x+1.0);q.z=clamp(Z,rig.z-.46,rig.z+.46);return X!==q.x||Z!==q.z
  }

  // ---- Lili and the shoe
  // Is it over her nose just now? Its shadow lies on the ground there.
  const over_=q=>hangs()&&!shoe.by&&abs(q.eye-q.x)<.17;
  function pressDog(q){
    if(q.stage==='nose'){q.lick=0;tell(13);emit('lick',spotOf('dog'));return}
    if(q.stage!=='snap'||q.t<.25||time-my.hitAt<.35)return;my.hitAt=time;const hit=over_(q);if(hit)my.learnt.dog++;spring(q,hit)
  }
  function spring(q,got){
    const g=body('girl');const to=on.girl&&hangs()?F.shoeX(Object.assign({},on.girl,{u:(on.girl.u+(.12+F.LEAP/2)/on.girl.T)%1})):g.x;q.dx=got||q.h!==me()?clamp(to,rig.x-1.1,rig.x+1.1)-q.x:0;q.got=got;q.leaps++;q.misses=got?0:q.misses+1;q.stage='leap';q.t=0;tell(10,q.x,q.side,got?1:0,q.dx);emit('leap',Object.assign(spotOf('dog'),{got}))
  }
  function dogRun(q,dt){
    const m=mine(body('dog')),g=body('girl');q.lick+=dt;
    if(q.stage==='leap'){
      if(q.got&&!shoe.by&&q.t>=.12+F.LEAP/2)grabShoe(m);
      if(q.t<(q.got?F.LEAP+.35:F.LEAP+.85))return;q.side=-q.side;q.stage='snap';q.t=0;if(!q.got){if(m&&q.misses>=3){q.misses=0;stage(q,'pout')}return}
      if(m)leave('dog',true);return
    }
    q.eye=hangs()?F.shoeX(on.girl):g.x;if(on.girl)q.to=on.girl.a;if(!m)return;
    if(q.stage==='pout'&&q.t>=F.POUT){stage(q,'snap');return}
    if(!aloft()){q.wait+=dt;if(q.wait>1.4&&q.stage!=='pout')leave('dog',true);return}q.wait=0;
    if(is('girl','bat')&&on.girl.t>.4&&q.stage==='snap'){q.x=F.hangX(Math.round(on.girl.pos))+.40*on.girl.a;q.z=rig.z;stage(q,'nose');return}
    if(q.stage==='nose'&&!is('girl','bat')){q.z=rig.z+q.side*1.02;stage(q,'snap');return}
    // Whoever plays her and does nothing at all has had enough after a while.
    if(q.h===me()&&q.stage==='snap'&&time-my.hitAt>18){leave('dog',true);return}
    // Not right below her, there the shoe goes by too quickly: a little ahead, where it turns.
    if(q.stage==='snap'){const s=on.girl,to=hangs()?F.hangX(s.go)-s.a*.62*F.reach*sin(F.breadth(s.flow)):g.x;q.x+=clamp(clamp(to,rig.x-1.2,rig.x+1.2)-q.x,-dt*1.3,dt*1.3);q.z=rig.z+q.side*1.02}
  }
  function grabShoe(own){shoe.by='dog';shoe.t=0;my.thief=false;my.look=0;if(own)tell(5);emit('shoe',Object.assign(spotOf('girl'),{mine:me()==='girl'}))}
  function giveBack(quiet){if(!shoe.by)return;shoe.by='';shoe.t=0;if(!quiet)tell(6);delete jobs.dog;emit('back',Object.assign(spotOf('girl'),{mine:me()==='girl'}))}

  // ---- Down
  function launch(h,kind,n=0,flips=0,way=0){
    const q=on[h],b=body(h);if(!q||q.stage==='go'||!b)return false;const o=shape(h,spare);if(!o)return false;
    if(q.stage==='bat'&&!flips&&q.t>F.FLIP*.7)flips=abs(q.spin)>1.1||abs(q.swing)>.45?1:0;
    // From a big swing over once more in the air.
    if(h==='girl'&&kind===F.JUMP&&q.stage==='hang'&&q.A>.62)flips=1;
    const more=kind===F.THROWN?[0,.95,1.55][n]:0,to=K.clearing(h,{x:clamp(o.x,rig.x-1,rig.x+1),z:rig.z},way,1.32,more,a=>isUp(a)||a==='girl'&&aloft(),(x,z)=>abs(z-rig.z)>.92||abs(x-rig.x)>1.5);
    if(!to){leave(h,true);return true}
    if(h===me())count(q,h,kind);if(mine(b))tell(3,idx(h),kind+10*n+100*flips,to.x,to.z);fly(h,kind,n,o,to.x,to.z,flips);return true
  }
  // In the middle of the bars a medal would lie right over her face and the next bar: it waits until he is down.
  const won=[];function earn(id){if(won.indexOf(id)<0)won.push(id)}
  const award=()=>{while(won.length)emit('medal',{id:won.shift()})};
  // What he has reached in this go: said when he is down.
  function count(q,h,kind){
    const n=h==='girl'?q.n:isCat(h)?floor(q.run):0,id=h==='girl'?'climb':'climb-top',best=n?pro.best(id):null,fell=kind!==F.JUMP||!!q.lost;
    my.fell=fell?time:0;my.score=h==='dog'?null:{n,who:h,best:n>0&&pro.record(id,n)&&best!==null,fell}
  }
  function fly(h,kind,n,o,x,z,flips){if(h==='girl')called=time;air[h]=F.drop(h,kind,n,o,x,z,flips);const bot=on[h]&&on[h].bot;air[h].bot=bot;delete on[h];if(h===me()){my.on='fly';my.t=0}emit('off',Object.assign(spotOf(h),{kind,flips}))}
  function soar(dt){
    for(const h of heroes){
      const f=air[h];if(!f)continue;const b=body(h),was=f.t;f.t+=dt;if(!b||!there(h)||!mine(b)&&!live(h)&&f.t>4){delete air[h];if(b)bare(b);continue}
      for(const [t,cue] of f.score)if(was<t&&f.t>=t){K.fresh(spare);F.falling(f,spare,K.winter);emit('film',{cue,who:h,x:spare.x,y:spare.y,z:spare.z,kind:f.kind})}
      if(h===me()&&my.score&&f.t>=f.T+.25){emit('score',Object.assign({x:b.x,y:.9,z:b.z},my.score));my.score=null}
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
      // With Lili's player below she swings lazily and takes her time.
      const slow=live('dog')&&is('dog','snap','leap','pout');if(slow)q.flow=min(q.flow,-6);else q.flow=min(3,max(0,q.flow));if(shoe.by){if(shoe.t>1.6)launch('girl',F.JUMP);return}
      if(q.a<0){if(q.wait>.8)launch('girl',F.JUMP);return}
      if(q.pos===3&&!q.done&&q.wait>.9&&!slow){q.done=1;stage(q,'bat');return}
      if(q.wait<(slow?3:.3)||!F.near(q)||abs(q.u-.5)*q.T>.1)return;q.wait=0;if(random()<.13&&q.slips<2)reachOut(q,1,0);else reachOut(q,1,2)
    }else if(q.stage==='bat'){if(q.wait>1.6&&q.done===1){q.done=2;q.wait=0;hello(q)}else if(q.wait>2&&q.done===2){q.done=3;q.wait=0;flip(q)}}
    else if(q.stage==='slip')q.wait=0
  }
  function dogBot(q,dt){
    const g=on.girl;if(q.stage!=='snap'||!g)return;q.late=(q.late===undefined?2.2:q.late)-dt;
    if(hangs()&&!shoe.by&&(q.late<0||g.stage==='slip'&&g.t>.35&&g.t<.8&&q.t>.4)){q.late=3.0+1.2*random();spring(q,g.stage==='slip'||g.idle>5||q.leaps>=2&&random()<.28)}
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
    if(!my.on&&mine(lead())){if(on[me()]){Object.assign(my,{on:'up',t:0,tug:0,loose:push<.2,clean:false});const q=on[me()];q.bot=false;q.idle=0;q.flow=max(0,q.flow);my.hitAt=time;delete jobs[me()]}else if(air[me()])my.on='fly'}
    if(my.on)my.t+=dt;
    for(const h of crowd()){
      const q=on[h],b=body(h);if(!q)continue;if(!b||!there(h)||!mine(b)&&!live(h)&&!q.host||q.host&&!live(q.host)&&!mine(b)){leave(h,false);continue}
      // His own screen says every 1.3 s that he is up here. Long nothing: his goodbye has got lost.
      if(mine(b))q.quiet=0;else if((q.quiet=(q.quiet||0)+dt)>5.5&&q.stage!=='go'||q.quiet>15){leave(h,false);continue}
      q.t+=dt;q.in+=dt;if(q.stage==='go')arrive(q,dt);else if(h==='girl')girlRun(q,dt);else if(h==='dog')dogRun(q,dt);else catRun(q,dt)
    }
    steer(dt,push,ix,iz);friends(dt);soar(dt);if(won.length&&(!my.on||my.on==='fly'&&air[me()]&&air[me()].t>air[me()].T+1.3))award();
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
    // Up the ladder she goes by herself, a press is a rung more. In the bars the stick is only good for getting off.
    const {side,fwd}=my,down=my.loose&&fwd<-.55&&abs(side)<.5;
    if(h==='girl'){
      my.tug=down?my.tug+dt:0;
      if(q.stage==='up'){
        const v=down?-.6:.52,was=floor(q.way/(rig.step/2)+1e-6);q.way=clamp(q.way+v*dt,0,F.WAY);if(floor(q.way/(rig.step/2)+1e-6)!==was)emit('rung',Object.assign(spotOf('girl'),{n:was+1}));
        if(q.way>=F.WAY-.001&&v>0)stage(q,'reach');else if(q.way<=0&&down&&my.tug>.3)launch(h,F.JUMP)
      }else if(q.stage==='hang'){if(my.tug>.55)launch(h,F.JUMP)}
      else if(q.stage==='bat'&&q.t>F.FLIP&&!q.back){if(my.loose)q.spin+=-side*q.a*5.2*dt;if(my.tug>.55)launch(h,F.JUMP)}
    }else if(h==='dog'){my.tug=my.loose&&push>.5?my.tug+dt:0;if(my.tug>.35&&q.stage!=='leap')leave(h,true)}
    else if(q.stage==='top'){my.tug=down?my.tug+dt:0;if(my.tug>.55)launch(h,F.JUMP,0,1)}
  }

  // ---- The others
  function fit(b,h){
    if(mine(b))return;const q=on[h];
    if(q&&!air[h]){if(q.stage==='up')q.way=clamp(b.y-floorY,0,F.WAY);else if(q.stage==='top'){q.x=clamp(b.x,rig.x-1,rig.x+1);q.z=clamp(b.z,rig.z-.46,rig.z+.46);q.head=b.heading;q.pace=b.pace||0}else if(q.stage==='snap'){q.x=clamp(b.x,rig.x-1,rig.x+1)}}
    const o=shape(h,spare);if(o)put(b,o)
  }
  // For the girl the last three are how well it goes, the shoe, and where in her swing she is.
  function state(){for(const h of crowd()){const q=on[h];if(!mine(body(h))||q.stage==='go')continue;tell(2,idx(h),stages.indexOf(q.stage),isCat(h)?q.rail:Math.round(q.pos),q.a*2+q.b,h==='dog'?q.side:h==='girl'?q.flow:q.lean,shoe.by?1:0,h==='girl'?q.u:q.x)}}
  function theirs(h,from,s,pos,ab,x){
    let q=on[h];if(!q){if(air[h]&&air[h].t<.8)return null;delete air[h];q=begin(h,s);q.in=9;q.t=9;q.pos=q.go=pos}
    q.host=from;q.quiet=0;q.a=ab<0?-1:1;q.b=ab-q.a*2<0?-1:1;if(x&&h!=='girl')q.x=x;return q
  }
  function heard(from,kind,...v){
    if(kind===8){if(mine(body('girl'))&&!live('girl'))callGirl();return}
    if(kind===5){if(!shoe.by&&!mine(body('dog')))grabShoe(false);return}
    if(kind===6){giveBack(true);return}
    if(kind===4){const q=on.girl;if(!q||mine(body('girl')))return;q.mv=9;q.pos=v[0];q.a=v[1]<0?-1:1;q.flow=v[3]||0;q.hand=v[4]<0?-1:1;if(q.stage!=='hang'&&v[2]>0){q.stage='hang';q.t=0;q.skip=false}if(v[2]>0&&abs(q.u-.5)>.2)q.u=.5;reachOut(q,abs(v[1]),v[2],true);return}
    if(kind===10){const q=on.dog;if(mine(body('dog')))return;const d=q||begin('dog','snap');d.host=from;d.x=v[0];d.side=v[1]<0?-1:1;d.got=!!v[2];d.dx=v[3]||0;d.stage='leap';d.t=0;emit('leap',Object.assign(spotOf('dog'),{got:d.got}));return}
    if(kind===11){const q=on.girl;if(!q||mine(body('girl')))return;q.hello=0;const to=heroes[v[0]]||'';if(to&&on[to])on[to].lick=0;if(to&&mine(body(to))&&to!=='girl')body(to).cheer=1;emit('hello',Object.assign(spotOf('girl'),{to}));return}
    if(kind===12){const q=on.girl;if(q&&!mine(body('girl'))&&q.stage==='bat'){q.back=true;q.t=0}return}
    if(kind===13){if(on.dog&&!mine(body('dog'))){on.dog.lick=0;emit('lick',spotOf('dog'))}return}
    const h=heroes[v[0]],b=h&&body(h);if(!b)return;
    if(kind===14){const q=on[h];if(q&&!mine(b)){q.push=v[1];q.lean=v[2];q.gusts=v[3]||0}return}
    if(kind===9){const q=on[h];if(!q||mine(b))return;q.stage='top';q.bat=0;q.x=v[1];q.head=v[2];emit('swat',spotOf(h));tickle();return}
    if(mine(b))return;
    if(kind===1){const s=stages[v[1]];if(!s)return;if(s==='go'){if(!on[h]){delete air[h];const q=begin(h);q.host=from;q.a=v[3]<0?-1:1;q.b=v[3]-q.a*2<0?-1:1}return}const had=on[h];const q=had||theirs(h,from,'go',v[2],v[3],v[4]);if(!q)return;q.host=from;q.quiet=0;q.a=v[3]<0?-1:1;q.b=v[3]-q.a*2<0?-1:1;if(isCat(h))q.rail=v[2];else q.pos=q.go=q.at=v[2];q.mv=9;if(v[4]){q.x=v[4];q.z=v[5]}if(s==='top')q.lean=q.push=0;stage(q,s,true)}
    else if(kind===2){const s=stages[v[1]],q=theirs(h,from,s,v[2],v[3],0);if(!q)return;if(h==='dog'&&q.stage!=='leap')q.side=v[4]<0?-1:1;if(isCat(h)){q.rail=v[2];if(abs(q.lean-v[4])>.5)q.lean=v[4]}if(q.stage!==s&&q.t>1&&s!=='slip'&&s!=='leap'&&s!=='reach'){q.stage=s;q.t=9}
      // Her swing may be a little off on a bad line: what counts is said by the word that she has one.
      if(h==='girl'&&q.mv>=q.step&&q.turn>=F.ROUND&&s!=='reach'){if(abs(q.pos-v[2])>.5)q.pos=q.go=q.at=v[2];q.a=q.a===(v[3]<0?-1:1)?q.a:v[3]<0?-1:1;q.flow=v[4];q.skip=false;if(q.stage==='hang'&&abs((q.u-v[6]+1.5)%1-.5)>.3)q.u=v[6]}if(v[5]&&!shoe.by&&!mine(body('dog'))){shoe.by='dog';shoe.t=4}}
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
      if(h==='girl'){if(q.stage==='up'){yaw=.02;y=.95+q.way*.4;x=rig.x+.55}else if(q.stage==='bat'){
        // Upside down she looks the other way. At the ends the lens stands on the inner side again.
        const X=F.hangX(Math.round(q.pos));yaw=-.42*q.a;if(abs(X-rig.x-rig.end*q.a)<.7)yaw=.12*q.a;y=1.45;far=2.8;high=1.45;x=X+.15*q.a}else{
        // From the side, so that one sees her swing and the next two bars; at the far end from the inner side of the post.
        const pos=q.stage==='reach'?0:q.pos,ahead=q.a>0?pos:last-pos;x=F.hangX(pos)-q.a*.26;y=1.42;far=2.55;high=1.36;yaw=q.a*(.46-.60*clamp((ahead-2.4)/2.6,0,1))}}
      else if(h==='dog'){x=q.stage==='nose'?b.x-.25:b.x;y=1.05;far=3.0;high=1.25;yaw=q.stage==='nose'?.35:.06}
      else{if(q.stage==='post'){x=b.x-q.a*.25;y=1.4;far=3.3;high=2.35;yaw=.6}else{
        // Along the rail: so left is left and right is right when he leans over. Hanging there he shows his face, and no post before it.
        x=rig.x+(q.x-rig.x)*.75;z=rig.z+rig.half*.8;y=q.stage==='dangle'?1.80:2.20;far=q.stage==='dangle'?2.2:2.25;high=q.stage==='dangle'?1.50:2.55;yaw=q.stage==='dangle'?q.x>rig.x-.3?.38:-.14:1.12}}
    }else if(h==='dog'&&shoe.by==='dog'&&shoe.t<2.1&&!(my.look>.3)&&!walk.over){
      // The thief with her booty in her mouth, from before. The stick takes the lens away at once.
      if(eye.id&&!my.thief){my.thief=true;eye.id=''}id='climb';x=b.x+sin(b.heading)*.12;z=b.z+cos(b.heading)*.12;y=.44;far=1.75;high=.72;yaw=-b.heading-.45
}else if(air[h]){const u=air[h].t/air[h].T;id='climb';x=b.x;z=b.z;y=u<.7?.9:h==='girl'?.60:.38;far=u<.7?3.2:h==='girl'?2.05:1.8;high=u<.7?1.35:.92;yaw=eye.yaw*(u<.7?1:.4)}
    if(!id){lens=null;eye.id='';return}
    if(!eye.id){eye.id='climb'+(++film);Object.assign(eye,{x,z,y,far,high,yaw});lens={id:eye.id,x,z,yaw,far,y,high,free:false,own:true,melt:true}}
    // Upright the stage steps back a good deal: a little nearer again, or she would be too small to see her hand.
    if(my.tall&&q&&q.stage!=='go')far*=.86;
    const e=1-exp(-dt*(air[h]?6:3));for(const n of ['x','z','y','far','high','yaw'])lens[n]=eye[n]+=({x,z,y,far,high,yaw}[n]-eye[n])*e
  }

  // ---- What the buttons say
  const lone={x:0,z:0},climbUp={id:'climb',ride:true,label:'Полезли!',icon:'climb-up',at:lone,range:1.25,bias:-1.5,hop:1,tap:()=>come()},paws={id:'climb-paws',ride:true,label:'Наверх!',icon:'climb-post',at:lone,range:1.3,bias:-1.5,hop:1,tap:()=>come()};
  const bite={id:'climb-shoe',label:'Хвать туфлю!',icon:'climb-shoe',at:lone,range:2.2,bias:-2.6,hop:1,tap:()=>come()},yell={id:'climb-call',label:'Гав! Лезь!',icon:'climb-call',at:lone,range:1.6,bias:-.6,tap(){callGirl();emit('call',spotOf('dog'))}};
  const take={id:'climb-take',label:'Отдай туфлю!',icon:'climb-shoe',at:null,range:catchAt,bias:-5,hop:1,tap:()=>giveBack()},hand={id:'climb-give',label:'Отдать туфлю',icon:'climb-shoe',at:null,range:catchAt,bias:-3,hop:1,tap:()=>giveBack()};
  const anew={id:'climb-again',label:'Ещё раз!',icon:'climb-up',at:lone,range:3.2,bias:-3,hop:1,tap:()=>come()};
  function offers(a){
    if(shoe.by==='dog'&&!my.on&&!walk.over){if(me()==='girl'&&gap(a,body('dog'))<catchAt+.2){take.at=body('dog');return [take]}if(me()==='dog'&&gap(a,body('girl'))<catchAt){hand.at=body('girl');return [hand]}}
    if(!ready()||gap(a,rig)>3.4)return none;const h=me(),d=door(h,a);lone.x=d.x;lone.z=d.z;
    // He has fallen: at once, and as often as he likes. Whoever has got off himself is left in peace for a moment.
    if(h!=='dog'&&my.fell&&time-my.fell<14&&!on[h]){anew.icon=h==='girl'?'climb-up':'climb-post';return [anew]}
    if(h==='girl')return on.girl?none:[climbUp];
    if(h==='dog'){lone.x=clamp(a.x,rig.x-1,rig.x+1);lone.z=rig.z+(a.z>=rig.z?1.05:-1.05);if(aloft()&&!shoe.by)return [bite];return !on.girl&&!air.girl&&!shoe.by&&!live('girl')&&time-called>4&&gap(body('girl'),rig)<near?[yell]:none}
    return [paws]
  }
  // The answer comes with the finger, not when it goes up again.
  const middle={id:'',label:'',icon:'',at:null,hop:0,tap:press,hold:{down:press}};
  function word(id,label,icon,hop){middle.id=id;middle.label=label;middle.icon=icon;middle.hop=hop?hop:0;return middle}
  // Up again before she has got up from the ground.
  const more={id:'climb-more',label:'Ещё раз!',icon:'climb-up',at:null,hop:1,tap(){const h=me(),f=air[h],b=body(h);if(!f)return;if(my.score)emit('score',Object.assign(spotOf(h),my.score));my.score=null;delete air[h];bare(b);ground(b,{x:b.x,z:b.z});my.on='';come()}};
  function prompt(){
    const h=me(),q=on[h];if(my.on==='fly'&&h!=='dog'&&air[h]&&air[h].t>air[h].T+(air[h].kind===F.JUMP?.75:1.1)){more.at=lead();more.icon=h==='girl'?'climb-up':'climb-post';return more}
    if(!q||my.on!=='up'||q.stage==='go')return null;middle.at=lead();
    if(h==='girl')return q.stage==='up'||q.stage==='reach'?word('climb-rung','Выше!','climb-up',1):q.stage==='slip'?word('climb-hold','Держись!','climb-hand',q.t>.55?2:0):q.stage==='bat'?word('climb-hello','Привет!','climb-hello',1):word('climb-hand','Хвать!','climb-hand',novice()&&F.near(q)?3:0);
    if(h==='dog')return q.stage==='pout'?null:q.stage==='nose'?word('climb-lick','Лизь!','climb-lick',1):word('climb-snap','Хвать!','climb-shoe',novice()&&over_(q)?3:0);
    return q.stage==='top'&&swats(q)?word('climb-swat','Цап!','climb-swat',1):null
  }
  // The cat's two: lean to the left, lean to the right.
  const two=[{id:'climb-left',icon:'climb-left',label:'Влево',color:'#ffd65c'},{id:'climb-right',icon:'climb-right',label:'Вправо',color:'#8fd8f5'}],row={list:two,down:i=>balance(i?1:-1)};
  function pads(){
    const h=me(),q=on[h];if(!isCat(h)||my.on!=='up'||!q||q.stage!=='top'&&q.stage!=='dangle')return null;
    for(const i of [0,1]){const p=two[i],side=i?1:-1;p.lit=q.stage==='dangle'?q.t>.3&&q.saved>=9:novice()&&q.push===-side&&abs(q.lean)>.2;p.mark=time-my.pad<.28&&my.padAt===side?my.good?'good':'bad':''}
    return row
  }
  // Where the next bar is, for the light and the hand on it.
  const aim={x:0,k:0,on:false,side:1,far:0};
  function next(){
    const q=on.girl;if(me()!=='girl'||my.on!=='up'||!q||!F.free(q)&&!(q.stage==='hang'&&q.mv<q.step))return null;const go=q.mv<q.step;
    if(go){aim.x=F.hangX(q.go);aim.k=0;aim.on=false;aim.far=0;return aim}
    aim.x=F.hangX(q.pos+q.a);aim.k=F.stretch(q);aim.on=F.near(q);aim.side=q.hand*-sin(-q.a*PI/2);aim.far=F.far(q)?F.hangX(q.pos+2*q.a):0;aim.novice=novice();return aim
  }
  const over={id:'',to:'',label:'',icon:'climb-bat',tap(){const q=on.girl;if(q&&me()==='girl')flip(q)}};
  function pink(){const q=on.girl;if(me()!=='girl'||my.on!=='up'||!q||q.stage!=='hang'&&q.stage!=='bat'||q.turn<F.ROUND)return null;over.id=q.stage==='bat'?'climb-back':'climb-over';over.label=q.stage==='bat'?'Обратно':'Вниз головой!';over.icon=q.stage==='bat'?'climb-hand':'climb-bat';return over}
  function press(){const h=me(),q=on[h];if(!q||my.on!=='up')return true;if(h==='girl')pressGirl(q);else if(h==='dog')pressDog(q);else pressCat(q);return true}
  // A finger anywhere on the picture is the same as the button, heard when it comes down.
  function finger(phase){if(isCat(me())||my.on!=='up')return false;if(phase===0){const q=on[me()];if(!q||q.stage==='go')return false;press()}return true}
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
  return {on,air,jobs,my,shoe,body,offers,prompt,pink,wish,has,tick,hear:K.listen(heard),greet,gone,release,fit,menu,pads,finger,next,novice,balance,things,come,press,launch,jump,callGirl,giveBack,pose:shape,time:()=>time,
    flip:()=>over.tap(),place:{x:rig.x,z:rig.z,r:15},busy:()=>!!my.on,view:aspect=>{my.tall=aspect<.8;return lens},tap(){return !!my.on},
    loose:()=>!!shoe.by||['girl','dog'].some(h=>on[h]||air[h]||jobs[h]),still:()=>!!my.on,nameless:b=>{const h=heroOf(b);return !!h&&!!(air[h]||on[h]&&on[h].stage!=='go')},
    post:b=>{const h=heroOf(b);return h&&on[h]&&on[h].stage!=='go'&&h!=='dog'?{x:rig.x-.5,z:rig.z+1.35}:null}}
}
