// «В какой ручке?» and «Где мои очки?» in a real browser, debug build: a finger gets both fists on every screen, a finger on
// grandpa finds his glasses, the hand is on them when they come down, the face is in the glass, he stays in the picture while
// he looks for them, and nothing of it is left in the flat. Run one part: node tests/yard-grand-sweets.cjs fists. BASE, SHOTS, ENGINE=webkit.
const {chromium,webkit}=require('./browser.cjs'),assert=require('node:assert/strict');
const base=process.env.BASE||'http://127.0.0.1:4175/',shots=process.env.SHOTS,only=process.argv[2]||'',sizes=[[1024,768],[390,844],[844,390]];
(async()=>{
  const browser=await(process.env.ENGINE==='webkit'?webkit.launch():chromium.launch({args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']})),errors=[];let step='start';
  // A page of its own whose time runs only when the test says so.
  const enter=async([width,height],hero,season='summer')=>{
    const context=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,isMobile:true,hasTouch:true}),p=await context.newPage();
    await p.addInitScript(()=>{const next=requestAnimationFrame.bind(window);window.requestAnimationFrame=f=>window.held?(window.last=f,0):next(f)});
    p.on('pageerror',e=>errors.push(e.stack||e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});p.setDefaultTimeout(30000);
    await p.goto(base+'?yard=1&season='+season+(hero==='cat'?'&who=cat':''));
    await p.waitForFunction(()=>window.liliTest&&document.getElementById('hud').classList.contains('yard')&&!liliTest.outing.busy()&&liliTest.outing.debug()&&liliTest.outing.debug().walk&&liliTest.outing.debug().walk.games);
    await p.evaluate(hero=>{
      window.held=true;const o=liliTest.outing,{walk,yard}=o.debug();yard.skipIntro();if(hero==='dog'&&walk.who!=='dog')walk.swap('dog');
      window.w=walk;window.yd=yard;window.g=walk.games.find('grand');window.V=yard.camera.position.clone().constructor;
      const R=liliTest.world.renderer,real=R.render;
      window.run=(s,each)=>{R.render=()=>{};try{const n=Math.max(1,Math.round(s*30));for(let i=0;i<n;i++){if(i===n-1)R.render=real;o.frame(1/30,{a:0,f:0,yaw:0,drag:false});if(each)each()}}finally{R.render=real}};
      window.until=(f,most)=>{for(let t=0;t<most;t+=1/15){if(f())return true;run(1/15)}return false};
      window.at=(x,y,z)=>{yard.camera.updateMatrixWorld(true);const v=new V(x,y,z).project(yard.camera);return [(v.x+1)*innerWidth/2,(1-v.y)*innerHeight/2,v.z<1]};
      window.start=id=>{const l=g.acts.indexOf(g.find(id)),o=g.offers(w.lead()).filter(o=>o.i===l)[0];w.stop();run(.1);return !!o&&w.play('guest',o.scene)};
      window.lose=n=>{g.find('glasses').placed([n,0,-2]);run(.6)};
      const l=walk.lead(),x=-25.4,z=28.4;Object.assign(walk.girl,{x:x+.7,z:z+.8,way:[],goal:null});Object.assign(walk.dog,{x:x+.6,z:z+.9,way:[],goal:null});Object.assign(l,{x,z,heading:-1.6,way:[],goal:null});yard.settle();yard.follow.reset();run(.3);
      // They have got out already.
      w.stop();g.hear('x',0,1,1);run(5)
    },hero);
    return {context,p,shot:async name=>{if(shots)await p.screenshot({path:shots+'/gs-'+name+'.jpg',type:'jpeg',quality:86})}}
  };
  const part=async(name,f)=>{if(!only||only===name){step=name;await f()}};
  try{
    await part('fists',async()=>{
      for(const size of sizes)for(const hero of size[0]===1024?['girl','dog','cat']:['girl','cat']){
        const {context,p,shot}=await enter(size,hero);
        for(const side of [0,1]){
          step='fists '+size+' '+hero+' '+side;
          await p.evaluate(()=>{const a=g.find('candy');a.eaten[w.lead().id||'girl']=0;w.stop();run(4);g.find('glasses').placed([0,0,-2]);start('candy');until(()=>g.run()&&g.run().stage===2&&g.run().t>2,14)});
          const q=await p.evaluate(side=>{const r=g.run(),q=r.a.things(r)[side],s=at(q.x,q.y,q.z),e=document.elementFromPoint(s[0],s[1]);let free=0;for(let i=0;i<8;i++){const k=document.elementFromPoint(s[0]+Math.sin(i*Math.PI/4)*30,s[1]+Math.cos(i*Math.PI/4)*30);if(k&&k.id==='world')free++}return {x:s[0],y:s[1],on:e&&e.id,free,want:q.side}},side);
          assert.equal(q.on,'world','a fist lies under '+q.on+' '+JSON.stringify(q)+step);assert(q.free>=7,'a button is too near the fist '+JSON.stringify(q)+step);if(!side)await shot('fists-'+size[0]+'-'+hero);
          await p.touchscreen.tap(q.x,q.y);const r=await p.evaluate(()=>{run(.1);const r=g.run();return r&&[r.stage,r.v[0]]});
          assert.equal(r&&r[0],3,'the finger opens nothing '+step);assert.equal(r[1],q.want,'the other fist opens '+step)
        }
        await context.close()
      }
    });
    await part('glasses',async()=>{
      for(const [size,hero] of [[sizes[0],'girl'],[sizes[1],'dog'],[sizes[1],'cat'],[sizes[2],'girl']]){
        step='glasses '+size+' '+hero;const {context,p,shot}=await enter(size,hero);
        // A finger on grandpa himself, while the yellow button is about something else.
        const q=await p.evaluate(()=>{lose(1);const s=at(g.gramps.x,1.05,g.gramps.z);return {s,on:(document.elementFromPoint(s[0],s[1])||{}).id}});
        assert.equal(q.on,'world',step);await p.touchscreen.tap(q.s[0],q.s[1]);
        assert(await p.evaluate(()=>until(()=>g.run()&&g.run().a.id==='glasses',6)),'a finger on him starts no search '+step);
        // The hand is on the glasses while they come down.
        const near=await p.evaluate(()=>{let best=9;const h=w.lead()===w.girl?'girl':w.lead()===w.dog?'dog':'cat',own={girl:'palm',dog:'nose',cat:'paw'}[h];until(()=>g.run().stage===5&&g.run().t>3.15,20);
          for(let i=0;i<8;i++){for(const c of g.contacts)if(c.by===h&&c.beat===g.beat()&&c.who==='gramps'&&c.part==='face'&&c.w>.9){const v=yd.spot(h,own,0),b=g.gramps,s=Math.sin(b.heading),o=Math.cos(b.heading);best=Math.min(best,Math.hypot(v.x-c.at.x-o*c.x-s*c.z,v.y-c.at.y-c.y,v.z-c.at.z+s*c.x-o*c.z))}run(1/30)}return best});
        assert(near<.03,'the hand is '+(near*100).toFixed(1)+' cm away from them '+step);await shot('push-'+size[0]+'-'+hero);
        // Through his eyes: her nose is in the glass.
        assert(await p.evaluate(()=>until(()=>g.run()&&g.find('glasses').film.frame>=1&&g.find('glasses').film.blur<.1,14)),'no film '+step);
        const f=await p.evaluate(()=>{const h=w.lead()===w.girl?'girl':w.lead()===w.dog?'dog':'cat',v=yd.spot(h,'nose',0),s=at(v.x,v.y,v.z),b=document.querySelectorAll('#grand-eyes path')[1].getBoundingClientRect();return {s,b:[b.left,b.top,b.right,b.bottom]}});await shot('eyes-'+size[0]+'-'+hero);
        const w=f.b[2]-f.b[0],h=f.b[3]-f.b[1];assert(f.s[0]>f.b[0]+.2*w&&f.s[0]<f.b[2]-.2*w&&f.s[1]>f.b[1]+.2*h&&f.s[1]<f.b[3]-.1*h,'the face is not in the glass '+JSON.stringify(f)+step);
        await context.close()
      }
    });
    await part('calm',async()=>{
      // He makes his mistakes for whoever stands there: at the pockets, at the lamp and with the book his face is in the picture.
      for(const [size,hero] of [[sizes[0],'girl'],[sizes[1],'girl'],[sizes[2],'dog']]){
        step='calm '+size+' '+hero;const {context,p}=await enter(size,hero);
        const seen=await p.evaluate(()=>{lose(1);run(4);const o={};run(55,()=>{const k=g.find('glasses').what(),s=at(g.gramps.x,1.5,g.gramps.z),q=o[k]=o[k]||[0,0];q[0]++;const e=s[2]&&document.elementFromPoint(s[0],s[1]);if(e&&e.id==='world'&&s[1]<innerHeight*.75)q[1]++});return o});
        for(const k of [0,1,2]){assert(seen[k],'he did not get to '+k+' '+step);assert(seen[k][1]/seen[k][0]>.95,'out of the picture at '+k+': '+seen[k]+step)}
        await context.close()
      }
    });
    await part('leave',async()=>{
      // Off to the flat in the middle of the blur, and when the glasses are on.
      for(const when of ['blur','frame']){
        step='leave '+when;const {context,p,shot}=await enter(sizes[0],'girl');await p.evaluate(()=>{lose(1);start('glasses')});
        assert(await p.evaluate(when=>until(()=>{const f=g.find('glasses').film;return when==='blur'?f.blur>.8:f.frame>=1},24),when),'no film');
        assert.notEqual(await p.evaluate(()=>document.getElementById('world').style.filter),'','no blur at all');
        await p.evaluate(()=>{held=false;if(last)requestAnimationFrame(last)});await p.evaluate(()=>document.getElementById('pause').click());await p.waitForTimeout(300);await p.evaluate(()=>document.getElementById('home').click());await p.waitForTimeout(500);await p.evaluate(()=>document.getElementById('free').click());await p.waitForTimeout(1200);
        const r=await p.evaluate(()=>({filter:document.getElementById('world').style.filter,eyes:document.getElementById('grand-eyes').hidden,yard:document.getElementById('hud').classList.contains('yard'),lili:liliTest.world.dog.root.visible}));await shot('home-'+when);
        assert.deepEqual(r,{filter:'',eyes:true,yard:false,lili:true},step);await context.close()
      }
    });
    assert.deepEqual(errors,[]);console.log('PASS yard-grand-sweets in the browser: '+(only||'fists under a finger, a finger on grandpa, the hand on the glasses, the face in the glass, the lens on him, the way home'))
  }catch(e){console.error('FAIL at '+step+'\n'+(e.stack||e)+'\n'+errors.slice(0,3).join('\n'));process.exitCode=1}
  finally{await Promise.race([browser.close(),new Promise(r=>setTimeout(r,3000))]);process.exit(process.exitCode||0)}
})();
