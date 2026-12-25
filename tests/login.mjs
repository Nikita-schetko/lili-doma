// Local-only HTTPS → middleware → WebKit → family login → WSS smoke test.
// Requires playwright with WebKit, openssl, redis-server and a built public/.
// Set LOGIN_PUBLIC to test a separate release directory without rebuilding.
import assert from 'node:assert/strict';
import {execFileSync,spawn} from 'node:child_process';
import {once} from 'node:events';
import {mkdtemp, readFile, rm} from 'node:fs/promises';
import {createServer as httpsServer} from 'node:https';
import {createRequire} from 'node:module';
import {createServer} from 'node:net';
import {tmpdir} from 'node:os';
import {extname,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import WebSocket from 'ws';
import middleware from '../middleware.js';
import family from '../api/family.js';
import parent from '../api/parent.js';

const {webkit}=createRequire(import.meta.url)('./browser.cjs');
const root=process.env.LOGIN_PUBLIC || fileURLToPath(new URL('../public/',import.meta.url));
const host='127.0.0.1', fake='тест-для-браузера-01';
const token='a'.repeat(32), fragment='#duo='+token+'&hide';
const room='b'.repeat(32), issued=new Map(), redeemed=new Set();
const target=/^(?:(?:lili|winter|watch|yard)=[a-f0-9]{32}|duo=[a-f0-9]{32}(?:&hide)?)$/;
// The session cookie has a 64-character MAC, not a 32-character room code.
const roomCode=/(?<![a-f0-9])[a-f0-9]{32}(?![a-f0-9])/i;
const directory=await mkdtemp(join(tmpdir(),'login-e2e-'));
let redis, browser, relay, yards, http, origin;
const types={'.js':'text/javascript','.html':'text/html; charset=utf-8','.css':'text/css','.png':'image/png','.woff2':'font/woff2'};
const attempts=[],upgrades=[],yardUpgrades=[],errors=[];
let gameLoads=0;

async function startRedis() {
  const probe=createServer();
  probe.listen(0,host);
  await once(probe,'listening');
  const port=probe.address().port;
  await new Promise(resolve=>probe.close(resolve));
  redis=spawn('redis-server',['--bind',host,'--port',String(port),'--save','','--appendonly','no',
    '--protected-mode','yes','--daemonize','no','--dir',directory],
    {env:{PATH:process.env.PATH},stdio:['ignore','pipe','ignore']});
  await new Promise((resolve,reject)=>{
    const timeout=setTimeout(()=>reject(new Error('Test Redis not ready')),6000);
    redis.once('error',reject);
    redis.once('exit',()=>{clearTimeout(timeout);reject(new Error('Test Redis failed'))});
    redis.stdout.on('data',data=>{
      if(/ready to accept connections/i.test(String(data))){clearTimeout(timeout);resolve();}
    });
  });
  process.env.REDIS_URL='redis://'+host+':'+port;
}

function roomData(s) {
  const value=s.replace(/%([a-f0-9]{2})/gi,(_,n)=>String.fromCharCode(parseInt(n,16)));
  return roomCode.test(value)||value.includes(token)||value.includes(room);
}

function privateRoute(req) {
  return ![req.url,...req.rawHeaders].some(roomData);
}

async function handle(req,res) {
  assert.ok(privateRoute(req),'Room data in request URL or headers');
  if(req.headers.host!==new URL(origin).host || !req.url.startsWith('/') || req.url.startsWith('//')){
    res.writeHead(400);res.end();return;
  }
  const url=new URL(origin+req.url);
  const parts=[];
  for await (const part of req) parts.push(part);
  const body=Buffer.concat(parts);
  const viewerOnly=req.headers.cookie?.includes('__Host-viewer=')&&!req.headers.cookie.includes('__Host-family=');
  let payload;
  if(url.pathname==='/api/family'){
    assert.equal(req.method,'POST');
    assert.equal(req.headers.origin,origin);
    assert.match(req.headers['content-type'],/^application\/json\b/i);
    payload=JSON.parse(body.toString());
    assert.equal(Object.keys(payload).length,1);
    if(typeof payload.invite==='string'){
      assert.ok(target.test(payload.invite));
      assert.ok(req.headers.cookie?.includes('__Host-family=')||viewerOnly&&payload.invite==='watch='+room);
    }else if(typeof payload.ticket==='string'){
      assert.ok(issued.has(payload.ticket),'Unrecognized ticket redemption');
      assert.ok(!req.headers.cookie||viewerOnly&&issued.get(payload.ticket)==='lili='+room,
        'Expected a fresh browser or viewer opening the player invitation');
    }else{
      assert.ok(typeof payload.password==='string'&&!roomData(payload.password));
    }
  }else assert.ok(!roomData(body.toString()),'Unexpected room data in request body');
  const request=new Request(url,{headers:{...req.headers,'x-real-ip':host},method:req.method,
    body:body.length?body:undefined});
  let result=await middleware(request);
  if(result.headers.get('x-middleware-next')==='1'){
    if(url.pathname==='/api/family')result=await family.fetch(request);
    else if(url.pathname==='/api/parent')result=await parent.fetch(request);
    else if(['/api/duo','/api/yard'].includes(url.pathname)) result=new Response(null,{status:426});
    else {
      const path=url.pathname==='/'?'/index.html':url.pathname;
      const type=types[extname(path)];
      const bytes=type && /^\/(fonts\/)?[\w.-]+$/.test(path)?await readFile(join(root,path)).catch(()=>null):null;
      if(path==='/game.js'&&bytes) gameLoads++;
      result=new Response(bytes,{status:bytes?200:404,headers:{'content-type':type||'text/plain','cache-control':'no-store'}});
    }
  }
  if(payload?.invite&&viewerOnly){
    assert.equal(result.status,401);
    assert.ok(!result.headers.has('set-cookie'));
  }else if(payload?.invite){
    assert.equal(result.status,200);
    const data=await result.clone().json();
    assert.deepEqual(Object.keys(data),['ticket']);
    const [seat,expiry,signature,...rest]=data.ticket.split('.');
    // Only the link of the shared yard may be permanent: two parts, without a deadline.
    if(!payload.invite.startsWith('yard=')||signature){
      assert.ok(seat===payload.invite&&!rest.length&&/^\d{10}$/.test(expiry)&&/^[a-f0-9]{32}$/.test(signature));
      assert.ok(Number(expiry)>Date.now()/1000 && Number(expiry)<=Date.now()/1000+86400);
    }else assert.ok(seat===payload.invite&&/^[a-f0-9]{32}$/.test(expiry));
    issued.set(data.ticket,seat);
  }else if(payload?.ticket){
    assert.equal(result.status,204);
    redeemed.add(payload.ticket);
  }else if(payload)attempts.push({status:result.status,sameOrigin:req.headers.origin===origin});
  res.writeHead(result.status,Object.fromEntries(result.headers));
  res.end(Buffer.from(await result.arrayBuffer()));
}

async function serve() {
  // One throwaway self-signed certificate for this loopback listener only.
  execFileSync('openssl',['req','-newkey','rsa:2048','-x509','-nodes','-days','1',
    '-subj','/CN=localhost','-keyout','local.key','-out','local.crt'],
    {cwd:directory,stdio:'ignore',env:{PATH:process.env.PATH}});
  const key=await readFile(join(directory,'local.key'));
  const cert=await readFile(join(directory,'local.crt'));
  process.env.VERCEL='1';
  process.env.FAMILY_PASSWORD=fake;
  relay=(await import('../api/duo.js')).default;
  yards=(await import('../api/yard.js')).default;
  http=httpsServer({key,cert},(req,res)=>handle(req,res).catch(()=>{
    errors.push('Unexpected server error');
    res.destroy();
  }));
  // Deliberately bypass middleware for upgrades to check the independent
  // socket authorization used by api/duo.js and api/yard.js.
  http.on('upgrade',(req,socket,head)=>{
    if(!privateRoute(req)){errors.push('Room data in WebSocket handshake');socket.destroy();return}
    const yard=req.url==='/api/yard';
    (yard?yardUpgrades:upgrades).push({sameOrigin:req.headers.origin===origin,cookie:!!req.headers.cookie});
    (yard?yards:relay).emit('upgrade',req,socket,head);
  });
  http.listen(0,host);
  await once(http,'listening');
  origin='https://'+host+':'+http.address().port;
}

async function anonymousUpgrade(path='/api/duo') {
  const address=origin.replace('https:','wss:')+path;
  const refused=await new Promise((resolve,reject)=>{
    const ws=new WebSocket(address,{origin,rejectUnauthorized:false,handshakeTimeout:3000});
    ws.once('error',reject);
    ws.once('open',()=>{ws.close();reject(new Error('Unexpected anonymous upgrade'))});
    ws.once('unexpected-response',(_request,res)=>{res.resume();resolve(res.statusCode)});
  });
  assert.equal(refused,401);
}

async function tablet() {
  const context=await browser.newContext({hasTouch:true,isMobile:true,ignoreHTTPSErrors:true,
    viewport:{width:1024,height:768}});
  const page=await context.newPage();
  page.setDefaultTimeout(13000);
  await page.route('**/*',route=>{
    if(new URL(route.request().url()).origin===origin)return route.continue();
    errors.push('Unexpected external request');
    return route.abort();
  });
  page.on('pageerror',e=>errors.push(e.name));
  page.on('console',m=>{
    if(/content security policy|violates.*directive/i.test(m.text()))errors.push('CSP violation');
  });
  return {page,context};
}

async function waitingLink(page,expected,hud=false) {
  await page.locator(hud?'#race-banner #share':'#invitation #share').waitFor({state:'visible'});
  await page.locator('#copy:enabled').waitFor({state:'visible'});
  await page.locator('canvas#invite-qr').waitFor({state:'visible'});
  // Wait for both the signed link and a rendered QR, including on slow tablets.
  await page.waitForFunction(()=>{
    const input=document.getElementById('invite-url'), qr=document.getElementById('invite-qr');
    if(!/\.\d{10}\.[a-f0-9]{32}$/.test(input.value)||!qr.width||!qr.height)return false;
    const pixels=qr.getContext('2d').getImageData(0,0,qr.width,qr.height).data;
    let dark=0,light=0;
    for(let i=0;i<pixels.length;i+=4){
      if(pixels[i+3]<128)continue;
      const rgb=pixels[i]+pixels[i+1]+pixels[i+2];
      if(rgb<384)dark++;
      if(rgb>640)light++;
    }
    return dark>100&&light>100;
  });
  const link=new URL(await page.locator('#invite-url').inputValue());
  const ticket=link.hash.slice(1), seat=issued.get(ticket);
  assert.ok(link.origin===origin&&!link.username&&!link.password&&!!seat,'Share must use a local issued ticket');
  assert.ok(!roomData(link.pathname+link.search),'Room data outside invitation fragment');
  assert.ok(typeof expected==='string'?seat===expected:expected.test(seat),'Unexpected invite role, room or mode');
  // A second window shares the session. Its local shortcut should omit the ticket.
  const other=new URL(await page.locator('#second').evaluate(a=>a.href));
  assert.ok(other.origin===origin&&other.hash==='#'+seat&&!roomData(other.pathname+other.search));
  assert.equal(other.searchParams.get('play'),'1');
  return link;
}

async function waitingRooms(page) {
  await waitingLink(page,'winter='+token);
  await page.setViewportSize({width:1024,height:768});
  // Start ordinary rooms in both modes. A full navigation also releases the old WSS seat.
  for(const hide of [false,true]){
    await page.goto('about:blank');
    await page.goto(origin+'/');
    await page.tap('#duo');await page.tap('#lobby-flat');
    await page.tap(hide?'#hide-seek':'#race');
    await page.tap('#host');
    await waitingLink(page,hide?/^duo=[a-f0-9]{32}&hide$/:/^duo=[a-f0-9]{32}$/);
  }
  console.log('Signed Winter and duo links with QR rendered in the waiting room.');

  await page.goto('about:blank');
  await page.goto(origin+'/#winter='+room);
  await page.locator('#hide-seek[aria-pressed="true"]').waitFor({state:'visible'});
  await page.tap('#host');
  await page.locator('#connection').filter({hasText:/Ждём Лили/}).waitFor();
  const link=await waitingLink(page,'lili='+room);
  const ticket=link.hash.slice(1);
  const guest=await tablet();
  assert.equal((await guest.context.cookies(origin)).length,0);
  const start=upgrades.length;
  // Read the same URL shown for copying, leaving the system clipboard untouched.
  const locked=await guest.page.goto(link.href,{waitUntil:'commit'});
  assert.equal(locked.status(),401);
  await guest.page.locator('#join').waitFor({state:'visible'});
  assert.ok(redeemed.has(ticket),'Login did not redeem the displayed invitation');
  assert.ok(new URL(guest.page.url()).hash==='#lili='+room,'Ticket not removed after login');
  const cookies=await guest.context.cookies(origin);
  assert.equal(cookies.length,1);
  const [cookie]=cookies;
  assert.ok(cookie.name==='__Host-family'&&cookie.secure&&cookie.httpOnly&&cookie.sameSite==='Lax');
  assert.ok(Math.abs(cookie.expires-Number(ticket.split('.')[1]))<60,'Guest session outlived the ticket');
  // A signed-in menu observes presence without entering a match.
  await guest.page.locator('#seat-cat[data-status=ready]').waitFor();
  assert.deepEqual(upgrades.slice(start),[{cookie:true,sameOrigin:true}]);
  await guest.page.tap('#join');
  await guest.page.locator('#counting').waitFor({state:'visible'});
  await page.tap('#power[data-kind="box"]');
  await guest.page.locator('#power[data-kind="sniff"]').waitFor({state:'visible'});
  await page.locator('#watch').waitFor({state:'visible'});
  await page.locator('#share').waitFor({state:'hidden'});
  assert.deepEqual(upgrades.slice(start),[{cookie:true,sameOrigin:true},{cookie:true,sameOrigin:true}]);
  await guest.context.close();
  await page.locator('#race-banner').waitFor({state:'visible'});
  await waitingLink(page,'lili='+room,true);
  // Release Winter before reopening the same room. A navigation alone
  // retains the match for recovery and can hide the invitation controls.
  await page.tap('#pause');
  await page.tap('#home');
  console.log('Fresh WebKit joined Lili over WSS without a password. Winter can invite again after disconnect.');
}

async function viewerLink(page) {
  await page.tap('#viewer-lobby');
  await page.locator('#viewer-invite').waitFor({state:'visible'});
  await page.locator('#viewer-qr').waitFor({state:'visible'});
  await page.locator('#viewer-copy:enabled').waitFor({state:'visible'});
  const link=new URL(await page.inputValue('#viewer-url'));
  assert.ok(link.origin===origin&&!link.username&&!link.password&&!roomData(link.pathname+link.search));
  assert.ok(issued.get(link.hash.slice(1))==='watch='+room,'Expected a signed invitation for this audience');
  await page.tap('#viewer-back');
  await page.locator('#viewer-invite').waitFor({state:'hidden'});
  return link;
}

async function viewOnly(link,lili) {
  const {page,context}=await tablet();
  const ticket=link.hash.slice(1),sent=[];
  const monitor=ws=>ws.on('framesent',({payload})=>{
    const m=JSON.parse(payload);
    sent.push(m.t==='spectate'&&m.room===room&&Object.keys(m).length===2);
  });
  page.on('websocket',monitor);
  try {
    assert.equal((await context.cookies(origin)).length,0);
    const first=await page.goto(link.href,{waitUntil:'commit'});
    assert.equal(first.status(),401);
    await page.locator('#view-start').waitFor({state:'visible'});
    assert.ok(redeemed.has(ticket)&&new URL(page.url()).hash==='#watch='+room);
    const cookies=await context.cookies(origin);
    assert.equal(cookies.length,1);
    const [cookie]=cookies;
    assert.ok(cookie.name==='__Host-viewer'&&cookie.httpOnly&&cookie.secure&&cookie.sameSite==='Lax');
    assert.ok(!roomData(cookie.value)&&Math.abs(cookie.expires-Number(ticket.split('.')[1]))<60);
    assert.equal(await page.evaluate(()=>document.cookie.includes('__Host-viewer')),false);
    const home=await context.request.get(origin+'/api/home');
    assert.equal(home.status(),200);
    assert.deepEqual(await home.json(),{room,viewer:true});
    const denied=await context.request.post(origin+'/api/family',{headers:{Origin:origin},data:{invite:'watch='+room}});
    assert.equal(denied.status(),401);
    assert.equal((await denied.body()).length,0);
    assert.deepEqual(sent,[],'No hall or playing seat before viewing');
    const status=page.waitForEvent('websocket').then(ws=>ws.waitForEvent('framereceived',{
      timeout:12000,predicate:({payload})=>JSON.parse(payload).t==='watching'
    }));
    await Promise.all([status,page.tap('#view-start')]);
    await page.locator('#viewer').waitFor({state:'visible'});
    await page.locator('#view-status').filter({hasText:/Ждём/}).waitFor();
    await page.tap('#view-cat');
    await page.locator('#view-cat[aria-pressed="true"]').waitFor();
    await page.tap('#view-exit');
    await page.locator('#view-start').waitFor({state:'visible'});
    assert.deepEqual(sent,[true],'Only a single read-only spectate request is allowed');
    page.off('websocket',monitor);

    // A signed player link must still work when the viewer cookie admits
    // static files, bypassing the usual family login page.
    await page.goto('about:blank');
    const promoted=await page.goto(lili.href,{waitUntil:'commit'});
    assert.equal(promoted.status(),200);
    await page.locator('#join').waitFor({state:'visible'});
    assert.ok(new URL(page.url()).hash==='#lili='+room&&redeemed.has(lili.hash.slice(1)));
    assert.ok((await context.cookies(origin)).some(c=>c.name==='__Host-family'&&c.httpOnly&&c.secure));
    assert.deepEqual(await (await context.request.get(origin+'/api/home')).json(),{room});
    console.log('Viewer entered over WSS without a seat, switched cameras and reopened as Lili.');
  } finally {await context.close()}
}

// One link for the family. A parent gets the permanent form, a guest of today only
// the rest of his day. The signature stays in the address, for the home screen.
async function yardLinks(parent,lili) {
  const yard='yard='+'c'.repeat(32);
  const post=(context,data)=>context.request.post(origin+'/api/family',{headers:{Origin:origin},data});
  async function open(ticket) {
    const {page,context}=await tablet();
    try {
      const locked=await page.goto(origin+'/#'+ticket,{waitUntil:'commit'});
      assert.equal(locked.status(),401);
      await page.locator('#hud').waitFor({state:'attached'});
      assert.ok(redeemed.has(ticket)&&new URL(page.url()).hash==='#'+ticket,'The yard link must stay whole');
      const cookies=await context.cookies(origin);
      assert.ok(cookies.length===1&&cookies[0].name==='__Host-family'&&cookies[0].httpOnly&&cookies[0].secure);
      const list=await page.evaluate(([home,peer])=>new Promise((resolve,reject)=>{
        const ws=new WebSocket(location.origin.replace('https:','wss:')+'/api/yard');
        ws.onopen=()=>ws.send(JSON.stringify({t:'hi',home,peer,name:''}));
        ws.onclose=e=>reject(Error('Closed '+e.code));
        ws.onmessage=e=>{ws.onclose=null;ws.close();resolve(JSON.parse(e.data))};
      }),['c'.repeat(32),'d'.repeat(32)]);
      assert.ok(list.t==='yards'&&list.y.length===4);
      // The same address again, now with the session: no second login.
      const count=gameLoads;
      assert.equal((await page.reload()).status(),200);
      assert.ok(gameLoads>count&&new URL(page.url()).hash==='#'+ticket);
      return cookies[0].expires-Date.now()/1000;
    } finally {await context.close()}
  }
  const link=(await (await post(parent,{invite:yard})).json()).ticket;
  assert.match(link,/^yard=c{32}\.[a-f0-9]{32}$/);
  assert.ok(Math.abs(await open(link)-604800)<60);
  const guest=await tablet();
  try {
    assert.equal((await post(guest.context,{ticket:lili.hash.slice(1)})).status(),204);
    const short=(await (await post(guest.context,{invite:yard})).json()).ticket;
    assert.match(short,/^yard=c{32}\.\d{10}\.[a-f0-9]{32}$/);
    assert.ok(Math.abs(await open(short)-(Number(short.split('.')[1])-Date.now()/1000))<60);
  } finally {await guest.context.close()}
  assert.ok(yardUpgrades.length>2&&yardUpgrades.slice(1).every(u=>u.cookie&&u.sameOrigin)&&!yardUpgrades[0].cookie);
  console.log('Yard link: permanent and one-day form open the game, keep the address and reach the shared yard over WSS.');
}

// The page of the grown up: the same login, then a code of his own. What he sets reaches the game.
async function grownUp(context) {
  const {page:stranger,context:outside}=await tablet();
  assert.equal((await stranger.goto(origin+'/parent.html')).status(),401);
  await stranger.locator('#key').waitFor({state:'visible'});
  assert.equal(await stranger.locator('#page').count(),0);
  await stranger.locator('#key').fill(fake);
  await Promise.all([stranger.waitForNavigation({waitUntil:'domcontentloaded'}),stranger.locator('button').tap()]);
  await stranger.locator('#pad').waitFor({state:'visible'});
  assert.ok(new URL(stranger.url()).pathname==='/parent.html','The login leads back to the page that was asked for');
  attempts.pop();
  const type=async(page,code)=>{for(const n of code)await page.locator('#pad button',{hasText:new RegExp('^'+n+'$')}).tap();await page.waitForTimeout(300)};
  await type(stranger,'2580');
  await stranger.locator('h2',{hasText:'Ещё раз'}).waitFor();
  await type(stranger,'2580');
  await stranger.locator('#two').waitFor({state:'visible'});
  assert.match(await stranger.locator('.where').textContent(),/общие/);
  await stranger.locator('.grades button',{hasText:'3'}).tap();
  await stranger.locator('[role=switch]',{hasText:'Умножить и разделить на 2'}).tap();
  await stranger.locator('#save').tap();
  await stranger.locator('#bar-note',{hasText:'Сохранено'}).waitFor();
  // A second device: a wrong code, then the right one, and the same settings.
  const page=await context.newPage();
  page.on('pageerror',e=>errors.push(e.name));
  await page.goto(origin+'/parent.html');
  await page.locator('h2',{hasText:'Твой код'}).waitFor();
  await type(page,'1111');
  await page.locator('.quiet',{hasText:'Осталось попыток: 4'}).waitFor();
  await type(page,'2580');
  await page.locator('.grades button[aria-pressed=true]',{hasText:'3'}).waitFor();
  assert.equal(await page.locator('[role=switch]',{hasText:'Умножить и разделить на 2'}).getAttribute('aria-checked'),'true');
  await page.evaluate(()=>localStorage.removeItem('lili.3d.lessons.rules'));
  await page.goto(origin+'/');
  await page.waitForFunction(()=>{const r=JSON.parse(localStorage.getItem('lili.3d.lessons.rules')||'{}');return r.grade===3&&r.topics.times2==='on'&&r.topics.times3==='off'});
  await page.close();
  await outside.close();
  console.log('Page of the grown up: family login, own code, settings saved for all and read by the game.');
}

async function check() {
  await anonymousUpgrade();
  await anonymousUpgrade('/api/yard');
  browser=await webkit.launch({headless:true});
  const {page,context}=await tablet();
  for(const path of ['/game.js','/icon.png','/api/duo','/api/yard']) {
    const response=await context.request.get(origin+path);
    assert.equal(response.status(),401);
    assert.equal((await response.body()).length,0);
  }
  const response=await page.goto(origin+'/'+fragment);
  assert.equal(response.status(),401);
  await page.locator('#key').waitFor({state:'visible'});
  assert.ok(await page.locator('button').isEnabled());
  assert.equal(await page.locator('input').getAttribute('type'),'password');
  assert.equal(gameLoads,0);
  assert.equal((await context.cookies(origin)).length,0);
  assert.equal(new URL(page.url()).hash,fragment);
  console.log('Anonymous static files, HTTP API and WebSocket blocked. Login form ready.');
  await page.locator('#key').fill('неверный пароль');
  await page.locator('button').tap();
  await page.waitForFunction(()=>!document.querySelector('button').disabled);
  assert.deepEqual(attempts,[{status:401,sameOrigin:true}]);
  assert.match(await page.locator('#note').textContent(),/не подошёл/);
  assert.equal(await page.locator('#key').inputValue(),'');
  assert.equal((await context.cookies(origin)).length,0);
  await page.setViewportSize({width:768,height:1024});
  for (const selector of ['#key','button']) {
    const b=await page.locator(selector).boundingBox();
    assert.ok(b.height>=44 && b.width>=44 && b.x>=0 && b.y>=0 && b.x+b.width<=768 && b.y+b.height<=1024);
  }
  await page.locator('#key').fill(fake);
  await Promise.all([page.waitForNavigation({waitUntil:'domcontentloaded'}),page.locator('button').tap()]);
  assert.deepEqual(attempts[1],{status:204,sameOrigin:true});
  assert.equal(new URL(page.url()).hash,fragment);
  const cookies=await context.cookies(origin);
  assert.equal(cookies.length,1);
  const [cookie]=cookies;
  assert.ok(cookie.name==='__Host-family'&&cookie.secure&&cookie.httpOnly&&cookie.sameSite==='Lax');
  assert.ok(Math.abs(cookie.expires-Date.now()/1000-604800)<60);
  assert.equal(await page.evaluate(()=>document.cookie.includes('__Host-family')),false);
  assert.ok(gameLoads>0);
  console.log('Origin validated. Cookie accepted, hidden from JS, invitation fragment preserved.');
  await page.locator('#join').waitFor({state:'visible'});
  assert.equal(await page.locator('#race-title').textContent(),'Прятки');
  await page.locator('#join').tap();
  await page.waitForFunction(()=>document.getElementById('connection').textContent.includes('Ждём Винтера'));
  assert.deepEqual(upgrades,[{cookie:false,sameOrigin:true},{cookie:true,sameOrigin:true}]);
  console.log('Real game opened hide-and-seek invitation. WebKit joined the local WSS room.');
  await waitingRooms(page);
  process.env.FAMILY_ROOM=room;
  await page.goto('about:blank');
  await page.goto(origin+'/');
  // The family starts in the lobby of the yard. The flat for two is one tap further.
  await page.tap('#lobby-flat');
  await page.locator('#hall').waitFor({state:'visible'});
  const watch=await viewerLink(page);
  await page.tap('#invite-toggle');
  const lili=await waitingLink(page,'lili='+room);
  console.log('Authenticated root resolved the same family room. Invitation available before joining.');
  await viewOnly(watch,lili);
  await yardLinks(context,lili);
  await grownUp(context);
  const second=await page.goto(origin+'/index.html#duo='+token);
  assert.equal(second.status(),200);
  await page.locator('#join').waitFor({state:'visible'});
  assert.equal(await page.locator('#race-title').textContent(),'Догонялки');
  assert.equal(attempts.length,2);
  process.env.FAMILY_PASSWORD=fake+'-rotated';
  assert.equal((await page.reload()).status(),401);
  await page.locator('#key').waitFor({state:'visible'});
  assert.equal((await context.request.get(origin+'/game.js')).status(),401);
  assert.deepEqual(errors,[]);
  console.log('The session also opens chase invitations, and rotation locks the game again.');
}

try {
  await startRedis();
  await serve();
  await check();
} catch(error) {
  console.error({attempts,upgrades,errors,gameLoads});
  throw new Error(String(error.stack||error).replace(/[a-f0-9]{32,}/gi,'[hidden]').replaceAll(fake,'[hidden]'));
} finally {
  await browser?.close();
  relay?.shutdown();
  yards?.shutdown();
  http?.close();
  http?.closeAllConnections();
  if(redis?.pid && redis.exitCode===null) {
    const closed=once(redis,'close');
    redis.kill('SIGTERM');await closed;
  }
  await rm(directory,{force:true,recursive:true});
}
