// The switch with the sun and the snowflake: «Играть одному», yard, pause, memory; and one frightened cat with
// its button. Needs the debug build. BASE=http://127.0.0.1:4175/ SHOTS=/folder node tests/season.cjs
const {chromium,webkit}=require('./browser.cjs'),assert=require('node:assert/strict');
const {alone,openAlone}=require('./menu.cjs');
const base=process.env.BASE||'http://127.0.0.1:4175/',shots=process.env.SHOTS,kind=process.env.ENGINE==='webkit'?webkit:chromium;
const guard=setTimeout(()=>{console.log('TOO LONG');process.exit(1)},+process.env.LIMIT||120000);
(async()=>{
  const b=await kind.launch(kind===chromium?{args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']}:{}),errors=[];
  for(const [w,h] of [[1024,768],[390,844],[844,390]]){
    const c=await b.newContext({viewport:{width:w,height:h},isMobile:true,hasTouch:true}),p=await c.newPage();p.on('pageerror',e=>errors.push(e.message));
    const shot=n=>shots?p.screenshot({path:shots+'/season-'+w+'-'+n+'.jpg',type:'jpeg',quality:85}):null,season=()=>p.evaluate(()=>liliTest.outing.season());
    const ready=()=>p.waitForFunction(()=>window.liliTest&&document.getElementById('loading').hidden,null,{timeout:30000}),yard=()=>p.waitForFunction(()=>document.getElementById('hud').classList.contains('yard')&&!liliTest.outing.busy(),null,{timeout:30000});
    const lit=id=>p.evaluate(id=>Array.from(document.querySelectorAll('#'+id+' button')).filter(b=>b.getAttribute('aria-pressed')==='true').map(b=>b.dataset.season).join(),id);
    await p.goto(base);await ready();const first=await season(),other=first==='winter'?'summer':'winter';await openAlone(p);assert.equal(await lit('lobby-season'),first);await p.waitForTimeout(400);
    // Everything of it on the screen, big enough for a small finger, and nothing lies on something else.
    const r=await p.evaluate(()=>['yard-start','start','free','lobby-season','lobby-back','lobby-close'].map(id=>{const q=document.getElementById(id).getBoundingClientRect();return [id,q.left,q.top,q.right,q.bottom]}));
    for(const q of r)assert(q[1]>=0&&q[2]>=0&&q[3]<=w+.5&&q[4]<=h+.5,q[0]+' is off the screen '+q.join());
    for(const a of r)for(const q of r)if(a!==q)assert(a[1]>=q[3]-.5||q[1]>=a[3]-.5||a[2]>=q[4]-.5||q[2]>=a[4]-.5,a[0]+' lies on '+q[0]);
    const s=r[3];assert((s[3]-s[1])/2>=44&&s[4]-s[2]>=38,'the switch is too small '+s.join());
    const drawn=()=>p.evaluate(()=>['warm','cold'].filter(k=>getComputedStyle(document.querySelector('#yard-start .'+k)).display!=='none').join());assert.equal(await drawn(),first==='winter'?'cold':'warm');
    await p.tap('#lobby-season button[data-season='+other+']');assert.equal(await season(),other);assert.equal(await lit('lobby-season'),other);await p.waitForTimeout(150);assert.equal(await drawn(),other==='winter'?'cold':'warm','the picture of the yard has another season');assert.equal(await p.evaluate(()=>localStorage.getItem('lili.3d.season')),other);await p.waitForTimeout(700);await shot('menu');
    // It is remembered, and the yard is like that.
    await p.reload();await ready();assert.equal(await season(),other,'forgotten');await alone(p,'yard-start');
    await yard();assert.equal(await p.evaluate(()=>liliTest.outing.debug().season),other);
    await p.tap('#pause');await p.waitForSelector('#yard-season:visible');assert.equal(await p.evaluate(()=>document.getElementById('resume').nextElementSibling.id),'yard-season','not right under «Играть дальше»');assert.equal(await lit('yard-season'),other);assert.equal((await p.textContent('#yard-season')).trim(),'ЛетоЗима');await p.waitForTimeout(300);await shot('pause');
    // The lit one: a nod, no new yard.
    await p.tap('#yard-season button[data-season='+other+']');assert(!await p.evaluate(()=>liliTest.outing.busy()));
    await p.tap('#yard-season button[data-season='+first+']');assert.equal(await lit('yard-season'),first,'the knob waits for the snow');await p.waitForFunction(o=>liliTest.outing.debug().season===o&&!liliTest.outing.busy(),first,{timeout:30000});assert(!await p.isVisible('#panel'));
    // Back behind the menu the switch shows it as well.
    await p.tap('#pause');await p.tap('#home');await p.waitForSelector('#cover:not([hidden])');await openAlone(p);assert.equal(await lit('lobby-season'),first);assert.equal(await p.evaluate(()=>localStorage.getItem('lili.3d.season')),first);
    // The address is stronger, and it is not remembered.
    if(w===1024){await p.goto(base+'?season='+other);await ready();assert.equal(await season(),other);assert.equal(await p.evaluate(()=>localStorage.getItem('lili.3d.season')),first)}
    await c.close()
  }
  {
    // «Гав!» on the page: she runs, looks out, sits down with her back to us, and the button is there.
    const c=await b.newContext({viewport:{width:1024,height:768},isMobile:true,hasTouch:true}),p=await c.newPage();p.on('pageerror',e=>errors.push(e.message));
    await p.addInitScript(()=>localStorage.setItem('lili.3d.friends','["snezhok"]'));await p.goto(base+'?yard=1&season=summer');await p.waitForFunction(()=>window.liliTest&&document.getElementById('hud').classList.contains('yard')&&!liliTest.outing.busy()&&liliTest.outing.debug().walk,null,{timeout:40000});
    const out=await p.evaluate(()=>{
      const {walk,yard}=liliTest.outing.debug(),g=walk.guests,c=g.find('snezhok'),still={a:0,f:0,yaw:0,drag:false},info=liliTest.world.renderer.info,run=(s,f)=>{for(let t=0;t<s;t+=1/30){liliTest.outing.frame(1/30,still);f&&f()}},seen=[];
      yard.skipIntro&&yard.skipIntro();if(walk.who!=='dog')walk.swap('dog');Object.assign(walk.dog,{x:-3,z:43.6,heading:Math.PI,way:[],goal:null});Object.assign(walk.girl,{x:-1.6,z:44.4,way:[],goal:null});run(1);const calls=info.render.calls;let most=0;
      document.getElementById('woof').click();run(.1);const quick=c.zap+c.crest+c.up;run(14,()=>{const s=g.fright.step(c);if(s&&seen.indexOf(s)<0)seen.push(s);most=Math.max(most,info.render.calls)});
      const text=document.getElementById('yard-act').textContent;document.getElementById('yard-act').click();let tongue=0;run(8,()=>{const f=walk.dog.fun;if(f)tongue=Math.max(tongue,(f.tongue||0)*(f.aim||0))});
      return {quick,seen,text,tongue,calls,most,after:[c.zap,c.up,c.crest,c.droop,c.dark],fr:!!c.fr,known:c.known}
    });
    assert(out.quick>.5,'nothing in the first tenth of a second');assert.deepEqual(out.seen,['fly','hide','home','sulk']);assert(/Помириться/.test(out.text),'no button: '+out.text);assert(out.tongue>.9,'no tongue');assert(!out.fr&&out.known&&out.after.every(v=>!v),JSON.stringify(out));
    console.log('draws at rest',out.calls,'at most in the fright',out.most);await c.close()
  }
  assert.deepEqual(errors,[]);await b.close();clearTimeout(guard);console.log('PASS · the sun and the snowflake on three screens, and one cat')
})().catch(e=>{console.log('FAIL',e.message.slice(0,700));process.exit(1)});
