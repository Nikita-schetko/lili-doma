const {chromium,webkit}=require('./browser.cjs');
const {alone}=require('./menu.cjs');
const kind=process.argv[2]||'chrome';
(async()=>{
const b=await (kind==='webkit'?webkit:chromium).launch(kind==='webkit'?{}:{args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
try {
 const p=await b.newPage({viewport:{width:1024,height:768},deviceScaleFactor:1,isMobile:true,hasTouch:true});
 p.on('pageerror',e=>console.log(e));p.on('console',e=>console.log(e.type(),e.text().slice(0,480)));
 p.setDefaultTimeout(60000);
 const shot=async(name,ms=240)=>{await p.waitForTimeout(ms);await p.screenshot({path:'preview/'+kind+'-'+name+'.jpg',quality:90});console.log('shot',name)}
 await p.goto('http://127.0.0.1:4175/');await p.evaluate(()=>document.fonts.ready);
 console.log(await p.locator('body').innerText(),await p.evaluate(()=>window.liliTest&&liliTest.world.renderer.info.render));
 await shot('title');await alone(p,'start');await shot('start',650);
 await p.tap('#atlas');await shot('map');await p.tap('#close');
 if(!await p.evaluate(()=>Boolean(window.liliTest)))return;
 const shots=[['lounge',-1.25,-2.7,1.57],['hall',0,4.11,0],['kitchen',4.425,-1.51,0],['playroom',7.24,-1.65,.24],['balcony',4.7,-5.38,0],['passage',2.03,.95,Math.PI/2],['wc',4.47,2.52,Math.PI],['bath',2.46,2.45,Math.PI],['entry',0,4.9,0]];
 for(const [name,x,z,yaw] of shots){
   await p.evaluate(({x,z,yaw})=>{let t=liliTest;t.state.p.x=x;t.state.p.z=z;t.state.yaw=yaw;t.state.heading=Math.PI-yaw;t.location();for(let i=0;i<10;i++)t.tick(.01,0,0)}, {x,z,yaw});
   await shot(name,560);console.log(await p.evaluate(()=>[liliTest.status(),liliTest.world.renderer.info.render]));
 }
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
