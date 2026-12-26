// The calendar where the site is really entered: by the link of the family, that is with «Кто играет?» in front. The gifts
// come first, a page left open over night in that window renews itself and never twice, and two friends whose pages are of
// different days play in one yard. Wants the debug build. PORT=4372, PART=start,night,clock,offline,card,site,two, BROWSER=webkit, SHOTS=/folder.
const assert=require('node:assert/strict'),browsers=require('./browser.cjs');
const base=(process.env.BASE||'http://127.0.0.1:'+(process.env.PORT||4175)).replace(/\/$/,''),kit=process.env.BROWSER==='webkit',shots=process.env.SHOTS;
const wait=ms=>new Promise(r=>setTimeout(r,ms)),code=()=>Array.from({length:32},()=>Math.floor(Math.random()*16).toString(16)).join('');
(async()=>{
  const browser=await (kit?browsers.webkit:browsers.chromium).launch(kit?{}:{args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']});
  async function page(width=1024,height=768,before){
    const c=await browser.newContext({viewport:{width,height},hasTouch:true}),p=await c.newPage();p.errors=[];p.loads=0;p.on('pageerror',e=>p.errors.push(e.message));p.on('load',()=>p.loads++);p.setDefaultTimeout(30000);
    if(before)await p.addInitScript(before);p.begin=async q=>{await p.goto(base+'/?'+q);await p.waitForFunction(()=>window.liliTest&&document.getElementById('loading').hidden);await wait(300)};
    p.shot=n=>shots?p.screenshot({path:shots+'/'+n+'-'+width+'.jpg',type:'jpeg',quality:82}):null;p.lobby=()=>p.evaluate(()=>liliTest.social.showing());p.done=async()=>{assert.deepEqual(p.errors,[]);await c.close()};return p
  }
  // The clock of the tablet, half a minute before midnight. `late` moves it on.
  const eve=()=>{const now=Date.now.bind(Date),from=now(),start=new Date(2026,11,26,23,59,30).getTime();Date.now=()=>start+(+localStorage.getItem('test.late')||0)+now()-from};
  const wake=p=>p.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));
  async function start(){
    const link='#yard='+code();
    for(const [w,h] of [[1024,768],[390,844]]){
      const p=await page(w,h);await p.begin('calendar=27'+link);assert(!await p.lobby(),'«Кто играет?» lies over the gift');
      const r=await p.locator('#gifts .ready').boundingBox();assert(await p.evaluate(([x,y])=>!!document.elementFromPoint(x,y).closest('#gifts'),[r.x+r.width/2,r.y+r.height/2]),'something lies on the gift');await p.shot('start');
      await p.locator('#gifts button').first().tap({force:true});await p.locator('.stage').focus();for(let i=0;i<3;i++){await p.keyboard.press('Enter');await wait(80)}await p.waitForSelector('#gift-cards.pop');/* The button wakes up when the last card has landed. */await wait(1250);await p.locator('#gift-sheet .cta').last().tap();await wait(300);assert(await p.lobby(),'«Играть!» leads nowhere');
      // Unwrapped: from now on it is as it was before the calendar.
      await p.reload();await p.waitForFunction(()=>window.liliTest&&document.getElementById('loading').hidden);await wait(300);assert(await p.lobby(),'the link does not open «Кто играет?» any more');await p.done()
    }
    // While all of them are grey the first start shows them, the second one is as ever. A debug build without the calendar is as ever at once.
    const p=await page();await p.begin('calendar=26'+link);assert(!await p.lobby());assert.equal(await p.locator('#gifts .shut').count(),5);await p.reload();await p.waitForFunction(()=>window.liliTest&&document.getElementById('loading').hidden);await wait(300);assert(await p.lobby());
    const q=await page();await q.begin('x=1'+link);assert(await q.lobby());await p.done();await q.done()
  }
  async function night(){
    const p=await page(1024,768,eve);await p.begin('calendar#yard='+code());await p.locator('#duo').tap();await wait(400);assert(await p.lobby());
    // He writes his name: nothing goes away under his fingers.
    await p.evaluate(()=>{window.old=true;localStorage.setItem('test.late','60000')});await p.focus('#lobby-name');await wake(p);await wait(500);assert(await p.evaluate(()=>window.old===true),'the page went away while he wrote');
    await p.evaluate(()=>document.activeElement.blur());const n=p.loads;await wake(p);await p.waitForFunction(()=>!window.old&&!!document.querySelector('#gifts .ready'));await wait(300);assert(!await p.lobby());assert.equal(p.loads,n+1);
    await wake(p);await wait(400);assert.equal(p.loads,n+1,'it loads itself again and again');await p.done()
  }
  // A clock that jumps: a page that has been renewed is not old, whatever the clock does then.
  async function clock(){
    const p=await page(1024,768,eve);await p.begin('calendar');
    for(const late of [4*864e5,0,9*864e5,-400*864e5]){await p.evaluate(n=>localStorage.setItem('test.late',String(n)),late);const n=p.loads;for(let i=0;i<4;i++){await wake(p).catch(()=>{});await wait(700)}assert(p.loads<=n+1,'the clock jumps by '+late/864e5+' days, the page was loaded '+(p.loads-n)+' times')}
    await p.done();
    // Nothing can be kept, as in a private window of an old Safari.
    const q=await page(1024,768,()=>{for(const k of ['localStorage','sessionStorage'])Object.defineProperty(window,k,{configurable:true,get(){throw new DOMException('The operation is insecure.','SecurityError')}})});
    await q.begin('calendar=28#yard='+code());const n=q.loads;assert.equal(await q.locator('#gifts .ready').count(),2);for(let i=0;i<3;i++){await wake(q);await wait(300)}assert.equal(q.loads,n);await q.done()
  }
  // A tablet wakes up, and for a few seconds it has no network: the game stays until the site answers.
  async function offline(){
    const p=await page(1024,768,eve);await p.begin('calendar');await p.evaluate(()=>{window.old=true;localStorage.setItem('test.late','60000')});
    await p.context().setOffline(true);await wake(p);await wait(900);assert(await p.evaluate(()=>window.old===true&&!!document.querySelector('#gifts button')).catch(()=>false),'without a network the game has gone away');
    await p.context().setOffline(false);await wake(p);await p.waitForFunction(()=>!window.old&&!!document.querySelector('#gifts .ready'));await p.done()
  }
  // It is a new day while somebody plays: the card in the window brings him there, in the yard and at home. In the menu it comes at once.
  async function card(){
    for(const where of ['yard=1&season=winter','room=kitchen']){
      const p=await page(1024,768,eve);await p.begin(where+'&calendar');await wait(1200);await p.waitForSelector('#play-open:not([hidden])');await p.evaluate(()=>{window.old=true;localStorage.setItem('test.late','60000')});await wake(p);await wait(500);assert(await p.evaluate(()=>window.old===true),'the page went away while he played');
      await p.locator('#play-open').tap({force:true});const c=p.locator('#play-cards button',{hasText:'Новый подарок!'});await c.waitFor();await p.shot('card-'+where.slice(0,4));await c.tap();await p.waitForFunction(()=>!window.old&&!!window.liliTest);await p.done()
    }
    const p=await page(1024,768,eve);await p.begin('room=kitchen&calendar');await p.evaluate(()=>{window.old=true;localStorage.setItem('test.late','60000')});await p.tap('#pause');await p.tap('#home');await wait(150);await p.tap('#duo').catch(()=>{});await p.waitForFunction(()=>!window.old,null,{timeout:4000});await p.done()
  }
  // As on the site: https, the family room and the date come with /api/home. `day` is what the site says, the tablet believes `believes`.
  async function site(){
    const come=async(date,believes)=>{
      const p=await page(1024,768,'{const now=Date.now.bind(Date),from=now(),start='+new Date(2026,11,believes,12).getTime()+';Date.now=()=>start+(+(localStorage.getItem("test.late")||0))+now()-from}');p.date=date;p.room=code();
      await p.route('https://lili.test/**',async r=>{const u=new URL(r.request().url());if(u.pathname==='/api/home'){const h={'content-type':'application/json'};if(p.date)h.date=p.date;return r.fulfill({status:p.status||200,headers:h,body:JSON.stringify({room:p.room})})}
        const a=await r.fetch({url:base+u.pathname+u.search});return r.fulfill({response:a})});
      p.ready=async()=>{await p.waitForFunction(()=>window.liliTest&&document.getElementById('loading').hidden);await wait(300)};await p.goto('https://lili.test/?calendar');await p.ready();return p
    },at=(d,h=12)=>new Date(2026,11,d,h).toUTCString();
    // The site is right: it is the 28th although the tablet believes in the 20th, and the other way round. No date, or nonsense: the tablet's.
    for(const [date,believes,ready] of [[at(28),20,2],[at(26),30,0],['',29,3],['soon',29,3]]){
      const p=await come(date,believes);assert(!await p.lobby(),'«Кто играет?» lies over the gifts of the site');assert.equal(await p.locator('#gifts .ready').count(),ready,'the site says '+date+', the tablet '+believes);const n=p.loads;for(let i=0;i<3;i++){await wake(p);await wait(250)}assert.equal(p.loads,n,'no new page is needed');await p.done()}
    // The clock of the tablet runs away by three days: the site knows better, nothing is loaded. Then the day really comes, and the login has run out: the game stays.
    const p=await come(at(26,22),26);p.date=at(26,23);await p.evaluate(()=>{window.old=true;localStorage.setItem('test.late',String(3*864e5))});const n=p.loads;await wake(p);await wait(500);assert.equal(p.loads,n,'the tablet was believed');
    p.status=401;p.date=at(27);await p.evaluate(()=>localStorage.setItem('test.late',String(5*864e5)));await wake(p);await wait(500);assert.equal(p.loads,n,'a page without a login took the place of the game');
    p.status=200;await p.evaluate(()=>localStorage.setItem('test.late',String(6*864e5)));await wake(p);await p.waitForFunction(()=>!window.old&&!!window.liliTest);await p.ready();assert.equal(await p.locator('#gifts .ready').count(),1);assert.equal(p.loads,n+1);for(let i=0;i<3;i++){await wake(p);await wait(300)}assert.equal(p.loads,n+1,'it loads itself again and again');await p.done()
  }
  async function two(){
    const home=code(),P=[];for(const [day,seat,size] of [['27',0,[1024,768]],['31',2,[390,844]]]){
      const p=await page(...size);await p.begin('season=winter&calendar='+day+'#yard='+home);P.push(p);if(!await p.lobby())await p.tap('#duo');if(await p.locator('#lobby-ask').isVisible()){await p.fill('#lobby-name','Гость '+day);await p.tap('#lobby-ask .lobby-yellow')}
      await p.waitForFunction(i=>document.querySelectorAll('.lobby-seat')[i].dataset.state==='free',seat);await p.locator('#lobby-seats .lobby-seat').nth(seat).tap();await p.waitForFunction(()=>document.getElementById('hud').classList.contains('yard')&&!liliTest.outing.busy()&&liliTest.outing.party())}
    const [old,now]=P,W=(p,f,...v)=>p.evaluate('('+f+')(liliTest.outing.debug().walk,...'+JSON.stringify(v)+')'),heard=p=>W(p,w=>{const r=w.games.rounds.now();return r?r.name:''});await wait(1500);
    const walks=async p=>{const at=()=>W(p,w=>[w.lead().x,w.lead().z]),a=await at();for(const k of ['ArrowUp','ArrowLeft','ArrowDown']){await p.keyboard.down(k);await wait(600);await p.keyboard.up(k)}const b=await at();return Math.hypot(a[0]-b[0],a[1]-b[1])};
    for(const name of await W(now,w=>w.games.rounds.cards.map(c=>c.name))){
      if(!await W(now,(w,n)=>w.games.rounds.start(n),name)){console.log('  '+name+' does not begin: '+await W(now,(w,n)=>w.games.rounds.why(n),name));continue}
      const known=await W(old,(w,n)=>w.games.rounds.cards.some(c=>c.name===n),name);await wait(900);assert.equal(await heard(old),known?name:'',name+' is called');await W(now,w=>w.games.rounds.quit());for(let i=0;i<40&&(await heard(now)||await heard(old));i++)await wait(150);assert.equal(await heard(now)+await heard(old),'')
    }
    // She throws snowballs in a round he does not know, he walks about, and both see where the other one is.
    assert(await W(now,w=>w.games.rounds.start('potato')));await now.waitForFunction(()=>{const r=liliTest.outing.debug().walk.games.rounds.now();return r&&r.key==='run'});assert(await walks(old)>.4,'he stands still');await old.shot('two-old');await now.shot('two-now');
    await W(now,w=>w.games.rounds.quit());await now.waitForFunction(()=>!liliTest.outing.debug().walk.games.rounds.now());assert(await walks(now)>.4,'she stands still');await wait(1200);
    const off=async(p,q,h)=>{const a=await W(p,(w,h)=>{const b=h==='girl'?w.girl:w.dog;return [b.x,b.z]},h),b=await W(q,w=>[w.lead().x,w.lead().z]);return Math.hypot(a[0]-b[0],a[1]-b[1])};assert(await off(old,now,'girl')<.6&&await off(now,old,'dog')<.6,'they see each other somewhere else');
    for(const p of P)assert.equal(await p.evaluate(()=>liliTest.social.link().state()),'open','somebody has been cut off');await old.done();await now.done()
  }
  const parts={start,night,clock,offline,card,site,two};for(const n of (process.env.PART||'start,night,clock,offline,card,site,two').split(',')){await parts[n]();console.log('ok · '+n)}
  await browser.close();console.log('PASS · the calendar by the link of the family: the gifts first, a new page after midnight and no loop, friends with pages of different days')
})().catch(e=>{console.error(e);process.exit(1)});
