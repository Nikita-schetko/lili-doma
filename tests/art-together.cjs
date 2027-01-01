// Two independent touch screens. Use only the loopback debug build.
// BASE=http://127.0.0.1:4175/ ENGINE=webkit SHOTS=/folder node tests/art-together.cjs
const {chromium,webkit}=require('./browser.cjs'),assert=require('node:assert/strict');
const base=process.env.BASE||'http://127.0.0.1:4175/',shots=process.env.SHOTS;
const engine=process.env.ENGINE==='chromium'?chromium:webkit;
const home=require('node:crypto').randomBytes(16).toString('hex'),wait=ms=>new Promise(r=>setTimeout(r,ms));
assert(['127.0.0.1','localhost'].includes(new URL(base).hostname),'Use a local debug server');
const safe=s=>String(s).split(home).join('…');

(async()=>{
  const browser=await engine.launch(engine===chromium?{args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']}:{}),errors=[];
  let step='enter a fresh room';
  const shot=(p,key)=>shots&&p.screenshot({path:shots+'/art-'+key+'.png'});
  async function guest(name,seat,width,height){
    const p=await browser.newPage({viewport:{width,height},isMobile:true,hasTouch:true,
      userAgent:seat===0?'Mozilla/5.0 (iPad; CPU OS 17 like Mac OS X) Mobile Safari':'Mozilla/5.0 (Linux; Android 14) Chrome'});
    p.setDefaultTimeout(30000);
    p.on('pageerror',e=>errors.push(e.message));
    p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
    await p.goto(base+'#yard='+home);
    await p.waitForFunction(()=>window.liliTest&&document.getElementById('loading').hidden);
    await p.fill('#lobby-name',name);await p.tap('#lobby-ask .lobby-yellow');
    await p.waitForFunction(i=>document.querySelectorAll('.lobby-seat')[i].dataset.state==='free',seat);
    await p.locator('#lobby-seats .lobby-seat').nth(seat).tap();
    await p.waitForFunction(()=>liliTest.outing.party()&&!liliTest.outing.busy()&&document.querySelector('#hud.yard')&&!document.querySelector('#yard-fade.on'));
    return p
  }
  async function enter(p,x,z){
    await p.tap('#pause');await p.tap('#yard-leave');
    await p.waitForFunction(()=>liliTest.chase.visiting()&&!liliTest.outing.busy()&&!document.querySelector('#yard-fade.on')&&liliTest.games.rules);
    await p.evaluate(([x,z])=>{
      const s=liliTest.state;Object.assign(s.p,{x,z,y:.018});s.floor=.018;s.heading=-Math.PI/2;s.yaw=Math.PI-s.heading;s.resetCamera=true;liliTest.location();
      window.desk=()=>liliTest.games.rules.find('lessons')
    },[x,z])
  }
  async function card(p,name){
    await p.tap('#play-open');
    const b=p.locator('#play-cards button',{hasText:name});await b.waitFor();await b.scrollIntoViewIfNeeded();await b.tap()
  }
  async function stroke(p,points){
    const r=await p.locator('#art-pad').boundingBox();
    const move=([x,y])=>p.mouse.move(r.x+r.width*x/960,r.y+r.height*y/720);
    await move(points[0]);await p.mouse.down();
    for(const point of points.slice(1))await move(point);
    await p.mouse.up()
  }
  const arch=r=>Array.from({length:19},(_,i)=>{
    const angle=Math.PI*i/18;
    return [480-r*Math.cos(angle),425-r*Math.sin(angle)]
  });
  const thick=async p=>{await p.tap('#art-width');await p.tap('#art-width')};
  async function tapInk(p,x,y){
    const r=await p.locator('#art-pad').boundingBox();
    await p.touchscreen.tap(r.x+r.width*x/960,r.y+r.height*y/720)
  }
  async function free(p,selector){
    await p.waitForSelector(selector);
    assert(await p.locator(selector).evaluate(el=>{
      const r=el.getBoundingClientRect(),top=document.elementFromPoint(r.left+r.width*.5,r.top+r.height*.5);
      return el.contains(top)&&r.width>=40&&r.height>=40&&r.left>=0&&r.top>=0&&r.bottom<=innerHeight+1&&r.right<=innerWidth+1
    }),selector+' is not reachable')
  }
  const lines=p=>p.evaluate(()=>desk().art.show());
  const until=(p,n)=>p.waitForFunction(n=>desk().art.show().length===n,n);
  const same=(p,expected)=>p.waitForFunction(data=>JSON.stringify(desk().art.show())===data,JSON.stringify(expected));
  // A stroke arrives in packets. The final packet may still be on its way after both pencils lifted.
  async function settled(a,b,n){
    await Promise.all([until(a,n),until(b,n)]);
    let pair;
    for(let i=0;i<80;i++){
      pair=await Promise.all([lines(a),lines(b)]);
      if(JSON.stringify(pair[0])===JSON.stringify(pair[1]))return pair[0];
      await wait(100)
    }
    assert.deepEqual(pair[0],pair[1],'both artists should see the same strokes')
  }
  const hidden=p=>p.waitForSelector('#art-studio',{state:'hidden'});
  const hasPin=p=>p.evaluate(()=>desk().exhibit.e.pins.fridge||'');
  try{
    const [a,b]=await Promise.all([guest('Соня',2,1024,768),guest('Папа',0,390,844)]);
    step='sit at the desk and draw before anyone is watching';
    await enter(a,7.78,-4.05);await card(a,'Рисовать за столом');
    await free(a,'#art-pad');
    assert.equal(await a.locator('#art-stylus').count(),0,'no iPad tip on Android');
    // Join a large in-progress page. A full replay at normal live-ink
    // speed would take minutes, and must not flood the relay afterwards.
    const start=await lines(a);
    await thick(a);await stroke(a,arch(278));
    await until(a,start.length+1);const first=await lines(a);
    assert(first[first.length-1].length>=10,'one continuous line is expected');
    step='a visitor looks at the drawing and receives the earlier stroke';
    await a.evaluate(()=>{
      const line=[0,1,5,8];for(let i=0;i<19000;i++)line.push(50+i%810,20+(i%630),50);
      desk().art.replace([line])
    });
    await enter(b,7.80,-3.52);await b.waitForFunction(()=>desk().now.who==='girl');
    assert(!await b.isVisible('#art-pad'));
    const act=b.locator('#yard-act',{hasText:'Заглянуть'});await act.waitFor();await wait(500);await act.tap();
    await b.waitForSelector('#art-pad');await free(b,'#art-heart');
    assert.equal(await b.locator('#art-stylus').count(),0,'no pen invitation for an iPad spectator');
    const started=Date.now();
    await b.waitForFunction(()=>desk().art.show()[0]?.length===57004,null,{timeout:12000});
    console.log('Late entry to 19000 points in '+(Date.now()-started)+' ms');
    await a.evaluate(first=>desk().art.replace(first),first);
    await same(b,first);
    assert(!await b.evaluate(()=>desk().art.allowed()),'watching should not grant permission to draw');
    await free(a,'#art-invite-dog');
    assert(await a.evaluate(()=>!!desk().art.a.visitors.dog));
    const mask=await a.evaluate(()=>desk().art.a.mask);
    step='no ink until the invitation';
    await tapInk(b,470,303);await b.tap('#art-heart');await wait(600);
    for(const p of [a,b])assert.deepEqual(await lines(p),first);
    await shot(b,'look');
    step='both artists draw on the same sheet';
    await a.tap('#art-invite-dog');await b.waitForFunction(()=>desk().art.allowed());
    assert.notEqual(await a.evaluate(()=>desk().art.a.mask),mask);
    await Promise.all([a.tap('#art-wax-2'),b.tap('#art-wax-0')]);
    await Promise.all([stroke(a,arch(240)),stroke(b,[[419,522],[440,541],[468,551],[500,548],[531,517]])]);
    const together=await settled(a,b,first.length+2);
    const added=together.slice(first.length);assert.equal(new Set(added.map(line=>line[0])).size,2,'both artists contributed');
    step='undo belongs to each artist';
    const host=first[first.length-1][0];await free(b,'#art-undo');await b.tap('#art-undo');
    const kept=first.concat(added.filter(l=>l[0]===host));
    await Promise.all([same(a,kept),same(b,kept)]);
    step='draw a rainbow with both pencils';
    await thick(b);
    for(const [left,right,r] of [[3,4,202],[5,6,126]]){
      await Promise.all([a.tap('#art-wax-'+left),b.tap('#art-wax-'+right)]);
      await Promise.all([stroke(a,arch(r)),stroke(b,arch(r-38))])
    }
    await b.tap('#art-wax-0');await tapInk(b,425,447);await tapInk(b,535,447);
    await stroke(b,[[454,489],[465,500],[480,505],[495,500],[507,489]]);
    await a.tap('#art-wax-3');await a.tap('#art-tool-2');
    await tapInk(a,127,206);await tapInk(a,833,206);
    const complete=await settled(a,b,kept.length+9);
    await shot(a,'together');await shot(b,'help');
    step='permission can be taken back without losing any ink';
    await a.tap('#art-invite-dog');await b.waitForFunction(()=>!desk().art.allowed());
    await tapInk(b,500,500);await wait(550);assert.deepEqual(await lines(a),complete);assert.deepEqual(await lines(b),complete);
    step='the visitor leaves without disturbing the owner';
    await b.tap('#art-close');await hidden(b);await wait(500);assert(await a.isVisible('#art-pad'));
    assert.deepEqual(await lines(a),complete);
    step='turn the saved work into a magnet on both screens';
    const old=await hasPin(a);
    await free(a,'#art-save');await a.tap('#art-save');await free(a,'#art-place');await shot(a,'album');
    step='use the saved drawing as a puppet, back to the gallery, then to the fridge';
    await a.tap('#art-animate');await a.tap('[data-magic="puppet"]');await free(a,'[data-magic="jump"]');await shot(a,'puppet');
    await a.tap('[data-magic="jump"]');await wait(450);await a.tap('[data-magic="close"]');
    await a.tap('#art-place');await free(a,'#art-slot-fridge');await a.tap('#art-slot-fridge');await hidden(a);
    await a.waitForFunction(old=>desk().exhibit.e.pins.fridge&&desk().exhibit.e.pins.fridge!==old,old);
    const id=await hasPin(a);await b.waitForFunction(id=>desk().exhibit.e.pins.fridge===id,id);
    assert.deepEqual(await hasPin(b),id);
    await wait(750);await shot(a,'fridge');
    assert.deepEqual(errors,[]);
    console.log('PASS · two artists, late viewer, invitation, simultaneous strokes, independent undo, leaving, album and magnet')
  }catch(e){
    console.error('FAIL at '+step,safe(e.stack||e),safe(errors.slice(0,3).join('\n')));process.exitCode=1
  }finally{await browser.close()}
})().catch(e=>{console.error(safe(e));process.exitCode=1});
