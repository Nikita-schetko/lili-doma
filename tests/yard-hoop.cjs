// Basketball on the page: the button is held down and let go on green, the ball goes in, a stroke comes
// on the board. Then two on two screens and a real server: «Мне!», «Пас!», the same throw for both.
// Real time, debug build, about a minute.
//   BASE=http://127.0.0.1:4175/ ENGINE=webkit SHOTS=/folder node tests/yard-hoop.cjs
const {chromium,webkit}=require('./browser.cjs'),assert=require('node:assert/strict');
const base=process.env.BASE||'http://127.0.0.1:4175/',shots=process.env.SHOTS,kind=process.env.ENGINE==='webkit'?webkit:chromium;
const home=Array.from({length:32},()=>'0123456789abcdef'[Math.floor(Math.random()*16)]).join('');
(async()=>{
  const browser=await kind.launch(kind===chromium?{args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']}:{});
  const errors=[],wait=ms=>new Promise(r=>setTimeout(r,ms));let step='start';
  async function page(name,size,where){
    const context=await browser.newContext({viewport:{width:size[0],height:size[1]},deviceScaleFactor:1,...(kind===chromium?{isMobile:true}:{}),hasTouch:true}),p=await context.newPage();
    p.on('pageerror',e=>errors.push(name+': '+(e.stack||e.message)));p.setDefaultTimeout(20000);await p.goto(base+where);await p.waitForFunction(()=>window.liliTest&&document.getElementById('loading').hidden);return p
  }
  const ready=p=>p.waitForFunction(()=>document.getElementById('hud').classList.contains('yard')&&!document.getElementById('yard-fade').classList.contains('on')&&!liliTest.outing.busy()&&!liliTest.outing.debug().yard.arriving());
  async function guest(name,h,size){
    const p=await page(name,size,'#yard='+home);if(!await p.evaluate(()=>liliTest.social.showing()))await p.tap('#duo');
    if(await p.locator('#lobby-ask').isVisible()){await p.fill('#lobby-name',name);await p.tap('#lobby-ask .lobby-yellow')}
    const i=[2,0,1,3][h];await p.waitForFunction(i=>document.querySelectorAll('.lobby-seat')[i].dataset.state==='free',i);await p.locator('#lobby-seats .lobby-seat').nth(i).tap();await ready(p);await p.waitForFunction(()=>liliTest.outing.party());return p
  }
  const shot=async(p,name)=>{if(shots)await p.screenshot({path:shots+'/hoop-'+name+'.jpg',type:'jpeg',quality:86})};
  // No stop() here: it would take the ball out of the hands.
  const put=(p,x,z,h=0)=>p.evaluate(([x,z,h])=>{const w=liliTest.outing.debug().walk,a=w.lead();Object.assign(a,{x,z,heading:h,y:.018,way:[],goal:null})},[x,z,h]);
  const act=p=>p.evaluate(()=>{const b=document.getElementById('yard-act');return b.hidden?'':b.textContent.trim()});
  const says=(p,t)=>p.waitForFunction(t=>{const b=document.getElementById('yard-act');return !b.hidden&&b.textContent.indexOf(t)>=0},t);
  const core=p=>p.evaluate(()=>{const g=liliTest.outing.debug().walk.games.find('hoop'),c=g.core;return {holder:g.holder(),total:c.total,n:c.n,shot:c.shot&&[c.shot.out,c.shot.seed].join()}});
  const has=(p,h)=>p.waitForFunction(h=>liliTest.outing.debug().walk.games.find('hoop').holder()===h,h);
  // A finger that stays on the button and goes up when the ball of the scale is on green.
  async function hold(p){
    const b=await p.locator('#yard-act').boundingBox();await p.mouse.move(b.x+b.width/2,b.y+b.height/2);await p.mouse.down();
    await p.waitForFunction(()=>liliTest.outing.debug().walk.games.gauge());await wait(450)
  }
  const letGo=p=>p.evaluate(()=>new Promise(ok=>{const g=liliTest.outing.debug().walk.games,look=()=>{const s=g.gauge();if(!s)return ok('gone');const m=(s.from+s.to)/2;if(Math.abs(s.value-m)<.05){window.dispatchEvent(new MouseEvent('mouseup',{bubbles:true}));ok('green')}else requestAnimationFrame(look)};look()}));
  try{
    step='alone';const p=await page('alone',[1024,768],'?yard=1&season=summer');await ready(p);
    const cost=()=>p.evaluate(()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(()=>{const r=liliTest.world.renderer.info.render;ok([r.calls,r.triangles])}))));
    const root=await p.evaluate(()=>{let o=null;liliTest.outing.debug().yard.scene.traverse(n=>{if(n.name==='Hoop')o=n});window.HOOP=o;return !!o});assert(root,'nothing of the game is in the yard');
    step='she takes it';await put(p,5.6,-24.6,Math.PI);await says(p,'Играть');await p.tap('#yard-act');await has(p,'girl');await says(p,'Бросай');
    step='she holds the button';await put(p,2.4,-27.4,-1.5);await wait(1100);await hold(p);assert.match(await act(p),/Отпусти/);assert(await p.locator('#play-gauge').isVisible(),'no scale');await shot(p,'aim');
    step='off it goes';const how=await letGo(p);assert.equal(how,'green');await p.mouse.up();await p.waitForFunction(()=>!liliTest.outing.debug().walk.games.gauge());await p.waitForFunction(()=>liliTest.outing.debug().walk.games.find('hoop').core.total===1,null,{timeout:9000});await wait(250);await shot(p,'in');
    step='her own feet again';await p.waitForFunction(()=>{const w=liliTest.outing.debug().walk;return !w.games.busy()&&!w.games.view(1.3)},null,{timeout:9000});
    step='what it costs';await wait(300);const on=await cost();await p.evaluate(()=>{HOOP.visible=false;HOOP.traverse(o=>{o.layers.disableAll()})});const off=await cost();await p.evaluate(()=>HOOP.traverse(o=>o.layers.enable(0)));
    console.log(`the game: ${on[0]-off[0]} draw calls, ${on[1]-off[1]} triangles, the whole court ${on.join(' / ')}`);
    await p.evaluate(()=>{const w=liliTest.outing.debug().walk;w.stop()});await put(p,8,22);await p.waitForFunction(()=>!HOOP.visible);await p.context().close();

    step='two come';const girl=await guest('Соня',0,[390,844]),dog=await guest('Папа',1,[1024,768]);
    await put(girl,4,-26,-1.5);await put(dog,2.2,-25.6,1.5);await wait(700);await girl.evaluate(()=>{const g=liliTest.outing.debug().walk.games.find('hoop');if(!g.fetch())throw Error('she cannot')});await has(girl,'girl');await has(dog,'girl');
    step='he calls for it';await says(dog,'Мне');await dog.tap('#yard-act');await says(girl,'Пас');await shot(girl,'ask');await wait(300);
    step='she throws it over';await girl.tap('#yard-act');await has(dog,'dog');await has(girl,'dog');await shot(dog,'has');
    step='he throws';await put(dog,1.9,-27.6,-1.5);await wait(500);await dog.evaluate(()=>liliTest.outing.debug().walk.games.find('hoop').force('dance'));await girl.waitForFunction(()=>liliTest.outing.debug().walk.games.find('hoop').core.shot);
    const [a,b]=[await core(dog),await core(girl)];assert(a.shot&&a.shot===b.shot,a.shot+' and '+b.shot);await wait(1300);await shot(dog,'ring');await shot(girl,'sees');
    step='one stroke for both';for(const q of [girl,dog])await q.waitForFunction(()=>liliTest.outing.debug().walk.games.find('hoop').core.total>=1);
    assert.equal(errors.length,0,errors.join('\n'));console.log('PASS · basketball,',kind===webkit?'WebKit':'Chromium')
  }catch(e){console.error('FAIL at «'+step+'»',e.stack||e.message,'\n'+errors.join('\n'));process.exitCode=1}
  finally{await browser.close()}
})();
