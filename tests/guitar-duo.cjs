// Two touch players and one read-only viewer on the real local relay.
// The browser helper silences Web Audio before the game starts.
const {webkit}=require('./browser.cjs');
const assert=require('node:assert/strict');
const {randomBytes}=require('node:crypto');
const {join}=require('node:path');
const {setTimeout:wait}=require('node:timers/promises');

const base=new URL(process.env.BASE||'http://127.0.0.1:4175/');
assert(['127.0.0.1','localhost','[::1]'].includes(base.hostname)&&
  ['http:','https:'].includes(base.protocol)&&!base.username&&!base.password,
  'BASE must be a loopback game server');
const room=randomBytes(16).toString('hex');
const guitar='#play-object[data-action="guitar"]';

async function until(check,label){
  const deadline=Date.now()+18000;
  while(!check()){
    if(Date.now()>deadline)assert.fail(label);
    await wait(40)
  }
}

(async()=>{
  const browser=await webkit.launch(),errors=[];
  async function open(role,legacy=false){
    const page=await browser.newPage({viewport:{width:1024,height:768},deviceScaleFactor:1,
      isMobile:true,hasTouch:true,serviceWorkers:'block'});
    const sent=[],received=[];
    page.setDefaultTimeout(18000);
    page.on('pageerror',err=>errors.push(err.message));
    page.on('websocket',ws=>{
      ws.on('framesent',({payload})=>sent.push(JSON.parse(payload)));
      ws.on('framereceived',({payload})=>received.push(JSON.parse(payload)));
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
  try{
    const cat=await open('winter'),dog=await open('lili',true);
    const both=fn=>Promise.all([cat,dog].map(({page})=>fn(page)));
    await cat.page.waitForSelector('#walk[aria-pressed=true]');await cat.page.tap('#host');await dog.page.tap('#join');
    await both(p=>p.waitForSelector('#hud.stroll'));

    const viewer=await open('winter',true);
    await viewer.page.waitForSelector('#spectate.first');
    await viewer.page.tap('#spectate');
    await viewer.page.waitForSelector('#viewer');
    await viewer.page.waitForSelector('#view-status:empty',{state:'attached'});

    // An echoed pair proves that each player applied the remote part without
    // overwriting its own. Check both spectator feeds independently as well.
    const feed=role=>viewer.received.filter(m=>m.t==='frame'&&m.role===role).map(m=>m.move);
    const streams=()=>({
      'Winter sent':cat.sent,'Lili received':dog.received,'viewer cat':feed('cat'),
      'Lili sent':dog.sent,'Winter received':cat.received,'viewer dog':feed('dog')
    });
    async function verify(bass,treble){
      const pair=m=>m.t==='move'&&m.c===1&&m.bass?.[0]===bass&&m.treble?.[0]===treble;
      const finished=m=>pair(m)&&m.bass[1]===2000&&m.treble[1]===2000;
      await until(()=>Object.values(streams()).every(ms=>ms.some(finished)),
        'Missing end of guitar duet '+bass+'/'+treble);
      for(const [name,ms] of Object.entries(streams())){
        const music=ms.filter(pair);
        const playing=music.filter(m=>m.bass[1]<2000&&m.treble[1]<2000);
        assert(playing.length>=2,name+' missed the duet');
        for(const key of ['bass','treble']){
          const times=playing.map(m=>m[key][1]);
          assert(times.at(-1)>times[0],name+' did not advance '+key);
          assert(music.every(m=>m[key][2]===0&&m.ms===60000&&m.n===0),name+' invalid walk packet')
        }
      }
    }
    await both(p=>p.locator(guitar).filter({hasText:/Гитара/}).waitFor());
    await both(p=>p.tap(guitar));
    await both(p=>p.locator('#tip').filter({hasText:/дуэт/i}).waitFor());
    if(process.env.W)await dog.page.screenshot({path:join(process.env.W,'guitar.jpg'),quality:93});
    await verify(2,3);
    console.log('PASS · simultaneous guitar taps, both parts progress for both players and viewer');

    // Replay with a staggered entry. The second player must get the invitation
    // while the first part is already playing, then join with a fresh id.
    await cat.page.tap(guitar);
    await dog.page.locator(guitar).filter({hasText:/Подыграть/}).tap();
    await verify(4,5);
    assert(viewer.sent.some(m=>m.t==='spectate'));
    assert(viewer.sent.every(m=>m.t==='hall'||m.t==='spectate'));
    assert.equal(await viewer.page.isVisible('#play-object'),false);
    assert.deepEqual(errors,[]);
    console.log('PASS · fresh duet after the accompaniment prompt, viewer stays read-only')
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
