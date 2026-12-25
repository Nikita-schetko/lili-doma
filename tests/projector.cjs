const {webkit}=require('./browser.cjs'),assert=require('node:assert/strict');
const {alone}=require('./menu.cjs');
(async()=>{
 const {child}=(await import('../build.mjs')).family(),caught=child?child+', ты поймала все три лапки!':'Ты поймала все три лапки!';
 const b=await webkit.launch();
 try{
   const p=await b.newPage({viewport:{width:1024,height:768},hasTouch:true,isMobile:true});
   const errors=[];p.on('pageerror',e=>{console.log(e);errors.push(e.message)});
   p.setDefaultTimeout(9000);
   await p.goto('http://127.0.0.1:4175/');
   await alone(p,'free');
   const place=async()=>{await p.evaluate(()=>{
     const t=liliTest;Object.assign(t.state,{p:{x:4.53,y:.018,z:-3.03},yaw:-.58,heading:-.9,tilt:-.44});t.location();
   });await p.waitForTimeout(1550)};
   async function tap(v){
     const [x,y]=await p.evaluate(v=>{
       const c=liliTest.world.camera,q=c.position.clone().set(...v).project(c);
       return [512*(1+q.x),384*(1-q.y)];
     },v);console.log('tap',x,y);
     assert(x>0&&x<1024&&y>0&&y<768);
     await p.touchscreen.tap(x,y);
   }
   await place();
   await tap([2.897,1.748,-3.445]);
   await p.waitForFunction(()=>liliTest.toys.light.active());
   await p.waitForTimeout(800);await p.screenshot({path:'preview/projector.jpg',quality:94});
   for(const [i,t] of ['Есть!','Осталась',caught].entries()){
     if(i!==1)await tap(i===0?[5.04,.034,-4.08]:[5.19,.034,-2.24]);else await p.tap('#woof');
     await p.waitForTimeout(205);
     console.log('moved',await p.evaluate(()=>[liliTest.state.p,liliTest.toys.light.active(),document.getElementById('tip').textContent]));
     await p.waitForFunction(t=>document.getElementById('tip').textContent.startsWith(t),t);
     await p.waitForTimeout(850);
     console.log(t,await p.evaluate(()=>liliTest.position()));
   }
   assert.equal(await p.evaluate(()=>liliTest.toys.light.active()),false);
   await place();await tap([3.168,.488,-2.724]);
   await p.waitForFunction(()=>liliTest.toys.light.active());
   await p.evaluate(()=>{liliTest.state.p.x=8.15;liliTest.location()});
   await p.waitForFunction(()=>!liliTest.toys.light.active());
   assert.deepEqual(errors,[]);
   console.log('Lens, chase, woof, remote and exit OK');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
