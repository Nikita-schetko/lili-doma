// Four real pages vote on summer or winter, through the lobby and a real server: the card on every
// screen, where it lies, the faces, the end, the weather for all at once, the minute of rest, the
// windows of the one who is at home. Real time, debug build, about a minute and a half.
//   BASE=http://127.0.0.1:4175/ ENGINE=webkit SHOTS=/folder node tests/yard-season.cjs
const {chromium,webkit}=require('./browser.cjs'),assert=require('node:assert/strict'),WebSocket=require('ws');
const base=process.env.BASE||'http://127.0.0.1:4175/',shots=process.env.SHOTS,kind=process.env.ENGINE==='webkit'?webkit:chromium;
const heroes=['girl','dog','cat','red'],hex=()=>Array.from({length:32},()=>'0123456789abcdef'[Math.floor(Math.random()*16)]).join(''),home=hex();
(async()=>{
  const browser=await kind.launch(kind===chromium?{args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']}:{});
  const errors=[],all={};let step='start',film=0;const wait=ms=>new Promise(r=>setTimeout(r,ms));
  const guard=setTimeout(()=>{console.error('TOO LONG at «'+step+'»',errors.join('\n'));process.exit(1)},+process.env.LIMIT||170000);
  // Somebody in yard 2, where it is winter. He also reads the lists of the server.
  let list=null;const line=new WebSocket(base.replace(/^http/,'ws')+'api/yard',{origin:new URL(base).origin});
  line.on('message',raw=>{const m=JSON.parse(raw);if(m.t==='yards')list=m.y});line.on('error',e=>errors.push('line '+e.message));
  await new Promise(done=>line.once('open',done));line.send(JSON.stringify({t:'hi',home,peer:hex(),name:'Дед'}));
  async function guest(name,size){
    const context=await browser.newContext({viewport:{width:size[0],height:size[1]},deviceScaleFactor:1,isMobile:true,hasTouch:true}),p=await context.newPage();
    p.on('pageerror',e=>errors.push(name+': '+(e.stack||e.message)));p.on('console',m=>{if(m.type()==='error')errors.push(name+': '+m.text())});
    await p.addInitScript(()=>{if(!localStorage.getItem('lili.3d.season'))localStorage.setItem('lili.3d.season','summer')});
    p.setDefaultTimeout(25000);await p.goto(base+'#yard='+home);await p.waitForFunction(()=>window.liliTest&&document.getElementById('loading').hidden);p.who=name;return p
  }
  const shot=async(p,name)=>{if(shots)await p.screenshot({path:shots+'/season4-'+name+'.jpg',type:'jpeg',quality:86})};
  // A strip of the film: all four screens in one moment.
  const strip=async name=>{film++;if(shots)await Promise.all(Object.keys(all).map(h=>shot(all[h],String(film).padStart(2,'0')+'-'+name+'-'+h)))};
  const seat=(p,h)=>p.locator('#lobby-seats .lobby-seat').nth([2,0,1,3][h]);
  const inYard=p=>p.waitForFunction(()=>document.getElementById('hud').classList.contains('yard')&&!document.getElementById('yard-fade').classList.contains('on')&&!liliTest.outing.busy()&&liliTest.outing.party());
  async function join(p,h){
    if(!await p.evaluate(()=>liliTest.social.showing()))await p.tap('#duo');
    if(await p.locator('#lobby-ask').isVisible()){await p.fill('#lobby-name',p.who);await p.tap('#lobby-ask .lobby-yellow')}
    await p.waitForFunction(i=>document.querySelectorAll('.lobby-seat')[i].dataset.state==='free',[2,0,1,3][h]);await seat(p,h).tap();await inYard(p);all[heroes[h]]=p
  }
  const state=p=>p.evaluate(()=>{const o=liliTest.outing.debug(),w=o.walk,c=o.crew,v=o.vote.view(),b={};for(const h of ['girl','dog','cat','red']){const a=c.body(h);b[h]=[a.x,a.y,a.z]}
    return {me:c.me(),season:o.season,bodies:b,phase:v&&v.phase+v.side,faces:v&&{...v.faces},left:v&&v.left,card:!document.getElementById('season-card').hidden,said:document.querySelector('#season-card b').textContent,names:c.view().filter(q=>q.live).map(q=>q.name),kept:localStorage.getItem('lili.3d.season'),rest:o.vote.resting(),tip:document.getElementById('tip').textContent,tasks:w.tasks.map(q=>q.have)}});
  const every=async()=>{const s={};await Promise.all(Object.keys(all).map(async h=>{s[h]=await state(all[h])}));return s};
  const until=(p,fn,arg,what)=>p.waitForFunction(fn,arg,{timeout:22000}).catch(()=>{throw Error(what+' at '+p.who)});
  // The card hides nothing one needs, everything on it is on the screen and big enough for a small finger.
  async function lies(h){
    const r=await all[h].evaluate(()=>{const box=e=>{const q=e.getBoundingClientRect();return [q.left,q.top,q.right,q.bottom]},out={};for(const id of ['season-card','pause','stick','yard-act','yard-prank','woof','jump','atlas','friends','chores','center','yard-swap','yard-cat','yard-red','sound']){const e=document.getElementById(id);if(e&&e.offsetWidth)out[id]=box(e)}
      const {yard,walk}=liliTest.outing.debug(),a=walk.lead(),v=yard.project(a.x,(a===walk.girl?1.5:.5)+a.y,a.z);out.hero=[v.x-12,v.y-12,v.x+12,v.y+12];
      return {out,w:innerWidth,h:innerHeight,buttons:Array.from(document.querySelectorAll('#season-card button')).map(box),faces:Array.from(document.querySelectorAll('#season-card i')).filter(e=>!e.hidden).map(box)}});
    const c=r.out['season-card'];assert(c&&c[0]>=0&&c[1]>=0&&c[2]<=r.w&&c[3]<=r.h,h+': the card is off the screen '+c);
    for(const id in r.out)if(id!=='season-card'){const q=r.out[id];assert(q[0]>=c[2]-1||c[0]>=q[2]-1||q[1]>=c[3]-1||c[1]>=q[3]-1,h+': the card lies on '+id+' '+c.map(Math.round)+' / '+q.map(Math.round))}
    for(const q of r.buttons)assert(q[2]-q[0]>=88&&q[3]-q[1]>=70,h+': too small for a finger');assert.equal(r.faces.length,4,h+': faces '+r.faces.length)
  }
  try{
    const P=[];for(const [n,z] of [['Папа',[1024,768]],['Тома',[1024,768]],['Аня',[844,390]],['Мама',[390,844]]])P.push(await guest(n,z));const [dad,kid,cousin,mum]=P;
    step='every yard shows its weather';await dad.waitForFunction(()=>document.querySelectorAll('.lobby-seat')[1].dataset.state!=='soon');await kid.waitForFunction(()=>document.querySelectorAll('.lobby-seat')[0].dataset.state!=='soon');
    await join(kid,1);line.send(JSON.stringify({t:'sit',y:2,h:2,s:1}));await dad.waitForFunction(()=>Array.from(document.querySelectorAll('#lobby-tabs button')).filter(b=>!b.hidden&&!b.querySelector('u').hidden).length===2);
    assert.deepEqual(await dad.evaluate(()=>Array.from(document.querySelectorAll('#lobby-tabs button')).filter(b=>!b.hidden).map(b=>b.querySelector('u').hidden?'':b.querySelector('u').className||'summer')),['summer','winter']);await wait(300);await shot(dad,'00-lobby');
    // The first one is alone: at once, and the friend in the lobby sees it.
    step='alone at once';await kid.tap('#pause');await kid.tap('#yard-season button[data-season=winter]');await until(kid,()=>liliTest.outing.season()==='winter'&&!liliTest.outing.busy(),null,'no winter');await dad.waitForFunction(()=>document.querySelectorAll('#lobby-tabs button u')[0].className==='winter');
    assert.equal((await state(kid)).kept,'winter');assert.equal((await state(kid)).me,'dog');
    step='all four';await join(dad,2);await join(cousin,3);await join(mum,0);await wait(1200);let s=await every();for(const h of heroes)assert.equal(s[h].season,'winter',h);
    // Next to each other, out in the open, so that all of them are in the picture.
    const spots={girl:[-13,-24.5,3.1],dog:[-12.1,-25.6,.4],cat:[-13.9,-25.9,.8],red:[-13,-26.5,0]};
    for(const h of heroes)await all[h].evaluate(q=>{const {walk,yard}=liliTest.outing.debug(),a=walk.lead();Object.assign(a,{x:q[0],z:q[1],heading:q[2],way:[],goal:null});yard.aim(q[2]);walk.tasks[1].have=1;walk.tasks[1].done=true},spots[h]);await wait(700);
    step='one asks';await mum.tap('#pause');assert(await mum.isVisible('#yard-season'));await mum.tap('#yard-season button[data-season=summer]');await wait(100);assert(!await mum.isVisible('#panel'),'the pause stays over the card');
    for(const h of heroes)await until(all[h],()=>{const v=liliTest.outing.debug().vote.view();return v&&v.phase==='ask'&&v.faces.girl===1&&!document.getElementById('season-card').hidden},null,'no card');
    await wait(650);await strip('asked');for(const h of heroes)await lies(h);s=await every();const left=heroes.map(h=>s[h].left);assert(Math.max(...left)-Math.min(...left)<.12,'the rings differ '+left);
    // The game goes on behind it.
    step='they play on';const x=s.dog.bodies.dog;await kid.keyboard.down('KeyW');await wait(500);await kid.keyboard.up('KeyW');const to=(await state(kid)).bodies.dog;assert(Math.hypot(to[0]-x[0],to[2]-x[2])>.4,'the card holds the game');
    step='a finger on the snowflake';await kid.tap('#season-card .s2');const quick=await kid.evaluate(()=>{const v=liliTest.outing.debug().vote.view();return v.mine+'|'+document.querySelector('#season-card i.me').className});assert.equal(quick,'2|me hop');await wait(140);await strip('hop');
    await until(mum,()=>liliTest.outing.debug().vote.view().faces.dog===2,null,'she does not see his face');await cousin.tap('#season-card .s2');await wait(500);
    step='he thinks again';await cousin.tap('#season-card .s1');await wait(700);await strip('again');s=await every();for(const h of heroes)assert.deepEqual(s[h].faces,{girl:1,dog:2,red:1},h);
    const places=s;step='three of four';await dad.tap('#season-card .s1');for(const h of heroes)await until(all[h],()=>{const v=liliTest.outing.debug().vote.view();return v&&v.phase==='change'},null,'no end');await wait(450);await strip('decided');assert.equal((await state(kid)).said,'Будет лето!');
    await Promise.all(heroes.map(h=>until(all[h],()=>liliTest.outing.busy(),null,'no curtain')));await wait(420);await strip('curtain');
    await Promise.all(heroes.map(h=>until(all[h],()=>liliTest.outing.season()==='summer'&&!liliTest.outing.busy(),null,'no summer')));await wait(900);await strip('summer');s=await every();
    for(const h of heroes){
      const q=s[h];assert.equal(q.me,h);assert(!q.phase&&q.rest,h+': no rest');assert.equal(q.names.length,4,h+' has lost somebody '+q.names);assert(!/Пока|Привет/.test(q.tip),h+': '+q.tip);assert.equal(q.tasks[1],1,h+': what was done is forgotten');
      assert.equal(q.kept,h==='dog'?'winter':'summer',h+': the vote has changed his own choice');
      for(const o of heroes){const a=q.bodies[o],b=places[h].bodies[h===o?h:o];assert(Math.hypot(a[0]-b[0],a[2]-b[2])<1.3&&a[1]<.1,h+' sees '+o+' somewhere else '+a+' / '+b)}
    }
    assert.equal(list[0].s,0,'the server knows nothing of it');
    step='rest';await cousin.tap('#pause');await wait(350);assert(await cousin.evaluate(()=>document.getElementById('yard-season').classList.contains('rest')));await cousin.tap('#yard-season button[data-season=winter]');await wait(350);await shot(cousin,'90-rest');
    assert(await cousin.evaluate(()=>{const e=document.querySelector('#yard-season small');return document.getElementById('yard-season').classList.contains('told')&&/Чуть позже/.test(e.textContent)&&+getComputedStyle(e).opacity>.5&&document.querySelector('#yard-season [aria-pressed=true]').dataset.season==='summer'}));
    const room=await cousin.evaluate(()=>{const p=document.getElementById('panel');return [p.scrollHeight-p.clientHeight,p.getBoundingClientRect().bottom-innerHeight]});assert(room[0]<=2&&room[1]<=0,'the pause does not fit '+room);await cousin.tap('#resume');
    // At home: no card, but the windows follow.
    step='one goes home';await dad.tap('#pause');await dad.tap('#yard-leave');await until(dad,()=>liliTest.chase.visiting()&&!liliTest.outing.busy(),null,'not at home');delete all.cat;
    // The minute is long: the clock of the three is put forward.
    for(const p of [kid,mum,cousin])await p.evaluate(()=>{const real=performance.now.bind(performance);performance.now=()=>real()+61000});await wait(3200);
    step='again, without him';await kid.tap('#pause');await kid.tap('#yard-season button[data-season=winter]');await wait(900);assert.equal(await dad.evaluate(()=>document.getElementById('season-card').hidden),true);await mum.tap('#season-card .s2');
    await Promise.all(['girl','dog','red'].map(h=>until(all[h],()=>liliTest.outing.season()==='winter'&&!liliTest.outing.busy(),null,'no winter')));await until(dad,()=>liliTest.outing.season()==='winter',null,'the windows do not follow');assert.equal(list[0].s,1);
    step='he comes out into the snow';await dad.evaluate(()=>{Object.assign(liliTest.state.p,{x:0,z:4})});await wait(500);await dad.tap('#go-out');await inYard(dad);assert.equal(await dad.evaluate(()=>liliTest.outing.debug().season),'winter');
    assert.equal(errors.length,0,errors.join('\n'));console.log('PASS · four vote on the season,',kind===webkit?'WebKit':'Chromium')
  }catch(e){
    console.error('FAIL at «'+step+'»',e.message,'\n'+errors.join('\n'));if(shots)for(const h in all)await shot(all[h],'fail-'+h).catch(()=>{});process.exitCode=1
  }finally{clearTimeout(guard);line.close();await Promise.race([browser.close(),wait(4000)]);process.exit(process.exitCode||0)}
})();
