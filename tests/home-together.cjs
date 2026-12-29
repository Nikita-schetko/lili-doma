// Normal local build, no test API, no special links. Start together in the yard,
// visit every activity in the same apartment, leave in different orders.
const {chromium,webkit}=require('./browser.cjs'),assert=require('node:assert/strict');
const engine=process.env.ENGINE==='webkit'?webkit:chromium;
const base=process.env.BASE||'http://127.0.0.1:4175/',shots=process.env.SHOTS;
assert(['localhost','127.0.0.1'].includes(new URL(base).hostname));
(async()=>{
 const b=await engine.launch(engine===chromium?{args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']}:{});
 const pages=[],errors=[],delay=n=>new Promise(y=>setTimeout(y,n)),log=console.log;
 const both=cb=>Promise.all(pages.map(cb));
 const shot=async(p,name)=>{if(shots)await p.screenshot({path:shots+'/'+name+'.jpg',type:'jpeg',quality:88})};
 const start=async(p,name)=>{
  await p.tap('#play-open');
  const c=p.locator('#play-cards button',{hasText:name});await c.waitFor();await c.scrollIntoViewIfNeeded();await c.tap();
 };
 const ensure=async(sel)=>both(p=>p.waitForSelector(sel));
 try{
  for(const [width,height] of [[1024,768],[390,844]]){
   const p=await b.newPage({viewport:{width,height},isMobile:true,hasTouch:true});pages.push(p);
   p.setDefaultTimeout(55000);p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
  }
  const [a,d]=pages;
  await both(async(p,i)=>{
   await p.goto(base);await p.waitForSelector('#loading',{state:'hidden'});
   assert(await p.evaluate(()=>!window.liliTest));
   if(!await p.isVisible('#lobby'))await p.tap('#duo');
   await p.fill('#lobby-name',i?'Папа':'Соня');await p.tap('#lobby-ask .lobby-yellow');
   const seat=p.locator('#lobby-seats .lobby-seat').nth(i?0:2);
   await p.waitForFunction(i=>document.querySelectorAll('.lobby-seat')[i]?.dataset.state==='free',i?0:2);
   await seat.tap();await p.waitForSelector('#hud.yard #pause');await p.waitForSelector('#yard-fade.on',{state:'hidden'});
   await delay(700);await p.tap('#pause');await p.tap('#yard-leave');
   await p.waitForSelector('#hud:not(.yard) #play-open');await p.waitForSelector('#yard-fade.on',{state:'hidden'});
  });
  log('Joined');await delay(1500);
  await start(a,'Лови блин!');await a.waitForSelector('#cake');await delay(950);
  await start(d,/Помочь с блинами|Лови блин/);await ensure('#cake-team svg:nth-child(2)');await delay(1200);
  await d.tap('[data-bake="i1"]');await a.tap('[data-bake="i0"]');await delay(900);await shot(a,'bowl-shared');await shot(d,'bowl-helper');
  await a.tap('[data-bake="exit"]');await delay(700);await d.tap('[data-bake="exit"]');await ensure('#play-open');log('Pancakes');
  await both(p=>start(p,'Наш домик'));await ensure('#hud.den-on #yard-act');await delay(800);
  await both((p,i)=>p.locator('#play-pads button').nth(i).tap());
  await ensure('#play-pads button:nth-child(3)');await delay(1650);
  await a.locator('#play-pads button').nth(2).tap();await delay(650);await d.locator('#play-pads button').nth(2).tap();
  await ensure('#play-pads button[aria-label="Сменить игрушку"]');await delay(1250);await shot(a,'tent-shared');
  await both(p=>p.tap('#hud.den-on #yard-act'));await ensure('#play-open');log('Fort');
  await start(a,'Салон красоты Лили');await d.waitForSelector('#yard-act:has-text("В ванну!")');await delay(750);
  await d.tap('#yard-act');await ensure('#spa-friends svg:nth-child(2)');await a.tap('#spa-ears');await delay(1480);await shot(a,'foam-shared');
  await d.tap('#spa-shake');await ensure('#spa-head:has-text("Сотри")');await delay(700);
  await d.tap('#spa-exit');await ensure('#play-open');log('Bath');
  await start(a,'Дорисуй за мной');await a.tap('#paint-mode-1');await delay(900);
  await start(d,'Дорисуй за мной');await ensure('#paint-sheet');
  await both(async(p,i)=>{const r=await p.locator('#paint-sheet').boundingBox();await p.touchscreen.tap(r.x+r.width*(i?.58:.42),r.y+r.height*.35)});
  await delay(850);await a.tap('#paint-lamp');await a.waitForSelector('#paint-jump');await delay(1000);await a.tap('#paint-jump');
  await both(p=>p.tap('#paint-close'));await ensure('#play-open');log('Drawing');
  await start(d,'Лови блин!');await d.waitForSelector('#cake');await d.tap('[data-bake="exit"]');await ensure('#play-open');
  assert.deepEqual(errors,[]);log('PASS · two screens through all four activities, no debug hooks');
 }catch(e){
  console.error(String(e.stack).slice(0,990),errors.slice(0,2));process.exitCode=1;
  await both((p,i)=>shot(p,'probe-fail'+i).catch(()=>{}))
 }finally{await b.close()}
})()
