// One local walk, two touch players and an independent read-only spectator.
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
const room=randomBytes(16).toString('hex'),timeout=20000;

async function until(check,message){
  const deadline=Date.now()+timeout;
  while(!check()){
    if(Date.now()>deadline)assert.fail(message);
    await wait(35)
  }
}

(async()=>{
  const browser=await webkit.launch(),errors=[];
  async function open(role,legacy=false){
    const page=await browser.newPage({viewport:{width:1024,height:768},deviceScaleFactor:1,
      isMobile:true,hasTouch:true,serviceWorkers:'block'});
    const sent=[],received=[];
    page.setDefaultTimeout(timeout);
    page.on('pageerror',err=>errors.push(err.message));
    page.on('websocket',ws=>{
      ws.on('framesent',({payload})=>sent.push(JSON.parse(payload)));
      ws.on('framereceived',({payload})=>received.push(JSON.parse(payload)))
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
    return {page,sent,received}
  }
  async function shot(page,name,delay=0){
    if(!process.env.W)return;
    if(delay)await wait(delay);
    await page.screenshot({path:join(process.env.W,'toy-'+name+'.jpg'),quality:93})
  }
  try{
    if(process.env.W)await mkdir(process.env.W,{recursive:true});
    const cat=await open('winter'),dog=await open('lili',true);
    const both=fn=>Promise.all([cat,dog].map(({page})=>fn(page)));
    await cat.page.waitForSelector('#walk[aria-pressed=true]');await cat.page.tap('#host');await dog.page.tap('#join');
    await both(p=>p.waitForSelector('#hud.stroll'));
    const viewer=await open('winter',true);
    await viewer.page.tap('#spectate.first');
    await viewer.page.waitForSelector('#viewer');
    await viewer.page.waitForSelector('#view-status:empty',{state:'attached'});

    async function play(game,kind,steps,place){
      await cat.page.tap('#toybox');
      await cat.page.waitForSelector('#trick-list');
      if(kind===1)await shot(cat.page,'list');
      await cat.page.tap('#toy-'+game);
      await dog.page.tap('#trick-join');
      // The counters appear only once both animals reach their marks.
      const state='#trick-state[data-game="'+game+'"]';
      await both(p=>p.waitForSelector(state));
      await both(p=>p.locator('#room').filter({hasText:place}).waitFor());
      await dog.page.waitForSelector('#trick-hit:enabled');
      if(kind===2)await shot(dog.page,'mouse');
      for(let step=1;step<=steps;step++){
        const actor=step%2?'dog':'cat';
        const [player,other]=actor==='dog'?[dog,cat]:[cat,dog];
        await player.page.tap('#trick-hit:enabled');
        await other.page.waitForSelector(state+'[data-step="'+step+'"]');
        if(kind===1&&step===1||kind===3&&step===5)await shot(dog.page,game,750);
        const matches=m=>m.t==='move'&&m.c===1&&m.toy?.[1]===kind&&m.toy[2]===step;
        const frame=m=>m.t==='frame'&&m.role===actor&&matches(m.move);
        await until(()=>player.sent.some(matches)&&other.received.some(matches)&&viewer.received.some(frame),
          game+' step '+step+' missing from player, partner or viewer feed');
        const [id,,,age,pet]=viewer.received.find(frame).move.toy;
        assert(Number.isInteger(id)&&Number.isInteger(age)&&age>=0);
        assert.equal(pet,Number(actor==='cat'),game+' step '+step+' attributed to the wrong pet');
        assert.equal(await viewer.page.isVisible('#trick-hit'),false);
        assert.equal(await viewer.page.isVisible('#trick-join'),false)
      }
      await both(p=>p.waitForSelector(state+'[data-step="'+steps+'"]'));
      console.log('PASS · '+game+' · '+steps+' alternating taps seen by both players and viewer')
    }
    await play('balloon',1,7,'Гостиная');
    await play('mouse',2,5,'Кухня');
    await play('tower',3,6,'Детская');
    assert(viewer.sent.some(m=>m.t==='spectate'));
    assert(viewer.sent.every(m=>m.t==='hall'||m.t==='spectate'));
    assert.equal(await viewer.page.isVisible('#toybox'),false);
    assert.deepEqual(errors,[]);
    console.log('PASS · all three rooms in one walk, spectator never occupied a seat')
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
