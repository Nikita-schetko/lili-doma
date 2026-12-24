// Exercise the browser transport without a network, game build or wall-clock waits.
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {connect} from '../src/duo-link.js';

test('A sleeping or broken socket cannot stall or steal the new connection',t=>{
  t.mock.timers.enable({apis:['Date','setTimeout','setInterval'],now:100000});
  // Advance Date.now() in small steps so each interval sees its own time.
  const tick=ms=>{for(let i=0;i<ms;i+=20)t.mock.timers.tick(20)};
  const sockets=[],events=[],moves=[],room='1'.repeat(32),storage=new Map();
  class Socket {
    readyState=0;
    bufferedAmount=0;
    sent=[];
    constructor(){sockets.push(this)}
    open(){this.readyState=1;this.onopen()}
    send(data){this.sent.push(JSON.parse(data))}
    message(t){this.onmessage({data:JSON.stringify({t})})}
    close(){this.readyState=2} // deliberately never fires onclose
  }
  const win=new EventTarget(),doc=new EventTarget();
  const env={window:win,document:doc,WebSocket:Socket,location:new URL('http://localhost/'),
    sessionStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)}};
  for(const [key,value] of Object.entries(env)){
    const old=Object.getOwnPropertyDescriptor(globalThis,key);
    Object.defineProperty(globalThis,key,{value,configurable:true});
    t.after(()=>old?Object.defineProperty(globalThis,key,old):delete globalThis[key])
  }
  const start=()=>connect(room,'cat',s=>events.push(s),()=>({t:'move',ms:5000,p:+!!doc.hidden}),m=>moves.push(m));
  const fire=name=>win.dispatchEvent(new Event(name));
  const link=start(),a=sockets[0];
  a.open();
  const join=a.sent[0],lateMessage=a.onmessage,lateClose=a.onclose,lateOpen=a.onopen;
  assert.match(join.peer,/^[a-f0-9]{32}$/);
  a.message('paired');
  tick(3400);
  assert.equal(events.at(-1),'retry');
  assert.equal(a.readyState,2);
  fire('online');
  const b=sockets[1]; b.open();
  assert.deepEqual(b.sent[0],join);
  b.message('paired');
  lateClose();lateOpen();lateMessage({data:'{"t":"full"}'});lateMessage({data:'{"t":"move"}'});
  tick(600);
  assert.equal(events.at(-1),'paired');
  assert.equal(moves.length,0);
  assert.equal(sockets.length,2);
  b.message('move');assert.equal(moves.length,1);
  doc.hidden=true;doc.dispatchEvent(new Event('visibilitychange'));
  assert.equal(b.readyState,2,'Hidden pages immediately release the seat');
  assert.equal(b.sent.at(-1).p,0,'No pause from a hidden tab');
  const oldCount=sockets.length;
  fire('online');tick(14200);
  assert.equal(sockets.length,oldCount);
  tick(1800);
  doc.hidden=false;doc.dispatchEvent(new Event('visibilitychange'));
  const c=sockets[2]; c.open();assert.deepEqual(c.sent[0],join);
  c.message('paired');c.bufferedAmount=4096;
  for(let i=0;i<5;i++){c.message('move');tick(500)}
  assert.equal(events.at(-1),'retry');
  fire('pageshow');
  // Neither an unfinished handshake nor a waiting lobby has move traffic.
  tick(7600);
  assert.equal(sockets[3].readyState,2);
  tick(900);
  const d=sockets[4]; d.open();d.message('waiting');
  assert.deepEqual(d.sent,[join]);
  tick(30100);
  assert.equal(d.readyState,2);
  fire('offline');tick(500); // a new attempt is stuck on the old network
  const stuck=sockets.at(-1);
  assert.equal(stuck.readyState,0);
  fire('online');assert.equal(stuck.readyState,2);
  const e=sockets.at(-1);e.open();assert.deepEqual(e.sent,[join]);
  e.message('full');
  const count=sockets.length;
  fire('online');tick(12000);
  assert.equal(events.at(-1),'full');
  assert.equal(sockets.length,count);
  link.disconnect();
  const next=start(),f=sockets.at(-1);f.open();
  assert.deepEqual(f.sent,[join],'Same tab should reclaim its seat after reload');
  f.onerror();next.disconnect();fire('online');tick(12000);
  assert.equal(sockets.length,count+1);
  doc.hidden=true;
  const child=connect(room,'dog',s=>events.push(s),()=>null,()=>{},null,true);
  tick(5000);assert.equal(sockets.length,count+1);
  doc.hidden=false;doc.dispatchEvent(new Event('visibilitychange'));
  const g=sockets.at(-1);g.open();
  assert.equal(g.sent[0].take,1);
  g.onerror();tick(900);
  const h=sockets.at(-1);h.open();assert.equal(h.sent[0].take,undefined);
  fire('pagehide');fire('online');tick(14000);assert.equal(sockets.at(-1),h);assert.equal(h.readyState,2);
  fire('pageshow');assert.notEqual(sockets.at(-1),h);
  child.disconnect()
});
