// Tickets: the games one could play for ever cost one, sums earn them (study.js). Whoever is new
// here plays each of them a few times for nothing, and once an hour there is a present. It is
// counted in this browser only. No page: Node plays it, see tests/play-base.mjs.
//
// What one sees of it: study-tickets.js puts itself into `show`. `more()` opens the sums (study.js).
//
// `games`: id of what costs a ticket: how many minutes it is good for, 0: for one go.
export const defaults={on:true,trials:3,hour:3600,most:3,sums:5,reward:2,perfect:3,games:{worm:0,battle:0,bike:15,sleigh:15,pro:0}};
const key='lili.3d.tickets',{min,max,floor}=Math,whole=(n,top)=>Number.isInteger(n)&&n>0?min(n,top):0;
export function makeTickets({rules={},read=()=>{try{return JSON.parse(localStorage.getItem(key))}catch(e){return null}},write=v=>{try{localStorage.setItem(key,JSON.stringify(v))}catch(e){}},show=()=>{},now=()=>Date.now()/1000}={}){
  const law=Object.assign({},defaults),got=read()||{},have={n:whole(got.n,99),gift:+got.gift||now(),used:{},till:{}};
  for(const id in got.used||{})have.used[id]=whole(got.used[id],99);
  for(const id in got.till||{})have.till[id]=+got.till[id]||0;
  let undo=null;const save=()=>write(have);
  const t={
    // Can one earn any? As long as nobody has put the sums in here everything is free.
    ready:false,
    // The page: `ask(id,then)` offers sums, `then` begins the game after all.
    ask:null,more:null,show,
    // Has this child played any of them yet? Before that nobody speaks of tickets.
    known:()=>have.n>0||Object.keys(have.used).some(id=>have.used[id]>0),
    rules(more){if(more)Object.assign(law,more);return law},
    asks:id=>!!(t.ready&&law.on&&id in law.games),
    // One an hour, and never more than a few of them lie about. A clock that was put back does no harm.
    drip(){
      const at=now();if(have.gift>at)have.gift=at;
      const n=floor((at-have.gift)/law.hour);if(!n)return 0;
      const more=max(0,min(n,law.most-have.n));have.n+=more;have.gift=at;save();if(more)t.show({why:'gift',more,count:have.n});return more
    },
    count(){t.drip();return have.n},
    // Seconds that are still paid for, free goes that are left.
    left:id=>max(0,(have.till[id]||0)-now()),trials:id=>max(0,law.trials-(have.used[id]||0)),
    can:id=>!t.asks(id)||t.left(id)>0||t.trials(id)>0||t.count()>0,
    take(id){
      undo=null;if(!t.asks(id)||t.left(id)>0)return true;
      const free=t.trials(id)>0;if(!free&&!t.count())return false;
      undo={id,free,till:have.till[id]||0};
      if(free)have.used[id]=(have.used[id]||0)+1;else have.n--;
      if(law.games[id])have.till[id]=now()+law.games[id]*60;
      save();t.show({why:free?'free':'spent',id,count:have.n,trials:t.trials(id)});return true
    },
    // Nothing came of it: nobody wanted to play along.
    back(id){if(!undo||undo.id!==id)return;if(undo.free)have.used[id]--;else have.n++;have.till[id]=undo.till;undo=null;save()},
    // `quiet`: the book shows them itself.
    earn(n,quiet=false){if(!t.ready||!law.on||!(n>0))return;have.n=min(99,have.n+n);save();t.show({why:'earned',more:n,count:have.n,quiet})},
    // What a game calls when the player himself wants to begin: true and then() runs at once, or
    // false, sums are offered, and then() runs when he has a ticket.
    fee(id,then=()=>{}){if(t.take(id)){then();return true}if(t.ask)t.ask(id,()=>t.fee(id,then));return false}
  };
  return t
}
// Where nobody counts: the tests of single games.
export const freely={ready:false,asks:()=>false,can:()=>true,take:()=>true,back(){},count:()=>0,left:()=>0,trials:()=>0,earn(){},fee(id,then){if(then)then();return true}};
