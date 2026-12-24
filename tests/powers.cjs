// End-to-end touch controls through two real WebSocket clients. No game hooks.
const {webkit}=require('./browser.cjs');
const assert=require('node:assert/strict');
const base=process.env.BASE||'http://127.0.0.1:4175/';
const opts={viewport:{width:1024,height:768},deviceScaleFactor:1,isMobile:true,hasTouch:true};
const errors=[];
const shot=(p,name)=>p.screenshot({path:'preview/'+name+'.jpg',quality:93});
const visible=(p,s)=>p.locator(s).waitFor({state:'visible'});
const gone=(p,s)=>p.locator(s).waitFor({state:'hidden'});
const wait=(p,fn)=>p.waitForFunction(fn,null,{timeout:18000});
(async()=>{
 const b=await webkit.launch();
 try{
   const load=async url=>{
     const p=await b.newPage(opts);
     p.setDefaultTimeout(18000);
     p.on('pageerror',e=>{console.error(e);errors.push(e.message)});
     if(process.env.LEGACY)await p.addInitScript(()=>{
       const old=HTMLCanvasElement.prototype.getContext;
       HTMLCanvasElement.prototype.getContext=function(type,...a){return type==='webgl2'?null:old.call(this,type,...a)}
     });
     await p.goto(url);await p.waitForSelector('#invite');await p.evaluate(()=>document.fonts.ready);
     return p
   };
   const cat=await load(base+'?hide=1');
   await shot(cat,'powers-lobby');
   const join=async hide=>{
     await cat.tap('#host');
     const link=await cat.inputValue('#invite-url');
     assert.equal(link.endsWith('&hide'),hide);
     const dog=await load(link);
     await dog.tap('#join');await Promise.all([cat,dog].map(p=>visible(p,'#hud')));
     return dog
   };
   let dog=await join(true);
   await visible(dog,'#counting');
   await wait(dog,()=>document.querySelector('#countdown').textContent==='11');
   assert(!await dog.isVisible('#race-banner'));
   await shot(dog,'powers-count');
   await visible(cat,'#power');await shot(cat,'powers-hide');
   assert(!await dog.isVisible('#stick'));
   await cat.tap('#power');
   await gone(dog,'#counting');await visible(cat,'#watch');await visible(dog,'#power');
   assert.equal(await cat.textContent('#power-label'),'Переезд');
   assert(!await cat.isEnabled('#power'));assert(!await dog.isVisible('#tally'));
   await shot(cat,'powers-box');
   await cat.tap('#watch');
   await wait(cat,()=>document.querySelector('#room').textContent.startsWith('Лили'));
   await cat.tap('#watch');await dog.tap('#power');await dog.waitForTimeout(410);
   assert(!await dog.isEnabled('#power'));await shot(dog,'powers-nose');
   await wait(cat,()=>document.querySelector('#tip').textContent.includes('взяла след'));
   await cat.tap('#woof');await wait(dog,()=>document.querySelector('#tip').textContent.startsWith('Мяу'));
   await dog.waitForTimeout(275);await shot(dog,'powers-peek');
   // Check the first box exactly as a seven-year-old would, by touching the lid.
   await dog.touchscreen.tap(762,239);
   await wait(dog,()=>document.querySelector('#race-banner').textContent==='Нашла!');
   await shot(dog,'powers-found');
   await Promise.all([cat,dog].map(p=>visible(p,'#finish')));
   for(const p of [cat,dog]){
     assert.equal(await p.textContent('#result'),'Лили нашла!');await p.tap('#rematch')
   }
   await visible(dog,'#counting');await visible(cat,'#power');
   // A gift in the hallway is visible through the open door of the lounge.
   await cat.touchscreen.tap(497,273);
   await wait(cat,()=>document.querySelector('#room').textContent.includes('Винтер · Прихожая'));
   await gone(dog,'#counting');await cat.locator('#power:enabled').waitFor();
   await cat.tap('#power');await gone(cat,'#power');
   await wait(dog,()=>document.querySelector('#tip').textContent.includes('сменил тайник'));
   assert(!String(await cat.textContent('#room')).includes('Прихожая'));
   await shot(cat,'powers-swapped');
   console.log('Hiding, counting, peek, nose, touch capture, rematch, hallway and single swap OK');
   for(const p of [cat,dog]){await p.tap('#pause');await p.tap('#home')}
   await dog.close();await cat.tap('#duo');await cat.tap('#lobby-flat');await cat.tap('#race');
   dog=await join(false);await visible(cat,'#power');
   await shot(cat,'powers-sprint');await cat.keyboard.press('Shift');
   await wait(dog,()=>document.getElementById('tip').textContent.includes('ускорился'));
   assert(!await cat.isEnabled('#power'));await cat.waitForTimeout(380);await shot(cat,'powers-dash');
   await wait(cat,()=>document.querySelector('#room').textContent==='Прихожая');
   await cat.tap('#pause');const text=await cat.textContent('#power-time');
   await cat.waitForTimeout(1150);assert.equal(await cat.textContent('#power-time'),text);
   await cat.tap('#resume');await cat.locator('#power:enabled').waitFor();
   await cat.tap('#power');await wait(dog,()=>document.querySelector('#tip').textContent.includes('ускорился'));
   assert.deepEqual(errors,[]);
   console.log('Online sprint, pause, cooldown, touch and keyboard OK')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
