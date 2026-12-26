// The monkey bars for three through the lobby and a real server, with real fingers on the buttons: the girl catches the
// next bar, Lili takes her shoe, a cat keeps his balance on the rail; the shoe is given back; two misses, down, and once
// more; one of them leaves. Debug build, about a minute and a half.
//   BASE=http://127.0.0.1:4175/ SHOTS=/folder node tests/yard-climb.cjs
const {chromium,webkit}=require('./browser.cjs'),assert=require('node:assert/strict');
const base=process.env.BASE||'http://127.0.0.1:4175/',shots=process.env.SHOTS,kind=process.env.ENGINE==='webkit'?webkit:chromium,home=Array.from({length:32},()=>'0123456789abcdef'[Math.floor(Math.random()*16)]).join('');
(async()=>{
  const browser=await kind.launch(kind===chromium?{args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']}:{}),errors=[];let step='start';const wait=ms=>new Promise(r=>setTimeout(r,ms));
  async function page(name,size){
    const c=await browser.newContext({viewport:{width:size[0],height:size[1]},deviceScaleFactor:1,isMobile:true,hasTouch:true}),p=await c.newPage();
    p.on('pageerror',e=>errors.push(name+': '+(e.stack||e.message)));p.on('console',m=>{if(m.type()==='error')errors.push(name+': '+m.text())});
    p.setDefaultTimeout(25000);await p.goto(base+'#yard='+home);await p.waitForFunction(()=>window.liliTest&&document.getElementById('loading').hidden);p.who=name;return p
  }
  const shot=async(p,name)=>{if(shots)await p.screenshot({path:shots+'/two-'+name+'.jpg',type:'jpeg',quality:86})};
  const state=p=>p.evaluate(()=>{const g=liliTest.outing.debug().walk.games.find('climb'),b=g.body('girl');return {my:g.my.on,shoe:g.shoe.by,on:Object.keys(g.on).map(h=>h+':'+g.on[h].stage),pos:g.on.girl?Math.round(g.on.girl.go):-1,a:g.on.girl?g.on.girl.a:0,A:g.on.girl?g.on.girl.A:0,n:g.on.girl?g.on.girl.n:0,y:b.y,x:b.x,z:b.z}});
  const put=(p,x,z)=>p.evaluate(([x,z])=>{const w=liliTest.outing.debug().walk,a=w.lead();w.stop();a.x=x;a.z=z},[x,z]);
  // Whoever knows how: her hand at the bar, the shoe over the nose, against the lean of the cat.
  const thumb=(p,on)=>p.evaluate(on=>{clearInterval(window.thumb);if(on)window.thumb=setInterval(()=>{
    const w=liliTest.outing.debug().walk,g=w.games.find('climb'),h=w.who==='cat'?w.skin:w.who,q=g.on[h];if(!q||g.my.on!=='up')return;
    if(h==='girl'){if(g.next()&&g.next().on)g.press()}else if(h==='dog'){if(q.stage==='snap'&&q.t>.3&&Math.abs(q.eye-q.x)<.12)g.press()}else if(q.stage==='dangle'?q.t>.4:q.push&&Math.abs(q.lean)>.15)g.pads().down(q.push>0?0:1)},16)},on);
  // A real finger on the yellow button at the moment when `when` is true in the page. tap() of a page would wait until the
  // button has stopped hopping: that is a second and a half too late.
  const poke=async p=>{const q=await p.locator('#yard-act').boundingBox();if(q)await p.touchscreen.tap(q.x+q.width/2,q.y+q.height/2)};
  const at=async(p,when)=>{await p.waitForFunction(when,null,{polling:'raf'});await poke(p)};
  const off=()=>{const g=liliTest.outing.debug().walk.games.find('climb'),q=g.on.girl;return !q||q.stage==='hang'&&q.t>.4&&q.mv>=q.step&&q.since>.4&&!q.skip&&q.u>.80&&q.u<.95||q.stage==='slip'&&q.t>.7};
  const until=async(f,what,ms=30000)=>{for(const t=Date.now();Date.now()-t<ms;){if(await f())return;await wait(120)}throw new Error('waited in vain: '+what)};
  try{
    const P=await Promise.all([page('Папа',[1024,768]),page('Аня',[390,844]),page('Соня',[1024,768])]),[a,b,c]=P,has=(p,...s)=>state(p).then(q=>s.some(k=>q.on.indexOf(k)>=0)),all=async(...s)=>{for(const p of P)if(!await has(p,...s))return false;return true};
    const join=async(p,h)=>{if(!await p.evaluate(()=>liliTest.social.showing()))await p.tap('#duo');if(await p.locator('#lobby-ask').isVisible()){await p.fill('#lobby-name',p.who);await p.tap('#lobby-ask .lobby-yellow')}
      const i=[2,0,1,3][h];await p.waitForFunction(i=>document.querySelectorAll('.lobby-seat')[i].dataset.state==='free',i);await p.locator('#lobby-seats .lobby-seat').nth(i).tap();await p.waitForFunction(()=>document.getElementById('hud').classList.contains('yard')&&!document.getElementById('yard-fade').classList.contains('on')&&!liliTest.outing.busy()&&liliTest.outing.party())};
    step='through the lobby';await join(a,0);await join(b,1);await join(c,2);await wait(3600);
    step='up the ladder';await put(a,11.5,3.95);await put(b,10.3,4.2);await put(c,12.5,3.3);await wait(700);await a.waitForFunction(()=>/Полезли/.test(document.getElementById('yard-act').textContent));await a.tap('#yard-act');await until(()=>all('girl:up'),'everybody sees her on the ladder');
    await until(()=>all('girl:hang'),'everybody sees her hang');
    // With a real finger: one bar after the other. On a slow machine it comes late, and she falls: then once more.
    let best=0;for(let i=0;i<14&&best<2;i++){
      await a.waitForFunction(()=>{const g=liliTest.outing.debug().walk.games.find('climb'),n=g.next();return g.my.on!=='up'||!!n&&n.on},null,{polling:'raf'});
      if((await state(a)).my!=='up'){await a.waitForFunction(()=>/Ещё раз|Полезли/.test(document.getElementById('yard-act').textContent));await a.tap('#yard-act');await until(()=>has(a,'girl:hang'),'up once more');continue}
      await poke(a);await wait(420);best=Math.max(best,(await state(a)).n)
    }assert(best>=2,'a finger on the button does not catch a bar: '+best);if((await state(a)).my!=='up'){await a.waitForFunction(()=>/Ещё раз|Полезли/.test(document.getElementById('yard-act').textContent));await a.tap('#yard-act')}
    await thumb(a,true);
    step='Lili below, a cat on top';await b.waitForFunction(()=>/Хвать/.test(document.getElementById('yard-act').textContent));await b.tap('#yard-act');await c.waitForFunction(()=>/Наверх/.test(document.getElementById('yard-act').textContent));await c.tap('#yard-act');
    await c.waitForSelector('#play-pads button:nth-child(2)',{state:'visible'});await c.tap('#play-pads button:nth-child(1)');await thumb(c,true);
    await until(()=>all('dog:snap','dog:leap'),'everybody sees Lili');await until(()=>all('cat:top'),'everybody sees the cat on top');
    await until(async()=>(await state(a)).a<0,'she turns round at the end');await wait(900);await thumb(a,false);await wait(1100);const q=await Promise.all(P.map(state));assert(q.every(s=>s.pos===q[0].pos&&s.a===q[0].a&&s.y>.3&&Math.abs(s.A-q[0].A)<.15),JSON.stringify(q));
    await thumb(a,true);await shot(a,'bars');await shot(b,'bars-lili');await shot(c,'bars-cat');
    step='the shoe';await thumb(b,true);await until(async()=>(await Promise.all(P.map(state))).every(s=>s.shoe==='dog'),'everybody sees the shoe go',40000);await thumb(b,false);await wait(300);await shot(a,'shoe');await a.tap('#jump');await until(async()=>!(await state(a)).my,'she is down again');await until(async()=>!(await state(b)).my,'Lili runs free');
    const d=await a.evaluate(()=>{const b=liliTest.outing.debug().walk.dog;return [b.x,b.z]});await put(a,d[0]+.7,d[1]+.5);await a.waitForFunction(()=>/туфлю/.test(document.getElementById('yard-act').textContent));await shot(a,'take');await a.tap('#yard-act');await until(async()=>(await Promise.all(P.map(state))).every(s=>!s.shoe),'everybody sees it back');
    step='two misses and once more';await a.waitForFunction(()=>/Полезли|Ещё раз/.test(document.getElementById('yard-act').textContent)||(()=>{const w=liliTest.outing.debug().walk;w.girl.x=11.5;w.girl.z=3.95})());await a.tap('#yard-act');await until(()=>all('girl:hang'),'she hangs there again');
    for(let i=0;i<12&&(await state(a)).my==='up';i++){await at(a,off);await wait(200)}assert.equal((await state(a)).my,'fly','two misses and she still hangs there');await wait(700);await shot(a,'down');await until(async()=>!(await state(b)).on.some(s=>/^girl/.test(s)),'Lili sees her fall');
    await a.waitForFunction(()=>/Ещё раз/.test(document.getElementById('yard-act').textContent)&&!document.getElementById('yard-act').hidden);await a.tap('#yard-act');await until(()=>all('girl:up','girl:reach','girl:hang'),'up again on every screen');await a.tap('#jump');
    step='one leaves';await c.context().close();P.pop();await wait(7000);for(const p of P){await until(async()=>!(await state(p)).on.some(s=>/^cat:(top|post)/.test(s)),p.who+': the cat without a player comes down',30000)}
    assert.deepEqual(errors,[]);console.log('PASS · the monkey bars for three, the shoe there and back, one leaves')
  }catch(e){console.error('FAILED at: '+step+'\n'+(e.stack||e)+'\n'+errors.join('\n'));process.exitCode=1}finally{await browser.close()}
})();
