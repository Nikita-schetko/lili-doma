// A child who presses everything, with a real page and real fingers: any button one can see, the cards, the stick, the
// floor, keys, long and short, in all games of the flat. A hero after the other, each in a room of his own. Watched all
// the time: errors of the page, a button on or under another one, a button outside of the screen. Every now and then the
// hands let go, and then the picture must be that of the beginning: no darkness, nothing over it, he stands on the
// floor as big as before and walks where the stick wants him.
// PLACE=yard: the same in the yard, SEASON=summer|winter.
//   BASE=http://127.0.0.1:4175/ HERO=dog,girl,cat,red SECONDS=180 SEED=3 SIZE=390x844 SHOTS=/folder node tests/home-wild.cjs   (debug build)
const {chromium,webkit}=require('./browser.cjs'),assert=require('node:assert/strict'),{alone}=require('./menu.cjs');
const base=process.env.BASE||'http://127.0.0.1:4175/',shots=process.env.SHOTS,kind=process.env.ENGINE==='webkit'?webkit:chromium,seconds=+process.env.SECONDS||25,wait=ms=>new Promise(r=>setTimeout(r,ms));
const inYard=process.env.PLACE==='yard',season=process.env.SEASON||'summer';
const [width,height]=(process.env.SIZE||'1024x768').split('x').map(Number),which=(process.env.HERO||'dog,girl,cat,red').split(',');
let seed=(+process.env.SEED||1)*7919;const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296),pick=l=>l[Math.floor(random()*l.length)];
// These lead out of the flat or out of the page: other checks have them.
const out=['home','yard-leave','go-out','yard-crew','duo','spectate','sound','viewer','viewer-share','view-start','camera-mode','walk','race','hide-seek','together','in-yard','hall-back','study-parent'];
const faults=new Map();const fault=(key,text)=>{const q=faults.get(key);if(q)q.n++;else{faults.set(key,{n:1,text});return true}};
// ---- In the page
function visible(){
  const list=[];for(const e of document.querySelectorAll('button,[role=button]')){
    if(!e.offsetWidth||getComputedStyle(e).visibility==='hidden'||+getComputedStyle(e).opacity<.2)continue;const r=e.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2,t=document.elementFromPoint(x,y);
    list.push({id:e.id||e.closest('[id]')&&e.closest('[id]').id+'>'+e.textContent.trim().slice(0,14),hud:!!e.closest('#hud'),x,y,l:r.left,t:r.top,w:r.width,h:r.height,free:!!t&&(e===t||e.contains(t)),by:t?t.id||t.closest('[id]')&&t.closest('[id]').id||t.tagName:'nothing',inside:x>0&&y>0&&x<innerWidth&&y<innerHeight,text:e.textContent.trim().slice(0,18)})
  }
  return list
}
function look(){
  const yard=liliTest.state.mode==='yard';if(yard){
    const o=liliTest.outing,w=o.debug().walk,b=w.lead(),seen=Array.from(document.querySelectorAll('#hud>*,body>*')).filter(e=>e.offsetWidth&&e.offsetHeight&&getComputedStyle(e).visibility!=='hidden'&&+getComputedStyle(e).opacity>.05&&!/^(SCRIPT|STYLE)$/.test(e.tagName)).map(e=>e.id||e.className||e.tagName);
    return {me:w.me(),mode:'yard',busy:w.games.busy()||w.busy()||w.see.riding()||w.car.riding(),only:w.games.only(),night:false,light:0,seen,hud:document.getElementById('hud').className,x:b.x,z:b.z,y:b.y,floor:w.tom.on||w.tom.den||b.air?b.y:0,air:!!b.air,model:null,shown:true,lens:[],shot:0,loading:!document.getElementById('loading').hidden,curtain:o.busy()}
  }
  const L=liliTest,s=L.state,g=L.games,house=s.house,me=house?house.hero:'dog',m=L.world.model(me),night=L.world.scene.getObjectByName('Night'),hud=document.getElementById('hud');
  const seen=Array.from(document.querySelectorAll('#hud>*,body>*')).filter(e=>e.offsetWidth&&e.offsetHeight&&getComputedStyle(e).visibility!=='hidden'&&+getComputedStyle(e).opacity>.05&&!/^(SCRIPT|STYLE)$/.test(e.tagName)).map(e=>e.id||e.className||e.tagName);
  return {me,lamps:g.rules?g.rules.find('hall').g.lights.bits:0,mode:s.mode,busy:g.busy(),only:g.only(),night:!!night&&night.visible,light:g.light.k,seen,hud:hud.className,x:s.p.x,y:s.p.y,z:s.p.z,floor:s.floor,air:!!s.air,fun:s.fun&&s.fun.k>.05?Object.keys(s.fun).filter(k=>Math.abs(s.fun[k])>.02).join():'',
    model:m?[m.root.position.y,m.root.scale.x,m.root.scale.y,m.root.rotation.x,m.root.rotation.z].map(v=>+v.toFixed(3)):null,shown:!!m&&m.root.visible,lens:L.world.camera.position.toArray().map(v=>+v.toFixed(2)),shot:g.shot.k,loading:!document.getElementById('loading').hidden}
}
const pressed=new Set();
async function hands(page,hero,errors){
  const p=page,did=[];let shot=0;const end=Date.now()+seconds*1000,first=await p.evaluate(look);let rest=Date.now()+9000+random()*6000;
  const note=async(key,text)=>{if(fault(key,hero+': '+text+'\n      '+did.slice(-8).join(' · '))&&shots)await p.screenshot({path:shots+'/wild-'+hero+'-'+(++shot)+'.jpg',type:'jpeg',quality:70}).catch(()=>{})};
  const release=async()=>{
    did.push('LETS GO');for(let i=0;i<4;i++){await p.keyboard.press('Escape');await wait(80);if(await p.evaluate(()=>document.getElementById('overlay').hidden))break}
    await p.evaluate(()=>{const L=liliTest;for(const id of ['close','resume','trick-close','study-close','play-close']){const e=document.getElementById(id);if(e&&e.offsetWidth)e.click()}if(L.state.mode==='yard'){const w=L.outing.debug().walk;w.games.rounds.quit();w.antics.grab(false);w.stop();return}if(L.games.rules){L.games.rules.rounds.quit();L.games.rules.stop()}L.nooks.free();if(L.toys)L.toys.toss();const a=document.getElementById('toss');if(a&&a.offsetWidth)a.click()});
    await wait(1500);await p.evaluate(()=>{const L=liliTest;if(!document.getElementById('overlay').hidden)document.getElementById('resume').click();if(L.state.mode==='yard'){L.outing.debug().walk.stop();return}L.nooks.free();if(L.games.rules)L.games.rules.stop()});await wait(3800);
    let q=await p.evaluate(look);
    // He may have walked out through the front door by himself: home again.
    if(q.mode==='yard'&&first.mode!=='yard'){did.push('HOME AGAIN');await p.waitForFunction(()=>!liliTest.outing.busy());await p.evaluate(()=>liliTest.outing.click('yard-leave'));await p.waitForFunction(()=>liliTest.state.mode!=='yard'&&!liliTest.outing.busy()&&!liliTest.state.door.busy());await wait(2500);q=await p.evaluate(look)}
    if(q.loading)await note('the page says it is loading',JSON.stringify(q.seen));
    // The lamp he has switched off himself comes on again after fifty seconds.
    if((q.night||q.light>.02)&&!q.lamps)await note('it stays dark',q.light+' '+q.hud);
    if(q.busy)await note('a game does not let go',q.hud);
    if(!q.shown)await note('one does not see him','');
    if(!q.air&&(q.y>q.floor+.04||q.model&&Math.abs(q.model[0]-q.y)>.35))await note('he hangs in the air',q.y+' '+q.floor+' '+q.model);
    if(q.mode!==first.mode)await note('he is somewhere else: '+q.mode,q.hud);if(q.curtain)await note('the curtain does not go up',q.hud);
    if(q.model&&Math.abs(q.model[1]-1)>.06||q.model&&Math.abs(q.model[2]-1)>.06)await note('he has another size',String(q.model));
    if(q.model&&Math.abs(q.model[3])+Math.abs(q.model[4])>.25&&!q.busy)await note('he lies askew',String(q.model));
    if(q.shot>.02&&!q.busy)await note('the lens stays with the game',q.shot+' '+q.lens);
    const more=q.seen.filter(id=>!first.seen.includes(id)&&!/^(tip|yard-act|yard-prank|play-object|toss|go-out|tricks|wash-join|yard-tags|play-medal|trick-hit|throw|fetch|muddy|play-round|parent|hush-air|car-|wish|chores|counter|yard-photo|play-count)/.test(id));if(more.length&&!q.only)await note('something is left over the picture: '+more.join(),q.hud);
    // He walks.
    await p.keyboard.down('ArrowUp');await wait(700);await p.keyboard.up('ArrowUp');let far=Math.hypot((await p.evaluate(look)).x-q.x,(await p.evaluate(look)).z-q.z);
    if(far<.3){await p.keyboard.down('ArrowDown');await wait(900);await p.keyboard.up('ArrowDown');const r=await p.evaluate(look);far=Math.hypot(r.x-q.x,r.z-q.z);if(far<.3)await note('he cannot walk',far.toFixed(2)+' '+[q.x,q.z].map(v=>v.toFixed(2))+' '+r.hud+' '+r.seen.join())}
  };
  while(Date.now()<end){
    const list=await p.evaluate(visible),ok=list.filter(b=>b.free&&b.inside);
    // What a child sees: no button lies on another, none is cut off, nothing covers one of them.
    // The shelf of the old pranks is a window of its own, and behind the curtain nothing shall be pressed.
    if(!list.some(b=>/^(yard-fade|door-light)$/.test(b.by))&&!list.some(b=>!b.hud&&b.free||b.id==='trick-close')){
      for(const b of list.filter(b=>b.hud)){if(!b.free&&b.inside&&!/^(world|HTML|BODY)$/.test(b.by)&&!/trick/.test(b.id))await note('button '+b.id+' is covered by '+b.by,b.text);if(b.l<-1||b.t<-1||b.l+b.w>width+1||b.t+b.h>height+1)await note('button '+b.id+' is cut off',[b.l,b.t,b.w,b.h].map(Math.round)+' '+b.text)}
      const h=list.filter(b=>b.hud&&!/trick/.test(b.id));h.forEach((a,i)=>h.slice(i+1).forEach(b=>{const x=Math.min(a.l+a.w,b.l+b.w)-Math.max(a.l,b.l),y=Math.min(a.t+a.h,b.t+b.h)-Math.max(a.t,b.t);if(x>5&&y>5)note('buttons '+a.id+' and '+b.id+' lie on each other',Math.round(x)+'x'+Math.round(y)+' '+a.text+' / '+b.text)}))
    }
    const may=ok.filter(b=>!out.includes(b.id)&&!/Гулять во дворе|Домой|Идём домой/.test(b.text)&&!/toss|parent/.test(b.id)),n=random();
    try{
      if(n<.52&&may.length){
        const act=may.filter(b=>/^(yard-act|yard-prank|play-open|play-object|jump|woof)$/.test(b.id)||!b.hud),b=act.length&&random()<.8?pick(act):pick(may);did.push(b.id+(b.text&&b.id!==b.text?'«'+b.text+'»':''));pressed.add(did[did.length-1]);
        if(random()<.35){await p.mouse.move(b.x,b.y);await p.mouse.down();await wait(pick([150,500,900,1500]));await p.mouse.up()}else await p.touchscreen.tap(b.x,b.y)
      }else if(n<.62){const k=pick(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight']);did.push(k);await p.keyboard.down(k);await wait(pick([100,400,1200]));await p.keyboard.up(k)}
      else if(n<.78){const x=width*(.15+.7*random()),y=height*(.3+.45*random()),b=list.find(b=>x>b.l-4&&x<b.l+b.w+4&&y>b.t-4&&y<b.t+b.h+4);if(!b){did.push('a finger on the picture');await p.touchscreen.tap(x,y)}}
      else if(n<.90){const k=pick(['KeyX','KeyG','Space','KeyB','KeyZ','KeyX','Escape','Enter','KeyM','KeyC']);did.push(k);await p.keyboard.press(k,{delay:pick([20,20,400])})}
      else if(n<.94&&may.length>1){const a=pick(may),b=pick(may);did.push('at once '+a.id+' + '+b.id);await p.evaluate(ids=>{for(const id of ids){const e=document.getElementById(id);if(e)e.click()}},[a.id,b.id])}
      await wait(pick([30,120,400]))
    }catch(e){await note('the hands got stuck',e.message.slice(0,200))}
    while(errors.length)await note('ERROR '+errors[0].split('\n')[0],errors.shift().split('\n').slice(0,5).join('\n        '));
    if(Date.now()>rest){await release();rest=Date.now()+9000+random()*8000}
  }
  await release();while(errors.length)await note('ERROR '+errors[0].split('\n')[0],errors.shift().split('\n').slice(0,5).join('\n        '))
}
(async()=>{
  const browser=await kind.launch(kind===chromium?{args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']}:{});let step='';
  try{
    for(const hero of which){
      step=hero+' comes home';const c=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,isMobile:true,hasTouch:true}),p=await c.newPage(),errors=[];
      p.on('console',m=>{if(m.type()==='error'&&!/status of 40|ERR_/.test(m.text()))errors.push(m.text())});p.on('pageerror',e=>errors.push(e.stack||e.message));p.setDefaultTimeout(20000);
      if(inYard&&hero!=='red'){await p.goto(base+'?yard=1&season='+season+'&who='+hero);await p.waitForFunction(()=>window.liliTest&&document.getElementById('loading').hidden&&liliTest.state.mode==='yard'&&!liliTest.outing.busy());if(hero==='dog')await p.evaluate(()=>liliTest.outing.click('yard-swap'))}
      else if(hero==='dog'){await p.goto(base);await p.waitForFunction(()=>window.liliTest&&document.getElementById('loading').hidden);await alone(p,'free')}
      else{
        const home=Array.from({length:32},()=>'0123456789abcdef'[Math.floor(Math.random()*16)]).join('');await p.goto(base+'#yard='+home);await p.waitForFunction(()=>window.liliTest&&document.getElementById('loading').hidden);
        const seat={dog:0,cat:1,girl:2,red:3}[hero];await p.fill('#lobby-name','Соня');await p.tap('#lobby-ask .lobby-yellow');await p.waitForFunction(i=>document.querySelectorAll('.lobby-seat')[i].dataset.state==='free',seat);await p.locator('#lobby-seats .lobby-seat').nth(seat).tap();
        await p.waitForFunction(()=>document.getElementById('hud').classList.contains('yard')&&!liliTest.outing.busy()&&liliTest.outing.party());if(!inYard){await p.tap('#pause');await p.tap('#yard-leave');await p.waitForFunction(()=>liliTest.chase.visiting()&&!liliTest.outing.busy())}
      }
      await wait(4000);step=hero+' plays';assert.equal((await p.evaluate(look)).me,hero,'another hero has come home');await hands(p,hero,errors);await c.close();console.log(hero+' has played '+seconds+' s, faults '+faults.size)
    }
    if(process.env.LOUD)console.log([...pressed].join(' · '));for(const [k,q] of faults)console.log('  · '+k+' ×'+q.n+'\n    '+q.text);
    assert.equal(faults.size,0,'the page does not bear wild hands');console.log('PASS · wild hands '+(inYard?'in the yard, '+season:'at home')+', '+which.join()+', '+width+'x'+height+', '+pressed.size+' different buttons')
  }catch(e){console.error('FAIL at «'+step+'» '+(e.stack||e).toString().slice(0,600));process.exitCode=1}
  finally{await Promise.race([browser.close(),wait(4000)]);process.exit()}
})();
