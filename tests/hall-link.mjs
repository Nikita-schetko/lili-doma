import assert from 'node:assert/strict';
import {test} from 'node:test';
import {watchHall} from '../src/hall-link.js';

test('Hall presence, throttled choices, Wi-Fi and tab lifecycle without joining a match',t=>{
  t.mock.timers.enable({apis:['Date','setTimeout'],now:100000});
  const tick=ms=>{for(let n=0;n<ms;n+=10)t.mock.timers.tick(Math.min(10,ms-n))};
  const sockets=[],events=[],times=[];
  class Socket{
    readyState=0;bufferedAmount=0;sent=[];
    constructor(address){this.address=address;sockets.push(this)}
    open(){this.readyState=1;this.onopen()}
    send(body){this.sent.push(JSON.parse(body));times.push(Date.now())}
    message(body){this.onmessage({data:JSON.stringify(body)})}
    close(){this.readyState=2}
  }
  const win=new EventTarget(),doc=new EventTarget();
  const env={WebSocket:Socket,window:win,document:doc,navigator:{onLine:true},
    location:new URL('https://game.test/?mode=walk#private')};
  for(const [key,value] of Object.entries(env)){
    const old=Object.getOwnPropertyDescriptor(globalThis,key);
    Object.defineProperty(globalThis,key,{value,configurable:true});
    t.after(()=>old?Object.defineProperty(globalThis,key,old):delete globalThis[key])
  }
  const fire=name=>win.dispatchEvent(new Event(name));
  const hide=value=>{doc.hidden=value;doc.dispatchEvent(new Event('visibilitychange'))};
  const opts={role:'cat',room:'a'.repeat(32),peer:'b'.repeat(32),mode:'race'};
  const state={t:'hall',dog:'ready',cat:'here',mine:1,mode:'walk'};
  hide(true);
  const link=watchHall(opts,m=>events.push(m));
  fire('pageshow');fire('online');tick(30000);
  assert.equal(sockets.length,0,'initially hidden tabs never open a socket');
  hide(false);fire('pageshow');
  assert.equal(sockets.length,1,'duplicate wake events share one socket');
  const a=sockets[0],lateOpen=a.onopen,lateMessage=a.onmessage,lateClose=a.onclose;
  assert.equal(a.address,'wss://game.test/api/duo');
  a.open();
  assert.deepEqual(a.sent,[{t:'hall',...opts,visible:1}]);
  a.message({t:'paired'});a.message({...state,cat:'unknown'});
  assert.deepEqual(events,[]);
  a.message(state);assert.deepEqual(events,[state]);
  link.select('hide');tick(90);link.select('walk');tick(150);
  assert.equal(a.sent.length,1);tick(20);
  assert.deepEqual(a.sent[1],{t:'hall',...opts,mode:'walk',visible:1});
  link.select('hide');
  hide(true);
  assert.equal(a.readyState,2,'release the hall lease synchronously');
  assert.equal(a.sent.length,2,'no hidden presence packet');
  lateOpen();lateMessage({data:JSON.stringify(state)});lateClose();
  fire('offline');fire('online');fire('pageshow');tick(30000);
  assert.equal(sockets.length,1);
  assert.equal(a.sent.length,2,'pending mode edit was cancelled');
  assert.deepEqual(events,[state],'no callbacks while hidden');
  hide(false);
  const resumed=sockets.at(-1);resumed.open();
  assert.deepEqual(resumed.sent,[{t:'hall',...opts,mode:'hide',visible:1}]);
  fire('offline');assert.equal(resumed.readyState,2);
  assert.deepEqual(events,[state,null]);
  link.select('race');tick(10000);assert.equal(sockets.length,2);
  fire('online');const b=sockets.at(-1);b.open();b.message(state);
  assert.deepEqual(b.sent,[{t:'hall',...opts,visible:1}]);
  lateOpen();lateMessage({data:JSON.stringify({...state,mine:0})});lateClose();
  assert.deepEqual(events,[state,null,state]);
  tick(9500);assert.equal(b.readyState,2);assert.equal(events.at(-1),null);
  const c=sockets.at(-1),opening=c.onopen;
  hide(true);
  assert.equal(c.readyState,2,'even a half-open socket must retire');
  opening();tick(20000);
  assert.equal(c.sent.length,0);assert.equal(sockets.at(-1),c);
  hide(false);const d=sockets.at(-1);d.open();d.message(state);
  fire('pagehide');assert.equal(d.readyState,2,'pagehide works before document.hidden changes');
  fire('online');tick(10000);assert.equal(sockets.at(-1),d);
  fire('pageshow');const restored=sockets.at(-1);restored.open();restored.message(state);
  restored.onerror();hide(true);fire('pagehide');fire('pageshow');tick(20000);
  assert.equal(sockets.at(-1),restored,'suspend retry until the tab really becomes visible');
  hide(false);const e=sockets.at(-1);e.open();e.message(state);
  link.select('walk');const count=events.length;
  link.disconnect();link.select('hide');fire('online');fire('pageshow');hide(false);tick(25000);
  assert.equal(e.sent.length,1);assert.equal(sockets.at(-1),e);assert.equal(events.length,count);
  assert.ok(sockets.every(s=>s.sent.every(m=>m.t==='hall'&&m.visible===1)));
  assert.ok(times.every((n,i)=>!i||n-times[i-1]>=250));
});
