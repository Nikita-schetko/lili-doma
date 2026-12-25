const {webkit}=require('./browser.cjs'),assert=require('node:assert/strict');
const {alone}=require('./menu.cjs');
(async()=>{
 const browser=await webkit.launch();
 const issues=[];
 try{
   const p=await browser.newPage({viewport:{width:1024,height:768},hasTouch:true,isMobile:true});
   p.on('pageerror',e=>{issues.push(e.message);console.error(e)});
   p.on('console',e=>{if(e.type()==='error'){issues.push(e.text());console.error(e.text())}});
   p.setDefaultTimeout(23000);
   if(process.env.LEGACY)await p.addInitScript(()=>{
     const original=HTMLCanvasElement.prototype.getContext;
     HTMLCanvasElement.prototype.getContext=function(n,...args){return n==='webgl2'?null:original.call(this,n,...args)}
   });
   const shot=async n=>p.screenshot({path:'preview/'+n+'.jpg',quality:94});
   const state=async()=>p.evaluate(()=>window.liliTest?[liliTest.position(),liliTest.toys.state(),liliTest.toys.targets().map(t=>[t.id,liliTest.nav.valid(t.x,t.z,.3)])]:document.querySelector('#packed').innerText);
   const take=async()=>{await p.waitForSelector('#toss:visible');await p.waitForTimeout(840);console.log('carry',await state())};
   const pack=async n=>{
     await p.tap('#fetch');
     await p.waitForFunction(n=>document.getElementById('packed').innerText===String(n),n);
     console.log('basket',await state());
   };
   await p.goto('http://127.0.0.1:4175/');await alone(p,'free');
   console.log('start',await state());await shot('toys');
   await p.tap('#woof');await p.waitForTimeout(663);
   await p.tap('#atlas');await shot('toy-map');await p.tap('#close');
   await p.touchscreen.tap(630,420);await take();await shot('duck');
   await p.tap('#woof');await p.waitForTimeout(700);
   await p.tap('#atlas');await shot('home-map');await p.tap('#close');
   await p.tap('#toss');await p.waitForTimeout(1040);
   assert(!await p.locator('#toss').isVisible());
   await p.tap('#fetch');await take();await pack(1);
   for(const [i,room,name] of [[2,'kitchen','rope'],[3,'playroom','bunny']]){
     await p.tap('#atlas');await p.tap('[data-room="'+room+'"]');
     await take();await shot(name);await pack(i);
   }
   await shot('toys-win');
   await p.tap('#fetch');
   assert.equal(await p.locator('#packed').innerText(),'0');
   for(const i of [1,2,3]){
     await p.tap('#fetch');await take();await pack(i);
   }
   await p.tap('#pause');await p.tap('#home');await alone(p,'start');
   assert(!await p.locator('#fetch').isVisible());
   assert.equal(await p.locator('#count').innerText(),'0');
   assert.deepEqual(issues,[]);
   console.log('Fetch, throw, pack, map and replay OK');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

