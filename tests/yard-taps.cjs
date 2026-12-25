// Fingers in the yard, in a real browser: a door means the door and not the
// ground behind the house, a neighbour who walks is caught up with, a second tap
// calls nothing off, Lili may be tapped in the middle of a game, and a button
// works while the other thumb holds the stick. BASE, SHOTS as in yard-front.cjs.
const {chromium}=require('./browser.cjs'),assert=require('node:assert/strict');
const {alone}=require('./menu.cjs');
const base=process.env.BASE||'http://127.0.0.1:4175/',shots=process.env.SHOTS;
(async()=>{
  const browser=await chromium.launch({args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']}),errors=[];let step='start';
  try{
    const context=await browser.newContext({viewport:{width:1024,height:768},deviceScaleFactor:1,isMobile:true,hasTouch:true}),p=await context.newPage();
    p.on('pageerror',e=>errors.push(e.stack||e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});p.setDefaultTimeout(20000);
    const shot=async name=>{if(shots)await p.screenshot({path:shots+'/t-'+name+'.jpg',type:'jpeg',quality:86})};
    const run=seconds=>p.evaluate(n=>{
      const o=liliTest.outing,R=liliTest.world.renderer,real=R.render;R.render=()=>{};
      try{for(let i=0;i<n*30;i++){if(i>=n*30-1)R.render=real;o.frame(1/30,{a:0,f:0,yaw:0,drag:false})}}finally{R.render=real}
    },seconds);
    const put=(x,z,tx,tz)=>p.evaluate(([x,z,tx,tz])=>{
      const {walk,yard}=liliTest.outing.debug(),h=Math.atan2(tx-x,tz-z);walk.stop();
      Object.assign(walk.girl,{x,z,heading:h});Object.assign(walk.dog,{x:x+Math.cos(h)*.8,z:z-Math.sin(h)*.8,y:.018,heading:h});yard.settle();yard.aim(h)
    },[x,z,tx,tz]);
    const on=(x,y,z)=>p.evaluate(([x,y,z])=>{const v=liliTest.outing.debug().yard.project(x,y,z);return [v.x,v.y,v.front]},[x,y,z]);
    const tap=async(x,y,z)=>{const [X,Y,front]=await on(x,y,z);assert(front&&X>0&&X<1024&&Y>0&&Y<768,'off the screen '+[X,Y]);await p.touchscreen.tap(X,Y)};
    const at=()=>p.evaluate(()=>{const {walk}=liliTest.outing.debug(),a=walk.action();return {x:walk.girl.x,z:walk.girl.z,act:walk.act,busy:walk.busy(),order:walk.ordered(),yellow:a&&a.id,label:a&&a.label}});
    const said=()=>p.locator('#tip').textContent();
    await p.goto(base+'?season=summer');await p.waitForFunction(()=>document.getElementById('loading').hidden);
    await alone(p,'yard-start');await p.waitForFunction(()=>document.getElementById('hud').classList.contains('yard')&&!document.getElementById('yard-fade').classList.contains('on'));await run(3.4);

    // Doors 5 and 1, and the wall between, with cats and cars behind the house.
    step='doors';
    const doors=await p.evaluate(()=>liliTest.outing.debug().nav.blocks.length&&[[-7.3,4.9,-12.3,4.9],[8.6,26,8.6,31.1],[-7.3,20,-12.3,20]]);
    for(const [x,z,tx,tz] of doors){
      await put(x,z,tx,tz);await run(.6);await tap(tx,1.1,tz);await run(6);const q=await at();
      assert(Math.hypot(q.x-tx,q.z-tz)<2.2,'the door at '+[tx,tz]+' led to '+[q.x.toFixed(1),q.z.toFixed(1)])
    }
    // A wall is no window.
    await put(-26.4,-2,-20.3,-2);await run(.6);await tap(-20.3,1.2,-2);assert(!/Винтер/.test(await said()));

    // From the album, from the far side of the yard: whoever walks is caught up with.
    step='album';
    for(const id of ['vjuga','puf','graf','baton']){
      await put(-10.6,43,-10.6,50);await run(.5);await p.tap('#friends');await p.tap('#yard-album [data-id="'+id+'"]');assert.match(await said(),/Идём/);
      let met=false;for(let i=0;i<70&&!met;i++){await run(.5);met=await p.evaluate(id=>{const w=liliTest.outing.debug().walk;return w.act==='guest'&&Math.hypot(w.guests.find(id).x-w.dog.x,w.guests.find(id).z-w.dog.z)<3},id)}
      assert(met,id+' was not met');await run(.2)
    }
    // Two quick taps on the same dog.
    step='double tap';
    for(const id of ['graf','borya']){
      // Graf goes for a walk with his person: ask where he is only now.
      await p.evaluate(()=>liliTest.outing.debug().walk.stop());await run(6);
      const q=await p.evaluate(id=>{const a=liliTest.outing.debug().walk.guests.find(id);return {x:a.x,z:a.z}},id);
      await put(q.x+2.4,q.z-.6,q.x,q.z);await run(.4);
      const body=()=>p.evaluate(id=>{const {walk,yard}=liliTest.outing.debug(),a=walk.guests.find(id),v=yard.project(a.x,.3,a.z);return [v.x,v.y]},id);
      let v=await body();await p.touchscreen.tap(v[0],v[1]);await run(.4);v=await body();await p.touchscreen.tap(v[0],v[1]);
      let ok=false;for(let i=0;i<60&&!ok;i++){await run(.3);ok=await p.evaluate(id=>liliTest.outing.debug().walk.guests.greeted.has(id),id)}
      assert(ok,'the second tap called '+id+' off')
    }
    // The stick: every tap is a pull, also one on Lili herself.
    step='tug';
    // The girl strokes him, it is Lili who pulls: see girl-friends.js.
    await p.evaluate(()=>{const w=liliTest.outing.debug().walk;w.stop();w.swap('dog')});await run(3);
    {
      const q=await p.evaluate(()=>{const a=liliTest.outing.debug().walk.guests.find('graf');return {x:a.x,z:a.z}});await put(q.x+1.5,q.z-.8,q.x,q.z);await run(.5);
      await p.evaluate(()=>liliTest.outing.debug().seek('graf'));
      let pulls=0,done=false;
      for(let i=0;i<60&&!done;i++){
        await run(.4);const s=await at();
        if(s.yellow==='pull'){await tap(...await p.evaluate(()=>{const d=liliTest.outing.debug().walk.dog;return [d.x,.45,d.z]}));if(++pulls===2)await shot('tug')}
        done=await p.evaluate(()=>{const a=liliTest.outing.debug().walk.guests.find('graf');return a.known&&!a.byCat})
      }
      assert(done&&pulls>2,'ten taps on Lili do not pull: '+pulls)
    }
    // Hints speak about what goes on.
    step='hint';await run(8);
    await p.evaluate(()=>{const w=liliTest.outing.debug().walk;w.stop()});
    {
      const q=await p.evaluate(()=>{const a=liliTest.outing.debug().walk.guests.find('puf');return {x:a.x,z:a.z}});await put(q.x+1.4,q.z,q.x,q.z);await p.evaluate(()=>liliTest.outing.debug().seek('puf'));
      let s;for(let i=0;i<40;i++){await run(.4);s=await at();if(s.yellow==='reply')break}
      assert.equal(s.yellow,'reply');await p.tap('#chores');assert.equal(await said(),'Гавкни столько же раз!');
      const n=await p.evaluate(()=>liliTest.outing.debug().walk.guests.bubble().count);
      await tap(...await p.evaluate(()=>{const d=liliTest.outing.debug().walk.dog;return [d.x,.45,d.z]}));await run(.3);
      assert((await at()).act!=='pet','Lili is petted instead of barking');
      // After the only bark of a short answer the bubble stays for half a second.
      if(n===1)await run(.5);
      assert.notEqual(await p.evaluate(()=>(liliTest.outing.debug().walk.guests.bubble()||{}).count),n)
    }
    // One thumb on the stick, the other hand on a button.
    step='two fingers';await p.evaluate(()=>{const w=liliTest.outing.debug().walk;w.stop();w.swap('girl')});await run(12);await put(-1,-6,-1,-12);await run(.5);
    const cdp=await context.newCDPSession(p),mid=q=>p.evaluate(q=>{const r=document.querySelector(q).getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2}},q);
    const stick=await mid('#stick'),jump=await mid('#jump'),swap=await mid('#yard-swap');stick.y-=30;
    const two=async b=>{
      await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{...stick,id:1}]});
      await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{...stick,id:1},{...b,id:2}]});
      await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[{...stick,id:1}]});await p.waitForTimeout(80);
      await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
    };
    await p.evaluate(()=>{window.jumps=0;document.getElementById('jump').addEventListener('click',()=>window.jumps++)});
    await two(jump);await p.waitForTimeout(400);assert.equal(await p.evaluate(()=>window.jumps),1,'a second finger does not press');
    await two(swap);await p.waitForTimeout(400);assert.equal(await p.evaluate(()=>liliTest.outing.debug().walk.who),'dog','pressed twice or never');
    await p.tap('#jump');assert.equal(await p.evaluate(()=>window.jumps),2,'one finger presses once');
    assert.deepEqual(errors,[]);console.log('PASS · doors, walking neighbours, second taps, games on Lili, two hands')
  }catch(e){console.error('at',step,'\n'+errors.slice(0,4).join('\n'));throw e}
  finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
