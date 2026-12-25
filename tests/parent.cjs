// The page of the grown up in a browser: node tests/parent.cjs, needs a build (npm run build) and redis-server.
// No server of the game and no certificate: the browser is given the files of public/ and the real
// api/parent.js under an invented address. SHOTS=/folder takes pictures. BROWSER=chromium|webkit.
const assert=require('node:assert/strict'),{spawn}=require('node:child_process'),{once}=require('node:events'),{createServer}=require('node:net'),fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const browsers=require('./browser.cjs'),root=path.join(__dirname,'../public'),shots=process.env.SHOTS;
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.png':'image/png','.woff2':'font/woff2'};
(async()=>{
  const probe=createServer();probe.listen(0,'127.0.0.1');await once(probe,'listening');const {port}=probe.address();await new Promise(r=>probe.close(r));
  const redis=spawn('redis-server',['--port',String(port),'--bind','127.0.0.1','--dir',os.tmpdir(),'--save','','--appendonly','no'],{stdio:['ignore','pipe','ignore']});
  await new Promise(done=>redis.stdout.on('data',c=>{if(/ready to accept/i.test(String(c)))done()}));
  process.env.FAMILY_PASSWORD='выдумано-для-снимков';process.env.REDIS_URL='redis://127.0.0.1:'+port;
  const {sessionCookie}=await import('../lib/access.js'),api=(await import('../api/parent.js')).default,{makePupil}=await import('../src/study-rules.js'),{workOf}=await import('../src/parent-record.js');
  const cookie=(await sessionCookie(process.env.FAMILY_PASSWORD)).split(';')[0],origin='https://lili.example.test',home='http://127.0.0.1:9';
  // Sums of a child who has some trouble with one topic.
  let seed=7;const random=()=>(seed=(seed*16807)%2147483647)/2147483647;
  function child(lessons,weak){let day=Math.floor(Date.now()/864e5)-3,v=null;const p=makePupil({book:{read:()=>v,write:q=>{v=q}},sheet:{read:()=>null,write(){}},day:()=>day,random});
    for(let l=0;l<lessons;l++){if(l%4===3&&day<Math.floor(Date.now()/864e5))day++;let slips=0;for(const t of p.deal()){const ok=random()>(weak.includes(t.topic)?.55:.08);if(!ok)slips++;p.note(t,ok,ok?t.answer:t.options.filter(o=>o!==t.answer)[0])}p.finish(slips)}p.ran(true);p.ran(true);p.ran(false);return p.history()}
  const one=workOf(child(16,['under2','under']),{id:'0a1b2c3d',kind:'pad',at:1}),two=workOf(child(3,['clock']),{id:'0a1b2c3e',kind:'desk',at:1});
  const browser=await browsers[process.env.BROWSER||'webkit'].launch({headless:true}),errors=[];let broken=false;
  const call=(method,body)=>api.fetch(new Request(origin+'/api/parent',{method,headers:{cookie,Origin:origin,'Content-Type':'application/json'},body}));
  async function open(from,size,local){
    const context=await browser.newContext({viewport:size,hasTouch:size.width<900,isMobile:size.width<900,deviceScaleFactor:1}),page=await context.newPage();page.setDefaultTimeout(9000);
    page.on('pageerror',e=>errors.push(String(e)));
    await context.route('**/*',async route=>{
      const q=route.request(),u=new URL(q.url());
      if(u.pathname==='/api/parent'){if(broken||local)return route.fulfill({status:local?404:503});const r=await call(q.method(),q.postData()||undefined);return route.fulfill({status:r.status,headers:Object.fromEntries(r.headers),body:Buffer.from(await r.arrayBuffer())})}
      const f=path.join(root,u.pathname);if(!fs.existsSync(f)||!types[path.extname(f)])return route.fulfill({status:404});route.fulfill({status:200,contentType:types[path.extname(f)],body:fs.readFileSync(f)})
    });
    await page.goto(from+'/parent.html');return {page,context}
  }
  const type=async(page,code)=>{for(const n of code)await page.locator('#pad button',{hasText:new RegExp('^'+n+'$')}).click();await page.waitForTimeout(260)};
  const shot=async(page,name,full)=>{if(shots)await page.screenshot({path:path.join(shots,name+'.png'),fullPage:!!full})};
  const wide=async page=>assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,'Nothing hangs over the side');
  try{
    await call('POST',JSON.stringify({work:one}));await call('POST',JSON.stringify({work:two}));
    // The phone: first code, a slip while repeating it, then the page.
    const {page,context}=await open(origin,{width:390,height:844});
    await page.locator('h2',{hasText:'Придумай код'}).waitFor();await shot(page,'1-code');await wide(page);
    await type(page,'2580');await type(page,'2581');await page.locator('.quiet',{hasText:'Не совпало'}).waitFor();
    await type(page,'2580');await type(page,'2580');await page.locator('#two').waitFor();await wide(page);
    assert.match(await page.locator('#sums').textContent(),/95пример/);await shot(page,'2-phone',true);await shot(page,'2-phone-top');
    await page.locator('summary').first().click();await page.locator('.slip').first().waitFor();await shot(page,'3-slips');
    await page.locator('.pick button',{hasText:'Компьютер'}).click();assert.match(await page.locator('#sums').textContent(),/15пример/);
    // Settings: nothing is sent before «Сохранить».
    assert.equal(await page.locator('#bar').isVisible(),false);
    const flip=t=>page.locator('[role=switch]',{hasText:t}).click();
    await flip('Умножить и разделить на 2');await page.locator('.three button',{hasText:'Да'}).first().click();await flip('Велосипед');
    await page.locator('[aria-label="Меньше: Примеров в одном уроке"]').click();await page.locator('[aria-label="Меньше: Билет в подарок"]').click();
    await page.locator('#save').waitFor({state:'visible'});await shot(page,'4-changed');
    assert.equal((await (await call('GET')).json()).rules,null);
    await page.locator('#save').click();await page.locator('#bar-note',{hasText:'Сохранено'}).waitFor();
    const rules=(await (await call('GET')).json()).rules;
    assert.equal(rules.topics.times2,'on');assert.equal(rules.topics.story2,'on');assert.equal(rules.sums,4);assert.equal(rules.hour,1800);assert(!('bike' in rules.games)&&rules.games.sleigh===15);
    await flip('Играть за билеты');await shot(page,'5-off');await flip('Играть за билеты');assert.equal(await page.locator('#save').isVisible(),false,'Back as it was: nothing to save');
    // Another class keeps what he has opened of multiplication.
    await page.locator('.grades button',{hasText:'1'}).click();assert.equal(await page.locator('[aria-checked=true]',{hasText:'Умножить и разделить на 2'}).count(),1);assert.equal(await page.locator('[aria-checked=true]',{hasText:'32 + 5'}).count(),0);
    // The device of a friend goes away after a second tap.
    await page.locator('.link',{hasText:'Убрать'}).click();await page.locator('.link',{hasText:'Точно'}).click();await page.locator('.pick').waitFor({state:'detached'});
    // While he thinks about it another device changes the code: the draft survives the question for it.
    const pass=await (await call('POST',JSON.stringify({enter:'2580'}))).json();await call('POST',JSON.stringify({code:'1470',pass:pass.pass}));
    await page.locator('#save').click();await page.locator('.quiet',{hasText:'никуда не делись'}).waitFor();await type(page,'1470');await page.locator('#save').waitFor({state:'visible'});
    assert.equal(await page.locator('.grades [aria-pressed=true]').textContent(),'1');await page.locator('#save').click();await page.locator('#bar-note',{hasText:'Сохранено'}).waitFor();assert.equal((await (await call('GET')).json()).rules.grade,1);
    // A new code from inside, a wrong one until it is enough, the password of the family instead.
    await page.locator('button',{hasText:'Сменить код'}).click();await type(page,'3691');await type(page,'3691');await page.locator('#two').waitFor();await page.reload();
    for(let i=0;i<5;i++){await page.locator('h2',{hasText:'Твой код'}).waitFor();await type(page,'000'+i);await page.waitForTimeout(250)}
    await type(page,'3691');await page.locator('.quiet',{hasText:'Слишком много'}).waitFor();await shot(page,'6-wait');
    await page.locator('.link',{hasText:'Забыл'}).click();await page.locator('#password').fill(process.env.FAMILY_PASSWORD);await shot(page,'7-forgot');await page.locator('button',{hasText:'Дальше'}).click();
    await type(page,'2580');await type(page,'2580');await page.locator('#two').waitFor();
    // No base: it says so and offers another try.
    broken=true;await page.reload();await page.locator('h2',{hasText:'Нет связи'}).waitFor();await shot(page,'8-broken');broken=false;await page.locator('button',{hasText:'Ещё раз'}).click();await page.locator('h2',{hasText:'Твой код'}).waitFor();await context.close();
    // The tablet and the computer.
    for(const [name,size] of [['tablet',{width:1024,height:768}],['small',{width:320,height:568}],['side',{width:844,height:390}]]){const o=await open(origin,size);await o.page.locator('h2',{hasText:'Твой код'}).waitFor();await shot(o.page,'9-'+name+'-code');await type(o.page,'2580');await o.page.locator('#two').waitFor();await wide(o.page);await shot(o.page,'9-'+name);await o.context.close()}
    // At home on https without the route: a code and settings of this browser.
    {const o=await open(origin,{width:390,height:844},true),p=o.page;await type(p,'2580');await type(p,'2580');await p.locator('.where.here').waitFor();await wide(p);await shot(p,'10-here');
      await p.locator('.grades button',{hasText:'4'}).click();await p.locator('#save').click();await p.locator('#bar-note',{hasText:'Сохранено'}).waitFor();
      const kept=await p.evaluate(()=>[localStorage.getItem('lili.3d.parent'),JSON.parse(localStorage.getItem('lili.3d.lessons.rules')).grade]);assert.equal(kept[1],4);assert(!/2580/.test(kept[0]));assert.match(kept[0],/"hash":"[0-9a-f]{64}"/);
      await p.reload();await type(p,'0000');await p.locator('.quiet',{hasText:'Осталось попыток: 4'}).waitFor();for(let i=0;i<4;i++){await type(p,'000'+i);await p.waitForTimeout(300)}await type(p,'2580');await p.locator('.quiet',{hasText:'Слишком много'}).waitFor();
      await p.locator('.link',{hasText:'Забыл'}).click();await p.locator('button',{hasText:'Стереть'}).click();await type(p,'1470');await type(p,'1470');await p.locator('.grades [aria-pressed=true]',{hasText:'2'}).waitFor();await o.context.close()}
    // Plain http without a slow hash: no code at all, and it opens.
    if(home&&process.env.BROWSER!=='chromium'){const o=await open('http://lili.example.test',{width:390,height:844},true);await o.page.locator('#two').waitFor();assert.equal(await o.page.locator('button',{hasText:'Сменить код'}).count(),0);await o.context.close()}
    assert.deepEqual(errors,[]);console.log('PASS · page of the grown up: code, results, settings, forgotten, no base, this browser only')
  }finally{await browser.close();redis.kill('SIGTERM');setTimeout(()=>process.exit(process.exitCode||0),200)}
})().catch(e=>{console.error(e);process.exitCode=1});
