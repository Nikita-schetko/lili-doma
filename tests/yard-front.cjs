// The street side in a real browser: makes friends with all eleven neighbours
// by the yellow button, then the album, the map, the picture, and a second walk
// on which everybody remembers Lili. BASE, SEASON, SHOTS, ENGINE as in yard.cjs.
const {chromium,webkit}=require('./browser.cjs'),assert=require('node:assert/strict');
const {alone}=require('./menu.cjs');
const base=process.env.BASE||'http://127.0.0.1:4175/',season=process.env.SEASON||'summer',shots=process.env.SHOTS;
const kind=process.env.ENGINE==='webkit'?webkit:chromium,portrait=process.env.PORTRAIT;
(async()=>{
  const browser=await kind.launch(kind===chromium?{args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']}:{});
  const errors=[];let step='start';
  try{
    const p=await browser.newPage({viewport:portrait?{width:390,height:844}:{width:1024,height:768},deviceScaleFactor:1,isMobile:true,hasTouch:true});
    p.on('pageerror',e=>errors.push(e.stack||e.message));
    p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
    p.setDefaultTimeout(20000);
    const shot=async name=>{if(shots)await p.screenshot({path:shots+'/'+(portrait?'p':'f')+season[0]+'-'+name+'.jpg',type:'jpeg',quality:86})};
    const ready=()=>p.waitForFunction(()=>!document.getElementById('yard-fade').classList.contains('on'));
    const run=seconds=>p.evaluate(n=>{const o=liliTest.outing;for(let i=0;i<n*30;i++)o.frame(1/30,{a:0,f:0,yaw:0,drag:false})},seconds);
    await p.goto(base+'?season='+season);await p.waitForFunction(()=>document.getElementById('loading').hidden);
    const enter=async()=>{await alone(p,'yard-start');await p.waitForFunction(()=>document.getElementById('hud').classList.contains('yard'));await ready();await run(3.4)};
    await enter();
    // All models are made while the player is still in the courtyard.
    await run(7);assert.equal(await p.evaluate(()=>liliTest.outing.debug().yard.company.left()),0,'everybody is here');
    const ids=await p.evaluate(()=>liliTest.outing.debug().walk.guests.everyone.map(a=>a.id));assert.equal(ids.length,11);
    for(const id of ids){
      step=id;
      // Start a few steps away instead of crossing the whole yard each time.
      await p.evaluate(id=>{
        const {walk,nav,yard}=liliTest.outing.debug(),a=walk.guests.find(id),q=a.ground||a;walk.stop();
        for(let r=3;r<7;r+=.5)for(let k=0;k<12;k++){
          const x=q.x+Math.sin(k*.52)*r,z=q.z+Math.cos(k*.52)*r;
          if(nav.valid(x,z,.3)&&nav.valid(x+.6,z,.3)&&nav.clear({x,z},{x:q.x+Math.sin(k*.52)*.8,z:q.z+Math.cos(k*.52)*.8})){
            Object.assign(walk.girl,{x,z});Object.assign(walk.dog,{x:x+.6,z,y:.018});yard.settle();yard.aim(Math.atan2(q.x-x,q.z-z));return}
        }
      },id);
      await run(.8);await shot(id+'-1');
      let n=1,late=0;
      for(let i=0;i<70;i++){
        const s=await p.evaluate(id=>{
          const w=liliTest.outing.debug().walk,g=w.guests,a=g.find(id),o=w.action();
          return {known:a.known,busy:w.busy(),label:o&&o.label,mine:!!o&&(['pull','reply'].includes(o.id)||o.at===a||o.at===a.ground||id==='borya'&&['reach','gift'].includes(o.id))}
        },id);
        if(s.known)break;
        assert(i<69,id+' is still a stranger, '+JSON.stringify(s));
        // The calm button (steady.js) keeps its last picture for a moment while she stands: wait for the new one, not for ever.
        if(s.mine&&(await p.locator('#yard-act').textContent()).trim()!==s.label&&late++<12){await run(.4);continue}
        if(s.mine){late=0;assert.equal((await p.locator('#yard-act').textContent()).trim(),s.label);await p.tap('#yard-act');await run(1.1);if(n<5)await shot(id+'-'+ ++n)}
        else{await p.evaluate(id=>{const w=liliTest.outing.debug().walk,g=w.guests,a=g.find(id);if(!w.busy()&&!w.ordered()&&!(g.playing()&&!g.wish()))w.send(g.wish()?g.wish().at:g.beside(a.ground||a))},id);await run(1)}
      }
      await run(.3);await shot(id+'-friend');await run(5)
    }
    step='album';await run(4);
    assert.match(await p.locator('#friends').textContent(),/11/);
    await p.tap('#friends');await p.waitForTimeout(400);await shot('album');
    assert.equal(await p.evaluate(()=>liliTest.outing.debug().circle.showing()),true);
    await p.keyboard.press('Escape');assert.equal(await p.evaluate(()=>liliTest.outing.debug().circle.showing()),false);
    step='map';await p.tap('#atlas');await p.waitForSelector('#map-view:visible');await shot('map');await p.tap('#close');
    step='picture';
    await p.evaluate(()=>{const {walk}=liliTest.outing.debug(),q=walk.guests.party;walk.stop();Object.assign(walk.girl,{x:q.x,z:q.z});Object.assign(walk.dog,{x:q.x+.7,z:q.z,y:.018})});
    await run(.5);
    for(let i=0;i<20;i++){const l=await p.evaluate(()=>{const o=liliTest.outing.debug().walk.action();return o&&o.id});if(l==='photo')break;await run(1)}
    assert.equal((await p.locator('#yard-act').textContent()).trim(),'Сфотографироваться');
    await p.tap('#yard-act');await p.waitForFunction(()=>liliTest.outing.debug().mode==='photo');await ready();
    await p.waitForFunction(()=>liliTest.outing.debug().circle.showing());await p.waitForTimeout(900);await shot('photo');
    await p.getByText('Гуляем дальше',{exact:true}).last().tap();await p.waitForFunction(()=>!liliTest.outing.debug().mode);await ready();await run(1);await shot('after');
    step='next walk';
    await p.tap('#pause');await p.tap('#yard-leave');await p.waitForFunction(()=>!document.getElementById('hud').classList.contains('yard'));await ready();
    await p.reload();await p.waitForFunction(()=>document.getElementById('loading').hidden);await enter();
    assert.equal(await p.evaluate(()=>liliTest.outing.debug().walk.guests.known().length),11,'friends are remembered');
    assert.deepEqual(errors,[]);
    console.log('PASS · eleven friends, album, map, picture, '+season)
  }catch(e){console.error('at',step,'\n'+errors.slice(0,4).join('\n'));throw e}
  finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
