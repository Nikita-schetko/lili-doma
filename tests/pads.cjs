// The row of big buttons with real fingers, in the flat and in the yard: heard the moment a finger comes down, two at once,
// the keyboard, the mouse, gone while a finger lies on it; and a finger on the picture that a game takes for itself.
//   BASE=http://127.0.0.1:4175/ SHOTS=/folder SIZE=390x844 node tests/pads.cjs   (debug build)
const {chromium}=require('./browser.cjs'),assert=require('node:assert/strict'),{alone}=require('./menu.cjs');
const base=process.env.BASE||'http://127.0.0.1:4175/',shots=process.env.SHOTS,wait=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
  const browser=await chromium.launch({args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']}),errors=[];
  async function page(width,height,touch=true){
    const c=await browser.newContext({viewport:{width,height},isMobile:touch,hasTouch:touch}),p=await c.newPage();p.setDefaultTimeout(20000);p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});p.on('pageerror',e=>errors.push(e.stack||e.message));
    await p.goto(base);await p.waitForFunction(()=>window.liliTest&&document.getElementById('loading').hidden);return p
  }
  // A made-up game in place of the real ones: it writes down whatever it hears.
  const plug=(p,yard,n)=>p.evaluate(([yard,n])=>{
    window.log=[];window.lit=0;window.n=n;const G=yard?liliTest.outing.debug().walk.games:liliTest.games.rules,icons=['paw','heart','bone','star'];
    G.pads=()=>window.n?{list:icons.slice(0,window.n).map((icon,i)=>({id:'p'+i,icon,label:'К'+i,color:['#ffd0c4','#c9e8ff','#d8f5c4','#ffe9a8'][i],lit:window.lit===i})),down:i=>log.push('d'+i),up:(i,t)=>log.push('u'+i+(t>=0?'':'?'))}:null;
    G.finger=(k,q)=>{log.push('f'+k);if(k===1)window.moved=(window.moved||0)+Math.abs(q.dx)+Math.abs(q.dy);window.spot=q.at&&q.at({x:0,y:0,z:0});return window.n>0}
  },[yard,n]).then(()=>n?p.waitForFunction(n=>document.querySelectorAll('#play-pads button').length===n,n):p.waitForFunction(()=>document.getElementById('play-pads').hidden));
  const heard=p=>p.evaluate(()=>log.splice(0).join(' ')),middle=(p,i)=>p.evaluate(i=>{const r=document.querySelectorAll('#play-pads button')[i].getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]},i);
  // Nothing hangs over the edge, nothing lies on another button.
  const fits=p=>p.evaluate(()=>{const bad=[];for(const b of document.querySelectorAll('#play-pads button')){const r=b.getBoundingClientRect(),t=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);if(!t||!b.contains(t))bad.push('covered');if(r.width<58)bad.push('small '+r.width);if(r.left<0||r.right>innerWidth||r.bottom>innerHeight)bad.push('over the edge');
    for(const id of ['stick','woof','jump','yard-act','yard-prank','play-open']){const o=document.getElementById(id);if(!o||!o.offsetWidth)continue;const q=o.getBoundingClientRect();if(r.left<q.right-3&&q.left<r.right-3&&r.top<q.bottom-3&&q.top<r.bottom-3)bad.push('lies on '+id)}}return bad});
  const touches=async(p,type,list)=>{const s=p.cdp||(p.cdp=await p.context().newCDPSession(p));await s.send('Input.dispatchTouchEvent',{type,touchPoints:list.map(([x,y],id)=>({x,y,id}))})};
  async function hands(p,name,yard){
    for(const n of [2,3,4]){await plug(p,yard,n);await wait(160);assert.deepEqual(await fits(p),[],name+' '+n);if(shots)await p.screenshot({path:shots+'/'+name+'-'+n+'.jpg',type:'jpeg',quality:84})}
    await plug(p,yard,2);await wait(120);const a=await middle(p,0),b=await middle(p,1);
    await touches(p,'touchStart',[a]);assert.equal(await heard(p),'d0',name+': not at once');await touches(p,'touchStart',[a,b]);assert.equal(await heard(p),'d1',name+': the second finger is not heard');
    await touches(p,'touchEnd',[]);assert.deepEqual((await heard(p)).split(' ').sort(),['u0','u1'],name+': not let go');
    await touches(p,'touchStart',[a]);await p.evaluate(()=>{window.n=0});await wait(120);assert.equal(await heard(p),'d0 u0',name+': gone under the finger');await touches(p,'touchEnd',[]);assert.equal(await p.evaluate(()=>document.getElementById('play-pads').hidden),true);
    // The picture: the game has the finger and the camera stands, then it does not want it and the camera turns.
    const yaw=()=>p.evaluate(yard=>{const c=yard?liliTest.outing.debug().yard.camera:liliTest.world.camera;return Math.atan2(c.matrixWorld.elements[8],c.matrixWorld.elements[10])},yard),w=await p.evaluate(()=>innerWidth),h=await p.evaluate(()=>innerHeight),slide=async()=>{await touches(p,'touchStart',[[w*.42,h*.40]]);for(let i=1;i<9;i++){await touches(p,'touchMove',[[w*.42+i*13,h*.40]]);await wait(16)}await touches(p,'touchEnd',[]);await wait(400)};
    await plug(p,yard,2);await wait(900);let was=await yaw();await slide();const l=await heard(p);assert(/^f0( f1){6,} f2$/.test(l),name+': '+l);assert(Math.abs(await yaw()-was)<.03,name+': the camera turns with it');assert(await p.evaluate(()=>window.moved>90&&typeof window.spot.x==='number'));
    await plug(p,yard,0);await wait(120);was=await yaw();await slide();assert(Math.abs(await yaw()-was)>.1,name+': the camera does not turn any more')
  }
  try{
    await Promise.all((process.env.SIZE||'1024x768,390x844,844x390,768x1024').split(',').filter(Boolean).map(v=>v.split('x').map(Number)).map(async([w,h])=>{
      const p=await page(w,h);await alone(p,'free');await p.waitForFunction(()=>liliTest.games.rules);await wait(500);await hands(p,'home-'+w,false);
      if(w!==768){await p.evaluate(()=>liliTest.outing.open());await p.waitForFunction(()=>document.getElementById('hud').classList.contains('yard')&&!liliTest.outing.busy());await wait(900);await hands(p,'yard-'+w,true)}
      await p.context().close()
    }));
    if(process.env.SIZE&&!/keys/.test(process.env.KEYS||'')){assert.deepEqual(errors,[]);console.log('PASS · '+process.env.SIZE);return}
    // Before a computer: mouse and keys, and the arrows do not walk meanwhile.
    const p=await page(1280,800,false);await alone(p,'free','click');await p.waitForFunction(()=>liliTest.games.rules);await wait(400);await plug(p,false,2);await wait(150);const a=await middle(p,0);
    await p.mouse.move(...a);await p.mouse.down();assert.equal(await heard(p),'d0');await p.mouse.up();assert.equal(await heard(p),'u0');
    const from=await p.evaluate(()=>liliTest.state.p.x+liliTest.state.p.z);await p.keyboard.down('ArrowRight');await wait(300);assert.equal(await heard(p),'d1');await p.keyboard.up('ArrowRight');assert.equal(await heard(p),'u1');await p.keyboard.press('Digit1');assert.equal(await heard(p),'d0 u0');
    assert(Math.abs(await p.evaluate(()=>liliTest.state.p.x+liliTest.state.p.z)-from)<.01,'she walks with the arrows');if(shots)await p.screenshot({path:shots+'/keys.jpg',type:'jpeg',quality:84});
    assert.deepEqual(errors,[]);console.log('PASS · big buttons and the finger on the picture: flat and yard, four screens, two fingers, mouse and keys')
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
