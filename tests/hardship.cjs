// What a device does to the game: a browser that forbids to keep anything, a clock that jumps a year and back, the last
// ticket spent in the middle, and the graphics taken away in the middle of three games, given back or not.
//   BASE=http://127.0.0.1:4175/ PART=store|clock|ticket|graphics SHOTS=/folder node tests/hardship.cjs   (debug build)
const {chromium,webkit}=require('./browser.cjs'),assert=require('node:assert/strict'),{alone}=require('./menu.cjs');
const base=process.env.BASE||'http://127.0.0.1:4175/',shots=process.env.SHOTS,part=process.env.PART||'',kind=process.env.ENGINE==='webkit'?webkit:chromium,wait=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
  const browser=await kind.launch(kind===chromium?{args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']}:{}),errors=[];let step='';
  async function page(init,arg,url=base){
    const c=await browser.newContext({viewport:{width:1024,height:768},deviceScaleFactor:1,isMobile:true,hasTouch:true}),p=await c.newPage();if(init)await p.addInitScript(init,arg);
    p.on('console',m=>{if(m.type()==='error'&&!/status of 40|ERR_|WebGL|CONTEXT_LOST/.test(m.text()))errors.push(step+': '+m.text())});p.on('pageerror',e=>errors.push(step+': '+(e.stack||e.message)));p.setDefaultTimeout(20000);
    await p.goto(url);await p.waitForFunction(()=>window.liliTest&&document.getElementById('loading').hidden);return p
  }
  const shot=async(p,name)=>{if(shots)await p.screenshot({path:shots+'/hard-'+name+'.jpg',type:'jpeg',quality:80}).catch(()=>{})};
  const yard=async p=>{await alone(p,'yard-start');await p.waitForFunction(()=>document.getElementById('hud').classList.contains('yard')&&!liliTest.outing.busy());await wait(500)};
  const walks=async(p,where)=>{const at=()=>p.evaluate(()=>{const L=liliTest,w=L.state.mode==='yard'?L.outing.debug().walk:null,b=w?w.lead():L.state.p;return [b.x,b.z]}),a=await at();await p.keyboard.down('ArrowUp');await wait(900);await p.keyboard.up('ArrowUp');let b=await at();
    if(Math.hypot(a[0]-b[0],a[1]-b[1])<.4){await p.keyboard.down('ArrowLeft');await wait(1200);await p.keyboard.up('ArrowLeft');b=await at()}assert(Math.hypot(a[0]-b[0],a[1]-b[1])>.3,where+': he does not walk')};
  const button=(p,why)=>p.waitForFunction(()=>{const e=document.getElementById('yard-act');return e&&!e.hidden&&e.offsetWidth>0},null,{timeout:9000}).catch(()=>{throw Error('no yellow button: '+why)});
  try{
    if(!part||part==='store'){
      // Both stores throw at the very touch of them, as with all cookies forbidden.
      step='nothing may be kept';const p=await page(()=>{for(const k of ['localStorage','sessionStorage'])Object.defineProperty(window,k,{configurable:true,get(){throw new DOMException('The operation is insecure.','SecurityError')}})});
      await alone(p,'free');await wait(700);await p.tap('#play-open');await wait(200);assert(await p.isVisible('#play-window'));await p.keyboard.press('Escape');await walks(p,'at home');
      await p.evaluate(()=>{const o=liliTest.outing;o.medals.give('hide-mouse');o.tickets.earn(2);o.pro.record&&o.pro.record('bike',30,true);o.keep.add('slide',1)});
      await p.tap('#pause');await p.tap('#home');await alone(p,'start');await wait(500);await walks(p,'with the bones');await p.tap('#pause');await p.tap('#home');
      await yard(p);await walks(p,'in the yard');await p.tap('#play-open');await wait(200);assert(await p.isVisible('#play-window'));await shot(p,'store');await p.keyboard.press('Escape');await p.context().close();
      step='nothing may be kept, together';const home=Array.from({length:32},()=>'0123456789abcdef'[Math.floor(Math.random()*16)]).join('');
      const q=await page(()=>{for(const k of ['localStorage','sessionStorage'])Object.defineProperty(window,k,{configurable:true,get(){throw new DOMException('The operation is insecure.','SecurityError')}})},0,base+'#yard='+home);
      await q.fill('#lobby-name','Соня');await q.tap('#lobby-ask .lobby-yellow');await q.waitForFunction(()=>document.querySelectorAll('.lobby-seat')[2].dataset.state==='free');await q.locator('#lobby-seats .lobby-seat').nth(2).tap();
      await q.waitForFunction(()=>document.getElementById('hud').classList.contains('yard')&&!liliTest.outing.busy()&&liliTest.outing.party());await walks(q,'in the common yard');await q.context().close();
      // A full store: reading is fine, every write is refused. And rubbish of an older version in it.
      step='a full store with rubbish in it';const f=await page(()=>{const K=['save.1','muted','camera','walks','friends','kadjar','season','tickets','medals','keep','pro','study','rules'];const get=Storage.prototype.getItem;Storage.prototype.getItem=function(k){return /^lili\./.test(k)?K.some(q=>k.endsWith(q))?['{"n":"x","used":7,"till":null,"gift":"a"}','[1,2','null','"%"','{"p":{"x":1e9}}'][k.length%5]:get.call(this,k):get.call(this,k)};
        Storage.prototype.setItem=function(){throw new DOMException('full','QuotaExceededError')}});
      await alone(f,'free');await wait(400);await walks(f,'at home');await f.tap('#play-open');await wait(200);assert(await f.isVisible('#play-window'));await f.keyboard.press('Escape');await f.tap('#pause');await f.tap('#home');await yard(f);await walks(f,'in the yard');await f.tap('#play-open');await wait(200);assert(await f.isVisible('#play-window'));await f.context().close();console.log('store OK')
    }
    if(!part||part==='clock'){
      step='the clock';const p=await page(()=>{const real=Date.now.bind(Date);window.__off=0;Date.now=()=>real()+window.__off});await yard(p);
      const T=f=>p.evaluate(f);await T(()=>{const t=liliTest.outing.tickets;t.ready=true;for(let i=0;i<3;i++)t.take('worm')});const n=await T(()=>liliTest.outing.tickets.count());
      for(const [name,off] of [['a year on',3.2e10],['two years back',-6.3e10],['right again',0]]){
        step='the clock is '+name;await T('window.__off='+off);await wait(900);const q=await T(()=>{const t=liliTest.outing.tickets;return {n:t.count(),again:t.count(),left:t.left('bike')}});
        assert(q.n>=n&&q.n<=Math.max(n,3)&&q.n===q.again,name+': '+JSON.stringify(q)+' tickets, there were '+n);await walks(p,name)
      }
      step='a present comes also after the clock was put back';const before=await T(()=>liliTest.outing.tickets.count());if(before)await T(()=>{const t=liliTest.outing.tickets;while(t.count())t.take('worm')});await T('window.__off=3700000');assert.equal(await T(()=>liliTest.outing.tickets.count()),1,'no present after an hour');
      step='the ride goes on with the clock two years back';await T(()=>{const t=liliTest.outing.tickets;t.earn(1);t.take('bike')});await T('window.__off=-6.3e10');await wait(600);await T('window.__off=0');await wait(300);await walks(p,'after the clock');await p.context().close();console.log('clock OK')
    }
    if(!part||part==='ticket'){
      step='the last ticket';const p=await page();await yard(p);const T=f=>p.evaluate(f);
      await T(()=>{const t=liliTest.outing.tickets;t.ready=true;for(let i=0;i<9;i++)t.take('bike')||t.take('worm');while(t.count())t.take('worm')});assert.equal(await T(()=>liliTest.outing.tickets.count()),0);
      // He asks for the ride with nothing in his purse: the sums are offered, «no» leads back to the walk.
      await T(()=>{const t=liliTest.outing.tickets;window.went=0;t.rules().games.test=0;for(let i=0;i<3;i++)t.take('test');t.fee('test',()=>{went++})});await wait(400);await shot(p,'ticket');assert.equal(await T('went'),0);
      assert(await T(()=>liliTest.outing.showing()),'nobody tells him why it does not begin');for(let i=0;i<3&&await T(()=>liliTest.outing.showing());i++){await p.keyboard.press('Escape');await wait(300)}
      assert(!await T(()=>liliTest.outing.showing()),'the question stays');await walks(p,'after «no»');
      // Two games want the same last one at the same moment: only one begins, the other asks.
      step='one ticket, two games';await T(()=>{const t=liliTest.outing.tickets;t.earn(1);window.went=0;t.fee('test',()=>{went++});t.fee('test',()=>{went++})});await wait(300);assert.equal(await T('went'),1);assert.equal(await T(()=>liliTest.outing.tickets.count()),0);
      for(let i=0;i<3&&await T(()=>liliTest.outing.showing());i++){await p.keyboard.press('Escape');await wait(300)}await walks(p,'after it');
      // Spent on another page of the same browser in the middle: never less than none.
      step='nothing below none';await T(()=>{const t=liliTest.outing.tickets;t.back('worm');t.back('worm');for(let i=0;i<5;i++)t.take('worm')});assert.equal(await T(()=>liliTest.outing.tickets.count()),0);await p.context().close();console.log('ticket OK')
    }
    if(!part||part==='graphics')for(const [name,back] of [['flat',true],['yard',true],['flat',false],['yard',false]]){
      step='the graphics are lost in the '+name+(back?'':' and do not come back');const p=await page();
      if(name==='flat'){await alone(p,'free');await wait(600);await p.evaluate(()=>{const g=liliTest.games.rules,c=g.menu().find(c=>c.id==='hall-bed'||/bed/.test(c.id));if(c.go)c.go();else{Object.assign(liliTest.state.p,{x:c.at.x,z:c.at.z});g.send(c.at,c.then)}});await button(p,name);await p.tap('#yard-act')}
      else{await yard(p);await p.evaluate(()=>{const w=liliTest.outing.debug().walk,c=w.games.menu().find(c=>c.id==='swing')||w.games.menu().find(c=>c.at);Object.assign(w.lead(),{x:c.at.x,z:c.at.z});w.send(c.at,c.then)});await button(p,name);await p.tap('#yard-act')}
      await wait(900);await p.evaluate(()=>{window.__same=1;const gl=liliTest.world.renderer.getContext();window.__ext=gl.getExtension('WEBGL_lose_context');__ext.loseContext()});await wait(500);
      assert(/Возвращаемся/.test(await p.textContent('#loading'))&&await p.isVisible('#loading'),'the page says nothing');await shot(p,'lost-'+name);
      if(back)await p.evaluate(()=>{__ext.restoreContext()}).catch(()=>{});
      // Given back or not: soon there is a fresh page, not a word that stands there for ever.
      await p.waitForFunction(()=>!window.__same&&window.liliTest&&document.getElementById('loading').hidden,null,{timeout:back?15000:25000}).catch(()=>{throw Error('the word on the loading screen stands there for ever')});
      await p.waitForFunction(()=>document.getElementById('duo').offsetWidth>0||document.getElementById('lobby')&&document.getElementById('lobby').offsetWidth>0||document.getElementById('hud').offsetWidth>0);
      if(!back&&name==='yard'){
        // Again and again: then it does not turn in a circle, there is a button.
        for(let i=0;i<3;i++){await p.evaluate(()=>{window.__same=1;liliTest.world.renderer.getContext().getExtension('WEBGL_lose_context').loseContext()});await p.waitForFunction(()=>!window.__same&&window.liliTest||document.querySelector('#loading button'),null,{timeout:25000});if(await p.isVisible('#loading button'))break;await p.waitForFunction(()=>window.liliTest&&document.getElementById('loading').hidden)}
        assert(await p.isVisible('#loading button'),'the page loads itself in a circle');await shot(p,'lost-again');await p.tap('#loading button');await p.waitForFunction(()=>window.liliTest&&document.getElementById('loading').hidden)
      }
      await p.context().close();console.log('graphics, '+name+(back?'':', not given back')+' OK')
    }
    assert.deepEqual(errors,[]);console.log('PASS · hardship: no store, the clock, the last ticket, the graphics')
  }catch(e){console.error('FAIL at «'+step+'» '+(e.stack||e)+'\n'+errors.slice(0,5).join('\n').slice(0,1500));process.exitCode=1}
  finally{await Promise.race([browser.close(),wait(4000)]);process.exit()}
})();
