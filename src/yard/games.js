// The games that came after 1.13: each lives in a file of its own and plugs in here, so
// walk.js, outing.js and yard-stage.js need not know them by name. No models, no page and
// no sound in here: Node plays them. What one sees and hears of a game is in game-parts.js.
//
// `make({walk,nav,season,random,keep,emit,tell,taken})` gives an object. Everything is optional:
//   offers(lead)   what the yellow button could do now: {id,label,icon,at,range,bias,face?,scene?|tap?}
//   busy()         the game has the stick or the button: nothing else is offered meanwhile
//   prompt()       the button in the middle of my own scene or while busy: {id,label,icon,at,tap,hop?}
//   wish()         {id,icon,at,rank,say?}: rank 0 before everything (it is going on right now),
//                  1 before the errands and jokes, 2 when there is nothing else, see choose()
//   has(body)      I move this body: the stick, the leash and the others keep their hands off
//   tick(dt,push,input)  every small step, after the walk
//   jump()         the arrow; true: it was mine
//   voice(who)     the round voice button; true: it was mine
//   tap(point,px)  a finger on the ground while busy; true: it was mine. `px({x,y,z})` tells how many
//                  pixels away from that place it is, for things one can touch in the middle of a scene
//   things()       what a finger may touch at any time: [{x,y,z,r?,tap()}]
//   view()         a lens for a scene, like that of winter-play.js, or null
//   loose()        no strap between the girl and Lili meanwhile: nobody sees it
//   still()        no crumbs and no scent on the ground meanwhile: one only looks
//   nameless(a)    this friend plays in a film just now: his name does not hang over it
//   fit(body,hero) a hero of another player who rides on something of mine: put him where
//                  that is on this very screen, see hold() in crew.js
//   keepsOff(body) a companion led by the game stays where he is
//   post(body)     this hero is up on something of mine: the place {x,z} on the ground where
//                  somebody small who runs after him waits and looks up
//   lumps()        round things of mine that lie on the ground: [{x,z,r}], a drift, a ball. Every
//                  way leads round them, see path() in nav.js
//   release()      the walk was stopped: everybody back on the ground, no trace left
//   hear(hero,...numbers)  the same game on another screen has said something with tell()
//   greet(hero)    somebody has come into the yard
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
// The place in this list goes over the network: new games go to the end.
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
  ['sled',makeSled]
];
const none=[],{min,max,hypot,sin,cos}=Math;
export function makeGames({walk,nav,season,random=Math.random,keep,emit=()=>{},tell=()=>{},games=list}){
  // Two games may each want to know of the other whether it has her: whoever is asking is not asked back.
  const asking=games.map(()=>false);
  function taken(i,a){
    if(walk.given&&walk.given(a))return true;
    const was=asking[i];asking[i]=true;
    try{return all.some((g,k)=>!asking[k]&&g.has&&g.has(a))}finally{asking[i]=was}
  }
  const all=games.map(([name,make],i)=>Object.assign({name},make({walk,nav,season,random,keep,taken:a=>taken(i,a),
    emit:(what,d)=>emit('game',Object.assign({},d,{game:name,what})),tell:(...v)=>tell(i,...v)})));
  const first=(f,...v)=>{for(const g of all)if(g[f]){const q=g[f](...v);if(q)return q}return null};
  const each=(f,...v)=>{for(const g of all)if(g[f])g[f](...v)};
  const any=(f,...v)=>all.some(g=>g[f]&&g[f](...v));
  // One list for everybody, filled anew: it is asked for in every frame.
  const heap=[];
  function lumps(){heap.length=0;for(const g of all)if(g.lumps)for(const q of g.lumps())heap.push(q);return heap}
  // ---- One bubble for all games and for the errands. What is going on right now (rank 0) comes
  // first, and nobody is called away from what she is on her way to. Whatever has been in the
  // bubble for a while and nobody went there steps back, so that nothing hides the rest for good.
  // Of the wishes that can wait each has its turn, the one just played last.
  const patience=40,cold=150,again=60,onto=8,back=all.map(()=>({key:'',till:0})),played=all.map(()=>-again),road={key:'',by:-1,rank:0,from:0,best:0,mark:0,dull:0,moved:-onto};
  let clock=0,said=0;
  const wishOf=i=>{const w=all[i].wish&&all[i].wish();return w||null},keyOf=(w,by)=>by+' '+w.id+' '+w.icon;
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
  return {all,find:name=>all.filter(g=>g.name===name)[0]||null,
    busy:()=>any('busy'),has:a=>any('has',a),keepsOff:a=>any('keepsOff',a),
    offers(lead){let out=none;for(const g of all)if(g.offers){const q=g.offers(lead);if(q&&q.length)out=out.concat(q)}return out},
    loose:()=>any('loose'),still:()=>any('still'),nameless:a=>any('nameless',a),fit:(a,h)=>each('fit',a,h),
    prompt:()=>first('prompt'),view:(...v)=>first('view',...v),jump:()=>any('jump'),voice:who=>any('voice',who),
    // A finger belongs to the game that is busy just now.
    tap:(...v)=>all.some(g=>g.tap&&(!g.busy||g.busy())&&g.tap(...v)),
    things(){let out=none;for(const g of all)if(g.things){const q=g.things();if(q&&q.length)out=out.concat(q)}return out},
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
        const s=x*cos(p.heading)-z*sin(p.heading)>=0?.35:-.35;p.x+=(x/l+z/l*s)*d;p.z+=(z/l-x/l*s)*d
      }
    },
    tick(dt,push,input){clock+=dt;for(let i=0;i<all.length;i++)if(all[i].busy&&all[i].busy())played[i]=clock;each('tick',dt,push,input)},release:()=>each('release'),greet:h=>each('greet',h),
    hear(h,v){const g=all[v[0]];if(g&&g.hear)g.hear(h,...v.slice(1))}}
}
