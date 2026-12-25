// «Тише едешь» and «Горячая картошка» in two real browsers through the lobby: the call and «Играю!», both hear the
// same song and see the potato in the same hands, everything put back. Debug build, about two minutes.
//   BASE=http://127.0.0.1:4175/ SEASON=winter SHOTS=/folder DUO=1,0 node tests/yard-party.cjs
const {chromium}=require('./browser.cjs'),assert=require('node:assert/strict');
const base=process.env.BASE||'http://127.0.0.1:4175/',shots=process.env.SHOTS,season=process.env.SEASON||'summer',duo=(process.env.DUO||'1,0').split(',').map(Number),heroes=['girl','dog','cat','red'];
const home=Array.from({length:32},()=>'0123456789abcdef'[Math.floor(Math.random()*16)]).join('');
(async()=>{
  const browser=await chromium.launch({args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']}),errors=[];let step='start';
  const wait=ms=>new Promise(r=>setTimeout(r,ms));
  async function guest(name,size,address){
    const c=await browser.newContext({viewport:{width:size[0],height:size[1]},deviceScaleFactor:1,isMobile:true,hasTouch:true}),p=await c.newPage();
    p.on('pageerror',e=>errors.push(name+': '+(e.stack||e.message)));p.on('console',m=>{if(m.type()==='error'||/WebGL: INVALID/.test(m.text()))errors.push(name+': '+m.text())});
    p.setDefaultTimeout(20000);await p.addInitScript(s=>localStorage.setItem('lili.3d.season',s),season);await p.goto(address);await p.waitForFunction(()=>window.liliTest&&document.getElementById('loading').hidden,null,{timeout:60000});p.who=name;return p
  }
  const shot=async(p,n)=>{if(shots)await p.screenshot({path:shots+'/duo-'+n+'.jpg',type:'jpeg',quality:86})};
  const inYard=p=>p.waitForFunction(()=>document.getElementById('hud').classList.contains('yard')&&!document.getElementById('yard-fade').classList.contains('on')&&!liliTest.outing.busy()&&liliTest.outing.debug().walk,null,{timeout:60000});
  const round=(p,key,t=0,limit=30000)=>p.waitForFunction(([key,t])=>{const r=liliTest.outing.debug().walk.games.rounds.now();return r&&r.key===key&&r.t>=t},[key,t],{timeout:limit});
  const see=(p,name)=>p.evaluate(name=>{const g=liliTest.outing.debug().walk.games.find(name),n=g.now;return {on:n.on,key:n.key,n:n.n,stage:n.stage,t:n.t,holder:n.holder,at:g.kids.map(c=>c.on&&c.body?[c.body.x,c.body.z]:null)}},name);
  // A child of flesh and code: walks while he sings, throws when it is hot.
  const child=p=>p.evaluate(()=>{const w=liliTest.outing.debug().walk;window.__child=setInterval(()=>{
    const g=w.games.find('statue'),q=w.games.find('potato'),key=(k,on)=>window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code:k,key:k,bubbles:true}));
    if(g.now.on&&g.now.key==='run'){const go=g.sings()&&g.now.t<g.song().sing-.15;if(go!==window.__go)key('ArrowUp',window.__go=go);if(!go&&g.sings())g.pose()}
    else{if(window.__go)key('ArrowUp',window.__go=false);if(q.now.on&&q.now.key==='run'){const m=q.mine();if(m&&q.holds(m)&&q.now.born>.9)q.press();if(m&&q.now.air&&q.now.air.kind===1&&q.now.air.to===m.i&&q.now.air.t<.15&&Math.random()<.5)q.press()}}},50)});
  const free=async P=>{for(const p of P)await p.waitForFunction(()=>!liliTest.outing.debug().walk.games.rounds.now(),null,{timeout:30000});for(const p of P){const o=await p.evaluate(()=>{const w=liliTest.outing.debug().walk;return [w.games.busy(),[w.girl,w.dog,w.cat,w.mate].some(b=>b&&b.fun&&(b.fun.statue||b.fun.potato))]});assert.deepEqual(o,[false,false],'somebody is still held')}};
  try{
    const P=await Promise.all([guest('Папа',[1024,768],base+'#yard='+home),guest('Соня',[390,844],base+'#yard='+home)]);step='the lobby';
    for(const [i,p] of P.entries()){
      if(!await p.evaluate(()=>liliTest.social.showing()))await p.tap('#duo');
      if(await p.locator('#lobby-ask').isVisible()){await p.fill('#lobby-name',p.who);await p.tap('#lobby-ask .lobby-yellow')}
      const n=[2,0,1,3][duo[i]],seat=p.locator('#lobby-seats .lobby-seat').nth(n);await p.waitForFunction(n=>document.querySelectorAll('.lobby-seat')[n].dataset.state==='free',n);await seat.tap();await inYard(p)
    }
    await wait(1500);await Promise.all(P.map(child));
    for(const name of ['statue','potato']){
      step=name;assert(await P[0].evaluate(n=>liliTest.outing.debug().walk.games.rounds.start(n),name));await wait(900);assert.equal(await P[1].evaluate(()=>liliTest.outing.debug().walk.action().id),'round-join');await P[1].tap('#yard-act');
      await Promise.all(P.map(p=>round(p,'run',6)));let same=0;
      for(let i=0;i<12;i++){
        await wait(1000);const [a,b]=await Promise.all(P.map(p=>see(p,name)));if(a.n===b.n&&a.stage===b.stage)same++;
        a.at.forEach((q,k)=>{if(q&&b.at[k])assert(Math.hypot(q[0]-b.at[k][0],q[1]-b.at[k][1])<2.6,heroes[k]+' is somewhere else')});
        if(i===3||i===9)for(const k of [0,1])await shot(P[k],name+'-'+season+'-'+i+'-'+heroes[duo[k]])
      }
      console.log(name+': '+same+' of 12 looks the same');assert(same>=8,'they see different things: '+same);
      step=name+' end';await P[0].evaluate(()=>{const r=liliTest.outing.debug().walk.games.rounds.now();r.t=r.len-1.2});await Promise.all(P.map(p=>round(p,'best',1.7)));for(const k of [0,1])await shot(P[k],name+'-'+season+'-best-'+heroes[duo[k]]);await free(P);await wait(800)
    }
    assert.deepEqual(errors,[]);console.log('PASS · «Тише едешь» and «Горячая картошка» with two players ('+season+')')
  }catch(e){console.error('at «'+step+'»',e.message,errors.slice(0,4));process.exitCode=1}
  await browser.close()
})();
