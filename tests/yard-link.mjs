// The line of the shared yard, without a network, a page or real waiting.
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {cleanName,yardLink} from '../src/yard-link.js';

const home='a'.repeat(32),peer='b'.repeat(32);
const empty=()=>[1,2,3,4].map(()=>({s:0,h:[null,null,null,null]}));

function stage(t,{hidden=false}={}){
  t.mock.timers.enable({apis:['Date','setTimeout','setInterval'],now:100000});
  t.mock.method(Math,'random',()=>0);
  const sockets=[],news=[];
  // Small steps, so that every timer sees its own time.
  const tick=ms=>{for(let i=0;i<ms;i+=10)t.mock.timers.tick(Math.min(10,ms-i))};
  class Socket{
    readyState=0;bufferedAmount=0;sent=[];
    constructor(address){this.address=address;sockets.push(this)}
    open(){this.readyState=1;this.onopen()}
    send(text){this.sent.push(JSON.parse(text))}
    say(m){this.onmessage({data:JSON.stringify(m)})}
    // Speaks as often as the server does, for as long as the line holds.
    chat(ms,list=empty()){for(let i=0;i<ms;i+=1000){tick(1000);if(this.onmessage)this.say({t:'yards',y:list})}}
    close(){this.readyState=2} // like a broken socket in Safari: onclose never comes
  }
  const win=new EventTarget(),doc=new EventTarget(),store=new Map();
  doc.hidden=hidden;
  const env={WebSocket:Socket,window:win,document:doc,location:new URL('https://game.test/?x=1#secret'),
    sessionStorage:{getItem:k=>store.has(k)?store.get(k):null,setItem:(k,v)=>store.set(k,v)}};
  for(const [key,value] of Object.entries(env)){
    const old=Object.getOwnPropertyDescriptor(globalThis,key);
    Object.defineProperty(globalThis,key,{value,configurable:true});
    t.after(()=>old?Object.defineProperty(globalThis,key,old):delete globalThis[key])
  }
  const on={};
  for(const what of ['yards','in','no','out','move','state'])on[what]=(...a)=>news.push([what,...a]);
  return {
    sockets,news,on,tick,
    start:(more={})=>yardLink({home,peer,name:'Соня',on,...more}),
    last:()=>sockets.at(-1),
    // Everything that happened since the last look.
    fresh(what){const got=news.splice(0);return what?got.filter(n=>n[0]===what):got},
    fire:name=>win.dispatchEvent(new Event(name)),
    hide(value){doc.hidden=value;doc.dispatchEvent(new Event('visibilitychange'))},
    greet(list=empty()){const s=sockets.at(-1);s.open();s.say({t:'yards',y:list});return s}
  }
}

test('Names that the server would refuse never leave the device',()=>{
  assert.equal(cleanName('  Соня  '),'Соня');
  assert.equal(cleanName('Анна–Мария 2'),'Анна-Мария 2');
  assert.equal(cleanName('<b>Ли\tли</b>🐶'),'bЛи лиb');
  assert.equal(cleanName('Й'.normalize('NFD')+'о'),'Йо');
  assert.equal(cleanName('Очень длинное имя').length,12);
  assert.equal(cleanName('Одиннадцать я'),'Одиннадцать');
  assert.equal(cleanName('שרה'),'שרה');
  for(const bad of [undefined,null,'','  ','!!!','👍'])assert.equal(cleanName(bad),'')
});

test('Greets, sits, moves to another place, gets up',t=>{
  const s=stage(t),link=s.start();
  assert.equal(s.last().address,'wss://game.test/api/yard');
  assert.equal(link.state(),'wait');
  const list=empty();list[0]={s:1,h:['Папа',null,'',null]};
  const a=s.greet(list);
  assert.deepEqual(a.sent,[{t:'hi',home,peer,name:'Соня'}]);
  assert.deepEqual(s.fresh(),[['state','open'],['yards',list]]);
  a.say({t:'yards',y:[]});a.say({t:'yards'});a.say({t:'in',y:9,h:0});a.say({t:'news'});a.say(7);
  assert.deepEqual(s.fresh(),[],'nonsense is not passed on');
  assert.equal(link.move({k:1}),false,'no moves without a place');
  link.sit(1,1,0);
  assert.deepEqual(a.sent.pop(),{t:'sit',y:1,h:1,s:0});
  assert.equal(link.place(),null);
  a.say({t:'in',y:1,h:1,s:1});
  assert.deepEqual(s.fresh(),[['in',{y:1,h:1,s:1,again:false}]]);
  assert.deepEqual(link.place(),{y:1,h:1,s:1});
  assert.equal(link.move({k:7,b:[[1,2]]}),true);
  assert.deepEqual(a.sent.pop(),{t:'m',k:7,b:[[1,2]]});
  a.say({t:'m',h:0,d:{k:3}});a.say({t:'m',h:4,d:{}});a.say({t:'m',h:2});
  assert.deepEqual(s.fresh(),[['move',0,{k:3}]]);
  link.sit(1,2,1);a.say({t:'no',y:1,h:2});
  assert.deepEqual(s.fresh(),[['no',{y:1,h:2}]]);
  assert.deepEqual(link.place(),{y:1,h:1,s:1},'a refused move leaves me where I was');
  link.sit(2,3,1);a.say({t:'in',y:2,h:3,s:1});
  assert.deepEqual(link.place(),{y:2,h:3,s:1});
  link.season(0);assert.deepEqual(a.sent.pop(),{t:'season',s:0});
  link.rename('Папа!');assert.deepEqual(a.sent.pop(),{t:'name',name:'Папа'});
  const count=a.sent.length;link.rename('Папа');assert.equal(a.sent.length,count);
  s.tick(1100);link.up();assert.deepEqual(a.sent.pop(),{t:'up'});
  assert.equal(link.place(),null);
  link.close();link.close();
  assert.equal(a.readyState,2);
  s.fresh();s.fire('online');s.fire('pageshow');s.hide(true);s.hide(false);s.tick(70000);
  assert.equal(s.sockets.length,1,'a closed link stays closed');
  assert.deepEqual(s.fresh(),[])
});

test('A broken line brings the same place back, or says honestly that it is gone',t=>{
  const s=stage(t),link=s.start(),a=s.greet();
  link.sit(1,1,1);a.say({t:'in',y:1,h:1,s:1});s.fresh();
  const late={message:a.onmessage,close:a.onclose};
  s.tick(11500);assert.deepEqual(s.fresh(),[],'the server may be silent for a while');
  s.tick(2000);
  assert.deepEqual(s.fresh(),[['state','wait']]);
  assert.equal(a.readyState,2);
  assert.deepEqual(link.place(),{y:1,h:1,s:1});
  // It kept the place for me.
  const b=s.last();assert.notEqual(b,a);b.open();b.say({t:'in',y:1,h:1,s:1});
  late.close();late.message({data:'{"t":"out"}'});
  assert.deepEqual(s.fresh(),[['state','open'],['in',{y:1,h:1,s:1,again:true}]]);
  s.tick(600);assert.deepEqual(b.sent.map(m=>m.t),['hi']);
  // It did not, but nobody took it.
  b.chat(4000);b.onclose();s.tick(400);
  const c=s.greet();s.tick(300);
  assert.equal(c.sent.length,1);
  s.tick(100);
  assert.deepEqual(c.sent[1],{t:'sit',y:1,h:1,s:1});
  assert.equal(link.move({k:1}),false,'not before the place is mine again');
  c.say({t:'in',y:1,h:1,s:0});
  assert.equal(link.place().s,0);
  assert.equal(s.fresh('in').length,1);
  // Somebody else sits there now.
  c.chat(4000);c.onerror();s.tick(400);
  const d=s.greet();s.tick(400);s.fresh();
  d.say({t:'no',y:1,h:1});
  assert.deepEqual(s.fresh(),[['out']]);
  assert.equal(link.place(),null);
  link.sit(1,2,0);d.say({t:'in',y:1,h:2,s:0});s.fresh();
  d.say({t:'out'});d.say({t:'out'});
  assert.deepEqual(s.fresh(),[['out']]);
  link.close()
});

test('Taps while the line is down, and a server that hears and does not answer',t=>{
  const s=stage(t),link=s.start();
  link.sit(3,2,1);
  assert.equal(s.sockets.length,1);
  const a=s.greet();
  assert.deepEqual(a.sent[1],{t:'sit',y:3,h:2,s:1},'the tap waited for the line');
  a.say({t:'in',y:3,h:2,s:1});
  // Up while the line is down: the place that the server kept is given back.
  a.onclose();link.up();assert.equal(link.place(),null);s.tick(400);
  s.last().open();s.fresh();
  const b=s.last();b.say({t:'in',y:3,h:2,s:1});
  assert.deepEqual(b.sent.map(m=>m.t),['hi','up']);
  assert.deepEqual(s.fresh('in'),[]);
  // An answer that comes after I got up is nobody's.
  link.sit(1,0,0);link.up();b.say({t:'in',y:1,h:0,s:0});
  assert.deepEqual(s.fresh('in'),[]);assert.equal(link.place(),null);
  // No answer at all.
  s.tick(1100);link.sit(1,3,0);
  b.chat(10000);
  assert.deepEqual(s.fresh('no'),[['no',{y:1,h:3}]]);
  assert.equal(b.readyState,2,'a deaf server gets a new connection');
  s.tick(400);
  const c=s.last();c.open();c.say({t:'in',y:1,h:3,s:0});
  assert.deepEqual(c.sent.map(m=>m.t),['hi','up'],'and the place it gave too late goes back');
  link.close()
});

test('No server: five tries, then the walk alone, and it still comes back',t=>{
  const s=stage(t),link=s.start();
  for(let i=0;i<5;i++){assert.equal(s.sockets.length,i+1);assert.equal(link.state(),'wait');s.last().onerror();s.tick(i<4?320*2**i+10:0)}
  assert.deepEqual(s.fresh(),[['state','off']]);
  s.tick(15100);assert.equal(s.sockets.length,6);assert.equal(link.state(),'off');
  s.last().onerror();s.tick(29000);assert.equal(s.sockets.length,6,'quietly, more and more seldom');
  link.wake();assert.equal(s.sockets.length,7);
  assert.deepEqual(s.fresh(),[['state','wait']]);
  s.greet();assert.equal(link.state(),'open');s.fresh();
  // Once we talked, a gap is only a gap.
  for(let i=0;i<9;i++){s.last().onclose();s.tick(6100)}
  assert.deepEqual(s.fresh(),[['state','wait']]);
  // A handshake that hangs is given up too.
  const stuck=s.last(),n=s.sockets.length;assert.equal(stuck.readyState,0);
  s.tick(14000);assert.equal(stuck.readyState,2);assert.ok(s.sockets.length>n);
  s.greet().say({t:'off'});
  assert.equal(link.state(),'off');
  const all=s.sockets.length;
  link.wake();s.fire('online');s.fire('pageshow');s.tick(130000);
  assert.equal(s.sockets.length,all,'"off" is final');
  s.fresh();link.sit(1,1,0);s.tick(10);assert.deepEqual(s.fresh(),[['no',{y:1,h:1}]]);
  link.close()
});

test('A hidden page frees its place after a while, a closed one at once',t=>{
  const s=stage(t),link=s.start(),a=s.greet();
  link.sit(1,1,1);a.say({t:'in',y:1,h:1,s:1});s.fresh();
  s.hide(true);a.chat(15000);s.hide(false);
  assert.equal(s.sockets.length,1,'a short look at another app costs nothing');
  const summer=empty();summer[0].h[1]='Соня';
  s.hide(true);a.chat(21000,summer);
  assert.deepEqual(a.sent.at(-1),{t:'up'});assert.equal(a.readyState,2);
  s.tick(60000);s.fire('online');assert.equal(s.sockets.length,1);
  s.fresh();s.hide(false);
  const b=s.greet();s.tick(400);
  assert.deepEqual(b.sent[1],{t:'sit',y:1,h:1,s:0},'with the season it had last');
  b.say({t:'in',y:1,h:1,s:0});
  assert.deepEqual(s.fresh().map(n=>n[0]),['state','yards','in']);
  // A tablet that slept without any timer: the socket only looks alive.
  s.hide(true);t.mock.timers.setTime(Date.now()+3600000);s.hide(false);
  assert.equal(b.readyState,2);assert.equal(s.sockets.length,3);
  const c=s.greet();s.tick(400);c.say({t:'in',y:1,h:1,s:0});
  s.fire('pagehide');
  assert.deepEqual(c.sent.at(-1),{t:'up'});assert.equal(c.readyState,2);
  s.tick(9000);assert.equal(s.sockets.length,3);
  s.fire('pageshow');assert.equal(s.sockets.length,4);
  s.fire('offline');assert.equal(s.last().readyState,2);
  s.fire('online');assert.equal(s.last().readyState,0);
  link.close()
});

test('A page born in the background waits; a tab keeps its own number',t=>{
  const s=stage(t,{hidden:true}),link=s.start({peer:''});
  s.tick(30000);assert.equal(s.sockets.length,0);
  s.hide(false);const a=s.greet();
  assert.match(a.sent[0].peer,/^[a-f0-9]{32}$/);link.close();
  const again=s.start({peer:undefined,name:'!!'}),b=s.greet();
  assert.equal(b.sent[0].peer,a.sent[0].peer);assert.equal(b.sent[0].name,'');
  again.close()
});

test('Nothing that the server punishes is ever sent',t=>{
  const s=stage(t),link=s.start(),a=s.greet();
  link.sit(1,1,1);a.say({t:'in',y:1,h:1,s:1});
  for(let i=0;i<20;i++)link.season(i%2);
  assert.ok(a.sent.length<=6);s.tick(1000);assert.ok(a.sent.length<=12);
  s.tick(4000);assert.equal(a.sent.length,22,'late, but nothing is lost');
  assert.equal(a.sent.at(-1).s,1);
  const before=a.sent.length;
  for(let i=0;i<60;i++)link.move({k:i,e:i%2?[[1]]:[]});
  assert.equal(a.sent.length-before,21+2,'events have three packets more');
  s.tick(1100);
  assert.equal(link.move({k:1,b:[[NaN]]}),false);
  assert.equal(link.move({k:1,b:[Array(400).fill(12.5)]}),false);
  a.bufferedAmount=9000;
  assert.equal(link.move({k:1,b:[[1]]}),false);
  assert.equal(link.move({k:1,e:[]}),false);
  assert.equal(link.move({k:1,e:[[1]]}),true,'events go even through a jam');
  a.chat(7000);
  assert.equal(a.readyState,2,'a jam that does not end is a dead line');
  link.close()
});

test('My word about the season stands against old lists, and is said again until it is true',t=>{
  const s=stage(t),link=s.start(),a=s.greet(),list=n=>{const y=empty();y[0]={s:n,h:[null,'Соня','Папа',null]};return {t:'yards',y}},said=()=>a.sent.filter(m=>m.t==='season').map(m=>m.s);
  link.sit(1,1,0);a.say({t:'in',y:1,h:1,s:0});a.say(list(0));assert.equal(link.place().s,0);
  // The friends have changed it.
  a.say(list(1));assert.equal(link.place().s,1);assert.deepEqual(said(),[]);
  // A list from before my word comes after it. The server lets the weather turn only once in 5 s.
  link.season(0);a.say(list(1));assert.equal(link.place().s,0,'an old list has turned it back');
  s.tick(3000);a.say(list(1));assert.deepEqual(said(),[0],'said again too early');
  s.tick(2500);a.say(list(1));assert.deepEqual(said(),[0,0]);assert.equal(link.place().s,0);
  s.tick(2000);a.say(list(0));assert.equal(link.place().s,0);a.say(list(1));assert.equal(link.place().s,1,'from now on the friends are right again');
  // Said while the line was down.
  a.onclose();link.season(0);s.tick(400);const b=s.last();b.open();b.say({t:'in',y:1,h:1,s:1});assert.equal(link.place().s,0);assert.deepEqual(s.fresh('in').pop()[1],{y:1,h:1,s:0,again:true});
  assert.deepEqual(b.sent.filter(m=>m.t==='season'),[{t:'season',s:0}]);
  // Not for ever: after twenty seconds the server is right. And it is not carried into another yard.
  for(let i=0;i<6;i++){s.tick(5000);b.say(list(1))}assert.equal(link.place().s,1);
  link.season(0);link.sit(2,1,1);b.say({t:'in',y:2,h:1,s:1});assert.equal(link.place().s,1);link.close()
});

test('Once the yard has voted my word of before is over, and it is said again without waiting for a list',t=>{
  const s=stage(t),link=s.start(),a=s.greet(),list=n=>{const y=empty();y[0]={s:n,h:[null,'Соня','Папа',null]};return {t:'yards',y}},said=()=>a.sent.filter(m=>m.t==='season').map(m=>m.s);
  link.sit(1,1,0);a.say({t:'in',y:1,h:1,s:0});link.season(1);a.say(list(0));assert.equal(link.place().s,1);s.tick(6500);assert.deepEqual(said(),[1,1],'it waits for the next list');
  // Another one has closed the vote, and he tells the server: from me it hears nothing any more.
  link.season(0,true);assert.equal(link.place().s,0);a.say(list(0));for(let i=0;i<4;i++){s.tick(3000);a.say(list(0))}
  assert.deepEqual(said(),[1,1]);a.say(list(1));assert.equal(link.place().s,1,'the server is right');link.close()
});

// The host cuts every line after 300 s and leads the next one to another server.
const settled=t=>{
  const s=stage(t),link=s.start(),a=s.greet(),list=empty();list[0]={s:1,h:[null,'Соня','Папа',null]};
  link.sit(1,1,1);a.say({t:'in',y:1,h:1,s:1});a.chat(239000,list);s.fresh();
  assert.equal(s.sockets.length,1,'too early');
  for(let i=0;i<4&&s.sockets.length<2;i++)a.chat(1000,list);
  assert.equal(s.sockets.length,2,'the next line is there before the host cuts this one');
  return {s,link,a,b:s.last(),list}
};
test('Changes over to a new line before the host cuts the old one, and nobody notices',t=>{
  const {s,link,a,b,list}=settled(t);s.fresh();
  assert.equal(link.move({k:1}),true,'the old line goes on');assert.equal(a.sent.pop().k,1);
  b.open();assert.deepEqual(b.sent,[{t:'hi',home,peer,name:'Соня'}],'the same number of mine');
  a.say({t:'m',h:2,d:{k:5}});assert.deepEqual(s.fresh('move'),[['move',2,{k:5}]]);
  a.say({t:'out'}); // the server has given my place to the new line
  assert.deepEqual(s.fresh(),[],'I am not put out');assert.equal(link.move({k:2}),false,'the crew keeps its events for a moment');
  b.say({t:'m',h:2,d:{k:6}});b.say({t:'in',y:1,h:1,s:1});
  assert.equal(a.readyState,2);assert.equal(a.onmessage,null);
  assert.deepEqual(s.fresh(),[['in',{y:1,h:1,s:1,again:true}]]);assert.equal(link.state(),'open');
  assert.equal(link.move({k:3}),true);assert.equal(b.sent.pop().k,3);
  b.say({t:'yards',y:list});b.say({t:'m',h:2,d:{k:7}});assert.deepEqual(s.fresh(),[['yards',list],['move',2,{k:7}]]);
  b.chat(236000,list);assert.equal(s.sockets.length,2);for(let i=0;i<8;i++)b.chat(1000,list);assert.equal(s.sockets.length,3,'and again and again');
  assert.deepEqual(s.fresh('state'),[]);assert.deepEqual(s.fresh('out'),[])
});
test('A new line that leads to strangers, or nowhere, does no harm',t=>{
  const {s,link,a,b,list}=settled(t);
  // Another server: my place is not known there.
  b.open();b.say({t:'yards',y:empty()});assert.equal(b.readyState,2);assert.deepEqual(s.fresh('yards').filter(n=>!n[1][0].h[1]),[],'its empty list is not shown');
  assert.equal(link.move({k:1}),true);assert.deepEqual(link.place(),{y:1,h:1,s:1});
  a.chat(5000,list);assert.equal(s.sockets.length,2);a.chat(5000,list);assert.equal(s.sockets.length,3,'one more try');
  // Nobody answers.
  a.chat(6000,list);assert.equal(s.sockets[2].readyState,2);assert.equal(link.move({k:2}),true);assert.equal(link.state(),'open');
  // It takes my place and breaks: then the ordinary way.
  for(let i=0;i<9&&s.last().readyState;i++)a.chat(1000,list);assert.equal(s.sockets.length,4);const d=s.last();d.open();a.say({t:'out'});d.onclose();
  assert.equal(a.readyState,2);assert.deepEqual(s.fresh('out'),[]);s.tick(400);assert.equal(s.sockets.length,5);
  const e=s.last();e.open();e.say({t:'in',y:1,h:1,s:1});e.say({t:'yards',y:list});
  assert.deepEqual(s.fresh('in'),[['in',{y:1,h:1,s:1,again:true}]]);assert.equal(link.move({k:3}),true)
});
test('Another hero, a new name or the way out in the very moment of the change',t=>{
  const {s,link,a,b}=settled(t);b.open();
  link.sit(1,3,1);assert.equal(b.readyState,2);assert.deepEqual(a.sent.pop(),{t:'sit',y:1,h:3,s:1});a.say({t:'in',y:1,h:3,s:1});
  assert.deepEqual(link.place(),{y:1,h:3,s:1});a.chat(9000);const c=s.last();assert.notEqual(c,b);
  c.open();a.say({t:'out'});link.up();assert.equal(link.place(),null);s.tick(400);const d=s.last();d.open();d.say({t:'in',y:1,h:3,s:1});
  assert.deepEqual(d.sent.pop(),{t:'up'},'the place is given back');assert.deepEqual(s.fresh('in').length,1)
});
test('In the lobby, and hidden, there is nothing to hold on to',t=>{
  const s=stage(t);s.start();const a=s.greet();a.chat(238000);s.fresh();for(let i=0;i<5&&s.sockets.length<2;i++)a.chat(1000);
  assert.equal(s.sockets.length,2);assert.equal(a.readyState,2);s.greet();assert.deepEqual(s.fresh('state'),[],'the lobby does not blink')
});
// Found by a second reader: the server has heard the new line already, its «out» is still on the way.
test('A tap in the very moment of the change never puts me out of the yard',t=>{
  const {s,link,a,b}=settled(t);b.open();s.fresh();
  link.sit(1,3,1);assert.equal(b.readyState,2);a.say({t:'out'});
  assert.deepEqual(s.fresh('out'),[],'nobody else has my place');s.tick(400);
  const c=s.last();assert.notEqual(c,b);c.open();assert.equal(c.sent[0].peer,peer,'still the same guest');
  c.say({t:'in',y:1,h:1,s:1});c.say({t:'yards',y:empty()});
  assert.deepEqual(c.sent.filter(m=>m.t==='sit').pop(),{t:'sit',y:1,h:3,s:1},'and the tap is not forgotten');
  c.say({t:'in',y:1,h:3,s:1});assert.deepEqual(link.place(),{y:1,h:3,s:1});assert.equal(link.move({k:1}),true);
  // Long after a change that came to nothing an «out» means what it says.
  c.chat(20000);c.say({t:'out'});assert.equal(link.place(),null);assert.equal(s.fresh('out').length,1)
});
test('Out of the yard in the very moment of the change: the place does not call me back',t=>{
  const {s,link,a,b}=settled(t);b.open();link.up();assert.equal(link.place(),null);a.say({t:'out'});s.fresh();
  a.onclose();s.tick(400);const c=s.last();c.open();c.say({t:'in',y:1,h:1,s:1});
  assert.deepEqual(c.sent.pop(),{t:'up'});assert.equal(link.place(),null);assert.deepEqual(s.fresh('in'),[])
});
test('No new line is begun when the server is about to close the old one',t=>{
  const {s,a,list}=settled(t);for(let i=0;i<60;i++){a.chat(1000,list)}
  const n=s.sockets.length;assert(n>=4&&n<=6,'tries '+n);a.chat(9000,list);assert.equal(s.sockets.length,n)
});
