// «Где моя девочка?» in the browser, with real fingers: the paws over the picture on three
// screens, a peep, the trail, the find; then two children, the girl hides by herself. Debug build.
//   BASE=http://127.0.0.1:4175/ SEASON=summer SHOTS=/folder PART=alone|two node tests/yard-paws.cjs
const {chromium,webkit}=require('./browser.cjs'),assert=require('node:assert/strict');
const base=process.env.BASE||'http://127.0.0.1:4175/',season=process.env.SEASON||'summer',shots=process.env.SHOTS,part=process.env.PART||'';
const kind=process.env.ENGINE==='webkit'?webkit:chromium,wait=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
  const browser=await kind.launch(kind===chromium?{args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']}:{}),errors=[];let step='start';
  const watch=(p,name)=>{p.on('pageerror',e=>errors.push(name+': '+(e.stack||e.message)));p.on('console',m=>{if(m.type()==='error')errors.push(name+': '+m.text())});p.setDefaultTimeout(20000)};
  const game=p=>p.evaluate(()=>{const w=liliTest.outing.debug().walk,q=w.games.find('lili').now,b=document.getElementById('yard-act');return {phase:q.phase,peek:q.peek,at:q.at,n:q.trail.length,live:q.live,her:q.her&&q.her.phase,meet:!!(q.her&&q.her.meet),film:w.antics.acting('girl'),
    paws:!!document.getElementById('yard-paws')&&!document.getElementById('yard-paws').hidden,button:b.hidden?'':b.textContent.trim(),marks:q.marks.length,d:Math.hypot(w.girl.x-w.dog.x,w.girl.z-w.dog.z)}});
  try{
    if(part!=='two')for(const [width,height,reducedMotion] of [[1024,768],[390,844],[844,390],[1024,768,'reduce']]){
      const context=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,isMobile:true,hasTouch:true,reducedMotion:reducedMotion||'no-preference'}),p=await context.newPage(),name=width+'x'+height+(reducedMotion?' calm':'');watch(p,name);
      // Time stands still between the steps: a slow machine changes nothing.
      await p.addInitScript(()=>{const r=requestAnimationFrame.bind(window);window.requestAnimationFrame=f=>window.stopped?0:r(f)});
      await p.goto(base+'?yard=1&season='+season);
      await p.waitForFunction(()=>window.liliTest&&document.getElementById('hud').classList.contains('yard')&&!liliTest.outing.busy()&&!document.getElementById('yard-fade').classList.contains('on'));
      await p.evaluate(()=>{window.stopped=true;const d=liliTest.outing.debug();window.W=d.walk;window.Y=d.yard;Y.skipIntro();window.at=(b,x,z,h)=>Object.assign(W[b],{x,z,y:.018,floor:.018,heading:h,way:[],goal:null,pace:0,speed:0})});
      const run=(n,f=0)=>p.evaluate(([n,f])=>{for(let i=0;i<Math.round(n*30);i++)liliTest.outing.frame(1/30,{a:0,f,yaw:0,drag:false})},[n,f]),shot=async s=>{if(shots)await p.screenshot({path:shots+'/paws-'+width+(reducedMotion?'-calm':'')+'-'+s+'.jpg',type:'jpeg',quality:86})};
      const calls=()=>p.evaluate(()=>{const r=Y.renderer||(liliTest.world&&liliTest.world.renderer);return r?[r.info.render.calls,r.info.render.triangles]:null});
      step='invitation '+name;
      await p.tap('#yard-swap');await run(1);assert.equal(await p.evaluate(()=>W.who),'dog');
      await p.evaluate(()=>{W.stop();at('dog',-6.4,-9.8,1.2);at('girl',-7.2,-10.8,1.2);Y.aim(1.2)});const before=await calls();
      let s;for(let i=0;i<100;i++){await run(.4);s=await game(p);if(s.film==='dare')break}assert.equal(s.film,'dare','she does not ask');await run(1);await shot('asks');s=await game(p);assert.equal(s.button,'Жмурься!');
      step='shut '+name;
      await p.tap('#yard-act');await run(.1);s=await game(p);assert(s.phase==='shut'&&s.paws,'no answer at once');await run(1.1);await shot('shut');
      // Nothing of the yard is seen between the paws, and it is light there.
      const cover=await p.evaluate(()=>[...document.querySelectorAll('#yard-paws canvas')].map(c=>{const r=c.getBoundingClientRect();return [r.left/innerWidth,r.right/innerWidth,r.top/innerHeight,r.bottom/innerHeight]}).concat([[+document.querySelector('#yard-paws>i').style.opacity]]));
      assert(cover[0][0]<.06&&cover[1][1]>.94&&cover[0][3]>.99&&cover[1][3]>.99&&cover[2][0]>.99,'the paws leave a hole '+JSON.stringify(cover));
      step='peep '+name;
      await run(.35,1);await run(.2);await shot('peep');s=await game(p);assert(s.peek>.5,'the paws do not part');
      const girl=await p.evaluate(()=>{const v=Y.project(W.girl.x,.8,W.girl.z);return [v.x/innerWidth,v.y/innerHeight,v.front]});assert(girl[2]&&girl[0]>.12&&girl[0]<.88,'the girl is not in the gap '+girl);
      for(let i=0;i<60&&(await game(p)).phase==='shut';i++)await run(.2);await run(.8);await shot('trail');s=await game(p);assert(s.phase==='seek'&&!s.paws&&s.n>8&&s.button==='Нюхать!',JSON.stringify(s));
      const during=await calls();if(before&&during)console.log(name,'draw calls',before[0],'->',during[0],' triangles',before[1],'->',during[1]);
      step='seek '+name;
      await p.tap('#yard-act');await run(1);assert((await game(p)).at>0,'she does not follow her nose');for(let i=0;i<120&&(await game(p)).phase==='seek';i++)await run(.3);await run(.3);await shot('point');
      for(let i=0;i<30&&(await game(p)).film!=='tumble';i++)await run(.2);await run(1.9);await shot('lick');s=await game(p);assert.equal(s.film,'tumble');
      for(let i=0;i<60&&(await game(p)).phase;i++)await run(.3);await run(.5);await shot('end');s=await game(p);assert.equal(s.phase,'');assert(s.d<2,'they stand apart');
      assert.equal(await p.evaluate(()=>W.girl.crouch<.05&&!W.games.busy()),true);
      step='broken off '+name;
      await p.evaluate(()=>W.games.find('lili').start());await run(1);assert((await game(p)).paws);await p.tap('#yard-swap');await run(.2);s=await game(p);assert(!s.paws&&!s.phase,'the paws stay over the picture');await context.close()
    }
    if(part!=='alone'){
      const home=Array.from({length:32},()=>'0123456789abcdef'[Math.floor(Math.random()*16)]).join('');
      const guest=async(name,size,seat)=>{const context=await browser.newContext({viewport:{width:size[0],height:size[1]},deviceScaleFactor:1,isMobile:true,hasTouch:true}),p=await context.newPage();watch(p,name);
        await p.goto(base+'#yard='+home);await p.waitForFunction(()=>window.liliTest&&document.getElementById('loading').hidden);if(!await p.evaluate(()=>liliTest.social.showing()))await p.tap('#duo');
        if(await p.locator('#lobby-ask').isVisible()){await p.fill('#lobby-name',name);await p.tap('#lobby-ask .lobby-yellow')}
        await p.waitForFunction(i=>document.querySelectorAll('.lobby-seat')[i].dataset.state==='free',seat);await p.locator('#lobby-seats .lobby-seat').nth(seat).tap();
        await p.waitForFunction(()=>document.getElementById('hud').classList.contains('yard')&&!document.getElementById('yard-fade').classList.contains('on')&&!liliTest.outing.busy()&&liliTest.outing.party());return p};
      const shot=async(p,s)=>{if(shots)await p.screenshot({path:shots+'/paws-two-'+s+'.jpg',type:'jpeg',quality:86})};
      step='two children';const lili=await guest('Тома',[1024,768],0),girl=await guest('Аня',[844,390],2);await wait(600);
      const put=(p,b,x,z,h)=>p.evaluate(([b,x,z,h])=>{const d=liliTest.outing.debug();Object.assign(d.walk[b],{x,z,heading:h,way:[],goal:null});d.yard.skipIntro();d.yard.aim(h)},[b,x,z,h]);
      await put(lili,'dog',-6,-9,1.3);await put(girl,'girl',-6.6,-10,1.3);await wait(900);
      // Lili closes her eyes, the girl runs where she likes: to the bush in the garden.
      await lili.evaluate(()=>liliTest.outing.debug().walk.games.find('lili').start());await wait(500);
      assert.equal((await game(girl)).her,'run','the girl does not hear of it');await shot(girl,'run');await shot(lili,'shut');
      // No name plate lies on the paws: it would say where the girl is running.
      assert.equal(await lili.evaluate(()=>getComputedStyle(document.getElementById('crew-tags')).opacity),'0','a name floats over the closed eyes');
      await girl.evaluate(()=>{const w=liliTest.outing.debug().walk;w.send({x:2.1,z:-7.6})});
      await lili.waitForFunction(()=>liliTest.outing.debug().walk.games.find('lili').now.phase==='seek',null,{timeout:12000});await wait(700);
      let s=await game(girl);assert.equal(s.her,'hid');await shot(lili,'trail');await shot(girl,'hid');assert.equal(s.button,'Ку-ку!','no button for the girl: '+s.button);
      await girl.tap('#yard-act');await wait(500);await shot(lili,'cuckoo');assert((await game(lili)).n>8,'no trail of the live girl');
      step='found';await lili.waitForFunction(()=>liliTest.outing.debug().walk.antics.acting('dog')==='tumble',null,{timeout:32000});await wait(2100);await shot(lili,'found');await shot(girl,'licked');assert.equal((await game(girl)).film,'tumble');
      await lili.waitForFunction(()=>!liliTest.outing.debug().walk.games.busy(),null,{timeout:12000});await wait(800);assert(!(await game(girl)).her,'the girl still hides');
      const [a,b]=await Promise.all([lili,girl].map(p=>p.evaluate(()=>{const w=liliTest.outing.debug().walk;return [w.girl.x,w.girl.z,w.dog.x,w.dog.z]})));assert(Math.hypot(a[0]-b[0],a[1]-b[1])<.4&&Math.hypot(a[2]-b[2],a[3]-b[3])<.4,'they stand elsewhere on the other screen')
    }
    assert.deepEqual(errors,[]);console.log('PASS · the paws, the trail and the find on three screens, with little motion, and with two children')
  }catch(e){console.error('FAIL at '+step+': '+(e.stack||e));if(errors.length)console.error(errors.slice(0,5).join('\n'));process.exitCode=1}
  finally{await browser.close()}
})();
