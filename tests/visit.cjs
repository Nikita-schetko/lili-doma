const {webkit}=require('./browser.cjs'),assert=require('node:assert/strict');
const {alone}=require('./menu.cjs');
(async()=>{
 const {child}=(await import('../build.mjs')).family(),caught=child?child+', ты поймала все три лапки!':'Ты поймала все три лапки!';
 const b=await webkit.launch();
 try{
   const p=await b.newPage({viewport:{width:1024,height:768},hasTouch:true,isMobile:true});
   const errors=[];
   p.on('pageerror',e=>{errors.push(e.message);console.error(e)});
   p.setDefaultTimeout(14000);
   const url='http://127.0.0.1:4175/';
   const key='lili.3d.save.1';
   const read=()=>p.evaluate(k=>localStorage.getItem(k),key);
   await p.goto(url);await alone(p,'start');await p.tap('#pause');await p.tap('#home');
   const before=await read();assert(before);
   for(const [room,label] of [['kitchen','Кухня'],['playroom','Детская']]){
     await p.goto(url+'?room='+room);await p.waitForSelector('#fetch:visible');
     assert.equal(await p.locator('#room').innerText(),label);
     for(const [width,height] of [[1024,768],[768,1024],[890,790]]){
       await p.setViewportSize({width,height});await p.waitForTimeout(570);
       await p.screenshot({path:'preview/visit-'+room+width+'.jpg',quality:93});
     }
     if(room==='kitchen'){
       for(const [x,y,text] of [[243,138,'Поймай три'],[509,222,'Есть!'],[385,602,'Осталась'],[548,412,caught]]){
         await p.touchscreen.tap(x,y);
         await p.waitForFunction(t=>document.getElementById('tip').textContent.startsWith(t),text);
         await p.waitForTimeout(475);
       }
       console.log('Projector and all three taps OK');
     }
     await p.tap('#pause');await p.tap('#home');
     assert.equal(await read(),before);
     console.log(room,'OK');
   }
   assert.deepEqual(errors,[]);
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
