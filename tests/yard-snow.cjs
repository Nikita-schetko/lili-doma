// The snowman for two, on two screens and a real server: whoever waits for a friend sees his face
// on the button and can call him, the friend's button hops, and after six seconds it goes on by
// itself. A cat on his hat is in the picture. Real time, debug build, about half a minute.
//   BASE=http://127.0.0.1:4175/ ENGINE=webkit SHOTS=/folder node tests/yard-snow.cjs
const {chromium,webkit}=require('./browser.cjs'),assert=require('node:assert/strict');
const base=process.env.BASE||'http://127.0.0.1:4175/',shots=process.env.SHOTS,kind=process.env.ENGINE==='webkit'?webkit:chromium;
const home=Array.from({length:32},()=>'0123456789abcdef'[Math.floor(Math.random()*16)]).join('');
(async()=>{
  const browser=await kind.launch(kind===chromium?{args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']}:{});
  const errors=[],wait=ms=>new Promise(r=>setTimeout(r,ms));let step='start';
  // Everything is done but the end: he has his nose, and Lili looks at it.
  async function guest(name,h,size,marks){
    const context=await browser.newContext({viewport:{width:size[0],height:size[1]},deviceScaleFactor:1,isMobile:true,hasTouch:true}),p=await context.newPage();
    // A new yard has the season of the calendar.
    await p.addInitScript(m=>{Date.prototype.getMonth=()=>11;try{localStorage.setItem('lili.3d.keep',JSON.stringify({snowman:m}))}catch(e){}},marks);
    p.on('pageerror',e=>errors.push(name+': '+(e.stack||e.message)));p.setDefaultTimeout(15000);
    await p.goto(base+'#yard='+home);await p.waitForFunction(()=>window.liliTest&&document.getElementById('loading').hidden);
    if(!await p.evaluate(()=>liliTest.social.showing()))await p.tap('#duo');
    if(await p.locator('#lobby-ask').isVisible()){await p.fill('#lobby-name',name);await p.tap('#lobby-ask .lobby-yellow')}
    const i=[2,0,1,3][h];await p.waitForFunction(i=>document.querySelectorAll('.lobby-seat')[i].dataset.state==='free',i);
    await p.locator('#lobby-seats .lobby-seat').nth(i).tap();
    await p.waitForFunction(()=>document.getElementById('hud').classList.contains('yard')&&!document.getElementById('yard-fade').classList.contains('on')&&!liliTest.outing.busy()&&liliTest.outing.party());return p
  }
  const shot=async(p,name)=>{if(shots)await p.screenshot({path:shots+'/snow-'+name+'.jpg',type:'jpeg',quality:86})};
  const put=(p,x,z)=>p.evaluate(([x,z])=>{const w=liliTest.outing.debug().walk,a=w.lead();w.stop();Object.assign(a,{x,z,y:.018,way:[],goal:null})},[x,z]);
  const act=p=>p.evaluate(()=>{const b=document.getElementById('yard-act');return b.hidden?'':b.textContent.trim()+'|'+b.className+'|'+b.innerHTML.replace(/.*href="#([^"]+)".*/,'$1')});
  try{
    step='two come';const girl=await guest('Соня',0,[390,844],127),dog=await guest('Папа',1,[1024,768],127);
    assert.equal(await girl.evaluate(()=>liliTest.outing.debug().season),'winter');
    step='she waits and sees for whom';await put(girl,-4.7,-12.4);await put(dog,-4.2,-10.6);
    await girl.waitForFunction(()=>document.getElementById('yard-act').classList.contains('waits'));await wait(400);
    const a=await act(girl),b=await act(dog);assert(/^Зови!/.test(a)&&/lili-icon/.test(a),a);assert(/^Хрум!/.test(b)&&!/waits/.test(b),b);await shot(girl,'waits');
    step='she calls';await girl.tap('#yard-act');await dog.waitForFunction(()=>/hop[23]/.test(document.getElementById('yard-act').className));await shot(dog,'called');
    step='it goes on by itself';await dog.waitForFunction(()=>{const f=liliTest.outing.debug().walk.games.find('snowman').core.film;return f&&f.id==='steal'},null,{timeout:12000});
    await girl.waitForFunction(()=>!document.getElementById('yard-act').classList.contains('waits')&&liliTest.outing.debug().walk.games.find('snowman').core.film);
    step='nobody took anything';await girl.waitForFunction(()=>!liliTest.outing.debug().walk.games.find('snowman').core.film,null,{timeout:15000});
    assert.equal(errors.length,0,errors.join('\n'));console.log('PASS · the snowman for two,',kind===webkit?'WebKit':'Chromium')
  }catch(e){console.error('FAIL at «'+step+'»',e.message,'\n'+errors.join('\n'));process.exitCode=1}
  finally{await browser.close()}
})();
