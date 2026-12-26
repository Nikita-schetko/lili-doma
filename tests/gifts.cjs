// The calendar with doors on the page: five gifts on the first screen, each unwrapped with taps alone, what is still shut is
// grey with its day, a sign stands beside it in the yard, and a page left open over night brings the new gift by itself.
// Wants the debug build: `?calendar=28` is that day. PORT=4361, BROWSER=webkit, SHOTS=/folder for pictures.
const assert=require('node:assert/strict'),browsers=require('./browser.cjs');
// A gift hops all the time, the program would wait for it to stand still. A child does not.
const hop={force:true};
const base=(process.env.BASE||'http://127.0.0.1:'+(process.env.PORT||4175)).replace(/\/$/,''),kit=process.env.BROWSER==='webkit',shots=process.env.SHOTS;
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
    assert.equal(await p.textContent('#play-open small'),'Новое!');const o=await p.locator('#play-open').boundingBox();for(let i=0;i<2;i++){await p.touchscreen.tap(o.x+o.width/2,o.y+o.height/2);await p.waitForTimeout(130)}await p.waitForTimeout(300);assert(await p.locator('#play-window').isVisible(),'the second quick tap has shut the window');await p.shot('games');
    const titles=q=>p.$$eval('#play-cards button.'+q+' span',l=>l.map(e=>e.textContent));
    assert.deepEqual((await titles('fresh')).sort(),['Карусель','Качели','Сосиски!','Тренажёр']);const grey=await titles('later');assert(grey.indexOf('Баскетбол')>=0&&grey.indexOf('Карусель')<0&&grey.length===11,grey.join());
    await p.locator('#play-cards button.later').first().tap();assert.equal(await p.textContent('#play-word'),'Поспи одну ночку!');assert(await p.locator('#play-window').isVisible());await p.shot('grey');
    // The word never lies on the card that has been tapped, also on the lowest one.
    await p.locator('#play-cards button.later').last().tap();await p.waitForTimeout(200);const [w,c]=await p.evaluate(()=>[document.getElementById('play-word'),Array.from(document.querySelectorAll('#play-cards .later')).pop()].map(e=>{const r=e.getBoundingClientRect();return [r.top,r.bottom]}));await p.shot('low');assert(w[1]<=c[0]||w[0]>=c[1],'the word lies on its card');
    await p.locator('#play-cards button.fresh',{hasText:'Карусель'}).tap();await p.waitForTimeout(300);await p.evaluate(()=>liliTest.outing.debug().walk.stop&&liliTest.outing.debug().walk.stop());
    await p.evaluate(()=>{const b=liliTest.outing.debug().walk.lead();b.x=11.4;b.z=2.9});await p.waitForFunction(()=>/Откроется завтра/.test((document.getElementById('yard-act')||{}).textContent||''));await p.shot('sign');
    await p.locator('#yard-act').tap();await p.waitForFunction(()=>/Поспи одну ночку/.test(document.getElementById('tip').textContent));assert(await p.evaluate(()=>!liliTest.outing.debug().walk.games.busy()));
    assert.deepEqual(p.errors,[]);await p.context().close()
  }
  // A clumsy child. A second quick tap falls beside the window that the first one has opened.
  async function twice(){
    for(const [w,h] of [[1024,768],[390,844],[844,390]]){const p=await page(w,h);await p.day(28);const r=await p.gift(1).boundingBox(),q=[r.x+r.width/2,r.y+r.height*.6];await p.touchscreen.tap(...q);await p.waitForTimeout(130);await p.touchscreen.tap(...q);await p.waitForTimeout(200);
      assert(await p.locator('#gift-window').isVisible(),w+'x'+h+': the second tap has shut the gift again');await p.waitForTimeout(700);await p.touchscreen.tap(w/2,3);assert(await p.locator('#gift-window').isHidden(),'a tap beside it does not shut it');await p.context().close()}
  }
  // The mouse pulls the string right out of the window and lets go there.
  async function drag(){
    const p=await page(1280,800);await p.day(29);await p.gift(2).click(hop);await p.waitForTimeout(200);const r=await p.locator('.stage').boundingBox(),x=r.x+r.width/2-24;
    await p.mouse.move(x,r.y+228);await p.mouse.down();await p.mouse.move(x,r.y+r.height+150,{steps:6});await p.mouse.up();await p.waitForSelector('#gift-cards.pop',{timeout:3000});assert(await p.locator('#gift-window').isVisible());
    await p.waitForTimeout(1200);await p.mouse.click(640,5);assert(await p.locator('#gift-window').isHidden());assert.deepEqual(p.errors,[]);await p.context().close()
  }
  // Whoever drums goes on for a moment when the lid is off: the new games stay, no button is hit by that.
  async function drum(){
    for(const [w,h] of [[390,844],[844,390],[320,568]]){const p=await page(w,h);await p.day(28);await p.gift(0).tap(hop);await p.waitForTimeout(250);const r=await p.locator('.stage').boundingBox();let after=0,first=0;
      // Six tenths of a second more: on a busy computer that is not many taps, later on a tap is meant.
      for(let n=0;n<60&&!(after>1&&Date.now()-first>600);n++){await p.touchscreen.tap(r.x+r.width/2,r.y+r.height*.93);await p.waitForTimeout(110);if(await p.locator('#gift-cards.pop').count()){if(!after++)first=Date.now()}else assert(!after,w+'x'+h+': the drumming has thrown the new games away')}
      assert(after>1);await p.waitForTimeout(700);await p.locator('.cta.next').tap();assert.equal(await p.locator('.stage').count(),1,'«Ещё подарок!» does not work afterwards');await p.context().close()}
  }
  // And whoever drums on one and the same spot: the middle of the window, the star that is still dark, the sky beside the tree.
  async function spot(){
    for(const [w,h] of [[1024,768],[844,390]])for(const [i,x,y] of [[1,0,0],[4,0,-100],[4,-230,0]]){
      const p=await page(w,h);await p.day(31);await p.gift(i).tap(hop);await p.waitForTimeout(200);const r=await p.locator('.stage').boundingBox(),k=Math.min(r.width/400,r.height/300);
      for(let n=0;n<22&&!(await p.locator('#gift-cards.pop').count());n++){await p.touchscreen.tap(r.x+r.width/2+x*k,r.y+r.height/2+y*k);await p.waitForTimeout(90)}
      await p.waitForSelector('#gift-cards.pop',{timeout:2000}).catch(()=>assert(0,w+'x'+h+': gift '+i+' stays shut under a drumming finger at '+x+' '+y));await p.context().close()}
  }
  // Shut half way: it begins anew. Shut while the lid still flies: it is his, and nothing springs up later by itself.
  async function half(){
    const p=await page(1024,768),knock=async n=>{const r=await p.locator('.stage').boundingBox();for(let i=0;i<n;i++)await p.touchscreen.tap(r.x+r.width/2,r.y+r.height*.6)};await p.day(27);
    await p.gift(0).tap(hop);await knock(2);await p.locator('#gift-close').tap();assert.equal((await p.states()).split(',')[0],'ready');await p.gift(0).tap(hop);await p.waitForTimeout(250);await knock(2);await p.waitForTimeout(1300);assert.equal(await p.locator('.stage').count(),1);
    await knock(1);await p.locator('#gift-close').tap();await p.waitForTimeout(1500);assert(await p.locator('#gift-window').isHidden());assert.equal((await p.states()).split(',')[0],'done');await p.gift(0).tap(hop);assert.equal(await p.locator('#gift-cards div').count(),6);await p.locator('#gift-sheet .cta').last().tap();await p.waitForTimeout(300);assert(await p.locator('#lobby').isVisible());assert.deepEqual(p.errors,[]);await p.context().close()
  }
  // In summer there is no snow in the gift either: it holds what the summer yard has.
  async function summer(){
    const p=await page(1024,768);await p.goto(base+'/?calendar=28');await p.evaluate(()=>localStorage.setItem('lili.3d.season','summer'));await p.day(28);await p.gift(1).tap(hop);assert.equal(await p.$$eval('.stage>svg use',l=>l.filter(e=>!document.getElementById(e.getAttribute('href').slice(1))).length),0,'a picture is missing');await p.locator('#gift-close').tap();
    await p.evaluate(()=>localStorage.setItem('lili.3d.gifts','{"open":["2026-12-28"],"seen":[]}'));await p.day(28);await p.gift(1).tap(hop);assert.deepEqual(await p.$$eval('#gift-cards span',l=>l.map(e=>e.textContent)),['Водяной бой','Лесенка','Плюх с полки!']);await p.context().close()
  }
  // At home the way out is a card like the others: it does not stand among what is still shut.
  async function home(){
    const p=await page(390,844);await p.goto(base+'/?room=kitchen&calendar=28');await p.waitForFunction(()=>window.liliTest&&!document.getElementById('hud').hidden);await p.waitForTimeout(900);await p.locator('#play-open').tap(hop);await p.waitForTimeout(300);
    const l=await p.$$eval('#play-cards>*',l=>l.map(e=>e.tagName==='H3'?'#'+e.textContent:(/later/.test(e.className)?'grey ':'')+e.textContent)),soon=l.indexOf('#Скоро откроется');await p.shot('home');
    assert(soon>0&&l.slice(soon+1).every(t=>/^grey /.test(t)),'among the grey cards: '+l.slice(soon+1).filter(t=>!/^grey /.test(t)));assert(l.indexOf('Гулять во дворе')>0);assert.equal(l[1],'Плюх с полки!');assert.deepEqual(p.errors,[]);await p.context().close()
  }
  // Nothing but keys, and the one who drums with Enter sees the new games as well.
  async function keys(){
    const p=await page(1440,900);await p.day(27);await p.gift(0).focus();await p.keyboard.press('Enter');for(let i=0;i<3;i++){await p.waitForTimeout(90);await p.keyboard.press('Enter')}
    await p.waitForSelector('#gift-cards.pop',{timeout:3000});for(let i=0;i<4;i++){await p.keyboard.press('Enter');await p.waitForTimeout(110)}assert.equal(await p.locator('#gift-cards.pop').count(),1,'Enter has thrown the new games away');
    await p.waitForTimeout(900);await p.keyboard.press('Enter');await p.waitForTimeout(300);assert(await p.locator('#lobby').isVisible());assert.deepEqual(p.errors,[]);await p.context().close()
  }
  // A thumb that holds the phone lies on the picture all the time, another finger knocks.
  async function thumb(){
    if(kit)return;const p=await page(390,844);await p.day(27);await p.gift(0).tap(hop);await p.waitForTimeout(200);
    await p.evaluate(()=>{const s=document.querySelector('.stage'),r=s.getBoundingClientRect(),t=(id,x,y)=>new Touch({identifier:id,target:s,clientX:r.left+x,clientY:r.top+y}),rest=t(1,10,200),say=(n,all,c)=>s.dispatchEvent(new TouchEvent(n,{bubbles:true,cancelable:true,touches:all,targetTouches:all,changedTouches:[c]}));say('touchstart',[rest],rest);for(let i=2;i<5;i++){const f=t(i,170,130);say('touchstart',[rest,f],f);say('touchend',[rest],f)}});
    await p.waitForSelector('#gift-cards.pop',{timeout:3000});assert.deepEqual(p.errors,[]);await p.context().close()
  }
  // On the last day the row stays, whatever has been tried; the day after there is nothing left of it.
  async function last(){
    const p=await page(1024,768);await p.goto(base+'/?calendar=31');await p.evaluate(()=>localStorage.setItem('lili.3d.gifts',JSON.stringify({open:['27','28','29','30','31'].map(d=>'2026-12-'+d),seen:['yard:hoop']})));await p.reload();await p.waitForFunction(()=>window.liliTest);await p.waitForTimeout(500);assert(await p.locator('#gifts').isVisible(),'the gifts are gone while it is still the 31st');
    await p.addInitScript(()=>{const now=Date.now.bind(Date),from=now(),start=new Date(2027,0,1,9).getTime();Date.now=()=>start+now()-from});await p.goto(base+'/?calendar');await p.waitForFunction(()=>window.liliTest);await p.waitForTimeout(500);assert(await p.locator('#gifts').isHidden(),'the last day is over, the row is still there');await p.context().close()
  }
  const parts={menu:()=>menu(1024,768),phone:()=>menu(390,844),flat:()=>menu(844,390),small:()=>menu(320,568),night,yard:()=>yard(1024,768),pocket:()=>yard(390,844),twice,drag,drum,spot,half,summer,home,keys,thumb,last},want=(process.env.PART||'menu,phone,flat,small,night,yard,pocket,twice,drag,drum,spot,half,summer,home,keys,thumb,last').split(',');
  for(const n of want){await parts[n]();console.log('ok · '+n)}
  await browser.close();console.log('PASS · gifts: grey ones wait, each is unwrapped with taps, the new games stand first, a page open over night renews itself')
})().catch(e=>{console.error(e);process.exit(1)});
