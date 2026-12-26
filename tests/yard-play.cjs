// A complete walk with real taps on the debug build: every chore, the map, the
// swap, the pause menu, the season and the way back into the flat.
const {chromium,webkit}=require('./browser.cjs'),assert=require('node:assert/strict');
const {alone}=require('./menu.cjs');
const base=process.env.BASE||'http://127.0.0.1:4175/',season=process.env.SEASON||'winter',shots=process.env.SHOTS;
const kind=process.env.ENGINE==='webkit'?webkit:chromium;
(async()=>{
  const browser=await kind.launch(kind===chromium?{args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']}:{});
  const errors=[];let step='start';
  try{
    const p=await browser.newPage({viewport:{width:1024,height:768},deviceScaleFactor:1,isMobile:true,hasTouch:true});
    p.on('pageerror',e=>errors.push(e.stack||e.message));
    p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
    p.setDefaultTimeout(15000);
    const shot=async name=>{if(shots)await p.screenshot({path:shots+'/play-'+season[0]+'-'+name+'.jpg',type:'jpeg',quality:86})};
    const text=id=>p.locator('#'+id).textContent();
    const ready=()=>p.waitForFunction(()=>!document.getElementById('yard-fade').classList.contains('on'));
    // Skip ahead in game time instead of waiting for it.
    const run=seconds=>p.evaluate(n=>{const o=liliTest.outing;for(let i=0;i<n*30;i++)o.frame(1/30,{a:0,f:0,yaw:0,drag:false})},seconds);
    await p.goto(base+'?season='+season);
    await p.waitForFunction(()=>document.getElementById('loading').hidden);
    step='from the hall';
    await alone(p,'free');
    await p.evaluate(()=>{const s=liliTest.state;Object.assign(s.p,{x:0,z:3.9});s.yaw=Math.PI;s.heading=0;s.resetCamera=true;liliTest.location()});
    await p.waitForSelector('#go-out:visible');await shot('door');
    await p.tap('#go-out');await p.waitForFunction(()=>document.getElementById('hud').classList.contains('yard'));await ready();
    await run(3);
    const state=()=>p.evaluate(()=>{const w=liliTest.outing.debug().walk;return {tasks:w.tasks.map(t=>[t.id,t.have,t.done]),wish:w.wish(),who:w.who,act:w.act,girl:[w.girl.x,w.girl.z],lights:w.lights,mess:!!w.mess,bag:w.bag}});
    step='stick';
    const before=(await state()).girl;
    const b=await p.locator('#stick').boundingBox();
    await p.mouse.move(b.x+b.width/2,b.y+b.height/2);await p.mouse.down();await p.mouse.move(b.x+b.width/2,b.y+6,{steps:4});
    await p.waitForTimeout(900);await p.mouse.up();
    const after=(await state()).girl;
    assert(Math.hypot(after[0]-before[0],after[1]-before[1])>.5,'the stick moves the girl');
    step='map';
    await p.tap('#atlas');await p.waitForSelector('#map-view:visible');await shot('map');
    assert(await p.locator('#map-view [role=button]').count()>=6);await p.tap('#close');
    const fits={toilet:['Убрать','Выбросить','К кустику'],sniff:['Понюхать'],water:['Налить воды'],ball:['Бросить мячик','Бросить снежок'],tree:['Зажечь ёлку'],friends:['Можно погладить?','Погладить','Понюхаться','Тихо постоять','Гавкнуть','Лили, голос!','Лили, пой!','Кис-кис!','Тяни!','Подпевать','Достать мячик','Отдать мячик']};
    const seen=new Set();
    // Between the errands the bubble also calls her to the hill, the snowman and the sweets. She passes them by.
    for(let i=0;i<240;i++){
      const s=await state();
      if(s.wish.id==='home')break;
      step=s.wish.id+' '+s.wish.icon;
      // Her own voice comes before the first errand.
      if(s.wish.voice){await p.tap('#woof');await run(6);continue}
      const label=await p.locator('#yard-act').isVisible()?await text('yard-act'):'';
      // The girl strokes a neighbour: that takes its time.
      if(!label&&s.act==='guest'){await run(2);continue}
      // Somebody else may stand nearer than the neighbour whom the bubble means: him she passes by.
      const near=s.wish.id!=='friends'||await p.evaluate(()=>{const w=liliTest.outing.debug().walk,q=w.wish(),l=w.lead();return !q||!q.at||Math.hypot(q.at.x-l.x,q.at.z-l.z)<2.4});
      if(near&&(fits[s.wish.id]||[]).includes(label)){
        await p.tap('#yard-act');await run(1.2);
        if(!seen.has(label)){seen.add(label);await shot('do-'+s.wish.id+'-'+seen.size)}
        await run(s.wish.id==='friends'?1:9);
      }else if(s.wish.id==='pigeons'){
        await p.evaluate(()=>{const w=liliTest.outing.debug().walk;w.send(w.wish().at)});await run(6)
      }else{
        // The bubble shows the way, a tap on the ground would follow it.
        if(!i){await p.tap('#chores');await run(.5);await shot('trail')}
        await p.evaluate(()=>{const w=liliTest.outing.debug().walk;w.send(w.wish().at)});await run(s.wish.id==='friends'?4:11)
      }
    }
    step='all done';
    let s=await state();assert(s.tasks.every(t=>t[2]),JSON.stringify(s.tasks));
    step='swap';
    await p.tap('#yard-swap');assert.equal((await state()).who,'dog');await run(1);await shot('as-lili');
    await p.tap('#woof');await p.tap('#jump');await run(1.4);
    await p.tap('#yard-swap');assert.equal((await state()).who,'girl');
    step='pause';
    await p.tap('#pause');await p.waitForSelector('#yard-season:visible');await shot('pause');
    await p.tap('#how');await p.waitForSelector('#yard-card:visible');await shot('guide');await p.locator('#yard-card .cta').tap();
    step='home';
    for(let i=0;i<20&&(await state()).wish.id!=='home';i++)await run(4);
    await p.evaluate(()=>{const w=liliTest.outing.debug().walk;w.send(w.wish().at)});await run(26);
    assert.equal(await text('yard-act'),'Домой');await p.tap('#yard-act');await run(2.5);
    await p.waitForSelector('#yard-over:visible');await p.waitForTimeout(400);await shot('end');
    await p.locator('#yard-card .cta').tap();
    await p.waitForFunction(()=>liliTest.state.mode==='free');await ready();await p.waitForTimeout(300);await shot('back');
    assert.equal(await p.locator('#hud').evaluate(e=>e.classList.contains('yard')),false);
    assert(await p.isVisible('#fetch'),'toys are back');
    assert.equal(await p.evaluate(()=>liliTest.world.dog.root.parent===liliTest.world.scene),true,'Lili is back in the flat');
    step='bones survive a walk';
    await p.tap('#pause');await p.tap('#home');await alone(p,'start');
    await p.evaluate(()=>{const t=liliTest,b=t.world.bones[0];Object.assign(t.state.p,{x:b.x,z:b.z});t.tick(.016,0,0)});
    assert.equal(await text('count'),'1');
    await p.tap('#pause');await p.tap('#home');await alone(p,'yard-start');await p.waitForFunction(()=>document.getElementById('hud').classList.contains('yard'));await ready();
    step='season';
    await p.tap('#pause');await p.tap('#yard-season button[aria-pressed=false]');await p.waitForFunction(o=>liliTest.outing.debug().season!==o,season);await ready();await run(3);await shot('other-season');
    await p.tap('#pause');await p.tap('#yard-leave');await p.waitForFunction(()=>liliTest.state.mode==='play');
    assert.equal(await text('count'),'1');
    assert.deepEqual(errors,[]);
    console.log('PASS · '+season+' walk from the hall to the hall, '+seen.size+' kinds of help, bones kept')
  }catch(e){console.error('at',step,'\n'+errors.slice(0,4).join('\n'));throw e}
  finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
