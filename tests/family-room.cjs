// Two independent devices plus duplicate tabs on Winter's device. No real family credentials.
const {webkit,chromium}=require('./browser.cjs');
const assert=require('node:assert/strict'),{randomBytes}=require('node:crypto');
const room=randomBytes(16).toString('hex'),base='http://127.0.0.1:4175/';
const wait=(p,sel,re)=>p.locator(sel).filter({hasText:re}).waitFor();
const snap=async(p,name)=>{
  if(process.env.HALL_SHOTS)await p.screenshot({path:process.env.HALL_SHOTS+'/'+name+'.jpg',quality:88})
};
(async()=>{
  const b=await(process.env.CHROME?chromium:webkit).launch(process.env.CHROME?
    {args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']}:{});
  const errors=[],traces=new Map();
  async function open(context,hash){
    const p=await context.newPage(),trace={joins:[],moves:[]};
    p.setDefaultTimeout(13000);
    traces.set(p,trace);
    p.on('pageerror',err=>errors.push(err.message));
    p.on('websocket',s=>s.on('framesent',({payload})=>{
      const m=JSON.parse(payload);
      if(m.t==='join')trace.joins.push(m);
      if(m.t==='move')trace.moves.push(m);
    }));
    await p.goto(base+hash);
    // Without a personal link the page begins with «Кто играет?».
    // It shows that Winter is there already, and leads to Lili. This tab wants to be him all the same.
    if(!hash){await p.waitForSelector('#lobby-flat[data-who=near]');await p.click('#lobby-flat');await p.click('#seat-cat')}
    await p.waitForSelector('#hall');
    await p.evaluate(()=>document.fonts.ready);
    assert(await p.evaluate(()=>!window.AudioContext&&!window.webkitAudioContext));
    return p
  }
  try{
    const desktop=await b.newContext({viewport:{width:1024,height:768}});
    const ipad=await b.newContext({hasTouch:true,isMobile:true,viewport:{width:768,height:1024}});
    const cat=await open(desktop,'?walk=1#winter='+room);
    const dog=await open(ipad,'#lili='+room);
    await wait(cat,'#seat-dog',/Уже тут/);await wait(dog,'#seat-cat',/Уже тут/);
    assert([...traces.values()].every(r=>!r.joins.length));
    await cat.waitForSelector('#walk[aria-pressed=true]');await snap(cat,'hall');
    await cat.click('#invite-toggle');
    assert.equal(new URL(await cat.inputValue('#invite-url')).hash,'#lili='+room);
    await cat.click('#invite-toggle');
    const dup=await open(desktop,'');
    await wait(dup,'#hall-note',/в другой вкладке/);await snap(dup,'duplicate');
    assert.equal(traces.get(dup).joins.length,0);
    console.log('PASS · menu presence, same room on the root URL, QR before joining, no autojoin');
    await cat.click('#host');await wait(cat,'#connection',/Ждём Лили/);
    await wait(dup,'#host',/Играть здесь/);
    await wait(dog,'#join',/Начать вместе/);
    await snap(dog,'kid');
    await dog.tap('#join');
    for(const p of [cat,dog])await p.waitForSelector('#hud.stroll');
    await cat.click('#atlas');await cat.click('[data-room=wc]');await wait(cat,'#room',/^Туалет$/);
    await cat.waitForTimeout(1500);
    await snap(dup,'transfer');
    const initial=traces.get(cat).moves.at(-1);
    await dup.click('#host');
    await wait(cat,'#host',/Играть здесь/);
    await dup.waitForSelector('#hud.stroll');await wait(dup,'#room',/^Туалет$/);
    await dup.waitForTimeout(1000);
    assert.equal(traces.get(dup).joins.length,1);
    assert.deepEqual(traces.get(cat).joins[0],traces.get(dup).joins[0]);
    assert.equal(traces.get(dup).moves.at(-1).r,initial.r);
    assert.equal(traces.get(dog).joins.length,1);
    assert.equal(traces.get(cat).joins.length,1);
    assert.equal(await cat.isVisible('#hud'),false);
    console.log('PASS · new tab took over Winter in the same room, place and round. No second Lili login');
    await dup.click('#pause');await dup.click('#change-game');
    await wait(dog,'#race-message',/Ждём Винтера/);
    assert.equal(new URL(await dog.getAttribute('#second','href')).searchParams.get('mode'),'walk');
    await dup.click('#race');await dup.click('#host');
    await dog.waitForSelector('#tally');await dup.waitForSelector('#tally');
    await dup.waitForTimeout(650);
    const a=traces.get(dup).moves.at(-1),d=traces.get(dog).moves.at(-1);
    assert(a.r!==initial.r&&a.r===d.r&&!a.c&&!d.c&&!a.g&&!d.g);
    assert.equal(traces.get(dog).joins.length,1);
    console.log('PASS · only Winter changed the game. Both pets in chase');
    assert.deepEqual(errors,[]);
  }catch(e){
    for(const [p,t] of traces){
      if(!p.isClosed())console.log((await p.locator('body').innerText()).slice(0,330),t.joins.length,t.moves.at(-1))
    }
    throw e
  }finally{await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1})
