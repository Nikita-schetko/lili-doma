// The common yard of the family. The lobby shows who plays, yard-link.js talks to
// the server, outing.js walks. This file only passes the word between the three.
import {yardLink,breath} from './yard-link.js';
import {makeLobby} from './lobby.js';
import {makeWaiting} from './waiting.js';
import {makePeep} from './peep.js';
import {heroes} from './yard/crew.js';

export function makeSocial({sound,outing,home,ui}){
  let link=null,list=null,place=null,going=0,waiting=0,ending=0;
  // Set while I am in the flat, see home-crew.js. My place in the yard stays mine.
  let inside=false;
  // `turn`: my spot in the line of a full yard, {y,n}. `told`: a list has come since, before that the old
  // one may still show somebody else there. Meanwhile one plays alone, whatever one likes.
  // `early`: pictures of children whom the list does not name yet.
  let turn=null,told=false,before=1,early=[];
  // The window for two looks out into the yard: nobody is to wait there for somebody who walks here.
  let outlook=false;
  const lobby=makeLobby({sound,home,season:{mine:outing.wished,pick:(s,fresh)=>outing.pickSeason(s,fresh,true)},hunt:ui.hunt,onPlay:choose,onName(name){if(link)link.rename(name)},
    wait:{breath,join,talk,leave:quit,home(){lobby.close();ui.roam()}},
    onFlat(who){lobby.close();quit();ui.menu();rest();ui.flat(who)},
    // Whoever waits may be out there alone already.
    onAlone(){lobby.close();if(turn&&outing.active()&&!outing.party())return;if(outing.party()||outing.active()||inside)ui.menu();rest();later(()=>outing.open())},
    // Without a place there is nobody to go on as.
    onClose(){lobby.close();if(outing.party()&&!place)ui.menu();rest();crowd()}});
  // The games for two have a room of their own. The window looks in there as long as it is open, whoever closes it.
  // When the shared base is used up it is not asked for that either.
  const peep=makePeep({room:ui.flatRoom,mine:ui.flatSeat,show:lobby.flat}),shut=lobby.close;
  lobby.close=()=>{peep.close();shut()};
  const queue=makeWaiting({sound,breath,talk,leave:quit,lobby:()=>open(),
    come(h){const at=turn&&turn.y;if(at&&link)choose({y:at,h,s:list&&list[at-1].s||0});else queue.hide()},
    // The cross of «Кто играет?» only closes the window, so a child may mean the same here. The hero is
    // free at once, but whoever does not see the yard is asked: nobody waits at home for nothing.
    decline(){quit();if(!lobby.showing())queue.missed()},
    again(){join(before)}});
  // The curtain of the yard may still be moving.
  function later(work){clearTimeout(going);if(outing.busy())going=setTimeout(()=>later(work),90);else work()}
  function wire(){
    if(!link)link=yardLink({home,name:lobby.name(),on:{yards,in:seated,no:refused,out:lost,move:(h,d)=>{outing.hears(h,d);if(inside)ui.hears(h,d)},state,line:waited,say:heard}});
    else link.wake()
  }
  // Nobody needs the server while the menu or the flat is on the screen.
  function rest(){
    clearTimeout(ending);
    ending=setTimeout(()=>{
      if(outing.busy()){rest();return}
      if(link&&!lobby.showing()&&!outing.party()&&!inside&&!outlook&&!link.line()){link.close();link=list=place=null}},700)
  }
  function open(options){
    clearTimeout(ending);wire();if(queue.calling()==='again')queue.hide();
    lobby.open(options||{});lobby.state(link.state(),link.why());if(list)lobby.yards(list);lobby.mine(place);lobby.line(turn);crowd();if(link.why()!=='rest')peep.open()
  }
  function look(on){outlook=on;if(on){clearTimeout(ending);wire();outside()}else rest()}
  function outside(){
    if(!outlook)return;
    const all=list&&link&&link.state()==='open'?list.map(q=>q.h.map((name,h)=>({h,name})).filter(p=>p.name!==null)):[[]];
    ui.outside(all.sort((a,b)=>b.length-a.length)[0])
  }
  // I am gone, and the last list still shows me.
  function vacate(){if(place&&list)list[place.y-1].h[place.h]=null;place=null;lobby.mine(null);if(link)link.up();crowd();rest()}
  const mine=p=>!!place&&place.y===p.y&&place.h===p.h;
  function choose(p){
    if(mine(p)&&(outing.party()||inside)){lobby.close();return}
    wire();link.rename(lobby.name());lobby.busy(true);link.sit(p.y,p.h,p.s)
  }
  // ---- The line before a full yard, see waiting.js
  // Whoever plays elsewhere goes from there first: one person has one place.
  function join(y){
    if(outing.party()||inside)ui.menu();
    wire();clearTimeout(ending);link.rename(lobby.name());link.wait(y);
    // The common yard rests: the window says so, and there is the way out alone.
    if(!link.line()){turn=null;if(!lobby.showing())open();return}
    waited(link.line())
  }
  // «Не ждать» also takes back a tap on a hero that has no answer yet.
  function quit(){if(!turn)return;before=turn.y;turn=null;if(link)link.up();lobby.busy(false);lobby.line(null);crowd();rest()}
  function talk(n){return !!link&&link.talk(n)}
  function waited(next,why){
    // One line may break after another: that is not a new turn.
    if(turn&&next&&turn.y===next.y&&turn.n===next.n)return;
    if(turn)before=turn.y;
    turn=next;told=false;lobby.line(turn,next?'':why);
    crowd();
    if(next)return;
    if(!lobby.showing()){
      if(why==='missed')queue.missed();
      else if(why==='full')open();
      else if(why==='lost')ui.say('Связь пропала. Нажми потом «Играть вместе»!',3);
      else if(why==='rest')ui.say('Общий двор отдыхает. Поиграем пока тут!',3.5)
    }
    rest()
  }
  // My spot, 0 while nobody knows it. Somebody else may have the old number by now, and his call is not mine.
  function stand(n){if(turn.n===n)return;turn={y:turn.y,n};lobby.line(turn)}
  // Who plays and who waits, as the group at the edge shows it.
  function crowd(){
    const y=place?place.y:turn?turn.y:0,yard=y&&list&&list[y-1];
    queue.show(yard?{h:place?place.h:-1,w:turn&&told?turn.n:0,waits:!!turn,seats:yard.h,line:(yard.w||[]).map(q=>({w:q[0],name:q[1],h:q[2]}))}:null,lobby.showing())
  }
  // A child who has just come may speak before the list names him: his picture waits for it a moment.
  function heard(m){
    const y=place?place.y:turn?turn.y:0;
    if(m.w>0&&y&&list&&!(list[y-1].w||[]).some(q=>q[0]===m.w)){early.push(m);setTimeout(()=>{early=early.filter(q=>q!==m)},2500);return}
    if(lobby.showing()){lobby.say(m);queue.murmur()}else queue.hear(m)
  }

  // The list may be a moment older than my own place.
  function seats(){
    const all=list?list[place.y-1].h.slice():[null,null,null,null];
    if(all[place.h]===null)all[place.h]=lobby.name();
    return all
  }
  function yards(next){
    const spot=turn&&link&&link.line();if(spot)stand(spot.n);
    list=next;told=true;lobby.yards(next);outside();crowd();early.splice(0).forEach(heard);
    // The friends may have changed the season of my yard: out there, and in the windows at home.
    const at=place&&link&&link.place();if(at&&at.y===place.y){place.s=at.s;outing.weather(at.s?'winter':'summer')}
    if(place&&outing.party())outing.seats(seats());
    else if(place&&inside)ui.seats(seats())
  }
  function seated(p){
    const old=place;place={y:p.y,h:p.h,s:p.s};
    if(turn){turn=null;lobby.line(null)}
    crowd();
    clearTimeout(waiting);lobby.busy(false);lobby.mine(place);
    if(outing.party()&&old&&old.y===p.y){
      if(old.h!==p.h){lobby.close();outing.seated(heroes[p.h])}
      else if(!p.again)lobby.close();
      outing.seats(seats());return
    }
    // At home one becomes another hero on the spot, too.
    if(inside&&old&&old.y===p.y){if(old.h!==p.h)indoors();else ui.seats(seats());if(!p.again||old.h!==p.h)lobby.close();return}
    lobby.close();later(enter)
  }
  function enter(){
    if(!place||!link)return;
    // Out of the flat through the door, or from whatever a waiting child has been playing.
    if(!inside)ui.free();
    inside=false;
    const {y,h,s}=place;
    outing.open({hero:heroes[h],seats:seats(),season:s?'winter':'summer',
      send:m=>!!link&&link.move(m),
      sit(hero){if(link&&place)link.sit(place.y,heroes.indexOf(hero),place.s);else open()},
      weather(season,quiet){if(place)place.s=season==='winter'?1:0;if(link)link.season(season==='winter'?1:0,quiet)},
      lobby:open,asking:lobby.showing,home:indoors,
      leave:vacate},y)
  }
  // Home for a while, whoever I am. It is the line of the yard that goes on: every message
  // says in `c` where its sender is, and the friends in the flat see each other there.
  function indoors(from){
    // The place was lost while the curtain fell.
    if(!place){ui.menu();return}
    inside=true;ui.visit({from,hero:heroes[place.h],seats:seats(),send:m=>!!link&&link.move(m)})
  }
  // The menu was opened from the flat: my place is free.
  function left(){
    if(!inside)return;
    inside=false;vacate()
  }
  function refused(p){
    lobby.busy(false);queue.refused();
    if(lobby.showing())lobby.no(p);else if(inside)ui.refused(heroes[p.h]);else if(outing.party())outing.refused(heroes[p.h])
  }
  // Somebody else has my place now, for instance after the tablet has slept.
  function lost(){
    place=null;lobby.busy(false);lobby.mine(null);crowd();
    if(inside){ui.menu();open();return}
    if(!outing.party())return;
    outing.lost();open()
  }
  function state(now,why){
    lobby.state(now,why);outside();clearTimeout(waiting);if(why==='rest')peep.close();
    if(now==='wait'&&(outing.party()||inside))waiting=setTimeout(()=>inside?ui.say('Ищу друзей…',3):outing.announce('Ищу друзей…',3),2500);
    // Nobody knows whether a hero is still kept for me: his card goes, and comes back together with the line.
    else if(now==='wait'&&turn)waiting=setTimeout(()=>{if(turn){stand(0);crowd()}},2500);
    if(now==='off'){outing.lost();if(inside)ui.seats([null,null,null,null])}
  }
  // A portrait at home: that hero, if he is free.
  const sit=hero=>{if(link&&place)link.sit(place.y,heroes.indexOf(hero),place.s);else open()};
  return {open,look,left,sit,out(){if(inside)later(enter)},showing:lobby.showing,close(){lobby.close();rest()},link:()=>link}
}
