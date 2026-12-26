// The training machine with real fingers: from the yellow button over the two big ones to the knot, and again; on three
// screens and with a keyboard. Then two through the lobby and a real server: they pull against each other, one leaves.
// Debug build, about a minute.
//   BASE=http://127.0.0.1:4175/ SHOTS=/folder ONLY=alone|two node tests/yard-gym.cjs
const {chromium,webkit}=require('./browser.cjs'),assert=require('node:assert/strict');
const base=process.env.BASE||'http://127.0.0.1:4175/',shots=process.env.SHOTS,only=process.env.ONLY||'',kind=process.env.ENGINE==='webkit'?webkit:chromium,home=Array.from({length:32},()=>'0123456789abcdef'[Math.floor(Math.random()*16)]).join('');
(async()=>{
  const browser=await kind.launch(kind===chromium?{args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']}:{}),errors=[];let step='start';const wait=ms=>new Promise(r=>setTimeout(r,ms));
  async function page(name,size,to,touch=true){
    const c=await browser.newContext({viewport:{width:size[0],height:size[1]},deviceScaleFactor:1,isMobile:touch,hasTouch:touch}),p=await c.newPage();
    p.on('pageerror',e=>errors.push(name+': '+(e.stack||e.message)));p.on('console',m=>{if(m.type()==='error')errors.push(name+': '+m.text())});
    p.setDefaultTimeout(25000);await p.goto(base+to);await p.waitForFunction(()=>window.liliTest&&document.getElementById('loading').hidden);p.who=name;p.touch=touch;return p
  }
  const shot=async(p,name)=>{if(shots)await p.screenshot({path:shots+'/'+name+'.jpg',type:'jpeg',quality:86})};
  const until=async(f,what,ms=30000)=>{for(const t=Date.now();Date.now()-t<ms;){const v=await f();if(v)return v;await wait(40)}throw new Error('waited in vain: '+what)};
  const state=p=>p.evaluate(()=>{const g=liliTest.outing.debug().walk.games.find('gym');return {my:g.my.on,on:Object.keys(g.on).map(h=>({h,i:g.on[h].i,stage:g.on[h].stage})),air:Object.keys(g.air),rep:g.m.rep,n:g.steps.n,slips:g.steps.slips,pull:g.m.pull,duels:g.m.duels}});
  const put=(p,x,z)=>p.evaluate(([x,z])=>{const w=liliTest.outing.debug().walk,a=w.lead();w.stop();a.x=x;a.z=z},[x,z]);
  // What a child sees: which of the two buttons glows. Never both of them.
  const lit=async p=>{const l=await p.evaluate(()=>Array.from(document.querySelectorAll('#play-pads button')).map((b,i)=>b.classList.contains('lit')?i:-1).filter(i=>i>=0));assert(l.length<2,'both buttons glow');return l.length?l[0]:-1};
  const press=async(p,i)=>{if(!p.touch)return p.keyboard.press(i?'ArrowRight':'ArrowLeft');const r=await p.evaluate(i=>{const b=document.querySelectorAll('#play-pads button')[i];if(!b)return null;const r=b.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]},i);if(r)await p.touchscreen.tap(...r)};
  const steps=async(p,n)=>{for(const t=Date.now();(await state(p)).n<n;){assert(Date.now()-t<40000,'no '+n+' steps');const i=await lit(p);if(i>=0)await press(p,i);await wait(230)}};
  // Nothing hangs over the edge or lies on another button.
  const fits=p=>p.evaluate(()=>{const bad=[];for(const b of document.querySelectorAll('#play-pads button')){const r=b.getBoundingClientRect(),t=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);if(!t||!b.contains(t))bad.push('covered');if(r.left<0||r.right>innerWidth||r.bottom>innerHeight)bad.push('over the edge');for(const id of ['stick','woof','jump','yard-act','yard-prank']){const o=document.getElementById(id);if(!o||!o.offsetWidth)continue;const q=o.getBoundingClientRect();if(r.left<q.right-3&&q.left<r.right-3&&r.top<q.bottom-3&&q.top<r.bottom-3)bad.push('lies on '+id)}}return bad});
  async function alone(size,touch=true){
    const name=size.join('x')+(touch?'':'-keys'),p=await page(name,size,'?yard=1&season=summer&who=girl',touch);step=name+': the yellow button';
    await p.waitForFunction(()=>document.getElementById('hud').classList.contains('yard')&&!liliTest.outing.busy()&&liliTest.outing.debug()&&liliTest.outing.debug().walk);await wait(1500);await put(p,6.3,3.75);
    await p.waitForFunction(()=>/Тренаж/.test(document.getElementById('yard-act').textContent)&&!document.getElementById('yard-act').hidden);const act=()=>touch?p.tap('#yard-act'):p.click('#yard-act');await act();
    step=name+': the first steps';await until(async()=>await lit(p)===0,'the left foot glows');await wait(300);assert.deepEqual(await fits(p),[]);assert(await p.evaluate(()=>{const h=document.getElementById('gym-hand');return !!h&&h.style.display!=='none'}),'no hand the first time');await shot(p,name+'-first');
    await steps(p,7);await wait(250);assert(await p.evaluate(()=>document.getElementById('gym-hand').style.display==='none'),'the hand stays');await shot(p,name+'-run');await steps(p,16);
    step=name+': the wrong foot twice';for(let k=0;k<2;k++){const i=await until(async()=>{const i=await lit(p);return i<0?0:i+1},'something glows');await press(p,2-i);await wait(200);if(!k){assert.equal((await state(p)).slips,1,'no stumble');assert.equal((await state(p)).my,'train');await shot(p,name+'-slip')}}
    await until(async()=>(await state(p)).my==='fly','she falls');await until(()=>p.evaluate(()=>/Рекорд: 1\d!/.test(document.body.textContent)),'the number is said',4000);await wait(900);await shot(p,name+'-knot');
    step=name+': once more';await p.waitForFunction(()=>/Ещё раз/.test(document.getElementById('yard-act').textContent));await act();await until(async()=>await lit(p)===0,'up again',9000);assert.equal((await state(p)).n,0);assert(await p.evaluate(()=>{const h=document.getElementById('gym-hand');return !h||h.style.display==='none'}),'the hand comes again');await steps(p,3);
    step=name+': the arrow down';await (touch?p.tap('#jump'):p.click('#jump'));await until(async()=>!(await state(p)).my,'down again',9000);assert.equal(await p.evaluate(()=>document.querySelectorAll('#play-pads button').length),0,'the buttons stay');await p.context().close()
  }
  // A quick thumb of its own for the tug.
  const thumb=(p,gap)=>p.evaluate(gap=>{clearInterval(window.thumb);if(gap)window.thumb=setInterval(()=>{const g=liliTest.outing.debug().walk.games.find('gym'),b=g.pads(),i=b?b.list.findIndex(q=>q.lit):-1;if(i>=0)b.down(i)},gap)},gap);
  async function two(){
    const [a,b]=[await page('Папа',[1024,768],'#yard='+home),await page('Аня',[390,844],'#yard='+home)],P=[a,b];
    const join=async(p,h)=>{if(!await p.evaluate(()=>liliTest.social.showing()))await p.tap('#duo');if(await p.locator('#lobby-ask').isVisible()){await p.fill('#lobby-name',p.who);await p.tap('#lobby-ask .lobby-yellow')}
      const i=[2,0,1,3][h];await p.waitForFunction(i=>document.querySelectorAll('.lobby-seat')[i].dataset.state==='free',i);await p.locator('#lobby-seats .lobby-seat').nth(i).tap();await p.waitForFunction(()=>document.getElementById('hud').classList.contains('yard')&&!document.getElementById('yard-fade').classList.contains('on')&&!liliTest.outing.busy()&&liliTest.outing.party())};
    step='through the lobby';await join(a,0);await join(b,1);await wait(3600);
    step='against each other';await put(a,6.3,3.75);await put(b,4.6,2.8);await wait(700);await a.tap('#yard-act');await until(async()=>(await state(b)).on.some(q=>q.h==='girl'&&q.stage==='on'),'Lili sees her train');await steps(a,5);await until(async()=>(await state(b)).rep===5,'Lili sees her number');
    await b.waitForFunction(()=>/Кто сильнее/.test(document.getElementById('yard-act').textContent));await b.tap('#yard-act');for(const p of P)await until(async()=>{const s=await state(p);return s.on.length===2&&s.on.every(q=>q.stage==='on')},p.who+' sees both pull');
    await thumb(a,260);await thumb(b,340);await wait(2600);await shot(a,'two-pull');await shot(b,'two-pull-tall');for(const p of P)await until(async()=>(await state(p)).duels===1,p.who+' sees who has won',40000);
    step='one leaves';await thumb(a,0);await thumb(b,0);await b.context().close();await wait(6000);await a.evaluate(()=>liliTest.outing.debug().walk.stop());await until(async()=>!(await state(a)).on.length,'nobody is left on it',25000)
  }
  try{
    if(only!=='two')await Promise.all([alone([1024,768]),alone([390,844])].concat(shots||process.env.ALL?[alone([844,390]),alone([1280,800],false)]:[]));if(only!=='alone')await two();
    assert.deepEqual(errors,[]);console.log('PASS · the two feet with real fingers, the knot, once more; two pull against each other, one leaves')
  }catch(e){console.error('FAILED at: '+step+'\n'+(e.stack||e)+'\n'+errors.join('\n'));process.exitCode=1}finally{await browser.close()}
})();
