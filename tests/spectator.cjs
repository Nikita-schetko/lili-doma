// Local game with three independent browser profiles. Simulate iPad visibility
// changes in the release bundle without using any game debug hooks.
const {webkit,chromium}=require('./browser.cjs');
const assert=require('node:assert/strict');
const id=require('node:crypto').randomBytes(16).toString('hex');
const base='http://127.0.0.1:4175/',shots=process.env.VIEW_SHOTS;
const shot=async(p,n)=>{if(shots)await p.screenshot({path:shots+'/'+n+'.jpg',quality:92})};
const wait=(p,sel,text)=>p.locator(sel).filter({hasText:text}).waitFor();
const hidden=(p,off)=>p.evaluate(b=>{
  Object.defineProperty(document,'hidden',{configurable:true,value:b});
  document.dispatchEvent(new Event('visibilitychange'));
},off);
(async()=>{
  const b=await(process.env.CHROME?chromium:webkit).launch(process.env.CHROME?
    {args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']}:{});
  const errors=[],pages=[];
  async function open(role){
    const p=await b.newPage({viewport:{width:1024,height:768},isMobile:true,hasTouch:true});
    pages.push(p);
    p.setDefaultTimeout(16000);
    p.on('pageerror',e=>errors.push(e.message));
    p.sent=[];p.received=[];
    p.on('websocket',ws=>{
      ws.on('framesent',({payload})=>p.sent.push(JSON.parse(payload)));
      ws.on('framereceived',({payload})=>p.received.push(JSON.parse(payload)));
    });
    if(pages.length===3)await p.addInitScript(()=>{
      const create=HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext=function(k,...args){return k==='webgl2'?null:create.call(this,k,...args)}
    });
    // The walk for two has only its own link now.
    await p.goto(base+(role==='winter'?'?walk=1':'')+'#'+role+'='+id);
    await p.waitForSelector('#hall');
    assert(await p.evaluate(()=>!window.AudioContext&&!window.webkitAudioContext));
    return p
  }
  const joins=p=>p.sent.filter(m=>m.t==='join');
  try{
    const c=await open('winter'),d=await open('lili');
    await c.waitForSelector('#walk[aria-pressed=true]');await c.tap('#host');await d.tap('#join');
    await d.waitForSelector('#hud.stroll');await c.waitForSelector('#hud.stroll');
    const w=await open('winter');
    await w.waitForSelector('#spectate.first');await shot(w,'view-hall');
    await w.tap('#spectate');await w.waitForSelector('#viewer');
    await w.waitForSelector('#view-status:empty',{state:'attached'});
    assert(w.received.some(m=>m.t==='frame'&&m.role==='cat')&&w.received.some(m=>m.t==='frame'&&m.role==='dog'));
    for(const selector of ['#stick','#actions','#pause','#atlas','#power','#play-object','#tags'])
      assert.equal(await w.isVisible(selector),false);
    await c.tap('#atlas');await c.tap('[data-room=wc]');await wait(c,'#room',/Туалет/);
    await c.waitForTimeout(400);await wait(w,'#room',/Гостиная/);await shot(w,'view-lili');
    await w.tap('#view-cat');await wait(w,'#room',/Туалет/);
    await c.tap('#play-object');await c.waitForTimeout(1600);
    assert(w.received.some(m=>m.move?.paper));
    await shot(w,'view-winter');
    await w.keyboard.press('1');await wait(w,'#room',/Гостиная/);
    await w.keyboard.press('2');await wait(w,'#room',/Туалет/);
    await w.keyboard.press('Space');await w.keyboard.press('b');await w.keyboard.press('x');
    assert(!w.sent.some(m=>!['hall','spectate'].includes(m.t)));
    const firstRound=c.sent.find(m=>m.t==='move').r;
    console.log('PASS · third browser, WebGL 1, read-only controls, camera switches, shared roll');
    await hidden(w,true);await d.tap('#jump');await c.waitForTimeout(1040);
    assert.equal(await c.isVisible('#race-banner'),false);
    assert.equal(await d.isVisible('#race-banner'),false);
    await hidden(w,false);await w.waitForSelector('#view-status:empty',{state:'attached'});
    assert.equal(w.sent.filter(m=>m.t==='spectate').length,2);
    await hidden(d,true);await wait(c,'#race-message',/Ждём Лили/);
    await wait(w,'#view-status',/Ждём Лили/);
    await d.evaluate(()=>window.dispatchEvent(new Event('online')));
    await c.waitForTimeout(800);assert.equal(joins(d).length,1);
    await hidden(d,false);
    await c.waitForSelector('#race-banner',{state:'hidden'});
    await w.waitForSelector('#view-status:empty',{state:'attached'});
    assert.equal(joins(d).length,2);assert(!joins(d)[1].take);
    assert.equal(c.sent.filter(m=>m.t==='move').at(-1).r,firstRound);
    console.log('PASS · hiding the viewer does not pause the game, hidden player releases the seat and rejoins same round');
    await c.tap('#pause');await c.tap('#viewer-share');
    await c.waitForSelector('#viewer-qr');
    assert.equal(new URL(await c.inputValue('#viewer-url')).hash,'#watch='+id);
    await c.tap('#viewer-back');await c.tap('#change-game');await c.tap('#hide-seek');await c.tap('#host');
    await c.tap('#power[data-kind=box]');await wait(w,'#view-score',/Прятки/);
    await w.waitForTimeout(800);await shot(w,'view-hide');
    await w.setViewportSize({width:390,height:844});await w.tap('#view-dog');await w.waitForTimeout(300);
    await shot(w,'view-portrait');
    for(const selector of ['#view-exit','#view-cat','#view-dog','#sound']){
      const b=await w.locator(selector).boundingBox();assert(b&&b.x>=0&&b.x+b.width<=390&&b.height>=44&&b.y+b.height<=844);
    }
    assert.deepEqual(errors,[]);
    await w.tap('#view-exit');await w.waitForSelector('#hall');
    assert.equal(joins(w).length,0);
    assert.equal(joins(c).length,2);
    console.log('PASS · spectator follows mode changes, mobile layout, QR, exit without taking a seat')
  }catch(error){
    for(const p of pages)if(!p.isClosed())console.log((await p.locator('body').innerText()).slice(-310),
      p.sent.filter(m=>m.t!=='move').map(m=>m.t),errors.slice(-3));
    throw error
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
