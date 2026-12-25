const {webkit}=require('./browser.cjs'),assert=require('node:assert/strict');
const {alone}=require('./menu.cjs');
(async()=>{
 const b=await webkit.launch();
 try{
   const p=await b.newPage({viewport:{width:1024,height:768},isMobile:true,hasTouch:true});
   const errors=[];p.on('pageerror',e=>errors.push(e.message));
   await p.goto('http://127.0.0.1:4175/');await alone(p,'free');
   const read=()=>p.evaluate(()=>{
     const {state:s,world}=liliTest;
     const {x,y,z}=world.camera.position;
     return {x:s.p.x,z:s.p.z,yaw:s.yaw,heading:s.heading,behind:Math.cos(s.yaw+s.heading-Math.PI),eye:[x,y,z],follow:s.follow,room:s.room}
   });
   const shoot=async n=>{await p.waitForTimeout(300);console.log(n,await read());await p.screenshot({path:'preview/camera-'+n+'.jpg',quality:92})};
   await p.keyboard.down('d');await p.waitForFunction(()=>liliTest.state.p.z>.34);await p.keyboard.up('d');
   await shoot('hall');let s=await read();
   assert(Math.abs(s.x)<.12&&s.behind>.99&&s.room==='hall');
   await p.keyboard.down('a');await p.waitForFunction(()=>liliTest.state.p.x>2.7);await p.keyboard.up('a');
   await shoot('turn');s=await read();assert(s.behind>.99&&s.room==='passage');
   await p.mouse.move(651,341);await p.mouse.down();await p.mouse.move(301,380,{steps:7});await p.mouse.up();
   await p.waitForTimeout(1100);assert((await read()).behind<.1);
   await p.tap('#center');await p.waitForTimeout(1250);assert((await read()).behind>.99);
   await p.tap('#pause');await p.tap('#camera-mode');await p.tap('#resume');
   const angle=(await read()).yaw;await p.keyboard.down('d');await p.waitForTimeout(510);await p.keyboard.up('d');
   s=await read();assert(!s.follow&&Math.abs(s.yaw-angle)<.001);
   await p.reload();await alone(p,'free');assert(!(await read()).follow);
   assert.deepEqual(errors,[]);console.log('turn through doorway, manual orbit, recenter and free mode OK');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
