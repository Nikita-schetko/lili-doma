import {floorY} from '../layout.js';
import {tiptoe} from './seek-pose.js';
import {heroes,names,fetchCat,gap,smooth,hold,dicer,put,pace,face,step,runTo,apart,mask,judge,verdict,clamp,PI} from './party-kit.js';

// «Тише едешь, дальше будешь»: a round for everybody on the northern path. Grandpa stands at its end with his back to
// us and sings. While he sings one creeps nearer, then he turns round: whoever still moves goes back to the last line,
// giggling. The button is a silly statue: one stands at once, whatever one was doing. Whoever is first to tickle him
// makes him jump, all run back squealing, and it begins once more with another tune.
//
// The boss of the round says which song it is (`TURN`: number, race, how long it has been going on, what). How long it
// lasts and what he does meanwhile are dice, the same on every screen. Whether somebody has moved is judged only where
// his body is led, by the song of that very screen: nobody pays for a slow line.
// No polygons, no page and no sounds in here, see statue-parts.js.
const {sin,cos,min,max,abs,hypot,atan2,floor,round}=Math,none=[];
// It runs towards +x. `x0` the first line, `chief` is he, `touch`: from here one can reach him.
export const path={x0:2.7,x1:13.0,z0:-20.95,z1:-18.35},chief={x:13.75,z:-19.65,h:PI/2},touch=12.72;
export const lines=[3.1,5.1,7.1,9.1,11.1],stop={x:1.9,z:-21.3};
export const READY=3.4,RUN=94,BEST=4.6,SCARE=4.7;
const ahead=PI/2,back=-PI/2,creep=1.16;
const TURN=1,CAUGHT=2,POSE=3,TOUCH=4,COUNT=5;
export const statueMedals=[
  {id:'statueMouse',name:'Тише мышки',hint:'Дойди до дедушки в «Тише едешь» и ни разу не попадись!',icon:'statue-mouse'},
  {id:'statueStone',name:'Живой памятник',hint:'За одну игру восемь раз замри статуей, пока дедушка смотрит!',icon:'statue'}];
// ---- The songs. `race` 0 is slow, 1 quick, 2 slow again and full of tricks.
const tempos=[[2.7,1.5],[1.7,1.2],[2.3,2.9],[1.5,2.2]];
// How long he sings, how long he looks, whether he pretends to turn, and how long one may still sway.
export function song(dice,n,race,o={}){
  const [a,b]=tempos[min(race,3)];o.sing=a+b*dice(n*7+301);o.look=1.9+.9*dice(n*7+302);o.trick=race>0&&dice(n*7+303)<(race>1?.5:.3)?.35+.25*dice(n*7+304):0;
  // The first ones are kind.
  o.grace=race?.56:n<2?.85:.7;o.fast=race%2?1.35:1;return o
}
// He draws a breath before he turns: whoever listens knows it.
export const breath=.42,swing=.24;

// ---- Statues. `t` since it was struck; the numbers are those of `plain` in antics.js. Gives back how far he is turned away from the lens.
export const poses={
  girl:[
    // A dancer on one leg.
    f=>{f.right=f.left=1;f.rx=-.13;f.lx=.13;f.ry=f.ly=1.26;f.rz=f.lz=.05;f.flat=1;f.feet=1;f.ux=-.03;f.uz=.03;f.toe=.4;f.vx=.13;f.vy=.30;f.vz=.02;f.shut=.7;return .35},
    // An aeroplane.
    f=>{f.right=f.left=1;f.rx=-.46;f.lx=.46;f.ry=.94;f.ly=1.12;f.rz=f.lz=.06;f.flat=1;f.mouth=.7;f.wide=.6;f.lean=.35;f.feet=1;f.ux=-.05;f.uz=.04;f.vx=.12;f.vy=.26;f.vz=-.26;return -.4},
    // The strongest one in the world.
    f=>{f.right=f.left=1;f.rx=-.31;f.lx=.31;f.ry=f.ly=1.13;f.rz=f.lz=.05;f.grip=1;f.puff=1;f.wide=.5;return .1},
    // Big ears and a tongue.
    f=>{f.right=f.left=1;f.rx=-.17;f.lx=.17;f.ry=f.ly=1.13;f.rz=f.lz=.02;f.flat=1;f.tongue=1;f.mouth=.4;f.hz=.3;f.wide=1;return -.1}],
  dog:[
    f=>{f.rear=1;f.hands=1;f.hh=.62;f.hd=.22;f.tongue=1;f.mouth=.5;f.hz=.25;return .25},
    f=>{f.hike=1;f.hx=-.25;f.wide=1;f.tongue=.6;f.mouth=.3;return .9},
    f=>{f.bow=1;f.hz=.35;f.mouth=.6;f.tongue=.8;return .5},
    f=>{f.sit=1;f.paw=1;f.px=-.1;f.py=.52;f.pz=.26;f.hz=-.4;f.puff=1;f.wide=.7;return .2}],
  cat:[
    f=>{f.rear=1;f.hands=1;f.hh=.46;f.hd=.16;f.wide=1;f.mouth=.4;return .2},
    f=>{f.arch=1;f.puff=1;f.wide=1;f.droop=.6;return 1.1},
    f=>{f.sit=1;f.paw=1;f.px=-.07;f.py=.38;f.pz=.16;f.shut=.8;f.hz=.2;return .15},
    f=>{f.sit=1;f.tongue=1;f.mouth=.35;f.hz=-.5;f.wide=1;return -.3}]};
export const posesOf=h=>poses[h==='red'?'cat':h];

export function makeStatue({walk,rounds,bodyOf,heroOf,emit=()=>{},tell=()=>{}}){
  const now={on:false,key:'',r:null,n:0,race:0,t:0,stage:0,who:-1,film:0,after:0},s={},dice=dicer();
  const kids=heroes.map((hero,i)=>({i,hero,on:false,body:null,face:mask('statue'),what:'',t:0,kind:0,line:0,struck:0,caught:0,race:0,poses:0,touched:0,brain:{},seat:{x:0,z:0,h:ahead}}));
  let time=0,told=0,ask=false,news=null,seen=true;
  const me=()=>walk.me?walk.me():walk.who,own=()=>kids[heroes.indexOf(me())],lead=()=>walk.lead();
  const playing=()=>now.on&&!!now.r&&now.r.in(me())&&own().on,mine=c=>!!c.body&&!!now.r&&now.r.mine(c.hero);
  const say=(what,c,more)=>emit(what,Object.assign({who:c.hero,x:c.body.x,y:c.body.y,z:c.body.z,own:c===own()&&playing()},more));
  const lane=k=>path.z0+.32+k*.65,sung=()=>now.stage===0&&now.t<s.sing,looks=()=>now.stage===0&&now.t>=s.sing;

  function enter(c,k,late){
    Object.assign(c,{on:true,body:bodyOf(c.hero),what:'',t:0,away:0,struck:0,caught:0,race:0,poses:0,touched:0,brain:{stop:0,v:.8,go:0}});
    c.seat.x=lines[0]-.35;c.seat.z=lane(k);c.k=k;if(c.body&&mine(c))put(walk,c.body,c.seat,floorY)
  }
  function begin(r){
    for(const c of kids){c.on=false;c.face.bare(c.body)}
    Object.assign(now,{on:true,r,key:r.key,n:0,race:0,t:0,stage:0,who:-1,film:0,after:0,prize:false});dice.seed(r.seed+r.id);song(r.dice,0,0,s);told=time;ask=false;news=null;
    let k=0;for(const h of r.order)enter(kids[heroes.indexOf(h)],k++);for(const h of r.late)enter(kids[heroes.indexOf(h)],k++);
    emit('begin',{mine:r.in(me()),x:lines[0],z:chief.z})
  }
  function join(r,h){const c=kids[heroes.indexOf(h)];if(!now.on||c.on)return;const used=kids.filter(q=>q.on).map(q=>q.k);let k=0;while(used.indexOf(k)>=0)k++;enter(c,k%4,true);say('join',c);if(r.boss())ask=true}
  function part(r,h){const c=kids[heroes.indexOf(h)];if(!c.on)return;c.on=false;c.face.bare(c.body)}
  function finish(r){const done=r.key==='end';now.on=false;now.key='';now.r=null;now.after=done?6:0;for(const c of kids){c.face.bare(c.body);c.on=false}emit('off',{done})}

  // ---- The song on every screen. The boss begins each one.
  function turnTo(n,race,stage,who,t){
    const other=n!==now.n||race!==now.race,change=other||stage!==now.stage;now.n=n;now.race=race;now.t=t;
    if(!change)return;now.stage=stage;now.who=who;song(now.r.dice,n,race,s);
    if(stage){now.film=0;scared()}else for(const c of kids){if(c.what==='pose'||c.what==='home')c.what='';c.stop=0;c.brain.ready=false}
  }
  // Something new is said twice: a third of a second later once more, for whoever has missed it.
  let twice=false;
  const announce=fresh=>{twice=!!fresh;told=time;tell(TURN,now.n,now.race,now.stage,now.t,now.who+1)};
  function lead1(dt){
    if(news){const q=news;news=null;if(q.race===now.race&&now.stage===0){turnTo(now.n,now.race,1,q.i,0);announce(true);return}}
    if(now.stage===0&&now.t>=s.sing+s.look){turnTo(now.n+1,now.race,0,-1,0);announce(true)}
    else if(now.stage===1&&now.t>=SCARE){turnTo(now.n+1,now.race+1,0,-1,0);announce(true)}
    else if(ask||time-told>(twice?.35:1.2)){ask=false;announce()}
  }
  // «Ой-ой-ой!»: he jumps, and all of them run.
  function scared(){
    const c=kids[now.who];for(const q of kids)if(q.on){q.what='';q.t=0;q.race=0}
    if(c&&c.on&&c.body)say('scare',c,{race:now.race});
  }

  // ---- What one of them does
  function strike(c,kind){c.what='pose';c.t=0;c.kind=kind;c.at=now.t;c.good=false;say('pose',c,{kind});}
  function pose(c){
    if(!now.on||c.what||now.key!=='run'&&now.key!=='ready'||now.stage)return false;
    // Too late: he is looking already, and whoever stands stands.
    if(looks()&&now.t>s.sing+s.grace)return false;
    const l=posesOf(c.hero).length;let k=floor(dice.next()*l);if(k===c.kind)k=(k+1)%l;strike(c,k);c.body.pace=c.body.glide=0;tell(POSE,c.i,k);return true
  }
  // Back to the last line behind him. That has to cost more than running on brings, so on the first metres of a
  // new field it is the line before.
  function caught(c){let l=0;for(let i=0;i<lines.length;i++)if(lines[i]<c.body.x-1.4)l=i;l=max(0,c.race?l-1:l);catchIt(c,l);tell(CAUGHT,c.i,l)}
  function catchIt(c,l){c.what='back';c.t=0;c.line=l;c.caught++;c.race++;say('caught',c,{n:c.caught})}
  function reached(c){
    c.touched++;tell(TOUCH,c.i,now.race,c.touched);if(c===own()&&playing()&&c.race===0&&now.race===c.clean)now.prize=true;
    if(now.r.boss())news={i:c.i,race:now.race};c.what='wait';c.t=0
  }
  // `v` 0…1 forward and sideways. Whoever has run needs a moment to stand.
  function move(c,dt,push,x,z){
    const b=c.body,to=push>.12?atan2(x,z):null;
    if(to!==null)face(b,to,dt,7);pace(b,to===null?0:creep*s.fast*min(1,push),dt,to===null?5.5:5);step(b,path,dt);apart(b,kids.filter(q=>q.on).map(q=>q.body),.5,path)
  }
  const best=()=>{let x=0;for(const c of kids)if(c.on&&now.r.live(c.hero))x=max(x,c.body.x);return x};
  // A friend led by the game: sometimes he dreams and stops too late, sometimes he falls out of his pose.
  function think(c,dt){
    const q=c.brain,b=c.body;
    if(!q.ready){q.ready=true;const late=dice.next()<.2;q.halt=s.sing-breath+.12+.3*dice.next()+(late?1.15:0);q.v=.55+.4*dice.next();q.pose=dice.next()<.75;q.tip=!late&&dice.next()<.16?.9+.7*dice.next():0;q.side=(dice.next()-.5)*.5;
      // He is ahead of the children: he strolls.
      if(b.x>best()+1.2||b.x>9.6&&now.n<6)q.v*=b.x>10?.12:.5}
    if(looks()&&q.tip&&now.t>s.sing+q.tip&&c.what!=='back'){q.tip=0;caught(c);return}
    if(c.what)return;
    if(now.t>q.halt){if(q.pose&&now.t<s.sing+s.grace){q.pose=false;if(pose(c))return}move(c,dt,0,0,0)}
    else if(now.t>.25)move(c,dt,q.v,1,q.side+(lane(c.k)-b.z)*.5);else move(c,dt,0,0,0)
  }
  function drive(c,dt,push,input){
    const b=c.body,r=now.r,player=c===own()&&r.in(me());
    if(now.key==='best'){pace(b,0,dt,14);face(b,c.seat.h,dt);return}
    if(now.key==='ready'){pace(b,0,dt,14);face(b,c.what==='pose'?back+c.away:ahead,dt,9);if(gap(b,c.seat)>1)put(walk,b,c.seat,floorY);return}
    if(now.stage===1){
      // The one who has tickled him stands there and laughs, then he runs like all of them.
      if(now.t<1.35+.12*c.i){pace(b,0,dt,12);face(b,atan2(chief.x-b.x,chief.z-b.z),dt,9);return}
      if(runTo(b,c.seat,4.6,dt))face(b,ahead,dt,8);return
    }
    if(c.what==='back'){
      const q={x:lines[c.line]-.25,z:b.z};
      if(c.t<.75){pace(b,0,dt,12);face(b,back,dt,10)}else if(runTo(b,q,2.9,dt)||c.t>5){face(b,ahead,dt,9);if(c.t>1.2&&abs(sin(b.heading)-1)<.1)c.what=''}
      return
    }
    if(c.what==='pose'){pace(b,0,dt,30);face(b,back+c.away,dt,14);if(sung()&&(c.t>.95&&c.at>.01&&now.t>c.at||now.t<c.at&&now.t>.12))c.what='';return}
    if(c.what==='wait'){pace(b,0,dt,12);if(c.t>2.5)c.what='';return}
    if(player)move(c,dt,input?push:0,input?input.x:0,input?input.z:0);else think(c,dt);
    if(c.what||now.t<.05)return;
    if(b.x>=touch-.02){reached(c);return}
    if(looks()&&now.t>s.sing+s.grace&&b.pace>.2)caught(c)
  }
  // The same face on every screen, whoever leads the body.
  function wear(c,dt){
    const b=c.body,f=c.face.begin(),k=c.i,girl=k===0,t=c.t;let on=1,rate=12;c.away=0;c.face.fx.dizzy=0;
    const giggle=v=>{f.laugh=girl?v:0;f.shut=.6*v;if(!girl){f.mouth=.5*v*(.6+.4*sin(time*17));f.tongue=.5*v}f.squash=.18*v*max(0,sin(time*15+k))};
    if(now.key==='best'){
      const r=now.r.t,p=posesOf(c.hero)[(c.kind+c.i)%4],h=smooth((r-.35)/.3)*(1-smooth((r-3.1)/.25));
      if(r<3.1){p(f);f.squash+=.5*hold(r,.35,.75,.12);on=h||.01}else{giggle(1);on=1}
    }else if(now.stage===1&&now.key==='run'){
      if(now.t<1.35){if(c.i===now.who){if(girl){f.right=smooth(now.t/.1);f.rx=-.08;f.ry=1.02;f.rz=.34}else{f.rear=smooth(now.t/.12)*(1-smooth((now.t-.7)/.2))}giggle(smooth((now.t-.3)/.2));f.wide=.4}else{f.wide=1;giggle(.7)}}
      else{f.whee=1;f.laugh=girl?.8:0;f.mouth=girl?0:.6;f.tongue=.4;if(girl){f.right=f.left=1;f.rx=-.2;f.lx=.2;f.ry=f.ly=1.2+.05*sin(time*13);f.rz=f.lz=.1;f.flat=1}on=b.pace>.4?1:.7}
    }else if(c.what==='pose'){
      c.away=posesOf(c.hero)[c.kind](f)*1||0;f.k=1;f.squash+=.55*hold(t,0,.32,.08);
      // It is hard to stand like that while he looks.
      const w=looks()?.05+.05*smooth((now.t-s.sing-1)/1.2):.015;f.hz+=w*sin(time*23+k);if(looks()&&now.t>s.sing+.5)f.puff=max(f.puff,.8);rate=26
    }else if(c.what==='back'){
      if(t<.75){f.wide=1-smooth((t-.3)/.2);f.squash=.6*hold(t,0,.35,.08);if(girl){f.right=f.left=hold(t,.02,.8,.08);f.rx=-.09;f.lx=.09;f.ry=f.ly=1.0;f.rz=f.lz=.13;f.flat=1}else f.droop=1;giggle(smooth((t-.3)/.2))}
      else{giggle(1);f.whee=.4;if(girl){f.left=f.right=1;f.lx=.12;f.rx=-.12;f.ly=f.ry=.98;f.lz=f.rz=.14;f.flat=1}}
    }else if(c.what==='wait'){giggle(.8)}
    else if(looks()){f.puff=1;f.wide=.9;f.hy=.12*sin(time*3+k);on=.9;if(girl){f.right=f.left=1;f.rx=-.17;f.lx=.17;f.ry=f.ly=.66;f.rz=f.lz=.05}}
    else{
      // On tiptoe: paws and hands high, the head low.
      const v=clamp(b.pace/1.2,0,1),q=sin((c.tip=(c.tip||0)+dt*(5+3*v))+k*2);on=.9;f.wide=.35;if(girl){f.right=f.left=.85;f.rx=-.16;f.lx=.16;f.ry=.90+.08*q*v;f.ly=.90-.08*q*v;f.rz=f.lz=.24;f.flat=1;f.bend=.12*v}else if(k===1){tiptoe(f,time+.4,v);f.wag=.2}else{f.low=.5*v;f.hx=.12;f.wag=.2}f.squash=.12*max(0,q)*v
    }
    c.face.wear(b,on,dt,rate)
  }
  // The last picture: all of them round him, one big monument, and somebody takes a photo.
  const spots=[[-.95,-.62],[-1.05,.62],[-.35,-1.12],[-.35,1.14]];
  function monument(r){
    let k=0;for(const c of kids)if(c.on&&c.body){const q=spots[k++];c.seat.x=chief.x+q[0];c.seat.z=chief.z+q[1];c.seat.h=back+clamp(-q[1]*.25,-.3,.3);c.what='';if(mine(c)){put(walk,c.body,c.seat,floorY);tell(COUNT,c.i,c.touched,c.caught,c.poses)}}
    seen=true;emit('best',{x:chief.x,z:chief.z})
  }
  function tick(dt,push=0,input=null){
    if(!(dt>0))return;time+=dt;now.after=max(0,now.after-dt);
    const r=now.r;if(!now.on)return;
    if(rounds.now()!==r){finish({key:'off'});return}
    now.key=r.key;now.film+=dt;
    if(r.key==='run'){
      now.t+=dt;if(r.boss())lead1(dt);
      // His word is late: better he looks a little longer than that nothing happens.
      else if(!now.stage&&now.t>s.sing+s.look+2)now.t=s.sing+s.look+2;
    }else if(r.key==='ready')now.t=0;
    for(const c of kids){
      if(!c.on)continue;c.body=bodyOf(c.hero);if(!c.body){c.on=false;continue}
      c.t+=dt;if(mine(c))drive(c,dt,push,input);else if(c.what==='back'&&c.t>.75&&(c.body.x<=lines[c.line]+.1||c.t>6))c.what='';else if(c.what==='pose'&&sung()&&now.t>.5&&c.t>1.1)c.what='';
      if(c.what==='pose'&&!c.good&&looks()&&now.t>s.sing+s.grace+.5){c.good=true;c.poses++;if(c===own()&&playing()&&c.poses===8)emit('medal',{id:'statueStone'})}
      wear(c,dt)
    }
    // Only a race that one has run from its first line can be a clean one.
    if(now.stage===0&&now.t<.4)for(const c of kids)if(c.on&&c.body.x<lines[1]&&!c.race)c.clean=now.race;
    if(r.key==='best'&&r.t>1.05&&!now.photo){now.photo=true;emit('photo',{x:chief.x,z:chief.z,mine:playing()})}if(r.key!=='best')now.photo=false;
    // The medal waits until his face has been seen.
    if(now.prize&&(now.stage!==1||now.t>2)){now.prize=false;emit('medal',{id:'statueMouse'})}
    if(r.key==='run'&&r.left<.5&&!r.extra&&r.boss())r.share(judge(kids.filter(c=>c.on),tests,6))
  }
  const words=[null,['Тише всех','statue-mouse'],['Лучшая статуя','statue'],['Больше всех хохота','statue-laugh'],['Железное терпение','statue-stop'],['Самый быстрый шажок','statue-step'],['Мастер замирать','statue']];
  const tests=[[1,c=>c.touched],[2,c=>c.poses],[3,c=>c.caught],[4,c=>1/(1+c.caught)]];
  const awards=r=>heroes.filter(h=>r.in(h)).map(h=>{const c=kids[heroes.indexOf(h)],w=words[verdict(r.extra||judge(kids.filter(q=>q.on),tests,6),c.i)||6]||words[6];return {hero:h,title:w[0],icon:w[1]}});
  function label(){
    if(now.key==='ready')return 'Поёт — иди!';if(now.key==='best')return 'Все — памятник!';
    if(now.stage){const c=kids[now.who];return c?names[c.hero]+(c.i<2?' добралась!':' добрался!'):'Ой-ой-ой!'}
    return looks()?'ЗАМРИ! Смотрит!':'Поёт — крадись!'
  }
  function hear(from,kind,...v){
    const r=now.r;if(!now.on||!r)return;
    if(kind===TURN){
      if(r.boss()||now.key==='best')return;const [n,race,stage,t,who]=v;
      if(race<now.race||race===now.race&&n<now.n||race===now.race&&n===now.n&&stage<now.stage)return;
      if(n===now.n&&race===now.race&&stage===now.stage){if(abs(t-now.t)>.35)now.t=t}else turnTo(n,race,stage,who-1,t);return
    }
    const c=kids[v[0]];if(!c||!c.on||!c.body||mine(c)&&kind!==TOUCH)return;
    if(kind===CAUGHT)catchIt(c,clamp(v[1],0,lines.length-1));
    else if(kind===POSE)strike(c,clamp(v[1],0,posesOf(c.hero).length-1));
    else if(kind===TOUCH){c.touched=max(c.touched,v[2]);if(r.boss())news={i:c.i,race:v[1]}}
    else if(kind===COUNT){c.touched=v[1];c.caught=v[2];c.poses=max(c.poses,v[3])}
  }
  // ---- The lens. Behind him along the path; close to grandpa when he jumps; before all of them at the end.
  const lens={id:'statue',x:0,z:0,yaw:PI/2,far:3.9,y:.85,high:2.25,free:false,own:true,sky:true},shock={id:'statue-ah',x:0,z:0,yaw:PI/2-.55,far:2.5,y:1.12,high:1.55,free:false,own:true,sky:true},photo={id:'statue-best',x:0,z:0,yaw:PI/2,far:4.1,y:.85,high:1.35,free:false,own:true,sky:true};
  function view(aspect=1.33){
    if(!playing())return null;
    const tall=aspect<=1;
    if(now.key==='best'){photo.x=chief.x-.4;photo.z=chief.z;const n=kids.filter(c=>c.on).length;photo.far=(tall?3.4+.16*n:3.3+.18*n)-.12*now.r.t;return photo}
    if(now.key==='run'&&now.stage===1&&now.t<1.75){shock.x=chief.x-.35;shock.z=chief.z;shock.far=tall?3.4:2.7;shock.id='statue-ah'+now.race;return shock}
    const b=own().body;lens.id='statue'+(now.stage?'-run'+now.race:now.race);
    // Running home they come towards the lens: it goes back before them.
    lens.x=clamp(b.x+(tall?.7:.9),2,12.2);lens.z=chief.z+(b.z-chief.z)*(tall?.75:.45);lens.far=tall?4.4:3.9;lens.high=tall?2.7:2.35;return lens
  }
  const at={x:stop.x,z:stop.z},call={id:'statue-go',label:'Тише едешь!',icon:'statue',at,range:1.7,bias:-.4,tap:()=>rounds.start('statue')},freeze={id:'statue-pose',label:'Замри!',icon:'statue',at,hop:0,now:true,tap(){pose(own())}};
  return {now,kids,song:()=>s,sings:sung,looks,pose:()=>pose(own()),
    round:{title:'Тише едешь',icon:'statue',words:'Дедушка поёт — иди. Смотрит — замри!',phases:[['ready',READY,true],['run',RUN],['best',BEST,true]],min:1,max:4,bots:true,late:true,pranks:false,
      call:()=>fetchCat(walk),begin,phase(r,name){now.key=name;if(name==='run'){now.t=0;told=-9;emit('go',{x:lines[0],z:chief.z,mine:r.in(me())})}else if(name==='best')monument(r)},join,part,end:finish,awards,label},
    offers(a){return !now.on&&gap(a,at)<call.range&&!rounds.why('statue')?[call]:none},
    prompt(){if(!playing()||now.key==='best'||now.stage)return null;freeze.at=lead();return freeze},
    busy:playing,has:b=>now.on&&now.key!=='end'&&kids.some(c=>c.on&&c.body===b),loose:()=>now.on,still:playing,steady:playing,
    nameless:()=>now.on&&(now.key==='best'||now.stage===1&&now.t<1.75),
    tick,hear,view,greet(){ask=true},
    jump(){if(!playing())return false;pose(own());return true},
    tap(){return playing()},
    release(){if(!now.on)for(const c of kids)if(!c.on)c.face.bare(c.body)},clock:()=>time}
}
