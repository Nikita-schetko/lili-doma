// The hanging swings in the browser: one player with his thumb on the yellow button, then two of them
// side by side through the lobby and a real server. Real time, debug build, about a minute.
//   BASE=http://127.0.0.1:4175/ ENGINE=webkit SHOTS=/folder node tests/yard-swing.cjs
const {chromium,webkit}=require('./browser.cjs'),assert=require('node:assert/strict');
const base=process.env.BASE||'http://127.0.0.1:4175/',shots=process.env.SHOTS,kind=process.env.ENGINE==='webkit'?webkit:chromium;
const heroes=['girl','dog','cat','red'],home=Array.from({length:32},()=>'0123456789abcdef'[Math.floor(Math.random()*16)]).join('');
(async()=>{
  const browser=await kind.launch(kind===chromium?{args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']}:{}),errors=[];let step='start';
  const wait=ms=>new Promise(r=>setTimeout(r,ms));
  async function page(name,size,address){
    const c=await browser.newContext({viewport:{width:size[0],height:size[1]},deviceScaleFactor:1,isMobile:true,hasTouch:true}),p=await c.newPage();
    p.on('pageerror',e=>errors.push(name+': '+(e.stack||e.message)));p.on('console',m=>{if(m.type()==='error')errors.push(name+': '+m.text())});
    p.setDefaultTimeout(25000);await p.goto(address);await p.waitForFunction(()=>window.liliTest&&document.getElementById('loading').hidden);p.who=name;return p
  }
  const shot=async(p,name)=>{if(shots)await p.screenshot({path:shots+'/swing-'+name+'.jpg',type:'jpeg',quality:86})};
  const inYard=(p,both)=>p.waitForFunction(both=>document.getElementById('hud').classList.contains('yard')&&!document.getElementById('yard-fade').classList.contains('on')&&!liliTest.outing.busy()&&(!both||liliTest.outing.party()),both);
  const swing=p=>p.evaluate(()=>{const w=liliTest.outing.debug().walk,g=w.games.find('swing');return {on:g.my.on,seat:g.my.seat,claps:g.now.claps,seats:g.seats.map(s=>({h:s.h,stage:s.stage,a:s.a,A:s.A})),flags:Object.keys(g.flags),bodies:['girl','dog','cat','red'].map(h=>{const b=g.body(h);return b?[b.x,b.y,b.z]:null})}});
  const put=(p,x,z)=>p.evaluate(([x,z])=>{const w=liliTest.outing.debug().walk,a=w.lead();a.x=x;a.z=z},[x,z]);
  // A thumb of its own inside the page: it presses the real yellow button in the green part of the scale.
  const thumb=(p,A)=>p.evaluate(A=>{clearInterval(window.thumb);if(A)window.thumb=setInterval(()=>{const g=liliTest.outing.debug().walk.games.find('swing'),s=g.seats[g.my.seat],q=g.gauge();if(g.my.on==='ride'&&s.stage==='on'&&q&&q.value>q.from+.02&&q.value<q.to&&s.A<A&&g.now.time-(s.pumpAt||-9)>1.5)document.getElementById('yard-act').click()},16)},A);
  const until=async(f,what,ms=30000)=>{for(const t=Date.now();Date.now()-t<ms;){if(await f())return;await wait(120)}throw new Error('waited in vain: '+what)};
  try{
    step='alone';const one=await page('Соня',[1024,768],base+'?yard=1&season=summer');await inYard(one);await one.waitForTimeout(3400);
    await put(one,7.6,-4.5);await one.waitForFunction(()=>/Качели/.test(document.getElementById('yard-act').textContent)&&!document.getElementById('yard-act').hidden);await shot(one,'offer');await one.tap('#yard-act');
    await until(async()=>(await swing(one)).seats[0].stage==='on','she sits');assert(await one.evaluate(()=>!document.getElementById('play-gauge')||true));
    await thumb(one,.9);await until(async()=>(await swing(one)).seats[0].A>.8,'she gets high',40000);await shot(one,'high');
    step='the arrow';await thumb(one,0);await one.evaluate(()=>new Promise(r=>{const g=liliTest.outing.debug().walk.games.find('swing'),i=setInterval(()=>{const s=g.seats[0];if(s.a>.3&&s.v>1){clearInterval(i);document.getElementById('jump').click();r()}},8)}));
    await until(async()=>(await swing(one)).flags.includes('girl'),'a flag',8000);await wait(500);await shot(one,'landed');await one.context().close();
    step='two through the lobby';
    const P=await Promise.all([page('Папа',[1024,768],base+'#yard='+home),page('Аня',[390,844],base+'#yard='+home)]),[a,b]=P;
    const join=async(p,h)=>{if(!await p.evaluate(()=>liliTest.social.showing()))await p.tap('#duo');if(await p.locator('#lobby-ask').isVisible()){await p.fill('#lobby-name',p.who);await p.tap('#lobby-ask .lobby-yellow')}
      await p.waitForFunction(i=>document.querySelectorAll('.lobby-seat')[i].dataset.state==='free',[2,0,1,3][h]);await p.locator('#lobby-seats .lobby-seat').nth([2,0,1,3][h]).tap();await inYard(p,true)};
    await join(a,0);await join(b,1);await wait(3600);await put(a,7.6,-4.5);await put(b,9.2,-4.5);await wait(700);
    await a.tap('#yard-act');await b.tap('#yard-act');
    for(const p of P)await until(async()=>{const s=await swing(p);return s.seats[0].h==='girl'&&s.seats[1].h==='dog'&&s.seats.every(q=>q.stage==='on')},p.who+' sees both of them sitting');
    step='in time';await thumb(a,.8);await thumb(b,.8);await until(async()=>(await swing(a)).claps>=1&&(await swing(b)).claps>=1,'paw in paw',75000);await shot(a,'claps');await shot(b,'claps-tall');
    const [s,q]=[await swing(a),await swing(b)];for(const i of [0,1])assert(Math.abs(s.seats[i].A-q.seats[i].A)<.35,`the seat ${i} is at ${s.seats[i].A.toFixed(2)} and ${q.seats[i].A.toFixed(2)}`);
    for(const w of [s,q]){assert(Math.abs(w.bodies[0][0]-7.58)<.5&&Math.abs(w.bodies[1][0]-9.22)<.5&&w.bodies[1][1]>.3,JSON.stringify(w.bodies))}
    step='one leaves';await thumb(a,0);await thumb(b,0);await b.context().close();await until(async()=>(await swing(a)).seats[1].h!=='dog'||!(await swing(a)).seats[1].h,'the seat is free again',25000);
    assert.deepEqual(errors,[]);console.log('PASS · alone, the arrow and the flag, two in time on two screens, one leaves')
  }catch(e){console.error('FAILED at: '+step+'\n'+(e.stack||e)+'\n'+errors.join('\n'));process.exitCode=1}finally{await browser.close()}
})();
