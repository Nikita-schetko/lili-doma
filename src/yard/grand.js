import {sideOf,front} from './layout.js';
import {clamp,turn} from '../navigation.js';
import {plain} from './antics.js';
import {auto,floor,heroes,seats,calm,post,rough,spot,gap,toward,ease,smooth,go,bump,hold,mix} from './grand-kit.js';
import {hugAct} from './grand-hug.js';
import {candyAct} from './grand-candy.js';
import {glassesAct} from './grand-glasses.js';
import {fortAct} from './grand-fort.js';
import {bonnetAct} from './grand-bonnet.js';

// «Бабушка и дедушка приехали!» Their blue-grey car stands on the parking and they live in it: he
// naps on her shoulder, she reads. Somebody comes, she nudges him, both wave and the car says
// «би-би-бип!». Then the door opens. No model and no page in here, Node plays it; what one sees
// and hears is in grand-parts.js, the two models are in grand-cast.js.
//
// ---- How to write an act
// Whatever one can do with the two is an act in a file of its own, `grand-NAME.js`, see grand-hug.js:
//   export function nameAct(g){return {id,offers,begin,tick,...}}      `g` is everything you may use
// and one line at the END of `acts` below: the place goes over the network. What it shows in things
// goes into `props` of grand-parts.js under the same name, its pictures into icons-grand.js, its
// sounds into grand-sounds.js. One act at a time. An act is cut into stages, small films with a clock
// of their own. The one whose hero has begun it (`g.mine()`) says g.next(stage,…numbers), and every
// screen, his own as well, plays that stage from the same message. So `tick` only draws the picture of
// the moment `run.t` of stage `run.stage` out of the numbers `run.v`; it never asks random() and
// never decides, unless g.mine(). A newcomer gets the same message with the clock already running.
//   id            the name in the list
//   offers(h)     buttons for hero h ('girl','dog','cat','red') while nothing goes on: [{label,icon,…}].
//                 Optional: id, when the girl and Lili do two different things: tests/yard-roles.mjs wants a
//                 name for each; face, v (up to 4 numbers for the first stage), at (a fixed object {x,z}),
//                 range 4.4, bias −3.2 (−3.2 is «new, press me», 1 is «again»), hop 1…3. The core does the rest
//   joins(h,run)  while it goes on: may this live hero take part? {label,icon,range?} or null
//   wish(h)       for the bubble: {icon,rank,say} or null, see games.js for the ranks
//   begin(run)    it starts, on every screen. run={who,cast,stage,t,v,age}: `who` has begun it, g.in(h) is in it
//   staged(run)   a new stage: its numbers are in run.v, run.t is 0 or, after a late message, more
//   joined(h,run) somebody has come to it, see joins
//   most          seconds after which it is taken for forgotten, 60
//   tick(dt,run)  every small step on every screen, see above. The two are put to rest before each step:
//                 what you want of them you say again every time. The end is g.end(), said by g.mine()
//   move(h,dt,k)  every step on the one screen that leads hero h: walk his BODY there. `k` are the steps
//                 of walk.js: k.go(body,{x,z},speed,dt,near), k.rest(body,dt), k.face(body,{x,z},dt).
//                 Without it he stands still. His face and hands belong into tick(), all screens see them
//   prompt(run)   the yellow button in the middle of it: {id,label,icon,at,tap(){…},hop?} or null
//   view(run,aspect) a lens as in games.js, for those who take part, or null. The id is the cut
//   things(run)   what a finger may touch in the middle of it, near the lens as well: [{x,y,z,r?,tap()}], r in
//                 pixels, 56: a fist, a corner of the blanket. Only for those who take part
//   choice(run)   two pictures instead of the one button: [[label,icon],[label,icon]] or null. The answer
//   pick(i,run)   comes here, 0 or 1. The first picture is the yellow button, prompt() is not asked meanwhile
//   tap(q,run)    a finger on none of the `things`: q {x,z} is the place on the ground, null for the sky. true: yours
//   bye(aspect)   a lens of your own for the good-bye, when the two sit in the car
//   poke()        a finger anywhere else, or the arrow: answer at once with a little something
//   talk(h,…n)    g.tell(…n) on another screen, at most 6 numbers. Not played on your own. g.next(), g.end() and
//                 g.share() in here reach everybody one step later, g.tell() in here nobody: no echo
//   placed(v)     g.share(…n) was said, on every screen, your own as well: v is g.shared
//   stop(run,done) it is over or was broken off, at any moment: nothing of it may be left. Always called
//   life(dt,where) while no act goes on: true, and you play the two instead of the calm life in here
//   pause()       another act begins: put back what your life() has set and the core does not know
//   along(dt)     every step while ANOTHER act goes on, after its tick(): what you have put up in the yard lives on
//   lies()        round things on the ground to walk round: [{x,z,r}]. `hard`: nobody gets into it with the stick either;
//                 with `ahead` and `side`, half its length towards the path and along the row of cars, it is a box
//   watch(aspect) a lens for whoever only stands there and looks on while life() plays, as in view(), or null. From the end of
//                 a scene, or after three quiet seconds near them, until one goes away. `free`: it only leans over
//   signs()       what a finger may touch meanwhile: [{x,y,z,r?,n?}], n is the number of the button in offers(), else the first
//   of()          'gran' or 'gramps': a finger on that one asks for this act first. Two say so: the later one in `acts` counts
// Acts of the same bias take turns by themselves, the one just played goes to the end of the row.
// The strong things to know: the stick calls a scene off after .3 s, a portrait at once, a friend may
// leave, a message may come late or twice. All of that ends in stop(), and the two walk home by themselves.
//
// ---- What `g` can do
//   g.gran, g.gramps        {x,z,heading,p}: `p` are the numbers of the contract of the people, write in every
//                           step into p.look (radians, + is left), p.nod, p.bend, p.crouch, p.laugh, p.nap, p.chew,
//                           p.point, p.eyes (0 shut, 1, 2 wide), p.glasses (0 off, 1, 2 on the forehead, 3 askew),
//                           p.wave (+ the left hand, − the right one), p.lean (+ towards the other of the two),
//                           p.grip.l and .r (1 a fist), p.hat, p.coat, p.sit with p.seat, the height of a chair (0: of the car).
//                           Any other number is handed on to the model as well, put it back to 0 in stop(). p.flip 1: a book held upside down.
//                           g.gramps.wears are the glasses he has while no act says anything: 1, or 2 and 0 as long as they are lost
//   g.to(who,place,speed)   on their own feet, out of the car first and round it, to spot(s,f,heading):
//                           true when there. Say it in every step. g.sit(who): back onto the seat
//   g.touch(by,limb,to,part,w,x,y,z,n)  a real touch: hand 'l' or 'r' of 'gran'/'gramps', or 'right','left',
//                           'aim' (tongue, nose),'paw','hands' of a hero, goes to a part of anybody: see
//                           `rough` in grand-kit.js for the names. w 0…1 how much, x,y,z metres beside it
//                           (to his left, up, ahead of him), n −1 the right one of two, 1 the left one.
//                           `to` may also be a place in the yard {x,y,z}, then `part` is ''
//   g.found(by,limb)        where that place was in the last picture {x,y,z}, or null: Node has no models.
//                           Only for small corrections: crouch until the tongue can reach the moustache
//   g.hand(who,side,x,y,z,w) the same to a place in their own space
//   g.palm(who,side,x,y,z)  where the palm looks, after g.hand(): a touch turns it to the body by itself
//   g.fun(h)                the face and limbs of a hero for this step, `plain` in antics.js, k is set to 1
//   g.glance(who,point,w)   they look there; g.car: numbers of the contract of the car, kept until you change them
//   g.next, g.end, g.tell, g.mine(), g.in(h), g.live(h), g.body(h), g.emit(what,{x,y,z})  → event() of your props
//   g.mark(n), g.marked(n)  n 0…2, a bit of keep.js for ever, there are no more. g.run, g.time, g.kit, g.nav, g.walk, g.winter, g.random
//   g.stand(body,place,speed,dt)  for move(): a hero runs to spot(s,f,heading) and stands there to the
//                           centimetre, so that hands and tongues arrive
//   g.spring(body,{x,y,z,h},dt)  for move(): a jump up to there, or down. Say it in every step, true: he has landed
//   g.lift(body,y)          for move(): in every step he is y metres up, on the bonnet or a chair. Without it he sinks.
//                           Whoever is still up there when it ends jumps down onto free ground by himself
//   g.car.bonnet(s,f), g.car.roof(s,f)  how high the metal is there, `spot(s,f)` is the place in the yard
//   g.car.screen(u,v,o), g.car.wiper(i) places on the windscreen [s,y,f], see megane.js
//   g.share(…n)             up to 5 numbers of your act that all screens know without a run, whoever comes later as
//                           well: where the glasses lie. g.shared are they, null: nobody has said any yet.
//                           To begin with: if(!g.shared&&g.first())g.share(…), g.first() is true on one screen only
//   g.where                 'car', 'out' or a word of your own from `wheres`: where the two are at rest
export const acts=[['hug',hugAct],['candy',candyAct],['glasses',glassesAct],['fort',fortAct],['bonnet',bonnetAct]];
// New words go to the end, their place goes over the network.
export const wheres=['car','out','fort'];
// Bits in keep.js: the first four are these, then three for each act after the hug, see g.mark().
export const met={girl:0,dog:1,cat:2,red:3};

const {PI,sin,cos,abs,min,max,hypot,atan2}=Math;
// Numbers of the models that calmly() leaves alone, see grandfolk.js: every act looks after its own.
const extra=['wonder','shh','search','slap','talk','hug','swift','flip','slip','fit'];
const none=[],STATE=1,TOOT=2,OVER=-1,JOIN=-2,SHARE=-3;
const near=4.4,first=-3.2;
const limbs={aim:['ax','ay','az'],paw:['px','py','pz'],right:['rx','ry','rz'],left:['lx','ly','lz'],hug:['gx','gy','gz']};

export function grandPlay({walk,nav,season='summer',random=Math.random,keep,emit=()=>{},tell:wire=()=>{},taken=()=>false,acts:list=acts}){
  const winter=season==='winter';
  // While one hears a message of the others the yard is dumb, see `echo` in outing.js: nothing goes back as an
  // echo. An answer is no echo: a friend picks, I am the one who decides, all have to know. It goes out in the next step.
  const answers=[];let hearing=false;
  const tell=(...n)=>{if(hearing)answers.push(n);else wire(...n)},answered=()=>{while(answers.length)wire(...answers.shift())};
  const rest=()=>({speed:0,sit:0,look:0,nod:0,lean:0,bend:0,crouch:0,reach:{l:null,r:null},palm:{l:null,r:null},grip:{l:0,r:0},seat:0,read:0,page:0,point:0,wave:0,laugh:0,nap:0,chew:0,wink:0,eyes:1,glasses:0,hat:1,coat:1});
  // `u`: 0 on the seat, 1 on her own feet, in between she gets out or in. `on`: how much of her sits
  // there. `slide`: how far she moves up to the other one. ox, oy, oz: the root of the model from here,
  // on a seat it is somewhere else, see grand-parts.js.
  const person=(id,seat,wears)=>({id,seat,wears,x:seats[seat].at.x,z:seats[seat].at.z,y:floor,heading:auto.ry,pace:0,fast:1.2,u:0,on:1,slide:0,ox:0,oy:0,oz:0,out:false,way:[],goal:{x:0,z:0,h:0},set:false,p:rest(),arms:{l:[0,0,0],r:[0,0,0]},palms:{l:[0,0,0],r:[0,0,0]},said:{l:-1,r:-1}});
  const gran=person('gran','front',0),gramps=person('gramps','driver',1),both=[gran,gramps];
  const car={x:auto.x,z:auto.z,heading:auto.ry,doorL:0,doorR:0,backL:0,backR:0,trunk:0,windowL:0,windowR:0,lights:0,blink:0,wipers:0,steer:0,bounce:0,lean:0,snow:winter?1:0,
    // Rough until grand-parts.js has asked the model.
    bonnet:(s,f)=>1-.26*(f-1)*(f-1)-.02*s*s,roof:()=>1.45,
    // The windscreen, u from −1 on her side to 1 on his and v from the bonnet up, `o` before the glass; the tip of a wiper.
    screen:(u,v,o=0)=>[u*(.75-.17*v),.98+.38*v+o*.86,1.16-.215*u*u*(1-v)-.89*v+o*.5],wiper:i=>car.screen((i?-.7:-.08)+.5*car.wipers,.08+.7*car.wipers,.02)};
  // The number of a scene begins anywhere: after a reload nobody must take the first one for an old message.
  // It is drawn with the first scene and not here: all games of the yard share one row of random numbers.
  let time=0,beat=0,run=null,last=-1,lastOf='',lastAt=-9,where='car',changed=-9,told=0,lonely=0,mood='nap',moodT=0,away=0,hailed=false,answer=0,blink=0,scene=null,going=null,snore=1.2,called=0,linger=0,closest=null,far=99,own=99,habit=0;
  // `hi`: I am seen for the first time on this walk, see hello(). `way`: how he wakes up. `queue`: I wait for my turn.
  let hi=null,greeted=false,wakes=0,way=0,soon=null,queue=null,cheer=0,bye=0,last1=null,sharing=5,bodies=0,quiet=0,looks=false,leans=false;
  const seen={};

  // ---- Who is who
  const me=()=>walk.me();
  const index=h=>heroes.indexOf(h),bit=h=>1<<index(h);
  const body=h=>walk.crew?walk.crew.body(h):h==='girl'?walk.girl:h==='dog'?walk.dog:h===walk.skin?walk.cat:walk.mate;
  const live=h=>walk.crew?walk.crew.here(h):h===me();
  const cats=h=>h===walk.skin?walk.tom:h==='cat'||h==='red'?walk.mate:null;
  // Out in the yard and on his own feet.
  const here=h=>{
    const b=body(h);if(!b||b.perch||walk.car&&walk.car.out()&&(h==='girl'||h==='dog'))return false;
    if(h==='girl'||h==='dog')return true;const j=cats(h);return !!j&&!!j.out&&!j.on&&!j.den
  };
  const host=()=>!walk.crew||!walk.crew.company()||walk.crew.host()===me();
  // Whose word counts: of the one who has begun it, or, when he has left, of the first of the others.
  const mine=()=>!!run&&(run.who===me()||!live(run.who)&&host());
  // A friend whom nobody plays, led on this very screen, with nothing better to do.
  const led=h=>{const b=body(h);return h!==me()&&!!b&&walk.alone(b)&&here(h)&&!falls[h]&&!taken(b)&&!walk.due(b)&&!(walk.antics&&walk.antics.kept(b))&&!(h==='dog'&&(b.carry||walk.treasure))&&!b.air};
  const free=()=>!falls[me()]&&!(walk.mess||walk.bag||walk.treasure||walk.over)&&!(walk.car&&walk.car.riding())&&!(walk.who==='cat'&&walk.tom&&(walk.tom.on||walk.tom.den))&&here(me());

  // ---- The two on their feet. The way is the same on every screen: from the same place round the
  // car and round each other.
  const others=[{x:0,z:0,r:.15}];
  function plan(b,q){
    const o=b===gran?gramps:gran;let l=null;
    if(o.u===1&&gap(o,q)>.3&&gap(o,b)>.3){others[0].x=o.x;others[0].z=o.z;l=others}
    b.goal.x=q.x;b.goal.z=q.z;b.way=nav.path(b,[q],l);b.way.push({x:q.x,z:q.z});b.set=true
  }
  function stroll(b,q,dt){
    if(!b.set||abs(b.goal.x-q.x)+abs(b.goal.z-q.z)>.03)plan(b,q);
    while(b.way.length&&gap(b,b.way[0])<(b.way.length>1?.17:.012))b.way.shift();
    const p=b.way[0],d0=p?0:gap(b,q);
    // Pushed a little aside by somebody: back again without a word.
    if(d0>.012){const s=min(d0,.35*dt);b.x+=(q.x-b.x)/d0*s;b.z+=(q.z-b.z)/d0*s}
    if(!p){b.pace*=1-ease(dt,12);b.heading+=clamp(turn(b.heading,q.h)*7,-4.5,4.5)*dt;return abs(turn(b.heading,q.h))<.22}
    const d=gap(b,p),final=b.way.length===1,off=turn(b.heading,toward(b,p));
    b.pace+=(min(b.fast,final?.3+d*3:9)-b.pace)*ease(dt,b.pace<.2?5:9);
    // One step to the side is a step to the side: nobody turns his back for that.
    b.heading+=clamp((final&&d<.42?turn(b.heading,q.h):off)*8,-5,5)*dt;
    const s=min(d,b.pace*dt*(d>.42?clamp(.25+cos(off),.15,1):1));b.x+=(p.x-b.x)/d*s;b.z+=(p.z-b.z)/d*s;
    return false
  }
  // Place `u` between the seat and the ground beside the door.
  function between(b){
    const q=seats[b.seat],u=b.u,k=go(u,.16,1);
    b.x=mix(q.at.x,q.step.x,k);b.z=mix(q.at.z,q.step.z,k);b.heading=auto.ry+turn(auto.ry,q.step.h)*go(u,0,.6);b.on=1-go(u,.18,.96);b.pace=0
  }
  function move(b,dt){
    const q=seats[b.seat],door=car[q.door];let open=false;
    if(b.out){
      if(b.u<1){open=true;if(door>.62){b.u=min(1,b.u+dt/1.2);between(b);if(b.u===1){b.set=false;b.on=0}}}
      else{b.there=stroll(b,b.aim,dt);open=gap(b,q.step)<.5&&!b.there}
    }else if(b.u>0){
      open=b.u<1||gap(b,q.step)<1.25;
      if(b.u===1&&!(gap(b,q.step)<.07&&door>.6))stroll(b,q.step,dt);
      else{b.u=max(0,b.u-dt/1.2);between(b);if(!b.u)b.set=false}
    }
    if(b.u===1&&!b.out||b.u<1)b.there=false;
    if(open&&door===0)say('door',b);
    const to=clamp(door+(open?dt/.42:-dt/.5),0,1);if(to===0&&door>0)say('clunk',b);car[q.door]=to;
    b.p.speed=b.pace;b.p.sit=max(b.p.sit,b.u<1?1-go(b.u,.34,.92):0)
  }
  // Both in a narrow place: a hand's breadth between them.
  function apart(){
    if(gran.u<1||gramps.u<1)return;
    const x=gramps.x-gran.x,z=gramps.z-gran.z,d=hypot(x,z)||1,k=min(.02,(.36-d)*.2);if(k<=0)return;
    // Whoever walks makes room for the one who stands.
    const w=gran.pace>.1?gramps.pace>.1?.5:1:gramps.pace>.1?0:.5;
    gran.x-=x/d*k*w;gran.z-=z/d*k*w;gramps.x+=x/d*k*(1-w);gramps.z+=z/d*k*(1-w)
  }
  function put(b,q){b.out=true;b.aim=q;b.u=1;b.on=0;b.x=q.x;b.z=q.z;b.heading=q.h;b.pace=0;b.way.length=0;b.goal.x=q.x;b.goal.z=q.z;b.set=true;b.there=true}
  const to=(b,q,speed=1.2)=>{b.fast=speed;b.aim=q;b.out=true;if(run&&run.snap>0&&!(b.u===1&&gap(b,q)<.6)&&!b.there)put(b,q);return b.u===1&&!!b.there&&gap(b,q)<.1};
  const sit=b=>{b.out=false;b.fast=1.25;return b.u===0};

  // ---- Poses. In every step everybody begins at rest.
  function calmly(b){
    const p=b.p;p.look=p.nod=p.lean=p.bend=p.crouch=p.point=p.wave=p.laugh=p.nap=p.chew=p.wink=p.sit=0;p.read=p.page=p.seat=0;p.reach.l=p.reach.r=p.palm.l=p.palm.r=null;p.grip.l=p.grip.r=0;p.eyes=1;b.slide=b.ahead=0;p.glasses=b.wears;p.hat=p.coat=1
  }
  function hand(b,side,x,y,z,w=1){
    if(!(w>.004))return;
    const a=b.arms[side];if(b.said[side]!==beat){b.said[side]=beat;const s=side==='l'?1:-1;a[0]=s*.2;a[1]=b===gran?.72:.84;a[2]=.07}
    a[0]=mix(a[0],x,w);a[1]=mix(a[1],y,w);a[2]=mix(a[2],z,w);b.p.reach[side]=a
  }
  // Where the palm looks, in their own space.
  function palm(b,side,x,y,z){const a=b.palms[side];a[0]=x;a[1]=y;a[2]=z;b.p.palm[side]=a}
  const glance=(b,q,w=1)=>{b.p.look=mix(b.p.look,clamp(turn(b.heading,toward(b,q)),-1.25,1.25),w)};
  const faces={};for(const h of heroes)faces[h]={f:Object.assign({},plain),used:-1,k:0};
  function fun(h){const q=faces[h];if(q.used!==beat){q.used=beat;Object.assign(q.f,plain);q.f.k=1}return q.f}
  function show(dt){
    for(const h of heroes){
      const q=faces[h],b=body(h),on=q.used===beat;if(!b)continue;
      if(!on&&!q.k)continue;
      q.k+=((on?q.want=q.f.k:0)-q.k)*ease(dt,on?11:9);
      if(!on&&q.k<.03){q.k=0;if(b.fun===q.f)b.fun=null;continue}
      q.f.k=q.k;b.fun=q.f
    }
  }
  // Whoever is no longer in a scene has his own face back at once: the models themselves melt it away.
  function drop(only){for(const h of heroes){if(only&&h!==only)continue;const q=faces[h],b=body(h);q.k=0;q.used=-1;if(b&&b.fun===q.f)b.fun=null}}

  // ---- Touches. A hand goes to a place on somebody's model: grand-parts.js measures it in every
  // picture and leaves it in `at`. As long as nobody has, a rough guess has to do.
  const contacts=[],slots={};
  function touch(by,limb,who,part,w=1,x=0,y=0,z=0,n=1){
    if(!(w>.004))return;
    const key=by+'.'+limb;let c=slots[key];
    if(!c){c=slots[key]={by,limb,who:'',part:'',n:0,w:0,x:0,y:0,z:0,beat:-1,seen:false,last:null,at:{x:0,y:0,z:0}};contacts.push(c)}
    // Measured is what the last picture has shown. In one step a hand may be sent twice, the last word counts.
    if(c.beat!==beat){c.last=c.seen&&c.beat===beat-1?c.who:null;c.lastPart=c.part;c.lastN=c.n}
    c.seen=c.last!==null&&c.last===who&&c.lastPart===part&&c.lastN===n;
    c.who=who;c.part=part;c.n=n;c.w=w;c.x=x;c.y=y;c.z=z;c.beat=beat
  }
  // A palm lies on the thing: from above on a head and a shoulder, else towards the middle of the body, so
  // that it lies flat on the girl's back. Round a shoulder it is bent, the fingers hang down. Only the chin of an
  // animal is held from below.
  const above={crown:1,shoulder:.6,nape:1,knee:1,hand:1};
  function flat(a,c,b){
    const s=sin(b.heading),o=cos(b.heading),long=b!==gran&&b!==gramps&&c.who!=='girl';
    // From the outside to the middle, told by the place itself; for a thing the way from the shoulder.
    let nx=c.at.x+o*c.x+s*c.z-b.x,nz=c.at.z-s*c.x+o*c.z-b.z;if(b===yard){nx=a.x-c.at.x;nz=a.z-c.at.z}
    const n=hypot(nx,nz)||1,u=above[c.part]||(long?c.part==='back'?1:c.part==='neck'?-1:0:0),k=u===.6?.8:u?.35:1,v=cos(a.heading),w=sin(a.heading);nx*=-k/n;nz*=-k/n;
    palm(a,c.limb,nx*v-nz*w,-u,nx*w+nz*v)
  }
  const found=(by,limb)=>{const c=slots[by+'.'+limb];return c&&c.seen?c.at:null};
  const yard={x:0,y:0,z:0,heading:0},owner=h=>typeof h!=='string'?yard:h==='gran'?gran:h==='gramps'?gramps:body(h);
  function guess(c,b){
    if(b===yard){c.at.x=c.who.x;c.at.y=c.who.y;c.at.z=c.who.z;return}
    const q=(rough[c.who]||rough.cat)[c.part]||rough.gran.chest,x=q[0]*(c.n<0?-1:1),s=sin(b.heading),o=cos(b.heading);
    c.at.x=b.x+o*x+s*q[2];c.at.y=(b.y||0)+q[1];c.at.z=b.z-s*x+o*q[2]
  }
  function reach(){
    for(const c of contacts){
      if(c.beat!==beat)continue;
      const b=owner(c.who),a=owner(c.by);if(!a||!b){c.seen=false;continue}
      if(!c.seen||b===yard)guess(c,b);
      const s=sin(b.heading),o=cos(b.heading),dx=c.at.x+o*c.x+s*c.z-a.x-(a.ox||0),dy=c.at.y+c.y-(a.y||0)-(a.oy||0),dz=c.at.z-s*c.x+o*c.z-a.z-(a.oz||0),u=sin(a.heading),v=cos(a.heading),x=dx*v-dz*u,z=dx*u+dz*v;
      // Whoever has walked out of reach is let go: no arm grows after him.
      const w=c.w*(1-go(hypot(x,z),1.25,1.75));if(w<.004)continue;
      if(a===gran||a===gramps){hand(a,c.limb,x,dy,z,w);if(w>.3)flat(a,c,b);continue}
      // On a slope (see `tilt` in yard-stage.js) up is not up for his paws.
      const f=fun(c.by),e=a.tilt||0,up1=e?dy*cos(e)+z*sin(e):dy,to=e?z*cos(e)-dy*sin(e):z;
      if(c.limb==='hands'){f.hands=w;f.hh=up1;f.hd=max(.12,to);continue}
      const k=limbs[c.limb];if(!k)continue;f[c.limb]=w;f[k[0]]=x;f[k[1]]=up1;f[k[2]]=to
    }
  }

  // ---- Acts. `run` is the one that goes on.
  const say=(what,b,more)=>emit(what,Object.assign({x:b.x,y:b.y||0,z:b.z},more));
  // The body of a hero to a place {x,z,h} to the centimetre, and turned as he shall stand: walk.js runs
  // there, but the last steps are for touching. True when he is there. Only for move() of an act.
  function stand(b,q,speed,dt){
    if(walk.away(b))return gap(b,q)<.3;
    const d=gap(b,q);
    if(d>.34){walk.kit.go(b,q,speed,dt,.2);return false}
    b.goal=null;b.way.length=0;b.stuck=0;b.moved=true;
    const n=min(d,(.25+d*6)*dt),v=n/max(dt,.004);if(d>1e-4){b.x+=(q.x-b.x)/d*n;b.z+=(q.z-b.z)/d*n}
    b.pace+=((v>.12?v:0)-b.pace)*ease(dt,14);if(b.pace<.03)b.pace=0;b.speed=clamp(b.pace/2.42,0,1);
    b.heading+=turn(b.heading,q.h)*ease(dt,12);return d<.05
  }
  // ---- Up on something and down again. `up`: the act holds him there, `falls`: he is on his way to the ground.
  const up={},falls={},flights={},nameOf=b=>{for(const h of heroes)if(body(h)===b)return h;return ''};
  function lift(b,y){if(walk.away(b))return;b.y=b.floor=y;b.air=false;b.v=b.windup=0;b.moved=true;b.goal=null;up[nameOf(b)]=beat}
  function spring(b,q,dt,T=.42){
    if(walk.away(b))return true;
    const h=nameOf(b),y=q.y===undefined?floor:q.y;let f=flights[h];
    if(!f||f.beat<beat-3||abs(f.x-q.x)+abs(f.z-q.z)+abs(f.y-y)>.03)
      f=flights[h]={x:q.x,y,z:q.z,x0:b.x,y0:max(floor,b.y||0),z0:b.z,h0:b.heading,h:q.h===undefined?gap(b,q)>.1?toward(b,q):b.heading:q.h,t:0,beat};
    f.beat=beat;f.t+=dt;const u=min(1,f.t/T),s=smooth(u)*.4+u*.6,arc=.14+.3*max(0,f.y-f.y0);
    lift(b,min(f.y0,f.y));b.x=mix(f.x0,f.x,s);b.z=mix(f.z0,f.z,s);b.heading=f.h0+turn(f.h0,f.h)*go(u,0,.7);b.pace*=1-ease(dt,9);b.speed=clamp(b.pace/2.42,0,1);
    if(u<1){b.y=mix(f.y0,f.y,u)+4*arc*u*(1-u);b.v=(f.y-f.y0+4*arc*(1-2*u))/T;b.air=true;return false}
    if(!f.done){f.done=true;b.impact=.235}lift(b,f.y);return true
  }
  // The nearest place where one can stand, rather towards the path than between two cars.
  function open(b){
    let best=null,cost=99;
    for(let r=.3;r<2.9;r+=.2)for(let i=0;i<16;i++){
      const x=b.x+sin(i*PI/8)*r,z=b.z+cos(i*PI/8)*r,c=r-.35*sin(i*PI/8);
      if(c<cost&&nav.valid(x,z,.27)&&!walled({x,z},.2)&&both.every(o=>o.u<.5||hypot(o.x-x,o.z-z)>.45)){cost=c;best={x,y:floor,z}}
    }
    return best||{x:post.x,y:floor,z:post.z}
  }
  // Something hard that an act has put up, if this place is in it.
  function walled(b,r){for(const a of all)if(a.lies)for(const q of a.lies())if(q.hard&&(q.ahead?abs(b.x-q.x)<q.ahead+r&&abs(b.z-q.z)<q.side+r:hypot(b.x-q.x,b.z-q.z)<q.r+r))return q;return null}
  const inCar=b=>abs(b.x-auto.x)<2.05&&abs(b.z-auto.z)<.86;
  function helpDown(cast){
    for(const h of heroes){
      const b=body(h),high=up[h];up[h]=0;if(!b||walk.away(b)||!here(h)||falls[h]||!(high||cast&bit(h)))continue;
      if(high&&b.y>floor+.08||!nav.valid(b.x,b.z,.1)||walled(b,-.05))falls[h]=open(b)
    }
  }
  function fall(dt){
    for(const h of heroes)if(falls[h]){const b=body(h);if(!b||walk.away(b)||!here(h)||spring(b,falls[h],dt,.4)){falls[h]=null;up[h]=0}}
    // Somebody was handed over to me in the middle of the car: the player who held him there is gone.
    if((bodies-=dt)<0){bodies=.4;if(!run)for(const h of heroes){const b=body(h);if(b&&!walk.away(b)&&here(h)&&!falls[h]&&!b.air&&inCar(b))falls[h]=open(b)}}
  }
  // ---- What an act wants everybody to know while it rests. The newest word counts.
  const words=list.map(()=>({n:0,v:null,at:-9}));
  const pass=i=>{const w=words[i];if(w.n){w.at=time;tell(i+1,SHARE,w.n,...w.v)}};
  function share(i,v){const w=words[i];w.n=w.n%126+1;w.v=v.slice(0,5).map(x=>Math.round(x*100)/100);pass(i);if(all[i].placed)all[i].placed(w.v)}
  function learn(i,n,v){
    const w=words[i],d=(n-w.n+126)%126;let k=0;while(k<v.length&&v[k]===(w.v||none)[k])k++;
    // Two have said something in the same moment: the bigger number, on every screen the same.
    if(!w.n||d>0&&d<63||!d&&k<v.length&&v[k]>w.v[k]){w.n=n;w.v=v;if(all[i].placed)all[i].placed(v)}
    else if(d&&time-w.at>1)pass(i)
  }

  const g={walk,nav,kit:walk.kit,stand,lift,spring,season,winter,random,gran,gramps,car,me,body,here,live,mine,led,to,sit,hand,palm,glance,fun,touch,found,
    get run(){return run},get where(){return where},set where(w){if(w!==where){where=w;changed=time;told=0}},get time(){return time},
    in:h=>!!run&&!!(run.cast&bit(h)),
    next(stage,...v){if(mine())staged(run,stage,v)},
    end(){if(mine())over(run,true)},
    tell(...n){if(run&&!hearing)tell(run.i,0,...n)}};
  const all=list.map(([id,make],i)=>{
    const own=Object.assign(Object.create(Object.getPrototypeOf(g)),{});
    // Everybody gets the same kit, only his marks and the way to his own things differ.
    Object.defineProperties(own,Object.getOwnPropertyDescriptors(g));
    own.emit=(what,d)=>emit(what,Object.assign({act:id},d));
    const from=i?1+i*3:0;own.mark=n=>keep&&keep.add('grand',from+n);own.marked=n=>!!keep&&keep.has('grand',from+n);
    own.share=(...n)=>share(i,n);own.first=()=>host()&&time>3;Object.defineProperty(own,'shared',{get:()=>words[i].v});
    return Object.assign({id},make(own))
  });
  // When which act was played last on this screen, for the turns.
  const order=list.map(()=>0);let turns=0;
  // Who, who else, which one and how far, in one number.
  const code=r=>index(r.who)+4*r.cast+64*r.id+4096*r.n;
  const announce=r=>{r.told=2.4;tell(r.i,r.stage,code(r),r.t,...r.v)};
  function begin(i,who,cast,id,n){
    run={i:i+1,a:all[i],who,cast,id,n,stage:0,t:0,v:none,age:0,told:0,quiet:0,snap:0,gone:{}};last=id;lastOf=who;lastAt=time;order[i]=++turns;
    // What the calm life of an act has left in their faces does not go along into the next film.
    for(const b of both)for(const k of extra)b.p[k]=0;
    const r=run;for(const q of all)if(q!==r.a&&q.pause)q.pause();if(r.a.begin)r.a.begin(r);return r
  }
  function staged(r,stage,v){r.stage=stage;r.t=0;r.v=v.slice(0,4);r.n=(r.n+1)%128;if(r.a.staged)r.a.staged(r);announce(r)}
  function over(r,done){
    if(run!==r)return;
    if(r.n)tell(r.i,OVER,code(r),done?1:0);
    finish(r,done)
  }
  function finish(r,done){
    // My own scene has come to its end: a moment longer in the picture, they wave.
    if(done&&scene===r){greeted=true;bye=2.1;last1=r.a;looks=true}lastAt=time;
    run=null;drop();lonely=0;called=0;linger=2.4;for(const b of both)if(b.u===1)b.aim={x:b.x,z:b.z,h:b.heading};
    if(where==='car'&&(gran.u>0||gramps.u>0)){where='out';changed=time;told=0}
    if(r.a.stop)r.a.stop(r,!!done);
    helpDown(r.cast)
  }
  function play(dt){
    const r=run;r.t+=dt;r.age+=dt;r.snap=max(0,r.snap-dt);
    if(mine()){
      if((r.told-=dt)<=0)announce(r);
      // Nobody who is in it is still there, or it has forgotten to end.
      if(r.age>(r.a.most||60)||walk.over||!here(r.who)&&live(r.who)){over(r,false);return}
    }else if((r.quiet+=dt)>8){finish(r,false);return}
    r.a.tick(dt,r);
    if(run===r)for(const a of all)if(a!==r.a&&a.along)a.along(dt)
  }

  // ---- On my own screen: a scene like those of friends.js. The stick may end it at any time.
  function team(){const l=[me()];for(const h of ['girl','dog','cat'])if(led(h)&&(h!=='cat'||walk.skin==='cat')&&gap(body(h),post)<8)l.push(h);return l}
  function* act(k,o){
    const h=me(),mates=team();let r=null,mineToo=!o.join;going=o;
    k.lock(mates.indexOf('girl')>=0,mates.indexOf('dog')>=0,7,true,h==='cat'||h==='red'||mates.indexOf('cat')>=0);
    for(const q of mates){const b=body(q);b.goal=null;b.way=[]}
    try{
      for(let n=0;n<6;n++){
        // The friends I lead come along, or they would stand before the lens.
        if(run&&joinable(run.i-1,h)){r=join(h);for(const q of mates)if(run===r&&!(r.cast&bit(q)))join(q)}
        else if(run){
          if(!mineToo)return;
          // Somebody has them just now. My turn comes by itself, however long it takes: up to them,
          // look on, and every press is answered.
          queue=o;const from=run;
          while(run===from){const dt=yield;if(gap(body(h),post)>3.2)k.go(body(h),post,2.5,dt,2.4);else{k.rest(body(h),dt);k.face(body(h),gran,dt)}for(const q of mates)if(q!==h)k.rest(body(q),dt)}
          queue=null;continue
        }else if(mineToo){mineToo=false;let cast=0;for(const q of mates)cast|=bit(q);if(last<0)last=random()*64|0;r=begin(o.i,h,cast,(last+1)%64,0);staged(r,1,o.v||none)}
        else return;
        scene=r;
        while(run===r){
          const dt=yield;
          for(const q of mates){if(run!==r)break;const b=body(q);if(!(r.cast&bit(q))||!r.a.move||r.a.move(q,dt,k,r)===false)k.rest(b,dt)}
        }
        // Another one had pressed in the same moment and was quicker: first with him, and then mine.
        if(run&&r.who===h&&r.age<4)mineToo=true;
        r=scene=null;if(!mineToo)return
      }
    }finally{
      scene=going=queue=null;
      if(r&&run===r){if(r.who===h)over(r,false);else for(const q of mates)leave(r,q)}
    }
  }
  // ---- Seen for the first time on this walk. The best joke of the two is played behind a windscreen, so the
  // lens leans in there for three and a half seconds, and I run up to them meanwhile. The stick, the
  // button or a finger ends it at once.
  function* hello(k,sent){
    const h=me(),mates=team(),q=hi={t:0,next:null,over:false,loose:false};feel('wake');moodT=-.6;way=0;
    k.lock(mates.indexOf('girl')>=0,mates.indexOf('dog')>=0,7,true,h==='cat'||h==='red'||mates.indexOf('cat')>=0);
    for(const n of mates){const b=body(n);b.goal=null;b.way=[]}
    try{
      while(q.t<3.7&&!q.next&&!q.over&&!run){
        const dt=yield;q.t+=dt;if(q.t>1.2)greeted=true;
        for(const n of mates){const b=body(n);if(k.go(b,n===h?places.me:places[n],2.3,dt,.1)){k.rest(b,dt);k.face(b,auto,dt,7)}}
        if(q.t>2.9&&!q.waved){q.waved=true;if(mates.indexOf('girl')>=0)walk.girl.wave=1.1}
      }
      if(q.t>=3.7&&sent&&!q.next)soon=visit
    }finally{hi=null;if(q.next)soon=q.next;if(!greeted&&mood==='wake')greeted=q.t>.8}
  }
  // In front of the bonnet, a little aside: both faces are seen past me.
  const places={me:spot(-.75,4.0),girl:spot(-2.1,4.0),dog:spot(.35,4.15),cat:spot(-1.35,3.6)};
  function meet(){
    if(greeted||hi||going||soon||run||mood!=='nap'||where!=='car'||own>4.9||gran.u||gramps.u||walk.busy()||!free()||taken(body(me()))||walk.games&&walk.games.busy())return;
    if(sideOf(walk.lead().x,walk.lead().z)!=='front'||walk.guests&&walk.guests.playing()||walk.antics&&walk.antics.view&&walk.antics.view())return;
    const o=walk.ordered(),to=!!o&&gap(o,post)<.1;
    // On her way to somebody else she is not held up.
    if(o&&!to&&gap(o,auto)>3.2)return;
    walk.play('guest',k=>hello(k,to))
  }
  const joinable=(i,h)=>!!run&&run.i===i+1&&!(run.cast&bit(h))&&run.a.joins?run.a.joins(h,run):null;
  function join(h){run.cast|=bit(h);run.gone[h]=-9;tell(run.i,JOIN,code(run),index(h),1);if(run.a.joined)run.a.joined(h,run);return run}
  function leave(r,h){r.cast&=~bit(h);r.gone[h]=time;drop(h);tell(r.i,JOIN,code(r),index(h),0);helpDown(bit(h))}
  // Whoever has just left is still in the numbers of those who have not heard of it.
  const still=(r,cast)=>{for(const h of heroes)if(time-(r.gone[h]===undefined?-9:r.gone[h])<4)cast&=~bit(h);return cast};

  function hear(...m){hearing=true;try{heard(...m)}finally{hearing=false}}
  function heard(hero,i,kind,c,a,...v){
    if(i===0){
      if(kind===TOOT){toot();return}
      if(kind!==STATE||run||time-changed<1.5||!wheres[c])return;
      if(where!==wheres[c]){
        where=wheres[c];changed=time;
        // Whoever comes later finds them where they are.
        if(where!=='car'&&(time<6||gap(walk.lead(),auto)>16)){put(gran,calm.gran);put(gramps,calm.gramps)}
      }
      return
    }
    const make=all[i-1];if(!make)return;
    if(kind===0){if(run&&run.i===i&&make.talk)make.talk(hero,c,a,...v);return}
    if(kind===SHARE){if(c>0)learn(i-1,c,(a===undefined?none:[a]).concat(v));return}
    if(!(c>=0))return;
    const who=heroes[c%4],cast=(c>>2)%16,id=(c>>6)%64,n=(c>>12)%128,same=run&&run.i===i&&run.who===who&&run.id===id;
    if(kind===OVER){if(same)finish(run,!!a);else if(!run){last=id;lastOf=who;lastAt=time}return}
    if(kind===JOIN){if(same){run.gone[heroes[a]]=v[0]?-9:time;if(v[0])run.cast|=1<<a;else run.cast&=~(1<<a);if(v[0]&&make.joined)make.joined(heroes[a],run)}return}
    if(!(kind>0))return;
    if(!same){
      if(!run&&id===last&&who===lastOf&&time-lastAt<6)return;
      if(run){
        // Two have begun at once. The first in the list of heroes goes on, on all screens.
        if(live(run.who)&&index(run.who)<index(who)){if(run.who===me())announce(run);return}
        finish(run,false)
      }
      // Into the middle of it: they stand where they are by now.
      const r=begin(i-1,who,cast,id,n);r.snap=a>.9||kind>1?.4:0
    }else{
      run.quiet=0;const ahead=(n-run.n+128)%128;
      if(!ahead){if(abs(run.t-a)>.8)run.t=a;run.cast|=still(run,cast);return}
      if(ahead>64)return
    }
    run.stage=kind;run.t=a||0;run.v=v;run.n=n;run.cast=still(run,cast)|(run.cast&bit(me()));run.quiet=0;
    // I have left it, and he did not know yet.
    if(run.who!==me()&&scene!==run)run.cast&=~bit(me());
    if(run.a.staged)run.a.staged(run)
  }

  // ---- The calm life. Every screen plays it by itself.
  const wind={x:0,z:0},wheel=Object.assign(spot(.36,.44),{y:1.0});
  // Heard from afar: from there, but not farther away than one can hear.
  const within=(p,r,out)=>{const l=walk.lead(),d=gap(l,p),k=min(1,r/max(d,.01));out.x=l.x+(p.x-l.x)*k;out.z=l.z+(p.z-l.z)*k;out.y=.8;return out};
  function toot(){if(blink<=0)blink=1.5;emit('toot',Object.assign({},within(auto,9,wind)))}
  function look(dt){
    closest=null;far=99;own=gap(walk.lead(),post);
    for(const h of heroes){if(!here(h))continue;const b=body(h),d=gap(b,post);if(d<far){far=d;closest=b}}
    // Until I have met them they sleep on my screen, whoever else is there: nobody misses it.
    if(!greeted&&where==='car'&&!gran.u&&!gramps.u){far=own;closest=walk.lead()}
    // One short toot for everybody who comes round the house for the first time, and our own car answers.
    if(!hailed&&sideOf(walk.lead().x,walk.lead().z)==='front'&&!walk.over&&!(walk.car&&walk.car.riding())){hailed=true;answer=1.05;toot()}
    if(answer>0&&(answer-=dt)<=0&&walk.car&&walk.car.hello(true))emit('answer',Object.assign({},within(front.kadjar,10,wind)))
  }
  function lamps(dt){
    if(blink>0){blink-=dt;car.blink=2;car.lights=1;if(blink<=0)car.blink=car.lights=0}
    car.bounce=max(0,car.bounce-dt*1.6)
  }
  function feel(m){mood=m;moodT=away=0;if(m==='wake'&&greeted){way=1+wakes%3;wakes++}}
  // Each time he wakes up in another way: with a start; with one eye; at her knock; because of a fly on his nose.
  const ends=[3.9,3.5,2.9,3.3];
  function inside(dt){
    sit(gran);sit(gramps);
    if(gran.u||gramps.u){feel('watch');if(closest)for(const b of both)if(b.u===1||!b.u)glance(b,closest,.8);return}
    moodT+=dt;
    const t=moodT,p=gran.p,q=gramps.p;
    if(mood==='nap'){if(greeted&&far<5.6)feel('wake')}
    else if(mood==='wake'){if(t>ends[way])feel('watch')}
    else if(mood==='watch'){if(far>8){if((away+=dt)>4.5)feel('doze')}else away=0}
    else if(t>3.2)feel(far<5.6?'watch':'nap');
    // How much he sleeps and how much she reads.
    const dozes=mood==='nap'?1:mood==='doze'?go(t,.5,2.8):mood!=='wake'?0:way===0?1-go(t,.62,.7):way===1?1-go(t,2.5,3.1):way===2?1-go(t,.9,1.4):1-go(t,1.7,1.85),reads=mood==='nap'?1:mood==='doze'?go(t,.1,1):mood==='wake'?1-go(t,.1,.5):0;
    if(closest){glance(gran,closest,1-reads);glance(gramps,closest,1-dozes)}
    if(reads>0){
      // Line by line, and every now and then a page.
      const turnPage=clamp(((time%7.3)-5.9)/1.1,0,1);
      p.read=reads;p.page=turnPage;p.glasses=1;p.nod=.52*reads;p.look=mix(p.look,.16*sin(time*1.9)*(1-bump(time%7.3,5.7,7.2)),reads);
      const over=sin(PI*turnPage);
      // High up: the red cover looks over the dashboard, and her eyes over the cover.
      touch('gran','l','gran','chest',reads,.115,.055,.20);touch('gran','r','gran','chest',reads,mix(-.115,.10,smooth(turnPage)*(turnPage<1?1:0)),.055+.07*over,.20-.03*over);if(reads>.3){g.palm(gran,'l',-.35,.2,-.9);g.palm(gran,'r',.35,.2,-.9)}
      p.laugh=.45*hold(time%23,14,16.5,.4);if(turnPage>0&&!seen.page){seen.page=true;if(far<8)say('page',gran)}if(turnPage<=0||turnPage>=1)seen.page=false
    }
    if(dozes>0){
      const breath=.5+.5*sin(time*1.85);
      q.nap=dozes;q.eyes=1-dozes;q.lean=dozes*(.8+.05*breath);q.nod=dozes*(.3+.07*breath);q.look=mix(q.look,-.32,dozes);p.lean=.12*dozes;
      // Hands folded over his jacket.
      touch('gramps','l','gramps','belly',dozes,.05,.02,.03);touch('gramps','r','gramps','belly',dozes,-.05,.05,.04);
      if(dozes>.9&&(snore-=dt)<=0){snore=3.4;if(far<9.5)say('snore',gramps)}
    }
    if(mood==='wake'){
      p.glasses=2;
      if(way===0){
        // She has seen you. An elbow, he starts, his glasses hang from one ear: «би-би-бип!»
        p.eyes=1+.5*bump(t,.0,.8);p.laugh=.85*hold(t,.45,4.4,.3);p.lean=max(p.lean,1*bump(t,.34,.72));p.wave=-hold(t,1.05,3.9,.25,.4);
        q.eyes=t>.62?1+.8*hold(t,.62,1.6,.06,.3):0;if(q.glasses===1)q.glasses=t>.62&&t<3.05?3:1;q.nod-=.35*bump(t,.6,1);q.look+=.9*bump(t,.66,.9)-.9*bump(t,.88,1.12);
        const horn=hold(t,1.0,1.9,.12,.25),fix=hold(t,2.72,3.4,.25,.25);
        if(fix>.01)touch('gramps','r','gramps','face',fix,-.06,.03,.03);else touch('gramps','r',wheel,'',horn);q.wave=hold(t,1.75,3.0,.2)+hold(t,3.4,4.5,.2);q.laugh=.85*go(t,1.55,1.9);
        if(!seen.start&&t>.62){seen.start=true;say('start',gramps);car.bounce=.55}
        if(!seen.beep&&t>1.12){seen.beep=true;blink=1.5;emit('beep',Object.assign({},within(auto,8,wind)));car.bounce=.4}
      }else if(way===1){
        // She lays her book aside and waves. He sleeps on, and very hard: only one of his eyes has opened.
        p.laugh=.7*hold(t,.3,4,.3);p.wave=-hold(t,.4,3.4,.3);p.eyes=1+.3*bump(t,.1,.7);
        const peep=hold(t,.8,1.45,.1)+hold(t,2.0,2.75,.1);if(peep>.3){q.nap=0;q.eyes=1;q.wink=t<2.75?1:0;q.laugh=.25*go(t,2,2.3)}
        if(t>2.75){q.eyes=1;q.laugh=.8*go(t,2.75,3)}q.wave=hold(t,2.9,4,.2);if(!seen.start&&t>2.75){seen.start=true;say('laugh',gramps)}
      }else if(way===2){
        // Her finger taps his shoulder. He opens his eyes, sees you and lifts both eyebrows: a tiny toot.
        const tap=hold(t,.25,.95,.15);p.laugh=.6*hold(t,.3,3.4,.3);p.wave=-hold(t,1.2,2.8,.25);touch('gran','l','gramps','shoulder',tap,0,.03+.05*abs(sin(t*11)),.02,-1);
        q.eyes=1-dozes+.4*bump(t,1.1,1.9);const horn=hold(t,1.5,2,.12,.2);touch('gramps','r',wheel,'',horn);q.wave=hold(t,2,3.4,.2);q.laugh=.7*go(t,1.5,1.9);
        if(!seen.beep&&t>1.58){seen.beep=true;blink=.8;emit('wink',Object.assign({},within(auto,8,wind)))}
      }else{
        // Something tickles his moustache. He brushes it off with his eyes shut, sneezes, and there you are.
        const brush=hold(t,.5,1.35,.2);p.laugh=.8*hold(t,.4,3.6,.3);p.wave=-hold(t,2.0,3.3,.25);if(brush>.02)touch('gramps','r','gramps','moustache',brush,.05*sin(t*15),.0,.03);
        q.nod=mix(q.nod,-.35,go(t,1.25,1.65)*(1-go(t,1.68,1.78)))+.6*bump(t,1.7,2.0);if(q.glasses===1)q.glasses=t>1.72&&t<2.6?3:1;q.eyes=t>1.95?1+.7*bump(t,1.95,2.7):0;q.laugh=.8*go(t,2.3,2.6);q.wave=hold(t,2.4,3.6,.2);
        if(!seen.start&&t>1.66){seen.start=true;say('sneeze',gramps);car.bounce=.4}
      }
    }else seen.start=seen.beep=false;
    if(mood==='watch'){
      const w=t%7.2;p.glasses=2;p.laugh=.35+.4*hold(w,.6,2.6,.3);q.laugh=.3+.5*hold(w,3,5,.3);
      p.wave=-hold(w,.5,2.4,.3);q.wave=hold(w,3.4,4.9,.3);
      // Come here, come here!
      if(far<4.6)p.nod=.2*bump(w,2.8,3.3)+.2*bump(w,3.3,3.8);
      touch('gramps','l',wheel,'',.9,0,.1,.14)
    }
    // Her window is open for whoever stands beside it.
    const down=mood!=='nap'&&mood!=='doze'&&far<3.6?1:0;car.windowR+=(down-car.windowR)*ease(dt,2.4)
  }
  // Which hand to wave with: the lens hangs over the path, and nobody waves before her own face.
  const farHand=b=>turn(b.heading,PI/2)>0?-1:1;
  // Out on the path, as on the photograph: his arm is round her shoulders.
  function outside(dt){
    const p=gran.p,q=gramps.p;
    // A moment longer where they are: nobody turns away from you as soon as you let go.
    if(linger>0&&gran.u===1&&gramps.u===1){
      linger-=dt;habit=0;for(const o of both){to(o,o.aim,1);if(closest)glance(o,closest,1);o.p.laugh=.6}
      p.wave=farHand(gran)*hold(linger,.2,1.9,.3);q.wave=farHand(gramps)*hold(linger,.2,1.7,.3);p.nod=.12;return
    }
    const a=to(gran,calm.gran,1),b=to(gramps,calm.gramps,1.1);
    habit=a&&b?min(1,habit+dt*1.8):0;
    if(closest){const w=far<9?1:.4;glance(gran,closest,w);glance(gramps,closest,w)}
    if(!habit)return;
    const t=time%13,k=smooth(habit),low=closest&&far<2.6?closest===body('girl')?.16:.34:0;
    touch('gramps','r','gran','shoulder',k,-.03,.02,.02,-1);q.lean=.3*k;p.lean=.35*k;
    touch('gran','l','gran','chest',k,.03,.06,.05);
    p.nod=low;q.nod=low*1.1;p.laugh=.3+.55*hold(t,8.4,11,.4);q.laugh=.2+.6*hold(t,8.9,11.2,.4);
    // She calls you, he shows where.
    p.wave=-hold(t,4,6.4,.35)*(far>2.2&&far<14?1:0);
    // His glasses come off, swing round and go back to their place.
    q.look+=.25*bump(t,2,3.4)
  }
  const played=r=>heroes.some(h=>live(h)&&here(h)&&gap(body(h),post)<r);
  function life(dt){
    for(const a of all)if(a.life&&a.life(dt,where)===true)return;
    if(where==='car')inside(dt);else outside(dt);
    if(where==='car'){meet();return}
    // Nobody is here any more: back into the warm car. The first of the players says when.
    lonely=played(8.5)?0:lonely+dt;
    if(host()&&lonely>9){where='car';changed=time;told=0}
  }
  function news(dt){
    // What the acts have told everybody: again and again, for whoever has missed it.
    if((sharing-=dt)<=0){sharing=5;if(host()&&walk.crew&&walk.crew.company())for(let i=0;i<words.length;i++)pass(i)}
    if(run||!host())return;
    if(where==='car'&&time-changed>9)return;
    if((told-=dt)<=0){told=4;tell(0,STATE,wheres.indexOf(where))}
  }
  // Somebody runs right into them: he slips past, and nobody stands in a grandmother.
  function past(){
    for(const h of heroes){
      const b=body(h);if(!b||walk.away(b)||!here(h)||(b.y||0)>.3||run&&run.cast&bit(h)||going&&h===me())continue;
      for(const o of both){
        if(o.u<.5)continue;
        const x=b.x-o.x,z=b.z-o.z,d=hypot(x,z)||1e-3,k=min(.05,.42-d);
        if(k>0)nav.move(b,(x/d-z/d*.25)*k,(z/d+x/d*.25)*k,b.radius||.2)
      }
      // As far as the fastest runs in a step. Two at once: a chair beside the wall of the house.
      for(let n=0,r=b.radius||.2;n<2;n++){
        const q=walled(b,r*.9);if(!q)break;
        // Out of a box to the path or to the side away from the car, whatever is nearer.
        if(q.ahead){const x=q.x+q.ahead+r-b.x,z=q.z+q.side+r-b.z;if(x<z)nav.move(b,min(.12,x),0,r);else nav.move(b,0,min(.12,z),r)}
        else{const x=b.x-q.x,z=b.z-q.z,d=hypot(x,z)||1e-3,k=min(.12,q.r+r-d);nav.move(b,x/d*k,z/d*k,r)}
      }
    }
  }
  // A neighbour on her way along the path stops for a moment and looks on, but not between the lens and the scene.
  let glass=null;
  const before=b=>{const q=glass,x=q?b.x-q.x:0,z=q?b.z-q.z:0;return !!q&&!!scene&&cos(q.yaw)*z-sin(q.yaw)*x>.2&&abs(cos(q.yaw)*x+sin(q.yaw)*z)<1.3};
  function neighbours(){
    if(!run||!walk.guests)return;
    for(const d of walk.guests.dogs)if(d.master&&d.hold<.4){const r=min(gran.u===1?gap(d.master,gran):9,gramps.u===1?gap(d.master,gramps):9);if(r>1.2&&r<3.4&&!before(d.master))d.hold=.5}
  }

  function tick(dt,push){
    if(!(dt>0))return;
    if(answers.length)answered();
    time+=dt;beat++;calmly(gran);calmly(gramps);look(dt);
    if(run)play(dt);
    if(!run)life(dt);
    if(queue)patient(dt);
    reach();move(gran,dt);move(gramps,dt);apart();lamps(dt);show(dt);news(dt);past();fall(dt);neighbours();
    if(called>0)called-=dt;
    // Whoever goes away, by the stick or to a finger, does not look on any more.
    const leaves=push>.1||!!walk.ordered();if(leaves||going||walk.busy()){quiet=0;if(leaves)looks=false}else if(own<near&&(quiet+=dt)>3)looks=true;else if(own>=near)quiet=0;
    if(bye>0&&!going&&((bye-=dt)<0||push>.1||walk.busy()))bye=0;
    if(hi){if(!(push>.35))hi.loose=true;else if(hi.loose)hi.over=true}
    // The button was pressed while I was seen for the first time.
    if(soon&&!walk.busy()){const f=soon;soon=null;if(f===visit)visit();else if(!walk.over)walk.play('guest',f)}
  }

  // ---- What the player may do
  const offer=[],shown=all.map(()=>[]),older=i=>{let n=0;for(const v of order)if(v<order[i])n++;return n};
  function offers(lead){
    const h=me();offer.length=0;
    if(going||!free()||!hi&&taken(body(h)))return none;
    // Something goes on that wants him as well: nothing else counts. Otherwise he may wait for his turn.
    const j=run&&joinable(run.i-1,h);if(j){push(run.i-1,0,j,h,2,run.a.range||5,true);return offer}
    let known=0;
    for(let i=0;i<all.length;i++){
      const q=all[i].offers&&all[i].offers(h);if(q)for(let n=0;n<q.length;n++){push(i,n,q[n],h,0,near);if(!n&&offer[offer.length-1].bias>-1)known++}
    }
    // What he knows already takes turns: the one of long ago first, the one just played last.
    if(known>1)for(const o of offer)if(o.bias>-1)o.bias+=order[o.i]===turns?.8:.04*older(o.i);
    return offer
  }
  function push(i,n,q,h,hop,range,join=false){
    // The same object for the same button, so that it does not flicker.
    let o=shown[i][n];if(!o){o=shown[i][n]={id:'',i,v:null,join:false,scene:k=>act(k,o)}}
    o.id='grand-'+(q.id||all[i].id+(n||''));o.label=q.label;o.icon=q.icon;o.face=q.face;o.at=q.at||post;o.range=q.range||range;o.bias=q.bias===undefined?first:q.bias;o.hop=q.hop||hop;o.v=q.v||none;o.join=o.soon=join;
    offer.push(o)
  }
  // `by`: the button of this act and of this number, if it is there.
  const best=by=>{let o=null;for(const q of offers(walk.lead())){if(by&&all[q.i]===by.a&&q===shown[q.i][by.n])return q;if(!o||q.bias<o.bias)o=q}return o};
  const wished={id:'grand',icon:'grand-gran',at:post,rank:1,say:'Бабушка и дедушка приехали!'};
  function wish(){
    const h=me();if(going||run&&run.cast&bit(h)||!free())return null;
    const l=walk.lead(),inFront=sideOf(l.x,l.z)==='front';
    let w=null,a=null,least=0;
    for(let i=0;i<all.length;i++){
      const q=all[i].wish&&all[i].wish(h);if(!q)continue;
      if(!w||q.rank<w.rank||q.rank===w.rank&&order[i]<least){w=q;a=all[i];least=order[i]}
    }
    if(!w)return null;
    // From the other side of the house they can wait until there is nothing else to do. Right in
    // front of them nothing else is as important. And where the button is, no bubble hangs before their faces.
    wished.id='grand-'+a.id;wished.icon=w.icon;wished.rank=w.rank===0?0:far<10&&w.rank===1||own<near&&w.rank<2?.4:inFront?w.rank:2;wished.say=w.say||'К бабушке и дедушке!';wished.at=w.at||post;
    wished.quiet=!run&&wished.at===post&&own<near+.4;return wished
  }
  // A finger on the car or on one of them: over there, and then whatever the button says.
  function visit(tries=3,by=null){
    const l=walk.lead(),to=by&&by.at||post;if(walk.over)return;
    if(gap(l,to)<(by&&by.at?by.r:near)){
      const o=best(by);
      if(o&&walk.play('guest',o.scene))return;
      if(called<=0){called=1.2;toot();tell(0,TOOT)}return
    }
    if(called<=0&&to===post){called=1.2;toot();tell(0,TOOT)}
    walk.send(to,()=>{if(tries>0)visit(tries-1,by)})
  }
  // One of the two was touched: whose act is about him just now?
  function person1(id){for(let i=all.length;i-->0;)if(all[i].of&&all[i].of()===id)return {a:all[i],n:0};return null}
  function sent(a,n){const o=(a.offers&&a.offers(me())||none)[n];visit(3,o?{a,n,at:o.at,r:o.range||near}:null)}
  const spots=[[0,1.5,.85,46],[0,.75,1.12,52],[-.5,.3,1.15,46],[.5,.3,1.15,46],[0,-.7,1.35,46]].map(([s,f,y,r])=>Object.assign(spot(s,f),{y,r,tap:()=>visit()})),
    folk=both.map(b=>({x:0,z:0,y:1.05,r:52,tap:()=>visit(3,person1(b.id)),b}));
  const felt=[];
  function things(){
    if(gap(walk.lead(),auto)>26)return none;
    felt.length=0;for(const q of spots)felt.push(q);for(const q of folk)if(q.b.u===1){q.x=q.b.x;q.z=q.b.z;felt.push(q)}
    if(!going&&!run)for(const a of all)if(a.signs)for(const q of a.signs()){if(!q.tap)q.tap=()=>sent(a,q.n||0);felt.push(q)}
    return felt
  }
  const heap=[],rounds=both.map(b=>({x:0,z:0,r:.25,h:b===gran?1.5:1.7,b}));
  function lumps(){
    heap.length=0;for(const q of rounds)if(q.b.u===1){q.x=q.b.x;q.z=q.b.z;heap.push(q)}
    for(const a of all)if(a.lies)for(const q of a.lies())heap.push(q);
    return heap
  }
  // While he waits he looks on: she claps, Lili wags, a cat purrs. Every press is answered.
  function cheerUp(){cheer=1;const l=walk.lead();emit('cheer',{x:l.x,y:me()==='girl'?1:.4,z:l.z,h:me()})}
  function patient(dt){
    cheer=max(0,cheer-dt*.9);const h=me(),f=fun(h),c=.5+.5*sin(time*13),k=go(cheer,0,.3);
    if(h==='girl'){f.laugh=.5+.5*k;if(k>.02){f.right=f.left=k;f.rx=-.03-.07*c;f.lx=.03+.07*c;f.ry=f.ly=.86;f.rz=f.lz=.25}f.squash=.15*k*c}
    else{f.sit=1-k*.5;f.wag=1;f.hx=-.2;f.hz=.14*sin(time*1.6);if(h==='dog'){f.mouth=.4;f.tongue=.4*(1-k);f.squash=.2*k*c}else{f.shut=.8*k;f.rub=.4*k*sin(time*3)}}
  }
  // A finger or the arrow in the middle of it. `px(place)`: how far the finger is from there on the screen.
  function poke(){
    if(hi){hi.over=true;return true}
    if(queue){cheerUp();return true}
    if(!scene||run!==scene)return !!going;
    if(run.a.poke)run.a.poke(run);else emit('giggle',{x:walk.lead().x,y:0,z:walk.lead().z});return true
  }
  function tap(q,px){
    if(hi){
      // On the two themselves: what the button says. Anywhere else she goes on her way.
      if(px&&spots.some(p=>px(p)<p.r)){const o=best();if(o){hi.next=o.scene;return true}}
      return false
    }
    if(!queue&&scene&&run===scene){
      const l=px&&run.a.things?run.a.things(run):null;let t=null,least=0;
      if(l)for(const p of l){const d=px(p)-(p.r||56);if(d<least){least=d;t=p}}
      if(t){t.tap();return true}
      if(run.a.tap&&run.a.tap(q||null,run))return true
    }
    return poke()
  }
  const choice=()=>scene&&run===scene&&run.a.choice?run.a.choice(run)||null:null;
  const pick=i=>{if(!choice())return false;run.a.pick(i?1:0,run);return true};
  // One object for each kind: the calm button in steady.js remembers what it has shown. Two pictures come and go at once.
  const blank=()=>({id:'',label:'',icon:'',at:post,hop:0,tap:null}),early=blank(),waiting=blank(),two=Object.assign(blank(),{now:true,past:()=>!choice()});
  const dressed=(o,id,label,icon,at,hop,tap)=>{o.id=id;o.label=label;o.icon=icon;o.at=at;o.hop=hop;o.tap=tap;return o};
  const hurry=()=>{if(hi)hi.next=early.scene},yellow=()=>pick(0);
  function prompt(){
    if(hi){const o=best();if(!o)return null;early.scene=o.scene;return dressed(early,o.id,o.label,o.icon,o.at,o.hop,hurry)}
    if(queue)return dressed(waiting,queue.id,queue.label,queue.icon,post,1,cheerUp);
    if(!scene||run!==scene)return null;
    const c=choice();if(c)return dressed(two,'grand-pick',c[0][0],c[0][1],gran,1,yellow);
    return run.a.prompt?run.a.prompt(run):null
  }
  // ---- The lens. Through the windscreen first; then what the act wants; then a moment for the good-bye.
  const through=Object.assign(spot(-.02,.10),{id:'grand-hello',yaw:-PI/2-.04,far:1.56,y:1.14,high:1.40,free:false,soft:true,own:true});
  const parting={id:'grand-bye',x:0,z:0,yaw:0,far:3,y:.75,high:1.25,free:false,soft:true,own:true};
  // Whoever comes right before it on his way melts away, see veil() in yard-stage.js.
  const view=aspect=>{const v=glass=lens(aspect);if(v)v.melt=true;return v};
  function lens(aspect){
    // A tall screen has less room at the sides.
    if(hi){through.far=aspect<1?1.8:1.56;return through}
    const v=scene&&run===scene&&run.a.view?run.a.view(run,aspect):null;
    if(v){parting.yaw=v.yaw;return v}
    leans=false;
    if(!(bye>0)||run){
      if(looks&&!run&&!going&&where==='out'&&!walk.busy())for(const a of all){const q=a.watch&&a.watch(aspect);if(q){leans=true;return q}}
      return null
    }
    const l=walk.lead(),x=(gran.x+gramps.x)/2,z=(gran.z+gramps.z)/2,k=max(gap(l,gran),gap(l,gramps),1);
    if(k>4){bye=0;return null}
    if(last1&&last1.bye)return last1.bye(aspect);
    parting.x=(l.x+x)/2;parting.z=(l.z+z)/2;parting.far=clamp((k*.5+.55)/(aspect<1?.93*aspect:.554*aspect),2.7,4.3);return parting
  }
  return {gran,gramps,car,contacts,acts:all,find:id=>all.filter(a=>a.id===id)[0]||null,
    run:()=>run,beat:()=>beat,mood:()=>mood,where:()=>where,near:()=>far,
    offers,wish,things,lumps,tick,hear,
    // While they wave good-bye the friends stay where they are, and nobody walks through the picture.
    keepsOff:a=>bye>0&&a!==walk.lead(),filming:()=>!!hi||!!scene||bye>0||leans,
    busy:()=>!!going||!!hi,jump:()=>poke(),tap,prompt,view,choice,pick,
    // On his way down to the ground nobody pulls at him. Up on the bonnet a small one waits below.
    has:a=>{for(const h of heroes)if((falls[h]||up[h]>beat-3&&a.y>.3)&&body(h)===a)return true;return false},
    post:a=>{for(const h of heroes)if(up[h]>beat-3&&body(h)===a&&a.y>.3)return post;return null},
    // Nor while the two wave good-bye: everybody stands close together.
    nameless:a=>!!run&&heroes.some(h=>run.cast&bit(h)&&body(h)===a)||bye>0&&gap(a,post)<4,
    loose:()=>!!scene&&run===scene&&!!(run.cast&3)||bye>0,
    // The walk was stopped. My own scene has said good-bye already, see act(); the two go on.
    release(){bye=0;soon=null;looks=leans=false;quiet=0;if(!going)return;going=queue=null;if(scene&&run===scene){const r=run;scene=null;if(r.who===me()||mine())over(r,false);else leave(r,me())}scene=null},
    // A newcomer has to find them where they are. He may be the first in the list from now on, so
    // everybody tells him.
    greet(hero){
      // He has loaded his page anew and knows nothing of the scene he had begun: it is over.
      if(run&&run.who===hero&&hero!==me())finish(run,false);if(lastOf===hero)last=-1;
      for(let i=0;i<words.length;i++)pass(i);if(run){if(mine())run.told=0}else if(where!=='car')tell(0,STATE,wheres.indexOf(where))
    },drop:()=>drop()}
}
