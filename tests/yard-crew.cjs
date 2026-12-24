// Four browsers in one yard, through the lobby «Кто играет?» and a real server:
// names, taken places, who sees whom and where, a ride, snow, a move to another
// hero, leaving and coming back. Real time, debug build, about a minute.
//   BASE=http://127.0.0.1:4175/ ENGINE=webkit SHOTS=/folder node tests/yard-crew.cjs
const {chromium,webkit}=require('./browser.cjs'),assert=require('node:assert/strict');
const base=process.env.BASE||'http://127.0.0.1:4175/',shots=process.env.SHOTS,kind=process.env.ENGINE==='webkit'?webkit:chromium;
const heroes=['girl','dog','cat','red'];
// A family of its own for every run: nobody sits there from the last time.
const home=Array.from({length:32},()=>'0123456789abcdef'[Math.floor(Math.random()*16)]).join('');
(async()=>{
  const browser=await kind.launch(kind===chromium?{args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']}:{});
  const errors=[],all={};let step='start';
  const wait=ms=>new Promise(r=>setTimeout(r,ms));
  async function guest(name,size,address=base+'#yard='+home){
    const context=await browser.newContext({viewport:{width:size[0],height:size[1]},deviceScaleFactor:1,isMobile:true,hasTouch:true}),p=await context.newPage();
    p.on('pageerror',e=>errors.push(name+': '+(e.stack||e.message)));p.on('console',m=>{if(m.type()==='error')errors.push(name+': '+m.text())});
    p.setDefaultTimeout(15000);await p.goto(address);await p.waitForFunction(()=>window.liliTest&&document.getElementById('loading').hidden);
    p.who=name;return p
  }
  const shot=async(p,name)=>{if(shots)await p.screenshot({path:shots+'/four-'+name+'.jpg',type:'jpeg',quality:86})};
  const seat=(p,h)=>p.locator('#lobby-seats .lobby-seat').nth([2,0,1,3][h]);
  const inYard=p=>p.waitForFunction(()=>document.getElementById('hud').classList.contains('yard')&&!document.getElementById('yard-fade').classList.contains('on')&&!liliTest.outing.busy()&&liliTest.outing.party());
  async function join(p,h){
    if(!await p.evaluate(()=>liliTest.social.showing()))await p.tap('#duo');
    if(await p.locator('#lobby-ask').isVisible()){await p.fill('#lobby-name',p.who);await p.tap('#lobby-ask .lobby-yellow')}
    await p.waitForFunction(i=>document.querySelectorAll('.lobby-seat')[i].dataset.state==='free',[2,0,1,3][h]);
    await seat(p,h).tap();await inYard(p);all[heroes[h]]=p
  }
  const state=p=>p.evaluate(()=>{const o=liliTest.outing.debug(),w=o.walk,c=o.crew,b={};
    for(const h of ['girl','dog','cat','red']){const a=c.body(h);b[h]=[a.x,a.y,a.z]}
    return {me:c.me(),live:c.view().filter(q=>q.busy).map(q=>q.hero+':'+q.name),owners:['girl','dog','cat','red'].map(c.owner),bodies:b,on:w.tom.on,mate:w.mate.on,den:!!w.tom.den,mateDen:!!(w.mate&&w.mate.den),season:o.season,act:w.act,
      tags:Array.from(document.querySelectorAll('#crew-tags b')).filter(e=>e.style.visibility!=='hidden').map(e=>e.textContent),
      faces:['yard-swap','yard-cat','yard-red'].map(id=>{const e=document.getElementById(id);return e.hidden?'':e.getAttribute('aria-label')})}});
  const far=(a,b)=>Math.hypot(a[0]-b[0],a[2]-b[2]);
  // Put a player somewhere: a walk through the whole yard would take too long here.
  const put=(p,x,z)=>p.evaluate(([x,z])=>{const w=liliTest.outing.debug().walk,a=w.lead();a.x=x;a.z=z},[x,z]);
  const push=async(p,keys,ms)=>{for(const k of keys)await p.keyboard.down(k);await wait(ms);for(const k of keys)await p.keyboard.up(k)};
  async function agree(limit=.5){
    await wait(900);const names=Object.keys(all),got={};
    await Promise.all(names.map(async n=>{got[n]=await state(all[n])}));
    for(const a of names)for(const b of names){const d=far(got[a].bodies[b],got[b].bodies[b]);assert(d<limit,a+' sees '+b+' '+d.toFixed(2)+' m away from his place')}
    return got
  }
  try{
    const P=await Promise.all([guest('Папа',[1024,768]),guest('Тома',[1024,768]),guest('Аня',[844,390]),guest('Мама',[390,844])]);
    const [dad,kid,cousin,mum]=P;
    step='the first one';await join(kid,1);let s=await state(kid);assert(s.me==='dog'&&s.live.length===0,JSON.stringify(s));
    step='the lobby shows her';assert(await dad.evaluate(()=>liliTest.social.showing()),'the link does not open the lobby');await dad.waitForFunction(()=>/Тома/.test(document.getElementById('lobby-seats').textContent));await shot(dad,'lobby');
    // A taken place answers, but does not let in.
    await dad.fill('#lobby-name','Папа');await dad.tap('#lobby-ask .lobby-yellow');await seat(dad,1).tap({force:true});await wait(300);assert(await dad.evaluate(()=>liliTest.social.showing()));
    step='two cats and the girl';await join(dad,2);await Promise.all([join(cousin,3),join(mum,0)]);
    s=await agree();assert.deepEqual(s.dog.owners,heroes);assert.equal(s.dog.live.length,3);assert(s.cat.live.includes('dog:Тома')&&s.dog.live.includes('red:Аня'),JSON.stringify(s.cat.live));
    for(const h of heroes)await shot(all[h],h+'-start');
    step='everybody walks';
    await Promise.all([push(kid,['KeyW'],1600),push(dad,['KeyA'],1100),push(cousin,['KeyD'],900),push(mum,['KeyW'],700)]);s=await agree();
    for(const h of heroes)await shot(all[h],h+'-walk');
    step='a ride on a friend';
    const d=s.dog.bodies.dog;await put(dad,d[0]+1,d[2]);await wait(400);
    assert(await dad.evaluate(()=>{const w=liliTest.outing.debug().walk;return w.play('guest',w.tom.mount)}));await wait(2200);
    s=await agree();assert(s.cat.on&&s.dog.on&&s.girl.on&&s.red.mate,JSON.stringify(s.cat));
    await push(kid,['KeyW'],1200);s=await agree();assert(far(s.girl.bodies.cat,s.girl.bodies.dog)<.4,'he fell off');await shot(kid,'ride');await shot(mum,'ride-girl');
    // A meow on her back asks for a jump.
    await dad.tap('#jump');let up=0;for(let i=0;i<14;i++){up=Math.max(up,(await state(kid)).bodies.dog[1]);await wait(60)}assert(up>.2,'no jump: '+up);
    step='voices';await kid.tap('#woof');await mum.tap('#woof');await wait(500);
    // She turns round to Lili: names hang only over those whom the lens shows.
    step='portraits';await mum.evaluate(()=>{const o=liliTest.outing.debug(),g=o.walk.girl,d=o.walk.dog;o.yard.aim(Math.atan2(d.x-g.x,d.z-g.z))});await wait(400);s=await state(mum);assert(s.faces.every(f=>/^Бежать/.test(f)),JSON.stringify(s.faces));assert(s.tags.length>0,'no names over heads');
    step='another hero';
    await dad.evaluate(()=>{const w=liliTest.outing.debug().walk;w.play('guest',w.tom.offers().find(o=>/Слезть/.test(o.label)).scene)});await wait(1400);
    await mum.tap('#pause');await mum.tap('#yard-crew');await wait(300);await shot(mum,'who');assert(await mum.evaluate(()=>liliTest.social.showing()));
    // While she looks at the list the others go on.
    await push(kid,['KeyD'],500);await agree();
    await mum.tap('#lobby-close');await wait(300);await mum.tap('#pause');await mum.tap('#home');
    delete all.girl;await wait(500);s=await agree();assert.equal(s.dog.owners[0],'dog','nobody leads the girl');
    step='she comes back as herself';await join(mum,0);s=await agree();assert.deepEqual(s.cat.owners,heroes);
    step='Lili goes home';
    const flat=p=>p.evaluate(()=>{const s=liliTest.state,c=liliTest.chase.debug();return {mode:s.mode,bot:c.bot,channel:c.channel,me:[s.p.x,s.p.y,s.p.z],other:s.other&&[s.other.x,s.other.y,s.other.z],room:s.room,tip:document.getElementById('tip').textContent}});
    const inFlat=p=>p.waitForFunction(()=>liliTest.chase.visiting()&&!liliTest.outing.busy()&&!document.getElementById('yard-fade').classList.contains('on'));
    // Since 1.13 everybody has a way in, the girl and Ryzhik too; what they do there is in home-four.cjs.
    for(const p of [mum,cousin]){await p.tap('#pause');assert(await p.locator('#yard-leave').isVisible(),'no way home for '+p.who);await p.tap('#resume')}
    await kid.tap('#pause');await kid.tap('#yard-leave');await inFlat(kid);delete all.dog;await wait(700);
    await mum.waitForFunction(()=>liliTest.outing.debug().crew.view().some(q=>q.hero==='dog'&&q.busy&&q.inside));
    s=await agree();assert.deepEqual(s.girl.owners,['girl','girl','cat','red'],'nobody leads Lili in the yard');assert(s.girl.faces.includes('Тома дома'),JSON.stringify(s.girl.faces));await shot(mum,'inside');
    let f=await flat(kid);assert(!f.bot&&f.mode==='chase','alone at home Lili waits for a cat who is not there '+JSON.stringify(f));
    // Winter does not live there, and the girl walks in the yard with her player.
    assert.deepEqual(await kid.evaluate(()=>liliTest.party.house().present()),['dog']);await wait(1500);await shot(kid,'home-alone');
    step='Winter comes home too';
    await dad.tap('#pause');await dad.tap('#yard-leave');await inFlat(dad);delete all.cat;
    for(const p of [kid,dad])await p.waitForFunction(()=>liliTest.party.house().paired()&&!liliTest.chase.debug().bot);
    await push(kid,['KeyW'],900);await wait(600);
    f=[await flat(kid),await flat(dad)];assert(far(f[0].me,f[1].other)<.25&&far(f[1].me,f[0].other)<.25,'they do not see each other at home '+JSON.stringify(f));
    await shot(kid,'home-dog');await shot(dad,'home-cat');
    // A pause of one does not stop the other at home either.
    await dad.tap('#pause');const was=(await flat(kid)).me;await push(kid,['KeyS'],700);assert(far(was,(await flat(kid)).me)>.5,'a pause of Winter holds Lili');await dad.tap('#resume');
    step='clean paws';
    for(const p of [kid,dad])await p.evaluate(()=>{liliTest.gotoRoom('bath')});await wait(5500);await shot(kid,'home-bath');f=await flat(kid);assert.equal(f.room,'bath',JSON.stringify(f));
    step='back into the yard';
    await kid.evaluate(()=>{const s=liliTest.state;liliTest.gotoRoom('hall');Object.assign(s.p,{x:0,z:4});});await wait(500);await shot(kid,'home-door');await kid.tap('#go-out');await inYard(kid);all.dog=kid;
    // Lili is out with her player: nobody plays on with a Lili one cannot see.
    await dad.waitForFunction(()=>!liliTest.party.house().here('dog')&&!liliTest.party.house().paired()&&!liliTest.chase.debug().bot);
    await dad.evaluate(()=>{Object.assign(liliTest.state.p,{x:0,z:4})});await wait(400);await dad.tap('#go-out');await inYard(dad);all.cat=dad;
    s=await agree();for(const h of heroes)assert.deepEqual(s[h].owners,heroes,h+JSON.stringify(s[h].owners));
    step='his tablet falls asleep';
    await dad.context().close();delete all.cat;await wait(1500);
    await kid.waitForFunction(()=>!liliTest.outing.debug().crew.view().some(q=>q.hero==='cat'&&q.busy),null,{timeout:26000});s=await agree();
    step='own yard';
    await cousin.tap('#pause');await cousin.tap('#yard-crew');await cousin.tap('#lobby-own');await seat(cousin,1).tap();await wait(600);await inYard(cousin);delete all.red;
    s=await state(cousin);assert(s.me==='dog'&&s.live.length===0,JSON.stringify(s));await shot(cousin,'own');
    s=await agree();assert(s.dog.live.length===1);
    step='back to the friends';
    await cousin.tap('#pause');await cousin.tap('#yard-crew');await cousin.waitForFunction(()=>!document.getElementById('lobby-tabs').hidden);await shot(cousin,'tabs');
    await cousin.locator('#lobby-tabs button').first().tap();await seat(cousin,2).tap();await wait(600);await inYard(cousin);all.cat=cousin;
    s=await agree();assert.deepEqual(s.dog.owners.slice(0,3),heroes.slice(0,3));
    // Two tap the same free portrait in one moment: one gets the hero, for the other one it shakes its head and has a lock, and a free one glows.
    step='two for one portrait';
    const portrait=p=>p.evaluate(()=>{const b=['yard-swap','yard-cat','yard-red'].map(id=>document.getElementById(id)).filter(b=>b.innerHTML.includes('cat-ryzhik'))[0];b.click();return b.id});
    await Promise.all([portrait(mum),portrait(kid)]);
    const shut=p=>p.waitForFunction(()=>{const b=document.querySelector('#hud button.shut');return b&&b.querySelector('em svg')&&b.offsetWidth>30&&document.querySelectorAll('#hud button.offered').length>0&&/играют/.test(document.getElementById('tip').textContent)},null,{timeout:5000}).then(()=>shot(p,'shut')).then(()=>p,()=>null);
    const late=(await Promise.all([shut(mum),shut(kid)])).filter(Boolean);assert.equal(late.length,1,'told that he is taken: '+late.length);
    await late[0].waitForFunction(()=>!document.querySelector('#hud button.shut,#hud button.offered,#hud button em'));
    s=[await state(mum),await state(kid)].map(q=>q.me).sort().join();assert(s==='dog,red'||s==='girl,red',s);
    assert.equal(errors.length,0,errors.join('\n'));
    console.log('PASS · four players in one yard,',kind===webkit?'WebKit':'Chromium')
  }catch(e){
    console.error('FAIL at «'+step+'»',e.message,'\n'+errors.join('\n'));
    if(shots)for(const h in all)await shot(all[h],'fail-'+h).catch(()=>{});
    process.exitCode=1
  }finally{await browser.close()}
})();
