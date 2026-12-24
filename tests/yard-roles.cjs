// Who am I? In the browser, with real fingers: a portrait glides over and does not swing the
// lens, the bubble hangs over my own hero, the big girl keeps out of Lili's picture, Lili
// begs and is served, a touch on a friend is an answer. Debug build.
//   BASE=http://127.0.0.1:4175/ SEASON=summer SHOTS=/folder node tests/yard-roles.cjs
const {chromium,webkit}=require('./browser.cjs'),assert=require('node:assert/strict');
const base=process.env.BASE||'http://127.0.0.1:4175/',season=process.env.SEASON||'summer',shots=process.env.SHOTS;
const kind=process.env.ENGINE==='webkit'?webkit:chromium;
(async()=>{
  const browser=await kind.launch(kind===chromium?{args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']}:{}),errors=[];let step='start';
  try{
    for(const [width,height] of [[1024,768],[390,844],[844,390]]){
      const context=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,isMobile:true,hasTouch:true}),p=await context.newPage();
      p.on('pageerror',e=>errors.push(e.stack||e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});p.setDefaultTimeout(20000);
      // Time stands still between the steps: a slow machine changes nothing.
      await p.addInitScript(()=>{const r=requestAnimationFrame.bind(window);window.requestAnimationFrame=f=>window.stopped?0:r(f)});
      await p.goto(base+'?yard=1&season='+season);
      await p.waitForFunction(()=>window.liliTest&&document.getElementById('hud').classList.contains('yard')&&!liliTest.outing.busy()&&!document.getElementById('yard-fade').classList.contains('on'));
      await p.evaluate(()=>{window.stopped=true;const d=liliTest.outing.debug();window.W=d.walk;window.Y=d.yard;Y.skipIntro();
        window.at=(b,x,z,h)=>Object.assign(W[b],{x,z,y:.018,floor:.018,heading:h,way:[],goal:null,pace:0,speed:0});
        window.box=q=>{const v=Y.project(q.x,(q.y||0)+.45,q.z);return v.front?[v.x,v.y]:null}});
      const run=(n,f=0)=>p.evaluate(([n,f])=>{for(let i=0;i<Math.round(n*30);i++)liliTest.outing.frame(1/30,{a:0,f,yaw:0,drag:false})},[n,f]);
      const shot=async name=>{if(shots)await p.screenshot({path:shots+'/roles-'+width+'-'+name+'.jpg',type:'jpeg',quality:86})};
      const see=()=>p.evaluate(()=>{const g=W.girl,l=W.lead(),c=Y.camera,v=Y.project(g.x,.8,g.z),b=document.getElementById('wish').getBoundingClientRect(),q=Y.project(l.x,l===g?1.7:.98,l.z);
        return {who:W.who,yaw:Y.view.yaw+Y.way.lean,film:W.antics.acting(W.who),seen:v.front&&Math.hypot(g.x-c.position.x,g.z-c.position.z)<3.4&&v.x>0&&v.x<innerWidth&&v.y>0&&v.y<innerHeight+90,wish:!document.getElementById('wish').hidden&&[b.left+b.width/2-q.x,b.top+b.height/2-q.y],
          tip:document.getElementById('tip').textContent,act:W.act,aide:W.aide.name,button:document.getElementById('yard-act').hidden?'':document.getElementById('yard-act').textContent,label:document.getElementById('wish').getAttribute('aria-label')}});
      const place=async(x,z,h=0,gx=x+.9,gz=z-.7)=>{await p.evaluate(v=>{const [x,z,h,gx,gz]=v;W.stop();at(W.who,x,z,h);at(W.who==='girl'?'dog':'girl',gx,gz,h);Y.aim(h)},[x,z,h,gx,gz]);await run(.5)};
      const touch=async q=>{assert(q,'out of the picture');await p.touchscreen.tap(q[0],q[1])};
      step='portraits '+width;
      await place(-12.8,-26.6,.4);let s=await see(),yaw=s.yaw;assert.equal(s.who,'girl');assert.match(s.label,/Девочка/);
      for(const [button,who,name] of [['#yard-swap','dog',/Лили/],['#yard-swap','girl',/Девочка/],['#yard-swap','dog',/Лили/]]){
        yaw=(await see()).yaw;await p.tap(button);await run(.1);s=await see();assert(Math.abs(s.yaw-yaw)<.12,'a portrait turns the lens by '+(s.yaw-yaw).toFixed(2));assert.equal(s.who,who);assert.equal(s.film,'peek','no look back over her shoulder');
        await run(.9);s=await see();// The lens stays where it was. It may step aside a little when a thuja or a friend stands before the new hero, see eyeline.js.
        assert(Math.abs(s.yaw-yaw)<.4,'the lens swings round by '+(s.yaw-yaw).toFixed(2));assert.match(s.tip,name);assert.match(s.label,name);await shot('as-'+who);await run(2.2)
      }
      step='the girl is out of my picture '+width;
      let bad=0;await run(1.2,1);for(let i=0;i<10;i++){await run(.25,1);if((await see()).seen)bad++}await shot('lili-walks');assert(bad<2,'the big girl walks through the picture '+bad);
      s=await see();assert(s.wish&&Math.abs(s.wish[0])<width*.22&&s.wish[1]<30,'the bubble is not over Lili: '+s.wish);
      step='Lili begs '+width;
      await place(-16.2,-20.4,.2,-15.4,-22.6);await run(1.4);s=await see();assert.equal(s.button,'Попросить');
      await p.tap('#yard-act');await run(.15);s=await see();assert.equal(s.act,'ask','no answer at once');await run(2.4);await shot('begs');await run(2.4);
      for(let i=0;i<30&&!(await see()).button.includes('Попить');i++)await run(.5);
      s=await see();assert.equal(s.button,'Попить');await shot('served');await p.tap('#yard-act');await run(2.6);await shot('drinks');await run(4.5);
      assert(await p.evaluate(()=>W.tasks.find(q=>q.id==='water').done&&!W.bowl),'she has not drunk');
      step='a finger on the girl '+width;
      await place(-12.8,-26.6,.4,-12.2,-25.4);await run(1);s=await see();
      await touch(await p.evaluate(()=>{const v=Y.project(W.girl.x,.8,W.girl.z);return [v.x,v.y]}));await run(.4);
      s=await see();assert(s.act==='guest'||s.film||await p.evaluate(()=>W.girl.wave>0),'she does not answer a touch');await run(6);
      step='her button '+width;
      // Lili has no plans of her own for the moment.
      await p.evaluate(()=>{for(const t of W.tasks)if(t.id==='sniff'||t.id==='toilet')t.done=true});
      await p.tap('#yard-swap');await run(2.6);await place(-12.8,-26.6,.4);await run(3);s=await see();assert.match(s.button,/^Бросить/);
      await p.tap('#yard-act');await run(1.5);assert.equal((await see()).aide,'fetch');
      // A finger on Lili on her way cheers her on and does not call her back.
      const q=await p.evaluate(()=>box(W.dog));if(q&&q[0]>0&&q[0]<width&&q[1]>60&&q[1]<height-150){await p.touchscreen.tap(q[0],q[1]);await run(.1);assert.equal((await see()).aide,'fetch','she is called back')}
      await run(9);await shot('brought');assert(await p.evaluate(()=>!W.toy&&!W.fetched&&W.tasks.find(q=>q.id==='ball').have>0),'no ball comes back');
      await context.close()
    }
    assert.deepEqual(errors,[]);console.log('PASS · who am I: portraits, the lens, the girl out of the picture, begging, a touch on a friend, '+season)
  }catch(e){console.error('at',step,'\n'+errors.slice(0,4).join('\n'));throw e}
  finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
