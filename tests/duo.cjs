const {webkit}=require('./browser.cjs');
const assert=require('node:assert/strict');
const url=process.env.BASE||'http://127.0.0.1:4175/';
const issues=[];
const options={viewport:{width:1024,height:768},isMobile:true,hasTouch:true};
const shot=(page,name)=>page.screenshot({path:'preview/'+name+'.jpg',quality:92});
const wait=(p,fn)=>p.waitForFunction(fn,null,{timeout:18000});
const delay=n=>new Promise(r=>setTimeout(r,n));
(async()=>{
  const b=await webkit.launch();
  const load=async href=>{
    const p=await b.newPage(options);
    p.setDefaultTimeout(14500);
    p.on('pageerror',e=>{issues.push(e.message);console.error('page',e.message)});
    if(process.env.LEGACY)await p.addInitScript(()=>{
      const original=HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext=function(name,...args){
        return name==='webgl2'?null:original.call(this,name,...args)
      }
    });
    await p.addInitScript(()=>{
      const Original=window.WebSocket;
      window.WebSocket=class extends Original{constructor(...args){super(...args);window.live=this}}
    });
    await p.goto(href);await p.waitForSelector('#cover:visible');await p.evaluate(()=>document.fonts.ready);
    return p
  };
  let cat,dog;
  try{
    cat=await load(url);
    await shot(cat,'chase-cover');
    await cat.tap('#duo');await cat.tap('#lobby-flat');await shot(cat,'chase-invite');await cat.tap('#host');
    const href=await cat.inputValue('#invite-url');
    assert.match(href,/#duo=[a-f0-9]{32}$/);
    await wait(cat,()=>document.getElementById('connection').textContent.includes('Лили'));
    dog=await load(href);await dog.tap('#join');
    await Promise.all([dog,cat].map(p=>p.waitForSelector('#tags:visible')));
    await Promise.all([dog,cat].map(p=>p.waitForSelector('#race-banner',{state:'hidden'})));
    console.log('paired');
    await shot(dog,'chase-dog');await shot(cat,'chase-cat');
    await cat.tap('#woof');
    await wait(dog,()=>document.getElementById('tip').textContent.startsWith('Мяу'));
    await dog.tap('#woof');
    await wait(cat,()=>document.getElementById('tip').textContent.startsWith('Гав'));
    console.log('calls ok');
    await cat.tap('#pause');await wait(dog,()=>document.getElementById('race-banner').textContent.includes('на паузе'));
    const frozen=await dog.textContent('#seconds');await delay(1100);assert.equal(await dog.textContent('#seconds'),frozen);
    await cat.tap('#resume');await dog.waitForSelector('#race-banner',{state:'hidden'});
    await dog.evaluate(()=>window.live.close());await delay(1200);
    await wait(dog,()=>window.live.readyState===1&&document.getElementById('race-banner').hidden);
    console.log('pause and rejoin ok');
    for(let n=1;n<=3;n++){
      await dog.keyboard.down('w');
      await dog.waitForFunction(v=>document.getElementById('caught-cat').textContent===v,String(n));
      await dog.keyboard.up('w');
      if(n<3){
        await cat.keyboard.down('w');await delay(710);await cat.keyboard.up('w');
        await dog.waitForSelector('#race-banner',{state:'hidden'})
      }
    }
    for(const p of [cat,dog]){
      await p.waitForSelector('#finish:visible');
      assert.equal(await p.textContent('#caught-cat'),'3');
      await p.tap('#rematch')
    }
    if(process.env.WAIT_WIN){
      await dog.waitForSelector('#finish',{state:'hidden'});
      await dog.waitForSelector('#finish:visible',{timeout:90000});
      await cat.waitForSelector('#finish:visible');
      for(const p of [cat,dog]){
        assert.equal(await p.textContent('#result'),'Винтер убежал!');
        await p.tap('#rematch')
      }
      console.log('Winter won on timeout, both saw it')
    }
    for(const p of [cat,dog]){
      await p.waitForSelector('#finish',{state:'hidden'});
      assert.equal(await p.textContent('#caught-cat'),'0');
      await p.tap('#pause');await p.tap('#home')
    }
    console.log('tags, result and rematch ok');
    await cat.close();cat=null;
    await dog.tap('#duo');await dog.tap('#lobby-flat');await dog.tap('#practice');await dog.waitForSelector('#race-banner',{state:'hidden'});
    await dog.tap('#tags');await wait(dog,()=>Number(document.getElementById('caught-cat').textContent)>0);
    console.log('bot caught')
    await dog.tap('#pause');await dog.tap('#home');
    assert.deepEqual(issues,[]);
  }catch(e){
    for(const p of [cat,dog])if(p&&!p.isClosed())console.error(await p.evaluate(()=>[document.body.innerText.slice(0,380),window.liliTest?.chase.debug(),window.liliTest?.position(),window.liliTest?.state.other,document.hidden]));
    throw e
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
