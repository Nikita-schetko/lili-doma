// The nooks of kitchen, bath, nursery and corridor with real fingers: Lili alone gets the pink button
// at each of them, goes in, is seen by the lens, comes out by the same button, and nothing stays drawn.
//   BASE=http://127.0.0.1:4175/ ENGINE=webkit SIZE=390x844 node tests/home-nooks-b.cjs   (debug build)
const assert=require('node:assert/strict');
const {chromium,webkit}=require('./browser.cjs');
const base=process.env.BASE||'http://127.0.0.1:4175/',kind=process.env.ENGINE==='webkit'?webkit:chromium;
(async()=>{
  const b=await kind.launch(kind===webkit?{}:{args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']});
  for(const [width,height] of [[1024,768],[390,844],[844,390]].filter(v=>!process.env.SIZE||process.env.SIZE===v.join('x'))){
    const c=await b.newContext({viewport:{width,height},hasTouch:true,isMobile:true}),p=await c.newPage(),errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    await p.goto(base);await p.waitForFunction(()=>window.liliTest&&document.getElementById('loading').hidden);await p.tap('#free');await p.waitForTimeout(500);
    const list=await p.evaluate(()=>liliTest.nooks.rules.list.map((q,i)=>({i,id:q.id,label:q.label,who:q.who})).slice(liliTest.nooks.rules.list.findIndex(q=>q.id==='table')).filter(q=>!q.who||q.who.includes('dog')));
    assert.deepEqual(list.map(q=>q.id),['table','drawer','laundry','chair','picture']);
    for(const n of list){
      const look=()=>p.evaluate(()=>{const e=document.getElementById('yard-prank'),r=e.getBoundingClientRect(),N=liliTest.nooks,a=N.rules.act('dog'),drawn=[];liliTest.world.scene.traverse(o=>{if(/^Nook/.test(o.name)&&o.visible)drawn.push(o.name)});
        const h=liliTest.world.dog.root.getObjectByName('Head');h.updateWorldMatrix(true,false);const m=h.matrixWorld.elements,v=liliTest.world.project(m[12],m[13],m[14]);
        return {on:!e.hidden&&r.width>0,x:r.x+r.width/2,y:r.y+r.height/2,label:e.textContent,phase:a?a.phase:'',inside:N.inside('dog'),busy:N.busy(),drawn,face:[v.front,v.x,v.y],order:h.renderOrder,p:{x:liliTest.state.p.x,y:liliTest.state.p.y,z:liliTest.state.p.z}}});
      const phase=(name,why)=>p.waitForFunction(name=>{const a=liliTest.nooks.rules.act('dog');return (a?a.phase:'')===name},name,{timeout:9000}).catch(()=>{throw new Error(n.id+' '+why+' '+width+'x'+height)});
      // On her place before it, as if she had come from the room. Not over a toy: with a toy in her mouth nobody hides.
      const s=await p.evaluate(i=>{const q=liliTest.nooks.rules.list[i].spots[0],s=liliTest.state;Object.assign(s.p,{x:q.x,z:q.z,y:.018});s.floor=.018;s.heading=q.h;s.yaw=Math.PI-q.h;s.resetCamera=true;liliTest.location();return q},n.i);
      // The button takes a breath after she has come out of the last one. And right after it has changed, a
      // finger still counts for the picture seen before (steady.js), so it is pressed a moment later.
      await p.waitForFunction(l=>{const e=document.getElementById('yard-prank');return !e.hidden&&e.textContent.includes(l)},n.label,{timeout:6000}).catch(()=>{});await p.waitForTimeout(900);let q=await look();
      assert(q.on&&q.label.includes(n.label),'no button at '+n.id+' '+JSON.stringify(q));assert(q.x>0&&q.x<width&&q.y>0&&q.y<height);assert.deepEqual(q.drawn,[]);
      await p.touchscreen.tap(q.x,q.y);await phase('stay','she does not get in');await p.waitForTimeout(700);q=await look();
      assert(q.inside&&q.on&&/Вылезай/.test(q.label),n.id+' '+JSON.stringify(q));
      const [front,x,y]=q.face;assert(front&&x>-40&&x<width+40&&y>0&&y<height,'the lens has lost her at '+n.id+' '+JSON.stringify(q.face));
      assert.equal(n.id==='laundry',q.order>0,'the skin of the basket');
      await p.touchscreen.tap(q.x,q.y);await phase('','she does not come out');
      await p.waitForFunction(()=>{let any=false;liliTest.world.scene.traverse(o=>{if(/^Nook/.test(o.name)&&o.visible)any=true});return !any},null,{timeout:16000}).catch(()=>{throw new Error('something is still drawn after '+n.id)});
      q=await look();assert(!q.busy&&q.order===0&&q.p.y<.05&&Math.hypot(q.p.x-s.x,q.p.z-s.z)<.3,n.id+' '+JSON.stringify(q))
    }
    assert.deepEqual(errors,[]);await c.close();console.log(width+'x'+height+' OK')
  }
  await b.close();console.log('PASS · five nooks with real fingers: button, in, the lens, out, nothing left')
})().catch(e=>{console.error(e);process.exit(1)});
