// Pranks with each other in two browsers through a real server: the button, both
// screens, the answer to a raised paw, the bow, then the same two at home. Under a minute.
//   BASE=http://127.0.0.1:4175/ ENGINE=webkit SHOTS=/folder node tests/yard-antics.cjs   (debug build)
const {chromium,webkit}=require('./browser.cjs'),assert=require('node:assert/strict');
const base=process.env.BASE||'http://127.0.0.1:4175/',shots=process.env.SHOTS,kind=process.env.ENGINE==='webkit'?webkit:chromium;
const home=Array.from({length:32},()=>'0123456789abcdef'[Math.floor(Math.random()*16)]).join(''),wait=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
  const browser=await kind.launch(kind===chromium?{args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']}:{}),errors=[];let step='start';
  async function guest(name,width,height){
    const c=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,isMobile:true,hasTouch:true}),p=await c.newPage();
    p.on('pageerror',e=>errors.push(name+': '+(e.stack||e.message)));p.on('console',m=>{if(m.type()==='error')errors.push(name+': '+m.text())});
    p.setDefaultTimeout(20000);await p.goto(base+'#yard='+home);await p.waitForFunction(()=>window.liliTest&&document.getElementById('loading').hidden);
    await p.fill('#lobby-name',name);await p.tap('#lobby-ask .lobby-yellow');return p
  }
  async function join(p,h){
    await p.waitForFunction(i=>document.querySelectorAll('.lobby-seat')[i].dataset.state==='free',[2,0,1,3][h]);
    await p.locator('#lobby-seats .lobby-seat').nth([2,0,1,3][h]).tap();
    await p.waitForFunction(()=>{const o=liliTest.outing,d=o.debug();return document.getElementById('hud').classList.contains('yard')&&!o.busy()&&d&&d.walk&&d.walk.antics})
  }
  const shot=async(p,name)=>{if(shots)await p.screenshot({path:shots+'/antics-'+name+'.jpg',type:'jpeg',quality:86})};
  const button=p=>p.evaluate(()=>{const b=document.getElementById('yard-prank');return b.hidden?'':b.querySelector('use').getAttribute('href').slice(7)});
  // After its little hop in: as big as a finger, inside the screen, nothing over it.
  const free=p=>p.evaluate(()=>{const e=document.getElementById('yard-prank'),r=e.getBoundingClientRect(),top=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);
    return e.hidden||r.width>=55&&r.left>=0&&e.contains(top)?'':'the button '+Math.round(r.width)+' px is under '+(top&&(top.id||top.tagName))});
  // Nose to nose on the lawn. The girl of the first player comes along with her leash.
  const place=(p,z,heading)=>p.evaluate(([z,h])=>{const w=liliTest.outing.debug().walk,a=w.lead();Object.assign(a,{x:1,z,heading:h,way:[],goal:null});for(const o of [w.girl,w.dog])if(o!==a&&!w.away(o))Object.assign(o,{x:2.7,z:z-.5,way:[],goal:null})},[z,heading]);
  const acting=(p,h)=>p.evaluate(h=>{const w=liliTest.outing.debug().walk;return w.antics.acting(h)},h);
  const until=async(what,fn,ms=9000)=>{for(const end=Date.now()+ms;Date.now()<end;await wait(60))if(await fn())return;assert.fail(what)};
  try{
    const [a,b]=await Promise.all([guest('Папа',1024,768),guest('Тома',390,844)]);
    step='two in the yard';await join(a,1);await join(b,2);await wait(700);
    const done=new Set();
    for(let i=0;i<12&&!['sniff','lick','bow'].every(k=>done.has(k));i++){
      await Promise.all([place(a,9,0),place(b,10.1,Math.PI)]);await until('no button near a friend',()=>button(a));const id=await button(a);step=id;
      // Fingers of 58 px and nothing lies over the button.
      if(!done.size){await wait(500);for(const p of [a,b]){const r=await free(p);assert(r==='',r)}}
      await a.tap('#yard-prank');
      if(id==='bow'){await until('the bow is not seen by both',async()=>(await Promise.all([a,b].map(p=>p.evaluate(()=>liliTest.outing.debug().walk.antics.bow())))).every(h=>h==='cat'));await shot(b,'bow')}
      else{
        await until(id+' is not seen on the other screen',()=>acting(b,'dog'));await wait(450);await shot(a,id);
        if(id==='five'&&!done.has(id)){await until('nobody holds out a paw',()=>b.evaluate(()=>document.getElementById('yard-prank').classList.contains('answer')));await b.tap('#yard-prank',{force:true});await until('no answer',async()=>await acting(a,'cat')==='clap')}
      }
      done.add(id);await until(id+' does not end',async()=>!await acting(a,'dog')&&!await a.evaluate(()=>liliTest.outing.debug().walk.busy()))
    }
    assert(['sniff','lick','bow'].every(k=>done.has(k)),[...done].join());
    step='home';
    await Promise.all([a,b].map(async p=>{await p.tap('#pause');await p.tap('#yard-leave');await p.waitForFunction(()=>!document.getElementById('hud').classList.contains('yard')&&!liliTest.outing.busy()&&liliTest.state.mode==='chase')}));
    await until('they do not meet at home',async()=>(await Promise.all([a,b].map(p=>p.evaluate(()=>!liliTest.chase.debug().bot)))).every(Boolean),12000);
    const gap=await a.evaluate(()=>Math.hypot(liliTest.state.p.x-liliTest.state.other.x,liliTest.state.p.z-liliTest.state.other.z));assert(gap>.45,'one stands inside the other: '+gap.toFixed(2));
    for(let i=0;i<2;i++){
      await until('no button at home',()=>button(a));const id=await button(a);step='home '+id;
      await wait(400);const r=await free(b);assert(r==='',r);
      await a.tap('#yard-prank');await until(id+' is not seen at home by the other',()=>b.evaluate(()=>liliTest.state.antics.look('dog').on));await wait(400);await shot(a,'home-'+id);await shot(b,'home-'+id+'-b');
      await until(id+' does not end at home',()=>a.evaluate(()=>!liliTest.state.antics.look('dog').on))
    }
    // Back in the menu nothing of it is left.
    step='menu';await a.tap('#pause');await a.tap('#home');await wait(300);
    assert(await a.evaluate(()=>document.getElementById('yard-prank').hidden&&!liliTest.state.antics&&liliTest.world.dog.root.rotation.x===0&&liliTest.world.dog.root.scale.y===1),'a trace of the prank is left');
    assert.deepEqual(errors,[]);console.log('PASS · pranks in two browsers:',[...done].join(', '),'and at home')
  }catch(e){console.error('step:',step,'\n',e.stack||e,errors.slice(0,4).join('\n'));process.exitCode=1}
  finally{await Promise.race([browser.close(),wait(4000)]);process.exit()}
})();
