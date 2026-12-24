// Only Lili and the girl live in the flat. Winter and Ryzhik are guests: they are at home while somebody
// plays them, and not a moment longer. Through a real server, debug build, each part within a minute.
//   BASE=http://127.0.0.1:4175/ PART=alone|guest|hero SIZE=390x844 ENGINE=webkit SHOTS=/folder node tests/home-guest.cjs
// alone: Lili at home without a cat: nothing waits for him, and she has the toys of the free run, the girl
// helps at the tub. guest: Winter comes in, the toys for two are there at once; he goes, they are gone, but
// Lili's bath goes on; he comes again and his tablet dies. hero: whoever touches his portrait is Winter at home.
const {chromium,webkit}=require('./browser.cjs'),assert=require('node:assert/strict');
const base=process.env.BASE||'http://127.0.0.1:4175/',shots=process.env.SHOTS,part=process.env.PART||'',kind=process.env.ENGINE==='webkit'?webkit:chromium,[W,H]=(process.env.SIZE||'1024x768').split('x').map(Number);
const wait=ms=>new Promise(r=>setTimeout(r,ms)),two=['toy-balloon','toy-mouse','toy-tower'];
(async()=>{
  const browser=await kind.launch(kind===chromium?{args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']}:{}),errors=[];let step='start',pages=[];
  setTimeout(()=>{console.error('TOO LONG at «'+step+'»');process.exit(1)},+process.env.LIMIT||150000).unref();
  const fresh=()=>Array.from({length:32},()=>'0123456789abcdef'[Math.floor(Math.random()*16)]).join('');
  async function guest(key,name,h,size=[W,H]){
    const c=await browser.newContext({viewport:{width:size[0],height:size[1]},deviceScaleFactor:1,isMobile:true,hasTouch:true}),p=await c.newPage();pages.push(p);p.who=name;p.setDefaultTimeout(25000);
    p.on('pageerror',e=>errors.push(name+': '+(e.stack||e.message)));p.on('console',m=>{if(m.type()==='error')errors.push(name+': '+m.text())});
    await p.goto(base+'#yard='+key);await p.waitForFunction(()=>window.liliTest&&document.getElementById('loading').hidden);await p.fill('#lobby-name',name);await p.tap('#lobby-ask .lobby-yellow');
    const i=[2,0,1,3][h];await p.waitForFunction(i=>document.querySelectorAll('.lobby-seat')[i].dataset.state==='free',i);await p.locator('#lobby-seats .lobby-seat').nth(i).tap();await inYard(p);return p
  }
  const inYard=p=>p.waitForFunction(()=>document.getElementById('hud').classList.contains('yard')&&!liliTest.outing.busy()&&liliTest.outing.party());
  const inFlat=p=>p.waitForFunction(()=>liliTest.chase.visiting()&&!liliTest.outing.busy()&&!liliTest.state.door.phase);
  const goHome=async p=>{await p.tap('#pause');await p.tap('#yard-leave');await inFlat(p)};
  const shot=async(p,name)=>{if(shots)await p.screenshot({path:shots+'/guest-'+W+'-'+name+'.jpg',type:'jpeg',quality:84})};
  const state=p=>p.evaluate(()=>{const h=liliTest.party.house(),s=liliTest.state;return {me:h.hero,here:h.present(),paired:h.paired(),bot:liliTest.chase.debug().bot,basket:!!s.basket,carry:s.carry,activity:s.activity,room:s.room,
    drawn:['girl','dog','cat','red'].filter(q=>{const m=liliTest.world.model(q);return m&&m.root.visible&&m.root.parent===liliTest.world.scene}),
    girl:{x:h.body('girl').x,z:h.body('girl').z,cheer:h.body('girl').cheer,lean:h.body('girl').fun?h.body('girl').fun.lean||0:0},wash:s.wash?{focus:s.wash.focus,winter:s.wash.winter}:null}});
  const put=(p,x,z,k=Math.PI)=>p.evaluate(([x,z,k])=>{const s=liliTest.state;Object.assign(s.p,{x,z,y:.018});s.heading=k;s.yaw=Math.PI-k;s.resetCamera=true;liliTest.location()},[x,z,k]);
  const until=async(what,fn,ms=9000)=>{for(const end=Date.now()+ms;Date.now()<end;await wait(70))if(await fn())return;assert.fail(what)};
  const seen=(p,id)=>p.evaluate(id=>{const e=document.getElementById(id);return !!e&&e.offsetWidth>0},id);
  // As big as a finger, inside the screen, nothing over it.
  const free=(p,id)=>p.evaluate(id=>{const e=document.getElementById(id),r=e.getBoundingClientRect(),top=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);
    return e.hidden||!r.width?id+' is hidden':r.height>=34&&r.left>=0&&r.right<=innerWidth&&r.bottom<=innerHeight&&e.contains(top)?'':id+' '+Math.round(r.width)+'×'+Math.round(r.height)+' is under '+(top&&(top.id||top.tagName))},id);
  const shelf=async(p,cat)=>{
    await p.tap('#toybox');await wait(150);for(const id of two)assert.equal(await seen(p,id),cat,id+(cat?' is not on the shelf with a cat at home':' is on the shelf without a cat'));
    for(const id of ['toy-guitar','toy-foam','toy-paper','toy-wash'])assert.equal(await free(p,id),'');
    // No holes in it.
    const holes=await p.evaluate(()=>{const g=document.getElementById('trick-choices').getBoundingClientRect(),r=Array.from(document.querySelectorAll('#trick-choices button')).filter(e=>e.offsetWidth).map(e=>e.getBoundingClientRect());return 1-r.reduce((n,q)=>n+q.width*q.height,0)/(g.width*g.height)});assert(holes<.2,'holes in the shelf '+holes.toFixed(2));
    await shot(p,'shelf-'+(cat?'two':'one'));await p.tap('#trick-close')
  };
  try{
    if(!part||part==='alone'){
      step='Lili goes home alone';const p=await guest(fresh(),'Соня',1);await goHome(p);await wait(900);let s=await state(p);
      assert.deepEqual(s.here,['girl','dog'],'who lives here: '+s.here);assert.deepEqual(s.drawn,['girl','dog']);assert(!s.bot&&!s.paired&&s.basket,JSON.stringify(s));
      for(const id of ['fetch','throw','toybox','woof','jump','atlas','center','pause','yard-swap','yard-cat','yard-red'])assert.equal(await free(p,id),'');
      await shelf(p,false);
      step='the corner of the balloon is empty';await put(p,-.2,-2.3,.9);await wait(500);await shot(p,'lounge');
      await p.evaluate(()=>{const v=liliTest.world.project(.69,.3,-2.56);window.spot=[v.x,v.y]});
      s=await p.evaluate(()=>({kind:liliTest.state.activity,join:document.getElementById('trick-join').offsetWidth}));assert(!s.kind&&!s.join);
      step='the duck into the basket';await p.tap('#fetch');await until('she takes nothing',async()=>(await state(p)).carry);await shot(p,'duck');await p.tap('#fetch');await until('nothing in the basket',()=>p.evaluate(()=>document.getElementById('packed').textContent==='1'));
      step='the map shows what is left, as in the free run, and leads there';await p.tap('#atlas');await wait(250);let m=await p.evaluate(()=>({faces:document.querySelectorAll('#map-view .lili-map use[*|href$="-icon"]').length,toys:['liDuck','liBunny','liRope'].map(q=>document.querySelectorAll('#map-view svg > g:last-of-type use[*|href="#'+q+'"]').length)}));
      assert.deepEqual(m.toys,[0,1,1],JSON.stringify(m));assert(m.faces>=4);await shot(p,'map');const rooms=await p.evaluate(()=>Array.from(document.querySelectorAll('#map-view [data-room]')).filter(e=>/Зайчик|Канат/.test(e.getAttribute('aria-label'))).map(e=>e.dataset.room));assert.equal(rooms.length,2,'rooms '+rooms);
      await p.evaluate(()=>{document.querySelector('#map-view [data-room][aria-label*="Канат"]').dispatchEvent(new MouseEvent('click',{bubbles:true}))});await until('she does not run to the rope',async()=>(await state(p)).carry,20000);
      step='and bark: she shakes it';await p.tap('#woof');await wait(300);await p.tap('#fetch');await until('the rope is not in the basket',()=>p.evaluate(()=>document.getElementById('packed').textContent==='2'),25000);
      step='the projector';await put(p,4.53,-3.03,-.9);await p.evaluate(()=>{const s=liliTest.state;s.yaw=-.58;s.tilt=-.44});await wait(1300);
      // Without «Нажми на проектор» in between: a finger on the lens itself.
      const v=await p.evaluate(()=>{const c=liliTest.world.camera,q=c.position.clone().set(2.897,1.748,-3.445).project(c);return [innerWidth/2*(1+q.x),innerHeight/2*(1-q.y)]});
      if(v[0]>8&&v[0]<W-8&&v[1]>8&&v[1]<H-8){await p.touchscreen.tap(v[0],v[1]);await until('no light on the wall',()=>p.evaluate(()=>liliTest.toys.light.active()));await wait(700);await shot(p,'projector');await put(p,-.4,-1.2);await until('the light goes on',()=>p.evaluate(()=>!liliTest.toys.light.active()))}else console.log('the projector is not on the screen here');
      step='the ball';await put(p,-.4,-1.2);await wait(200);await p.tap('#throw');
      // It rolls: every bark sends her to where it is by then.
      await until('she does not fetch the ball',async()=>{if(await p.evaluate(()=>document.getElementById('caught').textContent==='1'))return true;await wait(900);await p.tap('#woof');return false},15000);
      step='a finger on the guitar: she dances, and the girl hops for joy';let g=[];
      // Set down behind the girl the lens steps aside. Once she stands beside Lili it looks at the sofa.
      await until('no guitar on the screen',async()=>{await put(p,.6,-2.3,Math.PI/2);await wait(900);g=await p.evaluate(()=>{const v=liliTest.world.project(1.77,.774,-2.4);return [v.x,v.y]});return g[0]>10&&g[0]<W-70&&g[1]>120&&g[1]<H-10});await p.touchscreen.tap(g[0],g[1]);let glad=0;await until('she does not dance',async()=>{glad=Math.max(glad,(await state(p)).girl.cheer);return p.evaluate(()=>liliTest.state.hop>.03)});
      await shot(p,'dance');await until('the girl does not care',async()=>(await state(p)).girl.cheer>.2,3000);await wait(2000);
      step='the tub: the girl helps, nobody sits on the rim';await p.tap('#toybox');await p.tap('#toy-wash');await p.waitForFunction(()=>liliTest.state.wash&&liliTest.state.wash.focus);
      await until('she does not come to the tub',async()=>(await state(p)).girl.lean>.2,12000);s=await state(p);assert(!s.wash.winter,'Winter sits on the rim');assert.deepEqual(s.drawn,['girl','dog']);
      await p.tap('#wash-paw-2');await wait(900);await shot(p,'tub');for(const i of [3,0,1])await p.tap('#wash-paw-'+i);await p.waitForSelector('#wash-dry:enabled');await p.tap('#wash-dry');await p.waitForFunction(()=>!liliTest.state.wash);await wait(1200);
      assert(!await p.evaluate(()=>!!liliTest.party.house().body('girl').fun),'she goes on washing');await shot(p,'washed');
      step='out into the yard and in again';await put(p,0,4.2,0);await wait(400);await p.tap('#go-out');await inYard(p);await wait(2600);assert(!await seen(p,'fetch')&&!await seen(p,'throw'),'the toys of the flat are in the yard');
      await goHome(p);await wait(500);s=await state(p);assert(s.basket&&s.here.length===2&&await seen(p,'fetch'),'no toys after the walk '+JSON.stringify(s));
      step='the menu';await p.tap('#pause');await p.tap('#home');await wait(300);assert(await p.evaluate(()=>!liliTest.state.basket&&!document.getElementById('hud').classList.contains('roaming')&&!document.getElementById('hud').classList.contains('nocat')));await p.context().close();console.log('ok alone')
    }
    if(!part||part==='guest'){
      const key=fresh();step='Lili at home, Winter in the yard';const p=await guest(key,'Соня',1),q=await guest(key,'Папа',2,[760,570]);await goHome(p);await wait(1200);let s=await state(p);assert.deepEqual(s.here,['girl','dog'],'somebody sees Winter at home who walks in the yard');
      step='he comes in';await goHome(q);await until('Lili does not see him',async()=>{s=await state(p);return s.here.includes('cat')&&s.drawn.includes('cat')&&s.paired&&!s.basket&&!s.bot});await wait(600);await put(q,-.6,-1.6,Math.PI);await put(p,.3,-1.7,Math.PI);await wait(700);await shot(p,'he-is-here');await shot(q,'he-sees');
      assert(!await seen(p,'fetch'),'the basket stands there for Lili only');await shelf(p,true);
      step='the balloon for two';await p.tap('#toybox');await p.tap('#toy-balloon');await q.waitForSelector('#trick-join',{state:'visible'});await q.tap('#trick-join');await until('no game for two',async()=>(await state(p)).activity===1&&(await state(q)).activity===1);await wait(500);await shot(p,'balloon');
      step='he goes in the middle of it';await q.tap('#trick-stop');await put(q,0,4.2,0);await wait(400);await q.tap('#go-out');await inYard(q);
      await until('Winter stays without his player',async()=>{s=await state(p);return !s.here.includes('cat')&&!s.drawn.includes('cat')&&!s.paired&&!s.bot&&!s.activity&&s.basket});await shot(p,'he-has-gone');await shelf(p,false);
      step='the cat hero in the yard has Lili for himself again, at home he meets her';await goHome(q);await until('he is not seen again',async()=>{s=await state(p);return s.paired&&!s.basket});
      step='one half goes, a late row does not start the song anew';for(const half of [true,false]){const got=await p.evaluate(half=>{
        const f=liliTest.fun,m={},old={};f.pack(old);const id=(old.bass?old.bass[0]:0)+2;f.receive({bass:[id,300,0]},true);f.reset(half);f.receive({bass:[id,500,0]},true);f.pack(m);return m.bass&&m.bass[1]},half);assert.equal(got,2000,'the bass goes on without her '+half)}
      step='he goes while Lili is in the tub: she is washed to the end';await p.tap('#toybox');await p.tap('#toy-wash');await p.waitForFunction(()=>liliTest.state.wash&&liliTest.state.wash.focus);await p.tap('#wash-paw-2');
      await put(q,0,4.2,0);await wait(400);await q.tap('#go-out');await inYard(q);await until('he stays',async()=>!(await state(p)).here.includes('cat'));await wait(300);s=await state(p);assert(s.wash&&s.wash.focus&&!s.wash.winter,'he has taken the bath along '+JSON.stringify(s));
      for(const i of [3,0,1])await p.tap('#wash-paw-'+i);await p.waitForSelector('#wash-dry:enabled');await p.tap('#wash-dry');await p.waitForFunction(()=>!liliTest.state.wash);await goHome(q);await until('he is not seen again',async()=>(await state(p)).paired);
      step='his tablet dies';await q.context().close();await wait(5000);s=await state(p);assert(s.here.includes('cat'),'he keeps his body for a few seconds: '+s.here);await until('Winter stays for ever',async()=>{s=await state(p);return !s.here.includes('cat')&&!s.paired},30000);await until('no basket',async()=>(s=await state(p)).basket,3000);assert(!s.bot);await p.context().close();console.log('ok guest')
    }
    if(!part||part==='hero'){
      step='his portrait at home';const p=await guest(fresh(),'Соня',0);await goHome(p);await wait(900);let s=await state(p);assert.deepEqual(s.here,['girl','dog']);
      const tap=async icon=>{const id=await p.evaluate(icon=>['yard-swap','yard-cat','yard-red'].filter(id=>document.getElementById(id).innerHTML.includes(icon))[0],icon);await p.tap('#'+id)};
      await tap('winter-icon');await p.waitForFunction(()=>liliTest.party.house()&&liliTest.party.house().hero==='cat');await inFlat(p);await wait(900);s=await state(p);assert.deepEqual(s.here,['girl','dog','cat']);assert.deepEqual(s.drawn,['girl','dog','cat']);assert(s.paired&&s.bot&&!s.basket,JSON.stringify(s));await shot(p,'i-am-winter');
      await shelf(p,true);
      step='and Lili again: he is gone';await tap('lili-icon');await p.waitForFunction(()=>liliTest.party.house()&&liliTest.party.house().hero==='dog');await wait(900);s=await state(p);assert.deepEqual(s.here,['girl','dog']);assert.deepEqual(s.drawn,['girl','dog']);assert(!s.paired&&!s.bot&&s.basket);await shot(p,'i-am-lili');
      step='Ryzhik';await tap('cat-ryzhik');await p.waitForFunction(()=>liliTest.party.house()&&liliTest.party.house().hero==='red');await inFlat(p);await wait(700);s=await state(p);assert.deepEqual(s.here,['girl','dog','red']);assert(s.paired);await p.context().close();console.log('ok hero')
    }
    assert.deepEqual(errors,[]);console.log('PASS · guests at home'+(part?' ('+part+')':'')+',',W+'×'+H,kind===webkit?'WebKit':'Chromium')
  }catch(e){
    console.error('FAIL at «'+step+'»',(e.stack||e).toString().slice(0,900),'\n'+errors.slice(0,4).join('\n'));if(shots)for(const p of pages)await shot(p,'fail-'+p.who).catch(()=>{});process.exitCode=1
  }finally{await Promise.race([browser.close(),wait(4000)]);process.exit()}
})();
