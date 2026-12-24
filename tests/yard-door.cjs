// Home and out again with a finger, a stick held all the time and the map, in a real browser,
// in real time. BASE, SHOTS as in yard-front.cjs, SIZE=390x844, SEASON=winter,
// ENGINE=webkit. Debug build.
const {webkit,chromium}=require('./browser.cjs'),assert=require('node:assert/strict');
const base=process.env.BASE||'http://127.0.0.1:4175/',shots=process.env.SHOTS,season=process.env.SEASON||'summer',[w,h]=(process.env.SIZE||'1024x768').split('x').map(Number);
const kind=process.env.ENGINE==='webkit'?webkit:chromium;
const wait=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
  const browser=await kind.launch(kind===chromium?{args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']}:{}),errors=[];let step='start',p;
  try{
    p=await (await browser.newContext({viewport:{width:w,height:h},deviceScaleFactor:1,isMobile:true,hasTouch:true})).newPage();
    p.on('pageerror',e=>errors.push(e.stack||e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});p.setDefaultTimeout(25000);
    const shot=async name=>{if(shots)await p.screenshot({path:shots+'/door-'+season+'-'+name+'.jpg',type:'jpeg',quality:86})};
    const state=()=>p.evaluate(()=>{
      const o=liliTest.outing,s=liliTest.state,yard=document.getElementById('hud').classList.contains('yard'),d=yard&&o.debug().walk;
      return {yard,busy:o.busy(),mode:s.mode,x:yard?d.lead().x:s.p.x,z:yard?d.lead().z:s.p.z,phase:yard?d.games.find('door').phase():s.door.phase,going:!!d&&d.games.find('door').going(),open:yard?d.games.find('door').open():s.door.open}});
    const until=async(what,f,ms=20000)=>{for(const end=Date.now()+ms;Date.now()<end;await wait(60)){const q=await state();if(f(q))return q}assert.fail(what+' '+JSON.stringify(await state()))};
    const flat=()=>until('not at home',q=>!q.yard&&!q.busy&&q.mode==='free'&&!q.phase),yard=()=>until('not in the yard',q=>q.yard&&!q.busy&&!q.phase);
    const put=(x,z,tx,tz)=>p.evaluate(([x,z,tx,tz])=>{
      const {walk,yard}=liliTest.outing.debug(),a=Math.atan2(tx-x,tz-z);walk.stop();yard.skipIntro();
      Object.assign(walk.girl,{x,z,heading:a});Object.assign(walk.dog,{x:x+Math.cos(a)*.8,z:z-Math.sin(a)*.8,y:.018,heading:a});yard.settle();yard.aim(a)},[x,z,tx,tz]);
    const tap=async(x,y,z)=>{const v=await p.evaluate(([x,y,z])=>{const v=liliTest.outing.debug().yard.project(x,y,z);return [v.x,v.y,v.front]},[x,y,z]);assert(v[2]&&v[0]>0&&v[0]<w&&v[1]>0&&v[1]<h,'off the screen '+v);await p.touchscreen.tap(v[0],v[1])};
    await p.goto(base+'?yard=1&season='+season);await p.waitForFunction(()=>window.liliTest);await yard();

    // From half way over the yard: the picture that floats there, the sign, a signpost.
    step='the picture over the door';await put(-1,-8,-12.3,-10);await wait(700);await shot('mark');
    const r=await p.evaluate(()=>{const e=Array.from(document.querySelectorAll('.friend-mark')).filter(e=>!e.hidden&&/home-icon/.test(e.innerHTML))[0],b=e&&e.firstChild.getBoundingClientRect();return b&&{x:b.left+b.width/2,y:b.top+b.height/2,width:b.width}});
    assert(r,'nothing floats over the door');assert(r.width>=28&&r.width<90,'its size '+r.width);await p.touchscreen.tap(r.x,r.y);await until('he does not go',q=>q.going||q.phase==='in',3000);await flat();await wait(700);await shot('hall');
    const at=await state();assert(Math.abs(at.x)<.6&&at.z>1.8&&at.z<4,'not on the mats '+JSON.stringify(at));

    // Out with the green button, and what one sees through the door is our landing: the lamp burns,
    // the lift has come to the fourth floor and waits with its doors shut.
    step='the green button';await p.evaluate(()=>{const s=liliTest.state;Object.assign(s.p,{x:.05,z:3.9});s.heading=0;s.yaw=Math.PI;s.resetCamera=true});
    await until('the door stays shut',q=>q.open>.95,4000);
    const stairs=()=>p.evaluate(()=>{const u=liliTest.world.scene.getObjectByName('HallDoor').material.userData;return {lamp:u.shine.value.x,apart:u.slide.value,floor:u.digit.value+1}});
    for(const end=Date.now()+6000;;await wait(80)){const q=await stairs();if(q.lamp>.95&&q.floor===4&&!q.apart)break;assert(Date.now()<end,'no landing behind the door '+JSON.stringify(q))}await shot('landing');
    await p.tap('#go-out');await yard();await wait(500);await shot('out');

    // Up on the stick all the time: through the door, and never back in by accident.
    step='held into the house';await put(-8.7,-10.4,-12.3,-10.4);await wait(300);await p.keyboard.down('ArrowUp');await until('he does not get in',q=>!q.yard,9000);await wait(2600);
    let q=await state();assert(!q.yard&&!q.busy&&q.z<3.4,'he does not go on indoors '+JSON.stringify(q));await p.keyboard.up('ArrowUp');await flat();
    step='held out of the house';await p.evaluate(()=>{const s=liliTest.state;Object.assign(s.p,{x:.05,z:3.4});s.heading=0;s.yaw=Math.PI;s.resetCamera=true});await wait(300);
    await p.keyboard.down('ArrowUp');await until('he does not get out',q=>q.yard,9000);
    // Pressed anew while the lens still looks at the door: up is out as soon as one has the say.
    await until('no film',q=>q.phase==='out'&&!q.busy,9000);await p.keyboard.up('ArrowUp');await p.keyboard.down('ArrowUp');await wait(4200);q=await state();await p.keyboard.up('ArrowUp');await shot('ran');
    assert(q.yard&&!q.phase&&q.x>-9.2,'he does not run into the yard '+JSON.stringify(q));

    // The sign itself, and the stick calls it off. The other way round the house: the signpost.
    step='the sign';await put(-5.4,-10,-12.3,-10.4);await wait(500);await tap(-11,2.95,-10.6);await until('the sign does not answer',q=>q.going||q.phase==='in',3000);
    await p.keyboard.down('ArrowDown');await until('steering does not call it off',q=>!q.going&&!q.phase,3000);await p.keyboard.up('ArrowDown');
    step='the signpost';await put(-12.2,47.6,-12.6,42.6);await wait(500);await shot('signpost');await tap(-12.3,1.56,42.5);await until('the signpost does not answer',q=>q.going,3000);
    // Nobody has to hit the middle of a word: the little house, the last letter, the foot of the
    // door, the bird house of the signpost and both ends of its board.
    const lying=async(what,x,z,to,spots)=>{for(const [name,...q] of spots){step=what+': '+name;await p.evaluate(()=>liliTest.outing.debug().walk.stop());await put(x,z,...to);await wait(350);await tap(...q);await until('no answer',r=>r.going||r.phase==='in',2500)}};
    await lying('the signpost',-12.2,46.6,[-12.6,42.6],[['house',-12.6,2.12,42.6],['roof',-12.6,2.42,42.6],['left end',-12.8,1.56,42.65],['right end',-11.75,1.56,42.25]]);
    await lying('the sign',-4.6,-10,[-12.3,-10.4],[['house',-11.02,3,-9.54],['last letter',-11.02,3,-11.5],['foot of the door',-12.9,.35,-10.4]]);
    step='the sign as Lili';await p.evaluate(()=>{const w=liliTest.outing.debug().walk;w.stop();w.swap('dog')});await lying('Lili',-6.2,-10,[-12.3,-10.4],[['the little house',-11.02,3,-9.54],['foot of the door',-12.9,.35,-10.4]]);
    await p.evaluate(()=>{const w=liliTest.outing.debug().walk;w.stop();w.swap('girl')});
    // The last part of the way is enough.
    step='the map';await p.evaluate(()=>liliTest.outing.debug().walk.stop());await put(-9,-6.6,-12,-9);await p.tap('#atlas');await wait(400);await shot('map');
    await p.evaluate(()=>{const e=Array.from(document.querySelectorAll('#map-view [data-zone],#map-view [data-task]')).filter(e=>/Домой/.test(e.textContent+(e.getAttribute('aria-label')||'')))[0];if(!e)throw Error('no «Домой» on the map');e.dispatchEvent(new MouseEvent('click',{bubbles:true}))});
    await until('the map does not lead home',q=>q.going||q.phase==='in'||!q.yard,3000);await flat();
    step='the pause';await p.evaluate(()=>{const s=liliTest.state;Object.assign(s.p,{x:.05,z:3.9});s.heading=0;s.yaw=Math.PI});await p.waitForFunction(()=>!document.getElementById('go-out').hidden);await p.tap('#go-out');await yard();await p.tap('#pause');await p.tap('#yard-leave');await flat();
    assert.deepEqual(errors,[]);console.log((kind===webkit?'WebKit ':'')+'PASS · the way home: a picture over the door, the sign, the signpost, the map, the pause, a held stick,',season,w+'×'+h)
  }catch(e){console.error('step:',step,'\n',e.stack||e,errors.slice(0,4).join('\n'));if(shots&&p)await p.screenshot({path:shots+'/door-fail.jpg',type:'jpeg'}).catch(()=>{});process.exitCode=1}
  finally{await Promise.race([browser.close(),wait(4000)]);process.exit()}
})();
