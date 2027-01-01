// One continuous visit, from the real landing page, with no debug API.
// BASE=http://127.0.0.1:4175/ ENGINE=webkit SIZE=390x844 SHOTS=... node tests/home-day.cjs
const {chromium,webkit}=require('./browser.cjs'),{alone}=require('./menu.cjs'),assert=require('node:assert/strict');
const kind=process.env.ENGINE==='webkit'?webkit:chromium;
const [width,height]=(process.env.SIZE||'1024x768').split('x').map(Number);
const base=process.env.BASE||'http://127.0.0.1:4175/',shots=process.env.SHOTS;
(async()=>{
 const browser=await kind.launch(kind===chromium?{args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']}:{}),errors=[];
 const p=await browser.newPage({viewport:{width,height},isMobile:true,hasTouch:true});
 p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 p.setDefaultTimeout(48000);
 const wait=ms=>new Promise(r=>setTimeout(r,ms));
 const shot=async n=>{if(shots)await p.screenshot({path:shots+'/'+width+'-'+n+'.jpg',quality:87,type:'jpeg'})};
 async function choose(title,id){
   console.log('menu → '+title);
   await p.tap('#play-open');
   const card=p.locator('#play-cards button',{hasText:title});await card.waitFor();await card.scrollIntoViewIfNeeded();await card.tap();
   await p.waitForSelector(id);await wait(1050)
 }
 async function exit(selector){
   await p.tap(selector);await p.waitForSelector('#play-open:visible');await wait(420);
   for(const sel of ['#cake','#spa-panel','#paint','#art-studio','#art-magic','#hud.den-on'])assert(!await p.isVisible(sel),'stuck in '+sel)
 }
 const act='#hud.den-on #yard-act',pad=i=>p.locator('#play-pads button').nth(i).tap();
 try{
   await p.goto(base);await p.waitForSelector('#loading',{state:'hidden'});await alone(p,'free');
   await choose('Лови блин!','#cake');await p.tap('[data-bake="i0"]');await shot('bowl');await exit('[data-bake="exit"]');
   await choose('Наш домик',act);await pad(0);await wait(360);await pad(1);await wait(1500);await shot('den');await exit(act);
   await choose('Салон красоты Лили','#spa-panel');await p.tap('#spa-ears');await wait(910);await shot('ears');await exit('#spa-exit');
   await choose('Дорисуй за мной','#paint');await p.tap('#paint-mode-2');await p.waitForSelector('#paint-sheet');
   const r=await p.locator('#paint-sheet').boundingBox();await p.touchscreen.tap(r.x+r.width*.41,r.y+r.height*.36);
   await p.tap('#paint-lamp');await p.waitForSelector('#paint-jump');await wait(1200);await shot('show');
   await p.tap('#paint-pencil');await exit('#paint-close');
   await choose('Рисовать за столом','#art-pad');
   await p.tap('#art-tool-2');await p.tap('#art-wax-3');await p.tap('#art-pad');
   await p.waitForSelector('#art-save:enabled');await shot('studio');await exit('#art-close');
   await choose('Рисовать за столом','#art-pad');await p.waitForSelector('#art-save:enabled');
   await p.tap('#art-undo');await p.waitForSelector('#art-save:disabled');await exit('#art-close');
   await choose('Лови блин!','#cake');await exit('[data-bake="exit"]');
   assert.deepEqual(errors,[]);console.log('PASS · all four games, studio draft and back to the kitchen on one page, '+width+'×'+height)
 }catch(e){await shot('failure');console.error(e.message,errors.slice(0,3));process.exitCode=1}
 finally{await browser.close()}
})()
