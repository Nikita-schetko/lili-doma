// Dancing from memory with real fingers, see src/home/dance.js. Lili alone: the yellow button, the speaker comes alive and shows,
// the big buttons, the first wrong one, the second one, the wild dance, once more; the stick and the arrow lead away, the menu in
// the middle. Then two players: the girl plays and Lili shows; the other one sees it, and plays for himself meanwhile.
//   BASE=http://127.0.0.1:4175/ SHOTS=/folder PART=alone|two SIZE=1024x768,390x844,844x390 HERO=cat ENGINE=webkit node tests/home-dance.cjs   (debug build)
const quiet=require('./browser.cjs'),assert=require('node:assert/strict'),{alone}=require('./menu.cjs');
const base=process.env.BASE||'http://127.0.0.1:4175/',shots=process.env.SHOTS,part=process.env.PART||'',webkit=process.env.ENGINE==='webkit',wait=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
  const browser=await (webkit?quiet.webkit.launch():quiet.chromium.launch({args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']})),errors=[],pages=[];let step='';
  async function page(width,height,url){
    const c=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,isMobile:!webkit,hasTouch:true}),p=await c.newPage();pages.push(p);
    p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});p.on('pageerror',e=>errors.push(e.stack||e.message));p.setDefaultTimeout(20000);
    await p.goto(url);await p.waitForFunction(()=>window.liliTest&&document.getElementById('loading').hidden);
    await p.evaluate(()=>{window.K=()=>liliTest.games.rules&&liliTest.games.rules.find('speaker');window.act=()=>{const o=liliTest.games.rules&&liliTest.games.rules.button();return o?o.id:''}});return p
  }
  const shot=async(p,name)=>{if(shots)await p.screenshot({path:shots+'/'+name+'.jpg',type:'jpeg',quality:86})};
  const put=(p,x,z,k)=>p.evaluate(([x,z,k])=>{const s=liliTest.state;Object.assign(s.p,{x,z,y:.018});s.floor=.018;s.air=false;s.heading=k;s.yaw=Math.PI-k;s.resetCamera=true;liliTest.location()},[x,z,k]);
  const until=(p,f,arg,why,ms=9000)=>p.waitForFunction(f,arg,{timeout:ms}).catch(async()=>{throw Error(why+' '+await p.evaluate(()=>act()+' '+JSON.stringify(K()&&{st:K().game.st,t:K().game.t,row:K().game.row,i:K().game.i,at:K().at()})))});
  const state=p=>p.evaluate(()=>({st:K().game.st,n:K().game.n,row:K().game.row.slice(),i:K().game.i}));
  const middle=(p,i)=>p.evaluate(i=>{const r=document.querySelectorAll('#play-pads button')[i].getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]},i),hit=async(p,i)=>p.touchscreen.tap(...await middle(p,i));
  // The whole row by heart, as it was shown; `after` looks at the picture in between.
  const repeat=async(p,after)=>{await until(p,()=>K().game.st==='mine',null,'it is never my turn',20000);const {row}=await state(p);for(let i=0;i<row.length;i++){await hit(p,row[i]);if(after)await after(row[i],i);else await wait(170)}return row};
  const wrong=async p=>{await until(p,()=>K().game.st==='mine',null,'it is never my turn',20000);const {row}=await state(p);await hit(p,(row[0]+1)%4)};
  // The faces and the buttons do not lie on each other, everything is on the screen.
  const fits=p=>p.evaluate(()=>{const bad=[],pads=[...document.querySelectorAll('#play-pads button')];if(pads.length!==4)bad.push(pads.length+' buttons');let top=1e9;
    for(const b of pads){const r=b.getBoundingClientRect(),t=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);top=Math.min(top,r.top);if(!t||!b.contains(t))bad.push('covered');if(r.left<0||r.right>innerWidth||r.bottom>innerHeight)bad.push('over the edge')}
    const h=liliTest.state.house?liliTest.state.house.hero:'dog',q=liliTest.state.p,head=liliTest.world.project(q.x,{girl:1.05,dog:.55}[h]||.42,q.z);if(!head.front||head.y>top-20||head.y<60||head.x<40||head.x>innerWidth-40)bad.push('the face is at '+[head.x,head.y].map(Math.round)+' of '+innerWidth+'x'+innerHeight+', buttons from '+Math.round(top));
    const u=document.getElementById('dance-bubble');if(!u.hidden){const r=u.firstChild.getBoundingClientRect();if(r.left<0||r.right>innerWidth||r.top<0)bad.push('the bubble is off the screen '+[r.left,r.top,r.right].map(Math.round))}return bad});
  try{
    if(part!=='two')for(const [width,height] of (process.env.SIZE||'1024x768,390x844,844x390').split(',').map(v=>v.split('x').map(Number))){
      const p=await page(width,height,base),name=width+'-';step=width+' music';await alone(p,'free');await until(p,()=>!!K(),null,'no games');await p.evaluate(()=>localStorage.removeItem('lili.3d.pro'));
      await put(p,4.6,-1.4,Math.PI*.8);await p.evaluate(()=>K().press('next'));await until(p,()=>act()==='speaker-dance',null,'no yellow button');await wait(500);
      step=width+' it begins';await p.tap('#yard-act');await until(p,()=>K().game.glow>=0,null,'nobody shows');await wait(300);await shot(p,name+'show');assert.deepEqual(await fits(p),[]);assert(await p.evaluate(()=>!document.getElementById('dance-bubble').hidden),'no bubble');
      assert(await p.evaluate(()=>document.getElementById('flat-more').hidden),'small buttons in the middle of a row');
      step=width+' the hand';await until(p,()=>K().game.st==='mine',null,'it is never my turn');await until(p,()=>!document.getElementById('dance-hand').hidden,null,'no hand for the first time');await wait(150);await shot(p,name+'hand');assert.equal(await p.evaluate(()=>[...document.querySelectorAll('#play-pads button')].findIndex(b=>b.classList.contains('lit'))),(await state(p)).row[0]);
      step=width+' rows';const seen={};await repeat(p,async m=>{await wait(230);await shot(p,name+'move'+m);seen[m]=1});await until(p,()=>K().game.st==='good'||K().game.st==='show',null,'no joy');await shot(p,name+'row');
      for(let n=2;n<5;n++){const row=await repeat(p,async(m,i)=>{if(!seen[m]){await wait(230);await shot(p,name+'move'+m);seen[m]=1}else await wait(150)});assert.equal(row.length,n,'not one more every time')}
      step=width+' a finger on the floor';await p.touchscreen.tap(width*.5,height*.45);assert(await p.evaluate(()=>!!K().at()),'a finger on the picture ends it');
      step=width+' the first wrong one';await wrong(p);await wait(520);assert.equal((await state(p)).st,'slip');await shot(p,name+'slip');await until(p,()=>K().game.st==='show'&&K().game.row.length===5,null,'the same row does not come again');
      step=width+' the second wrong one';await wrong(p);await wait(900);assert.equal((await state(p)).st,'fall');await shot(p,name+'fall');assert(await p.evaluate(()=>/4 движения/.test(document.body.innerText)),'it does not say how many');
      await until(p,()=>K().game.st==='wild',null,'no wild dance');await wait(700);await shot(p,name+'wild');step=width+' once more';await until(p,()=>act()==='speaker-again',null,'no button for once more');await wait(200);await p.tap('#yard-act');await until(p,()=>K().game.st==='show'&&K().game.row.length===1,null,'it does not begin again');
      step=width+' the arrow leads away';await wait(300);await p.tap('#jump');await until(p,()=>!K().at()&&document.getElementById('play-pads').hidden,null,'the arrow does not lead away');assert(await p.evaluate(()=>!!K().now()),'the music stops');
      step=width+' the stick leads away';await until(p,()=>act()==='speaker-dance',null,'no yellow button');await wait(450);await p.tap('#yard-act');await until(p,()=>K().game.st==='show',null,'nobody shows');const z=await p.evaluate(()=>liliTest.state.p.z);await p.keyboard.down('s');await wait(900);await p.keyboard.up('s');assert(await p.evaluate(()=>!K().at()),'the stick does not lead away');assert(Math.abs(await p.evaluate(()=>liliTest.state.p.z)-z)>.2,'she cannot walk');
      step=width+' the menu in the middle';await put(p,4.6,-1.4,Math.PI*.8);await until(p,()=>act()==='speaker-dance',null,'no yellow button');await wait(450);await p.tap('#yard-act');await until(p,()=>K().game.st==='show',null,'nobody shows');await p.tap('#pause');await p.tap('#home');await wait(300);
      assert(await p.evaluate(()=>!liliTest.state.fun&&document.getElementById('play-pads').hidden&&document.getElementById('dance-bubble').hidden&&!liliTest.world.scene.getObjectByName('Speaker puppet').visible),'something stays');
      await p.context().close();console.log(width+'x'+height+' OK')
    }
    assert.deepEqual(errors,[]);console.log('PASS · dancing from memory with real fingers, '+(webkit?'WebKit':'Chromium'))
  }catch(e){console.error('FAIL at «'+step+'»',e.stack||e,'\n'+errors.slice(0,4).join('\n'));if(shots)for(let i=0;i<pages.length;i++)await shot(pages[i],'fail'+i).catch(()=>{});process.exitCode=1}
  finally{await Promise.race([browser.close(),wait(4000)]);process.exit()}
})();
