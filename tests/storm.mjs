// Bad weather for the line of one player, for yard-storm.mjs and home-storm.mjs. `y` is a post of theirs:
// {t,players,seats,mail,carry(p,q,h,m)}. No tests in here.
export const heroes=['girl','dog','cat','red'];
let dice=()=>.5;
export const roll=f=>{dice=f};
const random=()=>dice();

// ---- The line of one player. `cut`: he is off, whatever the others say is lost, his own events wait six seconds
// and no more, as in yard-link.js. `hang`: the Wi-Fi sleeps, everything comes in one heap when it wakes up.
// The server gives his place away 21 s after the last word (15 s until it notices, 6 s of patience).
export const news=6,notice=21;
export function stormy(y){
  const plainly=y.carry;
  y.line=p=>p.line||(p.line={mode:'',held:[],kept:[],since:0,batch:0});
  y.carry=(p,q,h,m)=>{
    const a=y.line(p),b=y.line(q),l=a.mode?a:b.mode?b:null;if(!l){plainly.call(y,p,q,h,m);return}
    if(l.mode==='cut'){if(l===a&&m.e)l.kept.push({q,h,m:{k:m.k,b:m.b,c:m.c,e:m.e},at:y.t});return}
    if(l.mode==='hang'){l.held.push({q,h,m});return}
    if(l.mode==='late'){const at=Math.max(q.last||0,y.t+.8+random()*.15);q.last=at;y.mail.push({at,to:q,h,m});return}
    if(l.mode==='mixed'){y.mail.push({at:y.t+.05+random()*.9,to:q,h,m});return}
    // On another server: a few packets a second, each with all that has been said since the last one, and `p` says so.
    if(l.mode==='packets'){const at=Math.ceil((y.t+.03)/.3)*.3+.08;y.mail.push({at,to:q,h,m:Object.assign({p:300},m)});return}
    plainly.call(y,p,q,h,m)
  };
  // The place in the list of the others, and back again. `tellSeats`: the yard and the flat hear of it in their own way.
  const tellSeats=y.sit||(q=>q.crew.sit(y.seats));
  const seat=(p,on)=>{const i=heroes.indexOf(p.hero);y.seats[i]=on?p.name:null;for(const q of y.players)if(q!==p||on)tellSeats(q)};
  y.cut=p=>{Object.assign(y.line(p),{mode:'cut',since:y.t,kept:[],gone:false});for(let i=y.mail.length;i--;)if(y.mail[i].to===p)y.mail.splice(i,1)};
  y.hang=p=>Object.assign(y.line(p),{mode:'hang',held:[]});
  y.set=(p,mode)=>{y.line(p).mode=mode};
  y.heal=p=>{
    const l=y.line(p),was=l.mode;l.mode='';
    if(was==='cut'){if(l.gone)seat(p,true);l.gone=false;for(const {q,h,m,at} of l.kept)if(y.t-at<news)plainly.call(y,p,q,h,m);l.kept=[]}
    if(was==='hang'){let at=y.t+.05;for(const {q,h,m} of l.held){at+=.0005;q.last=Math.max(q.last||0,at);y.mail.push({at:q.last,to:q,h,m})}l.held=[]}
  };
  y.watch=()=>{for(const p of y.players){const l=y.line(p);if(l.mode==='cut'&&!l.gone&&y.t-l.since>notice){l.gone=true;seat(p,false)}}};
  return y
}

// ---- The weather. Each gives the seconds that it lasts; `go` begins it, `tick` goes on, then the line is healed.
export const weathers={
  hang3:{last:3,go:(y,p)=>y.hang(p)},
  hang10:{last:10,go:(y,p)=>y.hang(p)},
  dead15:{last:15,go:(y,p)=>y.cut(p)},
  dead60:{last:60,go:(y,p)=>y.cut(p)},
  dead300:{last:300,rare:true,go:(y,p)=>y.cut(p)},
  late:{last:25,go:(y,p)=>y.set(p,'late')},
  mixed:{last:25,go:(y,p)=>y.set(p,'mixed')},
  // He is on another server, comes over to ours for a while and goes again.
  servers:{last:30,go:(y,p)=>y.set(p,'packets'),tick(y,p,t){y.set(p,t%14<9?'packets':'')}},
  blink:{last:46,go:(y,p)=>y.cut(p),tick(y,p,t){const off=t%10<2.6,l=y.line(p);if(off&&l.mode!=='cut')y.cut(p);else if(!off&&l.mode==='cut')y.heal(p)}}
};
