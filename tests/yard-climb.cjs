// The monkey bars for three through the lobby and a real server: the girl hangs there, Lili takes her shoe, a
// cat walks on top; the shoe is given back; one of them leaves. Debug build, about a minute.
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
  const state=p=>p.evaluate(()=>{const g=liliTest.outing.debug().walk.games.find('climb'),b=g.body('girl');return {my:g.my.on,shoe:g.shoe.by,on:Object.keys(g.on).map(h=>h+':'+g.on[h].stage),pos:g.on.girl?Math.round(g.on.girl.pos):-1,y:b.y,x:b.x}});
  const put=(p,x,z)=>p.evaluate(([x,z])=>{const w=liliTest.outing.debug().walk,a=w.lead();w.stop();a.x=x;a.z=z},[x,z]);
  const thumb=(p,on)=>p.evaluate(on=>{clearInterval(window.thumb);if(on)window.thumb=setInterval(()=>{const g=liliTest.outing.debug().walk.games.find('climb'),q=g.gauge();if(q&&q.value>q.from+.02&&q.value<q.to-.02)g.press()},16)},on);
  const until=async(f,what,ms=30000)=>{for(const t=Date.now();Date.now()-t<ms;){if(await f())return;await wait(120)}throw new Error('waited in vain: '+what)};
  try{
    const P=await Promise.all([page('Папа',[1024,768]),page('Аня',[390,844]),page('Соня',[1024,768])]),[a,b,c]=P,has=(p,...s)=>state(p).then(q=>s.some(k=>q.on.indexOf(k)>=0)),all=async(...s)=>{for(const p of P)if(!await has(p,...s))return false;return true};
    const join=async(p,h)=>{if(!await p.evaluate(()=>liliTest.social.showing()))await p.tap('#duo');if(await p.locator('#lobby-ask').isVisible()){await p.fill('#lobby-name',p.who);await p.tap('#lobby-ask .lobby-yellow')}
      const i=[2,0,1,3][h];await p.waitForFunction(i=>document.querySelectorAll('.lobby-seat')[i].dataset.state==='free',i);await p.locator('#lobby-seats .lobby-seat').nth(i).tap();await p.waitForFunction(()=>document.getElementById('hud').classList.contains('yard')&&!document.getElementById('yard-fade').classList.contains('on')&&!liliTest.outing.busy()&&liliTest.outing.party())};
    step='through the lobby';await join(a,0);await join(b,1);await join(c,2);await wait(3600);
    step='up the ladder';await put(a,11.5,3.95);await put(b,10.3,4.2);await put(c,12.5,3.3);await wait(700);await a.waitForFunction(()=>/Полезли/.test(document.getElementById('yard-act').textContent));await a.tap('#yard-act');await until(()=>all('girl:up'),'everybody sees her on the ladder');
    for(let i=0;i<4;i++){await a.waitForFunction(()=>/Выше/.test(document.getElementById('yard-act').textContent));await a.tap('#yard-act');await wait(160)}await until(()=>all('girl:hang'),'everybody sees her hang');
    step='Lili below, a cat on top';await b.waitForFunction(()=>/Хвать/.test(document.getElementById('yard-act').textContent));await b.tap('#yard-act');await c.waitForFunction(()=>/Наверх/.test(document.getElementById('yard-act').textContent));await c.tap('#yard-act');
    await until(()=>all('dog:snap','dog:leap'),'everybody sees Lili');await until(()=>all('cat:top'),'everybody sees the cat on top');
    await thumb(a,true);await until(async()=>(await state(a)).pos>=2,'she gets on');await thumb(a,false);await wait(1200);const q=await Promise.all(P.map(state));assert(q.every(s=>s.pos===q[0].pos&&s.y>.4&&Math.abs(s.x-q[0].x)<.4),JSON.stringify(q));await shot(a,'bars');await shot(b,'bars-lili');await shot(c,'bars-cat');
    step='the shoe';await thumb(b,true);await until(async()=>(await Promise.all(P.map(state))).every(s=>s.shoe==='dog'),'everybody sees the shoe go',40000);await thumb(b,false);await wait(300);await shot(a,'shoe');await a.tap('#jump');await until(async()=>!(await state(a)).my,'she is down again');await until(async()=>!(await state(b)).my,'Lili runs free');
    const d=await a.evaluate(()=>{const b=liliTest.outing.debug().walk.dog;return [b.x,b.z]});await put(a,d[0]+.7,d[1]+.5);await a.waitForFunction(()=>/туфлю/.test(document.getElementById('yard-act').textContent));await shot(a,'take');await a.tap('#yard-act');await until(async()=>(await Promise.all(P.map(state))).every(s=>!s.shoe),'everybody sees it back');
    step='one leaves';await c.context().close();P.pop();await wait(7000);for(const p of P){await until(async()=>!(await state(p)).on.some(s=>/^cat:(top|post)/.test(s)),p.who+': the cat without a player comes down',30000)}
    assert.deepEqual(errors,[]);console.log('PASS · the monkey bars for three, the shoe there and back, one leaves')
  }catch(e){console.error('FAILED at: '+step+'\n'+(e.stack||e)+'\n'+errors.join('\n'));process.exitCode=1}finally{await browser.close()}
})();
