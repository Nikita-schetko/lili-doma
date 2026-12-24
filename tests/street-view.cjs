// The street behind the windows in the real page: it comes after the start, is one draw call,
// shows the Kadjar where it is parked, goes with the season of the yard, has the friends
// on the lawn who are out, and the flat does without it while the pictures do not come: they are
// asked for again. Debug build.
//   BASE=http://127.0.0.1:4175/ LEGACY=1 ENGINE=webkit SHOTS=/folder node tests/street-view.cjs
const {chromium,webkit}=require('./browser.cjs'),assert=require('node:assert/strict');
const base=process.env.BASE||'http://127.0.0.1:4175/',shots=process.env.SHOTS,kind=process.env.ENGINE==='webkit'?webkit:chromium;
(async()=>{
  const browser=await kind.launch(kind===chromium?{args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']}:{}),errors=[];
  async function open(query,route){
    const p=await browser.newPage({viewport:{width:1024,height:768}});p.setDefaultTimeout(25000);p.on('pageerror',e=>errors.push(e.stack||e.message));
    p.on('console',m=>{if(m.type()==='error'&&!(route&&/ERR_FAILED|Failed to load/.test(m.text())))errors.push(m.text())});
    if(process.env.LEGACY)await p.addInitScript(()=>{
      const get=HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext=function(kind,...rest){return kind==='webgl2'?null:get.call(this,kind,...rest)}
    });
    if(route)await p.route(/street-\w+\.jpg/,r=>r.abort());
    await p.goto(base+query);await p.waitForFunction(()=>window.liliTest&&document.getElementById('loading').hidden);return p
  }
  const ready=p=>p.waitForFunction(()=>liliTest.world.street.ready());
  const stand=(p,...place)=>p.evaluate(([x,z,yaw,tilt=0])=>{const s=liliTest.state;s.p.x=x;s.p.z=z;s.yaw=yaw;s.heading=Math.PI-yaw;s.tilt=tilt;s.resetCamera=true;liliTest.location();for(let i=0;i<10;i++)liliTest.tick(.01,0,0);return new Promise(r=>setTimeout(r,500))},place);
  // Colour on the screen where a place of the yard must be seen. Nothing of the flat is in the way.
  const look=(p,x,y,z)=>p.evaluate(([x,y,z])=>{
    const w=liliTest.world,m=w.street.mesh,q=w.camera.position.clone().set(x,y,z).applyMatrix4(m.material.uniforms.uYard.value).project(w.camera),was=[];
    for(const o of w.scene.children)if(o!==m){was.push([o,o.visible]);o.visible=false}
    w.renderer.render(w.scene,w.camera);const gl=w.renderer.getContext(),out=new Uint8Array(4);
    gl.readPixels(Math.round((q.x+1)/2*gl.drawingBufferWidth),Math.round((q.y+1)/2*gl.drawingBufferHeight),1,1,gl.RGBA,gl.UNSIGNED_BYTE,out);
    for(const [o,v] of was)o.visible=v;return {at:[q.x,q.y],rgb:[...out].slice(0,3)}
  },[x,y,z]);
  try{
    let p=await open('?room=kitchen&season=summer');
    const start=await p.evaluate(()=>({ready:liliTest.world.street.ready(),calls:0}));assert.equal(start.ready,false,'the game does not wait for the pictures');
    await ready(p);assert.equal(await p.evaluate(()=>liliTest.world.street.season()),'summer');
    const cost=await p.evaluate(()=>{const w=liliTest.world,i=w.renderer.info.render,m=w.street.mesh,n=()=>{w.renderer.render(w.scene,w.camera);return i.calls},a=n();m.visible=false;const b=n();m.visible=true;return {more:a-b,sheets:[m.material.uniforms.uColor.value,m.material.uniforms.uVeil.value].length,gl2:w.renderer.capabilities.isWebGL2}});
    assert.equal(cost.more,1,'one draw call for the whole street');assert.equal(cost.gl2,!process.env.LEGACY);
    // From the balcony: the white roof of the Kadjar, and clean asphalt on the free place next to it.
    await stand(p,3.4,-6.1,-.2,.2);if(shots)await p.screenshot({path:shots+'/street-balcony.jpg',type:'jpeg',quality:86});
    const roof=await look(p,-29.5,1.55,-11);
    assert(Math.abs(roof.at[0])<1&&Math.abs(roof.at[1])<1,'the Kadjar is on the screen '+roof.at);
    assert(Math.min(...roof.rgb)>205&&Math.max(...roof.rgb)-Math.min(...roof.rgb)<22,'the Kadjar is white: '+roof.rgb);
    const free=await look(p,-29.5,0,-8.4);assert(Math.max(...free.rgb)<215&&Math.max(...free.rgb)-Math.min(...free.rgb)<34,'asphalt: '+free.rgb);
    // Further to the left the guests' car, blue: whoever moves it takes the pictures anew.
    await stand(p,3.4,-6.1,-1,.2);const guests=await look(p,-28.7,.7,25.4);assert(guests.rgb[2]>guests.rgb[0]+18,'the guests are not there: '+guests.rgb+' at '+guests.at);
    // Lawn in the living room, with the house wall not in the way.
    await stand(p,-.4,-3.2,0);const lawn=await look(p,-43.2,0,-15.6);assert(lawn.rgb[1]>lawn.rgb[0]&&lawn.rgb[1]>lawn.rgb[2]+20,'lawn: '+lawn.rgb);
    await p.close();

    // The pictures do not come: sky, and nobody notices.
    p=await open('?room=playroom&season=winter',true);await stand(p,8.3,-4.1,0);await p.waitForTimeout(1200);
    assert.equal(await p.evaluate(()=>liliTest.world.street.ready()),false);assert.equal(await p.evaluate(()=>liliTest.state.mode!=='menu'),true);
    if(shots)await p.screenshot({path:shots+'/street-none.jpg',type:'jpeg',quality:86});
    const sky=await look(p,-180,-30,-14);assert(Math.min(...sky.rgb)>150,'sky: '+sky.rgb+' at '+sky.at);
    // The line is back, and after a while so is the street.
    await p.unroute(/street-\w+\.jpg/);await ready(p);
    await p.close();

    // Snow is ordered in the yard, and it lies behind the windows when one comes home.
    p=await open('?yard=1&season=summer');
    const settled=()=>p.waitForFunction(()=>!liliTest.outing.busy()&&!document.getElementById('yard-fade').classList.contains('on'));
    await p.waitForFunction(()=>liliTest.outing.active());await settled();
    // The picture of the new season comes while one is still out: no empty windows at home.
    const snow=p.waitForResponse(/street-winter\.jpg/);
    await p.evaluate(()=>liliTest.outing.pickSeason('winter',true));await p.waitForFunction(()=>liliTest.outing.season()==='winter');await settled();
    await snow;await p.waitForTimeout(400);
    // Counted from the first frame of the flat.
    await p.evaluate(()=>{const w=liliTest.world.street;window.first=null;w.mesh.onBeforeRender=()=>{if(window.first===null)window.first=[w.season(),w.ready()].join()}});
    await p.evaluate(()=>liliTest.outing.click('yard-leave'));await p.waitForFunction(()=>!liliTest.outing.active()&&!liliTest.outing.busy());
    assert.equal(await p.evaluate(()=>window.first),'winter,true');
    await p.close();
    // Two in one yard: she goes home, he stays out, and she sees him on the lawn. He waves back.
    const home=Array.from({length:32},()=>'0123456789abcdef'[Math.floor(Math.random()*16)]).join('');
    const join=async(name,seat)=>{
      const q=await browser.newPage({viewport:{width:1024,height:768}});q.setDefaultTimeout(25000);q.on('pageerror',e=>errors.push(name+': '+(e.stack||e.message)));
      await q.goto(base+'#yard='+home);await q.waitForFunction(()=>window.liliTest&&document.getElementById('loading').hidden);
      await q.fill('#lobby-name',name);await q.click('#lobby-ask .lobby-yellow');await q.waitForFunction(i=>document.querySelectorAll('.lobby-seat')[i].dataset.state==='free',seat);
      await q.locator('#lobby-seats .lobby-seat').nth(seat).click();
      await q.waitForFunction(()=>document.getElementById('hud').classList.contains('yard')&&!document.getElementById('yard-fade').classList.contains('on')&&!liliTest.outing.busy()&&liliTest.outing.party());return q
    };
    p=await join('Соня',2);const papa=await join('Папа',0),out=()=>p.evaluate(()=>liliTest.world.street.life.list.slice(1,4).filter(q=>q.on===1).map(q=>q.cell));
    await p.click('#pause');await p.click('#yard-leave');await p.waitForFunction(()=>liliTest.chase.visiting()&&!liliTest.outing.busy());
    await stand(p,8.3,-4.1,0);await ready(p);await p.waitForFunction(()=>liliTest.world.street.life.list.slice(1,4).some(q=>q.on===1));
    assert(/^dog/.test((await out()).join()),'the friend on the lawn is '+await out());
    await p.waitForFunction(()=>liliTest.world.street.life.list[1].cell==='dog0');
    await p.evaluate(()=>{liliTest.party.house().body('girl').wave=1.1});await p.waitForFunction(()=>liliTest.world.street.life.list[1].cell==='dog1',null,{timeout:2500});
    if(shots)await p.screenshot({path:shots+'/street-friend.jpg',type:'jpeg',quality:88});
    await papa.click('#pause');await papa.click('#yard-leave');await p.waitForFunction(()=>liliTest.world.street.life.list.slice(1,4).every(q=>!q.on));
    if(shots)await p.screenshot({path:shots+'/street-friend-home.jpg',type:'jpeg',quality:88});
    assert.deepEqual(errors,[]);console.log('PASS the street behind the windows'+(process.env.LEGACY?', WebGL 1':'')+(kind===webkit?', WebKit':''))
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
