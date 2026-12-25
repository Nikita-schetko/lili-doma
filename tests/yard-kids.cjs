// The children on the page: a palm for a palm with the real button, then tag; two on two screens and a
// real server: the same child sits down for both, and both are back in their walk afterwards.
//   BASE=http://127.0.0.1:4175/ SHOTS=/folder node tests/yard-kids.cjs     (debug build, about a minute)
const {chromium}=require('./browser.cjs'),assert=require('node:assert/strict');
const base=process.env.BASE||'http://127.0.0.1:4175/',shots=process.env.SHOTS,home=Array.from({length:32},()=>'0123456789abcdef'[Math.floor(Math.random()*16)]).join('');
(async()=>{
  const browser=await chromium.launch({args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']}),errors=[],wait=ms=>new Promise(r=>setTimeout(r,ms));let step='start';
  async function page(name,size,where){
    const context=await browser.newContext({viewport:{width:size[0],height:size[1]},deviceScaleFactor:1,isMobile:true,hasTouch:true}),p=await context.newPage();
    p.on('pageerror',e=>errors.push(name+': '+(e.stack||e.message)));p.setDefaultTimeout(25000);await p.goto(base+where);await p.waitForFunction(()=>window.liliTest&&document.getElementById('loading').hidden);return p
  }
  const ready=async p=>{await p.waitForFunction(()=>document.getElementById('hud').classList.contains('yard')&&!document.getElementById('yard-fade').classList.contains('on')&&!liliTest.outing.busy()&&!liliTest.outing.debug().yard.arriving());await p.evaluate(()=>{window.kids=()=>liliTest.outing.debug().walk.games.find('kids');window.me=()=>liliTest.outing.debug().walk.lead()})};
  async function guest(name,h,size){
    const p=await page(name,size,'#yard='+home);if(!await p.evaluate(()=>liliTest.social.showing()))await p.tap('#duo');
    if(await p.locator('#lobby-ask').isVisible()){await p.fill('#lobby-name',name);await p.tap('#lobby-ask .lobby-yellow')}
    const i=[2,0,1,3][h];await p.waitForFunction(i=>document.querySelectorAll('.lobby-seat')[i].dataset.state==='free',i);await p.locator('#lobby-seats .lobby-seat').nth(i).tap();await ready(p);await p.waitForFunction(()=>liliTest.outing.party());return p
  }
  const shot=async(p,name)=>{if(shots)await p.screenshot({path:shots+'/kids-'+name+'.jpg',type:'jpeg',quality:86})};
  const says=(p,t)=>p.waitForFunction(t=>{const b=document.getElementById('yard-act');return !b.hidden&&b.textContent.indexOf(t)>=0},t);
  const before=(p,i,f)=>p.evaluate(([i,f])=>{const k=kids().kids[i],a=me(),x=k.x+Math.sin(k.heading)*f,z=k.z+Math.cos(k.heading)*f;Object.assign(a,{x,z,heading:Math.atan2(k.x-x,k.z-z),way:[],goal:null})},[i,f]);
  // A picture that has just come up is not meant yet, see steady.js. It hops, so no waiting until it is still.
  const press=async p=>{await wait(450);await p.locator('#yard-act').tap({force:true})};
  try{
    step='alone: a palm';const p=await page('alone',[1024,768],'?yard=1&season=summer');await ready(p);await before(p,1,1.15);await says(p,'Дай пять');await press(p);await p.waitForFunction(()=>kids().kids[1].code===5);await wait(3000);
    step='alone: tag from the button';await before(p,1,1.15);await says(p,'Салки');await press(p);await p.waitForFunction(()=>kids().core.tag.key==='catch');await wait(800);await shot(p,'catch');
    step='stop with the cross';await p.evaluate(()=>liliTest.outing.debug().walk.games.rounds.quit());await p.waitForFunction(()=>!kids().core.tag.on&&kids().kids.every(k=>k.code<11));await p.context().close();
    step='two come';const girl=await guest('Соня',0,[390,844]),dog=await guest('Папа',1,[1024,768]);await wait(3500);
    step='both see the same life';const at=p=>p.evaluate(()=>kids().kids.map(k=>[k.x,k.z]));const [a,b]=[await at(girl),await at(dog)];a.forEach((q,i)=>assert(Math.hypot(q[0]-b[i][0],q[1]-b[i][1])<3,'child '+i+' is '+Math.hypot(q[0]-b[i][0],q[1]-b[i][1]).toFixed(1)+' m off'));
    step='he calls, she comes';await dog.evaluate(()=>liliTest.outing.debug().walk.games.rounds.start('kids'));await says(girl,'Играю');await shot(girl,'call');await press(girl);await girl.waitForFunction(()=>liliTest.outing.debug().walk.games.rounds.now().in('girl'));for(const q of [girl,dog])await q.waitForFunction(()=>kids().core.tag.key==='catch');await wait(1300);
    step='she touches the small one';global.dump=async()=>JSON.stringify(await Promise.all([girl,dog].map(q=>q.evaluate(()=>[kids().core.tag.by,kids().core.tag.key,kids().kids.map(k=>[k.code,+k.x.toFixed(1),+k.z.toFixed(1),+(k.safe-kids().core.time).toFixed(1)]),me().x,me().z]))));await girl.evaluate(()=>{const k=kids().kids[2];Object.assign(me(),{x:k.x+.4,z:k.z,way:[],goal:null})});for(const q of [girl,dog])await q.waitForFunction(()=>kids().core.tag.by[2]===1&&kids().kids[2].code===13);await wait(500);await shot(dog,'both');await shot(girl,'she');
    step='they come after us';await dog.evaluate(()=>liliTest.outing.debug().walk.games.rounds.now().next());for(const q of [girl,dog])await q.waitForFunction(()=>kids().core.tag.key==='flee');await wait(2500);await shot(dog,'flee');
    step='he closes his page in the middle';await dog.context().close();await girl.waitForFunction(()=>{const r=liliTest.outing.debug().walk.games.rounds.now();return !!r&&r.boss()},null,{timeout:20000});
    step='the end';await girl.waitForFunction(()=>!liliTest.outing.debug().walk.games.rounds.now()&&!kids().core.tag.on,null,{timeout:45000});assert(await girl.evaluate(()=>!me().fun&&kids().kids.every(k=>k.code!==12&&k.code!==13)));
    assert.equal(errors.length,0,errors.join('\n'));console.log('PASS · children in the yard')
  }catch(e){if(global.dump)console.error(await global.dump());console.error('FAIL at «'+step+'»',e.stack||e.message,'\n'+errors.join('\n'));process.exitCode=1}
  finally{await browser.close()}
})();
