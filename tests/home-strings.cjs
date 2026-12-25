// The guitar with real fingers. Lili alone: the neck, a string, a slide over all of them, the ear, a tune on the
// open strings, a tune of her own, the cross. Then the girl and a second player in the common flat: a chord, the
// lights of a tune, two on one guitar.
//   BASE=http://127.0.0.1:4175/ SHOTS=/folder PART=alone|two SIZE=390x844,1024x768 ENGINE=webkit node tests/home-strings.cjs   (debug build)
const {chromium,webkit}=require('./browser.cjs'),assert=require('node:assert/strict'),{alone}=require('./menu.cjs');
const base=process.env.BASE||'http://127.0.0.1:4175/',shots=process.env.SHOTS,part=process.env.PART||'',kind=process.env.ENGINE==='webkit'?webkit:chromium,wait=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
  const browser=await kind.launch(kind===chromium?{args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']}:{}),errors=[],pages=[];let step='';
  async function page(width,height,url){
    const c=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,isMobile:kind===chromium,hasTouch:true}),p=await c.newPage();pages.push(p);
    p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});p.on('pageerror',e=>errors.push(e.stack||e.message));p.setDefaultTimeout(20000);
    await p.goto(url);await p.waitForFunction(()=>window.liliTest&&document.getElementById('loading').hidden);
    await p.evaluate(()=>{window.G=()=>liliTest.games.rules&&liliTest.games.rules.find('strings');window.act=()=>{const o=liliTest.games.rules&&liliTest.games.rules.button();return o?o.id:''}});return p
  }
  const shot=async(p,name)=>{if(shots)await p.screenshot({path:shots+'/'+name+'.jpg',type:'jpeg',quality:86})};
  const put=(p,x,z,k=Math.PI/2)=>p.evaluate(([x,z,k])=>{const s=liliTest.state;Object.assign(s.p,{x,z,y:.018});s.floor=.018;s.air=false;s.heading=k;s.yaw=Math.PI-k;s.resetCamera=true;liliTest.location()},[x,z,k]);
  const until=(p,f,arg,why,ms=9000)=>p.waitForFunction(f,arg,{timeout:ms}).catch(async()=>{throw Error(why+' '+await p.evaluate(()=>act()+' '+JSON.stringify(G()&&G().board()&&{mode:G().board().mode,task:G().board().task&&[G().board().task.i,G().board().task.phase],echo:G().board().echo&&G().board().echo.phase})))});
  // Where a place on the neck is on the screen: string 0…5, column 0…4.
  const spot=(p,s,col)=>p.evaluate(([s,col])=>{const r=document.getElementById('strings-neck').getBoundingClientRect(),n=G().have.flip?5-s:s;return [r.left+r.width*[.08,.25,.445,.64,.87][col],r.top+4+(r.height-8)*(n+.5)/6]},[s,col]);
  const pluck=async(p,s,col)=>{const [x,y]=await spot(p,s,col);await p.touchscreen.tap(x,y)};
  const lit=async p=>{const l=await p.evaluate(()=>{const l=G().light();return l&&!l.show?l.c:-1});if(l<0)return false;await pluck(p,l>>2,l&3);return true};
  const fits=p=>p.evaluate(()=>{const bad=[],n=document.getElementById('strings-neck').getBoundingClientRect();if(n.height/6<44)bad.push('a string has only '+n.height/6);if(n.left<0||n.right>innerWidth+.5||n.bottom>innerHeight||n.top<0)bad.push('the neck is out of the screen');
    for(const b of document.querySelectorAll('#strings-top button')){const r=b.getBoundingClientRect(),t=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);if(r.height<38||r.left<0||r.right>innerWidth||r.top<0||r.bottom>innerHeight||!b.contains(t))bad.push((b.getAttribute('aria-label')||'?')+' '+Math.round(r.left)+','+Math.round(r.top))}return bad});
  // Nothing that is not in a list to be moved sticks out of the screen.
  const row=p=>p.evaluate(()=>{const e=document.getElementById('strings-low');return e.scrollWidth-e.clientWidth});
  const sit=async(p,id='strings-take')=>{await until(p,id=>act()===id,id,'no button '+id);await wait(450);await p.tap('#yard-act');await until(p,()=>G().board()&&!document.getElementById('strings').hidden,null,'no neck on the screen')};
  try{
    if(part!=='two')for(const [width,height] of (process.env.SIZE||'1024x768,390x844,844x390').split(',').map(v=>v.split('x').map(Number))){
      const p=await page(width,height,base),name=width+'-';step=width+' she sits down';await alone(p,'free');await wait(700);await put(p,.6,-2.7);await sit(p);await wait(900);assert.deepEqual(await fits(p),[]);await shot(p,name+'free');
      step=width+' a string';await pluck(p,2,4);await wait(60);assert.equal(await p.evaluate(()=>G().now.notes),1);assert(await p.evaluate(()=>G().on.dog.c===8),'the wrong string');await shot(p,name+'ring');
      step=width+' a slide';const n=await p.evaluate(()=>G().now.notes),[x,y0]=await spot(p,5,4),[,y1]=await spot(p,0,4);await p.mouse.move(x,y0);await p.mouse.down();await p.mouse.move(x,y1,{steps:4});await p.mouse.up();assert.equal(await p.evaluate(()=>G().now.notes),n+6,'a slide misses a string');
      step=width+' the ear';await p.tap('#strings-top [data-v=echo]');await until(p,()=>G().board().echo.phase==='show',null,'she does not show');await wait(250);await shot(p,name+'echo');await until(p,()=>G().board().echo.phase==='play',null,'it is never her turn');
      for(const c of await p.evaluate(()=>G().board().echo.list))await pluck(p,c>>2,c&3),await wait(120);await until(p,()=>G().board().echo.n===3&&G().board().echo.phase==='play',null,'three do not follow two');await pluck(p,await p.evaluate(()=>(G().board().echo.list[0]>>2)^1),0);await wait(80);assert.equal(await p.evaluate(()=>G().board().echo.phase),'oops');
      step=width+' a tune';await p.tap('#strings-top [data-v=tune]');await wait(200);await shot(p,name+'tunes');await p.tap('#strings-low [data-v=geese]');await wait(300);await shot(p,name+'light');for(let i=0;i<120&&await p.evaluate(()=>G().board().task.phase==='go');i++){await lit(p);await wait(300)}
      await until(p,()=>G().board().task.phase==='done',null,'the tune has no end');await wait(300);await shot(p,name+'done');assert.equal(await p.evaluate(()=>G().board().task.stars),3);
      step=width+' with the foot';await p.tap('#strings-low [data-do=foot]');await wait(100);for(let i=0;i<900&&await p.evaluate(()=>G().board().task.phase==='go');i++){const due=await p.evaluate(()=>{const t=G().board().task,s=t.steps[t.i];return s&&t.at>=s.at-.1});if(due)await lit(p);await wait(25)}
      await until(p,()=>G().board().task.phase==='done',null,'the rhythm has no end');await wait(300);assert(await p.evaluate(()=>G().have.learned.geese),'not learned '+await p.evaluate(()=>G().board().task.ok+'/'+G().board().task.steps.length));assert(await row(p)<=0,'the end of a tune is wider than the screen');await shot(p,name+'learned');
      step=width+' by heart';await p.tap('#strings-low [data-do=again]');await wait(200);assert(await row(p)<=0,'the cards of a tune are wider than the screen');await p.tap('#strings-low [data-do=heart]');await wait(200);assert(await p.evaluate(()=>G().board().task.kind===2&&G().light()===null));await shot(p,name+'heart');
      step=width+' her own';await p.tap('#strings-top [data-v=own]');await p.tap('#strings-low [data-do=rec]');for(const s of [0,1,2,1])await pluck(p,s,0),await wait(160);await shot(p,name+'rec');await p.tap('#strings-low [data-do=rec]');await wait(120);assert(await row(p)<=0,'the pictures are wider than the screen');await shot(p,name+'name');await p.tap('#strings-low [data-do=name]');await wait(150);
      const k=await p.evaluate(()=>G().now.notes);await p.tap('#strings-low [data-do=play]');await wait(1300);assert(await p.evaluate(k=>G().now.notes>=k+4,k),'it does not play');await shot(p,name+'own');
      step=width+' away with it';await p.tap('#strings-top [data-do=off]');await until(p,()=>!G().on.dog&&document.getElementById('strings').hidden,null,'she stays up there');await wait(300);
      assert(await p.evaluate(()=>liliTest.state.p.y<.03&&!liliTest.state.fun&&!document.getElementById('hud').classList.contains('strings-on')&&liliTest.world.model('dog').root.visible!==false));
      const from=await p.evaluate(()=>liliTest.state.p.x);await put(p,.6,-2.7,-Math.PI/2);await p.keyboard.down('w');await wait(700);await p.keyboard.up('w');assert(await p.evaluate(()=>liliTest.state.p.x)<.3,'she cannot walk '+from);
      step=width+' the menu in the middle';await put(p,.6,-2.7);await sit(p);await wait(500);await p.tap('#pause');await p.tap('#home');await wait(300);assert(await p.evaluate(()=>document.getElementById('strings').hidden&&!liliTest.state.fun&&!document.getElementById('hud').classList.contains('strings-on')));
      await p.context().close();console.log(width+'x'+height+' OK')
    }
    if(part!=='alone'){
      const home=Array.from({length:32},()=>'0123456789abcdef'[Math.floor(Math.random()*16)]).join('');
      const guest=async(who,seat,w,h)=>{const p=await page(w,h,base+'#yard='+home);await p.fill('#lobby-name',who);await p.tap('#lobby-ask .lobby-yellow');await p.waitForFunction(i=>document.querySelectorAll('.lobby-seat')[i].dataset.state==='free',seat);await p.locator('#lobby-seats .lobby-seat').nth(seat).tap();
        await p.waitForFunction(()=>document.getElementById('hud').classList.contains('yard')&&!liliTest.outing.busy()&&liliTest.outing.party());await p.tap('#pause');await p.tap('#yard-leave');await p.waitForFunction(()=>liliTest.chase.visiting()&&!liliTest.outing.busy());return p};
      step='the girl comes home';const g=await guest('Соня',2,1024,768);await until(g,()=>!!G(),null,'no games');await wait(1500);await put(g,.6,-2.9);await sit(g);await wait(1100);await shot(g,'girl-free');assert.deepEqual(await fits(g),[]);
      step='a chord';await g.tap('#strings-low [data-v="0"]');await wait(330);assert(await g.evaluate(()=>G().now.notes)>=5);await shot(g,'girl-chord');
      step='Lili listens';await until(g,()=>G().on.dog&&G().on.dog.k>=1,null,'Lili does not come',16000);await wait(600);await shot(g,'girl-lili');
      step='a second player';const d=await guest('Папа',1,390,844);await until(d,()=>G()&&G().on.girl,null,'he does not know that she plays');await wait(900);await put(d,.5,-2.9);await sit(d,'strings-join');await wait(900);
      await g.tap('#strings-top [data-v=tune]');await g.tap('#strings-low [data-v=joy]');await wait(400);await shot(g,'girl-tune');for(let i=0;i<6;i++){await lit(g);await wait(260)}await until(d,()=>G().on.girl.tune===3&&G().now.notes>5,null,'he does not hear her');
      assert(await lit(d),'no light for the bass');await wait(500);await shot(d,'two-bass');await shot(g,'two-girl');await until(g,()=>G().on.cat&&G().on.cat.hit<3,null,'she does not hear him');assert.deepEqual(await fits(d),[]);
      step='she puts it away';await g.tap('#strings-top [data-do=off]');await until(d,()=>!G().on.girl&&G().lead()==='cat'&&G().board().role===0,null,'he does not take it over');await wait(600);await shot(d,'two-over');await d.tap('#strings-top [data-do=off]');await until(d,()=>!G().on.cat&&document.getElementById('strings').hidden,null,'he is left behind');await wait(400);assert(await d.evaluate(()=>liliTest.state.p.y<.03));await until(g,()=>!G().on.dog&&!G().on.cat,null,'somebody is left');
      await shot(g,'after');console.log('two OK')
    }
    assert.deepEqual(errors,[]);console.log('PASS · the guitar with real fingers, '+(kind===webkit?'WebKit':'Chromium'))
  }catch(e){console.error('FAIL at «'+step+'»',e.stack||e,'\n'+errors.slice(0,4).join('\n'));if(shots)for(let i=0;i<pages.length;i++)await shot(pages[i],'fail'+i).catch(()=>{});process.exitCode=1}
  finally{await Promise.race([browser.close(),wait(4000)]);process.exit()}
})();
