// «Прятки» on three screens at once through a real server: Lili counts, the girl and the cat hide.
// Nothing on the screen of the seeker may tell where they are: no name over a head, no portrait, no
// point on the map, no body in a disguise. Then she finds both. Debug build, about a minute.
//   BASE=http://127.0.0.1:4175/ SEASON=winter SHOTS=/folder node tests/yard-seek.cjs
const {chromium}=require('./browser.cjs'),assert=require('node:assert/strict');
const base=process.env.BASE||'http://127.0.0.1:4175/',shots=process.env.SHOTS,season=process.env.SEASON||'summer';
const heroes=['girl','dog','cat','red'],home=Array.from({length:32},()=>'0123456789abcdef'[Math.floor(Math.random()*16)]).join('');
(async()=>{
  const browser=await chromium.launch({args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']}),errors=[],all={};let step='start';
  const wait=ms=>new Promise(r=>setTimeout(r,ms));
  async function guest(name,h,size){
    const context=await browser.newContext({viewport:{width:size[0],height:size[1]},deviceScaleFactor:1,isMobile:true,hasTouch:true}),p=await context.newPage();
    await p.addInitScript(s=>{try{localStorage.setItem('lili.3d.season',s)}catch{}},season);
    p.on('pageerror',e=>errors.push(name+': '+(e.stack||e.message)));p.on('console',m=>{if(m.type()==='error')errors.push(name+': '+m.text())});
    p.setDefaultTimeout(30000);await p.goto(base+'#yard='+home);await p.waitForFunction(()=>window.liliTest&&document.getElementById('loading').hidden);
    if(!await p.evaluate(()=>liliTest.social.showing()))await p.tap('#duo');
    if(await p.locator('#lobby-ask').isVisible()){await p.fill('#lobby-name',name);await p.tap('#lobby-ask .lobby-yellow')}
    const i=[2,0,1,3][heroes.indexOf(h)];await p.waitForFunction(i=>document.querySelectorAll('.lobby-seat')[i].dataset.state==='free',i);await p.locator('#lobby-seats .lobby-seat').nth(i).tap();
    await p.waitForFunction(()=>document.getElementById('hud').classList.contains('yard')&&!document.getElementById('yard-fade').classList.contains('on')&&!liliTest.outing.busy()&&liliTest.outing.party());
    all[h]=p;await p.evaluate(()=>{const w=liliTest.outing.debug().walk;window.W=w;window.S=w.games.find('seek');window.R=w.games.rounds});return p
  }
  let n=0;const shot=async(h,name)=>{if(shots)await all[h].screenshot({path:shots+'/three-'+season[0]+'-'+String(++n).padStart(2,'0')+'-'+name+'-'+h+'.jpg',type:'jpeg',quality:86})},every=name=>Promise.all(Object.keys(all).map(h=>shot(h,name)));
  const phase=(p,k)=>p.waitForFunction(k=>{const r=R.now();return r&&r.key===k},k,{timeout:60000});
  const put=(p,x,z,a)=>p.evaluate(([x,z,a])=>{const b=W.lead();b.x=x;b.z=z;b.way=[];if(a!==undefined)b.heading=a},[x,z,a]);
  const button=p=>p.evaluate(()=>{const a=W.action();return a?a.id:''});
  const press=async(p,id)=>{await p.waitForFunction(id=>{const a=W.action();return a&&a.id.indexOf(id)===0},id);await p.keyboard.press('KeyX')};
  const see=p=>p.evaluate(()=>({modes:heroesOf(),tags:Array.from(document.querySelectorAll('#crew-tags b')).filter(e=>e.style.visibility!=='hidden').map(e=>e.textContent)}));
  try{
    const dog=await guest('Тома','dog',[1024,768]);
    const [girl,cat]=await Promise.all([guest('Аня','girl',[390,844]),guest('Папа','cat',[844,390])]),P=[dog,girl,cat];
    for(const p of P)await p.evaluate(()=>{window.heroesOf=()=>{const o={};for(const h of ['girl','dog','cat','red'])o[h]=S.stateOf(h).mode+(S.hidden(h)?'':'!');return o}});
    step='the call';await girl.evaluate(()=>R.start('seek'));for(const p of [dog,cat])await p.waitForFunction(()=>R.now()&&R.now().name==='seek');
    for(const p of [dog,cat])await p.evaluate(()=>R.open()&&R.join());
    await Promise.all(P.map(p=>phase(p,'hide')));await wait(700);await every('hide');
    assert.deepEqual(await Promise.all(P.map(p=>p.evaluate(()=>S.now.seeker))),['dog','dog','dog'],'Lili seeks, on every screen');
    step='one into a bush, one in a disguise';
    const at=await girl.evaluate(()=>{const p=S.now.places.find(p=>p.id==='garden');return [p.x,p.z]});await put(girl,at[0]-.9,at[1]+.5,2);await press(girl,'seek-in');
    await put(cat,-12.4,-23.6,Math.PI);await press(cat,'seek-mask');await wait(1300);await every('hidden');
    for(const p of P){const s=await see(p);assert.equal(s.modes.girl,'place',JSON.stringify(s));assert.equal(s.modes.cat,'mask',JSON.stringify(s))}
    step='she peeps';await dog.keyboard.down('KeyW');await wait(450);await shot('dog','peep');await dog.keyboard.up('KeyW');
    step='she comes';await Promise.all(P.map(p=>phase(p,'seek')));await wait(1200);await every('seek');
    const s=await see(dog);assert(!s.tags.some(t=>/Аня|Папа/.test(t)),'a name tells where they are: '+s.tags);
    assert(await dog.evaluate(()=>W.cat.gone===1),'one sees the cat himself in the disguise');
    assert(await dog.evaluate(()=>W.games.secret(W.cat)&&W.games.secret(W.girl)),'they are no secret');
    step='sneaking';await cat.keyboard.down('KeyW');await wait(900);await shot('cat','sneak');await shot('dog','far');await cat.keyboard.up('KeyW');
    step='she finds the girl';await put(dog,at[0]-1.0,at[1]+.7,2.2);await wait(1800);await every('near');assert.equal(await button(dog),'seek-look');await dog.keyboard.press('KeyX');
    await Promise.all(P.map(p=>p.waitForFunction(()=>!S.hidden('girl'))));await wait(350);await every('found');await wait(1900);await every('film');
    step='and the cat';await wait(2500);const c=await cat.evaluate(()=>[W.cat.x,W.cat.z]);await put(dog,c[0]+.9,c[1]+.5,-2);await wait(1500);assert.equal(await button(dog),'seek-look');await dog.keyboard.press('KeyX');
    await Promise.all(P.map(p=>p.waitForFunction(()=>!S.hidden('cat'))));await wait(500);await every('cat');
    // The third friend, whom the game leads, is found as well, wherever he sits.
    step='the end';for(let i=0;i<8&&await dog.evaluate(()=>R.now()&&R.now().key==='seek');i++){const q=await dog.evaluate(()=>{const h=['girl','cat','red'].find(h=>S.hidden(h)&&R.now().in(h));if(!h)return null;const b=S.bodyOf(h);for(let a=0;a<6.3;a+=.4)for(const r of [1,1.2,.8]){const x=b.x+Math.sin(a)*r,z=b.z+Math.cos(a)*r;if(W.nav.valid(x,z,.27))return [x,z,a+Math.PI]}return null});if(q){await put(dog,q[0],q[1],q[2]);await wait(1200);if(await button(dog)==='seek-look')await dog.keyboard.press('KeyX')}await wait(1500)}
    await Promise.all(P.map(p=>phase(p,'end')));await wait(800);await every('end');
    for(const p of P)assert(await p.evaluate(()=>['girl','dog','cat','red'].every(h=>!S.bodyOf(h)||!S.bodyOf(h).gone)),'somebody has stayed invisible');
    await Promise.all(P.map(p=>p.waitForFunction(()=>!R.now(),null,{timeout:60000})));await wait(400);
    assert(await dog.evaluate(()=>!document.getElementById('seek-number')||document.getElementById('seek-number').hidden),'the number has stayed');
    assert.deepEqual(errors,[]);console.log('PASS · hide and seek on three screens, '+season)
  }catch(e){console.error('FAIL at «'+step+'»');for(const h in all)await shot(h,'fail').catch(()=>{});console.error(errors.join('\n'));throw e}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
