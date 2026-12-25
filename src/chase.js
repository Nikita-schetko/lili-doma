import {pointIcon} from './icon.js';
import {followJump,jumpSample,resetJump} from './leap.js';
import {connect,token} from './duo-link.js';
import {makeCompanion,makeRunner,makeHider,makeSeeker} from './chase-bot.js';
import {turn,navigation} from './navigation.js';
import {roomAt} from './world.js';
import {makeDuoView} from './duo-ui.js';
import {invitation,family,makeHall,changeSeat,lendSeat,ownSeat,lastSeat,interrupted} from './family-room.js';
import {hideouts,entrances,boxBlocks,clock,hideTime,prep,dashTime,dashWait,sniffTime,sniffWait,canTag,
  fraction,gap,closest,nearestByPath,nextBox,shortTrail,visibleBetween} from './race-rules.js';

const $=id=>document.getElementById(id);
const animal=cat=>({x:0,y:.018,z:cat?-1.05:-3.55,heading:0,speed:0,air:false,bark:0,floor:.018});
const compact=x=>Math.round(x*1000)/1000;

export function makeChase(s,nav,world,sound,ui){
  const view=makeDuoView(),checked=new Set();
  let aroundBoxes,awaitingHost=false,resume;
  // An address with a walk or a game in it counts until somebody comes by way of «Кто играет?».
  let linked=true;
  // Who is out in the common yard. It is asked for only as long as I have nobody here, see social.js.
  let looking=false,outside=[];
  const modeName=()=>stroll?'walk':hide?'hide':'race';
  const hall=makeHall(()=>{if(family){ui.menu();open()}},()=>{
    if(!started||ended||!link||awaitingHost)return null;
    return {...packet(),yaw:s.yaw,cooldown,heard}
  },m=>meet(m.cat==='ready'?'cat':'dog',m.mode),lookOut);
  let link,room='',role='',bot=false,runner,channel='',sample=null,received=0,pairedAt=0;
  let stroll=false,hide=false,round=1,tags=0,ms=clock+prep,cooldown=0,ended=false,again=false;
  let calls=0,heard=0,age=1,voice=1,started=false,running=false;
  let dash=0,sniff=0,swapped=false,selected=-1,nearest=-1,refresh=0,empty=-1;
  let meowAt=0,boostAt=0,hint=false,peek=0,celebrate=0;
  // The flat as a part of the common yard, see home-visit.js.
  let visiting=null;
  const isCat=()=>role==='cat',authority=()=>bot||isCat();
  const cat=()=>isCat()?s.p:s.other,dog=()=>isCat()?s.other:s.p;
  const paused=()=>!!ui.modal()&&!ended&&!(stroll&&ui.modal()==='map-view')||document.hidden;
  // Pause both clocks even when only one direction of the connection stalls.
  // Never echo the other player's pause bit back to them.
  const stalled=()=>!!sample&&Date.now()-received>1500;
  const counting=()=>hide&&s.boxIndex<0;
  const inBox=()=>hide&&s.boxIndex>=0;
  const moving=()=>running&&(hide?(isCat()?counting():inBox()):isCat()||cooldown<=1.05);
  const places=$('hide-places');
  const furniture=hideouts.map((h,i)=>h.kind?$('place-'+h.kind):null);
  furniture.forEach((b,i)=>{if(b)b.onclick=()=>choose(i)});
  function select(i){
    if(furniture[selected])furniture[selected].setAttribute('aria-pressed','false');
    selected=i;
    if(furniture[i])furniture[i].setAttribute('aria-pressed','true')
  }
  function lookOut(){
    const on=!!family&&!bot&&!visiting&&(started?channel==='waiting':hall.lonely());
    if(on!==looking){looking=on;outside=[];ui.look(on)}
    view.walkers(outside,started||channel==='waiting')
  }
  function walkers(list){if(looking){outside=list;lookOut()}}
  function close(){
    places.hidden=true;select(-1);
    if(visiting){const v=visiting;visiting=null;v.close()}
    const wasMatch=started;$('viewer-share').hidden=true;hall.close();resume=null;
    awaitingHost=false;link?.disconnect();link=null;sample=null;channel=role='';room='';
    calls=heard=0;age=voice=1;bot=started=running=ended=again=false;
    round=1;tags=cooldown=0;ms=clock+prep;
    if(wasMatch&&location.hash.startsWith('#duo='))history.replaceState(null,'',location.pathname+location.search);
    celebrate=0;$('hud').classList.remove('discovered');
    Object.assign(s,{role:'',stroll:false,hideMode:false,boxIndex:-1,watchDog:false,dash:0,sniff:0,revealBox:false});
    lookOut();view.reset()
  }
  function variant(isHide,walk=false){
    if(link)return;
    stroll=walk;hide=isHide;view.variantLabel(hide,false,stroll);
    if(family)hall.select(modeName())
  }
  // Somebody is there already, `who` as in peep.js: the free side is mine. `game`: the one that Winter has chosen.
  function meet(who,game='hide',atOnce=false){
    if(!family||!who){open();return}
    const both=who==='both',cat=who==='dog';
    if(!both)lendSeat(cat?'winter':'lili');
    open('',false,false,{t:'hall',cat:both?'play':cat?'here':who==='near'?'menu':'ready',dog:both?'play':cat?'ready':'here',mine:0,mode:game},atOnce)
  }
  // The button of «Кто играет?». Winter has chosen a game and waits: nothing is left to be asked.
  function enter(who){
    linked=false;
    // Whoever has come with a link for one game and has looked round the corner still finds his friend there.
    if(!family&&invitation&&location.hash.startsWith('#duo=')){open(invitation[1],!!invitation[2]);return}
    if(family&&!who)ownSeat();
    const atOnce=!!family&&who==='cat';
    meet(who,'hide',atOnce);
    if(atOnce)online(false,false,false)
  }
  function open(guest='',isHide=false,walk=false,seen=undefined,atOnce=false){
    close();
    if(family){
      const q=new URLSearchParams(linked?location.search:'');
      // A walk for two is only for old links and for one that was broken off.
      const mode=q.has('walk')?'walk':q.has('chase')?'race':q.get('mode')||interrupted();
      guest=family[1]==='lili'?family[2]:'';walk=mode==='walk';isHide=!walk&&mode!=='race'
    }
    room=guest;hide=isHide;stroll=walk;
    ui.reveal('invite');view.lobby(hide,guest,stroll);
    hall.open(modeName(),seen,atOnce)
  }
  // A walk without clock, score and a line of its own, for up to four from the common yard.
  // `v` leads the friends. For the toys there are still two sides: Lili and the others.
  function visit(v){
    close();visiting=v;stroll=true;hide=false;role=v.hero()==='dog'?'dog':'cat';
    begin()
  }
  function status(message){
    channel=message;
    lookOut();
    if(family){
      if(message==='full'||message==='offline'){
        const played=started;
        ui.menu();open();
        // Somebody was quicker at the door. The free side comes with the next word of the server, see meet().
        if(message==='full'&&!played)return;
        const el=$('hall-note');
        el.hidden=false;
        el.textContent=message==='full'?'Игра уже открыта в другом окне.':'Нет связи. Попробуй ещё раз.';
        return
      }
      if(message==='waiting'&&!started)hall.waiting();
      if(message==='paired')hall.paired()
    }
    if(message==='waiting')view.waiting(true,started);
    else if(message==='paired'||message==='full'||message==='offline'||started)view.waiting(false);
    if(message==='paired'){
      awaitingHost=!!family&&!isCat();
      if(!started&&!awaitingHost)begin();
      if(awaitingHost&&!started)$('connection').textContent='Винтер здесь!';
      received=0;sample=null;pairedAt=Date.now();
      if(!ended)view.banner(!hide&&ms>clock?String(Math.ceil((ms-clock)/1000)):'');
      return
    }
    const text={
      waiting:isCat()?'Ждём Лили…':'Ждём Винтера…',
      full:'Это место уже занято. Начните новую игру.',
      offline:'Нет связи с игрой. Можно потренироваться.',
      retry:'Восстанавливаю связь…'
    }[message]||'Подключаюсь…';
    $('connection').textContent=text;
    if(started&&!ended){ui.stop();s.other.speed=0;running=false;view.banner(text)}
    if(started&&ended)$('outcome').textContent=text;
    if(message==='offline'||message==='full'){
      $('share').hidden=true;$('choose').hidden=false;$('host').hidden=true
    }
  }
  function online(cat,automatic=false,explicit=true){
    if(link||document.hidden)return;
    if(automatic&&family){hall.autoJoin(()=>online(cat,false,false));return}
    const claimed=family&&hall.claim(explicit);
    role=cat?'cat':'dog';
    if(family){
      room=family[2];
      if(cat){
        stroll=claimed.mode==='walk';hide=claimed.mode==='hide';
        view.variantLabel(hide,false,stroll);
        round=1+parseInt(token().slice(0,7),16)
      }
      resume=claimed.game;
      if(resume&&cat)round=resume.r
    }else if(cat)room=token();
    view.connect(cat,room);status('connecting');
    link=connect(room,role,status,packet,receive,claimed?.peer,claimed?.take,family?hall.owns:undefined)
  }
  function begin(){
    ui.play();s.mode='chase';started=true;s.role=role;lookOut();
    if(hide&&!aroundBoxes)aroundBoxes=navigation(world.blocks.concat(boxBlocks));
    view.begin(isCat(),hide,stroll);
    world.bones.forEach(b=>b.found=true);
    reset(round);
    // Only a local, explicitly transferred tab can resume a player's own
    // position. A guest must first see the matching authoritative round.
    const m=resume;resume=null;
    if(m&&m.r===round&&!!m.g===hide&&!!m.c===stroll&&m.ms>0&&roomAt(m.x,m.z)&&
      m.n<(hide?1:3)&&Number.isFinite(m.yaw)&&m.i<=hideouts.length){
      Object.assign(s.p,{x:m.x,y:m.y,z:m.z});
      // A saved sample can be mid-leap. Settle on the surface directly
      // below the pet instead of treating a stale airborne y as a new floor.
      if(m.a)s.p.y=(hide?aroundBoxes:nav).move(s.p,0,0);
      s.heading=m.h;s.yaw=m.yaw;s.floor=s.p.y;s.resetCamera=true;
      calls=m.v;cooldown=m.cooldown||0;
      if(isCat()){
        if(hide&&m.i)hideAt(m.i-1,!!m.k);
        tags=m.n;ms=m.ms;dash=m.d;swapped=!!m.k;heard=m.heard
      }else sniff=m.u;
      ui.receiveFun(m,true);ui.location();view.label(ms,tags)
    }
    $('viewer-share').hidden=bot||!!visiting||!isCat();
    if(family&&!bot&&!visiting){
      if(!isCat())view.syncGuest(room,hide,stroll);
      $('change-game').hidden=$('next-game').hidden=!isCat();
      hall.playing(modeName())
    }
  }
  function reset(next){
    celebrate=0;s.revealBox=false;$('hud').classList.remove('discovered');
    round=next;again=ended=false;ms=clock+(stroll?0:hide?hideTime:prep);tags=cooldown=0;running=false;
    dash=sniff=peek=refresh=0;hint=swapped=false;places.hidden=true;select(-1);nearest=empty=-1;age=voice=1;
    checked.clear();meowAt=clock-13500;boostAt=clock-5800;sample=null;
    ui.hide();ui.stop();
    const p=animal(isCat());
    s.p={x:p.x,y:p.y,z:p.z};s.other=animal(!isCat());
    resetJump(s);resetJump(s.other);ui.resetFun();
    Object.assign(s,{v:0,air:false,floor:.018,heading:0,yaw:Math.PI,tilt:0,bark:0,resetCamera:true,
      stroll,hideMode:hide,boxIndex:-1,watchDog:false,highlight:-1,dash:0,sniff:0,peek:false});
    if(bot)runner=stroll?makeCompanion(nav,!isCat(),ui.companionMusic):isCat()?(hide?makeSeeker(aroundBoxes,entrances):makeSeeker(nav)):
      hide?makeHider(aroundBoxes,s.other,s.p,entrances):makeRunner(nav);
    ui.location();view.label(ms,tags);view.boxView(false,false);view.power('');
    view.count(hide&&!isCat()?12:0);
    if(stroll){
      // The toys are for paws, the girl has no such button.
      view.banner('');ui.announce(visiting&&visiting.girl()?'Мы дома! Беги к друзьям!':'Жми «Шалости» и выбирай игрушку!',4);
      return
    }
    view.banner(hide?'':'3');
    ui.announce(hide?(isCat()?'Выбери картинку или коробку!':''):
      isCat()?'Жми на молнию для рывка!':'Нажми на кота, чтобы догнать!',4.5)
  }
  function finish(){
    places.hidden=true;ended=true;running=false;view.banner('');view.count(0);ui.announce('');view.power('');
    s.peek=hide;s.watchDog=false;s.highlight=-1;s.dash=s.sniff=0;
    const won=tags===(hide?1:3);
    const sec=Math.max(1,Math.ceil((clock-ms)/1000));
    pointIcon($('champion'),won?'lili-icon':'winter-icon');
    $('result').textContent=hide?(won?'Лили нашла!':'Вот где Винтер!'):(won?'Лили догнала!':'Винтер убежал!');
    $('outcome').textContent=hide?
      ((hideouts[s.boxIndex].name||hideouts[s.boxIndex].room)+' · '+(won?'Нашла за '+sec+' с!':'Винтер выиграл!')):
      (won?'Три поимки за '+sec+' с!':'Время вышло. Поимок у Лили — '+tags+' из 3.');
    $('rematch').textContent='Ещё раз';$('rematch').disabled=false;
    if(hide){
      // Both players get a moment to see the lid open and Winter peek out.
      s.revealBox=true;celebrate=1.72;ui.stop();s.other.speed=0;
      if(won){
        // A sideways or backwards approach should also end nose to nose.
        const c=cat(),d=dog();
        const heading=Math.atan2(c.x-d.x,c.z-d.z);
        if(isCat())s.other.heading=heading;
        else s.heading=heading
      }
      $('hud').classList.add('discovered');
      $('room').textContent=hideouts[s.boxIndex].room;
      view.banner(won?'Нашла!':'А вот и Винтер!');
      ui.burst(cat())
    }else ui.reveal('finish');
    sound.play('win')
  }
  function rematch(){
    if(bot){reset(round+1);return}
    again=true;$('rematch').disabled=true;
    $('rematch').textContent='Ждём '+(isCat()?'Лили':'Винтера')+'…';
    link.send()
  }
  function packet(){
    if(awaitingHost)return null;
    const p=s.p;
    const move={t:'move',x:compact(p.x),y:compact(p.y),z:compact(p.z),h:compact(s.heading),
      s:compact(s.speed),a:+s.air,v:calls,r:round,n:tags,ms:Math.round(ms),p:+(paused()||stalled()),b:+again,
      g:+hide,d:Math.ceil(dash),u:Math.ceil(sniff),i:s.boxIndex+1,k:+swapped};
    if(stroll)move.c=1;
    if(s.windup>0||s.air)move.j=jumpSample(s);
    ui.packFun(move);if(stroll&&s.nooks)s.nooks.pack(move);
    return move
  }
  function speak(){
    if(visiting){if(running&&!paused())visiting.speak();return}
    if(!running||age<.65||paused()||hide&&!isCat()&&counting())return;
    age=0;calls++;
    sound.play(isCat()?'meow':'bark',calls-1,1,!!s.nooks&&s.nooks.inside(role));
    ui.burst(s.p);link?.send();
    if(isCat())ui.announce('Мяу!',.9);
    else if(!hide)ui.track(5);
    else ui.announce('Гав-гав!',.78)
  }
  function listen(){
    if(counting()&&!isCat())return;
    voice=0;sound.play(isCat()?'bark':'meow',heard-1,1,!!s.nooks&&s.nooks.inside(isCat()?'dog':'cat'));
    const place=roomAt(s.other.x,s.other.z);
    const where=place&&place.id!==s.room?' · '+place.name:'';
    ui.announce((isCat()?'Гав!':'Мяу!')+where,1.35);
    if(!isCat()&&hide)peek=1.25;
    if(!isCat()&&!hide)ui.track(2)
  }
  function caught(n){
    tags=n;cooldown=2.8;
    if(bot&&!hide&&!isCat())runner=makeRunner(nav);
    if(!isCat()||hide)ui.stop();
    ui.burst(cat());sound.play('found',n-1);
    if(!hide)ui.announce('Лили поймала! '+n+' из 3',1.48);
    view.label(ms,tags)
  }
  function startDash(){
    dash=dashWait;sound.play('dash');
    if(isCat()){
      view.power('dash',dash,dashWait);
      ui.announce('Молния!',.72)
    }
    else ui.announce('Винтер ускорился!',.9)
  }
  function startSniff(){
    sniff=sniffWait;sound.play('sniff');
    if(isCat()){ui.announce('Лили взяла след!',1.1);return}
    view.power('sniff',sniff,sniffWait);
    const d=gap(s.p,s.other);
    ui.track(2.8);
    ui.announce(d<2?'Совсем рядом!':d<4.5?'Тепло!':ms<35000?
      'Ищи здесь · '+hideouts[s.boxIndex].room:'Холодно! Иди по следу',2)
  }
  function hideAt(i,change=false){
    const spot=hideouts[i],c=cat();
    resetJump(isCat()?s:c);
    s.boxIndex=i;select(-1);places.hidden=true;s.highlight=-1;swapped=change;refresh=0;
    if(!change)ms=clock;
    Object.assign(c,{x:spot.x,z:spot.z,y:.018});
    if(isCat()){
      s.heading=spot.angle;s.floor=.018;s.v=s.speed=0;s.air=false;
      s.watchDog=false;s.resetCamera=true;ui.location()
    }else{
      Object.assign(c,{air:false,speed:0,floor:.018,heading:spot.angle});
      view.count(0)
    }
    ui.stop();view.label(ms,tags);view.banner('');view.boxView(isCat(),false);
    if(isCat())view.power(change?'':'swap',6000,6000);
    peek=0;s.peek=isCat();sound.play('box');
    if(change)ui.announce(isCat()?(spot.name||'Новое укрытие!'):'Винтер сменил тайник!',1.7);
    else ui.announce(isCat()?'Тише, Лили ищет!':'Найди кота! Жми «Нюх»',2.6);
    if(authority())link?.send()
  }
  function watch(){
    if(!inBox()||!isCat()||ended)return;
    s.watchDog=!s.watchDog;refresh=0;
    view.boxView(true,s.watchDog);
    if(!s.watchDog)ui.location()
  }
  function choose(i){
    if(!moving()||!hide||i<0||paused())return;
    if(isCat()){
      if(gap(s.p,hideouts[i])<1.1&&visibleBetween(s.p,hideouts[i],world.blocks)){hideAt(i);return}
      ui.announce(hideouts[i].kind?'Бегу прятаться!':'Бегу в коробку!',.86)
    }
    select(i);ui.navigate(entrances[i])
  }
  function ability(){
    if(stroll||!running||paused())return;
    if(!hide){
      if(isCat()&&dash<=0)startDash();else return
    }else if(!isCat()){
      if(counting()||sniff>0)return;
      startSniff()
    }else if(counting())choose(nearestByPath(aroundBoxes,s.p));
    else if(!swapped&&ms>15000&&ms<=54000)hideAt(nextBox(dog(),s.boxIndex,bot?checked:null),true);
    link?.send()
  }
  // Winter owns the shared clock, results and hiding place. Lili owns her
  // sniff cooldown. Reconnects bring each side the latest full snapshot.
  function receive(m){
    const mode=!!m.g,walk=!!m.c;
    if(!roomAt(m.x,m.z)||m.y<0||m.y>3||m.n>(mode?1:3)||
      m.ms>clock+(mode?hideTime:prep)||m.i>hideouts.length||
      mode&&!isCat()&&!m.i&&(m.ms<=clock||m.n>0))return;
    const sync=awaitingHost;
    if(sync){
      // The same family link works for every mode, whichever player arrived
      // first. A fresh host can start a new round even after a rematch.
      awaitingHost=false;
      if(!started||m.r!==round||mode!==hide||walk!==stroll){
        stroll=walk;hide=mode;round=m.r;heard=m.v;
        begin()
      }
    }
    if(!started||mode!==hide||walk!==stroll)return;
    if(!isCat()){
      if(m.r<round||hide&&!m.i&&(m.ms<=clock||m.n>0))return;
      if(round!==m.r)reset(m.r);
      if(hide&&m.i&&s.boxIndex!==m.i-1)hideAt(m.i-1,!!m.k);
      if(m.n>tags)caught(m.n);
      const changed=Math.ceil(ms/1000)!==Math.ceil(m.ms/1000);
      ms=m.ms;if(changed)view.label(ms,tags);
      if(m.d>dash+1000&&m.d>dashWait-dashTime)startDash();
      dash=m.d||0;
    }else{
      if(m.r!==round)return;
      if(m.u>sniff+1000&&m.u>sniffWait-sniffTime)startSniff();
      sniff=m.u||0
    }
    if(m.v!==heard){heard=m.v;if(heard&&voice>.56&&!ended&&!paused())listen()}
    ui.receiveFun(m);if(stroll&&s.nooks)s.nooks.receive(m);
    sample=m;received=Date.now();
    if(sync)link.send();
    if(ended&&isCat()&&again&&m.b){
      // Deliver the new round before the host can immediately pause or leave.
      reset(round+1);link.send()
    }
  }
  function smooth(dt){
    if(!isCat()&&inBox())return;
    const other=s.other,f=1-Math.exp(-dt*19);
    for(const k of ['x','y','z'])other[k]+=(sample[k]-other[k])*f;
    other.heading+=turn(other.heading,sample.h)*f;
    const delay=Date.now()-received;
    followJump(other,sample,delay*.001);
    other.speed=delay>480?0:sample.s;
    if(!other.air)other.floor=sample.y
  }
  function checkCatch(){
    if(!authority()||cooldown>0||(!bot&&Date.now()-received>650))return;
    const other=bot?s.other:sample;
    const c=isCat()?s.p:other,d=isCat()?other:s.p;
    if(!canTag(c,d,world.blocks,hide))return;
    caught(tags+1);link?.send();
    if(hide||tags===3)finish()
  }
  function waitForHide(dt){
    const sec=Math.max(1,Math.ceil((ms-clock)/1000));
    if(!isCat()){
      view.banner('');view.count(sec);
      if(bot){
        const i=runner(dt);
        if(i>=0){hideAt(i);return}
      }
    }else{
      view.banner('Спрячься за '+sec+' с');
      view.power('box');
      if(refresh<=0){
        nearest=nearestByPath(aroundBoxes,s.p);refresh=.3
      }
      s.highlight=selected>=0?selected:nearest;
      if(selected>=0&&gap(s.p,hideouts[selected])<.92&&visibleBetween(s.p,hideouts[selected],world.blocks)){
        hideAt(selected);return
      }
    }
    if(ms<=clock&&authority())hideAt(nearestByPath(aroundBoxes,cat()))
  }
  function search(dt){
    if(bot&&isCat()){
      if(runner(dt,s.other,s.p,s.boxIndex)){heard++;listen()}
      const i=closest(s.other);
      if(gap(s.other,hideouts[i])<.94)checked.add(i);
      if(!sniff&&ms<55000&&gap(s.p,s.other)<4.5)startSniff()
    }else if(bot&&!isCat()&&ms<meowAt){
      heard++;listen();meowAt-=14300
    }
    checkCatch();if(ended)return;
    if(isCat()){
      const delay=Math.max(0,ms-54000);
      view.power(!swapped&&ms>15000?'swap':'',delay,6000);
      if(!hint&&delay===0&&!swapped){hint=true;ui.announce('Теперь можно сменить тайник!',2)}
      if(refresh<=0){
        const r=roomAt(dog().x,dog().z);
        $('room').textContent=s.watchDog?'Лили · '+(r?.name||''):'Винтер · '+(hideouts[s.boxIndex].name||hideouts[s.boxIndex].room);
        refresh=.23
      }
    }else{
      view.power('sniff',sniff,sniffWait);
      const i=closest(s.p),d=gap(s.p,hideouts[i]);
      if(i!==s.boxIndex&&i!==empty&&d<.89&&visibleBetween(s.p,hideouts[i],world.blocks)){
        if(i===selected)select(-1);empty=i;ui.announce('Пусто! Ищем дальше',1.1);sound.play('tap')
      }
      if(d>1.15)empty=-1;
      if(!hint&&ms<=15000){
        hint=true;ui.announce('Скорее по следу!',1.8)
      }
    }
    s.peek=isCat()?(!s.watchDog||age<1.25):peek>0;
    view.banner('')
  }
  function race(dt){
    if(bot){
      if(!isCat()&&ms<boostAt&&gap(s.p,s.other)<2.4&&!dash){
        startDash();boostAt=ms-11500
      }
      // Lili gives Winter the same head start in practice as in a family match.
      if(isCat()&&cooldown>1.05)s.other.speed=0;
      else if(runner(dt,s.other,s.p,isCat()?-1:1+.7*fraction(dash,dashWait,dashTime))){heard++;listen()}
    }
    checkCatch();if(ended)return;
    if(isCat())view.power('dash',dash,dashWait);
    const wait=cooldown>1.05&&!isCat();
    if(wait)s.speed=0;
    view.banner(wait?'Дай коту убежать!':cooldown>1.05?'Беги, Винтер!':'')
  }
  function frame(dt,elapsed){
    if(s.mode!=='chase')return;
    // Among several players nobody waits for somebody else's pause.
    if(visiting){running=!paused();visiting.frame(dt);return}
    if(celebrate>0){
      if(ui.modal())return;
      celebrate-=elapsed;
      if(celebrate<=0){view.banner('');ui.reveal('finish')}
    }
    if(ended)return;
    const wasRunning=running;
    running=false;
    if(!bot){
      if(channel!=='paired'){if(!places.hidden)places.hidden=true;return}
      const still=!sample||stalled()||sample.p;
      if(still){
        if(wasRunning){ui.stop();places.hidden=true}
        s.other.speed=0;
        if(sample||Date.now()-pairedAt>650)view.banner(!sample||stalled()?'Ждём связь…':
          (isCat()?'Лили':'Винтер')+' на паузе');
        return
      }
      smooth(dt)
    }
    if(paused())return;
    const duration=Math.max(0,elapsed);
    if(!stroll&&authority()){
      const old=ms;ms=Math.max(0,ms-duration*1000);
      if(Math.ceil(ms/1000)!==Math.ceil(old/1000))view.label(ms,tags)
    }
    if(!ms||tags===(hide?1:3)){view.label(ms,tags);finish();return}
    if(!hide&&ms>clock){view.banner(String(Math.ceil((ms-clock)/1000)));return}
    age+=duration;voice+=duration;refresh-=duration;peek=Math.max(0,peek-duration);
    cooldown=Math.max(0,cooldown-duration);
    dash=Math.max(0,dash-duration*1000);sniff=Math.max(0,sniff-duration*1000);
    s.bark=sound.pulse(calls-1,age,isCat()?'meow':'bark');
    s.other.bark=sound.pulse(heard-1,voice,isCat()?'bark':'meow');
    running=true;
    if(stroll){
      view.banner('');
      if(bot&&!(s.nooks&&s.nooks.held(s.other))&&runner(dt,s.other,s.p,age,s.air&&s.v>0)){heard++;listen()}
    }else if(!hide)race(dt);
    else if(counting())waitForHide(dt);
    else search(dt);
    const showPlaces=hide&&moving();
    if(places.hidden===showPlaces)places.hidden=!showPlaces;
    s.dash=fraction(dash,dashWait,dashTime);
    s.sniff=fraction(sniff,sniffWait,sniffTime)
  }
  function trail(){
    const route=hide?aroundBoxes.path(s.p,[entrances[s.boxIndex]]):nav.path(s.p,[s.other]);
    return hide&&ms>15000?shortTrail(route,s.p,2.55):route
  }
  function tap(x,y){
    if(!hide)return false;
    const i=world.pickBox(x,y,s.p);
    if(i<0||!visibleBetween(s.p,hideouts[i],world.blocks))return false;
    choose(i);return true
  }
  function switchSeat(){
    if(!family||link||hall.taken())return;
    ui.menu();changeSeat();open()
  }
  function changeGame(){
    if(!family||bot||!isCat())return;
    const game=modeName();
    ui.menu();open();variant(game==='hide',game==='walk')
  }
  return {open,enter,walkers,seat:lastSeat,family,room:()=>room||family?.[2],switchSeat,changeGame,guest:invitation?.[1],guestHide:!!invitation?.[2],variant,online,copy:view.copy,close,rematch,speak,frame,
    visit,visiting:()=>!!visiting,
    practice(cat=false){hall.close();link?.disconnect();link=null;role=cat?'cat':'dog';bot=true;begin()},
    training:()=>visiting?visiting.practice():bot,moving,send:()=>link?.send(),active:()=>running,ability,watch,tap,trail,lastHint:()=>hint&&!isCat()&&hide&&!ended,nav:()=>hide?aroundBoxes:nav,manual(){select(-1)},
    debug:()=>({tags,ms,stroll,ended,round,heard,calls,channel,role,bot:visiting?visiting.practice():bot,hide,swapped,dash,sniff,checked:checked.size,box:s.boxIndex,readyToRun:moving()})}
}
