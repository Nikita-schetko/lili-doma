// The door phones on two screens at once through a real server: the girl rings, the cat stands beside her.
// Both read the same sentence, the cat answers a question, the girl is seen from the window and he is not.
// Debug build, about a minute. The device never speaks in here, see bells-voice.js.
//   BASE=http://127.0.0.1:4175/ SEASON=winter SHOTS=/folder node tests/yard-bells.cjs
const {chromium}=require('./browser.cjs'),assert=require('node:assert/strict');
const base=process.env.BASE||'http://127.0.0.1:4175/',shots=process.env.SHOTS,season=process.env.SEASON||'summer';
const heroes=['girl','dog','cat','red'],home=Array.from({length:32},()=>'0123456789abcdef'[Math.floor(Math.random()*16)]).join('');
(async()=>{
  const browser=await chromium.launch({args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']}),errors=[],all={};let step='start',n=0;
  const wait=ms=>new Promise(r=>setTimeout(r,ms));
  async function guest(name,h,size){
    const context=await browser.newContext({viewport:{width:size[0],height:size[1]},deviceScaleFactor:1,isMobile:true,hasTouch:true}),p=await context.newPage();
    await p.addInitScript(s=>{try{localStorage.setItem('lili.3d.season',s)}catch{}},season);
    p.on('pageerror',e=>errors.push(name+': '+(e.stack||e.message)));p.on('console',m=>{if(m.type()==='error')errors.push(name+': '+m.text())});
    p.setDefaultTimeout(40000);await p.goto(base+'#yard='+home);await p.waitForFunction(()=>window.liliTest&&document.getElementById('loading').hidden);
    if(!await p.evaluate(()=>liliTest.social.showing()))await p.tap('#duo');
    if(await p.locator('#lobby-ask').isVisible()){await p.fill('#lobby-name',name);await p.tap('#lobby-ask .lobby-yellow')}
    const i=[2,0,1,3][heroes.indexOf(h)];await p.waitForFunction(i=>document.querySelectorAll('.lobby-seat')[i].dataset.state==='free',i);await p.locator('#lobby-seats .lobby-seat').nth(i).tap();
    await p.waitForFunction(()=>document.getElementById('hud').classList.contains('yard')&&!document.getElementById('yard-fade').classList.contains('on')&&!liliTest.outing.busy()&&liliTest.outing.party());
    all[h]=p;await p.evaluate(()=>{window.W=liliTest.outing.debug().walk;window.G=W.games.find('bells')});return p
  }
  const every=async name=>{n++;if(shots)await Promise.all(Object.keys(all).map(h=>all[h].screenshot({path:shots+'/two-'+season[0]+'-'+n+'-'+name+'-'+h+'.jpg',type:'jpeg',quality:86})))};
  const put=(p,id,u,v)=>p.evaluate(([id,u,v])=>{const e=G.doors.find(d=>d.id===id),b=W.lead();if(e.side==='x'){b.x=e.x+v;b.z=e.z-u}else{b.x=e.x-u;b.z=e.z-v}b.way=[];b.goal=null},[id,u,v]);
  const line=(p,id)=>p.evaluate(id=>{const L=G.core.lines[id];return L?{a:L.a,by:L.by,t:L.t,fate:Object.assign({},L.fate),verdict:L.verdict&&L.verdict.text,reply:L.reply&&L.reply.text}:null},id);
  const text=p=>p.evaluate(()=>{const e=document.getElementById('bells-talk');return e&&!e.hidden?e.querySelector('p').textContent:''});
  // As a child does: once the button shows it, and not in the first moment.
  const press=async(p,id,say)=>{await p.waitForFunction(([id,say])=>{const a=W.action(),b=document.getElementById('yard-act');return a&&a.id===id&&!b.hidden&&b.textContent.indexOf(say)>=0},[id,say]);await wait(300);await p.tap('#yard-act')};
  try{
    const girl=await guest('Аня','girl',[1024,768]),cat=await guest('Папа','cat',[390,844]),P=[girl,cat];await wait(1500);
    step='a question';await put(girl,2,1.3,1.2);await put(cat,2,.2,1.9);await wait(700);await girl.evaluate(()=>{G.core.next=31});await press(girl,'bells-ring','онить');
    await Promise.all(P.map(p=>p.waitForFunction(()=>{const e=document.getElementById('bells-talk');return e&&!e.hidden&&e.querySelector('p').textContent==='Кто там?'})));await wait(700);await every('ask');
    await press(cat,'bells-say','Мяу');await Promise.all(P.map(p=>p.waitForFunction(()=>/Мяу/.test(document.querySelector('#bells-talk p').textContent))));await wait(400);await every('reply');
    assert.equal((await line(girl,2)).reply,(await line(cat,2)).reply);
    step='the window';await put(girl,4,1.3,1.2);await put(cat,4,-.4,2.6);await wait(900);await girl.evaluate(()=>{G.core.next=37});await press(girl,'bells-ring','онить');
    await Promise.all(P.map(p=>p.waitForFunction(()=>!!G.core.lines[4]&&G.counting(G.core.lines[4]))));await press(cat,'bells-run','Прячься');await wait(1500);await every('hide');
    await Promise.all(P.map(p=>p.waitForFunction(()=>{const L=G.core.lines[4];return L&&L.verdict},null,{polling:60})));await wait(300);await every('verdict');
    const a=await line(girl,4),b=await line(cat,4);assert.equal(a.verdict,b.verdict);assert.equal(a.fate.girl,0);assert.equal(b.fate.girl,0);assert.equal(a.fate.cat,1);assert.equal(b.fate.cat,1);
    await wait(1700);await every('cookie');
    step='she leaves in the middle';await wait(4500);await put(girl,4,1.3,1.2);await wait(500);await press(girl,'bells-ring','онить');await cat.waitForFunction(()=>!!G.core.lines[4]);await girl.context().close();delete all.girl;
    await cat.waitForFunction(()=>!Object.keys(G.core.lines).length&&!G.busy(),null,{timeout:45000});await wait(300);assert.equal(await text(cat),'');await every('after');
    assert.deepEqual(errors,[]);console.log('PASS · door phones on two screens, '+season)
  }catch(e){console.error('FAIL at «'+step+'»');await every('fail').catch(()=>{});console.error(errors.join('\n'));throw e}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
