// Hiding places at home with real fingers: Lili alone goes under the sofa by the button and
// under the blanket by a tap on the bed, a pause, a wriggle, out again, the menu in the middle.
// The guitar and the toys keep their own taps, and at rest nothing of it is drawn. Then the carton,
// the rug on the balcony, the curtain, the pram and the wardrobe, each by a finger on the thing.
//   BASE=http://127.0.0.1:4175/ ENGINE=webkit SIZE=390x844 node tests/home-nooks.cjs   (debug build)
const assert=require('node:assert/strict');
const {chromium,webkit}=require('./browser.cjs');
const {alone}=require('./menu.cjs');
const base=process.env.BASE||'http://127.0.0.1:4175/',kind=process.env.ENGINE==='webkit'?webkit:chromium;
(async()=>{
  const b=await kind.launch(kind===webkit?{}:{args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']});
  for(const [width,height] of [[1024,768],[390,844],[844,390]].filter(v=>!process.env.SIZE||process.env.SIZE===v.join('x'))){
    const c=await b.newContext({viewport:{width,height},hasTouch:true,isMobile:true}),p=await c.newPage(),errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    const open=async()=>{await p.goto(base);await p.waitForFunction(()=>window.liliTest&&document.getElementById('loading').hidden);await alone(p,'free');await p.waitForTimeout(500)};await open();
    const put=(x,z,k)=>p.evaluate(([x,z,k])=>{const s=liliTest.state;Object.assign(s.p,{x,z,y:.018});s.floor=.018;s.heading=k;s.yaw=Math.PI-k;s.resetCamera=true;liliTest.location()},[x,z,k]);
    const at=(x,y,z)=>p.evaluate(q=>{const v=liliTest.world.project(...q);return [v.x,v.y]},[x,y,z]);
    const look=()=>p.evaluate(()=>{const e=document.getElementById('yard-prank'),r=e.getBoundingClientRect(),N=liliTest.nooks,a=N.rules.act('dog');let cloth=null;liliTest.world.scene.traverse(o=>{if(o.name==='Nook blanket')cloth=o.visible});
      return {on:!e.hidden&&r.width>0,x:r.x+r.width/2,y:r.y+r.height/2,label:e.textContent,phase:a?a.phase:'',n:a?a.n:-1,inside:N.inside('dog'),busy:N.busy(),hud:document.getElementById('hud').classList.contains('in-nook'),cloth,p:{...liliTest.state.p}}});
    const until=(f,why)=>p.waitForFunction(f,null,{timeout:9000}).catch(()=>{throw new Error(why+' '+width+'x'+height)});
    const phase=(name,why)=>until('(()=>{const a=liliTest.nooks.rules.act("dog");return (a?a.phase:"")==="'+name+'"})()',why);
    // The button.
    await put(.55,-4.28,Math.PI/2);await p.waitForTimeout(700);let q=await look();
    assert(q.on&&/диван/.test(q.label),'no button at the sofa '+JSON.stringify(q));assert(q.y<height&&q.x>0&&q.cloth!==true);
    await p.touchscreen.tap(q.x,q.y);await phase('stay','she does not get under the sofa');await p.waitForTimeout(900);q=await look();
    assert(q.inside&&q.hud&&q.on&&/Вылезай/.test(q.label),JSON.stringify(q));
    assert(await p.evaluate(()=>{const v=liliTest.world.project(1.3,.12,-4.28);return v.front&&v.x>20&&v.x<innerWidth-20&&v.y>40&&v.y<innerHeight-20}),'the tail is not in the picture');
    // Another tap somewhere: out.
    await p.touchscreen.tap(width*.5,height*.12+40);await p.waitForTimeout(150);assert(!(await look()).inside,'a tap beside it does not let her out');await phase('','she stays under the sofa');
    q=await look();assert(!q.hud&&!q.busy&&Math.hypot(q.p.x-1,q.p.z+4.28)<.1&&q.p.y<.05);
    // The guitar is still a guitar.
    await put(-.3,-2.4,Math.PI/2);await p.waitForTimeout(700);await p.touchscreen.tap(...await at(1.77,.78,-2.2));await p.waitForTimeout(250);assert(!(await look()).busy&&!(await p.evaluate(()=>liliTest.nooks.coming())),'the guitar hides her');
    // The bed, by a finger on it.
    await open();await put(8.55,-3.1,.25);await p.waitForTimeout(900);await p.touchscreen.tap(...await at(8.85,.62,-.85));
    await phase('stay','she does not get under the blanket');await p.waitForTimeout(300);q=await look();assert(q.n===1&&q.cloth===true,'no blanket over her '+JSON.stringify(q));
    // A pause: nothing moves, no button; then the menu in the middle of it.
    await p.tap('#pause');await p.waitForTimeout(200);assert(!(await look()).on,'the button stands over the pause');await p.tap('#resume');await p.waitForTimeout(400);q=await look();assert(q.inside&&q.on);
    const bump=until('liliTest.nooks.rules.act("dog").knock>0','no bump');await p.tap('#jump');await bump;
    await p.tap('#pause');await p.waitForTimeout(150);await p.tap('#home');await p.waitForTimeout(500);q=await look();
    assert(!q.busy&&!q.hud&&q.cloth===false,'something is left in the menu '+JSON.stringify(q));
    // The other five, each by a finger on the thing itself, and out again by the button.
    const five=await p.evaluate(()=>liliTest.nooks.rules.list.slice(2,7).map(n=>n.id));assert.deepEqual(five,['carton','rug','curtain','pram','closet']);
    const drawn=()=>p.evaluate(()=>{const on=[];liliTest.world.scene.traverse(o=>{if(/^Nook /.test(o.name)&&o.isMesh&&o.visible)on.push(o.name)});return on});
    for(const [i,from,to,thing,limb] of [[2,[0,3.3,.87],[.998,.1,4.14],'Nook eyes',[.3,.45,4.1]],[3,[5.35,-5.5,-Math.PI/2],[4.2,.02,-5.5],'Nook rug',[4.6,.25,-5.6]],[4,[-.3,-3.6,Math.PI],[-.58,.75,-5.18],'Nook curtain',[-.3,.5,-5]],
      [5,[.1,-1.2,1.1],[1.33,.42,-.62],'Nook quilt',[1.32,.7,-.62]],[6,[.35,-2.05,1.1],[1.84,1.5,-1.15],'Nook wardrobe',[1.75,.8,-1.1]]]){
      await open();await put(...from);await p.waitForTimeout(900);const where=await at(...to);assert(where[0]>0&&where[0]<width&&where[1]>0&&where[1]<height,five[i-2]+' is not in the picture '+where);
      await p.touchscreen.tap(...where);await phase('stay','she does not get into: '+five[i-2]);await p.waitForTimeout(1000);q=await look();assert(q.n===i&&q.inside&&q.on&&/Вылезай/.test(q.label),five[i-2]+' '+JSON.stringify(q));
      const on=await drawn();assert(on.includes(thing),thing+' is not there: '+on);assert(on.length<=2,'too much is drawn: '+on);
      const seen=await at(...limb);assert(seen[0]>0&&seen[0]<width&&seen[1]>0&&seen[1]<height,'she is not in the picture: '+five[i-2]+' '+seen);
      await p.touchscreen.tap(q.x,q.y);await phase('','she stays in: '+five[i-2]);await p.waitForTimeout(500);q=await look();assert(!q.busy&&!q.hud&&q.p.y<.05,JSON.stringify(q));assert.deepEqual(await drawn(),[],'left over from '+five[i-2])
    }
    assert.deepEqual(errors,[]);await c.close();console.log(width+'x'+height+' OK')
  }
  await b.close();console.log('PASS · nooks with real fingers: sofa, bed, guitar, pause, menu, carton, rug, curtain, pram, wardrobe')
})().catch(e=>{console.error(e);process.exit(1)});
