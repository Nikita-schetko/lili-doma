// Both animals can start a duet in practice. The instrument is silent outside
// the offline graph, including in systems where headless WebKit plays sound.
const {webkit}=require('./browser.cjs');
const assert=require('node:assert/strict');
const base='http://127.0.0.1:4175/';
(async()=>{
 const b=await webkit.launch(),errors=[];
 try{
   for(const cat of [true,false]){
     const p=await b.newPage({isMobile:true,hasTouch:true,viewport:{width:1024,height:768}});
     p.setDefaultTimeout(16000);
     p.on('pageerror',err=>errors.push(err.message));
     await p.goto(base+'?walk=1');
     await p.tap(cat?'#practice-cat':'#practice');
     await p.waitForSelector('#play-object[data-action=guitar]');
     await p.tap('#play-object');
     const duet=()=>p.locator('#tip').filter({hasText:/дуэт/i}).waitFor();
     await duet();
     await p.waitForTimeout(336);
     if(process.env.W)await p.screenshot({path:process.env.W+'/practice-'+(cat?'cat':'dog')+'.jpg',quality:92});
     await p.waitForSelector('#play-object[data-action=guitar]');
     await p.locator('#tip').filter({hasText:/дуэт/i}).waitFor({state:'hidden'});
     await p.keyboard.press('KeyX');await duet();
     await p.close();
     console.log('PASS · two practice duets led by '+(cat?'Winter':'Lili'))
   }
   const p=await b.newPage();
   await p.goto(base);
   const result=await p.evaluate(async()=>{
     if(window.AudioContext||window.webkitAudioContext)throw Error('Testing requires offline-only audio');
     const results=[];
     for(const notes of [['bass'],['treble'],['bass','treble']]){
       const ctx=new OfflineAudioContext(1,15600,24000);
       window.AudioContext=function(){return ctx};
       LiliAudio.unlock();
       for(const key of notes)LiliAudio.play(key,0);
       const data=(await ctx.startRendering()).getChannelData(0);
       const peak=Math.max(...data.map(Math.abs));
       let crossings=0;
       for(let i=1;i<4200;i++)if(data[i-1]<=0&&data[i]>0)crossings++;
       results.push({notes,peak,crossings})
     }
     return results
   });
   console.log(result);
   assert(result.every(r=>r.peak>.01&&r.peak<.99));
   assert(result[1].crossings>result[0].crossings);
   assert.deepEqual(errors,[])
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
