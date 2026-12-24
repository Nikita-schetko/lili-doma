// Summer or winter, when several play in one yard: they vote. Only the rules, no page and no
// clock of its own: Node plays it with four yards (tests/yard-season.mjs). The card that comes
// down is season-card.js, what stays of a walk when the weather turns is season-stay.js.
//
// Whoever is alone in the yard needs nobody. With others the wish opens a round: a big sun, a big
// snowflake, fifteen seconds. Nobody has to answer, whoever is silent does not count. More faces
// win; as many on both sides, and it stays as it is. Then a minute of rest.
//
// Nobody has to be trusted with the whole story. Every player says every two seconds where his
// own face is, in the event `season` of crew.js:
//   1, round, seconds left, side, who I was   side 0: not yet, 1 summer, 2 winter
//   2, round, side, faces                     how it ended; faces: a digit of base 3 for each hero
//   3, seconds                                the minute of rest, for one who has just come
//   4, round                                  my scene is over, the weather may turn
// The number of a round is drawn by lot, so one who has just come cannot take an old one. A word
// that is late or comes twice changes nothing, a lost one is said again. The first player closes
// the round; is he silent, the next one does it a moment later, for all of them know every face.
// What lasts is the season on the server: whoever has missed everything follows its list.
import {heroes} from './crew.js';

export const rules={time:15,rest:60,patience:6,show:2,stay:2.9,again:2,deaf:2.4};
const names=['','summer','winter'],{min,max,round:whole}=Math;
const code=s=>max(0,names.indexOf(s)),rankOf=h=>heroes.indexOf(h);

// `here()`: the players in this yard, mine too, in the order of `heroes`. `busy()`: a scene of mine
// goes on. `tell(...numbers)`: to the others. `keep(season,quiet)`: to the server; `quiet`: another one
// tells it, whatever I have said about it before is over. `turn(season)`: the weather here on this
// screen; false: not now, ask again. `awaited()`: somebody else has a place, wherever he is.
// `emit(name,d)`: for the page.
export function makeVote({me,here,now,season,busy=()=>false,tell=()=>{},keep=()=>{},turn=()=>{},emit=()=>{},awaited=()=>false,random=Math.random}){
  let round=null,rest=-1,last=now(),deaf=last+rules.deaf;
  // `agreed`: what we have decided and the server may not know yet. `server`: its last word.
  // `lone`: since when I have been left alone in the middle of a vote.
  let agreed=null,server='',since=last,listed=last,wrong=0,answered=-9,lone=0;
  const closed=[];
  const others=()=>here().length>1,current=()=>code(season());

  // `quiet`: only the end of it has been heard, there is nothing left to show.
  function open(id,left,mine,quiet){
    const t=now();
    round={id,until:t+left,since:t,phase:'ask',faces:{},mine,me:me(),was:0,ripe:0,empty:0,told:-9,heard:t,dirty:true,side:0,end:0,ready:{},free:false,quiet:!!quiet,mended:0,own:false};
    if(mine)round.faces[me()]=mine;
    if(!quiet)emit('open',{mine})
  }
  // ---- My finger
  // On the switch in the pause: 'now' (nobody else is here), 'vote', 'rest', 'same', or 'lost': the
  // friends have places, but neither they nor the server have been heard for a while.
  function ask(s){
    const t=now(),side=code(s);
    if(round&&round.phase==='ask'){choose(s);return 'vote'}
    if(!others()){
      if(side===current())return 'same';
      if(awaited()&&t-listed>7)return 'lost';
      round=null;agree(side,true);return 'now'
    }
    if(side===current())return 'same';
    if(round||t<rest)return 'rest';
    open(1+Math.floor(random()*99999),rules.time,side);voice();emit('face',{hero:me(),side,mine:true});return 'vote'
  }
  // On the card. One may change one's mind until the end.
  function choose(s){
    const side=code(s);
    if(!round||round.phase!=='ask'||!side)return false;
    if(round.mine===side){emit('nod',{side});return true}
    round.mine=side;round.faces[me()]=side;round.dirty=true;emit('face',{hero:me(),side,mine:true});
    if(now()-round.told>.2)voice();
    return true
  }
  function voice(){
    const t=now();
    round.told=t;round.dirty=false;tell(1,round.id,max(0,whole((round.until-t)*10)/10),round.mine,round.was);round.was=0
  }

  // ---- What the others say
  function hear(from,kind,...n){
    const t=now();
    if(kind===1)heard(from,t,...n);
    else if(kind===2)conclude(n[0],n[1],n[2]||0,from);
    else if(kind===3){
      rest=max(rest,t+min(rules.rest,n[0]||0));
      // He who has asked did not know, and nobody has answered him: the card goes again.
      if(round&&round.phase==='ask'&&Object.keys(round.faces).length<2){round=null;emit('rest',{})}
    }else if(kind===4&&round&&round.id===n[0])round.ready[from]=true
  }
  function heard(from,t,id,left,side,was){
    left=min(rules.time,max(0,left||0));side=side===1||side===2?side:0;
    const old=closed.find(q=>q.ids.indexOf(id)>=0);
    // He has missed the end: once more for him.
    if(old){if(t-answered>.7){answered=t;tell(2,old.ids[0],old.side,old.faces)}return}
    if(!round){
      // Only a face opens a card, and not in the minute of rest. His clock may be a little ahead.
      if(!side)return;
      if(t<rest-3){if(t-answered>.7){answered=t;tell(3,whole((rest-t)*10)/10)}return}
      open(id,left,0)
    }else if(round.phase!=='ask')return;
    else if(id<round.id){
      // Two have asked in the same moment. It is one question: the smaller number stays.
      (round.also=round.also||[]).push(round.id);round.id=id;round.dirty=true
    }else if(id>round.id){(round.also=round.also||[]).push(id);round.dirty=true}
    // They are still at it. The quickest word knows best how much time is left.
    round.heard=t;
    round.until=min(round.until,t+left);
    if(was&&heroes[was-1]!==from)delete round.faces[heroes[was-1]];
    if(from===me()||(round.faces[from]||0)===side)return;
    if(side){round.faces[from]=side;emit('face',{hero:from,side,mine:false})}else delete round.faces[from]
  }

  // ---- The end of a round
  function agree(side,own){agreed={side,at:now(),sent:own?now():-9};keep(names[side],!own)}
  const pack=f=>heroes.reduce((v,h,i)=>v+(f[h]||0)*Math.pow(3,i),0);
  function unpack(v){const f={};heroes.forEach((h,i)=>{const k=Math.floor(v/Math.pow(3,i))%3;if(k)f[h]=k});return f}
  function conclude(id,side,faces,by){
    const t=now(),mine=round&&(round.id===id||(round.also||[]).indexOf(id)>=0);
    if(side!==1&&side!==2)return;
    const old=closed.find(q=>q.ids.indexOf(id)>=0);
    if(old){
      // Two have closed it, each for himself: the first of the players is right.
      if(old.side===side)return;
      if(rankOf(by)>=rankOf(old.by)){
        // It was me: he and the server hear it once more.
        if(old.own&&old===closed[closed.length-1]&&t-answered>.7){answered=t;tell(2,old.ids[0],old.side,old.faces);agree(old.side,true)}
        return
      }
      old.own=false;
      old.side=side;old.by=by;if(round&&!mine)return
    }else{
      closed.push({ids:[id].concat(mine?round.also||[]:[],mine&&round.id!==id?[round.id]:[]),side,faces,by,own:by===me()});if(closed.length>6)closed.shift()
    }
    if(round&&!mine&&round.phase!=='ask')return;
    if(others())rest=t+rules.rest;
    const quiet=!round;
    if(quiet)open(id,0,0,true);
    const all=unpack(faces);if(!quiet&&round.mine&&!all[me()])all[me()]=round.mine;
    Object.assign(round,{id,side,quiet,faces:all,end:t,free:false,ready:{},told:t,phase:side===current()?'stay':'change',own:by===me()&&!old});
    // Also when it stays: somebody may have told the server something else a moment ago.
    agree(side,round.own);
    emit(round.phase,{side,season:names[side],quiet})
  }
  function finish(side){
    const faces=pack(round.faces),id=round.id;
    tell(2,id,side,faces);conclude(id,side,faces,me())
  }

  // ---- Every frame
  function tick(){
    const t=now(),all=here();
    // This page has slept, or was behind a curtain: first listen, then speak.
    if(t-last>1.6){
      deaf=t+rules.deaf;
      // The end of long ago is not made up for: what counts now is the word of the server.
      if(round&&t>(round.phase==='ask'?round.until+4:round.end+rules.show+rules.patience+2)){if(round.phase!=='ask')agreed=null;drop()}
    }
    last=t;
    if(!round)follow(t,all);
    else if(round.phase==='ask')voting(t,all);
    else if(round.phase==='stay'){again(t);if(t-round.end>rules.stay){round=null;emit('close',{})}}
    else turning(t,all)
  }
  function drop(){round=null;emit('close',{gone:true})}
  function voting(t,all){
    const r=round,my=me();
    // I play somebody else now: my face is another one.
    if(r.me!==my){r.was=rankOf(r.me)+1;delete r.faces[r.me];r.me=my;r.dirty=true}
    for(const h in r.faces)if(all.indexOf(h)<0)delete r.faces[h];
    if(r.mine)r.faces[my]=r.mine;else delete r.faces[my];
    // All of them silent at once: are they gone, or is it my own line? The next list of the server tells.
    lone=all.length<2?lone||t:0;
    if(lone&&listed<lone-.5){if(t>r.until+12)drop();return}
    let a=0,b=0;for(const h in r.faces)if(r.faces[h]===1)a++;else b++;
    const sum=a+b,most=max(a,b);
    // Whoever has asked is gone, and nobody else has said a word.
    if(!sum){r.empty=r.empty||t;if(all.length<2||t-r.empty>(t-r.since<rules.deaf?rules.deaf:1.2)){drop();return}}else r.empty=0;
    // Seconds after the end, and nobody knows a word of it: so it does not count.
    if(t>r.until+12){drop();return}
    const side=most*2>all.length?a>b?1:2:sum&&(sum===all.length||t>=r.until)?a===b?current():a>b?1:2:0;
    if(!side)r.ripe=0;
    else{
      r.ripe=r.ripe||t;
      if(t>=deaf&&t-r.ripe>=all.indexOf(my)*1.7){finish(side);return}
    }
    // The server says something else already, and nobody speaks of this round any more: its end has passed me by.
    if(server&&!agreed&&code(server)!==current()&&t-since>4&&r.heard<since+.6){conclude(r.id,code(server),pack(r.faces),heroes[heroes.length-1]);return}
    if(r.dirty&&t-r.told>.2||t-r.told>=rules.again)voice()
  }
  // How it ended, twice more: one of them may have been behind his curtain.
  function again(t){
    if(round.own&&round.mended<2&&t-round.end>1.1*(round.mended+1)){round.mended++;tell(2,round.id,round.side,pack(round.faces))}
  }
  // It changes. A ride or a hug may come to its end first, so all of them say when they are ready.
  function turning(t,all){
    const r=round,age=t-r.end,my=me();again(t);
    if(r.side===current()){round=null;emit('close',{});return}
    if(!r.free&&!busy()){r.free=true;r.told=-9}
    if(r.free&&t-r.told>1){r.told=t;tell(4,r.id)}
    const ready=all.every(h=>h===my?r.free:r.ready[h]);
    // Nobody is called away from something new, either: then he follows the others a little later.
    const late=age>=rules.show+rules.patience;
    if((late||ready&&age>=(r.quiet?.5:rules.show)&&!busy())&&turn(names[r.side],late)!==false){round=null;emit('close',{})}
  }
  // No round: the season on the server and the one out here have to be the same.
  function follow(t,all){
    if(agreed){
      const known=!!server&&code(server)===agreed.side;
      // A list that comes this late cannot be from before.
      if(known&&listed>agreed.at+7||t-agreed.at>30)agreed=null;
      // Whoever has told the server may have gone since: the first one says it again.
      else if(server&&!known&&all[0]===me()&&t-agreed.at>6.5&&t-agreed.sent>6){agreed.sent=t;keep(names[agreed.side])}
    }
    const side=agreed?agreed.side:code(server);
    if(!side||side===current()){wrong=0;return}
    wrong=wrong||t;const late=t-wrong;
    if(late>=(agreed?0:1.2)&&(!busy()||late>rules.patience)&&turn(names[side],late>rules.patience)!==false)wrong=0
  }
  // The list of the server has come: this is the season of the yard there.
  function heardServer(s){
    const t=now();if(!code(s))return;
    if(s!==server){server=s;since=t}listed=t
  }
  // Somebody has come into the yard. The first of the others tells him what he cannot know, and
  // everybody where his own face is.
  function come(h){
    const t=now();if(round&&round.phase==='ask'){round.dirty=true;return}
    if(here().filter(q=>q!==h)[0]!==me())return;
    if(round)tell(2,round.id,round.side,pack(round.faces));
    if(t<rest)tell(3,whole((rest-t)*10)/10)
  }
  // For the card. One object, filled anew.
  const shown={phase:'',left:0,faces:null,all:null,mine:0,side:0,age:0,id:0};
  function view(){
    if(!round||round.quiet)return null;
    const t=now();
    return Object.assign(shown,{phase:round.phase,left:min(1,max(0,(round.until-t)/rules.time)),faces:round.faces,all:here(),mine:round.mine,side:round.side,age:t-(round.phase==='ask'?round.since:round.end),id:round.id})
  }
  return {ask,choose,hear,tick,come,view,server:heardServer,
    running:()=>!!round&&round.phase==='ask',
    // The minute after a vote: the switch in the pause sleeps. Whoever is alone does not wait.
    resting:()=>others()&&(now()<rest||!!round&&round.phase!=='ask'),
    // For the tests.
    debug:()=>({round,rest:rest-now(),agreed,server,closed})}
}
