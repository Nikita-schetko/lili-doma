// Two of the family open the game in the same minute, and nobody plays unseen: node tests/meet.cjs
// Real pages, a real server, one family room, and every device begins as Winter, as a new one does. What
// «Кто играет?» shows of the games for two, the way to the one who waits there, a side that is taken, the walk
// that leads to everybody, who is out in the yard, a drumming finger. About three minutes.
//   BASE=http://127.0.0.1:4175/ ENGINE=webkit SHOTS=/folder node tests/meet.cjs
const {webkit,chromium}=require('./browser.cjs'),assert=require('node:assert/strict'),{randomBytes}=require('node:crypto'),net=require('node:net');
const base=process.env.BASE||'http://127.0.0.1:4175/',shots=process.env.SHOTS,kind=process.env.ENGINE==='webkit'?webkit:chromium;
const few=(kind===webkit?4:1)*6500; // «within a few seconds»: two looks and a slow computer. WebKit has no graphics card here.
// A Wi-Fi that goes away: nothing passes any more, and nobody is told. The server finds out by itself.
async function wifi(){
  const to=new URL(base),ends=new Set(),w={away:false};
  const server=net.createServer(one=>{
    ends.add(one);one.on('error',()=>{});
    if(w.away)return;
    const two=net.connect(to.port,to.hostname);
    for(const [a,b] of [[one,two],[two,one]]){a.on('error',()=>{});a.on('data',q=>{if(!w.away)b.write(q)});a.on('close',()=>{if(!w.away)b.destroy()})}
  });
  await new Promise(done=>server.listen(0,'127.0.0.1',done));
  w.back=()=>{w.away=false;ends.forEach(q=>q.destroy());ends.clear()};
  w.close=()=>{w.back();server.close()};
  w.base='http://127.0.0.1:'+server.address().port+'/';return w
}
(async()=>{
  const browser=await kind.launch(kind===chromium?{args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']}:{});
  const errors=[],all=[],air=await wifi();let step='start',room='';
  async function device(name,{size=[1024,768],role='winter',address='',from=base,clock=false,named=''}={}){
    const context=await browser.newContext({viewport:{width:size[0],height:size[1]},deviceScaleFactor:1,isMobile:true,hasTouch:true,serviceWorkers:'block'});
    // On the real site /api/home tells the room, here it is what the device remembers.
    await context.addInitScript(([room,role,named])=>{if(named)localStorage.setItem('lili.family.name',named);if(!localStorage.getItem('lili.family.home'))localStorage.setItem('lili.family.home',JSON.stringify({role,room}));sessionStorage.setItem('lili.family.later','1')},[room,role,named]);
    const p=await context.newPage();all.push(p);if(clock)await p.clock.install();p.who=name;p.taps=0;p.sent=[];p.heard=[];p.setDefaultTimeout(15000);
    p.on('pageerror',e=>errors.push(name+': '+(e.stack||e.message)));p.on('console',m=>{if(m.type()==='error'&&!/^WebSocket|ERR_/.test(m.text()))errors.push(name+': '+m.text())});
    p.on('websocket',ws=>{if(!/duo$/.test(ws.url()))return;p.line=ws;
      ws.on('framesent',({payload})=>p.sent.push(JSON.parse(payload)));ws.on('framereceived',({payload})=>p.heard.push(JSON.parse(payload)))});
    await p.goto(from+address);await p.waitForFunction(()=>document.getElementById('loading').hidden);
    return p
  }
  const shot=async(p,name)=>{if(shots)await p.screenshot({path:shots+'/meet-'+name+'.png'})};
  const tap=(p,sel)=>{p.taps++;return p.tap(sel)};
  const shows=(p,who,ms=few)=>p.waitForFunction(w=>{const b=document.getElementById('lobby-flat');return b.offsetParent&&b.dataset.who===w},who,{timeout:ms});
  const lobby=p=>p.waitForSelector('#lobby section',{state:'visible'}),playing=p=>p.waitForSelector('#hud.chasing',{state:'visible'});
  // A hero of the common yard, as the window shows him.
  const hero=(p,h)=>p.locator('.lobby-seat[data-state=free]').filter({has:p.locator('b',{hasText:h})}).tap(),walks=p=>p.waitForSelector('#hud.yard',{state:'visible'});
  const friend=(p,name)=>p.waitForFunction(n=>Array.from(document.querySelectorAll('#hud .taken small')).some(e=>e.textContent===n),name);
  const news=(p,re)=>words(p,'#lobby-news',re),outside=(p,re)=>words(p,'#in-yard:visible',re);
  const joins=p=>p.sent.filter(m=>m.t==='join').map(m=>m.role),looks=p=>p.sent.filter(m=>m.t==='hall'&&!m.visible);
  const pressed=p=>p.evaluate(()=>document.querySelector('#hall [aria-pressed=true]').id);
  const words=(p,sel,re)=>p.locator(sel).filter({hasText:re}).waitFor();
  const wait=ms=>new Promise(r=>setTimeout(r,ms));
  // A window that has just opened presses nothing, see calm() in lobby.js and `fresh` in duo-ui.js.
  const rest=p=>p.waitForFunction(()=>!document.querySelector('#panel.fresh,#lobby section.fresh'));
  // The arrow and the cross lie on nothing: not on the title, not on a pet, not on the code to be scanned.
  const free=async(p,w)=>assert.deepEqual(await p.evaluate(()=>{
    const box=q=>{const e=document.querySelector(q);if(!e||!e.offsetParent)return null;if(q!=='#race-title'&&q!=='#connection')return e.getBoundingClientRect();const r=document.createRange();r.selectNodeContents(e);return r.getBoundingClientRect()},out=[];
    for(const a of ['#hall-back','#close'])for(const b of ['#race-title','#seat-cat','#seat-dog','#connection','#zoom-qr','#invite-url']){const p=box(a),q=box(b);if(!p||p.width<40||p.height<40)out.push(a+' is small');if(q&&q.width&&p.left<q.right&&q.left<p.right&&p.top<q.bottom&&q.top<p.bottom)out.push(a+' lies on '+b)}
    return out}),[],w+' wide');
  const hide=(p,on)=>p.evaluate(on=>{Object.defineProperty(document,'hidden',{configurable:true,value:on});document.dispatchEvent(new Event('visibilitychange'))},on);
  // From the first screen; the window is open already for whoever has just come.
  async function toLobby(p){if(!await p.isVisible('#lobby section'))await p.tap('#duo');await lobby(p)}
  async function waits(p,game){await toLobby(p);await p.tap('#lobby-flat');await p.waitForSelector('#hall');if(game)await p.tap(game);await p.tap('#host');await words(p,'#connection',/Ждём Лили/)}
  async function family(...list){for(const p of all.splice(0))await p.context().close();room=randomBytes(16).toString('hex');return Promise.all(list.map(q=>device(...[].concat(q))))}
  try{
    // ---- What happened on that day
    step='she waits, and he sees it';
    let [kid,dad]=await family('Тома',['Папа',{size:[390,844]}]);
    await Promise.all([lobby(kid),lobby(dad)]);assert.equal(await dad.getAttribute('#lobby-flat','data-who'),'');
    await wait(400); // it still grows in
    const box=await dad.locator('#lobby-flat').boundingBox(),faces=await dad.locator('#lobby-seats').boundingBox();
    await tap(kid,'#lobby-flat');await kid.waitForSelector('#hall');
    // Even while she only looks at the cards somebody is there.
    await shows(dad,'near');assert.match(await dad.innerText('#lobby-flat'),/Винтер уже тут/);await shot(dad,'near');
    await kid.tap('#race');await kid.tap('#host');await words(kid,'#connection',/Ждём Лили/);await words(kid,'#hall-note',/увидит тебя/);await shot(kid,'waiting');
    await shows(dad,'cat');assert.match(await dad.innerText('#lobby-flat'),/Винтер ждёт!/);assert.match(await dad.getAttribute('#lobby-flat','aria-label'),/Догонялки и прятки.*Винтер ждёт/);await shot(dad,'waits');
    // The four heroes are there, but only one thing is yellow, and the headline says the same.
    await news(dad,/Винтер ждёт тебя!/);const yellow=()=>dad.evaluate(()=>Array.from(document.querySelectorAll('.lobby-seat span,#lobby-flat')).filter(e=>/gradient/.test(getComputedStyle(e).backgroundImage)).map(e=>e.id||'seat'));
    assert.deepEqual(await yellow(),['lobby-flat']);
    // Nothing has moved under his finger.
    assert.deepEqual([await dad.locator('#lobby-flat').boundingBox(),await dad.locator('#lobby-seats').boundingBox()],[box,faces]);
    // He only looks: no place, no game chosen, and she does not take him for a player.
    assert.deepEqual(joins(dad),[]);assert(looks(dad).length===1&&looks(dad)[0].role==='dog');
    assert.equal(await kid.getAttribute('#seat-dog','data-status'),'gone');assert(kid.heard.filter(m=>m.t==='hall'&&m.mine).every(m=>m.dog==='gone'&&m.mode==='race'));
    step='one tap, and they are together';
    await tap(dad,'#lobby-flat');await Promise.all([kid,dad].map(playing));assert(dad.taps<=2);
    await dad.waitForSelector('#tally');assert.deepEqual([joins(kid),joins(dad)],[['cat'],['dog']]);
    await wait(700);const moves=[kid,dad].map(p=>p.sent.filter(m=>m.t==='move').pop());assert(moves[0].r===moves[1].r&&!moves[0].g&&!moves[1].g,'she has chosen the chase');await shot(dad,'together');

    step='a third one comes while they play';
    const mum=await device('Мама',{size:[844,390]});await shows(mum,'both');await shot(mum,'both');
    await mum.tap('#lobby-flat');await mum.waitForSelector('#spectate.first');await words(mum,'#hall-note',/Оба уже играют/);
    assert(!await mum.isVisible('#host')&&!await mum.isVisible('#join'));assert.deepEqual(joins(mum),[]);await shot(mum,'full');
    await mum.tap('#close');await mum.tap('#duo');await shows(mum,'both');

    step='he goes, and she waits again';
    await dad.tap('#pause');await dad.tap('#home');await shows(mum,'cat',few+3000);
    // Back again in the same minute, without a reload: his own place of a moment ago is not somebody who waits.
    await toLobby(dad);await shows(dad,'cat');
    step='she goes too, and the mark goes away';
    await kid.tap('#pause');await kid.tap('#home');await Promise.all([shows(mum,''),shows(dad,'')]);
    await toLobby(kid);await wait(3400);assert.equal(await kid.getAttribute('#lobby-flat','data-who'),'','she sees herself');

    // ---- Lili can be the one who waits, and then Winter still has to choose the game
    step='Lili waits';
    [kid,dad]=await family(['Тома',{role:'lili'}],['Папа',{role:'lili'}]);
    await toLobby(kid);await kid.tap('#lobby-flat');await kid.tap('#join');await words(kid,'#connection',/Ждём Винтера/);
    await shows(dad,'dog');assert.match(await dad.innerText('#lobby-flat'),/Лили ждёт!/);
    await tap(dad,'#lobby-flat');await dad.waitForSelector('#hall');assert.equal(await pressed(dad),'seat-cat');await words(dad,'#hall-note',/Лили ждёт тебя/);await words(dad,'#host',/Начать вместе/);
    assert(!await dad.isVisible('#spectate'),'somebody who waits is to be joined and not to be looked at');await shot(dad,'lili-waits');
    await tap(dad,'#host');await Promise.all([kid,dad].map(playing));assert.equal(dad.taps,2);assert.deepEqual([joins(kid),joins(dad)],[['dog'],['cat']]);

    // ---- Both open the window for two in one moment, both as Winter
    step='both are in the window';
    [kid,dad]=await family('Тома',['Папа',{size:[390,844]}]);
    await Promise.all([kid,dad].map(async p=>{await toLobby(p);await p.tap('#lobby-flat');await p.waitForSelector('#hall')}));
    assert.deepEqual([await pressed(kid),await pressed(dad)],['seat-cat','seat-cat']);
    await kid.tap('#host');await dad.waitForSelector('#seat-dog[aria-pressed=true]',{timeout:few});await words(dad,'#hall-note',/Винтер ждёт тебя/);
    assert.match(await dad.innerText('#join'),/Начать вместе/);assert(await dad.isEnabled('#join'));await shot(dad,'free-side');
    // The other side is hers: a tap on it changes nothing.
    await dad.tap('#seat-cat');await wait(400);assert.equal(await pressed(dad),'seat-dog');
    await dad.tap('#join');await Promise.all([kid,dad].map(playing));
    step='only for this time';
    // A page thrown away in the middle of the game: he is still Lili in it. The device itself stays Winter.
    assert.equal(await dad.evaluate(()=>JSON.parse(localStorage.getItem('lili.family.home')).role),'winter');
    await wait(1500);await dad.reload();await dad.waitForSelector('#join',{state:'visible'});await dad.tap('#join');await playing(dad);
    assert.deepEqual(joins(dad),['dog','dog']);
    await dad.tap('#pause');await dad.tap('#home');await kid.tap('#pause');await kid.tap('#home');await wait(1500);
    // Nobody is there any more: without a reload he begins with his own side again.
    await toLobby(dad);await shows(dad,'');await rest(dad);await dad.tap('#lobby-flat');await dad.waitForSelector('#seat-cat[aria-pressed=true]');await rest(dad);await dad.tap('#hall-back');await lobby(dad);
    await toLobby(kid);await rest(kid);await kid.tap('#lobby-flat');await kid.tap('#host');await words(kid,'#connection',/Ждём Лили/);await wait(300);await dad.reload();await lobby(dad);await shows(dad,'cat');

    step='he comes while she still chooses';
    [kid,dad]=await family('Тома','Папа');
    await toLobby(kid);await kid.tap('#lobby-flat');await toLobby(dad);await shows(dad,'near');await dad.tap('#lobby-flat');
    // They see each other before anybody has a place.
    await dad.waitForSelector('#seat-dog[aria-pressed=true]');await words(dad,'#hall-note',/Винтер уже тут/);await words(kid,'#hall-note',/Лили уже тут/);
    await dad.tap('#join');await words(kid,'#hall-note',/Лили ждёт тебя/);await kid.tap('#race');await kid.tap('#host');await Promise.all([kid,dad].map(playing));
    step='he has been Lili once, and now she is';
    [kid,dad]=await family(['Тома',{role:'lili'}],'Папа');
    await toLobby(dad);await dad.tap('#lobby-flat');await dad.tap('#seat-dog');await dad.waitForSelector('#seat-dog[aria-pressed=true]');
    // The plain address stays as it is, and only the device remembers: it leads to «Кто играет?» next time, too.
    assert.equal(await dad.evaluate(()=>location.hash),'');await dad.reload();await lobby(dad);await rest(dad);await dad.tap('#lobby-flat');await dad.waitForSelector('#seat-dog[aria-pressed=true]');
    // An old address of Winter has to name Lili now, but it is not her link: it does not lead past the window either.
    await dad.goto(base+'?old#winter='+room);await dad.waitForSelector('#seat-cat[aria-pressed=true]');await rest(dad);await dad.tap('#seat-dog');await dad.waitForSelector('#seat-dog[aria-pressed=true]');assert.match(await dad.evaluate(()=>location.hash),/^#lili=/);
    await dad.reload();await lobby(dad);await rest(dad);await dad.tap('#lobby-flat');await dad.waitForSelector('#seat-dog[aria-pressed=true]');
    await toLobby(kid);await kid.tap('#lobby-flat');await dad.waitForSelector('#hall');await kid.waitForFunction(()=>!document.querySelector('#panel.fresh'));await kid.tap('#join');await words(kid,'#connection',/Ждём Винтера/);
    // His address looks like her personal link. It must not take her place away.
    await words(dad,'#host',/Начать вместе/);assert.equal(await pressed(dad),'seat-cat');await dad.tap('#host');await Promise.all([kid,dad].map(playing));assert.deepEqual([joins(kid),joins(dad)],[['dog'],['cat']]);

    step='both press at once';
    [kid,dad]=await family('Тома','Папа');
    await Promise.all([kid,dad].map(async p=>{await toLobby(p);await p.tap('#lobby-flat');await p.waitForSelector('#hall');await p.waitForFunction(()=>!document.querySelector('#panel.fresh'))}));
    await Promise.all([kid,dad].map(p=>p.tap('#host')));
    const late=await Promise.race([kid,dad].map(p=>p.waitForSelector('#seat-dog[aria-pressed=true]').then(()=>p)));
    assert(!/занято/i.test(await late.innerText('#panel')));await late.tap('#join');await Promise.all([kid,dad].map(playing));
    assert.deepEqual([kid,dad].map(joins).sort((a,b)=>a.length-b.length),[['cat'],['cat','dog']]);

    // ---- The one who waits is suddenly not there
    step='the page is hidden';
    [kid,dad]=await family(['Тома',{from:air.base}],'Папа');
    await waits(kid);await toLobby(dad);await shows(dad,'cat');
    await hide(kid,true);await shows(dad,'');await hide(kid,false);await shows(dad,'cat');
    step='he hides his own';
    await hide(dad,true);const asked=looks(dad).length;await wait(3500);assert.equal(looks(dad).length,asked);await hide(dad,false);await shows(dad,'cat');
    step='the line is lost';
    air.away=true;await shows(dad,'',few+20000);
    air.back();await shows(dad,'cat',few+8000);

    // ---- A tablet lies on the table with the window open: after three minutes it asks no more
    step='nobody touches it';
    const table=await device('Стол',{clock:true});await toLobby(table);await shows(table,'cat');
    await table.clock.fastForward(182000);await shows(table,'');assert(table.line.isClosed(),'it still asks');
    const before=table.heard.length;await wait(3600);assert.equal(table.heard.length,before);assert.equal(looks(table).length,1);
    await table.tap('#lobby-title');await shows(table,'cat');assert.equal(looks(table).length,2);
    // The same for whoever waits himself: he asks no more who is there, but he keeps his place and is seen.
    step='he waits and touches nothing';await kid.tap('#close');await shows(dad,'');
    await rest(table);await table.tap('#lobby-close');await waits(table);await shows(dad,'cat');
    await table.clock.fastForward(602000);await wait(1500);const hall=()=>table.heard.filter(m=>m.t==='hall').length,quiet=hall();await wait(5500);assert.equal(hall(),quiet,'it still asks for the other side');
    await shows(dad,'cat');await table.tap('#connection');await wait(3500);assert(hall()>quiet,'a touch wakes nothing');await table.context().close();all.pop();await shows(dad,'',few+20000);await waits(kid);await shows(dad,'cat');

    // ---- Three pages, two of them look, one is quicker
    step='two run to one who waits';
    const third=await device('Мама');await toLobby(third);await shows(third,'cat');
    await Promise.all([dad,third].map(p=>p.tap('#lobby-flat')));
    await playing(kid);await Promise.race([dad,third].map(playing));
    const out=await Promise.race([dad,third].map(p=>p.waitForSelector('#spectate.first').then(()=>p)));
    assert(await kid.isVisible('#hud'),'the third one has thrown somebody out');assert(!await out.isVisible('#hud'));

    // ---- A walk is where everybody is
    step='the card «Гулять вместе»';
    [kid,dad]=await family('Тома','Папа');
    await toLobby(kid);await kid.tap('#lobby-flat');await kid.waitForSelector('#together');assert(!await kid.isVisible('#walk'),'the old walk is still offered');
    const sizes=await Promise.all(['#race','#hide-seek','#together'].map(q=>kid.locator(q).boundingBox()));
    assert(sizes.every(b=>Math.abs(b.width-sizes[0].width)<1&&Math.abs(b.height-sizes[0].height)<1&&Math.abs(b.y-sizes[0].y)<1),JSON.stringify(sizes));
    for(const [w,h] of [[1024,768],[390,844],[320,568],[844,390]]){
      await kid.setViewportSize({width:w,height:h});
      const wide=await kid.evaluate(()=>['race','hide-seek','together'].map(id=>{const b=document.getElementById(id),r=document.createRange();r.selectNodeContents(b.lastElementChild.tagName==='SPAN'?b.lastElementChild:b.lastChild);const t=r.getBoundingClientRect(),q=b.getBoundingClientRect();return Math.min(t.left-q.left,q.right-t.right)}));
      assert(wide.every(d=>d>=2),w+': the words are wider than the card '+wide);await free(kid,w);await shot(kid,'window-'+w)
    }
    await kid.setViewportSize({width:1024,height:768});
    await kid.tap('#together');await lobby(kid);assert(!await kid.isVisible('#invite'));assert.deepEqual(joins(kid),[]);
    // Her own window of a moment ago is nobody who is there.
    await wait(3400);assert.equal(await kid.getAttribute('#lobby-flat','data-who'),'');
    // ---- The window for two is called like the button that leads there, and its arrow leads back, for both sides
    step='the arrow back';
    await kid.tap('#lobby-flat');await kid.waitForSelector('#hall-back');assert.equal(await kid.innerText('#race-title'),await kid.locator('#lobby-flat>span').textContent());
    await rest(kid);await kid.tap('#hall-back');await lobby(kid);assert(!await kid.isVisible('#invite'));assert.equal(await kid.evaluate(()=>document.getElementById('lobby').contains(document.activeElement)),true);
    // Whoever waits and goes back waits no more, and may go there again.
    await rest(kid);await waits(kid,'#race');for(const [w,h] of [[1024,768],[390,844],[320,568],[844,390]]){await kid.setViewportSize({width:w,height:h});await free(kid,w)}
    await toLobby(dad);await shows(dad,'cat');await kid.tap('#hall-back');await lobby(kid);await shows(dad,'');
    await rest(kid);await kid.tap('#lobby-flat');await shows(dad,'near');await dad.tap('#lobby-flat');await dad.waitForSelector('#seat-dog[aria-pressed=true]');assert(!await dad.isVisible('#together'));
    await rest(dad);await dad.tap('#hall-back');await lobby(dad);await shows(dad,'near');await kid.tap('#hall-back');await lobby(kid);await shows(dad,'');
    // ---- One of the two is in the common yard, the other one in the games for two: he is told where
    step='he walks, and she chooses a game';
    [kid,dad]=await family(['Тома',{named:'Тома'}],['Папа',{named:'Папа',size:[390,844]}]);
    await toLobby(dad);await hero(dad,'Рыжик');await walks(dad);
    await toLobby(kid);await news(kid,/Сейчас играет Папа/);await rest(kid);await kid.tap('#lobby-flat');await outside(kid,/Папа во дворе!/);await shot(kid,'outside');await free(kid,'outside');
    // The four games are where they were for a finger, and none of them is pressed by a finger that was on its way.
    assert(await kid.isVisible('#race')&&await kid.isVisible('#host'));
    await rest(kid);await kid.tap('#host');await words(kid,'#connection',/Ждём Лили/);await outside(kid,/Папа во дворе!/);
    for(const [w,h] of [[844,390],[320,568],[1024,768]]){await kid.setViewportSize({width:w,height:h});await wait(120);const r=await kid.locator('#in-yard').boundingBox();assert(r.x>=0&&r.x+r.width<=w&&r.y>=0&&r.y+r.height<=h&&r.height>=44,w+': he is out of sight '+JSON.stringify(r));await shot(kid,'outside-waits-'+w)}
    await rest(kid);await kid.tap('#in-yard');await lobby(kid);assert(!await kid.isVisible('#invite'));await news(kid,/Сейчас играет Папа/);
    await rest(kid);await hero(kid,'Лили');await walks(kid);await friend(dad,'Тома');
    step='and he sees where she waits';
    await kid.tap('#pause');await kid.tap('#yard-crew');await rest(kid);await kid.tap('#lobby-flat');await kid.waitForSelector('#hall');
    // I have just gone from there myself: that is not somebody else.
    await outside(kid,/^Папа во дворе!/);await rest(kid);await kid.tap('#host');await dad.tap('#pause');await dad.tap('#yard-crew');await shows(dad,'cat');await news(dad,/Винтер ждёт тебя!/);
    await rest(dad);await dad.tap('#lobby-flat');await Promise.all([kid,dad].map(playing));assert(!await kid.isVisible('#in-yard'));
    step='she goes for a walk in the middle of the game';
    await wait(900);await kid.tap('#pause');await kid.tap('#change-game');await rest(kid);await kid.tap('#together');await lobby(kid);await words(dad,'#race-message',/Ждём Винтера/);await wait(1500);
    assert(!await dad.isVisible('#in-yard'),'he is told of somebody, and nobody is out there');
    await rest(kid);await hero(kid,'Девочка');await walks(kid);await outside(dad,/Тома во дворе!/);await shot(dad,'she-walks');
    await dad.tap('#in-yard');await lobby(dad);await rest(dad);await hero(dad,'Рыжик');await walks(dad);await friend(kid,'Папа');
    step='nobody asks for the yard in the middle of a game';
    [kid,dad]=await family('Тома','Папа');await waits(kid);await toLobby(dad);await shows(dad,'cat');
    const lines=[];kid.on('websocket',ws=>{if(/yard$/.test(ws.url()))lines.push(ws)});await dad.tap('#lobby-flat');await Promise.all([kid,dad].map(playing));await wait(1200);
    assert.equal(await kid.evaluate(()=>window.liliTest?!!liliTest.social.link():false),false);assert(lines.every(ws=>ws.isClosed()));

    // ---- A finger that drums on «Играть вместе» comes as far as the window, and no further
    step='a drumming finger';
    for(const [w,h] of [[375,667],[390,844],[1024,768]]){
      const p=await device('Дробь',{size:[w,h]});await lobby(p);await rest(p);await p.tap('#lobby-close');await p.waitForSelector('#lobby',{state:'hidden'});
      const r=await p.locator('#duo').boundingBox();
      for(let i=0;i<7;i++){await p.touchscreen.tap(r.x+r.width/2,r.y+r.height/2);await wait(150)}
      assert(await p.isVisible('#lobby-seats')&&!await p.isVisible('#invite')&&!await p.isVisible('#hud')&&!await p.isVisible('#solo'),w+': it has got through the window');
      await rest(p);await p.tap('#lobby-flat');await p.waitForSelector('#hall');await p.context().close();all.pop()
    }

    // ---- Against the computer nobody sees her, and the pause leads to the others
    step='out of the training';
    const [lone]=await family('Соло');await toLobby(lone);await rest(lone);await lone.tap('#lobby-flat');await rest(lone);await lone.tap('#practice-cat');await playing(lone);
    await lone.tap('#pause');assert.equal((await lone.innerText('#yard-crew')).trim(),'Играть вместе');await lone.tap('#yard-crew');await lobby(lone);assert(!await lone.isVisible('#hud'));await rest(lone);await hero(lone,'Лили');await walks(lone);

    [kid,dad]=await family('Тома','Папа');await toLobby(kid);
    step='the old walk by its link';
    const old=await device('Дедушка',{address:'?walk=1'});await old.waitForSelector('#walk[aria-pressed=true]');assert(!await old.isVisible('#together'));await shot(old,'old-walk');
    await old.tap('#host');await words(old,'#connection',/Ждём Лили/);
    await shows(kid,'cat');await kid.tap('#lobby-flat');for(const p of [old,kid])await p.waitForSelector('#hud.stroll',{state:'visible'});
    step='and after it was broken off';
    await wait(1500);await old.goto(base+'?again');await old.waitForSelector('#walk[aria-pressed=true]');await old.tap('#host');for(const p of [old,kid])await p.waitForSelector('#hud.stroll',{state:'visible'});
    await old.tap('#pause');await old.tap('#change-game');await old.waitForSelector('#walk[aria-pressed=true]');await old.tap('#race');assert(await old.isVisible('#walk'));
    step='the link counts once';
    await rest(old);await old.goto(base+'?walk=1&twice');await old.waitForSelector('#walk[aria-pressed=true]');await wait(200);await rest(old);await old.evaluate(()=>{for(const k of Object.keys(localStorage))if(/^lili\.hall/.test(k))localStorage.removeItem(k)});
    await old.tap('#hall-back');await lobby(old);await rest(old);await old.tap('#lobby-flat');await old.waitForSelector('#together',{state:'visible'});assert(!await old.isVisible('#walk'));

    assert.deepEqual(errors,[]);
    console.log('PASS · nobody plays unseen: seen in a few seconds, together after one or two taps, the free side by itself, a walk where everybody is,',kind===webkit?'WebKit':'Chromium')
  }catch(e){
    console.error('FAIL at «'+step+'»',e.message,'\n'+errors.join('\n'));
    for(const p of all)if(!p.isClosed()){console.error(p.who,JSON.stringify(p.sent.filter(m=>m.t!=='move').map(m=>[m.t,m.role,m.mode,m.visible,m.take])),JSON.stringify(p.heard.filter(m=>m.t!=='move').slice(-3)));await shot(p,'fail-'+p.who).catch(()=>{})}
    process.exitCode=1
  }finally{air.close();await browser.close()}
})();
