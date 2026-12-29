// Debug build, local server. Real menu, fingers and shared apartment.
const {chromium,webkit}=require('./browser.cjs'),assert=require('node:assert/strict'),{alone}=require('./menu.cjs');
const base=process.env.BASE||'http://127.0.0.1:4175/',shots=process.env.SHOTS,part=process.env.PART;
const engine=process.env.ENGINE==='webkit'?webkit:chromium;
const wait=ms=>new Promise(ok=>setTimeout(ok,ms));
const room=Array.from({length:32},()=>'0123456789abcdef'[Math.floor(Math.random()*16)]).join('');
(async()=>{
  const browser=await engine.launch(engine===chromium?{args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']}:{}),pages=[],errors=[];
  let step='';
  const say=t=>{step=t;if(process.env.LOUD)console.log(step)};
  const shot=(p,n)=>shots?p.screenshot({path:shots+'/'+n+'.jpg',type:'jpeg',quality:91}):null;
  async function page(w,h,guest){
    const c=await browser.newContext({viewport:{width:w,height:h},deviceScaleFactor:1,isMobile:true,hasTouch:true}),p=await c.newPage();
    p.on('pageerror',e=>{console.error(e.message);errors.push(e.message)});
    p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,230))});
    p.setDefaultTimeout(30000);pages.push(p);
    if(process.env.LEGACY)await p.addInitScript(()=>{Object.defineProperty(navigator,'hardwareConcurrency',{get:()=>2});const get=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(name,...a){return name==='webgl2'?null:get.call(this,name,...a)}});
    await p.goto(base+(guest?'#yard='+room:''));
    await p.waitForFunction(()=>window.liliTest&&document.getElementById('loading').hidden,null,{timeout:90000});
    await p.evaluate(()=>{window.den=()=>liliTest.games.rules&&liliTest.games.rules.find('den')});
    return p
  }
  async function guest(label,seat,width,height){
    const p=await page(width,height,true);
    await p.fill('#lobby-name',label);await p.tap('#lobby-ask .lobby-yellow');
    await p.waitForFunction(i=>document.querySelectorAll('.lobby-seat')[i].dataset.state==='free',seat);
    await p.locator('#lobby-seats .lobby-seat').nth(seat).tap();
    await p.waitForFunction(()=>document.getElementById('hud').classList.contains('yard')&&!liliTest.outing.busy()&&liliTest.outing.party(),null,{timeout:75000});
    await p.tap('#pause');await p.tap('#yard-leave');
    await p.waitForFunction(()=>liliTest.chase.visiting()&&!liliTest.outing.busy()&&window.den(),null,{timeout:75000});return p
  }
  async function start(p){
    await p.tap('#play-open');
    await p.locator('#play-cards button',{hasText:'Наш домик'}).tap();
    await p.waitForFunction(()=>den().mine()&&den().s.age>.9);
    await p.waitForSelector('#hud.den-on #play-pads button')
  }
  const pad=async(p,n)=>{
    const key=p.locator('#play-pads button').nth(n);
    await key.waitFor({state:'visible'});await wait(140);
    const b=await key.boundingBox();
    assert(b&&b.width>42&&b.x>=0&&b.x+b.width<=(await p.viewportSize()).width&&b.y>=0&&b.y+b.height<=(await p.viewportSize()).height,'missing or clipped pad '+n);
    await p.touchscreen.tap(b.x+b.width/2,b.y+b.height/2)
  };
  async function pull(p,i){
    const [a,b]=await p.evaluate(i=>{
      function xy(x,y,z){const a=liliTest.world.project(x,y,z);return [a.x,a.y]}
      return [xy(.44-1.01,.22,-2.89+(i?1:-1)*.36),xy(.44-.84,1.13,-2.89+(i?1:-1)*1.01)]
    },i);
    await p.mouse.move(...a);await p.mouse.down();await p.mouse.move(...b,{steps:8});await p.mouse.up()
  }
  async function stars(p,n){
    for(let tries=0;tries<6;tries++){
      await p.waitForFunction(()=>den().s.wait<=0);
      const pos=await p.evaluate(()=>{
        const star=den().s.star,v=liliTest.world.project(.44-star.v,star.y,-2.89+star.u);return [v.x,v.y]
      });
      await p.touchscreen.tap(...pos);
      await wait(120);
      if(await p.evaluate(n=>den().s.lights>=n,n))return
    }
    throw Error('missed glowing star '+n)
  }
  async function leave(p){
    await p.tap('#yard-act');
    await p.waitForFunction(()=>!den().mine()&&!document.querySelector('#hud.den-on')&&!liliTest.games.busy());
    assert(await p.evaluate(()=>liliTest.state.p.y<.11))
  }
  try{
    if(part!=='two')for(const [w,h] of [[1024,768],[390,844],[844,390]].filter(a=>!process.env.SIZE||a.join('x')===process.env.SIZE)){
      say(w+' solo');const p=await page(w,h),prefix='solo-'+w+'-';await alone(p,'free');
      say(w+' menu');await start(p);await shot(p,prefix+'build');
      say('pull');await pull(p,0);await p.waitForFunction(()=>den().s.pins===1);
      await pad(p,1);await p.waitForFunction(()=>den().s.open>.98);
      if(shots)await wait(2200);await shot(p,prefix+'door');say('knock');await pad(p,0);
      await p.waitForFunction(()=>den().mine().mode===2&&den().mine().t>1);
      await shot(p,prefix+'inside');
      say('fireflies');await pad(p,0);await pad(p,1);
      for(let i=1;i<=5;i++)await stars(p,i);
      await wait(shots?3100:900);await shot(p,prefix+'lights');
      say('blanket');await pad(p,2);await p.waitForFunction(()=>den().mine().doze>.95);
      await shot(p,prefix+'nap');await pad(p,2);
      say('exit');await leave(p);await wait(900);await shot(p,prefix+'outside');
      await p.locator('#flat-more button',{hasText:'Сложить плед'}).tap();await p.waitForFunction(()=>!den().s.pins);
      await p.tap('#pause');await p.tap('#home');await p.waitForFunction(()=>!liliTest.games.rules&&!document.querySelector('#hud.den-on'));
      await p.context().close();console.log('PASS · alone '+w+'x'+h)
    }
    if(part!=='alone'){
      say('two come home');
      const partner=process.env.SECOND==='cat'?1:process.env.SECOND==='red'?3:0,h=['dog','cat','girl','red'][partner];
      const [a,b]=await Promise.all([guest('Соня',2,1024,768),guest('Друг',partner,390,844)]);
      const both=[a,b],all=f=>Promise.all(both.map(f));
      await all(p=>p.waitForFunction(()=>liliTest.party.house().crew.view().filter(q=>q.here).length>1));
      say('two build');await all(start);
      await Promise.all([pad(a,0),pad(b,1)]);
      await all(p=>p.waitForFunction(()=>den().s.pins===3&&den().s.open>.98));
      if(shots)await wait(2100);await shot(a,'together-door');await pad(a,1);
      await b.waitForFunction(()=>den().s.secret===2);
      say('first guess');await pad(b,0);await wait(350);assert(await b.evaluate(()=>den().mine().mode===1));
      await pad(b,1);await all(p=>p.waitForFunction(h=>den().guests[h]&&den().guests[h].mode===2&&den().guests.girl&&den().guests.girl.mode===2,h));await wait(1100);
      say('one points, one catches');await pad(a,1);await b.waitForFunction(()=>den().guests.girl.ray>0);
      await stars(b,1);await a.waitForFunction(()=>den().s.lights===1);
      await shot(a,'together-in');await shot(b,'together-phone');
      say('toys and lights');await all(p=>pad(p,0));await pad(b,0);await pad(b,0);
      for(let i=2;i<=5;i++){await stars(i%2?b:a,i);await all(p=>p.waitForFunction(i=>den().s.lights===i,i))}
      await wait(shots?3200:150);await shot(a,'together-lit');
      say('snuggle');await all(p=>pad(p,2));await all(p=>p.waitForFunction(h=>den().guests.girl.doze>.95&&den().guests[h].doze>.95,h));await wait(600);
      await shot(a,'together-nap');await shot(b,'together-phone-nap');
      say('guest leaves, owner wakes');await leave(b);await a.waitForFunction(h=>!den().guests[h],h);
      await b.context().close();await pad(a,2);await pad(a,1);await a.waitForFunction(()=>den().s.lights===0);
      await leave(a);await a.context().close();console.log('PASS · two with '+h)
    }
    assert.deepEqual(errors,[])
  }catch(e){
    console.error(step,e.stack||e,errors.slice(0,4));process.exitCode=1;
    for(let i=0;i<pages.length;i++)if(!pages[i].isClosed())await shot(pages[i],'fail-'+i)
  }finally{await Promise.race([browser.close(),wait(5000)]);process.exit()}
})();
