// Two browsers, two separate notebooks, one desk. Local debug server, as in home-four.cjs.
//   BASE=http://127.0.0.1:4175/ SHOTS=/folder ENGINE=webkit SECOND=cat node tests/lessons-together.cjs
const {chromium,webkit}=require('./browser.cjs'),assert=require('node:assert/strict');
const base=process.env.BASE||'http://127.0.0.1:4175/',shots=process.env.SHOTS,kind=process.env.ENGINE==='webkit'?webkit:chromium;
const home=require('node:crypto').randomBytes(16).toString('hex'),wait=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
  const browser=await kind.launch(kind===chromium?{args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']}:{}),errors=[];
  let step='join the yard';
  const shot=(p,name)=>shots&&p.screenshot({path:shots+'/lessons-'+name+'.png'});
  async function guest(name,seat,width,height){
    const p=await browser.newPage({viewport:{width,height},isMobile:true,hasTouch:true});
    p.setDefaultTimeout(30000);p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
    await p.goto(base+'#yard='+home);await p.waitForFunction(()=>window.liliTest&&document.getElementById('loading').hidden);
    await p.fill('#lobby-name',name);await p.tap('#lobby-ask .lobby-yellow');
    await p.waitForFunction(i=>document.querySelectorAll('.lobby-seat')[i].dataset.state==='free',seat);
    await p.locator('#lobby-seats .lobby-seat').nth(seat).tap();
    await p.waitForFunction(()=>liliTest.outing.party()&&!liliTest.outing.busy()&&document.querySelector('#hud.yard')&&!document.querySelector('#yard-fade.on'));
    return p
  }
  async function enter(p,x,z){
    await p.tap('#pause');await p.tap('#yard-leave');
    await p.waitForFunction(()=>liliTest.chase.visiting()&&!liliTest.outing.busy()&&!document.querySelector('#yard-fade.on')&&liliTest.games.rules);
    await p.evaluate(([x,z])=>{const s=liliTest.state;Object.assign(s.p,{x,z,y:.018});s.floor=.018;s.heading=-Math.PI/2;s.yaw=Math.PI-s.heading;s.resetCamera=true;liliTest.location()},[x,z])
  }
  async function press(p,text){
    const act=p.locator('#yard-act',{hasText:text});await act.waitFor();
    await wait(500); // steady.js accepts the previous offer while the button changes.
    await act.tap()
  }
  const saved=p=>p.evaluate(()=>({pages:JSON.parse(localStorage.getItem('lili.3d.lessons')||'{}').pages,history:liliTest.outing.study.history(),tickets:liliTest.outing.tickets.count(),medals:localStorage.getItem('lili.3d.medals')}));
  const task=p=>p.evaluate(()=>{const t=liliTest.outing.study.task;return {answer:t.answer,index:t.options.indexOf(t.answer),options:t.options}});
  const book=p=>p.evaluate(()=>({ask:document.querySelector('#study-ask').textContent,sum:document.querySelector('#study-sum').textContent,
    replies:Array.from(document.querySelectorAll('#study-answers button'),b=>b.textContent)}));
  const choice=(p,i)=>p.locator('#study-answers button').nth(i);
  const visibleButtons=async p=>assert(await p.evaluate(()=>{
    const box=id=>document.getElementById(id).getBoundingClientRect(),say=box('study-say'),hint=box('study-hint'),close=box('study-close');
    return say.right<=hint.left&&hint.right<=close.left&&[hint,close].every(r=>r.top>=0&&r.right<=innerWidth&&r.height>=42)
  }),'the caption must leave the hint and the close button clear');
  const looking='#study.looking.seat';
  try{
    const [a,b]=await Promise.all([guest('Соня',2,1024,768),guest('Папа',process.env.SECOND==='cat'?1:0,390,844)]);
    step='sit down first';await enter(a,7.78,-4.05);
    await a.evaluate(()=>{
      const s=liliTest.outing.study,topics={};for(const t of s.history().topics)topics[t.id]=t.id==='teens'?'on':'off';
      s.apply({topics,sums:2});
      // Keep the real generator. Pick a deal that includes a bark even if the second sum would give 10.
      const deal=s.pupil.deal;
      s.pupil.deal=(...args)=>{for(let i=0;i<20;i++){const q=deal(...args);if(+q[1].answer>10)return q}throw Error('no barkable sum')}
    });
    await press(a,'Уроки');await a.waitForSelector('#study.seat #study-answers button');
    const first=await book(a),q=await task(a),wrong=(q.index+1)%q.options.length;
    step='come home while the page is open';await enter(b,7.80,-3.52);
    await b.waitForFunction(()=>liliTest.games.rules.find('lessons').now.who==='girl');
    assert(!await b.isVisible('#study'),'looking should be optional');
    // The visitor has a lesson of his own to finish later.
    assert(await b.evaluate(()=>liliTest.outing.study.open({why:'more'})));
    const own=await book(b);await b.tap('#study-close');
    const before=await saved(b),pupil=await saved(a);
    step='look over the shoulder';await shot(b,'approach');await press(b,'Заглянуть');await b.waitForSelector(looking+' #study-answers button');
    assert.deepEqual(await book(b),first);await visibleButtons(b);await a.waitForSelector('#study-readers svg:nth-child(2)');
    await wait(1000);await shot(a,'pupil');await shot(b,'phone');
    step='numbers and ordinary taps do not answer for the pupil';
    await b.keyboard.press('Digit'+(q.index+1));const spot=await choice(b,wrong).boundingBox();
    await b.touchscreen.tap(spot.x+spot.width/2,spot.y+spot.height/2);
    await wait(500);assert.deepEqual(await book(a),first);assert.deepEqual(await book(b),first);
    assert.deepEqual(await saved(b),before);assert.deepEqual(await saved(a),pupil);
    step='point to a choice without solving';const hint=process.env.SECOND==='cat'?wrong:q.index;
    await b.tap('#study-hint');await choice(b,hint).tap();
    assert.equal(await a.textContent('#study-answers .point'),q.options[hint]);
    assert.deepEqual(await saved(a),pupil);await wait(400);await shot(a,'hint');
    step='step away without closing the lesson';await b.keyboard.press('Escape');
    await b.waitForSelector('#study',{state:'hidden'});assert.deepEqual(await book(a),first);
    await a.waitForSelector('#study-readers svg',{state:'detached'});
    await b.setViewportSize({width:1024,height:768});await b.tap('#play-open');
    await b.tap('#play-cards button:has-text("Заглянуть в тетрадку")');
    await b.waitForSelector(looking+' #study-answers button');assert.deepEqual(await book(b),first);
    await wait(1000);await shot(b,'tablet');
    step='a slip and the explanation';await choice(a,wrong).tap();
    assert.equal(await b.textContent('#study-answers .no'),q.options[wrong]);await shot(b,'choice');
    await b.waitForSelector('#study-lines p');await a.waitForSelector('#study-answers .go');
    const last=await a.textContent('#study-lines p:last-child');
    await b.waitForFunction(t=>document.querySelector('#study-lines p:last-child')?.textContent===t,last);
    await shot(b,'steps');
    step='another sum after a slip';await a.tap('#study-answers .go');
    await b.waitForSelector(looking+' #study-answers button:nth-child(2)');const next=await task(a);
    assert.deepEqual(await book(b),await book(a));await choice(a,next.index).tap();
    assert.equal(await b.textContent('#study-answers .yes'),next.answer);
    step='a bark, undo and an answer';await a.waitForSelector('#study-answers .ten');
    await b.setViewportSize({width:667,height:375});await b.waitForSelector('#study-answers .ten');await visibleButtons(b);
    const bark=await task(a),value=t=>b.waitForFunction(t=>document.querySelector('#study-sum i')?.textContent===t,t);
    await b.tap('#study-hint');await b.tap('#study-answers .ten');await a.waitForSelector('#study-answers .ten.point');
    await a.tap('#study-answers .ten');await value('10');await a.tap('#study-answers .one');await value('11');
    await a.tap('#study-answers .undo');await value('?');
    await a.tap('#study-answers .ten');for(let i=0;i<bark.answer%10;i++)await a.tap('#study-answers .one');
    await value(bark.answer);await wait(450);await shot(b,'bark');await a.tap('#study-answers .go');
    step='only the pupil earns tickets';await a.waitForSelector('#study-end');await b.waitForSelector(looking+' #study-end');
    assert.deepEqual(await saved(b),before);const result=await saved(a),done=result.history.topics.find(t=>t.id==='teens');
    assert.deepEqual([done.right,done.wrong,result.history.sets,result.tickets],[2,1,1,pupil.tickets+2]);
    step='another lesson at the same desk';
    const {decode}=await import('../src/study-topics.js');
    const pages=[760043,850001].map(code=>({code,...decode(code)}));
    await a.evaluate(pages=>{liliTest.outing.study.pupil.deal=()=>pages},pages);
    await b.setViewportSize({width:1024,height:768});await a.tap('#study-answers .more');
    const samePage=async t=>{
      const ask=t.words||t.ask;
      for(const p of [a,b])await p.waitForFunction(text=>document.querySelector('#study-ask')?.textContent===text,ask);
      assert.deepEqual(await book(a),{ask,sum:'',replies:t.options});assert.deepEqual(await book(b),await book(a));
      const picture=p=>p.locator('#study-pic').innerHTML();
      assert(await picture(a));assert.equal(await picture(a),await picture(b));await visibleButtons(b)
    };
    await samePage(pages[0]);await wait(800);await shot(b,'clock');
    await choice(a,(await task(a)).index).tap();
    step='two-step picture story';await samePage(pages[1]);await wait(800);await shot(b,'story');
    await b.setViewportSize({width:390,height:844});await visibleButtons(b);await wait(350);await shot(b,'story-phone');
    await choice(a,((await task(a)).index+1)%pages[1].options.length).tap();await b.waitForSelector('#study-lines p');
    assert.equal(await b.textContent('#study-ask'),'');await a.waitForSelector('#study-answers .go');
    await a.tap('#study-answers .go');await b.waitForSelector(looking+' #study-answers button:nth-child(2)');
    const retry=await book(a);assert.deepEqual(retry,await book(b));assert.notEqual((await task(a)).answer,pages[1].answer);
    await a.tap('#study-close');await b.waitForSelector('#study',{state:'hidden'});assert.deepEqual(await saved(b),before);
    assert(!await b.evaluate(()=>document.getElementById('hud').classList.contains('studying')||liliTest.games.busy()));
    step='resume the visitor’s own lesson';assert(await b.evaluate(()=>liliTest.outing.study.open({why:'more'})));
    assert.deepEqual(await book(b),own);await b.tap('#study-close');
    step='the pupil resumes the replacement task';assert(await a.evaluate(()=>liliTest.outing.study.open({why:'more'})));
    assert.deepEqual(await book(a),retry);await a.tap('#study-close');
    assert.deepEqual(errors,[]);console.log('PASS · two at the desk, a hint, a slip, a bark, separate rewards, clocks, stories and retries')
  }catch(e){console.error('FAIL at '+step,String(e.stack||e).split(home).join('…'),errors.slice(0,3).join('\n').split(home).join('…'));process.exitCode=1}
  finally{await browser.close()}
})().catch(e=>{console.error(String(e).split(home).join('…'));process.exitCode=1});
