// A real WebKit match with two independent HTTP/WS processes and a private Redis.
// GAME_ROOT may point at a separate copy containing an already-built public/.
const assert = require('node:assert/strict');
const {spawn} = require('node:child_process');
const {once} = require('node:events');
const {mkdtempSync,rmSync} = require('node:fs');
const {createServer} = require('node:net');
const {tmpdir} = require('node:os');
const {join,resolve} = require('node:path');
const {setTimeout:delay} = require('node:timers/promises');
const {webkit} = require('./browser.cjs');

const root=resolve(process.env.GAME_ROOT || join(__dirname,'..'));
const host='127.0.0.1';
const scratch=mkdtempSync(join(tmpdir(),'cross-duo-'));
const children=new Set(), issues=[], pages=[], wire=new WeakMap();
let browser, closing;

async function start(exe,args,cwd,env,ready) {
  if (closing) throw new Error('Test is shutting down');
  // In particular never inherit VERCEL, REDIS_URL, deployment or family secrets.
  const child=spawn(exe,args,{cwd,env:{PATH:process.env.PATH,...env},stdio:['ignore','pipe','inherit']});
  children.add(child);
  return new Promise((resolve,reject)=>{
    const timer=setTimeout(()=>reject(new Error('Startup timeout for '+exe)),10000);
    child.once('error',error=>{clearTimeout(timer); children.delete(child); reject(error)});
    child.once('exit',code=>{
      clearTimeout(timer);
      children.delete(child);
      reject(new Error(exe+' exited before startup with '+code));
    });
    let output='';
    child.stdout.on('data',data=>{
      output+=data;
      const match=ready.exec(output);
      if (match) {
        clearTimeout(timer);
        child.stdout.removeAllListeners('data');
        child.stdout.resume();
        resolve({child,origin:match[1]});
      }
    });
  });
}

async function stop(child) {
  if (!children.has(child)) return;
  const exit=once(child,'exit');
  const timer=setTimeout(()=>child.kill('SIGKILL'),4000);
  child.kill('SIGTERM');
  try { await exit; } finally { clearTimeout(timer); }
}

async function redis() {
  const reserve=createServer();
  reserve.listen(0,host);
  await once(reserve,'listening');
  const {port}=reserve.address();
  await new Promise(done=>reserve.close(done));
  await start('redis-server',['--bind',host,'--port',String(port),'--save','','--appendonly','no',
    '--daemonize','no','--protected-mode','yes','--loglevel','notice'],scratch,{},/ready to accept connections/i);
  return 'redis://'+host+':'+port;
}

function server(url,port='0') {
  return start(process.execPath,['server.mjs'],root,{HOST:host,PORT:port,REDIS_URL:url},
    /Listening on (http:\/\/127\.0\.0\.1:\d+)/);
}

async function player(address,role) {
  const context=await browser.newContext({
    viewport:{width:1024,height:768},isMobile:true,hasTouch:true,serviceWorkers:'block'
  });
  const origin=new URL(address).origin;
  await context.route('**/*',route=>{
    if (new URL(route.request().url()).origin === origin) return route.continue();
    issues.push(role+' tried an external request');
    return route.abort();
  });
  const page=await context.newPage();
  pages.push(page);
  // Observe the native sockets. Do not patch the game or use its debug API.
  const state={joins:0,peer:'',round:0,box:0,voice:0,sniff:0};
  wire.set(page,state);
  page.on('websocket',ws=>{
    // The screen «Кто играет?» on the way here has a line of its own.
    if (ws.url()===origin.replace('http:','ws:')+'/api/yard') return;
    if (ws.url()!==origin.replace('http:','ws:')+'/api/duo') issues.push('Unexpected socket');
    ws.on('framesent',({payload})=>{
      const m=JSON.parse(payload);
      if (m.t!=='join') return;
      if (m.role!==role || (state.peer && state.peer!==m.peer)) issues.push('Player identity changed');
      state.peer=m.peer;
      state.joins++;
    });
    ws.on('framereceived',({payload})=>{
      const m=JSON.parse(payload);
      if (m.t!=='move') return;
      if (m.g!==1) issues.push('Unexpected game mode');
      state.round=m.r;
      state.box=m.i;
      state.voice=m.v;
      state.sniff=m.u;
    });
  });
  page.setDefaultTimeout(18000);
  page.on('pageerror',e=>issues.push(role+' '+e.message));
  page.on('response',r=>{ if (r.status()>=400) issues.push(role+' HTTP '+r.status()); });
  page.on('crash',()=>issues.push(role+' crashed'));
  page.on('console',msg=>{
    if (/webgl.*(?:error|invalid|context lost)|GL_INVALID/i.test(msg.text())) issues.push(role+' WebGL error');
  });
  await page.goto(address);
  await page.evaluate(()=>document.fonts.ready);
  return page;
}

const visible=(p,selector)=>p.locator(selector).waitFor({state:'visible'});
const hidden=(p,selector)=>p.locator(selector).waitFor({state:'hidden'});
const text=(p,selector,re)=>p.locator(selector).filter({hasText:re}).waitFor({state:'visible'});
async function seconds(page){
  const label=await page.textContent('#seconds');
  assert.match(label,/^\d:\d\d$/);
  const [m,s]=label.split(':').map(Number);
  return 60*m+s;
}

async function play(){
  const url=await redis();
  const [first,second]=await Promise.all([server(url),server(url)]);
  assert.notEqual(first.origin,second.origin);
  browser=await webkit.launch({headless:true,env:{
    PATH:process.env.PATH,HOME:scratch,TMPDIR:scratch,LANG:'en_US.UTF-8'
  }});
  const cat=await player(first.origin,'cat');
  await cat.tap('#duo');await cat.tap('#lobby-flat');
  await cat.tap('#hide-seek');
  await cat.tap('#host');
  await text(cat,'#connection',/Ждём Лили/);
  const invitation=new URL(await cat.inputValue('#invite-url'));
  assert.equal(invitation.origin,first.origin);
  assert.match(invitation.hash,/^#duo=[a-f0-9]{32}&hide$/);
  invitation.port=new URL(second.origin).port;
  const dog=await player(invitation.href,'dog');
  assert.notEqual(cat.context(),dog.context());
  await text(dog,'#race-title',/^Прятки$/);
  await dog.tap('#join');
  await Promise.all([visible(dog,'#counting'),visible(cat,'#power[data-kind="box"]')]);
  for(const page of pages) assert.equal(await page.evaluate(()=>document.visibilityState),'visible');
  const timeLeft=Number(await dog.textContent('#countdown'));
  assert.ok(timeLeft>=5);
  const started=Date.now();
  await cat.tap('#power');
  await Promise.all([
    visible(cat,'#watch'),hidden(dog,'#counting'),visible(dog,'#power[data-kind="sniff"]:enabled')
  ]);
  assert.ok(Date.now()-started<(timeLeft-1)*1000,'Hiding must happen before the automatic timeout');
  await text(dog,'#power-label',/^Нюх$/);
  await text(dog,'#seconds',/^0:5/);
  console.log('PASS · two visible WebKit contexts, cross-instance invitation, hiding and search');

  // Restart the clock owner's server without reloading either browser page.
  const before=await seconds(dog);
  const {round,box}=wire.get(dog);
  assert.ok(round>0 && box>0,'No hiding place received');
  await stop(first.child);
  await Promise.all([
    text(cat,'#race-banner',/Восстанавливаю связь/),
    text(dog,'#race-banner',/Ждём Винтера/)
  ]);
  const stopped=await Promise.all(pages.map(seconds));
  assert.ok(Math.abs(stopped[0]-stopped[1])<=1 && stopped[1]<=before);
  await delay(2300);
  assert.deepEqual(await Promise.all(pages.map(seconds)),stopped);
  const back=await server(url,new URL(first.origin).port);
  assert.equal(back.origin,first.origin);
  await Promise.all(pages.map(p=>hidden(p,'#race-banner')));
  await Promise.all(pages.map((p,i)=>p.waitForFunction(old=>{
    const [m,s]=document.getElementById('seconds').textContent.split(':').map(Number);
    return m*60+s<old;
  },stopped[i])));
  const resumed=await Promise.all(pages.map(seconds));
  assert.ok(Math.abs(resumed[0]-resumed[1])<=1);
  assert.ok(resumed.every((t,i)=>t>0 && stopped[i]-t<=5),'The round jumped on reconnect');
  assert.equal(await dog.isVisible('#counting'),false);
  assert.equal(await cat.isVisible('#watch'),true);
  assert.ok(wire.get(cat).joins>=2,'Missing rejoin on restarted host');
  assert.equal(wire.get(dog).round,round);
  assert.equal(wire.get(dog).box,box);
  console.log('PASS · same-port restart, frozen clock and continued round',stopped,resumed);

  await Promise.all([text(dog,'#tip',/^Мяу!/),cat.tap('#woof')]);
  await visible(dog,'#power[data-kind="sniff"]:enabled');
  await Promise.all([
    text(cat,'#tip',/Лили взяла след/),dog.tap('#power'),
    visible(dog,'#power[data-kind="sniff"]:disabled')
  ]);
  assert.ok(Number(await dog.textContent('#power-time'))>0);
  assert.ok(wire.get(dog).voice>0 && wire.get(cat).sniff>0,'Missing remote ability events');
  for (const page of pages) {
    assert.equal(await page.evaluate(()=>document.visibilityState),'visible');
    assert.equal(await page.isVisible('#finish'),false);
  }
  assert.deepEqual(issues,[]);
  console.log('PASS · meow and sniff transmitted after recovery');
}

function cleanup(){
  return closing ??= (async()=>{
    await browser?.close().catch(()=>{});
    await Promise.all([...children].map(stop));
    rmSync(scratch,{recursive:true,force:true});
  })();
}
for (const sig of ['SIGTERM','SIGINT']) process.once(sig,()=>cleanup().finally(()=>process.exit(1)));
play().catch(async error=>{
  for(const page of pages) {
    if(page.isClosed()) continue;
    console.error(await page.evaluate(()=>({
      visibility:document.visibilityState,
      ...Object.fromEntries(['seconds','connection','race-banner','power-label','tip','countdown'].map(
        id=>[id,document.getElementById(id)?.textContent]))
    })).catch(()=>null));
  }
  console.error(error,issues);
  process.exitCode=1;
}).finally(cleanup);
