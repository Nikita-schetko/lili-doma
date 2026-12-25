// The storm on real lines: two browsers in one yard, each on a server of its own, the two servers share a disposable
// Redis. In the middle of a round one tablet goes offline for 15 s and for 60 s, the Wi-Fi of one hangs for 8 s and for 20 s
// without a word (everything comes in a heap), the host cuts all lines, a server is started anew, Redis does not answer. Ten seconds after the line is back both are in the same round, see each other and walk.
// It starts everything by itself and stops it again. Debug build, real time, about six minutes, by parts.
//   PORT=4340 PART=15,60,hang,cut,change,server,redis SHOTS=/folder node tests/yard-storm.cjs
const {chromium}=require('./browser.cjs'),assert=require('node:assert/strict'),{spawn,spawnSync}=require('node:child_process'),{mkdtempSync,rmSync}=require('node:fs'),{tmpdir}=require('node:os'),{join}=require('node:path'),net=require('node:net');
const port=+process.env.PORT||4340,shots=process.env.SHOTS,parts=(process.env.PART||'15,60,hang,cut,change,server,redis').split(','),root=join(__dirname,'..');
const home=Array.from({length:32},()=>'0123456789abcdef'[Math.floor(Math.random()*16)]).join(''),wait=ms=>new Promise(r=>setTimeout(r,ms)),say=(...v)=>console.log(((Date.now()-began)/1000).toFixed(0)+' s',...v),began=Date.now();
const kids=new Set();
function start(command,args,options,ready){
  const child=spawn(command,args,Object.assign({stdio:['ignore','pipe','pipe']},options));kids.add(child);child.once('exit',()=>kids.delete(child));
  return new Promise((yes,no)=>{const t=setTimeout(()=>no(new Error(command+' does not start')),15000);child.once('error',no);for(const s of [child.stdout,child.stderr])s.on('data',d=>{if(ready.test(String(d))){clearTimeout(t);yes(child)}})})
}
const both=spawnSync('redis-server',['--version']).status===0,ports=[port];let redisPort=0;
// Only the first one is given. The others are any that are free: the next numbers may be somebody else's.
const free=()=>new Promise((yes,no)=>{const q=net.createServer().once('error',no).listen(0,'127.0.0.1',()=>{const n=q.address().port;q.close(()=>yes(n))})});
// Whatever happens, nothing of it goes on running.
process.on('exit',()=>{for(const c of kids)c.kill('SIGKILL')});for(const s of ['SIGINT','SIGTERM'])process.on(s,()=>process.exit(1));
const server=n=>start(process.execPath,['server.mjs'],{cwd:root,env:Object.assign({PATH:process.env.PATH,HOST:'127.0.0.1',PORT:String(ports[n])},both?{REDIS_URL:'redis://127.0.0.1:'+redisPort}:{})},/Listening/);
// Between the page and its server: a Wi-Fi that hangs. Nobody hears that it does, and afterwards all comes at once.
const wifi={hangs:false,lines:new Set(),
  open(from,to){return new Promise((done,no)=>{wifi.server=net.createServer(a=>{const b=net.connect(to,'127.0.0.1'),q=[a,b];wifi.lines.add(q);a.on('error',()=>b.destroy());b.on('error',()=>a.destroy());a.on('close',()=>{b.destroy();wifi.lines.delete(q)});b.on('close',()=>a.destroy());
    a.on('data',d=>b.write(d));b.on('data',d=>a.write(d));if(wifi.hangs){a.pause();b.pause()}}).once('error',no).listen(from,'127.0.0.1',done)})},
  hang(on){wifi.hangs=on;for(const l of wifi.lines)for(const s of l)if(on)s.pause();else s.resume()},cut(){for(const [a,b] of wifi.lines){a.destroy();b.destroy()}}};
const stop=child=>new Promise(r=>{child.once('exit',r);child.kill('SIGTERM');setTimeout(()=>child.kill('SIGKILL'),4000).unref()});
(async()=>{
  const folder=mkdtempSync(join(tmpdir(),'lili-storm-'));let browser,step='start',redis;const errors=[],pages=[];
  try{
    ports.push(await free(),await free());redisPort=await free();
    if(both)redis=await start('redis-server',['--bind','127.0.0.1','--port',String(redisPort),'--save','','--appendonly','no'],{cwd:folder,env:{PATH:process.env.PATH}},/ready to accept/i);else say('no redis-server here: both of them on one server');
    const servers=[await server(0)];if(both)servers.push(await server(1));await wifi.open(ports[2],ports[both?1:0]);
    browser=await chromium.launch({args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']});
    async function guest(name,n,h){
      const context=await browser.newContext({viewport:{width:900,height:600},deviceScaleFactor:1,isMobile:true,hasTouch:true}),p=await context.newPage();p.who=name;p.n=n;p.context_=context;
      p.on('pageerror',e=>errors.push(name+': '+(e.stack||e.message)));p.setDefaultTimeout(20000);p.lines=0;p.on('websocket',()=>p.lines++);
      // A page takes a new line before the host cuts the old one after 300 s. For this part it does so every 40 s.
      if(parts.includes('change'))await p.route(/game\.js/,async route=>{const a=await route.fetch(),text=await a.text(),quick=text.replace(/\b(24e4|240000)\b/,'4e4');if(quick===text)throw new Error('no 240 s in game.js');await route.fulfill({response:a,body:quick})});
      await p.goto(`http://127.0.0.1:${ports[n?2:0]}/#yard=${home}`);await p.waitForFunction(()=>window.liliTest&&document.getElementById('loading').hidden);
      if(!await p.evaluate(()=>liliTest.social.showing()))await p.tap('#duo');
      if(await p.locator('#lobby-ask').isVisible()){await p.fill('#lobby-name',name);await p.tap('#lobby-ask .lobby-yellow')}
      await p.waitForFunction(i=>document.querySelectorAll('.lobby-seat')[i].dataset.state==='free',[2,0,1,3][h]);await p.locator('#lobby-seats .lobby-seat').nth([2,0,1,3][h]).tap();
      await p.waitForFunction(()=>document.getElementById('hud').classList.contains('yard')&&!document.getElementById('yard-fade').classList.contains('on')&&!liliTest.outing.busy()&&liliTest.outing.party());pages.push(p);return p
    }
    const look=p=>p.evaluate(()=>{const o=liliTest.outing.debug(),w=o.walk,c=o.crew,r=w.games.rounds.now(),b={};for(const h of ['girl','dog','cat','red']){const a=c.body(h);b[h]=[a.x,a.y,a.z].map(v=>+v.toFixed(2))}
      return {me:c.me(),live:c.view().filter(q=>q.live&&!q.me).map(q=>q.hero),busy:w.games.busy(),act:w.act||'',round:r&&{id:r.id,name:r.name,key:r.key,t:+r.t.toFixed(1),left:+r.left.toFixed(1),host:r.host,list:r.players().slice().sort().join(),in:r.in(c.me())},b,tip:document.getElementById('tip').textContent}});
    const far=(a,b)=>Math.hypot(a[0]-b[0],a[2]-b[2]),shot=async(p,name)=>{if(shots)await p.screenshot({path:shots+'/'+name+'.jpg',type:'jpeg',quality:84}).catch(()=>{})};
    const push=async(p,key,ms)=>{await p.keyboard.down(key);await wait(ms);await p.keyboard.up(key)};
    const roam=async(ms)=>{const end=Date.now()+ms;let i=0;while(Date.now()<end){await Promise.all(pages.map((p,k)=>push(p,['KeyW','KeyA','KeyD','KeyS'][(i+k)%4],500)));i++;await wait(150)}};
    const round=async(p,q)=>{
      for(const z of [p,q])await z.evaluate(()=>{const w=liliTest.outing.debug().walk;if(w.games.rounds.now())w.games.rounds.stop('off');w.stop()});await wait(1500);
      // The longest one that may begin.
      const name=await p.evaluate(()=>{const r=liliTest.outing.debug().walk.games.rounds;const l=r.cards.filter(c=>!r.why(c.name)&&c.name!=='kids'&&!c.ticket).map(c=>[c.phases.reduce((n,q)=>n+q[1],0),c.name]).sort((a,b)=>b[0]-a[0]);const n=(l[0]||[])[1];return n&&r.start(n)?n:JSON.stringify(r.cards.map(c=>[c.name,r.why(c.name)]))});
      await q.waitForFunction(()=>liliTest.outing.debug().walk.games.rounds.now());await q.evaluate(()=>liliTest.outing.debug().walk.games.rounds.join());
      for(const z of [p,q])await z.waitForFunction(()=>{const r=liliTest.outing.debug().walk.games.rounds.now();return r&&r.at>0},null,{timeout:25000});return name
    };
    async function same(why){
      await wait(500);const [a,b]=await Promise.all(pages.map(look));console.log('    ',why,JSON.stringify(a.round),a.live.join(),'|',JSON.stringify(b.round),b.live.join());
      assert(a.live.includes(b.me)&&b.live.includes(a.me),why+': they do not see each other '+JSON.stringify([a.live,b.live]));
      assert.equal(!!a.round,!!b.round,why+': one of them is out of the round');
      if(a.round&&a.round.left>2&&b.round.left>2&&a.round.t>2&&b.round.t>2){assert.equal(a.round.id,b.round.id,why);assert.equal(a.round.key,b.round.key,why);assert.equal(a.round.host,b.round.host,why);assert.equal(a.round.list,b.round.list,why);assert(a.round.in&&b.round.in,why+': not in it');assert(Math.abs(a.round.t-b.round.t)<2.2,why+': the clocks')}
      for(const [p,q,z] of [[a,b],[b,a]])assert(far(p.b[p.me],q.b[p.me])<2.2,why+`: ${q.me} sees ${p.me} ${far(p.b[p.me],q.b[p.me]).toFixed(1)} m beside`);return [a,b]
    }
    // In the middle of a film nobody walks, and no film is longer than some seconds.
    async function walks(why){for(const p of pages){const from=(await look(p));let d=0;for(const k of ['KeyW','KeyS','KeyA','KeyD','KeyW','KeyS','KeyA','KeyD','KeyW','KeyS']){await push(p,k,900);d=Math.max(d,far((await look(p)).b[from.me],from.b[from.me]));if(d>.7)break}assert(d>.7,`${why}: ${from.me} cannot walk, ${from.act} ${from.busy} ${JSON.stringify(from.round)}`)}}
    step='two of them come';const girl=await guest('Аня',0,0),dog=await guest('Папа',1,1);await wait(2500);await same('at the beginning');say('both are there');
    for(const seconds of [15,60])if(parts.includes(String(seconds)))for(const who of [dog,girl]){
      step=who.who+' is offline for '+seconds+' s';const name=await round(girl,dog);say(step+', round',name);await roam(3000);
      await who.context_.setOffline(true);const t=Date.now();await roam(Math.min(seconds-1,9)*1000);const alone=await Promise.all(pages.map(look));console.log('     meanwhile',JSON.stringify(alone.map(q=>[q.me,q.round,q.live,q.tip])));
      const stays=alone[pages.indexOf(who)?0:1];assert(stays.round,'the round of who has stayed is over');await walks('meanwhile');await shot(who,'offline-'+seconds+'-'+pages.indexOf(who));
      await wait(Math.max(0,seconds*1000-(Date.now()-t)));await who.context_.setOffline(false);const back=Date.now();
      await who.waitForFunction(()=>liliTest.outing.debug().crew.view().some(q=>q.live&&!q.me),null,{timeout:12000});say('sees the other again after '+((Date.now()-back)/1000).toFixed(1)+' s');
      await roam(Math.max(0,8500-(Date.now()-back)));await same(step);await walks(step);await shot(who,'back-'+seconds+'-'+pages.indexOf(who))
    }
    if(parts.includes('hang'))for(const seconds of [8,20]){
      step='the Wi-Fi hangs for '+seconds+' s';const name=await round(girl,dog);say(step+', round',name);await roam(3000);wifi.hang(true);const t=Date.now();await roam((seconds-1)*1000);const alone=await Promise.all(pages.map(look));console.log('     meanwhile',JSON.stringify(alone.map(q=>[q.me,q.round,q.live,q.tip])));
      await wait(Math.max(0,seconds*1000-(Date.now()-t)));wifi.hang(false);const back=Date.now();for(const p of pages)await p.waitForFunction(()=>liliTest.outing.debug().crew.view().some(q=>q.live&&!q.me),null,{timeout:12000});say('both see each other after '+((Date.now()-back)/1000).toFixed(1)+' s');
      await roam(Math.max(0,8500-(Date.now()-back)));await same(step);await walks(step)
    }
    if(parts.includes('cut')){
      step='the host cuts the line four times';const name=await round(girl,dog);say(step+', round',name);for(let i=0;i<4;i++){await roam(4000);wifi.cut()}
      const back=Date.now();await wait(400);for(const p of pages)await p.waitForFunction(()=>liliTest.outing.debug().crew.view().some(q=>q.live&&!q.me),null,{timeout:12000});await roam(Math.max(0,8500-(Date.now()-back)));await same(step);await walks(step)
    }
    if(parts.includes('change')){
      step='a new line beside the old one';const name=await round(girl,dog);say(step+', round',name);const was=pages.map(p=>p.lines);let blind=0;
      for(let i=0;i<50;i++){await roam(500);const [a,b]=await Promise.all(pages.map(look));if(!a.live.length||!b.live.length||!a.round!==!b.round||a.round&&a.round.host!==b.round.host)blind++}
      say('new lines:',pages.map((p,i)=>p.lines-was[i]).join(),'looks without the other:',blind);assert(pages.every((p,i)=>p.lines>was[i]),'nobody has changed his line');assert(!blind,'they lose each other '+blind+' times');await same(step);await walks(step)
    }
    if(parts.includes('server')){
      step='the server starts anew';const name=await round(girl,dog);say(step+', round',name);await roam(2500);await stop(servers[0]);await roam(3000);servers[0]=await server(0);const back=Date.now();
      for(const p of pages)await p.waitForFunction(()=>liliTest.outing.debug().crew.view().some(q=>q.live&&!q.me),null,{timeout:20000});say('both see each other after '+((Date.now()-back)/1000).toFixed(1)+' s');await roam(9000);await same(step);await walks(step)
    }
    if(parts.includes('redis')&&both){
      step='Redis does not answer';const name=await round(girl,dog);say(step+', round',name);await roam(2500);redis.kill('SIGSTOP');await roam(20000);await walks(step);const alone=await Promise.all(pages.map(look));console.log('     meanwhile',JSON.stringify(alone.map(q=>[q.me,q.round,q.live,q.tip])));
      redis.kill('SIGCONT');const back=Date.now();for(const p of pages)await p.waitForFunction(()=>liliTest.outing.debug().crew.view().some(q=>q.live&&!q.me),null,{timeout:30000});say('both see each other after '+((Date.now()-back)/1000).toFixed(1)+' s');await roam(9000);await same(step);await walks(step)
    }
    assert.equal(errors.length,0,errors.join('\n'));say('PASS · yard storm,',both?'two servers':'one server')
  }catch(e){console.error('FAIL at «'+step+'»',e.message,'\n'+errors.join('\n'));for(const [i,p] of pages.entries()){if(shots)await p.screenshot({path:shots+'/fail-'+i+'.jpg',type:'jpeg',quality:84}).catch(()=>{})}process.exitCode=1}
  finally{if(browser)await browser.close().catch(()=>{});if(redis)redis.kill('SIGCONT');wifi.cut();if(wifi.server)wifi.server.close();for(const c of kids)c.kill('SIGTERM');await wait(400);for(const c of kids)c.kill('SIGKILL');rmSync(folder,{recursive:true,force:true})}
})();
