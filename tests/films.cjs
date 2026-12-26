// The best moment of every game as a sheet of small pictures, for the eye and not for a verdict: do paws
// touch, is a peak held, does the face say it, does anything stand before the lens? The clock is turned by
// hand, so a sheet looks the same each time. Which moment belongs to which name: docs/films.md.
//   npm run debug && npm start, then SHOTS=/folder node tests/films.cjs swing-girl,hoop-cat [390x844]
//   without a name: prints all of them. A part of a name takes every scene that has it: `swing`.
const {chromium}=require('./browser.cjs'),fs=require('fs'),path=require('path');
const base=process.env.BASE||'http://127.0.0.1:4175/',out=process.env.SHOTS||path.join(__dirname,'../preview/films');
const scenes=require('./films-scenes.cjs'),want=(process.argv[2]||'').split(',').filter(Boolean),[w,h]=(process.argv[3]||'1024x768').split('x').map(Number);
if(!want.length){console.log(Object.keys(scenes).join('\n'));process.exit(0)}
const names=Object.keys(scenes).filter(n=>want.some(q=>n===q||n.indexOf(q)===0));
(async()=>{
  fs.mkdirSync(out,{recursive:true});const browser=await chromium.launch({args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']});
  async function one(name){
    const s=scenes[name],errors=[],c=await browser.newContext({viewport:{width:w,height:h},deviceScaleFactor:1,isMobile:true,hasTouch:true}),p=await c.newPage();
    p.on('pageerror',e=>errors.push(e.stack||e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});p.setDefaultTimeout(60000);
    await p.addInitScript(month=>{Date.prototype.getMonth=()=>month;const r=requestAnimationFrame.bind(window),pn=performance.now.bind(performance);let cb=[],vt=0,held=false;
      window.requestAnimationFrame=f=>held?cb.push(f):r(f);window.hold=()=>{held=true;vt=pn();performance.now=()=>vt};
      window.run=sec=>{for(let n=Math.max(1,Math.round(sec*30));n--;){vt+=1000/30;const q=cb;cb=[];for(const f of q)f(vt)}};
      // Seconds go by until it is so; how long that took, or -1.
      window.until=(f,most=20)=>{for(let t=0;t<most;t+=1/30){if(f())return t;run(1/30)}return -1};
      // A thumb of its own: presses the yellow button, waits for the green where there is a scale.
      window.auto=(stop,most=40)=>{let down=false,t=0,cool=.4;return until(()=>{
        if(stop()){if(down)key('KeyX',false);return true}
        const r=window.L?L.games.rules:W.games,a=window.L?r.action():W.action(),g=r.gauge&&r.gauge(),green=g&&g.value>g.from+.3*(g.to-g.from)&&g.value<g.to-.15*(g.to-g.from);t+=1/30;
        if(!down){cool-=1/30;if(cool<=0&&a&&(a.hold||!g||green)){key('KeyX',true);down=true;t=0}}else if(g&&a&&a.hold?green||t>6:t>.1){key('KeyX',false);down=false;cool=.45}
        return false},most)};
      window.card=word=>{const c=L.games.rules.menu().find(c=>c.title.indexOf(word)>=0);if(!c)return 'no card '+word;if(c.go)c.go();else if(c.at){put(c.at.x,c.at.z);run(.4)}if(c.then)c.then();return ''};
      window.key=(k,on)=>dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code:k,key:k,bubbles:true}))},s.season==='winter'?0:6);
    try{
      if(s.crew){
        // Through the lobby into the yard as `who`, and home: Lili is there as well, led by the game.
        await p.goto(base+'#yard='+Array.from({length:32},()=>'0123456789abcdef'[Math.floor(Math.random()*16)]).join(''));await p.waitForFunction(()=>window.liliTest&&document.getElementById('loading').hidden);
        await p.fill('#lobby-name','Соня');await p.tap('#lobby-ask .lobby-yellow');const seat=s.who==='cat'?1:s.who==='dog'?0:2;await p.waitForFunction(i=>document.querySelectorAll('.lobby-seat')[i].dataset.state==='free',seat);await p.locator('#lobby-seats .lobby-seat').nth(seat).tap();
        await p.waitForFunction(()=>document.getElementById('hud').classList.contains('yard')&&!liliTest.outing.busy()&&liliTest.outing.party());await p.tap('#pause');await p.tap('#yard-leave');await p.waitForFunction(()=>liliTest.chase.visiting()&&!liliTest.outing.busy()&&!!liliTest.games.rules)
      }else if(s.home)await p.goto(base+'?room='+s.home);else await p.goto(base+'?yard=1&season='+(s.season||'summer')+(s.who?'&who='+s.who:''));
      if(!s.crew)await p.waitForFunction(home=>window.liliTest&&document.getElementById('loading').hidden&&(home||document.getElementById('hud').classList.contains('yard')&&!liliTest.outing.busy()&&liliTest.outing.debug()&&liliTest.outing.debug().walk),!!s.home);
      await p.evaluate(home=>{hold();if(home){window.L=liliTest;window.st=L.state;window.G=n=>L.games.rules.find(n);window.R=()=>L.games.rules.rounds;
          window.B=h=>L.games.rules.w.body(h);window.put=(x,z,h=0)=>{Object.assign(st.p,{x,z,y:.018});st.floor=.018;st.air=false;st.heading=h;st.yaw=Math.PI-h;st.resetCamera=true;L.location()}}
        else{const d=liliTest.outing.debug();window.W=d.walk;window.Y=d.yard;window.G=n=>W.games.find(n);window.R=W.games.rounds;
          window.put=(b,x,z,h=0)=>Object.assign(b,{x,z,heading:h,y:.018,floor:.018,way:[],goal:null,pace:0,speed:0,air:false})}},!!s.home);
      await p.waitForTimeout(50);await p.evaluate(who=>{run(4.2);if(who&&who!=='cat'&&window.W&&W.who!==who){W.swap(who);run(1.2)}},s.who||'');
      const note=await p.evaluate(s.go,s.arg);if(note)console.log(name+':',JSON.stringify(note));
      const small=[],n=s.n||12,dt=s.dt||.2,wide=w<600?250:380,row=w<600?6:4;
      for(let i=0;i<n;i++){small.push((await p.screenshot({type:'jpeg',quality:86})).toString('base64'));await p.evaluate(dt=>run(dt),dt)}
      const file=path.join(out,name+(w<600?'-p':h<500?'-l':'')+'.jpg'),tall=Math.round(wide*h/w),q=await browser.newPage({viewport:{width:row*(wide+4),height:Math.ceil(n/row)*(tall+4)}});
      await q.setContent('<body style="margin:0;font-size:0;background:#fff">'+small.map((d,i)=>`<img src="data:image/jpeg;base64,${d}" style="width:${wide}px;height:${tall}px;margin:2px">`).join(''));await q.screenshot({path:file,type:'jpeg',quality:84});await q.close();
      console.log('SHEET '+file+(errors.length?'  ERRORS '+errors.slice(0,2).join('\n'):''))
    }catch(e){console.log('FAILED '+name+': '+(e.message||e).slice(0,500)+errors.slice(0,2).join('\n'));process.exitCode=1}
    await c.close()
  }
  // Three pages at a time.
  const line=names.slice();await Promise.all([0,1,2].map(async()=>{while(line.length)await one(line.shift())}));
  await Promise.race([browser.close(),new Promise(r=>setTimeout(r,3000))]);process.exit()
})();
