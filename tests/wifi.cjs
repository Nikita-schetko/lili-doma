// Local server only. Two independent WebKit sessions, real relay, no game hooks.
const assert = require('node:assert/strict');
const {randomBytes} = require('node:crypto');
const {setTimeout: wait} = require('node:timers/promises');
const {webkit} = require('./browser.cjs');

const base = new URL(process.env.BASE || 'http://127.0.0.1:4175/');
assert.ok(['localhost','127.0.0.1','[::1]'].includes(base.hostname) &&
  ['http:','https:'].includes(base.protocol) && !base.username && !base.password,
  'BASE must be a local game server');
const room = randomBytes(16).toString('hex');
const errors = [];

// No fault calls close(). Only the game can decide to retire a stale socket.
// During an outage, a new connection's join stays queued until Wi-Fi returns.
function installLink({role,room}) {
  const Native = window.WebSocket;
  let mode='normal',pending=null,due=0,seat;
  const log=window.wifi={joins:0,sent:0,received:0,peerPauses:0,blocked:0,lagged:0,dropped:0,inFlight:0,pauses:0};
  const cut=()=>mode==='silent'||mode==='offline';
  Object.defineProperty(navigator,'onLine',{configurable:true,get:()=>mode!=='offline'});
  log.change=next=>{
    const previous=mode;
    mode=next;
    if(next==='offline')window.dispatchEvent(new Event('offline'));
    if(previous==='offline')window.dispatchEvent(new Event('online'));
    if(!cut()&&pending){pending();pending=null}
  };
  window.WebSocket=class extends Native {
    constructor(url,...args) {
      const endpoint=new URL(url,location.href);
      if(endpoint.host!==location.host||!/^wss?:$/.test(endpoint.protocol))throw Error('Nonlocal socket');
      super(url,...args);
      this.addEventListener('message',event=>{
        if(cut()||mode==='downlink'){
          event.stopImmediatePropagation();
          log.blocked++;
          return;
        }
        const m=JSON.parse(event.data);
        if(m.t==='move'){
          log.received++;
          if(m.p)log.peerPauses++;
        }
        if(m.t==='offline'||m.t==='full')log.failure=m.t;
      },true);
    }
    send(data) {
      const m=JSON.parse(data);
      const deliver=()=>{
        if(this.readyState!==Native.OPEN)return;
        if(m.t==='join'){
          if(m.role!==role||m.room!==room)log.failure='wrong room or role';
          if(!m.peer||seat&&m.peer!==seat)log.failure='peer changed on reconnect';
          seat=m.peer;
          log.joins++;
        }
        if(m.t==='move'){
          if(log.last?.i&&(m.g!==1||m.r!==log.last.r||m.i!==log.last.i))log.failure='round or box changed';
          log.sent++;
          log.last=m;
        }
        super.send(data);
      };
      if(cut()){
        log.blocked++;
        if(m.t==='join')pending=deliver;
        return;
      }
      if(mode==='lag'&&m.t==='move'){
        // A fixed pattern and FIFO ordering make lost updates reproducible.
        const slot=log.lagged++%4;
        if(slot===3){log.dropped++;return}
        due=Math.max(due+1,performance.now()+150+50*slot);
        log.inFlight++;
        setTimeout(()=>{log.inFlight--;deliver()},due-performance.now());
        return;
      }
      deliver();
    }
  };
}

async function enter(browser,role) {
  const cat=role==='cat';
  const page=await browser.newPage({
    viewport:{width:1024,height:768},isMobile:true,hasTouch:true,serviceWorkers:'block'
  });
  page.setDefaultTimeout(18000);
  page.on('pageerror',e=>errors.push(role+' '+e.message));
  page.on('crash',()=>errors.push(role+' crashed'));
  await page.route('**/*',r=>new URL(r.request().url()).origin===base.origin
    && r.request().resourceType()!=='media'?r.continue():r.abort());
  await page.addInitScript(installLink,{role,room});
  await page.goto(new URL((cat?'#winter=':'#lili=')+room,base).href);
  await page.evaluate(()=>document.fonts.ready);
  if(cat)await page.waitForSelector('#hide-seek[aria-pressed="true"]');
  await page.tap(cat?'#host':'#join');
  return page;
}

async function run(browser) {
  const dog=await enter(browser,'dog');
  await dog.locator('#connection').filter({hasText:/Ждём Винтера/}).waitFor();
  const cat=await enter(browser,'cat');
  const pages=[cat,dog];
  const both=fn=>Promise.all(pages.map(fn));
  const mode=(page,value)=>page.evaluate(v=>wifi.change(v),value);
  const read=()=>both(p=>p.evaluate(()=>{
    const [m,s]=document.querySelector('#seconds').textContent.split(':').map(Number);
    return {...wifi,change:undefined,seconds:60*m+s};
  }));
  await dog.waitForSelector('#counting');
  await cat.tap('#power[data-kind="box"]');
  await cat.waitForSelector('#watch');
  await dog.waitForSelector('#power[data-kind="sniff"]');
  await both(p=>p.waitForFunction(()=>wifi.last?.i>0&&wifi.received>0));
  const initial=await read();
  const {r,i}=initial[0].last;

  async function advancing(before) {
    await both((p,j)=>p.waitForFunction(old=>{
      const [m,s]=document.querySelector('#seconds').textContent.split(':').map(Number);
      return document.querySelector('#race-banner').hidden&&wifi.received>old.received&&
        wifi.sent>old.sent&&60*m+s<old.seconds;
    },before[j],{timeout:8500}));
    const now=await read();
    for(const w of now){
      assert.equal(w.failure,undefined);
      assert.deepEqual([w.last.g,w.last.r,w.last.i],[1,r,i]);
      assert.ok(w.seconds>0);
    }
    assert.ok(Math.abs(now[0].seconds-now[1].seconds)<=1,'Clocks diverged');
    assert.deepEqual(errors,[]);
    return now;
  }

  const ready=await advancing(initial);
  await both(p=>p.evaluate(()=>{
    const banner=document.querySelector('#race-banner');
    new MutationObserver(()=>{if(!banner.hidden)wifi.pauses++}).observe(banner,{attributes:true,attributeFilter:['hidden']});
  }));
  await mode(cat,'lag');
  await cat.tap('#woof');
  await dog.locator('#tip').filter({hasText:/^Мяу/}).waitFor({timeout:5000});
  await cat.waitForFunction(()=>wifi.dropped>=3&&!wifi.inFlight,null,{timeout:10000});
  const lag=await advancing(ready);
  await mode(cat,'normal');
  for(const w of lag)assert.equal(w.pauses,0,'Unexpected interruption under moderate latency');
  assert.ok(lag[0].lagged>=12&&lag[0].dropped===Math.floor(lag[0].lagged/4));
  console.log('PASS · 150–250 ms latency, every fourth Winter move lost, meow and clocks delivered');

  const missedReconnects=[];
  async function outage(kind,duration) {
    const before=await read();
    const start=performance.now();
    await mode(dog,kind);
    await both(p=>p.waitForSelector('#race-banner:not([hidden])',{timeout:4000}));
    const paused=await read();
    await wait(Math.max(0,duration-(performance.now()-start)));
    const frozen=await read();
    await mode(dog,'normal');
    assert.ok(performance.now()-start<8000,'Outage exceeded test window');
    assert.deepEqual(frozen.map(w=>w.seconds),paused.map(w=>w.seconds),'Countdown advanced during pause');
    if(kind==='silent')assert.ok(frozen[1].blocked>before[1].blocked,'Silence was not simulated');
    const after=await advancing(frozen);
    if(after[1].joins===before[1].joins)missedReconnects.push(kind);
    for(const [j,w] of after.entries())assert.ok(w.seconds>=frozen[0].seconds-4,
      'Lost paused time on player '+j);
    await cat.waitForSelector('#watch');
    await dog.waitForSelector('#power[data-kind="sniff"]');
    console.log('PASS · '+kind+' '+duration+' ms, clocks paused and resumed in the same round and hiding place');
  }
  await outage('silent',6000);
  await outage('offline',4800);
  assert.deepEqual(missedReconnects,[],'Lili did not automatically reconnect');
  console.log('PASS · automatic reconnection after both outages');

  // Start just after a fresh host update. Restore before the 3.2 s watchdog:
  // only a pause conveyed over the working uplink can stop the host in time.
  const received=await dog.evaluate(()=>wifi.received);
  await dog.waitForFunction(n=>wifi.received>n,received);
  await mode(dog,'downlink');
  const before=await read();
  await cat.waitForFunction(n=>wifi.peerPauses>n,before[0].peerPauses,{timeout:2600});
  await both(p=>p.waitForSelector('#race-banner:not([hidden])',{timeout:1000}));
  const paused=await read();
  await wait(550);
  const frozen=await read();
  await mode(dog,'normal');
  assert.ok(frozen[1].blocked>before[1].blocked,'Winter packets reached Lili during downlink loss');
  assert.equal(frozen[1].received,before[1].received);
  assert.ok(frozen[0].received>before[0].received,'Lili uplink stopped working');
  assert.equal(frozen[1].last.p,1,'Lili stopped advertising the pause');
  assert.deepEqual(frozen.map(w=>w.seconds),paused.map(w=>w.seconds),'Countdown advanced during one-way outage');
  const resumed=await advancing(frozen);
  assert.equal(resumed[1].last.p,0,'Lili kept advertising the pause');
  assert.deepEqual(resumed.map(w=>w.joins),before.map(w=>w.joins),'Short downlink loss replaced a live socket');
  console.log('PASS · one-way loss, Lili paused Winter over the uplink and resumed on the same sockets');
}

(async()=>{
  const browser=await webkit.launch();
  try {await run(browser)} finally {await browser.close()}
})().catch(error=>{console.error(error,errors);process.exitCode=1});
