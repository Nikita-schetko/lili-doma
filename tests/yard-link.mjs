// The line of the shared yard, without a network, a page or real waiting.
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {askTwins,cleanName,yardLink} from '../src/yard-link.js';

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
  for(const what of ['yards','in','no','out','move','state','line','say'])on[what]=(...a)=>news.push([what,...a]);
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
  b.open();assert.deepEqual(b.sent,[{t:'near',i:'0'.repeat(16)},{t:'hi',home,peer,name:'Соня'}],'the same number of mine, and only to somebody of ours');
  a.say({t:'m',h:2,d:{k:5}});assert.deepEqual(s.fresh('move'),[['move',2,{k:5}]]);
  a.say({t:'out'}); // the server has given my place to the new line
  assert.deepEqual(s.fresh(),[],'I am not put out');assert.equal(link.move({k:2}),false,'the crew keeps its events for a moment');
  b.say({t:'m',h:2,d:{k:6}});b.say({t:'in',y:1,h:1,s:1});
  a.say({t:'m',h:2,d:{k:6}});a.say({t:'out'});s.tick(500); // it is only heard out, see below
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

// The line before a full yard, see api/yard.js. Such a yard, with those who wait: [spot,name,hero kept or −1].
const full=(w=[],h=['Мама','Тома','Папа','Аня'])=>{const y=empty();y[0]={s:0,h,w};return y};
test('Waits for a full yard, is called, and goes in',t=>{
  const s=stage(t),link=s.start(),a=s.greet(full([[2,'Лёва',-1]]));
  assert.deepEqual(s.fresh('yards')[0][1][0].w,[[2,'Лёва',-1]]);
  a.say({t:'yards',y:full([[0,'x',1],[9,'x',1],7,[3,8,'1'],[1,'Очень длинное имя',5]])});
  assert.deepEqual(s.fresh('yards')[0][1][0].w,[[3,'',-1],[1,'Очень длинно',-1]],'nonsense is not passed on');
  assert.equal(link.talk(1),false,'nobody waits, nobody plays: nothing to say');assert.equal(link.line(),null);
  link.wait(9);link.wait(1);link.wait(1);assert.deepEqual(a.sent.slice(1),[{t:'wait',y:1}]);
  assert.deepEqual(link.line(),{y:1,n:0});assert.equal(link.talk(1),false,'not before the server knows me');
  a.say({t:'line',y:1,n:9});a.say({t:'line',y:2,n:1});assert.deepEqual(s.fresh('line'),[]);
  a.say({t:'line',y:1,n:3});assert.deepEqual(s.fresh(),[['line',{y:1,n:3}]]);assert.deepEqual(link.line(),{y:1,n:3});
  assert.equal(link.move({k:1}),false,'no moves without a place');
  // What the others say, and what I say: not faster than the server passes it on.
  for(const m of [{h:1,n:3},{w:2,n:0}])a.say({t:'say',...m});for(const m of [{h:4,n:3},{w:9,n:3},{w:0,n:1},{h:1},{h:1,n:'3'},{n:1}])a.say({t:'say',...m});
  assert.deepEqual(s.fresh(),[['say',{t:'say',h:1,n:3}],['say',{t:'say',w:2,n:0}]]);
  assert.equal(link.talk(4),true);assert.equal(link.talk(5),false);s.tick(1500);assert.equal(link.talk(5),false);s.tick(500);assert.equal(link.talk(5),true);
  assert.deepEqual(a.sent.filter(m=>m.t==='say'),[{t:'say',n:4},{t:'say',n:5}]);
  // Winter is kept for me.
  a.say({t:'yards',y:full([[3,'Соня',2]],['Мама','Тома','Соня','Аня'])});assert.equal(s.fresh('yards')[0][1][0].w[0][2],2);
  link.sit(1,2,0);assert.deepEqual(a.sent.at(-1),{t:'sit',y:1,h:2,s:0});a.say({t:'in',y:1,h:2,s:1});
  assert.deepEqual(s.fresh(),[['in',{y:1,h:2,s:1,again:false}]]);assert.equal(link.line(),null);assert.deepEqual(link.place(),{y:1,h:2,s:1});
  s.tick(2000);assert.equal(link.talk(0),true,'those who play may answer');
  // From a place into the line of another yard: one person has one place.
  link.wait(2);assert.equal(link.place(),null);assert.deepEqual(a.sent.at(-1),{t:'wait',y:2});assert.equal(link.move({k:1}),false);
  a.say({t:'line',y:2,n:1});link.up();assert.deepEqual(a.sent.at(-1),{t:'up'});assert.equal(link.line(),null);
  a.say({t:'line',y:2,n:0});a.say({t:'line',y:2,n:1});assert.equal(link.line(),null,'an answer from before I left');link.close()
});
test('Called and not come, no room in the line, a no',t=>{
  const s=stage(t),link=s.start(),first=s.greet(full());
  link.wait(1);first.say({t:'line',y:1,n:1});s.fresh();first.say({t:'line',y:1,n:0});
  assert.deepEqual(s.fresh(),[['line',null,'missed']]);assert.equal(link.line(),null);
  // Perhaps the same tab, opened twice, has the turn now: not under its number again, or the two would
  // take it from each other for ever, and at last the hero of the one who plays.
  link.wait(1);assert.equal(first.sent.filter(m=>m.t==='wait').length,1);assert.equal(first.readyState,2);
  const a=s.greet(full());s.tick(400);assert.notEqual(a.sent[0].peer,peer);assert.deepEqual(a.sent[1],{t:'wait',y:1});
  // No room: the server keeps what I had before, a turn elsewhere. The page has given it up.
  a.say({t:'line',y:1,n:0});assert.deepEqual(s.fresh('line'),[['line',null,'full']]);assert.deepEqual(a.sent.at(-1),{t:'up'});
  link.wait(1);a.say({t:'line',y:1,n:2});s.fresh();
  // Too late by a hair: somebody else has him already.
  link.sit(1,2,0);a.say({t:'no',y:1,h:2});assert.deepEqual(s.fresh(),[['no',{y:1,h:2}]]);assert.deepEqual(link.line(),{y:1,n:2},'the server says what becomes of my turn');
  a.say({t:'line',y:1,n:0});assert.deepEqual(s.fresh(),[['line',null,'missed']]);link.close()
});
test('My turn in the line lives through a broken line, sleep and a new page',t=>{
  const s=stage(t),link=s.start(),a=s.greet(full());link.wait(1);a.say({t:'line',y:1,n:2});a.chat(4000,full([[2,'Соня',-1]]));s.fresh();
  a.onclose();s.tick(400);const b=s.last();b.open();b.say({t:'line',y:1,n:2});b.say({t:'yards',y:full([[2,'Соня',-1]])});s.tick(500);
  assert.deepEqual(b.sent.map(m=>m.t),['hi'],'the server has kept it');assert.deepEqual(link.line(),{y:1,n:2});
  // It has not: once more, at the end.
  b.chat(4000,full([[2,'Соня',-1]]));b.onerror();s.tick(400);const c=s.greet(full());assert.deepEqual(link.line(),{y:1,n:0});s.tick(300);assert.equal(c.sent.length,1);s.tick(100);
  assert.deepEqual(c.sent[1],{t:'wait',y:1});c.say({t:'line',y:1,n:1});
  // The tablet sleeps: nobody waits for a child who is not there.
  s.hide(true);c.chat(15000,full([[1,'Соня',-1]]));assert.equal(c.readyState,1);c.chat(6000,full([[1,'Соня',-1]]));assert.deepEqual(c.sent.at(-1),{t:'up'});assert.equal(c.readyState,2);
  s.tick(60000);s.hide(false);const d=s.greet(full());s.tick(400);assert.deepEqual(d.sent[1],{t:'wait',y:1});d.say({t:'line',y:1,n:3});
  // The page is loaded anew: it only closes, the server waits a moment for the same number.
  s.fire('pagehide');assert.equal(d.readyState,2);assert.equal(d.sent.length,2,'my turn was given back');
  link.close();s.fresh();const again=s.start(),e=s.last();e.open();e.say({t:'line',y:1,n:3});e.say({t:'yards',y:full([[3,'Соня',-1]])});
  assert.deepEqual(s.fresh('line'),[['line',{y:1,n:3}]]);assert.deepEqual(again.line(),{y:1,n:3});assert.deepEqual(e.sent.map(m=>m.t),['hi']);
  // Left while the line was down.
  e.onclose();again.up();s.tick(400);const f=s.last();f.open();f.say({t:'line',y:1,n:3});assert.deepEqual(f.sent.map(m=>m.t),['hi','up']);assert.equal(again.line(),null);
  s.tick(1100);again.wait(1);again.close();assert.deepEqual(f.sent.slice(-2).map(m=>m.t),['wait','up'],'whoever goes away gives his turn back')
});
test('A server that has forgotten everybody: whoever waits lets the players sit down first',t=>{
  const s=stage(t),link=s.start(),a=s.greet(full());link.wait(1);a.say({t:'line',y:1,n:1});a.chat(4000,full([[1,'Соня',-1]]));s.fresh();
  const half=empty();half[0].h=['Мама',null,null,'Аня'];
  a.onclose();s.tick(400);const b=s.greet();s.tick(3000);b.say({t:'yards',y:half});s.tick(3000);assert.equal(b.sent.length,1,'he takes the hero of somebody who is on his way');
  assert.deepEqual(link.line(),{y:1,n:0});assert.deepEqual(s.fresh('line'),[]);
  b.say({t:'yards',y:full()});b.say({t:'yards',y:full()});s.tick(400);assert.deepEqual(b.sent.slice(1),[{t:'wait',y:1}],'once, when all of them are back');b.say({t:'line',y:1,n:1});
  // Not all of them come back. That one also breaks in between.
  b.chat(4000);b.onclose();s.tick(400);const c=s.greet(half);s.tick(5000);c.onclose();s.tick(800);const d=s.greet(half);s.tick(7000);assert.equal(d.sent.length,1);
  s.tick(600);assert.deepEqual(d.sent.slice(1),[{t:'wait',y:1}]);d.say({t:'line',y:1,n:1});
  // The third one asks as the third: nobody overtakes the others because of it.
  d.say({t:'yards',y:full([[2,'Лёва',-1],[5,'Ян',-1],[1,'Соня',-1]])});d.onclose();s.tick(400);const f=s.greet(full());s.tick(700);assert.equal(f.sent.length,1);s.tick(100);
  assert.deepEqual(f.sent.slice(1),[{t:'wait',y:1}]);f.say({t:'line',y:1,n:3});
  // After sleep my turn is over anyhow, and nobody is on his way.
  s.hide(true);f.chat(21000,half);s.hide(false);const e=s.greet(half);s.tick(400);assert.deepEqual(e.sent.slice(1),[{t:'wait',y:1}]);link.close()
});
test('A server of before hangs up on the word: after three times it is not said any more',t=>{
  const s=stage(t),link=s.start();s.greet();link.wait(1);
  for(let i=0;i<3;i++){assert.equal(s.last().sent.at(-1).t,'wait');s.last().onclose();s.tick(3000);if(i<2){s.greet();s.tick(400)}}
  assert.deepEqual(s.fresh('line'),[['line',null,'lost']]);const last=s.greet();s.tick(3000);assert.deepEqual(last.sent.map(m=>m.t),['hi']);assert.equal(link.state(),'open');
  link.wait(1);last.say({t:'off'});assert.deepEqual(s.fresh('line'),[['line',null,'lost']]);link.wait(1);assert.equal(link.line(),null);link.close()
});
test('The change to a new line keeps my turn, too',t=>{
  const s=stage(t),link=s.start(),list=full([[4,'Соня',-1]]),a=s.greet(list);link.wait(1);a.say({t:'line',y:1,n:4});a.chat(239000,list);s.fresh();assert.equal(s.sockets.length,1);
  for(let i=0;i<4&&s.sockets.length<2;i++)a.chat(1000,list);assert.equal(s.sockets.length,2);const b=s.last();
  // First a server that does not know me: the old line goes on.
  b.open();b.say({t:'yards',y:empty()});assert.equal(b.readyState,2);assert.deepEqual(link.line(),{y:1,n:4});a.chat(10000,list);const c=s.last();assert.notEqual(c,b);s.fresh();
  c.open();a.say({t:'line',y:1,n:0});assert.deepEqual(s.fresh(),[],'I am not put out');c.say({t:'line',y:1,n:4});s.tick(500);assert.equal(a.readyState,2); // it is only heard out, as for a place
  c.say({t:'yards',y:list});assert.deepEqual(s.fresh('line'),[['line',{y:1,n:4}]]);assert.equal(link.talk(0),true);assert.equal(c.sent.at(-1).t,'say');
  // The new one took my turn and broke: the ordinary way.
  c.chat(241000,list);for(let i=0;i<6&&s.last()===c;i++)c.chat(1000,list);const d=s.last();assert.notEqual(d,c);d.open();c.say({t:'line',y:1,n:0});d.onclose();s.tick(400);
  const e=s.last();e.open();e.say({t:'line',y:1,n:4});assert.deepEqual(link.line(),{y:1,n:4});assert.equal(s.fresh('line').filter(n=>!n[1]).length,0);link.close()
});
test('Put out by a tab with my number: the next place gets a number and a connection of its own',t=>{
  const s=stage(t),link=s.start(),a=s.greet();link.sit(1,1,0);a.say({t:'in',y:1,h:1,s:0});a.say({t:'out'});assert.deepEqual(s.fresh('out'),[['out']]);
  link.sit(1,2,0);assert.equal(a.sent.filter(m=>m.t==='sit').length,1,'asked under the number of the other tab');
  const b=s.greet();assert.notEqual(b,a);assert.notEqual(b.sent[0].peer,peer);assert.deepEqual(b.sent[1],{t:'sit',y:1,h:2,s:0});b.say({t:'in',y:1,h:2,s:0});assert.deepEqual(link.place(),{y:1,h:2,s:0});
  // So the change after four minutes finds my place.
  const list=empty();list[0].h[2]='Соня';b.chat(238000,list);for(let i=0;i<6&&s.last()===b;i++)b.chat(1000,list);assert.equal(s.last().readyState,0);s.last().open();assert.equal(s.last().sent.find(m=>m.t==='hi').peer,b.sent[0].peer);link.close()
});

// ---- Where the line before a full yard meets the thrifty network
const waiting=(t,more)=>{
  const s=stage(t),link=s.start(more),list=full([[4,'Соня',-1]]),a=s.greet(list);link.wait(1);a.say({t:'line',y:1,n:4});a.chat(239000,list);
  for(let i=0;i<4&&s.sockets.length<2;i++)a.chat(1000,list);assert.equal(s.sockets.length,2);s.fresh();return {s,link,a,b:s.last(),list}
};
test('Whoever waits changes over only to somebody of ours at first, and is never called to a younger server',t=>{
  const {s,link,a,b,list}=waiting(t);
  b.open();assert.deepEqual(b.sent,[{t:'near',i:'0'.repeat(16)},{t:'hi',home,peer,name:'Соня'}]);
  // Refused before anything has happened: the turn is where it was, and what comes over the old line now means what it says.
  b.onclose({code:4001});assert.deepEqual(link.line(),{y:1,n:4});assert.equal(link.talk(1),true);assert.deepEqual(s.fresh(),[]);
  a.chat(9000,list);const c=s.last();assert.notEqual(c,b);c.open();assert.equal(c.sent[0].t,'near');c.onclose({code:4001});a.say({t:'line',y:1,n:0});assert.deepEqual(s.fresh('line'),[['line',null,'missed']]);link.close();
  // `meet` is for those who play: a child who waits hears no moves, so there is nothing to win.
  t.mock.timers.reset();t.mock.restoreAll();const z=stage(t),other=z.start(),d=z.greet(full());other.wait(1);d.say({t:'line',y:1,n:2});d.say({t:'meet',i:'019b'+'c'.repeat(12)});z.tick(3000);assert.equal(z.sockets.length,1);other.close();
  // After a while any server will do, and there is still time for that before the host cuts.
  t.mock.timers.reset();t.mock.restoreAll();const q=waiting(t);let n=2;q.b.open();q.b.onclose({code:4001});
  for(let i=0;i<30;i++){q.a.chat(1000,q.list);if(q.s.sockets.length>n){n++;const e=q.s.last();e.open();if(e.sent[0].t==='hi')break;e.onclose({code:4001})}}
  assert.equal(q.s.last().sent[0].t,'hi');assert(n>=6&&n<=7,'tries '+n);assert.deepEqual(q.s.fresh('line'),[]);q.s.last().say({t:'line',y:1,n:4});assert.deepEqual(q.link.line(),{y:1,n:4});q.s.tick(500);assert.equal(q.a.readyState,2);q.link.close()
});
test('A next line that I have given up had my turn already: it comes back, and nobody is asked whether he still wants to wait',t=>{
  const {s,link,a,b,list}=waiting(t);b.open();link.rename('Тая');assert.equal(b.readyState,2);a.say({t:'line',y:1,n:0});
  assert.deepEqual(s.fresh('line'),[],'he is told that he has not come');s.tick(400);const c=s.last();assert.notEqual(c,a);c.open();assert.equal(c.sent[0].peer,peer,'still the same guest');
  c.say({t:'line',y:1,n:4});c.say({t:'yards',y:list});assert.deepEqual(link.line(),{y:1,n:4});
  // Long after that the word means what it says.
  c.chat(20000,list);c.say({t:'line',y:1,n:0});assert.deepEqual(s.fresh('line').pop(),['line',null,'missed']);link.close();
  // And so it does while the next line has not even said hello.
  t.mock.timers.reset();t.mock.restoreAll();const q=waiting(t);q.a.say({t:'line',y:1,n:0});assert.equal(q.b.readyState,2);assert.deepEqual(q.s.fresh('line'),[['line',null,'missed']]);q.link.close()
});
test('A picture in the moment of the change is seen once: from the old line, from the next one or from both, and my own never',t=>{
  const {s,link,a,b,list}=waiting(t),word=(who,n)=>({t:'say',...who,n}),seen=()=>s.fresh('say').map(n=>n[1]);b.open();
  a.say(word({h:1},3));b.say(word({h:1},3));b.say(word({w:2},5));assert.deepEqual(seen(),[word({h:1},3)],'what the next line hears waits until it has my turn');
  assert.equal(link.talk(7),true);assert.deepEqual(a.sent.at(-1),{t:'say',n:7},'mine still goes over the old line');
  b.say({t:'line',y:1,n:4});assert.deepEqual(seen(),[word({w:2},5)]);
  // Late over the old line; and my own, from the server where I have been.
  a.say(word({w:2},5));a.say(word({h:3},1));b.say(word({w:4},7));assert.deepEqual(seen(),[word({h:3},1)]);
  // Two seconds later the same friend may well say the same again.
  s.tick(500);assert.equal(a.onmessage,null);b.say({t:'yards',y:list});s.tick(1400);b.say(word({h:3},1));assert.deepEqual(seen(),[word({h:3},1)]);
  // Nothing goes out while there is no line, and the picture says so.
  b.chat(1000,list);const kept=b.sent.length;b.readyState=2;assert.equal(link.talk(2),false);assert.equal(b.sent.length,kept);link.close();
  // The same for those who play.
  t.mock.timers.reset();t.mock.restoreAll();const q=settled(t);q.b.open();q.s.fresh();q.a.say(word({w:1},0));q.b.say(word({w:1},0));q.b.say({t:'in',y:1,h:1,s:1});q.b.say(word({h:1},4));q.a.say(word({w:3},2));
  assert.deepEqual(q.s.fresh('say').map(n=>n[1]),[word({w:1},0),word({w:3},2)]);q.link.close()
});
test('Over a broken line only the last wish counts',t=>{
  const s=stage(t),link=s.start(),list=full(),words=c=>c.sent.slice(1).map(m=>m.t+(m.h===undefined?'':m.h));let c=s.greet();link.sit(1,1,1);c.say({t:'in',y:1,h:1,s:1});c.chat(4000);s.fresh();
  const cut=(first,...then)=>{c.onclose();for(const wish of then)wish();s.tick(700);const next=s.last();assert.notEqual(next,c);c=next;c.open();if(first)c.say(first);c.say({t:'yards',y:list});s.tick(400)};
  const old={t:'in',y:1,h:1,s:1},turn={t:'line',y:1,n:2};
  // He played and wants to wait elsewhere: his old place comes back and is not his any more.
  cut(old,()=>link.wait(2));assert.equal(link.place(),null,'he is put back into the yard');assert.deepEqual(link.line(),{y:2,n:0});assert.deepEqual(words(c),['wait']);assert.deepEqual(s.fresh('in'),[]);
  c.say({t:'line',y:2,n:1});c.chat(4000,list);
  // Not to wait any more, and then after all; the other way round; a hero of a yard of one's own.
  cut({t:'line',y:2,n:1},()=>link.up(),()=>link.wait(1));assert.deepEqual(words(c),['wait']);assert.deepEqual(link.line(),{y:1,n:0});c.say(turn);c.chat(4000,list);
  cut(turn,()=>link.wait(3),()=>link.up());assert.deepEqual(words(c),['up']);assert.equal(link.line(),null);c.chat(4000,list);
  cut(null,()=>link.wait(1),()=>link.sit(3,2,0));assert.deepEqual(words(c),['sit2']);c.say({t:'in',y:3,h:2,s:0});assert.deepEqual([link.place().h,link.line()],[2,null]);c.chat(4000,list);s.fresh();
  cut({t:'in',y:3,h:2,s:0},()=>link.sit(3,1,0),()=>link.wait(1));assert.deepEqual(words(c),['wait']);c.say(turn);assert.deepEqual(link.line(),{y:1,n:2});assert.equal(link.place(),null);
  // Called, he taps while the line is down. The hero is gone, and so is his turn: he is not forgotten, he waits again.
  c.chat(4000,list);cut(null,()=>link.sit(1,2,0));assert.deepEqual(words(c),['sit2']);c.say({t:'no',y:1,h:2});s.tick(400);assert.deepEqual(words(c),['sit2','wait']);c.say(turn);
  // A tap on a hero without an answer, and then he would rather go on waiting.
  link.sit(1,3,0);link.wait(1);c.say({t:'in',y:1,h:3,s:0});c.say(turn);assert.equal(link.place(),null);assert.deepEqual(words(c).slice(-2),['sit3','wait']);assert.deepEqual(link.line(),{y:1,n:2});link.close()
});
test('A server that was gone for minutes: whoever waits is as patient as those who play knock seldom',t=>{
  const s=stage(t),link=s.start(),a=s.greet(full());link.wait(1);a.say({t:'line',y:1,n:1});a.chat(4000,full([[1,'Соня',-1]]));s.fresh();a.onclose();
  for(let i=0;i<16;i++){const n=s.sockets.length;for(let k=0;k<40000&&s.sockets.length===n;k+=100)s.tick(100);s.last().onerror()}
  for(const n=s.sockets.length;s.sockets.length===n;)s.tick(100);
  // Everybody is forgotten, the heroes look free. One who plays may still be thirty seconds away.
  const half=full();half[0].h=['Мама',null,null,null];delete half[0].w;const c=s.greet(half);c.chat(29000,half);assert.equal(c.sent.length,1,'he takes the hero of somebody who is on his way');
  c.chat(3000,half);assert.deepEqual(c.sent.slice(1),[{t:'wait',y:1}]);assert.deepEqual(s.fresh('line'),[]);link.close()
});
test('The common yard rests: nobody waits before it, and later one may wait again',t=>{
  const s=stage(t),link=s.start(),a=s.greet(full());link.wait(1);a.say({t:'line',y:1,n:1});s.fresh();
  a.say({t:'off',why:'rest'});assert.deepEqual(s.fresh(),[['line',null,'rest'],['state','off','rest']]);assert.equal(link.line(),null);assert.equal(link.talk(1),false);
  link.wait(1);assert.equal(link.line(),null,'the button promises something that nobody keeps');s.tick(14*60000);assert.equal(s.sockets.length,1);s.tick(61000);
  const b=s.greet(full());s.tick(8000);assert.deepEqual(b.sent.map(m=>m.t),['hi'],'he does not stand in the line without having asked');link.wait(1);assert.deepEqual(b.sent.at(-1),{t:'wait',y:1});b.say({t:'line',y:1,n:1});assert.deepEqual(link.line(),{y:1,n:1});link.close()
});

// ---- What a second reader has found in the moment of the change
const event=(k,...e)=>({k,b:[[1,2,3]],e:[e]});
test('An event of mine waits for the line that surely has my place, a position does not',t=>{
  const {s,link,a,b}=settled(t);
  assert.equal(link.move(event(1,7)),true);assert.equal(a.sent.pop().k,1,'before the greeting nothing is in doubt');
  b.open();const before=a.sent.length;
  assert.equal(link.move({k:2}),true);assert.equal(link.move(event(3,8)),true);assert.equal(link.move({k:4}),true);
  assert.deepEqual(a.sent.slice(before).map(m=>m.k),[2,4],'the old line may have lost my place already, and nobody says so');
  b.say({t:'in',y:1,h:1,s:1});assert.deepEqual(b.sent.filter(m=>m.t==='m').map(m=>m.k),[3]);
  link.move(event(5,9));assert.deepEqual(b.sent.filter(m=>m.t==='m').map(m=>m.k),[3,5],'told twice');
  // Nor is it lost when both lines are gone for a moment. After a while it is no news any more.
  b.onclose();assert.equal(link.move(event(6,1)),true);assert.equal(link.move({k:7}),false);s.tick(400);
  const c=s.last();c.open();c.say({t:'in',y:1,h:1,s:1});assert.deepEqual(c.sent.filter(m=>m.t==='m').map(m=>m.k),[6]);
  c.onclose();link.move(event(8,1));s.tick(700);const d=s.last();d.open();s.tick(5600);d.say({t:'in',y:1,h:1,s:1});assert.deepEqual(d.sent.filter(m=>m.t==='m'),[]);
  // Another hero has nothing to do with it.
  d.onclose();link.move(event(9,1));link.sit(1,3,1);const e=s.last();e.open();e.say({t:'in',y:1,h:3,s:1});s.tick(1100);assert.deepEqual(e.sent.filter(m=>m.t==='m'),[])
});
test('The change comes to nothing: the event goes over the old line',t=>{
  const {s,link,a,b}=settled(t);b.open();link.move(event(1,7));b.say({t:'yards',y:empty()});s.tick(1100);
  assert.deepEqual(a.sent.filter(m=>m.t==='m').map(m=>m.k),[1])
});
test('An event that only the next line has heard is told, one that both have heard is told once',t=>{
  const {s,a,b}=settled(t),m=(k,...e)=>({t:'m',h:2,d:event(k,...e)});b.open();s.fresh();
  a.say(m(1,5));b.say(m(1,5));b.say({t:'m',h:2,d:{k:2}});b.say(m(3,6));
  assert.deepEqual(s.fresh('move').map(n=>n[2].k),[1],'what the next line hears before it has my place is not told yet');
  b.say({t:'in',y:1,h:1,s:1});assert.deepEqual(s.fresh('move').map(n=>n[2].k),[3]);
  // One more is still on its way over the old line.
  a.say(m(3,6));a.say(m(4,7));assert.deepEqual(s.fresh('move').map(n=>n[2].k),[4]);b.say(m(4,7));assert.deepEqual(s.fresh('move'),[]);s.tick(500);assert.equal(a.readyState,2);
  // A packet between two servers may bring it only after the change.
  b.say(m(1,5));assert.deepEqual(s.fresh('move'),[]);b.say({t:'m',h:3,d:event(1,5)});assert.equal(s.fresh('move').length,1,'another friend says the same')
});
test('Another tab has my number: the next place is taken over a new line',t=>{
  const s=stage(t),link=s.start(),a=s.greet();link.sit(1,1,1);a.say({t:'in',y:1,h:1,s:1});a.say({t:'out'});assert.equal(link.place(),null);s.fresh();
  link.sit(1,2,0);assert(!a.sent.some(m=>m.t==='sit'&&m.h===2),'under the old number he would put the other tab out');assert.equal(a.readyState,2);
  const b=s.last();assert.notEqual(b,a);b.open();assert.notEqual(b.sent[0].peer,peer);b.say({t:'yards',y:empty()});assert.deepEqual(b.sent[1],{t:'sit',y:1,h:2,s:0});
  b.say({t:'in',y:1,h:2,s:0});assert.deepEqual(link.place(),{y:1,h:2,s:0});link.close()
});
test('The old line breaks during the change: the next one goes on',t=>{
  for(const open of [true,false]){
    t.mock.timers.reset();t.mock.restoreAll();const {s,link,a,b}=settled(t);if(open)b.open();s.fresh();a.onclose();
    assert.equal(b.readyState,open?1:0,'both are thrown away');assert.equal(link.move({k:1}),false);link.wake();s.tick(600);assert.equal(s.sockets.length,2,'a third one');
    if(!open)b.open();b.say({t:'in',y:1,h:1,s:1});assert.deepEqual(s.fresh().map(n=>n[0]),['in']);assert.equal(link.move({k:2}),true);assert.equal(b.sent.pop().k,2);link.close()
  }
  // It fails, too: then the ordinary way.
  t.mock.timers.reset();t.mock.restoreAll();const {s,link,a,b}=settled(t);b.open();a.onclose();b.onclose();s.tick(400);assert.equal(s.sockets.length,3);
  s.last().open();s.last().say({t:'in',y:1,h:1,s:1});assert.deepEqual(link.place(),{y:1,h:1,s:1});link.close()
});
test('«Up» that waits in the queue, or breaks off with the line, is said again',t=>{
  const s=stage(t),link=s.start(),a=s.greet();link.sit(1,1,1);a.say({t:'in',y:1,h:1,s:1});for(let i=0;i<9;i++)link.season(i%2);
  link.up();assert(!a.sent.some(m=>m.t==='up'),'it waits');a.onclose();s.tick(400);const b=s.last();b.open();b.say({t:'in',y:1,h:1,s:1});
  assert.deepEqual(b.sent.pop(),{t:'up'});assert.equal(link.place(),null);
  // It has gone out, and the line broke under it.
  link.sit(1,2,1);b.say({t:'in',y:1,h:2,s:1});s.tick(1100);link.up();assert.deepEqual(b.sent.pop(),{t:'up'});b.onclose();s.tick(700);const c=s.last();c.open();c.say({t:'in',y:1,h:2,s:1});assert.deepEqual(c.sent.pop(),{t:'up'});
  // The page goes while it waits.
  link.sit(1,3,1);c.say({t:'in',y:1,h:3,s:1});for(let i=0;i<9;i++)link.season(i%2);link.up();assert.notEqual(c.sent[c.sent.length-1].t,'up');link.close();assert.deepEqual(c.sent.pop(),{t:'up'})
});
test('On the way to another yard nothing of this one is told there; an old word about the weather is not said after a vote',t=>{
  const s=stage(t),link=s.start(),a=s.greet();link.sit(1,1,1);a.say({t:'in',y:1,h:1,s:1});
  link.sit(1,2,1);assert.equal(link.move({k:1}),true,'only another hero');a.say({t:'in',y:1,h:2,s:1});link.sit(2,2,1);assert.equal(link.move({k:2}),false);a.say({t:'no',y:2,h:2});assert.equal(link.move({k:3}),true);
  s.tick(1100);for(let i=0;i<8;i++)link.season(i%2);const n=a.sent.length;link.season(0,true);s.tick(3000);assert.equal(a.sent.length,n,'the old word comes after the vote')
});
test('A short look at another app does not cut a line that is well',t=>{
  const s=stage(t),link=s.start(),a=s.greet();link.sit(1,1,1);a.say({t:'in',y:1,h:1,s:1});s.fresh();
  t.mock.timers.setTime(Date.now()+7000);link.wake();assert.equal(s.sockets.length,1);s.tick(1000);a.say({t:'yards',y:empty()});s.tick(4000);assert.equal(s.sockets.length,1);assert.deepEqual(s.fresh('state'),[]);
  // It is dead: then he does not wait for long.
  a.say({t:'yards',y:empty()});t.mock.timers.setTime(Date.now()+7000);link.wake();s.tick(3500);assert.equal(a.readyState,2);link.close()
});
test('A server that is gone for long is asked more and more seldom',t=>{
  const s=stage(t),link=s.start();s.greet().chat(4000);let last=0;const gaps=[];
  for(let i=0;i<20;i++){const n=s.sockets.length;s.last().onclose();for(let k=0;k<61000&&s.sockets.length===n;k+=100)s.tick(100);gaps.push(Date.now()-last);last=Date.now()}
  assert(gaps.slice(1,12).every(g=>g<=6200));assert(gaps[19]>=29000&&gaps[19]<=31000,gaps.join());link.close()
});

// ---- Friends come together again on one server, see `gather` in api/yard.js
const there='019b'+'c'.repeat(12);
test('Called to a younger server: a new line that says where it wants to go, and nothing is lost if it does not lead there',t=>{
  const s=stage(t),link=s.start(),a=s.greet(),list=empty();list[0].h[1]='Соня';
  a.say({t:'meet',i:there});assert.equal(s.sockets.length,1,'in the lobby there is nobody to meet');
  link.sit(1,1,1);a.say({t:'in',y:1,h:1,s:1});for(const i of ['x',7,null,there+'0'])a.say({t:'meet',i});assert.equal(s.sockets.length,1);s.fresh();
  a.say({t:'meet',i:there});const b=s.last();assert.equal(s.sockets.length,2);b.open();
  assert.deepEqual(b.sent,[{t:'near',i:there},{t:'hi',home,peer,name:'Соня'}]);
  link.move(event(1,2));b.onclose({code:4001});assert.equal(b.readyState,2);s.tick(1000);
  assert.deepEqual(a.sent.filter(m=>m.t==='m').map(m=>m.k),[1]);assert.deepEqual(s.fresh(),[]);
  a.say({t:'meet',i:there});assert.equal(s.sockets.length,2,'not one line after the other');a.chat(8000,list);a.say({t:'meet',i:there});assert.equal(s.sockets.length,3);
  const c=s.last();c.open();a.say({t:'out'});c.say({t:'in',y:1,h:1,s:1});s.tick(500);assert.equal(a.readyState,2);assert.deepEqual(s.fresh('in'),[['in',{y:1,h:1,s:1,again:true}]]);
  // And it lasts its own four minutes from now on.
  c.chat(238000,list);assert.equal(s.sockets.length,3);link.close()
});
test('Nobody of ours is where the new line leads: a few tries, then any server will do before the host cuts',t=>{
  const {s,a,b,list}=settled(t);let n=2;b.open();b.onclose({code:4001});
  for(let i=0;i<30;i++){a.chat(1000,list);if(s.sockets.length>n){n++;const c=s.last();c.open();if(c.sent[0].t==='hi')break;assert.equal(c.sent[0].i,'0'.repeat(16));c.onclose({code:4001})}}
  assert.equal(s.last().sent[0].t,'hi');assert(n>=6&&n<=7,'tries '+n);assert.deepEqual(s.fresh('state'),[]);s.last().say({t:'in',y:1,h:1,s:1});s.tick(500);assert.equal(a.readyState,2)
});
test('A refused line has not touched my place: an «out» right after it is another tab',t=>{
  const s=stage(t),link=s.start(),a=s.greet();link.sit(1,1,1);a.say({t:'in',y:1,h:1,s:1});a.say({t:'meet',i:there});const b=s.last();b.open();b.onclose({code:4001});s.fresh();
  a.say({t:'out'});assert.deepEqual(s.fresh(),[['out']]);link.close();
  // The same when the server of the new line does not know me.
  t.mock.timers.reset();t.mock.restoreAll();const q=settled(t);q.b.open();q.b.say({t:'yards',y:empty()});q.s.fresh();q.a.say({t:'out'});assert.deepEqual(q.s.fresh(),[['out']]);q.link.close()
});

// ---- The shared base has used up its commands
test('The common yard rests: he is told so, and it is asked again after a quarter of an hour, not every six seconds',t=>{
  const s=stage(t),link=s.start(),a=s.greet();link.sit(1,1,1);a.say({t:'in',y:1,h:1,s:1});s.fresh();
  a.say({t:'off',why:'rest'});assert.deepEqual(s.fresh(),[['out'],['state','off','rest']]);assert.equal(link.why(),'rest');assert.equal(link.state(),'off');
  link.wake();s.fire('online');s.fire('pageshow');link.sit(1,1,0);s.tick(10);assert.deepEqual(s.fresh(),[['no',{y:1,h:1}]]);
  s.tick(14*60000);assert.equal(s.sockets.length,1,'the server is not asked');s.tick(61000);assert.equal(s.sockets.length,2);
  s.last().open();s.last().say({t:'off',why:'rest'});assert.deepEqual(s.fresh(),[],'it still rests, and the lobby does not blink');s.tick(15*60000+1000);assert.equal(s.sockets.length,3);
  s.greet();assert.deepEqual(s.fresh('state'),[['state','open']]);assert.equal(link.why(),'');link.close();
  const other=s.start();s.last().open();s.last().say({t:'off',why:'rest'});other.close();s.tick(3600000);assert.equal(s.sockets.length,4,'a closed link stays closed')
});

// ---- What the third readers have found where the line and the thrifty network meet
const called=(t,o)=>{
  const s=stage(t),link=s.start(),a=s.greet(full());link.wait(1);a.say({t:'line',y:1,n:1});a.say({t:'yards',y:full([[1,'Соня',2]],['Мама','Тома','Соня','Аня']),...(o?{o}:{})});s.fresh();return {s,link,a}
};
test('A tap in the last moment of the call: he sits, and his number is the one under which the server has seated him',t=>{
  const {s,link,a}=called(t),list=full(undefined,['Мама','Тома','Соня','Аня']);
  link.sit(1,2,0);a.say({t:'line',y:1,n:0});assert.deepEqual(s.fresh('line'),[['line',null,'missed']]);a.say({t:'in',y:1,h:2,s:0});assert.deepEqual(link.place(),{y:1,h:2,s:0});
  a.chat(238000,list);for(let i=0;i<6&&s.last()===a;i++)a.chat(1000,list);const b=s.last();assert.notEqual(b,a);b.open();assert.equal(b.sent.at(-1).peer,peer,'the next line does not find his place');
  b.say({t:'in',y:1,h:2,s:0});assert.deepEqual(s.fresh('out'),[]);link.close();
  // The line breaks before the answer: it is asked for under the same number.
  t.mock.timers.reset();t.mock.restoreAll();const q=called(t);q.link.sit(1,2,0);q.a.say({t:'line',y:1,n:0});q.a.onclose();q.s.tick(400);const c=q.s.last();c.open();assert.equal(c.sent[0].peer,peer);
  c.say({t:'in',y:1,h:2,s:0});assert.deepEqual(q.link.place(),{y:1,h:2,s:0});assert(!c.sent.some(m=>m.t==='up'));q.link.close();
  // Refused: then he is a guest like every other, and he asks over a line of his own.
  t.mock.timers.reset();t.mock.restoreAll();const z=called(t);z.link.sit(1,2,0);z.a.say({t:'line',y:1,n:0});z.a.say({t:'no',y:1,h:2});z.link.wait(1);assert.equal(z.a.readyState,2);
  z.s.last().open();assert.notEqual(z.s.last().sent[0].peer,peer);z.link.close()
});
test('Called, he taps, and the answer is stuck for ten seconds: the hero he has got stays his',t=>{
  const {s,link,a}=called(t),kept=full([[1,'Соня',2]],['Мама','Тома','Соня','Аня']);
  link.sit(1,2,0);a.chat(9000,kept);s.tick(1000);assert.deepEqual(s.fresh('no'),[['no',{y:1,h:2}]]);s.tick(400);
  const b=s.last();assert.notEqual(b,a);b.open();b.say({t:'in',y:1,h:2,s:0});b.say({t:'yards',y:full()});s.tick(1000);
  assert.deepEqual(s.fresh('in').length,1);assert.deepEqual(link.place(),{y:1,h:2,s:0});assert.equal(link.line(),null);assert.deepEqual(b.sent.map(m=>m.t),['hi'],'he gives it back and waits again');link.close();
  // After the «no» he has thought better of it, or it is another place that comes back.
  for(const [then,h,word] of [[l=>l.up(),2,'up'],[l=>{l.up();l.wait(1)},2,'wait'],[()=>{},3,'wait']]){
    t.mock.timers.reset();t.mock.restoreAll();const q=called(t);q.link.sit(1,2,0);q.a.chat(9000,kept);q.s.tick(1000);then(q.link);q.s.tick(400);const c=q.s.last();c.open();c.say({t:'in',y:1,h,s:0});c.say({t:'yards',y:full()});q.s.tick(500);
    assert.equal(q.link.place(),null);assert.deepEqual(c.sent.slice(1).map(m=>m.t),[word]);q.link.close()
  }
});
test('Only my own Wi-Fi was away: a line of the others has outlived the gap, so nobody is on his way, and I ask at once',t=>{
  const half=empty();half[0].h=['Мама',null,null,null];
  // Only new lines, a server of before that does not name them, nonsense: they may be on their way, as before.
  for(const [o,ms] of [[['a1','b2'],350],[['a1','c3'],7500],[undefined,7500],['b2',7500]]){
    t.mock.timers.reset();t.mock.restoreAll();const {s,link,a}=called(t,['b2','d4']);a.onclose();s.tick(400);
    const b=s.last(),list={t:'yards',y:half,...(o?{o}:{})};b.open();b.say(list);for(let i=10;i<ms;i+=10){s.tick(10);if(i%1000===0)b.say(list)}
    assert.equal(b.sent.length,1,'too early: '+o);s.tick(20);assert.deepEqual(b.sent.slice(1),[{t:'wait',y:1}],'too late: '+o);link.close()
  }
});
test('He has given up his hero to wait elsewhere, and the line breaks three times: he is not put back',t=>{
  const s=stage(t),link=s.start(),old={t:'in',y:2,h:0,s:1};s.greet();link.sit(2,0,1);s.last().say(old);s.fresh();link.wait(1);
  for(let i=0;i<3;i++){assert.equal(s.last().sent.at(-1).t,'wait');s.last().onclose();s.tick(1600);if(i<2){s.last().open();s.last().say(old);s.tick(400)}}
  assert.deepEqual(s.fresh('line'),[['line',null,'lost']]);const last=s.last();last.open();last.say(old);assert.deepEqual(last.sent.map(m=>m.t),['hi','up']);
  assert.deepEqual(s.fresh('in'),[]);assert.equal(link.place(),null);link.close()
});
test('A doubled tab that only shows who plays never asks for the hero of the other one',t=>{
  const s=stage(t),link=s.start(),a=s.greet();a.chat(238000);for(let i=0;i<5&&s.last()===a;i++)a.chat(1000);const b=s.greet();assert.notEqual(b,a);
  assert.notEqual(b.sent[0].peer,peer,'his number may be that of somebody who plays');b.onclose();s.tick(400);assert.notEqual(s.greet().sent[0].peer,b.sent[0].peer);
  // Whoever holds something, wants something or has just left keeps his number, and so does a page that has heard nothing yet.
  s.last().chat(4000);link.sit(1,1,1);const c=s.last(),mine=c.sent[0].peer;c.onclose();s.tick(700);s.last().open();assert.equal(s.last().sent[0].peer,mine);s.last().say({t:'in',y:1,h:1,s:1});
  s.last().onclose();link.up();s.tick(700);const d=s.last();d.open();assert.equal(d.sent[0].peer,mine);d.say({t:'in',y:1,h:1,s:1});assert.equal(d.sent.at(-1).t,'up');link.close();
  t.mock.timers.reset();t.mock.restoreAll();const q=stage(t),other=q.start();q.last().open();q.last().onclose();q.tick(400);q.last().open();assert.equal(q.last().sent[0].peer,peer);other.close()
});
test('A page that was opened without network hears that the yard rests',t=>{
  const s=stage(t),link=s.start();for(let i=0;i<5;i++){s.last().onerror();s.tick(6100)}assert.deepEqual(s.fresh('state'),[['state','off']]);
  s.tick(9500);const a=s.last();a.open();a.say({t:'off',why:'rest'});assert.deepEqual(s.fresh('state'),[['state','off','rest']]);link.close()
});
test('Whoever goes in the very moment of the change says so on both lines: his place or his turn is free at once',t=>{
  for(const go of ['up','close']){
    t.mock.timers.reset();t.mock.restoreAll();const {link,a,b}=settled(t);b.open();link[go]();assert.deepEqual([a.sent.at(-1),b.sent.at(-1)],[{t:'up'},{t:'up'}],go);assert.equal(b.readyState,2);link.close()
  }
  t.mock.timers.reset();t.mock.restoreAll();const q=waiting(t);q.b.open();q.link.up();assert.deepEqual([q.a.sent.at(-1),q.b.sent.at(-1)],[{t:'up'},{t:'up'}]);q.link.close();
  // Another name, another hero: there he stays, and nothing is given back. Before the greeting there is nobody to tell.
  for(const stays of [l=>l.rename('Тая'),l=>l.sit(1,3,1)]){t.mock.timers.reset();t.mock.restoreAll();const z=settled(t);z.b.open();stays(z.link);assert.equal(z.b.sent.at(-1).t,'hi');z.link.close()}
  t.mock.timers.reset();t.mock.restoreAll();const n=settled(t);n.link.up();assert.deepEqual(n.b.sent,[]);n.link.close()
});
test('Two taps and a broken line between them: a place that nobody wants any more does not stay taken',t=>{
  const s=stage(t),link=s.start(),a=s.greet();link.sit(1,3,1);a.say({t:'in',y:1,h:3,s:1});link.sit(2,3,1);a.onclose();link.sit(1,0,1);s.fresh();
  // The server has heard the first tap, and his old place has gone to somebody who waited for it.
  const b=s.last();assert.notEqual(b,a);b.open();b.say({t:'in',y:2,h:3,s:1});b.say({t:'yards',y:full()});assert.deepEqual(b.sent.at(-1),{t:'sit',y:1,h:0,s:1});
  b.say({t:'no',y:1,h:0});assert.deepEqual(b.sent.at(-1),{t:'sit',y:1,h:3,s:1});b.say({t:'no',y:1,h:3});
  assert.deepEqual(s.fresh('out'),[['out']]);assert.deepEqual(b.sent.at(-1),{t:'up'},'he sits in yard 2, and nobody knows it');link.close()
});

// ---- What an outside reader has found: words that belong to a wish, a yard or a page of before
test('He does not want to wait any more, and his turn comes back while he asks for a hero elsewhere: a «no» does not leave him in the line',t=>{
  const s=stage(t),link=s.start(),list=full([[2,'Соня',-1]]),a=s.greet(list);link.wait(1);a.say({t:'line',y:1,n:2});a.chat(4000,list);a.onclose();link.up();link.sit(2,0,1);
  const b=s.last();assert.notEqual(b,a);b.open();b.say({t:'line',y:1,n:2});b.say({t:'yards',y:list});assert.deepEqual(b.sent.slice(1),[{t:'sit',y:2,h:0,s:1}],'an «up» now would free the hero, too');
  b.say({t:'no',y:2,h:0});assert.deepEqual(b.sent.at(-1),{t:'up'},'he stands in a line that nobody knows of, and is called there');assert.equal(link.line(),null);assert.equal(link.place(),null);
  // He gets the hero: that alone has freed his turn.
  link.wait(1);b.say({t:'line',y:1,n:1});b.chat(4000,list);b.onclose();link.up();link.sit(2,0,1);s.tick(700);const c=s.last();c.open();c.say({t:'line',y:1,n:1});c.say({t:'in',y:2,h:0,s:1});c.say({t:'yards',y:list});
  assert.deepEqual(link.place(),{y:2,h:0,s:1});assert(!c.sent.some(m=>m.t==='up'));
  // The hero that is kept for him there is another matter: then his turn is his until the answer comes.
  link.wait(1);c.say({t:'line',y:1,n:3});c.chat(4000,list);c.onclose();link.sit(1,2,0);s.tick(700);const d=s.last();d.open();d.say({t:'line',y:1,n:3});d.say({t:'no',y:1,h:2});
  assert(!d.sent.some(m=>m.t==='up'));assert.deepEqual(link.line(),{y:1,n:3});link.close()
});
test('An answer to a wish of before says nothing about the last one, although it is the same yard',t=>{
  const s=stage(t),link=s.start(),a=s.greet(full()),words=()=>a.sent.slice(1).map(m=>m.t+(m.y||''));
  // There was no room in the first line, and a moment later there is.
  link.wait(1);link.wait(2);link.wait(1);assert.deepEqual(words(),['wait1','wait2','wait1']);
  a.say({t:'line',y:1,n:0});assert.deepEqual(s.fresh('line'),[]);a.say({t:'line',y:2,n:4});assert.deepEqual(link.line(),{y:1,n:0});
  a.say({t:'line',y:1,n:7});assert.deepEqual(link.line(),{y:1,n:7});assert.deepEqual(words(),['wait1','wait2','wait1'],'he gives his turn back');assert.deepEqual(s.fresh('line'),[['line',{y:1,n:7}]]);
  // From now on nothing is open: the word means what it says.
  a.say({t:'line',y:1,n:0});assert.deepEqual(s.fresh('line'),[['line',null,'missed']]);
  // The other way round: he is told of a turn that he has given up already, and the last wish finds no room.
  link.wait(1);const b=s.last();b.open();b.say({t:'yards',y:full()});s.tick(400);link.up();link.wait(1);b.say({t:'line',y:1,n:3});assert.deepEqual(link.line(),{y:1,n:0},'that turn is gone');
  b.say({t:'line',y:1,n:0});assert.deepEqual(s.fresh('line'),[['line',null,'full']]);
  // A line that breaks takes its open questions along.
  link.wait(1);link.wait(2);link.wait(1);b.onclose();s.tick(700);const c=s.last();c.open();c.say({t:'line',y:1,n:5});assert.deepEqual(link.line(),{y:1,n:5});link.close()
});
test('What the old line still tells is not for another yard',t=>{
  const {s,link,a,b}=settled(t),seen=()=>s.fresh().filter(n=>n[0]==='move'||n[0]==='say').length;b.open();b.say({t:'in',y:1,h:1,s:1});s.fresh();
  a.say({t:'m',h:2,d:event(1,5)});a.say({t:'say',h:2,n:3});assert.equal(seen(),2);
  s.tick(100);link.sit(2,1,1);b.say({t:'in',y:2,h:1,s:1});s.fresh();a.say({t:'m',h:2,d:event(2,5)});a.say({t:'say',h:3,n:3});a.say({t:'say',w:1,n:3});
  assert.equal(seen(),0,'a friend of the old yard does it in the new one');b.say({t:'m',h:2,d:event(2,5)});assert.equal(seen(),1);link.close()
});
test('Somebody sets the clock of the tablet back: a dead line is noticed all the same, and a good one is left alone',t=>{
  const s=stage(t),link=s.start(),a=s.greet(),list=empty(),real=Date.now;list[0].h[1]='Соня';let back=0;t.mock.method(Date,'now',()=>real()-back);
  link.sit(1,1,1);a.say({t:'in',y:1,h:1,s:1});a.chat(4000,list);s.fresh();back=3600000;a.chat(30000,list);assert.equal(s.sockets.length,1);assert.deepEqual(s.fresh('state'),[]);
  // It changes over in time, before the host cuts it.
  a.chat(208000,list);for(let i=0;i<8&&s.last()===a;i++)a.chat(1000,list);const b=s.last();assert.notEqual(b,a,'the host cuts the line, and the next one leads anywhere');b.open();b.say({t:'in',y:1,h:1,s:1});b.chat(4000,list);
  back+=3600000;s.tick(14500);assert.equal(b.readyState,2,'nobody notices that it is dead');s.tick(400);const c=s.last();assert.notEqual(c,b);c.open();c.say({t:'in',y:1,h:1,s:1});
  // And so it is when the page wakes up.
  back+=3600000;link.wake();s.tick(14500);assert.equal(c.readyState,2);link.close()
});
test('A doubled tab takes a number of its own before it says hello, a page that was loaded anew keeps its number',t=>{
  const page=(...answers)=>{
    t.mock.timers.reset();t.mock.restoreAll();const s=stage(t),wrote=[],local=new Map(),old=Object.getOwnPropertyDescriptor(globalThis,'localStorage');sessionStorage.setItem('lili.yard.peer',peer);
    Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{setItem(k,v){wrote.push(JSON.parse(v));local.set(k,v)},removeItem(k){local.delete(k)}}});t.after(()=>old?Object.defineProperty(globalThis,'localStorage',old):delete globalThis.localStorage);
    // What another tab writes. The browser does not tell it to the tab that has written it.
    const hears=(m,key='lili.yard.twin')=>window.dispatchEvent(Object.assign(new Event('storage'),{key,newValue:m===null?null:typeof m==='string'?m:JSON.stringify(m)}));
    askTwins();assert.equal(local.size,0,'something stays in the storage');return {s,wrote,hears,number:()=>sessionStorage.getItem('lili.yard.peer')}
  };
  // Nobody answers: it is the same guest, at once.
  let q=page(),link=q.s.start({peer:''});assert.equal(q.wrote.length,1);assert.equal(q.wrote[0].peer,peer);q.s.last().open();link.rename('Тая');q.s.tick(200);assert.deepEqual(q.s.last().sent,[{t:'hi',home,peer,name:'Тая'}],'the server hangs up on whoever does not say hello first');
  // From now on this number is his, whoever says what. And he says so to every copy, but not to a stranger.
  q.hears({peer,to:q.wrote[0].from});assert.equal(q.number(),peer);q.hears({peer:'c'.repeat(32),from:'x'});for(const m of [null,'x{','null','7',{},{from:'x'}])q.hears(m);q.hears({peer,from:'x'},'lili.family.name');assert.equal(q.wrote.length,1);
  q.hears({peer,from:'copy'});assert.deepEqual(q.wrote.slice(1),[{peer,to:'copy'}]);link.close();
  // A browser that tells a page what the page itself has written: he is no copy of himself, or every reload would cost him his hero.
  q=page();q.hears(q.wrote[0]);assert.equal(q.wrote.length,1,'he answers himself');q.hears({peer,from:'copy'});assert.equal(q.wrote.length,2);link=q.s.start({peer:''});q.s.last().open();q.s.tick(200);assert.equal(q.s.last().sent[0].peer,peer);link.close();
  // Somebody has it already. The answer comes before there is a line, or right after the line is open: the page was busy.
  for(const late of [false,true]){
    q=page();const yes={peer,to:q.wrote[0].from};q.hears({peer,to:'another copy'});assert.equal(q.number(),peer);if(!late)q.hears(yes);link=q.s.start({peer:''});q.s.last().open();if(late){q.s.tick(50);q.hears(yes)}q.s.tick(200);const mine=q.s.last().sent[0].peer;
    assert.notEqual(mine,peer,'it takes the hero of the first tab');assert.equal(q.number(),mine);q.s.last().say({t:'yards',y:empty()});link.sit(1,1,1);q.s.last().say({t:'in',y:1,h:1,s:1});q.s.last().onclose();q.s.tick(400);q.s.last().open();assert.equal(q.s.last().sent[0].peer,mine);link.close()
  }
});

// ---- The page and the server together: whoever drums on the buttons gets a «no» to what he does not want any more
test('One hero after the other, quicker than the server likes: that the ones between them are taken is no news, and only the last answer is told',t=>{
  const s=stage(t),link=s.start(),a=s.greet(),drums=(...h)=>h.forEach(h=>link.sit(1,h,1));link.sit(1,0,1);a.say({t:'in',y:1,h:0,s:1});s.fresh();
  // He is alone there. The «no» stands for a tap that was pointless by then.
  drums(1,2,3,1);for(const h of [1,2,3])a.say({t:'no',y:1,h});assert.deepEqual(s.fresh('no'),[],'«already taken», and nobody else is there');a.say({t:'in',y:1,h:1,s:1});assert.deepEqual(s.fresh('in'),[['in',{y:1,h:1,s:1,again:false}]]);
  // The last one is taken indeed. Or it gets no answer at all.
  drums(2,3);a.say({t:'no',y:1,h:2});a.say({t:'no',y:1,h:3});assert.deepEqual(s.fresh('no'),[['no',{y:1,h:3}]]);assert.deepEqual(link.place(),{y:1,h:1,s:1});
  drums(2,3);a.say({t:'no',y:1,h:2});for(let i=0;i<10;i++){s.tick(1000);if(a.onmessage)a.say({t:'yards',y:empty()})}assert.deepEqual(s.fresh('no'),[['no',{y:1,h:3}]]);link.close()
});
test('An «up» that gives back a turn, or follows a «no», never comes behind a tap that is still on its way',t=>{
  // More than six words in a second wait in the queue.
  const ups=q=>{q.s.tick(1100);return q.a.sent.filter(m=>m.t==='up').length},drums=(...taps)=>{const s=stage(t),link=s.start(),a=s.greet(full());link.wait(1);for(const [y,h] of taps)y?link.sit(y,h,1):link.up();s.fresh();return {s,link,a,end(){link.close();t.mock.timers.reset();t.mock.restoreAll()}}};
  // He has waited, has gone, and taps on two heroes before the first answer is here.
  let q=drums([0],[2,0],[3,1]);q.a.say({t:'line',y:1,n:2});q.a.say({t:'no',y:2,h:0});assert.equal(ups(q),1,'it takes the hero of the second tap away');q.a.say({t:'in',y:3,h:1,s:1});assert.deepEqual(q.link.place(),{y:3,h:1,s:1});assert.equal(ups(q),1);q.end();
  // The second one is a «no» as well: now he is nowhere, and says so.
  q=drums([0],[2,0],[3,1]);q.a.say({t:'line',y:1,n:2});q.a.say({t:'no',y:2,h:0});q.a.say({t:'no',y:3,h:1});assert.equal(ups(q),2);assert.equal(q.link.place(),null);q.end();
  // Twice the same hero, and another one between them: the first «no» is not the answer to the last tap.
  q=drums([0],[2,0],[3,1],[2,0]);q.a.say({t:'line',y:1,n:2});q.a.say({t:'no',y:2,h:0});q.a.say({t:'no',y:3,h:1});assert.equal(ups(q),1);q.a.say({t:'in',y:2,h:0,s:1});assert.deepEqual(q.link.place(),{y:2,h:0,s:1});q.end();
  // There was no room in the line, and he has tapped on a hero elsewhere meanwhile. A «no» to that as well: what the server has kept is free.
  for(const yes of [true,false]){
    q=drums([2,0]);q.a.say({t:'line',y:1,n:0});assert.deepEqual(q.s.fresh('line'),[['line',null,'full']]);assert.equal(ups(q),0,'he plays, and the server has set him free');
    q.a.say({t:yes?'in':'no',y:2,h:0,...(yes?{s:1}:{})});assert.equal(ups(q),yes?0:1);assert.deepEqual(q.link.place(),yes?{y:2,h:0,s:1}:null);q.end()
  }
});

// ---- The third reader: a question that is still open
test('One hero, another one and the first again: the first «yes» is not the answer to the last tap',t=>{
  const s=stage(t),link=s.start(),a=s.greet(),drums=(...h)=>h.forEach(h=>link.sit(1,h,1)),last=()=>s.last().sent.at(-1);
  // The line breaks before the last one is answered: the new line still asks for him.
  drums(1,2,1);a.say({t:'in',y:1,h:1,s:1});a.say({t:'in',y:1,h:2,s:1});a.onclose();s.tick(400);const b=s.last();assert.notEqual(b,a);b.open();b.say({t:'in',y:1,h:2,s:1});
  assert.deepEqual(last(),{t:'sit',y:1,h:1,s:1},'he stays a hero of whom he does not want to know any more');b.say({t:'in',y:1,h:1,s:1});assert.deepEqual(link.place(),{y:1,h:1,s:1});
  // The one between them is taken: no news, while the last tap has no answer. After it everything is as ever.
  s.tick(1100);s.fresh();drums(0,2,0);b.say({t:'in',y:1,h:0,s:1});b.say({t:'no',y:1,h:2});assert.deepEqual(s.fresh('no'),[],'«already taken», and he has the hero he wants');b.say({t:'in',y:1,h:0,s:1});
  s.tick(1100);drums(3);b.say({t:'no',y:1,h:3});assert.deepEqual(s.fresh('no'),[['no',{y:1,h:3}]]);b.chat(12000);assert.equal(s.last(),b,'it waits for an answer that was there');assert.deepEqual(link.place(),{y:1,h:0,s:1});link.close()
});
test('A «no» does not bring the hero of before back while he asks for another one',t=>{
  for(const yes of [true,false]){
    const s=stage(t),link=s.start(),a=s.greet();link.sit(1,3,1);a.say({t:'in',y:1,h:3,s:1});a.chat(4000);a.onclose();s.tick(400);const b=s.greet(),asked=()=>b.sent.filter(m=>m.t==='sit').map(m=>m.h);
    link.sit(1,0,1);link.sit(1,1,1);b.say({t:'no',y:1,h:0});assert.deepEqual(asked(),[0,1],'the hero of before comes behind the last tap');
    b.say({t:yes?'in':'no',y:1,h:1,...(yes?{s:1}:{})});assert.deepEqual(asked(),yes?[0,1]:[0,1,3]);if(!yes)b.say({t:'in',y:1,h:3,s:1});assert.deepEqual(link.place(),{y:1,h:yes?1:3,s:1});link.close();t.mock.timers.reset();t.mock.restoreAll()
  }
});
test('His turn has run out by itself: that is no answer to a new wish for the same yard',t=>{
  const s=stage(t),link=s.start(),a=s.greet(full()),ups=()=>{s.tick(1100);return a.sent.filter(m=>m.t==='up').length};
  link.wait(1);a.say({t:'line',y:1,n:1});s.fresh();link.up();link.wait(1);a.say({t:'line',y:1,n:0,o:1});assert.deepEqual(s.fresh(),[]);assert.equal(ups(),1,'he gives the new turn back');
  a.say({t:'line',y:1,n:2});assert.deepEqual(link.line(),{y:1,n:2});
  // To another yard and back again.
  link.wait(2);link.wait(1);s.fresh();a.say({t:'line',y:1,n:0,o:1});a.say({t:'line',y:2,n:0});assert.deepEqual(s.fresh(),[]);a.say({t:'line',y:1,n:3});assert.deepEqual(s.fresh('line'),[['line',{y:1,n:3}]]);assert.equal(ups(),1);
  // He is already somewhere else, or nowhere: nothing to be said. And a «no room» after it still counts.
  link.up();s.fresh();a.say({t:'line',y:1,n:0,o:1});assert.deepEqual(s.fresh(),[]);link.wait(1);a.say({t:'line',y:1,n:0,o:1});a.say({t:'line',y:1,n:0});assert.deepEqual(s.fresh('line'),[['line',null,'full']]);
  // Nothing is open: called and not come.
  s.tick(1100);link.wait(1);a.say({t:'line',y:1,n:1});s.fresh();a.say({t:'line',y:1,n:0,o:1});assert.deepEqual(s.fresh('line'),[['line',null,'missed']]);link.close()
});
test('What came back and is not wanted any more is given back, although he has tapped on a second hero since',t=>{
  for(const turn of [true,false])for(const yes of [true,false]){
    const s=stage(t),link=s.start(),list=full([[2,'Соня',-1]]),old=turn?{t:'line',y:1,n:2}:{t:'in',y:1,h:3,s:1},a=s.greet(list);if(turn)link.wait(1);else link.sit(1,3,1);a.say(old);a.chat(4000,list);a.onclose();link.up();link.sit(2,0,1);s.tick(400);
    const b=s.last(),ups=()=>b.sent.filter(m=>m.t==='up').length;assert.notEqual(b,a);b.open();b.say(old);b.say({t:'yards',y:list});link.sit(3,1,1);b.say({t:'no',y:2,h:0});assert.equal(ups(),0,'it takes the hero of the second tap away');
    b.say({t:yes?'in':'no',y:3,h:1,...(yes?{s:1}:{})});assert.equal(ups(),yes?0:1,turn?'he stands in a line that nobody knows of':'he sits there, and nobody knows it');assert.deepEqual(link.place(),yes?{y:3,h:1,s:1}:null);link.close();t.mock.timers.reset();t.mock.restoreAll()
  }
});
// A tap was still open when the line broke, so its hero comes twice: with the greeting, and as the answer. Between the two he goes to wait and taps on somebody else.
test('What comes back late sends no «up» behind the tap that he has made since',t=>{
  for(const yes of [true,false]){
    const s=stage(t),link=s.start(),a=s.greet(full()),old={t:'in',y:1,h:1,s:1};link.sit(1,1,1);a.onclose();s.tick(400);const b=s.last(),ups=()=>{s.tick(1100);return b.sent.filter(m=>m.t==='up').length};assert.notEqual(b,a);
    b.open();b.say(old);link.wait(1);link.sit(2,3,1);b.say(old);b.say({t:'line',y:1,n:2});assert.equal(ups(),0,'it takes the new hero away, and the page knows nothing of it');
    b.say({t:yes?'in':'no',y:2,h:3,...(yes?{s:1}:{})});assert.equal(ups(),0,'and here his turn, which he still has');
    assert.deepEqual([link.place(),link.line()],yes?[{y:2,h:3,s:1},null]:[null,{y:1,n:2}]);link.close();t.mock.timers.reset();t.mock.restoreAll()
  }
});
