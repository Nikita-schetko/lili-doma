// The upper bunk with real fingers, see src/home/bunk.js and tests/home-bunk.mjs. Lili alone at home on three screens: the
// basket, a throw, the tent with its shadows, the blanket. Then two in the flat of the common yard: the girl up there, a
// cat or Lili below, what one does is seen by the other. No button on another one, nothing left behind, no error.
//   BASE=http://127.0.0.1:4175/ SHOTS=/folder PART=alone|two SIZE=390x844 ENGINE=webkit LEGACY=1 node tests/home-bunk.cjs   (debug build)
const {chromium,webkit}=require('./browser.cjs'),assert=require('node:assert/strict'),{alone}=require('./menu.cjs');
const base=process.env.BASE||'http://127.0.0.1:4175/',shots=process.env.SHOTS,part=process.env.PART||'',kind=process.env.ENGINE==='webkit'?webkit:chromium,wait=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
  const browser=await kind.launch(kind===chromium?{args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']}:{}),errors=[],pages=[];let step='';
  const watch=setInterval(()=>{if(process.env.LOUD)console.log(step)},5000);watch.unref();
  async function page(width,height,url){
    const c=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,isMobile:true,hasTouch:true}),p=await c.newPage();
    if(process.env.LEGACY)await p.addInitScript(()=>{Object.defineProperty(navigator,'hardwareConcurrency',{get:()=>2});const get=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(name,...more){return name==='webgl2'?null:get.call(this,name,...more)}});
    p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});p.on('pageerror',e=>errors.push(e.stack||e.message));p.setDefaultTimeout(20000);
    await p.goto(url);await p.waitForFunction(()=>window.liliTest&&document.getElementById('loading').hidden,null,{timeout:60000});pages.push(p);return p
  }
  const shot=async(p,name)=>{if(shots)await p.screenshot({path:shots+'/'+name+'.jpg',type:'jpeg',quality:86})};
  const put=(p,x,z,k=0)=>p.evaluate(([x,z,k])=>{const s=liliTest.state;Object.assign(s.p,{x,z,y:.018});s.floor=.018;s.heading=k;s.yaw=Math.PI-k;s.resetCamera=true;liliTest.location()},[x,z,k]);
  const free=(p,id)=>p.evaluate(id=>{const e=document.getElementById(id),r=e.getBoundingClientRect();if(e.hidden||!r.width)return id+' is not there';const top=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);
    return r.height>=42&&r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight&&e.contains(top)?'':id+' '+Math.round(r.left)+','+Math.round(r.top)+' is under '+(top&&(top.id||(top.closest('[id]')||{}).id+' '+top.tagName))},id);
  const until=(p,f,why,arg,ms=16000)=>p.waitForFunction(f,arg===undefined?null:arg,{timeout:ms}).catch(()=>{throw Error(why)});
  const bunk='liliTest.games.rules.find("bunk")',act=(p,h,a,why,ms)=>until(p,([h,a])=>{const g=liliTest.games.rules&&liliTest.games.rules.find('bunk'),q=g&&g.riders[h];return a?!!q&&a.split('|').indexOf(q.act)>=0:!q},why||h+' does not '+a,[h,a],ms);
  // It pops up within a quarter of a second, and it may hop.
  const there=async(p,id='yard-act')=>{let why='?';for(let i=0;i<12&&why;i++){if(i)await wait(120);why=await free(p,id)}assert.equal(why,'')};
  // The yellow button shows this picture, for some frames already (a fresh one still counts as the one before, see steady.js): press it.
  const press=async(p,icon)=>{await until(p,i=>{const e=document.getElementById('yard-act'),ok=!e.hidden&&e.innerHTML.indexOf('#'+i+'-icon')>=0,w=window.seenFor&&window.seenFor.i===i?window.seenFor:window.seenFor={i,n:0};w.n=ok?w.n+1:0;if(w.n<2)w.t=performance.now();if(w.n>16&&performance.now()-w.t>450){window.seenFor=null;return true}return false},'no button '+icon,icon);await there(p);
    // By place, not p.tap(): that one waits until the button stands still, and this one hops.
    const b=await p.locator('#yard-act').boundingBox();await p.touchscreen.tap(b.x+b.width/2,b.y+b.height/2)};
  const go=async(p,n)=>{for(let i=0;i<8;i++){const at=await p.evaluate(()=>{const g=liliTest.games.rules.find('bunk'),q=g.riders[liliTest.games.rules.w.me()];return q?q.p:-1});if(at===n)break;await p.keyboard.down(at<n?'ArrowRight':'ArrowLeft');await wait(260);await p.keyboard.up(at<n?'ArrowRight':'ArrowLeft');await wait(430)}await act(p,await p.evaluate(()=>liliTest.games.rules.w.me()),'up')};
  // Everything this hero does on that screen, however short.
  const record=(p,h)=>p.evaluate(h=>{window.acts={};clearInterval(window.recorder);window.recorder=setInterval(()=>{const q=liliTest.games.rules&&liliTest.games.rules.find('bunk').riders[h];if(q)window.acts[q.act]=1},30)},h);
  const pull=async(p,h)=>{await p.evaluate(()=>{const g=liliTest.games.rules.find('bunk');clearInterval(window.puller);window.puller=setInterval(()=>{if(g.lift.phase!==2){return}if(g.strength(g.lift.t)>.8&&g.lift.heave>.5){const o=liliTest.games.rules.action();if(o&&/heave/.test(o.id))o.tap()}},40)})};
  const calls=p=>p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>{const i=liliTest.world.renderer.info.render;r([i.calls,i.triangles])})));
  try{
    if(part!=='two')for(const [width,height] of [[1024,768],[390,844],[844,390]].filter(v=>!process.env.SIZE||process.env.SIZE===v.join('x'))){
      step=width+' home alone';const p=await page(width,height,base),name='bunk-'+width+'-';await alone(p,'free');await wait(700);await put(p,8.9,-2.6);await wait(900);const rest=await calls(p);await shot(p,name+'rest');
      const drawn=await p.evaluate(()=>{const o=liliTest.world.scene.getObjectByName('Bunk');let n=0;o.traverse(m=>{if(m.isMesh||m.isSprite){let v=true;for(let q=m;q;q=q.parent)v=v&&q.visible;if(v)n++}});return n});assert.equal(drawn,0,'at rest '+drawn+' pieces are drawn');
      step=width+' she begs and pulls herself up';await put(p,9.35,-1.8);await press(p,'bunk-beg');await act(p,'dog','beg');await wait(900);await shot(p,name+'beg');await press(p,'bunk-lift');await act(p,'dog','ride');await pull(p);await until(p,'liliTest.games.rules.find("bunk").lift.k>.5','the basket does not rise');await shot(p,name+'lift');await there(p);assert(await p.isVisible('#play-gauge'));
      await act(p,'dog','up','she does not arrive',20000);await wait(700);await shot(p,name+'up');assert(await p.evaluate(()=>liliTest.state.p.y>1.7));console.log(width+' rest '+rest+' up '+await calls(p));
      step=width+' a throw';const b=await p.locator('#yard-act').boundingBox();await p.mouse.move(b.x+b.width/2,b.y+b.height/2);await p.mouse.down();await act(p,'dog','aim');await until(p,'liliTest.games.rules.find("bunk").aim.on&&Math.hypot(liliTest.games.rules.find("bunk").aim.x-9.68,liliTest.games.rules.find("bunk").aim.z+3.667)<.05','the ring does not come to the basket');await wait(60);await shot(p,name+'aim');await p.mouse.up();await act(p,'dog','throw');
      step=width+' the tent';await act(p,'dog','up');await go(p,2);await press(p,'bunk-tent');await until(p,'liliTest.games.rules.find("bunk").tent.k===1','no tent');await wait(300);await shot(p,name+'tent');await press(p,'bunk-show');await act(p,'dog','show');await wait(2200);await shot(p,name+'show');assert(await p.evaluate(()=>liliTest.world.scene.getObjectByName('Night').visible),'it does not get dark');
      step=width+' down the blanket';await go(p,0);await press(p,'bunk-slide');await act(p,'dog','slide');await wait(1250);await shot(p,name+'slide');await act(p,'dog','','she does not come down');await wait(3600);
      assert(await p.evaluate(()=>liliTest.state.p.y<.05&&!liliTest.games.busy()&&!liliTest.state.fun&&!liliTest.world.scene.getObjectByName('Night').visible),'something is left behind');
      step=width+' a finger on the bed, and the menu in the middle';await put(p,8.6,-3.4);await wait(900);const at=await p.evaluate(()=>{const v=liliTest.world.project(8.95,1.92,-1.08);return v.front&&v.y>90?[v.x,v.y]:null});if(at){await p.touchscreen.tap(...at);await act(p,'dog','beg','a finger on the bed leads nowhere')}else{await put(p,9.35,-1.8);await press(p,'bunk-beg');await act(p,'dog','beg')}
      await p.tap('#pause');await p.tap('#home');await wait(300);assert(await p.evaluate(()=>!liliTest.games.rules&&!liliTest.state.fun),'something is left in the menu');await p.context().close();console.log(width+'x'+height+' OK')
    }
    if(part!=='alone'){
      const home=Array.from({length:32},()=>'0123456789abcdef'[Math.floor(Math.random()*16)]).join('');
      const guest=async(who,seat,w,h)=>{const p=await page(w,h,base+'#yard='+home);await p.fill('#lobby-name',who);await p.tap('#lobby-ask .lobby-yellow');await p.waitForFunction(i=>document.querySelectorAll('.lobby-seat')[i].dataset.state==='free',seat);await p.locator('#lobby-seats .lobby-seat').nth(seat).tap();
        await p.waitForFunction(()=>document.getElementById('hud').classList.contains('yard')&&!liliTest.outing.busy()&&liliTest.outing.party(),null,{timeout:60000});await p.tap('#pause');await p.tap('#yard-leave');await p.waitForFunction(()=>liliTest.chase.visiting()&&!liliTest.outing.busy(),null,{timeout:60000});return p};
      const hero=['dog','cat','girl'],second=process.env.SECOND==='cat'?1:0;
      step='two come home';const [a,b]=await Promise.all([guest('Соня',2,1024,768),guest('Папа',second,390,844)]),both=[a,b],h=hero[second];await Promise.all(both.map(p=>until(p,'!!liliTest.games.rules&&liliTest.party.house().crew.view().filter(q=>q.here).length>1','they do not meet at home',undefined,30000)));await wait(1500);
      step='up the ladder';await put(b,8.3,-2.7,.4);await put(a,9.2,-1.9);await press(a,'bunk-up');await act(b,'girl','climb','the other one does not see her climb');await wait(1100);await shot(a,'bunk-two-climb');await shot(b,'bunk-two-climb-b');await act(b,'girl','up');await act(a,'girl','up');await wait(700);await shot(a,'bunk-two-edge');
      step='a pillow at the friend';await go(a,1);const box=await a.locator('#yard-act').boundingBox();await a.mouse.move(box.x+box.width/2,box.y+box.height/2);await a.mouse.down();await act(a,'girl','aim');await until(a,h=>{const g=liliTest.games.rules.find('bunk'),c=liliTest.games.rules.w.body(h);return g.aim.on&&Math.hypot(g.aim.x-c.x,g.aim.z-c.z)<.16},'the ring does not find him',h);await shot(a,'bunk-two-aim');await a.mouse.up();
      await act(b,h,'bonk','it misses him');await wait(300);await shot(b,'bunk-two-bonk');await shot(a,'bunk-two-bonk-a');await act(b,h,'');
      step='he throws it back';await until(b,'liliTest.games.rules.find("bunk").items.some(i=>i.st===2&&i.age>.4)','it does not lie there');const lies=await b.evaluate(()=>{const i=liliTest.games.rules.find('bunk').items.find(i=>i.st===2);return [i.x,i.z,i.name]});await put(b,Math.max(7.6,lies[0]-.45),Math.min(-1.9,lies[1]-.1));await wait(500);await record(b,'girl');
      // It flies for a good second: on a busy computer that is less than a finger from outside needs, so she catches from within.
      await a.evaluate(()=>{window.caught=false;const n=setInterval(()=>{const o=liliTest.games.rules.action();if(o&&/catch/.test(o.id)&&!document.getElementById('yard-act').hidden){clearInterval(n);o.tap();window.caught=true}},30)});await press(b,'bunk-'+lies[2]);await act(a,h,'pick','his throw is not seen');await wait(500);await shot(b,'bunk-two-pick');
      await until(a,'window.caught','no chance to catch it');await act(a,'girl','catch','she does not get it');await wait(250);await shot(a,'bunk-two-catch');await until(b,'window.acts.catch','nobody sees what becomes of it');
      if(second===0){step='Lili is pulled up';await act(a,'girl','up');await put(b,9.35,-1.8);await press(b,'bunk-beg');await go(a,0);await press(a,'bunk-lift');await pull(a);await act(a,'dog','ride');await until(a,'liliTest.games.rules.find("bunk").lift.k>.45','she does not rise');await shot(a,'bunk-two-lift');await shot(b,'bunk-two-lift-b');await act(b,'dog','up','she does not arrive',20000)}
      else{step='he leaps up';await act(a,'girl','up');await put(b,9.0,-2.1);await press(b,'bunk-leap');await wait(700);await shot(a,'bunk-two-leap');await act(b,'cat','up');}
      await wait(900);await shot(a,'bunk-two-both');await shot(b,'bunk-two-both-b');
      step='the book';await go(a,3);await press(a,'bunk-book');await act(b,'girl','read');await wait(1900);await shot(a,'bunk-two-read');await shot(b,'bunk-two-read-b');
      if(second){await go(b,2);await press(b,'bunk-flop');await wait(1300);await shot(a,'bunk-two-flop')}
      step='one of them shuts his page up there';await b.context().close();await act(a,h,'','he is left up there',30000);await a.keyboard.press('Space');await act(a,'girl','','she does not hop down');await wait(400);assert(await a.evaluate(()=>liliTest.state.p.y<.05&&!liliTest.games.busy()));console.log('two OK, '+h)
    }
    assert.deepEqual(errors,[]);console.log('PASS · the upper bunk with real fingers, '+(kind===webkit?'WebKit':'Chromium'))
  }catch(e){console.error('FAIL at «'+step+'»',e.stack||e,'\n'+errors.slice(0,4).join('\n'));if(shots)for(let n=0;n<pages.length;n++)await shot(pages[n],'fail'+n).catch(()=>{});process.exitCode=1}
  finally{await Promise.race([browser.close(),wait(4000)]);process.exit()}
})();
