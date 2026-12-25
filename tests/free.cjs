const {webkit}=require('./browser.cjs'),assert=require('assert');
const {alone,openAlone}=require('./menu.cjs');
(async()=>{
  const b=await webkit.launch();
  try{
    const p=await b.newPage({viewport:{width:1024,height:768},isMobile:true,hasTouch:true});
    const issues=[];
    p.setDefaultTimeout(9000);
    p.on('pageerror',err=>issues.push(err.message));p.on('console',m=>{if(m.type()==='error')issues.push(m.text())});
    if(process.env.LEGACY)await p.addInitScript(()=>{
      const original=HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext=function(name,...args){return name==='webgl2'?null:original.call(this,name,...args)}
    });
    await p.goto('http://127.0.0.1:4175/');
    await p.evaluate(()=>document.fonts.ready);
    const shot=async n=>p.screenshot({path:'preview/'+n+'.jpg',quality:93});
    console.log('Boot',await p.evaluate(()=>[Math.round(performance.now()),document.body.innerText,window.liliTest?.world.renderer.capabilities.isWebGL2]));
    for(const [width,height] of [[1024,768],[1366,768],[768,1024],[390,844],[900,820]]){
      await p.setViewportSize({width,height});await p.waitForTimeout(260);await shot('cover'+width);
      const bounds=await p.locator('#duo').boundingBox();assert(bounds&&bounds.y+bounds.height<height&&bounds.x>=0&&bounds.x+bounds.width<=width);
      await openAlone(p);const card=await p.locator('#free').boundingBox();assert(card&&card.y+card.height<height);await p.tap('#lobby-close');
    }
    await p.setViewportSize({width:1024,height:768});await alone(p,'free');await p.waitForTimeout(250);
    await p.tap('#throw');await p.waitForTimeout(190);await shot('fetch');
    await p.waitForTimeout(1400);
    const get=()=>p.evaluate(()=>window.liliTest&&[liliTest.ball.position(),liliTest.position(),liliTest.status()]);
    console.log(await get());
    if(await p.locator('#caught').innerText()==='0')await p.tap('#woof');
    await p.waitForFunction(()=>document.querySelector('#caught').textContent!=='0');
    console.log('Caught!',await get());
    await p.tap('#pause');await p.tap('#home');await alone(p,'start');
    await p.tap('#jump'); await p.keyboard.down('w');await p.waitForTimeout(720);await p.keyboard.up('w');
    console.log('Sofa',await get());
    await p.tap('#atlas');await p.locator('[data-room="kitchen"]').tap();
    await p.waitForFunction(()=>document.querySelector('#room').textContent==='Кухня');
    assert.deepEqual(issues,[]);
    console.log('Free run, jump, exit and cross-room routing OK')
  }finally{await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1})
