// «С горки на попе» in two real browsers through the lobby: one calls, the other sits down beside him, both slide,
// both are snowmen, both screens show the same winner and the same flag. Debug build, under a minute.
//   BASE=http://127.0.0.1:4175/ SHOTS=/folder node tests/yard-slip.cjs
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
  const see=p=>p.evaluate(()=>{const w=liliTest.outing.debug().walk,g=w.games.find('slip'),r=g.run,acts={};for(const h in r.acts){const a=r.acts[h],b=g.body(h);acts[h]={stage:a.stage,mode:a.o.mode,s:a.o.s,x:b.x,z:b.z}}return {acts,on:g.my.on,best:r.best&&{who:r.best.who,s:r.best.s},won:r.race&&r.race.won}});
  try{
    step='the lobby';const P=await Promise.all([guest('Папа',[1024,768],base+'#yard='+home),guest('Соня',[390,844],base+'#yard='+home)]);
    for(const [i,p] of P.entries()){
      if(!await p.evaluate(()=>liliTest.social.showing()))await p.tap('#duo');
      if(await p.locator('#lobby-ask').isVisible()){await p.fill('#lobby-name',p.who);await p.tap('#lobby-ask .lobby-yellow')}
      const n=[0,2][i],seat=p.locator('#lobby-seats .lobby-seat').nth(n);await p.waitForFunction(k=>document.querySelectorAll('.lobby-seat')[k].dataset.state==='free',n);await seat.tap();await inYard(p)
    }
    await wait(1500);assert.deepEqual(await Promise.all(P.map(p=>p.evaluate(()=>liliTest.outing.debug().walk.who))),['dog','girl']);
    step='at the top';for(const [p,who,x,z] of [[P[0],'dog',.1,-.4],[P[1],'girl',-.4,-1.3]])await p.evaluate(([who,x,z])=>{const w=liliTest.outing.debug().walk,q=w.games.find('slip').home;Object.assign(w[who],{x:q.x+x,z:q.z+z,goal:null,way:[]})},[who,x,z]);await wait(1300);
    await P[0].tap('#yard-act');await P[1].waitForFunction(()=>{const a=liliTest.outing.debug().walk.action();return a&&a.id==='slip-go'&&a.hop>2},null,{timeout:6000});
    // The button hops, and a tap of Playwright would wait until it stands still. Not at once either: a button that has
    // changed under the finger does what it said before, see `lit` in walk.js.
    await wait(500);await P[1].tap('#yard-act',{force:true});
    for(const p of P)await p.waitForFunction(()=>{const a=liliTest.outing.debug().walk.games.find('slip').run.acts;return ['girl','dog'].every(h=>a[h]&&a[h].stage!=='run')},null,{timeout:8000});await wait(350);await Promise.all(P.map((p,i)=>shot(p,'sit'+i)));
    step='they slide';
    // The first one keeps the balance, the second one does nothing at all.
    await P[0].evaluate(()=>{const g=liliTest.outing.debug().walk.games.find('slip');let key='';const press=(k,on)=>dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code:k,key:k,bubbles:true}));window.__c=setInterval(()=>{const a=g.run.acts.dog,o=a&&a.o,f=o?o.bal+o.w*.1:0,k=o&&a.stage==='slide'&&o.mode==='sit'&&Math.abs(f)>.16?(f>0?'ArrowRight':'ArrowLeft'):'';if(k!==key){if(key)press(key,false);key=k;if(k)press(k,true)}},30)});
    let far=0,both=0,same=0,done={};const t0=Date.now();
    while(Date.now()-t0<40000){
      const [a,b]=await Promise.all(P.map(see));
      for(const h of ['girl','dog']){const q=a.acts[h],r=b.acts[h];if(q&&r&&q.stage==='slide'&&r.stage==='slide'){far=Math.max(far,Math.hypot(q.x-r.x,q.z-r.z));both++;if(q.mode===r.mode)same++}}
      const A=b.acts.girl,B=a.acts.dog;for(const [k,f] of [['ride',()=>A&&A.stage==='slide'&&A.s>-13],['flip',()=>A&&A.stage==='slide'&&A.mode!=='sit'],['man',()=>A&&B&&A.stage==='man'&&B.stage==='man']])if(!done[k]&&f()){done[k]=1;await wait(k==='ride'?0:350);await Promise.all(P.map((p,i)=>shot(p,k+i)))}
      if(both&&!Object.keys(a.acts).length&&!Object.keys(b.acts).length)break;await wait(60)
    }
    const end=await Promise.all(P.map(see));assert(both>15&&end.every(q=>!Object.keys(q.acts).length),'it does not end for both: '+JSON.stringify(end));assert(far<2.6,'they see each other '+far.toFixed(1)+' m apart');assert(same/both>.8,`the same tumble in ${same} of ${both}`);
    assert(end[0].won&&end[0].won===end[1].won,'another winner');assert(end[0].best.who===end[1].best.who&&Math.abs(end[0].best.s-end[1].best.s)<.1,'another flag');
    await wait(500);await Promise.all(P.map((p,i)=>shot(p,'end'+i)));for(const p of P)assert.equal(await p.evaluate(()=>(liliTest.outing.debug().walk.action()||{}).id),'slip-more');
    await P[0].evaluate(()=>clearInterval(window.__c));assert.deepEqual(errors,[]);console.log('PASS · «С горки» for two in the browser: '+((Date.now()-t0)/1000).toFixed(0)+' s, at most '+far.toFixed(1)+' m apart, the same tumble in '+same+' of '+both+', first: '+end[0].won)
  }catch(e){console.error('at «'+step+'»',e.message,errors.slice(0,4));process.exitCode=1}
  await browser.close()
})();
