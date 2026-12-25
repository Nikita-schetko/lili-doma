// One local walk with two touch players and an independent, read-only viewer.
const {webkit}=require('./browser.cjs');
const assert=require('node:assert/strict');
const {randomBytes}=require('node:crypto');
const {mkdir}=require('node:fs/promises');
const {join}=require('node:path');
const {setTimeout:wait}=require('node:timers/promises');

const base=new URL(process.env.BASE||'http://127.0.0.1:4175/');
assert(['127.0.0.1','localhost','[::1]'].includes(base.hostname)&&
  ['http:','https:'].includes(base.protocol)&&!base.username&&!base.password,
  'BASE must be a loopback game server');
const room=randomBytes(16).toString('hex');

(async()=>{
  const browser=await webkit.launch(),errors=[];
  async function open(role,legacy=false){
    const page=await browser.newPage({viewport:{width:1024,height:768},deviceScaleFactor:1,
      isMobile:true,hasTouch:true,serviceWorkers:'block'});
    const sent=[],feeds=new Set(),jets=[];
    page.setDefaultTimeout(20000);
    page.on('pageerror',err=>errors.push(err.message));
    page.on('websocket',ws=>{
      ws.on('framesent',({payload})=>sent.push(JSON.parse(payload).t));
      ws.on('framereceived',({payload})=>{
        const m=JSON.parse(payload);
        if(m.t==='frame'&&m.move?.c===1)feeds.add(m.role);
        if(m.jet||m.move?.jet)jets.push(m.jet||m.move.jet)
      })
    });
    if(legacy||process.env.LEGACY)await page.addInitScript(()=>{
      const get=HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext=function(type,...args){
        return type==='webgl2'?null:get.call(this,type,...args)
      }
    });
    // The walk for two has only its own link now.
    await page.goto(new URL((role==='winter'?'?walk=1':'')+'#'+role+'='+room,base).href);
    await page.waitForSelector(role==='lili'?'#join':'#hall');
    assert(await page.evaluate(()=>!window.AudioContext&&!window.webkitAudioContext));
    return {page,sent,feeds,jets}
  }
  async function shot(page,name,delay=0){
    if(!process.env.W)return;
    if(delay)await wait(delay);
    await page.screenshot({path:join(process.env.W,'wash-'+name+'.jpg'),quality:93})
  }
  try{
    if(process.env.W)await mkdir(process.env.W,{recursive:true});
    const cat=await open('winter'),dog=await open('lili',true);
    const players=fn=>Promise.all([cat,dog].map(({page})=>fn(page)));
    await cat.page.waitForSelector('#walk[aria-pressed=true]');await cat.page.tap('#host');await dog.page.tap('#join');
    await players(p=>p.waitForSelector('#hud.stroll'));
    const viewer=await open('winter',true);
    await viewer.page.tap('#spectate.first');
    await viewer.page.waitForSelector('#viewer');
    await viewer.page.waitForSelector('#view-status:empty',{state:'attached'});
    if(await viewer.page.getAttribute('#view-dog','aria-pressed')!=='true')await viewer.page.tap('#view-dog');
    await viewer.page.waitForSelector('#view-dog[aria-pressed="true"]');

    async function shared(state){
      const selector='#wash-panel'+state;
      await Promise.all([
        players(p=>p.waitForSelector(selector)),
        viewer.page.waitForSelector(selector,{state:'attached'})
      ]);
      const active=await viewer.page.locator('#wash-join,#wash-dry,[id^="wash-paw-"]').evaluateAll(
        buttons=>buttons.filter(b=>b.getClientRects().length&&!b.matches(':disabled,[aria-disabled="true"]')&&
          getComputedStyle(b).visibility==='visible'&&getComputedStyle(b).pointerEvents!=='none').map(b=>b.id));
      assert.deepEqual(active,[],'Spectator has active washing controls')
    }

    await dog.page.tap('#tricks #toybox');
    await dog.page.tap('#trick-list #toy-wash');
    await cat.page.tap('#wash-join');
    await shared('[data-mask="0"]');
    await shot(dog.page,'start',750);
    // The bottle is a real 3D hit target. Check it on the other screen
    // before washing, then drag over the empty end of the tub.
    // The lens glides towards the tub first: a finger at once would miss.
    await wait(700);
    await cat.page.touchscreen.tap(885,171);
    await shared('[data-soap="on"]');
    await shot(dog.page,'suds',910);
    await dog.page.mouse.move(335,400);await dog.page.mouse.down();
    await wait(240);await dog.page.mouse.move(790,303,{steps:18});await wait(370);
    await dog.page.mouse.up();await wait(430);
    assert(cat.jets.length>=2&&viewer.jets.length>=2,'The free shower reaches Winter and the viewer');
    assert(new Set(cat.jets.map(p=>p[0])).size>=2,'The shower moved');
    await shared('[data-mask="0"]');
    let mask=0;
    for(const [index,paw] of [2,3,0,1].entries()){
      const player=index%2?cat:dog;
      await player.page.tap('#wash-paw-'+paw+':enabled');
      mask|=1<<paw;
      await shared('[data-mask="'+mask+'"]');
      if(mask===4)await shot(dog.page,'paws',430);
      if(mask===12){
        await dog.page.evaluate(()=>window.dispatchEvent(new Event('offline')));
        await wait(230);
        await dog.page.evaluate(()=>window.dispatchEvent(new Event('online')));
        await players(p=>p.waitForSelector('#wash-paw-0:enabled'));
        await shared('[data-mask="12"]')
      }
    }
    assert.equal(mask,15);
    await Promise.all([shared('[data-phase="shake"]'),cat.page.tap('#wash-dry:enabled')]);
    await shot(dog.page,'shake',1840);
    await players(p=>p.waitForSelector('#wash-panel',{state:'hidden'}));
    await players(p=>p.waitForSelector('#tricks #toybox'));
    await viewer.page.waitForSelector('#wash-panel',{state:'hidden'});
    await viewer.page.waitForSelector('#viewer');
    await shot(dog.page,'end');
    // Starting as Winter asks Lili, and cannot take control of her.
    await cat.page.tap('#toybox');await cat.page.tap('#toy-wash');
    await cat.page.locator('#wash-join').filter({hasText:'Отмена'}).waitFor();
    assert.equal(await dog.page.isVisible('#wash-panel'),false);
    await dog.page.tap('#wash-join');
    await shared('[data-mask="0"]');
    await Promise.all([cat.page.tap('#wash-paw-1'),dog.page.tap('#wash-paw-3')]);
    await shared('[data-mask="10"]');
    await cat.page.tap('#wash-stop');
    await cat.page.waitForSelector('#wash-panel',{state:'hidden'});
    assert(await dog.page.isVisible('#wash-panel'));
    await dog.page.tap('#wash-stop');
    await dog.page.waitForSelector('#wash-panel',{state:'hidden'});
    console.log('PASS · reconnect with two clean paws, invitation from Winter, concurrent taps, independent exit');
    assert(cat.sent.includes('move')&&dog.sent.includes('move'));
    assert(viewer.sent.includes('spectate')&&viewer.sent.every(t=>t==='hall'||t==='spectate'));
    assert.deepEqual(viewer.feeds,new Set(['cat','dog']));
    assert.deepEqual(errors,[]);
    console.log('PASS · Lili and Winter shared four paws, shake and exit with a read-only viewer')
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
