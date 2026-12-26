// The calendar with doors on the page: five gifts on the first screen, each unwrapped with taps alone, what is still shut is
// grey with its day, a sign stands beside it in the yard, and a page left open over night brings the new gift by itself.
// Wants the debug build: `?calendar=28` is that day. PORT=4361, BROWSER=webkit, SHOTS=/folder for pictures.
const assert=require('node:assert/strict'),browsers=require('./browser.cjs');
// A gift hops all the time, the program would wait for it to stand still. A child does not.
const hop={force:true};
const base=process.env.BASE||'http://127.0.0.1:'+(process.env.PORT||4175),kit=process.env.BROWSER==='webkit',shots=process.env.SHOTS;
(async()=>{
  const browser=await (kit?browsers.webkit:browsers.chromium).launch(kit?{}:{args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']});
  async function page(width,height){
    const c=await browser.newContext({viewport:{width,height},hasTouch:true}),p=await c.newPage();p.errors=[];p.on('pageerror',e=>p.errors.push(e.message));p.setDefaultTimeout(40000);
    p.shot=n=>shots?p.screenshot({path:shots+'/'+width+'-'+n+'.jpg',type:'jpeg',quality:84}):null;
    p.day=async d=>{await p.goto(base+'/?calendar='+d);await p.waitForSelector('#gifts button');await p.waitForTimeout(500)};
    p.gift=i=>p.locator('#gifts button').nth(i);p.states=()=>p.$$eval('#gifts button',l=>l.map(b=>b.className).join());return p
  }
  async function menu(width,height){
    const p=await page(width,height);await p.day(26);assert.equal(await p.states(),'shut,shut,shut,shut,shut');await p.shot('26');
    // Nothing lies on anything, and all of it is on the screen.
    const boxes=await p.$$eval('#gifts button,#duo',l=>l.map(e=>{const r=e.getBoundingClientRect();return [r.left,r.top,r.right,r.bottom]})),all=boxes.slice(1),duo=boxes[0];
    for(const b of all){assert(b[0]>=0&&b[2]<=width&&b[3]<=height&&b[1]>=duo[3]-1,width+'x'+height+': a gift lies at '+b+', the button at '+duo);assert(b[2]-b[0]>=38,'a gift is '+(b[2]-b[0])+' wide')}
    await p.gift(3).tap(hop);assert.equal(await p.locator('.nights svg').count(),4);assert.equal(await p.locator('#gift-cards.grey div').count(),5);await p.shot('soon');await p.locator('#gift-sheet .cta').tap();assert(await p.locator('#gift-window').isHidden());
    await p.day(31);assert.equal(await p.states(),'ready,ready,ready,ready,ready');
    for(let i=0;i<5;i++){
      await p.gift(i).tap(hop);const s=p.locator('.stage');await p.waitForTimeout(150);await p.shot('gift'+i);const r=await s.boundingBox();
      // As a child does it: here and there with one finger, no drawing.
      for(let n=0;n<70&&await s.count();n++){await p.touchscreen.tap(r.x+r.width*(.5+.34*Math.cos(n*2.4)*Math.sqrt((n%35+1)/35)),r.y+r.height*(.52+.4*Math.sin(n*2.4)*Math.sqrt((n%35+1)/35))).catch(()=>{});await p.waitForTimeout(45);if(i===2)break;if((await p.states()).split(',')[i]==='done'||await p.locator('#gift-cards.pop').count())break}
      // The cracker has a ring to pull; three plucks do as well.
      if(i===2)for(let n=0;n<3;n++){const k=Math.min(r.width/400,r.height/300);await p.touchscreen.tap(r.x+r.width/2-24*k,r.y+r.height/2+78*k);await p.waitForTimeout(60)}
      await p.waitForSelector('#gift-cards.pop');assert(await p.locator('#gift-cards.pop div').count()>=4);await p.waitForTimeout(900);await p.shot('cards'+i);
      const last=await p.locator('#gift-sheet .cta').last().boundingBox();assert(last.y+last.height<=height+1||await p.$eval('#gift-sheet',e=>e.scrollHeight>e.clientHeight),'the button is off the screen');
      await p.locator('#gift-close').tap()
    }
    assert.equal(await p.states(),'done,done,done,done,done');await p.reload();await p.waitForSelector('#gifts button');assert.equal(await p.states(),'done,done,done,done,done');
    await p.gift(4).tap(hop);await p.keyboard.press('Escape');assert(await p.locator('#gift-window').isHidden());assert(await p.locator('#overlay').isHidden(),'Escape has opened something behind it');
    await p.gift(4).tap(hop);await p.locator('#gift-sheet .cta').last().tap();await p.waitForTimeout(400);assert(await p.locator('#lobby').isVisible(),'«Играть!» leads nowhere');
    assert.deepEqual(p.errors,[]);await p.context().close()
  }
  async function night(){
    const p=await page(1024,768);
    // Half a minute before midnight. `late` moves the clock on.
    await p.addInitScript(()=>{const now=Date.now.bind(Date),from=now(),start=new Date(2026,11,26,23,59,30).getTime();Date.now=()=>start+(+localStorage.getItem('test.late')||0)+now()-from});
    await p.goto(base+'/?calendar');await p.waitForSelector('#gifts button');assert.equal(await p.states(),'shut,shut,shut,shut,shut');
    await p.evaluate(()=>{window.old=true;localStorage.setItem('test.late','60000')});await p.gift(0).tap(hop);await p.waitForTimeout(300);await p.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));await p.waitForTimeout(500);assert(await p.evaluate(()=>window.old===true),'the page went away under his finger');
    await p.locator('#gift-close').tap();await p.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));await p.waitForFunction(()=>!window.old&&!!document.querySelector('#gifts button'));assert.equal(await p.states(),'ready,shut,shut,shut,shut');
    await p.gift(0).focus();await p.keyboard.press('Enter');await p.waitForSelector('.stage');await p.locator('.stage').focus();for(let i=0;i<3;i++){await p.keyboard.press('Enter');await p.waitForTimeout(80)}await p.waitForSelector('#gift-cards.pop');assert(await p.locator('#overlay').isHidden(),'Enter went to the page behind');
    assert.deepEqual(p.errors,[]);await p.context().close()
  }
  async function yard(width,height){
    const p=await page(width,height);await p.goto(base+'/?yard=1&season=winter&calendar=27');await p.waitForFunction(()=>window.liliTest&&liliTest.outing.debug().walk&&!liliTest.outing.busy()&&document.getElementById('hud').classList.contains('yard'));await p.waitForTimeout(900);
    assert.equal(await p.textContent('#play-open small'),'Новое!');await p.locator('#play-open').tap(hop);await p.waitForTimeout(300);await p.shot('games');
    const titles=q=>p.$$eval('#play-cards button.'+q+' span',l=>l.map(e=>e.textContent));
    assert.deepEqual((await titles('fresh')).sort(),['Карусель','Качели','Сосиски!','Тренажёр']);const grey=await titles('later');assert(grey.indexOf('Баскетбол')>=0&&grey.indexOf('Карусель')<0&&grey.length===11,grey.join());
    await p.locator('#play-cards button.later').first().tap();assert.equal(await p.textContent('#play-word'),'Поспи одну ночку!');assert(await p.locator('#play-window').isVisible());await p.shot('grey');
    await p.locator('#play-cards button.fresh',{hasText:'Карусель'}).tap();await p.waitForTimeout(300);await p.evaluate(()=>liliTest.outing.debug().walk.stop&&liliTest.outing.debug().walk.stop());
    await p.evaluate(()=>{const b=liliTest.outing.debug().walk.lead();b.x=11.4;b.z=2.9});await p.waitForFunction(()=>/Откроется завтра/.test((document.getElementById('yard-act')||{}).textContent||''));await p.shot('sign');
    await p.locator('#yard-act').tap();await p.waitForFunction(()=>/Поспи одну ночку/.test(document.getElementById('tip').textContent));assert(await p.evaluate(()=>!liliTest.outing.debug().walk.games.busy()));
    assert.deepEqual(p.errors,[]);await p.context().close()
  }
  const parts={menu:()=>menu(1024,768),phone:()=>menu(390,844),flat:()=>menu(844,390),small:()=>menu(320,568),night,yard:()=>yard(1024,768),pocket:()=>yard(390,844)},want=(process.env.PART||'menu,phone,flat,small,night,yard,pocket').split(',');
  for(const n of want){await parts[n]();console.log('ok · '+n)}
  await browser.close();console.log('PASS · gifts: grey ones wait, each is unwrapped with taps, the new games stand first, a page open over night renews itself')
})().catch(e=>{console.error(e);process.exit(1)});
