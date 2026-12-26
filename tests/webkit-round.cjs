// All games of the yard and of the flat in the browser of the iPad: each is begun by its card or by the yellow button,
// played for a moment with fingers and left again. Watched all the time: errors and warnings of the page and of WebGL,
// buttons without a picture, words that are cut off, buttons outside of the screen or on each other, and whether after
// the game the page and the hero are as before. Then the lessons, the menu and the page of the grown up are only opened.
//   BASE=http://127.0.0.1:PORT/ node tests/webkit-round.cjs   (debug build, three to five minutes)
//   PLACE=summer,winter,home,pages SIZE=390x844 ONLY=swing,hoop SHOTS=/folder ENGINE=chromium
//   LANES=2 pages at a time (3). LAYOUT=/file.json writes where every button was, to compare two browsers
const {chromium,webkit}=require('./browser.cjs'),assert=require('node:assert/strict'),{writeFileSync}=require('node:fs'),{alone,openAlone}=require('./menu.cjs');
// No address of its own: on 4175 there may be somebody else's game.
if(!process.env.BASE){console.error('BASE=http://127.0.0.1:PORT/ is missing');process.exit(2)}
const base=process.env.BASE,shots=process.env.SHOTS,kind=process.env.ENGINE==='chromium'?chromium:webkit,only=process.env.ONLY?process.env.ONLY.split(','):null,wait=ms=>new Promise(r=>setTimeout(r,ms));
const [width,height]=(process.env.SIZE||'1024x768').split('x').map(Number),places=(process.env.PLACE||'summer,winter,home,pages').split(','),began=Date.now();
const faults=new Map(),layout={},fault=(where,text)=>{const k=where+': '+text;if(!faults.has(k)){faults.set(k,1);console.log('  ! '+k)}};
// ---- In the page
// Every picture of a button is there: its <use> leads to a symbol and Safari has drawn it with a size.
function look(){
  const all=[],bad=[];
  for(const e of document.querySelectorAll('button,[role=button],#play-round,#play-gauge,#play-medal')){
    const s=getComputedStyle(e);if(!e.offsetWidth||s.visibility==='hidden'||+s.opacity<.2)continue;const r=e.getBoundingClientRect(),name=e.id||(e.closest('[id]')||{}).id+'>'+e.textContent.trim().slice(0,16);
    let gone=false;for(let q=e;q;q=q.parentElement){const s=getComputedStyle(q);if(+s.opacity<.05)gone=true}if(gone)continue;
    all.push({name,l:r.left,t:r.top,w:r.width,h:r.height,hud:!!e.closest('#hud')&&e.tagName==='BUTTON'});
    for(const u of e.querySelectorAll('use')){
      if(!u.getBoundingClientRect||!u.ownerSVGElement||!u.ownerSVGElement.getBoundingClientRect().width)continue;
      // A sun that is hidden in winter is not a missing one.
      let off=false;for(let q=u;q!==e&&q;q=q.parentElement)if(getComputedStyle(q).display==='none')off=true;if(off)continue;
      const href=u.getAttribute('href'),old=u.getAttribute('xlink:href')||u.getAttributeNS('http://www.w3.org/1999/xlink','href');
      if(!old)bad.push(name+' has no xlink:href');else if(href&&old!==href)bad.push(name+' has two pictures '+href+' '+old);
      if(!document.querySelector(href||old))bad.push(name+' has no picture '+href);else{const b=u.getBoundingClientRect();if(b.width<4||b.height<4)bad.push(name+' has an empty picture '+href)}
    }
    for(const i of e.querySelectorAll('img'))if(i.complete&&!i.naturalWidth)bad.push(name+' has a broken image '+i.src.slice(-30));
    // A picture alone in its button fills a good part of it.
    if(!e.textContent.trim()&&e.children.length===1)for(const v of e.children)if(v.tagName.toLowerCase()==='svg'){const q=v.getBoundingClientRect();if(q.width<r.width*.36&&q.height>4)bad.push(name+' has a squeezed picture '+Math.round(q.width)+' in '+Math.round(r.width))}
    // Words: in the button, not wider than it.
    if(e.textContent.trim()&&s.overflow!=='visible'&&e.scrollWidth>e.clientWidth+2)bad.push(name+' is cut: «'+e.textContent.trim().slice(0,30)+'» '+e.scrollWidth+'>'+e.clientWidth);
    for(const q of e.querySelectorAll('span,b,small,em')){if(!q.offsetWidth||!q.textContent.trim())continue;const c=q.getBoundingClientRect(),z=getComputedStyle(q);if(z.position==='absolute')continue;if(c.left<r.left-3||c.right>r.right+3)bad.push(name+' words stick out: «'+q.textContent.trim().slice(0,30)+'»');if(z.overflow==='hidden'&&q.scrollWidth>q.clientWidth+2)bad.push(name+' words are cut: «'+q.textContent.trim().slice(0,40)+'»')}
  }
  const hud=all.filter(b=>b.hud);
  for(const b of hud)if(b.l<-1||b.t<-1||b.l+b.w>innerWidth+1||b.t+b.h>innerHeight+1)bad.push(b.name+' is outside '+[b.l,b.t,b.w,b.h].map(Math.round));
  if(!Array.from(document.querySelectorAll('#play-window,#study,#overlay,#lobby,#yard-over,#yard-album,#trick-list')).some(e=>e.offsetWidth))hud.forEach((a,i)=>hud.slice(i+1).forEach(b=>{const x=Math.min(a.l+a.w,b.l+b.w)-Math.max(a.l,b.l),y=Math.min(a.t+a.h,b.t+b.h)-Math.max(a.t,b.t);if(x>5&&y>5)bad.push(a.name+' and '+b.name+' lie on each other '+Math.round(x)+'x'+Math.round(y))}));
  return {all,bad}
}
// Where one is, in the same words for the yard and for the flat.
function state(){
  const L=liliTest,yard=L.state.mode==='yard',w=yard?L.outing.debug().walk:null,g=yard?w.games:L.games.rules,r=g&&g.rounds.now(),b=yard?w.lead():L.state.p;
  const seen=Array.from(document.querySelectorAll('#hud>*,body>*')).filter(e=>e.offsetWidth&&e.offsetHeight&&getComputedStyle(e).visibility!=='hidden'&&+getComputedStyle(e).opacity>.05&&!/^(SCRIPT|STYLE|svg)$/.test(e.tagName)).map(e=>e.id||e.className||e.tagName);
  const study=document.getElementById('study');
  const prank=document.getElementById('yard-prank');
  return {who:g?(g.all||[]).filter(q=>q.busy&&q.busy()).map(q=>q.name).join()+(yard&&w.busy()?' walk '+(w.act||''):''):'',pink:prank&&prank.offsetWidth?prank.textContent:'',mode:L.state.mode,round:r?r.name+' '+r.key+' '+(r.at>0):'',inside:!!(r&&g.rounds.only()),at:r?r.at:0,busy:!!(yard?g.busy()||w.busy():L.games.busy()),study:!!study&&!!study.offsetWidth,ask:!!document.getElementById('play-ask')&&!!document.getElementById('play-ask').offsetWidth,seen,hud:document.getElementById('hud').className,x:b.x,y:b.y,z:b.z,air:!!(yard?b.air:L.state.air),cross:Array.from(document.querySelectorAll('[data-do=off]')).some(e=>e.offsetWidth),act:(document.getElementById('yard-act')||{textContent:''}).textContent,tip:document.getElementById('tip').textContent}
}
(async()=>{
  const browser=await kind.launch(kind===chromium?{args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']}:{});let step='';
  setTimeout(()=>{console.error('TOO LONG at '+step);process.exit(1)},+process.env.LIMIT||420000).unref();
  async function open(url,where){
    const c=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,isMobile:true,hasTouch:true}),p=await c.newPage();p.setDefaultTimeout(30000);p.where=where;
    // What a real iPad does and WebKit on a Mac does not: every button has 1em of padding, unless the page says otherwise.
    await p.addInitScript(()=>{const e=document.createElement('style');e.textContent='@layer ipad{button{padding:0 1em}}';const put=()=>document.head?document.head.insertBefore(e,document.head.firstChild):setTimeout(put,0);put()});
    p.on('pageerror',e=>fault(p.where,'ERROR '+(e.stack||e.message).split('\n').slice(0,4).join(' | ')));p.on('console',m=>{if(/error|warning/.test(m.type())&&!/status of 40|GPU stall/.test(m.text()))fault(p.where,m.type()+' '+m.text().slice(0,260))});
    await p.goto(url);await p.waitForFunction(()=>window.liliTest&&document.getElementById('loading').hidden);return p
  }
  const look_=async(p,where)=>{const q=await p.evaluate(look);layout[where]=q.all;for(const b of q.bad)fault(where,b);if(shots)await p.screenshot({path:shots+'/'+(kind===webkit?'wk':'cr')+'-'+width+'-'+where.replace(/[^\w-]+/g,'_')+'.jpg',type:'jpeg',quality:80});return q};
  const until=async(p,f,ms)=>{const end=Date.now()+ms;let s;do{s=await p.evaluate(state);if(f(s))return s;await wait(150)}while(Date.now()<end);return null};
  const press=async(p,id,ms)=>{const b=await p.evaluate(id=>{const e=document.getElementById(id);if(!e||!e.offsetWidth)return null;const r=e.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;return e.contains(document.elementFromPoint(x,y))?{x,y}:null},id);if(!b)return false;
    if(ms){await p.mouse.move(b.x,b.y);await p.mouse.down();await wait(ms);await p.mouse.up()}else await p.touchscreen.tap(b.x,b.y);return true};
  const stick=async(p,x,y,ms,then)=>{const b=await p.evaluate(()=>{const e=document.getElementById('stick'),r=e.getBoundingClientRect();return r.width?{x:r.left+r.width/2,y:r.top+r.height/2,r:r.width*.4}:null});if(!b)return;await p.mouse.move(b.x,b.y);await p.mouse.down();await p.mouse.move(b.x+x*b.r,b.y+y*b.r);await wait(ms);if(then)await then();await p.mouse.up()};
  const put=(p,x,z)=>p.evaluate(([x,z])=>{
    const L=liliTest,near=nav=>{for(const d of [.9,1.3,1.8,2.4])for(let a=0;a<6.3;a+=.4){const X=x+Math.sin(a)*d,Z=z+Math.cos(a)*d;if(nav.valid(X,Z,.3))return [X,Z,Math.atan2(x-X,z-Z)]}return [x,z,0]};
    if(L.state.mode==='yard'){const w=L.outing.debug().walk,a=w.lead(),q=near(w.nav);w.stop();const b=a===w.girl?w.dog:w.girl;Object.assign(a,{x:q[0],z:q[1],heading:q[2],y:.018,floor:.018,way:[],goal:null,pace:0,speed:0});if(!w.away||!w.away(b))Object.assign(b,{x:q[0]+.5,z:q[1]+.6,way:[],goal:null,pace:0});L.outing.debug().yard.aim(q[2])}
    else{const s=L.state,q=near(L.nav);Object.assign(s.p,{x:q[0],z:q[1],y:.018});s.floor=.018;s.heading=q[2];s.yaw=Math.PI-q[2];s.resetCamera=true;L.location()}
  },[x,z]);
  // Out of anything, as a child would: the cross of the round, «Слезть», the arrow, the stick back, and
  // hands off: a bicycle has to stand first.
  async function leave(p,where){
    for(let i=0;i<24;i++){
      const s=await p.evaluate(state);if(!s.inside&&!s.busy&&!s.study&&!s.ask)return true;
      // The sledge stands as long as somebody pulls the stick back, and then the other thumb finds «Слезть».
      // Whoever is Lili holds «Тпру!» for it.
      if(/sleigh/.test(s.who)&&/Тпру/.test(s.act)){await press(p,'yard-act',2600);await wait(1300);continue}
      if(/sleigh/.test(s.who)&&!/Слезть|Приехали/.test(s.act+s.pink)){await stick(p,0,1,3400,async()=>{const q=await p.evaluate(state);if(/Слезть|Приехали/.test(q.act))await press(p,'yard-act');else if(/Слезть/.test(q.pink))await press(p,'yard-prank')});await wait(900);continue}
      if(s.ask)await p.click('#play-ask .no');else if(s.study)await p.evaluate(()=>document.getElementById('study-close').click());else if(s.inside&&await press(p,'play-quit'));
      else if(s.cross)await p.locator('[data-do=off]:visible').first().tap();else if(/Слезть|Встать|Приехали/.test(s.act))await press(p,'yard-act');else if(/Слезть/.test(s.pink))await press(p,'yard-prank');else if(i%4===3)await stick(p,0,1,700);else if(i%2)await wait(900);else if(!await press(p,'jump'))await p.keyboard.press('Space');
      await wait(900)
    }
    fault(where,'one cannot leave: '+JSON.stringify(await p.evaluate(state)).slice(0,300));await p.evaluate(()=>{const L=liliTest,g=L.state.mode==='yard'?L.outing.debug().walk:L.games.rules;(g.games||g).rounds.quit();g.stop()});await wait(500);return false
  }
  async function calm(p,where,first){
    const s=await until(p,s=>!s.busy&&!s.inside&&(s.y<.06||s.air===false&&s.y<.4),9000)||await p.evaluate(state);if(s.busy||s.inside)fault(where,'it does not let go');if(s.y>.4)fault(where,'he stays up there '+s.y);
    const more=s.seen.filter(id=>!first.seen.includes(id)&&!/^(tip|room|yard-act|yard-prank|play-object|toss|go-out|yard-tags|play-medal|throw|fetch|muddy|play-round|play-awards|car-|wish|chores|counter|yard-photo|play-count|bells|hunt|pigeon|slip|jump|woof)/.test(id));if(more.length&&!s.round)fault(where,'stays on the page: '+more)
  }
  // The ball is in the hands, the yellow button throws it: nobody is busy yet.
  const begun=s=>s.round||s.busy||s.study||/Бросай|Отпусти/.test(s.act);
  async function game(p,place,c,first,again=3){
    const where=place+' '+c.id;p.where=where;step=where;
    // A toy in the mouth hides the button of the games: on her way she may have picked one up.
    await press(p,'toss');if(c.at)await put(p,c.at.x,c.at.z);else if(place!=='home')await put(p,-13,-24);await wait(350);
    if(!await press(p,'play-open')){fault(where,'no button for the window');await leave(p,where);return}
    await p.waitForSelector('#play-cards button');if(first.window!==1){first.window=1;await look_(p,place+' window')}
    const i=await p.evaluate(t=>Array.from(document.querySelectorAll('#play-cards button')).findIndex(e=>e.textContent.indexOf(t)>=0&&!e.classList.contains('off')),c.title);if(i<0&&again){await press(p,'play-close');await p.evaluate(()=>{document.getElementById('play-window').hidden=true});await wait(2500);return game(p,place,c,first,again-1)}
    if(i<0){fault(where,'no card: '+await p.evaluate(id=>{const L=liliTest,g=L.state.mode==='yard'?L.outing.debug().walk.games:L.games.rules,c=g.menu().find(q=>q.id===id);return c?'off '+c.off:'none'},c.id));await p.evaluate(()=>{document.getElementById('play-window').hidden=true});return}
    await p.locator('#play-cards button').nth(i).tap();
    let s=await until(p,s=>begun(s)||s.ask,c.at?9000:6000);
    if(s&&s.ask){await look_(p,where+' ask');await p.click('#play-ask .yes');s=await until(p,s=>s.study,4000);await wait(900);await look_(p,where+' sums');await leave(p,where);return}
    // On the way there the stick would only stop him.
    if(s&&!s.round){let last=s;for(let k=0,still=0;k<45&&still<4;k++){await wait(200);const q=await p.evaluate(state);still=Math.hypot(q.x-last.x,q.z-last.z)<.03?still+1:0;last=q}s=await until(p,begun,1500)}
    // The cat is let down near the sausages: the last steps he creeps himself.
    if(c.id==='cats'){const t=await p.evaluate(()=>{const q=liliTest.outing.debug().walk.games.find('cats').things()[0];return q&&{x:q.x,z:q.z}});if(t)await put(p,t.x,t.z);await wait(700);s=null}
    // The projector is in her mouth: that is the beginning of the cinema. Any other toy she has run over goes away first.
    if(!s&&c.id==='cinema')s=await until(p,q=>q.seen.includes('toss'),2500);else if(!s&&await press(p,'toss'))await wait(1500);
    // He stands there now, and the yellow button is the way in.
    // With some toys nobody is «busy»: then the button or the word below has become another one.
    if(!s){const was=await p.evaluate(state);await press(p,'yard-act',420);s=await until(p,s=>begun(s)||s.act!==was.act||s.tip!==was.tip&&!!s.tip,8000)}
    if(!s){fault(where,'does not begin: '+JSON.stringify(await p.evaluate(state)).slice(0,500));await look_(p,where+' fails');await leave(p,where);return}
    if(s.round){await wait(400);await look_(p,where+' call');for(let k=0;k<40;k++){const q=await p.evaluate(state);if(q.at>0||!q.round)break;await press(p,'yard-act');await wait(400)}if(!await until(p,s=>s.at>0,14000))fault(where,'the round does not begin');await wait(1200)}
    // Only what belongs to the game is pressed: it may be over already, and then the button leads home.
    const on=async()=>{const s=await p.evaluate(state);return begun(s)&&(!s.round||s.inside)},act=async ms=>{if(await on())await press(p,'yard-act',ms)};
    // First hands off: a scene stops when one walks away from it.
    await wait(900);await look_(p,where);await act(500);if(await on())await stick(p,.1,-1,600);await act();if(await on())await stick(p,.9,.2,450);await act(900);await wait(300);await look_(p,where+' later');
    await leave(p,where);await wait(500);await calm(p,where,first)
  }
  async function yard(season,who,want){
    const place=season+' '+who,p=await open(base+'?yard=1&season='+season+(who==='cat'?'&who=cat':''),place);await p.waitForFunction(()=>document.getElementById('hud').classList.contains('yard')&&!liliTest.outing.busy()&&!liliTest.outing.debug().yard.arriving());await p.evaluate(()=>liliTest.outing.debug().yard.skipIntro());if(who==='dog')await p.evaluate(()=>liliTest.outing.click('yard-swap'));await wait(1500);
    const first=await p.evaluate(state);await look_(p,place+' walk');const cards=await p.evaluate(()=>liliTest.outing.debug().walk.games.menu().map(c=>({id:c.id,title:c.title,off:c.off,at:c.at&&{x:c.at.x,z:c.at.z}})));
    for(const c of cards)if(!c.off&&(!want||want.test(c.id))&&(!only||only.some(k=>c.id.indexOf(k)>=0)))await game(p,place,c,first);
    // Those without a card.
    if(who==='girl')for(const [id,at] of Object.entries({slide:null,kitten:null,snowman:season==='winter'?[-3.4,-10.2]:0,sled:season==='winter'?[31.2,12.9]:0})){if(!at||only&&!only.includes(id))continue;const where=place+' '+id;p.where=step=where;await put(p,...at);await wait(500);if(!await press(p,'yard-act'))fault(where,'no yellow button');await wait(1500);await look_(p,where);await leave(p,where);await calm(p,where,first)}
    if(!only||only.includes('snow')){const where=place+' snow';p.where=step=where;await put(p,-13,-24);await p.evaluate(()=>{const w=liliTest.outing.debug().walk;w.games.find('snow').start&&w.games.find('snow').start()});await wait(300);await press(p,'yard-prank');await wait(900);await look_(p,where);await press(p,'yard-act',700);await wait(900);await leave(p,where);await calm(p,where,first)}
    if(!only||only.includes('wash')){const where=place+' wash';p.where=step=where;const h=await p.evaluate(()=>{const w=liliTest.outing.debug().walk,g=w.games.find('wash');for(const c of g.all)g.level[c.h]=.9;return w.me()});if(h!=='girl'){await wait(500);await look_(p,where);if(/Умыться|Помогу/.test((await p.evaluate(state)).act))await press(p,'yard-act');await wait(900);await look_(p,where+' later');await leave(p,where);await calm(p,where,first)}}
    p.where=place+' menu';step=p.where;await press(p,'pause');await wait(400);await look_(p,place+' pause');await p.tap('#home');await p.waitForFunction(()=>!document.getElementById('hud').classList.contains('yard')&&!liliTest.outing.busy());await wait(600);await look_(p,place+' back in the menu');await p.context().close();say(place+' ok')
  }
  async function flat(){
    const place='home',p=await open(base+'?room=kitchen',place);await wait(1500);const first=await p.evaluate(state);await look_(p,place+' walk');
    const cards=await p.evaluate(()=>liliTest.games.rules.menu().map(c=>({id:c.id,title:c.title,off:c.off,at:c.at&&{x:c.at.x,z:c.at.z}})));
    for(const c of cards)if(!c.off&&c.title!=='Гулять во дворе'&&(!only||only.some(k=>c.id.indexOf(k)>=0)))await game(p,place,c,first);await p.context().close();say('home ok')
  }
  async function pages(){
    const p=await open(base,'menu');await wait(700);await look_(p,'first screen');await openAlone(p);await wait(300);await look_(p,'alone');await p.context().close();
    const q=await open(base,'lobby');await q.tap('#duo');await wait(1500);await look_(q,'lobby');await q.context().close();say('pages ok')
  }
  const say=t=>console.log(((Date.now()-began)/1000).toFixed(0)+' s '+t);
  try{
    const jobs=[];for(const s of ['summer','winter'])if(places.includes(s))jobs.push(()=>yard(s,'girl'),()=>yard(s,'cat',s==='summer'?/^(hunt|cats|climb|hoop|bike)$/:/^(cats|gym|slip|sleigh|swing)$/),()=>yard(s,'dog',s==='summer'?/^(spin|climb|bike)$/:/^(swing|sleigh|slip)$/));
    if(places.includes('home'))jobs.push(flat);if(places.includes('pages'))jobs.push(pages);
    // Several pages at a time.
    const run=async()=>{while(jobs.length){const j=jobs.shift();await j().catch(e=>fault(step,'STOPPED '+(e.stack||e).toString().slice(0,500)))}};await Promise.all(Array.from({length:+process.env.LANES||3},run));
    if(process.env.LAYOUT)writeFileSync(process.env.LAYOUT,JSON.stringify(layout));
    assert.equal(faults.size,0,faults.size+' faults');console.log('PASS · every game begun and left, '+(kind===webkit?'WebKit':'Chromium')+' '+width+'x'+height+', '+((Date.now()-began)/1000).toFixed(0)+' s')
  }catch(e){console.error('FAIL',e.message);process.exitCode=1}
  finally{await Promise.race([browser.close(),wait(4000)]);process.exit(process.exitCode||0)}
})();
