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
const patience=10000;     // a tap is answered by then, or it counts as refused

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
function tabPeer(){
  const key='lili.yard.peer';
  let peer='';
  try{peer=sessionStorage.getItem(key)||''}catch{}
  if(!/^[a-f0-9]{32}$/.test(peer)){peer=token();try{sessionStorage.setItem(key,peer)}catch{}}
  return peer
}
const whole=(n,from,to)=>Number.isInteger(n)&&n>=from&&n<=to;
const spot=m=>whole(m.y,1,4)&&whole(m.h,0,3);
const same=(a,b)=>a.y===b.y&&a.h===b.h;
function readYards(y){
  if(!Array.isArray(y)||y.length!==4||!y.every(v=>v&&Array.isArray(v.h)&&v.h.length===4))return null;
  return y.map(v=>({s:v.s?1:0,h:v.h.map(who=>typeof who==='string'?who.slice(0,12):null)}))
}

// `on.in` gets {y,h,s,again}: `again` means that this place was mine all the time
// and only the connection is new. `move` answers whether the packet went out.
export function yardLink({home,peer,name,on}){
  let me=/^[a-f0-9]{32}$/.test(peer||'')?peer:tabPeer();
  const address=(location.protocol==='https:'?'wss://':'ws://')+location.host+'/api/yard';
  let socket=null,status='wait',talking=false,seen=false,misses=0,attempt=0,received=0,born=0,stuck=null;
  let closed=false,dead=false,asleep=false,called=cleanName(name),greeted=false,shut=0;
  // held: my place, also while the line is down. sure: this connection knows it.
  // want: the last tap without an answer. leaving: an up() the server has not heard.
  let held=null,sure=false,want=null,leaving=false,asked=[];
  // What I have said about the season of my yard, until a list of the server says the same.
  let told=null;
  // The next line, while the old one still works. robbed: the server has given my place to the next one.
  let fresh=null,robbed=false,freshTimer,tried=0;
  // When I last gave up a next line. The server may have heard its greeting all the same: then the «out»
  // that comes to the old line is my own doing, and nobody else has my place.
  let given=-echo;
  const mine=()=>Date.now()-given<echo;
  let queue=[],spoken=[],moves=[],retryTimer,holdTimer,napTimer,wantTimer,queueTimer;
  const resting=()=>closed||dead||asleep;
  const tell=(what,...news)=>{if(on&&on[what])on[what](...news)};
  function turn(next){if(status!==next){status=next;tell('state',next)}}

  // Safari can leave a broken socket in CLOSING for ever. Forget it before
  // close(), and let only the current one speak.
  function retire(){
    clearTimeout(holdTimer);clearTimeout(queueTimer);drop();
    const old=socket;
    socket=null;talking=sure=false;stuck=null;queue=[];asked=[];spoken=[];moves=[];
    if(!old)return;
    hush(old)
  }
  function hush(old){
    old.onopen=old.onmessage=old.onerror=old.onclose=null;
    try{old.close()}catch{}
  }
  function drop(){
    clearTimeout(freshTimer);robbed=false;
    if(fresh){const old=fresh;fresh=null;given=Date.now();hush(old)}
  }
  // The next line has come to nothing. The old one goes on, if it still has my place.
  function stay(){if(!fresh)return;const gone=robbed;drop();if(gone)lost()}
  // A new line beside the old one, with the same number of mine: the server gives it my place, and
  // only then the old one is closed. Nobody notices anything, neither my friends nor I.
  function change(){
    const now=Date.now();
    if(fresh||now-tried<knock||want||asked.length||queue.length||document.hidden)return;
    tried=now;
    // In the lobby there is nothing to hold on to.
    if(!held){retire();open();return}
    if(!sure)return;
    let next;
    try{next=new WebSocket(address)}catch{return}
    fresh=next;robbed=false;
    freshTimer=setTimeout(stay,overlap);
    next.onopen=()=>{if(fresh===next)try{next.send(hello())}catch{stay()}};
    next.onclose=next.onerror=()=>{if(fresh===next)stay()};
    next.onmessage=e=>{
      if(fresh!==next)return;
      let m;
      try{m=JSON.parse(e.data)}catch{stay();return}
      if(!m||typeof m!=='object')return;
      if(m.t==='in'&&spot(m)&&same(m,held)){
        const old=socket;
        clearTimeout(freshTimer);fresh=null;robbed=false;tried=0;
        if(old)hush(old);
        socket=next;stuck=null;born=Date.now();spoken=[born];asked=[];wire(next);hear(m)
      // This server does not know me: it is not the one of my friends. Once more in a moment.
      }else if(m.t!=='m')stay()
    }
  }
  function lost(){
    const met=greeted;greeted=false;
    retire();clearTimeout(retryTimer);
    if(resting())return;
    // The door does not even open any more: perhaps the pass of a week has run out. The
    // page signs in again with the link in its address.
    if(met)shut=0;else if(seen&&++shut===4)expired();
    let pause=Math.min(6000,320*Math.pow(2,attempt++));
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
  // Another tab plays as me: from now on I am an ordinary guest.
  function stranger(){me=token();try{sessionStorage.setItem('lili.yard.peer',me)}catch{}}
  function open(){
    if(resting()||socket)return;
    clearTimeout(retryTimer);born=received=Date.now();
    try{socket=new WebSocket(address)}catch{lost();return}
    const client=socket;
    client.onopen=()=>{if(client===socket){greeted=true;received=Date.now();queue.push(hello());flush()}};
    wire(client)
  }
  const hello=()=>JSON.stringify({t:'hi',home,peer:me,name:called});
  function wire(client){
    client.onclose=client.onerror=()=>{if(client===socket)lost()};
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
      const now=Date.now();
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

  function hear(m){
    received=Date.now();
    if(m.t==='m'){
      if(sure&&whole(m.h,0,3)&&m.d&&typeof m.d==='object')tell('move',m.h,m.d);
      return
    }
    if(m.t==='off'){
      dead=true;want=null;clearTimeout(wantTimer);clearTimeout(retryTimer);retire();
      if(held){held=null;tell('out')}
      turn('off');return
    }
    if(['yards','in','no','out'].indexOf(m.t)<0)return;
    if(!talking){
      talking=seen=true;misses=0;turn('open');
      // Somebody listening may have closed the link just now.
      if(!talking)return;
      if(want)ask(want,true);
      // The server returns a place it still keeps for me by itself. Ask only if not.
      else if(held&&m.t!=='in')holdTimer=setTimeout(()=>{if(held&&!sure&&!want)ask(held,false)},350)
    }
    if(m.t==='yards'){
      const list=readYards(m.y);
      if(!list)return;
      // Somebody there may have changed the season. A list older than my place knows nothing.
      if(held&&sure&&list[held.y-1].h[held.h]!==null)weather(list[held.y-1].s);
      tell('yards',list)
    }else if(m.t==='out'){
      if(!held)return;
      if(fresh){robbed=true;return}
      if(mine()){given=-echo;lost();return}
      held=null;sure=false;stranger();tell('out')
    }else if(spot(m)){
      if(m.t==='in')seated(m);else refused(m)
    }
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
    const again=!!held&&same(held,place);
    held=place;sure=true;leaving=false;weather(place.s);
    if(want&&same(want,place)){want=null;clearTimeout(wantTimer)}
    tell('in',Object.assign({again},place))
  }
  function refused(m){
    const answer=answered(m);
    if(!answer||answer.gone)return;
    if(!answer.tap){held=null;tell('out');return}
    if(want&&same(want,m)){want=null;clearTimeout(wantTimer)}
    // A move that failed leaves me where I was.
    if(held&&!sure)ask(held,false);
    else if(leaving&&!held){leaving=false;say({t:'up'})}
    tell('no',{y:m.y,h:m.h})
  }

  function sit(y,h,s){
    if(closed)return;
    stay();
    const place={y,h,s:s?1:0};
    if(dead){setTimeout(()=>tell('no',{y,h}),0);return}
    want=place;leaving=false;
    clearTimeout(wantTimer);
    wantTimer=setTimeout(()=>{
      if(want!==place)return;
      // It hears me and says nothing: a new connection tells where I really sit.
      want=null;leaving=!held;lost();tell('no',{y,h})
    },patience);
    if(talking)ask(place,true);else wake()
  }
  function up(){
    if(!held&&!want&&!asked.length)return;
    stay();
    held=want=null;sure=false;clearTimeout(wantTimer);clearTimeout(holdTimer);
    asked.forEach(a=>{a.gone=true});
    if(talking)say({t:'up'});
    // Perhaps it is the line I have just given up that holds the place: then I say it once more there.
    if(!talking||mine())leaving=true
  }
  // `quiet`: the yard has voted and another one tells the server. My own word of before is over.
  function season(s,quiet){
    if(!held)return;
    held.s=s?1:0;if(quiet){told=null;return}
    const now=Date.now();
    told={y:held.y,s:held.s,at:sure?now:0,since:now};
    if(sure)say({t:'season',s:held.s})
  }
  // A list may be from before my word, and the server turns the weather only once in five seconds:
  // so my word stands for a while, and it is said again until it is true.
  function weather(s){
    const now=Date.now();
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
    if(socket&&socket.readyState===1)say({t:'name',name:called})
  }
  function move(m){
    if(!sure||robbed||!socket||socket.readyState!==1)return false;
    const events=!!(m.e&&m.e.length),now=Date.now();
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

  function pulse(){
    if(!socket||resting())return;
    const now=Date.now();
    if(socket.readyState>1||now-received>(talking?silence:handshake)){lost();return}
    // Only a connection that lasts forgives the failures before it.
    if(talking&&now-born>3000)attempt=0;
    if(talking&&now-born>shift&&now-born<latest)change();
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
    if(socket&&(socket.readyState>1||Date.now()-received>(talking?6500:handshake))){attempt=0;retire();turn('wait')}
    if(!socket)open()
  }
  function goodbye(){
    clearTimeout(napTimer);clearTimeout(retryTimer);
    if(socket&&socket.readyState===1&&(held||asked.length))try{socket.send('{"t":"up"}')}catch{}
    retire()
  }
  function rest(){
    if(closed||asleep)return;
    asleep=true;goodbye();
    if(status==='open')turn('wait')
  }
  const events={
    offline(){if(socket)lost()},
    // A handshake that began on the old network may hang there.
    online(){if(resting())return;misses=attempt=0;if(socket&&!talking)retire();wake()},
    pagehide:rest,
    pageshow(){if(!document.hidden){clearTimeout(napTimer);asleep=false;wake()}}
  };
  function visibility(){
    clearTimeout(napTimer);
    if(document.hidden){if(!asleep)napTimer=setTimeout(rest,nap)}
    else{asleep=false;wake()}
  }
  function close(){
    if(closed)return;
    goodbye();closed=true;held=want=null;
    // My «goodbye» never got through: the old place must not call me back.
    if(leaving)try{sessionStorage.removeItem('lili.yard.peer')}catch{}
    clearTimeout(wantTimer);clearInterval(beat);
    for(const key in events)window.removeEventListener(key,events[key]);
    document.removeEventListener('visibilitychange',visibility)
  }
  for(const key in events)window.addEventListener(key,events[key]);
  document.addEventListener('visibilitychange',visibility);
  const beat=setInterval(pulse,1000);
  if(document.hidden)asleep=true;else open();
  return {sit,up,season,rename,move,close,wake,state:()=>status,place:()=>held&&Object.assign({},held)}
}
