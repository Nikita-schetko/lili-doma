// The girl's hands and voice in the browser, with real fingers: the round button calls Lili,
// the yellow one has one thing at a time, the arrow is a jump, a neighbour is asked for and
// stroked, and in the pictures a hand is really where it should be. Debug build.
//   BASE=http://127.0.0.1:4175/ SEASON=summer SHOTS=/folder node tests/yard-girl.cjs
const {chromium,webkit}=require('./browser.cjs'),assert=require('node:assert/strict');
const base=process.env.BASE||'http://127.0.0.1:4175/',season=process.env.SEASON||'summer',shots=process.env.SHOTS;
const kind=process.env.ENGINE==='webkit'?webkit:chromium,sizes=[[1024,768],[390,844],[844,390]].filter(q=>!process.env.SIZE||+process.env.SIZE===q[0]);
(async()=>{
  const browser=await kind.launch(kind===chromium?{args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']}:{}),errors=[];let step='start';
  try{
    for(const [width,height] of sizes){
      const context=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,isMobile:true,hasTouch:true}),p=await context.newPage();
      p.on('pageerror',e=>errors.push(e.stack||e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});p.setDefaultTimeout(30000);
      // Time stands still between the steps: a slow machine changes nothing.
      await p.addInitScript(()=>{const r=requestAnimationFrame.bind(window);window.requestAnimationFrame=f=>window.stopped?0:r(f)});
      await p.goto(base+'?yard=1&season='+season);
      await p.waitForFunction(()=>window.liliTest&&document.getElementById('hud').classList.contains('yard')&&!liliTest.outing.busy()&&!document.getElementById('yard-fade').classList.contains('on'));
      await p.evaluate(()=>{window.stopped=true;const d=liliTest.outing.debug();window.W=d.walk;window.Y=d.yard;Y.skipIntro();window.G=W.games.find('girl');window.P=W.games.find('pets');
        window.at=(b,x,z,h)=>Object.assign(W[b],{x,z,y:.018,floor:.018,heading:h,way:[],goal:null,pace:0,speed:0})});
      const run=(n,f=0)=>p.evaluate(([n,f])=>{for(let i=0;i<Math.round(n*30);i++)liliTest.outing.frame(1/30,{a:0,f,yaw:0,drag:false})},[n,f]);
      const shot=async name=>{if(shots)await p.screenshot({path:shots+'/girl-'+width+'-'+name+'.jpg',type:'jpeg',quality:86})};
      const see=()=>p.evaluate(()=>{
        const inside=(b,y)=>{const v=Y.project(b.x,y,b.z);return v.front&&v.x>0&&v.x<innerWidth&&v.y>0&&v.y<innerHeight},act=document.getElementById('yard-act'),voice=document.getElementById('woof'),use=act.querySelector('use'),r=liliTest.world.renderer.info.render;
        return {scene:G.scene(),gap:Math.hypot(W.dog.x-W.girl.x,W.dog.z-W.girl.z),girl:inside(W.girl,.8),dog:inside(W.dog,W.dog.y+.35),film:W.antics.acting('dog'),sign:W.antics.acting('girl'),busy:W.busy(),y:W.dog.y,
          button:act.hidden?'':act.textContent,icon:use&&[use.getAttribute('href'),use.getAttribute('xlink:href')],calls:voice.classList.contains('calls'),label:voice.getAttribute('aria-label'),
          tip:document.getElementById('tip').textContent,drawn:r.calls,triangles:r.triangles,friends:W.guests.everyone.filter(a=>a.known).length}});
      const place=async(x,z,h,gx,gz)=>{await p.evaluate(v=>{const [x,z,h,gx,gz]=v;W.stop();at('girl',x,z,h);at('dog',gx,gz,h);W.clip=false;Y.aim(h)},[x,z,h,gx,gz]);await run(.5)};
      const say=c=>p.evaluate(c=>G.say(c),c),both=(s,why)=>assert(s.girl&&s.dog,why+': not both of them are in the picture');

      step='her voice '+width;
      await place(-13,-24,3.14,-9,-27.5);await run(5);let s=await see();assert.equal(s.label,'Позвать Лили');assert(s.calls,'the round button does not say: press me');const rest=s.drawn;
      await p.tap('#woof');await run(.12);s=await see();assert.equal(s.sign,'sign','no answer at once');
      for(let i=0;i<40&&(await see()).scene!=='front';i++)await run(.15);await run(1.3);s=await see();
      assert(s.gap<1.15&&s.gap>.5,'she sits '+s.gap.toFixed(2)+' m away');both(s,'called');assert(!s.calls);assert.match(s.button,/^(Дай лапу!|Кружись!|Жди!)$/);assert(/#cmd-/.test(s.icon[0])&&s.icon[0]===s.icon[1],'an empty button on an old iPad: '+s.icon);await shot('front');

      step='every trick '+width;
      for(let i=0;i<3;i++){
        for(let n=0;n<30&&(s=await see(),!/^(Дай лапу!|Кружись!|Жди!)$/.test(s.button));n++)await run(.3);
        const word=s.button;assert(word,'no button');await p.tap('#yard-act');await run(.7);s=await see();
        if(word==='Жди!'){assert.equal(s.scene,'stay');await run(1.2);await p.tap('#woof');await run(2.5)}
        else{assert(/^(paw|spin|snug)$/.test(s.film),word+' → '+s.film);await run(.7);s=await see();both(s,word);await shot('trick-'+i);await run(4.4)}
      }
      step='a real paw in a real palm '+width;
      await p.evaluate(()=>{W.stop();at('girl',-13,-24,3.14);at('dog',-13,-24.8,0)});await run(.6);
      await p.evaluate(()=>W.antics.film('paw','dog','girl',0));await run(1.25);s=await see();assert.equal(s.film,'paw');both(s,'paw');await shot('paw');
      // Seen from the side: the open hand and the paw next to each other, no back before the lens.
      const from=await p.evaluate(()=>{const v=(h,n)=>{const q=Y.spot(h,n);return {x:q.x,z:q.z}},c=Y.camera.position,g=v('girl','chest'),d=v('dog','chest'),l=Math.hypot(d.x-g.x,d.z-g.z),mx=c.x-(g.x+d.x)/2,mz=c.z-(g.z+d.z)/2,far=Math.hypot(mx,mz);
        const away=h=>{const a=v(h,'chest'),b=v(h,'nose'),x=b.x-a.x,z=b.z-a.z,X=c.x-a.x,Z=c.z-a.z;return (x*X+z*Z)/Math.hypot(x,z)/Math.hypot(X,Z)};
        return {line:Math.abs(((d.x-g.x)*mx+(d.z-g.z)*mz)/l/far),girl:away('girl'),dog:away('dog')}});
      assert(from.line<.6&&from.girl>-.45&&from.dog>-.45,'the paw is hidden behind a back: '+JSON.stringify(from));await run(3);

      step='the arrow '+width;
      await place(-13,-24,3.14,-13.3,-25);await p.tap('#woof');await run(2.6);await p.tap('#jump');let top=0;for(let i=0;i<16;i++){await run(.15);s=await see();top=Math.max(top,s.y);if(s.y>.35)await shot('up')}
      assert(top>.5||/snug/.test(s.film),'no jump: '+top.toFixed(2));await run(5);

      step='«Жди» '+width;
      await place(-13,-24,3.14,-13.3,-25);await p.tap('#woof');await run(2.6);await say('stay');await run(1.2);await run(1.4,1);await run(2.6);s=await see();
      if(s.scene==='stay'){assert(s.gap<1.4||s.dog,'she waits outside the picture');if(s.gap>1.7)assert.equal(s.button,'Ко мне!');await shot('stay')}
      await p.tap('#woof');await run(5);s=await see();assert(s.gap<1.4,'she does not come');

      step='may I? '+width;
      const who=await p.evaluate(()=>{const a=W.guests.find('graf'),m=a.master;for(let k=0;k<40;k++){const x=m.x+Math.sin(k)*2.1,z=m.z+Math.cos(k)*2.1;W.stop();at('girl',x,z,Math.atan2(m.x-x,m.z-z));at('dog',x+.7,z+.5,0);const o=W.action();if(o&&o.id==='pet'&&o.at)return k}return -1});
      assert(who>=0,'nobody to ask');await run(.4);s=await see();assert.equal(s.button,'Можно погладить?');await p.tap('#yard-act');await run(.15);s=await see();assert(s.busy,'no answer');let most=0,hand=9;
      // A finger slips over the grass, twice: she goes on.
      await run(2);await p.touchscreen.tap(width*.5,height*.93);await run(.3);await p.touchscreen.tap(width*.45,height*.9);await run(.3);assert((await see()).busy,'a stray finger ends it');
      for(let i=0;i<44&&(await see()).busy;i++){await run(.4);s=await see();most=Math.max(most,s.drawn);
        const d=await p.evaluate(()=>{const c=P.contacts();if(!c)return null;return c.map(h=>h.seen||0)});if(d&&Math.max(...d)>.5)hand=0;if(i===12||i===18||i===24)await shot('pet-'+i)}
      assert.equal(hand,0,'her hands touch nobody');assert.equal((await see()).friends,1);await run(3);
      console.log('ok',width+'x'+height,season,'· a jump of',top.toFixed(2),'m ·',rest,'draws at rest,',most,'at most while stroking');await context.close()
    }
    assert.deepEqual(errors,[]);console.log('PASS · her voice, one button, a jump, «Жди», a neighbour is asked and stroked')
  }catch(e){console.error('FAIL at',step,e.stack||e,errors.slice(0,3));process.exitCode=1}
  finally{await browser.close()}
})();
