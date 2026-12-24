const {webkit}=require('./browser.cjs');
const assert=require('node:assert/strict');
const base=new URL(process.env.BASE||'http://127.0.0.1:4175/');
assert(['127.0.0.1','localhost'].includes(base.hostname));
(async()=>{
 const b=await webkit.launch();
 const errors=[];
 const p=await b.newPage({viewport:{width:1024,height:768},isMobile:true,hasTouch:true});
 p.on('pageerror',e=>errors.push(e.message));
 const shot=async n=>{if(process.env.W)await p.screenshot({path:process.env.W+'/'+n+'.jpg',quality:93})};
 const wait=sel=>p.waitForSelector(sel,{timeout:18000});
 const step=n=>wait('#trick-state[data-step="'+n+'"]');
 const begin=async game=>{
   await p.tap('#toybox');await p.tap('#toy-'+game);
   await wait('#trick-state[data-game="'+game+'"]')
 };
 try{
   p.setDefaultTimeout(18000);
   await p.goto(base.href+'?walk=1');
   await p.tap('#practice');
   await begin('balloon');
   await wait('#trick-hit:enabled');
   await p.waitForTimeout(750);await shot('balloon-first');
   // Tap the balloon at floor level without using the action button.
   await p.touchscreen.tap(704,550);
   await step(1);await step(2);
   console.log('PASS · touch on balloon and automatic return by Winter');
   await p.tap('#trick-hit:enabled');await step(3);
   await p.waitForTimeout(694);await shot('balloon-flight');
   await step(4);
   await p.tap('#pause');await p.waitForTimeout(1100);
   assert.equal(await p.getAttribute('#trick-state','data-step'),'4');await p.tap('#resume');await step(4);
   await p.tap('#trick-hit:enabled');await step(6);
   await p.tap('#trick-hit:enabled');await step(7);
   await p.tap('#trick-hit:enabled');await step(0);
   await p.tap('#trick-stop');
   console.log('PASS · pause, return, celebration, restart and exit');
   await begin('mouse');await wait('#trick-hit:enabled');
   await p.touchscreen.tap(580,185);await step(1);await step(2);
   console.log('PASS · tap clockwork mouse and partner follows');
   await p.setViewportSize({width:768,height:1024});await shot('mouse-portrait');
   await begin('tower');await wait('#trick-hit:enabled');
   await p.tap('#trick-hit');await step(2);await p.tap('#trick-hit:enabled');
   await step(4);await p.tap('#trick-hit:enabled');await step(5);
   await p.waitForTimeout(1200);await shot('tower-portrait');
   await p.tap('#jump');await step(6);await p.waitForTimeout(411);await shot('jump-tower');
   console.log('PASS · build together and topple by jumping');
   await p.setViewportSize({width:390,height:844});
   await p.tap('#toybox');await shot('toy-phone');
   await p.tap('#toy-balloon');await step(0);await shot('balloon-phone');
   await p.tap('#toybox');await p.tap('#toy-guitar');
   await p.locator('#tip').filter({hasText:/дуэт/i}).waitFor();
   assert.deepEqual(errors,[]);
   console.log('PASS · touch menu in portrait, switch to guitar')
 }catch(e){await shot('practice-error');console.error(errors);throw e}
 finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
