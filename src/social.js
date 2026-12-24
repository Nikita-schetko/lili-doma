// The common yard of the family. The lobby shows who plays, yard-link.js talks to
// the server, outing.js walks. This file only passes the word between the three.
import {yardLink} from './yard-link.js';
import {makeLobby} from './lobby.js';
import {heroes} from './yard/crew.js';

export function makeSocial({sound,outing,home,ui}){
  let link=null,list=null,place=null,going=0,waiting=0,ending=0;
  // Set while I am in the flat, see home-crew.js. My place in the yard stays mine.
  let inside=false;
  const lobby=makeLobby({sound,home,season:{mine:outing.wished,pick:(s,fresh)=>outing.pickSeason(s,fresh,true)},onPlay:choose,onName(name){if(link)link.rename(name)},
    onFlat(){lobby.close();ui.menu();rest();ui.flat()},
    onAlone(){lobby.close();if(outing.active())ui.menu();rest();later(()=>outing.open())},
    // Without a place there is nobody to go on as.
    onClose(){lobby.close();if(outing.party()&&!place)ui.menu();rest()}});
  // The curtain of the yard may still be moving.
  function later(work){clearTimeout(going);if(outing.busy())going=setTimeout(()=>later(work),90);else work()}
  function wire(){
    if(!link)link=yardLink({home,name:lobby.name(),on:{yards,in:seated,no:refused,out:lost,move:(h,d)=>{outing.hears(h,d);if(inside)ui.hears(h,d)},state}});
    else link.wake()
  }
  // Nobody needs the server while the menu or the flat is on the screen.
  function rest(){
    clearTimeout(ending);
    ending=setTimeout(()=>{
      if(outing.busy()){rest();return}
      if(link&&!lobby.showing()&&!outing.party()&&!inside){link.close();link=list=place=null}},700)
  }
  function open(options){
    clearTimeout(ending);wire();
    lobby.open(options||{});lobby.state(link.state());if(list)lobby.yards(list);lobby.mine(place)
  }
  const mine=p=>!!place&&place.y===p.y&&place.h===p.h;
  function choose(p){
    if(mine(p)&&(outing.party()||inside)){lobby.close();return}
    wire();link.rename(lobby.name());lobby.busy(true);link.sit(p.y,p.h,p.s)
  }
  // The list may be a moment older than my own place.
  function seats(){
    const all=list?list[place.y-1].h.slice():[null,null,null,null];
    if(all[place.h]===null)all[place.h]=lobby.name();
    return all
  }
  function yards(next){
    list=next;lobby.yards(next);
    // The friends may have changed the season of my yard: out there, and in the windows at home.
    const at=place&&link&&link.place();if(at&&at.y===place.y){place.s=at.s;outing.weather(at.s?'winter':'summer')}
    if(place&&outing.party())outing.seats(seats());
    else if(place&&inside)ui.seats(seats())
  }
  function seated(p){
    const old=place;place={y:p.y,h:p.h,s:p.s};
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
    inside=false;
    const {y,h,s}=place;
    outing.open({hero:heroes[h],seats:seats(),season:s?'winter':'summer',
      send:m=>!!link&&link.move(m),
      sit(hero){if(link&&place)link.sit(place.y,heroes.indexOf(hero),place.s);else open()},
      weather(season,quiet){if(place)place.s=season==='winter'?1:0;if(link)link.season(season==='winter'?1:0,quiet)},
      lobby:open,asking:lobby.showing,home:indoors,
      leave(){place=null;lobby.mine(null);if(link)link.up();rest()}},y)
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
    inside=false;place=null;lobby.mine(null);if(link)link.up();rest()
  }
  function refused(p){
    lobby.busy(false);
    if(lobby.showing())lobby.no(p);else if(inside)ui.refused(heroes[p.h]);else outing.refused(heroes[p.h])
  }
  // Somebody else has my place now, for instance after the tablet has slept.
  function lost(){
    place=null;lobby.busy(false);lobby.mine(null);
    if(inside){ui.menu();open();return}
    if(!outing.party())return;
    outing.lost();open()
  }
  function state(now){
    lobby.state(now);clearTimeout(waiting);
    if(now==='wait'&&(outing.party()||inside))waiting=setTimeout(()=>inside?ui.say('Ищу друзей…',3):outing.announce('Ищу друзей…',3),2500);
    if(now==='off'){outing.lost();if(inside)ui.seats([null,null,null,null])}
  }
  // A portrait at home: that hero, if he is free.
  const sit=hero=>{if(link&&place)link.sit(place.y,heroes.indexOf(hero),place.s);else open()};
  return {open,left,sit,out(){if(inside)later(enter)},showing:lobby.showing,close(){lobby.close();rest()},link:()=>link}
}
