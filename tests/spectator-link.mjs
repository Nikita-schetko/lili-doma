// Synthetic sockets and clocks only. No browser or real room required.
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {spectate} from '../src/spectator-link.js';

test('Read-only viewer follows both players, recovers Wi-Fi and sleeps offscreen',t=>{
  t.mock.timers.enable({apis:['Date','setTimeout'],now:100000});
  const tick=ms=>{for(let n=0;n<ms;n+=50)t.mock.timers.tick(Math.min(50,ms-n))};
  const sockets=[],statuses=[],moves=[];
  class Socket{
    readyState=0;sent=[];
    constructor(address){sockets.push(this);this.address=address}
    open(){this.readyState=1;this.onopen()}
    send(data){this.sent.push(JSON.parse(data))}
    message(body){this.onmessage({data:JSON.stringify(body)})}
    close(){this.readyState=2} // iOS may leave a dead connection in CLOSING
  }
  const win=new EventTarget(),doc=new EventTarget();
  const env={WebSocket:Socket,window:win,document:doc,navigator:{onLine:true},
    location:new URL('https://game.test:8001/?mode=walk#private')};
  for(const [key,value] of Object.entries(env)){
    const old=Object.getOwnPropertyDescriptor(globalThis,key);
    Object.defineProperty(globalThis,key,{value,configurable:true});
    t.after(()=>old?Object.defineProperty(globalThis,key,old):delete globalThis[key])
  }
  const fire=name=>win.dispatchEvent(new Event(name));
  const hidden=value=>{doc.hidden=value;doc.dispatchEvent(new Event('visibilitychange'))};
  const room='a'.repeat(32),watch={t:'spectate',room},status={t:'watching',dog:1,cat:1};
  const move={t:'move',x:0,y:.018,z:-3.55,h:1,s:.8,a:0,p:0,b:0,v:1,r:42,n:0,ms:36000};
  const frame={t:'frame',role:'dog',move};
  const link=spectate(room,s=>statuses.push(s),(role,m)=>moves.push([role,m]));
  const a=sockets[0],lateOpen=a.onopen,lateClose=a.onclose,lateFrame=a.onmessage;
  assert.equal(a.address,'wss://game.test:8001/api/duo');
  a.open();assert.deepEqual(a.sent,[watch]);
  for(const invalid of [{t:'paired'},{...status,dog:true},{...frame,role:'guest'},
    {...frame,move:{t:'move'}},{...frame,move:{...move,x:null}},move,null])a.message(invalid);
  assert.deepEqual(statuses,[]);assert.deepEqual(moves,[]);
  a.message(status);a.message(frame);
  const cat={...move,x:1.35,j:160,g:0,d:0,u:0,i:0,k:0,foam:[2,830,1]};
  a.message({...frame,role:'cat',move:cat});
  assert.deepEqual(moves,[['dog',move],['cat',cat]]);
  for(let i=0;i<4;i++){tick(5000);a.message({...status,cat:0,dog:0})}
  assert.equal(statuses.length,5);assert.equal(sockets.length,1);
  assert.deepEqual(a.sent,[watch]);
  tick(14500);assert.equal(a.readyState,2);assert.equal(statuses.at(-1),null);
  const b=sockets.at(-1);b.open();b.message(status);
  lateOpen();lateClose();lateFrame({data:JSON.stringify(frame)});
  assert.deepEqual(statuses.at(-1),status);assert.equal(moves.length,2);
  fire('offline');tick(20000);assert.equal(sockets.at(-1),b);assert.equal(b.readyState,2);
  fire('online');const c=sockets.at(-1);c.open();c.message(status);
  hidden(true);assert.equal(c.readyState,2);fire('online');tick(30000);
  assert.equal(sockets.at(-1),c);
  hidden(false);const d=sockets.at(-1);d.open();d.message(status);
  fire('pagehide');tick(10000);assert.equal(d.readyState,2);assert.equal(sockets.at(-1),d);
  fire('pageshow');const e=sockets.at(-1);
  tick(10000);assert.equal(e.readyState,2);assert.deepEqual(e.sent,[]);
  const f=sockets.at(-1);f.open();f.message(status);f.onerror();
  const count=statuses.length;
  link.disconnect();fire('online');fire('pageshow');hidden(false);tick(30000);
  assert.equal(sockets.at(-1),f);assert.equal(statuses.length,count);
  for(const s of sockets)assert.deepEqual(s.sent,s===e?[]:[watch]);

  // An initially hidden tab must wait to open. Closing one viewer doesn't
  // touch another viewer or keep any of its event handlers installed.
  hidden(true);env.location.protocol='http:';
  const viewer=()=>spectate(room,()=>{},()=>{});
  const first=viewer();assert.equal(sockets.at(-1),f);
  hidden(false);const g=sockets.at(-1);g.open();
  assert.equal(g.address,'ws://game.test:8001/api/duo');
  const second=viewer(),h=sockets.at(-1);h.open();
  first.disconnect();assert.equal(g.readyState,2);assert.equal(h.readyState,1);
  second.disconnect();assert.equal(h.readyState,2)
});
