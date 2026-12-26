// The carousel and the training machine for two through the lobby and a real server: one sits, the other
// pushes, both draw circles with a real finger, one brakes and both have the stars, both fly off; then they pull against each other. Debug build, about a minute.
//   BASE=http://127.0.0.1:4175/ SHOTS=/folder node tests/yard-spin.cjs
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
  const state=(p,name)=>p.evaluate(name=>{const g=liliTest.outing.debug().walk.games.find(name);return {my:g.my.on,on:Object.keys(g.on).map(h=>({h,i:g.on[h].i,stage:g.on[h].stage})),air:Object.keys(g.air),w:g.disc?g.disc.w:0,n:g.disc?g.disc.n:0,saved:g.my.pocket||0,dir:g.disc?g.disc.dir:0,pull:g.m?g.m.pull:0,duels:g.m?g.m.duels:0}},name);
  const put=(p,x,z)=>p.evaluate(([x,z])=>{const w=liliTest.outing.debug().walk,a=w.lead();w.stop();a.x=x;a.z=z},[x,z]);
  const thumb=(p,name,most)=>p.evaluate(([name,most])=>{clearInterval(window.thumb);if(most)window.thumb=setInterval(()=>{const g=liliTest.outing.debug().walk.games.find(name),q=g.gauge();if(q&&(!g.disc||g.disc.w+g.disc.boost<most)&&q.value>q.from+.02&&q.value<q.to-.02)document.getElementById('yard-act').click()},16)},[name,most]);
  // A real finger that draws circles in the middle of the picture, so many turns a second; none: it goes up.
  const draw=async(p,turns)=>{
    if(p.drawing){await p.drawing();p.drawing=null}if(!turns)return;const s=p.cdp||(p.cdp=await p.context().newCDPSession(p)),v=p.viewportSize(),r=Math.min(v.width,v.height)*.16;let on=true,a=0,was=Date.now();
    const at=()=>[{x:v.width/2+r*Math.cos(a),y:v.height*.42+r*Math.sin(a),id:1}];await s.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:at()});
    const run=(async()=>{while(on){await wait(14);const now=Date.now();a+=(now-was)/1000*turns*2*Math.PI;was=now;await s.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:at()})}await s.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})})();p.drawing=async()=>{on=false;await run}
  };
  const until=async(f,what,ms=30000)=>{for(const t=Date.now();Date.now()-t<ms;){if(await f())return;await wait(120)}throw new Error('waited in vain: '+what)};
  try{
    const [a,b]=[await page('Папа',[1024,768]),await page('Аня',[390,844])],P=[a,b];
    const join=async(p,h)=>{if(!await p.evaluate(()=>liliTest.social.showing()))await p.tap('#duo');if(await p.locator('#lobby-ask').isVisible()){await p.fill('#lobby-name',p.who);await p.tap('#lobby-ask .lobby-yellow')}
      const i=[2,0,1,3][h];await p.waitForFunction(i=>document.querySelectorAll('.lobby-seat')[i].dataset.state==='free',i);await p.locator('#lobby-seats .lobby-seat').nth(i).tap();await p.waitForFunction(()=>document.getElementById('hud').classList.contains('yard')&&!document.getElementById('yard-fade').classList.contains('on')&&!liliTest.outing.busy()&&liliTest.outing.party())};
    step='through the lobby';await join(a,0);await join(b,1);await wait(3600);
    step='one sits, one pushes';await put(a,4.8,-1.6);await put(b,7.7,-1.6);await wait(700);await a.tap('#yard-act');await until(async()=>(await state(b,'spin')).on.some(q=>q.h==='girl'&&q.stage==='on'),'Lili sees her sit');
    await b.waitForFunction(()=>/Крути/.test(document.getElementById('yard-act').textContent));await b.tap('#yard-act');
    for(const p of P)await until(async()=>{const s=await state(p,'spin');return s.on.length===2&&s.on.every(q=>q.stage==='on')&&s.on.find(q=>q.h==='dog').i>3},p.who+' sees both');
    // Both draw, one of them the other way round: together it goes one way, and both see the same.
    step='circles';await draw(a,.22);await draw(b,-.22);await wait(5000);const [s,q]=[await state(a,'spin'),await state(b,'spin')];assert(s.w>1.3&&Math.abs(s.w-q.w)<1&&s.dir===q.dir,'speeds '+s.w+' '+q.w);await shot(a,'spin');await shot(b,'spin-tall');
    step='stars, and one of them brakes for both';await draw(b,0);await draw(a,1);for(const p of P)await until(async()=>(await state(p,'spin')).n>=3,p.who+' sees three stars');await shot(a,'stars');await shot(b,'stars-tall');await draw(a,0);
    const o=await b.locator('#yard-act').boundingBox();assert(/Тормози/.test(await b.locator('#yard-act').textContent()));await b.cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:o.x+o.width/2,y:o.y+o.height/2,id:2}]});for(const p of P)await until(async()=>(await state(p,'spin')).saved>=3,p.who+' has the stars',5000);
    await b.cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});{const [s,q]=[await state(a,'spin'),await state(b,'spin')];assert(Math.abs(s.saved-q.saved)<=2,'saved '+s.saved+' '+q.saved)}await shot(a,'saved');await shot(b,'saved-tall');
    step='too long, and both fly off';await draw(a,1);await draw(b,1);await until(async()=>(await state(a,'spin')).my==='fly'||(await state(a,'spin')).my==='','she flies off',40000);await wait(500);await shot(a,'off');await shot(b,'off-tall');await until(async()=>!(await state(b,'spin')).my&&!(await state(a,'spin')).my,'both are down again',40000);await draw(a,0);await draw(b,0);
    step='against each other';await wait(4200);await put(a,6.3,3.75);await put(b,4.6,2.8);await wait(700);await a.tap('#yard-act');await until(async()=>(await state(b,'gym')).on.some(q=>q.h==='girl'&&q.stage==='on'),'Lili sees her train');
    await b.waitForFunction(()=>/Кто сильнее/.test(document.getElementById('yard-act').textContent));await b.tap('#yard-act');for(const p of P)await until(async()=>{const s=await state(p,'gym');return s.on.length===2&&s.on.every(q=>q.stage==='on')},p.who+' sees both pull');
    await thumb(a,'gym',1);await wait(2600);await shot(a,'gym');await shot(b,'gym-tall');for(const p of P)await until(async()=>(await state(p,'gym')).duels===1,p.who+' sees who has won',40000);
    step='one leaves';await thumb(a,'gym',0);await b.context().close();await wait(6000);await a.evaluate(()=>liliTest.outing.debug().walk.stop());await until(async()=>!(await state(a,'gym')).on.length,'nobody is left on it',25000);
    assert.deepEqual(errors,[]);console.log('PASS · two on the carousel, two at the machine, one leaves')
  }catch(e){console.error('FAILED at: '+step+'\n'+(e.stack||e)+'\n'+errors.join('\n'));process.exitCode=1}finally{await browser.close()}
})();
