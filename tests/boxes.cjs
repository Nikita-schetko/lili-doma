// Run against npm run debug. All rounds run through the real controller, navigation and bot.
const {webkit}=require('./browser.cjs');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await webkit.launch();
 try{
   const {hideouts,entrances,canTag}=await import('../src/race-rules.js');
   const p=await browser.newPage({viewport:{width:1024,height:768},hasTouch:true,isMobile:true});
   const errors=[];p.on('pageerror',e=>errors.push(e.message));
   await p.goto((process.env.BASE||'http://127.0.0.1:4175/')+'?hide=1');
   await p.tap('#practice-cat');await p.waitForSelector('#power:visible');
   assert(await p.evaluate(()=>!!window.liliTest),'Use npm run debug');
   const blocks=await p.evaluate(()=>liliTest.world.blocks);
   for (const [i,h] of hideouts.entries())assert(canTag({...h,y:.018},{...entrances[i],y:.018},blocks,true),'blocked hideout '+i);
   const result=await p.evaluate(({boxes,entrances})=>{
     const {chase,state:s,world,drive}=liliTest;
     const check=(yes,msg)=>{if(!yes)throw Error(msg)};
     const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
     let seed=912;
     const random=Math.random;
     Math.random=()=>((seed=1664525*seed+1013904223>>>0)/4294967296);
     let missed=0,nearest=Infinity,earliest=Infinity;
     let minutes=0,wins=0,losses=0,initialWins=0,tally=0;
     const nav=chase.nav(), start={x:0,z:-1.05};
     for(const a of [start,...entrances]){
       for(const b of entrances){
         const path=nav.path(a,[b]);
         check(path.length&&dist(path[path.length-1],b)<.22,'unreachable: '+JSON.stringify([a,b]));
         tally++;
       }
     }
     for(let tick=0;tick<6*boxes.length;tick++){
       const target=tick%boxes.length,fps=[20,30,60][Math.floor(tick/boxes.length)%3];
       const step=1/fps;
       if(tick)chase.rematch();
       Object.assign(s.p,entrances[target]);chase.frame(step,step);chase.ability();
       check(s.boxIndex===target,'incorrect hideout at '+target);
       let didSwap=false;
       for(let j=0;j<fps*63&&!chase.debug().ended;j++){
         chase.frame(step,step);
         const d=chase.debug();
         for(const box of boxes)if(!box.kind)nearest=Math.min(nearest,dist(box,s.other));
         check(!d.swapped||d.box!==target,'same box twice');
         if(tick>=2*boxes.length&&!didSwap&&d.checked>=1&&dist(s.p,s.other)<2.3&&d.ms<=54000&&d.ms>15000){
           chase.ability();didSwap=chase.debug().swapped;
           const box=s.boxIndex;chase.ability();check(box===s.boxIndex,'double swap')
         }
       }
       const end=chase.debug();
       check(end.ended,'match did not finish');
       if(end.tags===1)earliest=Math.min(earliest,(60000-end.ms)/1000);
       if(tick<2*boxes.length){if(end.tags===0)initialWins++}
       else{if(!didSwap)missed++;if(end.tags)losses++;else wins++}
       minutes+=(60000-end.ms)/60000
     }
     chase.rematch();
     for(let j=0;j<=370;j++)chase.frame(1/30,1/30);
     check(s.boxIndex>=0&&s.peek,'timeout did not choose a valid box');
     Math.random=random;
     return {paths:tally,nearest,earliest,missed,wins,losses,initialWins,minutes}
   },{boxes:hideouts,entrances});
   console.log(result);
   assert(result.nearest>.525&&result.wins>0&&result.earliest>3);
   // Play as Lili. A child following the nose hint must be able to reach
   // every bot-selected hiding place without walking through any furniture.
   await p.goto((process.env.BASE||'http://127.0.0.1:4175/')+'?hide=1');
   await p.tap('#practice');await p.waitForSelector('#counting');
   const rounds=await p.evaluate(()=>{
     const {chase,state:s,tick}=liliTest;
     const rounds=[];
     for(let round=0;round<16;round++){
       if(round)chase.rematch();
       const fps=[20,30,60][round%3],dt=1/fps;
       let elapsed=0;
       while(s.boxIndex<0&&elapsed<12.2){chase.frame(dt,dt);elapsed+=dt}
       if(s.boxIndex<0||elapsed>=12)throw Error('Bot missed its hiding place on round '+round);
       const box=s.boxIndex;
       let path=[];
       for(let frame=0;frame<fps*30&&!chase.debug().ended;frame++){
         chase.frame(dt,dt);
         if(chase.debug().ended)break;
         if(!chase.debug().sniff)chase.ability();
         if(!path.length)path=chase.trail();
         for(let n=0;n<3&&path.length;n++){
           const pt=path[0],x=pt.x-s.p.x,z=pt.z-s.p.z,d=Math.hypot(x,z);
           if(d<.055){path.shift();continue}
           tick(dt/3,x/d,z/d)
         }
       }
       const end=chase.debug();
       if(end.tags!==1)throw Error('Could not follow the trail to box '+box);
       rounds.push({box,hiddenAt:+elapsed.toFixed(1),foundIn:Math.ceil((60000-end.ms)/1000)})
     }
     return rounds
   });
   console.log('Winter hiding ·',rounds);
   const choices=entrances.filter(p=>p.kind||Math.hypot(p.x,p.z+3.55)>=2.5&&Math.hypot(p.x,p.z+1.05)>=2.5).length;
   for(let i=0;i+choices<=rounds.length;i+=choices)assert.equal(new Set(rounds.slice(i,i+choices).map(r=>r.box)).size,choices);
   assert(rounds.every((r,i)=>!i||r.box!==rounds[i-1].box));
   for(const [i,spot] of hideouts.entries()){
     if(spot.kind)assert(rounds.some(r=>r.box===i),'bot skipped '+spot.kind)
   }
   await p.goto((process.env.BASE||'http://127.0.0.1:4175/')+'?chase=1');
   await p.tap('#practice-cat');await p.waitForSelector('#power:visible');
   const chaseRound=await p.evaluate(()=>{
     const {chase,state:s,drive}=liliTest;
     const frame=()=>{chase.frame(1/60,1/60);drive(1/60)};
     for(let i=0;i<300&&chase.debug().tags===0;i++)frame();
     if(chase.debug().tags!==1)throw Error('Training dog never reached Winter');
     const a={...s.other},z=s.p.z;
     chase.ability();
     for(let i=0;i<95;i++)frame();
     const dogMoved=Math.hypot(a.x-s.other.x,a.z-s.other.z);
     const catMoved=s.p.z-z;
     for(let i=0;i<30*60&&!chase.debug().ended;i++)frame();
     return {dogMoved,catMoved,tags:chase.debug().tags}
   });
   console.log('Head start and sprint ·',chaseRound);
   assert.equal(chaseRound.dogMoved,0);assert(chaseRound.catMoved>4);
   assert.equal(chaseRound.tags,3);
   assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
