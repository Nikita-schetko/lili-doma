// «Санки» in two real browsers through the lobby: Lili's player runs, the girl's keeps the balance. Both see
// the same sledge, the same gates and the same falls, the ride ends for both. Debug build, a minute and a half.
//   BASE=http://127.0.0.1:4175/ SHOTS=/folder node tests/yard-sleigh.cjs
const {chromium}=require('./browser.cjs'),assert=require('node:assert/strict');
const base=process.env.BASE||'http://127.0.0.1:4175/',shots=process.env.SHOTS;
const home=Array.from({length:32},()=>'0123456789abcdef'[Math.floor(Math.random()*16)]).join('');
(async()=>{
  const browser=await chromium.launch({args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']}),errors=[];let step='start';
  const wait=ms=>new Promise(r=>setTimeout(r,ms));
  async function guest(name,size,address){
    const c=await browser.newContext({viewport:{width:size[0],height:size[1]},deviceScaleFactor:1,isMobile:true,hasTouch:true}),p=await c.newPage();
    p.on('pageerror',e=>errors.push(name+': '+(e.stack||e.message)));p.on('console',m=>{if(m.type()==='error'||/WebGL: INVALID/.test(m.text()))errors.push(name+': '+m.text())});
    p.setDefaultTimeout(20000);await p.addInitScript(()=>localStorage.setItem('lili.3d.season','winter'));await p.goto(address);await p.waitForFunction(()=>window.liliTest&&document.getElementById('loading').hidden,null,{timeout:40000});p.who=name;return p
  }
  const shot=async(p,n)=>{if(shots)await p.screenshot({path:shots+'/two-'+n+'.jpg',type:'jpeg',quality:84})};
  const inYard=p=>p.waitForFunction(()=>document.getElementById('hud').classList.contains('yard')&&!document.getElementById('yard-fade').classList.contains('on')&&!liliTest.outing.busy()&&liliTest.outing.debug().walk,null,{timeout:40000});
  const see=p=>p.evaluate(()=>{const w=liliTest.outing.debug().walk,g=w.games.find('sleigh'),r=g.run,T=r.team;return {on:r.on&&!!g.my.on,x:T.x,z:T.z,v:Math.hypot(T.ux,T.uz),n:r.lap.n,laps:r.lap.laps,clean:r.lap.clean,tip:!!r.tip,bal:T.bal,acts:Object.keys(r.acts).filter(h=>r.acts[h].stage==='on'),scale:!!g.gauge(),act:(w.action()||{}).label}});
  try{
    step='the lobby';const P=await Promise.all([guest('Папа',[1024,768],base+'#yard='+home),guest('Соня',[390,844],base+'#yard='+home)]);
    // Seats in the order of the page: girl, dog, cat, red stand at 2, 0, 1, 3.
    for(const [i,p] of P.entries()){
      if(!await p.evaluate(()=>liliTest.social.showing()))await p.tap('#duo');
      if(await p.locator('#lobby-ask').isVisible()){await p.fill('#lobby-name',p.who);await p.tap('#lobby-ask .lobby-yellow')}
      const n=[0,2][i],seat=p.locator('#lobby-seats .lobby-seat').nth(n);await p.waitForFunction(k=>document.querySelectorAll('.lobby-seat')[k].dataset.state==='free',n);await seat.tap();await inYard(p)
    }
    await wait(1500);const who=await Promise.all(P.map(p=>p.evaluate(()=>liliTest.outing.debug().walk.who)));assert.deepEqual(who,['dog','girl']);
    step='on the sledge';await P[0].evaluate(()=>{const w=liliTest.outing.debug().walk,T=w.games.find('sleigh').run.team;Object.assign(w.dog,{x:T.x+.9,z:T.z+.9,goal:null,way:[]})});await P[1].evaluate(()=>{const w=liliTest.outing.debug().walk,T=w.games.find('sleigh').run.team;Object.assign(w.girl,{x:T.x+.95,z:T.z+.1,goal:null,way:[]})});await wait(1200);
    await P[0].tap('#yard-act');await wait(900);if(!(await see(P[1])).on)await P[1].tap('#yard-act');
    for(const p of P)await p.waitForFunction(()=>{const g=liliTest.outing.debug().walk.games.find('sleigh');return g.my.on&&['girl','dog'].every(h=>g.run.acts[h]&&g.run.acts[h].stage==='on')},null,{timeout:12000});await shot(P[0],'ready');
    step='they ride';
    await P[0].evaluate(()=>{const w=liliTest.outing.debug().walk,g=w.games.find('sleigh');window.__c=setInterval(()=>{if(g.my.on&&!window.__s)g.my.auto=1;const a=w.action();if(a&&a.id==='sleigh-dive')a.tap()},80)});
    await P[1].evaluate(()=>{const w=liliTest.outing.debug().walk,g=w.games.find('sleigh'),T=g.run.team;let key='';const press=(k,on)=>dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code:k,key:k,bubbles:true}));window.__c=setInterval(()=>{const k=g.my.on&&!g.run.tip&&Math.abs(T.bal)>.14?(T.bal>0?'ArrowRight':'ArrowLeft'):'';if(k!==key){if(key)press(key,false);key=k;if(k)press(k,true)}},40)});
    let far=0,falls=[0,0],was=[false,false],both=0,done={};const t0=Date.now();
    while(Date.now()-t0<75000){
      const [a,b]=await Promise.all(P.map(see));if(!a.tip&&!b.tip&&a.on&&b.on)far=Math.max(far,Math.hypot(a.x-b.x,a.z-b.z));[a,b].forEach((q,i)=>{if(q.tip&&!was[i])falls[i]++;was[i]=q.tip});if(a.scale&&b.scale)both++;
      for(const [k,f] of [['bend',()=>Math.abs(b.bal)>.5&&!b.tip],['hill',()=>a.n===5]])if(!done[k]&&f()){done[k]=1;await Promise.all(P.map((p,i)=>shot(p,k+i)))}
      if(a.laps>0&&b.laps>0)break;await wait(120)
    }
    const end=await Promise.all(P.map(see));assert(end.every(q=>q.laps===1&&q.on),'no lap for both: '+JSON.stringify(end));assert(far<3.4,'they see it '+far.toFixed(1)+' m apart');assert(Math.abs(falls[0]-falls[1])<1,'not the same falls '+falls);assert(both>20);
    step='the end';for(const p of P)await p.evaluate(()=>{clearInterval(window.__c);window.__s=1});
    await P[0].waitForFunction(()=>/Приехали|Ещё круг/.test((liliTest.outing.debug().walk.action()||{}).label),null,{timeout:12000});await shot(P[0],'home');assert.equal(await P[0].locator('#yard-prank small').textContent(),'Слезть');await P[0].tap('#yard-prank');await wait(2500);
    assert((await Promise.all(P.map(see))).every(q=>!q.on&&!q.acts.length),'somebody still sits');assert.equal(await P[1].locator('#sleigh-line').isHidden(),true);
    assert.deepEqual(errors,[]);console.log('PASS · «Санки» for two in the browser: a lap in '+((Date.now()-t0)/1000).toFixed(0)+' s, falls '+falls.join('/')+', at most '+far.toFixed(1)+' m apart')
  }catch(e){console.error('at «'+step+'»',e.message,errors.slice(0,4));process.exitCode=1}
  await browser.close()
})();
