// Local debug build. One bath on a tablet and a phone, plus the quick paw wash.
const {chromium,webkit}=require('./browser.cjs'),assert=require('node:assert/strict');
const base=process.env.BASE||'http://127.0.0.1:4175/',shots=process.env.SHOTS,kind=process.env.ENGINE==='webkit'?webkit:chromium;
assert(['127.0.0.1','localhost','[::1]'].includes(new URL(base).hostname),'Use a local game server');
const home=require('node:crypto').randomBytes(16).toString('hex'),wait=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
  const browser=await kind.launch(kind===chromium?{args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']}:{}),errors=[];
  let step='join the yard';
  const shot=(p,name)=>shots&&p.screenshot({path:shots+'/spa-'+name+'.png'});
  async function guest(name,seat,width,height){
    const p=await browser.newPage({viewport:{width,height},isMobile:true,hasTouch:true});
    p.setDefaultTimeout(55000);p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
    await p.goto(base+'#yard='+home);await p.waitForFunction(()=>window.liliTest&&document.getElementById('loading').hidden);
    await p.fill('#lobby-name',name);await p.tap('#lobby-ask .lobby-yellow');
    await p.waitForFunction(i=>document.querySelectorAll('.lobby-seat')[i].dataset.state==='free',seat);
    await p.locator('#lobby-seats .lobby-seat').nth(seat).tap();
    await p.waitForFunction(()=>liliTest.outing.party()&&!liliTest.outing.busy()&&document.querySelector('#hud.yard')&&!document.querySelector('#yard-fade.on'));
    return p
  }
  async function enter(p,x,z){
    await p.tap('#pause');await p.tap('#yard-leave');
    await p.waitForFunction(()=>liliTest.chase.visiting()&&!liliTest.outing.busy()&&!document.querySelector('#yard-fade.on')&&liliTest.games.rules);
    await p.evaluate(([x,z])=>{const s=liliTest.state;Object.assign(s.p,{x,z,y:.018});s.floor=.018;s.heading=-Math.PI/2;s.yaw=Math.PI-s.heading;s.resetCamera=true;liliTest.location()},[x,z])
  }
  async function press(p,text){
    const act=p.locator('#yard-act',{hasText:text});await act.waitFor();
    await wait(500); // steady.js accepts the previous offer while the button changes.
    await act.tap()
  }
  const ready=p=>p.waitForSelector('#spa-panel');
  const point=(p,i)=>p.evaluate(i=>liliTest.games.salon.points[i],i);
  const touch=async(p,i)=>{const q=await point(p,i);await p.touchscreen.tap(q.x,q.y)};
  const on=(p,k,v)=>p.waitForFunction(([k,v])=>liliTest.games.salon[k]===v,[k,v]);
  const together=(a,b,k,v)=>Promise.all([on(a,k,v),on(b,k,v)]);
  const exit=async p=>{await p.tap('#spa-exit');await p.waitForSelector('#spa-panel',{state:'hidden'})};
  async function controls(p){
    assert(await p.evaluate(()=>Array.from(document.querySelectorAll('#spa-panel button')).every(b=>{
      if(!b.offsetWidth)return true;
      const r=b.getBoundingClientRect(),h=document.elementFromPoint((r.left+r.right)/2,(r.top+r.bottom)/2);
      return r.width>=42&&r.height>=42&&r.left>=0&&r.top>=0&&r.right<=innerWidth&&r.bottom<=innerHeight&&b.contains(h)
    })),'the child must be able to touch each picture')
  }
  try{
    if(process.env.PART!=='two'){
      step='quick wash remains available';
      const p=await browser.newPage({viewport:{width:1024,height:768},isMobile:true,hasTouch:true});
      p.setDefaultTimeout(35000);p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
      if(process.env.LEGACY)await p.addInitScript(()=>{
        const get=HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext=function(type,...args){return type==='webgl2'?null:get.call(this,type,...args)}
      });
      await p.goto(base+'?room=bath');await p.waitForFunction(()=>window.liliTest&&liliTest.games.rules&&document.getElementById('loading').hidden);
      await p.tap('#wash-join');await p.waitForSelector('#wash-panel');await p.tap('#wash-stop');
      await p.waitForSelector('#wash-panel',{state:'hidden'});
      step='a new button at the bath';await press(p,'Салон Лили');await ready(p);await wait(1200);
      await controls(p);await shot(p,'tablet');
      step='pulling suds with one finger';const start=await point(p,0);
      for(const [dx,dy,style] of [[68,-90,1],[0,-110,2],[0,86,3]]){
        await p.mouse.move(start.x,start.y);await p.mouse.down();await p.mouse.move(start.x+dx,start.y+dy,{steps:9});await p.mouse.up();
        await on(p,'style',style);await wait(820);await shot(p,['','ears','crown','beard'][style])
      }
      await on(p,'collect',7);await wait(1900);
      step='wash off mud from the walk';await p.evaluate(()=>liliTest.state.mud.soil(.67));
      await p.tap('#spa-shower');
      for(let i=0;i<4;i++)await touch(p,i);
      await on(p,'rinsed',15);await on(p,'style',0);await p.waitForFunction(()=>!liliTest.state.mud.level);
      for(const name of ['towel','dryer','brush']){
        step='using the '+name;await p.tap('#spa-'+name);const q=await point(p,name==='dryer'?0:2);
        await p.mouse.move(q.x,q.y);await p.mouse.down();await wait(360);await shot(p,name);await p.mouse.up()
      }
      await on(p,'brushed',4);
      step='paw, ear, shake and wipe';await p.tap('#spa-paw');await on(p,'paw',2);await wait(760);await shot(p,'paw');
      await p.tap('#spa-tilt');await wait(810);await shot(p,'tilt');
      await p.tap('#spa-shake');await on(p,'splash',1);
      await p.waitForSelector('#spa-head:has-text("Сотри")');await wait(390);await shot(p,'splash');
      const glass=p.locator('#spa-glass'),pixels=()=>glass.evaluate(c=>{
        const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
        let n=0;for(let i=3;i<d.length;i+=4)if(d[i]>20)n++;return n
      });
      const before=await pixels();assert(before>12000);
      await p.mouse.move(120,191);await p.mouse.down();await p.mouse.move(880,240,{steps:12});await p.mouse.up();assert(await pixels()<before);
      await wait(1200);await p.setViewportSize({width:390,height:844});await p.tap('#spa-soap');await p.tap('#spa-ears');await on(p,'style',1);
      await wait(1200);await controls(p);await shot(p,'phone');
      await p.setViewportSize({width:844,height:390});await wait(1200);await controls(p);await shot(p,'wide');await exit(p);
      step='the original dog returns';await p.waitForSelector('#wash-join');
      assert(await p.evaluate(()=>{const s=liliTest.state;return !liliTest.games.busy()&&!s.fun&&s.p.y<.05&&liliTest.nav.valid(s.p.x,s.p.z,.2)&&!liliTest.world.scene.getObjectByName('Spa').visible}));
      await p.tap('#wash-join');await p.waitForSelector('#wash-panel');await p.tap('#wash-stop');await p.close()
    }
    if(process.env.PART!=='alone'){
      step='two visitors';const [a,b]=await Promise.all([guest('Соня',0,1024,768),guest('Папа',2,390,844)]);
      await enter(a,2.71,2.83);await enter(b,2.2,2.9);
      await b.waitForFunction(()=>liliTest.games.rules.w.live('dog'));
      step='a helper invites Lili';await b.tap('#play-open');await b.tap('#play-cards button:has-text("Салон красоты Лили")');
      await on(b,'waiting',true);await press(a,'В ванну!');await Promise.all([ready(a),ready(b)]);
      await a.waitForSelector('#spa-friends svg:nth-child(2)');await controls(a);await controls(b);
      assert(!await b.isVisible('#spa-shake'),'the dog chooses when to shake');
      step='same bath, different hands';await b.tap('#spa-ears');await together(a,b,'style',1);
      await touch(a,2);await together(a,b,'foam',5);await wait(920);
      await shot(a,'family');await shot(b,'helper');
      await b.tap('#spa-shower');await touch(b,0);await together(a,b,'foam',4);
      await a.tap('#spa-paw');await together(a,b,'paw',2);
      await a.tap('#spa-shake');await together(a,b,'splash',1);await b.waitForSelector('#spa-head:has-text("Сотри")');
      await wait(380);await shot(b,'shared-splash');
      step='one leaves and comes back';await exit(b);await wait(950);assert(await a.isVisible('#spa-panel'));
      await a.tap('#spa-crown');await on(a,'style',2);await press(b,'Помочь Лили');await ready(b);await on(b,'style',2);
      await exit(a);await b.waitForSelector('#spa-panel',{state:'hidden'});await a.waitForSelector('#wash-join');
      assert(!await b.evaluate(()=>liliTest.games.busy()))
    }
    assert.deepEqual(errors,[]);console.log('PASS · salon · '+(process.env.PART||'alone and together')+' · '+(kind===webkit?'WebKit':'Chromium'))
  }catch(e){console.error('FAIL at '+step,String(e.stack||e).split(home).join('…'),errors.slice(0,3).join('\n').split(home).join('…'));process.exitCode=1}
  finally{await browser.close()}
})().catch(e=>{console.error(String(e).split(home).join('…'));process.exitCode=1});
