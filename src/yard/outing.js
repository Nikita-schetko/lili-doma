import * as T from 'three';
import {clamp,turn} from '../navigation.js';
import {freeCache} from '../kit.js';
import {yardNavigation} from './nav.js';
import {zoneAt,floorY,paving,home,front,sideOf,spruce} from './layout.js';
import {makeWalk} from './walk.js';
import {raiseYardStage} from './yard-stage.js';
import {makeYardUI,iconId,ownIcon} from './yard-ui.js';
import {makeYardSounds} from './yard-sounds.js';
import {showYardMap} from './yard-map.js';
import {post} from './grand-kit.js';
import {makeFriends} from './friends.js';
import {makeFriendsUI} from './friends-ui.js';
import {makeKadjarPlay} from './kadjar-play.js';
import {makeCarUI} from './kadjar-ui.js';
import {makeWinterPlay} from './winter-play.js';
import {makeSeesaw} from './seesaw.js';
import {makeCrew} from './crew.js';
import {makeHunt} from './hunt.js';
import {makeAntics,yardPlace,lonely,anticShow} from './antics.js';
import {makeGames} from './games.js';
import {makeKeep} from './keep.js';
import {light} from '../door-light.js';
import {mat} from './door.js';
import {makeAlarm} from './fright.js';
import {catShow} from './fright-show.js';
import {seasonMemory,seasonStore,seasonShower} from '../season.js';
import {makeVote} from './season-vote.js';
import {makeSeasonCard} from './season-card.js';
import {note as noteWalk,bring} from './season-stay.js';
import {makePlayUI} from '../play-ui.js';
import {makeMedals} from '../medals.js';
import {makeTickets} from '../tickets.js';
import {makePro} from '../pro.js';
import {makeStudy} from '../study.js';
import {parentLink} from '../parent-link.js';
import {medals as yardMedals,rules as yardRules} from './play/rules.js';
import {shutters,cardsOf,waiting,signOf,sleeps,giftBook,stale,renew} from '../calendar.js';
import {medals as flatMedals,rules as flatRules} from '../home/rules.js';
import {huntMedals} from './hunt.js';

const $=id=>document.getElementById(id);
// What the bubble means, said by whoever has it: Lili speaks for herself, the girl for both.
const wants={
  dog:{sniff:'Чую новости! Нос ведёт меня туда.',toilet:'Мне надо за кустик!',water:'Хочу пить! Попроси девочку.',ball:'Хочу играть! Попроси девочку.',tree:'Зажжём ёлку? Гавкни у неё!',pigeons:'Ой, голуби! Побежали!',friends:'Поищем друзей!',home:'Пора домой!'},
  girl:{sniff:'Лили хочет понюхать новости.',toilet:'Лили хочет за кустик.',water:'Нальём Лили воды!',ball:'Поиграем с Лили на лужайке!',tree:'Пойдём к ёлке! Лили её зажжёт.',pigeons:'Побежали к голубям!',friends:'Поищем друзей!',home:'Пора домой!'}
};
// Winter in the yard, see winter-play.js.
const whims={friend:'познакомиться',ride:'покататься на Лили',den:'спрятаться в ёлке',bench:'на лавку',birds:'поохотиться на голубей'};
const purrs={ride:'Но, Лили! Поехали!',den:'Вот это шалость!',bench:'Отсюда всё видно!',birds:'Вот так охота!'};
const cheers={sniff:'Все новости узнали!',toilet:'Двор чистый! Спасибо!',water:'Вкусная вода!',ball:'Вот это игра!',tree:'Ёлочка, гори!',pigeons:'Голуби полетали!',friends:'Соседи рады!'};
// What to do, said once when a game with a neighbour begins.
const rules={answer:'Гавкни столько же раз!',chase:'Догоняй Батона!',song:'Подпевай Вьюге!',tug:'Тяни! Нажимай на кнопку!'};
// The girl does not bark: she asks her Lili for it.
const asks={answer:'Пусть Лили гавкнет столько же раз!',song:'Пусть Лили споёт с Вьюгой!'},rule=game=>walk.who==='girl'&&asks[game]||rules[game];
// What Lili has begged for, as a number for the network.
const pleas=['','water','ball'];
const found={cat:'Ой! Тут спит котик!',balloons:'Шарики улетают!',fruit:'Апельсины покатились!',bone:'Вот это косточка!'};
const wait='Сейчас, только доиграем!',none=[];
// Several players: who is who, when somebody has not told his name.
const titles={girl:'Девочка',dog:'Лили',cat:'Винтер',red:'Рыжик'};
const slabs=paving.concat(front.paving,front.roads);
const paved=(x,z)=>slabs.some(r=>x>r.x0&&x<r.x1&&z>r.z0&&z<r.z1);

// Joins the walk to the page: input, sounds, words and the way home.
export function makeOuting({world,sound,s,ui}){
  const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches;
  const query=new URLSearchParams(location.search);
  // `wished`: what this child has chosen, see ../season.js. In the yard of others it is their season.
  const wished=seasonMemory(Object.assign({query:location.search},seasonStore()));
  let season=wished.now(),built='';
  let pocket=0,turned=0,turnBy=0,calmFor=0;
  let nav,walk,yard,active=false,busy=false,t=0,hintUntil=0,routeAt=0,route=[],barkIndex=-1,barkAge=1,mode='',stepAt=0,purr=0,indoor=0,routeTo=null,routeGap=0,walks=0,quiet=true,travelled=0;
  let side='yard',welcome=false,album=false,pals=[],jokes=[],noticed=false,hushed=false,gaze=0,hunt=null,mewIndex=-1,mewAge=9;
  // `party` is the way to the other players (see social.js), `crew` what they do here.
  // `echo`: this happened on another screen and must not be told again.
  // `stays`: a cat led by the game has seen us off and sits at the door.
  let party=null,crew=null,echo=false,mateAge=9,mateIndex=0,others=[],stays=false;
  // Several in one yard vote on the season, see season-vote.js. `turning`: the yard is being built
  // anew, `kept`: what of the walk goes on in it, `next`: the hero asked for meanwhile.
  let vote=null,turning=false,kept=null,next='';
  // One spoilt note must not take the others with it.
  const note=key=>{try{return JSON.parse(localStorage.getItem('lili.3d.'+key))}catch(e){return null}};
  walks=Number(note('walks'))||0;pals=note('friends');jokes=note('kadjar');
  const ids=front.dogs.concat(front.cats).map(a=>a.id);
  pals=Array.isArray(pals)?ids.filter(id=>pals.includes(id)):[];
  if(!Array.isArray(jokes))jokes=[];
  const keep=makeKeep({read:()=>note('keep'),write(v){try{localStorage.setItem('lili.3d.keep',JSON.stringify(v))}catch(e){}},tell:(...n)=>{if(crew&&!echo)crew.tell('keep',...n)}});
  const noises=makeYardSounds();
  const face=makeYardUI(click,pickSeason),circle=makeFriendsUI(click),dash=makeCarUI(click);
  // The window «Во что поиграем?», the banner of a round, medals: the flat uses the same ones, see play-ui.js.
  const play=makePlayUI({hud:$('hud'),tap:()=>{sound.unlock();sound.play('tap')},open:()=>{if(active)playroom();else ui.playroom&&ui.playroom()}});
  const yardDoors=shutters('yard',yardRules),flatDoors=shutters('flat',flatRules),medals=makeMedals({all:yardMedals.concat(huntMedals,flatMedals),open:m=>flatMedals.indexOf(m)>=0?flatDoors.medal(m):huntMedals.indexOf(m)>=0||yardDoors.medal(m),show(m){play.medal(m);if(!$('sound').classList.contains('off'))noises.setEnabled(true);noises.play('friend')}});
  // Tickets for the games one could play for ever, the sums that earn them, «Профи»: one of each for the yard and the flat.
  const tickets=makeTickets(),study=makeStudy({hud:$('hud'),sound,noises,medals,tickets,say:(...v)=>say(...v)});
  const pro=makePro({show:q=>play.medal({name:q.title?q.title+': профи!':'Профи!',icon:q.icon||'pro',text:'Открылось! Ищи звёздочку'})});
  // A topic learned opens one «Профи», the child chooses which.
  study.pros=()=>study.games.filter(g=>g.pro&&!pro.open(g.id));study.grant=g=>pro.grant(g.id,g.title,g.icon);
  tickets.ready=!!study.ready;tickets.ask=(id,then)=>play.ask({title:'Билетики кончились',text:'Решим '+(tickets.rules().sums===5?'пять примеров':'примеры')+'? За них дают билеты!',icon:'study-lili',yes:'Решим!',then:()=>study.open({why:id,done:ok=>{if(ok)then()}})});
  const card=makeSeasonCard({hud:$('hud'),reduced,pick(s){sound.unlock();if(vote&&!busy)vote.choose(s)}});

  // What the grown up has set on parent.html, and what he will read there. A spectator needs neither.
  if(!/^#watch=/.test(location.hash)){const link=parentLink({study});study.ended=link.ended;link.start()}

  // In small steps: the curtain keeps moving between them.
  function* build(){
    // The switch in the menu may have been turned since.
    if(yard&&built!==season){yard.dispose();yard=null}
    if(yard)return;
    built=season;if(!nav){nav=yardNavigation();yield}
    yard=yield* raiseYardStage({renderer:world.renderer,canvas:world.renderer.domElement,dog:world.dog,tom:world.cat(),red:party?world.ginger():null,season,reduced,lightDevice:world.lightDevice});
    freeCache()
  }
  function fresh(same){
    const was=same&&walk&&walk.who==='cat';
    walk=makeWalk({nav,season,emit:event});walk.nav=nav;walk.mud=s.mud;walk.threats=[walk.dog,walk.girl];
    walk.guests=makeFriends({walk,nav,known:pals,emit:event});yard.company.invite(walk.guests);
    walk.car=makeKadjarPlay({walk,nav,season,known:jokes,road:()=>yard.street.free(),emit:event});walk.tom=makeWinterPlay({walk,nav,season,emit:event});walk.hunt=makeHunt({walk,nav,season,emit:event});walk.birds=yard.birds;walk.see=makeSeesaw({walk,nav,emit:event});noticed=hushed=false;gaze=pocket=turned=0;hunt=null;side='yard';welcome=false;circle.count(pals.length,ids.length);
    mode='';route=[];meant=null;hintUntil=t+20;routeAt=0;purr=6;yard.greenery.tree.setLights(0);yard.items.reset&&yard.items.reset();yard.birds.reset();
    if(was)walk.swap('cat');
    if(crew)gather();
    walk.antics=makeAntics(yardPlace({walk,crew:crew||lonely(walk),nav,emit:event,winter:season==='winter'}));
    walk.games=makeGames({walk,nav,season,shut:yardDoors.shut,sign:(n,day)=>signOf('yard',n,day),keep,tickets,pro,emit:event,tell:(...n)=>{if(crew&&!echo)crew.tell('game',...n)}});
    alarm=makeAlarm(walk);
    // The way home, see door.js: what of it belongs to the page.
    doorway().hooks({say,leave:()=>event('leave'),home:()=>goHome(),trail:()=>show(60),run(){sound.play('hint');say('Бежим домой!',1.8)}});
    yard.aim(leader().heading);face.swap(walk.who)
  }
  const doorway=()=>walk.games.find('door');
  // Building the yard takes a moment. Cover it with a friendly pause.
  // Through a door it is the light of that door, see door-light.js.
  function change(text,work,icon){
    if(busy)return;
    const lit=light.on;busy=true;if(lit)light.keep(text,icon);else face.fade(true,text,icon);
    const lift=()=>requestAnimationFrame(()=>requestAnimationFrame(()=>{if(lit)light.lift();else face.fade(false);busy=false}));
    // Long work comes as a generator and goes on a little in every frame.
    const guard=step=>{
      try{return step()}catch(e){
        // Never leave a child in front of a frozen curtain.
        console.error(e);close();if(yard){yard.dispose();yard=null}
        ui.menu()
      }
    };
    const go=job=>{
      const until=performance.now()+20;
      let more=false;
      do more=guard(()=>!job.next().done);while(more&&performance.now()<until);
      if(more)requestAnimationFrame(()=>go(job));else lift()
    };
    setTimeout(()=>{const job=guard(work);if(job&&job.next)go(job);else lift()},lit?light.left()+40:reduced?60:340)
  }
  // Into the yard with the others: my body goes on from where the game has led it,
  // or appears next to the first friend.
  function gather(){
    const h=crew.me(),all=['girl','dog','cat','red'];crew.bind(walk);
    if(h==='girl'||h==='dog')walk.who=h;else{walk.who='girl';walk.swap('cat')}
    const a=crew.body(h),mate=crew.company()&&all.find(o=>o!==h&&crew.here(o));
    // Out of a car on the road nobody goes on from there.
    const seen=o=>{const v=crew.seen(o);return v&&nav.valid(v.x,v.z,.27)?v:null},put=(q,v)=>Object.assign(q,{x:v.x,z:v.z,heading:v.heading});
    if(mate){
      // The free friends are mine from now on. They too stay where they are.
      for(const o of ['girl','dog'])if(o!==h&&crew.mine(o)&&seen(o))put(crew.body(o),seen(o));
      if(walk.who!=='cat'&&crew.mine('cat')&&seen('cat')){walk.tom.come();put(walk.cat,seen('cat'))}
    }
    const spot=o=>crew.mine(o)?crew.body(o):crew.seen(o)||crew.body(o);
    const room=p=>nav.valid(p.x,p.z,.27)&&all.every(o=>o===h||!crew.here(o)&&o!=='girl'&&o!=='dog'||Math.hypot(spot(o).x-p.x,spot(o).z-p.z)>.6);
    let to=seen(h);
    if(!to&&mate){
      const b=spot(mate);
      for(const r of [1.3,1.8,.9,2.4])for(const k of [2.2,-2.2,Math.PI,1.4,-1.4,.6,-.6]){const p={x:b.x+Math.sin(b.heading+k)*r,z:b.z+Math.cos(b.heading+k)*r,heading:b.heading};if(!to&&room(p))to=p}
    }
    if(to)put(a,to);
    // Alone in the yard the two others wait next to me, not at the door.
    if(!mate)return;
    yard.settle()
  }
  const others4=()=>['girl','dog','cat','red'].filter(h=>h!==crew.me()&&crew.here(h)).map(h=>crew.mine(h)?crew.body(h):crew.seen(h)||crew.body(h));
  // The first words of the walk. Coming out of our own door the picture comes first: on a tall screen they would lie on it.
  let greeting=null,placed=0;
  const firstWords=(text,time)=>{greeting=null;if(doorway().busy())greeting=[text,time];else say(text,time)};
  function open(team){
    // With a team also from one yard to another: the old friends are gone at once.
    const moving=active,hall=!moving&&(ui.visiting()||s.mode==='free'||s.mode==='play');
    if(busy||moving&&!(team&&team.send))return false;
    // Out of the flat they come through our door, on every screen.
    if(hall&&!light.on)light.fill({day:true,seconds:.3});
    if(crew)crew.close();
    party=team&&team.send?team:null;crew=null;
    if(party){
      // From now on messages come in, the yard may still be behind the curtain.
      crew=makeCrew({send:party.send,emit:news,hear:rumour});crew.open(party.hero,party.seats);vote=ballot(crew)
    }
    quiet=$('sound').classList.contains('off');noises.setEnabled(!quiet);
    sound.unlock();noises.play('door');const mine=party;
    change(moving?'Бежим в другой двор…':'Надеваем поводок…',function*(){
      if(moving){const c=crew,p=party;crew=party=null;close();crew=c;party=p}
      // The friends in there may have turned the weather while the curtain was falling.
      do{if(party&&season!==party.season){season=party.season;if(yard){yard.dispose();yard=null}}yield* build()}while(party&&season!==party.season);
      if(party)yard.adopt(world.ginger());
      // He has won at home while the curtain fell, or has gone back to the menu, see close().
      if(s.mode==='win'||party!==mine){close();return}
      indoor=world.sharpness();
      active=true;ui.enter();plainHud=$('hud').className.split(' ');s.mode='yard';world.scene.remove(world.dog.root);yard.mount();fresh();if(!party&&query.get('who')==='cat')walk.swap('cat');yield* yard.prepare(leader());if(!active)return;if(hall){yard.follow.basis(0,0);doorway().appear(stays)}else if(!crew||!crew.company())yard.arrive();else if(!leader().perch&&!leader().fun)leader().heading=yard.face(nav,leader(),others4());
      face.open(true);circle.open(true);dash.open(true);face.season(season==='winter');face.swap(walk.who);
      labels('Карта двора','Двор, прогулка с Лили','Идти');
      noises.play('leash');noises.ambience(true,season);
      if(party){
        const pals=crew.view().filter(q=>q.busy);
        firstWords(pals.length?'Твои друзья уже тут!':'Ты первый! Друзья увидят тебя.',3.4)
      }else if(walk.who==='cat')firstWords('Мяу! Ты Винтер!',3);
      else firstWords(season==='winter'?'Во дворе снег! Веди Лили на прогулку.':'Гулять! Веди Лили на прогулку.',3.6)
    },'leash-icon');
    return true
  }
  // Nothing of the yard may stay on the page, whatever was going on: no veil, no second button, no
  // class on the HUD that was not there before. The games stop too, but nobody hears them any more.
  let plainHud=[];
  function sweep(){
    if(yard)yard.parts.clear();
    play.clear();study.close(true);face.calls(false);
    const hud=$('hud').classList;for(const c of $('hud').className.split(' '))if(c&&c!=='yard'&&plainHud.indexOf(c)<0)hud.remove(c)
  }
  // Whoever goes, or does not even arrive, gives his hero back.
  function part(){
    if(crew){crew.close();crew=vote=null}
    if(party){const p=party;party=null;p.leave()}
  }
  function close(){
    if(!active){part();return}
    active=turning=false;greeting=kept=null;next='';card.hide();walk&&walk.stop();sweep();yard&&yard.unmount();world.scene.add(world.dog.root);
    face.open(false);circle.open(false);dash.open(false);circle.hidePhoto();showAlbum(false);face.card('');noises.ambience(false,season);
    world.sharpness(indoor);part();
    labels('Карта квартиры','Трёхмерная квартира Лили','Двигать Лили')
  }
  function labels(map,view,stick){
    $('atlas').setAttribute('aria-label',map);$('world').setAttribute('aria-label',view);$('stick').setAttribute('aria-label',stick)
  }
  // Out of the common yard one walks on inside, and the place in the yard stays one's own.
  // From the pause as well it is the light of the hall that fills the picture.
  function goHome(words){
    if(busy)return;
    // With such paws there is nothing to wipe, see mud.js.
    words=words||(s.mud.stage>1?'Топ-топ… Ой, лапки!':'Вытираем лапы…');
    if(!light.on)light.fill({seconds:.3});
    // Her paws come down under the light already.
    yard.parts.clear();
    // Lili and the girl, if I lead them, come along, and we stand on the mat inside. Winter does not
    // live here: he stays at the door, see door.js, and there he is when we come out again.
    const mine=b=>b===leader()||walk.alone(b),along=(mine(walk.dog)?['dog']:[]).concat(mine(walk.girl)?['girl']:[]);
    stays=walk.tom.out&&walk.alone(walk.cat);
    if(s.door)s.door.crowd=+(!!crew&&crew.view().some(q=>q.busy&&!q.inside));
    if(party&&party.home&&walk.lodger()){const p=party;change(words,()=>{noises.play('door');party=null;close();p.home(along)},'home-icon');return}
    if(party){const p=party;change(words,()=>{noises.play('door');close();ui.menu();p.lobby()},'home-icon');return}
    change(words,()=>{noises.play('door');close();ui.home(along)},'home-icon')
  }
  // On one's own feet through the door. Without room for that film as ever.
  function enter(){if(!doorway().enter())goHome()}
  // A finger on the sun or on the snowflake. In the menu it is kept for the next walk, out here the
  // weather turns at once. With friends in the yard they are asked, see season-vote.js: the switch
  // goes back, the card comes down. False: it stays as it is. `elsewhere`: in «Кто играет?» it is meant
  // for an empty yard that one may open next, not for the one behind the window.
  function pickSeason(next,fresh,elsewhere){
    sound.unlock();
    if(active&&elsewhere){if(fresh){wished.keep(next);noises.play('season-'+(next==='winter'?'snow':'sun'),.8)}else sound.play('tap');return true}
    // While they vote the lit one is an answer as well.
    if(active&&!busy&&vote&&vote.running()){ui.hide();vote.choose(next);return false}
    if(!fresh){sound.play('tap');return true}
    if(active){
      if(busy||season===next||!vote&&(light.on||mode))return false;
      const how=vote?vote.ask(next):'now';
      if(how==='rest'){noises.play('season-rest');return 'rest'}
      if(how==='vote'||how==='lost')ui.hide();
      if(how==='lost')say('Ищу друзей…',2.6);
      if(how!=='now')return false;
      wished.keep(next);noises.play('season-'+(next==='winter'?'snow':'sun'),.8);flip(next,true);return true
    }
    wished.keep(next);season=next;face.season(next==='winter');if(!$('sound').classList.contains('off')){noises.setEnabled(true);noises.play('season-'+(next==='winter'?'snow':'sun'),.9)}
    seasonShower(next);return true
  }
  // Back in the menu it is my own choice again, whatever the yard of the others was like.
  function atMenu(){stays=false;if(active||party)return;season=wished.now();face.season(season==='winter')}
  // The yard is built anew. Everybody stands in it where he stood before, as the hero he was, and
  // what was done stays done, see season-stay.js. `mine`: from my own pause menu.
  function flip(to,mine){
    if(busy||!active||light.on||mode)return false;
    walk.stop();kept=noteWalk(walk,kept);const yaw=yard.view.yaw,tilt=yard.view.tilt,there=side;
    // On the ground for the others too, and from here on only a sign of life, see frame().
    if(crew){crew.freeze(false);crew.flush(true);crew.wait(20)}
    turning=true;card.hide();
    change(to==='winter'?'Падает снег…':'Снег тает…',function*(){
      if(!active)return;
      season=to;noises.ambience(false);
      // Nothing of the old yard stays on the page. The class of a played cat is not of the yard.
      const paws=$('hud').classList.contains('cat');showAlbum(false);circle.open(false);dash.open(false);sweep();if(paws)$('hud').classList.add('cat');
      yard.dispose();yard=null;yield* build();
      if(!active)return;
      circle.open(true);dash.open(true);yard.mount();fresh(true);if(!crew&&kept.who!==walk.who)walk.swap(kept.who);
      bring(walk,kept,h=>!crew||crew.mine(h==='cat'?crew.skin():h));lay();
      welcome=noticed=true;side=there;yard.settle();yard.aim(Math.PI-yaw);yard.view.tilt=tilt;yield* yard.prepare(leader());
      face.season(season==='winter');face.swap(walk.who);noises.ambience(true,season,side);if(mine)ui.hide();
      turning=false;if(crew)crew.wait(8);if(next){const h=next;next='';seated(h)}
      if(crew)keep.share()
    },to==='winter'?'snowflake-icon':'sun-icon')
  }
  // What lies about in the yard, after the walk knows of it.
  function lay(){
    const {items}=yard,w=walk;
    if(w.mess)items.poop.show(w.mess.x,w.mess.z);
    if(w.bag){yard.hand.add(items.bag);items.bag.visible=true}
    if(w.bowl){items.bowl.show(w.bowl.x,w.bowl.z);items.bowl.fill(1)}
    if(w.lights)yard.greenery.tree.setLights(w.lights)
  }
  // The vote of this yard, and what one sees and hears of it.
  function ballot(crew){
    const present=[];
    return makeVote({now:()=>performance.now()/1000,me:crew.me,season:()=>season,awaited:crew.awaited,tell:(...n)=>crew.tell('season',...n),
      here(){present.length=0;for(const h of ['girl','dog','cat','red'])if(crew.here(h))present.push(h);return present},
      // A film, a ride, a hug, a leap: that may come to its end. Nobody is called back from the door.
      busy:()=>busy||light.on||!!mode||yard.arriving()||doorway().busy()||walk.busy()||walk.games.busy()||walk.see.riding()||walk.car.riding()||leader().air||!!walk.tom.arc||!!(walk.antics&&walk.antics.acting(crew.me())),
      keep(s,quiet){if(party)party.weather(s,quiet)},turn:s=>flip(s),
      emit(name,d){
        if(!active)return;
        if(name==='open')noises.play('season-card');
        else if(name==='face'){card.hop(d.hero);noises.play('season-'+(d.side===2?'snow':'sun'),d.mine?.7:.35)}
        else if(name==='nod')card.nod(crew.me());
        else if(name==='rest')say('Только что меняли! Чуть позже.',2.6);
        else if(!d.quiet&&name==='stay')noises.play('season-stay');
        else if(!d.quiet&&name==='change'){noises.play('season-'+(d.side===2?'snow':'sun'));seasonShower(d.season)}
      }})
  }
  // The word of the server about the season of my yard, see yards() in social.js. In the flat the
  // windows follow it, out here the vote does.
  function weather(s){
    if(vote)vote.server(s);
    if(active)return;
    if(party)party.season=s;else if(s!==season){season=s;face.season(s==='winter')}
  }
  const say=(text,time)=>ui.announce(text,time||2.4);
  const leader=()=>walk.lead(),feline=()=>walk.who==='cat';
  const together=()=>!!crew&&crew.company(),kitty=()=>walk.skin==='red'?'Рыжик':'Винтер';

  // ---- What happened on the walk
  const p3=(x,y,z)=>new T.Vector3(x,y,z);
  // Neighbours are heard from where they stand.
  const loud=q=>{const me=together()?leader():walk.girl;return clamp(1.12-Math.hypot(q.x-me.x,q.z-me.z)/20,0,1)};
  const heard=(name,q,gain=1,more)=>{const g=loud(q)*gain;if(g>.03)noises.play(name,g,more)};
  // ---- The other players, see crew.js
  const known=(h,name)=>name||titles[h];
  function news(name,d){
    if(!active||!yard)return;
    switch(name){
      case 'come':keep.share();if(walk&&walk.games)walk.games.greet(d.hero);if(vote)vote.come(d.hero);break;
      // By his own name. Whoever has only changed his hero has not come, he is somebody else now.
      case 'hello':
        if(!busy&&t-denied>2)say(d.was&&d.name?d.name+' теперь '+titles[d.hero]+'!':d.inside?known(d.hero,d.name)+' дома!':'Привет, '+known(d.hero,d.name)+'!',2.4);
        if(!d.inside)sound.play('hint');
        break;
      // Not gone, only somebody else now.
      case 'gone':if(d.name&&crew.view().some(q=>q.busy&&q.name===d.name))break;say('Пока, '+known(d.hero,d.name)+'!',2.2);break;
      case 'appear':yard.items.puffs.dust(d.x,.1,d.z);break;
      // His player is back and comes out of our door, see `leaves` in crew.js.
      case 'vanish':yard.items.puffs.dust(d.x,(d.y||0)+(d.hero==='girl'?.6:.3),d.z,1.5);break;
      case 'world':{
        // What lay about before I came.
        const [lights,flags,x,z,bag,...done]=d,mess=flags&1,full=flags&2;
        if(lights!==walk.lights){walk.lights=lights;yard.greenery.tree.setLights(lights)}
        if(!mess&&walk.mess){walk.mess=null;yard.items.poop.hide()}
        else if(mess&&!walk.mess){walk.mess={x:x/100,z:z/100};yard.items.poop.show(x/100,z/100)}
        if(!!bag!==walk.bag){walk.bag=!!bag;yard.hand.add(yard.items.bag);yard.items.bag.visible=walk.bag}
        if(!full&&walk.bowl&&!walk.pouring){walk.bowl=null;yard.items.bowl.hide()}
        else if(full&&!walk.bowl){walk.bowl=Object.assign({},walk.bowlAt);yard.items.bowl.show(walk.bowlAt.x,walk.bowlAt.z);yard.items.bowl.fill(1)}
        // What the friends have done already counts for me too.
        walk.tasks.forEach((q,i)=>{if(done[i]>q.have){q.have=done[i];q.done=q.have>=q.need}});
        break
      }
      case 'drop':event('drop')
    }
  }
  // Something that happened on this screen and that the others should see as well.
  function tell(name,d){
    switch(name){
      case 'mess':case 'binned':case 'pour':case 'drunk':case 'grab':crew.tell(name,d.x,d.z);break;
      case 'bagged':crew.tell(name);break;
      case 'throw':crew.tell(name,d.to.x,d.to.z,d.height,d.flight);break;
      case 'give':case 'drop':crew.tell('give');break;
      case 'lights':crew.tell(name,d);break;
      case 'love':{const q=d||walk.dog;crew.tell(name,q.x,(q.y||0)+(d?.65:.85),q.z);break}
      case 'tom-shake':{const f=d.fall;crew.tell('shake',f.x,f.y,f.z,f.tx,f.ty,f.tz,f.hit?1:0);break}
      case 'tom-plop':crew.tell('plop',d.x,d.z,d.hit?1:0);break;
      case 'tom-climb':crew.tell('climb');break;
      case 'tom-down':crew.tell('down');break;
      case 'seesaw-push':crew.tell('seesaw',d.end);break;
      // Hands or the horn of the car, for whoever sits at another screen.
      case 'beg':if(d.live)crew.tell('ask',pleas.indexOf(d.what));break;
      case 'car-toot':crew.tell('toot');break;
      case 'hunt-leap':if(!d.bot)crew.tell('hunt',1,d.x,d.z,d.roll,d.seconds);break;
      case 'hunt-feather':if(!d.bot)crew.tell('hunt',2,d.wear);break;
      case 'hunt-sneeze':if(!d.bot)crew.tell('hunt',3);break;
      case 'hunt-gift':crew.tell('hunt',4,d.kind,d.seconds);break;
      // Errands are common property: whoever does one, does it for both.
      case 'progress':if(d.task.id!=='pigeons')crew.tell('count',walk.tasks.indexOf(d.task))
    }
  }
  // And what has happened on theirs.
  function rumour(h,name,v){
    if(!active||!walk||busy)return;
    const a=crew.body(h),{items}=yard,j=h===crew.skin()?walk.tom:walk.mate,near=loud(a);
    echo=true;
    try{switch(name){
      case 'seesaw':walk.see.push(v[0]);break;
      case 'game':walk.games.hear(h,v);break;
      case 'season':if(vote)vote.hear(h,...v);break;
      case 'keep':keep.hear(v[0],v[1]);break;
      case 'antic':if(walk.antics)walk.antics.hear(v[0],v[1],v[2],v[3]);break;
      // It is Lili who barks, also when the girl's player has asked her to.
      case 'bark':barkAge=0;barkIndex++;if(near>.05)sound.play('bark',barkIndex,near);shout(walk.dog,false,!!v[0]);if(!walk.guests.playing())walk.guests.hear(false,walk.dog,!!v[0]);else if(!v[0])walk.guests.scare(walk.dog);if(!v[0])alarm(walk.guests.fright.fresh());break;
      case 'meow':
        if(a===walk.cat){mewAge=0;mewIndex++}else{mateAge=0;mateIndex++}
        {const red=h==='red',tones=walk.games.find('cats');if(near>.05)sound.play('meow',a===walk.cat?mewIndex:mateIndex,near*(red?1.3:.5));
        shout(a,!red,true);if(tones)tones.called(h)}
        if(!walk.guests.playing())walk.guests.hear(true,a);break;
      case 'wave':items.hearts.burst(a.x,1.5,a.z);if(near>.2)sound.play('hint');break;
      case 'mess':walk.mess={x:v[0],z:v[1]};if(walk.away(walk.girl))items.poop.show(v[0],v[1]);else event('mess',walk.mess);break;
      case 'bagged':walk.mess=null;walk.bag=true;event(name);break;
      case 'binned':walk.bag=false;event(name,{x:v[0],z:v[1]});break;
      case 'pour':walk.bowl={x:v[0],z:v[1],at:walk.time+2.7,since:walk.time};items.bowl.show(v[0],v[1]);items.bowl.fill(1);if(near>.1)noises.play('pour',near);break;
      case 'drunk':walk.bowl=null;items.bowl.hide();break;
      case 'throw':event(name,{to:{x:v[0],z:v[1]},height:v[2],flight:v[3]});walk.thrownTo({x:v[0],z:v[1]},v[3]);if(crew.me()==='dog')say(season==='winter'?'Лови снежок!':'Лови! Неси обратно!',2.6);break;
      case 'grab':walk.toy=null;event(name,{x:v[0],z:v[1]});break;
      case 'give':walk.fetched=false;event(name);break;
      // Lili's paw is on my knee, or she sits there and looks at me from afar.
      case 'ask':if(crew.me()==='girl'&&pleas[v[0]]){walk.asked={what:pleas[v[0]],at:walk.time};show(14);sound.play('hint');say(v[0]===1?'Лили хочет пить!':'Лили зовёт играть!',2.4)}break;
      case 'toot':if(walk.car.hello(true))heard('car-honk',front.kadjar);break;
      case 'lights':walk.lights=v[0];event(name,v[0]);break;
      case 'love':items.hearts.burst(v[0],v[1],v[2]);walk.guests.fright.soothe(v[0],v[2]);break;
      case 'climb':case 'down':heard('climb',a,name==='down'?.5:1);break;
      case 'shake':heard('climb',a,.7);j.rustle=1;j.load=0;j.fall={age:0,time:.44,x:v[0],y:v[1],z:v[2],tx:v[3],ty:v[4],tz:v[5],hit:!!v[6]};break;
      case 'plop':
        j.fall=null;j.heap={age:0,x:v[0],z:v[1],shake:0,hit:!!v[2],heading:walk.dog.heading};
        heard('plop',a);items.puffs.dust(v[0],v[2]?.5:.1,v[1],v[2]?1.6:1);
        if(v[2]&&!walk.away(walk.dog)){if(walk.busy())walk.stop();walk.play('snowed');say(season==='winter'?'Ой! Тебя засыпало!':'Ой! Ты теперь ёжик!',2.4)}
        break;
      case 'hop':if(!walk.away(walk.dog)&&walk.nudge())sound.play('spring',0);break;
      case 'hunt':
        walk.hunt.hear(a,v);
        if(v[0]===1){heard('swoop',a,.8);yard.birds.shed(v[1],.3,v[2],9)}else if(v[0]===3)heard('sneeze',a);
        break;
      case 'call':if(crew.me()==='dog')say(known(h,crew.name(h))+' зовёт к ёлке!',2.6);break;
      case 'count':{const t=walk.tasks[v[0]];if(t)walk.count(t.id,a)}
    }}finally{echo=false}
  }
  // Another hero, for the same player. The server has already agreed.
  function seated(h){
    if(!crew)return;
    // The curtain has not opened yet, and nobody has a body: he comes into the yard as that one, see gather().
    if(!walk||walk.crew!==crew){crew.become(h);return}
    if(turning){next=h===crew.me()?'':h;return}
    if(!active||h===crew.me())return;
    // Between Lili and the girl what goes on goes on, see `swap` in walk.js.
    const slot=h==='red'?'cat':h;
    if(slot==='cat'||walk.who==='cat')walk.stop();
    crew.become(h);
    // Lili was at the wheel a moment ago: nobody starts in the middle of the road.
    const b=crew.body(h);if(h==='dog'&&!nav.valid(b.x,b.z,.27))Object.assign(b,walk.guests.beside(crew.body('girl'),.9),{y:floorY,floor:floorY});
    if(walk.who!==slot){if(walk.swap(slot)!==slot){walk.stop();walk.swap(slot)}}else if(slot==='cat'&&!walk.tom.out)walk.tom.come();
    sound.play('tap');route=[];routeAt=0;
    if(slot==='cat'){mewAge=9;mew();show(20)}
    say(iam[h],1.7);greet(h)
  }
  // Somebody's portrait or somebody himself was touched: run to him and say hello.
  function visitFriend(h,tries=5){
    const a=crew.body(h),me=leader(),far=()=>Math.hypot(a.x-me.x,a.z-me.z);
    // He is at something: then to him and into it, as by its card in «Во что поиграем?».
    const name=tries===5&&!walk.games.only()&&!walk.games.busy()?walk.games.plays(h):'',c=name&&walk.games.menu().find(c=>c.game===name&&!c.pro&&!c.off);
    if(c){dismount();choose(c);say('Бежим! '+known(h,crew.name(h)),1.6);return}
    const hello=()=>{
      if(!crew||!crew.here(h))return;
      const o=far()<2&&walk.antics&&walk.antics.offer();
      if(o&&o.to===h){if(walk.antics.use())sound.play('tap');return}
      if(far()>1.9&&tries-->0){visitFriend(h,tries);return}
      if(far()>2.6)return;
      if(feline())mew();else if(walk.away(walk.dog))wave();else bark();
      event('love',{x:a.x,y:a.y,z:a.z})
    };
    if(far()<1.5)hello();else head(walk.guests.beside(a,.85),'Бежим! '+known(h,crew.name(h)),hello)
  }
  // A finger on the big girl next to a played Lili is an answer too: a kiss, a paw, a sniff.
  // Is she busy with something for Lili, she only gets a wave and a bark.
  function cuddle(tries=2){
    const g=walk.girl,me=leader(),far=()=>Math.hypot(g.x-me.x,g.z-me.z);
    if(walk.busy()){return}
    if(walk.aide.busy('girl')&&!walk.aide.busy('guard')||walk.fetched){g.cheer=1;bark();return}
    const o=far()<1.5&&walk.antics&&walk.antics.offer();
    if(o&&o.to==='girl'){walk.antics.use();sound.play('tap');return}
    if(far()>1.4&&tries-->0){walk.send(walk.guests.beside(g,.85),()=>cuddle(tries));g.wave=1;return}
    g.wave=1;bark()
  }
  // A happy word in the air, on every screen without a message.
  function yelp(a){
    const near=loud(a);
    if(a===walk.dog){barkAge=0;barkIndex++;if(near>.05)sound.play('bark',barkIndex,near)}
    else if(a===walk.cat){mewAge=0;mewIndex++;if(near>.05)sound.play('meow',mewIndex,near)}
    else if(a===walk.mate){mateAge=0;mateIndex++;if(near>.05)sound.play('meow',mateIndex,near)}
    else heard('giggle',a,.8)
  }
  // Off the seesaw to a place chosen on the map or in the album: the ride has no end of its own.
  const dismount=()=>{if(walk.see.riding())walk.stop()};
  let waved=-9,denied=-9;
  function wave(){if(t-waved<.9)return;waved=t;walk.girl.wave=1.1;sound.play('hint');yard.items.hearts.burst(walk.girl.x,1.5,walk.girl.z);crew.tell('wave')}
  // Portraits of the other three, and names over the heads of those who are here.
  const three=['dog','girl','cat','red'],taggy=[];
  function mates(lead){
    others=crew.view().filter(q=>!q.me).sort((a,b)=>three.indexOf(a.hero)-three.indexOf(b.hero));
    const me=crew.me();
    face.crew(others.map(q=>({hero:q.hero,name:q.name,taken:q.busy,inside:q.inside})),me,me==='girl'?'call':me);
    face.pause(!!vote&&vote.resting(),walk.lodger());
    taggy.length=0;
    if(!mode)for(const q of others)if(q.here&&q.hero!==walk.hush){
      const a=crew.body(q.hero),d=Math.hypot(a.x-lead.x,a.z-lead.z);
      // In the middle of a film, or in somebody's arms, his name would hang before a face.
      if(d>46||a.fun&&a.fun.held>.5||walk.games.nameless(a)||walk.games.secret(a))continue;
      const v=yard.project(a.x,q.hero==='girl'?a.perch?a.y+1.06:1.72:q.hero==='dog'?a.perch?a.y+1.2:1.16:a.y+.86,a.z);
      taggy.push({id:q.hero,name:known(q.hero,q.name),x:v.x,y:v.y,front:v.front&&sight(a)===1,scale:clamp(1.18-d/34,.62,1)})
    }
    face.tags(taggy);
    // Birds watch out for everybody.
    const {threats}=walk;threats.length=2;
    if(walk.tom.out)threats.push(walk.cat);if(walk.mate.out)threats.push(walk.mate);
    const roof=walk.guests.find('ryzhik');roof.gone=walk.skin==='red'?walk.tom.out:walk.mate.out
  }
  const self=()=>crew?crew.me():walk.me();
  // Pranks with each other. Two bodies of my own make no noise twice: each film sounds once.
  const antic=(name,d)=>anticShow({winter:season==='winter',play:heard,burst:yard.toys.burst,flash:face.flash,spot:yard.spot,own:self,
    // Drops fly onto the glass from the side where he stands who shook them off.
    glass(kind,k,from){const v=from&&yard.project(from.x,.5,from.z);face.glass(kind,k,v&&v.front?Math.max(-1,Math.min(1,v.x/innerWidth*2-1)):0)},
    hearts:(x,y,z)=>yard.toys.burst('hearts',x,y,z),mine:q=>{const l=leader();return Math.hypot(q.x-l.x,q.z-l.z)}})(name,d);
  // Lili has barked, see fright.js: the neighbours' cats run, ours hop, she puts her head to one side.
  let alarm=()=>{};
  const cats=catShow({heard,say,lead:self,burst:(...v)=>yard.toys.burst(...v),dust:(...v)=>yard.items.puffs.dust(...v)});
  // What the parts of the games may use, see game-parts.js.
  const tools={play:(name,at,gain,more)=>heard(name,at,gain,more),burst:(...v)=>yard.toys.burst(...v),hearts:(x,y,z)=>yard.toys.burst('hearts',x,y,z),
    say,show,shout,flash:()=>face.flash(),glass:g=>face.glass('snow',g),own:self,loud,ring:(x,z,soft)=>yard.items.shout(x,z,soft),
    // A Lili led by a game barks, a cat of a game says «мяу», each with the own voice.
    woof(){const g=loud(walk.dog);barkAge=0;barkIndex++;if(g>.05)sound.play('bark',barkIndex,g)},
    meow(h,k=1){const a=h===walk.skin?walk.cat:walk.mate,g=loud(a)*k;if(a===walk.cat){mewAge=0;mewIndex++}else{mateAge=0;mateIndex++}if(g>.05)sound.play('meow',a===walk.cat?mewIndex:mateIndex,g)},
    get winter(){return season==='winter'}};
  function event(name,d){
    if(name==='door'){say('Тут будет новая игра! '+sleeps(d.day),2.6);return}
    if(crew&&!echo)tell(name,d);
    // On the way out the car is put in order without a sound.
    if(!active&&/^car-/.test(name))return;
    if(/^antic/.test(name)){if(active&&yard.toys){antic(name,d);if(name==='antic-bow'&&d.h===self())say(d.first?'Бантик тебе! Коснись друга.':'Бантик у тебя!',2.2)}return}
    if(name==='game'){
      if(!active||!yard.toys)return;
      if(d.game==='rounds')party_(d);else if(d.what==='medal'){if(!echo)medals.give(d.id)}else yard.parts.event(d,tools);
      return
    }
    if(/^cat-/.test(name)){if(active&&yard.toys)cats(name,d,t);return}
    const {items}=yard,g=walk&&walk.girl,l=walk&&walk.dog;
    switch(name){
      case 'sniff':noises.play('sniffs');items.puffs.sniff(d.fx,.25,d.fz);break;
      case 'news':say(d.news,2.6);break;
      case 'shy':say('Ой! Не подглядывай!',2.4);break;
      case 'mess':items.poop.show(d.x,d.z);if(walk.who==='girl')say('Уберём за Лили?',2.6);break;
      case 'rustle':noises.play('rustle');break;
      case 'bagged':items.poop.hide();yard.hand.add(items.bag);items.bag.visible=true;show(20);break;
      case 'binned':items.bag.visible=false;noises.play('bin');items.puffs.dust(d.x,.9,d.z);break;
      case 'tip':say(d,2.8);break;
      case 'pour':items.bowl.show(d.x,d.z);items.bowl.fill(0);noises.play('pour');break;
      case 'fill':items.bowl.fill(d);break;
      case 'lap':noises.play('slurp');items.splash(d.x,.1,d.z);break;
      case 'drunk':items.bowl.hide();break;
      case 'ready':pocket=0;items.ball.hold(yard.hand);break;
      case 'throw':{
        pocket=0;
        const from=yard.hand.getWorldPosition(p3(0,0,0));
        items.ball.launch({x:from.x,y:from.y,z:from.z},{x:d.to.x,y:floorY+.075,z:d.to.z},d.height,d.flight);noises.play('throw');break
      }
      case 'grab':
        pocket=0;if(season==='winter'){items.showBall(false);items.puffs.dust(d.x,.25,d.z);noises.play('crunch')}
        else items.ball.hold(world.dog.grip);
        noises.play('catch');break;
      // Into her hand, and from there into her pocket. The next one comes out of it again.
      case 'give':if(season==='winter'){items.showBall(false);break}items.ball.hold(yard.hand);pocket=t+1.15;break;
      case 'drop':items.ball.release();items.showBall(false);break;
      // ---- Her half and mine, see roles.js
      case 'beg':if(d.live)show(8);break;
      case 'clip':if(walk.busy()||!d)noises.play('leash',.45);else noises.play('leash',.7);break;
      case 'hands':heard('clap',d,.45);break;
      case 'arms':heard('giggle',d,.6,{voice:0});if(walk.who==='dog')say('Неси сюда!',1.6);break;
      case 'car-toot':heard('car-honk',d);break;
      case 'bark':bark();break;
      case 'lights':yard.greenery.tree.setLights(d);if(d===3)yard.greenery.tree.sparkle();noises.play('bell',.7+.1*d);break;
      case 'love':if(d){items.hearts.burst(d.x,(d.y||0)+.65,d.z);if(d.kind==='cat')noises.play('cat',.7,{voice:front.cats.findIndex(c=>c.id===d.id)})}else{items.hearts.burst(l.x,.85,l.z);say('Лили тебя любит!',1.9)}break;
      case 'progress':
        show(25);
        sound.play('found',d.task.have-1);items.hearts.burst(d.at.x,.9,d.at.z);
        if(!d.task.done&&d.task.need>1&&d.task.have<d.task.need&&d.task.id!=='sniff'&&!walk.hunt.on&&!(d.task.id==='friends'&&document.querySelector('#friend-news>div')))say({ball:'Ещё разок!',friends:'Ещё один друг!',tree:'Ещё огоньки!',pigeons:'Ещё разок!'}[d.task.id]||'Ещё!',1.3);
        break;
      case 'done':
        sound.play(d.all?'win':'hint');
        // The trail leads on to the next errand by itself.
        setTimeout(()=>{if(active&&walk&&!mode)say(d.all?'Всё успели! Можно идти домой.':cheers[d.task.id],2.6)},d.task.id==='sniff'?2300:500);
        break;
      case 'leave':
        // Tidying up needs hands: the girl takes over, as soon as the scene has ended.
        if(party){enter();break}
        if((walk.mess||walk.bag)&&feline())setTimeout(()=>{if(active&&feline()){swapped=-1;become('girl');say(walk.mess?'Сначала уберём за Лили!':'Сначала выбросим мешочек!',2.8);show(20)}},60);
        else if(walk.mess||walk.bag){say(walk.mess?'Сначала уберём за Лили!':'Сначала выбросим мешочек!',2.8);show(20)}
        else finish();
        break;
      // ---- The neighbours, see friends.js
      case 'voice':heard('bark-'+d.breed,d,d.quiet?.5:.9);break;
      // Between two cats ribbons of smell as tall as a dog would hide the noses.
      case 'nose':noises.play('nose');if(d.soft)noises.play('sniffs',.5);else items.puffs.sniff(d.x,.3,d.z);break;
      case 'play':if(rules[d.game])say(rule(d.game),3);break;
      case 'ask':say('Боря потерял мячик. Поищем?',3.4);break;
      case 'hail':heard('bark-'+walk.guests.find(d.id).breed,d,.7);say(d.name+(d.id==='bonya'||d.id==='vjuga'?' рада':' рад')+' тебе!',1.8);break;
      case 'right':sound.play('hint');items.hearts.burst(d.x,.7,d.z);break;
      case 'caught':sound.play('found',d.n-1);items.puffs.dust(d.x,.1,d.z);if(d.n<3)say('Поймали! Ещё '+(3-d.n),1.6);break;
      case 'howl':items.notes.burst(d.x,1.05,d.z);heard('howl',d,1,{note:d.note});break;
      case 'choir':heard('howl',d,.9,{note:0});for(const [i,b] of ['bark-spitz','bark-labrador','bark-corgi'].entries())setTimeout(()=>active&&heard(b,d,.45),500+i*420);break;
      case 'tug':noises.play('tug');break;
      case 'won':noises.play('friend');break;
      case 'gift':case 'returned':if(name==='returned'){noises.play('squeak');say('Боря нашёл свой мячик!',2.4)}break;
      case 'hush':say('Тс-с! Постоим тихонько.',3);break;
      case 'scared':say('Боня испугалась. Потише!',2.2);break;
      case 'treasure':noises.play('squeak');say('Нашли! Отнесём Боре.',2.6);show(30);break;
      case 'kis':say('Кис-кис-кис!',1.6);break;
      case 'purr':noises.play('purr');break;
      // ---- A played cat among the neighbours, see cat-friends.js
      case 'meow':mew();break;
      case 'puss-arch':heard('boing',d,.6);heard('fluff',d,.8);yard.toys.burst('fluff',d.x,d.y,d.z,.5);break;
      case 'puss-lick':heard('slurp',d,1,{voice:1});break;
      case 'puss-wet':yard.toys.burst('drops',d.x,d.y,d.z,.6);break;
      case 'puss-shake':heard('brr',d);heard('flaps',d,.7);yard.toys.burst('drops',d.x,d.y,d.z,1.2);break;
      case 'puss-pat':heard('catch',d,.35);break;
      case 'puss-boop':heard('boing',d,.5);yard.toys.burst('stars',d.x,d.y,d.z,.5);break;
      case 'puss-dash':heard('swoop',d,.5);break;
      case 'mew':heard('cat',d,.8,{voice:walk.guests.everyone.indexOf(d)});break;
      case 'hiss':cats('cat-scared',d,t);break;
      case 'snore':heard('snore',d,.5);break;
      case 'chat':items.hearts.burst(d.x,.7,d.z);break;
      case 'friend':remember(d);break;
      case 'photo':portrait();break;
      // ---- The family car, see kadjar-play.js
      case 'car-beep':case 'car-honk':case 'quack':heard(name,d);break;
      case 'car-wink':heard('car-tick',d,.7);break;
      case 'car-tick':heard(name,d,.6);break;
      case 'car-trunk':heard(name,d,d.quiet?.5:1,{open:d.open});break;
      case 'car-surprise':
        heard(d.kind==='balloons'?'balloon':'surprise',d);say(found[d.kind],2.4);
        if(d.kind==='cat')setTimeout(()=>active&&heard('cat',d,.6),1500);
        break;
      case 'car-hop':heard('catch',d,.7);break;
      case 'car-wash':heard(season==='winter'?'car-brush':'car-sponge',d);break;
      case 'car-snow':heard('rustle',d);break;
      case 'car-flop':heard('crunch',d);items.puffs.dust(d.x,.3,d.z,1.7);say('Ой! Лили — сугроб!',2);break;
      case 'car-shake':heard(name,d);break;
      case 'car-clean':sound.play('hint');say(season==='winter'?'Машина без снега! Спасибо!':'Машина блестит! Спасибо!',2.4);break;
      case 'car-disco':if(d.on)noises.play(name);else noises.stop(name);hushed=false;break;
      case 'car-secret':
        jokes=walk.car.found();try{localStorage.setItem('lili.3d.kadjar',JSON.stringify(jokes))}catch(e){}
        noises.play('friend');ui.announce('');dash.secret(d);break;
      case 'car-all':dash.all(()=>noises.play('fanfare'));break;
      case 'car-ride':journey(d);break;
      // ---- Winter the cat, see winter-play.js
      case 'tom-out':
        if(crew){if(d.door)noises.play('door');break}
        if(!walk.threats.includes(walk.cat))walk.threats.push(walk.cat);
        if(d.door)noises.play('door');else items.puffs.dust(d.x,.1,d.z);
        break;
      case 'tom-climb':noises.play('climb');break;
      case 'tom-hide':noises.play('climb',.6);say('Жди, пока Лили подойдёт. '+(season==='winter'?'Плюх!':'Бум!'),3.4);break;
      case 'tom-shake':noises.play('climb',.7);break;
      case 'tom-rustle':noises.play('climb',.35);break;
      case 'tom-plop':
        noises.play('plop',d.hit?1:.7);items.puffs.dust(d.x,d.hit?.5:.1,d.z,d.hit?1.6:1);
        say(d.hit?season==='winter'?'Ой! Лили — сугроб!':'Ой! Лили — ёжик!':'Мимо! Ещё разок!',2);break;
      case 'tom-fluff':noises.play('car-shake');sound.play('bark',1);items.hearts.burst(d.x,.9,d.z);break;
      case 'tom-down':noises.play('climb',.5);break;
      // ---- The seesaw, see seesaw.js. Every screen hears these from its own plank.
      case 'seesaw-on':heard('creak',d,.8);break;
      // Only to whoever has really got the seat.
      case 'seesaw-seat':say('Нажимай «Прыг!»',2.4);break;
      case 'seesaw-stamp':heard(d.who==='girl'?'giggle':'swoop',d,.6,{voice:0});break;
      case 'seesaw-bump':heard(season==='winter'?'crunch':'plop',d,.35+.5*d.force);if(d.force>.5)items.puffs.dust(d.x,.08,d.z,.8*d.force);break;
      case 'seesaw-fly':heard('boing',d);heard('swoop',d,.6);yelp(d.body);if(d.me)say('Ух! Лечу!',1.2);break;
      case 'seesaw-land':heard('creak',d,d.flew?.9:.4);if(d.flew)items.hearts.burst(d.x,d.y+.7,d.z);break;
      case 'tom-ride':noises.play('purr');items.hearts.burst(d.x,1,d.z);break;
      case 'prank':
        sound.play(d.all?'win':'found',1);items.hearts.burst(d.at.x,.9,d.at.z);show(8);
        setTimeout(()=>{if(active&&walk&&!mode&&feline())say(d.all?kitty()+' всё успел! Мур-р!':purrs[d.id],2.4)},d.id==='den'?2600:300);
        break;
      // ---- The hunt for pigeons, see hunt.js
      case 'hunt-start':noises.play(season==='winter'?'crunch':'grass',.5);say('Тс-с! Крадись к голубям.',2.6);break;
      case 'hunt-look':heard('coo',d,.5);break;
      case 'hunt-seen':heard('coo',d,.9);break;
      case 'hunt-wiggle':noises.play(season==='winter'?'crunch':'grass',.4);break;
      case 'hunt-leap':heard('swoop',d,.8);break;
      case 'hunt-flop':noises.play('plop',.7);items.puffs.dust(d.x,.1,d.z,season==='winter'?1.7:1.1);break;
      case 'hunt-count':sound.play('found',d.stars-1);face.plumes(d.stars,d.all);show(8);break;
      case 'hunt-sneeze':heard('sneeze',d);items.puffs.dust(d.x+Math.sin(walk.cat.heading)*.52,.1,d.z+Math.cos(walk.cat.heading)*.52,.35);break;
      case 'hunt-gift':noises.play('friend');say(['','Белый голубь идёт за тобой!','Голубь едет на тебе верхом!','Голубиный парад!'][d.kind],3);break;
      case 'cancel':if(!walk.bowl&&!walk.pouring)items.bowl.hide();if(!walk.toy&&!walk.fetched&&!walk.treasure&&!walk.aide.busy())items.showBall(false);if(!walk.mess)items.poop.hide();break
    }
  }
  // ---- A game for everybody, see rounds.js: what all of them have in common.
  function party_(d){
    if(d.what==='call'){noises.play('friend');if(!d.mine){const r=walk.games.rounds.now();say((crew&&crew.name(d.host)||titles[d.host])+' зовёт играть: '+(r?r.card.title:'').replace(/([^?!])$/,'$1!'),3)}}
    else if(d.what==='join'){if(!d.mine)sound.play('hint')}
    else if(d.what==='beat'){play.count(String(d.n));noises.play('car-tick',1)}
    else if(d.what==='phase'){if(d.mine)noises.play('season-card')}
    else if(d.what==='end'){
      if(d.mine){play.awards(d.list,self());noises.play('fanfare');for(const q of d.list)if(q.hero===self()&&q.medal)medals.give(q.medal)}
    }else if(d.what==='off'){play.awards(null);if(d.why==='few')say('Позови друзей: вместе веселее!',3)}
  }
  // What the calendar has just opened says so on its card, see calendar.js. The page is older than the new day: a new one.
  const gifts=giftBook();
  function novelties(place,list){
    for(const c of list)c.fresh=gifts.fresh(place,c.game)&&cardsOf(place,c.game,season).some(q=>q.title===c.title);
    if(stale())list.push({id:'gift-day',title:'Новый подарок!',icon:'gift',fresh:true,go:()=>renew(undefined,()=>say('Подарок ещё в пути! Попробуй чуть позже.',2.6))});return list
  }
  // «Во что поиграем?»: every card starts a game or leads to it.
  const reasons={busy:'Сейчас уже играем!',few:'Нужны друзья! Позови их.',winter:'Это зимняя игра!',summer:'Это летняя игра!',girl:'Это для Девочки!',dog:'Это для Лили!',cat:'Это для кота!'};
  // Whom I would have to be for this card, and may be at once: nobody else plays him. Else ''.
  const free=h=>crew?others.some(q=>q.hero===h&&!q.busy):h!=='red';
  const turns=off=>off==='cat'?free('cat')?'cat':free('red')?'red':'':(off==='girl'||off==='dog')&&free(off)?off:'';
  function playroom(){
    if(busy||mode||!walk||walk.car.riding())return;
    const list=novelties('yard',walk.games.menu()),pals=together()?others.filter(q=>q.here&&!walk.games.secret(crew.body(q.hero))):none;
    for(const c of list){c.mates=null;c.be=c.pro?'':turns(c.off);if(c.be)c.off=''}
    // Where a friend is this very moment. His ride may be full or may not be for me: then the card says so.
    for(const q of pals){const name=walk.games.plays(q.hero),c=name&&list.find(c=>c.game===name&&!c.pro);if(c)(c.mates=c.mates||[]).push({hero:q.hero,name:known(q.hero,q.name)})}
    play.window(list,{tickets,me:self(),company:!!pals.length,medals:medals.list,told:m=>say(medals.count(m.id)?m.name+'!':m.hint,3.2),later:waiting('yard',season),pick(id){const g=list.find(q=>q.id===id);if(g)gifts.tried('yard',g.game);choose(g)}})
  }
  // `meant`: a card for another hero. I become him, and then the same card goes on, see frame().
  let meant=null;
  function choose(g){
    if(!g)return;
    if(g.be){meant={id:g.id,at:t+1.1,till:t+5};if(crew)party.sit(g.be);else{swapped=-1;become(g.be)}return}
    if(g.off){say(reasons[g.off]||g.off,2.4);return}
    dismount();if(g.go){g.go();return}
    if(g.at)head(g.at,'Бежим! '+g.title,g.then)
  }
  function journey(d){
    switch(d.phase){
      case 'belt':noises.play('car-belt');break;
      case 'ducks':say('Уточки идут! Подождём.',3);break;
      case 'splash':noises.play('car-splash');say(d.winter?'Ух, снежок!':'Плюх! Лужа!',2);break;
      case 'park':say('Паркуемся задом.',2.6);break;
      case 'end':
        if(d.quiet)break;
        // «Стоп»: home behind the curtain, on their own feet.
        if(d.cut)change('Едем домой…',()=>{walk.car.home();yard.settle();yard.aim(leader().heading)});
        else say('Приехали! Лили — лучший водитель!',3)
    }
  }
  // ---- Friends
  function remember(d){
    pals=walk.guests.known();
    try{localStorage.setItem('lili.3d.friends',JSON.stringify(pals))}catch(e){}
    noises.play('friend');circle.count(pals.length,ids.length);circle.meet(d);
    if(d.all)setTimeout(()=>{if(active&&!mode)say('Все дружат! Пора фотографироваться на полянке.',4)},3000)
  }
  function showAlbum(on){
    album=on;
    const visit=id=>{showAlbum(false);dismount();seek(id)};
    circle.album(on?walk.guests.list():null,{onShow:visit,onVisit:visit,onClose(){showAlbum(false)}})
  }
  const head=(p,text,then)=>say(walk.send(p,then)?text:wait,1.6);
  // Go to a neighbour and say hello as soon as the button allows it. They walk
  // as well: come after them, and greet this very one, not whoever is nearer.
  function seek(id){
    // A cat up on her roof is met at the foot of it, one down here where she is.
    const a=walk.guests.find(id),spot=()=>a.kind==='cat'&&(a.place!=='ground'||a.leap)?a.ground:a;
    // On Lili's back a cat only comes, looks and says his word: he has to get off first.
    if(feline()&&walk.tom.on){const me=leader();head(walk.guests.beside(spot()),'Идём! '+a.name,()=>{const p=spot();yard.view.heading=me.heading=Math.atan2(p.x-me.x,p.z-me.z);mew()});return}
    const me=leader(),far=q=>Math.hypot(q.x-me.x,q.z-me.z);
    const greet=()=>{
      // The girl strokes him herself, see girl-friends.js.
      const o=(me===walk.girl?walk.games.offers(me).filter(o=>/^pet/.test(o.id)):walk.guests.offers(me)).find(o=>(o.at===a||o.at===a.ground||me===walk.girl&&o.at===a.master)&&far(o.at)<=o.range);
      if(!o)return false;
      walk.send(me);if(o.tap)o.tap();else walk.play('guest',o.scene);
      return true
    };
    let tries=6;
    const go=()=>{const ok=walk.send(walk.guests.beside(spot()),()=>{if(!greet()&&far(spot())>1.4&&tries-->0)go()});hunt=ok?{order:walk.ordered(),near:()=>far(spot())<2.4&&greet()}:null;return ok};
    // Close enough already: no walk to a place where he stands.
    if(feline()&&!walk.busy()&&far(spot())<3&&greet())return;
    say(go()?a.known?'Идём! '+a.name:'Идём знакомиться!':wait,1.6)
  }
  // The car: from afar one goes there, close to it the next joke begins.
  function visit(){
    const me=leader(),k=front.kadjar;
    if(feline()||walk.away(walk.girl)||walk.away(walk.dog)){if(!feline()&&Math.hypot(k.x-me.x,k.z-me.z)<5){walk.car.hello();return}head({x:k.x+1.6,z:k.z+2.9},'Идём к нашей машине!',()=>{if(!feline())walk.car.hello()});return}
    walk.car.want();
    const o=walk.car.offers(me)[0];
    if(!o&&(walk.mess||walk.bag)&&Math.hypot(k.x-me.x,k.z-me.z)<4.2){say(walk.mess?'Сначала уберём за Лили!':'Сначала выбросим мешочек!',2.8);show(20);return}
    if(o&&!walk.busy()&&Math.hypot(k.x-me.x,k.z-me.z)<=o.range){walk.play('guest',o.scene);return}
    head({x:k.x+1.6,z:k.z+2.9},'Идём к нашей машине!',()=>{
      // Turn to it, and the lens after her.
      gaze=.5;yard.view.heading=Math.atan2(k.x-me.x,k.z-me.z);yard.follow.center()
    })
  }
  function hosts(){
    const me=leader(),k=front.megane;
    head(post,'К бабушке и дедушке!',()=>{gaze=.5;yard.view.heading=me.heading=Math.atan2(k.x-me.x,k.z-me.z);yard.follow.center()})
  }
  function portrait(){
    if(mode||busy)return;
    change('Все смотрим сюда…',()=>{
      const names=walk.guests.everyone.filter(a=>a.known).map(a=>a.name);
      circle.bubble(null);circle.marks([]);route=[];hintUntil=0;face.wish(null);face.act(null);face.done(true);
      walk.guests.portrait(true);if(walk.tom.out){const {x,z}=front.party;walk.tom.pose([{x:x+.05,z:z-1.25}],Math.PI)}if(walk.mate&&walk.mate.out)Object.assign(walk.mate,{x:front.party.x+.72,z:front.party.z-1.3,y:floorY,heading:Math.PI,speed:0,on:false,den:null});yard.items.bag.visible=false;mode='photo';walk.girl.wave=.6;yard.settle();
      setTimeout(()=>{
        if(!active||mode!=='photo')return;
        noises.play('shutter');
        circle.photo({title:'Фотография на память',text:names.length===ids.length?'Весь двор дружит!':'Лили и её друзья',names},[['Гуляем дальше',()=>{
          circle.hidePhoto();change('Гуляем дальше…',()=>{walk.guests.portrait(false);yard.items.bag.visible=walk.bag;mode='';face.done(false);yard.settle();yard.aim(leader().heading)})
        }]])
      },reduced?700:1700)
    })
  }
  function finish(){
    const done=walk.tasks.filter(q=>q.done).length,all=done===walk.tasks.length,pranks=walk.tom.pranks.filter(q=>q.done).length;
    if(!done&&!pranks){enter();return}
    mode='end';walk.over=true;walk.girl.cheer=1;face.done(true);
    // Turn both friends towards the lens.
    const out=(home.side==='x'?Math.PI/2:Math.PI)-.42;
    walk.girl.heading=out;walk.dog.heading=out;
    const q={x:walk.girl.x+Math.cos(out)*.75,z:walk.girl.z-Math.sin(out)*.75};
    if(nav.valid(q.x,q.z,.2)){walk.dog.x=q.x;walk.dog.z=q.z}
    // Winter stands on her other side, or in front of the two.
    if(walk.tom.out){const g=walk.girl,s=Math.sin(out),c=Math.cos(out);walk.tom.pose([[.62,.2],[.45,.6],[-.38,.75],[.9,0]].map(([a,b])=>({x:g.x-c*a+s*b,z:g.z+s*a+c*b})),out)}
    yard.settle();
    walks++;try{localStorage.setItem('lili.3d.walks',String(walks))}catch(e){}
    if(all)noises.play('fanfare');
    face.card('<h2>'+(all?'Отличная прогулка!':'Погуляли!')+'</h2><div class="row stars">'+
      (done?walk.tasks:walk.tom.pranks).map(q=>`<svg viewBox="0 0 48 48" style="opacity:${q.done?1:.22}"><use href="#spark" xlink:href="#spark"/></svg>`).join('')+'</div><p>'+
      (all?'Лили сделала все дела и счастливо виляет хвостом.':done?'Сделано дел: '+done+' из '+walk.tasks.length+'.':'')+
      (pranks?(done?'<br>':'')+'Шалости Винтера: '+pranks+' из '+walk.tom.pranks.length+'.':'')+(walk.hunt.feathers?' Пёрышек: '+walk.hunt.feathers+'.':'')+
      '<br>'+(walks===1?'Это ваша первая прогулка!':'Прогулок вместе: '+walks)+'</p>','end',
      [['Домой',()=>{face.card('');mode='';walk.over=false;enter()}],['Ещё погулять',()=>{face.card('');face.done(false);change('Гуляем ещё…',()=>{kept=null;fresh(true);yard.arrive()})},true]])
  }
  function guide(){
    ui.hide();
    face.card('<h2>Как гулять</h2><div class="deeds">'+[
      ['leash','Веди лапку или нажми на землю.'],
      ['nose','В облачке видно, чего хочет Лили. Нажми на него!'],
      ['heart','Жёлтая кнопка помогает сделать дело.'],
      ['bag','Убери за Лили. Мешочек брось в урну.'],
      ['girl','Портреты справа меняют, за кого ты играешь.'],
      ['friends','Лапки вверху покажут соседей. Выбери друга!'],
      ['kadjar','На парковке ждёт наша машина. Подойди к ней!']
    ].map(([i,text])=>face.use(iconId(i))+'<span>'+text+'</span>').join('')+'</div>','',[['Понятно',()=>face.card('')]])
  }

  // ---- Input
  // The voice of Winter. From the tree it calls Lili, on her back it makes her jump.
  // A voice changes something in the yard, whoever has it: a ring runs over the ground,
  // pigeons take off, something falls from a bush. The neighbours answer in friends.js.
  let soon=0,rung=-30,shrubs=null;
  function shout(a,soft,gently){
    yard.items.shout(a.x,a.z,soft);yard.birds.shout(a.x,a.z,soft);
    if(soft)return;
    shrubs=shrubs||nav.rounds.filter(c=>c.h>.4&&c.h<1.45&&c.r>.3);
    for(const c of shrubs)if(Math.hypot(c.x-a.x,c.z-a.z)<c.r+1.9){yard.toys.burst(season==='winter'?'snow':'leaves',c.x,c.h*.9,c.z,1.2);heard('fluff',c,.5);break}
    // Winter at home on the window sill has heard it as well.
    // Down he jumps, and when he is back he says so.
    const w=yard.catWindow;
    if(!w||(walk.skin==='red'?walk.mate.out:walk.tom.out)||Math.hypot(w.x-a.x,w.z-a.z)>=13)return;
    if(!gently)yard.sill.scare();
    if(calmFor<=0&&t-rung>25&&(a===leader()||a===walk.dog)){rung=t;soon=gently?.8:6}
  }
  function mew(){
    if(mewAge<=.66)return;
    const loudly=walk.skin==='red',tones=walk.games.find('cats');
    // Winter says it to one friend, Ryzhik to the whole yard, see play/cats.js.
    mewAge=0;mewIndex++;sound.play('meow',mewIndex,loudly?1.3:.5);walk.tom.call();walk.hunt.call();
    if(crew)crew.tell(walk.tom.den?'call':'meow');
    // He may answer Pufik, and sing with Vjuga.
    shout(walk.cat,!loudly,true);if(tones)tones.called(self());
    if(walk.guests.hear(true,walk.cat))yard.items.notes.burst(walk.cat.x,walk.cat.y+.7,walk.cat.z);
    if(walk.tom.on)walk.hop();
    if(sideOf(walk.cat.x,walk.cat.z)==='arch')noises.play('echo')
  }
  // `gently`: her first word after somebody has chosen her. Of that no cat is afraid.
  function bark(gently){
    if(barkAge<=.62)return;
    barkAge=0;barkIndex++;if(crew&&!echo)crew.tell('bark',gently===true?1:0);
    shout(walk.dog,false,gently===true);
    const sung=walk.guests.hear(false,walk.dog,gently===true);
    if(sung){yard.items.notes.burst(walk.dog.x,1.1,walk.dog.z);noises.play('howl',.8,{note:sung.howl,lili:true});return}
    if(gently!==true)alarm(walk.guests.fright.fresh());
    sound.play('bark',barkIndex);
    if(sideOf(walk.dog.x,walk.dog.z)==='arch')noises.play('echo')
  }
  function show(seconds){hintUntil=t+seconds;routeAt=0;route=[]}
  function hint(){
    if(mode||walk.busy())return;
    // Asked for it, he always has an idea, see wish() in winter-play.js.
    const w=walk.wish()||feline()&&walk.tom.wish(true)||null;
    show(25);sound.play('hint');
    if(feline()){say(w?w.say||kitty()+' хочет '+whims[w.id]+'!':kitty()+' всё успел! Мур-р!',2.6);return}
    if(!w){say('Поиграйте вместе!',2.2);return}
    say((walk.mess||walk.bag)&&w.id==='toilet'&&walk.who==='girl'?(walk.mess?'Нужно убрать за Лили.':'Мешочек — в урну!'):w.id==='home'?'Пора домой!':
      walk.treasure?'Отнесём мячик Боре!':w.id==='friends'&&w.icon==='ball'?'Поищем мячик Бори!':
      walk.guests.playing()?rule(walk.guests.find(walk.guests.playing()).game):w.say||(w.icon==='girl'?'Отнеси мячик девочке!':w.icon==='beg-water'?'Лили хочет пить!':/^beg/.test(w.icon)?'Лили зовёт играть!':wants[walk.who][w.id]),2.6)
  }
  function click(id){
    if(ui.visiting()&&/^(go-out|yard-(crew|swap|cat|red))$/.test(id)){ui.hide();ui.visitor(id);return true}
    // Out of the pause of whoever plays alone, wherever that is.
    if(id==='yard-crew'&&!party&&!busy){sound.unlock();sound.play('tap');ui.hide();ui.visitor(id);return true}
    if(id==='yard-prank'&&!active){ui.visitor(id);return true}
    if(id==='go-out'&&!active){ui.leave(()=>open());return true}
    if(id==='go-out'){open();return true}
    // Indoors the yellow button belongs to the games of the flat, see home/play.js.
    if(!active&&/^yard-act/.test(id))return !!ui.flat&&ui.flat(id);
    if(!active||busy)return false;
    sound.unlock();
    // On a ride there is a horn instead of a bark and of a jump.
    if(walk.car.riding()&&(id==='woof'||id==='jump'))id='car-honk';
    if(/^car-/.test(id)){walk.car.choose(id);return true}
    switch(id){
      case 'yard-act':walk.press();return true;
      // The finger stays on it, see `hold` in games.js.
      case 'yard-act-down':return walk.grab(true);
      case 'yard-act-up':return walk.grab(false);
      case 'yard-prank':if(walk.antics&&walk.antics.press())sound.play('tap');return true;
      // The same for a snowball, see grab() in antics.js.
      case 'yard-prank-down':return !!walk.antics&&walk.antics.grab(true);
      case 'yard-prank-up':return !!walk.antics&&walk.antics.grab(false);
      case 'friends':showAlbum(!album);return true;
      case 'yard-crew':ui.hide();party.lobby();return true;
      case 'yard-red':portraitOf(2);return true;
      case 'yard-swap':{
        if(crew){portraitOf(0);return true}
        // Lili and the girl take turns on this one. From Winter it leads to Lili.
        become(feline()?'dog':undefined);return true
      }
      case 'yard-cat':if(crew){portraitOf(1);return true}become(feline()?'girl':'cat');return true;
      case 'wish':case 'chores':case 'counter':hint();return true;
      case 'woof':if(walk.games.voice(self()));else if(feline())mew();else if(walk.away(walk.dog))wave();else bark();if(!mode)show(12);return true;
      case 'jump':if(walk.hop()){if(!walk.tom.den)sound.play('spring',0)}else if(walk.treasure&&(!feline()||walk.tom.on))say('Сначала отнесём мячик!',1.6);return true;
      case 'center':yard.follow.center();return true;
      case 'how':guide();return true;
      case 'yard-leave':ui.hide();goHome();return true
    }
    return false
  }
  // Free: ask the server for this hero. Taken: go and see who it is.
  function portraitOf(i){
    const q=others[i];
    if(!q||walk.car.riding()||t-swapped<.38)return;
    swapped=t;if(q.busy){if(q.here&&walk.games.secret(crew.body(q.hero)))say('Тс-с! '+known(q.hero,q.name)+' прячется!',1.8);else if(q.here)visitFriend(q.hero);else if(q.inside&&!mode&&!light.on&&!walk.busy()&&!walk.games.busy()&&!walk.games.only()){say(known(q.hero,q.name)+' дома! Бежим!',1.8);dismount();doorway().go()}else say(known(q.hero,q.name)+(q.inside?' дома!':' сейчас придёт!'),1.8)}else party.sit(q.hero)
  }
  let swapped=-1;
  const iam={girl:'Привет! Теперь ты Девочка!',dog:'Гав! Теперь ты Лили!',cat:'Мяу! Теперь ты Винтер!',red:'Мяу! Теперь ты Рыжик!'};
  // The lens glides over to her, she turns her back to it, looks round over her shoulder,
  // right at the child, and says her word: that is me now.
  function greet(h){
    const a=leader();calmFor=3.5;yard.shift(nav,a);
    if(walk.busy()||walk.see.riding()||a.air||a.y>.1)return;
    const away=Math.PI-yard.view.yaw,off=turn(away,a.heading);
    turned=.5;turnBy=away+(off<0?-.9:.9);
    if(walk.antics)walk.antics.film('peek',h,'');
    if(h==='dog')setTimeout(()=>{if(active&&walk&&walk.who==='dog'&&!walk.busy())bark(true)},420);else if(h==='girl')noises.play('giggle',.8,{voice:0})
  }
  function become(name){
    // Children tap twice, and the same button already shows somebody else.
    if(t-swapped<.38)return;
    swapped=t;
    const was=walk.who,who=walk.swap(name);
    if(who===was){if(name==='cat')say(wait,1.6);return}
    sound.play('tap');face.swap(who);route=[];routeAt=0;
    if(who==='cat'){mewAge=9;mew();show(20)}
    const h=who==='cat'?walk.skin:who;say(iam[h],1.7);greet(h)
  }
  // Behind the curtain and while everybody poses no key may open or start anything.
  const posing=()=>busy||mode==='photo';
  function key(code){
    if(posing())return;
    if(play.showing())return;
    if(code==='KeyX'||code==='Enter'){if(!click('yard-act-down'))click('yard-act')}
    else if(code==='KeyG')playroom();
    else if(code==='KeyZ'){if(!click('yard-prank-down'))click('yard-prank')}
    else if(code==='Space')click('jump');
    else if(code==='KeyB')click('woof');
    else if(code==='KeyC')center();
    else if(code==='KeyT')hint();
    else if(code==='KeyV'){const i=crew?others.findIndex(q=>!q.busy):0;if(i>=0)click(['yard-swap','yard-cat','yard-red'][i])}
    else if(code==='KeyM'&&!walk.car.riding())ui.reveal('map-view')
  }
  // A key goes up again, or the window has lost the keyboard.
  function keyup(code){if(!active)return;if(code==='KeyX'||code==='Enter'||!code)walk.grab(false);if((code==='KeyZ'||!code)&&walk.antics)walk.antics.grab(false)}
  function center(){
    const lead=leader();
    yard.view.heading=lead.heading;yard.follow.center()
  }
  // A finger on the picture that a game wants for itself, see finger() in games.js.
  function finger(phase,q){if(!active||!yard||busy||mode||play.showing()){if(phase===2&&walk)walk.games.finger(2,q);return false}q.at=p=>yard.project(p.x,p.y||0,p.z);return walk.games.finger(phase,q)}
  function orbit(dx,dy){if(!yard||busy)return;yard.follow.orbit(-dx*.006);yard.view.tilt=clamp(yard.view.tilt+dy*.004,-.4,.9)}
  // Less than 1: the house stands between the lens and the point.
  function sight(q){
    const c=yard.camera.position,dx=q.x-c.x||1e-6,dz=q.z-c.z||1e-6;let k=1;
    for(const b of nav.blocks)if(b.id==='house'){
      const x0=(b.x0-c.x)/dx,x1=(b.x1-c.x)/dx,z0=(b.z0-c.z)/dz,z1=(b.z1-c.z)/dz;
      const from=Math.max(Math.min(x0,x1),Math.min(z0,z1)),to=Math.min(Math.max(x0,x1),Math.max(z0,z1));
      if(from<=to&&to>0&&from<k)k=Math.max(0,from)
    }
    return k
  }
  // A finger on the family car, wherever it is right now.
  function onCar(x,y){
    const {x:X,z:Z,heading:h}=walk.car.car,c=Math.cos(h),n=Math.sin(h),g=walk.girl;let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;
    if(Math.hypot(X-g.x,Z-g.z)>19||sight({x:X,z:Z})<1)return false;
    for(const a of [-.8,.8])for(const b of [-1.95,1.95])for(const up of [.15,1.4]){
      const v=yard.project(X+c*a+n*b,up,Z-n*a+c*b);
      if(!v.front)return false;
      x0=Math.min(x0,v.x);x1=Math.max(x1,v.x);y0=Math.min(y0,v.y);y1=Math.max(y1,v.y)
    }
    const r=Math.max(6,(50-Math.min(x1-x0,y1-y0))/2);
    return x>x0-r&&x<x1+r&&y>y0-r&&y<y1+r
  }
  function tap(x,y){
    if(!active||mode||busy)return;
    const lead0=leader();
    if(walk.car.riding()){if(onCar(x,y))walk.car.honk();return}
    const near=(q,h,r)=>{const v=yard.project(q.x,h,q.z);return v.front&&Math.hypot(v.x-x,v.y-y)<r};
    // Close to the lens a dog or a tree is much bigger than a fingertip.
    const size=(q,h,m)=>{const a=yard.project(q.x,h+.5,q.z),b=yard.project(q.x,h-.5,q.z);return a.front&&b.front?Math.abs(a.y-b.y)*m:0};
    const off=(q,h)=>{const v=yard.project(q.x,h,q.z);return v.front?Math.hypot(v.x-x,v.y-y):1e4};
    const lili=()=>near(walk.dog,.45,Math.max(58,size(walk.dog,.45,.5)));
    const a=walk.action(),hit=circle.under(x,y),playing=walk.guests.playing(),guest=walk.act==='guest';
    // In the tree: a finger on Lili or on the bough drops the snow, one far away means down.
    if(walk.tom.den&&feline()){
      const q=yard.groundPoint(x,y);
      if(near(walk.dog,.4,90)||near(walk.cat,2.3,90)||q&&Math.hypot(q.x-spruce.x,q.z-spruce.z)<4)walk.use();else walk.tom.jump();
      return
    }
    // On the seesaw every tap is a bounce. Only the ground in front of it means: down.
    if(walk.see.riding()){const q=yard.groundPoint(x,y),to=q&&walk.see.off(q);if(to)walk.see.jump(to);else walk.use();return}
    // On the hunt: a finger on the birds means «Прыг!», one far behind him the end.
    if(walk.hunt.on){
      const q=yard.groundPoint(x,y);
      if(!q){walk.hunt.leap();return}
      if(walk.hunt.tap(q))return;
      walk.stop();walk.send(q);return
    }
    // One of the later games has the stick: a finger belongs to it, or means the end.
    if(walk.games.busy()){const q=yard.groundPoint(x,y);if(walk.games.tap(q,p=>off(p,p.y||0)))return;walk.stop();if(q)walk.send(q);return}
    // Whoever pulls or scrubs taps fast and anywhere.
    if(a&&(a.id==='pull'||a.id==='car-scrub')){walk.use();return}
    // A finger on what hangs over a neighbour is meant for that neighbour.
    if(hit==='bubble'){
      const b=walk.guests.bubble();
      if(a&&a.id==='reply')walk.use();
      else if(b&&b.icon==='chase'&&!walk.busy())walk.send(walk.guests.beside(walk.guests.find(b.id),.5));
      return
    }
    if(hit==='door'){dismount();doorway().go();return}
    // A second tap on his portrait must not call the meeting off.
    if(hit){if(guest)return;if(!playing||playing==='baton')seek(hit);else hint();return}
    if(!(walk.skin==='red'?walk.mate.out:walk.tom.out)&&yard.catWindow&&near(yard.catWindow,yard.catWindow.y,46)&&sight(yard.catWindow)>.95){meow();return}
    // Another player: run to him. Lili and the girl have more to offer, see below.
    if(crew&&!guest&&!walk.busy()){
      const pal=others.filter(q=>q.here&&!(q.hero==='dog'&&(walk.who==='girl'||feline()&&!walk.tom.on))).map(q=>({q,a:crew.body(q.hero)})).filter(({q,a})=>{const h=q.hero==='girl'?.8:a.y+.35;return near(a,h,Math.max(50,size(a,h,q.hero==='girl'?.6:.35)))&&sight(a)===1}).sort((p,q)=>off(p.a,p.a.y+.4)-off(q.a,q.a.y+.4))[0];
      if(pal&&off(pal.a,pal.a.y+.4)<=off(walk.dog,.45)+(walk.who==='girl'?0:1e4)){visitFriend(pal.q.hero);return}
    }
    const ears=together()?leader():walk.girl;
    const touched=walk.guests.everyone.filter(q=>!q.gone&&Math.hypot(q.x-ears.x,q.z-ears.z)<19&&near(q,(q.kind==='cat'?q.y:0)+.3,guest?60:48)&&sight(q)===1)[0];
    if(walk.tom.out&&!walk.tom.on&&!feline()&&!walk.busy()&&near(walk.cat,walk.cat.y+.3,46)&&sight(walk.cat)===1&&
      // Side by side on a small screen: whoever is nearer to the finger.
      (walk.who!=='girl'||off(walk.cat,walk.cat.y+.3)<=off(walk.dog,.45))){
      noises.play('purr');fond(walk.cat);mewAge=0;mewIndex++;sound.play('meow',mewIndex);return
    }
    if(!guest&&!walk.busy()){
      const thing=walk.games.things().filter(q=>near(q,q.y||0,Math.max(q.r||46,size(q,q.y||0,.4)))&&sight(q)>.9).sort((p,q)=>off(p,p.y||0)-off(q,q.y||0))[0];
      // One of us in front of it is meant himself.
      const before=thing&&[[walk.dog,.45,.42],[walk.girl,.8,.34]].concat(walk.tom.out?[[walk.cat,walk.cat.y+.3,.34]]:[]).some(([b,h,m])=>near(b,h,size(b,h,m))&&off(b,h)<off(thing,thing.y||0));
      if(thing&&!before&&!(touched&&off(touched,.3)<off(thing,thing.y||0))){thing.tap();return}
    }
    if(feline()&&!guest){
      // What a cat likes to be sent to: Lili's back, the spruce, a seat.
      // A neighbour right next to her may be meant: whoever is nearer to the finger.
      if(!walk.tom.on&&lili()&&!(touched&&off(touched,(touched.kind==='cat'?touched.y:0)+.3)<off(walk.dog,.45))&&walk.tom.reach()&&walk.play('guest',walk.tom.mount))return;
      const me=walk.cat,close=q=>Math.hypot(q.x-me.x,q.z-me.z);
      if(!walk.tom.on&&close(spruce)<15&&sight(spruce)>.8&&[.8,1.4,2,2.7,3.4,4.1,4.8].some(h=>near(spruce,h,Math.max(70,size(spruce,h,1.15*spruce.r*(1-h/spruce.h)))))){walk.play('guest',walk.tom.hide);return}
      const seat=!walk.tom.on&&!touched&&walk.tom.benches.filter(q=>!walk.tom.taken(q)&&close(q)<12&&close(q)>.7&&near(q,.45,44)&&sight(q)===1)[0];
      if(seat){walk.play('guest',walk.tom.onBench(seat));return}
    }
    if(lili()&&walk.who==='girl'){
      if(a&&a.id==='reply')walk.use();
      // On her way with the ball or to the bowl she is not called back: the girl cheers her on.
      else if(walk.aide.busy('dog')&&!/^(sniff|light)$/.test(walk.aide.name)){walk.girl.cheer=1;noises.play('giggle',.7,{voice:0})}
      else if(Math.hypot(walk.dog.x-walk.girl.x,walk.dog.z-walk.girl.z)>7){if(walk.away(walk.dog))wave();else bark()}
      else if(!walk.play('pat')){if(walk.away(walk.dog))wave();else bark()}
      return
    }
    if(walk.who==='dog'&&!guest&&!walk.away(walk.girl)&&near(walk.girl,.8,Math.max(50,size(walk.girl,.8,.6)))&&sight(walk.girl)===1&&!(touched&&off(touched,.3)<off(walk.girl,.8))){cuddle();return}
    if(a&&a.at&&a.id!=='toss'&&a.id!=='ask'&&a.at!==lead0&&near(a.at,.5,56)){walk.use();return}
    // A finger on myself: I do what my button says, or say my word.
    if(!guest&&!walk.busy()&&!feline()&&!touched&&sight(lead0)===1&&near(lead0,lead0===walk.girl?.8:lead0.y+.38,Math.max(34,size(lead0,.6,lead0===walk.girl?.3:.24)))){
      if(a&&a.at===lead0)walk.use();else if(lead0===walk.dog)bark();else{walk.girl.wave=1;noises.play('giggle',.7,{voice:0})}
      return
    }
    const car=onCar(x,y);
    // Children tap twice. The second tap must not call the meeting off.
    if(guest&&(touched||car))return;
    if(touched&&!walk.busy()&&(!playing||playing==='baton'&&touched.id!==playing)){seek(touched.id);return}
    if(car&&!playing){visit();return}
    const q=yard.groundPoint(x,y),lead=leader();
    if(!q)return;
    // A door or a wall was meant, not the ground on the far side of the house.
    const k=sight(q),c=yard.camera.position;
    if(k<1){q.x=c.x+(q.x-c.x)*k;q.z=c.z+(q.z-c.z)*k}
    if(Math.hypot(q.x-lead.x,q.z-lead.z)<19)walk.send(q)
  }
  function map(holder){
    // Who hides just now is not on it, see secret() in games.js. Then alone, too, it shows one by one who is there.
    const c=crew||(walk.games.only()?{me:self,skin:()=>walk.skin,body:h=>h==='girl'?walk.girl:h==='dog'?walk.dog:walk.cat}:null);
    const all=c&&['girl','dog','cat','red'].filter(h=>h==='girl'||h==='dog'||(h===c.skin()?walk.tom.out:!!walk.mate&&walk.mate.out)).filter(h=>!walk.games.secret(c.body(h))).map(h=>({hero:h,x:c.body(h).x,z:c.body(h).z}));
    if(all)all.sort((a,b)=>(b.hero===c.me()?1:0)-(a.hero===c.me()?1:0));
    showYardMap(holder,{girl:walk.girl,dog:walk.dog,crew:all||null,cat:walk.tom.out?walk.cat:null,season,
      friends:walk.guests.list(),car:{x:front.kadjar.x,z:front.kadjar.z,name:'Наша машина'},hosts:{x:post.x,z:post.z,name:'Бабушка и дедушка'},
      tasks:feline()?walk.tom.pranks.map(q=>({id:q.id,name:q.title,done:q.done,icon:ownIcon(q.icon),...walk.tom.place(q.id)})):
        walk.tasks.map(q=>({id:q.id,name:q.title,done:q.done,icon:q.id,...pointOf(q.id)})),
      onSelect(point,name,id){ui.hide();dismount();if(id==='kadjar')visit();else if(id==='hosts')hosts();else if(id)seek(id);else if(name==='Домой')doorway().go();else head(point,'Идём! '+name)}})
  }
  function pointOf(id){const q=walk.target(id);return {x:q.x,z:q.z}}

  // ---- Every frame
  function frame(dt,input){
    // Behind the curtain of the weather the others hear that I am still there.
    if(active&&turning&&crew){crew.freeze(true);crew.flush()}
    if(!active||!yard)return;
    const muted=$('sound').classList.contains('off')||document.hidden;
    if(muted!==quiet){quiet=muted;noises.setEnabled(!muted)}
    // A pause is mine alone: the others go on, and whom I lead goes on breathing.
    const still=ui.modal()||face.showing()&&mode!=='end'||album||dash.showing()||play.showing()||study.showing()||!!party&&party.asking();
    const halt=busy||still&&!together();
    if(still)input={a:0,f:0,yaw:0,drag:false};
    if(!halt)t+=dt;
    const lead=leader();
    yard.view.follow=s.follow;
    if(input.drag||input.yaw){walk.guests.look();walk.car.look();walk.hunt.look()}
    if(!halt){
      barkAge+=dt;walk.dog.bark=sound.pulse(barkIndex,barkAge);
      mewAge+=dt;walk.cat.meow=sound.pulse(mewIndex,mewAge,'meow');
      if(crew){mateAge+=dt;walk.mate.meow=sound.pulse(mateIndex,mateAge,'meow')}
      const n=Math.max(1,Math.ceil(dt/.02));
      if(input.yaw)yard.follow.orbit(input.yaw*dt*2.4);
      if(mode!=='photo')for(let i=0;i<n;i++){
        const a=mode?0:input.a,f=mode?0:input.f,out=doorway().facing(),yaw=out!==null?yard.follow.basis(a,f,out):doorway().busy()?yard.follow.basis(0,0):yard.follow.basis(a,f);
        const x=Math.cos(yaw)*a+Math.sin(yaw)*f,z=Math.sin(yaw)*a-Math.cos(yaw)*f;
        const ox=lead.x,oz=lead.z;
        walk.lens=yard.camera.position;walk.tick(dt/n,{x,z,a,more:i<n-1});
        if(gaze>0){
          gaze=x||z||walk.busy()||walk.ordered()?0:gaze-dt/n;
          lead.heading+=turn(lead.heading,Math.atan2(front.kadjar.x-lead.x,front.kadjar.z-lead.z))*(1-Math.exp(-dt/n*10))
        }
        // Chosen a moment ago: her back to the lens, her face over the shoulder.
        if(turned>0){turned=x||z||walk.busy()||walk.ordered()?0:turned-dt/n;lead.heading+=turn(lead.heading,turnBy)*(1-Math.exp(-dt/n*9))}
        yard.view.heading=lead.heading;
        const moving=Math.hypot(x,z)>.1,auto=!moving&&lead.pace>.5&&Math.hypot(lead.x-ox,lead.z-oz)>1e-4;
        yard.follow.update(dt/n,moving?x:auto?Math.sin(lead.heading):0,moving?z:auto?Math.cos(lead.heading):0,input.drag||input.yaw||walk.act==='guest'||walk.games.busy()&&!walk.roams||walk.games.steady(),auto)
      }
    }
    if(crew&&!busy){crew.freeze(mode==='photo');crew.flush()}
    // Over a picture nobody hears the others: then he does not speak for them, either.
    if(vote&&!busy&&!mode){vote.tick();if(!yard||turning)return}
    card.show(vote&&!mode?vote.view():null,vote&&crew.me());
    // The one she runs to came along by himself.
    if(pocket&&t>pocket){pocket=0;yard.items.showBall(false)}
    if(!halt&&hunt&&(walk.ordered()!==hunt.order||hunt.near()))hunt=null;
    if(!halt&&meant&&t>meant.at&&(!walk.busy()||t>meant.till)){const g=t<meant.till&&walk.games.menu().find(q=>q.id===meant.id);meant=null;if(g&&!/^(girl|dog|cat)$/.test(g.off))choose(g)}
    if(!halt&&t<hintUntil&&t>=routeAt){
      routeAt=t+.45;const w=walk.wish(),to=w?w.at:lead,lumps=walk.games.lumps();
      // The same goal: only drop the corners already passed.
      if(route.length&&routeTo&&Math.hypot(to.x-routeTo.x,to.z-routeTo.z)<.3&&Math.hypot(route[0].x-lead.x,route[0].z-lead.z)<routeGap+.1&&nav.clear(lead,route[0],lumps)){
        while(route.length>1&&nav.clear(lead,route[1],lumps))route.shift()
      }else{route=nav.path(lead,[to],lumps);routeTo={x:to.x,z:to.z}}
      routeGap=route.length?Math.hypot(route[0].x-lead.x,route[0].z-lead.z):0;
    }
    if(t>=hintUntil&&route.length)route=[];
    if(!halt)world.adapt(dt);
    // Lili needs no crumbs, she has a nose: see paws-parts.js.
    const led=walk.act||!!walk.games&&walk.games.still();walk.scent=walk.who==='dog'&&!led?route:null;
    const {contact,flew}=yard.render(walk,halt?0:dt,t,{route:led||walk.scent?none:route,mode});
    drive(halt||!!mode,dt);
    if(halt||mode==='photo')return;
    neighbours(lead);
    if(crew)mates(lead);
    if(soon>0&&(soon-=dt)<=0)meow();
    if(flew){noises.play('flap');walk.flock(flew)}
    if(yard.birds.nearest)walk.birdsAt=yard.birds.nearest(walk.girl)
    footsteps(contact,dt);
    catWatch(dt);
    const filming=doorway().busy();if(greeting&&!filming){say(...greeting);greeting=null}
    const zone=filming?zoneAt(mat.x,mat.z):zoneAt(lead.x,lead.z),place=zone&&(zone.id!=='tree'||season==='winter')?zone.name:'Газон';
    if(place!==$('room').textContent){
      placed=t+3;
      if(zone&&zone.id==='play'&&!feline()&&!walk.games.only())say('На площадку с собаками нельзя. Погуляем рядом!',3);
      $('room').textContent=place
    }
    face.where(t<placed,side==='front');
    // Some thirty games are asked what the two buttons could do. Whoever only strolls about sees no difference between
    // sixty answers a second and nine. In a scene or a game, and as soon as anything changes, they are asked at once;
    // a finger never waits, press() asks for itself.
    const calm=!walk.busy()&&!walk.games.busy()&&!walk.over,sign=walk.who+walk.skin+mode+filming+(calm?1:0)+walk.games.only(),due=!calm||sign!==offered.sign||t>=offered.at||t<offered.at-.2;
    if(due){offered.at=t+.11;offered.sign=sign}
    if(mode||walk.car.riding()||walk.antics&&walk.antics.view())offered.doing=null;else if(due)offered.doing=walk.button();
    const doing=offered.doing;face.act(doing);face.hop(doing&&doing.hop);
    const peep=mode?null:walk.hunt.peep();face.peep(peep,peep&&yard.project(peep.b.x,peep.b.y+.46,peep.b.z));
    const only=walk.games.only();play.button(!mode&&!filming&&!still&&!walk.car.riding()&&!only);play.news(gifts.news('yard'));play.round(mode?null:walk.games.rounds.view(),walk.games.rounds.quit);{const c=mode||filming||still?null:walk.games.rounds.encore();play.again(c,c&&(()=>{dismount();walk.games.rounds.start(c.name)}))}play.gauge(mode||still?null:walk.games.gauge());play.pads(mode||still||filming?null:walk.games.pads());face.speech(mode?null:walk.games.speech());
    if(walk.antics){if(mode||filming)offered.prank=null;else if(due)offered.prank=walk.antics.button();face.prank(offered.prank,walk.antics.waiting())}
    const w=walk.wish(),own=feline();
    face.calls(!!w&&!!w.voice&&!mode);
    face.chores(own?walk.tom.pranks:walk.tasks,w?w.id:'',own?walk.skin==='red'?'red':'cat':false);
    const m=yard.project(walk.girl.x,.9,walk.girl.z),mate=m.front?m.x:-1;
    const o=own?walk.cat:walk.who==='girl'?walk.girl:walk.dog,at=yard.project(o.x,o.y+(own?.8:o===walk.girl?1.7:.98),o.z);
    // Not while the lens is still flying in: she is not in the picture yet.
    face.wish(mode||still||filming||yard.arriving()||walk.busy()||w&&w.quiet||walk.antics&&walk.antics.view()||posted(o,at)?null:w,at,o===walk.girl?-1:mate)
  }
  const offered={at:0,sign:'',doing:null,prank:null};
  // The bubble must not lie on a signpost: that picture is to be seen and touched.
  function posted(o,at){
    return front.waymarks.some(({x,z,to})=>{
      if(Math.hypot(x-o.x,z-o.z)>9)return false;
      const n=.36/Math.hypot(to[0],to[1]),a=yard.project(x+to[0]*n,2.45,z+to[1]*n),b=yard.project(x+to[0]*n,1.35,z+to[1]*n),m=Math.abs(a.y-b.y)/1.1;
      return a.front&&b.front&&Math.abs(a.x-at.x-34)<.72*m+36&&at.y-55>a.y-36&&at.y-55<b.y+36
    })
  }
  // The car: its buttons, its engine and what sounds as long as it lasts.
  function drive(halt,dt){
    const c=walk.car,k=c.car,riding=c.riding();
    noises.engine(riding&&!halt,k.speed);
    // The tune of the dance waits with the game and comes back on the beat.
    if(c.party.on&&halt!==hushed&&(halt||c.party.t%2<dt)){hushed=halt;if(halt)noises.stop('car-disco');else noises.play('car-disco')}
    if(halt)return;
    if(riding&&k.reverse>.5)noises.play('car-reverse',.8);
    if(riding&&k.wipers>.5)noises.play('car-wipers',.8);
    // The jokes of the car need hands, or at least a dog.
    const list=feline()||walk.away(walk.girl)||walk.away(walk.dog)?null:c.menu(leader());
    dash.panel(list);dash.ride(c.ride());
    if(list&&!noticed){noticed=true;if(!jokes.length)say('Это наша машина! Нажми на картинку.',3.4)}
  }
  // Bubbles and little portraits over the neighbours, and the sound of the street.
  function neighbours(lead){
    const now=sideOf(lead.x,lead.z)==='front'?'front':'yard';
    if(now!==side){
      side=now;noises.ambience(true,season,side);
      if(side==='front'&&!welcome&&!(walk.games&&walk.games.busy())){welcome=true;if(!walk.busy())say(pals.length?'Друзья уже гуляют!':'Тут гуляют соседские собаки!',3)}
    }
    const {everyone,find}=walk.guests,b=mode?null:walk.guests.bubble();
    const tall=q=>q.kind==='cat'?q.y+.62:{spitz:.62,dachshund:.6,corgi:.68,labrador:1.02,husky:1.02,bulldog:.7}[q.breed];
    circle.bubble(b,b&&yard.project(find(b.id).x,tall(find(b.id))+.12,find(b.id).z));
    marks.length=0;
    // A close-up has the picture for itself: no portrait and no house lies on a face.
    const close=walk.act==='guest'||!!walk.guests.shot(yard.view.yaw)||!!(walk.antics&&walk.antics.view())||!!(walk.games&&walk.games.view(yard.camera.aspect))||yard.arriving();
    if(side==='front'&&!mode&&!close)for(const q of everyone){
      const d=Math.hypot(q.x-lead.x,q.z-lead.z);
      // No question marks for somebody who cannot answer them alone.
      if(q.gone||q.known||d>15||b&&b.id===q.id||walk.who==='girl'&&walk.away(walk.dog))continue;
      const v=yard.project(q.x,tall(q),q.z);
      marks.push({id:q.id,icon:q.icon,x:v.x,y:v.y,front:v.front,scale:clamp(1.25-d/22,.55,1.1)})
    }
    // A little house floats over our own door as long as one is far from it.
    const m=mode||close?null:doorway().mark(),v=m&&yard.project(m.x,m.y,m.z);
    if(m)marks.push({id:'door',icon:'home',x:v.x,y:v.y,front:v.front&&sight(m)>.95,scale:clamp(1.02-m.d/50,.5,.86)});
    // A scene at the car belongs to the car: no faces on top of it.
    circle.marks(walk.car.act()||walk.car.riding()?[]:marks)
  }
  const marks=[];
  // Winter keeps an eye on them from his window.
  function catWatch(dt){
    const w=yard.catWindow,g=walk.girl;
    if(!w||mode||(walk.skin==='red'?walk.mate.out:walk.tom.out))return;
    purr-=dt;calmFor-=dt;
    if(purr>0||calmFor>0||Math.hypot(g.x-w.x,g.z-w.z)>7.5||walk.busy())return;
    const v=yard.project(w.x,w.y,w.z);
    if(v.front&&v.x>0&&v.y>0&&v.x<innerWidth&&v.y<innerHeight){purr=70;meow()}
  }
  function meow(){sound.play('meow',Math.floor(t));say('Винтер смотрит из окна! Мяу!',2.2)}
  const fond=q=>yard.items.hearts.burst(q.x,q.y+.55,q.z);
  let variant=0,pad=0;
  function footsteps(contact,dt){
    const d=walk.dog,g=walk.girl,hard=paved(d.x,d.z);
    if(contact&&d.speed>.03&&!d.air){
      const near=together()?loud(d):1;
      if(near<.15);
      else if(hard)sound.play('step',variant=(variant+1+Math.floor(Math.random()*7))%8,.75*near);
      else noises.play(season==='winter'?'crunch':'grass',.4*near)
    }
    // Cats are hardly heard at all.
    // Winter not at all, Ryzhik stamps like a little horse.
    if(walk.skin==='red'?walk.tom.out&&!walk.tom.on&&!walk.cat.air:!!walk.mate&&walk.mate.out&&!walk.mate.on&&!walk.mate.air){const c=walk.skin==='red'?walk.cat:walk.mate,near=c===leader()?1:loud(c);pad+=c.pace*dt;if(pad>.42){pad=0;if(near>.1)noises.play(season==='winter'?'crunch':paved(c.x,c.z)?'step':'grass',.42*near)}}
    // Her feet are on the ground only when she does not sit on something.
    travelled+=g.pace*dt;stepAt+=g.fun&&g.fun.hip>.5?0:g.pace*dt;
    if(stepAt>.62){stepAt=0;const near=together()?loud(g):1;if(near>.15)noises.play(season==='winter'?'crunch':paved(g.x,g.z)?'step':'grass',.55*near)}
  }
  // The front door of the flat. The button appears next to the mat.
  function door(){
    const guest=ui.visiting(),show=(s.mode==='free'||s.mode==='play'||guest)&&!ui.modal()&&!s.carry&&!s.door.busy()&&Math.hypot(s.p.x,s.p.z-5)<1.75;
    face.door(show);if(!active)face.inside(guest)
  }
  function tapDoor(x,y){
    if(s.carry||s.mode!=='free'&&s.mode!=='play'&&!ui.visiting()||s.room!=='hall'||s.p.z<1.4)return false;
    const canvas=world.renderer.domElement;
    const a=p3(-.6,2.05,5.1).project(world.camera),b=p3(.6,.1,5.1).project(world.camera);
    if(a.z>1||b.z>1)return false;
    const X=v=>(v.x+1)*canvas.clientWidth/2,Y=v=>(1-v.y)*canvas.clientHeight/2;
    if(x<Math.min(X(a),X(b))||x>Math.max(X(a),X(b))||y<Y(a)||y>Y(b))return false;
    click('go-out');
    return true
  }
  function escape(){
    if(active&&posing())return true;
    if(play.showing()){play.hide();return true}
    if(active&&album){showAlbum(false);return true}
    if(!active||!face.showing())return false;
    if(mode!=='end')face.card('');
    return true
  }
  return {novelties,gifts,showing:()=>play.showing()||study.showing()||active&&(face.showing()||circle.showing()||dash.showing()),play,medals,tickets,pro,study,keep,open,close,frame,click,key,keyup,tap,orbit,finger,center,map,door,tapDoor,escape,active:()=>active,season:()=>season,pickSeason,atMenu,weather,wished:wished.now,party:()=>!!party,crewButton:face.crewButton,
    // For social.js: news from the server while the yard is open.
    // The same button, sounds and flash for the pranks at home, see home-antics.js.
    // And the names and portraits of the friends for home-visit.js.
    face:{tags:face.tags,crew:face.crew,no:face.no,act:face.act,hop:face.hop,quit:()=>face.open(false)},
    pranks:{show:(o,call)=>face.prank(s.door&&s.door.busy()?null:o,call),flash:face.flash,glass:face.glass,play(name,gain,more){noises.setEnabled(!$('sound').classList.contains('off'));noises.play(name,gain,more)},wire(){noises.setEnabled(!$('sound').classList.contains('off'));return noises.wire()}},
    seated,seats(list){if(crew){crew.sit(list);if(active)face.pause(!!vote&&vote.resting(),walk.lodger())}},hears(h,m){if(crew)crew.take(h,m)},refused(h){if(!active)return;denied=t;face.no(h);sound.play('spring',0);say(titles[h]+': уже играют! Выбери другого.',2.6)},
    hero:()=>crew?crew.me():'',together,announce:(text,time)=>active&&say(text,time),lost(){if(crew)crew.sit([null,null,null,null])},busy:()=>busy,debug:()=>({crew,vote,card,circle,dash,noises,seek,walk,yard,nav,season,mode,event})}
}
