// Lessons with real fingers: three goes of the train for nothing, then the tickets are used up, Lili brings the exercise
// book, five sums (a slip, the cookies, one that is barked), the train leaves. Then the desk in the nursery.
//   BASE=http://127.0.0.1:4175/ SHOTS=/folder SIZE=390x844 ENGINE=webkit node tests/lessons.cjs   (debug build)
const {chromium,webkit}=require('./browser.cjs'),assert=require('node:assert/strict');
const base=process.env.BASE||'http://127.0.0.1:4175/',shots=process.env.SHOTS,kind=process.env.ENGINE==='webkit'?webkit:chromium,wait=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
  const browser=await kind.launch(kind===chromium?{args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']}:{}),errors=[];
  await Promise.all((process.env.SIZE||'1024x768,390x844').split(',').map(v=>v.split('x').map(Number)).map(async([width,height])=>{
    const p=await (await browser.newContext({viewport:{width,height},hasTouch:true})).newPage();p.setDefaultTimeout(25000);p.on('pageerror',e=>errors.push(e.stack||e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
    const shot=n=>shots?p.screenshot({path:shots+'/lessons-'+width+'-'+n+'.jpg',type:'jpeg',quality:86}):null,get=f=>p.evaluate(f);
    const sum=()=>get(()=>{const S=liliTest.outing.study,t=S.task;return t&&{n:t.answer,i:t.options.indexOf(t.answer),bark:S.barking,left:t.options.length}});
    // Every button of the book lies in the picture and under nothing.
    const free=async()=>assert.equal(await get(()=>Array.from(document.querySelectorAll('#study-answers button')).map(e=>{const r=e.getBoundingClientRect(),t=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return r.height>=42&&r.left>=0&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1&&e.contains(t)?'':e.textContent+' is under '+(t&&t.id)}).join('')),'');
    async function solve(slip){
      for(let k=0;k<12;k++){
        await wait(1250);if(await p.$('#study-end'))return;const q=await sum();if(!q)continue;await free();
        if(q.bark){for(let i=0;i<Math.floor(q.n/10);i++)await p.click('#study-answers .ten');for(let i=0;i<q.n%10;i++)await p.click('#study-answers .one');await shot('bark');await p.click('#study-answers .go')}
        else if(slip){slip=false;await p.keyboard.press('Digit'+((q.i+1)%q.left+1));await p.waitForSelector('#study-answers .go',{timeout:22000});await free();await shot('cookies');await p.click('#study-answers .go')}
        else await p.keyboard.press('Digit'+(q.i+1))
      }
      throw Error('five sums have no end')
    }
    await p.goto(base+'?yard=1&season=winter&who=girl');await p.waitForFunction(()=>window.liliTest&&document.getElementById('hud').classList.contains('yard')&&!document.getElementById('yard-fade').classList.contains('on')&&!liliTest.outing.busy()&&!liliTest.outing.debug().yard.arriving());
    await get(()=>{window.R=()=>liliTest.outing.debug().walk.games.rounds;window.K=liliTest.outing.tickets});
    const card=async name=>{await p.click('#play-open');await wait(300);await get(()=>document.getElementById('play-cards').scrollIntoView());await p.click('#play-cards button:has-text("'+name+'")');await wait(500)};
    for(let i=0;i<3;i++){await card('Паровозик');assert(await get(()=>!!R().now()),'it does not begin');await get(()=>{R().now().t=99});await wait(400);await get(()=>R().quit());await wait(500)}
    await card('Паровозик');assert(!await get(()=>!!R().now()));await shot('ask');await p.click('#play-ask .yes');const x=await get(()=>liliTest.outing.debug().walk.lead().x);
    await solve(true);await wait(900);await shot('end');assert.equal(await get(()=>K.count()),2);await p.click('#study-answers .go');await wait(900);assert(await get(()=>!!R().now()),'the train does not leave after the sums');assert.equal(await get(()=>K.count()),1);await shot('spent');assert(Math.abs(x-await get(()=>liliTest.outing.debug().walk.lead().x))<2);
    await p.goto(base+'?room=playroom');await p.reload();await p.waitForFunction(()=>window.liliTest&&liliTest.state.mode==='free'&&document.getElementById('loading').hidden);await wait(700);assert.equal(await get(()=>liliTest.outing.tickets.count()),1,'the ticket is lost');
    await card('Уроки');await p.waitForFunction(()=>liliTest.outing.study.seated());await wait(600);await shot('desk');await solve(false);await wait(500);assert(await get(()=>liliTest.outing.tickets.count())>=3);await p.click('#study-answers .go');await wait(800);
    assert.deepEqual(await get(()=>[liliTest.games.rules.find('lessons').now.who,liliTest.state.p.y<.1,document.getElementById('hud').classList.contains('studying')]),['',true,false]);console.log(width+'x'+height+' ok')
  }));
  assert.deepEqual(errors,[]);await browser.close();console.log('PASS · lessons: tickets used up, a slip, cookies, barks, the train, the desk')
})().catch(e=>{console.error(e);process.exit(1)});
