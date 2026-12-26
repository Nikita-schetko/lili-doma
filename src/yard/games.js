// The games that came after 1.13: each lives in a file of its own and plugs in here, so
// walk.js, outing.js and yard-stage.js need not know them by name. No models, no page and
// no sound in here: Node plays them. What one sees and hears of a game is in game-parts.js.
//
// `make({walk,nav,season,random,keep,emit,tell,taken})` gives an object. Everything is optional:
//   offers(lead)   what the yellow button could do now: {id,label,icon,at,range,bias,face?,scene?|tap?}
//   busy()         the game has the stick or the button: nothing else is offered meanwhile
//   prompt()       the button in the middle of my own scene or while busy: {id,label,icon,at,tap,hop?}
//                  An offer with `ride:true` puts one onto something: for `rest` seconds after one has got off again it
//                  is not there, or a thumb that goes on pressing would be up again at once, for ever
//   wish()         {id,icon,at,rank,say?}: rank 0 before everything (it is going on right now),
//                  1 before the errands and jokes, 2 when there is nothing else, see choose(). `endless:true`: a game
//                  that never ends by itself, its rank 0 is good for 70 seconds
//   has(body)      I move this body: the stick, the leash and the others keep their hands off
//   tick(dt,push,input)  every small step, after the walk
//   place          {x,z,r}: it all happens here. While nobody is within `r` and nothing of it goes on, tick() comes in
//                  every fourth step only, with the time of all four
//   jump()         the arrow; true: it was mine
//   voice(who)     the round voice button; true: it was mine
//   speech()       another picture for that button as long as it is mine: {icon,label}, or null
//   tap(point,px)  a finger on the ground while busy; true: it was mine. `px({x,y,z})` tells how many
//                  pixels away from that place it is, for things one can touch in the middle of a scene
//   things()       what a finger may touch at any time: [{x,y,z,r?,tap()}]
//   view()         a lens for a scene, like that of winter-play.js, or null
//   loose()        no strap between the girl and Lili meanwhile: nobody sees it
//   still()        no crumbs and no scent on the ground meanwhile: one only looks
//   steady()       the camera does not turn round behind the walker: up on the stick stays forward
//   nameless(a)    this friend plays in a film just now: his name does not hang over it
//   secret(a)      he hides just now: no name over him, no face on the map, nobody is led to him
//   fit(body,hero) a hero of another player who rides on something of mine: put him where
//                  that is on this very screen, see hold() in crew.js
//   keepsOff(body) a companion led by the game stays where he is
//   post(body)     this hero is up on something of mine: the place {x,z} on the ground where
//                  somebody small who runs after him waits and looks up
//   lumps()        round things of mine that lie on the ground: [{x,z,r}], a drift, a ball. Every
//                  way leads round them, see path() in nav.js
//   release()      the walk was stopped: everybody back on the ground, no trace left
//   hear(hero,...numbers)  the same game on another screen has said something with tell()
//   greet(hero)    somebody has come into the yard: say again what he must know of me
//   gone(hero)     forget what he was doing here: his page is a new one, or it has slept and we have let go of
//                  him. Is he still at it, his page says so itself a moment later. Body and pose back, tell nothing
//   passing        true: what it tells is worth nothing two seconds later, it will say it again. Then a
//                  screen that sleeps does not keep it, see crew.js
//   round          a game for everybody at once, with a call, phases and an end, see ../rounds.js
//   menu()         cards for the window «Во что поиграем?»: [{id,title,icon,at?,then?,go?,off?,who?}], their order:
//                  arrange() in ../play-ui.js. `off:'cat'`: for that hero, the page makes me him if he is free. `at`: one
//                  runs there, `then()` when one has arrived; or `go()` at once. `off`: a short word why not now.
//                  A round has its card without this.
//                  `pro:true` puts a star on the card, `ticket:'bike'` a ticket
//   pink()         the pink button while busy: {id,to:'',label,icon,tap}, `icon` without «antic-», or null
//   gauge()        the scale for the right moment, or null: {value 0…1, from, to, icon?, fill?, warm?, hot?}. `warm` orange,
//                  `hot` red: [a,b] or a list of such pairs. makeSkill in ../skill.js throws the dice for the green part
//   pads()         two to four big round buttons in a row at the bottom, or null: {list:[{id,icon,label,color?,lit?,mark?}],
//                  down(i), up?(i,seconds)}. Heard the moment a finger comes down, several at once too, and the arrows on
//                  a keyboard. Meanwhile no gauge(); prompt() may still have the yellow button, for the way out
//   finger(phase,q)  while busy: a finger on the picture itself. Phase 0 comes down, true: it is mine until it goes up and
//                  the camera does not turn. 1 moves, 2 is up. q: {x,y} pixels, {dx,dy} since the last word, `travel` in all,
//                  at({x,y,z}) where a place of the yard is on the screen: {x,y,front}. After a short touch tap() comes as
//                  well, unless phase 2 says true. Circles: makeTwirl in ../twirl.js
// `make` gets as well:
//   tickets        .fee('bike',then): the player himself wants to begin something that costs a ticket. then() runs
//                  at once, or after the sums, see ../tickets.js. Never in the middle of a game
//   pro            .open('bike'), .grant('bike','Велосипед',icon) after a clean go, .record('bike',seconds,true),
//                  .best('bike'), see ../pro.js. A shut card says how it opens: `off:'Сначала круг без падений!'`
// An offer and prompt() may have `hold:{down(),up(seconds)}` instead of `tap`: the finger stays on the
// yellow button (or on X) and lets go at the right moment. `walk.hold` is {on,t} meanwhile.
// emit('medal',{id}) hands a medal to whoever sits at this screen: only for his own deed. The medals of
// a game stand in its list `NAMEMedals`, see ../medals.js.
// `emit(name,d)` goes to the game's part in game-parts.js, `tell(...numbers)` to the other
// players (at most 8 numbers, 2 decimals). Whoever owns a body moves it, see crew.js: ask
// walk.away(body) before you touch one, and for a friend whom nobody plays taken(body) and
// walk.due(body): another game or a scene has her, or she has something to finish first.
import {makeSlide} from './slide.js';
import {makeKitten} from './kitten.js';
import {makeSnowman} from './snowman.js';
import {makePaws} from './paws.js';
import {girlPlay} from './girl-play.js';
import {girlFriends} from './girl-friends.js';
import {makeDoor} from './door.js';
import {grandPlay} from './grand.js';
import {makeMudWalk} from './mud.js';
import {makeSled} from './sled.js';
import {makeRounds,heroes} from '../rounds.js';
import {freely} from '../tickets.js';
import {amateur} from '../pro.js';
import {rules} from './play/rules.js';
// The place in this list goes over the network: new games go to the end of play/rules.js.
export const list=[
  ['slide',makeSlide],
  ['kitten',makeKitten],
  ['snowman',makeSnowman],
  ['lili',makePaws],
  ['girl',girlPlay],
  ['pets',girlFriends],
  ['door',makeDoor],
  ['grand',grandPlay],
  ['mud',makeMudWalk],
  ['sled',makeSled],
  // The round that goes on just now, see rounds.js. It has the call and the end of all of them.
  ['rounds',()=>({})]
].concat(rules);
const none=[],{min,max,hypot,sin,cos}=Math;
// What stands in the yard also while its game is still shut.
const signs=['swing','spin','climb','gym','hoop'];
export function makeGames({walk,nav,season,random=Math.random,keep,emit=()=>{},tell=()=>{},games=list,tickets=freely,pro=amateur,shut=()=>false,sign=()=>''}){
  // Two games may each want to know of the other whether it has her: whoever is asking is not asked back.
  const asking=games.map(()=>false);
  function taken(i,a){
    if(walk.given&&walk.given(a))return true;
    // In a round he belongs to that game alone.
    const r=rounds.now();if(r&&all[i].name!==r.name&&rounds.drafted(heroOf(a)))return true;
    const was=asking[i];asking[i]=true;
    try{for(let k=0;k<all.length;k++)if(!asking[k]&&all[k].has&&all[k].has(a))return true;return false}finally{asking[i]=was}
  }
  // ---- The rounds: who is out here and who plays whom, in the words of rounds.js.
  const skin=()=>walk.skin||'cat',myself=()=>walk.me?walk.me():walk.who,bodyOf=h=>h==='girl'?walk.girl:h==='dog'?walk.dog:h===skin()?walk.cat:walk.mate;
  const heroOf=a=>heroes.find(h=>bodyOf(h)===a)||'',seat=games.findIndex(g=>g[0]==='rounds');
  const rounds=makeRounds({tickets,emit:(what,d)=>emit('game',Object.assign({},d,{game:'rounds',what})),tell:(...v)=>{if(seat>=0)tell(seat,...v)},w:{
    me:myself,live:h=>h===myself()||!!walk.crew&&walk.crew.here(h),mine:h=>!walk.away||!walk.away(bodyOf(h)),season:()=>season,random,
    here(h){const j=h===skin()?walk.tom:walk.mate;return h==='girl'||h==='dog'||!!j&&!!j.out},
    // Off whatever I sit on: the seesaw, a scene of mine, or a game that has the stick, a sledge as well as a swing.
    stop(){if(walk.see&&walk.see.riding()||walk.busy&&walk.busy()||any('busy'))walk.stop()}}});
  // A game behind its door (calendar.js) keeps its place, says nothing and hears nothing. What stands of it in the yard is
  // still drawn: show() gives it to its part, find() does not know it.
  const behind={},all=games.map(([name,make],i)=>closed(name,Object.assign({name},make({walk,nav,season,random,keep,rounds,tickets,pro,bodyOf,heroOf,taken:a=>taken(i,a),
    emit:(what,d)=>emit('game',Object.assign({},d,{game:name,what})),tell:(...v)=>tell(i,...v)}))));
  // What stands there although its game is shut has a sign: the day it opens. The place is that of its card.
  function closed(name,g){
    if(!shut(name))return g;behind[name]=g;if(signs.indexOf(name)<0)return {name,shut:true};let list=null;
    return {name,shut:true,offers(){
      if(list===null){const day=sign(name),c=day&&(g.menu()||none).find(c=>c.at),at=c?c.at:null;list=at?[{id:'door-'+name,label:'Откроется '+day,icon:'lock',at,range:1.7,bias:2.5,tap:()=>emit('door',{day:sign(name,true),at})}]:none}
      return list}}
  }
  for(const g of all)if(g.round)rounds.add(g.name,g.round);
  // Whoever comes may have been here before, on a page that has been thrown away: then he sits on nothing any more. Or
  // his tablet has slept, he sits there still and does not know that nobody saw him: so he is asked (word 4).
  let asked='',answered=-9,held=null;
  function greet(h){for(const g of all){if(g.gone)g.gone(h);if(g.greet)g.greet(h)}if(seat>=0&&heroes.indexOf(h)>=0)tell(seat,4,heroes.indexOf(h));answered=clock}
  function hearRounds(h,kind,...v){if(kind!==4)rounds.hear(h,kind,...v);else if(heroes[v[0]]===myself()&&clock-answered>1)asked=h}
  if(seat>=0)all[seat]=Object.assign(all[seat],{hear:hearRounds,greet:rounds.greet,tick(dt){if(asked){const h=asked;asked='';answered=clock;each('greet',h)}rounds.tick(dt)},offers(lead){
    const r=rounds.now();if(!r)return none;
    if(rounds.open())return [{id:'round-join',label:'Играю!',icon:r.card.icon,at:lead,range:9,bias:-60,hop:2,soon:true,tap:rounds.join}];
    return r.at===0&&r.boss()&&r.t>1.5&&r.players().length>=r.card.min?[{id:'round-go',label:'Начали!',icon:r.card.icon,at:lead,range:9,bias:-60,soon:true,tap:()=>r.next()}]:none
  }});
  // Whoever is in the middle of a game keeps his yellow button, he may be holding on with it. For him «Играю!»
  // is the pink one; join() takes him off whatever he sits on.
  const come={id:'round-come',to:'',label:'Играю!',icon:'',hop:2,tap:()=>rounds.join()};
  // So it is for a cat who creeps up on the pigeons, for a scene and on the seesaw.
  const engrossed=()=>any('busy')||!!walk.busy&&walk.busy()||!!walk.see&&walk.see.riding();
  function calls(){const r=rounds.now();if(!r||!rounds.open()||!engrossed())return null;come.icon=r.card.icon;return come}
  const only=()=>rounds.only(),sole=(g,name)=>!name||g.name===name||g.name==='rounds';
  // Asked many times in every step, of thirty games that mostly have nothing to say: each question goes only to those who
  // know it, and makes no lists on the way. All of a game is there once it has been made.
  const knows={},those=f=>knows[f]||(knows[f]=all.filter(g=>g[f]));
  const first=(f,a,b)=>{const l=those(f);for(let i=0;i<l.length;i++){const q=l[i][f](a,b);if(q)return q}return null};
  const each=(f,a,b,c)=>{const l=those(f);for(let i=0;i<l.length;i++)l[i][f](a,b,c)};
  const any=(f,a,b)=>{const l=those(f);for(let i=0;i<l.length;i++)if(l[i][f](a,b))return true;return false};
  // Whoever sleeps, see `place` above, wakes up a quarter of a second after somebody comes near, and at once by a word from
  // another screen. The time he owes comes with the first step.
  const named={};for(const g of all)if(!named[g.name])named[g.name]=g;
  const doze=all.map((g,i)=>({look:0,far:false,late:0,n:i,owed:0,live:true})),bodies=()=>[walk.girl,walk.dog,walk.tom&&walk.tom.out?walk.cat:null,walk.mate&&walk.mate.out?walk.mate:null].filter(Boolean);
  function dozes(i,dt){
    const g=all[i],q=doze[i];q.late+=dt;
    if((q.look-=dt)<=0){q.look=.25;q.far=!(g.busy&&g.busy())&&!bodies().some(b=>hypot(b.x-g.place.x,b.z-g.place.z)<g.place.r||!!g.has&&g.has(b))}
    if(q.far&&q.late<.12&&++q.n%4)return 0;
    const n=q.late;q.late=0;return n
  }
  // One list for everybody, filled anew: it is asked for in every frame.
  const heap=[];
  function lumps(){heap.length=0;const l=those('lumps');for(let i=0;i<l.length;i++)for(const q of l[i].lumps())heap.push(q);return heap}
  // ---- One bubble for all games and for the errands. What is going on right now (rank 0) comes
  // first, and nobody is called away from what she is on her way to. Whatever has been in the
  // bubble for a while and nobody went there steps back, so that nothing hides the rest for good.
  // Of the wishes that can wait each has its turn, the one just played last.
  const patience=40,cold=150,again=60,onto=8,back=all.map(()=>({key:'',till:0})),played=all.map(()=>-again),road={key:'',by:-1,rank:0,from:0,best:0,mark:0,dull:0,moved:-onto};
  let clock=0,said=0;const rest=3;
  // A game without an end that goes on and on (`endless` in its wish) has been in the bubble long enough by and
  // by: then the errands and whoever is waiting come before it, until one has been away from it for a while.
  const spell=all.map(()=>({from:0,at:-99})),enough=70;
  const wishOf=i=>{
    const w=all[i].wish&&all[i].wish();if(!w||!w.endless||w.rank!==0)return w||null;
    const q=spell[i];if(clock-q.at>20)q.from=clock;q.at=clock;return clock-q.from>enough?Object.assign({},w,{rank:2,quiet:false}):w
  },keyOf=(w,by)=>by+' '+w.id+' '+w.icon;
  // The first one up to and with this rank. The last call (rank 2) never comes back empty-handed.
  let by=-1;
  function find(rank){
    let best=null,late=null,least=1e9;by=-1;let lateBy=-1;
    for(let i=0;i<all.length;i++){
      const w=wishOf(i);if(!w||w.rank>rank)continue;
      const till=w.rank===0?0:max(back[i].key===keyOf(w,i)?back[i].till:0,w.rank===2?played[i]+again:0);
      if(till>clock){if(rank>1&&till<least){late=w;least=till;lateBy=i}continue}
      if(!best||w.rank<best.rank){best=w;by=i}
    }
    if(!best&&late){best=late;by=lateBy}
    return best
  }
  // `errand()` is what the walk itself would like, `hot`: somebody waits for it.
  function choose(errand,calm=true){
    // In a round there is nothing else to wish for.
    const name=only();if(name){const g=all.find(q=>q.name===name);road.key='';return g&&g.wish&&g.wish()||null}
    let w=find(0),e;const mine=()=>e===undefined?e=errand()||null:e;
    if(!w&&walk.who!=='cat'&&mine()&&e.hot){w=e;by=-1}
    if(!w&&road.key&&clock-road.moved<onto){
      const q=road.by<0?mine():wishOf(road.by);
      // Once it is done it can wait: she is not on her way to it any more.
      if(q&&keyOf(q,road.by)===road.key&&!(q.rank>road.rank)){w=q;by=road.by}
    }
    if(!w){w=find(1);if(!w&&mine()){w=e;by=-1}if(!w)w=find(2)}
    if(w)note(w,by,calm);else road.key='';
    return w
  }
  function note(w,by,calm){
    const key=keyOf(w,by),l=walk.lead(),d=hypot(w.at.x-l.x,w.at.z-l.z);
    if(key!==road.key){road.key=key;road.by=by;road.from=clock;road.best=road.mark=d;road.dull=0;road.moved=-onto}
    else if(d<road.best-.6){
      road.best=d;if(l.pace>.3)road.moved=clock;
      // Whoever only strolls about comes nearer by chance: a few metres are an answer, but not for ever.
      if(l.pace>.3&&d<road.mark-2.5){road.mark=d;road.dull=0}
    }
    else if(calm)road.dull+=min(.5,clock-said);
    // She is there and at it.
    else if(d<4)road.moved=clock;
    said=clock;road.rank=w.rank;
    if(w.rank===0)road.from=clock;
    if(by>=0&&w.rank>0&&(road.dull>patience||clock-road.from>2*patience&&clock-road.moved>onto)){back[by].key=key;back[by].till=clock+cold;road.key=''}
  }
  return {all,passing:i=>!!all[i]&&!!all[i].passing,find:name=>named[name]&&!named[name].shut?named[name]:null,show:name=>behind[name]||named[name]||null,lively:name=>{const i=all.indexOf(named[name]);return i<0||doze[i].live},
    busy:()=>any('busy'),has:a=>any('has',a),keepsOff:a=>any('keepsOff',a),
    offers(lead){
      let out=none;const name=only()||(this.waits()?'rounds':'');
      all.forEach((g,i)=>{if(!g.offers||!sole(g,name))return;let q=g.offers(lead);if(q&&q.length&&clock-played[i]<rest)q=q.filter(o=>!o.ride);if(q&&q.length)out=out.concat(q)});
      return out
    },
    loose:()=>any('loose'),still:()=>any('still'),steady:()=>any('steady'),nameless:a=>any('nameless',a),secret:a=>any('secret',a),fit:(a,h)=>each('fit',a,h),
    prompt:()=>first('prompt'),view:(...v)=>first('view',...v),jump:()=>any('jump'),
    // The game whose picture is on it comes first.
    voice:who=>all.some(g=>g.speech&&g.voice&&g.speech()&&g.voice(who))||any('voice',who),speech:()=>first('speech'),
    // A finger belongs to the game that is busy just now.
    tap:(...v)=>all.some(g=>g.tap&&(!g.busy||g.busy())&&g.tap(...v)),
    things(){let out=none;for(const g of all)if(g.things){const q=g.things();if(q&&q.length)out=out.concat(q)}return out},
    // A round has my hero: its name, else ''. `mute`: and nobody plays pranks meanwhile.
    rounds,only,
    // I have said yes and it has not begun yet: nothing else on the yellow button, or a thumb would be on the swing when it starts.
    waits(){const r=rounds.now();return !!r&&r.at===0&&r.in(myself())},mute:rounds.mute,drafted:a=>rounds.drafted(heroOf(a)),gauge:()=>first('gauge'),pads:()=>first('pads'),finger(phase,q){if(phase===0)held=all.find(g=>g.finger&&(!g.busy||g.busy())&&g.finger(0,q))||null;else if(held){const g=held;if(phase===2)held=null;return !!g.finger(phase,q)}return !!held},pink:()=>calls()||first('pink'),
    // Everything one could play now, the rounds first. The card of a round that goes on without me lets me in.
    menu(){
      const on=rounds.open()?rounds.now().name:'';
      const out=rounds.cards.map(c=>{const why=c.name===on?'':rounds.why(c.name);return {id:'round:'+c.name,game:c.name,title:c.title,icon:c.icon,all:true,ticket:c.name===on?'':c.ticket,off:why,go:()=>c.name===on?rounds.join():rounds.start(c.name)}}).filter(c=>c.off!=='summer'&&c.off!=='winter');
      for(const g of all)if(g.menu)for(const c of g.menu()||none){c.game=g.name;out.push(c)}
      return out
    },
    // What this hero is at, as the name of a game that has a card: the round he is in, or what he sits on. Else ''.
    plays(h){
      const r=rounds.now(),b=bodyOf(h);if(r&&r.key!=='end'&&r.in(h))return r.name;
      for(const g of all)if(g.menu&&(g.post&&g.post(b)||g.name==='bike'&&h==='girl'&&!!g.run.ride||g.name==='hoop'&&g.holder()===h))return g.name;
      return ''
    },
    // Does another game go on right now, though nobody has her hands on it this very moment?
    engaged:name=>all.some((g,i)=>{const w=g.name!==name&&wishOf(i);return !!w&&w.rank===0}),
    // Is the bubble full of this game just now? Then its button has to be there as well.
    wish:find,choose,wanted:name=>road.by>=0&&all[road.by].name===name,
    post:a=>first('post',a),lumps,
    // Is this spot inside one of them? And out of it, a little in every step and round it on the
    // side where one is already.
    bars:(x,z,r=0)=>lumps().some(q=>hypot(q.x-x,q.z-z)<q.r+r),
    clear(p,r=0){
      for(const q of lumps()){
        const x=p.x-q.x,z=p.z-q.z,l=hypot(x,z)||1e-3,d=min(q.r+r-l,.09);if(d<=0)continue;
        const s=x*cos(p.heading)-z*sin(p.heading)>=0?-.35:.35,ox=p.x,oz=p.z;p.x+=(x/l+z/l*s)*d;p.z+=(z/l-x/l*s)*d;
        // Not into a bench that stands beside it.
        if(nav&&nav.valid&&!nav.valid(p.x,p.z,.25)&&nav.valid(ox,oz,.25)){p.x=ox;p.z=oz}
      }
    },
    // A slow tablet walks several small steps for one picture (`input.more`: another one follows). A game that has nobody and
    // is not busy goes along once for the picture, with the time of all of them: nobody can see the difference.
    tick(dt,push,input){
      clock+=dt;const more=!!input&&!!input.more,by=more?null:bodies(),name=rounds.now()?rounds.now().name:'';
      for(let i=0;i<all.length;i++){
        const g=all[i],q=doze[i];if(!g.tick)continue;
        if(more&&!q.live){q.owed+=dt;continue}
        const n=g.place?dozes(i,dt+q.owed):dt+q.owed;q.owed=0;if(n>0)g.tick(n,push,input);
        if(!more){const on=!!g.busy&&!!g.busy();if(on)played[i]=clock;q.live=on||g.name===name||g.name==='rounds'||!!g.has&&by.some(b=>g.has(b))}
      }
    },release:()=>each('release'),greet,
    hear(h,v){const g=all[v[0]];if(!g)return;doze[v[0]].look=0;doze[v[0]].live=true;if(g.hear)g.hear(h,...v.slice(1))}}
}
