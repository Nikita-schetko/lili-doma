// The flat for everybody from the common yard, in real browsers through a real server.
//   BASE=http://127.0.0.1:4175/ ENGINE=webkit LEGACY=1 SHOTS=/folder PART=friends|girl node tests/home-four.cjs   (debug build)
// friends: four players go home, see each other in the same places, play a prank, change
// heroes, lose the connection, go out again. girl: she walks through every room; she never
// sticks in a door, and nothing stands between the lens and her. About a minute each.
const {chromium,webkit}=require('./browser.cjs'),assert=require('node:assert/strict');
const base=process.env.BASE||'http://127.0.0.1:4175/',shots=process.env.SHOTS,part=process.env.PART||'',kind=process.env.ENGINE==='webkit'?webkit:chromium;
const heroes=['girl','dog','cat','red'],wait=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
  const browser=await kind.launch(kind===chromium?{args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']}:{}),errors=[];let step='start',all={};
  let home='';const family=()=>home=Array.from({length:32},()=>'0123456789abcdef'[Math.floor(Math.random()*16)]).join('');
  async function guest(name,h,width,height){
    const c=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,isMobile:true,hasTouch:true}),p=await c.newPage();
    // Every word that is said to this child.
    await p.addInitScript(()=>{window.tips=[];document.addEventListener('DOMContentLoaded',()=>{const e=document.getElementById('tip');new MutationObserver(()=>{const w=e.textContent;if(w&&w!==tips[tips.length-1])tips.push(w)}).observe(e,{childList:true,characterData:true,subtree:true})})});
    // An old iPad: WebGL 1 and two cores.
    if(process.env.LEGACY)await p.addInitScript(()=>{Object.defineProperty(navigator,'hardwareConcurrency',{get:()=>2});const get=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(name,...more){return name==='webgl2'?null:get.call(this,name,...more)}});
    p.on('pageerror',e=>errors.push(name+': '+(e.stack||e.message)));p.on('console',m=>{if(m.type()==='error')errors.push(name+': '+m.text())});
    // The home code stays behind the # and never gets into a request.
    p.on('request',q=>{if(q.url().split('#')[0].includes(home))errors.push('the home code is in a request')});
    p.setDefaultTimeout(20000);await p.goto(base+'#yard='+home);await p.waitForFunction(()=>window.liliTest&&document.getElementById('loading').hidden);
    await p.fill('#lobby-name',name);await p.tap('#lobby-ask .lobby-yellow');await sit(p,h);p.who=name;all[heroes[h]]=p;return p
  }
  async function sit(p,h){
    await p.waitForFunction(i=>document.querySelectorAll('.lobby-seat')[i].dataset.state==='free',[2,0,1,3][h]);
    await p.locator('#lobby-seats .lobby-seat').nth([2,0,1,3][h]).tap();await inYard(p)
  }
  const inYard=p=>p.waitForFunction(()=>document.getElementById('hud').classList.contains('yard')&&!document.getElementById('yard-fade').classList.contains('on')&&!liliTest.outing.busy()&&liliTest.outing.party());
  const inFlat=p=>p.waitForFunction(()=>liliTest.chase.visiting()&&!liliTest.outing.busy()&&!document.getElementById('yard-fade').classList.contains('on'));
  const goHome=async p=>{await p.tap('#pause');await p.tap('#yard-leave');await inFlat(p)};
  const shot=async(p,name)=>{if(shots)await p.screenshot({path:shots+'/home-'+name+'.jpg',type:'jpeg',quality:86})};
  const state=p=>p.evaluate(()=>{const h=liliTest.party.house(),b={};for(const q of ['girl','dog','cat','red']){const a=h.body(q);b[q]=[a.x,a.y,a.z]}
    return {me:h.hero,here:h.present(),owners:['girl','dog','cat','red'].map(h.crew.owner),b,room:liliTest.state.room,tags:Array.from(document.querySelectorAll('#crew-tags b')).filter(e=>e.style.visibility!=='hidden').map(e=>e.textContent),
      faces:['yard-swap','yard-cat','yard-red'].map(id=>{const e=document.getElementById(id);return e.hidden||!e.offsetWidth?'':e.getAttribute('aria-label')}),
      drawn:['girl','dog','cat','red'].filter(q=>{const m=liliTest.world.model(q);return m&&m.root.visible&&m.root.parent===liliTest.world.scene})}});
  const put=(p,x,z,k=Math.PI)=>p.evaluate(([x,z,k])=>{const s=liliTest.state;Object.assign(s.p,{x,z,y:.018});s.heading=k;s.yaw=Math.PI-k;s.resetCamera=true;liliTest.location()},[x,z,k]);
  const until=async(what,fn,ms=9000)=>{for(const end=Date.now()+ms;Date.now()<end;await wait(60))if(await fn())return;assert.fail(what)};
  // Everybody sees everybody, and in the same place.
  async function agree(names,limit=.25){
    let bad='';
    await until('they do not see the same',async()=>{
      const got={};await Promise.all(names.map(async n=>{got[n]=await state(all[n])}));bad='';
      for(const a of names)for(const b of names){
        if(!got[a].here.includes(b)||!got[a].drawn.includes(b))bad=a+' does not see '+b+' '+got[a].here+' / '+got[a].drawn;
        const d=Math.hypot(got[a].b[b][0]-got[b].b[b][0],got[a].b[b][2]-got[b].b[b][2]);if(d>limit)bad=a+' sees '+b+' '+d.toFixed(2)+' m away'
      }
      all.got=got;return !bad
    },7000).catch(e=>{throw Error(e.message+': '+bad)});
    const got=all.got;delete all.got;return got
  }
  // As big as a finger, inside the screen, nothing over it.
  const free=(p,id)=>p.evaluate(id=>{const e=document.getElementById(id),r=e.getBoundingClientRect(),top=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);
    return e.hidden||!r.width||r.width>=42&&r.left>=0&&r.right<=innerWidth&&r.bottom<=innerHeight&&e.contains(top)?'':id+' '+Math.round(r.width)+' px is under '+(top&&(top.id||top.tagName))},id);
  try{
    if(part!=='girl'){
      step='four in the yard';family();
      const [sonya,papa,mama,anya]=await Promise.all([guest('Соня',0,1024,768),guest('Папа',1,390,844),guest('Мама',2,1024,768),guest('Аня',3,390,844)]);
      step='the girl goes home first';await sonya.evaluate(()=>{tips.length=0});await goHome(sonya);await wait(1300);
      let words=await sonya.evaluate(()=>tips);assert(words.length&&!words.some(w=>/Шалости/.test(w)),'the girl is sent to a button she has not: '+words);
      let s=await state(sonya);assert.deepEqual(s.here,['girl'],'somebody is at home who walks in the yard '+s.here);assert(s.faces.every(f=>/во дворе$/.test(f)),JSON.stringify(s.faces));
      await papa.waitForFunction(()=>liliTest.outing.debug().crew.view().some(q=>q.hero==='girl'&&q.inside));await shot(sonya,'first');
      step='everybody comes after';await Promise.all([goHome(papa),goHome(mama)]);await goHome(anya);
      words=await sonya.evaluate(()=>tips);for(const n of ['Папа','Мама','Аня'])assert(words.some(w=>w.includes(n)&&/дома/.test(w)),n+' comes home without a word: '+words);
      s=await agree(heroes);for(const h of heroes){assert.deepEqual(s[h].owners,heroes,h);await shot(all[h],h+'-arrives')}
      step='buttons';for(const p of [sonya,papa,mama,anya])for(const id of ['yard-swap','yard-cat','yard-red','yard-prank','woof','jump','atlas','center','toybox']){const r=await free(p,id);assert(r==='',p.who+': '+r)}
      assert(!await sonya.locator('#toybox').isVisible()&&!await sonya.locator('#tags').isVisible(),'the girl has buttons for paws');
      // On a narrow phone the yellow button takes the place of «Шалости»: then they are a card in the window.
      if(!await papa.locator('#toybox').isVisible()){assert(await papa.locator('#yard-act').isVisible(),'no way to the old pranks');await papa.tap('#play-open');await papa.locator('#play-cards button',{hasText:'Шалости'}).waitFor({state:'visible'});await papa.keyboard.press('Escape');await wait(150)}
      step='all in the lounge';await put(sonya,-.6,-1.5);await put(papa,.35,-2.5,-2.2);await put(mama,-1.3,-2.9,.9);await put(anya,-.3,-3.5,0);
      s=await agree(heroes);assert(s.girl.tags.length===3&&s.girl.tags.includes('Папа'),'no names over the heads '+s.girl.tags);assert(s.girl.faces.every(f=>/^Бежать к игроку/.test(f)),JSON.stringify(s.girl.faces));
      for(const h of heroes)await shot(all[h],h+'-lounge');
      step='the map';await sonya.tap('#atlas');await wait(250);assert.equal(await sonya.evaluate(()=>document.querySelectorAll('#map-view svg text').length>0&&Array.from(document.querySelectorAll('#map-view svg text')).filter(e=>/^(Лили|Винтер|Рыжик|Девочка \(ты\))$/.test(e.textContent)).length),4);await shot(sonya,'map');await sonya.tap('#close');
      step='voices';await papa.tap('#woof');await until('no bark',()=>sonya.evaluate(()=>liliTest.party.house().voices.dog.n>0));await sonya.tap('#woof');await until('she does not wave',()=>papa.evaluate(()=>liliTest.party.house().body('girl').wave>.2));
      await sonya.tap('#jump');await until('she does not hop',()=>mama.evaluate(()=>liliTest.party.house().body('girl').cheer>.3));
      step='a prank';
      for(const [p,h,to,x,z] of [[sonya,'girl','cat',-1.3,-2.05],[papa,'dog','girl',-.9,-1.4]]){
        await put(sonya,-1.3,-2.05,Math.PI);await put(mama,-1.3,-2.8,0);if(h==='dog')await put(papa,-.6,-2.05,-Math.PI/2);
        let id='';for(let i=0;i<9;i++){
          await until('no button at home',()=>p.evaluate(t=>{const o=liliTest.antics.offer();return !!o},to));id=await p.evaluate(()=>liliTest.antics.offer().id);if(h==='girl'?id==='carry':id==='lick')break;
          await p.tap('#yard-prank',{force:true});await wait(700);await p.evaluate(()=>{for(let i=0;i<80;i++)liliTest.antics.frame(.1)});await wait(250)
        }
        await p.tap('#yard-prank',{force:true});await until(id+' is not seen by all',async()=>(await Promise.all(heroes.map(n=>all[n].evaluate(h=>!!liliTest.antics.antics.acting(h),h)))).every(Boolean));
        await wait(1500);for(const n of heroes)await shot(all[n],h+'-'+id+'-'+n)
      }
      step='Lili goes out';await papa.evaluate(()=>{Object.assign(liliTest.state.p,{x:0,z:4.2})});await wait(400);assert.equal(await free(papa,'go-out'),'');await papa.tap('#go-out');await inYard(papa);
      await until('Lili is still at home',async()=>(await Promise.all(['girl','cat','red'].map(n=>state(all[n])))).every(q=>!q.here.includes('dog')&&!q.drawn.includes('dog')));
      s=await state(sonya);assert(s.faces.includes('Папа во дворе'),JSON.stringify(s.faces));
      step='a page is loaded anew';await mama.reload();await mama.waitForFunction(()=>window.liliTest&&document.getElementById('loading').hidden);
      await mama.waitForFunction(()=>liliTest.outing.party()&&!liliTest.outing.busy()||document.querySelectorAll('.lobby-seat').length>0);
      if(!await mama.evaluate(()=>!!liliTest.outing.party()))await mama.locator('#lobby-seats .lobby-seat').nth(1).tap();await inYard(mama);await goHome(mama);await agree(['girl','cat','red']);
      step='another hero at home';await anya.context().close();delete all.red;
      await until('Ryzhik stays without a player',async()=>!(await state(sonya)).here.includes('red'),25000);
      await until('his place is not free',()=>sonya.evaluate(()=>!liliTest.party.house().crew.taken('red')),25000);
      const i=(await state(sonya)).faces.findIndex(f=>/Рыжика/.test(f));await sonya.tap(['#yard-swap','#yard-cat','#yard-red'][i]);await sonya.waitForFunction(()=>liliTest.party.house()&&liliTest.party.house().hero==='red');all.red=sonya;delete all.girl;
      await agree(['cat','red']);await shot(sonya,'becomes-red');s=await state(sonya);assert.equal(s.here.includes('girl'),!process.env.LEGACY,'the game leads the girl, only not on an old iPad '+s.here);
      step='back into the yard';for(const p of [sonya,mama]){await p.evaluate(()=>{Object.assign(liliTest.state.p,{x:0,z:4.2})});await wait(350);await p.tap('#go-out');await inYard(p)}
      await until('they do not meet in the yard',async()=>(await Promise.all([sonya,papa,mama].map(p=>p.evaluate(()=>liliTest.outing.debug().crew.view().filter(q=>q.busy&&q.live&&q.here).length)))).every(n=>n===2));await shot(papa,'yard-again');
      step='menu';await papa.tap('#pause');await papa.tap('#home');await wait(400);
      assert(await papa.evaluate(()=>!liliTest.state.house&&!liliTest.state.antics&&!document.getElementById('hud').classList.contains('visit')&&document.getElementById('yard-swap').offsetWidth===0&&liliTest.world.dog.root.visible),'a trace of the visit is left');
      for(const n in all)await all[n].context().close().catch(()=>{});await papa.context().close().catch(()=>{});all={}
    }
    if(part!=='friends'){
      step='the girl alone';family();const p=await guest('Соня',0,1024,768);await goHome(p);await wait(1200);
      // The floor of the Node test is that of the game.
      const real=await p.evaluate(()=>liliTest.world.blocks.map(b=>[b.id,b.x0,b.x1,b.z0,b.z1,b.h,+!!b.wall])),{rows}=await import('./home-floor.mjs');
      assert.equal(real.length,rows.length,'tests/home-floor.mjs is out of date');real.forEach((b,i)=>b.forEach((v,k)=>assert(typeof v==='string'?v===rows[i][k]:Math.abs(v-rows[i][k])<.002,'tests/home-floor.mjs is out of date: '+b)));
      for(const [w,h] of [[1024,768],[390,844]]){
        await p.setViewportSize({width:w,height:h});await wait(250);step='through all rooms '+w;
        const r=await p.evaluate(async()=>{
          const L=liliTest,{state:s,world:W,nav}=L,cam=W.camera,v=cam.position.clone(),head=v.clone(),A=v.clone(),B=v.clone(),C=v.clone(),tris=[];
          // All walls, doors and furniture as triangles that reach higher than her hips.
          W.scene.updateMatrixWorld(true);const skip=new Set();for(const h of ['dog','girl','cat','red']){const m=W.model(h);if(m)m.root.traverse(o=>skip.add(o))}
          W.scene.traverse(m=>{if(!m.isMesh||skip.has(m)||m.material.transparent||!m.geometry.attributes.position)return;
            const P=m.geometry.attributes.position,I=m.geometry.index,n=I?I.count:P.count;if(n<3)return;
            for(let i=0;i<n;i+=3){A.fromBufferAttribute(P,I?I.getX(i):i).applyMatrix4(m.matrixWorld);B.fromBufferAttribute(P,I?I.getX(i+1):i+1).applyMatrix4(m.matrixWorld);C.fromBufferAttribute(P,I?I.getX(i+2):i+2).applyMatrix4(m.matrixWorld);
              if(Math.max(A.y,B.y,C.y)>.9)tris.push(A.x,A.y,A.z,B.x-A.x,B.y-A.y,B.z-A.z,C.x-A.x,C.y-A.y,C.z-A.z)}});
          const T=new Float32Array(tris);
          // Moeller and Trumbore: how much of the way from the lens to her is free.
          function before(o,to){let first=1;const dx=to.x-o.x,dy=to.y-o.y,dz=to.z-o.z;
            for(let i=0;i<T.length;i+=9){const ex=T[i+3],ey=T[i+4],ez=T[i+5],fx=T[i+6],fy=T[i+7],fz=T[i+8],px=dy*fz-dz*fy,py=dz*fx-dx*fz,pz=dx*fy-dy*fx,det=ex*px+ey*py+ez*pz;if(Math.abs(det)<1e-9)continue;
              const tx=o.x-T[i],ty=o.y-T[i+1],tz=o.z-T[i+2],u=(tx*px+ty*py+tz*pz)/det;if(u<0||u>1)continue;const qx=ty*ez-tz*ey,qy=tz*ex-tx*ez,qz=tx*ey-ty*ex,w=(dx*qx+dy*qy+dz*qz)/det;if(w<0||u+w>1)continue;
              const t=(fx*qx+fy*qy+fz*qz)/det;if(t>1e-4&&t<first)first=t}return first}
          // Beside the window: behind the panes there is the street now.
          const wall=before({x:1.6,y:1.5,z:-2.7},{x:1.6,y:1.5,z:-8});if(!(wall<.6))return {bad:['the test looks through walls '+wall],rooms:[],looks:0};
          const bad=[],rooms=new Set();let looks=0,ways=0,high=0;
          const look=()=>{looks++;const g=W.model('girl').points.crown;g.getWorldPosition(head);const k=before(cam.position,head);if(k<.985)bad.push(s.room+' '+s.p.x.toFixed(2)+' '+s.p.z.toFixed(2)+' yaw '+s.yaw.toFixed(1)+' '+k.toFixed(2)+' lens '+cam.position.toArray().map(q=>q.toFixed(2)));
            head.project(cam);if(Math.abs(head.x)>1||Math.abs(head.y)>1)bad.push('her head is cut off '+s.room+' '+head.y.toFixed(2));high=Math.max(high,cam.position.y)};
          // From the map into every room and back through the doors, at 30 pictures a second without waiting for them.
          for(const id of ['lounge','kitchen','balcony','playroom','bath','passage','wc','hall','playroom','lounge']){
            L.gotoRoom(id);let still=0,x=0,z=0,n=0;
            for(;n<600&&still<20;n++){L.party.frame(1/30);L.drive(1/60);L.drive(1/60);W.render(s,1/30,n/30,nav,[]);if(n%9===0)look();still=Math.hypot(s.p.x-x,s.p.z-z)<.004?still+1:0;x=s.p.x;z=s.p.z}
            ways++;rooms.add(s.room);if(s.room!==id)bad.push('she sticks in '+s.room+' '+s.p.x.toFixed(2)+' '+s.p.z.toFixed(2)+' on the way to '+id);
            // In the room she turns round once.
            for(let k=0;k<12;k++){s.heading+=Math.PI/6;s.yaw=Math.PI-s.heading;s.resetCamera=true;W.render(s,1/30,n/30,nav,[]);look()}
          }
          return {bad,rooms:[...rooms],looks,ways,high,tris:T.length/9}
        });
        assert.equal(r.bad.length,0,r.bad.length+' of '+r.looks+'\n'+r.bad.slice(0,8).join('\n'));assert.equal(r.rooms.length,8,r.rooms.join());console.log(w+'×'+h+':',r.ways,'ways,',r.looks,'looks past',r.tris,'triangles, the lens at most',r.high.toFixed(2),'m high');
        for(const [name,x,z,k] of [['hall',0,3.9,Math.PI],['corridor',2.3,.9,Math.PI/2],['bath',2.6,2.9,Math.PI],['wc',4.475,2.1,0],['balcony',4.6,-5.5,0]]){await put(p,x,z,k);await wait(200);await shot(p,'girl-'+w+'-'+name)}
      }
    }
    assert.deepEqual(errors,[]);console.log('PASS · four at home'+(part?' ('+part+')':'')+',',kind===webkit?'WebKit':'Chromium')
  }catch(e){
    console.error('FAIL at «'+step+'»',e.stack||e,'\n'+errors.slice(0,5).join('\n'));if(shots)for(const h in all)if(all[h].screenshot)await shot(all[h],'fail-'+h).catch(()=>{});process.exitCode=1
  }finally{await Promise.race([browser.close(),wait(4000)]);process.exit()}
})();
