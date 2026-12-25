const {webkit}=require('./browser.cjs'),assert=require('node:assert/strict');
const {alone}=require('./menu.cjs');
const fs=require('node:fs');
(async()=>{
 const b=await webkit.launch();
 try {
 const p=await b.newPage({viewport:{width:1024,height:768},deviceScaleFactor:1.5,isMobile:true,hasTouch:true});
 const errors=[];p.on('pageerror',e=>{errors.push(e);console.error(e)});
 await p.goto('http://127.0.0.1:4175/');await alone(p,'free');
 const shot=async name=>{await p.waitForTimeout(680);await p.screenshot({path:'preview/'+name+'.jpg',quality:92,scale:'css'});console.log(name)};
 const place=async (x,z,yaw,tilt=0,heading=Math.PI-yaw)=>{
   await p.evaluate(({x,z,yaw,tilt,heading})=>{
     const t=liliTest;Object.assign(t.state,{p:{x,y:.018,z},yaw,heading,tilt,air:false,v:0,floor:.018});
     t.location();
   },{x,z,yaw,tilt,heading});
 };
 const detail=async(name,cam,target,fov)=>{
   const data=await p.evaluate(({cam,target,fov})=>{
     const {camera,renderer,scene}=liliTest.world;
     camera.position.set(...cam);camera.fov=fov;camera.updateProjectionMatrix();camera.lookAt(...target);
     renderer.render(scene,camera);
     return renderer.domElement.toDataURL('image/jpeg',.955).split(',')[1];
   },{cam,target,fov});
   fs.writeFileSync('preview/'+name+'.jpg',Buffer.from(data,'base64'));
 };
 if(process.argv[2]!=='kitchen'){
   const layout=await p.evaluate(()=>{
     const {nav,world}=liliTest,t=world.blocks.filter(v=>v.id==='playroom');
     const mattress=t.find(v=>v.h===.62);
     const door={x:7.23,z:-1.36},floor=[{x:7.24,z:.89},{x:7.24,z:-2.15}];
     return {mattress,inset:mattress.z0-door.z,door:nav.valid(door.x,door.z,.305),
       path:nav.path(floor[0],[floor[1]]),againstWall:nav.valid(7.87,-.58,.21)};
   });
   assert(layout.inset>.21&&layout.mattress.w>2&&layout.mattress.d<1);
   assert(layout.door&&layout.path.length&&!layout.againstWall);
   console.log('Recess behind door (m)',layout.inset,'path',layout.path);
   await place(8.29,-2.08,2.94,-.21);await shot('bunk');
   await place(8.78,-1.97,Math.PI,-.18);await shot('bunk-front');
   await place(8.15,-1.9,2.91,0,2.66);await p.waitForTimeout(350);
   await detail('bunk-detail',[8.13,1.28,-4.81],[8.53,1.16,-.70],50);
   await detail('bunk-angle',[7.34,1.48,-3.77],[8.61,1.13,-.65],60);
   await p.tap('#atlas');await shot('recess-map');await p.tap('#close');
   await place(7.24,-1.65,.24);await shot('bunk-door');
   await place(8.78,-1.97,Math.PI);
   const floor=await p.evaluate(()=>{
     const t=liliTest;t.state.v=4.32;t.state.air=true;
     for(let j=0;j<58;j++)t.tick(1/60,0,j<35?1:0);
     return [t.state.floor,t.position()];
   });console.log('floor',floor);assert.equal(floor[0],.63);await shot('bunk-jump');
   await p.tap('#jump');await p.waitForTimeout(130);
   assert.equal(await p.evaluate(()=>liliTest.position().y),.63);
   await p.evaluate(()=>{for(let i=0;i<60;i++)liliTest.tick(1/60,0,i<35?-1:0)});
   assert.equal(await p.evaluate(()=>liliTest.state.floor),.018);
 }
 if(process.argv[2]!=='bunk'){
   await place(4.425,-1.51,0,-.29);await shot('kitchen-entry');
   await place(4.53,-3.03,-.58,-.45);await shot('kitchen-sofa');
   await place(4.64,-3.17,0,-.22,-.48);await p.waitForTimeout(1400);
   await detail('kitchen-detail',[5.24,1.37,-.91],[3.77,1.08,-4.04],55);
   await place(4.52,-4.72,0);await shot('kitchen-door');
   await place(4.65,-5.73,3.14);await shot('kitchen-back');
 }
 assert.deepEqual(errors,[]);
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
