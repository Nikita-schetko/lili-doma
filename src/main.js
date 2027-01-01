import './audio.js';
import {holdSize} from './hold-size.js';
import {makeSpectator} from './spectator.js';
import {viewerInvite} from './share.js';
import {initOutfit} from './home/art-outfit.js';
import {viewer,findHome,yard,interrupted,artFamily} from './family-room.js';
import {hooray} from './own.js';
import {makeSocial} from './social.js';
import {askTwins} from './yard-link.js';
import {makeHomeAntics} from './home-antics.js';
import {makeHomeNooks} from './home-nooks.js';
import {makeHomePlay} from './home/play.js';
import {makeHomeVisit} from './home-visit.js';
import {paces} from './home-crew.js';
import {prepareJump,resetJump,settle,leapStep,driveScale,settleTimers} from './leap.js';
import {makePlaythings} from './playthings.js';
import {makePawsteps} from './pawsteps.js';
import {makeChase} from './chase.js';
import {followCamera} from './follow.js';
import {makeFetch} from './fetch.js';
import {makeBall} from './ball.js';
import {stage} from './stage.js';
import {rooms,roomAt} from './world.js';
import {showMap} from './map.js';
import {navigation,clamp,turn} from './navigation.js';
import {makeOuting} from './yard/outing.js';
import {makeHomeDoor} from './home-door.js';
import {makeMud} from './yard/mud.js';
import {makeHomeMud} from './home-mud.js';
import {calendar,begin} from './calendar.js';
import {makeGifts} from './gifts.js';
// In a debug build every game is open, `?calendar` shows the doors as they are outside, `?calendar=28` as on that day.
const asked=DEBUG&&/[?&]calendar\b(?:=(\d\d))?/.exec(location.search);if(DEBUG&&!asked)calendar.all=true;
const $=id=>document.getElementById(id);
const sound=window.LiliAudio;
let time=0,modal='',tipUntil=0,showTrailUntil=0,route=[],trail=[],trailExpiry=0,refresh=0;
const state={mode:'menu',projecting:false,p:{x:0,y:.018,z:-2.06},floor:.018,v:0,air:false,yaw:0,heading:0,speed:0,tilt:0,bark:0,carry:false,dip:0,shake:0,hop:0,fun:null,slung:null,room:'lounge',count:0,mud:makeMud()};
const key='lili.3d.save.1';
let muted=false,save=null;
try{muted=localStorage.getItem('lili.3d.muted')==='1';save=JSON.parse(localStorage.getItem(key))}catch(e){}
function setSound(){
  sound.setEnabled(!muted&&!document.hidden);$('sound').classList.toggle('off',muted);
  $('sound').setAttribute('aria-label',muted?'Включить звук':'Выключить звук');
  $('sound').setAttribute('aria-pressed',String(!muted));
  try{localStorage.setItem('lili.3d.muted',muted?'1':'0')}catch(e){}
}
function announce(text,duration=2.5){tipUntil=time+duration;$('tip').textContent=text}
const enlarged=holdSize();
// The page itself is the same for everybody, see own.js.
$('win').querySelector('h2').textContent=hooray;
function startGame(){
 const world=stage($('world')),nav=navigation(world.blocks);
 const bones=world.bones,s=state;
 const pawsteps=makePawsteps(sound,world.rugs);
 const follow=followCamera(s);
 s.follow=true;
 try{s.follow=localStorage.getItem('lili.3d.camera')!=='free'}catch(e){}
 function cameraLabel(){
   $('camera-mode').textContent=s.follow?'Камера за спиной':'Свободная камера';
   $('camera-mode').setAttribute('aria-pressed',String(s.follow))
 }
 cameraLabel();
 function center(){
   if(s.activity)fun.leave();
   toys.unpan();showTrailUntil=0;follow.center()
 }
 const ball=makeBall(world.scene,world.blocks);
 const toys=makeFetch(world,nav,s,{
   go:navigate,announce,sound,ball,burst:p=>world.burst(p,time),
   stop(){route=[];walkingTo='';s.speed=0}
 });
 const fun=makePlaythings(world,s,{
   sound,go:navigate,stop:stopMoving,frame:follow.frameObject,announce,practice:()=>chase.training(),
   burst:p=>world.burst(p,time),send:()=>{if(s.mode==='chase')chase.send()}
 });
 const spectator=makeSpectator(s,world,follow,fun,sound,location);
 const spectatorInvite=viewerInvite();
 // From the first screen into a game. The window has given the focus back to «Играть вместе», and Enter
 // must not press that button from behind the game.
 function uncover(){
   $('cover').hidden=true;$('hud').hidden=false;document.body.classList.add('in-game');
   if(document.activeElement)document.activeElement.blur()
 }
 // The walk in the yard. It owns the screen while s.mode is 'yard'.
 let roaming=false;
 const outing=makeOuting({world,sound,s,ui:{announce,reveal,hide,menu,modal:()=>modal,
   visiting:()=>chase.visiting(),visitor(id){
     const i=['yard-swap','yard-cat','yard-red'].indexOf(id);
     if(id==='go-out')s.door.leave(()=>social.out());else if(id==='yard-prank'){if(nooks.press()||antics.press())sound.play('tap')}else if(i>=0)party.portrait(i);else{if(s.mode==='chase'&&!chase.visiting())menu();social.open()}
   },
   leave:work=>s.door.leave(work),
   // The button «Во что поиграем?» and the yellow one belong to the games of the flat in here.
   playroom:()=>games.window(),flat:id=>games.click(id),
   enter(){if(chase.visiting())chase.close();roaming=s.mode==='free';remember();stopMoving();hide();announce('');toys.reset(false);s.basket=false;ball.reset();fun.reset();nooks.reset();games.reset();s.fun=s.slung=null;
     uncover()},
   home(along){
     const hunt=!!save&&!roaming;
     play(hunt);if(!hunt)setFree(true);
     Object.assign(s.p,{x:0,z:2.6});s.yaw=0;s.heading=Math.PI;s.resetCamera=true;location();s.door.arrive(along);
     announce(muddy.enter()?'Ой, лапки грязные! Бежим мыть!':hunt?'Лапы чистые! Ищем косточки дальше.':'Лапы чистые! Мы дома.',2.6)
   }}});
 // Behind the windows it is the season of the yard.
 world.street.follow(outing.season);
 // The yard for everybody who has the link, and the screen «Кто играет?».
 const social=makeSocial({sound,outing,home:yard.home,ui:{menu,flat:who=>chase.enter(who),outside:list=>chase.walkers(list),flatRoom:()=>chase.family&&chase.family[2],flatSeat:()=>chase.seat(),hunt:()=>save?save.found.length:0,
   // Whoever waits for a full yard runs about at home meanwhile, see waiting.js. `free`: into the yard from there, or from the last bone.
   roam(){if(s.mode==='free'||s.mode==='play'){hide();return}menu();play(false);setFree(true)},
   free(){if(['menu','free','play','yard'].indexOf(s.mode)<0)menu()},
   hears:(h,m)=>party.take(h,m),seats:list=>party.seats(list),refused:h=>party.refused(h),say:announce,visit(team){
   // Another hero, chosen at home, goes on from where the game had him.
   const was=party.house(),a=was&&was.here(team.hero)&&was.body(team.hero),at=a&&{x:a.x,z:a.z,heading:a.heading};
   antics.close();chase.close();
   const house=party.open(team),p=at||house.start;chase.visit(party);
   Object.assign(s.p,{x:p.x,z:p.z});s.heading=at?at.heading:Math.PI;s.yaw=Math.PI-s.heading;s.resetCamera=true;location();
   antics.open(house);nooks.again();if(!at){s.door.arrive(team.from);announce('');if(muddy.enter())announce(team.hero==='dog'?'Ой, лапки грязные! Бежим мыть!':'У Лили грязные лапки! Бежим мыть!',2.6)}else announce({girl:'Теперь ты Девочка!',dog:'Теперь ты Лили!',cat:'Мяу! Теперь ты Винтер!',red:'Мяу! Теперь ты Рыжик!'}[team.hero],1.7)
 }}});
 const antics=makeHomeAntics({s,world,nav,show:(o,call)=>nooks.button(o,call),play:outing.pranks.play,flash:outing.pranks.flash,glass:outing.pranks.glass,
   model:world.model,go:navigate,stop:()=>{route=[];walkingTo='';s.speed=0},say:announce,
   busy:()=>!!modal||!!s.activity||fun.busy()||!!s.wash||s.air||toys.busy()||!!s.carry||nooks.busy()||nooks.coming()||games.busy()||games.mute()});
 // Hiding places, just for fun: alone, on the walk for two and with everybody, see nooks.js.
 const nooks=s.nooks=makeHomeNooks({s,world,nav,antics,show:outing.pranks.show,play:outing.pranks.play,sound,go:navigate,stop:()=>{route=[];walkingTo='';s.speed=0},
   paused:()=>!!modal,practice:()=>chase.training(),
   // The balloon, the guitar, the tub: the other half of the pair is waited for there.
   called:b=>b===s.other&&(!party.girl()||fun.wash.waiting())&&!!fun.companionMusic(b),busy:()=>!!modal||!!s.activity||fun.busy()||!!(s.wash&&s.wash.focus)||toys.busy()||!!s.carry||s.projecting||s.door.busy()||games.busy()||!!games.only()&&!games.nooks()});
 // The friends in the flat of the common yard, up to four.
 const party=makeHomeVisit({s,nav,world,sound,fun,face:outing.face,noise:outing.pranks.play,antics:()=>antics,say:announce,sit:social.sit,out:()=>games.out(),occupied:toys.occupied,
   run(a,text){pursue(a,text)},map:{roomOf:a=>roomAt(a.x,a.z),project:world.project,sees:world.sees}});
 // The front door from indoors, the other half of yard/door.js.
 s.door=makeHomeDoor({s,world,nav,season:outing.season,play:outing.pranks.play,busy:()=>!!modal||outing.busy()||games.busy()||!!games.only(),hush:()=>announce('')});
 s.door.out=()=>outing.click('go-out');
 // The prints of dirty paws and the way to the bath, see home-mud.js.
 const muddy=makeHomeMud({s,world,nav,fun,sound,noise:outing.pranks.play,season:outing.season,busy:()=>!!modal||fun.busy()});
 // The later games of the flat, a file for each, see home/games.js and home/play.js.
 const games=s.games=makeHomePlay({s,world,nav,outing,artFamily:()=>artFamily,sound,fun,toys,nooks,antics,say:announce,go:navigate,locate:location,shelf:()=>fun.shelf(true),
   halt(all){if(all)stopMoving();else{route=[];walkingTo='';s.speed=0}},paused:()=>!!modal||outing.showing()||!$('trick-list').hidden,quiet:()=>outing.busy()});
 let pursuitUntil=0,pursuitRefresh=0,quarry=null;
 function seekWinter(){
   if(s.mode!=='chase'||s.role!=='dog'||!chase.moving())return;
   if(s.hideMode){chase.ability();return}
   pursuitUntil=time+4.3;pursuitRefresh=0;quarry=null;
   announce('За Винтером!',.78)
 }
 let kitchenHint=false,firstHint=false,hintAt=0,caught=0,barkIndex=-1,barkAge=1;
 const chase=makeChase(s,nav,world,sound,{
   resetFun(){fun.reset();nooks.reset();games.reset()},packFun:fun.pack,receiveFun:fun.receive,companionMusic:fun.companionMusic,
   menu,look:on=>social.look(on),play:()=>play(false),stop:stopMoving,modal:()=>modal,location,announce,hide,reveal,navigate,
   burst:p=>world.burst(p,time),
   track(seconds){trailExpiry=time+seconds;refresh=0}
 });
 function setFree(free){
   ball.reset();caught=0;toys.reset(free);
   $('caught').textContent='0';$('throw').hidden=!free;$('counter').hidden=free;
   if(free){
     s.mode='free';hintAt=time+5.2;bones.forEach(b=>b.found=true);
     announce('Нажми на игрушку или корзинку!',3.3)
   }
 }
 // Lili at home without a cat and without another player has what she has in the free run: the
 // basket with the toys, the ball, the projector. `s.basket` says that it stands there.
 // The others would not see any of it, so it is put away when somebody comes in, and not out of her mouth.
 // Only a moment later: a friend who changes his hero is not there for as long as that.
 let shared=0;
 function leisure(){
   if(s.mode!=='chase'){s.basket=false;return}
   const h=s.house,on=!!h&&h.hero==='dog'&&!h.paired()&&!h.crew.company();
   if(!on)shared=time;else if(!s.basket&&time-shared<.7)return;
   if(on===!!s.basket||!on&&h&&h.hero==='dog'&&!s.activity&&(s.carry||s.projecting||toys.state().flight))return;
   s.basket=on;ball.reset();toys.reset(on);caught=0;$('caught').textContent='0'
 }
 function throwBall(){
   if(s.mode!=='free'&&!s.basket||modal||s.carry||toys.busy())return;
   toys.light.reset();toys.cancel();
   route=[];walkingTo='';s.heading=Math.PI-s.yaw;
   ball.launch(s.p,s.yaw);sound.play('tap');announce('Лови!',.83)
 }
 const pressed=new Set();
 const pending=()=>bones.filter(b=>!b.found);
 const remaining=()=>pending().map(b=>({x:b.x,z:b.z}));
 const path=()=>nav.path(s.p,remaining());
 const nearestWalkable=p=>nav.valid(p.x,p.z,.25);
 // Change the hiding places between rounds, preserving the current round on reload.
 let round=0;
 const extra={
   lounge:[[-1.34,-1.76],[-.09,-4.06]],
   hall:[[.21,3.43],[.25,4.38]],
   kitchen:[[4.03,-1.17],[4.69,-3.91]],
   playroom:[[7.49,-2.61],[8.72,-4.52]],
   balcony:[[4.15,-5.35],[3.19,-6.09]]
 };
 for(const b of bones)b.spots=[[b.x,b.z],...extra[b.room]];
 function placeBones(n){
   round=n;
   for(const b of bones){
     const [x,z]=b.spots[n];
     b.x=x;b.z=z;b.g.position.set(x,.4,z);b.halo.position.set(x,.028,z)
   }
 }
 const joy={x:0,y:0};let finger=null,drag=null,walkingTo='',timer=0,frame,previous=0;
 // The previous room had a different doorway. Keep collected bones if an
 // old save now lands inside the partition or the relocated furniture.
 if(save?.p&&save.p.x>=6.25&&save.p.x<10.05&&save.p.z<0&&save.p.z>=-5.4&&!nearestWalkable(save.p)){
   save.p={x:8.15,z:-2.7};
 }
 if(!save||!save.p||!nearestWalkable(save.p)||!roomAt(save.p.x,save.p.z)||!Number.isFinite(save.yaw)||!Array.isArray(save.found)||save.found.length>=5)save=null;
 function remember(){
   if(s.mode!=='play')return;
   const st={round,p:{x:s.p.x,z:s.p.z},yaw:s.yaw,found:bones.filter(b=>b.found).map(b=>b.room)};
   if(!nearestWalkable(st.p))return;
   save=st;
   try{localStorage.setItem(key,JSON.stringify(st))}catch(e){}
 }
 function erase(){
   save=null;try{localStorage.removeItem(key)}catch(e){}
 }
 function stopMoving(){
   fun.cancel();pursuitUntil=0;follow.reset();pressed.clear();if(drag&&drag.own)touching(2,drag.x,drag.y);finger=drag=null;joy.x=joy.y=0;$('thumb').style.transform='';
   route=[];trail=[];s.speed=0;walkingTo='';showTrailUntil=trailExpiry=0;
 }
 function hide(){
   if(modal==='invite'&&s.mode==='menu')chase.close();
   $('panel').classList.remove('lobby')
   $('overlay').hidden=true;modal='';$('panel').classList.remove('map');
   for(const el of ['view-door','guide','break','win','map-view','invite','finish'])$(el).hidden=true;
   previous=0;
 }
 function reveal(id){
   stopMoving();hide();announce('');modal=id;
   $('overlay').hidden=false;$(id).hidden=false;
   $('close').hidden=id==='view-door'||id==='win'||id==='finish';
   $('panel').classList.toggle('map',id==='map-view');$('panel').scrollTop=0;
   if(id==='view-door')return;
   if(id==='break'){
     // Whoever plays alone finds the others from here, and does not have to look for the first screen.
     const b=$('yard-crew'),duo=s.mode==='chase'&&!chase.visiting(),alone=duo?chase.training():!outing.party()&&!chase.visiting();
     if(duo||alone)b.hidden=!alone;
     outing.crewButton(alone)
   }
   if(id==='finish'){$('rematch').focus({preventScroll:true});return}
   if(id==='map-view'&&s.mode==='yard')outing.map($('map-view'));
   else if(id==='map-view')showMap($('map-view'),s.p,remaining(),gotoRoom,s.mode==='free'||s.basket?toys.targets():null,s.house?{all:party.list()}:s.stroll?{cat:s.role==='cat',other:s.other}:null);
   // A ring round the cross would be the brightest thing in the window for two.
   $(id==='win'?'again':id==='break'?'resume':id==='guide'?'ok':id==='invite'?'panel':'close').focus({preventScroll:true});
 }
 function menu(){
   spectatorInvite.close();spectator.close();outing.close();social.left();outing.atMenu();
   remember();stopMoving();hide();chase.close();fun.reset();nooks.reset();games.reset();s.fun=s.slung=null;s.mode='menu';s.mud.reset();ball.reset();toys.reset(false);$('cover').hidden=false;$('hud').hidden=true;gifts.draw();setTimeout(gifts.wake,600);
   document.body.classList.remove('in-game');
 }
 function guestDoor(){
   document.body.classList.add('viewer-only');
   reveal('view-door')
 }
 function watchGame(){
   const id=viewer||chase.room();
   if(!id)return;
   menu();announce('');spectator.open(id)
 }
 function exitScreen(){
   menu();if(viewer)guestDoor();else chase.open()
 }
 function score(){
   s.count=bones.filter(b=>b.found).length;$('count').textContent=String(s.count);
 }
 function location(){
   const r=roomAt(s.p.x,s.p.z);
   if(!r)return;
   s.room=r.id;$('room').textContent=r.name;
 }
 function play(restore,next=false){
   // When accepting the invitation, hide the lobby without closing its socket.
   if(modal==='invite')modal='';
   stopMoving();hide();
   const data=restore&&save;
   fun.reset();nooks.reset();games.reset();placeBones(next?(round+1)%3:data&&[1,2].includes(data.round)?data.round:0);
   barkAge=1;s.bark=0;s.mode='play';s.p={x:0,y:.018,z:-2.15};s.yaw=Math.PI/2;
   if(data){s.p.x=data.p.x;s.p.z=data.p.z;s.yaw=data.yaw}
   s.heading=Math.PI-s.yaw;s.tilt=0;resetJump(s);s.floor=.018;
   for(const b of bones)b.found=!!data&&data.found.includes(b.room);
   score();location();setFree(false);
   uncover();
   announce(data?'Ищем дальше!':'Найди 5 золотых косточек!',3.6);
 }
 function gotoRoom(id){
   hide();
   const r=rooms.find(a=>a.id===id);
   if(!r)return;
   // A game of the flat that has him just now lets go of him first, as for a finger on the floor: «Бегу!» shall be true.
   if(games.busy()&&!games.only())games.rules.stop();
   if((s.mode==='free'||s.basket)&&toys.inRoom(id))return;
   const spaced=s.stroll&&(id==='wc'||id==='bath');
   const side=s.role==='cat'?1:-1,row=party.girl()||s.house&&s.house.hero==='red'?-1:1;
   // Leave the other side of the roll or tub free for a friend's paw.
   const target=spaced?(id==='wc'?{x:side*row<0?4.80:4.56,z:2.62+side*.245}:
     {x:r.x+.31*side*row,z:2.62+side*.20}):pending().find(b=>b.room===id)||r;
   navigate(target,r.name);sound.play('hint');
 }
 function navigate(p,name=''){
   nooks.free();games.free();fun.cancel();pursuitUntil=0;toys.cancel();
   const way=(s.mode==='chase'?chase.nav():nav).path(s.p,[p]);
   if(!way.length)return;
   if(p.stance)way.push(p);
   route=way;walkingTo=name;trailExpiry=0;
   if(name)announce('Бегу! '+name,1.25);
 }
 function woof(){
   if(!modal&&games.voice())return;
   if(!modal&&s.mode==='chase'){
     chase.speak();
     if(s.basket){if(s.carry)toys.react();else if(!toys.light.chase()&&ball.position())navigate(ball.position(),'Мячик')}
     return
   }
   if(modal||!['play','free'].includes(s.mode))return;
   if(s.carry&&!toys.light.active())toys.react();
   if(barkAge>.62){barkAge=0;barkIndex++;sound.play('bark',barkIndex,1,nooks.inside('dog'))}
   trailExpiry=time+9;refresh=0;showTrailUntil=time+.89;
   // In a nook it is only the voice: the ball can wait.
   if(nooks.busy()||toys.light.chase()||s.carry)return;
   if(s.mode==='free'&&ball.position()){navigate(ball.position(),'Мячик');return}
   if(pending().length)announce('Иди по золотому следу!',2);
   else{world.burst(s.p,time);announce('Гав-гав!',1.05)}
 }
 function jump(){
   if(!modal&&(nooks.knock()||games.jump()))return;
   if(modal||s.mode==='menu'||s.mode==='chase'&&!chase.moving()||s.air||toys.busy()||fun.busy()||s.room==='playroom'&&s.floor>.6)return;
   if(party.girl()){party.hop();return}
   if(prepareJump(s,s.role==='cat')){
     toys.cancel();fun.cancel();sound.play('spring',s.role==='cat'?1:0);
     if(s.mode==='chase')chase.send()
   }
 }
 function checkItems(){
   for(const b of bones){
     if(b.found||Math.hypot(s.p.x-b.x,s.p.z-b.z)>.438)continue;
     b.found=true;score();world.burst(b,time);sound.play('found',s.count-1);refresh=0;trailExpiry=0;
     if(s.count===5){
       erase();s.mode='win';sound.play('win');reveal('win');return
     }
     remember();
     announce(['','Есть первая!','Так держать!','Лили на верном пути!','Осталась одна!'][s.count],1.7)
   }
 }
 function tick(dt,x,z){
   if(modal||s.mode==='menu'||s.mode==='win')return;
   if(toys.busy()||fun.busy())x=z=0;
   const dash=s.mode==='chase'&&s.role==='cat'&&s.dash>0;
   if(dash&&!fun.busy()&&Math.hypot(x,z)<.1){x=Math.sin(s.heading);z=Math.cos(s.heading)}
   const n=Math.hypot(x,z);s.speed=Math.min(n,1);
   if(n>.015){
     s.heading+=turn(s.heading,Math.atan2(x,z))*(1-Math.exp(-21*dt));
     if(n>1){x/=n;z/=n}
   }
   if(s.mode!=='chase'){barkAge+=dt;s.bark=sound.pulse(barkIndex,barkAge)}
   const p=s.p,ox=p.x,oz=p.z;
   const cat=s.mode==='chase'&&s.role==='cat';
   if(leapStep(s,p,dt,cat))sound.play('leap',+cat);
   const stride=dt*driveScale(s,cat)*(dash?3.76:party.girl()?paces.girl:cat?2.18:2.42)*games.speed();
   s.floor=(s.mode==='chase'?chase.nav():nav).move(p,x*stride,z*stride);
   // Keep Lili below the slats when jumping onto the lower bunk.
   if(s.room==='playroom'&&s.floor>.6&&p.y>.65){p.y=.65;s.v=Math.min(0,s.v)}
   if(!roomAt(p.x,p.z)){p.x=ox;p.z=oz}
   if(s.air&&p.y<=s.floor&&s.v<-.9)sound.play('land',+cat,s.floor>.1?.54:1);
   settle(s,p);
   const moved=Math.hypot(p.x-ox,p.z-oz);
   if(moved<.00002&&!s.air)s.speed=0;
   const r=roomAt(p.x,p.z);if(r&&r.id!==s.room)location();
   // Not behind the curtain of the yard: whoever is called there would win at home and never arrive.
   // In the middle of a round nobody picks up bones or toys on the run.
   if(s.mode==='play'&&!outing.busy()&&!games.only())checkItems();
   if((s.mode==='free'||s.basket)&&!games.only()&&!games.full()){
     toys.tick(dt);
     if(!kitchenHint&&s.room==='kitchen'&&s.speed===0&&!route.length&&time>tipUntil&&!games.busy()&&!ball.position()&&!toys.light.active()){
       kitchenHint=true;announce('Нажми на проектор над диваном!',3.2);
     }
     if(!firstHint&&time>hintAt&&!modal&&!ball.position()&&!s.carry&&!route.length&&s.room==='lounge'&&time>tipUntil&&!games.busy()){
       firstHint=true;announce('Нажми на гитару на диване!',3.4);
     }
   }
   if((s.mode==='free'||s.basket)&&ball.tick(dt,p)){
     $('caught').textContent=String(++caught);
     world.burst(p,time);sound.play('found',caught);s.bark=1;announce('Поймала!',1.5);
   }
 }
 const down=(...keys)=>keys.some(k=>pressed.has(k))?1:0;
 // The stick half way for whoever has only keys: with Shift one creeps. In the games for two Shift is something else.
 const creep=()=>s.mode!=='chase'&&down('ShiftLeft','ShiftRight')?.5:1;
 function drive(dt){
   if(modal||s.mode==='watch'||s.mode==='menu'||s.mode==='win'||s.mode==='chase'&&!chase.moving())return;
   if(fun.wash.busy()){s.speed=0;return}
   const a=(down('ArrowRight','KeyD')-down('ArrowLeft','KeyA'))*creep()+joy.x;
   const f=(down('ArrowUp','KeyW')-down('ArrowDown','KeyS'))*creep()-joy.y;
   const yaw=down('KeyE')-down('KeyQ');
   if(yaw){toys.unpan();follow.orbit(yaw*dt*2.4)}
   // In a nook the stick wriggles, and only a long push leads out.
   if(nooks.steer(a,f,dt)){if(a||f||nooks.stays())pursuitUntil=0;tick(dt,0,0);return}
   // A game has my hero, or it wants the raw stick. The lens follows where he is led.
   if(games.steer(a,f,dt)){
     pursuitUntil=0;route=[];walkingTo='';const on=s.speed>.2;
     follow.update(dt,on?Math.sin(s.heading):0,on?Math.cos(s.heading):0,drag||yaw||s.games.close(),on);return
   }
   if(a||f){antics.call();nooks.call();games.call();pursuitUntil=0;fun.cancel();toys.cancel();route=[];walkingTo='';if(s.mode==='chase')chase.manual()}
   if(pursuitUntil&&time>=pursuitUntil){pursuitUntil=0;route=[]}
   const prey=s.house&&quarry||s.other;
   if(s.stroll&&pursuitUntil&&Math.hypot(s.p.x-prey.x,s.p.z-prey.z)<.82){
     pursuitUntil=0;route=[];s.heading=Math.atan2(prey.x-s.p.x,prey.z-s.p.z)
   }
   if(time<pursuitUntil&&time>=pursuitRefresh){
     pursuitRefresh=time+.22;route=nav.path(s.p,[prey]);
     if(!s.air&&s.floor<.11&&prey.y>.37&&Math.hypot(prey.x-s.p.x,prey.z-s.p.z)<1.02&&!party.girl())jump();
     if(s.air||s.floor>.11)route=[{x:prey.x,z:prey.z}]
   }
   const view=s.activity?0:follow.basis(a,f);
   let x=Math.cos(view)*a+Math.sin(view)*f,z=Math.sin(view)*a-Math.cos(view)*f;
   while(route.length&&Math.hypot(route[0].x-s.p.x,route[0].z-s.p.z)<(route[0].stance?.025:.058))route.shift();
   if(route.length){
     const b=route[0],d=Math.hypot(b.x-s.p.x,b.z-s.p.z);
     x=(b.x-s.p.x)/d;z=(b.z-s.p.z)/d;

   }else if(walkingTo){
     if(s.follow&&(s.room==='wc'||s.room==='bath'))follow.frameObject(Math.PI);
     announce(walkingTo,1.17);walkingTo='';
   }
   follow.update(dt,x,z,drag||yaw,!!walkingTo);
   tick(dt,x,z);
   const scent=time<trailExpiry||s.mode==='chase'&&chase.lastHint();
   if(time>refresh&&scent){refresh=time+.33;trail=s.mode==='chase'?chase.trail():path()}
   if(!scent&&trail.length)trail=[];
   if(a||f||drag||yaw||route.length)showTrailUntil=0;
   if(time<showTrailUntil&&trail.length){
     const p=trail.find(q=>Math.hypot(q.x-s.p.x,q.z-s.p.z)>.21)||trail[0];
     s.yaw+=turn(s.yaw,Math.atan2(p.x-s.p.x,s.p.z-p.z))*(1-Math.exp(-5.4*dt))
   }
   if(time>timer&&s.mode==='play'&&!s.air){timer=time+1.8;remember()}
 }
 function animate(ms){
   frame=requestAnimationFrame(animate);
   if(!previous)previous=ms-16;
   const elapsed=(ms-previous)*.001;
   if((modal||s.mode==='menu')&&elapsed<1/31)return;
   previous=ms;
   const dt=Math.min(.085,elapsed);time+=dt;
   // Her dirty paws, in the yard and at home, see yard/mud.js.
   s.mud.frame(dt);world.dog.mud(s.mud.seen,.06*(world.dog.feet[2].y-world.dog.feet[3].y),.02*(world.dog.feet[3].z-world.dog.feet[2].z));
   outing.door();
   if(s.mode==='yard'){
     if(antics.on())antics.close();
     outing.frame(dt,{a:(down('ArrowRight','KeyD')-down('ArrowLeft','KeyA'))*creep()+joy.x,
       f:(down('ArrowUp','KeyW')-down('ArrowDown','KeyS'))*creep()-joy.y,yaw:down('KeyE')-down('KeyQ'),drag:!!drag});
     world.street.ahead(dt);
     if(time>tipUntil&&$('tip').textContent)$('tip').textContent='';
     return
   }
   if(s.mode==='chase')chase.frame(dt,Math.min(.3,elapsed));
   leisure();
   if(antics.on()&&!chase.visiting()&&!nooks.films()&&!games.films())antics.close();
   antics.frame(modal?0:dt,!!modal);nooks.tick(modal?0:dt);
   games.frame(dt,(down('ArrowRight','KeyD')-down('ArrowLeft','KeyA'))*creep()+joy.x,(down('ArrowUp','KeyW')-down('ArrowDown','KeyS'))*creep()-joy.y);
   const viewing=s.mode==='watch';
   const live=viewing&&spectator.frame(dt,!!drag);
   const active=!modal&&!document.hidden&&(s.mode==='play'||s.mode==='free'||s.mode==='chase'&&chase.active());
   if(active){settleTimers(s,dt);if(s.mode==='chase'&&!s.house)settleTimers(s.other,dt)}
   if(s.door.busy())follow.basis(0,0);
   else if(!viewing){const n=Math.ceil(dt/.017);for(let i=0;i<n;i++)drive(dt/n)}
   if(time>tipUntil&&$('tip').textContent)$('tip').textContent='';
   fun.update(active||live?dt:0,active&&!toys.busy()&&(s.mode!=='chase'||chase.moving()));
   s.door.frame(modal?0:dt,Math.min(1,Math.hypot(joy.x,joy.y)+down('ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyW','KeyA','KeyS','KeyD')),!viewing&&s.mode!=='menu'&&s.mode!=='win');
   const visible=$('counting').hidden;
   muddy.frame(modal?0:dt,!!modal);
   const contact=visible&&world.render(s,dt,time,nav,route.length?route:trail.length?trail:muddy.trail(),ball.position());
   pawsteps(s,contact,(active||live)&&visible&&elapsed<.32)
 }
 function bind(id,fn){
   $(id).onclick=()=>{sound.unlock();if(!['jump','play-object','woof','counter','sound','fetch','toss'].includes(id))sound.play('tap');if(!outing.click(id))fn()}
 }
 bind('play-object',()=>fun.use());
 bind('duo',()=>social.open());
 const gifts=makeGifts({sound,play:()=>social.open(),book:outing.gifts,season:()=>outing.season(),free:()=>s.mode==='menu'&&!modal&&!outing.busy()&&!waits()});
 // «Кто играет?» may stay open over night as well: a new page takes nothing from anybody there, unless he waits for a place or writes his name.
 const waits=()=>{const l=social.link();return !!l&&!!(l.line()||l.place())||social.showing()&&/^input$/i.test((document.activeElement||{}).tagName||'')};
 bind('spectate',watchGame);bind('view-start',watchGame);
 bind('view-dog',()=>spectator.choose('dog'));bind('view-cat',()=>spectator.choose('cat'));
 bind('view-exit',exitScreen);
 bind('viewer-share',()=>spectatorInvite.show(chase.room()));
 bind('viewer-lobby',()=>spectatorInvite.show(chase.room()));
 bind('seat-cat',chase.switchSeat);bind('seat-dog',chase.switchSeat);
 bind('change-game',chase.changeGame);bind('next-game',chase.changeGame);
 bind('walk',()=>chase.variant(false,true));bind('race',()=>chase.variant(false));bind('hide-seek',()=>chase.variant(true));
 // A walk is there where everybody is, and the arrow leads there too.
 for(const id of ['together','hall-back','in-yard'])bind(id,()=>{if(s.mode==='chase')menu();else hide();social.open()});
 bind('practice-cat',()=>chase.practice(true));bind('power',chase.ability);bind('watch',chase.watch);
 bind('host',()=>chase.online(true));bind('join',()=>chase.online(false));bind('copy',chase.copy);
 bind('practice',chase.practice);bind('rematch',chase.rematch);bind('leave',menu);
 function findFriend(){
   if(!chase.moving())return;
   if(Math.hypot(s.p.x-s.other.x,s.p.z-s.other.z)<.97){woof();return}
   pursue(null,s.role==='cat'?'Бегу к Лили!':'Бегу к Винтеру!')
 }
 // `a`: one of the friends at home, else the other one of the game for two.
 function pursue(a,text){
   // Whoever sits in a nook comes out for it.
   nooks.free();pursuitUntil=time+9;pursuitRefresh=0;quarry=a;walkingTo='';fun.cancel();announce(text,1.5)
 }
 bind('tags',()=>s.stroll?findFriend():s.role==='cat'?woof():seekWinter());bind('center',center);
 bind('camera-mode',()=>{
   s.follow=!s.follow;follow.reset();cameraLabel();
   try{localStorage.setItem('lili.3d.camera',s.follow?'follow':'free')}catch(e){}
   if(s.follow)center()
 });
 // The cards of «Играть одному», see lobby.js. That window opens everywhere: out of the yard or the flat of
 // the others, also from behind the curtain, one goes by way of the menu. Whoever waits may be at it already.
 function alone(mode,go){
   const among=outing.party();social.close();
   if(s.mode===mode&&!among)return;
   if(s.mode!=='menu'||among)menu();
   go()
 }
 bind('start',()=>alone('play',()=>play(true)));bind('again',()=>play(false,true));bind('home',menu);
 bind('roam',()=>{hide();setFree(true)});
 bind('free',()=>alone('free',()=>{play(false);setFree(true)}));
 bind('throw',throwBall);bind('fetch',()=>toys.seek());bind('toss',toys.toss);
 bind('sound',()=>{muted=!muted;setSound();sound.unlock();sound.play('tap')});
 bind('pause',()=>{remember();reveal('break')});bind('help',()=>reveal('guide'));
 bind('atlas',()=>reveal('map-view'));bind('close',hide);bind('how',()=>reveal('guide'));
 bind('ok',hide);bind('resume',hide);bind('woof',woof);bind('counter',woof);bind('jump',jump);
 window.addEventListener('keydown',e=>{
   const key=e.code;
   if(social.showing()){if(key==='Escape')social.close();return}
   if(!$('viewer-invite').hidden){if(key==='Escape')spectatorInvite.close();return}
   if(s.mode==='watch'){
     if(e.metaKey||e.ctrlKey||e.altKey)return;
     if(key==='Escape')exitScreen();
     if(key==='Digit1'||key==='ArrowLeft')spectator.choose('dog');
     if(key==='Digit2'||key==='ArrowRight')spectator.choose('cat');
     return
   }
   if(modal==='view-door')return;
   if(!$('trick-list').hidden){
     if(key==='Escape')fun.shelf(false);
     return
   }
   if(!modal&&fun.wash.busy()){
     if(key==='Escape')fun.wash.close();
     return
   }
   if(!modal&&key==='Escape'&&s.activity){fun.leave();return}
   if(key==='Escape'){
     if(outing.escape())return;
     if(modal){if(!['win','finish'].includes(modal))hide()}else if(s.mode!=='menu')reveal('break');return
   }
   // On the first screen there is one thing to do, and Enter does it. A button with the focus answers by itself.
   if(s.mode==='menu'&&!modal&&!outing.busy()&&(key==='Enter'||key==='NumpadEnter')&&!e.repeat){
     const at=document.activeElement;
     if(!at||at.tagName!=='BUTTON'||!at.offsetWidth){e.preventDefault();$('duo').click()}
     return
   }
   if(modal||s.mode==='menu'||outing.showing())return;
   if(!e.metaKey&&!e.ctrlKey&&!e.altKey&&outing.play.padKey(key,true,e.repeat)){e.preventDefault();return}
   if(['KeyW','KeyA','KeyS','KeyD','KeyQ','KeyE','KeyC','KeyZ','ShiftLeft','ShiftRight','KeyV','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space','KeyB','KeyM','KeyX','KeyF','KeyT','KeyR','KeyG','Enter'].indexOf(key)<0||e.metaKey||e.ctrlKey||e.altKey)return;
   // Enter on a button that has the focus is a press on that very button.
   if(key==='Enter'&&document.activeElement&&document.activeElement.tagName==='BUTTON'&&document.activeElement.offsetWidth)return;
   e.preventDefault();pressed.add(key);if(e.repeat)return;
   if(s.mode==='yard'){outing.key(key);return}
   if(s.mode==='chase'){
     if(key==='ShiftLeft'||key==='ShiftRight')chase.ability();
     if(key==='KeyV')chase.watch()
   }
   if(key==='KeyZ')outing.click('yard-prank');
   if(games.key(key))return;
   if(key==='KeyX'&&!party.girl()){
     if(!$('trick-hit').hidden)fun.hit();
     else if(!$('play-object').hidden)fun.use()
   }
   if(key==='KeyC')center();
   if(key==='KeyT')toys.seek();if(key==='KeyR'&&s.carry)toys.toss();
   if(key==='KeyF')throwBall();if(key==='Space')jump();if(key==='KeyB')woof();if(key==='KeyM'&&(s.mode!=='chase'||s.stroll))reveal('map-view')
 });
 window.addEventListener('keyup',e=>{pressed.delete(e.code);if(outing.play.padKey(e.code,false))return;if(s.mode==='yard')outing.keyup(e.code);else games.keyup(e.code)});
 function stroll(x,y){
   const p=world.groundPoint(x,y);
   if(p&&roomAt(p.x,p.z)&&Math.hypot(s.p.x-p.x,s.p.z-p.z)<7.1)navigate(p)
 }
 // The finger on the picture belongs to a game that wants it, see finger() in yard/games.js.
 function touching(phase,x,y,dx=0,dy=0){
   if(s.mode==='watch'||modal&&phase!==2)return false;const q={x,y,dx,dy,travel:drag?drag.travel:0};
   return !!(s.mode==='yard'?outing.finger(phase,q):games.finger(phase,q))
 }
 function input(type,id,x,y,target){
   if(fun.wash.busy()&&s.mode!=='watch'){
     if(type!==0||target===$('world'))fun.wash.pointer(type,id,x,y);
     return
   }
   if(type===0){
     if(modal||s.mode==='menu'||s.mode==='chase'&&!chase.moving())return;
     if(target.closest('#stick')){
       finger=id;route=[];pursuitUntil=0;
     }else if(target===$('world')){
       // A palm or a second hand on the picture does not take it from the finger that is drawing for a game just now.
       if(drag&&drag.own&&drag.travel>24&&performance.now()-drag.at<250)return;
       drag={id,x,y,travel:0,at:-1e4};drag.own=touching(0,x,y);
     }else return;
   }
   if(id===finger){
     const b=$('stick').getBoundingClientRect(),r=b.width*.36;
     const dx=x-b.left-b.width*.5,dy=y-b.top-b.height*.5;
     const k=type===2?0:1/Math.max(r,Math.hypot(dx,dy));
     joy.x=dx*k;joy.y=dy*k;
     if(Math.hypot(joy.x,joy.y)<.1)joy.x=joy.y=0;
     $('thumb').style.transform='translate('+(joy.x*r)+'px,'+(joy.y*r)+'px)';
     if(type===2)finger=null;
   }else if(drag&&id===drag.id){
     if(type===1){
       toys.unpan();const dx=x-drag.x,dy=y-drag.y;drag.travel+=Math.abs(dx)+Math.abs(dy);if(Math.abs(dx)+Math.abs(dy)>2)drag.at=performance.now();
       if(drag.own){touching(1,x,y,dx,dy)}
       else if(s.mode==='yard')outing.orbit(dx,dy);
       else{follow.orbit(-dx*.006);s.tilt=clamp(s.tilt+dy*.004,-.47,.72)}
       drag.x=x;drag.y=y
     }else if(type===2){
       // A game has had this finger: a short touch is still a tap, unless it was all the game wanted.
       if(drag.own&&(touching(2,x,y)||drag.travel>=8)){drag=null;return}
       if(drag.travel<8&&!modal&&s.mode!=='watch'){
         if(s.mode==='yard'){drag=null;outing.tap(x,y);return}
         if(s.mode==='chase'&&!chase.moving()){drag=null;return}
         const own=games.tap(x,y);if(own){drag=null;if(own!==true)stroll(x,y);return}
         if(nooks.tap(x,y,true)){drag=null;return}
         if(!party.girl()&&fun.tap(x,y)){drag=null;return}
         if(s.house&&party.tap(x,y)){drag=null;return}
         if(s.mode==='chase'&&chase.tap(x,y)){drag=null;return}
         if(s.stroll&&!s.house&&world.hitWinter(x,y,s.other)){drag=null;findFriend();return}
         if(s.mode==='chase'&&!s.house&&!s.hideMode&&s.role==='dog'&&world.hitWinter(x,y,s.other)){drag=null;seekWinter();return}
         if(toys.pick(x,y)){drag=null;return}
         const item=world.pick(x,y,ball.position());
         if(item){drag=null;navigate(item);return}
         if(nooks.tap(x,y)){drag=null;return}
         if(outing.tapDoor(x,y)){drag=null;return}
         stroll(x,y)
       }
       drag=null;
     }
   }
 }
 if(window.PointerEvent){
   ['pointerdown','pointermove','pointerup','pointercancel'].forEach((name,i)=>{
     window.addEventListener(name,e=>input(Math.min(2,i),e.pointerId,e.clientX,e.clientY,e.target));
   })
 }else{
   ['touchstart','touchmove','touchend','touchcancel'].forEach((name,i)=>{
     window.addEventListener(name,e=>{
       for(let j=0;j<e.changedTouches.length;j++){
         let t=e.changedTouches[j];input(Math.min(2,i),t.identifier,t.clientX,t.clientY,t.target)
       }
       if((e.target===$('world')||e.target.closest('#stick'))&&!enlarged())e.preventDefault()
     },{passive:false})
   });
   ['mousedown','mousemove','mouseup'].forEach((name,i)=>window.addEventListener(name,e=>input(i,-1,e.clientX,e.clientY,e.target)))
 }
 function reset(){stopMoving();if(s.mode==='yard')outing.keyup();else games.keyup();remember();previous=0}
 window.addEventListener('blur',reset);window.addEventListener('pagehide',reset);
 window.addEventListener('resize',world.resize);
 document.addEventListener('visibilitychange',()=>{
   sound.setEnabled(!muted&&!document.hidden);
   if(document.hidden){cancelAnimationFrame(frame);reset()}else{cancelAnimationFrame(frame);frame=requestAnimationFrame(animate)}
 });
 // Another app or a call has stopped the sound of an iPad: the next touch anywhere brings it back, the stick as well as a button.
 window.addEventListener('touchend',()=>sound.unlock(),{capture:true,passive:true});
 // The device has taken the graphics away. It says so when they are back, but Safari often never does: then the
 // page is loaded anew without that word, only not while it lies in the background. Twice within half a minute
 // is too much for this device: a button instead of a page that turns in a circle.
 let lost=0;const again='lili.3d.lost';
 function reopen(){
   clearTimeout(lost);
   if(document.hidden){lost=setTimeout(reopen,1000);return}
   let last=0;const now=Date.now();
   try{last=+sessionStorage.getItem(again)||0;sessionStorage.setItem(again,String(now))}catch(e){}
   if(now>=last&&now-last<30000)$('loading').innerHTML='<p>Лили присела отдохнуть.</p><button class="cta" onclick="window.location.reload()">Играть дальше</button>';
   else window.location.reload()
 }
 $('world').addEventListener('webglcontextlost',e=>{e.preventDefault();reset();$('loading').textContent='Возвращаемся домой…';$('loading').hidden=false;clearTimeout(lost);lost=setTimeout(reopen,4000)});
 $('world').addEventListener('webglcontextrestored',reopen);
 setSound();menu();
 // Links for visiting a room in free play never replace the saved treasure hunt.
 const visit=new URLSearchParams(window.location.search).get('room');
 const query=new URLSearchParams(window.location.search);
 if(viewer)guestDoor();
 else if(!visit&&!query.has('yard')&&(yard.linked||yard.first)&&!(chase.family&&(interrupted()||['walk','hide','chase'].some(k=>query.has(k))))){if(!outing.gifts.first())social.open()}
 else if(chase.family&&!visit)chase.open();
 else if(chase.guest)chase.open(chase.guest,chase.guestHide);
 else if(query.has('walk'))chase.open('',false,true);
 else if(query.has('hide')||query.has('chase'))chase.open('',query.has('hide'));
 else if(['kitchen','playroom','bath','wc'].includes(visit)){
   play(false);setFree(true);
   const kitchen=visit==='kitchen';
   const wet=visit==='wc'||visit==='bath';
   const [x,z,yaw,tilt,heading]=wet?[visit==='wc'?4.48:2.5,2.064,Math.PI,.025,0]:kitchen?[4.45,-2.55,-.39,-.35,-.98]:[8.78,-1.97,Math.PI,-.18,0];
   Object.assign(s,{p:{x,y:.018,z},yaw,tilt,heading});
   location();kitchenHint=kitchen;
   announce(wet?(visit==='wc'?'Нажми на рулон!':'Нажми на утёнка в ванне!'):kitchen?'Нажми на проектор над диваном!':'Запрыгни на нижний ярус!',3.2);
 }
 if(!viewer&&(chase.family||chase.guest)&&query.get('play')==='1'){
   history.replaceState(null,'',window.location.pathname+'?mode='+ (query.get('mode')==='walk'?'walk':query.get('mode')==='race'?'race':'hide') + window.location.hash);
   chase.online(chase.family?.[1]==='winter',true);
   const unlock=()=>sound.unlock();
   window.addEventListener('touchend',unlock,{once:true});
   window.addEventListener('mousedown',unlock,{once:true});
   window.addEventListener('keydown',unlock,{once:true});
 }
 if(!viewer&&query.has('yard'))outing.open();
 if(DEBUG) window.liliTest={games,muddy,outing,social,chase,party,antics,nooks,fun,drive,toys,placeBones,ball,tick,position:()=>({...s.p}),path,status:()=>({room:s.room,count:s.count,mode:s.mode}),nav,state:s,world,gotoRoom,location};
 world.render(s,.016,0,nav,[]);
 $('tools').hidden=false;$('loading').hidden=true;
 if(!document.hidden)frame=requestAnimationFrame(animate);
}
askTwins();
findHome().then(available=>{
 if(available===false){
   $('loading').innerHTML='<p>Не удалось открыть семейную комнату.</p><button class="cta" onclick="window.location.reload()">Обновить</button>';
   return
 }
 if(!viewer)initOutfit(artFamily);
 // The day is that of the site, and stays the same as long as this page is open.
 begin(asked&&asked[1]?'2026-12-'+asked[1]:'');startGame()
}).catch(e=>{
 $('loading').innerHTML='<p>Не удалось открыть 3D. Проверь, включён ли WebGL.</p><button class="cta" onclick="window.location.reload()">Попробовать ещё</button>';
 console.error(e)
});
