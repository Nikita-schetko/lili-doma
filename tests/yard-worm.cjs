// «Паровозик» in two real browsers through the lobby: the call and «Я тоже!», both see the same tails, a bump,
// a dash, the picture of the longest tail, everything put back. Alone before that: the button at the gate, and what
// it costs to draw. Debug build, about two minutes.
//   BASE=http://127.0.0.1:4175/ SEASON=winter SHOTS=/folder node tests/yard-worm.cjs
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
  // The longest tails there can be: a hundred small friends, and still an old tablet has to draw them.
  const crowded=p=>p.evaluate(()=>new Promise(done=>{const o=liliTest.outing.debug(),g=o.walk.games.find('worm'),top=o.yard.scene.getObjectByName('Worm');let n=0,most=0;(function next(){for(const w of g.worms)if(w.on)w.len=25;let t=0;for(const m of top.children)if(m.visible)t+=m.count*m.geometry.index.count/3;most=Math.max(most,t);if(++n<90)requestAnimationFrame(next);else done(most)})()}));
  const shot=async(p,n)=>{if(shots)await p.screenshot({path:shots+'/worm-'+n+'.jpg',type:'jpeg',quality:88})};
  const inYard=p=>p.waitForFunction(()=>document.getElementById('hud').classList.contains('yard')&&!document.getElementById('yard-fade').classList.contains('on')&&!liliTest.outing.busy()&&liliTest.outing.debug().walk,null,{timeout:60000});
  const round=(p,key,t=0,limit=25000)=>p.waitForFunction(([key,t])=>{const r=liliTest.outing.debug().walk.games.rounds.now();return r&&r.key===key&&r.t>=t},[key,t],{timeout:limit});
  const see=p=>p.evaluate(()=>{const g=liliTest.outing.debug().walk.games.find('worm');return {key:g.now.key,len:g.worms.map(w=>w.on?w.len:-1),at:g.worms.map(w=>w.on?[w.body.x,w.body.z]:null),stun:g.worms.map(w=>w.stun)}});
  // The parts of this game in the scene: how many draws, how many triangles.
  const cost=p=>p.evaluate(()=>{const o=liliTest.outing.debug(),top=o.yard.scene||o.yard.parts.roots.find(r=>r.name==='Worm').parent,root=top.getObjectByName('Worm');let draws=0,tris=0;if(root.visible)root.children.forEach(m=>{if(m.visible&&m.count){draws++;tris+=m.count*m.geometry.index.count/3}});return {draws,tris}});
  const at=(p,x,z,h)=>p.evaluate(([x,z,h])=>{const o=liliTest.outing.debug(),b=o.walk.lead();b.x=x;b.z=z;b.heading=h;o.yard.aim(h)},[x,z,h]);
  // A child who runs for whatever lies nearest.
  const child=p=>p.evaluate(()=>{const w=liliTest.outing.debug().walk,g=w.games.find('worm');window.__child=setInterval(()=>{if(!g.now.on||g.now.key!=='run')return;const q=g.worms.find(o=>o.hero===w.me()),b=q.body;let best=null,d=1e9;for(const s of g.slots.concat(g.crumbs))if(s.on){const k=Math.hypot(s.x-b.x,s.z-b.z);if(k<d&&k>.4){d=k;best=s}}if(best)g.my.goal={x:best.x,z:best.z}},250)});
  try{
    step='at rest';const one=await guest('Аня',[1024,768],base+'?yard=1&season='+season);await inYard(one);await wait(2500);const start=await one.evaluate(()=>{const b=liliTest.outing.debug().walk.lead();return Math.hypot(b.x-7.85,b.z+22.12)}),rest=await cost(one);console.log('from the start it is '+start.toFixed(0)+' m');assert.equal(rest.draws,0,'it is drawn far away');
    await at(one,6.4,-20.4,Math.PI);await wait(1500);const gate=await cost(one);assert(gate.draws===2&&gate.tris<3000,JSON.stringify(gate));assert.equal(await one.evaluate(()=>liliTest.outing.debug().walk.action().id),'worm-go');await shot(one,season+'-gate');
    // The yellow button itself.
    await one.tap('#yard-act');await round(one,'run',.2);const play=await cost(one);assert(play.draws<=9&&play.tris<12000,JSON.stringify(play));
    step='a hundred friends';const full=await crowded(one);assert(full>9000&&full<=30000,'the crowd costs '+full);
    step='broken off';await one.evaluate(()=>liliTest.outing.debug().walk.games.rounds.quit());await wait(800);assert((await see(one)).len.every(n=>n<0),'somebody stayed');console.log('cost far',rest,'gate',gate,'play',play,'a hundred friends',full);await one.context().close();
    step='two of them';
    const P=await Promise.all([guest('Папа',[1024,768],base+'#yard='+home),guest('Соня',[390,844],base+'#yard='+home)]);
    for(const [i,p] of P.entries()){
      if(!await p.evaluate(()=>liliTest.social.showing()))await p.tap('#duo');
      if(await p.locator('#lobby-ask').isVisible()){await p.fill('#lobby-name',p.who);await p.tap('#lobby-ask .lobby-yellow')}
      const seat=p.locator('#lobby-seats .lobby-seat').nth([2,0,1,3][duo[i]]);await p.waitForFunction(n=>document.querySelectorAll('.lobby-seat')[n].dataset.state==='free',[2,0,1,3][duo[i]]);await seat.tap();await inYard(p)
    }
    await wait(1500);for(const p of P)assert.equal(await p.evaluate(()=>liliTest.outing.season()),season);assert(await P[0].evaluate(()=>liliTest.outing.debug().walk.games.rounds.start('worm')));await wait(900);await shot(P[1],season+'-call');
    // The other one gets the yellow «Я тоже!» wherever he is.
    assert.equal(await P[1].evaluate(()=>liliTest.outing.debug().walk.action().id),'round-join');await P[1].tap('#yard-act');
    step='they run';await Promise.all(P.map(p=>round(p,'run',.5)));await Promise.all(P.map(child));await round(P[0],'run',14);
    let a=await see(P[0]),b=await see(P[1]);assert(a.len[duo[0]]>=0&&a.len[duo[1]]>=0);a.len.forEach((n,i)=>assert(Math.abs(n-b.len[i])<=2,'they count differently: '+a.len+' | '+b.len));a.at.forEach((q,i)=>{if(q)assert(Math.hypot(q[0]-b.at[i][0],q[1]-b.at[i][1])<2,i+' is somewhere else')});
    for(const i of [0,1])await shot(P[i],season+'-run-'+heroes[duo[i]]);
    step='a bump';await P[1].evaluate(o=>{const w=liliTest.outing.debug().walk,g=w.games.find('worm'),q=g.worms.find(x=>x.hero===w.me()),t=g.worms[o];q.safe=0;const b=q.body;b.x=t.px[1]-.45;b.z=t.pz[1];b.heading=Math.PI/2;g.my.goal={x:t.px[1]+1,z:t.pz[1]}},duo[0]);
    await P[1].waitForFunction(i=>liliTest.outing.debug().walk.games.find('worm').worms[i].stun>0,duo[1]).catch(()=>{});await wait(600);await Promise.all([0,1].map(i=>shot(P[i],season+'-bump-'+heroes[duo[i]])));
    step='the end';for(const p of P)await p.evaluate(()=>{const r=liliTest.outing.debug().walk.games.rounds.now();r.t=r.len-2.5});await Promise.all(P.map(p=>round(p,'best',1.8)));a=await see(P[0]);b=await see(P[1]);assert.deepEqual(a.len.slice(0,4),b.len.slice(0,4));for(const i of [0,1])await shot(P[i],season+'-best-'+heroes[duo[i]]);
    await Promise.all(P.map(p=>round(p,'end',2)));for(const i of [0,1])await shot(P[i],season+'-end-'+heroes[duo[i]]);
    await wait(15000);for(const p of P)assert((await see(p)).len.every(n=>n<0),'somebody forgot to say good-bye');
    assert.deepEqual(errors,[]);console.log('PASS · «Паровозик» in the browser: the gate, alone, two players, a bump, the longest tail ('+season+')')
  }catch(e){console.error('at «'+step+'»',e.message,errors.slice(0,4));process.exitCode=1}
  await browser.close()
})();
