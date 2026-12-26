// «Плюх с полки!» with real fingers. Lili alone: her paws up, held, let go in the green, flour, the pot, the walk
// through the mess, and the kitchen as it was in the menu. Then a cat and the girl in the common flat: he pushes,
// she catches, both are white, she sweeps.
//   BASE=http://127.0.0.1:4175/ SHOTS=/folder PART=alone|two SIZE=390x844 ENGINE=webkit LEGACY=1 node tests/home-shelf.cjs   (debug build)
const {chromium,webkit}=require('./browser.cjs'),assert=require('node:assert/strict'),{alone}=require('./menu.cjs');
const base=process.env.BASE||'http://127.0.0.1:4175/',shots=process.env.SHOTS,part=process.env.PART||'',kind=process.env.ENGINE==='webkit'?webkit:chromium,wait=ms=>new Promise(r=>setTimeout(r,ms));
const [CUP,SPOON,LID,FLOUR,COOKIES,MILK,POT]=[0,1,2,3,4,5,6];
(async()=>{
  const browser=await kind.launch(kind===chromium?{args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']}:{}),errors=[],pages=[];let step='';
  async function page(width,height,url){
    const c=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,isMobile:true,hasTouch:true}),p=await c.newPage();pages.push(p);
    // An old iPad: WebGL 1 and two cores.
    if(process.env.LEGACY)await p.addInitScript(()=>{Object.defineProperty(navigator,'hardwareConcurrency',{get:()=>2});const get=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(name,...more){return name==='webgl2'?null:get.call(this,name,...more)}});
    p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});p.on('pageerror',e=>errors.push(e.stack||e.message));p.setDefaultTimeout(20000);
    await p.goto(url);await p.waitForFunction(()=>window.liliTest&&document.getElementById('loading').hidden);
    await p.evaluate(()=>{const L=liliTest;window.S=()=>L.games.rules&&L.games.rules.find('shelf');window.at=i=>S().now[i];window.act=()=>{const o=L.games.rules&&L.games.rules.button();return o?o.id:''}});return p
  }
  const shot=async(p,name)=>{if(shots)await p.screenshot({path:shots+'/shelf-'+name+'.jpg',type:'jpeg',quality:86})};
  const put=(p,x,z,k=Math.PI/2)=>p.evaluate(([x,z,k])=>{const s=liliTest.state;if(s.carry)liliTest.toys.toss();Object.assign(s.p,{x,z,y:.018});s.floor=.018;s.air=false;s.heading=k;s.yaw=Math.PI-k;s.resetCamera=true;liliTest.location()},[x,z,k]);
  const until=(p,f,arg,why,ms=9000)=>p.waitForFunction(f,arg,{timeout:ms}).catch(async()=>{throw Error(why+' '+await p.evaluate(()=>act()+' '+S().now.map(o=>o.kind+(o.who?o.who[0]:'')).join(' ')))});
  const free=(p,id)=>p.evaluate(id=>{const e=document.getElementById(id),r=e.getBoundingClientRect();if(e.hidden||!r.width)return id+' is not there';const top=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);
    return r.height>=42&&r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight&&e.contains(top)?'':id+' '+Math.round(r.left)+','+Math.round(r.top)+' is under '+(top&&(top.id||top.tagName+' '+top.parentNode.id+' '+top.textContent))},id);
  // A finger that waits for the green, or for longer.
  async function push(p,i,to=.76){
    // The button has just popped up, and it grows for a moment.
    await wait(400);assert.equal(await free(p,'yard-act'),'');const b=await p.locator('#yard-act').boundingBox();await p.mouse.move(b.x+b.width/2,b.y+b.height/2);await p.mouse.down();
    await until(p,([i,to])=>at(i).p>=to||at(i).kind,[i,to],'it does not move');assert(await p.isVisible('#play-gauge'),'no gauge');await p.mouse.up()
  }
  // Lili goes to the thing as a finger on it sends her.
  async function up(p,i){await p.evaluate(i=>{const o=S().all[i],t=S().things().filter(t=>Math.abs(t.x-o.x)<.1&&Math.abs(t.z-o.z)<.1)[0];if(!t)throw Error('no finger reaches '+o.id);t.tap()},i);await until(p,i=>{const u=S().up[liliTest.games.rules.w.me()];return u&&u.i===i&&u.mode==='sit'&&act()==='shelf-push'},i,'not up at '+i)}
  try{
    if(part!=='two')for(const [width,height] of (process.env.SIZE||'1024x768').split(',').map(v=>v.split('x').map(Number))){
      const p=await page(width,height,base+'?room=kitchen'),name=width+'-';step=width+' the rope goes out of the way';
      // With a toy in her mouth she does nothing else, and one lies in the middle of the kitchen.
      const toy=await p.evaluate(()=>liliTest.toys.targets().filter(t=>t.x>2.7&&t.z<0).map(t=>[t.x,t.z])[0]);if(toy){await put(p,...toy);await p.waitForFunction(()=>liliTest.state.carry);await p.evaluate(()=>{const s=liliTest.state;Object.assign(s.p,{x:-.5,z:-1});liliTest.location();liliTest.toys.toss()});await wait(500)}
      step=width+' at rest';await put(p,5,-2.4);await wait(900);
      const cost=await p.evaluate(async()=>{const L=liliTest,r=L.world.renderer.info.render,m=L.world.scene.getObjectByName('Kitchen things'),next=()=>new Promise(q=>requestAnimationFrame(()=>requestAnimationFrame(()=>q([r.calls,r.triangles]))));const a=await next();const was=m.layers.mask;m.layers.mask=2;const b=await next();m.layers.mask=was;return [a[0]-b[0],a[1]-b[1]]});
      assert(cost[0]<=2,'too many draw calls at rest '+cost);console.log(width+'x'+height+' at rest: '+cost[0]+' draw calls, '+cost[1]+' triangles');await shot(p,name+'rest');
      step=width+' cookies';await put(p,4.7,-2.9,-Math.PI/2);await wait(500);await up(p,COOKIES);await wait(500);await shot(p,name+'cookies');await push(p,COOKIES);await until(p,i=>at(i).kind===2&&act()==='shelf-eat',COOKIES,'no cookies to eat');
      await p.tap('#yard-act');await until(p,i=>at(i).c<30,COOKIES,'she does not eat');await wait(1300);
      step=width+' the lid sings, the pot is a hat';await up(p,LID);await push(p,LID);await until(p,i=>at(i).kind===2,LID,'the lid does not fall');await wait(900);await up(p,POT);await push(p,POT);await until(p,i=>at(i).kind===3&&at(i).mode==='helm',POT,'no hat');await wait(700);await shot(p,name+'pot');
      step=width+' flour';await put(p,5.0,-2.6,0);await wait(700);let n=0;while(await p.evaluate(i=>!at(i).kind,FLOUR)){assert(n++<4,'the flour stays up there');if(!await p.evaluate(()=>!!S().up.dog))await up(p,FLOUR);await until(p,()=>act()==='shelf-push',null,'she does not run up again');await wait(400);
        // The scale swings: the button is let go when it is in the middle of the green.
        const b=await p.locator('#yard-act').boundingBox();await p.mouse.move(b.x+b.width/2,b.y+b.height/2);await p.mouse.down();await p.waitForFunction(()=>{const g=S().gauge();return g&&g.value>g.from+.06&&g.value<g.to-.08},null,{polling:15});await p.mouse.up();await wait(1300)}
      await until(p,()=>!!S().ghost.dog,null,'nobody is white');await wait(900);await shot(p,name+'ghost');
      step=width+' a walk through it all';await put(p,3.3,-2.3);await wait(300);await p.keyboard.down('w');await wait(1500);await p.keyboard.up('w');const far=await p.evaluate(()=>liliTest.state.p.x);assert(far>4.8,'she is stuck at '+far);
      // A moment between two pushes: one that follows at once still goes the old way round the lens.
      await put(p,4.6,-.5,Math.PI);await wait(300);await p.keyboard.down('w');await wait(1500);await p.keyboard.up('w');const deep=await p.evaluate(()=>liliTest.state.p.z);assert(deep<-2.6,'she is stuck at '+deep);
      step=width+' the broom comes by itself';await put(p,3.4,-1.6);await p.evaluate(()=>{window.seen=0;const f=()=>{if(S()&&S().wand())seen=1;else requestAnimationFrame(f)};f()});await until(p,()=>seen,null,'no broom',42000);await wait(500);await shot(p,name+'broom');await until(p,()=>S().now.every(o=>!o.kind),null,'it does not come back',20000);
      step=width+' the menu';await p.tap('#pause');await p.tap('#home');await wait(300);
      assert(await p.evaluate(()=>{const s=liliTest.world.scene;return !s.getObjectByName('Kitchen things').visible&&!s.getObjectByName('Shelf cloud').visible&&!s.getObjectByName('Shelf peas').visible&&!liliTest.state.fun}),'something is left in the menu');
      await alone(p,'free');await wait(500);assert(await p.evaluate(()=>S().now.every(o=>!o.kind)));await p.context().close();console.log(width+'x'+height+' OK')
    }
    if(part!=='alone'){
      const home=Array.from({length:32},()=>'0123456789abcdef'[Math.floor(Math.random()*16)]).join('');
      const guest=async(who,seat,w,h)=>{const p=await page(w,h,base+'#yard='+home);await p.fill('#lobby-name',who);await p.tap('#lobby-ask .lobby-yellow');await p.waitForFunction(i=>document.querySelectorAll('.lobby-seat')[i].dataset.state==='free',seat);await p.locator('#lobby-seats .lobby-seat').nth(seat).tap();
        await p.waitForFunction(()=>document.getElementById('hud').classList.contains('yard')&&!liliTest.outing.busy()&&liliTest.outing.party());await p.tap('#pause');await p.tap('#yard-leave');await p.waitForFunction(()=>liliTest.chase.visiting()&&!liliTest.outing.busy());return p};
      step='two come home';const [g,c]=await Promise.all([guest('Соня',2,390,844),guest('Папа',1,1024,768)]),both=[g,c];await Promise.all(both.map(p=>until(p,()=>S()&&liliTest.party.house().crew.view().filter(q=>q.here).length>1,null,'they are not together')));
      step='the cat gets up, she sees it';await put(c,5.2,-1.2);await put(g,4.75,-1.45);await wait(1200);await up(c,CUP);await until(g,()=>S().up.cat&&Math.abs(liliTest.party.house().body('cat').y-S().all[0].cat.y)<.06,null,'she does not see him up there');
      step='caught';const b=await c.locator('#yard-act').boundingBox();await c.mouse.move(b.x+b.width/2,b.y+b.height/2);await c.mouse.down();await until(g,()=>act()==='shelf-catch',null,'no hands');await until(g,()=>at(0).p>.45,null,'she does not see it creep');await shot(c,'two-cat');await shot(g,'two-girl');
      await g.tap('#yard-act');await until(c,()=>at(0).p>.74,null,'it stands');await c.mouse.up();await Promise.all(both.map(p=>until(p,()=>at(0).kind===3&&at(0).who==='girl',null,'not caught')));await wait(500);await shot(g,'two-caught');
      step='flour';await up(c,FLOUR);await put(g,5.0,-1.95);await wait(500);await push(c,FLOUR);await Promise.all(both.map(p=>until(p,()=>!!S().ghost.girl,null,'she is not white')));await wait(1100);await shot(g,'two-ghost');await shot(c,'two-ghost-cat');
      step='she sweeps';await put(g,4.9,-1.55);await until(g,()=>act()==='shelf-sweep',null,'no broom for her');await g.tap('#yard-act');await wait(350);await shot(g,'two-sweep');await Promise.all(both.map(p=>until(p,()=>!at(3).kind,null,'the flour lies there')));
      step='he goes in the middle';await c.tap('#pause');await c.context().close();await until(g,()=>!S().up.cat,null,'he is left up there',15000);console.log('two OK')
    }
    assert.deepEqual(errors,[]);console.log('PASS · shelf with real fingers, '+(kind===webkit?'WebKit':'Chromium')+(process.env.LEGACY?', WebGL 1':''))
  }catch(e){console.error('FAIL at «'+step+'»',e.stack||e,'\n'+errors.slice(0,4).join('\n'));for(const [i,q] of pages.entries())await shot(q,'fail-'+i).catch(()=>{});process.exitCode=1}
  finally{await Promise.race([browser.close(),wait(4000)]);process.exit()}
})();
