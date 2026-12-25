// One socket for the lobby «Кто играет?» and for the yard of four. The messages
// are described in DUO.md. Nothing here touches the page at import time: a Node
// test loads this file.
import {token} from './duo-link.js';

const firstTries=5;       // then the lobby stops promising and offers a walk alone
const handshake=6000,silence=12000; // the server speaks at least every 5 s
const nap=20000;          // a hidden page keeps its place that long
// The host cuts every line after 300 s, whoever is on it, and the next one may lead to another
// server. A trial has no Redis: there nobody of my yard would be found. So I change over before,
// see change(). As long as nobody is cut, the host keeps us all on the same server.
const shift=240000,overlap=5000,knock=8000,latest=274000,echo=5000;
// The first tries of a change count only where one of my friends is, or where I am now: any server with
// somebody of ours. After that every server will do.
const anyone='0'.repeat(16),choosy=shift+22000;
const patience=10000;     // a tap is answered by then, or it counts as refused
// Whoever waits lets those who play come back first, see remind(): a little longer than the longest pause in
// lost(). When the server was away for more than a minute, all of them knock more seldom.
const manners=7500,patient=31500;
// One picture in so many ms: the server passes on one in 1.5 s, and a network is never even. So the same one
// from the same friend over two lines within `twice` is one.
export const breath=1900;
const twice=1400;
const still=500;          // so long the old line is heard out after a change
const news=6000;          // an event that could not go out for so long is told to nobody any more
const doze=15*60000;      // the common yard rests: so seldom I ask whether it is awake

// Safari before 11.1 cannot ask for "any letter": there Latin and Cyrillic remain.
const strange=(()=>{
  try{return new RegExp('[^\\p{L}0-9 -]','gu')}catch{return /[^0-9A-Za-zÀ-ÖØ-öø-ɏЀ-ҁҊ-ԯ -]/g}
})();
// The server hangs up on any other name, so it never leaves this device.
export function cleanName(text){
  return String(text===undefined||text===null?'':text).normalize('NFC').replace(/[‐-―−]/g,'-').replace(/\s/g,' ')
    .replace(strange,'').replace(/ {2,}/g,' ').trim().slice(0,12).replace(/[\ud800-\udbff]$/,'').trim()
}

// A reloaded tab is still the same guest and gets its place back at once.
const peerKey='lili.yard.peer',twinKey='lili.yard.twin';
function tabPeer(){
  let peer='';
  try{peer=sessionStorage.getItem(peerKey)||''}catch{}
  if(!/^[a-f0-9]{32}$/.test(peer)){peer=token();try{sessionStorage.setItem(peerKey,peer)}catch{}}
  return peer
}
// A tab that was doubled brings my number along, and its greeting would take my hero away from me. So every page
// asks at its very start whether another one has its number, long before it says hello to the server. Whoever hears
// «yes» is the copy and takes a new one. A page that was loaded anew is alone: nobody answers, and it has its place
// back at once. `asking`: my question, until the first hello. `renamed`: the new number.
let asking='',renamed='';
const polite=150;         // the answer may lie at the door while the flat is built, so the first hello lets it in
export function askTwins(){
  const mine=()=>{try{return sessionStorage.getItem(peerKey)}catch{return ''}};
  // The others hear it in the moment it is written, nothing of it stays.
  const say=m=>{try{localStorage.setItem(twinKey,JSON.stringify(m));localStorage.removeItem(twinKey)}catch{}};
  window.addEventListener('storage',e=>{
    if(e.key!==twinKey||!e.newValue)return;
    let m;try{m=JSON.parse(e.newValue)}catch{return}
    if(!m||!m.peer||m.peer!==mine())return;
    // Should a browser tell me my own question, I am no copy of myself.
    if(m.from){if(m.from!==asking)say({peer:m.peer,to:m.from})}
    else if(asking&&m.to===asking){asking='';renamed=token();try{sessionStorage.setItem(peerKey,renamed)}catch{}}
  });
  if(mine()){asking=token();say({peer:mine(),from:asking})}
}
const whole=(n,from,to)=>Number.isInteger(n)&&n>=from&&n<=to;
const place=m=>whole(m.y,1,4)&&whole(m.h,0,3);
const same=(a,b)=>a.y===b.y&&a.h===b.h;
function readYards(y){
  if(!Array.isArray(y)||y.length!==4||!y.every(v=>v&&Array.isArray(v.h)&&v.h.length===4))return null;
  return y.map(v=>{
    const yard={s:v.s?1:0,h:v.h.map(who=>typeof who==='string'?who.slice(0,12):null)};
    // Who waits for this yard, the first one first: [spot,name,the hero kept for him or −1]. Only a
    // server that knows of the line says this, and only where one may wait.
    if(Array.isArray(v.w))yard.w=v.w.filter(q=>Array.isArray(q)&&whole(q[0],1,8)).map(q=>[q[0],typeof q[1]==='string'?q[1].slice(0,12):'',whole(q[2],0,3)?q[2]:-1]);
    return yard
  })
}

// `on.in` gets {y,h,s,again}: `again` means that this place was mine all the time
// and only the connection is new. `move` answers whether the packet went out, or waits for the next line.
// `on.state` gets 'wait', 'open' or 'off', and with 'off' perhaps 'rest', see `why`. `on.line` gets {y,n}, my
// spot in the line of a yard, or null: called and not come ('missed'), no room ('full'), too many
// broken lines ('lost'), the common yard rests ('rest'). `on.say` gets {h,n} or {w,n}: who says which picture.
export function yardLink({home,peer,name,on}){
  let me=/^[a-f0-9]{32}$/.test(peer||'')?peer:tabPeer();
  const address=(location.protocol==='https:'?'wss://':'ws://')+location.host+'/api/yard';
  let socket=null,status='wait',talking=false,seen=false,misses=0,attempt=0,received=0,born=0,stuck=null;
  let closed=false,dead=false,asleep=false,called=cleanName(name),greeted=false,shut=0;
  // held: my place, also while the line is down. sure: this connection knows it.
  // want: the last tap without an answer. leaving: an up() the server has not heard.
  // asked, waits: what I have asked for on this connection, a place or a turn, and not heard about yet.
  let held=null,sure=false,want=null,leaving=false,asked=[],waits=[];
  // The yard I wait for, and my spot there; 0: the server has not said it yet, or not this connection.
  // An older server hangs up on a word it does not know: after three times I do not ask any more.
  let wish=0,spot=0,asks=0,spoke=0;
  // stood: the server has had my turn already, 1: I was the first. due: those who play go first now, see
  // remind(). back: by the last list of this line nobody is still on his way. gap: my last pause before a new
  // try. known: the lines of everybody while I had my turn, by their births.
  let stood=0,due=false,back=false,gap=0,known=[];
  // A tap on the hero who was kept for me has got no answer in time. If the server has seated me all the same, I stay.
  let late=null;
  // What I have said about the season of my yard, until a list of the server says the same.
  let told=null;
  // The next line, while the old one still works. robbed: the server has given my place to the next one.
  let fresh=null,robbed=false,freshTimer,tried=0;
  // When I last gave up a next line. The server may have heard its greeting all the same: then the «out»
  // that comes to the old line is my own doing, and nobody else has my place.
  let given=-echo;
  const mine=()=>clock()-given<echo;
  // hailed: the next line has said hello, from now on the server may give it my place at any moment.
  // early: events that it heard before that. kept: mine, which would have reached neither of the two.
  // heard: events of the last seconds and the line that told them, because both may tell the same.
  let hailed=false,early=[],kept=[],heard=[];
  // The number of this connection, if somebody else plays or waits under it. I have a new one already, and the next
  // place or turn needs a connection of its own, see stranger().
  let alien='';
  // Why the server is «off»: 'rest', its base has no commands left this month. Then it may come back. mood: the
  // last that I have told of both.
  let why='',mood='wait',awake=0;
  let queue=[],spoken=[],moves=[],retryTimer,holdTimer,napTimer,wantTimer,queueTimer;
  // The clock of a tablet may be set back by an hour, and for that hour a dead line would look well. Mine never goes
  // back. (performance.now() stands still while some of them sleep.)
  let shown=0,behind=0;
  function clock(){const t=Date.now()+behind;if(t<shown)behind+=shown-t;return shown=Math.max(shown,t)}
  const resting=()=>closed||dead||asleep;
  const tell=(what,...news)=>{if(on&&on[what])on[what](...news)};
  function turn(next){if(next!=='off')why='';if(mood===next+why)return;status=next;mood=next+why;if(why)tell('state',next,why);else tell('state',next)}

  // Safari can leave a broken socket in CLOSING for ever. Forget it before
  // close(), and let only the current one speak.
  function retire(){
    clearTimeout(holdTimer);clearTimeout(queueTimer);drop();
    const old=socket;
    socket=null;talking=sure=due=back=false;spot=0;stuck=null;queue=[];asked=[];waits=[];spoken=[];moves=[];
    if(!old)return;
    hush(old)
  }
  function hush(old){
    old.onopen=old.onmessage=old.onerror=old.onclose=null;
    try{old.close()}catch{}
  }
  const yardNow=()=>held?held.y:wish;
  // What a friend has said is still on its way over the old line: a moment longer I hear it out, unless I am in
  // another yard by then.
  function linger(old){
    const y=yardNow();
    old.onopen=old.onerror=old.onclose=null;
    old.onmessage=e=>{if(yardNow()!==y)return;let m;try{m=JSON.parse(e.data)}catch{return}if(m&&m.t==='m'&&m.d&&m.d.e&&m.d.e.length&&sure)heed(m,old);else if(m&&m.t==='say')overhear(m,old)};
    setTimeout(()=>hush(old),still)
  }
  function drop(){
    clearTimeout(freshTimer);robbed=false;early=[];
    if(fresh){const old=fresh;fresh=null;if(hailed)given=clock();hush(old)}
    hailed=false
  }
  // I give up what I have, and the next line may have it by now: it hears that, too.
  function part(){if(hailed)try{fresh.send('{"t":"up"}')}catch{}}
  // The next line has come to nothing. The old one goes on, if it is still there and has my place or my turn.
  function stay(){if(!fresh)return;const gone=robbed||!socket;drop();if(gone)lost()}
  // A new line beside the old one, with the same number of mine: the server gives it my place or my turn, and
  // only then the old one is closed. Nobody notices anything, neither my friends nor I.
  // `to`: my friends are on another server, this one. If the new line does not lead to them, the server
  // refuses it before anything has happened.
  function change(to){
    const now=clock();
    if(fresh||now-tried<knock||want||asked.length||queue.length||document.hidden)return;
    tried=now;
    // In the lobby there is nothing to hold on to, and an up() of before has long been heard.
    if(!held&&!wish){if(!to){leaving=false;retire();open()}return}
    if(held?!sure:!spot)return;
    let next;
    try{next=new WebSocket(address)}catch{return}
    fresh=next;robbed=hailed=false;early=[];
    freshTimer=setTimeout(stay,overlap);
    next.onopen=()=>{if(fresh===next)try{if(to)next.send(JSON.stringify({t:'near',i:to}));next.send(hello());hailed=true}catch{stay()}};
    next.onclose=next.onerror=e=>{
      if(fresh!==next)return;
      // None of ours is there. That has cost nobody anything, so I try again a little sooner.
      if(e&&e.code===4001){hailed=false;tried-=3000}
      stay()
    };
    next.onmessage=e=>{
      if(fresh!==next)return;
      let m;
      try{m=JSON.parse(e.data)}catch{stay();return}
      if(!m||typeof m!=='object')return;
      if(held?m.t==='in'&&place(m)&&same(m,held):m.t==='line'&&m.y===wish&&whole(m.n,1,8)){
        const old=socket,before=early;
        clearTimeout(freshTimer);fresh=null;robbed=hailed=false;tried=0;early=[];
        if(old)linger(old);
        socket=next;stuck=null;born=clock();spoken=[born];asked=[];wire(next);hear(m);
        for(const q of before)if(socket===next)hear(q);
        pour()
      }else if(m.t==='m'){
        if(m.d&&m.d.e&&m.d.e.length&&early.length<40)early.push(m)
      }else if(m.t==='say'){if(early.length<40)early.push(m)
      // This server does not know me: it is not the one of my friends. Once more in a moment.
      }else if(['yards','in','line','no','out','off'].indexOf(m.t)>=0){if(m.t==='yards')hailed=false;stay()}
    }
  }
  // The old line breaks, but the next one is there already and says in a moment whether it has my place or my turn.
  function broken(){
    if(!fresh){lost();return}
    const old=socket;socket=null;stuck=null;queue=[];asked=[];hush(old)
  }
  function lost(){
    const met=greeted;greeted=false;
    // What I had before is given up all the same.
    if(wish&&!spot&&asks>=3){wish=asks=0;leaving=true;tell('line',null,'lost')}
    retire();clearTimeout(retryTimer);
    if(resting())return;
    // The door does not even open any more: perhaps the pass of a week has run out. The
    // page signs in again with the link in its address.
    if(met)shut=0;else if(seen&&++shut===4)expired();
    // Six seconds for the first minute, then more and more seldom. The network says itself when it is back.
    let pause=Math.min(attempt<12?6000:30000,320*Math.pow(2,attempt<12?attempt:Math.min(9,attempt-7)));attempt++;gap=pause;
    if(!seen&&++misses>=firstTries){
      // Go on knocking now and then: the lobby comes alive when the server does.
      pause=Math.min(60000,15000*Math.pow(2,misses-firstTries));
      want=null;clearTimeout(wantTimer);turn('off')
    }else turn('wait');
    retryTimer=setTimeout(open,pause+Math.random()*140)
  }
  function expired(){
    if(location.protocol!=='https:'||typeof fetch!=='function')return;
    fetch('/api/home',{credentials:'same-origin',mode:'same-origin',cache:'no-store'}).then(r=>{if(r.status===401&&!closed)location.reload()},()=>{})
  }
  function number(next){me=next;try{sessionStorage.setItem(peerKey,me)}catch{}}
  // Another tab plays or waits as me: from now on I am an ordinary guest.
  function stranger(){alien=alien||me;number(token())}
  // But a tap of before is answered under the old number: then that one is mine again.
  function myself(){if(alien)number(alien);alien=''}
  function open(){
    if(resting()||socket||fresh)return;
    // Whoever holds nothing asks for nothing: in a tab that was doubled the child may play under the same number.
    if(want)myself();else if(seen&&!held&&!wish&&!leaving)stranger();
    clearTimeout(retryTimer);born=received=clock();alien='';
    try{socket=new WebSocket(address)}catch{lost();return}
    const client=socket;
    const greet=()=>{if(client===socket){if(renamed)me=renamed;asking=renamed='';greeted=true;received=clock();queue.push(hello());flush()}};
    client.onopen=()=>{if(asking)setTimeout(greet,polite);else greet()};
    wire(client)
  }
  // Under my old number a place or a turn would be taken from the other tab, and the next connection, which has the
  // new one, would not find it again.
  function apart(){if(alien)retire();alien=''}
  const hello=()=>JSON.stringify({t:'hi',home,peer:me,name:called});
  function wire(client){
    client.onclose=client.onerror=()=>{if(client===socket)broken()};
    client.onmessage=e=>{
      if(client!==socket)return;
      let m;
      try{m=JSON.parse(e.data)}catch{lost();return}
      if(m&&typeof m==='object')hear(m)
    }
  }

  // More than eight of these in a second and the server hangs up. A child who
  // taps like a woodpecker waits a moment instead.
  function say(m){queue.push(JSON.stringify(m));flush()}
  function flush(){
    clearTimeout(queueTimer);
    while(queue.length&&socket&&socket.readyState===1){
      const now=clock();
      spoken=spoken.filter(t=>t<=now&&now-t<1000);
      if(spoken.length>=6){queueTimer=setTimeout(flush,1010-(now-spoken[0]));return}
      spoken.push(now);
      try{socket.send(queue.shift())}catch{lost();return}
    }
  }
  function ask(place,tap){asked.push({y:place.y,h:place.h,tap});say({t:'sit',y:place.y,h:place.h,s:place.s})}
  function answered(m){
    for(let i=0;i<asked.length;i++)if(same(asked[i],m))return asked.splice(0,i+1)[i];
    return null
  }
  // He may have tapped on another hero since, and then on this one again: that question is still open.
  function fulfilled(m){if(want&&same(want,m)&&!asked.some(a=>same(a,want))){want=null;clearTimeout(wantTimer)}}

  function hear(m){
    received=clock();
    if(m.t==='m'){
      if(sure)heed(m,socket);
      return
    }
    // My friends are on a younger server.
    if(m.t==='meet'){if(/^[a-f0-9]{16}$/.test(m.i)&&held)change(m.i);return}
    if(m.t==='say'){overhear(m,socket);return}
    if(m.t==='off'){
      why=m.why==='rest'?'rest':'';awake=clock()+doze*(1+Math.random()/2);
      dead=true;want=null;clearTimeout(wantTimer);clearTimeout(retryTimer);retire();
      // Nobody waits before a yard that rests or is not there: whoever did hears it first of all.
      if(wish){wish=0;tell('line',null,why||'lost')}
      if(held){held=null;tell('out')}
      turn('off');return
    }
    if(['yards','in','no','out','line'].indexOf(m.t)<0)return;
    const first=!talking;
    if(first){
      talking=seen=true;misses=0;turn('open');
      // Somebody listening may have closed the link just now.
      if(!talking)return;
      if(want)ask(want,true);
      // Nor is it asked for my turn if it has kept it.
      else if(wish&&!held&&!(m.t==='line'&&m.y===wish))seek();
      // The server returns a place it still keeps for me by itself. Ask only if not.
      else if(held&&m.t!=='in')holdTimer=setTimeout(()=>{if(held&&!sure&&!want)ask(held,false)},350)
    }
    if(m.t==='yards'){
      const list=readYards(m.y);
      if(!list)return;
      // Somebody there may have changed the season. A list older than my place knows nothing.
      if(held&&sure&&list[held.y-1].h[held.h]!==null)weather(list[held.y-1].s);
      // All four are there. Or a line of somebody has outlived my gap: then the base has forgotten nobody but me.
      const lines=Array.isArray(m.o)?m.o:[];
      back=wish>0&&(list[wish-1].h.indexOf(null)<0||known.some(q=>lines.indexOf(q)>=0));
      if(spot){known=lines;stood=1+Math.max(0,(list[wish-1].w||[]).findIndex(q=>q[0]===spot))}
      else if(due&&back)seek();
      tell('yards',list)
    }else if(m.t==='line'){
      if(whole(m.y,1,4)&&whole(m.n,0,8))lined(m,first)
    }else if(m.t==='out'){
      if(!held)return;
      if(fresh){robbed=true;return}
      if(mine()){given=-echo;lost();return}
      held=null;sure=false;stranger();tell('out')
    }else if(place(m)){
      if(m.t==='in')seated(m);else refused(m)
    }
  }
  function heed(m,line){
    if(!whole(m.h,0,3)||!m.d||typeof m.d!=='object')return;
    const {e}=m.d,now=clock();
    if(e&&e.length){
      const key=m.h+' '+m.d.k+JSON.stringify(e);
      heard=heard.filter(q=>now-q.at<echo);
      if(heard.some(q=>q.key===key&&q.line!==line))return;
      heard.push({key,line,at:now})
    }
    tell('move',m.h,m.d)
  }
  // A picture. My own comes back over another server when I have just changed over to it.
  function overhear(m,line){
    if(!(held||wish)||!whole(m.n,0,99)||!whole(m.h,0,3)&&!whole(m.w,1,8))return;
    if(held?m.h===held.h:spot&&m.w===spot)return;
    const key='say '+m.h+' '+m.w+' '+m.n,now=clock();
    heard=heard.filter(q=>now-q.at<echo);
    if(heard.some(q=>q.key===key&&q.line!==line&&now-q.at<twice))return;
    heard.push({key,line,at:now});tell('say',m)
  }
  function queueUp(){asks++;waits.push(wish);say({t:'wait',y:wish})}
  // A server that has lost my turn may have lost everybody, for instance when it was started anew. Then
  // the heroes look free, but they belong to those who play and come back within some seconds: whoever
  // waits lets them sit down first. As soon as nobody is on his way he asks, and in the old order.
  function remind(){due=false;if(wish&&!spot&&!held&&!want)queueUp()}
  function recall(ms){clearTimeout(holdTimer);holdTimer=setTimeout(remind,ms+Math.max(0,stood-1)*200)}
  function seek(){due=stood>0&&!back;recall(due?gap>6000?patient:manners:350)}
  function lined(m,first){
    // The answers come in the order of the questions. One to a wish of before says nothing about the last one.
    // With `o` it is no answer: a turn has run out by itself.
    const i=m.o?-1:waits.indexOf(m.y);if(i>=0)waits.splice(0,i+1);
    if(waits.length)return;
    if(m.n){
      // My turn of before comes back, and I have chosen a hero elsewhere. He frees it, but a «no» does not.
      if(want&&!wish){leaving=true;return}
      // I went away while the line was down. (While a tap is on its way an «up» would come behind it and take that hero.)
      if(leaving&&!held&&!want){leaving=false;say({t:'up'});return}
      // The page is new and I am the old one.
      if(first&&!wish&&!held&&!want)wish=m.y;
      if(m.y!==wish||held)return;
      // Whatever had come back before is free with that.
      leaving=false;spot=m.n;asks=0;stood=stood||8;tell('line',{y:wish,n:spot});return
    }
    if(m.y!==wish||held)return;
    // The next line has my turn already, or one that I have given up: then it comes back to me.
    if(fresh&&hailed){robbed=true;return}
    stay();
    if(spot&&mine()){given=-echo;lost();return}
    const had=spot;wish=spot=asks=0;
    // Perhaps the same tab, opened twice, has my turn now: from here on we are two. And where there was
    // no room, the server has kept what I had before, a turn elsewhere or a place. I do not want it any more.
    // (While a tap is on its way that one frees it, or its «no» does.)
    if(had)stranger();else if(want)leaving=true;else say({t:'up'});
    tell('line',null,had?'missed':'full')
  }
  function seated(m){
    const place={y:m.y,h:m.h,s:m.s?1:0},answer=answered(m);
    if(answer&&answer.gone)return; // up() went out after this question
    if(!answer&&want){
      // The old place came back while the new one is on its way.
      if(held&&same(held,place))sure=true;else leaving=true;
      return
    }
    if(!answer&&leaving&&!held){leaving=false;say({t:'up'});return}
    // My old place comes back, but meanwhile I have chosen to wait: that word goes out in a moment and frees it.
    if(!answer&&wish&&!held&&!(late&&same(late,place)))return;
    const again=!!held&&same(held,place);
    myself();held=place;late=null;sure=true;leaving=false;wish=spot=asks=0;weather(place.s);if(!again)kept=[];
    fulfilled(place);tell('in',Object.assign({again},place));pour()
  }
  function refused(m){
    const answer=answered(m);
    if(!answer||answer.gone)return;
    if(!answer.tap){
      held=null;
      // A tap of before has got me a place that I do not want any more: now I am nowhere, and that one is free.
      if(leaving){leaving=false;say({t:'up'})}
      tell('out');return
    }
    fulfilled(m);
    // A move that failed leaves me where I was. Not before the last tap is answered: this would come behind it.
    if(held&&!sure&&!want)ask(held,false);
    // The server carries out everything in its turn: an «up» now would come after a tap that has no answer yet.
    else if(leaving&&!held&&!want){leaving=false;say({t:'up'})}
    // The turn that this line does not know yet has waited for the answer.
    if(wish&&!spot&&!held)seek();
    // He has tapped on somebody else since: only the answer to that is news.
    if(!want)tell('no',{y:m.y,h:m.h})
  }

  function sit(y,h,s){
    if(closed)return;
    stay();apart();
    const place={y,h,s:s?1:0};
    if(dead){setTimeout(()=>tell('no',{y,h}),0);return}
    // `leaving` stays: what I do not want any more is given back if this is a «no», see refused().
    want=place;late=null;
    clearTimeout(wantTimer);
    wantTimer=setTimeout(()=>{
      if(want!==place)return;
      // It hears me and says nothing: a new connection tells where I really sit.
      want=null;late=wish?place:null;leaving=!held&&!wish;lost();tell('no',{y,h})
    },patience);
    if(talking)ask(place,true);else wake()
  }
  // I want to wait for a yard that is full. Whoever has a place gives it up for that. Only the last wish counts,
  // also when the line is down: a tap on a hero or an up() of before is over.
  function wait(y){
    if(closed||dead||!whole(y,1,4)||wish===y&&!want)return;
    stay();apart();
    held=want=late=null;sure=leaving=false;clearTimeout(wantTimer);clearTimeout(holdTimer);asked.forEach(a=>{a.gone=true});
    wish=y;spot=asks=0;stood=0;due=false;
    if(talking)queueUp();else wake()
  }
  // One of the pictures, for those who play and wait there. Too early: nothing is sent, and it says so.
  function talk(n){
    const now=clock();
    if(!talking||!socket||socket.readyState!==1||!(held?sure:spot)||now-spoke<breath&&now>=spoke)return false;
    spoke=now;say({t:'say',n});return true
  }
  function up(){
    if(!held&&!want&&!asked.length&&!wish)return;
    part();stay();
    wish=spot=asks=0;
    held=want=late=null;sure=false;clearTimeout(wantTimer);clearTimeout(holdTimer);
    asked.forEach(a=>{a.gone=true});
    if(talking)say({t:'up'});
    // The word may still wait in the queue, or break off on its way, or it is the line I have just given
    // up that holds the place or the turn: then I say it once more there.
    leaving=true
  }
  // `quiet`: the yard has voted and another one tells the server. My own word of before is over.
  function season(s,quiet){
    if(!held)return;
    held.s=s?1:0;if(quiet){told=null;queue=queue.filter(q=>q.indexOf('{"t":"season"'));return}
    const now=clock();
    told={y:held.y,s:held.s,at:sure?now:0,since:now};
    if(sure)say({t:'season',s:held.s})
  }
  // A list may be from before my word, and the server turns the weather only once in five seconds:
  // so my word stands for a while, and it is said again until it is true.
  function weather(s){
    const now=clock();
    if(told&&(told.y!==held.y||now-told.since>20000))told=null;
    if(told&&told.s!==s){
      told.heard=s;
      held.s=told.s;if(now-told.at>5200){told.at=now;say({t:'season',s:told.s})}
      return
    }
    held.s=s;if(told){told.heard=undefined;if(now-told.at>1500)told=null}
  }
  function rename(text){
    const next=cleanName(text);
    if(next===called)return;
    stay();called=next;
    // Before the greeting there is nothing to correct: it carries the new name.
    if(greeted&&socket&&socket.readyState===1)say({t:'name',name:called})
  }
  function move(m){
    const events=!!(m.e&&m.e.length),now=clock();
    if(kept.length)pour();
    // An event is told only once, so it waits for the line that surely has my place. A position does not.
    if(events&&held&&(!sure||hailed||!socket||socket.readyState!==1)){if(kept.push({m,at:now})>20)kept.shift();return true}
    if(!sure||robbed||!socket||socket.readyState!==1)return false;
    // I am on my way to another yard: what happens in this one is no news there.
    if(want&&want.y!==held.y)return false;
    if(socket.bufferedAmount>8192&&!events)return false;
    // One packet too many, too long or with NaN in it (that becomes null) costs the
    // whole connection. Losing the packet is cheaper.
    moves=moves.filter(t=>t<=now&&now-t<1000);
    if(moves.length>=(events?23:20))return false;
    const text=JSON.stringify(Object.assign({},m,{t:'m'}));
    if(text.length>1000||text.indexOf('null')>=0)return false;
    try{socket.send(text)}catch{lost();return false}
    moves.push(now);return true
  }

  function pour(){
    if(!kept.length||!sure||hailed||!socket||socket.readyState!==1)return;
    const now=clock(),list=kept;kept=[];
    for(const q of list)if(now-q.at<news)move(q.m)
  }

  function pulse(){
    const now=clock();
    if(dead&&why&&!closed&&!asleep&&now>awake){dead=false;open()}
    if(!socket||resting())return;
    pour();
    if(socket.readyState>1||now-received>(talking?silence:handshake)){lost();return}
    // Only a connection that lasts forgives the failures before it.
    if(talking&&now-born>3000)attempt=0;
    if(talking&&now-born>shift&&now-born<latest)change((held||wish)&&now-born<choosy?anyone:'');
    if(!socket)return;
    // The server has not taken my word about the season yet: once more, without waiting for its next list.
    if(told&&held&&sure&&told.heard!==undefined)weather(told.heard);
    if(!(socket.bufferedAmount>4096))stuck=null;
    else if(stuck===null)stuck=now;
    else if(now-stuck>4000)lost()
  }
  function wake(){
    if(resting())return;
    if(status==='off'){misses=attempt=0;turn('wait')}
    // A tablet that slept for an hour still shows its old socket as open.
    // Was it only a moment, its last words may still wait at the door: two seconds more, see pulse().
    const now=clock();
    if(socket&&(socket.readyState>1||now-received>(talking?silence:handshake))){attempt=0;retire();turn('wait')}
    else if(socket&&talking&&now-received>6500)received=now-silence+2000;
    if(!socket)open()
  }
  function goodbye(turns){
    clearTimeout(napTimer);clearTimeout(retryTimer);
    let said=false;
    // A page that is loaded anew finds its turn again if it comes back at once: the server waits a moment.
    if(socket&&socket.readyState===1&&(held||asked.length||leaving||wish&&!turns))try{part();socket.send('{"t":"up"}');said=true}catch{}
    retire();return said
  }
  function rest(turns){
    if(closed||asleep)return;
    asleep=true;if(turns!==true)stood=0;
    goodbye(turns===true);
    if(status==='open')turn('wait')
  }
  const events={
    offline(){if(socket)lost()},
    // A handshake that began on the old network may hang there.
    online(){if(resting())return;misses=attempt=gap=0;if(socket&&!talking)retire();wake()},
    pagehide:()=>rest(true),
    pageshow(){if(!document.hidden){clearTimeout(napTimer);asleep=false;wake()}}
  };
  function visibility(){
    clearTimeout(napTimer);
    if(document.hidden){if(!asleep)napTimer=setTimeout(()=>rest(),nap)}
    else{asleep=false;wake()}
  }
  function close(){
    if(closed)return;
    const said=goodbye();closed=true;held=want=null;wish=0;kept=[];
    // My «goodbye» never got through: the old place must not call me back.
    if(leaving&&!said)try{sessionStorage.removeItem(peerKey)}catch{}
    clearTimeout(wantTimer);clearInterval(beat);
    for(const key in events)window.removeEventListener(key,events[key]);
    document.removeEventListener('visibilitychange',visibility)
  }
  for(const key in events)window.addEventListener(key,events[key]);
  document.addEventListener('visibilitychange',visibility);
  const beat=setInterval(pulse,1000);
  if(document.hidden)asleep=true;else open();
  return {sit,up,wait,talk,season,rename,move,close,wake,state:()=>status,why:()=>why,place:()=>held&&Object.assign({},held),line:()=>wish?{y:wish,n:spot}:null}
}
