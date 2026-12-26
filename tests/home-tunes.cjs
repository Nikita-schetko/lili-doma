// The glockenspiel and the blue speaker with real fingers. Lili alone: the keys, the round, the ear, a song by the drops,
// the cross, the menu in the middle; then the kitchen: a bang, the first step of the dance, back on the shelf. Then two players in the
// common flat: one round for both, the same music at the same place, really heard (muted, but measured).
//   BASE=http://127.0.0.1:4175/ SHOTS=/folder PART=alone|two SIZE=1024x768,390x844,844x390 ENGINE=webkit node tests/home-tunes.cjs   (debug build)
const quiet=require('./browser.cjs'),loud=require('playwright'),assert=require('node:assert/strict'),{alone}=require('./menu.cjs');
const base=process.env.BASE||'http://127.0.0.1:4175/',shots=process.env.SHOTS,part=process.env.PART||'',webkit=process.env.ENGINE==='webkit',wait=ms=>new Promise(r=>setTimeout(r,ms));
const args=['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist','--mute-audio'];
(async()=>{
  const browser=await (webkit?quiet.webkit.launch():quiet.chromium.launch({args})),errors=[],pages=[];let step='',ear=null;
  async function page(width,height,url,from=browser){
    const c=await from.newContext({viewport:{width,height},deviceScaleFactor:1,isMobile:!webkit,hasTouch:true}),p=await c.newPage();pages.push(p);
    p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});p.on('pageerror',e=>errors.push(e.stack||e.message));p.setDefaultTimeout(20000);
    // What really goes to the loudspeaker: a meter before it.
    await p.addInitScript(()=>{window.ears=[];if(!window.AudioNode)return;const was=AudioNode.prototype.connect;AudioNode.prototype.connect=function(to,...v){if(this.context.createAnalyser&&to===this.context.destination){const a=this.context.createAnalyser();a.fftSize=2048;was.call(this,a);window.ears.push(a)}return was.call(this,to,...v)};
      window.level=()=>Math.max(0,...window.ears.map(a=>{const d=new Float32Array(2048);a.getFloatTimeDomainData(d);let s=0;for(const x of d)s+=x*x;return Math.sqrt(s/2048)}))});
    await p.goto(url);await p.waitForFunction(()=>window.liliTest&&document.getElementById('loading').hidden);
    await p.evaluate(()=>{window.G=()=>liliTest.games.rules&&liliTest.games.rules.find('tunes');window.K=()=>liliTest.games.rules&&liliTest.games.rules.find('speaker');window.act=()=>{const o=liliTest.games.rules&&liliTest.games.rules.button();return o?o.id:''}});return p
  }
  const shot=async(p,name)=>{if(shots)await p.screenshot({path:shots+'/'+name+'.jpg',type:'jpeg',quality:86})};
  const put=(p,x,z,k)=>p.evaluate(([x,z,k])=>{const s=liliTest.state;Object.assign(s.p,{x,z,y:.018});s.floor=.018;s.air=false;s.heading=k;s.yaw=Math.PI-k;s.resetCamera=true;liliTest.location()},[x,z,k]);
  const until=(p,f,arg,why,ms=9000)=>p.waitForFunction(f,arg,{timeout:ms}).catch(async()=>{throw Error(why+' '+await p.evaluate(()=>act()+' '+JSON.stringify(G()&&G().board())))});
  // Where a key is on the screen, by the page's own words: 0…7 the bars, 8 the drum, 9 the voice.
  const spot=(p,k)=>p.evaluate(k=>{const r=document.getElementById('tunes-keys').getBoundingClientRect(),[x,y]=liliTest.games.parts().find(q=>q.name==='tunes').where(k);return [r.left+x,r.top+y]},k);
  const hit=async(p,k)=>{const [x,y]=await spot(p,k);await p.touchscreen.tap(x,y)};
  const fits=p=>p.evaluate(()=>{const bad=[],c=document.getElementById('tunes-keys').getBoundingClientRect();if(c.left<0||c.right>innerWidth+.5||c.bottom>innerHeight+.5||c.top<innerHeight*.2)bad.push('keys '+[c.left,c.top,c.right,c.bottom]);
    for(const b of document.querySelectorAll('#tunes button')){const r=b.getBoundingClientRect(),t=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);if(r.height<38||r.left<0||r.right>innerWidth||r.top<0||r.bottom>innerHeight||!t||!b.contains(t))bad.push((b.dataset.do+' '+b.dataset.v)+[r.left,r.top,r.right,r.bottom].map(Math.round))}return bad});
  const sit=async(p,id='tunes-play')=>{await until(p,id=>act()===id,id,'no button '+id);await wait(450);await p.tap('#yard-act');await until(p,()=>G().board()&&!document.getElementById('tunes').hidden,null,'no keys on the screen');await wait(900)};
  // The game itself: tests/home-dance.cjs. Here: it begins, one repeats the first move, and the stick leads away.
  const dance=async p=>{await until(p,()=>act()==='speaker-dance',null,'no dance');await wait(450);await p.tap('#yard-act');await until(p,()=>K().game.st==='mine',null,'it is never my turn',12000);const i=await p.evaluate(()=>K().game.want()),r=await p.evaluate(i=>{const r=document.querySelectorAll('#play-pads button')[i].getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]},i);await p.touchscreen.tap(...r);await until(p,()=>K().game.n===1,null,'the right button is not heard')};
  try{
    if(part!=='two')for(const [width,height] of (process.env.SIZE||'1024x768,390x844,844x390').split(',').map(v=>v.split('x').map(Number))){
      const p=await page(width,height,base),name=width+'-';step=width+' the toy';await alone(p,'free');await wait(600);await put(p,8.4,-2.3,Math.PI*.42);await wait(700);await shot(p,name+'toy');
      const rest=await p.evaluate(()=>{let calls=0,tri=0;liliTest.world.scene.getObjectByName('Tunes').traverse(m=>{if(m.isMesh&&m.visible){calls++;tri+=(m.geometry.index?m.geometry.index.count:m.geometry.attributes.position.count)/3*(m.count||1)}});return [calls,tri]});assert(rest[0]<=2&&rest[1]<3000,'too much for a toy at rest: '+rest);
      await put(p,8.7,-1.95,Math.PI/2);await sit(p);assert.deepEqual(await fits(p),[]);
      step=width+' the round';for(const k of [0,2,8,4,9]){await hit(p,k);await wait(280)}assert.deepEqual(await p.evaluate(()=>G().loop.hits.map(q=>q.key)),[0,2,8,4,9],'another key than the finger');await shot(p,name+'round');await until(p,()=>G().loop.hits.every(q=>q.life<4),null,'it does not come again');
      step=width+' a slide';const [x0,y0]=await spot(p,0),[x1]=await spot(p,5),n=await p.evaluate(()=>G().now.struck);await p.mouse.move(x0,y0);await p.mouse.down();await p.mouse.move(x1,y0,{steps:3});await p.mouse.up();assert(await p.evaluate(()=>G().now.struck)>=n+6,'the slide loses bars');
      step=width+' the ear';await p.tap('#tunes-tabs [data-v=echo]');await until(p,()=>G().board().echo.phase==='play',null,'she never shows');for(const k of await p.evaluate(()=>G().board().echo.list))await hit(p,k),await wait(110);await until(p,()=>G().board().echo.n===3,null,'three do not follow two');await shot(p,name+'ear');assert.deepEqual(await fits(p),[]);
      step=width+' a song';await p.tap('#tunes-tabs [data-v=tune]');await wait(200);await shot(p,name+'songs');if(width!==844)assert.deepEqual(await fits(p),[]);await p.tap('#tunes-low [data-v=lamb]');
      for(let i=0;i<1800&&await p.evaluate(()=>G().board().task.phase==='go');i++){const k=await p.evaluate(()=>{const t=G().board().task;return t.at>=t.notes[t.i].at-.3?t.notes[t.i].key:-1});if(k<0)await wait(20);else await hit(p,k);if(i===240)await shot(p,name+'drops')}
      await until(p,()=>G().board().task.phase==='done',null,'the song has no end');await wait(300);await shot(p,name+'done');assert(await p.evaluate(()=>G().board().task.stars)>=2);assert.deepEqual(await fits(p),[]);await p.tap('#tunes-low [data-do=fast]');assert.equal(await p.evaluate(()=>G().board().task.fast),1);
      step=width+' away from it';await p.tap('#tunes-top [data-do=off]');await until(p,()=>!G().on.dog&&document.getElementById('tunes').hidden,null,'she stays there');const from=await p.evaluate(()=>liliTest.state.p.x);await put(p,8.8,-1.9,-Math.PI/2);await p.keyboard.down('w');await wait(600);await p.keyboard.up('w');assert(await p.evaluate(()=>liliTest.state.p.x)<8.6,'she cannot walk '+from);
      step=width+' the menu in the middle';await put(p,8.7,-1.95,Math.PI/2);await sit(p);await p.tap('#pause');await p.tap('#home');await wait(300);assert(await p.evaluate(()=>document.getElementById('tunes').hidden&&!liliTest.state.fun&&!document.getElementById('hud').classList.contains('tunes-on')));await alone(p,'free');await wait(500);
      step=width+' the speaker';await put(p,4.1,-4.5,-Math.PI/2);await until(p,()=>act()==='speaker-on',null,'no speaker');await wait(450);await p.tap('#yard-act');await until(p,()=>K().acts.dog&&K().acts.dog.t>.7,null,'she does not jump');await shot(p,name+'bang');await until(p,()=>K().now()&&K().out(),null,'no music on the table');await until(p,()=>!K().acts.dog||K().acts.dog.kind==='dance',null,'she stays on the sofa');
      step=width+' dancing';await put(p,4.6,-1.5,Math.PI*.8);await dance(p);await wait(300);await shot(p,name+'dance');await p.tap('#jump');await until(p,()=>!K().at()&&!document.getElementById('flat-more').hidden,null,'the arrow does not lead away');
      step=width+' off';await until(p,()=>!K().acts.dog,null,'she dances for ever');const song=await p.evaluate(()=>K().now().n);assert(await p.isVisible('#flat-more-0')&&await p.isVisible('#flat-more-1'),'no second buttons');await p.tap('#flat-more-0');assert.equal(await p.evaluate(()=>K().now().n),song+1,'no other song');await wait(900);await shot(p,name+'more');await p.tap('#flat-more-1');await until(p,()=>!K().now()&&!K().out(),null,'it does not go back on the shelf');await until(p,()=>document.getElementById('flat-more').hidden,null,'the buttons stay');
      await p.context().close();console.log(width+'x'+height+' OK')
    }
    if(part!=='alone'&&!webkit){
      ear=await loud.chromium.launch({args});
      const home=Array.from({length:32},()=>'0123456789abcdef'[Math.floor(Math.random()*16)]).join('');
      const guest=async(who,seat,w,h)=>{const p=await page(w,h,base+'#yard='+home,ear);await p.fill('#lobby-name',who);await p.tap('#lobby-ask .lobby-yellow');await p.waitForFunction(i=>document.querySelectorAll('.lobby-seat')[i].dataset.state==='free',seat);await p.locator('#lobby-seats .lobby-seat').nth(seat).tap();
        await p.waitForFunction(()=>document.getElementById('hud').classList.contains('yard')&&!liliTest.outing.busy()&&liliTest.outing.party());await p.tap('#pause');await p.tap('#yard-leave');await p.waitForFunction(()=>liliTest.chase.visiting()&&!liliTest.outing.busy());await until(p,()=>!!G(),null,'no games');return p};
      const hears=async p=>{let m=0;for(let i=0;i<14;i++){m=Math.max(m,await p.evaluate(()=>level()));await wait(60)}return m};
      step='the girl sits down';const g=await guest('Соня',2,1024,768);await wait(1000);await put(g,8.7,-1.95,Math.PI/2);await sit(g);for(const k of [0,4,8,2])await hit(g,k),await wait(280);assert(await hears(g)>.01,'one hears nothing');
      step='Lili comes';await until(g,()=>G().on.dog&&G().on.dog.k>=1,null,'Lili does not come',16000);
      step='a second player';const d=await guest('Папа',1,390,844);await until(d,()=>G()&&G().on.girl,null,'he does not know that she plays');await put(d,8.6,-1.9,Math.PI/2);await sit(d,'tunes-join');
      for(let i=0;i<16;i++){await hit(d,[8,7,3,9][i%4]);await hit(g,[0,2,4,5][i%4]);await wait(200)}await until(g,()=>G().now.yay>.8,null,'a full round is no feast',12000);await shot(g,'two-girl');await shot(d,'two-cat');assert(await g.evaluate(()=>G().loop.hits.some(q=>q.h==='cat'))&&await d.evaluate(()=>G().loop.hits.some(q=>q.h==='girl')),'they do not hear each other');
      step='the kitchen';for(const p of [g,d])await p.tap('#tunes-top [data-do=off]');await wait(700);await put(d,4.6,-1.5,0);await put(g,4.1,-4.5,-Math.PI/2);await until(g,()=>act()==='speaker-on',null,'no speaker');await wait(450);await g.tap('#yard-act');await until(d,()=>K().now(),null,'he has no music');await wait(3000);
      const place=p=>p.evaluate(()=>{const b=liliTest.games.parts().find(p=>p.name==='speaker').box();return b&&b.place()&&{n:b.place().song,at:b.place().at}}),[a,b]=await Promise.all([place(g),place(d)]);assert(a&&b&&a.n===b.n&&Math.abs(a.at-b.at)<.5,'not the same place '+JSON.stringify([a,b]));assert(await hears(g)>.01&&await hears(d)>.01,'silence');
      await put(g,4.3,-.9,Math.PI*.7);await wait(400);await dance(g);await wait(320);await shot(g,'two-dance');await shot(d,'two-looks');await g.tap('#jump');
      step='off for both';await g.evaluate(()=>K().press('off'));await until(d,()=>!K().now(),null,'he still has music');await wait(900);assert(await hears(g)<.01,'the music goes on');console.log('two OK')
    }
    assert.deepEqual(errors,[]);console.log('PASS · the glockenspiel and the speaker with real fingers, '+(webkit?'WebKit':'Chromium'))
  }catch(e){console.error('FAIL at «'+step+'»',e.stack||e,'\n'+errors.slice(0,4).join('\n'));if(shots)for(let i=0;i<pages.length;i++)await shot(pages[i],'fail'+i).catch(()=>{});process.exitCode=1}
  finally{await Promise.race([Promise.all([browser.close(),ear&&ear.close()]),wait(4000)]);process.exit()}
})();
