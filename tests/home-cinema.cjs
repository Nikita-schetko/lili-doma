// The cinema in the nursery with real fingers. Lili alone: the projector from the kitchen, the cord too early and in
// time, a star caught by a finger on it, a finale, out again. Then the girl and a cat in the common flat: she carries,
// he pulls, both throw shadows and see the same; he goes, and the show goes on.
//   BASE=http://127.0.0.1:4175/ SHOTS=/folder PART=alone|two SIZE=390x844 ENGINE=webkit LEGACY=1 node tests/home-cinema.cjs   (debug build)
const {chromium,webkit}=require('./browser.cjs'),assert=require('node:assert/strict');
const base=process.env.BASE||'http://127.0.0.1:4175/',shots=process.env.SHOTS,part=process.env.PART||'',kind=process.env.ENGINE==='webkit'?webkit:chromium,wait=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
  const browser=await kind.launch(kind===chromium?{args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']}:{}),errors=[],pages=[];let step='';
  async function page(width,height,url){
    const c=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,isMobile:kind===chromium,hasTouch:true}),p=await c.newPage();pages.push(p);
    if(process.env.LEGACY)await p.addInitScript(()=>{Object.defineProperty(navigator,'hardwareConcurrency',{get:()=>2});const get=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(name,...more){return name==='webgl2'?null:get.call(this,name,...more)}});
    p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});p.on('pageerror',e=>errors.push(e.stack||e.message));p.setDefaultTimeout(20000);
    await p.goto(url);await p.waitForFunction(()=>window.liliTest&&document.getElementById('loading').hidden);
    await p.evaluate(()=>{const L=liliTest;window.G=()=>L.games.rules&&L.games.rules.find('cinema');window.act=()=>{const o=L.games.rules&&L.games.rules.button();return o?o.id:''};
      window.put=(x,z,k)=>{const s=L.state;if(s.carry)L.toys.toss();Object.assign(s.p,{x,z,y:.018});s.floor=.018;s.air=false;s.heading=k;s.yaw=Math.PI-k;s.resetCamera=true;L.location()};
      // Somebody who knows how: to where the shadow of the paw meets the star, and strike.
      window.skill=on=>{clearInterval(window.auto);if(on)window.auto=setInterval(()=>{const g=G(),h=L.games.rules.w.me();if(!g||!g.now.inn||!g.out())return;const s=g.actor(),b=g.bodyOf(h),k={girl:1.45,dog:.94,cat:.82,red:.82}[h],m=Math.max(1.95,Math.min(h==='girl'?2.5:4.1,(s.y+.05-.36)/(k-.36)));b.x=7.42+2.565/m;b.z=-3+(s.z+3)/m;if(s.on&&!g.doing[h])document.getElementById('yard-act').click()},50)}});return p
  }
  const shot=async(p,name)=>{if(shots)await p.screenshot({path:shots+'/cinema-'+name+'.jpg',type:'jpeg',quality:86})};
  const until=(p,f,why,arg,ms=12000)=>p.waitForFunction(f,arg,{timeout:ms}).catch(async()=>{throw Error(why+' · '+await p.evaluate(()=>act()+' '+JSON.stringify({proj:G().proj.kind,shut:G().blind.shut,inn:G().now.inn,n:G().film.n,count:G().film.count,at:liliTest.state.p})))});
  const button=async(p,id)=>{await until(p,id=>act()===id&&!document.getElementById('yard-act').hidden,'no button '+id,id);await wait(250);await p.tap('#yard-act')};
  // A finger that waits for the green, or lets go too early.
  async function pull(p,early){
    await until(p,()=>act()==='cinema-pull','nothing to pull');await wait(420);const b=await p.locator('#yard-act').boundingBox();await p.mouse.move(b.x+b.width/2,b.y+b.height/2);await p.mouse.down();
    await p.waitForFunction(early=>{const g=G(),q=g.pulls[liliTest.games.rules.w.me()];return !q||q.p>(early?.25:q.from+.03)},early,{polling:15});assert(early||await p.isVisible('#play-gauge')||await p.evaluate(()=>!!G().blind.shut),'no gauge');await p.mouse.up()
  }
  try{
    if(part!=='two')for(const [width,height] of (process.env.SIZE||'1024x768').split(',').map(v=>v.split('x').map(Number))){
      const p=await page(width,height,base+'?room=kitchen'),name=width+'-';await until(p,()=>!!G(),'no games');
      step=width+' at rest';await p.evaluate(()=>put(8.6,-3.6,Math.PI));await wait(900);
      const cost=await p.evaluate(async()=>{const L=liliTest,r=L.world.renderer.info.render,m=L.world.scene.getObjectByName('Cinema'),next=()=>new Promise(q=>requestAnimationFrame(()=>requestAnimationFrame(()=>q([r.calls,r.triangles]))));const a=await next();m.visible=false;const b=await next();m.visible=true;return [a[0]-b[0],a[1]-b[1]]});
      assert(cost[0]<=2,'too many draw calls at rest '+cost);console.log(width+'x'+height+' at rest: '+cost[0]+' draw calls, '+cost[1]+' triangles');await shot(p,name+'rest');
      step=width+' from the shelf';await p.evaluate(()=>put(4.3,-4.1,-Math.PI/2));await button(p,'cinema-take');await wait(700);await shot(p,name+'wake');await until(p,()=>G().proj.kind===1,'not taken');await button(p,'cinema-bring');await wait(2300);await shot(p,name+'carry');
      await until(p,()=>G().set()&&G().film.on,'it does not stand in the nursery',null,22000);await wait(1500);await shot(p,name+'pale');
      step=width+' the cord';await button(p,'cinema-cord');await pull(p,true);await wait(420);await shot(p,name+'whip');await pull(p);await until(p,()=>!!G().blind.shut,'not shut');await wait(500);await shot(p,name+'shut');
      step=width+' in the light';await button(p,'cinema-in');await until(p,()=>G().now.inn&&act()==='cinema-paw','not before the wall');await wait(1300);await shot(p,name+'in');
      // A finger on the star: her shadow runs there and strikes.
      for(let n=0;await p.evaluate(()=>!G().film.count);n++){assert(n<25,'a finger on the star does nothing');const at=await p.evaluate(()=>{const g=G();if(!g.out())return null;const s=g.actor(),v=liliTest.world.project(9.985,s.y,s.z);return v.front&&s.on&&s.u>.1&&s.u<.9?[v.x,v.y]:null});if(at&&!await p.evaluate(([x,y])=>{const e=document.elementFromPoint(x,y);return !e||e.id!=='scene'&&e.tagName!=='CANVAS'},at))await p.touchscreen.tap(...at);await wait(900)}
      await shot(p,name+'hit');step=width+' a finale';await p.evaluate(()=>skill(true));await until(p,()=>G().film.count===5,'no finale',null,45000);await p.evaluate(()=>skill(false));await wait(3500);await shot(p,name+'laugh');await wait(1700);await shot(p,name+'finale');await until(p,()=>G().film.n===1&&!G().film.count,'no next show');
      step=width+' out again';await p.keyboard.down('s');await until(p,()=>!G().now.inn,'she cannot get out');await wait(700);await p.keyboard.up('s');assert(await p.evaluate(()=>!liliTest.games.busy()));
      step=width+' the menu';await p.tap('#pause');await p.tap('#home');await wait(400);assert(await p.evaluate(()=>{const o=liliTest.world.scene.getObjectByName('Cinema');let n=0;o.traverseVisible(m=>{if(m.isMesh||m.isPoints||m.isSprite)n++});return n<=2&&!liliTest.world.cinema&&!liliTest.state.fun}),'something is left in the menu');await p.context().close();console.log(width+'x'+height+' OK')
    }
    if(part!=='alone'){
      const home=Array.from({length:32},()=>'0123456789abcdef'[Math.floor(Math.random()*16)]).join('');
      const guest=async(who,seat,w,h)=>{const p=await page(w,h,base+'#yard='+home);await p.fill('#lobby-name',who);await p.tap('#lobby-ask .lobby-yellow');await p.waitForFunction(i=>document.querySelectorAll('.lobby-seat')[i].dataset.state==='free',seat);await p.locator('#lobby-seats .lobby-seat').nth(seat).tap();
        await p.waitForFunction(()=>document.getElementById('hud').classList.contains('yard')&&!liliTest.outing.busy()&&liliTest.outing.party());await p.tap('#pause');await p.tap('#yard-leave');await p.waitForFunction(()=>liliTest.chase.visiting()&&!liliTest.outing.busy());return p};
      step='two come home';const [g,c]=await Promise.all([guest('Соня',2,390,844),guest('Папа',1,1024,768)]),both=[g,c];await Promise.all(both.map(p=>until(p,()=>!!G()&&liliTest.party.house().crew.view().filter(q=>q.here).length>1,'they are not together')));
      step='she carries it';await c.evaluate(()=>put(8.4,-1.8,-2.2));await g.evaluate(()=>put(4.3,-4.1,-Math.PI/2));await button(g,'cinema-take');await wait(700);await shot(g,'two-wake');await until(g,()=>G().proj.kind===1,'not taken');await wait(900);await until(c,()=>G().proj.who==='girl','he does not see it');
      await g.evaluate(()=>put(6.9,-.6,2.6));await wait(400);await button(g,'cinema-bring');await wait(500);await shot(g,'two-carry');await until(c,()=>G().film.on,'he does not see the lamp',null,20000);await wait(1300);await shot(c,'two-shrug');
      step='he pulls';await button(c,'cinema-cord');await pull(c,true);await wait(380);await shot(c,'two-whip');await pull(c);await Promise.all(both.map(p=>until(p,()=>!!G().blind.shut,'not shut')));
      step='both before the wall';await Promise.all(both.map(async p=>{await button(p,'cinema-in');await until(p,()=>G().now.inn,'not in')}));await wait(6500);await shot(g,'two-in-girl');await shot(c,'two-in-cat');
      await c.evaluate(()=>skill(true));await until(g,()=>G().film.count>=2,'she does not see what he has caught',null,30000);await c.evaluate(()=>skill(false));await g.evaluate(()=>skill(true));await until(c,()=>G().film.count===5,'nor he',null,40000);await g.evaluate(()=>skill(false));await wait(3500);await Promise.all([shot(g,'two-laugh-girl'),shot(c,'two-laugh-cat')]);
      const n=await Promise.all(both.map(p=>p.evaluate(()=>G().film.n)));assert.equal(n[0],n[1]);
      step='the disco';await g.evaluate(()=>{for(let i=0;i<9&&G().film.n!==5;i++)G().skip()});await until(c,()=>G().film.n===5,'he sees another show');await wait(5200);await shot(c,'two-disco');
      step='he goes';await c.tap('#pause');await c.context().close();await wait(1500);assert(await g.evaluate(()=>G().film.on&&!!G().blind.shut));await wait(6000);await shot(g,'two-alone');console.log('two OK')
    }
    assert.deepEqual(errors,[]);console.log('PASS · the cinema with real fingers, '+(kind===webkit?'WebKit':'Chromium')+(process.env.LEGACY?', WebGL 1':''))
  }catch(e){console.error('FAIL at «'+step+'»',e.stack||e,'\n'+errors.slice(0,4).join('\n'));for(const [i,q] of pages.entries())await shot(q,'fail-'+i).catch(()=>{});process.exitCode=1}
  finally{await Promise.race([browser.close(),wait(4000)]);process.exit()}
})();
