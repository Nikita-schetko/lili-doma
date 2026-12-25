const {webkit}=require('./browser.cjs'),assert=require('assert');
const {alone}=require('./menu.cjs');
(async()=>{
 const b=await webkit.launch();
 try{
 const p=await b.newPage({viewport:{width:1024,height:768},isMobile:true,hasTouch:true});
 await p.goto('http://127.0.0.1:4175/');
 await alone(p,'start');
 for(let round=0;round<3;round++){
   const result=await p.evaluate(()=>{
     const {world,path,position,tick,status,nav}=liliTest;
     const spots=world.bones.map(b=>[b.room,b.x,b.z,nav.valid(b.x,b.z,.252)]);
     const boot=performance.now(),stats=world.renderer.info.render;
     let elapsed=0;
     for(let item=0;item<5;item++){
       const ps=path();
       if(!ps.length)throw Error('no path from '+JSON.stringify(position()));
       for(let target of ps){
         let j=0;
         while(status().count===item){
           const {x,z}=position(),d=Math.hypot(target.x-x,target.z-z);
           if(d<.061)break;
           if(j++>800)throw Error('stuck before '+JSON.stringify({target,x,z,spots,ps}));
           tick(1/60,(target.x-x)/d,(target.z-z)/d);elapsed++
         }
       }
     }
     return {spots,elapsed:elapsed/60,status:status(),performanceMs:performance.now()-boot,stats};
   });
   console.log(result);assert.equal(result.status.mode,'win');
   await p.waitForTimeout(490);if(!round)await p.screenshot({path:'preview/celebration.jpg',quality:91});
   if(round<2)await p.tap('#again');
 }
 }finally{await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1})
