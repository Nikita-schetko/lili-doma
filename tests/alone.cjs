// The first screen with its one button, and «Играть одному» behind it: the three cards, what a hunt
// has found, two quick taps, Enter and Escape, no answer from the common yard, the way there out of
// the yard and out of the flat of the others. Needs the debug build.
// BASE=http://127.0.0.1:4175/ ENGINE=webkit SHOTS=/folder node tests/alone.cjs
const {chromium,webkit}=require('./browser.cjs'),assert=require('node:assert/strict');
const {alone,openAlone}=require('./menu.cjs');
const base=process.env.BASE||'http://127.0.0.1:4175/',shots=process.env.SHOTS,kind=process.env.ENGINE==='webkit'?webkit:chromium;
const guard=setTimeout(()=>{console.log('TOO LONG at',step);process.exit(1)},+process.env.LIMIT||150000);
let step='start';
(async()=>{
  const b=await kind.launch(kind===chromium?{args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']}:{}),errors=[];
  // A room of its own for every page: other tests may play on the same server.
  const guest=async(w,h,room)=>{
    const c=await b.newContext({viewport:{width:w,height:h},isMobile:true,hasTouch:true}),p=await c.newPage();
    p.setDefaultTimeout(20000);p.on('pageerror',e=>errors.push(e.message));
    p.link=base+(room?'#yard='+room:'');await p.goto(p.link);await ready(p);return p
  };
  const ready=p=>p.waitForFunction(()=>window.liliTest&&document.getElementById('loading').hidden,null,{timeout:40000});
  const shot=(p,n)=>shots?p.screenshot({path:shots+'/alone-'+n+'.jpg',type:'jpeg',quality:88}):null,wait=ms=>new Promise(r=>setTimeout(r,ms));
  const mode=p=>p.evaluate(()=>liliTest.state.mode),code=()=>Array.from({length:32},()=>Math.floor(Math.random()*16).toString(16)).join('');
  // What can be pressed, from top to bottom.
  const seen=(p,where)=>p.evaluate(q=>Array.from(document.querySelectorAll(q+' button')).filter(b=>b.getClientRects().length).map(b=>{const r=b.getBoundingClientRect();return [b.id||b.className,r.left,r.top,r.right,r.bottom]}),where);
  const apart=(a,q)=>a[1]>=q[3]-.5||q[1]>=a[3]-.5||a[2]>=q[4]-.5||q[2]>=a[4]-.5;
  const inside=(all,w,h)=>{for(const q of all)assert(q[1]>=0&&q[2]>=0&&q[3]<=w+.5&&q[4]<=h+.5,step+': '+q.join()+' is off the screen');for(const a of all)for(const q of all)if(a!==q)assert(apart(a,q),step+': '+a[0]+' lies on '+q[0])};
  const home=async p=>{await p.tap('#pause');await p.tap('#home');await p.waitForSelector('#cover:not([hidden])');assert.equal(await mode(p),'menu')};
  try{
    for(const [w,h] of [[1024,768],[768,1024],[820,1073],[900,820],[390,844],[375,553],[320,568],[844,390],[568,320],[1920,1000]]){
      step='first screen '+w+'x'+h;const p=await guest(w,h);await p.evaluate(()=>document.fonts.ready);await wait(250);await shot(p,'cover-'+w);
      const all=await seen(p,'body');assert.deepEqual(all.map(q=>q[0]).sort(),['duo','help','sound'],step+': something else to press');inside(all,w,h);
      assert.equal((await p.innerText('#duo')).trim(),'Играть вместе');
      const area=q=>(q[3]-q[1])*(q[4]-q[2]),duo=all.find(q=>q[0]==='duo'),round=all.find(q=>q[0]==='help');assert(area(duo)>area(round)*4&&duo[4]-duo[2]>=52,step+': the big button is small '+duo.join());
      // Neither the logo nor the button lies on her face, and the button not on the logo.
      const [logo,face]=await p.evaluate(()=>{
        const r=document.querySelector('#hero h1').getBoundingClientRect(),{world}=liliTest,head=world.dog.root.getObjectByName('Head'),v=head.position.clone();head.getWorldPosition(v);v.project(world.camera);
        const x=(v.x+1)/2*innerWidth,y=(1-v.y)/2*innerHeight,k=innerHeight*(innerWidth>innerHeight?.07:.045);return [['logo',r.left,r.top,r.right,r.bottom],['her face',x-k,y-k,x+k,y+k]]
      });
      for(const q of [duo,logo])assert(apart(q,face),step+': '+q+' lies on '+face);assert(apart(duo,logo),step+': the button lies on the logo');
      assert(logo[1]>=0&&logo[2]>=-3,step+': the logo is cut off '+logo);
      step='the window '+w+'x'+h;await p.tap('#duo');await p.waitForSelector('.lobby-seat[data-state=free]');if(await p.isVisible('#lobby-later'))await p.tap('#lobby-later');await wait(420);await shot(p,'window-'+w);
      const link=await p.evaluate(()=>{const s=document.querySelector('#lobby section').getBoundingClientRect(),r=document.getElementById('lobby-alone').getBoundingClientRect();return [r.bottom-8<=s.bottom,document.getElementById('lobby-alone').textContent]});assert.deepEqual(link,[true,'Играть одному'],step);
      step='the sheet '+w+'x'+h;await openAlone(p);await wait(420);await shot(p,'sheet-'+w);
      const sheet=await seen(p,'#lobby section');assert.deepEqual(sheet.filter(q=>/start|free/.test(q[0])).map(q=>q[0]),['yard-start','start','free'],step);assert.equal(sheet.length,7,step+': '+sheet.map(q=>q[0]));inside(sheet,w,h);
      for(const q of sheet.slice(-3))assert(q[3]-q[1]>=90&&q[4]-q[2]>=88,step+': a small card '+q);
      assert.equal(await p.isVisible('#hunt'),false);assert(!/Продолжить/.test(await p.innerText('body')));
      await p.context().close()
    }
    step='two quick taps';const p=await guest(390,844);
    const at=async id=>{const r=await p.locator(id).boundingBox();return [r.x+r.width/2,r.y+r.height/2]},tapAt=q=>p.touchscreen.tap(q[0],q[1]);
    await openAlone(p);await wait(420);const card=await at('#start');await p.tap('#lobby-back');await wait(420);assert(await p.isVisible('#lobby-alone'));assert(!await p.isVisible('#solo'));
    for(let i=0;i<3;i++){
      await p.evaluate(()=>document.getElementById('lobby-alone').click());await tapAt(card);await wait(60);await tapAt(card);
      assert(await p.isVisible('#solo'),'the finger that opened the sheet has started a game');assert.equal(await mode(p),'menu');await p.tap('#lobby-back');await wait(420)
    }
    // Somebody comes down in time, but is lifted late.
    await p.evaluate(()=>document.getElementById('lobby-alone').click());
    if(kind===chromium){
      const cdp=await p.context().newCDPSession(p),touch=(type,points)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:points});
      await touch('touchStart',[{x:card[0],y:card[1]}]);await wait(420);await touch('touchEnd',[]);await wait(30);assert(await p.isVisible('#solo'),'a finger from before has pressed the card');assert.equal(await mode(p),'menu')
    }
    await wait(420);await tapAt(card);await p.waitForFunction(()=>liliTest.state.mode==='play');
    step='a hunt that waits';const pick=n=>p.evaluate(n=>{const t=liliTest;for(const b of t.world.bones.filter(b=>!b.found).slice(0,n)){Object.assign(t.state.p,{x:b.x,z:b.z});t.tick(.016,0,0)}},n);
    await pick(2);assert.equal(await p.textContent('#count'),'2');await home(p);await openAlone(p);assert.equal(await p.textContent('#hunt'),'Найдено 2 из 5');await wait(420);await shot(p,'found');
    assert(!/Продолжить/.test(await p.innerText('body')));await alone(p,'start');assert.equal(await p.textContent('#count'),'2');
    step='run about, and the hunt still waits';await home(p);await alone(p,'free');assert.equal(await mode(p),'free');assert(await p.isVisible('#throw'));await home(p);
    await openAlone(p);assert.equal(await p.textContent('#hunt'),'Найдено 2 из 5');
    step='the yard alone';await alone(p,'yard-start');await p.waitForFunction(()=>liliTest.outing.active()&&!liliTest.outing.busy());assert.equal(await p.evaluate(()=>liliTest.outing.party()),false);await p.tap('#pause');await shot(p,'pause-yard');await p.tap('#resume');await home(p);
    step='keys';await p.reload();await ready(p);await p.keyboard.press('Enter');await p.waitForSelector('#lobby:not([hidden])');await openAlone(p);await p.keyboard.press('Escape');await wait(60);
    assert(await p.isVisible('#lobby-alone'));assert(!await p.isVisible('#solo'));await p.keyboard.press('Escape');await p.waitForSelector('#lobby',{state:'hidden'});await p.keyboard.press('Enter');await p.waitForSelector('#lobby:not([hidden])');await p.keyboard.press('Escape');
    // A button with the focus answers by itself, and in a game Enter opens nothing.
    await p.focus('#help');await p.keyboard.press('Enter');await p.waitForSelector('#guide:visible');assert(!await p.isVisible('#lobby'));await p.tap('#ok');
    await alone(p,'free');await p.keyboard.press('Enter');await wait(100);assert(!await p.isVisible('#lobby'));await p.context().close();

    // Out of the common yard and out of the flat of the others: the hero is free again.
    step='from the others';const room=code(),q=await guest(1024,768,room),eye=await guest(844,390,room);
    const taken=()=>eye.evaluate(()=>document.querySelectorAll('.lobby-seat')[0].dataset.state),lili=async()=>{if(!await q.isVisible('#lobby'))await q.tap('#duo');await q.locator('.lobby-seat').nth(0).tap();await q.waitForFunction(()=>liliTest.outing.party()&&!liliTest.outing.busy());await eye.waitForFunction(()=>document.querySelectorAll('.lobby-seat')[0].dataset.state==='taken')};
    const left=async why=>{await eye.waitForFunction(()=>document.querySelectorAll('.lobby-seat')[0].dataset.state==='free').catch(()=>{throw Error(why)});assert.equal(await q.evaluate(()=>liliTest.outing.party()||liliTest.outing.active()||liliTest.chase.visiting()),false,why)};
    await lili();assert.equal(await taken(),'taken');await q.tap('#pause');await q.tap('#yard-crew');await alone(q,'start');assert.equal(await mode(q),'play');await left('he hunts at home, and Lili is still his');
    step='from the flat of the others';await home(q);await lili();await q.tap('#pause');await q.tap('#yard-leave');await q.waitForFunction(()=>liliTest.chase.visiting()&&!liliTest.outing.busy());await wait(500);
    await q.tap('#pause');await q.tap('#yard-crew');await alone(q,'free');assert.equal(await mode(q),'free');await left('he runs about alone, and Lili is still his');
    // Whoever only looks and goes back plays on as he was.
    step='only looked';await home(q);await lili();await q.tap('#pause');await q.tap('#yard-crew');await openAlone(q);await q.tap('#lobby-back');await wait(420);await q.tap('#lobby-close');assert(await q.evaluate(()=>liliTest.outing.party()&&liliTest.outing.active()));await home(q);
    await eye.context().close();await q.context().close();

    // Whoever is alone finds the others from every pause, and whoever only looks goes on alone.
    step='from alone to the others';const y=code(),pal=await guest(1024,768,y),me=await guest(390,844,y),hero=(w,i)=>w.locator('.lobby-seat').nth(i).tap(),crew=w=>w.waitForFunction(()=>liliTest.outing.party()&&!liliTest.outing.busy());
    await hero(pal,1);await crew(pal);
    for(const [card,was] of [['yard-start','yard'],['start','play'],['free','free']]){
      step='from alone to the others: '+card;await alone(me,card);await me.waitForFunction(m=>liliTest.state.mode===m&&!liliTest.outing.busy(),was);await me.tap('#pause');await wait(80);await shot(me,'pause-'+card);
      assert.equal((await me.innerText('#yard-crew')).trim(),'Играть вместе');inside(await seen(me,'#panel'),390,844);
      await me.tap('#yard-crew');await me.waitForFunction(()=>document.querySelectorAll('.lobby-seat')[1].dataset.state==='taken');await wait(420);await me.tap('#lobby-close');assert.equal(await mode(me),was);
      await me.tap('#pause');await me.tap('#yard-crew');await me.waitForSelector('.lobby-seat[data-state=free]');await wait(420);await hero(me,0);await crew(me);
      // Among the others the button has its old name.
      await me.tap('#pause');assert.equal((await me.innerText('#yard-crew')).trim(),'Кто играет?');await me.tap('#home');await me.waitForSelector('#cover:not([hidden])')
    }
    await me.context().close();await pal.context().close();

    step='no answer';const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true}),r=await c.newPage();r.setDefaultTimeout(30000);r.on('pageerror',e=>errors.push(e.message));
    await r.addInitScript(()=>{const Real=WebSocket;window.WebSocket=class{constructor(url){if(window.answers)return new Real(url);setTimeout(()=>{if(this.onerror)this.onerror({});if(this.onclose)this.onclose({code:1006})},20)}send(){}close(){}addEventListener(){}}});
    await r.goto(base);await ready(r);await r.tap('#duo');await r.waitForFunction(()=>document.getElementById('lobby-title').textContent==='Пока нет связи');await wait(420);await shot(r,'off');
    const off=(await seen(r,'#lobby section')).map(q=>q[0]);for(const id of ['yard-start','start','free','lobby-flat','lobby-close'])assert(off.includes(id),'no '+id+' while the yard does not answer');for(const id of ['lobby-alone','lobby-back','lobby-call','lobby-seat'])assert(!off.includes(id),id+' while the yard does not answer');
    await alone(r,'free');assert.equal(await mode(r),'free');await home(r);await alone(r,'yard-start');await r.waitForFunction(()=>liliTest.outing.active()&&!liliTest.outing.busy());
    // The yard answers after all, and the four heroes come where the cards have been: nothing answers a finger on its way.
    step='it answers late';await home(r);await r.tap('#duo');await r.waitForFunction(()=>document.getElementById('lobby-title').textContent==='Пока нет связи');await wait(420);
    await r.evaluate(()=>{const t=document.getElementById('lobby-title');new MutationObserver(()=>{window.quiet=getComputedStyle(document.querySelector('.lobby-seat')).pointerEvents}).observe(t,{childList:true,characterData:true,subtree:true});window.answers=true;window.dispatchEvent(new Event('online'))});
    await r.waitForFunction(()=>window.quiet);assert.equal(await r.evaluate(()=>window.quiet),'none');await r.waitForSelector('.lobby-seat[data-state=free]');await wait(420);await r.tap('.lobby-seat');await r.waitForFunction(()=>liliTest.outing.party()&&!liliTest.outing.busy());
    assert.deepEqual(errors,[]);
    console.log('PASS · one button on ten screens, three cards for one behind it, two quick taps start nothing, a hunt says what it has found, Enter and Escape, no answer, the way out of the yard and of the flat')
  }catch(e){console.error('at',step,errors);throw e}
  finally{clearTimeout(guard);await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
