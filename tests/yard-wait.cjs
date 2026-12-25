// A full yard and the children who wait before it, with real pages and a real server: the button «Подождать»,
// the little animals at the edge for those who play, the pictures from one to the other, the call at home, one
// tap and in, and whoever does not answer. Debug build, five parts of less than a minute.
// The third part: the shared base has used up its commands of the month, and nobody waits before a yard that rests.
// The fourth part: what a bad Wi-Fi does to a call, and what fits where on the edge of the screen.
// The last part: whoever sets out for the yard arrives there or gives his hero back, and a doubled tab takes nobody's hero.
//   PART=play, late, rest, edge or way: only the one, PAGES=7: the others who play and wait are real pages as well,
//   BASE=http://127.0.0.1:4175/ ENGINE=webkit SHOTS=/folder node tests/yard-wait.cjs
const {chromium,webkit}=require('./browser.cjs'),assert=require('node:assert/strict'),WebSocket=require('ws');
const {alone}=require('./menu.cjs');
const base=process.env.BASE||'http://127.0.0.1:4175/',shots=process.env.SHOTS,kind=process.env.ENGINE==='webkit'?webkit:chromium,part=process.env.PART||'',seven=process.env.PAGES==='7',season=process.env.SEASON==='winter'?'winter':'summer';
const code=()=>Array.from({length:32},()=>'0123456789abcdef'[Math.floor(Math.random()*16)]).join('');
const wait=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
  const browser=await kind.launch(kind===chromium?{args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']}:{});
  const errors=[],pages={},lights=[];let step='start',home='';
  async function guest(name,size,air=true){
    const context=await browser.newContext({viewport:{width:size[0],height:size[1]},deviceScaleFactor:1,isMobile:true,hasTouch:true}),p=await context.newPage();
    p.on('pageerror',e=>errors.push(name+': '+(e.stack||e.message)));p.on('console',m=>{if(m.type()==='error')errors.push(name+': '+m.text())});
    await p.addInitScript(([n,s,wifi])=>{try{localStorage.setItem('lili.family.name',n);localStorage.setItem('lili.3d.season',s)}catch(e){}
      // rest(true): from now on the server of this page answers as one whose base has no commands left.
      // wifi(false): its line breaks and no new one comes about. `quiet`: the page is not told. slow: so many ms every word needs to the server.
      // seats: for every «you sit there» of the server whether it came behind the curtain.
      const lines=[],off={data:'{"t":"off","why":"rest"}'},Line=window.WebSocket;let tired=false,air=wifi;window.slow=0;window.seats=[];
      window.WebSocket=class extends Line{constructor(a){if(!air){const none={close(){},send(){}};setTimeout(()=>{if(none.onclose)none.onclose({})},40);return none}super(a);lines.push(this);this.addEventListener('message',e=>{if(e.data.indexOf('"t":"in"')>0)seats.push(liliTest.outing.busy())})}
        send(t){if(tired)setTimeout(()=>{if(this.onmessage)this.onmessage(off)},20);else if(window.slow)setTimeout(()=>{if(this.readyState===1)super.send(t)},window.slow);else super.send(t)}};
      window.wifi=(on,quiet)=>{air=on;if(!quiet)window.dispatchEvent(new Event(on?'online':'offline'))};
      window.rest=on=>{tired=on;if(on)for(const l of lines)if(l.onmessage)l.onmessage(off)}},[name,season,air]);
    p.setDefaultTimeout(20000);await p.goto(base+'#yard='+home);await p.waitForFunction(()=>window.liliTest&&document.getElementById('loading').hidden);
    p.who=name;return pages[name]=p
  }
  // A child without a picture: only his line to the server.
  function light(name){
    return new Promise((done,failed)=>{
      const ws=new WebSocket(base.replace('http','ws')+'api/yard',{origin:base.slice(0,-1)}),c={name,log:[],say:m=>ws.send(JSON.stringify(m)),close:()=>ws.close()};
      c.see=async fits=>{for(let i=0;i<100;i++){const m=c.log.find(fits);if(m)return m;await wait(100)}throw Error(name+' did not hear it')};
      ws.on('error',failed);ws.on('message',r=>c.log.push(JSON.parse(r)));ws.on('open',()=>{c.say({t:'hi',home,peer:code(),name});lights.push(c);done(c)})
    })
  }
  const shot=async(p,name)=>{if(!shots)return;await wait(550);await p.screenshot({path:shots+'/wait-'+name+'.jpg',type:'jpeg',quality:86})};
  const seat=(p,h)=>p.locator('#lobby-seats .lobby-seat').nth([2,0,1,3][h]);
  const inYard=p=>p.waitForFunction(()=>document.getElementById('hud').classList.contains('yard')&&!document.getElementById('yard-fade').classList.contains('on')&&!liliTest.outing.busy()&&liliTest.outing.party());
  async function join(p,h){
    if(!await p.evaluate(()=>liliTest.social.showing()))await p.tap('#duo');
    await p.waitForFunction(i=>document.querySelectorAll('.lobby-seat')[i].dataset.state==='free',[2,0,1,3][h]);await seat(p,h).tap();await inYard(p)
  }
  const says=(p,box,words,name)=>p.waitForFunction(([box,words,name])=>Array.from(document.querySelectorAll(box+' .crowd-cloud')).some(b=>b.textContent.indexOf(words)>=0&&b.textContent.indexOf(name)>=0),[box,words,name||'']);
  const crowd=p=>p.evaluate(()=>{const b=document.getElementById('crowd');return b.offsetWidth?Array.from(b.querySelectorAll('i use')).map(u=>u.getAttribute('href')):null});
  const card=(p,words)=>p.waitForFunction(w=>{const c=document.getElementById('crowd-card');return !c.hidden&&c.textContent.indexOf(w)>=0},words);
  const line=p=>p.evaluate(()=>{const l=liliTest.social.link();return l&&l.line()});
  // The group may lie on nothing that a finger needs. Where it stands, not while it hops for somebody new.
  const clear=p=>p.evaluate(()=>{document.getElementById('crowd').classList.remove('hop');const b=document.getElementById('crowd').getBoundingClientRect(),hits=[];
    if(b.left<0||b.right>innerWidth||b.bottom>innerHeight||b.height<43)hits.push('edge '+JSON.stringify(b));
    for(const e of document.querySelectorAll('#hud button,#stick,#room')){if(e.id==='crowd'||e.id==='wish'||e.closest('#crowd-tray')||!e.offsetWidth||getComputedStyle(e).visibility==='hidden')continue;
      const r=e.getBoundingClientRect();if(r.width&&r.left<b.right-1&&r.right>b.left+1&&r.top<b.bottom-1&&r.bottom>b.top+1)hits.push(e.id||e.className)}
    return hits});
  // Four at play, a fifth who has opened the link.
  async function full(size=[1024,768]){
    home=code();const P=[];
    // Who waits is opened first: it is the quickest while nobody plays.
    const fifth=await guest('Петя',size),sixth=seven?await guest('Лёва',[390,844]):null,last=seven?await guest('Нюра',[844,390]):null;
    for(const [h,name,s] of [[0,'Мама',[1024,768]],[2,'Папа',[390,844]]]){const p=await guest(name,s);await join(p,h);P.push(p)}
    if(seven)for(const [h,name,s] of [[1,'Тома',[844,390]],[3,'Аня',[390,844]]]){const p=await guest(name,s);await join(p,h);P.push(p)}
    else{const p=await guest('Тома',[844,390]);await join(p,1);P.push(p);const c=await light('Аня');c.say({t:'sit',y:1,h:3,s:0});await c.see(m=>m.t==='in');P.push(c)}
    return {fifth,sixth,last,mum:P[0],dad:P[1],kid:P[2],cousin:P[3]}
  }
  async function play(){
    step='four play, the fifth opens the link';const {fifth,sixth,last,mum,dad,kid,cousin}=await full();
    await fifth.waitForFunction(()=>Array.from(document.querySelectorAll('.lobby-seat')).every(b=>b.dataset.state==='taken'));
    assert(await fifth.locator('#lobby-wait .join').isVisible(),'nowhere to wait');for(const id of ['own','alone','flat'])assert(await fifth.locator('#lobby-'+id).isVisible(),id+' is not offered any more');
    assert.equal(await crowd(mum),null,'the group stands there though nobody waits');await shot(fifth,'offer');
    step='he waits';await fifth.tap('#lobby-wait .join');await fifth.waitForSelector('#lobby-wait .line .me');
    let q=sixth;if(seven){await sixth.waitForSelector('#lobby-wait .join:not([hidden])');await sixth.tap('#lobby-wait .join');await sixth.waitForSelector('#lobby-wait .line .me')}else{q=await light('Лёва');q.say({t:'wait',y:1});await q.see(m=>m.t==='line')}
    for(const p of [mum,dad,kid]){await p.waitForFunction(()=>document.querySelectorAll('#crowd i').length===2);assert.deepEqual(await crowd(p),['#wait-bunny','#wait-hedgehog']);assert.deepEqual(await clear(p),[],p.who+': the group lies on something')}
    await shot(mum,'players');await shot(fifth,'lobby');
    step='pictures from one to the other';await fifth.locator('#lobby-wait .crowd-words button').nth(1).tap();
    for(const p of [mum,dad,kid])await says(p,'#crowd-says','Можно мне?','Петя');
    await mum.tap('#crowd');await mum.waitForSelector('#crowd-tray:not([hidden])');await shot(mum,'tray');await mum.locator('#crowd-tray .crowd-words button').nth(3).tap();
    await says(fifth,'#lobby-says','Подожди!');for(const p of [dad,kid])await says(p,'#crowd-says','Подожди!','Мама');assert(await mum.locator('#crowd-tray').isHidden(),'the pictures stay open');
    await shot(dad,'said');await shot(fifth,'answered');
    // Drumming on them costs nobody the line.
    for(let i=0;i<9;i++)await fifth.locator('#lobby-wait .crowd-words button').nth(i%10).tap({force:true});assert.equal(await fifth.evaluate(()=>liliTest.social.link().state()),'open');
    step='meanwhile he runs about at home';await fifth.tap('#lobby-wait .way .lobby-yellow');await fifth.waitForFunction(()=>liliTest.state.mode==='free'&&!liliTest.social.showing());await wait(1100);
    assert.deepEqual(await clear(fifth),[],'at home the group lies on something');assert.equal((await line(fifth)).n,1,'his turn is lost');
    const from=await fifth.evaluate(()=>liliTest.position());await fifth.keyboard.down('KeyS');await wait(700);await fifth.keyboard.up('KeyS');const to=await fifth.evaluate(()=>liliTest.position());assert(Math.hypot(from.x-to.x,from.z-to.z)>.4,'he cannot run while he waits');
    if(cousin.say)cousin.say({t:'say',n:5});else{await cousin.tap('#crowd');await cousin.locator('#crowd-tray .crowd-words button').nth(5).tap()}await says(fifth,'#crowd-says','Ура!','Аня');await shot(fifth,'home');
    step='Winter becomes free';await dad.tap('#pause');await dad.tap('#home');await card(fifth,'Винтер свободен!');await shot(fifth,'called');
    // For the others he is on his way, and nobody can take the hero from him.
    await mum.waitForFunction(()=>/Петя/.test(document.getElementById('yard-cat').textContent));
    assert.equal(await (sixth?line(sixth):Promise.resolve(null)).then(l=>l?l.n:2),2);
    await wait(500);await fifth.tap('#crowd-card .cta');await inYard(fifth);
    const him=await fifth.evaluate(()=>({me:liliTest.outing.debug().crew.me(),turn:liliTest.social.link().line()}));assert.deepEqual(him,{me:'cat',turn:null});assert.deepEqual(await crowd(fifth),['#wait-hedgehog']);
    await mum.waitForFunction(()=>liliTest.outing.debug().crew.view().some(q=>q.hero==='cat'&&q.live&&q.name==='Петя'));await wait(2600);await shot(fifth,'in');
    step='who gave his place up waits himself';await dad.tap('#duo');await dad.waitForSelector('#lobby-wait .join:not([hidden])');await dad.tap('#lobby-wait .join');await dad.waitForSelector('#lobby-wait .line .me');
    assert.deepEqual(await dad.evaluate(()=>Array.from(document.querySelectorAll('#lobby-wait .line span')).map(e=>e.textContent)),['Лёва','Ты']);
    if(last){await last.tap('#lobby-wait .join');await last.waitForSelector('#lobby-wait .line .me');await shot(last,'seven')}
    // The page anew: his turn is still there.
    await dad.reload();await dad.waitForFunction(()=>window.liliTest&&document.getElementById('loading').hidden);await dad.waitForSelector('#lobby-wait .line .me');assert.equal(await dad.evaluate(()=>document.querySelectorAll('#lobby-wait .line span')[1].textContent),'Ты','overtaken because of a page loaded anew');
    // A name, a walk of his own and back, and away.
    await dad.tap('#lobby-wait .way .lobby-quiet');await dad.waitForSelector('#lobby-wait .join:not([hidden])');await dad.tap('#lobby-close');
    await mum.waitForFunction(n=>document.querySelectorAll('#crowd i').length===n,last?2:1)
  }
  async function late(){
    step='late: a full yard';home=code();const fifth=await guest('Петя',[844,390]),four=[];
    for(const [h,name] of [[0,'Мама'],[1,'Тома'],[2,'Папа'],[3,'Аня']]){const c=await light(name);c.say({t:'sit',y:1,h,s:0});await c.see(m=>m.t==='in');four.push(c)}
    await fifth.waitForSelector('#lobby-wait .join:not([hidden])');await fifth.tap('#lobby-wait .join');await fifth.waitForSelector('#lobby-wait .line .me');
    step='late: a walk alone meanwhile';await fifth.locator('#lobby-wait .way button').nth(1).tap();await fifth.waitForFunction(()=>liliTest.outing.active()&&!liliTest.outing.busy()&&!liliTest.outing.party());assert.equal((await line(fifth)).n,1);await wait(900);assert.deepEqual(await clear(fifth),[]);await shot(fifth,'alone');
    step='late: called, and he does not answer';four[1].say({t:'up'});await card(fifth,'Лили свободна!');const next=await light('Лёва');next.say({t:'wait',y:1});await next.see(m=>m.t==='line');
    await fifth.waitForFunction(()=>/Ты ещё хочешь/.test(document.getElementById('crowd-card').textContent),null,{timeout:19000});await shot(fifth,'again');assert.equal(await line(fifth),null);
    await next.see(m=>m.t==='yards'&&m.y[0].w&&m.y[0].w[0][1]==='Лёва'&&m.y[0].w[0][2]===1);next.say({t:'sit',y:1,h:1,s:0});await next.see(m=>m.t==='in');
    step='late: once more';await fifth.tap('#crowd-card .cta');await fifth.waitForFunction(()=>{const l=liliTest.social.link().line();return l&&l.n});assert(await fifth.evaluate(()=>liliTest.outing.active()&&!document.getElementById('crowd').hidden),'his walk is over');
    // Out of the walk alone into the yard of the friends.
    four[3].say({t:'up'});await card(fifth,'Рыжик свободен!');await wait(500);
    // The cross only closes a window everywhere else: whoever meant that is asked once more, the hero is free meanwhile.
    await fifth.tap('#crowd-card .round');await card(fifth,'Ты ещё хочешь');assert.equal(await line(fifth),null);const eye=await light('Зоя');await eye.see(m=>m.t==='yards'&&m.y[0].h[3]===null&&!m.y[0].w);
    await wait(500);await fifth.tap('#crowd-card .cta');await card(fifth,'Рыжик свободен!');await wait(500);await fifth.tap('#crowd-card .cta');await inYard(fifth);assert.equal(await fifth.evaluate(()=>liliTest.outing.debug().crew.me()),'red');
    step='late: no thanks';await fifth.tap('#pause');await fifth.tap('#home');const l=await light('Ян');l.say({t:'sit',y:1,h:3,s:0});await l.see(m=>m.t==='in');
    await fifth.tap('#duo');await fifth.tap('#lobby-wait .join');await fifth.waitForSelector('#lobby-wait .line .me');l.say({t:'up'});await card(fifth,'Рыжик свободен!');await wait(500);await fifth.tap('#crowd-card .round');
    // From a yard of his own he goes first: one child has one place.
    const own=await light('Ян');own.say({t:'sit',y:1,h:3,s:0});await own.see(m=>m.t==='in');step='late: from a yard of his own';await fifth.waitForSelector('#lobby-wait .join:not([hidden])');await fifth.tap('#lobby-own');await seat(fifth,1).tap();await wait(500);await inYard(fifth);
    await fifth.tap('#pause');await fifth.tap('#yard-crew');await fifth.locator('#lobby-tabs button').first().tap();await fifth.tap('#lobby-wait .join');await fifth.waitForSelector('#lobby-wait .line .me');
    assert(await fifth.evaluate(()=>liliTest.state.mode==='menu'&&!liliTest.outing.party()&&!liliTest.social.link().place()),'he sits in two yards');const seen=await own.see(m=>m.t==='yards'&&m.y[0].w&&m.y[0].w.length===1&&m.y[1].h.every(n=>n===null));assert(seen);
    step='late: another yard is on show';const far=await light('Соня');far.say({t:'sit',y:2,h:0,s:0});const tab=n=>fifth.locator('#lobby-tabs button').nth(n);await fifth.waitForFunction(()=>document.querySelectorAll('#lobby-tabs button')[1].getAttribute('aria-label').indexOf('кто-то играет')>=0);
    await tab(1).tap();own.say({t:'say',n:5});await wait(600);assert.equal(await fifth.locator('#lobby-says .crowd-cloud').count(),0,'a picture over the faces of another yard');
    await tab(0).tap();await wait(1100);own.say({t:'say',n:6});await says(fifth,'#lobby-says','Ха-ха!');
    own.say({t:'up'});await card(fifth,'Рыжик свободен!');await wait(500);await fifth.tap('#crowd-card .round');
    // The hero is free at once, and nobody asks again.
    await fifth.waitForFunction(()=>document.querySelectorAll('.lobby-seat')[3].dataset.state==='free'&&document.getElementById('crowd-card').hidden);assert.equal(await line(fifth),null)
  }
  async function rests(){
    step='rest: a full yard';home=code();const fifth=await guest('Петя',[1024,768]),four=[];
    for(const [h,name] of [[0,'Мама'],[1,'Тома'],[2,'Папа'],[3,'Аня']]){const c=await light(name);c.say({t:'sit',y:1,h,s:0});await c.see(m=>m.t==='in');four.push(c)}
    const group=()=>fifth.evaluate(()=>['crowd','crowd-tray','crowd-card','lobby-wait'].filter(id=>{const e=document.getElementById(id);return e&&e.offsetWidth}).concat(Array.from(document.querySelectorAll('.crowd-mark')).filter(e=>e.offsetWidth).map(()=>'mark')));
    const rested=()=>fifth.waitForFunction(()=>liliTest.social.showing()&&document.getElementById('lobby-title').textContent==='Двор отдыхает');
    // Only the page believes in the rest, the real server may have kept his turn for a moment.
    const joins=async()=>{for(let i=0;i<40;i++){if(await fifth.locator('#lobby-wait .line .me').isVisible())return;if(await fifth.locator('#lobby-wait .join').isVisible())await fifth.tap('#lobby-wait .join',{timeout:600}).catch(()=>{});await wait(200)}throw Error('he does not get into the line')};
    await joins();
    step='rest: «Кто играет?» is open';await fifth.evaluate(()=>rest(true));await rested();assert.deepEqual(await group(),[]);assert.equal(await line(fifth),null);await shot(fifth,'rest');
    assert.equal(await fifth.locator('#lobby button:visible').evaluateAll(all=>all.map(b=>b.textContent.trim()).filter(t=>/Подождать|Не ждать|Побегать пока/.test(t)).length),0,'a button that does nothing any more');
    // The way out alone works at once.
    await alone(fifth,'yard-start');await fifth.waitForFunction(()=>liliTest.outing.active()&&!liliTest.outing.busy()&&!liliTest.outing.party());await wait(900);
    step='rest: he runs about at home';await fifth.evaluate(()=>rest(false));await fifth.tap('#pause');await fifth.tap('#home');await fifth.tap('#duo');await joins();await fifth.tap('#lobby-wait .way .lobby-yellow');await fifth.waitForFunction(()=>liliTest.state.mode==='free'&&!liliTest.social.showing());
    await fifth.waitForSelector('#crowd:not([hidden])');await fifth.tap('#crowd');await fifth.waitForSelector('#crowd-tray:not([hidden])');await fifth.evaluate(()=>rest(true));
    await fifth.waitForFunction(()=>/отдыхает/.test(document.getElementById('tip').textContent));assert.deepEqual(await group(),[],'the group stands there though nobody waits');assert(await fifth.evaluate(()=>liliTest.state.mode==='free'&&!liliTest.social.showing()),'his game is over');await shot(fifth,'rest-home');
    step='rest: «Ты ещё хочешь?» is asked, and he says yes';await wait(900);await fifth.evaluate(()=>rest(false));await fifth.tap('#pause');await fifth.tap('#home');await fifth.tap('#duo');await joins();await fifth.tap('#lobby-wait .way .lobby-yellow');await fifth.waitForFunction(()=>!liliTest.social.showing());
    four[2].say({t:'up'});await card(fifth,'Винтер свободен!');await wait(500);await fifth.tap('#crowd-card .round');await card(fifth,'Ты ещё хочешь');await fifth.evaluate(()=>rest(true));await wait(900);
    // Whatever has become of his line meanwhile: a tap has an answer, and it is the true one.
    await fifth.tap('#crowd-card .cta');await fifth.waitForFunction(()=>document.getElementById('crowd-card').hidden&&(liliTest.social.showing()&&document.getElementById('lobby-title').textContent==='Двор отдыхает'||/отдыхает/.test(document.getElementById('tip').textContent)));assert.deepEqual(await group(),[]);assert.equal(await line(fifth),null);
    step='rest: it is over';await fifth.evaluate(()=>{if(liliTest.social.showing())document.getElementById('lobby-close').click();rest(false)});await wait(900);
    await fifth.evaluate(()=>{if(liliTest.state.mode!=='menu')document.getElementById('pause').click()});await wait(400);if(await fifth.locator('#home').isVisible())await fifth.tap('#home');await fifth.tap('#duo');await seat(fifth,2).tap();await inYard(fifth);assert.equal(await fifth.evaluate(()=>liliTest.outing.debug().crew.me()),'cat')
  }
  async function edge(){
    step='edge: a full yard';home=code();const fifth=await guest('Петя',[1024,768]),four=[],names=['Мама','Тома','Папа','Аня'];
    // Opened without a network, and by itself it finds out half a minute later that the yard rests.
    const lost=await guest('Ия',[390,844],false),title=(words,timeout)=>lost.waitForFunction(w=>document.getElementById('lobby-title').textContent===w,words,{timeout});
    const rested=title('Пока нет связи',20000).then(()=>lost.evaluate(()=>{wifi(true,true);rest(true)})).then(()=>title('Двор отдыхает',30000)).then(()=>'',e=>e.message);
    const sits=async(h,name)=>{const c=four[h]||(four[h]=await light(name));for(let i=0;;i++){c.log.length=0;c.say({t:'sit',y:1,h,s:0});if((await c.see(m=>m.t==='in'||m.t==='no')).t==='in')return;assert(i<20,names[h]+' gets no place');await wait(200)}},joins=async()=>{await fifth.waitForSelector('#lobby-wait .join:not([hidden])');await fifth.tap('#lobby-wait .join');await fifth.waitForSelector('#lobby-wait .line .me')};
    for(let h=0;h<4;h++)await sits(h,names[h]);
    const busy=()=>fifth.evaluate(()=>/busy/.test(document.querySelector('#lobby section').className)),closed=()=>fifth.waitForFunction(()=>!liliTest.social.showing());
    // The hero is tapped in the window, and before the answer comes the card that lies over it is closed.
    step='edge: two answers to one call';await joins();four[1].say({t:'up'});await card(fifth,'Лили свободна!');await wait(500);await fifth.evaluate(()=>{slow=900});await seat(fifth,1).tap();assert(await busy());
    await fifth.tap('#crowd-card .round');await wait(2100);assert.deepEqual(await fifth.evaluate(()=>[liliTest.social.link().place(),liliTest.social.link().line()]),[null,null]);assert(!await busy(),'the window is locked for ever');
    await fifth.evaluate(()=>{slow=0});await fifth.tap('#lobby-close',{timeout:3000});await closed();
    // Home from the yard, and from there for a walk of his own: his hero is free for the others.
    step='edge: out of the flat for a walk alone';await join(fifth,1);await fifth.tap('#pause');await fifth.tap('#yard-leave');await fifth.waitForFunction(()=>liliTest.chase.visiting()&&!liliTest.outing.busy());await wait(600);await fifth.tap('#pause');await fifth.tap('#yard-crew');
    await alone(fifth,'yard-start');await fifth.waitForFunction(()=>liliTest.outing.active()&&!liliTest.outing.busy()&&!liliTest.outing.party());const eye=await light('Зоя');await eye.see(m=>m.t==='yards'&&m.y[0].h[1]===null&&m.y[0].h[0]!==null);
    // His Wi-Fi is away for longer than his turn is kept. The next child has the same number, and it is that one who is called.
    step='edge: the call of another child';await fifth.tap('#pause');await fifth.tap('#home');await sits(1);await fifth.tap('#duo');await joins();await fifth.tap('#lobby-wait .way .lobby-yellow');await closed();const spot=(await line(fifth)).n;
    await fifth.evaluate(()=>{window.cards=[];setInterval(()=>{const c=document.getElementById('crowd-card'),now=c.hidden?'':c.querySelector('p').textContent;if(now!==cards[cards.length-1])cards.push(now)},16);wifi(false)});await wait(6700);
    const next=await light('Лёва');next.say({t:'wait',y:1});assert.equal((await next.see(m=>m.t==='line')).n,spot,'the test proves nothing');four[2].say({t:'up'});await next.see(m=>m.t==='yards'&&m.y[0].w&&m.y[0].w.some(q=>q[1]==='Лёва'&&q[2]===2));four[0].say({t:'up'});await wait(300);
    await fifth.evaluate(()=>wifi(true));await card(fifth,'Девочка свободна!');await wait(400);assert.deepEqual((await fifth.evaluate(()=>cards)).filter(Boolean),['Девочка свободна!'],'he sees the call of another child');await shot(fifth,'edge-called');
    // The Wi-Fi goes during the call. Without a line nobody knows whether the hero is still his: the card goes, and comes back with the line.
    step='edge: no Wi-Fi during a call';await fifth.evaluate(()=>wifi(false));await fifth.waitForFunction(()=>document.getElementById('crowd-card').hidden,null,{timeout:4000});assert.equal((await line(fifth)).n,0);
    await fifth.evaluate(()=>wifi(true));await card(fifth,'Девочка свободна!');await wait(500);await fifth.tap('#crowd-card .cta');await inYard(fifth);assert.equal(await fifth.evaluate(()=>liliTest.outing.debug().crew.me()),'girl');
    // The longest name under a single face, and the little animal on the button of the menu.
    step='edge: what fits';next.say({t:'sit',y:1,h:2,s:0});await next.see(m=>m.t==='in');const long=await light('Владислав-МЖ');long.say({t:'wait',y:1});await long.see(m=>m.t==='line');await fifth.waitForFunction(()=>!document.getElementById('crowd').hidden);await wait(900);
    const sizes=[[1024,768],[390,844],[844,390]],size=async([width,height])=>{await fifth.setViewportSize({width,height});await wait(400)};
    for(const q of sizes){await size(q);const right=await fifth.evaluate(()=>{document.getElementById('crowd').classList.remove('hop');return innerWidth-document.querySelector('#crowd small').getBoundingClientRect().right});assert(right>=1,q+': the name leaves the screen by '+-right);await shot(fifth,'edge-name-'+q[0])}
    await size(sizes[0]);long.close();await wait(300);await fifth.tap('#pause');await fifth.tap('#home');await sits(0);await fifth.tap('#duo');await joins();await fifth.tap('#lobby-close');await closed();
    // From the round mark to the upper corner of the last letter.
    for(const q of sizes){await size(q);const free=await fifth.evaluate(()=>{const b=document.getElementById('duo'),r=document.createRange(),t=b.querySelector('span').firstChild;r.selectNodeContents(t);
      const m=b.querySelector('.crowd-mark').getBoundingClientRect(),w=r.getBoundingClientRect();return Math.hypot(m.left+m.width/2-w.right,m.top+m.height/2-(w.top+w.height/2-.27*parseFloat(getComputedStyle(b).fontSize)))-m.width/2});
      assert(free>0,q+': the little animal covers '+-free+' px of the words');await shot(fifth,'edge-menu-'+q[0])}
    step='edge: opened without a network, and the yard rests';assert.equal(await rested,'');await shot(lost,'edge-rest')
  }
  async function way(){
    step='way: a full yard';home=code();const fifth=await guest('Петя',[1024,768]),four=[],names=['Мама','Тома','Папа','Аня'];
    const sits=async(h,name)=>{const c=four[h]=await light(name);c.say({t:'sit',y:1,h,s:0});assert.equal((await c.see(m=>m.t==='in'||m.t==='no')).t,'in',name+' gets no place')};for(let h=0;h<4;h++)await sits(h,names[h]);
    const joins=async()=>{await fifth.waitForSelector('#lobby-wait .join:not([hidden])');await fifth.tap('#lobby-wait .join');await fifth.waitForSelector('#lobby-wait .line .me')};
    // In the very moment in which the curtain begins to fall.
    const curtain=(what,late,p=fifth)=>p.evaluate(([w,late])=>{const look=setInterval(()=>{if(!liliTest.outing.busy()||late&&!liliTest.outing.active())return;clearInterval(look);new Function(w)()},1)},[what,late]),free=async(h,why)=>{const eye=await light('Зоя');await eye.see(m=>m.t==='yards').then(async m=>{if(m.y[0].h[h]!==null)await eye.see(m=>m.t==='yards'&&m.y[0].h[h]===null)}).catch(()=>{throw Error(why)});eye.close()};
    step='way: the last bone, while the curtain falls';await joins();/* The cards are behind the tab of another yard with somebody in it. */await fifth.evaluate(()=>document.getElementById('start').click());await fifth.waitForFunction(()=>liliTest.state.mode==='play'&&!liliTest.social.showing());four[2].say({t:'up'});await card(fifth,'Винтер свободен!');await wait(500);
    await curtain("const {world,state:s}=liliTest,b=world.bones.filter(b=>!b.found);b.slice(1).forEach(b=>{b.found=true});s.count=4;Object.assign(s.p,{x:b[0].x,z:b[0].z})");await fifth.tap('#crowd-card .cta');
    await fifth.waitForFunction(()=>liliTest.outing.party()&&!liliTest.outing.busy());assert.deepEqual(await fifth.evaluate(()=>[liliTest.state.mode,liliTest.outing.active(),liliTest.outing.debug().crew&&liliTest.outing.debug().crew.me(),liliTest.state.count]),['yard',true,'cat',4],'he has won at home, and his hero stands in the yard without him');
    step='way: the yard is not built';await fifth.tap('#pause');await fifth.tap('#home');await free(2,'he has gone, and Winter is still his');await fifth.evaluate(()=>{const {world}=liliTest,real=world.ginger;world.ginger=()=>{world.ginger=real;throw Error('planted by the test')}});
    await fifth.tap('#duo');await seat(fifth,2).tap();await fifth.waitForFunction(()=>liliTest.state.mode==='menu'&&!liliTest.outing.busy()&&!liliTest.outing.party());await free(2,'the yard was not built, and Winter is still his');
    for(let i=errors.length;i--;)if(/planted by the test/.test(errors[i]))errors.splice(i,1);
    // His place is lost while the curtain falls. He closes the window that lies over it: back to the menu, and there he stays.
    for(const late of [false,true]){step='way: back to the menu behind the curtain '+late;await fifth.tap('#duo');await fifth.evaluate(()=>{window.back=0});await curtain("rest(true);document.getElementById('lobby-close').click();back=1",late);await seat(fifth,2).tap();await fifth.waitForFunction(()=>window.back&&!liliTest.outing.busy());await wait(300);
      assert.deepEqual(await fifth.evaluate(()=>[liliTest.state.mode,liliTest.outing.active(),liliTest.outing.party(),document.getElementById('cover').hidden,document.getElementById('hud').classList.contains('yard')]),['menu',false,false,false,false],'the yard opens over the menu');await fifth.evaluate(()=>rest(false));await free(2,'he is in the menu, and Winter is still his')}
    // Or he wants to go alone: not into the yard of the others without a hero.
    step='way: he turns back behind the curtain';await fifth.tap('#duo');await curtain("rest(true);document.getElementById('yard-start').click()");await seat(fifth,2).tap();await fifth.waitForFunction(()=>liliTest.outing.active()&&!liliTest.outing.busy());
    assert(await fifth.evaluate(()=>!liliTest.outing.party()&&!liliTest.outing.debug().crew),'he is in the yard of the others, and nobody sees him');await fifth.evaluate(()=>rest(false));await fifth.tap('#pause');await fifth.tap('#home');
    // Or to run about at home.
    step='way: he turns back and stays at home';await free(2,'he walks alone, and Winter is still his');await fifth.tap('#duo');await curtain("rest(true);document.getElementById('free').click()");await seat(fifth,2).tap();await fifth.waitForFunction(()=>liliTest.state.mode==='free'&&!liliTest.outing.busy());await wait(300);
    assert.deepEqual(await fifth.evaluate(()=>[liliTest.state.mode,liliTest.outing.active(),liliTest.outing.party(),liliTest.social.showing()]),['free',false,false,false],'the yard opens over the flat');await fifth.evaluate(()=>rest(false));await fifth.tap('#pause');await fifth.tap('#home');await free(2,'he runs about at home, and Winter is still his');
    // Whoever plays and opens the window sees who waits for him, and what they say.
    step='way: who plays looks at who waits';const mum=await guest('Лу',[390,844]);await join(mum,2);const kid=await light('Лёва');kid.say({t:'wait',y:1});await kid.see(m=>m.t==='line');await mum.tap('#pause');await mum.tap('#yard-crew');
    await mum.waitForSelector('#lobby-wait .line span');assert.deepEqual(await mum.evaluate(()=>Array.from(document.querySelectorAll('#lobby-wait button')).filter(b=>b.offsetWidth).map(b=>b.textContent)),[],'he is asked to wait where he plays');
    kid.say({t:'say',n:1});await says(mum,'#lobby-says','Можно мне?');await shot(mum,'way-sees');kid.say({t:'up'});await mum.waitForFunction(()=>document.getElementById('lobby-wait').hidden);await mum.tap('#lobby-close');
    // On the way out of the flat he has tapped on another hero, and the answer comes behind the curtain. On his screen he is the one whom the server knows, or two of them lead one hero.
    step='way: another hero behind the curtain';four[0].say({t:'up'});four[1].say({t:'up'});await free(1,'Lili is not free');await mum.tap('#pause');await mum.tap('#yard-leave');await mum.waitForFunction(()=>document.getElementById('hud').classList.contains('visit')&&!liliTest.outing.busy());
    const taps=(...h)=>'seats.length=0;'+h.map(h=>`liliTest.social.sit('${h}');`).join(''),becomes=async(n,...is)=>{await mum.waitForFunction(n=>seats.length===n&&liliTest.outing.active()&&!liliTest.outing.busy(),n);
      assert.deepEqual(await mum.evaluate(()=>{const {crew,walk}=liliTest.outing.debug();return [seats.every(Boolean),liliTest.social.link().place().h,crew.me(),walk.who]}),[true,...is],'he is somebody else on his screen')};
    await curtain(taps('dog'),false,mum);await mum.waitForFunction(()=>{if(!document.getElementById('go-out').hidden)return true;Object.assign(liliTest.state.p,{x:0,z:3.9})});await mum.tap('#go-out');await becomes(1,1,'dog','dog');await shot(mum,'way-other');
    // The yard turns into winter meanwhile: he taps on the girl, and on Lili again.
    step='way: there and back behind the snow';const other=await mum.evaluate(()=>liliTest.outing.season()==='winter'?'summer':'winter');await curtain(taps('girl','dog'),true,mum);await mum.tap('#pause');await mum.tap('#yard-season button[data-season='+other+']');await becomes(2,1,'dog','dog');
    assert.equal(await mum.evaluate(()=>liliTest.outing.season()),other);await mum.tap('#yard-cat');await mum.waitForFunction(()=>liliTest.social.link().place().h===2);
    // The browser copies what a tab remembers, his number too. The hero stays where he is; and a page that Safari has loaded anew has him back at once.
    step='way: a doubled tab';const number=p=>p.evaluate(()=>sessionStorage.getItem('lili.yard.peer')),was=await number(mum),opens=mum.context().waitForEvent('page');await mum.evaluate(()=>{window.open(location.href)});const twin=pages.twin=await opens;twin.who='twin';twin.setDefaultTimeout(20000);twin.on('pageerror',e=>errors.push('twin: '+e.message));
    await twin.waitForFunction(()=>window.liliTest&&liliTest.social.link()&&liliTest.social.link().state()==='open'&&document.querySelectorAll('.lobby-seat')[1].dataset.state==='taken');assert.notEqual(await number(twin),was,'the two of them have one number');await wait(700);
    const seat2=p=>p.evaluate(()=>{const q=liliTest.social.link().place();return q&&q.h});assert.equal(await seat2(mum),2,'the copy has taken his hero');assert.equal(await number(mum),was);assert.equal(await seat2(twin),null);assert(!await mum.evaluate(()=>liliTest.social.showing()));
    // Safari throws a page away without a goodbye.
    await mum.evaluate(()=>{WebSocket.prototype.send=()=>{}});await mum.reload();await mum.waitForFunction(()=>window.liliTest&&liliTest.social.link()&&liliTest.social.link().place());assert.deepEqual([await seat2(mum),await number(mum)],[2,was],'loaded anew he is somebody else')
  }
  const clean=async()=>{for(const c of lights.splice(0))c.close();for(const n in pages){await pages[n].context().close();delete pages[n]}};
  try{
    for(const [name,work] of [['play',play],['late',late],['rest',rests],['edge',edge],['way',way]])if(!part||part===name){await work();await clean()}
    assert.equal(errors.length,0,errors.join('\n'));
    console.log('PASS · a full yard and those who wait,',kind===webkit?'WebKit':'Chromium',seven?'· seven pages':'')
  }catch(e){
    console.error('FAIL at «'+step+'»',e.message,'\n'+errors.join('\n'));
    if(shots)for(const n in pages)await shot(pages[n],'fail-'+Object.keys(pages).indexOf(n)).catch(()=>{});
    process.exitCode=1
  }finally{for(const c of lights)c.close();await browser.close()}
})();
