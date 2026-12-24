// Two bookmarks, separate WebKit sessions and real WebSockets. No game hooks.
const assert = require('node:assert/strict');
const {randomBytes} = require('node:crypto');
const {webkit} = require('./browser.cjs');

const base = new URL(process.env.BASE || 'http://127.0.0.1:4175/');
assert.ok(['localhost','127.0.0.1','[::1]'].includes(base.hostname) &&
  ['http:','https:'].includes(base.protocol) && !base.username && !base.password,
  'BASE must be a local game server');
const room = randomBytes(16).toString('hex');
const errors = [];
const visible = (p,sel) => p.locator(sel).waitFor({state:'visible'});
const hidden = (p,sel) => p.locator(sel).waitFor({state:'hidden'});
const text = (p,sel,re) => p.locator(sel).filter({hasText:re}).waitFor({state:'visible'});

async function player(browser,role) {
  const cat = role==='cat';
  const address = new URL((cat?'#winter=':'#lili=')+room,base);
  const page = await browser.newPage({
    viewport:{width:1024,height:768},deviceScaleFactor:1,isMobile:true,hasTouch:true,serviceWorkers:'block'
  });
  page.setDefaultTimeout(18000);
  await page.route('**/*',route => new URL(route.request().url()).origin===base.origin
    ? route.continue() : route.abort());
  page.on('pageerror',e=>errors.push(role+' '+e.message));
  page.on('crash',()=>errors.push(role+' crashed'));
  const state = {joins:0,move:null};
  page.on('websocket',ws=>{
    ws.on('framesent',({payload})=>{
      const m = JSON.parse(payload);
      if (m.t==='join') {
        if (m.room!==room || m.role!==role) errors.push('Wrong room or role for '+role);
        state.joins++;
        state.move=null;
      }
      if (m.t==='move') state.move=m;
    });
    ws.on('framereceived',({payload})=>{
      const {t}=JSON.parse(payload);
      if (t==='full'||t==='offline') errors.push(role+' '+t);
    });
  });
  async function enter(race=false) {
    // Force a fresh navigation even when only the fragment changed on exit.
    await page.goto('about:blank');
    await page.goto(address.href);
    await visible(page,cat?'#host':'#join');
    await page.evaluate(()=>document.fonts.ready);
    if (cat) {
      if (race) await page.tap('#race');
      await visible(page,(race?'#race':'#hide-seek')+'[aria-pressed="true"]');
    }
    await page.tap(cat?'#host':'#join');
  }
  return {page,enter,state,address};
}

async function movingClock(pages) {
  const seconds = () => Promise.all(pages.map(async p=>{
    const [m,s] = (await p.textContent('#seconds')).split(':').map(Number);
    return 60*m+s;
  }));
  const before = await seconds();
  await Promise.all(pages.map((p,i)=>p.waitForFunction(old=>{
    const [m,s] = document.getElementById('seconds').textContent.split(':').map(Number);
    return 60*m+s < old;
  },before[i],{timeout:6500})));
  const [a,b] = await seconds();
  assert.ok(a>0 && b>0 && Math.abs(a-b)<=1,'Both timers should advance in sync');
}

async function run(browser) {
  const lili = await player(browser,'dog'), winter = await player(browser,'cat');
  const dog = lili.page, cat = winter.page, pages = [cat,dog];
  function checkRound(mode) {
    const a = winter.state.move, b = lili.state.move;
    assert.ok(a && b,'Missing player updates');
    assert.equal(a.g,mode);
    assert.equal(b.g,mode);
    assert.equal(a.r,b.r);
    assert.deepEqual(errors,[]);
    return a.r;
  }

  await lili.enter();
  await text(dog,'#connection',/Ждём Винтера/);
  await winter.enter();
  await visible(dog,'#counting');
  await text(dog,'#countdown',/^(11|10|[1-9])$/);
  await cat.tap('#power[data-kind="box"]');
  await hidden(dog,'#counting');
  await visible(cat,'#watch');
  await dog.tap('#power[data-kind="sniff"]');
  await text(cat,'#tip',/взяла след/);
  await cat.tap('#woof');
  await text(dog,'#tip',/^Мяу/);
  const first = checkRound(1);
  // At the fixed tablet viewport the nearest lid is just through the doorway.
  await dog.waitForTimeout(275);
  await dog.touchscreen.tap(762,239);
  await Promise.all(pages.map(p=>text(p,'#result',/^Лили нашла!$/)));
  await Promise.all(pages.map(p=>p.tap('#rematch')));
  await visible(dog,'#counting');
  await visible(cat,'#power[data-kind="box"]');
  await text(dog,'#countdown',/^(11|10|[1-9])$/);
  assert.notEqual(checkRound(1),first,'Rematch did not create a new round');
  console.log('PASS · Lili first, hide and seek, touch capture and rematch');

  // Only Winter reloads. Lili must return to play without touching Join.
  const joins = winter.state.joins;
  assert.equal(new URL(cat.url()).hash,winter.address.hash);
  await cat.reload();
  await cat.tap('#host');
  await cat.tap('#power[data-kind="box"]');
  await hidden(dog,'#counting');
  await visible(cat,'#watch');
  await visible(dog,'#power[data-kind="sniff"]:enabled');
  await movingClock(pages);
  assert.ok(winter.state.joins>joins,'Winter did not reconnect');
  checkRound(1);
  await cat.tap('#woof');
  await text(dog,'#tip',/^Мяу/);
  console.log('PASS · Winter reload during rematch, automatic sync and live timers');

  await Promise.all(pages.map(async p=>{
    await p.tap('#pause');
    await p.tap('#home');
    await visible(p,'#duo');
  }));
  await winter.enter(true);
  await text(cat,'#connection',/Ждём Лили/);
  await lili.enter();
  await Promise.all(pages.map(p=>visible(p,'#tally')));
  await cat.tap('#power[data-kind="dash"]');
  await text(dog,'#tip',/ускорился/);
  await hidden(dog,'#counting');
  await movingClock(pages);
  checkRound(0);
  console.log('PASS · same bookmarks, Winter first, Lili follows into chase and sees dash');
}

(async()=>{
  const browser = await webkit.launch();
  try { await run(browser); } finally { await browser.close(); }
})().catch(error=>{console.error(error,errors); process.exitCode=1});
