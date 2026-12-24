// Real touch controls in a fresh local hide-and-seek room, without game hooks.
const {webkit}=require('./browser.cjs');
const assert=require('node:assert/strict');
const {join}=require('node:path');
const base='http://127.0.0.1:4175/';
const opts={viewport:{width:1024,height:768},deviceScaleFactor:1,isMobile:true,hasTouch:true,serviceWorkers:'block'};
const visible=(page,selector)=>page.locator(selector).waitFor({state:'visible'});
const hidden=(page,selector)=>page.locator(selector).waitFor({state:'hidden'});
async function shot(page,name){
  if(process.env.W)await page.screenshot({path:join(process.env.W,name+'.jpg'),quality:93})
}

(async()=>{
  const browser=await webkit.launch(),errors=[];
  const load=async url=>{
    const page=await browser.newPage(opts);
    page.setDefaultTimeout(18000);
    page.on('pageerror',e=>errors.push(e.message));
    page.on('crash',()=>errors.push('WebKit page crashed'));
    if(process.env.LEGACY)await page.addInitScript(()=>{
      const getContext=HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext=function(type,...args){
        return type==='webgl2'?null:getContext.call(this,type,...args)
      }
    });
    await page.goto(url);
    await visible(page,'#invite');
    await page.evaluate(()=>document.fonts.ready);
    assert(await page.evaluate(()=>!window.AudioContext&&!window.webkitAudioContext));
    return page
  };
  try{
    const cat=await load(base+'?hide=1');
    await cat.tap('#host');
    const link=await cat.inputValue('#invite-url');
    assert.equal(new URL(link).origin,new URL(base).origin);
    assert.match(new URL(link).hash,/^#duo=[a-f0-9]{32}&hide$/);
    const dog=await load(link);
    const rounds=new Set(),places=new Set();
    let move;
    // Read the host's snapshots delivered to Lili. A stale result or an
    // automatic fallback to the same hiding place must not count as a win.
    dog.on('websocket',ws=>ws.on('framereceived',({payload})=>{
      const m=JSON.parse(payload);
      if(m.t==='move')move=m
    }));
    await dog.tap('#join');
    const players=[cat,dog];
    for(const kind of ['sofa','bed','table']){
      const button='#place-'+kind;
      await visible(dog,'#counting');
      await visible(cat,'#power');
      await visible(cat,button);
      if(kind==='sofa')await shot(cat,'furniture');
      await cat.tap(button);
      await visible(cat,'#watch');
      await cat.waitForTimeout(400);
      await shot(cat,kind);
      await hidden(dog,'#counting');
      await visible(dog,button);
      assert.ok(move&&move.g===1&&move.i>0,'Lili did not receive the hiding place');
      assert(!rounds.has(move.r),'Rematch did not start a fresh round');
      assert(!places.has(move.i),'Two furniture choices sent the same hiding place');
      rounds.add(move.r);places.add(move.i);
      await dog.tap(button);
      await visible(dog,'#hud.discovered');
      if(process.env.W){
        await dog.waitForTimeout(240);
        await shot(dog,'caught-'+kind)
      }
      await Promise.all(players.map(p=>visible(p,'#finish')));
      for(const p of players)assert.equal(await p.textContent('#result'),'Лили нашла!');
      assert.deepEqual(errors,[]);
      console.log('PASS · '+kind+' · both clients showed Lili finding Winter');
      if(kind!=='table'){
        await Promise.all(players.map(p=>p.tap('#rematch')));
        await Promise.all(players.map(p=>hidden(p,'#finish')))
      }
    }
  }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
