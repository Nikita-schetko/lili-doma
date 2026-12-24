// Dirty paws in the real game: out of the yard with brown boots, home, the bubble, the tub, clean
// again and the floor too; clean paws say so at the door; and two players see the same all the way.
// Debug build.  BASE=http://127.0.0.1:4175/ PART=alone|two ENGINE=webkit SHOTS=/folder node tests/yard-mud.cjs
const {chromium,webkit}=require('./browser.cjs'),assert=require('node:assert/strict');
const base=process.env.BASE||'http://127.0.0.1:4175/',shots=process.env.SHOTS,part=process.env.PART||'';let step='start';
(async()=>{
  const browser=await(process.env.ENGINE==='webkit'?webkit.launch():chromium.launch({args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']})),errors=[];
  setTimeout(()=>{console.error('TOO LONG at',step);process.exit(1)},+process.env.LIMIT||110000).unref();
  const page=async(w,h)=>{const c=await browser.newContext({viewport:{width:w,height:h},isMobile:true,hasTouch:true}),p=await c.newPage();p.setDefaultTimeout(30000);p.on('pageerror',e=>errors.push(e.stack||e.message));p.on('console',m=>{if(m.type()==='error'&&/shader|program|GL/i.test(m.text()))errors.push(m.text())});return p};
  const shot=async(p,n)=>{if(shots)await p.screenshot({path:shots+'/mud-'+n+'.jpg',type:'jpeg',quality:84})},wait=t=>new Promise(r=>setTimeout(r,t));
  const soil=(p,v)=>p.evaluate(v=>{const m=liliTest.state.mud;for(let i=0;i<4;i++)m.legs[i]=v;m.body=v;m.known=m.looked=true},v);
  const look=p=>p.evaluate(()=>{const s=liliTest.state,m=s.mud,b=document.getElementById('mud-wish');return {level:m.level,body:m.body,legs:m.legs.slice(),stage:m.stage,prints:liliTest.muddy.track.size,bubble:!!b&&!b.hidden,tip:document.getElementById('tip').textContent,wash:s.wash?{mask:s.wash.mask,dry:s.wash.dry,mud:s.wash.mud||0}:null,room:s.room}});
  const home=async p=>{await p.tap('#pause');await wait(250);await p.tap('#yard-leave')};
  const wash=async(p,q)=>{for(const i of [2,3,0,1]){await (i%2?q:p).tap('#wash-paw-'+i);await wait(250)}await p.waitForSelector('#wash-dry:enabled');await p.tap('#wash-dry');await p.waitForFunction(()=>!liliTest.state.wash)};
  try{
    if(part!=='two'){
      step='the yard';const p=await page(1024,768);await p.goto(base+'?yard=1&season=summer');
      const there=()=>p.waitForFunction(()=>window.liliTest&&document.getElementById('hud').classList.contains('yard')&&!liliTest.outing.busy()&&liliTest.outing.debug()&&liliTest.outing.debug().walk);await there();
      assert((await look(p)).level<.03,'she comes dirty into the yard');
      step='home with clean paws';await home(p);await p.waitForFunction(()=>/^Лапы чистые! Мы дома/.test(document.getElementById('tip').textContent));await wait(1800);
      let a=await look(p);assert(!a.prints&&!a.bubble,'prints of clean paws');
      step='out again';await p.evaluate(()=>liliTest.outing.click('go-out'));await there();await soil(p,1);
      step='home with dirty paws';await home(p);await p.waitForFunction(()=>/лапки грязные/.test(document.getElementById('tip').textContent));await p.waitForSelector('#mud-wish',{state:'visible'});
      a=await look(p);assert(a.prints>3,'no prints at the door');assert(a.level<1&&a.level>.6,'level '+a.level);await shot(p,'door');
      step='to the tub';await p.tap('#mud-wish');await p.waitForFunction(()=>liliTest.state.wash&&liliTest.state.wash.focus);a=await look(p);assert(a.prints>12,'the chain does not lead to the bath: '+a.prints);assert(a.level>.45,'nothing left to wash: '+a.level);
      step='the first paw';await p.tap('#wash-paw-2');await p.waitForFunction(()=>liliTest.state.wash.mud>.3,null,{polling:30});await p.waitForFunction(()=>liliTest.state.wash.mask===4&&liliTest.state.wash.paw<0);a=await look(p);assert(a.legs[2]===0&&a.legs[0]>.4,'the wrong paw is clean '+a.legs);await shot(p,'paw');
      step='all paws';for(const i of [3,0,1])await p.tap('#wash-paw-'+i);await p.waitForSelector('#wash-dry:enabled');await p.tap('#wash-dry');await p.waitForFunction(()=>!liliTest.state.wash);a=await look(p);assert(a.level===0&&a.body===0&&a.prints>5);
      step='the floor';await p.waitForFunction(()=>!liliTest.muddy.track.size);a=await look(p);assert(!a.bubble);
      step='a wash without a walk';await p.evaluate(()=>liliTest.fun.wash.start());await p.waitForFunction(()=>liliTest.state.wash&&liliTest.state.wash.focus);await p.tap('#wash-paw-2');await wait(700);a=await look(p);assert(a.wash&&!a.wash.mud&&a.level===0,'brown water without mud');
      step='into the menu';await p.tap('#wash-stop');await wait(300);await soil(p,1);await p.tap('#pause');await wait(250);await p.tap('#home');await wait(500);a=await look(p);assert(a.level===0&&!a.prints&&!a.bubble,'the menu keeps the mud');
      await p.context().close();console.log('ok alone')
    }
    if(part!=='alone'){
      step='two in the yard';const key=Array.from({length:32},()=>'0123456789abcdef'[Math.random()*16|0]).join(''),ps=[];
      for(const [n,seat] of [2,0].entries()){const p=await page(760,570);ps.push(p);await p.goto(base+'?season=summer#yard='+key);await p.waitForFunction(()=>window.liliTest&&document.getElementById('loading').hidden);await p.fill('#lobby-name','Т'+n);await p.tap('#lobby-ask .lobby-yellow');
        await p.waitForFunction(i=>document.querySelectorAll('.lobby-seat')[i].dataset.state==='free',seat);await p.locator('#lobby-seats .lobby-seat').nth(seat).tap();await p.waitForFunction(()=>document.getElementById('hud').classList.contains('yard')&&!liliTest.outing.busy()&&liliTest.outing.party())}
      const [girl,dog]=ps;await wait(1200);await soil(dog,.95);await girl.waitForFunction(()=>liliTest.state.mud.level>.9);
      step='two go home';for(const p of ps)await home(p);for(const p of ps)await p.waitForFunction(()=>liliTest.chase.visiting()&&!liliTest.outing.busy());
      await girl.waitForSelector('#mud-wish',{state:'visible'});await dog.waitForSelector('#mud-wish',{state:'visible'});
      step='the girl calls to the tub';await girl.tap('#mud-wish');await dog.waitForSelector('#wash-join',{state:'visible'});await dog.tap('#wash-join');for(const p of ps)await p.waitForFunction(()=>liliTest.state.wash&&liliTest.state.wash.focus);
      const [x,y]=await Promise.all(ps.map(look));assert(Math.abs(x.level-y.level)<.08,'they see different paws '+x.level+' '+y.level);assert(x.prints>5&&y.prints>5);await wait(500);await shot(girl,'girl');await shot(dog,'dog');
      step='both wash';await wash(girl,dog);for(const p of ps){await p.waitForFunction(()=>liliTest.state.mud.level===0);await p.waitForFunction(()=>!liliTest.muddy.track.size)}
      console.log('ok two')
    }
    assert.deepEqual(errors,[]);console.log('PASS · dirty paws, home, tub, clean')
  }catch(e){console.error('FAIL at «'+step+'»',e.message.slice(0,500));process.exitCode=1}
  await browser.close()
})();
