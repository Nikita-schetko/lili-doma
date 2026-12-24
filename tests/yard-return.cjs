// Whoever comes back from home sees everybody who stayed in the yard, and is seen by them: every
// hero has one model for the yard and the flat, and at home the absent ones are switched off.
// Debug build. BASE=, SEASON=, LIST=dog-red,cat-girl (who stays, who goes). Three pairs, each with one who stays and one who goes home and out.
const {chromium}=require('./browser.cjs');
const assert=require('node:assert/strict');
const base=process.env.BASE||'http://127.0.0.1:4175/',wait=ms=>new Promise(r=>setTimeout(r,ms)),heroes=['dog','cat','girl','red'];
const late=setTimeout(()=>{console.log('FAIL · too long');process.exit(1)},74000);
(async()=>{
  const b=await chromium.launch({args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']}),errors=[];
  const open=async(home,hero)=>{
    const c=await b.newContext({viewport:{width:700,height:520},isMobile:true,hasTouch:true}),p=await c.newPage();p.setDefaultTimeout(30000);p.on('pageerror',e=>errors.push(hero+' '+e.message));
    await p.goto(base+'#yard='+home);await p.waitForSelector('#lobby-name');await p.fill('#lobby-name',hero);await p.tap('#lobby-ask .lobby-yellow');
    const i=heroes.indexOf(hero);await p.waitForFunction(i=>document.querySelectorAll('.lobby-seat')[i].dataset.state==='free',i);await p.locator('#lobby-seats .lobby-seat').nth(i).tap();
    await p.waitForFunction(()=>window.liliTest&&liliTest.outing.debug()&&document.getElementById('hud').classList.contains('yard')&&!liliTest.outing.busy());return p
  };
  // Is this hero drawn, on this screen? His model is the one whose root stands where he is.
  const drawn=(p,hero)=>p.evaluate(h=>{
    const {walk:w,crew,yard}=liliTest.outing.debug(),a=crew.body(h);let on=false;
    for(const o of yard.scene.children){let skin=false;if(!o.visible||Math.hypot(o.position.x-a.x,o.position.z-a.z)>.6)continue;o.traverse(q=>{if(q.name==='Head')skin=true});if(skin&&o.scale.x>.5)on=true}
    return on
  },hero);
  // Whoever stands right before the lens melts away on purpose (veil() in yard-stage.js): a step or
  // two further on he has to be there. Who is switched off for good stays away.
  const sees=async(p,hero)=>{
    for(let k=0;k<4;k++){if(await drawn(p,hero))return true;await p.keyboard.down('ArrowUp');await wait(700);await p.keyboard.up('ArrowUp');await wait(900)}
    return false
  };
  const pair=async(stays,goes)=>{
    const home=Array.from({length:32},()=>'0123456789abcdef'[Math.floor(Math.random()*16)]).join(''),[s,g]=await Promise.all([open(home,stays),open(home,goes)]);await wait(1500);
    assert(await drawn(g,stays),stays+' is not drawn even before');
    await g.tap('#pause');await g.tap('#yard-leave');
    await g.waitForFunction(()=>!document.getElementById('hud').classList.contains('yard')&&!document.getElementById('hud').hidden);await wait(2500);
    await g.keyboard.down('ArrowDown');await g.waitForFunction(()=>!document.getElementById('go-out').hidden||document.getElementById('hud').classList.contains('yard'));await g.keyboard.up('ArrowDown');
    if(await g.evaluate(()=>!document.getElementById('go-out').hidden))await g.tap('#go-out');
    await g.waitForFunction(()=>document.getElementById('hud').classList.contains('yard')&&!liliTest.outing.busy());await wait(6000);
    const seen=[await sees(g,stays),await sees(s,goes)];console.log('  '+goes+' comes back to '+stays+': '+seen);
    assert(seen[0],'who comes back does not see '+stays);assert(seen[1],stays+' does not see '+goes);await Promise.all([s.context().close(),g.context().close()])
  };
  const list=(process.env.LIST||'dog-girl,girl-dog,cat-girl').split(',').map(q=>q.split('-'));
  await Promise.all(list.slice(0,2).map(q=>pair(...q)));for(const q of list.slice(2))await pair(...q);
  assert.deepEqual(errors,[]);console.log('PASS · nobody is lost on the way home and back');await b.close();clearTimeout(late)
})().catch(e=>{console.error(e);process.exit(1)});
