const {webkit}=require('./browser.cjs'),assert=require('node:assert/strict');
const {alone}=require('./menu.cjs');
(async()=>{
 const b=await webkit.launch();
 try{
   const page=await b.newPage({viewport:{width:1024,height:768},hasTouch:true,isMobile:true});
   const errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   page.on('console',e=>{if(e.type()==='error')errors.push(e.text())});
   page.setDefaultTimeout(12000);
   await page.goto('http://127.0.0.1:4175/');
   await alone(page,'free');await page.waitForTimeout(360);
   await page.touchscreen.tap(532,302);
   await page.waitForFunction(()=>document.getElementById('tip').textContent==='Лили танцует!');
   await page.waitForTimeout(960);
   await page.screenshot({path:'preview/dance.jpg',quality:93});
   await page.waitForTimeout(1300);await page.tap('#fetch');
   await page.waitForSelector('#toss:visible');await page.waitForTimeout(1140);
   await page.tap('#woof');await page.waitForTimeout(475);
   await page.screenshot({path:'preview/bubbles.jpg',quality:94});
   assert.deepEqual(errors,[]);console.log('Dancing and squeaky duck OK');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

