// The look of «Кто играет?» at the games for two, src/peep.js: node tests/peep.mjs
// What it says, that it takes no place, and above all that it ends: every look costs the shared base.
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {makePeep,whoIsThere} from '../src/peep.js';

test('One look at who is there, and it ends by itself',t=>{
  const said=(cat,dog)=>whoIsThere({cat,dog});
  assert.deepEqual([whoIsThere(null),said('gone','here'),said('away','here'),said('menu','here'),said('ready','here'),said('gone','ready'),said('menu','ready'),said('play','play')],
    ['','','','near','cat','dog','dog','both']);

  t.mock.timers.enable({apis:['Date','setTimeout'],now:1e6});
  const tick=ms=>{for(let n=0;n<ms;n+=20)t.mock.timers.tick(Math.min(20,ms-n))};
  const lines=[],shown=[];
  class Socket{
    readyState=0;bufferedAmount=0;sent=[];
    constructor(){lines.push(this)}
    open(){this.readyState=1;this.onopen();return this}
    send(body){this.sent.push(JSON.parse(body))}
    say(cat,dog='here'){this.onmessage({data:JSON.stringify({t:'hall',cat,dog,mine:0,mode:'race'})})}
    close(){this.readyState=2}
  }
  const win=new EventTarget(),doc=new EventTarget();
  for(const [key,value] of Object.entries({WebSocket:Socket,window:win,document:doc,navigator:{onLine:true},location:new URL('https://game.test/')})){
    const old=Object.getOwnPropertyDescriptor(globalThis,key);
    Object.defineProperty(globalThis,key,{value,configurable:true});
    t.after(()=>old?Object.defineProperty(globalThis,key,old):delete globalThis[key])
  }
  const touch=(name='touchstart')=>win.dispatchEvent(new Event(name)),now=()=>lines[lines.length-1];
  const hide=on=>{doc.hidden=on;doc.dispatchEvent(new Event('visibilitychange'))};
  const running=()=>lines.filter(q=>q.readyState<2).length,last=()=>shown[shown.length-1];
  // A server that answers as the real one, every three seconds.
  const listen=(ms,cat,dog)=>{for(let n=0;n<ms;n+=3000){if(now().readyState===1)now().say(cat,dog);tick(3000)}};
  let room='a'.repeat(32),left=0,peer='';
  const peep=makePeep({room:()=>room,mine:()=>({peer,left}),show:who=>shown.push(who)});

  touch();assert.equal(lines.length,0,'the window is not open, and it looks in');
  room='';peep.open();touch();assert.equal(lines.length,0,'without a room of the family there is nothing to look at');peep.close();
  room='a'.repeat(32);peep.open();peep.open();assert.equal(lines.length,1);
  now().open().say('gone');
  // As Lili he can choose no game, and with visible 0 nobody sees him.
  assert.deepEqual(now().sent.map(({peer,...m})=>m),[{t:'hall',room,role:'dog',mode:'race',visible:0}]);
  assert.match(now().sent[0].peer,/^[a-f0-9]{32}$/);
  assert.deepEqual(shown,[],'nobody is there, and something is shown');
  now().say('ready');now().say('ready');now().say('play','play');now().say('gone','ready');now().say('gone');
  assert.deepEqual(shown,['cat','both','dog',''],'a word only when something is different');

  // My own window for two is closed, and the server does not know it yet.
  left=Date.now()-100;now().say('menu');assert.equal(last(),'');tick(3000);now().say('menu');assert.equal(last(),'near');

  // The host cuts the line, and a moment later there is another one: the child sees nothing of it.
  now().say('ready');shown.length=0;now().onclose();tick(700);assert.equal(running(),1);now().open().say('ready');tick(2800);assert.deepEqual(shown,[]);
  // The Wi-Fi is away: nobody promises any more that somebody waits.
  now().say('ready');win.dispatchEvent(new Event('offline'));tick(2400);assert.deepEqual(shown,[]);tick(400);assert.deepEqual(shown,['']);
  win.dispatchEvent(new Event('online'));now().open().say('ready');assert.equal(last(),'cat');

  // Nobody touches the page for three minutes. Then it asks no more, for hours, and what it has said is taken back.
  touch();listen(177000,'ready');assert.equal(running(),1);assert.equal(last(),'cat');
  tick(3100);assert.equal(running(),0,'it still asks');assert.equal(last(),'');
  const before=lines.length;tick(3600000);win.dispatchEvent(new Event('online'));win.dispatchEvent(new Event('pageshow'));tick(5000);assert.equal(lines.length,before,'it asks again, and nobody is there to see it');
  touch('mousedown');assert.equal(running(),1,'a finger, and it does not look');now().open().say('ready');assert.equal(last(),'cat');
  // Whoever goes on touching it goes on seeing it.
  for(let i=0;i<4;i++){listen(150000,'ready');touch('keydown')}
  assert.equal(running(),1);

  // Hidden pages ask nothing. Back again somebody looks at it, after three minutes too.
  hide(true);assert.equal(running(),0);assert.equal(last(),'');touch();tick(400000);assert.equal(running(),0);
  hide(false);assert.equal(running(),1);now().open().say('gone','ready');assert.equal(last(),'dog');

  // The number of my own last place goes along: the server does not take that for somebody who waits.
  peep.close();assert.equal(running(),0);assert.equal(last(),'');
  peer='c'.repeat(32);touch();hide(true);hide(false);tick(9000);assert.equal(running(),0,'the window is closed, and it looks in');
  peep.open();now().open();assert.equal(now().sent[0].peer,peer);peep.close();
  assert(lines.every(q=>q.sent.length<=1&&q.sent.every(m=>m.t==='hall'&&m.visible===0&&m.role==='dog')));
});
