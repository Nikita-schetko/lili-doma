// A game for everybody at once: somebody calls, the others press «Играю!», friends whom nobody
// plays come along, it has phases, an end, and a kind word for each. One at a time in one place.
// The yard (src/yard/games.js) and the flat (src/home/games.js) use the same one. No page, no three.
//
// A game that wants to be such a round has a field `round`:
//   {title,icon,words,           what stands on the card, `words`: one short line on how it goes
//    phases:[['hide',30],['seek',120]],   after the call and before the end, in seconds. ['cheer',3,true]: a film,
//                                no «3, 2, 1» at its end and no clock
//    min:2,max:4,                players at least and at most, friends led by the game count
//    bots:true,                  such friends may play too: the owner of the body moves it, r.mine(h)
//    season:'winter',            only then
//    who:h=>true,                which heroes can play
//    ok:()=>true,                can it begin just now
//    call(),                     on the screen that calls, just before it is counted who comes along
//    late:true,                  whoever comes in the middle may still join
//    pranks:false,               no pink button meanwhile
//    ticket:'worm',              it costs a ticket, see tickets.js: only whoever calls pays, the guests never
//    begin(r), phase(r,name,late), tick(r,dt), join(r,h), part(r,h), extra(r,was), end(r),
//    awards(r)}                  [{hero,title,icon,medal?}], the same on every screen, for all of them
// `end` comes always, once, also when it was broken off: put everything back there.
//
// The round `r`: {name,id,host,key (phase),t,len,left,seed,first,late,data,extra}, and
//   r.players() all heroes in it, r.in(h), r.live(h) somebody plays him, r.mine(h) I move him,
//   r.boss() my screen decides, r.order the first ones in an order thrown by the dice, the same on
//   every screen, r.dice(n) more such dice 0…1, r.next() the boss ends this phase early,
//   r.share(n) the boss tells everybody a whole number up to 999999, it lies in r.extra.
// Every screen counts the time by itself, the boss says where we are every 1.2 seconds. Is he gone,
// the next player is the boss. What belongs to the game alone it says with its own tell().
import {freely} from './tickets.js';
export const heroes=['girl','dog','cat','red'];
export const GATHER=14,END=7;
const beat=1.2,silent=9,{floor,min,max,abs}=Math;
const bit=h=>1<<heroes.indexOf(h),crewOf=n=>heroes.filter((h,i)=>n>>i&1),maskOf=l=>l.reduce((n,h)=>n|bit(h),0);
const hash=(a,b)=>{let x=Math.imul(a+1,2654435761)^Math.imul(b+7,1597334677);x=Math.imul(x^x>>>15,2246822519);x^=x>>>13;return (x>>>0)/4294967296};

// `w`: {me(),here(h),live(h),mine(h),season(),random(),stop()}. here: he is out in this place at all.
export function makeRounds({w,tell=()=>{},emit=()=>{},tickets=freely}){
  const cards=[],over=[];
  // An answer to somebody's word goes out with the next step: while one listens nothing may be told.
  let r=null,said=0,time=0,beats=-1,todo=null,hasty=false;
  const card=name=>cards.find(c=>c.name===name);
  const add=(name,c)=>{cards.push(Object.assign({min:2,max:4,phases:[['play',60]],words:'',late:true},c,{name}))};
  const can=(c,h)=>w.here(h)&&(!c.who||c.who(h));
  // Friends whom the game leads come along by themselves.
  const helpers=c=>c.bots?heroes.filter(h=>!w.live(h)&&can(c,h)):[];
  const steps=c=>[['gather',GATHER]].concat(c.phases,[['end',END]]);
  // Why it cannot begin: '' it can.
  function why(name){
    const c=card(name);if(!c)return 'none';
    if(r)return 'busy';
    if(c.season&&c.season!==w.season())return c.season;
    if(!can(c,w.me()))return 'who';
    if(c.ok&&!c.ok())return 'busy';
    const n=1+helpers(c).length+heroes.filter(h=>h!==w.me()&&w.live(h)&&can(c,h)).length;
    return n<c.min?'few':''
  }
  function make(c,id,host,seed,first,late,at,t){
    const all=steps(c);
    r={name:c.name,card:c,id,host,seed,first,late,at,key:all[at][0],len:all[at][1],calm:!!all[at][2],t,data:{},extra:0,quiet:0,
      get left(){return max(0,this.len-this.t)},
      players:()=>r2.first.concat(r2.late),in:h=>r2.first.indexOf(h)>=0||r2.late.indexOf(h)>=0,
      live:h=>w.live(h),mine:h=>w.mine(h),boss:()=>r2.host===w.me(),dice:n=>hash(seed,n),
      next(){if(r===r2&&r2.boss()&&r2.key!=='end'){step(r2.at+1);say();return true}return false},
      share(n){if(r!==r2||!r2.boss()||n===r2.extra)return;const was=r2.extra;r2.extra=n;say();if(c.extra)c.extra(r2,was)}};
    const r2=r;r.order=[];beats=-1;said=time;return r
  }
  const sorted=()=>{r.order=r.first.slice().sort((a,b)=>hash(r.seed,heroes.indexOf(a)+90)-hash(r.seed,heroes.indexOf(b)+90))};
  const say=()=>{said=time;tell(1,cards.indexOf(r.card)*16+r.at,r.id,r.t,maskOf(r.first)+16*maskOf(r.late),r.seed,heroes.indexOf(r.host),r.extra)};

  // ---- Somebody calls
  function start(name){
    if(why(name))return false;
    const c=card(name),me=w.me();if(c.ticket&&!tickets.take(c.ticket)){if(tickets.ask)tickets.ask(c.ticket,()=>start(name));return false}
    w.stop();if(c.call)c.call();
    make(c,1+floor(w.random()*9998),me,floor(w.random()*9999),[me].concat(helpers(c)).slice(0,c.max),[],0,0);r.paid=c.ticket;
    say();emit('call',{name,host:me,mine:true});return true
  }
  function open(){return !!r&&!r.in(w.me())&&can(r.card,w.me())&&r.key!=='end'&&(r.at===0||r.card.late)&&r.players().filter(h=>w.live(h)).length<r.card.max}
  function join(){
    if(!open())return false;
    const me=w.me();w.stop();r.away=false;tell(2,r.id,heroes.indexOf(me),1);enter(me);if(r&&r.boss())say();return true
  }
  // A full round makes room for a player: a friend led by the game steps back.
  function enter(h){
    if(!r||r.in(h))return;
    if(r.players().length>=r.card.max){const b=r.players().filter(q=>!w.live(q)).pop();if(b)leave(b)}
    (r.at?r.late:r.first).push(h);if(r.at&&!r.tidy&&r.card.join)r.card.join(r,h);emit('join',{hero:h,mine:h===w.me()})
  }
  function leave(h){
    if(!r||!r.in(h))return;
    r.first=r.first.filter(q=>q!==h);r.late=r.late.filter(q=>q!==h);
    // After `end` the game has forgotten the round already: whoever goes while the kind words are read is no news to it.
    if(r.at&&!r.tidy&&r.card.part)r.card.part(r,h);emit('part',{hero:h,mine:h===w.me()})
  }
  // I do not want to any more. The others go on.
  function quit(){
    if(!r||!r.in(w.me()))return false;
    const me=w.me(),id=r.id,others=r.players().filter(h=>h!==me&&w.live(h));
    if(!others.length){tell(3,id);stop('quit');return true}
    r.away=true;tell(2,id,heroes.indexOf(me),0);const boss=r.host===me;leave(me);if(boss&&r)r.host=others[0];return true
  }

  // ---- From phase to phase
  function step(at,late){
    const all=steps(r.card),old=r.at;if(at>=all.length){stop('done');return}
    r.at=at;r.key=all[at][0];r.len=all[at][1];r.calm=!!all[at][2];r.t=0;beats=-1;
    if(old===0||late){sorted();if(r.card.begin&&!r.begun){r.begun=true;r.card.begin(r)}}
    if(r.key==='end'){
      const list=(r.card.awards&&r.card.awards(r)||[]).filter(q=>q&&r.in(q.hero));r.list=list;tidy();emit('end',{name:r.name,list,mine:r.in(w.me())});return
    }
    if(r.card.phase)r.card.phase(r,r.key,!!late);
    emit('phase',{name:r.name,key:r.key,len:r.len,mine:r.in(w.me())})
  }
  function tidy(){if(r.begun&&!r.tidy){r.tidy=true;if(r.card.end)r.card.end(r)}}
  function stop(why='off'){
    if(!r)return;tidy();over.push(r.id);if(over.length>8)over.shift();const {name}=r;if(r.paid&&!r.at)tickets.back(r.paid);r=null;emit('off',{name,why})
  }
  function tick(dt){
    time+=dt;if(todo){const f=todo;todo=null;f()}if(!r)return;
    if(hasty){hasty=false;if(r.boss())say()}
    r.t+=dt;r.quiet+=dt;
    // Who has gone home or out of the game altogether is not in it any more.
    for(const h of r.players())if(!w.here(h)||!w.live(h)&&!r.card.bots)leave(h);
    const live=r.players().filter(h=>w.live(h));
    if(!live.length){stop('empty');return}
    if(live.indexOf(r.host)<0){r.host=live[0];r.quiet=0;if(r.boss())say()}
    if(r.boss()){
      // Everybody has said yes: no need to wait.
      if(r.at===0){
        const all=heroes.filter(h=>w.live(h)&&can(r.card,h));
        if(r.t>3&&r.t<r.len-3&&all.length>1&&all.every(h=>r.in(h))){r.t=r.len-3;say()}
        // One child alone, with friends who come along anyway.
        else if(all.length===1&&r.t<r.len-3.2)r.t=r.len-3.2;
      }
      if(r.t>=r.len){
        if(r.at===0&&r.players().length<r.card.min){tell(3,r.id);stop('few');return}
        step(r.at+1);if(r)say();return
      }
      if(time-said>beat)say()
    }else if(r.key==='end'&&r.t>r.len+.3){stop('done');return}
    else if(r.quiet>silent){stop('lost');return}
    const n=Math.ceil(r.left);
    if(n!==beats){beats=n;if(n>0&&n<4&&r.key!=='end'&&!r.calm&&r.in(w.me()))emit('beat',{n,key:r.key})}
    if(r.at>0&&r.key!=='end'&&r.card.tick)r.card.tick(r,dt)
  }

  // ---- What the others say
  function hear(from,kind,...v){
    if(kind===3){if(r&&r.id===v[0])stop('off');return}
    if(kind===2){
      if(!r||r.id!==v[0]||!heroes[v[1]])return;
      if(v[2])enter(heroes[v[1]]);else{leave(heroes[v[1]]);if(r&&r.host===heroes[v[1]])r.host=r.players().find(h=>w.live(h))||r.host}
      hasty=true;return
    }
    if(kind!==1)return;
    const [code,id,t,mask,seed,h,extra=0]=v,c=cards[floor(code/16)],at=code%16,host=heroes[h];
    if(!c||!host||over.indexOf(id)>=0||at>=steps(c).length)return;
    if(r&&r.id!==id){
      // Two have called at the same moment. The one that is further counts, then the first in the row.
      const mine=[r.at?0:1,heroes.indexOf(r.host)],his=[at?0:1,h];
      if(his[0]>mine[0]||his[0]===mine[0]&&his[1]>=mine[1])return;
      const was=r.in(w.me());over.push(r.id);tidy();if(r.paid&&!r.at)tickets.back(r.paid);r=null;
      make(c,id,host,seed,crewOf(mask&15),crewOf(mask>>4),0,t);emit('call',{name:c.name,host,mine:false});
      // Whoever wanted to play wants to play this one too.
      if(was)todo=join
    }else if(!r){make(c,id,host,seed,crewOf(mask&15),crewOf(mask>>4),0,t);if(at<steps(c).length-1)emit('call',{name:c.name,host,mine:false})}
    if(!r||r.id!==id)return;
    // Whoever has slept believes that he is the boss and that we are still where he fell asleep. The round does not go
    // back for him: he hears at once where we are.
    if(from!==r.host&&w.live(r.host)&&(at<r.at||at===r.at&&t<r.t-1.5)){if(r.boss())hasty=true;return}
    // An old word of somebody who was the boss before.
    if(from!==host||r.host!==host&&w.live(r.host)&&r.quiet<2&&from!==r.host&&heroes.indexOf(r.host)<h)return;
    r.host=host;r.quiet=0;
    if(r.host!==w.me()){
      const me=w.me(),not=q=>!(r.away&&q===me),now=crewOf(mask&15).filter(not),late=crewOf(mask>>4).filter(not);
      // My own yes or no may still be on its way to him, or it was lost: once more.
      const keep=r.in(me)&&now.concat(late).indexOf(me)<0&&(r.missed=(r.missed||0)+1)<5;if(!keep)r.missed=0;
      if(keep&&r.missed>1||r.away&&(mask|mask>>4)&bit(me)){const id=r.id,yes=keep?1:0;todo=()=>tell(2,id,heroes.indexOf(me),yes)}
      if(!r.at&&!at){r.first=now;r.late=late;if(keep)r.first.push(me)}
      else{for(const q of r.players())if(now.concat(late).indexOf(q)<0&&!(keep&&q===me))leave(q);if(!r)return;
        for(const q of now)if(!r.in(q)){r.first.push(q);if(r.begun&&!r.tidy&&r.card.join)r.card.join(r,q)}for(const q of late)if(!r.in(q))enter(q)}
      const old=r.extra;r.extra=extra;
      if(at>r.at){if(!r.at&&!keep){r.first=now;r.late=late}step(at,at!==r.at+1||t>1.6);if(!r)return}
      if(at===r.at&&abs(t-r.t)>.45)r.t=t;
      if(old!==extra&&r.begun&&!r.tidy&&r.card.extra)r.card.extra(r,old)
    }
  }
  // Somebody has come into the place: he hears of it at once.
  const greet=()=>{hasty=true};
  return {add,cards,start,join,quit,stop,tick,hear,greet,why,open,now:()=>r,
    // The game that has my hero just now: nothing else is offered to him.
    only:()=>r&&r.at>0&&r.key!=='end'&&r.in(w.me())?r.name:'',
    // Is this hero in it, and does the game `but` not ask for itself?
    drafted:(h,but)=>!!r&&r.at>0&&r.key!=='end'&&r.name!==but&&r.in(h),
    mute:()=>!!r&&r.at>0&&r.key!=='end'&&r.card.pranks===false&&r.in(w.me()),
    // For the page, see round() in play-ui.js.
    view(){
      if(!r)return null;
      const me=r.in(w.me()),{title,icon,words,label}=r.card;
      return {id:r.id,title,icon,words,key:r.key,left:r.left,len:r.calm?999:r.len,in:me,call:open(),players:r.players(),live:r.players().filter(h=>w.live(h)),host:r.host,
        text:label&&r.at>0&&r.key!=='end'?label(r):'',list:r.key==='end'?r.list||[]:null}
    }}
}
