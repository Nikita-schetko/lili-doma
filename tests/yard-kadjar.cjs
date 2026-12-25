// The family car in a real browser: the map and a finger lead to it, all five
// jokes from the panel and from the yellow button, the whole ride with its horn,
// lamps and wipers, «Стоп», a pause and the way home in the middle of it, and
// the secrets kept for the next walk. BASE, SEASON, SHOTS, ENGINE, PORTRAIT as
// in yard-front.cjs.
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
    const shot=async name=>{if(shots)await p.screenshot({path:shots+'/'+(portrait?'p':'k')+season[0]+'-'+name+'.jpg',type:'jpeg',quality:86})};
    const ready=()=>p.waitForFunction(()=>!document.getElementById('yard-fade').classList.contains('on'));
    // The clock of the test: thirty frames a second, only the last one is drawn.
    const run=(seconds,f=0)=>p.evaluate(({n,f})=>{
      const o=liliTest.outing,R=liliTest.world.renderer,real=R.render;R.render=()=>{};
      try{for(let i=0;i<n*30;i++){if(i>=n*30-1)R.render=real;o.frame(1/30,{a:0,f,yaw:0,drag:false})}}finally{R.render=real}
    },{n:seconds,f});
    const state=()=>p.evaluate(()=>{
      const {walk,dash,yard}=liliTest.outing.debug(),c=walk.car,a=walk.action(),k=c.car;
      return {act:c.act(),riding:c.riding(),busy:walk.busy(),found:c.found(),yellow:a&&a.id,x:k.x,z:k.z,speed:k.speed,lights:k.lights,wipers:k.wipers,big:dash.showing(),
        girl:{x:walk.girl.x,z:walk.girl.z},dog:{x:walk.dog.x,z:walk.dog.z,y:walk.dog.y},camera:yard.camera.position.y,parents:[yard.girl.root.parent===yard.scene,liliTest.world.dog.root.parent===yard.scene]}
    });
    const said=()=>p.locator('#tip').textContent();
    const enter=async()=>{await alone(p,'yard-start');await p.waitForFunction(()=>document.getElementById('hud').classList.contains('yard'));await ready();await run(3.4)};
    const put=(x,z)=>p.evaluate(([x,z])=>{
      const {walk,yard}=liliTest.outing.debug();walk.stop();Object.assign(walk.girl,{x,z});Object.assign(walk.dog,{x:x+.7,z:z-.3,y:.018});
      const h=Math.atan2(-29.5-x,-11-z);walk.girl.heading=walk.dog.heading=h;yard.settle();yard.aim(h)
    },[x,z]);
    const saved=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('lili.3d.kadjar')||'[]'));
    // Plays a joke to its end, scrubs when asked to, and looks at it on the way.
    const play=async(id,seconds,look=[])=>{
      step=id;assert.equal((await state()).act,id);
      for(let t=0;t<seconds;t+=.5){
        await run(.5);const s=await state();
        if(look.includes(t))await shot(id+'-'+t);
        if(!s.act)return;
        if(s.yellow==='car-scrub'){assert(await p.isVisible('#yard-act'));await p.tap('#yard-act')}
      }
      assert.fail(id+' never ends')
    };
    await p.goto(base+'?season='+season);await p.waitForFunction(()=>document.getElementById('loading').hidden);await enter();

    step='map';await p.tap('#atlas');await p.waitForSelector('#map-view:visible');await shot('map-yard');
    await p.tap('#map-view [data-sheet="front"][role="tab"]');assert.equal(await p.locator('#map-view [aria-label="Наша машина"]').count(),1);await p.waitForTimeout(500);await shot('map');
    await p.locator('#map-view [aria-label="Наша машина"]').tap();await p.waitForFunction(()=>!liliTest.outing.debug().yard||document.getElementById('overlay').hidden);
    assert.match(await said(),/машин/);
    for(let i=0;i<60&&!await p.isVisible('#car-panel');i++)await run(1);
    await run(1.2);await p.waitForTimeout(600);await shot('panel');
    assert.equal(await p.locator('#car-panel button:visible').count(),5,'five jokes');
    const boxes=await p.evaluate(()=>['#car-panel button','#yard-act','#stick','#woof','#jump','#pause'].reduce((a,q)=>a.concat([...document.querySelectorAll(q)].filter(e=>e.offsetWidth).map(e=>{const r=e.getBoundingClientRect();return {q,x:r.left,y:r.top,X:r.right,Y:r.bottom}})),[]));
    boxes.forEach((a,i)=>{
      assert(a.x>=0&&a.y>=0&&a.X<=(portrait?390:1024)&&a.Y<=(portrait?844:768),a.q+' leaves the screen');
      if(a.q!=='#stick')assert(a.X-a.x>=43&&a.Y-a.y>=43,a.q+' is too small for a finger');
      boxes.slice(i+1).forEach(b=>assert(Math.min(a.X,b.X)-Math.max(a.x,b.x)<3||Math.min(a.Y,b.Y)-Math.max(a.y,b.y)<3,a.q+' covers '+b.q))
    });

    const tapJoke=async id=>{await p.tap('#car-panel [data-id="'+id+'"]')};
    await tapJoke('beep');await play('beep',14,[1.5]);
    assert.deepEqual(await saved(),['beep']);assert.equal(await p.locator('#car-news strong').textContent(),'Пик-пик!');await run(.5);await shot('secret');
    // The next one by the yellow button.
    step='yellow';await run(1);assert.equal((await state()).yellow,'car-trunk');await p.tap('#yard-act');await play('trunk',22,[3,5]);
    await run(1);await tapJoke('wash');await play('wash',26,[3,7]);
    await run(1);await tapJoke('disco');await play('disco',24,[4,7]);

    step='pause in the ride';await run(1);await tapJoke('ride');for(let i=0;i<20&&!(await state()).riding;i++)await run(.5);
    await run(8);await shot('ride');let s=await state();assert(s.riding&&s.speed>1&&!s.parents[0]&&!s.parents[1]);
    assert.equal(await p.locator('#car-ride button:visible').count(),4);assert(!await p.isVisible('#car-panel')&&!await p.isVisible('#stick')&&!await p.isVisible('#yard-act'));
    await p.tap('#car-wipers');await p.tap('#car-lights');await p.tap('#car-honk');await run(.3);
    assert.deepEqual(await p.evaluate(()=>{const c=liliTest.outing.debug().walk.car.ride();return [c.lights,c.wipers]}),[false,true]);
    await p.tap('#pause');const was=await state();await run(3);s=await state();assert(Math.hypot(s.x-was.x,s.z-was.z)<.01,'the car drives during the pause');await p.tap('#resume');
    await run(1);s=await state();assert(Math.hypot(s.x-was.x,s.z-was.z)>.5);

    step='stop';await p.tap('#car-stop');await p.waitForFunction(()=>!liliTest.outing.debug().walk.car.riding());await ready();await run(.6);await shot('stopped');
    s=await state();assert(!s.act&&s.x===-29.5&&s.z===-11&&s.parents[0]&&s.parents[1]&&s.dog.y<.1&&Math.hypot(s.girl.x+29.5,s.girl.z+11)<4.5,JSON.stringify(s));

    step='home from the ride';await run(3);if((await state()).big)await p.tap('#car-all .cta');
    await tapJoke('ride');for(let i=0;i<20&&!(await state()).riding;i++)await run(.5);await run(12);
    await p.tap('#pause');await p.tap('#yard-leave');await p.waitForFunction(()=>!document.getElementById('hud').classList.contains('yard'));await ready();
    assert(!await p.evaluate(()=>document.getElementById('hud').className.match(/car-/)),'the car stays on the page');
    assert.equal(await p.evaluate(()=>liliTest.world.dog.root.parent===liliTest.world.scene),true,'Lili is at home');await p.waitForTimeout(300);await shot('home');
    await p.tap('#home').catch(()=>{});

    step='the whole ride';await p.evaluate(()=>localStorage.setItem('lili.3d.kadjar','["beep","trunk","wash","disco","nonsense"]'));
    await p.reload();await p.waitForFunction(()=>document.getElementById('loading').hidden);await enter();await put(-26.4,-13);await run(.6);
    assert.equal(await p.locator('#car-panel .found').count(),4,'the secrets are remembered');
    // A finger on the car itself: the joke nobody has seen.
    const at=await p.evaluate(()=>{const v=liliTest.outing.debug().yard.project(-29.5,.8,-11);return [v.x,v.y]});
    await p.touchscreen.tap(at[0],at[1]);await run(.2);assert.equal((await state()).act,'ride','a finger on the car');
    const talk=new Set(),seen={};let worst=0;
    for(let t=0;t<110;t+=.5){
      await run(.5);s=await state();if(!s.act)break;
      talk.add(await said());worst=Math.max(worst,s.camera);
      if(s.riding&&t%4===2)await shot('way-'+String(t).padStart(3,'0'));
      const d=await p.evaluate(()=>liliTest.outing.debug().walk.car.ducks.on);if(d&&!seen.d){seen.d=1;await run(1.5);await p.tap('#car-honk');await shot('ducks')}
    }
    assert(!s.act,'the ride never ends');for(const w of ['Пристегнись!','Посмотри налево…','Посмотри направо…','Никого! Поехали!'])assert(talk.has(w),w+' was not said: '+[...talk].join(' | '));
    assert(seen.d&&[...talk].some(w=>/Уточки/.test(w))&&[...talk].some(w=>/Приехали/.test(w)));assert(worst<5,'the lens is at '+worst);
    s=await state();assert(s.found.length===5&&s.parents[0]&&s.parents[1]&&Math.abs(s.x+29.5)<1e-6);
    step='all secrets';await p.waitForFunction(()=>liliTest.outing.debug().dash.showing());await p.waitForTimeout(500);await shot('all');await p.tap('#car-all .cta');
    assert.equal((await saved()).length,5);await run(1);assert.equal(await p.locator('#car-panel .found').count(),5);
    assert.deepEqual(errors,[]);
    console.log('PASS · the map, five jokes, the ride, stop, pause and home, '+season+(portrait?', portrait':''))
  }catch(e){console.error('at',step,'\n'+errors.slice(0,4).join('\n'));throw e}
  finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
