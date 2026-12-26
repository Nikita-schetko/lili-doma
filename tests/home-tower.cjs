// The tower of the nursery with real fingers: src/home/blocks.js in the page. Lili alone, on three screens: the yellow
// button, cubes with the button and with a finger on the picture, crooked until all of it comes down, the word about it,
// once more, away with the arrow, the menu in the middle; the card in the window. Then two players in the common flat:
// in turns, the same tower on both screens, one brings it down, one shuts his page.
//   BASE=http://127.0.0.1:4175/ SHOTS=/folder PART=alone|two SIZE=1024x768,390x844,844x390 LEGACY=1 node tests/home-tower.cjs   (debug build)
const {chromium,webkit}=require('./browser.cjs'),assert=require('node:assert/strict'),{alone}=require('./menu.cjs');
const base=process.env.BASE||'http://127.0.0.1:4175/',shots=process.env.SHOTS,part=process.env.PART||'',safari=process.env.ENGINE==='webkit',wait=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
  const browser=await (safari?webkit.launch():chromium.launch({args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']})),errors=[],pages=[];let step='';
  async function page(width,height,url){
    const c=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,isMobile:!safari,hasTouch:true}),p=await c.newPage();pages.push(p);
    // An old iPad: WebGL 1 and two cores.
    if(process.env.LEGACY)await p.addInitScript(()=>{Object.defineProperty(navigator,'hardwareConcurrency',{get:()=>2});const get=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(name,...more){return name==='webgl2'?null:get.call(this,name,...more)}});
    p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});p.on('pageerror',e=>errors.push(e.stack||e.message));p.setDefaultTimeout(20000);
    await p.goto(url);await p.waitForFunction(()=>window.liliTest&&document.getElementById('loading').hidden);
    await p.evaluate(()=>{window.G=()=>liliTest.games.rules&&liliTest.games.rules.find('blocks');window.act=()=>{const o=liliTest.games.rules&&liliTest.games.rules.button();return o?o.id:''};
      // Beside the middle of the topmost one, in halves of a cube.
      window.off=()=>{const g=G();return g&&g.mayDrop()?(g.hanging({}).x-g.top())/.0625:null}});return p
  }
  const shot=async(p,name)=>{if(shots)await p.screenshot({path:shots+'/'+name+'.jpg',type:'jpeg',quality:86})};
  const put=(p,x,z,k=Math.PI)=>p.evaluate(([x,z,k])=>{const s=liliTest.state;Object.assign(s.p,{x,z,y:.018});s.floor=.018;s.air=false;s.heading=k;s.yaw=Math.PI-k;s.resetCamera=true;liliTest.location()},[x,z,k]);
  const until=(p,f,arg,why,ms=9000)=>p.waitForFunction(f,arg,{timeout:ms,polling:'raf'}).catch(async()=>{throw Error(step+': '+why+' '+await p.evaluate(()=>act()+' '+JSON.stringify(G()&&[G().tw.n,G().tw.mode,G().crane.who,G().build.on,G().build.end])))});
  const fits=(p,id)=>p.evaluate(id=>{const e=document.getElementById(id),r=e.getBoundingClientRect();if(e.hidden||!r.width)return id+' is not there';const top=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return r.height>=42&&r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight&&e.contains(top)?'':id+' is under '+(top&&(top.id||top.tagName))},id);
  const begin=async p=>{await until(p,()=>act()==='blocks-build',null,'no button');await wait(500);assert.equal(await fits(p,'yard-act'),'');await p.tap('#yard-act');await until(p,()=>G().build.on&&(act()==='blocks-put'||G().crane.who&&G().crane.who!==liliTest.games.rules.w.me()),null,'he does not build')};
  // `e` halves of a cube beside the middle, as well as a hand can do it: the button, or a finger on the picture.
  const drop=async(p,e=0,picture=false)=>{
    await until(p,()=>off()!==null,null,'no cube',14000);const n=await p.evaluate(()=>G().tw.n),b=await p.locator('#yard-act').boundingBox(),w=p.viewportSize(),x=picture?w.width*.45:b.x+b.width/2,y=picture?w.height*.42:b.y+b.height/2;
    await until(p,e=>{const v=off();if(v===null)return false;const was=window.last===undefined?v:window.last;window.last=v;return Math.abs(v-e)<.30&&Math.abs(v-was)<.3},e,'it never comes over the tower',14000);await p.touchscreen.tap(x,y);
    await until(p,n=>G().tw.n>n||G().tw.mode||G().flights.some(f=>f.miss)||G().build.miss,n,'nothing falls',2500);return p.evaluate(n=>G().tw.n>n&&!G().tw.mode,n)
  };
  const word=p=>p.evaluate(()=>{const t=document.getElementById('tip');return t.hidden?'':t.textContent});
  try{
    if(part!=='two')for(const [width,height] of (process.env.SIZE||'1024x768,390x844,844x390').split(',').map(v=>v.split('x').map(Number))){
      const p=await page(width,height,base),name=width+'-';step=width+' the button';await alone(p,'free');await wait(600);await put(p,8.45,-3.9);await wait(400);
      const rest=await p.evaluate(()=>{const o=['Nursery blocks','Tower cubes'].map(n=>liliTest.world.scene.getObjectByName(n));return [o[0].geometry.index.count/3,o[1].visible]});assert(!rest[1],'cubes are drawn while no tower stands');
      await p.evaluate(()=>{G().thief.next=1e9});await begin(p);assert(await p.evaluate(()=>G().build.hint&&document.getElementById('play-gauge').hidden),'a scale, or no hint');await wait(900);await shot(p,name+'hint');
      step=width+' cubes';let high=0;for(let i=0;i<5;i++)if(await drop(p,i%2?.12:-.12,i%2))high++;assert(high>=3,'an honest hand cannot build '+high);await shot(p,name+'five');assert.equal(await fits(p,'yard-act'),'');
      assert(await p.evaluate(()=>{const g=G(),r=document.getElementById('yard-act').getBoundingClientRect(),q=liliTest.world.project(g.top(),g.tw.n*.125+.06,-4.45),c=liliTest.world.project(8.15,g.tw.n*.125+.6,-4.45);return q.front&&q.x>20&&q.x<innerWidth-20&&q.y>60&&q.y<innerHeight-40&&c.y>20&&!(q.x>r.left&&q.y>r.top)}),'one does not see the top of the tower');
      step=width+' the fall';for(let i=0;i<9&&!await p.evaluate(()=>G().tw.mode||G().build.end);i++)await drop(p,.66);await until(p,()=>G().tw.mode===1,null,'it does not fall');await p.touchscreen.tap(width*.45,height*.42);await wait(500);await shot(p,name+'sways');await until(p,()=>G().tw.roared&&G().tw.t>1.25,null,'it hangs in the air');
      // Whoever drums hits the picture now, where the yellow button has been: she stays under the cubes and hears how high it was.
      await p.touchscreen.tap(width*.88,height*.70);await wait(60);assert(await p.evaluate(()=>G().build.on),'a finger sends her away in the middle of the fall');await shot(p,name+'falls');
      await until(p,()=>/\d+ этаж/.test(document.getElementById('tip').textContent)&&!document.getElementById('tip').hidden,null,'nobody says how high it was');await wait(700);await shot(p,name+'lies');assert.equal(await p.isVisible('#yard-act'),false,'a button in the middle of the fall');
      step=width+' once more';await until(p,()=>act()==='blocks-build'&&!G().build.on,null,'one cannot play again');assert.equal((await p.textContent('#yard-act')).trim(),'Ещё раз!');await wait(300);await shot(p,name+'again');await p.tap('#yard-act');await until(p,()=>G().build.on,null,'no second go');assert(await drop(p,0));assert.equal(await p.evaluate(()=>G().tw.n),1);
      step=width+' the arrow';await p.tap('#jump');await until(p,()=>!G().build.on,null,'the arrow does not free her');const from=await p.evaluate(()=>[liliTest.state.p.x,liliTest.state.p.z]);await p.keyboard.down('s');await wait(500);await p.keyboard.up('s');const to=await p.evaluate(()=>[liliTest.state.p.x,liliTest.state.p.z]);assert(Math.hypot(to[0]-from[0],to[1]-from[1])>.25,'she cannot walk');assert(to[1]>from[1]+.15,'back on the stick is not back on the picture '+from+' '+to);
      step=width+' the map';await put(p,8.45,-3.9);await wait(1500);await begin(p);await p.tap('#atlas');await p.locator('[data-room="lounge"]').tap();await until(p,()=>!G().build.on&&liliTest.state.p.z>-2.4,null,'«Бегу!», and she stays at the tower');await p.keyboard.down('s');await wait(120);await p.keyboard.up('s');
      step=width+' the card';await put(p,8.6,-2.2);await wait(300);await p.tap('#play-open');await wait(250);await p.locator('#play-cards button',{hasText:'Башня'}).tap();await until(p,()=>G().build.on,null,'the card does not lead there',12000);
      step=width+' the menu in the middle';await wait(1400);const hum=await p.evaluate(()=>{const t=liliTest.games.tools,f=t.play;window.hums=0;t.play=(n,...v)=>{if(n==='blocks-rotor')window.hums++;return f(n,...v)};return new Promise(r=>setTimeout(()=>r(window.hums),900))});assert(hum>=3,'one does not hear it '+hum);
      await p.tap('#pause');await wait(150);assert.equal(await p.evaluate(()=>{window.hums=0;return new Promise(r=>setTimeout(()=>r(window.hums),900))}),0,'it hums in the pause');await p.tap('#home');await wait(300);assert(await p.evaluate(()=>!liliTest.state.fun&&!liliTest.world.scene.getObjectByName('Tower cubes').visible),'something of it hangs over the menu');await alone(p,'free');await wait(500);assert(await p.evaluate(()=>!!G()&&!G().build.on));
      await p.context().close();console.log(width+'x'+height+' OK')
    }
    if(part!=='alone'){
      const home=Array.from({length:32},()=>'0123456789abcdef'[Math.floor(Math.random()*16)]).join('');
      const guest=async(who,seat,w,h)=>{const p=await page(w,h,base+'#yard='+home);await p.fill('#lobby-name',who);await p.tap('#lobby-ask .lobby-yellow');await p.waitForFunction(i=>document.querySelectorAll('.lobby-seat')[i].dataset.state==='free',seat);await p.locator('#lobby-seats .lobby-seat').nth(seat).tap();
        await p.waitForFunction(()=>document.getElementById('hud').classList.contains('yard')&&!liliTest.outing.busy()&&liliTest.outing.party());await p.tap('#pause');await p.tap('#yard-leave');await p.waitForFunction(()=>liliTest.chase.visiting()&&!liliTest.outing.busy());await until(p,()=>!!G(),null,'no games');await p.evaluate(()=>{G().thief.next=1e9});return p};
      step='two come';const g=await guest('Соня',2,1024,768),d=await guest('Папа',1,390,844);await wait(1200);await put(g,8.45,-3.9);await wait(500);await begin(g);assert(await drop(g,0));
      step='the second one';await put(d,8.2,-3.3);await wait(500);await begin(d);
      step='in turns';let who=[];for(let i=0;i<40&&await g.evaluate(()=>G().tw.n)<9&&!await g.evaluate(()=>G().tw.mode);i++){const p=await Promise.race([g,d].map(p=>p.waitForFunction(()=>off()!==null,null,{timeout:15000,polling:'raf'}).then(()=>p).catch(()=>new Promise(()=>{}))));who.push(p===g?'g':'d');await drop(p,who.length%2?.1:-.1);if(i===3){await wait(300);await shot(g,'two-girl');await shot(d,'two-cat')}}
      const see=p=>p.evaluate(()=>JSON.stringify([G().tw.n,G().tw.list,G().tw.gold]));await wait(900);assert.equal(await see(g),await see(d),'not the same tower');assert(who.filter(q=>q==='g').length>=3&&who.filter(q=>q==='d').length>=3,'not in turns '+who);
      // Nobody was cut off by the server: a tower of nine storeys goes through the post. (It takes a million at most.)
      assert(await g.evaluate(()=>liliTest.state.house.crew.here('cat')&&G().w===undefined),'the line is gone');
      step='it comes down for both';for(let i=0;i<14&&!await g.evaluate(()=>G().tw.mode||!G().build.on);i++){const p=await Promise.race([g,d].map(p=>p.waitForFunction(()=>off()!==null,null,{timeout:9000,polling:'raf'}).then(()=>p).catch(()=>new Promise(r=>setTimeout(()=>r(null),500)))));if(p)await drop(p,.62);await wait(400)}
      await until(g,()=>G().tw.mode===1,null,'it does not fall');await until(d,()=>G().tw.mode===1,null,'he does not see it fall');await wait(1500);await shot(g,'two-fall-girl');await shot(d,'two-fall-cat');for(const p of [g,d])await until(p,()=>!G().build.on&&act()==='blocks-build',null,'one of them is stuck');
      step='one shuts his page';await g.tap('#yard-act');await until(g,()=>G().build.on,null,'no second go');await d.tap('#yard-act');await until(d,()=>G().build.on,null,'no second go');await d.context().close();for(let i=0;i<3;i++)await drop(g,0);assert(await g.evaluate(()=>G().tw.n)>=2,'alone she gets no cubes');console.log('two OK')
    }
    assert.deepEqual(errors,[]);console.log('PASS · the tower with real fingers'+(part?' · '+part:'')+(process.env.LEGACY?' · old iPad':''))
  }catch(e){console.error('FAILED at '+step);if(shots)for(const [i,p] of pages.entries())await p.screenshot({path:shots+'/failed-'+i+'.jpg',type:'jpeg'}).catch(()=>{});throw e}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
