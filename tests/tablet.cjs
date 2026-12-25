const {webkit}=require('./browser.cjs'),assert=require('assert');
const {alone,openAlone}=require('./menu.cjs');
(async()=>{
 const b=await webkit.launch(),errors=[];
 try{
 const page=await b.newPage({isMobile:true,hasTouch:true,viewport:{width:768,height:1024},deviceScaleFactor:1});
 page.setDefaultTimeout(10500);
 page.on('pageerror',e=>errors.push(e.message));page.on('console',e=>{if(e.type()==='error')errors.push(e.text())});
 const shot=async(name)=>page.screenshot({path:'preview/'+name+'.jpg',quality:92});
 const tap=async id=>page.locator('#'+id).tap();
 const pos=()=>page.evaluate(()=>window.liliTest&&[liliTest.status(),liliTest.position()]);
 await page.goto('http://127.0.0.1:4175/');await page.evaluate(()=>document.fonts.ready);await shot('portrait');
 await tap('help');await tap('ok');await tap('sound');await alone(page,'start');await shot('portrait-play');
 await page.keyboard.down('w');await page.waitForTimeout(460);await page.keyboard.up('w');console.log('key',await pos());
 await tap('woof');await tap('jump');await page.waitForTimeout(150);await shot('leap');console.log('jump',await pos());
 await page.waitForTimeout(760);await tap('pause');await tap('resume');
 const j=await page.locator('#stick').boundingBox();await page.mouse.move(j.x+j.width*.1,j.y+j.height*.58);
 await page.mouse.down();await page.waitForTimeout(500);await page.mouse.up();console.log('joystick',await pos());
 await page.mouse.move(484,375);await page.mouse.down();await page.mouse.move(124,352,{steps:7});await page.mouse.up();await page.waitForTimeout(430);await shot('orbit');
 await page.setViewportSize({width:1024,height:768});
 for (const room of ['lounge','hall','bath','wc','passage','kitchen','balcony','playroom']){
   if(await page.locator('#win').isVisible())break;
   await tap('atlas');const selector='[data-room="'+room+'"]';
   await page.locator(selector).tap();
   console.log('goto',room,await pos());
   const expected={lounge:'Гостиная',hall:'Прихожая',bath:'Ванная',wc:'Туалет',passage:'Коридор',kitchen:'Кухня',balcony:'Балкон',playroom:'Детская'}[room];
   await page.waitForFunction(t=>document.getElementById('room').textContent===t||!document.getElementById('win').hidden,expected);
   await page.waitForTimeout(room==='passage'?1800:1490);
   console.log(await pos(),await page.locator('#count').innerText());
   if(room==='hall'||room==='kitchen'||room==='balcony')await shot('route-'+room);
 }
 await page.waitForSelector('#win:not([hidden])');
 await shot('end');await tap('roam');await tap('pause');await tap('home');await alone(page,'start');
 assert.equal(await page.locator('#count').innerText(),'0');
 await tap('atlas');await page.locator('[data-room="lounge"]').tap();
 await page.waitForFunction(()=>document.querySelector('#count').textContent==='1');await page.waitForTimeout(350);
 await page.reload();await openAlone(page);assert.equal((await page.locator('#hunt').innerText()).trim(),'Найдено 1 из 5');assert(!/Продолжить/.test(await page.locator('#lobby').innerText()));
 await alone(page,'start');assert.equal(await page.locator('#count').innerText(),'1');
 assert.equal(await page.locator('#sound').getAttribute('aria-pressed'),'false');assert.deepEqual(errors,[]);
 console.log('All rooms and UI, free mode, repeat, save and sound OK')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
