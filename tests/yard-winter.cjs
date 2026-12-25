// Winter the cat in the yard with real taps on the debug build: his portrait,
// the ride on Lili, the snow from the spruce, a bench, the map, another season,
// the last picture and the way home, where nothing of him may stay on Lili.
//   SEASON=summer SIZE=390x844 ENGINE=webkit SHOTS=/folder node tests/yard-winter.cjs
const {chromium,webkit}=require('./browser.cjs'),assert=require('node:assert/strict');
const {alone}=require('./menu.cjs');
const base=process.env.BASE||'http://127.0.0.1:4175/',season=process.env.SEASON||'winter',shots=process.env.SHOTS;
const [width,height]=(process.env.SIZE||'1024x768').split('x').map(Number),kind=process.env.ENGINE==='webkit'?webkit:chromium;
(async()=>{
  const browser=await kind.launch(kind===chromium?{args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']}:{});
  const errors=[];let step='start';
  try{
    const p=await browser.newPage({viewport:{width,height},deviceScaleFactor:1,isMobile:true,hasTouch:true});
    p.on('pageerror',e=>errors.push(e.stack||e.message));
    p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
    p.setDefaultTimeout(15000);
    const shot=async name=>{if(shots)await p.screenshot({path:shots+'/tom-'+season[0]+width+'-'+name+'.jpg',type:'jpeg',quality:86})};
    const ready=()=>p.waitForFunction(()=>document.getElementById('hud').classList.contains('yard')&&!document.getElementById('yard-fade').classList.contains('on'));
    const run=(seconds,a=0,f=0)=>p.evaluate(([n,a,f])=>{const o=liliTest.outing;for(let i=0;i<n*30;i++)o.frame(1/30,{a,f,yaw:0,drag:false})},[seconds,a,f]);
    const state=()=>p.evaluate(()=>{const o=liliTest.outing.debug(),w=o.walk,t=w.tom,r=liliTest.world.renderer.info.render,box=e=>!!e&&e.offsetWidth>0;
      return {who:w.who,out:t.out,on:t.on,den:!!t.den,arc:!!t.arc,load:t.load,heap:!!t.heap&&t.heap.hit,cat:[w.cat.x,w.cat.y,w.cat.z],dog:[w.dog.x,w.dog.y,w.dog.z],season:o.season,
        jokes:t.pranks.filter(q=>q.done).map(q=>q.id),sitter:!!liliTest.outing.debug().yard.scene.getObjectByName('Sitter').parent.visible,
        voice:document.getElementById('hud').classList.contains('cat'),act:box(document.getElementById('yard-act'))?document.getElementById('yard-act').textContent:'',calls:r.calls,triangles:r.triangles}});
    // Where a point of the yard is on the screen.
    const at=(x,y,z)=>p.evaluate(q=>{const v=liliTest.outing.debug().yard.project(...q);return [v.x,v.y]},[x,y,z]);
    const press=async label=>{for(let i=0;i<30;i++){if((await state()).act===label){await p.tap('#yard-act');return}await run(.3)}assert.fail('no button «'+label+'», but «'+(await state()).act+'»')};
    // The ride is offered right beside Lili only: he goes up to her, again if she has wandered on.
    // Pigeons he has not hunted yet would come first, so for these seconds they count as hunted.
    const birds=was=>p.evaluate(was=>{const q=liliTest.outing.debug().walk.tom.pranks.find(q=>q.id==='birds'),old=q.done;q.done=was;return old},was);
    const ride=async()=>{
      const was=await birds(true);
      for(let i=0;i<60&&(await state()).act!=='Верхом!';i++){
        if(i%4===0)await p.evaluate(()=>{const w=liliTest.outing.debug().walk,d=w.dog,c=w.cat,r=Math.hypot(c.x-d.x,c.z-d.z)||1;w.send({x:d.x+(c.x-d.x)/r*.7,z:d.z+(c.z-d.z)/r*.7})});
        await run(.25)
      }
      await press('Верхом!');await birds(was)
    };
    // The other wishes change, and friends are among them: the test takes the joke it means.
    const joke=id=>p.evaluate(id=>{const w=liliTest.outing.debug().walk;for(const a of w.guests.everyone)a.known=true;for(const q of w.tom.pranks)q.was=q.done,q.done=q.id!==id;const v=w.tom.wish(true);for(const q of w.tom.pranks)q.done=q.was;for(const a of w.guests.everyone)a.known=false;w.send(v.at)},id);
    await p.goto(base+'?yard=1&season='+season);await p.waitForFunction(()=>window.liliTest);await ready();await run(3.4);
    let s=await state();assert(!s.out&&s.sitter&&!s.voice,'he watches from his window');const before=s;
    step='the portrait';
    await p.tap('#yard-cat');await run(1);s=await state();
    assert(s.who==='cat'&&s.out&&!s.sitter&&s.voice,JSON.stringify(s));await shot('out');
    console.log(season,width+'x'+height,'draws',before.calls,'→',s.calls,'triangles',before.triangles,'→',s.triangles);
    step='the stick';
    const from=s.cat;await run(1.6,0,1);s=await state();assert(Math.hypot(s.cat[0]-from[0],s.cat[2]-from[2])>2,'the stick moves the cat');await shot('run');
    await p.tap('#jump');await run(.35);s=await state();assert(s.cat[1]>.3,'the arrow makes him jump');await run(.8);
    step='the ride';
    assert.notEqual(await p.evaluate(()=>(liliTest.outing.debug().walk.wish()||{}).id),'ride','the ride is his first wish again');
    await ride();await run(2.6);s=await state();assert(s.on&&s.jokes.includes('ride'),JSON.stringify(s));
    await run(1.2,.3,1);await shot('ride');
    await p.tap('#woof');await run(.3);s=await state();assert(s.dog[1]>.12,'his voice makes Lili jump');await run(1.2);
    await press('Слезть');await run(1.4);s=await state();assert(!s.on&&s.cat[1]<.1);
    step='the spruce';
    await joke('den');await run(18);
    await press('На ёлку!');await run(3.2);s=await state();assert(s.den&&!s.arc,JSON.stringify(s));await shot('tree');
    // A finger on Lili is enough, there is no need to hit the button.
    for(let i=0;i<40;i++){await run(.25);if(await p.evaluate(()=>{const w=liliTest.outing.debug().walk,t=w.tom;return t.load>=1&&Math.hypot(w.dog.x-t.den.land.x,w.dog.z-t.den.land.z)<.35}))break}
    s=await state();const [lx,ly]=await at(s.dog[0],.35,s.dog[2]);
    await p.touchscreen.tap(lx,ly);await run(.35);await shot('fall');await run(.7);s=await state();assert(s.heap,'Lili is under the snow '+JSON.stringify(s));await shot('drift');
    // He and Lili are both in the picture, not behind the edge or a button.
    for(const [n,q] of [['the cat',await at(s.cat[0],s.cat[1]+.2,s.cat[2])],['Lili',await at(s.dog[0],.3,s.dog[2])]])assert(q[0]>width*.05&&q[0]<width*.95&&q[1]>height*.04&&q[1]<height*.9,n+' is at '+q.map(Math.round));
    await run(1.2);await shot('shake');await run(3);s=await state();assert(s.jokes.includes('den'));
    await run(.8,0,1);await run(2.6);s=await state();assert(!s.den&&s.cat[1]<.1,'the stick brings him down '+JSON.stringify(s));
    step='a bench';
    await joke('bench');await run(16);
    await press('Прыг!');await run(3);s=await state();assert(s.jokes.includes('bench')&&s.cat[1]>.4,JSON.stringify(s));await shot('bench');
    step='birds';
    await p.evaluate(()=>liliTest.outing.debug().walk.flock(3));await run(1);s=await state();assert.equal(s.jokes.length,4);await shot('done');
    step='the map';
    await p.tap('#atlas');await p.waitForSelector('#map-view:visible');await shot('map');
    assert(await p.evaluate(()=>document.getElementById('map-view').innerHTML.includes('#winter-icon')),'he is on the map');await p.tap('#close');
    step='the others';
    await p.tap('#yard-swap');s=await state();assert(s.who==='dog'&&!s.voice);await run(2,0,1);await p.tap('#yard-swap');s=await state();assert.equal(s.who,'girl');
    await run(5,.3,1);s=await state();await shot('three');assert(Math.hypot(s.cat[0]-s.dog[0],s.cat[2]-s.dog[2])<5,'he comes along');
    step='another season';
    await p.tap('#yard-cat');assert.equal((await state()).who,'cat');
    await p.tap('#pause');await p.tap('#yard-season button[aria-pressed=false]');await p.waitForFunction(was=>liliTest.outing.debug().season!==was,season);await ready();await run(1);
    s=await state();assert(s.who==='cat'&&s.out&&!s.sitter&&s.voice,'he is still played '+JSON.stringify(s));await shot('season');
    step='the way home';
    await ride();await run(2.6);assert((await state()).on);
    await p.evaluate(()=>{const o=liliTest.outing.debug();o.walk.count('toilet',o.walk.dog);o.event('leave')});await p.waitForSelector('#yard-over:visible');await p.waitForTimeout(400);await shot('end');
    await p.locator('#yard-card .cta').tap();await p.waitForFunction(()=>liliTest.state.mode==='free');await p.waitForTimeout(500);await shot('home');
    const home=await p.evaluate(()=>{let hair=0;liliTest.world.dog.root.traverse(o=>{if(o.name==='Winter')hair++});return {hair,seen:liliTest.world.cat().root.visible,scale:liliTest.world.cat().root.scale.x,voice:document.getElementById('hud').classList.contains('cat')}});
    assert(!home.hair&&!home.voice,'nothing of him stays on Lili '+JSON.stringify(home));
    step='out of a box';
    // In a box his tail is hidden. In the yard he has to have it back.
    await p.goto(base+'?hide=1&season='+season);await p.tap('#practice-cat');await p.waitForSelector('#power:visible');
    const tail=()=>p.evaluate(()=>liliTest.world.cat().root.getObjectByName('Tail').visible);
    await p.evaluate(()=>{const s=liliTest.state;s.boxIndex=0;s.peek=true});await p.waitForFunction(()=>!liliTest.world.cat().root.getObjectByName('Tail').visible);
    await p.tap('#pause');await p.tap('#home');await p.waitForFunction(()=>liliTest.state.mode==='menu');await p.waitForTimeout(150);
    await alone(p,'yard-start');await ready();await run(3.4);await p.tap('#yard-cat');await run(1);assert(await tail(),'he has lost his tail');await shot('tail');
    step='tidying up';
    // A cat has no hands: at the door the girl takes over.
    await p.evaluate(()=>{const w=liliTest.outing.debug().walk;w.mess={x:w.girl.x+2,z:w.girl.z};liliTest.outing.debug().event('leave')});await p.waitForTimeout(200);await run(.3);
    s=await state();assert.equal(s.who,'girl');assert.equal(s.act,'Убрать');
    assert.deepEqual(errors,[]);
    console.log('PASS · Winter in the yard',season,width+'x'+height,process.env.ENGINE||'chromium')
  }catch(e){
    console.error('FAILED at «'+step+'»',e.message.slice(0,700),errors.slice(0,3));process.exitCode=1;
  }finally{await browser.close()}
})();
