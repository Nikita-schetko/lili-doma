// The carousel for two through the lobby and a real server: one sits, the other pushes, both draw circles with a real
// finger, one brakes and both have the stars, both fly off, and one leaves in the middle. Debug build, about a minute.
// Before that one alone before a computer: mouse and X, off, and again. PART=alone or PART=two: only this half.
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
  const state=(p,name)=>p.evaluate(name=>{const g=liliTest.outing.debug().walk.games.find(name);return {my:g.my.on,on:Object.keys(g.on).map(h=>({h,i:g.on[h].i,stage:g.on[h].stage})),air:Object.keys(g.air),w:g.disc?g.disc.w:0,n:g.disc?g.disc.n:0,saved:g.my.pocket||0,dir:g.disc?g.disc.dir:0}},name);
  const put=(p,x,z)=>p.evaluate(([x,z])=>{const w=liliTest.outing.debug().walk,a=w.lead();w.stop();a.x=x;a.z=z},[x,z]);
  // A real finger that draws circles in the middle of the picture, so many turns a second; none: it goes up.
  const draw=async(p,turns)=>{
    if(p.drawing){await p.drawing();p.drawing=null}if(!turns)return;const s=p.cdp||(p.cdp=await p.context().newCDPSession(p)),v=p.viewportSize(),r=Math.min(v.width,v.height)*.16;let on=true,a=0,was=Date.now();
    const at=()=>[{x:v.width/2+r*Math.cos(a),y:v.height*.42+r*Math.sin(a),id:1}].concat(p.palm||[]);await s.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:at()});
    const run=(async()=>{while(on){await wait(14);const now=Date.now();a+=(now-was)/1000*turns*2*Math.PI;was=now;await s.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:at()})}await s.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})})();p.drawing=async()=>{on=false;await run}
  };
  const until=async(f,what,ms=30000)=>{for(const t=Date.now();Date.now()-t<ms;){if(await f())return;await wait(120)}throw new Error('waited in vain: '+what)};
  // ---- Alone before a computer: the mouse draws, X brakes, one flies off and begins again
  async function alone(){
    const c=await browser.newContext({viewport:{width:1280,height:800}}),p=await c.newPage();p.on('pageerror',e=>errors.push('alone: '+(e.stack||e.message)));p.on('console',m=>{if(m.type()==='error')errors.push('alone: '+m.text())});p.setDefaultTimeout(25000);
    await p.goto(base+'?yard=1&season=summer');await p.waitForFunction(()=>window.liliTest&&document.getElementById('loading').hidden&&document.getElementById('hud').classList.contains('yard'));await wait(2500);const see=()=>state(p,'spin'),act=()=>p.locator('#yard-act').textContent();
    let on=false,run=null,a=0;const at=()=>[600+110*Math.cos(a),330+90*Math.sin(a)],mouse=async go=>{if(go){await p.mouse.move(...at());await p.mouse.down();on=true;run=(async()=>{while(on){a+=.42;await p.mouse.move(...at());await wait(45)}})()}else{on=false;await run;await p.mouse.up()}};
    await put(p,4.8,-1.6);await wait(800);assert(/Карусель/.test(await act()));await p.click('#yard-act');await until(async()=>(await see()).on.some(q=>q.h==='girl'&&q.stage==='on'),'she sits');await until(()=>p.evaluate(()=>{const h=document.getElementById('spin-hand');return !!h&&!h.hidden&&+h.style.opacity>.8}),'the hand shows how it goes');
    const yaw=()=>p.evaluate(()=>{const e=liliTest.outing.debug().yard.camera.matrixWorld.elements;return Math.atan2(e[8],e[10])});await wait(900);const was=await yaw();await mouse(true);await until(async()=>(await see()).n>=2,'two stars');assert(Math.abs(await yaw()-was)<.12,'the camera turns under the mouse');assert(await p.evaluate(()=>document.getElementById('spin-hand').hidden),'the hand stays');await mouse(false);
    await p.keyboard.down('KeyX');await until(async()=>(await see()).saved>=2,'X brakes',4000);await p.keyboard.up('KeyX');assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('lili.3d.pro')).best.spin),(await see()).saved,'no record');
    await mouse(true);await until(async()=>(await see()).my==='fly','she flies off',30000);await mouse(false);await p.waitForFunction(()=>/Ещё раз/.test(document.getElementById('yard-act').textContent)&&!document.getElementById('yard-act').hidden);await p.click('#yard-act');await until(async()=>(await see()).on.some(q=>q.h==='girl'&&q.stage==='on'),'again');
    await p.evaluate(()=>{const o=liliTest.outing;(o.debug().walk).stop()});await wait(500);assert(!(await see()).my);await c.close();console.log('ok the mouse, X, off and again')
  }
  try{
    if(process.env.PART!=='two')await alone();if(process.env.PART==='alone'){assert.deepEqual(errors,[]);return}
    const [a,b]=[await page('Папа',[1024,768]),await page('Аня',[390,844])],P=[a,b];
    const join=async(p,h)=>{if(!await p.evaluate(()=>liliTest.social.showing()))await p.tap('#duo');if(await p.locator('#lobby-ask').isVisible()){await p.fill('#lobby-name',p.who);await p.tap('#lobby-ask .lobby-yellow')}
      const i=[2,0,1,3][h];await p.waitForFunction(i=>document.querySelectorAll('.lobby-seat')[i].dataset.state==='free',i);await p.locator('#lobby-seats .lobby-seat').nth(i).tap();await p.waitForFunction(()=>document.getElementById('hud').classList.contains('yard')&&!document.getElementById('yard-fade').classList.contains('on')&&!liliTest.outing.busy()&&liliTest.outing.party())};
    step='through the lobby';await join(a,0);await join(b,1);await wait(3600);
    step='one sits, one pushes';await put(a,4.8,-1.6);await put(b,7.7,-1.6);await wait(700);await a.tap('#yard-act');await until(async()=>(await state(b,'spin')).on.some(q=>q.h==='girl'&&q.stage==='on'),'Lili sees her sit');
    await b.waitForFunction(()=>/Крути/.test(document.getElementById('yard-act').textContent));await b.tap('#yard-act');
    for(const p of P)await until(async()=>{const s=await state(p,'spin');return s.on.length===2&&s.on.every(q=>q.stage==='on')&&s.on.find(q=>q.h==='dog').i>3},p.who+' sees both');
    // Both draw, one of them the other way round: together it goes one way, and both see the same.
    step='circles';await draw(a,.24);await draw(b,-.24);for(const p of P)await until(async()=>(await state(p,'spin')).w>1.4,p.who+': their circles do not turn it',15000);await wait(1500);const [s,q]=[await state(a,'spin'),await state(b,'spin')];assert(s.w>1.3&&Math.abs(s.w-q.w)<1&&s.dir===q.dir,'speeds '+s.w+' '+q.w);await shot(a,'spin');await shot(b,'spin-tall');
    // A palm comes to lie on the picture and goes away again: the finger that draws goes on drawing.
    step='a palm on the picture';await draw(b,0);await draw(a,.6);await wait(1500);const palm={x:90,y:360,id:5};a.palm=[palm];await a.cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[palm]});await wait(700);a.palm=null;await a.cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[palm]});await wait(400);
    {const now=()=>a.evaluate(()=>{const g=liliTest.outing.debug().walk.games.find('spin');return {finger:g.my.finger,rate:Math.abs(g.on.girl.rate)}}),k=await now();assert(k.finger&&k.rate>1.5,'a palm has taken the picture from the finger '+JSON.stringify(k))}
    step='stars, and one of them brakes for both';await draw(a,1);for(const p of P)await until(async()=>(await state(p,'spin')).n>=3,p.who+' sees three stars');await shot(a,'stars');await shot(b,'stars-tall');await draw(a,0);
    const o=await b.locator('#yard-act').boundingBox();assert(/Тормози/.test(await b.locator('#yard-act').textContent()));await b.cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:o.x+o.width/2,y:o.y+o.height/2,id:2}]});for(const p of P)await until(async()=>(await state(p,'spin')).saved>=3,p.who+' has the stars',5000);
    await b.cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});{const [s,q]=[await state(a,'spin'),await state(b,'spin')];assert(Math.abs(s.saved-q.saved)<=2,'saved '+s.saved+' '+q.saved)}await shot(a,'saved');await shot(b,'saved-tall');
    step='too long, and both fly off';await draw(a,1);await draw(b,1);await until(async()=>(await state(a,'spin')).my==='fly'||(await state(a,'spin')).my==='','she flies off',40000);await wait(500);await shot(a,'off');await shot(b,'off-tall');await until(async()=>!(await state(b,'spin')).my&&!(await state(a,'spin')).my,'both are down again',40000);await draw(a,0);await draw(b,0);
    step='one leaves in the middle';await wait(3800);await put(a,4.8,-1.6);await put(b,7.7,-1.6);await wait(700);await a.evaluate(()=>liliTest.outing.debug().walk.games.find('spin').sit());await b.evaluate(()=>liliTest.outing.debug().walk.games.find('spin').push());await until(async()=>(await state(a,'spin')).on.filter(q=>q.stage==='on').length>=2,'both sit again');
    await draw(a,.3);await b.context().close();await wait(5000);assert.equal((await state(a,'spin')).my,'ride','she is thrown off because he has gone');await draw(a,0);await a.evaluate(()=>liliTest.outing.debug().walk.stop());await until(async()=>!(await state(a,'spin')).on.length,'nobody is left on it',25000);
    assert.deepEqual(errors,[]);console.log('PASS · the carousel: the mouse alone, two with a real finger, one leaves')
  }catch(e){console.error('FAILED at: '+step+'\n'+(e.stack||e)+'\n'+errors.join('\n'));process.exitCode=1}finally{await browser.close()}
})();
