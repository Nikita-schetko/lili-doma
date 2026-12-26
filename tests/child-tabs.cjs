// Three independent sessions. The extra iPad tabs share storage with Lili only.
const {webkit}=require('./browser.cjs');
const assert=require('node:assert/strict');
const {randomBytes}=require('node:crypto');
const {setTimeout:wait}=require('node:timers/promises');

const base=new URL(process.env.BASE||'http://127.0.0.1:4175/');
assert.ok(['127.0.0.1','localhost','[::1]'].includes(base.hostname)&&
  ['http:','https:'].includes(base.protocol)&&!base.username&&!base.password,
  'BASE must be a loopback game server');
const room=randomBytes(16).toString('hex');
const ipad={isMobile:true,hasTouch:true,viewport:{width:768,height:1024},serviceWorkers:'block'};

async function until(check,description){
  const deadline=Date.now()+16000;
  while(!check()){
    if(Date.now()>deadline)assert.fail(description);
    await wait(50)
  }
}

(async()=>{
  const browser=await webkit.launch(),errors=[];
  async function open(context,role,loseHandoff=false){
    const page=await context.newPage(),who=role==='dog'?'lili':'winter';
    const trace={page,joins:[],sent:[],received:[],hall:[]};
    page.setDefaultTimeout(16000);
    page.on('pageerror',err=>errors.push(who+' '+err.message));
    page.on('crash',()=>errors.push(who+' crashed'));
    await page.route('**/*',route=>new URL(route.request().url()).origin===base.origin?
      route.continue():route.abort());
    await page.addInitScript(()=>{
      if(location.protocol==='http:'||location.protocol==='https:')
        // The gifts are put there by browser.cjs, on every device.
        window.storageAtEntry=Object.keys(localStorage).filter(k=>k!=='lili.3d.gifts').length
    });
    // Lose the old device's one 'full' notification as if Wi-Fi failed at
    // the instant of handoff. Keep the native close event: the game will
    // retry the original seat, and that automatic retry must be read-only
    // with respect to the new owner's claim.
    if(loseHandoff)await page.addInitScript(()=>{
      const Native=window.WebSocket;
      let dropped=false;
      window.WebSocket=class extends Native{
        constructor(...args){
          super(...args);
          this.addEventListener('message',event=>{
            if(!dropped&&JSON.parse(event.data).t==='full'){
              dropped=true;event.stopImmediatePropagation()
            }
          },true)
        }
      }
    });
    page.on('websocket',ws=>{
      ws.on('framesent',({payload})=>{
        const m=JSON.parse(payload);
        if(m.t==='join'){
          if(m.role!==role||m.room!==room)errors.push('Wrong seat or room');
          trace.joins.push(m)
        }
        if(m.t==='move')trace.sent.push(m)
      });
      ws.on('framereceived',({payload})=>{
        const m=JSON.parse(payload);
        if(m.t==='move')trace.received.push(m);
        if(m.t==='hall')trace.hall.push(m)
      })
    });
    // The walk for two has only its own link now.
    await page.goto(new URL((role==='cat'?'?walk=1':'')+'#'+who+'='+room,base).href);
    await page.waitForSelector(who==='lili'?'#join':'#hall');
    assert(await page.evaluate(()=>!window.AudioContext&&!window.webkitAudioContext));
    return trace
  }

  function noJoin(t){
    assert.equal(t.joins.length,0,'Opening a Lili bookmark took control');
    assert.equal(t.sent.length,0,'A menu tab sent gameplay data')
  }
  async function menu(t){
    // Wait for the actual busy-seat response, including on a clean device.
    // Before that response the UI could still show a transient enabled button.
    await until(()=>t.hall.some(m=>m.dog==='play'&&m.cat==='play'),'Missing occupied-room status');
    await t.page.waitForSelector('#seat-cat[data-status=play]',{state:'attached'});
    await t.page.waitForSelector('#join:enabled');
    assert.equal(await t.page.isVisible('#hud'),false);
    noJoin(t)
  }
  async function retired(t,expected=1){
    await t.page.waitForSelector('#hud',{state:'hidden'});
    await t.page.waitForSelector('#join:enabled');
    assert.equal(await t.page.isVisible('#hud'),false);
    assert.equal(t.joins.length,expected,'Unexpected retry by a retired Lili tab')
  }

  try{
    const adult=await browser.newContext({viewport:{width:1024,height:768},serviceWorkers:'block'});
    const tablet=await browser.newContext(ipad);
    const cat=await open(adult,'cat');
    const original=await open(tablet,'dog');
    await cat.page.waitForSelector('#walk[aria-pressed=true]');
    await cat.page.click('#host');
    await cat.page.locator('#connection').filter({hasText:/Ждём Лили/}).waitFor();
    noJoin(original);
    await original.page.tap('#join');
    await cat.page.waitForSelector('#hud.stroll');
    await original.page.waitForSelector('#hud.stroll');
    await until(()=>cat.sent.some(m=>m.c===1)&&original.sent.some(m=>m.c===1),'Walk did not start');
    const round=cat.sent.at(-1).r;
    const inWalk=m=>m.c===1&&m.r===round&&!m.p;
    async function checkControl(dog){
      await dog.page.waitForSelector('#hud.stroll');
      const sent=dog.sent.length,incoming=cat.received.length;
      await until(()=>dog.sent.slice(sent).some(inWalk)&&cat.received.slice(incoming).some(inWalk),
        'The replacement and Winter did not exchange fresh walk snapshots');
      // Exercise the active controls and verify the jump at the other end.
      // Wait for the first playable frame after both sockets have met.
      await dog.page.waitForSelector('#race-banner',{state:'hidden'});
      await dog.page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))));
      const before=cat.received.length;
      await dog.page.tap('#jump');
      await until(()=>cat.received.slice(before).some(m=>inWalk(m)&&m.a===1),'Winter missed Lili’s jump');
      await until(()=>inWalk(cat.received.at(-1))&&!cat.received.at(-1).a,'Lili did not land');
      assert.equal(dog.joins.length,1,'Expected exactly one explicit Lili join');
      assert.equal(cat.joins.length,1,'Winter reconnected during a handoff');
      assert(cat.sent.every(m=>m.r===round&&m.c===1),'Winter changed round or mode');
      assert.equal(await cat.page.isVisible('#hud.stroll'),true);
      assert.deepEqual(errors,[])
    }

    const next=await open(tablet,'dog',true);
    await menu(next);
    const extra=await open(tablet,'dog');
    await menu(extra);noJoin(next);
    await checkControl(original);
    console.log('PASS · two extra Lili tabs stayed in the menu while the original kept control');

    await next.page.tap('#join');
    await retired(original);
    await checkControl(next);
    noJoin(extra);
    console.log('PASS · one tap moved Lili to another tab, preserving Winter and the walk round');
    await extra.page.close();
    await original.page.close();

    const fresh=await open(await browser.newContext(ipad),'dog');
    assert.equal(await fresh.page.evaluate(()=>window.storageAtEntry),0,'New device inherited local storage');
    await menu(fresh);
    await checkControl(next);
    noJoin(fresh);
    await fresh.page.tap('#join');
    await retired(next,2);
    assert.equal(fresh.joins[0].take,1,'Explicit takeover did not claim Lili');
    assert.equal(next.joins[1].take,undefined,'A Wi-Fi retry tried to take the seat back');
    await checkControl(fresh);
    console.log('PASS · a clean device joined the same walk on one tap, never on opening');

    // Bounce only the former iPad connection. Its hall may reconnect freely,
    // but the old gameplay client must not take back the live seat.
    const sent=next.sent.length;
    for(let i=0;i<2;i++){
      const seen=next.hall.length;
      await next.page.evaluate(()=>window.dispatchEvent(new Event('offline')));
      await wait(500);
      await next.page.evaluate(()=>window.dispatchEvent(new Event('online')));
      await until(()=>next.hall.slice(seen).some(m=>m.dog==='play'&&m.cat==='play'),
        'The old iPad did not return to the occupied-room menu');
      await retired(next,2)
    }
    await checkControl(fresh);
    await retired(next,2);
    assert.equal(next.sent.length,sent,'An old tab still sent moves after the handoff');
    console.log('PASS · repeated Wi-Fi recovery on the old iPad left both active players in control');
  }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
