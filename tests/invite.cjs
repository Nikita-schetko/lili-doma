// Test the one-computer shortcut, including a mid-round disconnect.
const {webkit,chromium}=require('./browser.cjs'),assert=require('node:assert/strict');
const {randomBytes}=require('node:crypto');
const base='http://127.0.0.1:4175/';
const room=randomBytes(16).toString('hex');
const shots=process.env.INVITE_SHOTS;
(async()=>{
  const browser=await (process.env.CHROME?chromium:webkit).launch(process.env.CHROME?
    {args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']}:{});
  try{
    const page=await browser.newPage({viewport:{width:1024,height:768}});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.setDefaultTimeout(12000);
    await page.addInitScript(()=>Object.defineProperty(navigator,'clipboard',{
      value:{writeText(t){window.copied=t;return Promise.resolve()}}
    }));
    await page.goto(base+'#winter='+room);
    await page.click('#host');
    await page.locator('#connection').filter({hasText:'Ждём Лили'}).waitFor();
    await page.evaluate(()=>document.fonts.ready);
    const link=await page.inputValue('#invite-url');
    assert.equal(new URL(link).hash,'#lili='+room);
    const shot=async name=>{if(shots)await page.screenshot({path:shots+'/'+name+'.png'})};
    for(const [width,height] of [[1024,768],[375,680],[667,375],[768,1024]]){
      await page.setViewportSize({width,height});
      await shot('waiting-'+width);
      for(const sel of ['#second','#copy','#zoom-qr']){
        const b=await page.locator(sel).boundingBox();
        assert(b&&b.x>=0&&b.y>=0&&b.x+b.width<=width&&b.y+b.height<=height&&b.height>=44,sel+' clipped at '+width);
      }
    }
    await page.click('#copy');
    assert.equal(await page.evaluate(()=>window.copied),link);
    await page.click('#zoom-qr');
    assert.equal(await page.getAttribute('#zoom-qr','aria-expanded'),'true');
    assert((await page.locator('#zoom-qr').boundingBox()).width>=320);
    if(shots)await page.locator('#invite-qr').screenshot({path:shots+'/test-qr.png'});
    await page.click('#zoom-qr');
    await page.setViewportSize({width:1024,height:768});
    const [dog]=await Promise.all([page.waitForEvent('popup'),page.click('#second')]);
    dog.on('pageerror',e=>errors.push(e.message));
    await dog.locator('#counting').waitFor({timeout:15000});
    await page.locator('#power[data-kind=box]').click();
    await dog.locator('#power[data-kind=sniff]').waitFor();
    assert.equal(await page.isVisible('#share'),false);
    await dog.close();
    await page.locator('#race-banner #second').waitFor();
    assert.equal(await page.inputValue('#invite-url'),link);
    await shot('return');
    const [replacement]=await Promise.all([page.waitForEvent('popup'),page.click('#second')]);
    await replacement.locator('#power[data-kind=sniff]').waitFor({timeout:15000});
    await page.locator('#race-banner').waitFor({state:'hidden'});
    assert.deepEqual(errors,[]);
    console.log('PASS · waiting layouts, copy, larger QR, second window autojoin, return after disconnect');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
