// The desk from the real menu. Synthetic pen pressure tests only the input path,
// not device latency or palm rejection on an actual iPad.
const {webkit,chromium}=require('./browser.cjs'),{alone}=require('./menu.cjs'),assert=require('node:assert/strict');
const engine=process.env.ENGINE==='chromium'?chromium:webkit,base=process.env.BASE||'http://127.0.0.1:4175/',shots=process.env.SHOTS;
assert(['127.0.0.1','localhost'].includes(new URL(base).hostname),'Use a local debug server');
const wait=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
  const browser=await engine.launch(engine===chromium?{args:['--use-angle=metal','--ignore-gpu-blocklist']}:{}),errors=[];
  const p=await browser.newPage({viewport:{width:1024,height:768},isMobile:true,hasTouch:true,acceptDownloads:true,
    userAgent:"Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15) AppleWebKit/605.1.15 Version/18.2 Safari/605.1.15"});
  await p.addInitScript(()=>Object.defineProperty(navigator,'maxTouchPoints',{get:()=>5}));
  const shot=async name=>{if(shots)await p.screenshot({path:shots+'/'+name+'.jpg',type:'jpeg',quality:90})};
  p.setDefaultTimeout(28000);p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
  let step='open';
  try{
    const enter=async()=>{
      await p.goto(base);await alone(p,'free');await p.tap('#play-open');
      const card=p.locator('#play-cards button',{hasText:'Рисовать за столом'});await card.scrollIntoViewIfNeeded();await card.tap();
      await p.waitForSelector('#art-pad');await wait(500)
    };
    const strokes=()=>p.evaluate(()=>liliTest.games.rules.find('lessons').art.show());
    const fit=async(width,height,group=false)=>{
      await p.setViewportSize({width,height});await wait(420);await shot((group?'friends-':'studio-')+width);
      const off=await p.evaluate(()=>Array.from(document.querySelectorAll('#art-studio button,#art-pad')).filter(el=>{
        const r=el.getBoundingClientRect();
        return r.width&&(r.width<43||r.height<43||r.x<0||r.y<0||r.right>innerWidth+1||r.bottom>innerHeight+1||!el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))
      }).map(el=>el.id));
      assert.deepEqual(off,[],width+' × '+height+' inaccessible controls: '+off)
    };
    await enter();step='iPad hint';await p.waitForSelector('#art-stylus');await wait(1400);await shot('first-pen');
    assert.equal(await p.getAttribute('#art-hand','aria-pressed'),'false');
    step='draw with finger';await p.tap('#art-pad');assert.equal(await p.locator('#art-stylus').count(),0);assert.equal((await strokes()).length,1);await p.tap('#art-undo');assert.deepEqual(await strokes(),[]);
    step='pen and palm';await p.evaluate(()=>{
      const canvas=document.getElementById('art-pad'),b=canvas.getBoundingClientRect();
      // Playwright cannot inject a physical pen. Use a synthetic pointer for brush
      // calibration and a real touchscreen tap for the ignored finger below.
      const old=canvas.setPointerCapture;canvas.setPointerCapture=()=>{};
      const hit=(type,x,y,f)=>canvas.dispatchEvent(new PointerEvent('pointer'+type,{pointerType:'pen',pointerId:80,bubbles:true,cancelable:true,clientX:b.left+x*b.width,clientY:b.top+y*b.height,pressure:f}));
      hit('down',.26,.6,.18);for(let j=1;j<=20;j++)hit('move',.5-.24*Math.cos(j*Math.PI/20),.6-.32*Math.sin(j*Math.PI/20),.15+.8*j/20);
      hit('up',.74,.61,.9);canvas.setPointerCapture=old
    });
    const [arc]=await strokes();assert(arc.length>30&&arc[6]<arc[arc.length-1]);
    await p.tap('#art-pad');assert.equal((await strokes()).length,1);await p.tap('#art-hand');
    const line=async arr=>{const r=await p.locator('#art-pad').boundingBox();let j=0;
      for(const [x,y] of arr){await p.mouse.move(r.x+x*r.width,r.y+y*r.height);if(!j++)await p.mouse.down()}
      await p.mouse.up()
    };
    const arcOf=d=>Array.from({length:19},(_,i)=>[.5-d*Math.cos(i*Math.PI/18),.6-d*4/3*Math.sin(i*Math.PI/18)]);
    await p.tap('#art-width');
    for(const [n,d] of [[3,.21],[5,.18],[6,.15],[8,.12]]){await p.tap('#art-wax-'+n);await line(arcOf(d))}
    await p.tap('#art-tool-2');await p.tap('#art-wax-3');await line([[.2,.3],[.82,.45]]);await line([[.42,.75],[.65,.75]]);
    await p.tap('#art-tool-4');await p.tap('#art-wax-1');await line([[.5,.65],[.43,.57],[.47,.54],[.5,.57],[.54,.54],[.57,.57],[.5,.65]]);
    await p.tap('#art-tool-0');await wait(2250);
    step='fit';for(const size of [[1024,768],[390,844],[667,375],[320,568],[568,320],[1024,768]])await fit(...size);
    step='save and replay';const original=await strokes();await p.tap('#art-save');await p.waitForSelector('#art-place');await wait(900);await shot('gallery');
    await p.tap('#art-animate');await p.waitForSelector('#art-magic[data-mode=secret]');await p.tap('[data-magic=puppet]');await wait(650);await shot('puppet');
    step='projection';await p.tap('[data-magic=book]');await p.tap('[data-magic=project]');await p.waitForSelector('#art-magic.projecting');
    await wait(1400);assert(await p.evaluate(()=>!!liliTest.games.rules.w.picture()));await shot('movie');
    await p.tap('[data-magic=return]');await p.waitForSelector('#art-magic:not(.projecting)');
    assert(await p.evaluate(()=>!liliTest.games.rules.w.picture()));await p.tap('[data-magic=close]');await p.waitForSelector('#art-place');
    step='download';const downloaded=p.waitForEvent('download');await p.tap('#art-download');
    const file=await downloaded;assert(file.suggestedFilename().endsWith('.png'));assert.equal(await file.failure(),null);await file.delete();
    step='hang';await p.tap('#art-place');await shot('place');await p.tap('#art-slot-frame');
    await p.waitForFunction(()=>!!liliTest.games.rules?.find('lessons')?.exhibit.e.pins.frame);await wait(1400);await shot('hung');
    step='reload';await p.reload();await p.waitForFunction(()=>window.liliTest&&document.getElementById('loading').hidden);
    await alone(p,'free');await p.waitForFunction(()=>!!liliTest.games.rules?.find('lessons')?.exhibit.e.pins.frame);await p.tap('#play-open');
    await p.locator('#play-cards button',{hasText:'Рисовать за столом'}).tap();await p.waitForSelector('#art-pad');
    assert.deepEqual(await strokes(),original);
    await p.tap('#art-new');assert.deepEqual(await strokes(),[]);assert.equal(await p.locator('#art-stylus').count(),0);
    await p.tap('#art-archive');await p.tap('#art-edit');assert.deepEqual(await strokes(),original);
    // Test the most crowded toolbar on a small screen, without four GPU contexts.
    step='three visitors';await p.evaluate(()=>{
      const w=liliTest.games.rules.find('lessons').art;
      const crew=['girl','dog','cat','red'].filter((h,i)=>i!==w.me());
      w.tick=()=>{};for(const h of crew)w.a.visitors[h]=Infinity;
      w.replace([...w.show(),[(w.me()+1)%4,0,3,8,55,55,50]]);
    });
    await p.waitForSelector('#art-layers');assert.equal(await p.locator('#art-crew button').count(),3);
    for(const size of [[1024,768],[390,844],[667,375],[320,568],[568,320],[820,1180]])await fit(...size,true);
    await p.tap('#art-close');await p.waitForSelector('#art-studio',{state:'hidden'});
    assert.deepEqual(errors,[]);console.log('PASS · studio, pen pressure, palm, sizes, archive, download, theatre, projector, frame, reload and continued drawing')
  }catch(e){await shot('error');console.error(step,String(e.stack||e).slice(0,610),errors.slice(0,3));process.exitCode=1}
  finally{await browser.close()}
})()
