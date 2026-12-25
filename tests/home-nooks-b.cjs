// The nooks of kitchen, bath, nursery and corridor with real fingers: Lili alone gets the pink button
// at each of them, goes in, is seen by the lens, comes out by the same button, and nothing stays drawn.
//   BASE=http://127.0.0.1:4175/ ENGINE=webkit SIZE=390x844 node tests/home-nooks-b.cjs   (debug build)
const assert=require('node:assert/strict');
const {chromium,webkit}=require('./browser.cjs');
const {alone}=require('./menu.cjs');
const base=process.env.BASE||'http://127.0.0.1:4175/',kind=process.env.ENGINE==='webkit'?webkit:chromium;
(async()=>{
  const b=await kind.launch(kind===webkit?{}:{args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']});
  for(const [width,height] of [[1024,768],[390,844],[844,390]].filter(v=>!process.env.SIZE||process.env.SIZE===v.join('x'))){
    const c=await b.newContext({viewport:{width,height},hasTouch:true,isMobile:true}),p=await c.newPage(),errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    await p.goto(base);await p.waitForFunction(()=>window.liliTest&&document.getElementById('loading').hidden);await alone(p,'free');await p.waitForTimeout(500);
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
  // The real models in all nooks, drawn as the game draws them. What no walk ever moves (a shoe on its joint, a nose)
  // may not move in there either: nothing sets it back. Once the clogs of the girl went round like fans, and stayed bent.
  const {calm,plain}=await import('../src/yard/antics.js'),p=await b.newPage({viewport:{width:480,height:360}});
  await p.goto(base);await p.waitForFunction(()=>window.liliTest&&document.getElementById('loading').hidden);
  const bent=await p.evaluate(([calm,plain])=>{
    const {world,nooks,state}=liliTest,{rules}=nooks,look=rules.look,house=state.house,body={y:0,wave:0,bark:0},out=[];let seen=0;state.house={body:()=>body,here:()=>true};
    const models={girl:world.kid(),dog:world.dog,cat:world.cat(),red:world.ginger()},walk=(h,m,i)=>{const v=i%80<30?0:i%80<60?1.6:3;if(h==='girl')m.update(.03,{speed:v/3,crouch:i%200>170?1:0});else m.update(.03,v,false,0)};
    const off=r=>Math.max(2*Math.acos(Math.min(1,Math.abs(r[0].quaternion.dot(r[1])))),r[0].position.distanceTo(r[2])*20);
    for(const h of Object.keys(models)){
      const m=models[h];let still=[];m.root.traverse(n=>{if(n!==m.root)still.push([n,n.quaternion.clone(),n.position.clone()])});
      for(let i=0;i<240;i++){walk(h,m,i);still=still.filter(r=>off(r)<1e-6)}
      if(still.length<9)out.push(h+' has nothing to compare');
      rules.list.forEach((n,i)=>{
        if(n.who&&!n.who.includes(h))return;const spot=n.spots[0],q={o:{},f:{},cats:{},n:i,nook:n,slot:0,h,girl:h==='girl',dog:h==='dog',red:h==='red',cat:h==='cat'||h==='red',x:spot.x,z:spot.z,heading:spot.h,k:1,mate:'',how:-1,time:300};rules.look=()=>q;
        const film=(phase,T)=>{for(let t=0;t<T;t+=.033){Object.assign(q.o,calm);for(const k in plain)q.f[k]=0;for(const k of ['crouch','launch','rise','tuck','reach','land','swat','creep','flop','wiggle','perk','sneeze'])q.cats[k]=0;
          for(const k of ['wig','stir','knock','near','crowd','tower','found','peek','lift','rattle','toes','ground'])q[k]=0;q.tail=null;q.shade=1;q.near=phase==='stay'?.5+.5*Math.sin(t*3):0;Object.assign(q,{phase,t,T,time:q.time+.033});n.pose(q,q.o,q.f);q.f.k=1;nooks.draw(h,m,.033,null)}};
        film('in',2.4);film('stay',2);film('out',2);for(let i=0;i<60;i++)walk(h,m,i);seen++;const worst=still.map(r=>[off(r),r[0].name]).sort((a,b)=>b[0]-a[0])[0];
        // The happy eyes of a cat are not there at all before they are needed, and are set then.
        if(worst[0]>.01&&worst[1]!=='Squint')out.push(h+' comes out of '+n.id+' with a bent '+worst[1]+': '+worst[0].toFixed(2))
      })
    }
    rules.look=look;state.house=house;return {out,seen}
  },[calm,plain]);
  assert.deepEqual(bent.out,[]);assert(bent.seen>=48,'only '+bent.seen);
  await b.close();console.log('PASS · five nooks with real fingers: button, in, the lens, out, nothing left; nobody comes out bent')
})().catch(e=>{console.error(e);process.exit(1)});
