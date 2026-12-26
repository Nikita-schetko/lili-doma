import {clamp,turn} from '../../navigation.js';
import {prepareJump} from '../../leap.js';
import {plain} from '../antics.js';
import {man} from '../snowman.js';
import {floorY,home} from '../layout.js';

// Two cats, two tempers. Winter is a ninja: nobody hears him, whoever does not move a whisker is hardly
// there any more, he jumps off walls and steals one sausage while Lili looks the other way. Ryzhik is a
// hooligan: one hears him all over the yard, he throws himself on his belly, knocks everything over and runs
// off with the whole string of sausages, and Lili after him. The buttons have the same names for both.
//
// A plate of sausages stands on a low table before the house, and beside it a wall of six little snowmen (in
// summer six pots). Rules only: no polygons, no page, no sound, Node plays it. Pictures in cats-parts.js.
// The owner of a cat decides what he does; every screen plays the same film over the bodies.
const {PI,sin,cos,abs,min,max,hypot,atan2,floor}=Math;
const gap=(a,b)=>hypot(a.x-b.x,a.z-b.z);
const ease=(dt,k)=>1-Math.exp(-dt*k);
const smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};
const bump=(t,a,b)=>t<=a||t>=b?0:sin(PI*(t-a)/(b-a)),hold=(t,a,b,e=.15)=>smooth((t-a)/e)*smooth((b-t)/e);
const none=[];
// `wary`: how near pigeons let him come, times the usual distance. `zip`: how quickly he is at full speed.
// `top`: what he reaches on a straight run. `call`: how loud he is, see mew() in outing.js. `pad`: his feet.
export const temper={cat:{wary:.55,zip:9,top:1,call:.45,pad:0},red:{wary:1.45,zip:18,top:1.24,call:1.3,pad:1}};
// The table with the plate, and the middle of the little wall. Its row runs along x.
export const table={x:-10.4,z:-19,r:.42,h:.30};
export const wall={x:-7.9,z:-18.4,step:.34,rise:.30,size:.30};
export const most=5,pieces=[[-1,0],[0,0],[1,0],[-.5,1],[.5,1],[0,2]].map(([s,row])=>({x:wall.x+s*wall.step,y:row*wall.rise,z:wall.z,s:s*wall.step,row}));
export const crown=3*wall.rise;
// How long they lie there before they hop back, one after the other.
export const lying=7,hops=.42;
export const catsMedals=[
  {id:'cats-shadow',name:'Тень',hint:'Винтер, стащи сосиску, пока Лили не смотрит!',icon:'cats-shadow'},
  {id:'cats-thief',name:'Сосисочный вор',hint:'Рыжик, съешь все сосиски на бегу!',icon:'cats-thief'},
  {id:'cats-strike',name:'Большой бум',hint:'Рыжик, разбегись и сбей пузом всё сразу!',icon:'cats-strike'}
];
// Which of the six fall when somebody comes along at x z with heading h and speed v. The lowest ones on his way,
// and whatever has stood on them. Straight and fast: all of them.
export function felled(q){
  const dx=sin(q.h),dz=cos(q.h),r=.23+.045*min(5,q.v),down=pieces.map(p=>p.row===0&&abs((p.x-q.x)*dz-(p.z-q.z)*dx)<r);
  down[3]=down[0]||down[1];down[4]=down[1]||down[2];down[5]=down[3]||down[4];
  return down
}
// ---- What a face and four paws do, in the words of `plain` in antics.js. The numbers go over the network.
export const films=['','boo','wash','fright','puzzled','tug','gulp','burp','nyah','share','pant','thief','bonk','guard','proud','spin','bored'];
export const lasts={boo:1.25,wash:2.5,fright:1.1,puzzled:2.2,tug:.7,gulp:.5,burp:2.5,nyah:1.8,share:3,pant:1.15,thief:2.5,bonk:1.5,guard:.9,proud:1.5,spin:.55,bored:2.2};
export function pose(name,f,t,h){
  const pet=h!=='girl';
  switch(name){
    case 'boo':{const u=hold(t,0,1.15,.1);if(pet){f.rear=.95*u;f.hands=u;f.hh=.52+.03*sin(t*30);f.hd=.24}f.mouth=.95*u;f.wide=u;f.puff=.5*u;f.wag=.6*u;break}
    // It was not me. I am only washing myself here.
    case 'wash':f.sit=hold(t,0,2.5,.2);f.groom=hold(t,.2,2.3,.25);f.groomAt=max(.01,t-.2);f.shut=.7*f.groom;f.hy=.8*hold(t,1.95,2.45,.12);break;
    case 'fright':{const u=hold(t,0,1.1,.09);f.wide=u;f.mouth=.9*hold(t,0,.7,.08);f.puff=.7*u;f.hx=-.24*u;f.squash=.5*bump(t,0,.3);if(pet)f.droop=u;else{f.right=f.left=u;f.rx=-.2;f.lx=.2;f.ry=f.ly=1.28;f.rz=f.lz=.16}break}
    case 'puzzled':{const u=hold(t,0,2.2,.2),s=t<1.1?1:-1;f.hz=.42*s*u*smooth(abs(t-1.1)/.2);f.wide=.6*u;f.hy=.25*s*u;f.mouth=.15*u;f.droop=.2*u;break}
    // Her tail between his teeth, and off.
    case 'tug':{const u=hold(t,0,.7,.1);f.paw=u;f.px=.03;f.py=.24;f.pz=.27;f.mouth=.6*u;f.hx=.1*u;f.shut=.45*u;f.wag=u;break}
    case 'gulp':f.mouth=.95*bump(t,0,.24);f.hx=-.35*bump(t,.05,.45);f.squash=.4*bump(t,.24,.5);f.shut=.9*bump(t,.2,.5);break;
    // A round belly, a moment of thought, and out it comes.
    case 'burp':f.sit=hold(t,0,2.5,.2);f.puff=.9*hold(t,.15,1.1,.2);f.wide=.7*hold(t,.5,1.1,.12);f.mouth=1*hold(t,1.05,1.55,.05);f.hx=.18*hold(t,.3,1,.15)-.36*hold(t,1.05,1.6,.06);f.hz=.05*sin(t*50)*hold(t,1.05,1.5,.05);f.shut=.95*hold(t,1.65,2.5,.12);f.squash=.5*bump(t,1,1.3);break;
    case 'nyah':{const u=hold(t,0,1.8,.12);f.tongue=u;f.mouth=.45*u;f.hz=.3*sin(t*9)*u;f.hx=-.1*u;f.wag=u;f.shut=.35*u;break}
    // One string, two ends, and in the middle two noses.
    case 'share':{const u=hold(t,0,2.95,.2),near=smooth((t-.2)/1.8);f.sit=.85*u;f.mouth=(.25+.25*max(0,sin(t*16)))*u*(t<2.05?1:.2);f.hx=(.06+.05*sin(t*16)*(1-near))*u;f.neck=.8*near*u;f.wide=.9*hold(t,1.95,2.5,.08);f.shut=.95*hold(t,2.5,2.95,.1);f.wag=.8*u;break}
    case 'pant':f.sit=.9*hold(t,0,1.15,.15);f.mouth=.55+.25*sin(t*20);f.tongue=.8;f.hx=-.08+.05*sin(t*20);f.wag=.4;break;
    // On one leg on the top of everything, and nobody has seen how he got there.
    case 'thief':{const u=hold(t,0,2.5,.18);f.rear=.9*u;f.hands=u;f.hh=.44+.05*sin(t*12)*hold(t,.4,1.5,.1);f.hd=.17;f.mouth=.5*max(0,sin(t*12))*hold(t,.4,1.5,.1)+.8*bump(t,1.5,1.75);f.shut=.9*hold(t,1.75,2.5,.12);f.hy=.7*sin(t*5)*hold(t,0,.5,.1);break}
    case 'bonk':{const u=hold(t,0,1.5,.12);f.wide=u*(t<.4?1:.3);f.hz=.3*sin(t*8)*u;f.hx=.1*u;f.mouth=.3*u;f.tongue=.7*hold(t,.3,1.4,.1);f.droop=.8*u;f.sit=.8*u;break}
    case 'guard':{const u=hold(t,0,.9,.1);f.mouth=.9*bump(t,.02,.3)+.8*bump(t,.34,.62);f.hx=-.25*u;f.puff=.6*u;f.wide=.4*u;break}
    case 'proud':{const u=hold(t,0,1.5,.12);f.hx=-.24*u;f.shut=.9*u;f.wag=u;f.neck=.6*u;f.puff=.3*u;break}
    // He cannot sit still. Not for anything in the world.
    case 'bored':f.yawn=hold(t,0,1.1,.25);f.paw=bump(t,1.2,1.5)+bump(t,1.55,1.85);f.px=.05;f.py=.16;f.pz=.27;f.squash=.3*(bump(t,1.4,1.6)+bump(t,1.75,1.95));f.wag=.7*hold(t,1.1,2.2,.15);break
  }
}
const ids=['girl','dog','cat','red'],small=h=>h==='cat'||h==='red';

export function makeCats({walk,nav,season='summer',random=Math.random,rounds,emit=()=>{},tell=()=>{},taken=()=>false,bodyOf}){
  const {girl,dog}=walk,shows={},gaits={},still={},held=new Map();
  const skin=()=>walk.skin==='red'?'red':'cat',me=()=>walk.me?walk.me():walk.who==='cat'?skin():walk.who;
  const seat=h=>h===skin()?walk.tom:walk.mate,body=h=>bodyOf(h),mine=h=>!walk.away||!walk.away(body(h));
  const there=h=>{if(!small(h))return true;const j=seat(h);return !!j&&!!j.out&&!!body(h)};
  // On his own four paws on the ground, and nobody else has him.
  // In a scene of mine it is I who has them.
  let staged=false;
  const loose=h=>{const j=small(h)?seat(h):null,a=body(h);return there(h)&&!(j&&(j.on||j.den||j.arc))&&!a.perch&&(staged||!taken(a))};
  const firm=h=>loose(h)&&!body(h).air&&!(body(h).y>.3);
  const played=h=>h===me()||!!walk.crew&&!!walk.crew.here&&walk.crew.here(h),free=(x,z,r=.24)=>nav.valid(x,z,r);
  const quietly=()=>!walk.busy()&&!walk.over&&!(rounds&&(rounds.only()||rounds.now()));
  const T={left:most,run:null,guard:null,hit:null,snack:null,flop:null,kick:null,mood:0,time:0,offered:0,
    // For the page: how much of him is left, by hero. One is a cat, zero is only his shadow.
    ghost:{cat:0,red:0},mrr:null};
  let refill=0,cooled=0,flopped=0,kicks=0,hush=0,straight=0,lastH=0,idea=22,skill=0,shot=null,shotLeft=0,shots=0,spotted=0,walled=0,jumpy=0,sneaks=0,booed=0,roams=false;

  // ---- Films, by hero. `say` false: the others know it already.
  function show(h,name,say=true){
    if(!there(h)&&name)return;const a=body(h);if(!a)return;const s=shows[h]||(shows[h]={f:Object.assign({},plain)});
    s.name=name;s.t=0;s.a=a;s.end=lasts[name]||1;if(say)tell(7,ids.indexOf(h),films.indexOf(name))
  }
  function hush_(h){const s=shows[h];if(!s||!s.name)return;s.name='';if(s.a.fun===s.f)s.a.fun=null;if(s.spun){s.a.tumble=0;s.spun=false}}
  function act(dt){
    for(const h in shows){
      const s=shows[h];if(!s.name)continue;
      if((s.t+=dt)>=s.end||!there(h)||s.a!==body(h)){hush_(h);continue}
      const a=s.a,f=Object.assign(s.f,plain);
      // Head over heels backwards, off the wall.
      if(s.name==='spin'){a.tumble=-smooth(s.t/s.end);s.spun=true;continue}
      if(a.fun&&a.fun!==f&&a.fun.k>0){s.name='';continue}
      f.k=hold(s.t,-.01,s.end+.02,.14);pose(s.name,f,s.t,h);a.fun=f
    }
  }
  // My hands on him for so many seconds: the stick, the leash and the others wait.
  const keep=(h,seconds)=>{if(mine(h))held.set(body(h),max(held.get(body(h))||0,seconds))};
  // He, she, whoever hears it: a hop in the air, whoever moves her does it.
  function startle(h,hop=true){
    if(!there(h)||small(h)&&!firm(h))return;show(h,'fright',false);
    const a=body(h);if(!mine(h)||!hop||!loose(h)||a.air||a.y>.2)return;
    if(h==='girl')girl.cheer=max(girl.cheer,.5);else prepareJump(a,small(h))
  }

  // ---- Gone in a puff. The others see him glide away as a breath of air.
  function vanish(h,seconds,say=true){still[h]=still[h]||{t:0,gone:0};still[h].gone=seconds;const a=body(h);if(a)emit('puff',{x:a.x,z:a.z,y:a.y,who:h});if(say)tell(8,ids.indexOf(h),seconds)}
  function haunt(dt){
    const h='cat',a=body(h),s=still[h]=still[h]||{t:0,gone:0};s.gone=max(0,s.gone-dt);
    if(!there(h)){T.ghost.cat=0;return}
    const led=played(h),quiet=led&&firm(h)&&a.pace<.06&&!(shows[h]&&shows[h].name)&&!(a.fun&&a.fun.k>.2)&&!walk.over&&!(walk.busy()&&h===me())&&!(walk.hunt&&walk.hunt.on);
    s.t=quiet?s.t+dt:0;
    const want=s.gone>0||s.t>1.7?1:0,was=T.ghost.cat;T.ghost.cat=clamp(was+(want?dt/(s.gone>0?.16:.9):-dt/.25),0,1);a.ghost=T.ghost.cat;
    if(want&&!s.said&&!s.gone){s.said=true;emit('fade',{x:a.x,z:a.z,own:h===me()})}if(!want)s.said=false
  }
  // Pigeons, and Lili at the table, see him so far. `r` of pigeons.js, 1.1 metres for a careful one.
  function feared(){for(const h of ['cat','red']){const a=there(h)&&body(h);if(a)a.r=1.1*(h==='cat'?temper.cat.wary*(1-.75*T.ghost.cat):temper.red.wary)}}

  // ---- How they walk. The ninja keeps his head low and his eyes narrow, the hooligan has his tail
  // up like a flag and rolls from side to side. It lies in `gait`, below every
  // pose and film, see funOf() in antics.js.
  function gait(h,dt){
    const a=there(h)&&body(h);if(!a)return;const g=gaits[h]||(gaits[h]={});
    const go=loose(h)&&!a.air&&a.pace>.25&&!(h==='red'&&T.flop);g.w=(g.w||0)+((go?1:0)-(g.w||0))*ease(dt,6);g.way=(g.way||0)+a.pace*dt;
    // Ryzhik cannot stand still for long, and every screen sees that by itself. No film: anybody may play with him.
    const rests=h==='red'&&loose(h)&&!a.air&&a.pace<.05&&!(a.fun&&a.fun.k>0)&&!walk.over;g.idle=rests?(g.idle||0)+dt:0;
    if(rests&&g.idle%14>6&&g.idle%14<6+lasts.bored){const f=g.f||(g.f={}),t=g.idle%14-6;Object.assign(f,plain);f.k=hold(t,-.01,lasts.bored+.01,.2);pose('bored',f,t,h);a.gait=f;return}
    if(g.w<.03){a.gait=null;return}
    const f=Object.assign(g.f||(g.f={}),plain);f.k=g.w;
    if(h==='cat'){f.hx=.13;f.neck=-.5;f.shut=.26;f.droop=.22}else{f.wag=.75;f.hz=.13*sin(g.way*5.2);f.hx=-.10;f.mouth=.16;f.neck=.3}
    a.gait=f
  }
  function manner(dt){
    const h=me();if(!small(h))return;const a=body(h);a.zip=temper[h].zip;
    if(h==='cat'){a.top=1;return}
    // He needs a run-up, and in a bend he loses it again.
    const bend=abs(turn(lastH,a.heading))/max(dt,1e-3);lastH=a.heading;
    straight=a.pace>1.7&&bend<2.2?straight+dt:max(0,straight-3*dt);
    const was=a.top||1;a.top=1+(temper.red.top-1)*smooth((straight-.5)/.6);if(a.top>1.12&&was<=1.12)emit('zoom',{x:a.x,z:a.z})
  }

  // ---- Walls. Which way is away from the one he nearly touches?
  function brick(p,r=.62){
    let best=null,d=r;
    for(const b of nav.blocks){
      if(!(b.h===undefined||b.h>1.1))continue;const x=clamp(p.x,b.x0,b.x1),z=clamp(p.z,b.z0,b.z1),l=hypot(p.x-x,p.z-z);
      if(l>1e-3&&l<d){d=l;best={x:(p.x-x)/l,z:(p.z-z)/l,d:l}}
    }
    for(const c of nav.rounds){if(!(c.h===undefined||c.h>1.1))continue;const l=hypot(p.x-c.x,p.z-c.z),e=l-c.r;if(l>1e-3&&e<d){d=max(.01,e);best={x:(p.x-c.x)/l,z:(p.z-c.z)/l,d:e}}}
    return best
  }
  // With the kitten on his back he stays on the ground.
  const rider=()=>{const g=walk.games&&walk.games.find('kitten'),k=g&&g.k;return !!k&&k.on>0&&!!k.seat&&k.seat.h==='cat'};
  function kick(){
    const a=body('cat'),w=brick(a,.8);if(!w||kicks>=2||rider())return false;
    kicks++;a.v=5-.3*kicks;a.air=true;a.windup=0;T.kick={t:0,x:w.x,z:w.z};a.heading=atan2(w.x,w.z);show('cat','spin');emit('kick',{x:a.x,y:a.y,z:a.z,n:kicks});tell(9,2,kicks);return true
  }
  // The big snowman of snowman.js, once his head is on: he does not fall, but his head goes for a flight.
  const bigOne=()=>{const s=walk.games&&walk.games.find&&walk.games.find('snowman');return !!s&&!!s.made&&s.made('up')};
  // ---- On his belly. The faster he was, the further he slides.
  function flop(h='red'){
    const a=body(h);if(T.flop||T.time<flopped||!firm(h)||a.pace<1.5)return false;
    T.flop={h,t:0,v:max(3.6,a.pace*1.75),head:a.heading,hit:false,met:{}};a.v=2.1;a.air=true;a.windup=0;flopped=T.time+2;straight=0;emit('flop',{x:a.x,z:a.z});return true
  }
  // hunt.js moves the pose, see `sprawl` there.
  const flat=a=>{T.flop=null;a.sprawl=0;if(!walk.hunt)a.flop=0};
  function slide(dt){
    const p=T.flop;if(!p)return;const a=body(p.h);
    if(!there(p.h)||!mine(p.h)||taken(a)){flat(a);return}
    p.t+=dt;if(!a.air)p.v*=1-ease(dt,2.5);
    if(!p.big&&p.h===me()&&gap(a,man)<1.15&&bigOne()){p.big=true;look_(a,man,2.9)}
    const x=a.x,z=a.z,y=nav.move(a,sin(p.head)*p.v*dt,cos(p.head)*p.v*dt,a.radius);a.floor=y;a.heading=p.head;
    const went=hypot(a.x-x,a.z-z);a.pace=a.speed=0;
    a.sprawl=1;a.flop=max(a.flop||0,smooth(p.t/.2));if(!a.air&&(p.puff=(p.puff||0)-dt)<0&&p.v>.9){p.puff=.1;emit('slide',{x:a.x,z:a.z,v:p.v})}
    for(const h of ['girl','dog','cat'])if(!p.met[h]&&there(h)&&h!==p.h&&gap(body(h),a)<.6){p.met[h]=true;startle(h);tell(7,ids.indexOf(h),films.indexOf('fright'));emit('yelp',{x:body(h).x,z:body(h).z,who:h})}
    if(p.t>.2&&p.v>1.3&&went<p.v*dt*.3){flat(a);keep(p.h,1.2);show(p.h,'bonk');emit('bonk',{x:a.x,z:a.z});return}
    if(p.v<.55&&!a.air){p.rest=(p.rest||0)+dt;if(p.rest>.3){flat(a);if(!T.run)show(p.h,p.n===6?'proud':'nyah')}}
  }

  // ---- The little wall
  const standing=()=>!T.hit;
  function topple(q,say=true){
    if(!standing())return 0;const down=felled(q),n=down.filter(Boolean).length;if(!n)return 0;
    T.hit={x:q.x,z:q.z,h:q.h,v:q.v,t:0,down,n};if(say)tell(6,q.x,q.z,q.h,q.v);emit('hit',{x:wall.x,z:wall.z,n,own:!!q.own});return n
  }
  function bowling(){
    if(!standing())return;
    for(const h of ids){
      const a=there(h)&&body(h);if(!a||!mine(h)||a.y>.5)continue;
      const dx=clamp(a.x,pieces[0].x,pieces[2].x)-a.x,dz=wall.z-a.z,d=hypot(dx,dz);
      if(d>(h==='dog'?.44:.34)||!loose(h)&&!(T.flop&&T.flop.h===h))continue;
      const p=T.flop&&T.flop.h===h?T.flop:null,v=p?p.v:a.pace;
      // The ninja goes round it, and nothing so much as trembles. Friends without a player are careful as well.
      if(h==='cat'||!p&&(v<.7||!played(h)&&!T.run)){if(d>.01&&!(h==='cat'&&walk.busy())){a.floor=nav.move(a,-dx/d*.03,-dz/d*.03,a.radius)}continue}
      if(v<.45)continue;
      const n=topple({x:a.x,z:a.z,h:p?p.head:a.heading,v,own:h===me()});
      if(p){p.n=n;if(n===6&&h===me())emit('medal',{id:'cats-strike'})}
      else if(n&&a!==girl&&h===me())show(h,'fright')
    }
  }
  // Up on the very top with one leap. It stands as if nobody were there.
  function perch(){
    const a=body('cat'),j=seat('cat');if(!standing()||!firm('cat')||gap(a,wall)>1.7||!j.leap||rider())return false;
    j.leap({x:wall.x,y:crown,z:wall.z},.4,.45,()=>{emit('top',{x:wall.x,y:crown,z:wall.z});show('cat','proud')});return true
  }
  const top=()=>{const a=there('cat')&&body('cat');return !!a&&a.y>.6&&gap(a,wall)<.3};

  // ---- The whole string at once, and off. `left` sausages hang from his teeth; without any he only teases her.
  const runner=()=>T.run?body(T.run.h):null;
  function start(h,left,bot=false,say=true){
    T.run={h,left,had:left,t:0,eat:0,said:0,quiet:0,bot,mercy:1.9,tease:!left};if(left){T.left=0;refill=0}
    if(say)tell(2,ids.indexOf(h),left);const a=body(h);emit(left?'grab':'tease',{x:a.x,z:a.z,who:h,own:h===me()})
  }
  function finish(how,say=true){
    const r=T.run;if(!r)return;T.run=null;refill=12;cooled=T.time+7;const a=body(r.h);if(say)tell(5,ids.indexOf(r.h),how);
    if(how===1){emit('win',{x:a.x,z:a.z,ate:r.had>0,own:r.h===me()});if(say){show(r.h,r.had?'burp':'nyah');keep(r.h,r.had?1.7:.9);if(r.had&&r.h===me()){skill=min(4,skill+1);emit('medal',{id:'cats-thief'})}}if(there('dog')&&gap(dog,a)<9&&firm('dog'))show('dog','pant',false)}
  }
  // She has him. What is left they eat from both ends, else he is licked from top to toe.
  function caught(h,say=true){
    const r=T.run;if(!r)return;const c=body(r.h),a=body(h),left=r.left;T.run=null;refill=12;cooled=T.time+7;skill=max(-2,skill-1);
    if(say)tell(4,ids.indexOf(r.h),ids.indexOf(h),left);
    emit('caught',{x:(c.x+a.x)/2,z:(c.z+a.z)/2,who:r.h,by:h,left,own:r.h===me()||h===me()});
    if(left&&h!=='girl'){T.snack={h:r.h,by:h,t:0,n:left,time:3};for(const q of [r.h,h]){show(q,'share',false);keep(q,3)}if(r.h===me()||h===me())look_(c,a,3.2)}
    else{if(r.h===me()||h===me())look_(c,a,2.8);if(say&&!(walk.antics&&walk.antics.film&&walk.antics.film(h==='girl'?'belly':h==='dog'?'lick':'rub',h,r.h,0)))show(r.h,'nyah')}
    if(mine(h)){a.goal=null;pull={a,c,t:left&&h!=='girl'?2.6:.5,far:left&&h!=='girl'?1.22:a===dog?.72:.6}}
  }
  // Nose to nose: whoever owns the one who has caught him brings her there.
  let pull=null;
  function meet(dt){
    const s=T.snack;if(s&&(s.t+=dt)>s.time){const c=body(s.h);T.snack=null;if(s.by)emit('kiss',{x:(c.x+body(s.by).x)/2,z:(c.z+body(s.by).z)/2})}
    if(s&&s.by&&T.snack){const c=body(s.h),a=body(s.by);for(const [q,w,h] of [[c,a,s.h],[a,c,s.by]])if(mine(h))q.heading+=turn(q.heading,atan2(w.x-q.x,w.z-q.z))*ease(dt,12)}
    if(!pull)return;const {a,c}=pull,d=gap(a,c)||1;if((pull.t-=dt)<0){pull=null;return}
    // Bite by bite nearer.
    const far=pull.far>1?pull.far-.44*smooth((2.35-pull.t)/1.8):pull.far;
    const k=(d-far)*ease(dt,9);a.floor=nav.move(a,(c.x-a.x)/d*k,(c.z-a.z)/d*k,a.radius)
  }
  function chase(dt){
    const r=T.run;if(!r)return;const c=body(r.h);r.t+=dt;r.quiet+=dt;
    if(!there(r.h)){finish(0,false);T.left=most;return}
    if(!mine(r.h)){if(r.quiet>5){T.run=null;refill=6}return}
    if(!played(r.h)&&!r.bot||taken(c)||small(r.h)&&(seat(r.h).on||seat(r.h).den)||walk.over||rounds&&rounds.only()){finish(0);return}
    // Standing still he swallows three times as fast. If only she were not coming!
    if(r.left){r.eat+=dt*(T.flop?0:c.pace<.4?2.6:1);if(r.eat>2.1&&r.t>1.6){r.eat=0;r.left--;show(r.h,'gulp');emit('gulp',{x:c.x,z:c.z,left:r.left});r.said=9}}
    if((r.said+=dt)>1.4){r.said=0;tell(3,ids.indexOf(r.h),r.left)}
    if(r.had?!r.left:r.t>9){finish(1);return}
    if(r.t>50){finish(1);return}
    // Under her belly he slides through.
    if(T.flop||c.air||(r.mercy-=dt)>0)return;
    for(const h of ['dog','girl']){const a=body(h);if((h==='girl'?played('girl'):true)&&loose(h)&&a.y<.4&&gap(a,c)<(h==='dog'?.62:.66)){caught(h);return}}
  }
  // Lili runs after him by herself. She is a little quicker than he is, but she runs out of breath.
  const hound=function*(k){
    const r=T.run;k.face(dog,body(r.h),.03,9);show('dog','guard');emit('woof',{x:dog.x,z:dog.z});
    yield* k.wait(.55,(u,dt)=>{k.rest(dog,dt);if(T.run)k.face(dog,runner(),dt,12)});
    for(let wind=4.4+1.4*random(),t=0;T.run===r&&t<60;){
      const dt=yield;t+=dt;const c=runner();if(!c)break;
      if((wind-=dt)<0){show('dog','pant');emit('pant',{x:dog.x,z:dog.z});yield* k.wait(1.15,(u,dt)=>{k.rest(dog,dt);if(T.run)k.face(dog,runner(),dt,6)});wind=3.6+2*random();dog.goal=null;continue}
      const q={x:c.x+sin(c.heading)*c.pace*.22,z:c.z+cos(c.heading)*c.pace*.22};k.go(dog,free(q.x,q.z)?q:{x:c.x,z:c.z},2.72+.1*skill,dt,.1)
    }
    dog.goal=null
  };
  // A cat whom nobody plays runs where nobody is.
  function flee(k,a,dt,o){
    const foes=['girl','dog'].filter(h=>played(h)||h==='dog').map(body),l=walk.lead();
    if((o.t=(o.t||0)-dt)<0||!o.q||gap(a,o.q)<.4){
      o.t=.5;let best=-99;for(let i=0;i<14;i++){const w=i*PI/7+random()*.3,q={x:a.x+sin(w)*2.6,z:a.z+cos(w)*2.6};if(!free(q.x,q.z,.3)||!nav.clear(a,q))continue;
        let s=min(...foes.map(f=>min(4,gap(f,q))))-.32*max(0,gap(q,l)-4.5)-.2*abs(turn(a.heading,w));if(s>best){best=s;o.q=q}}
    }
    if(o.q)k.go(a,o.q,2.15,dt,.2);else k.rest(a,dt)
  }

  // ---- The ninja at the plate. Lili has the watch: she looks this way, and that way.
  const post=()=>({x:table.x-.1,z:table.z-.95}),lurking=()=>!staged&&me()==='cat'&&firm('cat')&&T.left>0&&!T.run;
  const watch=function*(k){
    const c=body('cat'),p=post(),G=T.guard={mode:'come',t:0};
    try{
      for(let t=0;t<6&&gap(dog,p)>.25;){const dt=yield;t+=dt;k.go(dog,p,2.4,dt,.15)}dog.goal=null;
      while(lurking()&&gap(c,table)<8){
        // Away from him: there is a noise. Nothing there. Then she thinks better of it.
        Object.assign(G,{mode:'away',t:0,len:1.5+1.3*random()-.12*min(4,sneaks)});const back=atan2(dog.x-c.x,dog.z-c.z)+(random()-.5)*.8;
        for(;G.t<G.len;){const dt=yield;G.t+=dt;k.rest(dog,dt);dog.heading+=turn(dog.heading,back)*ease(dt,7);dog.dip=.45*hold(G.t,.35,G.len-.15,.2)*(.8+.2*sin(G.t*14))}
        dog.dip=0;Object.assign(G,{mode:'turn',t:0});emit('turn',{x:dog.x,z:dog.z});
        for(;G.t<.5;){const dt=yield;G.t+=dt;k.rest(dog,dt)}
        Object.assign(G,{mode:'look',t:0,len:1.2+.9*random()});
        for(;G.t<G.len;){
          const dt=yield;G.t+=dt;k.rest(dog,dt);k.face(dog,c,dt,11);dog.sit=(dog.sit||0)+(.8-(dog.sit||0))*ease(dt,9);
          if(G.t>.3&&c.pace>.4&&gap(c,dog)<5.2&&lurking()){
            // «Гав!» — Who, me? I am only washing myself.
            G.mode='seen';spotted++;show('dog','guard');emit('woof',{x:dog.x,z:dog.z});emit('spotted',{x:c.x,z:c.z,n:spotted});keep('cat',lasts.wash);show('cat','wash');
            yield* k.wait(2,(u,dt)=>{k.rest(dog,dt);k.face(dog,c,dt,9)});break
          }
        }
        dog.sit=0
      }
    }finally{T.guard=null;dog.sit=dog.dip=0}
  };
  // It goes off the plate all by itself.
  function lift(h,k=1,say=true){T.left=max(0,T.left-k);refill=0;if(say)tell(2,ids.indexOf(h),T.left)}
  // Cut off in the middle, his face goes with it: these three films live only as long as their scene.
  const wipe=()=>{for(const h of ['cat','red'])if(shows[h]&&/^(boo|wash|thief)$/.test(shows[h].name)&&mine(h))hush_(h)};
  const scene=f=>Object.assign(function*(k){staged=true;try{yield* f(k)}finally{staged=false;wipe()}},{tom:true});
  function put(a,q,y=floorY,heading){Object.assign(a,{x:q.x,z:q.z,y,floor:y,v:0,air:false,windup:0,impact:0,pace:0,speed:0,goal:null,way:[]});if(heading!==undefined)a.heading=heading}
  function* steal(k,h='cat'){
    const a=body(h);vanish(h,1.1);lift(h);emit('float',{x:table.x,z:table.z,left:T.left});
    if(firm('dog')&&gap(dog,table)<4)show('dog','puzzled');
    yield* k.wait(.75,(u,dt)=>k.rest(a,dt));
    const up=standing(),q=up?wall:[1.2,-1.2].map(s=>({x:table.x+s,z:table.z+.9})).find(q=>free(q.x,q.z))||a,l=walk.lens,to=l?atan2(l.x-q.x,l.z-q.z):0;
    put(a,q,up?crown:floorY,to);T.snack={h,by:'',t:0,n:1,time:1.7};tell(10,ids.indexOf(h),0);emit('puff',{x:q.x,z:q.z,y:up?crown:0,who:h});show(h,'thief');if(h===me())look_(a,dog,2.4,a);
    yield* k.wait(1.6,(u,dt)=>k.rest(a,dt));emit('gulp',{x:a.x,z:a.z,left:0});
    yield* k.wait(.8,(u,dt)=>k.rest(a,dt));
    if(h===me()){sneaks++;emit('medal',{id:'cats-shadow'})}
    if(up&&a.y>.5&&seat(h).leap){const w=to,land=[0,.7,-.7,1.6,-1.6].map(d=>({x:wall.x+sin(w+d)*1.05,z:wall.z+cos(w+d)*1.05,y:floorY})).find(q=>free(q.x,q.z))||{x:a.x,z:a.z+.9,y:floorY};seat(h).leap(land,.5,.5);show(h,'spin');while(seat(h).arc)yield}
  }
  // ---- «Бу!» The ninja stands behind her all of a sudden, the hooligan pulls her tail and runs.
  const behind=(a,r)=>{for(const w of [PI,2.6,-2.6,2.1,-2.1,1.5,-1.5]){const q={x:a.x+sin(a.heading+w)*r,z:a.z+cos(a.heading+w)*r};if(free(q.x,q.z)&&nav.clear(a,q))return q}return null};
  function* boo(k,h,who){
    const a=body(h),b=body(who),q=behind(b,.72);if(!q)return;cooled=T.time+9;
    if(h==='cat'){
      vanish(h,.95);yield* k.wait(.8,(u,dt)=>k.rest(a,dt));const p=behind(b,.72)||q;put(a,p,floorY,atan2(b.x-p.x,b.z-p.z));if(h===me()||who===me())look_(b,a,3.6);
      yield* k.wait(.18,(u,dt)=>k.rest(a,dt));show(h,'boo');emit('boo',{x:a.x,z:a.z,who:h});tell(1,ids.indexOf(h),ids.indexOf(who));startle(who);
      yield* k.wait(1.15,(u,dt)=>{k.rest(a,dt);if(mine(who)&&u>.4)k.face(b,a,dt,9)});
      show(h,'wash');if(firm(who))show(who,'puzzled');
      // As long as he washes himself the scene goes on, or he would sit there and slide along; a push on the stick ends both.
      k.lock(false,who==='dog'&&mine(dog),6,true,true);yield* k.wait(lasts.wash,(u,dt)=>k.rest(a,dt))
    }else{
      for(let t=0;t<3&&gap(a,b)>.8;){const dt=yield;t+=dt;const p=behind(b,.7)||q;k.go(a,p,3,dt,.12)}a.goal=null;if(gap(a,b)>1.2)return;
      yield* k.look(a,b,.08);show(h,'tug');emit('tug',{x:a.x,z:a.z,who:h});tell(1,ids.indexOf(h),ids.indexOf(who));yield* k.wait(.3,(u,dt)=>k.rest(a,dt));startle(who);start(h,0,h!==me())
    }
  }
  // ---- One word from him. Ryzhik: everybody hops. Winter: one friend comes to him, on tiptoe.
  function called(h){
    if(!there(h))return;const a=body(h);
    if(h==='red'){
      if(T.time<jumpy)return;jumpy=T.time+5;emit('shout',{x:a.x,z:a.z});
      for(const q of ['girl','dog','cat'])if(there(q)&&gap(body(q),a)<8&&!(T.run&&q==='dog'))startle(q,q!==me()||!walk.busy())
      return
    }
    if(T.time<hush)return;hush=T.time+3;
    const f=['girl','dog','red'].filter(q=>there(q)&&loose(q)&&gap(body(q),a)<14).sort((p,q)=>gap(body(p),a)-gap(body(q),a))[0];if(!f)return;
    emit('mrr',{x:a.x,z:a.z,to:f,own:h===me(),you:f===me()&&f!==h});const b=body(f);
    if(played(f)||!walk.alone||!walk.alone(b)||!walk.aide||f==='red'||T.guard||T.run||walk.due&&walk.due(b))return;
    if(walk.aide.busy(f))walk.aide.stop();
    walk.aide.start(function*(k){for(let t=0;t<7&&gap(a,b)>.85;){const dt=yield;t+=dt;const d=gap(a,b)||1;k.go(b,{x:a.x+(b.x-a.x)/d*.72,z:a.z+(b.z-a.z)/d*.72},1.9,dt,.12)}b.goal=null;yield* k.look(b,a,.15);if(gap(a,b)<1.3)emit('heart',{x:b.x,z:b.z});yield* k.wait(1.6,(u,dt)=>{k.rest(b,dt);if(b===dog)dog.sit=hold(u,0,1,.2);else girl.crouch=.7*hold(u,0,1,.2)});dog.sit=0;girl.crouch=0},f,{far:14,loose:true,name:'cats'})
  }

  // ---- The lens: from the side, both of them in it.
  function look_(a,b,seconds,only){
    const mid=only?a:{x:(a.x+b.x)/2,z:(a.z+b.z)/2},axis=only?a.heading+PI/2:atan2(b.x-a.x,b.z-a.z),l=walk.lens,now=l?atan2(l.x-mid.x,l.z-mid.z):0,far=only?2.7:2.5;let best=-9,yaw=0;
    for(let i=0;i<16;i++){const h=now+i*PI/8,x=sin(h),z=cos(h);let s=nav.cameraSpace(mid,x,z,far+.4,1.1)-.9*abs(cos(h-axis))-.22*abs(turn(now,h));
      for(const c of nav.rounds){const q=(c.x-mid.x)*x+(c.z-mid.z)*z;if(q>.2&&q<far+.3&&abs((c.x-mid.x)*z-(c.z-mid.z)*x)<c.r+.3)s-=1.5}
      for(const g of ids){const c=there(g)&&body(g);if(!c||c===a||c===b)continue;const q=(c.x-mid.x)*x+(c.z-mid.z)*z;if(q>-.2&&q<far+.7&&abs((c.x-mid.x)*z-(c.z-mid.z)*x)<.62)s-=g==='girl'?1.6:.9}
      if(s>best+.01){best=s;yaw=turn(0,-h)}}
    shot={id:'cats'+(++shots),x:mid.x,z:mid.z,yaw,far,y:only&&a.y>.5?a.y+.3:.34,high:only&&a.y>.5?1.5:1,free:false};shotLeft=seconds
  }

  // ---- What the button says. The same words for both of them.
  const porch=home.side==='x'?{x:home.x+.75,z:home.z}:{x:home.x,z:home.z-.75};
  function offers(){
    if(walk.who!=='cat')return none;const h=me(),a=body(h),r=T.run,out=[];
    if(!there(h)||!mine(h)||walk.over)return none;
    if(r&&r.h===h)return none;
    // In the air next to a wall there is one more jump for a ninja.
    if(h==='cat'&&a.air&&!seat(h).arc&&loose(h)&&kicks<2&&brick(a,.8))return [{id:'cats-wall',label:'Прыг!',icon:'cats-wall',at:a,range:9,bias:-40,hop:2,soon:true,tap:kick}];
    if(!firm(h))return none;
    // The door is the door: there the button takes one home, as with the children in kids.js.
    if(gap(a,porch)<2.7)return none;
    if(T.left&&!r&&gap(a,table)<1.75)out.push({id:'cats-grab',label:'Хвать!',icon:'cats-sausage',at:table,range:1.9,bias:-7,hop:2,soon:true,scene:scene(function*(k){
      k.lock(false,false,0,false,true);
      const d=gap(a,table);
      // To the nearest side of the table where nobody stands, or he treads on the spot behind Lili's back.
      if(d>.8){const w=atan2(a.x-table.x,a.z-table.z),at=u=>({x:table.x+sin(w+u)*.62,z:table.z+cos(w+u)*.62}),q=[0,.6,-.6,1.2,-1.2,1.9,-1.9].map(at).find(q=>ids.every(i=>i===h||!there(i)||gap(q,body(i))>.55))||at(0);yield* k.bring(a,q,2.8,.12,1.4)}yield* k.look(a,table,.08);
      if(!T.left||T.run)return;if(h==='cat')yield* steal(k);else{show(h,'tug');yield* k.wait(.28,(u,dt)=>k.rest(a,dt));start(h,T.left)}
    })});
    // Right next to her he rather climbs on her back, see winter-play.js.
    // The first time it stands before the other jokes, but not for ever: whoever has seen it and does not want it has the rest back.
    if(T.time>cooled&&!r&&!T.guard&&firm('dog')&&!dog.carry&&!walk.treasure&&gap(a,dog)<4.4){if(!T.offered)T.offered=T.time;out.push({id:'cats-boo',label:'Бу!',icon:'cats-boo',at:dog,range:4.4,bias:gap(a,dog)<1.4?3.6:(booed?0:T.time-T.offered>10?1.9:.2)+(h==='cat'?-.3:1.1),scene:scene(function*(k){k.lock(false,h==='cat'&&mine('dog'),6,false,true);booed++;yield* boo(k,h,'dog')})});}
    if(h==='cat'&&walled<4&&brick(a,1))out.push({id:'cats-wall',label:'Прыг!',icon:'cats-wall',at:a,range:9,bias:3.4,soon:true,tap(){walled++;prepareJump(a,true)}});
    if(h==='cat'&&standing()&&gap(a,wall)<1.7)out.push({id:'cats-top',label:'Прыг!',icon:'cats-wall',at:wall,range:1.8,bias:-3,soon:true,tap:perch});
    if(h==='red'&&standing()&&T.time>flopped&&a.pace>1.5){const d=gap(a,wall),to=abs(turn(a.heading,atan2(wall.x-a.x,wall.z-a.z)));if(d<4.5&&d>.7&&to<.8)out.push({id:'cats-flop',label:'Прыг!',icon:'cats-flop',at:wall,range:4.6,bias:-9,hop:2,soon:true,tap:()=>flop(h)})}
    if(h==='red'&&T.time>flopped&&a.pace>1.5&&bigOne()){const d=gap(a,man),to=abs(turn(a.heading,atan2(man.x-a.x,man.z-a.z)));if(d<3.3&&d>.9&&to<.7)out.push({id:'cats-flop',label:'Прыг!',icon:'cats-flop',at:man,range:3.5,bias:-9,hop:2,soon:true,tap(){if(flop(h)){T.flop.head=atan2(man.x-a.x,man.z-a.z);T.flop.v=max(T.flop.v,1.9*d)}}})}
    return out
  }
  // On the run there is only one thing to press.
  const running=()=>!!T.run&&T.run.h===me()&&walk.who==='cat'&&!staged,busy=()=>running()||!!T.snack&&!!T.snack.by&&(T.snack.h===me()||T.snack.by===me());
  function prompt(){
    if(!running())return null;const h=me(),a=body(h);
    return T.time>flopped&&!T.flop?{id:'cats-flop',label:'Прыг!',icon:'cats-flop',at:a,hop:1,tap(){if(!flop(h))prepareJump(a,true)}}:{id:'cats-run',label:'Удирай!',icon:T.run.had?'cats-thief':'cats-flop',at:a,hop:0,tap(){}}
  }
  // A finger on the ground: that way!
  const tap=q=>{if(!busy())return false;if(q&&running())walk.send({x:q.x,z:q.z});return true};
  function jump(){
    if(walk.who!=='cat')return false;const h=me();if(!there(h)||!mine(h)||!loose(h)||held.has(body(h)))return !!T.flop;
    if(h==='red')return flop(h);
    return body(h).air?kick():perch()
  }
  function wish(){
    const h=me(),r=T.run;
    if(r){const c=body(r.h);if(r.h===h)return {id:'cats-run',icon:r.had?'cats-sausage':'cats-flop',at:c,rank:0,say:r.had?'Удирай! Съешь все сосиски!':'Удирай!'};
      if((h==='dog'||h==='girl')&&gap(walk.lead(),c)<22)return {id:'cats-catch',icon:r.had?'cats-thief':'cats-boo',at:c,rank:0,say:r.had?'Он стащил сосиски! Лови!':'Лови его!'}}
    if(walk.who!=='cat'||!there(h))return null;
    // Only to a cat who is really at it: whoever strolls about the yard is not told «Замри!» every five seconds.
    if(T.guard&&h==='cat'&&gap(walk.lead(),table)<4.5)return /^(look|turn|seen)$/.test(T.guard.mode)?{id:'cats-still',icon:'cats-shadow',at:table,rank:0,say:'Замри! Лили смотрит!'}:{id:'cats-sneak',icon:'cats-sausage',at:table,rank:0,say:'Крадись, пока она не смотрит!'};
    return T.left&&T.time>cooled?{id:'cats-plate',icon:'cats-sausage',at:table,rank:2,say:h==='cat'?'Там сосиски! Крадись!':'Там сосиски! Хватай и беги!'}:null
  }
  const near_=()=>{const l=walk.lead(),d=gap(l,table)||1;for(const s of [1.5,1.2,2]){const q={x:table.x+(l.x-table.x)/d*s,z:table.z+(l.z-table.z)/d*s};if(free(q.x,q.z))return q}return {x:table.x,z:table.z+1.5}};
  // A finger on the plate: he goes there, and the button is there as well.
  const plate={x:table.x,y:table.h+.05,z:table.z,r:.5,tap(){const q=near_();walk.send(q)}},touch=[plate];
  function menu(){
    const c={id:'cats',title:'Сосиски!',icon:'cats-sausage',who:'cat'},far=me()==='cat'?3.8:1.5;
    if(walk.who!=='cat'||!there(me()))c.off='cat';else if(!T.left||T.run)c.off='Их уже съели! Подожди.';else{const q=near_(),l=walk.lead(),d=gap(l,table)||1,p={x:table.x+(l.x-table.x)/d*far,z:table.z+(l.z-table.z)/d*far};c.at=d<far?{x:l.x,z:l.z}:free(p.x,p.z)?p:q;c.then=()=>{}}
    return [c]
  }

  // ---- He is free, and he has ideas of his own.
  function ideas(dt){
    if((idea-=dt)>0)return;idea=5;const h=skin();if(walk.who==='cat'||!walk.aide||!walk.alone||!firm(h)||!walk.alone(body(h))||walk.due&&walk.due(body(h))||T.run||T.guard||walk.aide.busy()||!quietly()||walk.games&&walk.games.busy())return;
    const l=walk.lead(),a=body(h);if(gap(l,a)>7)return;const who=walk.who==='girl'?random()<.55?'girl':'dog':'dog';
    if(!firm(who)||walk.treasure||walk.bag||walk.mess||dog.carry)return;
    const plate=T.left&&gap(l,table)<8.5;if(T.time<cooled&&!plate)return;
    const go=function*(k){try{yield* idly(k)}finally{wipe()}},idly=function*(k){
      if(plate){for(let t=0;t<7&&gap(a,table)>.75;){const dt=yield;t+=dt;const d=gap(a,table)||1;k.go(a,{x:table.x+(a.x-table.x)/d*.66,z:table.z+(a.z-table.z)/d*.66},h==='cat'?1.5:2.5,dt,.12)}a.goal=null;if(gap(a,table)>1||!T.left||T.run)return;yield* k.look(a,table,.1);if(h==='cat'){yield* steal(k,h);return}start(h,T.left,true)}
      else yield* boo(k,h,who);
      const o={};while(T.run&&T.run.h===h){const dt=yield;if(held.has(a)||T.flop)k.rest(a,dt);else flee(k,a,dt,o)}
      a.goal=null;for(let t=0;t<1.6&&(shows[h]&&shows[h].name);){const dt=yield;t+=dt;k.rest(a,dt)}
    };
    if(walk.aide.start(go,'cat',{far:9,loose:true,name:'cats'}))idea=34+22*random()
  }

  function tick(dt){
    T.time+=dt;
    held.forEach((t,a)=>{if((t-=dt)<=0)held.delete(a);else held.set(a,t)});
    if(T.kick){const a=body('cat'),q=T.kick;q.t+=dt;if(q.t>.5||!there('cat')||!mine('cat')||!a.air&&q.t>.1)T.kick=null;else a.floor=nav.move(a,q.x*2.1*dt,q.z*2.1*dt,a.radius)}
    if(kicks&&there('cat')&&!body('cat').air&&!T.kick){if(kicks>1)emit('ninja',{x:body('cat').x,z:body('cat').z,own:me()==='cat'});kicks=0}
    slide(dt);if(T.hit&&(T.hit.t+=dt)>lying+7*hops+.4)T.hit=null;
    // The one who stood on it comes down on his paws.
    if(T.hit&&T.hit.t<.1&&there('cat')&&mine('cat')&&body('cat').y>.6&&gap(body('cat'),wall)<.4&&!seat('cat').arc){const a=body('cat');a.floor=floorY;a.air=true}
    // Nobody walks through the table.
    for(const h of ids){const a=there(h)&&body(h);if(!a||!mine(h)||a.y>.3||a.air)continue;const x=a.x-table.x,z=a.z-table.z,d=hypot(x,z)||1e-3,k=min(table.r+.13-d,3*dt);if(k>0)a.floor=nav.move(a,x/d*k,z/d*k,a.radius)}
    bowling();chase(dt);meet(dt);manner(dt);
    if(!T.left&&!T.run||T.left<most){if((refill+=T.run?0:dt)>(T.left?40:24)){refill=0;T.left=most;emit('refill',{x:table.x,z:table.z})}}
    // Lili and the thief. Whoever leads her on this screen lets her run.
    if((T.run||me()==='cat')&&walk.aide&&walk.alone&&walk.alone(dog)&&firm('dog')&&!walk.over&&!walk.treasure&&!(walk.due&&walk.due(dog))){
      const r=T.run,chased=r&&r.t<1.5&&r.t>.05&&!r.dogs&&!r.bot;
      if(chased){r.dogs=true;if(walk.aide.busy())walk.aide.stop();walk.aide.start(hound,'dog',{far:20,loose:true,name:'cats'})}
      else if(!T.guard&&lurking()&&!walk.busy()&&T.time>cooled&&gap(body('cat'),table)<5.4&&gap(dog,table)<11&&!(rounds&&rounds.only())&&(!walk.aide.busy()||walk.aide.name!=='cats')){if(walk.aide.busy())walk.aide.stop();walk.aide.start(watch,'dog',{far:20,loose:true,name:'cats'})}
    }
    // The lens stays behind the thief, see `roams` in walk.js.
    if(running())walk.roams=roams=true;else if(roams)walk.roams=roams=false;
    ideas(dt);act(dt);haunt(dt);for(const h of ['cat','red'])gait(h,dt);feared();
    if(shotLeft>0&&(shotLeft-=dt)<=0)shot=null
  }
  function release(){
    staged=false;if(roams)walk.roams=roams=false;held.clear();shot=null;pull=T.snack=T.kick=null;if(T.flop){const a=body(T.flop.h);flat(a);a.flop=0}
    if(T.run&&mine(T.run.h)&&(T.run.h===me()||T.run.bot))finish(0);
    for(const h in shows)hush_(h);for(const h in still)still[h].gone=still[h].t=0;
    const a=there('cat')&&body('cat');if(a&&mine('cat')&&a.y>.6&&gap(a,wall)<.4&&!seat('cat').arc){const q=[0,1.5,-1.5,3].map(w=>({x:wall.x+sin(w)*.8,z:wall.z+cos(w)*.8})).find(q=>free(q.x,q.z));if(q)put(a,q)}
  }
  // Something has gone wrong up there, and he sits on the ground with stars before his eyes.
  const thud=h=>{const a=body(h);if(!a)return;keep(h,1.3);show(h,'bonk');emit('bonk',{x:a.x,z:a.z})};
  return {T,thud,busy,prompt,tap,offers,jump,wish,menu,things:()=>walk.who==='cat'&&!T.run&&gap(walk.lead(),table)<14?touch:none,tick,release,called,flop,topple,top,start,hurry(){idea=0;cooled=0},
    // While a scene of mine leads a friend she is not mine twice.
    has:a=>held.has(a)&&!(walk.aide&&walk.aide.name==='cats'&&walk.aide.busy(a===girl?'girl':a===dog?'dog':'cat'))||!!T.flop&&body(T.flop.h)===a,
    view:()=>shot,nameless:a=>a===body('cat')&&T.ghost.cat>.5,
    lumps:()=>standing()&&!T.run?lumps:lumps.slice(0,1),
    keepsOff:a=>!!T.snack&&!!T.snack.by&&(a===body(T.snack.h)||a===body(T.snack.by)),
    hear(h,op,...v){
      if(!v.length||!v.every(Number.isFinite))return;const who=ids[v[0]];
      if(op===6){if(v.length>3)topple({x:v[0],z:v[1],h:v[2],v:clamp(v[3],0,8)},false);return}
      if(!who)return;
      if(op===7){const n=films[v[1]];if(n&&there(who)&&!(shows[who]&&shows[who].name===n&&shows[who].t<.2)){show(who,n,false);if(n==='fright'&&mine(who))startle(who)}return}
      if(!small(who))return;
      if(op===1){const b=ids[v[1]];if(!b||!there(b))return;const a=body(who);emit(who==='cat'?'boo':'tug',{x:a.x,z:a.z,who,you:b===me()});if(who==='cat')show(who,'boo',false);startle(b)}
      else if(op===2){const left=clamp(floor(v[1]),0,most);if(who==='red')start(who,left,false,false);else{lift(who,0,false);T.left=left;emit('float',{x:table.x,z:table.z,left})}}
      else if(op===3){const left=clamp(floor(v[1]),0,most);if(!T.run||T.run.h!==who)start(who,left,false,false);if(left<T.run.left){const a=body(who);emit('gulp',{x:a.x,z:a.z,left})}T.run.left=left;T.run.had=max(T.run.had,left);T.run.tease=!T.run.had;T.run.quiet=0}
      else if(op===4){const by=ids[v[1]];if(!by)return;if(!T.run)start(who,clamp(floor(v[2]||0),0,most),false,false);T.run.left=clamp(floor(v[2]||0),0,most);caught(by,false)}
      else if(op===5){if(T.run&&T.run.h===who)finish(v[1],false)}
      else if(op===8)vanish(who,clamp(v[1],0,3),false);
      else if(op===9){const a=body(who);emit('kick',{x:a.x,y:a.y,z:a.z,n:v[1]})}
      else if(op===10)T.snack={h:who,by:'',t:0,n:1,time:1.7}
    }}
}
// The table stands in the way of everybody. Every way leads round the little wall too, but it is there to be run into.
const lumps=[{x:table.x,z:table.z,r:table.r}].concat(pieces.slice(0,3).map(p=>({x:p.x,z:p.z,r:.16})));
