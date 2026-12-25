// Away in the middle of every scene of grandma and grandpa: into the menu, home, to another hero, or the friend who has
// begun it closes his tablet. No blur, no frame, no cards, no blanket in somebody's hands is left, and everybody is there
// again. Real browser, debug build, one part at a time: node tests/yard-grand-all.cjs sweets | house | bonnet | friend | leader. BASE, SHOTS,
// ENGINE=webkit. `friend` and `leader`, two real players, need the real server (npm start).
const {chromium,webkit}=require('./browser.cjs'),assert=require('node:assert/strict');
const {alone}=require('./menu.cjs');
const base=process.env.BASE||'http://127.0.0.1:4175/',shots=process.env.SHOTS,only=process.argv[2]||'',season=process.env.SEASON||'summer';
// Where each scene is caught. `is` runs in the page.
const middles={
  sweets:{cards:['candy','girl',()=>g.run()&&g.run().stage===2&&g.run().t>2],blur:['glasses','girl',()=>g.find('glasses').film.blur>.8],frame:['glasses','dog',()=>g.find('glasses').film.frame>=1]},
  house:{den:['fort','girl',()=>g.run()&&g.run().stage===3&&g.run().t>1.5],fallen:['tickle','dog',()=>g.run()&&g.run().stage===7&&g.run().t>2.5]},
  bonnet:{glass:['bonnet','cat',()=>g.run()&&g.run().stage===4&&g.run().t>4]}
};
(async()=>{
  const browser=await(process.env.ENGINE==='webkit'?webkit.launch():chromium.launch({args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']})),errors=[];let step='start';
  setTimeout(()=>{console.error('TOO LONG at',step);process.exit(1)},+process.env.LIMIT||74000).unref();
  const wait=ms=>new Promise(r=>setTimeout(r,ms));
  const page=async(url,size=[1024,768])=>{
    const c=await browser.newContext({viewport:{width:size[0],height:size[1]},isMobile:true,hasTouch:true}),p=await c.newPage();p.setDefaultTimeout(30000);p.on('pageerror',e=>errors.push(e.stack||e.message));
    await p.addInitScript(m=>{Date.prototype.getMonth=()=>m;const next=requestAnimationFrame.bind(window);window.requestAnimationFrame=f=>window.held?(window.last=f,0):next(f)},season==='winter'?11:6);
    await p.goto(url);return p
  };
  const ready=p=>p.waitForFunction(()=>window.liliTest&&document.getElementById('hud').classList.contains('yard')&&!liliTest.outing.busy()&&liliTest.outing.debug()&&liliTest.outing.debug().walk&&liliTest.outing.debug().walk.games);
  // Time runs only when the test says so.
  const tools=p=>p.evaluate(()=>{
    const o=liliTest.outing,{walk,yard}=o.debug();yard.skipIntro();window.w=walk;window.yd=yard;window.g=walk.games.find('grand');const R=liliTest.world.renderer,real=R.render;
    window.run=s=>{R.render=()=>{};try{const n=Math.max(1,Math.round(s*30));for(let i=0;i<n;i++){if(i===n-1)R.render=real;o.frame(1/30,{a:0,f:0,yaw:0,drag:false})}}finally{R.render=real}};
    window.until=(f,most)=>{for(let t=0;t<most;t+=.1){if(f())return true;run(.1)}return false};
    window.place=()=>{const l=w.lead(),q={x:-25.4,z:28.4};for(const [b,x,z] of [[w.girl,.7,.8],[w.dog,.6,.9],[l,0,0]])Object.assign(b,{x:q.x+x,z:q.z+z,y:.018,heading:-1.6,way:[],goal:null,pace:0,speed:0});yard.settle();yard.follow.reset()};
    window.off=id=>{const i=g.acts.indexOf(g.find(id==='tickle'?'fort':id)),q=g.offers(w.lead()).filter(q=>q.i===i)[0];return q&&(id!=='tickle'||q.id==='grand-tickle')?q:null};
    window.start=id=>{w.stop();place();run(.2);if(id==='glasses'){g.find('glasses').placed([1,0,-2]);run(.2)}if(id==='tickle'&&!off(id)){start('fort');until(()=>!g.run(),40);until(()=>{place();return !!off(id)},20)}return w.play('guest',off(id).scene)}
  });
  const enter=async who=>{const p=await page(base+'?yard=1&season='+season+(who==='cat'?'&who=cat':''));await ready(p);await tools(p);await p.evaluate(who=>{window.held=true;if(who==='dog'&&w.who!=='dog')w.swap('dog');place();run(6)},who);return p};
  const middle=async(p,name,[id,,is])=>{const ok=await p.evaluate('start('+JSON.stringify(id)+')&&until('+is.toString()+',45)');assert(ok,'did not come to '+name+' '+step);if(shots)await p.screenshot({path:shots+'/ga-'+name+'.jpg',type:'jpeg'})};
  // What the page and the yard look like when nobody plays.
  const look=p=>p.evaluate(()=>{
    const e=id=>document.getElementById(id),hud=e('hud').classList,yard=hud.contains('yard'),shown=id=>{const q=e(id);return !!q&&!q.hidden&&getComputedStyle(q).display!=='none'},r={yard,filter:e('world').style.filter,eyes:shown('grand-eyes'),other:shown('grand-other'),choice:hud.contains('grand-choice')};
    if(!yard)return Object.assign(r,{lili:liliTest.world.dog.root.visible});
    const G=liliTest.outing.debug(),q=G.walk.games.find('grand'),f=q.find('fort').film,seen={girl:G.yard.girl.root.visible,dog:liliTest.world.dog.root.visible};G.yard.scene.traverse(o=>{if(o.name==='Grandma'||o.name==='Grandpa')seen[o.name]=o.visible});
    return Object.assign(r,{run:!!q.run(),busy:q.busy(),cloth:f.on?f.up===1&&!f.held&&!f.roll&&!f.flat:!f.held&&!f.roll,wipers:q.car.wipers,seen})
  });
  const flat={yard:false,filter:'',eyes:false,other:false,choice:false,lili:true};
  const go=p=>p.evaluate(()=>{window.held=false;if(window.last){const f=window.last;window.last=null;requestAnimationFrame(f)}});
  const part=async(name,f)=>{if(!only||only===name){await f(name);console.log('ok',season,name)}};
  try{
    for(const set of ['sweets','house','bonnet'])await part(set,async()=>{
      for(const name of Object.keys(middles[set])){
        const m=middles[set][name];step=name+', another hero';let p=await enter(m[1]);
        await middle(p,name,m);
        // Another hero: the scene is over, the two walk back or build on, and the yard is as it was.
        await p.evaluate(who=>{w.swap(who==='cat'?'dog':'cat');run(.4)},m[1]);let now=await look(p);
        assert.deepEqual([now.filter,now.eyes,now.other,now.choice,now.run,now.busy],['',false,false,false,false,false],step+' '+JSON.stringify(now));
        // Nobody stands right before the lens now: whoever does so melts away on purpose.
        await p.evaluate(()=>{run(14);place();for(const [b,x,z] of [[w.girl,-27,29.6],[w.dog,-26.6,26.9]])if(b!==w.lead())Object.assign(b,{x,z});run(1)});now=await look(p);if(shots)await p.screenshot({path:shots+'/ga-'+name+'-hero.jpg',type:'jpeg'});assert(now.cloth&&!now.wipers,step+' '+JSON.stringify(now));assert.deepEqual(now.seen,{girl:true,dog:true,Grandma:true,Grandpa:true},step);
        for(const way of ['menu','home']){
          step=name+', '+way;await p.context().close();p=await enter(m[1]);
          await middle(p,name,m);await go(p);await p.tap('#pause');await wait(200);await p.tap(way==='menu'?'#home':'#yard-leave');
          await p.waitForFunction(()=>!document.getElementById('hud').classList.contains('yard')&&!liliTest.outing.busy());await wait(500);
          if(way==='menu'){await alone(p,'free');await wait(700)}
          assert.deepEqual(await look(p),flat,step);if(shots)await p.screenshot({path:shots+'/ga-'+name+'-'+way+'.jpg',type:'jpeg'})
        }
        await p.context().close()
      }
    });
    for(const set of ['friend','leader'])await part(set,async()=>{
      // Two real players: the friend begins, I say «И я!», and in the middle of it he is gone. Then the other way round.
      const sit=async(hero,home)=>{const p=await page(base+'#yard='+home,[640,480]),i=['dog','cat','girl','red'].indexOf(hero);await p.waitForSelector('#lobby-name');await p.fill('#lobby-name',hero);await p.tap('#lobby-ask .lobby-yellow');
        await p.waitForFunction(i=>document.querySelectorAll('.lobby-seat')[i].dataset.state==='free',i);await p.locator('#lobby-seats .lobby-seat').nth(i).tap();await ready(p);await tools(p);return p};
      for(const [name,id,leads,is] of [['blur','glasses','friend',middles.sweets.blur[2]],['den','fort','friend',middles.house.den[2]],['cards','candy','me',middles.sweets.cards[2]]]){
        if((leads==='me')!==(set==='leader'))continue;
        step='a friend leaves, '+name;const home=Array.from({length:32},()=>'0123456789abcdef'[Math.floor(Math.random()*16)]).join(''),[me,friend]=await Promise.all([sit('girl',home),sit('dog',home)]);
        await me.evaluate(()=>{w.stop();place()});await friend.evaluate(()=>{w.stop();Object.assign(w.lead(),{x:-25.3,z:26.2,heading:-1.6,way:[],goal:null})});await wait(5200);
        const [a,b]=leads==='me'?[me,friend]:[friend,me];for(const p of [a,b])await p.evaluate(id=>{w.stop();if(id==='glasses')g.find('glasses').placed([1,0,5])},id);await wait(200);
        assert(await a.evaluate(id=>w.play('guest',off(id).scene),id),'it does not begin '+step);await b.waitForFunction(()=>g.run()&&g.offers(w.lead()).some(o=>o.join));await b.evaluate(()=>w.play('guest',g.offers(w.lead()).find(o=>o.join).scene));
        await me.waitForFunction('('+is.toString()+')()',null,{timeout:26000});if(shots)await me.screenshot({path:shots+'/ga-friend-'+name+'-1.jpg',type:'jpeg'});await friend.context().close();
        await wait(1500);
        // Whoever stays may play on alone, and the stick ends it for her: what is left goes on without her.
        await me.evaluate(()=>w.stop());await wait(600);const now=await look(me);assert.deepEqual([now.filter,now.eyes,now.other,now.choice,now.busy],['',false,false,false,false],step+' '+JSON.stringify(now));
        assert(await me.evaluate(()=>!g.run()||!(g.run().cast&1)),'she cannot get out of it '+step);await wait(1500);if(shots)await me.screenshot({path:shots+'/ga-friend-'+name+'-2.jpg',type:'jpeg'});await me.context().close()
      }
    });
    assert.deepEqual(errors,[]);console.log('PASS yard-grand-all in the browser: '+(only||'the menu, home, another hero, a friend who leaves'))
  }catch(e){console.error('FAIL at '+step+'\n'+(e.stack||e).toString().slice(0,1200)+'\n'+errors.slice(0,3).join('\n'));process.exitCode=1}
  finally{await Promise.race([browser.close(),wait(3000)]);process.exit(process.exitCode||0)}
})();
