// The album in a real flat. BASE=http://127.0.0.1:4194/ SHOTS=preview/paint PART=alone|two ENGINE=webkit node tests/home-paint.cjs
const {chromium,webkit}=require('./browser.cjs'),assert=require('node:assert/strict');
const base=process.env.BASE||'http://127.0.0.1:4175/',shots=process.env.SHOTS,kind=process.env.ENGINE==='webkit'?webkit:chromium;
const home=require('node:crypto').randomBytes(16).toString('hex'),wait=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
  const browser=await kind.launch(kind===chromium?{args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']}:{}),errors=[],pages=[];
  let step='load';
  const shot=async(p,name)=>{if(shots)await p.screenshot({path:shots+'/paint-'+name+'.png'})};
  async function open(width,height,name,seat){
    const p=await browser.newPage({viewport:{width,height},isMobile:true,hasTouch:true});pages.push(p);
    p.setDefaultTimeout(25000);p.on('pageerror',e=>{errors.push(e.stack);console.error(e.message)});p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
    if(process.env.LEGACY)await p.addInitScript(()=>{Object.defineProperty(navigator,'hardwareConcurrency',{get:()=>2});const get=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(name,...args){return name==='webgl2'?null:get.call(this,name,...args)}});
    await p.goto(base+(name?'#yard='+home:'?room=playroom'+(process.env.CLOSED?'&calendar=29':'')));await p.waitForFunction(()=>window.liliTest&&document.getElementById('loading').hidden);
    if(name){
      await p.fill('#lobby-name',name);await p.tap('#lobby-ask .lobby-yellow');
      await p.waitForFunction(i=>document.querySelectorAll('.lobby-seat')[i].dataset.state==='free',seat);
      await p.locator('#lobby-seats .lobby-seat').nth(seat).tap();
      await p.waitForFunction(()=>liliTest.outing.party()&&!liliTest.outing.busy()&&document.querySelector('#hud.yard')&&!document.querySelector('#yard-fade.on'));
      await p.tap('#pause');await p.tap('#yard-leave');
      await p.waitForFunction(()=>liliTest.chase.visiting()&&!liliTest.outing.busy()&&!document.querySelector('#yard-fade.on')&&liliTest.games.rules);
      await p.evaluate(()=>{const s=liliTest.state;Object.assign(s.p,{x:8.4,z:-2.7,y:.018});s.floor=.018;s.heading=-Math.PI/2;s.yaw=Math.PI-s.heading;s.resetCamera=true;liliTest.location()})
    }
    await p.waitForFunction(()=>liliTest.games.rules&&liliTest.games.rules.find('paint'));
    await p.evaluate(()=>{window.B=()=>liliTest.games.rules.find('paint').book;window.wall=()=>liliTest.world.scene.getObjectByName('CinemaWall')});
    return p
  }
  async function join(p){
    await p.tap('#play-open');await p.locator('#play-cards button',{hasText:'Дорисуй за мной'}).tap();
    await p.waitForSelector('#paint');await wait(180)
  }
  const tap=async(p,id)=>{await p.tap('#paint-'+id);await wait(85)};
  async function stroke(p,points){
    const r=await p.locator('#paint-sheet').boundingBox();assert(r);const [x,y]=points[0];
    await p.mouse.move(r.x+x*r.width/600,r.y+y*r.height/360);await p.mouse.down();
    for(const [x,y] of points.slice(1))await p.mouse.move(r.x+x*r.width/600,r.y+y*r.height/360);
    await p.mouse.up()
  }
  const dot=async(p,x,y)=>{const r=await p.locator('#paint-sheet').boundingBox();await p.touchscreen.tap(r.x+x*r.width/600,r.y+y*r.height/360)};
  const eye=async p=>{await tap(p,'wax-0');await tap(p,'size');await dot(p,386,152);await dot(p,333,155);await tap(p,'size');await tap(p,'size');await stroke(p,[[344,185],[360,200],[376,184]])};
  const tail=async p=>{await tap(p,'wax-5');await stroke(p,[[172,170],[100,109],[103,236],[172,170]]);await stroke(p,[[242,104],[285,41],[330,87]]);await stroke(p,[[250,230],[283,297],[343,245]])};
  async function art(p){
    await tail(p);await eye(p);await tap(p,'wax-6');await stroke(p,[[465,126],[480,116],[489,128],[480,141],[465,126]]);
    await stroke(p,[[490,81],[516,63],[532,87],[518,102],[490,81]]);
    await tap(p,'wax-2');await stroke(p,[[240,146],[221,174],[239,202]]);await stroke(p,[[277,149],[257,176],[278,199]])
  }
  async function project(p){
    await tap(p,'lamp');await p.waitForFunction(()=>B().n.wall&&wall()&&wall().visible&&wall().material.opacity>.95);
    await wait(1600);assert(await p.evaluate(()=>wall().material.map.image.getContext('2d').getImageData(10,10,1,1).data[3]===255));
    await tap(p,'jump');await wait(300)
  }
  const eq=async (p,q)=>{
    const ink=p=>p.evaluate(()=>B().n.rolls.map(r=>r.list));
    for(let i=0;i<70;i++){if(JSON.stringify(await ink(p))===JSON.stringify(await ink(q)))return;await wait(150)}
    assert.deepEqual(await ink(p),await ink(q),'different ink')
  };
  async function fit(p){
    const outside=await p.evaluate(()=>Array.from(document.querySelectorAll('#paint button')).filter(b=>{const r=b.getBoundingClientRect();return r.width&&(r.left<-.1||r.right>innerWidth+.1||r.top<0||r.top>=innerHeight-24)}).map(b=>b.id));
    assert.deepEqual(outside,[],'no button outside')
  }
  try{
    if(process.env.PART!=='two'){
      step='at the rug';const p=await open(1024,768);await join(p);await shot(p,'covers');
      if(process.env.CLOSED)assert(!await p.evaluate(()=>liliTest.games.rules.find('cinema')));
      step='doodle';await tap(p,'mode-2');await p.waitForSelector('#paint-sheet');await art(p);await fit(p);await shot(p,'fish');
      step='undo';const count=await p.evaluate(()=>B().n.rolls[B().mine].lines.length);await dot(p,120,101);await tap(p,'undo');
      assert.equal(await p.evaluate(()=>B().n.rolls[B().mine].lines.length),count);
      step='project';await project(p);await wait(1450);await shot(p,'wall');
      await tap(p,'pencil');await p.waitForSelector('#paint-sheet');
      step='portrait';await p.setViewportSize({width:390,height:844});await wait(350);await fit(p);await shot(p,'phone');
      step='creature';await tap(p,'new');await tap(p,'mode-3');await shot(p,'guide');
      for(let j=0;j<3;j++){await fit(p);await dot(p,245+j*12,100);await tap(p,'pass')}
      await p.waitForFunction(()=>B().n.fold===3);
      await p.setViewportSize({width:844,height:390});await wait(400);await fit(p);await shot(p,'landscape');
      await tap(p,'close');await wait(900);assert(await p.evaluate(()=>!B().n.open&&!liliTest.games.busy()&&!liliTest.world.cinema&&!wall().visible&&!document.querySelector('#hud.paint-on')));
      await p.context().close();console.log('one OK')
    }
    if(process.env.PART!=='alone'){
      step='two at the rug';const [a,b]=await Promise.all([open(1024,768,'Соня',2),open(390,844,'Папа',1)]);
      await a.waitForFunction(()=>liliTest.party.house().crew.view().filter(q=>q.here).length>=2);
      await join(a);await tap(a,'mode-1');await stroke(a,[[170,170],[230,98],[308,85],[411,104],[456,163],[418,225],[300,247],[218,222],[170,170]]);
      await join(b);await b.waitForFunction(()=>B().n.mode===1);await a.waitForFunction(()=>B().hands().length===2);await eq(a,b);
      step='draw together';await Promise.all([tail(a),eye(b)]);await eq(a,b);await shot(a,'together');await shot(b,'together-phone');
      await tap(b,'undo');await eq(a,b);assert.equal(await a.evaluate(()=>B().n.rolls[0].lines.length),4);
      step='still drawing on the wall';
      await tap(b,'lamp');await b.waitForFunction(()=>B().n.wall&&wall()&&wall().visible);
      await tap(a,'wax-1');await tap(a,'size');await dot(a,514,302);
      await b.waitForFunction(()=>{const c=wall().material.map.image.getContext('2d'),v=c.getImageData(411,242,1,1).data;return v[0]>210&&v[1]<125&&v[2]<145});
      await tap(b,'pencil');await eq(a,b);
      step='take turns';await tap(a,'new');await tap(a,'mode-2');await b.waitForFunction(()=>B().n.mode===2);
      await stroke(a,[[111,76],[221,192],[290,129]]);await tap(a,'pass');await b.waitForFunction(()=>B().enabled());
      await stroke(b,[[303,143],[309,153],[340,180]]);await tap(b,'pass');await a.waitForFunction(()=>B().enabled());await eq(a,b);
      step='secret';await tap(a,'new');await tap(a,'mode-3');await b.waitForSelector('#paint-seal');await shot(b,'secret');
      await tap(a,'size');await tap(a,'size');await tap(a,'wax-2');await stroke(a,[[205,359],[103,201],[132,11],[220,99],[364,99],[486,13],[494,215],[395,359]]);
      await tap(a,'wax-0');await tap(a,'size');await dot(a,248,159);await dot(a,351,159);await tap(a,'size');await tap(a,'size');
      await stroke(a,[[282,207],[300,228],[318,207]]);await tap(a,'pass');await b.waitForFunction(()=>B().enabled());await a.waitForSelector('#paint-seal');
      await shot(b,'middle');await fit(b);
      await tap(b,'wax-5');await stroke(b,[[205,0],[48,159],[111,216],[187,144],[205,359],[395,359],[426,142],[514,214],[568,163],[395,0]]);
      await stroke(b,[[200,28],[310,162],[401,31]]);await tap(b,'size');await dot(b,299,165);await dot(b,299,220);await tap(b,'pass');await a.waitForFunction(()=>B().enabled());
      await tap(a,'wax-7');await stroke(a,[[205,0],[200,150],[58,197],[64,254],[269,251],[269,10]]);await stroke(a,[[395,0],[410,143],[528,191],[522,252],[333,253],[332,11]]);
      await tap(a,'pass');await b.waitForFunction(()=>B().n.fold===3);await eq(a,b);await wait(750);
      await tap(a,'wax-1');await tap(a,'size');await dot(a,201,71);await dot(a,388,71);await eq(a,b);
      await shot(a,'beast');await shot(b,'beast-phone');
      step='two in the light';await Promise.all([project(a),project(b)]);await wait(1450);await shot(a,'beast-wall');await shot(b,'beast-wall-phone');
      await tap(a,'close');await b.waitForFunction(()=>B().hands().length===1);assert(await b.evaluate(()=>B().n.wall&&wall().visible));await tap(b,'close');await wait(1000);assert(!await b.evaluate(()=>wall().visible));console.log('two OK')
    }
    assert.deepEqual(errors,[]);console.log('PASS · draw, pass, unfold and project · '+(kind===webkit?'WebKit':'Chromium'))
  }catch(e){console.error(step,e.stack||e,errors.slice(0,4));for(const [i,p] of pages.entries())await shot(p,'fail-'+i).catch(()=>{});process.exitCode=1}
  finally{await Promise.race([browser.close(),wait(3500)]);process.exit()}
})();
