// Dancing from memory with real fingers, see src/home/dance.js. Lili alone: the yellow button, the speaker comes alive and shows,
// the big buttons, the first wrong one, the second one, the wild dance, once more; the stick and the arrow lead away, the menu in
// the middle. Then two players: the girl plays and Lili shows; the other one sees it, and plays for himself meanwhile.
// Then every place on every screen: no face behind the buttons or the bubble.
//   BASE=http://127.0.0.1:4175/ SHOTS=/folder PART=alone|two|places SIZE=1024x768,390x844,844x390 HERO=cat ENGINE=webkit node tests/home-dance.cjs   (debug build)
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
    if(!part||part==='alone')for(const [width,height] of (process.env.SIZE||'1024x768,390x844,844x390').split(',').map(v=>v.split('x').map(Number))){
      const p=await page(width,height,base),name=width+'-';step=width+' music';await alone(p,'free');await until(p,()=>!!K(),null,'no games');await p.evaluate(()=>localStorage.removeItem('lili.3d.pro'));
      // From the window, with the speaker still on its shelf: she fetches it, and the game begins by itself.
      if(width===1024){step='from the window';await put(p,4.6,-1.4,Math.PI*.8);await wait(400);await p.tap('#play-open');await p.waitForSelector('#play-cards button');await shot(p,name+'window');await p.locator('#play-cards button',{hasText:'Танцы'}).tap();await until(p,()=>K().game.st==='show',null,'the card does not begin it',20000);assert(await p.evaluate(()=>K().out()&&!!K().now()));await p.tap('#jump');await until(p,()=>!K().at(),null,'the arrow does not lead away');await p.evaluate(()=>K().press('home'));await wait(300)}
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
    const home=Array.from({length:32},()=>'0123456789abcdef'[Math.floor(Math.random()*16)]).join('');
    const guest=async(who,seat,w,h)=>{const p=await page(w,h,base+'#yard='+home);await p.fill('#lobby-name',who);await p.tap('#lobby-ask .lobby-yellow');await p.waitForFunction(i=>document.querySelectorAll('.lobby-seat')[i].dataset.state==='free',seat);await p.locator('#lobby-seats .lobby-seat').nth(seat).tap();
        await p.waitForFunction(()=>document.getElementById('hud').classList.contains('yard')&&!liliTest.outing.busy()&&liliTest.outing.party());await p.tap('#pause');await p.tap('#yard-leave');await p.waitForFunction(()=>liliTest.chase.visiting()&&!liliTest.outing.busy());await until(p,()=>!!K(),null,'no games');return p};
    if((!part||part==='two')&&!webkit){
      const [w,h]=(process.env.SIZE||'1024x768').split(',')[0].split('x').map(Number),first=+(process.env.SEAT||2),me=['dog','cat','girl','red'][first],name=me+'-'+w+'-';
      step='somebody alone with Lili';const g=await guest('Соня',first,w,h);await wait(900);await put(g,4.4,-1.3,Math.PI*.8);await g.evaluate(()=>K().press('next'));await until(g,()=>act()==='speaker-dance',null,'no yellow button');await wait(3500);await g.tap('#yard-act');
      await until(g,()=>K().game.glow>=0,null,'nobody shows',12000);await wait(260);assert.equal(await g.evaluate(()=>K().at().show),me==='dog'?'girl':'dog');await shot(g,name+'show');assert.deepEqual(await fits(g),[]);await until(g,()=>K().game.st==='mine');await wait(650);await shot(g,name+'hand');
      const seen={};for(let n=1;n<6;n++){const row=await repeat(g,async m=>{if(!seen[m]){await wait(m===3?300:230);await shot(g,name+'move'+m);seen[m]=1}else await wait(120)});assert.equal(row.length,n)}
      step='a second player looks on';const d=await guest('Папа',me==='cat'?2:1,390,844);await until(d,()=>K()&&K().now(),null,'he has no music');await put(d,4.7,-.9,Math.PI);await wait(500);await until(d,()=>K().acts[K().at()?'':'girl']||K().pal.k>.5||Object.keys(K().acts).length>0,null,'he sees nobody dance',14000);await shot(d,name+'looks');
      step='he plays too';await until(d,()=>act()==='speaker-dance',null,'no yellow button');await wait(450);await d.tap('#yard-act');await until(d,()=>K().game.glow>=0,null,'nobody shows it to him',12000);await wait(200);await shot(d,name+'both');await repeat(d,async()=>{await wait(200);await shot(d,name+'both2')});assert.deepEqual(await fits(d),[]);
      step='slips';await wrong(g);await wait(560);await shot(g,name+'slip');await until(g,()=>K().game.st==='mine',null,'not once more',20000);await wrong(g);await wait(1000);await shot(g,name+'fall');await until(g,()=>K().game.st==='wild',null,'no wild dance');await wait(450);await shot(g,name+'wild');await wait(800);await shot(g,name+'wild2');
      await until(g,()=>!K().at(),null,'it does not end');assert(await d.evaluate(()=>!!K().at()),'his game ends with hers');await g.evaluate(()=>K().press('off'));await until(d,()=>!K().at()&&document.getElementById('play-pads').hidden,null,'he dances without music');/* Their places are needed again. */await g.context().close();await d.context().close();console.log('two OK')
    }
    if((!part||part==='places')&&!webkit)for(const seat of [1,2]){
      // `at`: which of the places, the last one is that beside a friend who shows. The face is a circle a little before the body, the teacher's one is where it is in a hop.
      const p=await guest('Соня'+seat,seat,1024,768),spots=[[4.74,-2.52],[5.28,-3.05],[4.60,-3.45],[4.07,-2.08],[5.00,-2.45]];await wait(500);await put(p,4.4,-1.3,Math.PI*.8);await p.evaluate(()=>K().press('next'));await until(p,()=>act()==='speaker-dance',null,'no yellow button');
      for(const at of [4,0,1,2,3]){
        step='seat '+seat+', place '+at;if(at===4||!at){await put(p,4.4,-1.3,Math.PI*.8);await p.evaluate(()=>{K().leave();K().dance()});await until(p,()=>K().game.st==='mine',null,'it is never my turn',20000);await p.evaluate(()=>{const d=K().game;d.press=()=>false;d.idle=-900})}
        if(!at)await p.evaluate(()=>{K().at().show=''});if(at<4)await p.evaluate(([x,z])=>{const g=K().at();g.at={x,z};g.here=false;g.since=g.t},spots[at]);
        for(const [width,height] of [[1024,768],[390,844],[844,390],[667,375]]){
          await p.setViewportSize({width,height});await wait(width===1024?1500:1100);
          const q=await p.evaluate(async()=>{
            const d=K().game,s=liliTest.state,house=s.house,see=(x,y,z)=>liliTest.world.project(x,y,z),gap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),face=(x,z,k,y,far,r)=>{const c=see(x+Math.sin(k)*far,y,z+Math.cos(k)*far);return {x:c.x,y:c.y,r:Math.abs(see(x+Math.sin(k)*far,y-r,z+Math.cos(k)*far).y-c.y)}};
            const [y,far,r]={girl:[1.13,.05,.13],dog:[.60,.24,.13]}[house.hero]||[.40,.20,.10],f=face(s.p.x,s.p.z,s.heading,y,far,r);d.glow=0;d.left=9;await new Promise(r=>setTimeout(r,320));
            const u=document.getElementById('dance-bubble').firstChild.getBoundingClientRect(),c={x:u.left+u.width/2,y:u.top+u.height/2},pads=[...document.querySelectorAll('#play-pads button')].map(b=>b.getBoundingClientRect()),top=Math.min(...pads.map(r=>r.top)),h=K().at().show,b=h&&house.body(h),t=b&&face(b.x,b.z,b.heading,1.06,.2,.13);d.glow=-1;
            return {show:h,chin:f.x>pads[0].left-f.r&&f.x<pads[3].right+f.r?top-f.y-f.r:99,mine:gap(c,f)-f.r-u.width/2,his:t?gap(c,t)-t.r-u.width/2:99}});
          const what=' at '+width+'x'+height+' '+JSON.stringify(q);assert.equal(q.show,at===4?'dog':'');assert(q.chin>0,'the face is behind the buttons'+what);assert(q.mine>8,'the bubble lies on the face'+what);assert(q.his>8,'the bubble lies on the face of whoever shows'+what)
        }
      }
      await p.context().close();console.log('places of seat '+seat+' OK')
    }
    assert.deepEqual(errors,[]);console.log('PASS · dancing from memory with real fingers, '+(webkit?'WebKit':'Chromium'))
  }catch(e){console.error('FAIL at «'+step+'»',e.stack||e,'\n'+errors.slice(0,4).join('\n'));if(shots)for(let i=0;i<pages.length;i++)await shot(pages[i],'fail'+i).catch(()=>{});process.exitCode=1}
  finally{await Promise.race([browser.close(),wait(4000)]);process.exit()}
})();
